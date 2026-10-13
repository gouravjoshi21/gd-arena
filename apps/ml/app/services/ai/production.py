import os
from app.core.cuda_utils import preload_cudnn
preload_cudnn()

import torch
import whisperx
import numpy as np

from app.config.settings import settings
from app.services.ai.base import BaseAIService
from app.services.moderation.abusive_language import get_abusive_detector


# ============================================================
# Monkeypatch torch.load
# ============================================================
# Bypasses the PyTorch 2.6+ weights_only security restriction
# which can break older libraries like pyannote.audio.
# ============================================================

_original_load = torch.load


def _unsafe_load(*args, **kwargs):
    kwargs["weights_only"] = False
    return _original_load(*args, **kwargs)


torch.load = _unsafe_load


# ============================================================
# Production AI Service
# ============================================================

class ProductionAIService(BaseAIService):

    # ========================================================
    # INIT
    # ========================================================

    def __init__(self):

        # ----------------------------------------------------
        # Device for WhisperX
        # ----------------------------------------------------

        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.device_index = int(os.environ.get("CUDA_DEVICE_INDEX", "0")) if self.device == "cuda" else 0

        print(
            f"Initializing Production AIService on Device: {self.device} (Index: {self.device_index})"
        )

        # ----------------------------------------------------
        # WhisperX Model
        # ----------------------------------------------------

        print("Loading WhisperX model...")

        self.model = whisperx.load_model(
            settings.WHISPER_MODEL,
            device=self.device,
            device_index=self.device_index,
            compute_type=settings.COMPUTE_TYPE,
            asr_options={"beam_size": 1}
        )

        print("WhisperX model loaded successfully!")

        # ----------------------------------------------------
        # Shared Abusive Language Detector Singleton
        # ----------------------------------------------------
        self._moderation_detector = get_abusive_detector()
        self._align_cache = {}

    @property
    def abusive_tokenizer(self):
        self._moderation_detector._load_model()
        return self._moderation_detector.tokenizer

    @property
    def abusive_model(self):
        self._moderation_detector._load_model()
        return self._moderation_detector.model

    # ========================================================
    # LOAD AUDIO
    # ========================================================

    def load_audio(self, audio_path: str):
        return whisperx.load_audio(audio_path)

    # ========================================================
    # ALIGNMENT
    # ========================================================

    def align(self, result, audio):
        language = result.get("language", "en")
        try:
            if language not in self._align_cache:
                if language in settings.SUPPORTED_ALIGN_LANGUAGES:
                    print(f"Loading alignment model for: {language}")
                    model_a, metadata = whisperx.load_align_model(
                        language_code=language,
                        device=self.device
                    )
                    self._align_cache[language] = (model_a, metadata)
                elif language in settings.CUSTOM_ALIGN_MODELS:
                    print(f"Loading custom alignment model for: {language}")
                    model_a, metadata = whisperx.load_align_model(
                        language_code=language,
                        model_name=settings.CUSTOM_ALIGN_MODELS[language],
                        device=self.device
                    )
                    self._align_cache[language] = (model_a, metadata)
                else:
                    print(f"No alignment model for '{language}' — skipping")
                    return result

            model_a, metadata = self._align_cache[language]
            result = whisperx.align(
                result["segments"],
                model_a,
                metadata,
                audio,
                self.device
            )
            print(f"Alignment Complete for: {language}")
            return result
        except Exception as e:
            print(f"Alignment failed: {str(e)} — continuing without alignment")
            return result

    # ========================================================
    # ABUSIVE LANGUAGE DETECTION
    # ========================================================

    def detect_abusive_language(self, texts: list[str]) -> list[dict]:
        """
        Detect toxic/abusive language in transcript segments.
        Uses shared ONNX MiniLMv2 detector singleton to prevent loading duplicate models.
        """
        if not texts:
            return []

        results = []
        for t in texts:
            res = self._moderation_detector.detect_text(t)
            is_detected = res.get("detected", res.get("flagged", False))
            results.append({
                "detected": is_detected,
                "flagged": is_detected,
                "score": round(res.get("score", 0.0), 4),
                "confidence": round(res.get("confidence", 1.0), 4),
                "uncertainty": round(res.get("uncertainty", 0.0), 4),
                "flagged_text": res.get("flagged_text", ""),
                "rule": res.get("rule", "model_classification")
            })
        return results

    # ========================================================
    # TRANSCRIBE ONLY (Whisper Only on GPU)
    # ========================================================

    def transcribe_only(self, audio_path: str) -> dict:
        """
        Pure WhisperX transcription on GPU:
        Runs WhisperX transcription, translation (if not en), and word/segment alignment.
        Skips voice features and abusive moderation for maximum speed.
        """
        import time

        t0 = time.time()
        audio = self.load_audio(audio_path)

        # Detect Language and Transcribe
        result_original = self.model.transcribe(
            audio,
            language=None,
            batch_size=16
        )
        detected_language = result_original.get("language", "en")
        translated_language = detected_language

        if detected_language != "en":
            try:
                result = self.model.transcribe(
                    audio,
                    language=detected_language,
                    batch_size=16,
                    task="translate"
                )
                result["language"] = "en"
                translated_language = "en"
            except Exception as e:
                print(f"Translation limitation encountered: {e}")
                result = result_original
        else:
            result = result_original

        # Build segments directly from Whisper transcription (super fast, sub-second response)
        raw_segments = result.get("segments", [])
        segments = [
            {
                "start": round(seg.get("start", 0.0), 2),
                "end": round(seg.get("end", 0.0), 2),
                "text": seg.get("text", "").strip()
            }
            for seg in raw_segments if seg.get("text", "").strip()
        ]
        if not segments and result.get("text"):
            segments = [{
                "start": 0.0,
                "end": 0.0,
                "text": result["text"].strip()
            }]

        transcript = " ".join([seg["text"] for seg in segments]).strip()

        return {
            "transcript": transcript,
            "detected_language": detected_language,
            "translated_language": translated_language,
            "segments": segments,
            "execution_stats": {"transcription_s": round(time.time() - t0, 3)}
        }

    # ========================================================
    # PROCESS AUDIO
    # ========================================================

    def process_audio(self, audio_path: str) -> dict:
        import time
        from app.services.voice_features import get_voice_features

        execution_stats = {}

        # Step 3 - Load Audio
        t0 = time.time()
        audio = self.load_audio(audio_path)
        execution_stats["load_audio_s"] = round(time.time() - t0, 3)

        # Step 4 - Detect Language and Transcribe
        t0 = time.time()
        print("\nStarting Transcription...")
        result_original = self.model.transcribe(
            audio,
            language=None,
            batch_size=16
        )
        detected_language = result_original["language"]
        print(f"Detected Language: {detected_language}")
        execution_stats["transcription_s"] = round(time.time() - t0, 3)

        # Step 5 - Translate to English if Needed
        time_translate = 0
        translated_language = detected_language
        limitation_notice = None
        if detected_language != "en":
            print(f"🔄 Translating from {detected_language} to English...")
            t0 = time.time()
            try:
                result = self.model.transcribe(
                    audio,
                    language=detected_language,
                    batch_size=16,
                    task="translate"
                )
                result["language"] = "en"
                translated_language = "en"
                time_translate = time.time() - t0
                print("✅ Translation Complete")
            except Exception as e:
                print(f"⚠️ Translation limitation encountered for '{detected_language}': {e}")
                limitation_notice = f"Whisper could not translate language '{detected_language}': {str(e)}"
                result = result_original
                translated_language = detected_language
        else:
            result = result_original
            print("Already English — skipping translation")
        execution_stats["translation_s"] = round(time_translate, 3)

        # Step 6 - Alignment
        t0 = time.time()
        aligned_result = self.align(result, audio)
        execution_stats["alignment_s"] = round(time.time() - t0, 3)

        # Step 7 - Build Segments
        segments = [
            {
                "start": round(seg["start"], 2),
                "end": round(seg["end"], 2),
                "text": seg["text"].strip()
            }
            for seg in aligned_result["segments"]
        ]

        # Step 8 - Get Voice Features
        t0 = time.time()
        voice_features = get_voice_features(audio_path, segments)
        execution_stats["voice_features_s"] = round(time.time() - t0, 3)

        # Create Full Transcript
        transcript = " ".join([seg["text"] for seg in segments])

        # Step 9 - Abusive Language Detection
        t0 = time.time()
        print("\nStarting abusive language detection...")
        segment_texts = [seg["text"] for seg in segments]
        abusive_results = self.detect_abusive_language(segment_texts)

        for seg, abusive in zip(segments, abusive_results):
            seg["abusive_language"] = abusive

        abusive_count = sum(1 for result in abusive_results if result.get("detected") or result.get("flagged"))
        execution_stats["abusive_language_s"] = round(time.time() - t0, 3)
        print(f"Abusive language detected in {abusive_count} segment(s)")

        # Step 10 - Final Response
        return {
            "detected_language": detected_language,
            "translated_language": translated_language,
            "transcript_language": "en" if translated_language == "en" else detected_language,
            "transcript": transcript,
            "segments": segments,
            "abusive_language_summary": {
                "detected": abusive_count > 0,
                "count": abusive_count
            },
            "voice_features": voice_features,
            "execution_stats": execution_stats,
            "limitation_notice": limitation_notice
        }
