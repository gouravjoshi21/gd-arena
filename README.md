# GD Arena

**GD Arena** is an AI-powered Group Discussion and Debate Assessment platform designed to evaluate speech, debate arguments, communication fluency, and participant dynamics using modern full-stack web technologies and machine learning pipelines.

---

## Architecture & Monorepo Structure

GD Arena is organized as a modular 3-tier monorepo:

```text
gd-arena.com/
├── apps/
│   ├── frontend/         # Client SPA (React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui)
│   ├── backend/          # Core REST API (Node.js + Express + Prisma 7 + MySQL + JWT Auth)
│   └── ml/               # ML API (Python 3.11 + FastAPI + WhisperX/faster-whisper + Silero VAD + abusive-language detection + voice features)
├── docker/               # Docker configurations & persistent data volumes
├── docs/                 # Architectural documentation & developer guides
│   ├── backend/          # Backend architecture, conventions, and endpoints
│   ├── frontend/         # Frontend component architecture, theme tokens, and routing
│   ├── ml/               # ML strategy pattern, API routes, and dependency management
│   ├── database.md       # Prisma 7 setup, schema reference, and migration guide
│   └── README.md         # Central documentation index
└── docker-compose.yml    # Infrastructure backing services (MySQL, Redis, MinIO, phpMyAdmin)
```

---

## Applications & Tech Stack

| Service | Path | Tech Stack | Port | Documentation |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | [`apps/frontend`](apps/frontend/) | React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, React Router v7 | `3000` | [Frontend Docs](docs/frontend/README.md) |
| **Backend** | [`apps/backend`](apps/backend/) | Node.js (ESM), Express 4, Prisma 7, MariaDB/MySQL, Zod, Jose | `3001` | [Backend Docs](docs/backend/README.md) |
| **ML Service** | [`apps/ml`](apps/ml/) | Python 3.11, FastAPI (REST + WebSocket), WhisperX / faster-whisper, Silero VAD, ONNX abusive-language model, librosa, PyTorch, Scikit-learn, LanguageTool | `8000` | [ML Docs](docs/ml/README.md) |

---

## ML Service: Real-Time Audio Pipeline

The ML service (`apps/ml`) receives live audio from each participant over a WebSocket, detects speech with VAD, moderates abusive language while people speak, returns each participant's transcript as soon as their turn ends, and builds per-participant voice features. **Transcripts are streamed to the frontend and are not stored by the ML service.** When the GD ends, the ML service returns the voice features only.

```text
Participant audio (48 kHz, mono, 16-bit PCM, binary frames)
        │
        ▼
 WebSocket  /audio/{room_id}/{participant_id}      ML API :8000
        │
        ▼
 Resample 48 kHz → 16 kHz
        │
        ▼
 VAD (Silero) ── silent ──► dropped
        │
      speech
        │
        ├──► Moderation path (high priority)
        │      rolling ~2.5 s speech window → ASR → abusive-language detector
        │      → `moderation_alert` event (duplicates across overlapping windows suppressed)
        │
        └──► Turn path
               audio accumulates until VAD silence (default 1.8 s)
               → ASR (WhisperX / faster-whisper) → `transcript_update` event
               → voice features computed and appended for that participant

 POST /gd/end ──► flush pending turns ──► final voice features per participant
```

Every participant is processed independently, keyed by `(room_id, participant_id)`, so one participant's audio and metrics are never mixed with another's.

### Endpoints

| Method / Protocol | Route | Purpose |
| :--- | :--- | :--- |
| WebSocket | `/audio/{room_id}/{participant_id}` | Stream a participant's live audio and receive real-time events |
| WebSocket | `/audio/{participant_id}` | Same as above, using the room `default_room` |
| POST | `/gd/end` (body: `{"room_id": "..."}`) or `/gd/{room_id}/end` | End the GD, flush pending work, return final voice features. Safe to call repeatedly |
| POST | `/transcribe` | Batch transcription of an uploaded audio file |
| POST | `/evaluate` | Argument quality, topic relevance, grammar and delivery scoring |
| GET | `/ui` | Browser test page (`test_ui.html`) for the streaming pipeline |

### WebSocket events (server → client)

| `type` | Sent when | Key fields |
| :--- | :--- | :--- |
| `moderation_alert` | Abusive language is detected in a live speech window | `room_id`, `participant_id`, `timestamp`, `moderation` (`flagged`, `flagged_text`, `score`, `rule`, `confidence`, `uncertainty`), `latency_ms` |
| `transcript_update` | A participant's turn ends (VAD silence) | `room_id`, `participant_id`, `turn_id`, `is_final`, `text`, `segments`, `detected_language`, `start_time`, `end_time`, `duration` |

Client control messages: send the text `stop`, `finish` or `end` to finalize that participant's current turn.

### Voice features

Voice features are computed per participant on their turns and accumulated across the session:

```json
{
  "speech_rate_wpm": 125,
  "pause_ratio": 0.22,
  "filler_count": 1,
  "energy_stability": 0.82,
  "pitch_variation": 28.5
}
```

The existing `delivery_confidence_score` (a weighted summary of the five values above) is also returned for the evaluation flow. Features are saved under `apps/ml/storage/gd_audio/` and are returned to the client only when the GD ends.

### `POST /gd/end` response

```json
{
  "room_id": "42",
  "status": "completed",
  "participants": [
    {
      "participant_id": "1",
      "voice_features": {
        "speech_rate_wpm": 125,
        "pause_ratio": 0.22,
        "filler_count": 1,
        "energy_stability": 0.82,
        "pitch_variation": 28.5
      }
    }
  ]
}
```

### ML configuration

Set in `apps/ml/.env` (defaults live in `apps/ml/app/config/settings.py`):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `APP_ENV` | `development` | `development`: lightweight, falls back to local CPU faster-whisper when no remote ML server is reachable. `production`: full WhisperX stack (GPU if available) |
| `WHISPER_MODEL` | `medium` | Whisper model size used in production |
| `COMPUTE_TYPE` | `float32` | Whisper compute type |
| `REMOTE_ML_API_URL` | `http://localhost:8000` | Remote ML server used for proxying in development |
| `MODERATION_WINDOW_SECONDS` | `2.5` | Size of the rolling speech window checked for abusive language |
| `MODERATION_THRESHOLD` | `0.70` | Score at or above which the model flags a window |
| `VAD_SILENCE_TIMEOUT_S` | `1.8` | Silence length that ends a participant's turn |

---

## Infrastructure Services (Docker)

Backing services run via Docker Compose for zero-friction local setup:

| Service | Container Name | Ports | Description |
| :--- | :--- | :--- | :--- |
| **MySQL** | `gd-arena-mysql` | `3306:3306` | Relational database (MySQL 8.4) |
| **Redis** | `gd-arena-redis` | `6380:6379` | In-memory cache & task queue storage |
| **MinIO** | `gd-arena-minio` | `9000:9000`, `9001:9001` | S3-compatible audio chunk & object storage |
| **phpMyAdmin** | `gd-arena-phpmyadmin` | `8080:80` | Web database management interface |

---

## Quick Start Guide

### 1. Prerequisites
- **Docker** & **Docker Compose**
- **Node.js**: `>= 20.12.0`
- **Python**: `3.11`

### 2. Start Infrastructure
Start the Docker backing services from the project root:
```bash
docker compose up -d
```

### 3. Start Backend API
```bash
cd apps/backend
cp .env.example .env
npm install
npm run db:generate
npm run db:migrate
npm run dev
```
Backend API will be running at [http://localhost:3001](http://localhost:3001).

### 4. Start Frontend Application
```bash
cd apps/frontend
cp .env.example .env
npm install
npm run dev
```
Frontend web app will be running at [http://localhost:3000](http://localhost:3000).

### 5. Start Machine Learning Service
```bash
cd apps/ml
cp .env.example .env          # then set APP_ENV=development in .env for local work
python3.11 -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements/development.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
ML API will be running at [http://localhost:8000](http://localhost:8000) (Swagger docs at [http://localhost:8000/docs](http://localhost:8000/docs)).

> **Note:** `.env.example` ships with `APP_ENV=production`, which needs the GPU stack from `requirements/production.txt` (WhisperX). For local development set `APP_ENV=development` as shown above. The first transcription downloads the Whisper model, so it is slower than later ones.

**Try the live pipeline:** open [http://127.0.0.1:8000/ui](http://127.0.0.1:8000/ui), allow microphone access, speak, and watch transcripts and abusive-language alerts arrive in real time. Use `127.0.0.1` or `localhost`, since browsers block the microphone on other plain-HTTP hosts. The "End GD" button calls `POST /gd/end` and shows the final voice features.

---

## Detailed Documentation

For thorough guides, schemas, and troubleshooting, explore the `docs/` folder:
- 📖 **[Central Documentation Index](docs/README.md)**
- 🎨 **[Frontend Documentation](docs/frontend/README.md)**
- ⚙️ **[Backend Documentation](docs/backend/README.md)**
- 🤖 **[ML Service Documentation](docs/ml/README.md)**
  - [API Endpoints](docs/ml/api.md)
  - [AI Services & Strategy Pattern](docs/ml/ai_services.md)
  - [Dependency Management](docs/ml/dependencies.md)
- 🗄️ **[Database Setup & Migration Guide](docs/database.md)**