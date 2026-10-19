import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_ENV: str = os.getenv("APP_ENV", "development")
    
    # WHISPERX MODEL
    WHISPER_MODEL: str = "medium"
    COMPUTE_TYPE: str = "float32"
    
    # REMOTE ML SERVER (For development proxying)
    REMOTE_ML_API_URL: str = "http://localhost:8000"
    
    # ARGUMENT QUALITY MODEL
    ARGUMENT_MODEL_PATH: str = ""
    
    # ALIGNMENT LANGUAGE CONFIG
    SUPPORTED_ALIGN_LANGUAGES: list[str] = [
        "en", "fr", "de", "es", "it",
        "ja", "zh", "nl", "uk", "pt"
    ]
    
    CUSTOM_ALIGN_MODELS: dict[str, str] = {
        "hi": "theainerd/Wav2Vec2-large-xlsr-hindi",
        "pa": "harveen-chadha/wav2vec2-large-xlsr-53-punjabi",
        "ur": "kingabzpro/wav2vec2-large-xlsr-53-urdu",
        "ar": "othrif/wav2vec2-large-xlsr-arabic",
        "ru": "bond005/wav2vec2-large-xlsr-53-russian",
        "ko": "kresnik/wav2vec2-large-xlsr-korean",
        "bn": "arijitx/wav2vec2-large-xlsr-bengali"
    }

    # STREAMING & MODERATION CONFIG
    MODERATION_WINDOW_SECONDS: float = 2.5
    MODERATION_THRESHOLD: float = 0.70
    MAX_MODERATION_QUEUE_SIZE: int = 100
    MAX_TRANSCRIPTION_QUEUE_SIZE: int = 50
    MAX_CONCURRENT_TRANSCRIPTIONS: int = 2
    MAX_CONCURRENT_MODERATIONS: int = 4
    VAD_SILENCE_TIMEOUT_S: float = 1.8
    SENTENCE_MIN_DURATION_S: float = 3.0
    SENTENCE_MAX_DURATION_S: float = 8.0

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
print("APP_ENV =", settings.APP_ENV)
print("ARGUMENT_MODEL_PATH =", repr(settings.ARGUMENT_MODEL_PATH))
