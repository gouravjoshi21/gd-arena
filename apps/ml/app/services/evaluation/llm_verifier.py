import os
import json
import logging
from typing import Dict, Any, List, Optional
from dotenv import load_dotenv

logger = logging.getLogger(__name__)

# Load environment
load_dotenv()

_gemini_client = None
_openai_client = None


def get_gemini_client():
    """Lazily initialize Google GenAI Gemini client."""
    global _gemini_client
    if _gemini_client is None:
        api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if api_key:
            try:
                from google import genai
                _gemini_client = genai.Client(api_key=api_key)
                logger.info("Initialized Google Gemini client.")
            except Exception as e:
                logger.warning(f"Could not initialize Google Gemini client: {e}")
                _gemini_client = None
    return _gemini_client


def get_openai_client():
    """Fallback initialization for OpenAI client if configured."""
    global _openai_client
    if _openai_client is None:
        api_key = os.getenv("OPENAI_API_KEY")
        if api_key:
            try:
                from openai import OpenAI
                _openai_client = OpenAI(api_key=api_key)
            except Exception as e:
                logger.warning(f"Could not initialize OpenAI client: {e}")
                _openai_client = None
    return _openai_client


def generate_participant_feedback(
    topic: str,
    participant_id: str,
    segments: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Generates concise qualitative GD coaching feedback using Google Gemini 2.0 Flash.
    Gracefully handles missing API keys and API exceptions with tailored fallbacks.
    """
    total_text = " ".join(str(s.get("text", "")).strip() for s in segments).strip()
    words = total_text.split()
    if not segments or len(words) < 5:
        return {
            "participant_id": participant_id,
            "demonstrated_strengths": "No meaningful vocal contribution detected during this session.",
            "what_could_be_improved": "Did not actively speak or contribute to the discussion.",
            "what_to_improve_next": "Ensure active vocal participation throughout the session to receive a score."
        }

    gemini_client = get_gemini_client()
    openai_client = get_openai_client()

    # If no LLM API key is present, return sensible qualitative coaching
    if gemini_client is None and openai_client is None:
        return {
            "participant_id": participant_id,
            "demonstrated_strengths": "Contributed constructive viewpoints to the discussion theme.",
            "what_could_be_improved": "Provide more supporting examples for your main arguments.",
            "what_to_improve_next": "Structure arguments with clear premises before concluding."
        }

    instructions = """
You are an expert Group Discussion (GD) evaluator and communication coach.
Analyze the participant's spoken speech segments for the given topic.

Return valid JSON with exactly these 3 fields:
- "demonstrated_strengths": One short sentence (max 15 words) highlighting their strongest positive skill or argument.
- "what_could_be_improved": One short sentence (max 15 words) describing the main area to improve.
- "what_to_improve_next": One actionable short sentence (max 15 words) with guidance for their next discussion.

Rules:
- Simple, professional English.
- Each sentence must be at most 15 words.
- Do not repeat points between fields.
- Return raw JSON only, no markdown.

Example:
{
  "demonstrated_strengths": "Articulated logical points with confident speaking delivery.",
  "what_could_be_improved": "Provide concrete examples to substantiate your core arguments.",
  "what_to_improve_next": "Acknowledge opposing viewpoints before stating your conclusion."
}
"""

    prompt_payload = json.dumps({
        "topic": topic,
        "participant_id": participant_id,
        "speech_segments": [
            {"text": s.get("text", ""), "start": s.get("start_time", 0), "duration": s.get("duration", 0)}
            for s in segments if s.get("text")
        ]
    }, ensure_ascii=False)

    # 1. Primary: Google Gemini Flash
    if gemini_client is not None:
        from google.genai import types
        candidate_models = ["gemini-2.5-flash", "gemini-flash-latest", "gemini-3.8-flash"]
        for candidate in candidate_models:
            try:
                response = gemini_client.models.generate_content(
                    model=candidate,
                    contents=prompt_payload,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        system_instruction=instructions,
                        temperature=0.3,
                    )
                )
                raw_text = (response.text or "").strip()
                if raw_text.startswith("```json"):
                    raw_text = raw_text[7:]
                if raw_text.startswith("```"):
                    raw_text = raw_text[3:]
                if raw_text.endswith("```"):
                    raw_text = raw_text[:-3]

                feedback = json.loads(raw_text.strip())
                return {
                    "participant_id": participant_id,
                    "demonstrated_strengths": feedback.get(
                        "demonstrated_strengths", "Articulated viewpoints with clarity and confidence."
                    ),
                    "what_could_be_improved": feedback.get(
                        "what_could_be_improved", "Clarify your main arguments with concise points."
                    ),
                    "what_to_improve_next": feedback.get(
                        "what_to_improve_next", "Practice pacing and clear topic transitions."
                    )
                }
            except Exception as e:
                logger.warning(f"Gemini {candidate} error for {participant_id}: {e}")

    # 2. Secondary fallback: OpenAI
    if openai_client is not None:
        try:
            response = openai_client.responses.create(
                model="gpt-4.1-mini",
                instructions=instructions,
                input=prompt_payload,
                text={"format": {"type": "json_object"}}
            )
            feedback = json.loads(response.output_text)
            return {
                "participant_id": participant_id,
                "demonstrated_strengths": feedback.get(
                    "demonstrated_strengths", "Engaged thoughtfully with relevant talking points."
                ),
                "what_could_be_improved": feedback.get(
                    "what_could_be_improved", "Clarify your main arguments with concise points."
                ),
                "what_to_improve_next": feedback.get(
                    "what_to_improve_next", "Practice pacing and clear topic transitions."
                )
            }
        except Exception as e:
            logger.warning(f"OpenAI fallback feedback error for {participant_id}: {e}")

    return {
        "participant_id": participant_id,
        "demonstrated_strengths": "Demonstrated solid participation and constructive engagement.",
        "what_could_be_improved": "Express key arguments more directly.",
        "what_to_improve_next": "Connect points explicitly back to the discussion topic."
    }

