# GD Arena API

GD Arena is an audio processing and transcription REST API. The project architecture is designed to support both **Development** and **Production** environments seamlessly using a single codebase.

## Environment Separation

To prevent developers from needing to download heavy GPU and AI dependencies locally, the AI services are abstracted using a Strategy Pattern. The app behaves differently depending on the `APP_ENV` environment variable.

- **Development (`APP_ENV=development`)**: Uses lightweight dependencies and a mock AI service that bypasses WhisperX. It also includes the necessary packages for local evaluation code.
- **Production (`APP_ENV=production`)**: Loads the real WhisperX model, utilizes GPU processing, and handles heavy audio transcription tasks.

## Quick Start

### 1. Activating the Virtual Environment
Before running the application or installing dependencies, always ensure your Python virtual environment is activated:
```bash
# On Linux/macOS
source venv/bin/activate
```
*(If your virtual environment is named differently, such as `venv311`, replace `venv` with your folder name).*

### 2. Development (Local Proxy)
In development, the API proxies heavy ML requests to a remote server. You only need to install the lightweight dependencies:
```bash
pip install -r requirements/development.txt
```
Run the application server on port 8000 with auto-reloading enabled:
```bash
python3.11 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Production (Server)
For production, the server runs the full ML pipeline locally on GPU/CPU. Install the heavy dependencies:
```bash
pip install -r requirements/production.txt
```
Run the application server in production mode (loads heavy models):
```bash
APP_ENV=production python3.11 -m uvicorn main:app --host 0.0.0.0 --port 8000
```

## Documentation Map

To keep things easy to understand, the documentation is split up by component:
- [API Routes & Injection](api.md)
- [AI Services & Abstract Pattern](ai_services.md)
- [Dependency Management](dependencies.md)
