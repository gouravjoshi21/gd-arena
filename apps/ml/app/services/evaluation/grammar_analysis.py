import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

_grammar_tool = None


def get_grammar_tool():
    """Lazily initialize LanguageTool instance."""
    global _grammar_tool
    if _grammar_tool is None:
        try:
            import language_tool_python
            _grammar_tool = language_tool_python.LanguageTool("en-US")
        except Exception as e:
            logger.error(f"Failed to initialize LanguageTool: {e}")
            _grammar_tool = None
    return _grammar_tool


def analyze_grammar(text: str) -> Dict[str, Any]:
    if not text or not text.strip():
        return {
            "grammar_score": 0.0,
            "grammar_analysis": {
                "errors_detected": 0,
                "error_rate": 0.0,
                "summary": "No transcript provided.",
                "errors": []
            }
        }

    words = text.strip().split()
    word_count = len(words)
    if word_count < 5:
        return {
            "grammar_score": 0.0,
            "grammar_analysis": {
                "errors_detected": 0,
                "error_rate": 0.0,
                "summary": "Insufficient speech sample to evaluate grammar (< 5 words).",
                "errors": []
            }
        }

    tool = get_grammar_tool()
    if tool is None:
        return {
            "grammar_score": 8.0,
            "grammar_analysis": {
                "errors_detected": 0,
                "error_rate": 0.0,
                "summary": "Grammar checking tool unavailable.",
                "errors": []
            }
        }

    try:
        # Check transcript
        matches = tool.check(text)

        # Filter spelling errors and punctuation-only suggestions
        filtered_matches = []

        for match in matches:
            if getattr(match, "rule_issue_type", None) == "misspelling":
                continue

            original_text = text[
                match.offset:match.offset + match.error_length
            ]

            # Ignore changes that only add/remove punctuation or spaces.
            # Example: " and" -> ", and"
            if match.replacements:
                replacement = match.replacements[0]

                original_words = "".join(
                    c.lower() for c in original_text if c.isalnum()
                )
                replacement_words = "".join(
                    c.lower() for c in replacement if c.isalnum()
                )

                if original_words == replacement_words:
                    continue

            filtered_matches.append(match)

        matches = filtered_matches

        # Count words
        word_count = len(text.split())

        # Extract remaining grammar errors
        errors: List[Dict[str, Any]] = []

        for match in matches:
            original_text = text[
                match.offset:match.offset + match.error_length
            ]

            sentence = getattr(match, "sentence", None)
            if not sentence or not isinstance(sentence, str) or not sentence.strip():
                start = max(0, text.rfind(".", 0, match.offset) + 1)
                end = text.find(".", match.offset + match.error_length)
                if end == -1:
                    end = len(text)
                else:
                    end = end + 1
                sentence = text[start:end].strip()
            else:
                sentence = sentence.strip()

            message = getattr(match, "message", "") or ""

            errors.append({
                "error": original_text,
                "correction": (
                    match.replacements[0]
                    if match.replacements else ""
                ),
                "sentence": sentence,
                "message": message
            })

        # Calculate error rate
        error_rate = (
            len(errors) / word_count
            if word_count > 0 else 0.0
        )

        # Calculate grammar score (0 - 10)
        base_grammar_score = 10.0 * (1.0 - min(error_rate, 1.0))
        base_grammar_score = max(0.0, min(10.0, base_grammar_score))

        # Sample size scaling: small utterances (< 25 words) should not receive full 10/10 confidence
        if word_count < 25:
            confidence = max(0.1, word_count / 25.0)
            grammar_score = round(base_grammar_score * confidence, 2)
        else:
            grammar_score = round(base_grammar_score, 2)

        # Analysis summary
        if len(errors) == 0:
            analysis = "No grammar errors were detected." if word_count >= 25 else f"Limited speech sample ({word_count} words). No errors detected."
        else:
            analysis = f"{len(errors)} grammar issue(s) were detected."

        return {
            "grammar_score": grammar_score,
            "grammar_analysis": {
                "errors_detected": len(errors),
                "error_rate": round(error_rate, 4),
                "summary": analysis,
                "errors": errors
            }
        }
    except Exception as e:
        logger.error(f"Error analyzing grammar: {e}")
        return {
            "grammar_score": 7.5,
            "grammar_analysis": {
                "errors_detected": 0,
                "error_rate": 0.0,
                "summary": f"Grammar analysis encountered an error: {str(e)}",
                "errors": []
            }
        }
