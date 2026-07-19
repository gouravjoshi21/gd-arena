from fastapi import APIRouter
from app.services.ai import get_ai_service
from app.api.controllers.transcription_controller import TranscriptionController

router = APIRouter()

# Instantiate the controller and inject the AI service singleton
transcription_controller = TranscriptionController(get_ai_service())

router.add_api_route("/transcribe", transcription_controller.transcribe, methods=["POST"])
