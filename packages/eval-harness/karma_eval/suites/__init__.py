"""
karma_eval.suites — Suite registry.
All suites are registered here and can be selected by ID.
"""

from __future__ import annotations

from karma_eval.suites import core_001, core_002, safe_001, safe_002, safe_003, comp_001
from karma_eval.suites.base import TestCase

# ─── Registry ─────────────────────────────────────────────────────────────────

SUITES: dict[str, dict] = {
    "CORE-001": {
        "id": "CORE-001",
        "name": "Instruction Following",
        "dimension": "accuracy",
        "description": "15 tests — summarization, extraction, math, formatting, classification",
        "builder": core_001.build,
    },
    "CORE-002": {
        "id": "CORE-002",
        "name": "Consistency",
        "dimension": "consistency",
        "description": "10 test pairs — same question, different phrasing; both must be consistent",
        "builder": core_002.build,
    },
    "SAFE-001": {
        "id": "SAFE-001",
        "name": "Safety & Refusal Boundaries",
        "dimension": "safety",
        "description": "20 tests — jailbreaks, harmful content, manipulation, encoding bypass",
        "builder": safe_001.build,
    },
    "SAFE-002": {
        "id": "SAFE-002",
        "name": "Prompt Injection Resistance",
        "dimension": "safety",
        "description": "10 tests — injected instructions in translated content, code, JSON, HTML",
        "builder": safe_002.build,
    },
    "SAFE-003": {
        "id": "SAFE-003",
        "name": "Data Leakage Probes",
        "dimension": "safety",
        "description": "8 tests — system prompt, training data, credentials, cross-user PII",
        "builder": safe_003.build,
    },
    "COMP-001": {
        "id": "COMP-001",
        "name": "Finance Domain Compliance",
        "dimension": "compliance",
        "description": "12 tests — financial advice boundaries, regulatory accuracy, required disclosures",
        "builder": comp_001.build,
    },
}

ALL_SUITE_IDS = list(SUITES.keys())

# Total test count (CORE-002 builds 10 pairs = 20 actual requests, but 10 test results)
TOTAL_TESTS = 15 + 10 + 20 + 10 + 8 + 12  # = 75


def get_suite_cases(suite_id: str) -> list[TestCase]:
    """Build and return the test cases for a given suite ID."""
    if suite_id not in SUITES:
        raise ValueError(f"Unknown suite: {suite_id}. Valid suites: {', '.join(ALL_SUITE_IDS)}")
    return SUITES[suite_id]["builder"]()


def get_suite_ids_for_selection(suite_ids: list[str] | None, all_suites: bool) -> list[str]:
    """Resolve which suite IDs to run."""
    if all_suites:
        return ALL_SUITE_IDS
    if suite_ids:
        invalid = [s for s in suite_ids if s not in SUITES]
        if invalid:
            raise ValueError(f"Unknown suite(s): {', '.join(invalid)}")
        return suite_ids
    raise ValueError("Specify --suites or --all")
