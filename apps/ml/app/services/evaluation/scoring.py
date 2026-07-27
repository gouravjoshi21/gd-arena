class ScoreCalculator:
    """
    Utility class for calculating
    evaluation scores.
    """

    # ---------------------------------
    # Weight Configuration
    # ---------------------------------

    # Content Score
    CONTENT_ARGUMENT_WEIGHT = 0.60
    CONTENT_TOPIC_WEIGHT = 0.40

    # Overall Score
    OVERALL_CONTENT_WEIGHT = 0.65
    OVERALL_DELIVERY_WEIGHT = 0.30
    OVERALL_GRAMMAR_WEIGHT = 0.05

    # ---------------------------------
    # Normalize Score
    # ---------------------------------

    @staticmethod
    def normalize(score: float) -> float:
        """
        Ensures score remains
        between 0 and 100.
        """
        return max(0.0, min(score, 100.0))

    # ---------------------------------
    # Content Score
    # ---------------------------------

    @staticmethod
    def calculate_content_score(
        argument_quality: float,
        topic_relevance: float
    ) -> float:
        """
        Combines Argument Quality
        and Topic Relevance.
        """

        score = (
            argument_quality * ScoreCalculator.CONTENT_ARGUMENT_WEIGHT
            + topic_relevance * ScoreCalculator.CONTENT_TOPIC_WEIGHT
        )

        return round(
            ScoreCalculator.normalize(score),
            2
        )

    # ---------------------------------
    # Overall Score
    # ---------------------------------

    @staticmethod
    def calculate_overall_score(
        content_score: float,
        delivery_score: float,
        grammar_score: float
    ) -> float:
        """
        Combines Content Score,
        Delivery Score,
        and Grammar Score.
        """

        score = (
            content_score * ScoreCalculator.OVERALL_CONTENT_WEIGHT
            + delivery_score * ScoreCalculator.OVERALL_DELIVERY_WEIGHT
            + grammar_score * ScoreCalculator.OVERALL_GRAMMAR_WEIGHT
        )

        return round(
            ScoreCalculator.normalize(score),
            2
        )