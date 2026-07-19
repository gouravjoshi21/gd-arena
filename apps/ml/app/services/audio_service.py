import os
import time
import subprocess
import yt_dlp
from fastapi import UploadFile

class AudioService:
    def download_youtube_audio(self, url: str, output_name: str = "downloaded_audio") -> str:
        ydl_opts = {
            "format": "bestaudio/best",
            "outtmpl": output_name,
            "postprocessors": [
                {
                    "key": "FFmpegExtractAudio",
                    "preferredcodec": "mp3"
                }
            ],
            "quiet": True,
        }
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.download([url])
        return output_name + ".mp3"

    async def process_uploaded_file(self, file: UploadFile, input_path: str, wav_path: str) -> tuple[float, float]:
        """
        Saves the uploaded file to disk and converts it to WAV.
        Returns a tuple of (save_time_s, convert_time_s)
        """
        # Step 1 - save uploaded file
        t0 = time.time()
        with open(input_path, "wb") as f:
            f.write(await file.read())
        save_time = round(time.time() - t0, 3)

        # Step 2 - convert to wav
        t0 = time.time()
        self.convert_webm_to_wav(input_path, wav_path)
        convert_time = round(time.time() - t0, 3)

        return save_time, convert_time

    def convert_webm_to_wav(self, input_path: str, output_path: str) -> str:
        subprocess.run(
            ["ffmpeg", "-y", "-i", input_path, output_path],
            check=True,
            capture_output=True
        )
        return output_path

    def cleanup_files(self, *file_paths: str):
        for path in file_paths:
            if path and os.path.exists(path):
                try:
                    os.remove(path)
                except Exception as e:
                    print(f"Error removing file {path}: {e}")
