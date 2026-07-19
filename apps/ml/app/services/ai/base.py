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
