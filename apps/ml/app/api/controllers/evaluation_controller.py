import logging
from typing import Optional
from fastapi import HTTPException
from app.schemas.evaluation import EvaluationRequest
from app.services.evaluation.evaluator import Evaluator

logger = logging.getLogger(__name__)


class EvaluationController:

    def __init__(self):
        self.evaluator: Optional[Evaluator] = None

    def _get_evaluator(self) -> Evaluator:
        if self.evaluator is None:
            logger.info("Initializing Evaluator instance...")
            self.evaluator = Evaluator()
        return self.evaluator

    async def evaluate(self, request: EvaluationRequest):
        """
        Main evaluation endpoint:
        - Receives room_id, fetches data stored by API 1 from storage, and evaluates the session.
        - Supports standalone participants list or legacy single-transcript fallback.
        """
        try:
            evaluator = self._get_evaluator()
            room_id = request.room_id or request.session_id or request.id

            # 1. Evaluate from Storage using room_id
            if room_id:
                try:
                    result = evaluator.evaluate_room(
                        room_id=room_id,
                        topic_override=request.topic
                    )
                    return {
                        "success": True,
                        "message": f"Evaluation for room '{room_id}' completed successfully from storage.",
                        "data": result
                    }
                except FileNotFoundError as fnf_err:
                    raise HTTPException(
                        status_code=404,
                        detail=str(fnf_err)
                    )

            # 2. Evaluate from direct participants payload
            if request.participants:
                participants_data = [p.model_dump() for p in request.participants]
                result = evaluator.evaluate_session(
                    session_id=request.session_id or "direct_session",
                    topic=request.topic or "General Discussion",
                    participants=participants_data
                )
                return {
                    "success": True,
                    "message": "Direct session evaluation completed successfully.",
                    "data": result
                }

            # 3. Legacy single transcript fallback
            if request.transcript:
                result = evaluator.evaluate(
                    topic=request.topic or "General Discussion",
                    transcript=request.transcript,
                    delivery_score=request.delivery_score or 7.0,
                    speech_rate_wpm=request.speech_rate_wpm or 140,
                    pause_ratio=request.pause_ratio or 0.15,
                    filler_count=request.filler_count or 0
                )
                return {
                    "success": True,
                    "message": "Evaluation completed successfully.",
                    "data": result
                }

            raise HTTPException(
                status_code=400,
                detail="Either 'room_id' (to evaluate stored room from API 1) or 'participants' payload must be provided."
            )

        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Evaluation error: {e}", exc_info=True)
            return {
                "success": False,
                "message": str(e),
                "data": None
            }

    async def evaluate_by_room_id(
        self,
        room_id: str,
        topic: Optional[str] = None,
        refresh: bool = False
    ):
        """
        Direct REST endpoint to evaluate a room by ID parameter (/evaluate/{room_id}).
        """
        try:
            evaluator = self._get_evaluator()
            result = evaluator.evaluate_room(
                room_id=room_id,
                topic_override=topic,
                force_refresh=refresh
            )
            return {
                "success": True,
                "message": f"Evaluation for room '{room_id}' completed successfully from storage.",
                "data": result
            }
        except FileNotFoundError as fnf_err:
            raise HTTPException(status_code=404, detail=str(fnf_err))
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Evaluation error for room '{room_id}': {e}", exc_info=True)
            return {
                "success": False,
                "message": str(e),
                "data": None
            }