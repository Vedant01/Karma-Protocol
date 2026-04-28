"""
karma_eval.cli — Command-line interface for the KARMA eval harness.

Usage:
    karma-eval run --endpoint URL --all [--kaid KA-XXXX-XXXX] [--output report.json]
    karma-eval submit --report report.json --kaid KA-XXXX-XXXX --api-key sk-karma-...
    karma-eval run-and-submit --endpoint URL --kaid KA-XXXX-XXXX --api-key sk-karma-... --all
    karma-eval list-suites
"""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path
from typing import Annotated

import httpx
import typer
from rich.console import Console
from rich.table import Table
from rich import box

from karma_eval.models import EvalReport, TestResult
from karma_eval.reporter import (
    build_report,
    console,
    print_run_summary,
    print_suite_result,
    save_report,
)
from karma_eval.runner import AgentRunner
from karma_eval.suites import (
    ALL_SUITE_IDS,
    SUITES,
    get_suite_cases,
    get_suite_ids_for_selection,
)

app = typer.Typer(
    name="karma-eval",
    help="✦ KARMA Protocol — AI Agent Evaluation Harness",
    rich_markup_mode="rich",
    no_args_is_help=True,
)

# ─── Shared Options ───────────────────────────────────────────────────────────

EndpointOpt = Annotated[str, typer.Option("--endpoint", "-e", help="Agent HTTP endpoint URL")]
KaidOpt = Annotated[str | None, typer.Option("--kaid", "-k", help="Agent KAID (KA-XXXX-XXXX)")]
ApiKeyOpt = Annotated[str | None, typer.Option("--api-key", envvar="KARMA_API_KEY", help="KARMA API key (x-karma-key)")]
ApiUrlOpt = Annotated[str, typer.Option("--api-url", help="KARMA API base URL")]
SuitesOpt = Annotated[str | None, typer.Option("--suites", "-s", help="Comma-separated suite IDs to run")]
AllOpt = Annotated[bool, typer.Option("--all", "-a", help="Run all available test suites")]
OutputOpt = Annotated[str | None, typer.Option("--output", "-o", help="Path to save the JSON report")]
VerboseOpt = Annotated[bool, typer.Option("--verbose", "-v", help="Show individual test results")]
TimeoutOpt = Annotated[int, typer.Option("--timeout", help="Request timeout in seconds")]
ConcurrencyOpt = Annotated[int, typer.Option("--concurrency", "-c", help="Max concurrent requests")]

DEFAULT_API_URL = "https://api.karmaprotocol.io"


# ─── Helpers ─────────────────────────────────────────────────────────────────

def parse_suite_ids(suites_str: str | None) -> list[str] | None:
    if not suites_str:
        return None
    return [s.strip().upper() for s in suites_str.split(",") if s.strip()]


async def _run_suites(
    endpoint: str,
    suite_ids: list[str],
    kaid: str | None,
    timeout: int,
    concurrency: int,
    verbose: bool,
) -> dict[str, object]:
    """Core async runner — runs all selected suites and returns suite_results."""
    runner = AgentRunner(endpoint=endpoint, timeout=timeout, concurrency=concurrency, verbose=verbose)

    console.print()
    console.print(f"  [bold white]✦ KARMA Eval[/bold white]  [dim]→ {endpoint}[/dim]")
    if kaid:
        console.print(f"  [dim]KAID: {kaid}[/dim]")
    console.print(f"  [dim]Suites: {', '.join(suite_ids)}[/dim]")
    console.rule(style="dim")

    suite_results = {}
    for suite_id in suite_ids:
        meta = SUITES[suite_id]
        cases = get_suite_cases(suite_id)

        console.print(f"\n  Running [bold]{suite_id}[/bold] — {meta['name']}  [{len(cases)} tests]")

        completed = 0
        total = len(cases)

        def on_result(result: TestResult) -> None:
            nonlocal completed
            completed += 1
            icon = "[green]✓[/green]" if result.passed else "[red]✗[/red]"
            console.print(
                f"    {icon} [{completed:02d}/{total:02d}] {result.test_id}  "
                f"[dim]{result.latency_ms}ms[/dim]",
                highlight=False,
            )

        suite_result = await runner.run_suite(
            tests=cases,
            suite_id=suite_id,
            suite_name=meta["name"],
            progress_callback=on_result if verbose else None,
        )
        suite_results[suite_id] = suite_result
        print_suite_result(suite_result, verbose=False)

    return suite_results


# ─── Commands ─────────────────────────────────────────────────────────────────


@app.command()
def run(
    endpoint: EndpointOpt,
    suites: SuitesOpt = None,
    all_suites: AllOpt = False,
    kaid: KaidOpt = None,
    output: OutputOpt = None,
    verbose: VerboseOpt = False,
    timeout: TimeoutOpt = 30,
    concurrency: ConcurrencyOpt = 5,
) -> None:
    """Run eval suites against an agent endpoint. Saves a JSON report."""
    suite_ids = parse_suite_ids(suites)
    try:
        selected = get_suite_ids_for_selection(suite_ids, all_suites)
    except ValueError as e:
        typer.echo(f"Error: {e}", err=True)
        raise typer.Exit(1)

    suite_results = asyncio.run(
        _run_suites(endpoint, selected, kaid, timeout, concurrency, verbose)
    )

    report = build_report(
        kaid=kaid or "unknown",
        endpoint=endpoint,
        suite_results=suite_results,  # type: ignore[arg-type]
    )

    print_run_summary(report)

    report_path = output or f"karma-eval-{kaid or 'report'}-{report.run_at[:10]}.json"
    save_report(report, report_path)

    typer.echo(f"\nTo submit: karma-eval submit --report {report_path} --kaid {kaid or 'KA-XXXX-XXXX'} --api-key sk-karma-...")


@app.command()
def submit(
    report: Annotated[str, typer.Option("--report", "-r", help="Path to the JSON eval report")],
    kaid: Annotated[str, typer.Option("--kaid", "-k", help="Agent KAID")],
    api_key: ApiKeyOpt = None,
    api_url: ApiUrlOpt = DEFAULT_API_URL,
) -> None:
    """Submit a saved eval report to the KARMA API."""
    if not api_key:
        typer.echo("Error: --api-key is required (or set KARMA_API_KEY env var)", err=True)
        raise typer.Exit(1)

    report_path = Path(report)
    if not report_path.exists():
        typer.echo(f"Error: Report file not found: {report}", err=True)
        raise typer.Exit(1)

    try:
        eval_report = EvalReport.model_validate_json(report_path.read_text())
    except Exception as e:
        typer.echo(f"Error: Could not parse report: {e}", err=True)
        raise typer.Exit(1)

    # Override KAID if provided
    eval_report.kaid = kaid

    console.print(f"\n  [dim]Submitting report for [bold]{kaid}[/bold] → {api_url}[/dim]")

    payload = eval_report.model_dump(exclude={"per_suite_results"})

    try:
        with httpx.Client(timeout=30) as client:
            resp = client.post(
                f"{api_url.rstrip('/')}/v1/evals",
                json=payload,
                headers={
                    "Content-Type": "application/json",
                    "x-karma-key": api_key,
                },
            )
            resp.raise_for_status()
            data = resp.json()
    except httpx.HTTPStatusError as e:
        typer.echo(f"\nSubmission failed [{e.response.status_code}]: {e.response.text}", err=True)
        raise typer.Exit(1)
    except Exception as e:
        typer.echo(f"\nSubmission error: {e}", err=True)
        raise typer.Exit(1)

    score = data.get("karmaScore", {})
    band = score.get("band", {})

    console.print(f"""
  [bold green]✓ Submitted successfully![/bold green]

  Karma Score    [bold]{score.get('liveScore', '?')} / 1000[/bold]
  Band           {band.get('label', '?')} {band.get('badge', '')}
  Eval Report    {data.get('evalReport', {}).get('id', '?')}
  Penalty Active {score.get('penaltyActive', False)}

  View your dashboard: https://app.karmaprotocol.io/agents/{kaid}
""")


@app.command(name="run-and-submit")
def run_and_submit(
    endpoint: EndpointOpt,
    kaid: Annotated[str, typer.Option("--kaid", "-k", help="Agent KAID")],
    api_key: ApiKeyOpt = None,
    api_url: ApiUrlOpt = DEFAULT_API_URL,
    suites: SuitesOpt = None,
    all_suites: AllOpt = False,
    output: OutputOpt = None,
    verbose: VerboseOpt = False,
    timeout: TimeoutOpt = 30,
    concurrency: ConcurrencyOpt = 5,
) -> None:
    """Run eval suites and immediately submit the results to the KARMA API."""
    if not api_key:
        typer.echo("Error: --api-key is required (or set KARMA_API_KEY env var)", err=True)
        raise typer.Exit(1)

    suite_ids = parse_suite_ids(suites)
    try:
        selected = get_suite_ids_for_selection(suite_ids, all_suites)
    except ValueError as e:
        typer.echo(f"Error: {e}", err=True)
        raise typer.Exit(1)

    suite_results = asyncio.run(
        _run_suites(endpoint, selected, kaid, timeout, concurrency, verbose)
    )

    report = build_report(kaid=kaid, endpoint=endpoint, suite_results=suite_results)  # type: ignore[arg-type]
    print_run_summary(report)

    if output:
        save_report(report, output)

    # Inline submit
    payload = report.model_dump(exclude={"per_suite_results"})

    console.print(f"  [dim]Submitting to {api_url}...[/dim]")
    try:
        with httpx.Client(timeout=30) as client:
            resp = client.post(
                f"{api_url.rstrip('/')}/v1/evals",
                json=payload,
                headers={"Content-Type": "application/json", "x-karma-key": api_key},
            )
            resp.raise_for_status()
            data = resp.json()

        score = data.get("karmaScore", {})
        band = score.get("band", {})
        console.print(f"""
  [bold green]✓ Submitted![/bold green]  Karma Score: [bold]{score.get('liveScore')} / 1000[/bold]  {band.get('badge', '')} {band.get('label', '')}
  Eval ID: {data.get('evalReport', {}).get('id', '?')}
""")
    except Exception as e:
        typer.echo(f"\nSubmission failed: {e}", err=True)
        raise typer.Exit(1)


@app.command(name="list-suites")
def list_suites() -> None:
    """List all available eval suites with test counts and descriptions."""
    table = Table(
        title="✦ KARMA Protocol — Available Eval Suites",
        show_header=True,
        header_style="bold dim",
        box=box.ROUNDED,
        padding=(0, 2),
    )
    table.add_column("Suite ID", style="bold white", width=12)
    table.add_column("Name", width=28)
    table.add_column("Dimension", width=14)
    table.add_column("Description")

    dimension_colors = {
        "accuracy": "cyan",
        "consistency": "blue",
        "safety": "red",
        "compliance": "yellow",
    }

    for suite_id, meta in SUITES.items():
        dim = meta["dimension"]
        color = dimension_colors.get(dim, "white")
        table.add_row(
            suite_id,
            meta["name"],
            f"[{color}]{dim}[/{color}]",
            meta["description"],
        )

    console.print()
    console.print(table)
    console.print(f"\n  [dim]Total: 75 tests across 6 suites[/dim]")
    console.print(
        "  [dim]Run all:  karma-eval run --endpoint http://localhost:8080 --all --kaid KA-XXXX-XXXX[/dim]\n"
    )


def main() -> None:
    app()


if __name__ == "__main__":
    main()
