import os
import json
import logging
from typing import Dict, Any, List, Optional
from dotenv import load_dotenv

logger = logging.getLogger(__name__)

# Load environment
load_dotenv()

_openai_client = None


def get_openai_client():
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


def generate_participant_feedback(topic: str, participant_id: str, segments: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Generates concise qualitative GD feedback using LLM.
    Gracefully handles missing API keys and API exceptions.
    """
    if not segments:
        return {
            "participant_id": participant_id,
            "what_could_be_improved": "No speech segments were available to evaluate.",
            "what_to_improve_next": "Ensure active participation in the discussion."
        }

    client = get_openai_client()
    if client is None:
        return {
            "participant_id": participant_id,
            "what_could_be_improved": "Provide more supporting examples for your main arguments.",
            "what_to_improve_next": "Structure arguments with clear premises before concluding."
        }

    instructions = """
You are a GD feedback assistant.

Analyze the participant's speech segments.

Return only these two fields:
- what_could_be_improved
- what_to_improve_next

Rules:
- Use very simple English.
- Each field must contain ONLY 1 short sentence.
- Each sentence must have a maximum of 15 words.
- Do not give examples.
- Do not explain your suggestions.
- Do not repeat points.
- Mention only the most important improvement.
- Do not give scores or praise.
- Return valid JSON only.

Example output:
{
  "what_could_be_improved": "Your points need clearer explanations.",
  "what_to_improve_next": "Explain your main points briefly and clearly."
}
"""

    try:
        response = client.responses.create(
            model="gpt-4.1-mini",
            instructions=instructions,
            input=json.dumps({
                "output_format": "JSON",
                "topic": topic,
                "participant_id": participant_id,
                "segments": segments
            }, ensure_ascii=False),
            text={"format": {"type": "json_object"}}
        )

        feedback = json.loads(response.output_text)
        return {
            "participant_id": participant_id,
            "what_could_be_improved": feedback.get(
                "what_could_be_improved", "Clarify your main arguments with concise points."
            ),
            "what_to_improve_next": feedback.get(
                "what_to_improve_next", "Practice pacing and clear topic transitions."
            )
        }
    except Exception as e:
        logger.warning(f"LLM feedback generation error for {participant_id}: {e}")
        # Return fallback qualitative feedback instead of breaking the entire evaluation
        return {
            "participant_id": participant_id,
            "what_could_be_improved": "Express key arguments more directly.",
            "what_to_improve_next": "Connect points explicitly back to the discussion topic."
        }
