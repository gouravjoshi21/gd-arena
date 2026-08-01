from pydantic import BaseModel


class EvaluationRequest(BaseModel):
    topic: str
    transcript: str
    delivery_score: float
    speech_rate_wpm: int
    pause_ratio: float
    filler_count: int