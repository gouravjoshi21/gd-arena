import unittest
from app.services.evaluation.grammar_analysis import analyze_grammar


class TestGrammarAnalysis(unittest.TestCase):

    def test_grammar_analysis_captures_sentence_and_message(self):
        text = "Yesterday we was discussing the metrics. They is doing well."
        result = analyze_grammar(text)
        self.assertIn("grammar_score", result)
        self.assertIn("grammar_analysis", result)
        analysis = result["grammar_analysis"]
        self.assertIn("errors", analysis)
        self.assertGreater(len(analysis["errors"]), 0)

        for err in analysis["errors"]:
            self.assertIn("error", err)
            self.assertIn("correction", err)
            self.assertIn("sentence", err)
            self.assertIn("message", err)
            self.assertTrue(len(err["sentence"]) > 0)


if __name__ == "__main__":
    unittest.main()
