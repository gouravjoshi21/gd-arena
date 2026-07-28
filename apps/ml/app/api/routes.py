from fastapi import APIRouter
from app.services.ai import get_ai_service
from app.api.controllers.transcription_controller import TranscriptionController
from app.api.controllers.evaluation_controller import EvaluationController

router = APIRouter()

# Instantiate the controllers
transcription_controller = TranscriptionController(get_ai_service())
evaluation_controller = EvaluationController()

router.add_api_route(
    "/transcribe",
    transcription_controller.transcribe,
    methods=["POST"]
)

router.add_api_route(
    "/evaluate",
    evaluation_controller.evaluate,
    methods=["POST"]
)