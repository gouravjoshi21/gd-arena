import sys
if "torchcodec" not in sys.modules:
    sys.modules["torchcodec"] = None

from sentence_transformers import SentenceTransformer
from sentence_transformers.util import cos_sim


class TopicRelevanceCalculator:
    """
    Calculates how relevant a transcript is
    to the given discussion topic.
    """

    def __init__(self):
        """
        Load Sentence Transformer only once.
        """

        self.model = SentenceTransformer(
            "all-MiniLM-L6-v2"
        )

    def calculate(
        self,
        topic: str,
        transcript: str
    ) -> float:
        """
        Returns topic relevance score (0-100).
        """

        # Create embeddings
        topic_embedding = self.model.encode(
            topic,
            convert_to_tensor=True
        )

        transcript_embedding = self.model.encode(
            transcript,
            convert_to_tensor=True
        )

        # Cosine Similarity
        similarity = cos_sim(
            topic_embedding,
            transcript_embedding
        ).item()

        # -------------------------
        # Convert Similarity to Score
        # -------------------------

        if similarity >= 0.85:
            score = 100

        elif similarity >= 0.75:
            score = 95

        elif similarity >= 0.65:
            score = 90

        elif similarity >= 0.55:
            score = 80

        elif similarity >= 0.45:
            score = 70

        elif similarity >= 0.35:
            score = 60

        else:
            score = max(0, similarity * 100)
            
        score = max(0.0, min(score, 100.0))
        
#         print("Cosine Similarity:", similarity)
#         print("Final Score:", score)

        return round(score, 2)