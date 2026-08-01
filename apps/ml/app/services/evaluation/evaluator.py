from app.services.evaluation.predictor import ArgumentQualityPredictor
from app.services.evaluation.topic_relevance import TopicRelevanceCalculator
from app.services.evaluation.grammar_score import GrammarScorer
from app.services.evaluation.scoring import ScoreCalculator


class Evaluator:
    """
    Main evaluation pipeline.

    This class coordinates all evaluation modules
    and returns the final evaluation result.
    """

    def __init__(self):

        # Load models only once
        self.argument_predictor = ArgumentQualityPredictor()
        self.topic_calculator = TopicRelevanceCalculator()
        self.grammar_scorer = GrammarScorer()

    def evaluate(
        self,
        topic: str,
        transcript: str,
        delivery_score: float,
        speech_rate_wpm: int,
        pause_ratio: float,
        filler_count: int
    ):

        # ---------------------------------
        # Step 1 : Argument Quality
        # ---------------------------------

        argument_quality = self.argument_predictor.predict(
            topic,
            transcript
        )

        # ---------------------------------
        # Step 2 : Topic Relevance
        # ---------------------------------

        topic_relevance = self.topic_calculator.calculate(
            topic,
            transcript
        )

        # ---------------------------------
        # Step 3 : Content Score
        # ---------------------------------

        content_score = ScoreCalculator.calculate_content_score(
            argument_quality,
            topic_relevance
        )

        # ---------------------------------
        # Step 4 : Grammar Analysis
        # ---------------------------------

        # ---------------------------------
# Step 4 : Grammar Analysis
# ---------------------------------

        grammar_result = self.grammar_scorer.analyze_text(
            transcript
        )

        grammar_score = grammar_result["grammar_score"]

        # Remove grammar_score from the analysis
        grammar_analysis = grammar_result.copy()
        grammar_analysis.pop("grammar_score")

        # ---------------------------------
        # Step 5 : Overall Score
        # ---------------------------------

        overall_score = ScoreCalculator.calculate_overall_score(
            content_score,
            delivery_score,
            grammar_score
        )

        # ---------------------------------
        # Step 6 : Final Response
        # ---------------------------------

        return {

            "content_score": content_score,

            "argument_quality": argument_quality,

            "topic_relevance": topic_relevance,

            "delivery_score": delivery_score,

            "grammar_score": grammar_score,

            "grammar_analysis": grammar_analysis,

            "overall_score": overall_score

        }