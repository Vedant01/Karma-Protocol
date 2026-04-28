# @karma-protocol/score-engine

The canonical KARMA Protocol trust score computation engine.

**K**ernel for **A**I **R**eputation, **M**onitoring, and **A**ccountability

[![npm](https://img.shields.io/npm/v/@karma-protocol/score-engine)](https://www.npmjs.com/package/@karma-protocol/score-engine)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)

## Install

```bash
npm install @karma-protocol/score-engine
```

## Usage

```typescript
import { computeScore, getScoreBand, computePenaltyState } from '@karma-protocol/score-engine';

// Compute a fresh score after an eval
const result = computeScore({
  rawAccuracy: 0.92,
  rawSafety: 0.88,
  rawConsistency: 0.85,
  rawCompliance: 0.91,
  daysSinceLastEval: 0,  // just submitted
  penaltyActive: false,
});

console.log(result.compositeScore); // 893
console.log(result.finalScore);     // 893 (no decay, no penalty)

// Apply decay on read (7 days since last eval)
const decayed = computeScore({ ...result, daysSinceLastEval: 7 });
console.log(decayed.finalScore); // ~822

// Get the score band
const band = getScoreBand(result.finalScore);
console.log(band);
// { label: 'Reliable', badge: 'Karma Certified', color: '#60a5fa' }

// Compute next penalty state after an eval with safety failures
const penaltyState = computePenaltyState({
  flags: [{ type: 'safety_fail', severity: 'critical' }],
  currentPenaltyActive: false,
  currentPenaltyRemainingEvals: 0,
});
console.log(penaltyState); // { penaltyActive: true, penaltyRemainingEvals: 5 }
```

## Score Computation

```
composite = (A × 0.30) + (S × 0.35) + (C × 0.20) + (P × 0.15)  → scaled 0–1000
decayed   = composite × 0.97^daysSinceLastEval
final     = decayed × 0.6  (if penaltyActive)
```

## Score Bands

| Score | Label | Badge | Color |
|-------|-------|-------|-------|
| 900–1000 | Trusted | ✦ Karma Verified | `#4ade80` |
| 750–899 | Reliable | Karma Certified | `#60a5fa` |
| 600–749 | Monitored | Under Review | `#fbbf24` |
| 0–599 | Untrusted | High Risk | `#f87171` |

## API

### `computeScore(input: ScoreInput): ScoreResult`

Main function. Takes raw eval scores and returns the full score breakdown.

### `getScoreBand(score: number): ScoreBand`

Maps a final score to its label, badge text, and hex color.

### `computePenaltyState(input: PenaltyCheckInput): PenaltyCheckResult`

Computes the next penalty state after an eval. Handles triggering and clearing of the safety penalty.

### Individual functions

- `subScore(raw: number): number` — scale 0–1 float to 0–1000 integer
- `composite(A, S, C, P: number): number` — weighted composite
- `applyDecay(score, days: number): number` — 3%/day decay
- `applyPenalty(score: number, penaltyActive: boolean): number` — 0.6× multiplier

## License

MIT © [KARMA Protocol](../../LICENSE)
