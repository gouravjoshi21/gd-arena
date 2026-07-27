from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch
from pathlib import Path


class ArgumentQualityPredictor:

    def __init__(self):

        model_path = (
            Path(__file__).resolve().parent.parent
            / "models"
            / "argument_quality_roberta"
        )

        self.device = torch.device(
            "cuda" if torch.cuda.is_available() else "cpu"
        )

        self.tokenizer = AutoTokenizer.from_pretrained(str(model_path))

        self.model = AutoModelForSequenceClassification.from_pretrained(
            str(model_path)
        )

        self.model.to(self.device)
        self.model.eval()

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