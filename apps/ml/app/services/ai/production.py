import torch
import whisperx
import numpy as np

from optimum.onnxruntime import ORTModelForSequenceClassification
from transformers import AutoTokenizer

from app.config.settings import settings
from app.services.ai.base import BaseAIService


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

        print(
            f"Initializing Production AIService on Device: {self.device}"
        )

        # ----------------------------------------------------
        # WhisperX Model
        # ----------------------------------------------------

        print("Loading WhisperX model...")

        self.model = whisperx.load_model(
            settings.WHISPER_MODEL,
            device=self.device,
            compute_type=settings.COMPUTE_TYPE,
            asr_options={"beam_size": 1}
        )

        print("WhisperX model loaded successfully!")

        # ----------------------------------------------------
        # Abusive Language Detection Model
        # ----------------------------------------------------

        print("Loading abusive language model...")

        self.abusive_tokenizer = AutoTokenizer.from_pretrained(
            "minuva/MiniLMv2-toxic-jigsaw-onnx",
            use_fast=True,
            model_max_length=256,
            truncation=True,
            padding="max_length"
        )

        self.abusive_model = ORTModelForSequenceClassification.from_pretrained(
            "minuva/MiniLMv2-toxic-jigsaw-onnx",
            file_name="model_optimized_quantized.onnx",
            provider="CPUExecutionProvider"
        )

        print(
            "Abusive language model loaded successfully!"
        )


    # ========================================================
    # LOAD AUDIO
    # ========================================================

    def load_audio(self, audio_path: str):

        return whisperx.load_audio(audio_path)


    # ========================================================
    # ALIGNMENT
    # ========================================================

    def align(self, result, audio):

        language = result["language"]

        try:

            # ------------------------------------------------
            # Built-in alignment languages
            # ------------------------------------------------

            if language in settings.SUPPORTED_ALIGN_LANGUAGES:

                print(
                    f"Running built-in alignment for: {language}"
                )

                model_a, metadata = whisperx.load_align_model(
                    language_code=language,
                    device=self.device
                )

            # ------------------------------------------------
            # Custom alignment languages
            # ------------------------------------------------

            elif language in settings.CUSTOM_ALIGN_MODELS:

                print(
                    f"Running custom alignment for: {language}"
                )

                model_a, metadata = whisperx.load_align_model(
                    language_code=language,
                    model_name=settings.CUSTOM_ALIGN_MODELS[language],
                    device=self.device
                )

            # ------------------------------------------------
            # No alignment model available
            # ------------------------------------------------

            else:

                print(
                    f"No alignment model for '{language}' — skipping"
                )

                return result

            # ------------------------------------------------
            # Perform alignment
            # ------------------------------------------------

            result = whisperx.align(
                result["segments"],
                model_a,
                metadata,
                audio,
                self.device
            )

            print(
                f"Alignment Complete for: {language}"
            )

            # ------------------------------------------------
            # Free alignment model memory
            # ------------------------------------------------

            del model_a

            if torch.cuda.is_available():
                torch.cuda.empty_cache()

            return result

        except Exception as e:

            print(
                f"Alignment failed: {str(e)} — "
                f"continuing without alignment"
            )

            return result


    # ========================================================
    # ABUSIVE LANGUAGE DETECTION
    # ========================================================

    def detect_abusive_language(self, texts):

        """
        Detect toxic/abusive language in transcript segments.

        The model returns a toxicity probability between 0 and 1.

        Threshold:
            >= 0.70 -> abusive/toxic detected
            <  0.70 -> not detected
        """

        # ----------------------------------------------------
        # No text
        # ----------------------------------------------------

        if not texts:
            return []

        # ----------------------------------------------------
        # Tokenize transcript segments
        # ----------------------------------------------------

        inputs = self.abusive_tokenizer(
            texts,
            return_tensors="np",
            padding=True,
            truncation=True,
            max_length=256
        )

        # ----------------------------------------------------
        # Run ONNX model
        # ----------------------------------------------------

        outputs = self.abusive_model(**inputs)

        # ----------------------------------------------------
        # Convert logits to probabilities
        # ----------------------------------------------------

        scores = 1 / (1 + np.exp(-outputs.logits))

        results = []

        # ----------------------------------------------------
        # Process each segment
        # ----------------------------------------------------

        for score in scores:

            # First output = toxic score
            toxic_score = float(score[0])

            results.append(
                {
                    "detected": toxic_score >= 0.70,
                    "score": round(toxic_score, 4)
                }
            )

        return results


    # ========================================================
    # PROCESS AUDIO
    # ========================================================

    def process_audio(self, audio_path: str) -> dict:

        import time

        from app.services.voice_features import get_voice_features

        execution_stats = {}


        # ====================================================
        # Step 3 - Load Audio
        # ====================================================

        t0 = time.time()

        audio = self.load_audio(audio_path)

        execution_stats["load_audio_s"] = round(
            time.time() - t0,
            3
        )


        # ====================================================
        # Step 4 - Detect Language and Transcribe
        # ====================================================

        t0 = time.time()

        print("\nStarting Transcription...")

        result_original = self.model.transcribe(
            audio,
            language=None,
            batch_size=16
        )

        detected_language = result_original["language"]

        print(
            f"Detected Language: {detected_language}"
        )

        execution_stats["transcription_s"] = round(
            time.time() - t0,
            3
        )


        # ====================================================
        # Step 5 - Translate to English if Needed
        # ====================================================

        time_translate = 0

        translated_language = detected_language

        if detected_language != "en":

            print(
                f"Translating from {detected_language} to English..."
            )

            t0 = time.time()

            result = self.model.transcribe(
                audio,
                language=None,
                batch_size=16,
                task="translate"
            )

            result["language"] = "en"

            translated_language = "en"

            time_translate = time.time() - t0

            print("Translation Complete")

        else:

            result = result_original

            print(
                "Already English — skipping translation"
            )

        execution_stats["translation_s"] = round(
            time_translate,
            3
        )


        # ====================================================
        # Step 6 - Alignment
        # ====================================================

        t0 = time.time()

        aligned_result = self.align(
            result,
            audio
        )

        execution_stats["alignment_s"] = round(
            time.time() - t0,
            3
        )


        # ====================================================
        # Step 7 - Build Segments
        # ====================================================

        segments = [

            {
                "start": round(
                    seg["start"],
                    2
                ),

                "end": round(
                    seg["end"],
                    2
                ),

                "text": seg["text"].strip()
            }

            for seg in aligned_result["segments"]
        ]


        # ====================================================
        # Step 8 - Get Voice Features
        # ====================================================

        t0 = time.time()

        voice_features = get_voice_features(
            audio_path,
            segments
        )

        execution_stats["voice_features_s"] = round(
            time.time() - t0,
            3
        )


        # ====================================================
        # Create Full Transcript
        # ====================================================

        transcript = " ".join(
            [
                seg["text"]
                for seg in segments
            ]
        )


        # ====================================================
        # Step 9 - Abusive Language Detection
        # ====================================================

        t0 = time.time()

        print(
            "\nStarting abusive language detection..."
        )

        # Extract text from every segment
        segment_texts = [
            seg["text"]
            for seg in segments
        ]

        # Run toxicity model
        abusive_results = self.detect_abusive_language(
            segment_texts
        )

        # ----------------------------------------------------
        # Add result to every segment
        # ----------------------------------------------------

        for seg, abusive in zip(
            segments,
            abusive_results
        ):

            seg["abusive_language"] = abusive


        # ----------------------------------------------------
        # Count abusive segments
        # ----------------------------------------------------

        abusive_count = sum(
            1
            for result in abusive_results
            if result["detected"]
        )

        execution_stats["abusive_language_s"] = round(
            time.time() - t0,
            3
        )

        print(
            f"Abusive language detected in "
            f"{abusive_count} segment(s)"
        )


        # ====================================================
        # Step 10 - Final Response
        # ====================================================

        return {

            "detected_language": detected_language,

            "translated_language": translated_language,

            "transcript": transcript,

            "segments": segments,

            "abusive_language_summary": {

                "detected": abusive_count > 0,

                "count": abusive_count

            },

            "voice_features": voice_features,

            "execution_stats": execution_stats
        }
