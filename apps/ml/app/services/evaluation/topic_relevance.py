import sys
from typing import Optional

if "torchcodec" not in sys.modules:
    sys.modules["torchcodec"] = None

from sentence_transformers import SentenceTransformer
from sentence_transformers.util import cos_sim


class TopicRelevanceCalculator:
    """
    Calculates semantic similarity between
    the GD topic and participant transcript.
    """

    def __init__(self, model_name: str = "all-MiniLM-L6-v2"):
        self.model = SentenceTransformer(model_name)

    def calculate(self, topic: str, transcript: str) -> float:
        """
        Calculates cosine similarity between topic and transcript (0.0 - 1.0).
        """
        if not topic or not topic.strip() or not transcript or not transcript.strip():
            return 0.0

        topic_embedding = self.model.encode(
            topic.strip(),
            convert_to_tensor=True
        )

        transcript_embedding = self.model.encode(
            transcript.strip(),
            convert_to_tensor=True
        )

        similarity = cos_sim(
            topic_embedding,
            transcript_embedding
        ).item()

        return round(float(similarity), 4)

    def calculate_score(self, topic: str, transcript: str) -> float:
        """
        Scales similarity to 0 - 10 score.
        """
        sim = self.calculate(topic, transcript)
        return round(max(0.0, min(10.0, sim * 10.0)), 2)