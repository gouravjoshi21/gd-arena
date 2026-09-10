from optimum.onnxruntime import ORTModelForSequenceClassification
from transformers import AutoTokenizer, pipeline

MODEL_NAME = "minuva/MiniLMv2-toxic-jigsaw-onnx"

print("Loading toxicity model...")

model = ORTModelForSequenceClassification.from_pretrained(
    MODEL_NAME,
    file_name="model_optimized_quantized.onnx",
    provider="CPUExecutionProvider"
)

tokenizer = AutoTokenizer.from_pretrained(
    MODEL_NAME,
    use_fast=True,
    model_max_length=256,
    truncation=True,
    padding="max_length"
)

classifier = pipeline(
    "text-classification",
    model=model,
    tokenizer=tokenizer,
    device=-1
)

print("Model loaded successfully!\n")

texts = [
    "I forgot my keys.",
    "Thank you for your help.",
    "Oh shit, I forgot the keys.",
    "You are an asshole.",
    "You don't know how to drive.",
    "I completely disagree with your argument.",
    "You are stupid.",
    "This is a great discussion."
]

for text in texts:
    result = classifier(text)

    print("Text:", text)
    print("Result:", result)
    print("-" * 60)