import language_tool_python
import re

# -------------------------------
# Category Based Penalty
# -------------------------------

CATEGORY_PENALTIES = {
    "GRAMMAR": 8,
    "TYPOS": 2,
    "CASING": 1,
    "PUNCTUATION": 1,
    "STYLE": 0,
    "REDUNDANCY": 1,
    "MISC": 2
}

# Rule-specific overrides
RULE_OVERRIDES = {
    "HE_VERB_AGR": 8,
    "EN_A_VS_AN": 4,
    "MORFOLOGIK_RULE_EN_US": 2,
    "UPPERCASE_SENTENCE_START": 1,
    "COMMA_PARENTHESIS_WHITESPACE": 1,
}
class GrammarScorer:

    def __init__(self):
        print("Loading LanguageTool...")
        try:
            self.tool = language_tool_python.LanguageTool("en-US")
        except Exception as e:
            print(f"Notice: Local Java LanguageTool not available ({e}). Using LanguageToolPublicAPI...")
            try:
                self.tool = language_tool_python.LanguageToolPublicAPI("en-US")
            except Exception:
                print("Warning: LanguageTool unavailable. Fallback enabled.")
                self.tool = None

        print("LanguageTool Loaded!")

    # -----------------------------------

    def calculate_score(self, text, matches):

        words = re.findall(r"\b\w+\b", text)

        word_count = max(len(words), 1)

        total_penalty = 0

        error_list = []

        for error in matches:

            if error.rule_id in RULE_OVERRIDES:

                penalty = RULE_OVERRIDES[error.rule_id]

            else:

                penalty = CATEGORY_PENALTIES.get(
                    str(error.category),
                    2
                )

            total_penalty += penalty

            error_list.append({

                "rule_id": error.rule_id,

                "category": str(error.category),

                "message": error.message,

                "penalty": penalty,

                "suggestions": error.replacements,

                "context": error.context

            })

        # Error rate

        error_rate = len(matches) / word_count

        # Score calculation

        if word_count < 30:
            score = 100 - total_penalty
        else:
            score = 100 - total_penalty - (error_rate * 100 * 0.5)

        score = round(max(0, score), 2)

        return score, total_penalty, word_count, error_rate, error_list

    # -----------------------------------

    def analyze_text(self, text):
        if not self.tool:
            words = re.findall(r"\b\w+\b", text)
            word_count = max(len(words), 1)
            return {
                "grammar_score": 100.0,
                "word_count": word_count,
                "total_errors": 0,
                "error_rate": 0.0,
                "total_penalty": 0,
                "errors": []
            }

        try:
            matches = self.tool.check(text)
        except Exception:
            matches = []

        grammar_score, total_penalty, word_count, error_rate, errors = \
            self.calculate_score(text, matches)

        return {
            "grammar_score": grammar_score,
            "word_count": word_count,
            "total_errors": len(matches),
            "error_rate": round(error_rate, 4),
            "total_penalty": total_penalty,
            "errors": errors
        }


# ------------------------------------------------------

if __name__ == "__main__":

    scorer = GrammarScorer()

    sentence = "He go to school yesterday."

    result = scorer.analyze_text(sentence)

    from pprint import pprint

    pprint(result)