# Changelog

All notable changes to KARMA Protocol are documented here.

This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) and [Conventional Commits](https://www.conventionalcommits.org/).

---

## [Unreleased]

### Added
- Initial open-source release of KARMA Protocol P0
- Fastify REST API with 10 endpoints
- Score engine (`@karma-protocol/score-engine`) published to npm
- Adversarial eval harness (`karma-eval`) published to PyPI
- 6 eval suites: CORE-001, CORE-002, SAFE-001, SAFE-002, SAFE-003, COMP-001 (75 real tests)
- Living score with 3%/day decay and stale detection (60+ days)
- Safety penalty system (0.6× multiplier for SAFE-001/002 critical failures)
- Next.js 14 dashboard with dark theme
- Public agent profiles with embeddable SVG badge
- PDF compliance report export via Puppeteer
- Docker Compose local dev environment
- Seed script with demo org + 3 agents across all score bands
- GitHub Actions CI/CD pipeline

---

## [0.1.0] - 2024-01-01

Initial public release. See [Unreleased] for full feature list.

---

[Unreleased]: https://github.com/karma-protocol/karma-protocol/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/karma-protocol/karma-protocol/releases/tag/v0.1.0
