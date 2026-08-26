from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch
from pathlib import Path
from app.config.settings import settings

DEFAULT_MODEL = "distilbert/distilbert-base-uncased"

class ArgumentQualityPredictor:

    def __init__(self):
        model_name_or_path = settings.ARGUMENT_MODEL_PATH.strip() if getattr(settings, "ARGUMENT_MODEL_PATH", None) else DEFAULT_MODEL

        if settings.ARGUMENT_MODEL_PATH:
            local_path = Path(settings.ARGUMENT_MODEL_PATH)
            if local_path.exists():
                model_name_or_path = str(local_path)
            else:
                print(f"Local path '{settings.ARGUMENT_MODEL_PATH}' not found. Using Hugging Face model: {model_name_or_path}")

        print(f"Loading Argument Quality Model ({model_name_or_path})...")

        self.device = torch.device(
            "cuda" if torch.cuda.is_available() else "cpu"
        )

        self.tokenizer = AutoTokenizer.from_pretrained(model_name_or_path)

        try:
            self.model = AutoModelForSequenceClassification.from_pretrained(
                model_name_or_path
            )
        except Exception:
            self.model = AutoModelForSequenceClassification.from_pretrained(
                model_name_or_path,
                num_labels=1
            )

        self.model.to(self.device)
        self.model.eval()
        print("Argument Quality Model Loaded!")

    def predict(self, topic: str, argument: str) -> float:

        text = f"Topic: {topic}\n\nArgument: {argument}"

        inputs = self.tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            padding=True,
            max_length=256,
        )

        inputs = {k: v.to(self.device) for k, v in inputs.items()}

        with torch.no_grad():
            outputs = self.model(**inputs)

        score = outputs.logits.squeeze().item()

        # Convert to percentage
        score = score * 100

        # Keep between 0 and 100
        score = max(0.0, min(score, 100.0))

#         print("Argument Quality:", score)

        return round(score, 2)