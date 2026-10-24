# API Routes & Architecture

This directory documents the FastAPI routing logic, request schemas, transcript structures, and response formats for the ML and Evaluation service (`apps/ml`).

---

## Endpoints

### 1. `POST /whisper` / `POST /transcribe`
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
Accepts either a `room_id` to evaluate from stored discussion records or a direct `participants` payload containing transcripts, timestamps, and voice features.

- **Content-Type:** `application/json`
- **Request Body (Evaluation via `room_id`):**
  ```json
  {
    "room_id": "ROOM_CODE_OR_UUID",
    "topic": "The Impact of Artificial Intelligence on Modern Workplaces"
  }
  ```

- **Request Body (Direct Multi-Participant Payload):**
  ```json
  {
    "topic": "The Impact of Artificial Intelligence on Modern Workplaces",
    "participants": [
      {
        "participant_id": "usr_99824",
        "speaker_name": "Gourav Joshi",
        "full_transcript": "I believe AI will augment rather than replace human workers by automating repetitive tasks...",
        "voice_features": {
          "speech_rate_wpm": 142.5,
          "pause_ratio": 0.14,
          "filler_count": 2,
          "energy_stability": 0.78,
          "pitch_variation": 240.5
        },
        "segments": [
          {
            "speaker_id": "usr_99824",
            "participant_id": "usr_99824",
            "start_time": 12.4,
            "end_time": 25.8,
            "text": "I believe AI will augment rather than replace human workers by automating repetitive tasks..."
          }
        ]
      }
    ]
  }
  ```

---

### 3. `GET /evaluate/{room_id}`
Direct REST endpoint to evaluate an existing room by its ID or room code from persistent storage.

- **Parameters:**
  - `room_id` (path, string, required): Unique room identifier or discussion code.
  - `topic` (query, string, optional): Topic override.

---

### 4. `POST /gd/{room_id}/end`
Signals the completion of a live group discussion room. Aggregates speaker audio, generates word-aligned transcripts, runs the multi-participant evaluation pipeline, and records metrics to database storage.

---

### 5. `GET /gd/{room_id}/transcripts`
Retrieves all recorded transcript segments for the specified discussion session, indexed by timestamp and participant.

---

## Transcript & Request Data Structures

### Transcript Segment Schema (`SegmentInput`)
Every spoken turn in the discussion is split into timestamped segments:
```json
{
  "speaker_id": "usr_99824",
  "participant_id": "usr_99824",
  "start_time": 12.4,
  "end_time": 25.8,
  "text": "I believe AI will augment rather than replace human workers..."
}
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `speaker_id` | `string` | Unique speaker identifier assigned by speech diarization or LiveKit participant ID. |
| `participant_id` | `string` | Platform participant or user ID. |
| `start_time` / `start` | `float` | Segment start timestamp in seconds. |
| `end_time` / `end` | `float` | Segment end timestamp in seconds. |
| `text` | `string` | Cleaned transcribed text for this turn. |

### Acoustic & Voice Features Schema (`VoiceFeaturesInput`)
Derived from the participant's audio stream:
```json
{
  "speech_rate_wpm": 140.0,
  "pause_ratio": 0.15,
  "filler_count": 2,
  "energy_stability": 0.50,
  "pitch_variation": 250.0
}
```

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `speech_rate_wpm` | `float` | `140.0` | Speaking pace in words per minute (optimal: 130–160 WPM). |
| `pause_ratio` | `float` | `0.15` | Ratio of pause/silence duration to total speaking duration. |
| `filler_count` | `integer` | `0` | Number of detected filler utterances (`um`, `uh`, `like`, `you know`). |
| `energy_stability` | `float` | `0.50` | Audio amplitude variance (0.0 to 1.0, higher = steadier delivery). |
| `pitch_variation` | `float` | `250.0` | Fundamental frequency (F0) variance in Hz (measures vocal modulation). |

### Participant Evaluation Response Structure
When an evaluation completes, the result contains diagnostic analytics for each participant:
```json
{
  "success": true,
  "message": "Evaluation completed successfully.",
  "data": {
    "evaluations": [
      {
        "participant_id": "usr_99824",
        "speaker_name": "Gourav Joshi",
        "rank": 1,
        "overall_score": 8.7,
        "metrics": {
          "content_quality": 8.8,
          "argumentation_quality": 8.6,
          "delivery_score": 8.5,
          "grammar_score": 9.2,
          "fluency_score": 8.4,
          "listening_adaptability": 8.7
        },
        "radar_chart": {
          "labels": ["Content Quality", "Delivery & Voice", "Argument Quality", "Grammar & Vocab", "Fluency", "Listening & Adaptability"],
          "scores": [8.8, 8.5, 8.6, 9.2, 8.4, 8.7]
        },
        "strengths": [
          "Articulate and well-structured arguments supported by logical evidence.",
          "Maintains steady speaking rate and minimal filler words."
        ],
        "weaknesses": [
          "Could acknowledge and build upon previous speakers' rebuttals more directly."
        ],
        "action_plan": [
          "Practice synthesis: summarize the counter-perspective before offering your conclusion."
        ]
      }
    ],
    "discussion_summary": {
      "executive_summary": "High-engagement discussion covering workforce transformation, ethical automation, and reskilling.",
      "key_themes": ["Workplace Automation", "AI Augmentation", "Reskilling & Policy"],
      "participation_balance": "Balanced dialogue with active turn-taking across participants."
    }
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

router.add_api_route("/whisper", transcription_controller.transcribe, methods=["POST"])
router.add_api_route("/evaluate", evaluation_controller.evaluate, methods=["POST"])
router.add_api_route("/evaluate/{room_id}", evaluation_controller.evaluate_by_room_id, methods=["GET"])
```

