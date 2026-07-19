# Dependency Management

Because ML pipelines (like PyTorch and Whisper) are huge and highly specific to hardware (CUDA/GPU), we split our dependencies into three distinct files.

## `base.txt`
Contains packages shared by *both* environments.
- FastAPI, Uvicorn (Web Server)
- Pydantic Settings (Configuration)
- Redis, yt-dlp

## `development.txt`
Used by local developers writing code.
- Inherits everything from `base.txt` (`-r base.txt`)
- Includes lightweight testing libraries (`pytest`)
- Includes the specific evaluation notebook dependencies (like `scikit-learn`, `transformers`, `jupyter`, `language-tool-python`) so developers can train and evaluate small models locally.

## `production.txt`
Used on the actual deployment servers.
- Inherits everything from `base.txt` (`-r base.txt`)
- Includes the PyTorch CPU wheels proxy configuration.
- Installs all heavy AI dependencies (`torch`, `whisperx`, `torchaudio`).

### How to use
Never install packages globally. Use your virtual environment (`venv`) and run:
`pip install -r requirements/<env>.txt`
