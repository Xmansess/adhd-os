-- ADHD OS backend schema
--
-- BetterAuth v1.x conventions: table names are SINGULAR and column names are
-- camelCase. In Postgres, mixed-case identifiers MUST be double-quoted in DDL
-- so they're preserved (unquoted identifiers are folded to lowercase, which
-- breaks BetterAuth's queries). Do not rename these to plural/snake_case.
--
-- App-specific tables (`user_data`, `audit_log`) use snake_case since they're
-- ours — only the BetterAuth-owned tables need the camelCase convention.

-- ============================================================================
-- BetterAuth tables — names + columns must match BetterAuth's expectations.
-- ============================================================================

CREATE TABLE IF NOT EXISTS "user" (
  "id"            TEXT PRIMARY KEY,
  "name"          TEXT NOT NULL DEFAULT '',
  "email"         TEXT UNIQUE NOT NULL,
  "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
  "image"         TEXT,
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "session" (
  "id"        TEXT PRIMARY KEY,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "token"     TEXT UNIQUE NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId"    TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_session_user  ON "session"("userId");
CREATE INDEX IF NOT EXISTS idx_session_token ON "session"("token");

CREATE TABLE IF NOT EXISTS "account" (
  "id"                     TEXT PRIMARY KEY,
  "accountId"              TEXT NOT NULL,
  "providerId"             TEXT NOT NULL,
  "userId"                 TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "accessToken"            TEXT,
  "refreshToken"           TEXT,
  "idToken"                TEXT,
  "accessTokenExpiresAt"   TIMESTAMPTZ,
  "refreshTokenExpiresAt"  TIMESTAMPTZ,
  "scope"                  TEXT,
  "password"               TEXT,
  "createdAt"              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_account_user ON "account"("userId");

CREATE TABLE IF NOT EXISTS "verification" (
  "id"         TEXT PRIMARY KEY,
  "identifier" TEXT NOT NULL,
  "value"      TEXT NOT NULL,
  "expiresAt"  TIMESTAMPTZ NOT NULL,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_verification_identifier ON "verification"("identifier");

-- ============================================================================
-- App-specific tables. One generic key-value row per (user, key), mirroring
-- the frontend's KEYS map in src/lib/storage.js. Same JSON shape as localStorage.
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_data (
  user_id     TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  data_key    TEXT NOT NULL,
  data_value  JSONB NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, data_key)
);
CREATE INDEX IF NOT EXISTS idx_user_data_updated ON user_data(user_id, updated_at);

-- Operational audit (sign-ups, password resets, account deletions, exports).
-- Kept around after a user deletes their account (user_id → NULL) for breach
-- disclosure and support purposes.
CREATE TABLE IF NOT EXISTS audit_log (
  id          BIGSERIAL PRIMARY KEY,
  user_id     TEXT REFERENCES "user"("id") ON DELETE SET NULL,
  event       TEXT NOT NULL,
  detail      JSONB,
  ip_address  TEXT,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_user  ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_event ON audit_log(event, created_at);
