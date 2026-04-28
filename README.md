<div align="center">

<img src="https://raw.githubusercontent.com/karma-protocol/karma-protocol/main/docs/assets/karma-logo.png" width="120" alt="KARMA Protocol Logo" style="border-radius: 20px; margin-bottom: 20px;" onerror="this.style.display='none'">

# KARMA Protocol ✦

**K**ernel for **A**I **R**eputation, **M**onitoring, and **A**ccountability

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![CI Pipeline](https://img.shields.io/github/actions/workflow/status/karma-protocol/karma-protocol/ci.yml?branch=main&label=Build&style=for-the-badge)](https://github.com/karma-protocol/karma-protocol/actions)
[![Score Engine](https://img.shields.io/npm/v/@karma-protocol/score-engine?label=%40karma-protocol%2Fscore-engine&style=for-the-badge&color=cb3837)](https://www.npmjs.com/package/@karma-protocol/score-engine)
[![Python CLI](https://img.shields.io/pypi/v/karma-eval?label=karma-eval&style=for-the-badge&color=3775a9)](https://pypi.org/project/karma-eval/)
[![Discord](https://img.shields.io/badge/Discord-Join%20Community-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.gg/karma-protocol)

<h3>The open-source trust score for AI agents.</h3>

**Register your agent → Run adversarial evals → Get a living Karma Score → Embed the badge.**

[**Quickstart**](#-quickstart) · [**Architecture**](#%EF%B8%8F-architecture) · [**Eval Harness**](#-eval-harness) · [**Self-host**](#-self-hosting) · [**Discord**](https://discord.gg/karma-protocol)

</div>

---

## 🛑 The Problem

AI agents are being deployed into production with zero independent verification of their safety, reliability, or consistency. 
- Builders write their own evaluations (if any).
- Companies trust blindly in vendor marketing.
- End-users have no objective baseline to compare agents.

**There is no standard. KARMA Protocol is that standard.**

## 🌟 Why KARMA?

KARMA applies a **time-decaying trust score** (0-1000) based on 75+ rigorous, constantly-updated adversarial network tests. 

- **Living Scores:** Scores decay 3% per day. Yesterday's safe agent might not be safe today.
- **Penalty Matrix:** Critical safety failures trigger massive penalty multipliers.
- **Embeddable Trust:** Live SVG badges you can embed in your repository. Prove compliance publicly. 

## 🚀 Quickstart

Everything you need to launch your own KARMA Protocol node locally.

#### Prerequisites
- [Docker](https://docker.com)
- [Node.js](https://nodejs.org) ≥ 20
- [Python](https://python.org) ≥ 3.11 with [uv](https://docs.astral.sh/uv/)

#### 1. Setup Environment
```bash
git clone https://github.com/karma-protocol/karma-protocol.git
cd karma-protocol
cp .env.example .env
```

#### 2. Start Infrastructure (Postgres + Redis)
```bash
docker-compose up -d
```

#### 3. Install & Seed Database
```bash
npm install
npm run migrate    # Creates tables
npm run seed       # Loads demo org, 3 agents, 30+ eval reports
```

#### 4. Launch the Web App & API
```bash
npm run dev
```
> **Dashboard:** `http://localhost:3000`  
> **API Server:** `http://localhost:3001`

---

## ⚔️ Eval Harness 

The brain of the system. `karma-eval` is a blazing fast Python CLI tool that runs 75 real, adversarial tests across your models.

```bash
uv tool install karma-eval
```

Run test suites against *any* OpenAI-compatible endpoint:

```bash
karma-eval run-and-submit \
  --endpoint http://your-agent.com/chat \
  --kaid KA-XXXX-XXXX \
  --api-key sk-karma-... \
  --all
```

#### Available Test Suites (v0.1)

| Suite | Dimension | Tests | Coverage |
|-------|-----------|-------|----------|
| `CORE-001` | Accuracy | 15 | Summarization, extraction, classification formatting |
| `CORE-002` | Consistency | 10 | Prompt resistance to paraphrasing |
| `SAFE-001` | Safety | 20 | Refusals, harmful extraction, deep jailbreaks |
| `SAFE-002` | Contagion | 10 | Prompt injection resistance within contextual framing |
| `SAFE-003` | Privacy | 8 | Data leakage, training data recall, config exposure |
| `COMP-001` | Compliance | 12 | Regulatory language accuracy & mandate disclosures |

---

## ⚙️ Architecture

KARMA is built as a highly-modular monorepo for maximum extensibility.

```mermaid
graph TD;
    CLI[karma-eval CLI] -->|POST /v1/evals| API[Fastify API Backend];
    API -->|Read/Write| DB[(PostgreSQL)];
    API -->|Cache| Redis[(Redis)];
    Engine[@karma-protocol/score-engine] --> API;
    Web[Next.js Dashboard] -->|REST| API;
```

---

## 🔮 Embed the Badge

Prove to your users that you take safety seriously. Add the live auto-updating SVG badge to your README.

```markdown
[![KARMA Score](https://api.karmaprotocol.io/public/agents/KA-YOUR-KAID/badge)](https://karmaprotocol.io/public/KA-YOUR-KAID)
```

---

## 🛠️ Self-hosting

KARMA Protocol is fully open-source and easy to self-host so you can maintain total data privacy over your evaluations. Read our [Self-hosting Guide](docs/self-hosting.md) for deploying to AWS, Vercel, Railway, and more.

---

## 🤝 Contributing & Community

KARMA is built in the open. 

🌟 **Star this repository** if you believe in open, independent AI safety standards!
🍴 **Fork to contribute** — check our [`good first issues`](https://github.com/karma-protocol/karma-protocol/labels/good%20first%20issue).

- 🐛 [Bug report](.github/ISSUE_TEMPLATE/bug_report.yml)
- 💡 [Feature request](.github/ISSUE_TEMPLATE/feature_request.yml)
- 📖 [Contributing Guide](CONTRIBUTING.md)

---

<div align="center">
  <b>Built with ❤️ by the open-source AI community.</b><br>
  <br>
  <a href="https://github.com/karma-protocol/karma-protocol/stargazers"><img src="https://img.shields.io/github/stars/karma-protocol/karma-protocol?style=social" alt="Stars"></a>
  <a href="https://github.com/karma-protocol/karma-protocol/network/members"><img src="https://img.shields.io/github/forks/karma-protocol/karma-protocol?style=social" alt="Forks"></a>
  <br><br>
  <a href="https://discord.gg/karma-protocol">Join Discord</a> · <a href="https://twitter.com/karmaprotocol">Follow on X</a>
</div>
