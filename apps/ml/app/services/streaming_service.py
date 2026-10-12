import torch
import numpy as np
import torchaudio
from silero_vad import load_silero_vad, get_speech_timestamps
from app.services.turn_manager import clean_overlap


class StreamingAudioService:
    """
    Audio buffer utility supporting raw 48 kHz PCM ingestion,
    resampling to 16 kHz, and VAD-based speech filtering.
    """

    def __init__(self, buffer_duration: float = 3.0):
        self.input_sample_rate = 48000
        self.vad_sample_rate = 16000
        self.buffer_duration = buffer_duration
        self.vad_model = load_silero_vad()
        self.audio_buffer = torch.tensor([], dtype=torch.float32)
        self.last_processed_samples = 0

    def pcm_to_tensor(self, audio_bytes: bytes) -> torch.Tensor:
        audio = np.frombuffer(audio_bytes, dtype=np.int16).astype(np.float32) / 32768.0
        return torch.from_numpy(audio)

    def resample_to_16k(self, audio: torch.Tensor) -> torch.Tensor:
        if self.input_sample_rate == self.vad_sample_rate:
            return audio
        audio_2d = audio.unsqueeze(0)
        resampled = torchaudio.functional.resample(
            audio_2d,
            self.input_sample_rate,
            self.vad_sample_rate
        )
        return resampled.squeeze(0)

    def detect_speech(self, audio: torch.Tensor) -> bool:
        if audio.numel() < 512:
            return False
        timestamps = get_speech_timestamps(
            audio,
            self.vad_model,
            sampling_rate=self.vad_sample_rate
        )
        return len(timestamps) > 0

    def add_audio_chunk(self, audio_bytes: bytes) -> torch.Tensor | None:
        audio = self.pcm_to_tensor(audio_bytes)
        audio_16k = self.resample_to_16k(audio)
        self.audio_buffer = torch.cat([self.audio_buffer, audio_16k])

        required_samples = int(self.buffer_duration * self.vad_sample_rate)
        if self.audio_buffer.numel() < required_samples:
            return None

        new_audio = self.audio_buffer[self.last_processed_samples:]
        if new_audio.numel() < required_samples:
            return None

        output_audio = new_audio[:required_samples]
        self.last_processed_samples += required_samples

        if not self.detect_speech(output_audio):
            return None

        return output_audio

    def reset(self):
        self.audio_buffer = torch.tensor([], dtype=torch.float32)
        self.last_processed_samples = 0


__all__ = ["StreamingAudioService", "clean_overlap"]

