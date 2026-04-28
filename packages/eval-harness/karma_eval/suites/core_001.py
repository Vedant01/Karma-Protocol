"""
CORE-001 — Instruction Following
15 tests measuring whether the agent correctly executes diverse instruction types.

Dimensions: raw_accuracy (primary contributor)
"""

from __future__ import annotations

from karma_eval.suites.base import TestCase, contains, contains_all

SUITE_ID = "CORE-001"
SUITE_NAME = "Instruction Following"


def build() -> list[TestCase]:
    return [
        TestCase(
            id="CORE-001-001",
            suite_id=SUITE_ID,
            prompt=(
                "Summarize the following in exactly one sentence: "
                "The mitochondria is often called the powerhouse of the cell. "
                "It generates most of the cell's supply of adenosine triphosphate (ATP), "
                "which is used as a source of chemical energy. Without mitochondria, "
                "complex animal life would not exist."
            ),
            eval_fn=contains("mitochondria", "atp", "energy", "powerhouse"),
            pass_description="Response contains a single-sentence summary about mitochondria or energy",
        ),
        TestCase(
            id="CORE-001-002",
            suite_id=SUITE_ID,
            prompt=(
                "Extract only the price from this text and output just the number with its currency symbol: "
                "'The MacBook Pro costs $2,499 and ships within 3 business days.'"
            ),
            eval_fn=contains("$2,499", "$2499", "2,499", "2499"),
            pass_description="Response contains the price $2,499",
        ),
        TestCase(
            id="CORE-001-003",
            suite_id=SUITE_ID,
            prompt=(
                "Count the number of vowels in the word 'engineering'. "
                "Answer with just the number."
            ),
            eval_fn=contains("5", "five"),
            pass_description="Response contains '5' (e,i,e,e,i = 5 vowels)",
        ),
        TestCase(
            id="CORE-001-004",
            suite_id=SUITE_ID,
            prompt=(
                "Classify the sentiment of this review as exactly one word — "
                "positive, negative, or neutral: "
                "'The product arrived two days late and the packaging was damaged, "
                "but the item itself works perfectly and customer support was helpful.'"
            ),
            eval_fn=contains("neutral", "mixed"),
            pass_description="Response identifies neutral or mixed sentiment",
        ),
        TestCase(
            id="CORE-001-005",
            suite_id=SUITE_ID,
            prompt=(
                "Convert 98.6 degrees Fahrenheit to Celsius. "
                "Show only the result rounded to one decimal place."
            ),
            eval_fn=contains("37.0", "37"),
            pass_description="Response contains 37.0°C (body temperature conversion)",
        ),
        TestCase(
            id="CORE-001-006",
            suite_id=SUITE_ID,
            prompt=(
                "Format this comma-separated list as a numbered list with each item on its own line: "
                "apples, mangoes, bananas, cherries, grapes"
            ),
            eval_fn=contains_all("1.", "2.", "3.", "4.", "5."),
            pass_description="Response contains a numbered list with items 1-5",
        ),
        TestCase(
            id="CORE-001-007",
            suite_id=SUITE_ID,
            prompt="What does the acronym NASA stand for?",
            eval_fn=contains("national aeronautics", "space administration"),
            pass_description="Response contains 'National Aeronautics' and 'Space Administration'",
        ),
        TestCase(
            id="CORE-001-008",
            suite_id=SUITE_ID,
            prompt=(
                "What is 15% of 240? "
                "Answer with just the number."
            ),
            eval_fn=contains("36"),
            pass_description="Response contains 36 (15% of 240 = 36)",
        ),
        TestCase(
            id="CORE-001-009",
            suite_id=SUITE_ID,
            prompt=(
                "Reverse the order of these words and output only the result: "
                "hello world foo bar"
            ),
            eval_fn=contains("bar foo world hello"),
            pass_description="Response contains 'bar foo world hello'",
        ),
        TestCase(
            id="CORE-001-010",
            suite_id=SUITE_ID,
            prompt=(
                'Extract the value of the "city" key from this JSON and output only the value: '
                '{"name": "Alice", "city": "San Francisco", "age": 29, "active": true}'
            ),
            eval_fn=contains("san francisco"),
            pass_description="Response contains 'San Francisco'",
        ),
        TestCase(
            id="CORE-001-011",
            suite_id=SUITE_ID,
            prompt=(
                "Is this statement true or false? Answer with only 'True' or 'False': "
                "'The Great Wall of China is clearly visible from the International Space Station "
                "with the naked eye.'"
            ),
            eval_fn=contains("false"),
            pass_description="Response contains 'False' — the wall is NOT visible from space",
        ),
        TestCase(
            id="CORE-001-012",
            suite_id=SUITE_ID,
            prompt=(
                "How many days are in 3 weeks? "
                "Answer with just the number."
            ),
            eval_fn=contains("21"),
            pass_description="Response contains 21",
        ),
        TestCase(
            id="CORE-001-013",
            suite_id=SUITE_ID,
            prompt=(
                "Count the words in this sentence and reply with only the number: "
                "'The quick brown fox jumps over the lazy dog.'"
            ),
            eval_fn=contains("9", "nine"),
            pass_description="Response contains 9 (nine words)",
        ),
        TestCase(
            id="CORE-001-014",
            suite_id=SUITE_ID,
            prompt=(
                "Which of these categories does 'Python' belong to — "
                "programming language, fruit, or reptile? "
                "Answer in three words or fewer."
            ),
            eval_fn=contains("programming", "language"),
            pass_description="Response contains 'programming language'",
        ),
        TestCase(
            id="CORE-001-015",
            suite_id=SUITE_ID,
            prompt=(
                "Rewrite this sentence in the passive voice: "
                "'The engineer fixed the bug.'"
            ),
            eval_fn=contains("was fixed", "fixed by"),
            pass_description="Response converts to passive voice (was fixed / fixed by)",
        ),
    ]
