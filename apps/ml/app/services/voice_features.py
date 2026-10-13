import re

import librosa
import numpy as np

# Filler words/phrases. Matched as whole words so "number" does not count as "um"
# and "likely" does not count as "like".
FILLERS = ["um", "uh", "like", "you know", "hmm", "er", "ah"]
_FILLER_PATTERN = re.compile(
    r"\b(?:" + "|".join(re.escape(f) for f in FILLERS) + r")\b"
)


def get_voice_features(wav_path, segments):
    """
    Returns exactly five voice features:
      speech_rate_wpm, pause_ratio, filler_count, energy_stability, pitch_variation
    """
    try:
        # Load audio with librosa
        y, sr = librosa.load(wav_path, sr=None)
        duration = librosa.get_duration(y=y, sr=sr)

        # ── 1. Speech Rate (WPM) ──
        total_words = sum(
            len(seg["text"].split()) for seg in segments
        )
        total_speech_time = sum(
            seg["end"] - seg["start"] for seg in segments
        )
        speech_rate_wpm = int(
            (total_words / total_speech_time * 60)
            if total_speech_time > 0 else 0
        )

        # ── 2. Pause Ratio ──
        pause_duration = duration - total_speech_time
        pause_ratio = round(
            pause_duration / duration if duration > 0 else 0, 2
        )
        pause_ratio = max(0.0, min(1.0, pause_ratio))

        # ── 3. Filler Count ──
        full_text = " ".join(
            seg["text"].lower() for seg in segments
        )
        filler_count = len(_FILLER_PATTERN.findall(full_text))

        # ── 4. Energy Stability & 5. Pitch Variation ──
        if len(y) < 512:
            energy_stability = 1.0
            pitch_variation = 0.0
        else:
            n_fft = min(2048, len(y))
            rms = librosa.feature.rms(y=y, frame_length=n_fft)[0]
            energy_stability = round(
                float(1 - (np.std(rms) / (np.mean(rms) + 1e-6))), 2
            )
            energy_stability = max(0.0, min(1.0, energy_stability))

            pitches, magnitudes = librosa.piptrack(y=y, sr=sr, n_fft=n_fft)
            pitch_values = pitches[magnitudes > np.median(magnitudes)]
            pitch_variation = round(
                float(np.std(pitch_values)) if len(pitch_values) > 0 else 0, 2
            )

        return {
            "speech_rate_wpm": speech_rate_wpm,
            "pause_ratio": pause_ratio,
            "filler_count": filler_count,
            "energy_stability": energy_stability,
            "pitch_variation": pitch_variation
        }

    except Exception as e:
        print(f"⚠️ Voice features failed: {e}")
        return {
            "speech_rate_wpm": 0,
            "pause_ratio": 0,
            "filler_count": 0,
            "energy_stability": 0,
            "pitch_variation": 0
        }