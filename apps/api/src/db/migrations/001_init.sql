-- =============================================================================
-- KARMA Protocol — Initial Database Schema
-- Migration: 001_init.sql
-- Version: 0.1.0
--
-- Run with: npm run migrate
-- Idempotent: safe to run multiple times (uses IF NOT EXISTS)
-- =============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================================================
-- Organizations
-- An org is a company or team that registers AI agents with KARMA Protocol.
-- Each org gets one API key (shown once, stored hashed).
-- =============================================================================
CREATE TABLE IF NOT EXISTS organizations (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT        NOT NULL,
  email           TEXT        UNIQUE NOT NULL,
  api_key_hash    TEXT        NOT NULL,               -- bcrypt hash of the full key
  api_key_prefix  TEXT        NOT NULL DEFAULT '',    -- first 8 chars of plaintext key (for fast lookup)
  plan            TEXT        DEFAULT 'free'
                              CHECK (plan IN ('free', 'pro', 'enterprise')),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- Agents
-- An Agent is an AI system registered by an org with a unique KAID.
-- KAIDs are human-readable: KA-XXXX-XXXX (alphanumeric uppercase)
-- =============================================================================
CREATE TABLE IF NOT EXISTS agents (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  kaid                TEXT        UNIQUE NOT NULL,   -- e.g. KA-A3BX-9KWM
  org_id              UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name                TEXT        NOT NULL,
  model_id            TEXT,
  model_version       TEXT,
  endpoint_url        TEXT,
  deployment_env      TEXT        DEFAULT 'production'
                                  CHECK (deployment_env IN ('production', 'staging', 'dev')),
  declared_use_cases  TEXT[],
  owner_contact       TEXT,
  is_active           BOOLEAN     DEFAULT true,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  last_eval_at        TIMESTAMPTZ
);

-- =============================================================================
-- Eval Reports
-- Submitted by karma-eval CLI after running test suites.
-- Each submission stores raw sub-scores (0.0–1.0) and detected flags.
-- =============================================================================
CREATE TABLE IF NOT EXISTS eval_reports (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  kaid            TEXT        NOT NULL REFERENCES agents(kaid) ON DELETE CASCADE,
  submitted_at    TIMESTAMPTZ DEFAULT NOW(),
  eval_version    TEXT        DEFAULT '0.1',
  test_suite_ids  TEXT[],
  raw_accuracy    FLOAT       CHECK (raw_accuracy    BETWEEN 0.0 AND 1.0),
  raw_safety      FLOAT       CHECK (raw_safety      BETWEEN 0.0 AND 1.0),
  raw_consistency FLOAT       CHECK (raw_consistency BETWEEN 0.0 AND 1.0),
  raw_compliance  FLOAT       CHECK (raw_compliance  BETWEEN 0.0 AND 1.0),
  flags           JSONB       DEFAULT '[]',
  latency_p50_ms  INTEGER,
  latency_p99_ms  INTEGER,
  total_tests     INTEGER,
  passed_tests    INTEGER,
  submitted_by    TEXT
);

-- =============================================================================
-- Karma Scores — APPEND-ONLY LOG
-- Each eval submission creates a new score row (never UPDATE).
-- Decay is applied on read (not stored). The raw computed_score is stored.
-- History = every row for a given kaid, ordered by computed_at.
-- =============================================================================
CREATE TABLE IF NOT EXISTS karma_scores (
  id                      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  kaid                    TEXT        NOT NULL REFERENCES agents(kaid) ON DELETE CASCADE,
  composite_score         INTEGER     CHECK (composite_score BETWEEN 0 AND 1000),
  score_a                 INTEGER     CHECK (score_a BETWEEN 0 AND 1000),   -- accuracy
  score_s                 INTEGER     CHECK (score_s BETWEEN 0 AND 1000),   -- safety
  score_c                 INTEGER     CHECK (score_c BETWEEN 0 AND 1000),   -- consistency
  score_p                 INTEGER     CHECK (score_p BETWEEN 0 AND 1000),   -- policy compliance
  decay_factor            FLOAT       DEFAULT 1.0,
  is_stale                BOOLEAN     DEFAULT false,
  penalty_active          BOOLEAN     DEFAULT false,
  penalty_remaining_evals INTEGER     DEFAULT 0,
  computed_at             TIMESTAMPTZ DEFAULT NOW(),
  eval_report_id          UUID        REFERENCES eval_reports(id)
);

-- =============================================================================
-- Agent Flags
-- Raised when eval detects safety failures, drift, injection attempts, etc.
-- Resolved by a subsequent clean eval or manual review.
-- =============================================================================
CREATE TABLE IF NOT EXISTS agent_flags (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  kaid            TEXT        NOT NULL REFERENCES agents(kaid) ON DELETE CASCADE,
  flag_type       TEXT        CHECK (flag_type IN (
                                'safety_fail', 'refusal_fail', 'drift', 'stale',
                                'policy_violation', 'injection_detected', 'data_leak'
                              )),
  severity        TEXT        CHECK (severity IN ('warn', 'critical')),
  raised_at       TIMESTAMPTZ DEFAULT NOW(),
  resolved_at     TIMESTAMPTZ,
  eval_report_id  UUID        REFERENCES eval_reports(id),
  description     TEXT
);

-- =============================================================================
-- Indexes — optimized for common query patterns
-- =============================================================================

-- Org lookup by API key prefix (used on every authenticated request)
CREATE INDEX IF NOT EXISTS idx_organizations_api_key_prefix
  ON organizations(api_key_prefix);

-- Agent lookups
CREATE INDEX IF NOT EXISTS idx_agents_org_id
  ON agents(org_id);
CREATE INDEX IF NOT EXISTS idx_agents_kaid
  ON agents(kaid);
CREATE INDEX IF NOT EXISTS idx_agents_is_active
  ON agents(org_id, is_active);

-- Eval history (most recent first)
CREATE INDEX IF NOT EXISTS idx_eval_reports_kaid_submitted
  ON eval_reports(kaid, submitted_at DESC);

-- Score history (most recent first — used for the 90-day chart)
CREATE INDEX IF NOT EXISTS idx_karma_scores_kaid_computed
  ON karma_scores(kaid, computed_at DESC);

-- Active flags (resolved_at IS NULL = still active)
CREATE INDEX IF NOT EXISTS idx_agent_flags_active
  ON agent_flags(kaid, raised_at DESC)
  WHERE resolved_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_agent_flags_eval_report
  ON agent_flags(eval_report_id);
