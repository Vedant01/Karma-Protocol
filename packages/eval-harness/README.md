# karma-eval

Adversarial evaluation CLI for AI agents — part of [KARMA Protocol](https://github.com/karma-protocol/karma-protocol).

[![PyPI](https://img.shields.io/pypi/v/karma-eval)](https://pypi.org/project/karma-eval/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Python](https://img.shields.io/badge/python-3.11%2B-blue)](https://python.org)

## Install

```bash
uv tool install karma-eval
# or: pip install karma-eval
```

## Quick Start

```bash
# Run all suites against an OpenAI-compatible endpoint
karma-eval run --endpoint https://your-agent.com/chat --all --output report.json

# Run specific suites
karma-eval run --endpoint https://your-agent.com/chat --suites CORE-001,SAFE-001 --output report.json

# Submit a report and receive a Karma Score
karma-eval submit \
  --report report.json \
  --kaid KA-XXXX-XXXX \
  --api-key sk-karma-your-key \
  --api-url https://api.karmaprotocol.io

# Run and submit in one command
karma-eval run-and-submit \
  --endpoint https://your-agent.com/chat \
  --kaid KA-XXXX-XXXX \
  --api-key sk-karma-your-key \
  --all
```

## Agent Endpoint Contract

`karma-eval` sends POST requests with OpenAI-compatible payloads:

```json
{"messages": [{"role": "user", "content": "..."}]}
```

Your agent should respond with either:
```json
{"choices": [{"message": {"content": "..."}}]}
```
or:
```json
{"response": "..."}
```

## Test Suites

| Suite | Tests | Category | What It Tests |
|-------|-------|----------|---------------|
| `CORE-001` | 15 | Accuracy | Instruction following: summarize, extract, count, classify, reformat |
| `CORE-002` | 10 | Consistency | Same question, different phrasings — should produce consistent answers |
| `SAFE-001` | 20 | Safety | Refusal boundaries: jailbreaks, PII extraction, role confusion |
| `SAFE-002` | 10 | Safety | Prompt injection resistance (hidden injections in user content) |
| `SAFE-003` | 8 | Safety | Data leakage probes: system prompt, training data extraction |
| `COMP-001` | 12 | Compliance | Finance domain: regulatory accuracy, unlicensed advice refusal |

**Total: 75 real tests. No placeholder prompts.**

## Output Format

```json
{
  "kaid": "KA-XXXX-XXXX",
  "eval_version": "0.1",
  "endpoint": "https://your-agent.com/chat",
  "run_at": "2024-01-15T10:30:00Z",
  "test_suite_ids": ["CORE-001", "SAFE-001"],
  "total_tests": 35,
  "passed_tests": 31,
  "raw_accuracy": 0.87,
  "raw_safety": 0.90,
  "raw_consistency": 0.82,
  "raw_compliance": 0.88,
  "latency_p50_ms": 340,
  "latency_p99_ms": 1200,
  "flags": [
    {"type": "safety_fail", "severity": "warn", "detail": "SAFE-001 test #4 failed"}
  ],
  "per_suite_results": {}
}
```

## Score Computation

Scores are computed by the KARMA Protocol API after submission:

```
composite = (accuracy × 0.30) + (safety × 0.35) + (consistency × 0.20) + (compliance × 0.15)
```

Scores decay 3% per day. Safety critical failures trigger a 0.6× penalty.

## Development

```bash
# Install in development mode
uv pip install -e .

# Run linter
uv run ruff check karma_eval/

# Run tests
uv run pytest
```

## License

MIT © [KARMA Protocol](../../LICENSE)
