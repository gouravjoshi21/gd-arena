import os
import json
import re
import logging
import threading
from pathlib import Path
from typing import Dict, Any, List, Optional
from concurrent.futures import ThreadPoolExecutor
import joblib

from app.services.evaluation.topic_relevance import TopicRelevanceCalculator
from app.services.evaluation.interaction_analysis import analyze_interaction
from app.services.evaluation.grammar_analysis import analyze_grammar
from app.services.evaluation.llm_verifier import generate_participant_feedback

logger = logging.getLogger(__name__)

# Mutex locks per room_id to prevent thundering herd / duplicate evaluation runs
_room_evaluation_locks: Dict[str, threading.Lock] = {}
_room_locks_guard = threading.Lock()


def _get_room_evaluation_lock(room_id: str) -> threading.Lock:
    with _room_locks_guard:
        if room_id not in _room_evaluation_locks:
            _room_evaluation_locks[room_id] = threading.Lock()
        return _room_evaluation_locks[room_id]

# Base directories
APP_ROOT = Path(__file__).resolve().parents[3]
STORAGE_MODELS_DIR = APP_ROOT / "storage" / "models"
STORAGE_GD_DIR = APP_ROOT / "storage" / "gd_audio"
STORAGE_DIR = APP_ROOT / "storage"


def analyze_repetition(segment_texts: List[str]) -> Dict[str, Any]:
    """
    Conservative repetition heuristic based on the participant's individual
    transcript segments.
    """
    stop_words = {
        "the", "a", "an", "is", "are", "it", "and", "or", "to", "of",
        "for", "in", "on", "because", "that", "this", "they", "them",
        "their", "i", "think", "should", "be", "not", "so"
    }

    sentences = []
    for raw in segment_texts:
        if not raw or not isinstance(raw, str):
            continue
        normalized = re.sub(r"[^a-z0-9 ]", " ", raw.lower())
        tokens = [
            token for token in re.sub(r"\s+", " ", normalized).split()
            if token not in stop_words and len(token) > 2
        ]
        if len(tokens) >= 3:
            sentences.append(tokens)

    if len(sentences) < 2:
        return {
            "sentence_count": len(sentences),
            "repeated_sentence_count": 0,
            "repetition_ratio": 0.0,
            "repetition_penalty": 0.0,
        }

    representatives = []
    repeated_count = 0

    for tokens in sentences:
        token_set = set(tokens)
        repeated = False
        for previous in representatives:
            previous_set = set(previous)
            if not token_set or not previous_set:
                continue
            overlap = len(token_set & previous_set)
            containment = overlap / min(len(token_set), len(previous_set))
            jaccard = overlap / len(token_set | previous_set)

            if containment >= 0.80 and jaccard >= 0.45:
                repeated = True
                break

        if repeated:
            repeated_count += 1
        else:
            representatives.append(tokens)

    ratio = repeated_count / len(sentences)
    penalty = min(1.0, max(0.0, (ratio - 0.10) * 1.25))

    return {
        "sentence_count": len(sentences),
        "repeated_sentence_count": repeated_count,
        "repetition_ratio": round(ratio, 3),
        "repetition_penalty": round(penalty, 2),
    }


class Evaluator:
    """
    Comprehensive GD Evaluation Engine:
    - Content Quality (Rhetorical, Logical, Dialectical, Combined models + Calibrators)
    - Delivery Quality (Fluency & Prosodic Random Forest models)
    - Semantic Topic Relevance (Sentence Transformers)
    - Grammar & Error Analysis (LanguageTool)
    - Interaction & Interruption Dynamics (Temporal Overlap Analysis)
    - Qualitative Feedback (LLM Verifier)
    - Storage Persistence & Room ID Access
    """

    def __init__(self, models_dir: Optional[Path] = None):
        self.models_dir = models_dir or STORAGE_MODELS_DIR
        self._load_models()

    def _load_models(self):
        """Loads all serialized models, calibrators, and baseline statistics."""
        logger.info(f"Loading evaluation models from: {self.models_dir}")

        stats_path = self.models_dir / "content_target_stats.json"
        if stats_path.exists():
            with open(stats_path, "r", encoding="utf-8") as f:
                self.content_target_stats = json.load(f)
        else:
            logger.warning(f"Stats file not found at {stats_path}. Using fallback stats.")
            self.content_target_stats = {
                "rhetorical_quality": {"mean": 3.5, "std": 0.6},
                "logical_quality": {"mean": 3.4, "std": 0.6},
                "dialectical_quality": {"mean": 3.2, "std": 0.6},
                "combined_quality": {"mean": 3.4, "std": 0.6}
            }

        # Topic Relevance
        self.topic_calculator = TopicRelevanceCalculator()

        # Delivery ML Models
        self.fluency_model = joblib.load(self.models_dir / "fluency_model.pkl")
        self.prosodic_model = joblib.load(self.models_dir / "prosodic_model.pkl")

        # Content ML Models
        self.content_models = {
            "rhetorical_quality": joblib.load(self.models_dir / "rhetorical_quality_model.pkl"),
            "logical_quality": joblib.load(self.models_dir / "logical_quality_model.pkl"),
            "dialectical_quality": joblib.load(self.models_dir / "dialectical_quality_model.pkl"),
            "combined_quality": joblib.load(self.models_dir / "combined_quality_model.pkl")
        }

        # Content Calibrators
        self.content_calibrators = {
            "rhetorical_quality": joblib.load(self.models_dir / "rhetorical_quality_calibrator.pkl"),
            "logical_quality": joblib.load(self.models_dir / "logical_quality_calibrator.pkl"),
            "dialectical_quality": joblib.load(self.models_dir / "dialectical_quality_calibrator.pkl"),
            "combined_quality": joblib.load(self.models_dir / "combined_quality_calibrator.pkl")
        }
        logger.info("Evaluation engine successfully initialized!")

    def convert_to_score(self, prediction: float, target_name: str) -> float:
        stats = self.content_target_stats.get(target_name, {"mean": 3.4, "std": 0.6})
        mean = stats["mean"]
        std = stats["std"]
        if std <= 0:
            std = 0.6
        z_score = (prediction - mean) / std
        score = max(0.0, min(10.0, 5.0 + 2.0 * z_score))
        return round(score, 2)

    def load_room_from_storage(self, room_id: str) -> Dict[str, Any]:
        """
        Retrieves room data saved by API 1 in storage.
        Searches:
        1. storage/gd_audio/{room_id}.json
        2. storage/{room_id}.json
        3. storage/gd_audio/{room_id}/ directory
        """
        candidates = [
            STORAGE_GD_DIR / f"{room_id}.json",
            STORAGE_DIR / f"{room_id}.json",
            APP_ROOT / "tests" / "fixtures" / f"{room_id}.json",
        ]

        for cand in candidates:
            if cand.exists():
                try:
                    with open(cand, "r", encoding="utf-8") as f:
                        data = json.load(f)
                        data["_source_file"] = str(cand)
                        return data
                except Exception as e:
                    logger.error(f"Error reading room file {cand}: {e}")

        # Check if folder exists in storage/gd_audio/{room_id}
        room_folder = STORAGE_GD_DIR / room_id
        if room_folder.is_dir():
            participants_data = {}
            for pf in room_folder.glob("*_voice_features.json"):
                try:
                    with open(pf, "r", encoding="utf-8") as f:
                        vf_data = json.load(f)
                        pid = vf_data.get("participant_id") or pf.stem.replace("_voice_features", "")
                        participants_data[pid] = {
                            "participant_id": pid,
                            "speaker_name": pid,
                            "voice_features": vf_data.get("voice_features", {}),
                            "full_transcript": vf_data.get("full_transcript", ""),
                            "turns": vf_data.get("turn_history", [])
                        }
                except Exception:
                    pass

            if participants_data:
                return {
                    "room_id": room_id,
                    "topic": "General Discussion",
                    "participants": participants_data,
                    "discussion_flow": []
                }

        raise FileNotFoundError(
            f"Room session '{room_id}' not found in storage ({STORAGE_GD_DIR / f'{room_id}.json'})."
        )

    def evaluate_room(
        self,
        room_id: str,
        topic_override: Optional[str] = None,
        force_refresh: bool = False
    ) -> Dict[str, Any]:
        """
        Loads room data created by API 1 from storage.
        If evaluation result has already been computed and is complete, retrieves it.
        Otherwise, executes the evaluation pipeline and saves the result in storage.

        Thread-safe: Concurrent evaluation requests for the same room_id are serialized
        using double-checked locking so only ONE evaluation executes and only ONE set
        of LLM requests is sent. All other callers immediately receive the cached result.
        """
        room_lock = _get_room_evaluation_lock(room_id)
        with room_lock:
            room_data = self.load_room_from_storage(room_id)

            if not force_refresh:
                # 1. Fast-path: Check if evaluation is already saved in the room transcript file
                existing_eval = room_data.get("evaluation") or room_data.get("evaluation_result")
                if (
                    isinstance(existing_eval, dict)
                    and existing_eval.get("participants")
                    and len(existing_eval.get("participants", [])) > 0
                    and any("grammar_analysis" in p for p in existing_eval.get("participants", []))
                ):
                    logger.info(
                        f"Room '{room_id}' already has evaluated results saved in transcript file. Returning cached evaluation."
                    )
                    return existing_eval

                # 2. Check if cached in storage evaluation file {room_id}_evaluation.json
                eval_file = STORAGE_GD_DIR / f"{room_id}_evaluation.json"
                if eval_file.exists():
                    try:
                        with open(eval_file, "r", encoding="utf-8") as f:
                            saved_eval = json.load(f)
                        if (
                            isinstance(saved_eval, dict)
                            and saved_eval.get("participants")
                            and len(saved_eval.get("participants", [])) > 0
                            and any("grammar_analysis" in p for p in saved_eval.get("participants", []))
                        ):
                            logger.info(
                                f"Found cached evaluation in {eval_file} for room '{room_id}'. Saving to room transcript file and returning."
                            )
                            self._save_evaluation_to_storage(room_id, saved_eval, room_data)
                            return saved_eval
                    except Exception as e:
                        logger.warning(f"Could not read cached evaluation file {eval_file}: {e}")

            topic = (topic_override or room_data.get("topic") or "Group Discussion").strip()

            # Parse and normalize participants
            raw_participants = room_data.get("participants", {})
            participants_list = []

            if isinstance(raw_participants, dict):
                for pid, pdata in raw_participants.items():
                    p_copy = dict(pdata)
                    p_copy.setdefault("participant_id", pid)
                    participants_list.append(p_copy)
            elif isinstance(raw_participants, list):
                participants_list = list(raw_participants)

            evaluation_result = self.evaluate_session(
                session_id=room_id,
                topic=topic,
                participants=participants_list
            )

            # Persist evaluation result directly into the room's transcript file in storage
            self._save_evaluation_to_storage(room_id, evaluation_result, room_data)

            return evaluation_result

    def _save_evaluation_to_storage(
        self,
        room_id: str,
        evaluation_result: Dict[str, Any],
        room_data: Dict[str, Any]
    ):
        """Persists evaluation back to the room's transcript file in storage/gd_audio."""
        os.makedirs(STORAGE_GD_DIR, exist_ok=True)
        eval_file = STORAGE_GD_DIR / f"{room_id}_evaluation.json"
        try:
            with open(eval_file, "w", encoding="utf-8") as f:
                json.dump(evaluation_result, f, indent=2, ensure_ascii=False)
            logger.info(f"Saved evaluation result to {eval_file}")
        except Exception as e:
            logger.warning(f"Could not write {eval_file}: {e}")

        # Save directly into the primary room transcript/session file (e.g. storage/gd_audio/<room_id>.json)
        source_file = room_data.get("_source_file") or str(STORAGE_GD_DIR / f"{room_id}.json")
        try:
            updated_data = {}
            if os.path.exists(source_file):
                with open(source_file, "r", encoding="utf-8") as f:
                    updated_data = json.load(f)
            else:
                updated_data = dict(room_data)
                updated_data.pop("_source_file", None)

            updated_data["evaluation"] = evaluation_result
            with open(source_file, "w", encoding="utf-8") as f:
                json.dump(updated_data, f, indent=2, ensure_ascii=False)
            logger.info(f"Successfully saved evaluation into room transcript file: {source_file}")
        except Exception as e:
            logger.warning(f"Could not update room transcript file with evaluation: {e}")

    def evaluate_session(
        self,
        session_id: str,
        topic: str,
        participants: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Core evaluation pipeline across all participants in a session.
        """
        # 1. Normalize all participants and collect all speech segments
        all_segments = []
        normalized_participants = []

        for p in participants:
            pid = str(p.get("participant_id") or p.get("id") or "participant")
            speaker_name = p.get("speaker_name") or pid
            transcript = p.get("transcript") or p.get("full_transcript") or ""

            # Extract voice features
            vf_dict = p.get("voice_features") or {}
            ep_dict = p.get("evaluation_payload") or {}

            speech_rate = float(vf_dict.get("speech_rate_wpm") or ep_dict.get("speech_rate_wpm") or 140.0)
            pause_ratio = float(vf_dict.get("pause_ratio") or ep_dict.get("pause_ratio") or 0.15)
            filler_count = int(vf_dict.get("filler_count") or ep_dict.get("filler_count") or 0)
            energy_stability = float(vf_dict.get("energy_stability") or 0.50)
            pitch_variation = float(vf_dict.get("pitch_variation") or 250.0)

            # Extract segments
            p_segments = []
            if "segments" in p and p["segments"]:
                p_segments = p["segments"]
            elif "turns" in p and p["turns"]:
                for turn in p["turns"]:
                    t_segs = turn.get("segments", [])
                    if t_segs:
                        p_segments.extend(t_segs)
                    elif turn.get("text"):
                        p_segments.append({
                            "speaker_id": pid,
                            "start": turn.get("start_time", 0.0),
                            "end": turn.get("end_time", 0.0),
                            "text": turn.get("text", "")
                        })

            if not p_segments and transcript:
                p_segments = [{
                    "speaker_id": pid,
                    "start": 0.0,
                    "end": 10.0,
                    "text": transcript
                }]

            # Ensure segments have normalized speaker_id and start/end
            normalized_p_segs = []
            for seg in p_segments:
                start = seg.get("start") if seg.get("start") is not None else seg.get("start_time", 0.0)
                end = seg.get("end") if seg.get("end") is not None else seg.get("end_time", 0.0)
                s_dict = {
                    "speaker_id": pid,
                    "start": float(start),
                    "end": float(end),
                    "text": str(seg.get("text", "")).strip()
                }
                normalized_p_segs.append(s_dict)
                all_segments.append(s_dict)

            # If full transcript is empty, synthesize from segments
            if not transcript.strip():
                transcript = " ".join(s["text"] for s in normalized_p_segs if s["text"]).strip()

            email = p.get("email") or ""

            normalized_participants.append({
                "participant_id": pid,
                "speaker_name": speaker_name,
                "email": email,
                "transcript": transcript,
                "voice_features": {
                    "speech_rate_wpm": speech_rate,
                    "pause_ratio": pause_ratio,
                    "filler_count": filler_count,
                    "energy_stability": energy_stability,
                    "pitch_variation": pitch_variation
                },
                "segments": normalized_p_segs
            })

        # 2. Interaction & Interruption Dynamics
        interaction = analyze_interaction(all_segments)
        interruptions_by_speaker = interaction.get("interruptions_by_speaker", {})

        # Parallelize LLM feedback generation across all participants to drastically reduce evaluation latency
        def _fetch_single_participant_feedback(p_info):
            p_id = p_info["participant_id"]
            p_segments = p_info["segments"]
            try:
                res = generate_participant_feedback(
                    topic=topic,
                    participant_id=p_id,
                    segments=p_segments
                )
                return p_id, res, None
            except Exception as exc:
                logger.warning(f"Error generating LLM feedback for participant {p_id}: {exc}")
                return p_id, None, str(exc)

        feedback_map = {}
        if normalized_participants:
            max_workers = min(len(normalized_participants), 8)
            with ThreadPoolExecutor(max_workers=max_workers) as executor:
                for p_id, res, err in executor.map(_fetch_single_participant_feedback, normalized_participants):
                    feedback_map[p_id] = (res, err)

        results = []

        # 3. Individual Participant Evaluation
        for participant in normalized_participants:
            pid = participant["participant_id"]
            text = (participant["transcript"] or "").strip()
            vf = participant["voice_features"]
            p_segs = participant["segments"]

            words = text.split()
            word_count = len(words)
            speaking_duration = sum(
                max(0.0, float(s.get("end", 0.0)) - float(s.get("start", 0.0)))
                for s in p_segs
                if s.get("end") is not None and s.get("start") is not None
            )

            # Gate: If participant did not speak or spoke negligible speech (< 5 words or < 2.0s)
            if word_count < 5 or speaking_duration < 2.0:
                results.append({
                    "participant_id": pid,
                    "speaker_name": participant["speaker_name"],
                    "email": participant.get("email"),
                    "content_score": 0.0,
                    "argument_quality": 0.0,
                    "sub_scores": {
                        "rhetorical_quality": 0.0,
                        "logical_quality": 0.0,
                        "dialectical_quality": 0.0,
                        "combined_quality": 0.0
                    },
                    "topic_relevance_score": 0.0,
                    "delivery_score": 0.0,
                    "grammar_score": 0.0,
                    "grammar_analysis": {
                        "errors_detected": 0,
                        "error_rate": 0.0,
                        "summary": "Insufficient participation (< 5 words or < 2s spoken).",
                        "errors": []
                    },
                    "interruption_count": 0,
                    "interruption_penalty": 0.0,
                    "repetition_penalty": 0.0,
                    "overall_score": 0.0,
                    "llm_feedback": {
                        "participant_id": pid,
                        "demonstrated_strengths": "No vocal contribution detected during this session.",
                        "what_could_be_improved": "Did not actively speak or contribute to the discussion.",
                        "what_to_improve_next": "Ensure active vocal participation throughout the session to receive a score."
                    },
                    "llm_feedback_error": None
                })
                continue

            # 3.1 Topic Relevance
            topic_relevance = self.topic_calculator.calculate(topic, text)
            topic_relevance_score = max(0.0, min(10.0, topic_relevance * 10.0))

            # 3.2 Content Quality (argument quality models)
            content_input = f"Topic: {topic} Argument: {text}"

            raw_predictions = {
                name: float(model.predict([content_input])[0])
                for name, model in self.content_models.items()
            }

            content_predictions = {
                name: float(self.content_calibrators[name].predict([[raw_predictions[name]]])[0])
                for name in raw_predictions
            }

            rhetorical_score = self.convert_to_score(
                content_predictions["rhetorical_quality"],
                "rhetorical_quality"
            )
            logical_score = self.convert_to_score(
                content_predictions["logical_quality"],
                "logical_quality"
            )
            dialectical_score = self.convert_to_score(
                content_predictions["dialectical_quality"],
                "dialectical_quality"
            )
            argument_quality_score = self.convert_to_score(
                content_predictions["combined_quality"],
                "combined_quality"
            )

            # Base content score (0-10)
            base_content_score = (
                rhetorical_score * 0.30 +
                logical_score * 0.30 +
                dialectical_score * 0.20 +
                argument_quality_score * 0.20
            )

            # Topic-aware content score
            content_score = (
                0.70 * base_content_score +
                0.30 * topic_relevance_score
            )

            # Repetition penalty
            repetition_result = analyze_repetition([s["text"] for s in p_segs])
            content_score = max(0.0, content_score - repetition_result["repetition_penalty"])

            # 3.3 Delivery Evaluation
            features = [[
                vf["speech_rate_wpm"],
                vf["filler_count"],
                vf["energy_stability"],
                vf["pitch_variation"]
            ]]

            fluency_pred = float(self.fluency_model.predict(features)[0])
            prosodic_pred = float(self.prosodic_model.predict(features)[0])
            delivery_score = max(0.0, min(10.0, (fluency_pred + prosodic_pred) / 2.0))

            # 3.4 Grammar Evaluation
            grammar_result = analyze_grammar(text)
            grammar_score = grammar_result["grammar_score"]

            # Sample size scaling for limited speech (5 to 25 words or short duration)
            if word_count < 25 or speaking_duration < 15.0:
                participation_ratio = min(1.0, max(0.1, word_count / 25.0))
                delivery_ratio = min(1.0, max(0.1, speaking_duration / 15.0))

                content_score = round(content_score * participation_ratio, 2)
                argument_quality_score = round(argument_quality_score * participation_ratio, 2)
                rhetorical_score = round(rhetorical_score * participation_ratio, 2)
                logical_score = round(logical_score * participation_ratio, 2)
                dialectical_score = round(dialectical_score * participation_ratio, 2)
                topic_relevance_score = round(topic_relevance_score * participation_ratio, 2)
                delivery_score = round(delivery_score * min(participation_ratio, delivery_ratio), 2)
                grammar_score = round(grammar_score * participation_ratio, 2)

            # 3.5 LLM Qualitative Feedback (retrieved from concurrent pool)
            llm_feedback, llm_feedback_error = feedback_map.get(pid, (None, None))

            # 3.6 Overall Score
            overall_score = (
                content_score * 0.50 +
                delivery_score * 0.15 +
                grammar_score * 0.10
            ) / 0.75

            # Topic relevance gate
            relevance_multiplier = 0.50 + 0.50 * (topic_relevance_score / 10.0)
            overall_score *= relevance_multiplier

            # Interruption penalty
            interruption_count = interruptions_by_speaker.get(pid, 0)
            interruption_penalty = min(interruption_count * 0.1, 0.5)

            final_score = max(0.0, min(10.0, overall_score - interruption_penalty))

            # Sample size scaling on final score if speech was limited
            if word_count < 25:
                final_score = round(final_score * min(1.0, max(0.1, word_count / 25.0)), 2)

            results.append({
                "participant_id": pid,
                "speaker_name": participant["speaker_name"],
                "email": participant.get("email"),
                "content_score": round(content_score, 2),
                "argument_quality": argument_quality_score,
                "sub_scores": {
                    "rhetorical_quality": rhetorical_score,
                    "logical_quality": logical_score,
                    "dialectical_quality": dialectical_score,
                    "combined_quality": argument_quality_score
                },
                "topic_relevance_score": round(topic_relevance_score, 2),
                "delivery_score": round(delivery_score, 2),
                "grammar_score": grammar_score,
                "grammar_analysis": grammar_result["grammar_analysis"],
                "interruption_count": interruption_count,
                "interruption_penalty": round(interruption_penalty, 2),
                "repetition_penalty": repetition_result["repetition_penalty"],
                "overall_score": round(final_score, 2),
                "llm_feedback": llm_feedback,
                "llm_feedback_error": llm_feedback_error
            })

        return {
            "session_id": session_id,
            "room_id": session_id,
            "topic": topic,
            "interaction_summary": {
                "total_speaking_time": interaction["total_speaking_time"],
                "overlap_seconds": interaction["overlap_seconds"],
                "interruption_events": interaction["interruption_events"]
            },
            "participants": results
        }

    # Backward compatibility helper
    def evaluate(
        self,
        topic: str,
        transcript: str,
        delivery_score: float = 7.0,
        speech_rate_wpm: int = 140,
        pause_ratio: float = 0.15,
        filler_count: int = 0
    ) -> Dict[str, Any]:
        """Backward-compatible single-participant evaluate method."""
        fake_session = [{
            "participant_id": "single_speaker",
            "speaker_name": "Speaker",
            "transcript": transcript,
            "voice_features": {
                "speech_rate_wpm": float(speech_rate_wpm),
                "pause_ratio": float(pause_ratio),
                "filler_count": filler_count,
                "energy_stability": 0.5,
                "pitch_variation": 250.0
            },
            "segments": [{
                "speaker_id": "single_speaker",
                "start": 0.0,
                "end": 10.0,
                "text": transcript
            }]
        }]
        res = self.evaluate_session("direct_eval", topic, fake_session)
        p_res = res["participants"][0] if res["participants"] else {}
        return p_res