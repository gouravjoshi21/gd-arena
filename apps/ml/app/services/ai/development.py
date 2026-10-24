import requests

from app.services.ai.base import BaseAIService
from app.config.settings import settings


class DevelopmentAIService(BaseAIService):

    def __init__(self):
        print(f"Initializing Development Proxy Service -> {settings.REMOTE_ML_API_URL}")
        self._local_asr_model = None
        # In local development environment, default to local CPU ASR if remote host is production-ml-server
        self._remote_offline = ("production-ml-server" in settings.REMOTE_ML_API_URL)

    def _get_local_asr(self):
        if self._local_asr_model is None:
            try:
                from faster_whisper import WhisperModel
                self._local_asr_model = WhisperModel("base", device="cpu", compute_type="int8")
            except Exception as e:
                print(f"Notice: local faster_whisper initialization: {e}")
        return self._local_asr_model

    def _local_transcribe(self, audio_path: str) -> dict:
        local_model = self._get_local_asr()
        if local_model is not None:
            try:
                import wave, numpy as np, torch, torchaudio
                with wave.open(audio_path, 'rb') as wf:
                    ch = wf.getnchannels()
                    sr = wf.getframerate()
                    frames = wf.readframes(wf.getnframes())
                pcm = np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0
                if ch > 1:
                    pcm = pcm[::ch]
                if sr != 16000:
                    t_pcm = torch.from_numpy(pcm).unsqueeze(0)
                    pcm_16 = torchaudio.functional.resample(t_pcm, sr, 16000).squeeze(0).numpy()
                else:
                    pcm_16 = pcm

                segments, info = local_model.transcribe(pcm_16, beam_size=1)
                seg_list = []
                full_text = []
                for s in segments:
                    txt = s.text.strip()
                    if txt:
                        seg_list.append({"start": round(s.start, 2), "end": round(s.end, 2), "text": txt})
                        full_text.append(txt)

                transcript = " ".join(full_text).strip()
                segment_texts = [s["text"] for s in seg_list]
                abusive_results = self.detect_abusive_language(segment_texts)
                for s, ab in zip(seg_list, abusive_results):
                    s["abusive_language"] = ab
                abusive_count = sum(1 for ab in abusive_results if ab.get("detected") or ab.get("flagged"))

                return {
                    "detected_language": info.language,
                    "translated_language": "en",
                    "transcript_language": "en",
                    "segments": seg_list,
                    "transcript": transcript,
                    "abusive_language_summary": {
                        "detected": abusive_count > 0,
                        "count": abusive_count
                    },
                    "voice_features": {},
                    "execution_stats": {"mode": "local_cpu_faster_whisper"}
                }
            except Exception as local_err:
                print(f"Local ASR fallback failed: {local_err}")

        return self._get_mock_data()

    def process_audio(self, audio_path: str) -> dict:
        remote_url = settings.REMOTE_ML_API_URL.rstrip('/') if settings.REMOTE_ML_API_URL else ""
        whisper_data = None

        if remote_url and not getattr(self, "_remote_offline", False):
            try:
                import os
                # 1. Try dedicated lightweight /whisper endpoint first
                target_url = f"{remote_url}/whisper"
                with open(audio_path, 'rb') as f:
                    files = {'file': (os.path.basename(audio_path), f, 'audio/wav')}
                    response = requests.post(target_url, files=files, timeout=3.0)

                # Fallback to /transcribe if /whisper not found (404)
                if response.status_code == 404:
                    with open(audio_path, 'rb') as f:
                        files = {'file': (os.path.basename(audio_path), f, 'audio/wav')}
                        response = requests.post(f"{remote_url}/transcribe", files=files, timeout=3.0)

                if response.status_code == 200:
                    result_json = response.json()
                    if result_json.get("success") and "data" in result_json and result_json["data"]:
                        whisper_data = result_json["data"]
                    else:
                        print(f"⚠️ Remote Whisper returned error: {result_json.get('message')}")
                        self._remote_offline = True
                else:
                    print(f"⚠️ Remote Whisper HTTP {response.status_code}: {response.text[:200]}")
                    self._remote_offline = True
            except Exception as e:
                print(f"⚠️ Remote GPU Whisper offline ({e}). Using fast local fallback.")
                self._remote_offline = True

        # If remote GPU Whisper succeeded, compute local voice features & moderation
        if whisper_data is not None:
            raw_text = whisper_data.get("transcript") or " ".join(
                s.get("text", "") for s in whisper_data.get("segments", [])
            ).strip()
            segments = whisper_data.get("segments", [])
            det_lang = whisper_data.get("detected_language") or "en"
            trans_lang = whisper_data.get("translated_language") or "en"

            # 1. Compute Voice Features locally
            voice_features = whisper_data.get("voice_features")
            if not voice_features:
                try:
                    from app.services.voice_features import get_voice_features
                    voice_features = get_voice_features(audio_path, segments)
                except Exception as vf_err:
                    print(f"Local voice features computation notice: {vf_err}")
                    voice_features = {}

            # 2. Compute Abusive Language detection locally
            abusive_summary = whisper_data.get("abusive_language_summary")
            if not abusive_summary:
                try:
                    segment_texts = [s.get("text", "") for s in segments if s.get("text")]
                    abusive_results = self.detect_abusive_language(segment_texts)
                    for s, ab in zip(segments, abusive_results):
                        s["abusive_language"] = ab
                    abusive_count = sum(1 for ab in abusive_results if ab.get("detected") or ab.get("flagged"))
                    abusive_summary = {
                        "detected": abusive_count > 0,
                        "count": abusive_count
                    }
                except Exception as ab_err:
                    print(f"Local abusive detection notice: {ab_err}")
                    abusive_summary = {"detected": False, "count": 0}

            return {
                "detected_language": det_lang,
                "translated_language": trans_lang,
                "transcript_language": "en" if trans_lang == "en" else det_lang,
                "transcript": raw_text,
                "segments": segments,
                "voice_features": voice_features,
                "abusive_language_summary": abusive_summary,
                "execution_stats": {"mode": "remote_gpu_whisper"}
            }

        return self._local_transcribe(audio_path)

    def _get_mock_data(self) -> dict:
        return {
            "detected_language": "en",
            "translated_language": "en",
            "transcript": "This is a fallback mock due to remote server failure.",
            "segments": [
                {
                    "text": "This is a fallback mock due to remote server failure.",
                    "start": 0.0,
                    "end": 2.5,
                    "abusive_language": {
                        "detected": False,
                        "flagged": False,
                        "score": 0.0
                    }
                }
            ],
            "abusive_language_summary": {
                "detected": False,
                "count": 0
            },
            "execution_stats": {
                "remote_load_audio_s": 0.0,
                "remote_transcription_s": 0.0,
                "remote_translation_s": 0.0,
                "remote_alignment_s": 0.0,
                "remote_voice_features_s": 0.0,
                "remote_abusive_language_s": 0.0
            },
            "voice_features": {
                "delivery_confidence_score": 0,
                "speech_rate_wpm": 0,
                "pause_ratio": 0.0,
                "filler_count": 0,
                "energy_stability": 0.0,
                "pitch_variation": 0.0
            }
        }

    def detect_abusive_language(self, texts: list[str]) -> list[dict]:
        from app.services.moderation.abusive_language import get_abusive_detector
        detector = get_abusive_detector()
        results = []
        for t in texts:
            res = detector.detect_text(t)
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
