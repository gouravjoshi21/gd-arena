import time
import re
import numpy as np
from typing import Optional, List, Dict, Tuple
from app.config.settings import settings

# Multilingual offensive keyword patterns for immediate low-latency detection across GD languages
# (Hindi, Punjabi, Spanish, French, German, Urdu)
MULTILINGUAL_OFFENSIVE_PATTERNS = [
    # English high-severity
    r"\b(idiot|stupid|bastard|bitch|asshole|shut up|moron|cunt|fuck|fucking|shit|bullshit|trash|worthless)\b",
    # Hindi / Urdu
    r"\b(kutta|kamine|harami|bhosadi|chutiya|chutiye|madarchod|behenchod|gandu|ullu ke patthe|saale|kamina)\b",
    # Punjabi
    r"\b(kuttiya|kanjar|khotey|gadhe|bhadwe)\b",
    # Spanish
    r"\b(mierda|puta|puto|pendejo|pendeja|cabron|estupido|imbecil|maricon)\b",
    # French
    r"\b(merde|connard|putain|salope|idiot|imbecile)\b",
    # German
    r"\b(scheisse|arschloch|schlampe|idiot|dummschwaetzer)\b"
]

COMPILED_MULTILINGUAL_PATTERNS = [
    re.compile(pattern, re.IGNORECASE) for pattern in MULTILINGUAL_OFFENSIVE_PATTERNS
]


class AbusiveLanguageDetector:
    """
    Low-latency abusive-language detector optimized for streaming audio in GD Arena.
    - Uses quantized ONNX MiniLMv2 for fast CPU inference (~5-15ms).
    - Integrates ASR confidence to prevent flagging purely on uncertain speech recognition.
    - Supports multilingual keyword heuristics alongside translated text evaluation.
    - Prevents duplicate alerts when consecutive speech windows overlap.
    """

    def __init__(self):
        self.threshold = getattr(settings, "MODERATION_THRESHOLD", 0.70)
        self.tokenizer = None
        self.model = None
        self._model_loaded = False
        self._load_attempted = False
        self._alert_history: Dict[Tuple[str, str], List[Tuple[float, str]]] = {}

    def _load_model(self):
        """Lazy load the ONNX model so import time remains fast."""
        if self._load_attempted:
            return
        self._load_attempted = True

        try:
            from transformers import AutoTokenizer
            from optimum.onnxruntime import ORTModelForSequenceClassification

            print("Loading ONNX abusive language model: minuva/MiniLMv2-toxic-jigsaw-onnx...")
            self.tokenizer = AutoTokenizer.from_pretrained(
                "minuva/MiniLMv2-toxic-jigsaw-onnx",
                use_fast=True,
                model_max_length=256,
                truncation=True,
                padding="max_length"
            )

            self.model = ORTModelForSequenceClassification.from_pretrained(
                "minuva/MiniLMv2-toxic-jigsaw-onnx",
                file_name="model_optimized_quantized.onnx",
                provider="CPUExecutionProvider"
            )
            self._model_loaded = True
            print("Abusive language model loaded successfully!")

        except Exception as e:
            print(f"Warning: Could not load ONNX model ({e}). Using pattern fallback.")
            self._model_loaded = False

    def detect_text(
        self,
        text: str,
        asr_confidence: float = 1.0,
        detected_language: str = "en",
        translated_text: Optional[str] = None
    ) -> Dict:
        """
        Evaluates a single text snippet for abusive content.
        
        Args:
            text: Spoken text (or transcript snippet)
            asr_confidence: Confidence from ASR (0.0 to 1.0)
            detected_language: ISO language code (e.g. 'en', 'hi', 'es')
            translated_text: Optional English translation of foreign text
        
        Returns:
            Dict containing:
                - flagged (bool)
                - score (float: 0.0 - 1.0)
                - confidence (float: 0.0 - 1.0)
                - uncertainty (float: 0.0 - 1.0)
                - flagged_text (str)
                - is_uncertain_asr (bool)
                - detected_language (str)
        """
        if not text or not text.strip():
            return {
                "detected": False,
                "flagged": False,
                "score": 0.0,
                "confidence": 1.0,
                "uncertainty": 0.0,
                "flagged_text": "",
                "is_uncertain_asr": False,
                "detected_language": detected_language
            }

        # 1. Fast Multilingual Pattern Check (Immediate low latency layer)
        text_lower = text.lower()
        for pattern in COMPILED_MULTILINGUAL_PATTERNS:
            match = pattern.search(text_lower)
            if match:
                matched_word = match.group(0)
                # If ASR confidence is very low, do not immediately declare abuse
                is_uncertain = asr_confidence < 0.50
                effective_score = 0.92 if not is_uncertain else 0.45
                confidence = round(float(asr_confidence * 0.90), 4)
                uncertainty = round(1.0 - confidence, 4)
                flagged = not is_uncertain

                return {
                    "detected": flagged,
                    "flagged": flagged,
                    "score": effective_score,
                    "confidence": confidence,
                    "uncertainty": uncertainty,
                    "flagged_text": matched_word,
                    "is_uncertain_asr": is_uncertain,
                    "detected_language": detected_language,
                    "rule": "pattern_match"
                }

        # 2. Select text for ONNX model (prioritize English translated text if speech was non-English)
        eval_text = translated_text if (detected_language != "en" and translated_text) else text

        self._load_model()

        if self.model is not None and self.tokenizer is not None:
            try:
                inputs = self.tokenizer(
                    [eval_text],
                    return_tensors="np",
                    padding=True,
                    truncation=True,
                    max_length=256
                )
                outputs = self.model(**inputs)
                logits = outputs.logits
                raw_score = float(1 / (1 + np.exp(-logits[0][0])))
            except Exception as e:
                print(f"ONNX inference error: {e}")
                raw_score = 0.0
        else:
            raw_score = 0.0

        # Model confidence: how decisively far it is from the ambiguous 0.50 boundary
        model_certainty = float(min(1.0, abs(raw_score - 0.50) * 2.0))
        # Total combined confidence accounts for ASR quality
        combined_confidence = round(float(asr_confidence * model_certainty), 4)
        uncertainty = round(1.0 - combined_confidence, 4)

        # Do NOT flag solely on uncertain ASR (requirement 2)
        is_uncertain = asr_confidence < 0.55 or uncertainty > 0.65
        flagged = (raw_score >= self.threshold) and not is_uncertain

        return {
            "detected": flagged,
            "flagged": flagged,
            "score": round(raw_score, 4),
            "confidence": combined_confidence,
            "uncertainty": uncertainty,
            "flagged_text": eval_text if flagged else "",
            "is_uncertain_asr": is_uncertain,
            "detected_language": detected_language,
            "rule": "model_classification"
        }

    def check_and_deduplicate(
        self,
        room_id: str,
        participant_id: str,
        text: str,
        asr_confidence: float = 1.0,
        detected_language: str = "en",
        translated_text: Optional[str] = None,
        detection_timestamp: Optional[float] = None
    ) -> Optional[Dict]:
        """
        Runs detection and suppresses duplicate alerts when adjacent windows overlap.
        Returns the moderation result dict if flagged and NOT a duplicate, else None (or unflagged result).
        """
        now = detection_timestamp or time.time()
        result = self.detect_text(
            text=text,
            asr_confidence=asr_confidence,
            detected_language=detected_language,
            translated_text=translated_text
        )

        result["room_id"] = room_id
        result["participant_id"] = participant_id
        result["detection_timestamp"] = now

        if not result["flagged"]:
            result["is_duplicate"] = False
            return result

        # Check for duplicate alerts within adjacent window history (last 6 seconds)
        key = (room_id, participant_id)
        if key not in self._alert_history:
            self._alert_history[key] = []

        # Prune alerts older than 10 seconds
        self._alert_history[key] = [
            (ts, msg) for (ts, msg) in self._alert_history[key] if (now - ts) <= 10.0
        ]

        flagged_words = set(re.findall(r"\w+", result["flagged_text"].lower()))
        for past_ts, past_msg in self._alert_history[key]:
            past_words = set(re.findall(r"\w+", past_msg.lower()))
            # If the same abusive words occurred in the last 6 seconds
            if flagged_words and past_words and (flagged_words.issubset(past_words) or past_words.issubset(flagged_words)):
                result["is_duplicate"] = True
                result["flagged"] = False  # Suppress duplicate alert emission
                return result

        # Not a duplicate: record alert
        self._alert_history[key].append((now, result["flagged_text"]))
        result["is_duplicate"] = False
        return result

    def clear_room_history(self, room_id: str):
        """Cleans up alert history for a room."""
        keys_to_delete = [k for k in self._alert_history if k[0] == room_id]
        for k in keys_to_delete:
            del self._alert_history[k]


_detector_instance = None

def get_abusive_detector() -> AbusiveLanguageDetector:
    global _detector_instance
    if _detector_instance is None:
        _detector_instance = AbusiveLanguageDetector()
    return _detector_instance

