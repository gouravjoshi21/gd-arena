from abc import ABC, abstractmethod

class BaseAIService(ABC):
    @abstractmethod
    def process_audio(self, audio_path: str) -> dict:
        """
        Process the audio file and return transcription results.
        Returns a dictionary with:
        - detected_language: str
        - transcript: str
        - segments: list
        """
        pass

    def transcribe_only(self, audio_path: str) -> dict:
        """
        Pure Whisper transcription. Default implementation calls process_audio.
        """
        return self.process_audio(audio_path)
