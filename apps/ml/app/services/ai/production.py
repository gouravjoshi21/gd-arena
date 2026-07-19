import torch
import whisperx
from app.config.settings import settings
from app.services.ai.base import BaseAIService

# Monkeypatch torch.load to bypass the PyTorch 2.6+ weights_only security restriction
# which breaks older libraries like pyannote.audio when loading checkpoints.
_original_load = torch.load
def _unsafe_load(*args, **kwargs):
    kwargs['weights_only'] = False
    return _original_load(*args, **kwargs)
torch.load = _unsafe_load

class ProductionAIService(BaseAIService):
    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"Initializing Production AIService on Device: {self.device}")
        
        self.model = whisperx.load_model(
            settings.WHISPER_MODEL,
            device=self.device,
            compute_type=settings.COMPUTE_TYPE,
            asr_options={"beam_size": 1}
        )
        
    def load_audio(self, audio_path: str):
        return whisperx.load_audio(audio_path)
        
    def align(self, result, audio):
        language = result["language"]
        try:
            if language in settings.SUPPORTED_ALIGN_LANGUAGES:
                print(f"Running built-in alignment for: {language}")
                model_a, metadata = whisperx.load_align_model(
                    language_code=language,
                    device=self.device
                )
            elif language in settings.CUSTOM_ALIGN_MODELS:
                print(f"Running custom alignment for: {language}")
                model_a, metadata = whisperx.load_align_model(
                    language_code=language,
                    model_name=settings.CUSTOM_ALIGN_MODELS[language],
                    device=self.device
                )
            else:
                print(f" No alignment model for '{language}' — skipping")
                return result

            result = whisperx.align(
                result["segments"],
                model_a,
                metadata,
                audio,
                self.device
            )
            print(f" Alignment Complete for: {language}")

            del model_a
            if torch.cuda.is_available():
                torch.cuda.empty_cache()

            return result

        except Exception as e:
            print(f" Alignment failed: {str(e)} — continuing without alignment")
            return result
            
    def process_audio(self, audio_path: str) -> dict:
        import time
        from app.services.voice_features import get_voice_features
        
        execution_stats = {}
        
        # Step 3 - load audio
        t0 = time.time()
        audio = self.load_audio(audio_path)
        execution_stats["load_audio_s"] = round(time.time() - t0, 3)
        
        # Step 4 - detect language and transcribe
        t0 = time.time()
        print("\nStarting Transcription...")
        result_original = self.model.transcribe(
            audio,
            language=None,
            batch_size=16
        )
        detected_language = result_original["language"]
        print(f"✅ Detected Language: {detected_language}")
        execution_stats["transcription_s"] = round(time.time() - t0, 3)
        
        # Step 5 - translate to English if needed
        time_translate = 0
        translated_language = detected_language
        if detected_language != "en":
            print(f"🔄 Translating from {detected_language} to English...")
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
            print("✅ Translation Complete")
        else:
            result = result_original
            print(" Already English — skipping translation")
        execution_stats["translation_s"] = round(time_translate, 3)
        
        # Step 6 - alignment
        t0 = time.time()
        aligned_result = self.align(result, audio)
        execution_stats["alignment_s"] = round(time.time() - t0, 3)
        
        # Step 7 - build segments
        segments = [
            {
                "start": round(seg["start"], 2),
                "end": round(seg["end"], 2),
                "text": seg["text"].strip()
            }
            for seg in aligned_result["segments"]
        ]
        
        # Step 8 - get voice features
        t0 = time.time()
        voice_features = get_voice_features(audio_path, segments)
        execution_stats["voice_features_s"] = round(time.time() - t0, 3)
        
        transcript = " ".join([seg["text"] for seg in segments])
        
        return {
            "detected_language": detected_language,
            "translated_language": translated_language,
            "transcript": transcript,
            "segments": segments,
            "voice_features": voice_features,
            "execution_stats": execution_stats
        }
