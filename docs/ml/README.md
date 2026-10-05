# GD Arena - Machine Learning & Evaluation Service

GD Arena ML is an audio processing, speech-to-text transcription, and debate/speech evaluation REST API built with Python, FastAPI, and WhisperX.

---

## Core Capabilities

1. **Audio Transcription (`POST /transcribe`)**: Accepts audio file chunks, generates word-level timestamps, handles language alignment, and outputs structured speaker transcripts.
2. **Debate & Speech Evaluation (`POST /evaluate`)**: Evaluates a participant's speech across multiple dimensions:
   - **Argument Quality**: Assesses clarity, persuasiveness, and logic.
   - **Topic Relevance**: Computes semantic relevance against the discussion topic.
   - **Content Scoring**: Synthesizes argument quality and relevance.
   - **Grammar & Language Analysis**: Detects grammatical errors and vocabulary richness.
   - **Delivery & Fluency**: Evaluates speech rate (WPM), pause ratios, and filler word usage.

---

## Environment Separation (Strategy Pattern)

To prevent developers from needing heavy GPU/CUDA setups locally, the AI services are abstracted using a Strategy Pattern. The app behaves dynamically based on `APP_ENV`:

- **Development (`APP_ENV=development`)**: Uses lightweight mock implementations and proxy services that bypass heavy WhisperX models. Developers can run and test API routes and evaluation logic without dedicated GPUs.
- **Production (`APP_ENV=production`)**: Loads full WhisperX models, PyTorch GPU acceleration, and word-level phoneme alignment.

---

## Quick Start

### 1. Activating the Virtual Environment
```bash
# In apps/ml/
python3.11 -m venv venv
source venv/bin/activate
```

### 2. Configure Environment
```bash
cp .env.example .env
```
Set `APP_ENV=development` for local testing or `APP_ENV=production` for GPU deployment.

### 3. Development Mode
Install lightweight dependencies:
```bash
pip install -r requirements/development.txt
```
Run the application server on port 8000 with auto-reload:
```bash
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
Interactive API docs: [http://localhost:8000/docs](http://localhost:8000/docs).

### 4. Production Mode
Install full GPU and model dependencies:
```bash
pip install -r requirements/production.txt
```
Run the application server in production mode:
```bash
APP_ENV=production python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

---

## Documentation Map

- **[API Routes & Specifications](api.md)**: Request and response schemas for `/transcribe` and `/evaluate`.
- **[AI Services & Strategy Pattern](ai_services.md)**: Deep dive into `BaseAIService`, `DevelopmentAIService`, and `ProductionAIService`.
- **[Dependency Management](dependencies.md)**: Explanation of `base.txt`, `development.txt`, and `production.txt`.
