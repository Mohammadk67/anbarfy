-- Stage 4 correction: scoped operation locks replace the single global
-- system_lock that blocked unrelated logins/reads behind one another.
-- Incremental only; existing rows (including system_lock) are preserved.
CREATE TABLE IF NOT EXISTS operation_locks (
  lock_key TEXT PRIMARY KEY,
  owner TEXT,
  expires_at INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS operation_locks_expires_idx ON operation_locks(expires_at);
