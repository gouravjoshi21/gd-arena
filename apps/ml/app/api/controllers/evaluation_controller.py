from app.schemas.evaluation import EvaluationRequest
from app.services.evaluation.evaluator import Evaluator


class EvaluationController:

    def __init__(self):
        self.evaluator = Evaluator()

    async def evaluate(self, request: EvaluationRequest):

        try:
             # Load evaluation model only when /evaluate is actually called
            if self.evaluator is None:
                self.evaluator = Evaluator()
                          
            result = self.evaluator.evaluate(
                topic=request.topic,
                transcript=request.transcript,
                delivery_score=request.delivery_score,
                speech_rate_wpm=request.speech_rate_wpm,
                pause_ratio=request.pause_ratio,
                filler_count=request.filler_count,
            )

            return {
                "success": True,
                "message": "Evaluation completed successfully.",
                "data": result,
            }

        except Exception as e:
            return {
                "success": False,
                "message": str(e),
                "data": None,
            }