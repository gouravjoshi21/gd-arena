import librosa
import numpy as np

def get_voice_features(wav_path, segments):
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

        # ── 3. Filler Count ──
        fillers = ["um", "uh", "like", "you know", "hmm", "er", "ah"]
        full_text = " ".join(
            seg["text"].lower() for seg in segments
        )
        filler_count = sum(
            full_text.count(f) for f in fillers
        )

        # ── 4. Energy Stability ──
        rms = librosa.feature.rms(y=y)[0]
        energy_stability = round(
            float(1 - (np.std(rms) / (np.mean(rms) + 1e-6))), 2
        )
        energy_stability = max(0.0, min(1.0, energy_stability))

        # ── 5. Pitch Variation ──
        pitches, magnitudes = librosa.piptrack(y=y, sr=sr)
        pitch_values = pitches[magnitudes > np.median(magnitudes)]
        pitch_variation = round(
            float(np.std(pitch_values)) if len(pitch_values) > 0 else 0, 2
        )

        # ── 6. Delivery Confidence Score ──
        # Speech Rate Score (ideal: 110-160 WPM)
        if 110 <= speech_rate_wpm <= 160:
            speech_rate_score = 100
        elif speech_rate_wpm < 110:
            speech_rate_score = max(0, int(speech_rate_wpm / 110 * 100))
        else:
            speech_rate_score = max(0, int((200 - speech_rate_wpm) / 40 * 100))

        # Pause Score (ideal: < 20%)
        pause_score = max(0, int((1 - pause_ratio / 0.20) * 100)) if pause_ratio < 0.20 else 0

        # Filler Score (less fillers = better)
        filler_score = max(0, 100 - (filler_count * 10))

        # Energy Score
        energy_score = int(energy_stability * 100)

        # Pitch Score (moderate variation is good)
        if 10 <= pitch_variation <= 50:
            pitch_score = 100
        elif pitch_variation < 10:
            pitch_score = int(pitch_variation / 10 * 100)
        else:
            pitch_score = max(0, int((100 - pitch_variation) / 50 * 100))

        # Final delivery confidence score
        delivery_confidence_score = int(
            speech_rate_score * 0.30 +
            pause_score       * 0.25 +
            filler_score      * 0.20 +
            energy_score      * 0.15 +
            pitch_score       * 0.10
        )

        return {
            "delivery_confidence_score": delivery_confidence_score,
            "speech_rate_wpm": speech_rate_wpm,
            "pause_ratio": pause_ratio,
            "filler_count": filler_count,
            "energy_stability": energy_stability,
            "pitch_variation": pitch_variation
        }

    except Exception as e:
        print(f"⚠️ Voice features failed: {e}")
        return {
            "delivery_confidence_score": 0,
            "speech_rate_wpm": 0,
            "pause_ratio": 0,
            "filler_count": 0,
            "energy_stability": 0,
            "pitch_variation": 0
        }
