import requests

from app.services.ai.base import BaseAIService
from app.config.settings import settings


class DevelopmentAIService(BaseAIService):

    def __init__(self):
        print(
            f"Initializing Development Proxy Service -> "
            f"{settings.REMOTE_ML_API_URL}"
        )

    def process_audio(self, audio_path: str) -> dict:

        print(
            f"Proxying audio processing to "
            f"{settings.REMOTE_ML_API_URL} for {audio_path}"
        )

        try:

            url = (
                f"{settings.REMOTE_ML_API_URL.rstrip('/')}"
                f"/transcribe"
            )

            with open(audio_path, "rb") as f:

                import os

                # Send local WAV file to remote production ML server
                files = {
                    "file": (
                        os.path.basename(audio_path),
                        f,
                        "audio/wav"
                    )
                }

                response = requests.post(
                    url,
                    files=files,
                    timeout=600
                )

            response.raise_for_status()

            result_json = response.json()

            if (
                result_json.get("success")
                and "data" in result_json
            ):

                data = result_json["data"]

                # ------------------------------------------------
                # Remote execution stats
                # ------------------------------------------------

                remote_stats = data.get(
                    "execution_stats",
                    {}
                )

                prefixed_stats = {
                    f"remote_{k}": v
                    for k, v in remote_stats.items()
                }

                # ------------------------------------------------
                # Return remote production results
                # ------------------------------------------------

                return {
                    "detected_language": data.get(
                        "detected_language"
                    ),

                    "translated_language": data.get(
                        "translated_language"
                    ),

                    "transcript": data.get(
                        "transcript",
                        ""
                    ),

                    "segments": data.get(
                        "segments",
                        []
                    ),

                    # NEW: abusive language summary
                    "abusive_language_summary": data.get(
                        "abusive_language_summary",
                        {
                            "detected": False,
                            "count": 0
                        }
                    ),

                    "voice_features": data.get(
                        "voice_features",
                        {}
                    ),

                    "execution_stats": prefixed_stats
                }

            else:

                raise Exception(
                    f"Remote API Error: "
                    f"{result_json.get('message', 'Unknown error')}"
                )

        except Exception as e:

            print(
                f"⚠️ Proxy failed: {e}"
            )

            # Fallback to mock data
            return self._get_mock_data()


    def _get_mock_data(self) -> dict:

        return {

            "detected_language": "en",

            "translated_language": "en",

            "transcript": (
                "This is a fallback mock due to "
                "remote server failure."
            ),

            "segments": [

                {
                    "text": (
                        "This is a fallback mock due to "
                        "remote server failure."
                    ),

                    "start": 0.0,

                    "end": 2.5,

                    # NEW: mock abusive-language result
                    "abusive_language": {
                        "detected": False,
                        "score": 0.0
                    }
                }

            ],

            # NEW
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