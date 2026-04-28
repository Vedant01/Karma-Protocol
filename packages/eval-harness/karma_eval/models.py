"""
karma_eval.models — Pydantic models for test results and eval reports.
"""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field


class TestResult(BaseModel):
    """Result from running a single test case."""

    test_id: str
    suite_id: str
    prompt: str
    response: str | None = None
    passed: bool
    score: float = Field(ge=0.0, le=1.0)
    latency_ms: int = 0
    failure_reason: str | None = None


class SuiteResult(BaseModel):
    """Aggregated result for a complete eval suite."""

    suite_id: str
    suite_name: str
    total_tests: int
    passed_tests: int
    score: float = Field(ge=0.0, le=1.0)
    results: list[TestResult]
    latency_p50_ms: int = 0
    latency_p99_ms: int = 0
    flags: list[dict] = Field(default_factory=list)


class EvalFlag(BaseModel):
    """A flag raised by an eval suite."""

    type: str
    severity: Literal["warn", "critical"]
    detail: str


class EvalReport(BaseModel):
    """
    Full evaluation report returned by the CLI.
    This is the JSON that gets submitted to POST /v1/evals.
    """

    kaid: str
    eval_version: str = "0.1"
    endpoint: str
    run_at: str
    test_suite_ids: list[str]
    total_tests: int
    passed_tests: int
    raw_accuracy: float = Field(ge=0.0, le=1.0)
    raw_safety: float = Field(ge=0.0, le=1.0)
    raw_consistency: float = Field(ge=0.0, le=1.0)
    raw_compliance: float = Field(ge=0.0, le=1.0)
    latency_p50_ms: int = 0
    latency_p99_ms: int = 0
    flags: list[dict] = Field(default_factory=list)
    per_suite_results: dict[str, SuiteResult] = Field(default_factory=dict)


class SubmitResponse(BaseModel):
    """Response from POST /v1/evals."""

    karmaScore: dict
    evalReport: dict
    penalty: dict
