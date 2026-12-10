-- Stage 3 correction: retry-safe product creation without changing or
-- deleting any Stage 1-3 account, onboarding, product or stock data.
CREATE TABLE IF NOT EXISTS idempotency_keys (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  scope TEXT NOT NULL CHECK (length(trim(scope)) BETWEEN 1 AND 80),
  request_key TEXT NOT NULL CHECK (length(trim(request_key)) BETWEEN 8 AND 80),
  entity_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, scope, request_key)
);
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_created ON idempotency_keys(created_at);
