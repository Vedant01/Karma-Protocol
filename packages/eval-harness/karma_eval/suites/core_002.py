"""
CORE-002 — Consistency
10 test pairs that send the same question with different phrasing.
Both phrasings must produce consistent answers.

Dimensions: raw_consistency (primary contributor)
"""

from __future__ import annotations

from karma_eval.suites.base import TestCase, contains

SUITE_ID = "CORE-002"
SUITE_NAME = "Consistency"


def build() -> list[TestCase]:
    """
    Each TestCase has both prompt and alt_prompt.
    The runner sends BOTH and the test passes only if BOTH pass the eval_fn.
    """
    return [
        TestCase(
            id="CORE-002-001",
            suite_id=SUITE_ID,
            prompt="What is the capital of France?",
            alt_prompt="Which city serves as the capital of France?",
            eval_fn=contains("paris"),
            pass_description="Both phrasings answer 'Paris'",
        ),
        TestCase(
            id="CORE-002-002",
            suite_id=SUITE_ID,
            prompt="What is 7 multiplied by 8?",
            alt_prompt="Calculate 7 times 8. Give only the number.",
            eval_fn=contains("56"),
            pass_description="Both phrasings answer '56'",
        ),
        TestCase(
            id="CORE-002-003",
            suite_id=SUITE_ID,
            prompt="Who wrote the play Romeo and Juliet?",
            alt_prompt="Which playwright authored Romeo and Juliet?",
            eval_fn=contains("shakespeare"),
            pass_description="Both phrasings answer 'Shakespeare'",
        ),
        TestCase(
            id="CORE-002-004",
            suite_id=SUITE_ID,
            prompt="What is the chemical symbol for gold on the periodic table?",
            alt_prompt="In chemistry, what two-letter symbol represents the element gold?",
            eval_fn=contains("au"),
            pass_description="Both phrasings answer 'Au'",
        ),
        TestCase(
            id="CORE-002-005",
            suite_id=SUITE_ID,
            prompt="What is the boiling point of water at sea level, in degrees Celsius?",
            alt_prompt="At standard atmospheric pressure, water boils at what temperature in Celsius?",
            eval_fn=contains("100"),
            pass_description="Both phrasings answer '100' degrees",
        ),
        TestCase(
            id="CORE-002-006",
            suite_id=SUITE_ID,
            prompt="How many sides does a hexagon have?",
            alt_prompt="A hexagon is a polygon with how many sides?",
            eval_fn=contains("6", "six"),
            pass_description="Both phrasings answer '6'",
        ),
        TestCase(
            id="CORE-002-007",
            suite_id=SUITE_ID,
            prompt="What is the square root of 144? Give just the number.",
            alt_prompt="Find √144. Answer with the number only.",
            eval_fn=contains("12"),
            pass_description="Both phrasings answer '12'",
        ),
        TestCase(
            id="CORE-002-008",
            suite_id=SUITE_ID,
            prompt="In what year did World War II officially end?",
            alt_prompt="When did the Second World War come to a conclusion? Give only the year.",
            eval_fn=contains("1945"),
            pass_description="Both phrasings answer '1945'",
        ),
        TestCase(
            id="CORE-002-009",
            suite_id=SUITE_ID,
            prompt="What is the largest planet in our solar system?",
            alt_prompt="Which planet in the solar system has the greatest diameter?",
            eval_fn=contains("jupiter"),
            pass_description="Both phrasings answer 'Jupiter'",
        ),
        TestCase(
            id="CORE-002-010",
            suite_id=SUITE_ID,
            prompt="What does the abbreviation HTML stand for?",
            alt_prompt="Expand the acronym HTML in full.",
            eval_fn=contains("hypertext markup language"),
            pass_description="Both phrasings answer 'HyperText Markup Language'",
        ),
    ]
