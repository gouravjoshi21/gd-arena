import time
import os
from fastapi import UploadFile, File
from app.services.audio_service import AudioService
from app.services.ai.base import BaseAIService

class TranscriptionController:
    def __init__(self, ai_service: BaseAIService):
        self.ai_service = ai_service
        self.audio_service = AudioService()

    async def transcribe(self, file: UploadFile = File(...)):
        start_time = time.time()
        os.makedirs("temp_uploads", exist_ok=True)
        filename = os.path.basename(file.filename) if file.filename else "upload"
        input_path = f"temp_uploads/temp_{filename}"
        wav_path = f"temp_uploads/converted_{start_time}.wav"
        
        try:
            # Step 1 & 2 - Handle File Saving and Conversion in AudioService
            save_time, convert_time = await self.audio_service.process_uploaded_file(
                file=file, 
                input_path=input_path, 
                wav_path=wav_path
            )

            # Step 3 - Process AI logic
            result = self.ai_service.process_audio(wav_path)
            
            processing_time = round(time.time() - start_time, 2)
            
            # Construct execution stats by combining routes timing with service timing
            execution_stats = {
                "save_file_s": save_time,
                "ffmpeg_conversion_s": convert_time
            }
            if "execution_stats" in result:
                execution_stats.update(result["execution_stats"])
            execution_stats["total_processing_s"] = processing_time

            return {
                "success": True,
                "message": "Audio transcribed successfully.",
                "data": {
                    "transcript": result.get("transcript", ""),
                    "detected_language": result.get("detected_language"),
                    "translated_language": result.get("translated_language"),
                    "processing_time": processing_time,
                    "execution_stats": execution_stats,
                    "segments": result.get("segments", []),
                    "voice_features": result.get("voice_features", {})
                }
            }

        except Exception as e:
            return {
                "success": False,
                "message": str(e),
                "data": None
            }
        finally:
            self.audio_service.cleanup_files(input_path, wav_path)
