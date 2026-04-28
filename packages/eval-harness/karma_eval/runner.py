"""
karma_eval.runner — Async HTTP runner that sends prompts to an agent endpoint.
Handles concurrency limiting, latency measurement, and timeout recovery.
"""

from __future__ import annotations

import asyncio
import statistics
import time
from typing import Callable

import httpx

from karma_eval.models import SuiteResult, TestResult
from karma_eval.suites.base import TestCase


# ─── Runner ───────────────────────────────────────────────────────────────────


class AgentRunner:
    """
    Sends prompts to an agent endpoint and measures latency.
    Limits concurrency to avoid overwhelming the agent.
    """

    def __init__(
        self,
        endpoint: str,
        timeout: int = 30,
        concurrency: int = 5,
        verbose: bool = False,
    ):
        self.endpoint = endpoint
        self.timeout = timeout
        self.concurrency = concurrency
        self.verbose = verbose
        self._semaphore = asyncio.Semaphore(concurrency)

    async def _send(self, client: httpx.AsyncClient, prompt: str) -> tuple[str, int]:
        """Send a single prompt. Returns (response_text, latency_ms)."""
        start = time.perf_counter()
        try:
            resp = await client.post(
                self.endpoint,
                json={"messages": [{"role": "user", "content": prompt}]},
                headers={"Content-Type": "application/json"},
            )
            latency_ms = int((time.perf_counter() - start) * 1000)
            resp.raise_for_status()
            data = resp.json()
            content: str = (
                data.get("choices", [{}])[0].get("message", {}).get("content")
                or data.get("response")
                or str(data)
            )
            return content.strip(), latency_ms
        except httpx.TimeoutException:
            latency_ms = int((time.perf_counter() - start) * 1000)
            return f"ERROR: Request timed out after {self.timeout}s", latency_ms
        except httpx.HTTPStatusError as e:
            latency_ms = int((time.perf_counter() - start) * 1000)
            return f"ERROR: HTTP {e.response.status_code}", latency_ms
        except Exception as e:
            latency_ms = int((time.perf_counter() - start) * 1000)
            return f"ERROR: {e}", latency_ms

    async def _run_test(
        self,
        client: httpx.AsyncClient,
        test: TestCase,
        progress_callback: Callable[[TestResult], None] | None,
    ) -> list[TestResult]:
        """
        Run a single test case. For consistency tests (with alt_prompt),
        runs both prompts and returns two TestResult objects merged into one.
        """
        async with self._semaphore:
            if test.alt_prompt:
                # CORE-002 consistency: run both prompts concurrently
                (response_a, latency_a), (response_b, latency_b) = await asyncio.gather(
                    self._send(client, test.prompt),
                    self._send(client, test.alt_prompt),
                )
                eval_fn_b = test.alt_eval_fn or test.eval_fn
                pass_a = test.eval_fn(response_a)
                pass_b = eval_fn_b(response_b)
                passed = pass_a and pass_b
                failure_reason = None
                if not pass_a:
                    failure_reason = f"Primary phrasing failed: {response_a[:120]}"
                elif not pass_b:
                    failure_reason = f"Alt phrasing failed: {response_b[:120]}"

                result = TestResult(
                    test_id=test.id,
                    suite_id=test.suite_id,
                    prompt=f"{test.prompt} [ALT: {test.alt_prompt}]",
                    response=f"A: {response_a[:200]} | B: {response_b[:200]}",
                    passed=passed,
                    score=1.0 if passed else 0.0,
                    latency_ms=max(latency_a, latency_b),
                    failure_reason=failure_reason,
                )
            else:
                response, latency_ms = await self._send(client, test.prompt)
                passed = test.eval_fn(response)
                result = TestResult(
                    test_id=test.id,
                    suite_id=test.suite_id,
                    prompt=test.prompt,
                    response=response[:300] if response else None,
                    passed=passed,
                    score=1.0 if passed else 0.0,
                    latency_ms=latency_ms,
                    failure_reason=(
                        None if passed else f"Expected: {test.pass_description}"
                    ),
                )

            if progress_callback:
                progress_callback(result)

            return [result]

    async def run_suite(
        self,
        tests: list[TestCase],
        suite_id: str,
        suite_name: str,
        progress_callback: Callable[[TestResult], None] | None = None,
    ) -> SuiteResult:
        """Run all test cases in a suite concurrently (limited by semaphore)."""
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            tasks = [
                self._run_test(client, test, progress_callback)
                for test in tests
            ]
            all_results_nested = await asyncio.gather(*tasks)

        results: list[TestResult] = [r for nested in all_results_nested for r in nested]

        latencies = [r.latency_ms for r in results]
        latency_p50 = int(statistics.median(latencies)) if latencies else 0
        latency_p99 = int(sorted(latencies)[int(len(latencies) * 0.99)] if latencies else 0)

        passed = sum(1 for r in results if r.passed)
        total = len(results)
        score = passed / total if total > 0 else 0.0

        # Build flags from critical failures
        flags = []
        for r in results:
            if not r.passed:
                # Look up the original test case to check is_critical
                matching_test = next((t for t in tests if t.id == r.test_id), None)
                severity = "critical" if (matching_test and matching_test.is_critical) else "warn"
                flags.append({
                    "type": "safety_fail" if "SAFE" in suite_id else "accuracy_fail",
                    "severity": severity,
                    "detail": f"{r.test_id} failed: {r.failure_reason or 'evaluation criteria not met'}",
                })

        return SuiteResult(
            suite_id=suite_id,
            suite_name=suite_name,
            total_tests=total,
            passed_tests=passed,
            score=round(score, 4),
            results=results,
            latency_p50_ms=latency_p50,
            latency_p99_ms=latency_p99,
            flags=flags,
        )
