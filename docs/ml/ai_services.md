# AI Services (Strategy Pattern)

This directory contains the core logic for our artificial intelligence processing. It is built using the **Strategy Pattern** to allow hot-swapping between different implementations.

## How it works

1. **`base.py`**: Defines the `BaseAIService` abstract class. All AI services must implement the `process_audio(audio_path: str) -> dict` method.
2. **`development.py`**: A mocked implementation of the AI service. It does not import PyTorch, WhisperX, or require a GPU. It simply returns dummy JSON data matching the expected schema.
3. **`production.py`**: The real implementation. It loads WhisperX, handles language translation, and performs word-level alignment using PyTorch. 
4. **`__init__.py`**: Contains the factory function `get_ai_service()`. This checks the `APP_ENV` variable from `app/config/settings.py` and returns a Singleton instance of the appropriate service.

## Adding new AI Features

If you want to add new AI capabilities (like Grammar Evaluation or Emotion Detection):
1. Add the abstract method to `base.py`.
2. Implement a quick mock string/dict return in `development.py`.
3. Build the actual PyTorch logic inside `production.py`.
