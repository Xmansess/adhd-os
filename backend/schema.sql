-- ADHD OS backend schema
-- One generic key-value table for user data mirrors the existing frontend
-- KEYS shape (src/lib/storage.js). Every entity type (tasks, habits, books,
-- goals, projects, notes, money, etc.) is one row per user: (user_id, key) →
-- JSON value. Same pattern as the existing GitHub sync — one file per key.
-- Migration to per-entity tables is a follow-up if/when we need relational
-- queries (e.g. for AI-assist aggregations).

-- ============================================================================
-- BetterAuth tables (managed by the library, schemas per BetterAuth docs)
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  email           TEXT UNIQUE NOT NULL,
  email_verified  BOOLEAN NOT NULL DEFAULT FALSE,
  name            TEXT,
  image           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NOT NULL,
  token       TEXT UNIQUE NOT NULL,
  ip_address  TEXT,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);

CREATE TABLE IF NOT EXISTS accounts (
  id                       TEXT PRIMARY KEY,
  user_id                  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id               TEXT NOT NULL,
  provider_id              TEXT NOT NULL,
  access_token             TEXT,
  refresh_token            TEXT,
  id_token                 TEXT,
  access_token_expires_at  TIMESTAMPTZ,
  refresh_token_expires_at TIMESTAMPTZ,
  scope                    TEXT,
  password                 TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_accounts_user ON accounts(user_id);

CREATE TABLE IF NOT EXISTS verifications (
  id          TEXT PRIMARY KEY,
  identifier  TEXT NOT NULL,
  value       TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_verifications_identifier ON verifications(identifier);

-- ============================================================================
-- Application data — one row per (user, key). Mirrors the existing frontend
-- KEYS map (e.g. 'adhd-os:tasks', 'adhd-os:habits') with the same JSON shapes.
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_data (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  data_key    TEXT NOT NULL,
  data_value  JSONB NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, data_key)
);
CREATE INDEX IF NOT EXISTS idx_user_data_updated ON user_data(user_id, updated_at);

-- Operational audit (for the "SaaS operator burden" the outside voice flagged).
-- Append-only log of meaningful events: sign-up, sign-in, password reset,
-- account deletion, data export. Helps with support and breach disclosure.
CREATE TABLE IF NOT EXISTS audit_log (
  id          BIGSERIAL PRIMARY KEY,
  user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
  event       TEXT NOT NULL,
  detail      JSONB,
  ip_address  TEXT,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_event ON audit_log(event, created_at);
