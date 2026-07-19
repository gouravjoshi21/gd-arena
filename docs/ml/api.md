# API Routes & Architecture

This directory contains the FastAPI routing logic for the application.

## Endpoints

### `POST /transcribe`
Accepts an audio file upload (`.webm`), converts it to `.wav`, and passes it to the active AI Service for transcription.

## Dependency Injection

The API routes are entirely decoupled from the underlying AI implementations (like PyTorch or WhisperX). 

We use FastAPI's `Depends()` injection to dynamically load the AI service based on the environment:

```python
from fastapi import APIRouter, Depends
from app.services.ai import get_ai_service
from app.services.ai.base import BaseAIService

@router.post("/transcribe")
async def transcribe(file: UploadFile, ai_service: BaseAIService = Depends(get_ai_service)):
    # The API doesn't know if this is the mock development service or the real production service!
    result = ai_service.process_audio(wav_path)
    return result
```

This ensures that developers can edit business logic and endpoints without their computers crashing from missing CUDA drivers!
