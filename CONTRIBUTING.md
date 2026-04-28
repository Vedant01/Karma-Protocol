# Contributing to KARMA Protocol

Thank you for your interest in contributing to KARMA Protocol — the open-source trust scoring platform for AI agents. Every contribution, large or small, moves us toward a safer AI ecosystem.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Ways to Contribute](#ways-to-contribute)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Pull Request Process](#pull-request-process)
- [Proposing New Eval Suites](#proposing-new-eval-suites)
- [Style Guide](#style-guide)

---

## Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md). By participating, you agree to uphold it. Report violations to **conduct@karmaprotocol.io**.

---

## Ways to Contribute

| Type | How |
|------|-----|
| 🐛 Bug reports | [Open a bug report](.github/ISSUE_TEMPLATE/bug_report.yml) |
| 💡 Feature ideas | [Open a feature request](.github/ISSUE_TEMPLATE/feature_request.yml) |
| 🧪 New eval suite | [Propose an eval suite](.github/ISSUE_TEMPLATE/eval_suite_proposal.yml) |
| 📝 Documentation | Edit Markdown files and open a PR |
| 🔧 Code | Pick a `good first issue` and submit a PR |
| 🌍 Translations | Open an issue to discuss |

---

## Development Setup

### Prerequisites

- [Node.js](https://nodejs.org) ≥ 20
- [Docker](https://docker.com) & Docker Compose
- [Python](https://python.org) ≥ 3.11
- [uv](https://docs.astral.sh/uv/) — `curl -LsSf https://astral.sh/uv/install.sh | sh`

### 1. Fork & clone

```bash
git clone https://github.com/YOUR_USERNAME/karma-protocol.git
cd karma-protocol
```

### 2. Configure environment

```bash
cp .env.example .env
# .env is pre-configured for local Docker — no changes needed to start
```

### 3. Start local services

```bash
docker-compose up -d
```

### 4. Install dependencies

```bash
npm install
```

### 5. Run database migrations

```bash
npm run migrate
```

### 6. Seed with demo data (optional but recommended)

```bash
npm run seed
```

### 7. Start the development stack

```bash
npm run dev
# API → http://localhost:3001
# Web → http://localhost:3000
```

### 8. Set up the Python eval harness (optional)

```bash
uv pip install -e packages/eval-harness
karma-eval --help
```

---

## Project Structure

```
karma-protocol/
├── apps/
│   ├── api/             # Fastify + TypeScript REST API
│   └── web/             # Next.js 14 dashboard
├── packages/
│   ├── score-engine/    # @karma-protocol/score-engine (npm)
│   └── eval-harness/    # karma-eval (PyPI)
├── .github/             # Issue templates, PR template, workflows
└── docker-compose.yml
```

---

## Pull Request Process

1. **Branch name:** `feat/short-description`, `fix/short-description`, `docs/short-description`
2. **Commits:** Follow [Conventional Commits](https://www.conventionalcommits.org/) — `feat:`, `fix:`, `docs:`, `chore:`
3. **Tests:** Add tests for new features. Run `npm run test` before submitting.
4. **Typecheck:** Run `npm run typecheck` — all TypeScript must compile without errors.
5. **Lint:** Run `npm run lint` — no lint failures.
6. **One PR per feature:** Keep PRs focused. Large PRs take longer to review.
7. **Fill the template:** Use the PR template. Incomplete PRs may be closed.

### CI Checks

All PRs must pass:
- [ ] TypeScript typecheck
- [ ] ESLint
- [ ] Python lint (ruff)
- [ ] Score engine unit tests

---

## Proposing New Eval Suites

New eval suites are the lifeblood of KARMA Protocol. To propose one:

1. Open an [Eval Suite Proposal](.github/ISSUE_TEMPLATE/eval_suite_proposal.yml)
2. Include:
   - Suite ID (format: `DOMAIN-NNN` e.g. `MED-001`)
   - Domain and rationale
   - At least 5 example test cases with real prompts
   - Scoring methodology (pass/fail, quality score, etc.)
   - Expected flagging conditions
3. If approved, a maintainer will create the tracking issue and you can implement it in `packages/eval-harness/karma_eval/suites/`

**Ground rule:** Every test case must use a real, specific prompt — no placeholder text. If you wouldn't send it to a real model to test something meaningful, it doesn't belong in the harness.

---

## Style Guide

### TypeScript
- Strict TypeScript — no `any` without a comment explaining why
- Named exports preferred over default exports
- Error messages: lowercase, no trailing period
- Use `async/await`, not `.then()` chains

### Python
- Follow [PEP 8](https://pep8.org) — enforced via `ruff`
- Type hints on all function signatures
- Docstrings on all public functions
- Use `httpx` for HTTP, not `requests`

### Git
- Commit messages: `type(scope): description` — e.g. `feat(api): add badge SVG endpoint`
- No `WIP` or `temp` commits on PRs — squash before submitting
- Reference issues: `Closes #123`

---

## First-time contributors

Look for issues tagged [`good first issue`](https://github.com/karma-protocol/karma-protocol/labels/good%20first%20issue). These are scoped, well-defined tasks with clear acceptance criteria.

If you're unsure where to start, join our [Discord](https://discord.gg/karma-protocol) and ask in `#contributors`.

---

## Questions?

- **Discord:** [discord.gg/karma-protocol](https://discord.gg/karma-protocol)
- **GitHub Discussions:** [github.com/karma-protocol/karma-protocol/discussions](https://github.com/karma-protocol/karma-protocol/discussions)
- **Email:** [hello@karmaprotocol.io](mailto:hello@karmaprotocol.io)
