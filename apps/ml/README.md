# GD Arena - Machine Learning & Evaluation Service (`apps/ml`)

The AI-powered backend service for GD Arena providing audio transcription, argument quality scoring, topic relevance checking, grammar analysis, and speech delivery evaluation.

For in-depth architecture and design patterns, see the **[ML Documentation](../../docs/ml/README.md)**.

---

## Tech Stack

- **Runtime:** Python 3.11
- **Framework:** [FastAPI](https://fastapi.tiangolo.com/) + [Uvicorn](https://www.uvicorn.org/)
- **Speech-to-Text:** [WhisperX](https://github.com/m-bain/whisperX) (faster-whisper, word-level phoneme alignment)
- **Machine Learning & NLP:** PyTorch, Hugging Face Transformers, Scikit-Learn
- **Text Analysis:** LanguageTool, NLTK
- **Cache / Storage:** Redis, MinIO (S3 compatible)

---

## Architecture & Features

1. **Dual Environment Strategy:**
   - **Development (`APP_ENV=development`):** Uses lightweight mock services or remote proxying. Developers do not need GPU/CUDA hardware or heavy multi-gigabyte models to build features.
   - **Production (`APP_ENV=production`):** Runs real WhisperX transcription and evaluation models utilizing available GPU acceleration.

2. **Core Capabilities:**
   - `POST /whisper`: Transcribes uploaded audio with word-level timestamps, confidence scores, and speaker alignment.
   - `POST /evaluate`: Multi-participant evaluation pipeline scoring argument quality, topic relevance, grammar, delivery metrics, and radar chart dimensions.
   - `GET /evaluate/{room_id}`: Evaluates session transcripts and audio directly by room identifier.
   - `POST /gd/{room_id}/end`: Room completion hook that computes transcript segments, speech metrics, and generates diagnostic evaluation reports.
   - For full payload specifications, transcript segment schemas (`SegmentInput`), and voice feature inputs (`VoiceFeaturesInput`), see **[API Documentation](../../docs/ml/api.md)**.

---

## Getting Started

### 1. Prerequisites
- **Python**: `3.11`
- **virtualenv** / `venv`

### 2. Set Up Virtual Environment
```bash
# Create and activate virtual environment
python3.11 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies
For local development:
```bash
pip install -r requirements/development.txt
```
For production GPU deployment:
```bash
pip install -r requirements/production.txt
```

### 4. Configure Environment
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Set `APP_ENV=development` for lightweight local development or `APP_ENV=production` for the full ML stack.

### 5. Start Service
```bash
# In development (with auto-reload)
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
API will be live at [http://localhost:8000](http://localhost:8000) with interactive Swagger documentation at [http://localhost:8000/docs](http://localhost:8000/docs).

---

## Documentation Links

- **[ML Architecture Overview](../../docs/ml/README.md)**
- **[API Routes & Specifications](../../docs/ml/api.md)**
- **[AI Services & Strategy Pattern](../../docs/ml/ai_services.md)**
- **[Dependency Management](../../docs/ml/dependencies.md)**
