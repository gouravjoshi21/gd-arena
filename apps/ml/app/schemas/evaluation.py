from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class VoiceFeaturesInput(BaseModel):
    speech_rate_wpm: float = 140.0
    pause_ratio: float = 0.15
    filler_count: int = 0
    energy_stability: float = 0.50
    pitch_variation: float = 250.0


class SegmentInput(BaseModel):
    speaker_id: Optional[str] = None
    participant_id: Optional[str] = None
    start: Optional[float] = None
    start_time: Optional[float] = None
    end: Optional[float] = None
    end_time: Optional[float] = None
    text: str = ""


class ParticipantInput(BaseModel):
    participant_id: Optional[str] = None
    speaker_name: Optional[str] = None
    transcript: Optional[str] = None
    full_transcript: Optional[str] = None
    voice_features: Optional[VoiceFeaturesInput] = None
    segments: Optional[List[SegmentInput]] = None


class EvaluationRequest(BaseModel):
    room_id: Optional[str] = Field(None, description="Room ID stored by API 1 in storage")
    session_id: Optional[str] = Field(None, description="Alias for room_id")
    id: Optional[str] = Field(None, description="Alias for room_id")
    topic: Optional[str] = Field(None, description="Optional topic override or discussion topic")
    
    # Optional direct session inputs for standalone evaluation
    participants: Optional[List[ParticipantInput]] = None

    # Backward compatibility for legacy single-transcript requests
    transcript: Optional[str] = None
    delivery_score: Optional[float] = None
    speech_rate_wpm: Optional[int] = None
    pause_ratio: Optional[float] = None
    filler_count: Optional[int] = None