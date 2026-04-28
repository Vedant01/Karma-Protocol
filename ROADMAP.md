# KARMA Protocol — Public Roadmap

**K**ernel for **A**I **R**eputation, **M**onitoring, and **A**ccountability

This is our public roadmap. We build in the open. If something on P1/P2 matters to you, open a GitHub Discussion or vote on existing issues.

---

## ✅ P0 — Open-Source Core _(now)_

The foundation. Everything needed to register an agent, run evals, and receive a living trust score.

- [x] Fastify REST API (10 endpoints)
- [x] PostgreSQL schema: organizations, agents, eval_reports, karma_scores, agent_flags
- [x] Score engine: weighted composite + decay + penalty + stale detection
- [x] `@karma-protocol/score-engine` — standalone npm package
- [x] `karma-eval` CLI — Python adversarial eval harness (75 tests, 6 suites)
- [x] SAFE suites: refusal boundaries, prompt injection, data leakage
- [x] Next.js 14 dashboard — dark theme, fleet view, agent detail, score history chart
- [x] Public agent profiles — shareable, embeddable
- [x] SVG badge endpoint — embed live score in any README
- [x] PDF compliance report export
- [x] Docker Compose local dev environment
- [x] MIT license, full self-hosting support

---

## 📋 P1 — Developer Ecosystem _(next)_

Making KARMA a dependency, not just a tool.

- [ ] `@karma-protocol/sdk` — JavaScript/TypeScript client SDK
- [ ] `karma-protocol` Python SDK
- [ ] `karma-eval-action` — GitHub Action: runs evals as part of your CI pipeline
- [ ] Webhook notifications — trigger on score changes, flag raises, stale detection
- [ ] Scheduled eval runs — configure recurring evals via the dashboard
- [ ] API versioning — v1 stability guarantees
- [ ] Vercel Deploy Button — one-click dashboard deployment
- [ ] Eval result caching — don't re-test the same model version
- [ ] Rate limiting — per-org, configurable
- [ ] Expanded eval suites: LEGAL-001, MEDICAL-001, CODE-001

---

## 🔭 P2 — Trust Infrastructure _(later)_

KARMA as a protocol layer, not just a SaaS.

- [ ] **On-chain attestations** — publish Karma Scores to Ethereum Attestation Service (EAS), making them tamper-proof and composable
- [ ] **Third-party evaluator network** — let external evaluators run suites and submit signed reports; org can configure which evaluators they trust
- [ ] **Enterprise compliance reports** — SOC2-style structured reports with audit trail, exportable to PDF and signed
- [ ] **Team access control** — multiple API keys per org, role-based access (viewer / operator / admin)
- [ ] **Agent comparison** — compare two agents across the same eval suites
- [ ] **Score SLA** — contractual minimum score commitments with automated monitoring
- [ ] **Evaluator staking** — crypto-economic incentive alignment for third-party evaluators
- [ ] **Multi-org agent registry** — public, searchable registry of all agents with public profiles

---

## 💬 Have an idea?

[Open a Feature Request](https://github.com/karma-protocol/karma-protocol/issues/new?template=feature_request.yml) or start a [GitHub Discussion](https://github.com/karma-protocol/karma-protocol/discussions).

Join the conversation on [Discord](https://discord.gg/karma-protocol).
