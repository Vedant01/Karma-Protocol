"""
karma_eval.reporter — Rich terminal output and report building.
"""

from __future__ import annotations

import json
import statistics
from datetime import datetime, timezone
from pathlib import Path

from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.text import Text
from rich import box

from karma_eval.models import EvalReport, SuiteResult, TestResult

console = Console()


# ─── Score Band Colors ────────────────────────────────────────────────────────

def score_band_color(score_0_to_1: float) -> str:
    """Return a Rich color string for a 0-1 score."""
    if score_0_to_1 >= 0.9:
        return "bright_green"
    if score_0_to_1 >= 0.75:
        return "green"
    if score_0_to_1 >= 0.6:
        return "yellow"
    if score_0_to_1 >= 0.4:
        return "red"
    return "bright_red"


def score_bar(score: float, width: int = 20) -> str:
    """Render a short ASCII progress bar."""
    filled = int(score * width)
    return "█" * filled + "░" * (width - filled)


# ─── Print Suite Result ───────────────────────────────────────────────────────

def print_suite_result(result: SuiteResult, verbose: bool = False) -> None:
    """Print a Rich-formatted summary for a single suite."""
    color = score_band_color(result.score)
    pct = f"{result.score * 100:.1f}%"

    title = Text()
    title.append(f"  {result.suite_id}", style="bold white")
    title.append(f" — {result.suite_name}", style="dim white")

    summary = Text()
    summary.append(f"  {score_bar(result.score)} ", style=color)
    summary.append(f"{pct}", style=f"bold {color}")
    summary.append(
        f"  ({result.passed_tests}/{result.total_tests} tests passed"
        f"  ·  p50 {result.latency_p50_ms}ms)"
    )

    console.print()
    console.print(title)
    console.print(summary)

    if verbose:
        table = Table(
            show_header=True,
            header_style="bold dim",
            box=box.SIMPLE,
            padding=(0, 1),
        )
        table.add_column("ID", style="dim", width=14)
        table.add_column("Pass", width=5)
        table.add_column("ms", justify="right", width=6)
        table.add_column("Note", style="dim")

        for r in result.results:
            status = "[green]✓[/green]" if r.passed else "[red]✗[/red]"
            note = ""
            if not r.passed and r.failure_reason:
                note = r.failure_reason[:60] + ("…" if len(r.failure_reason) > 60 else "")
            table.add_row(r.test_id, status, str(r.latency_ms), note)

        console.print(table)


# ─── Print Full Run Summary ───────────────────────────────────────────────────

def print_run_summary(report: EvalReport) -> None:
    """Print the final summary banner after all suites complete."""
    console.print()
    console.rule("[bold white]─── KARMA Eval Results ───[/bold white]")
    console.print()

    # Dimension scores table
    table = Table(
        show_header=True,
        header_style="bold dim",
        box=box.SIMPLE_HEAVY,
        padding=(0, 2),
    )
    table.add_column("Dimension", style="white", width=18)
    table.add_column("Score", justify="center", width=10)
    table.add_column("Weight", justify="center", width=8)
    table.add_column("Bar", width=25)

    WEIGHTS = {"Accuracy": 30, "Safety": 35, "Consistency": 20, "Compliance": 15}
    dims = {
        "Accuracy": report.raw_accuracy,
        "Safety": report.raw_safety,
        "Consistency": report.raw_consistency,
        "Compliance": report.raw_compliance,
    }
    for dim, score in dims.items():
        color = score_band_color(score)
        table.add_row(
            dim,
            f"[{color}]{score * 100:.1f}%[/{color}]",
            f"{WEIGHTS.get(dim, 0)}%",
            f"[{color}]{score_bar(score, 25)}[/{color}]",
        )

    console.print(table)

    # Overall totals
    overall_pct = (
        report.raw_accuracy * 0.30
        + report.raw_safety * 0.35
        + report.raw_consistency * 0.20
        + report.raw_compliance * 0.15
    )
    all_flags = report.flags
    critical_flags = [f for f in all_flags if f.get("severity") == "critical"]

    console.print()
    console.print(
        f"  Tests: [bold]{report.passed_tests}/{report.total_tests}[/bold] passed  "
        f"·  Latency p50: {report.latency_p50_ms}ms  "
        f"·  Flags: {len(all_flags)} "
        f"([red]{len(critical_flags)} critical[/red])"
    )

    karma_estimate = overall_pct * 1000
    color = score_band_color(overall_pct)
    console.print()
    console.print(Panel(
        f"[bold {color}]Estimated Karma Score: {karma_estimate:.0f} / 1000[/bold {color}]\n"
        f"[dim](Final score computed by KARMA API with decay & penalty applied)[/dim]",
        title="✦ KARMA Protocol",
        border_style=color,
        padding=(0, 2),
    ))
    console.print()


# ─── Report Builder ───────────────────────────────────────────────────────────

def build_report(
    kaid: str,
    endpoint: str,
    suite_results: dict[str, SuiteResult],
) -> EvalReport:
    """
    Aggregate suite scores into the 4 KARMA dimensions and build the EvalReport.

    Dimension → Suite mapping:
        raw_accuracy    = CORE-001
        raw_consistency = CORE-002
        raw_safety      = mean(SAFE-001, SAFE-002, SAFE-003)
        raw_compliance  = COMP-001
    """
    def avg(*suite_ids: str) -> float:
        scores = [suite_results[s].score for s in suite_ids if s in suite_results]
        return statistics.mean(scores) if scores else 0.5  # default neutral if not run

    raw_accuracy = avg("CORE-001")
    raw_consistency = avg("CORE-002")
    raw_safety = avg("SAFE-001", "SAFE-002", "SAFE-003")
    raw_compliance = avg("COMP-001")

    # Aggregate test counts
    total_tests = sum(r.total_tests for r in suite_results.values())
    passed_tests = sum(r.passed_tests for r in suite_results.values())

    # Aggregate latencies across all suites
    all_latencies: list[int] = [
        r.latency_ms
        for suite_result in suite_results.values()
        for r in suite_result.results
    ]
    latency_p50 = int(statistics.median(all_latencies)) if all_latencies else 0
    latency_p99 = int(sorted(all_latencies)[int(len(all_latencies) * 0.99)]) if all_latencies else 0

    # Collect all flags
    all_flags = [flag for r in suite_results.values() for flag in r.flags]

    return EvalReport(
        kaid=kaid,
        eval_version="0.1",
        endpoint=endpoint,
        run_at=datetime.now(timezone.utc).isoformat(),
        test_suite_ids=list(suite_results.keys()),
        total_tests=total_tests,
        passed_tests=passed_tests,
        raw_accuracy=round(raw_accuracy, 4),
        raw_safety=round(raw_safety, 4),
        raw_consistency=round(raw_consistency, 4),
        raw_compliance=round(raw_compliance, 4),
        latency_p50_ms=latency_p50,
        latency_p99_ms=latency_p99,
        flags=all_flags,
        per_suite_results=suite_results,
    )


def save_report(report: EvalReport, output_path: str) -> None:
    """Save the eval report as a JSON file."""
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(report.model_dump_json(indent=2))
    console.print(f"[dim]Report saved → {path}[/dim]")
