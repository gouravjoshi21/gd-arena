# API Routes & Architecture

This directory documents the FastAPI routing logic, request schemas, and response formats for the ML and Evaluation service (`apps/ml`).

---

## Endpoints

### 1. `POST /transcribe`
Accepts an audio file upload (`.webm` or `.wav`), converts it to `.wav` (16kHz mono), and passes it to the active AI Service for transcription.

- **Content-Type:** `multipart/form-data`
- **Request Parameters:**
  - `file`: Audio file upload
- **Response Format:**
  ```json
  {
    "success": true,
    "message": "Transcription successful",
    "data": {
      "text": "Full transcribed speech text...",
      "segments": [
        {
          "start": 0.0,
          "end": 2.45,
          "text": "Hello everyone,",
          "words": [
            { "word": "Hello", "start": 0.0, "end": 0.5, "score": 0.98 },
            { "word": "everyone", "start": 0.55, "end": 1.1, "score": 0.95 }
          ]
        }
      ],
      "language": "en"
    }
  }
  ```

---

### 2. `POST /evaluate`
Accepts participant speech metrics, transcript, and debate topic to run a multi-stage evaluation pipeline.

- **Content-Type:** `application/json`
- **Request Body:**
  ```json
  {
    "topic": "Is remote work more productive than in-office work?",
    "transcript": "In my opinion, remote work provides better flexibility and eliminates long commutes, leading to higher output...",
    "delivery_score": 8.5,
    "speech_rate_wpm": 135,
    "pause_ratio": 0.12,
    "filler_count": 2
  }
  ```

- **Request Fields:**
  | Field | Type | Description |
  | :--- | :--- | :--- |
  | `topic` | `string` | The discussion or debate topic |
  | `transcript` | `string` | Transcribed speech spoken by the participant |
  | `delivery_score` | `float` | Base delivery score from audio feature analysis |
  | `speech_rate_wpm` | `integer` | Words per minute |
  | `pause_ratio` | `float` | Proportion of pause/silence time to speech time |
  | `filler_count` | `integer` | Total filler words detected ("um", "ah", "like", etc.) |

- **Response Format:**
  ```json
  {
    "success": true,
    "message": "Evaluation completed successfully.",
    "data": {
      "content_score": 8.2,
      "argument_quality": 8.4,
      "topic_relevance": 8.0,
      "delivery_score": 8.5,
      "grammar_score": 9.0,
      "grammar_analysis": {
        "error_count": 1,
        "errors": [
          {
            "message": "Possible typo",
            "offset": 45,
            "length": 4
          }
        ]
      },
      "overall_score": 8.4
    }
  }
  ```

---

## Dependency Injection & Architecture

The API routes are decoupled from underlying AI model implementations (PyTorch, WhisperX) using FastAPI's dependency injection and controller classes:

```python
from fastapi import APIRouter
from app.services.ai import get_ai_service
from app.api.controllers.transcription_controller import TranscriptionController
from app.api.controllers.evaluation_controller import EvaluationController

router = APIRouter()

transcription_controller = TranscriptionController(get_ai_service())
evaluation_controller = EvaluationController()

router.add_api_route("/transcribe", transcription_controller.transcribe, methods=["POST"])
router.add_api_route("/evaluate", evaluation_controller.evaluate, methods=["POST"])
```

This pattern ensures that:
1. Developers can build features and test controller endpoints without requiring GPUs or gigabyte-heavy models.
2. In production, heavy models load lazily or once at application startup.
