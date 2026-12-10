-- Stage 2 additive migration only. Existing Stage 1 accounts, tenants,
-- sessions and audit rows are preserved. Absence of a row means the owner
-- has not completed first-run setup yet; this table is the single source
-- of truth for onboarding/profile configuration consumed by later stages.
PRAGMA foreign_keys = ON;

CREATE TABLE tenant_onboarding (
  tenant_id TEXT PRIMARY KEY REFERENCES tenants(id),
  trade_id TEXT NOT NULL CHECK (trade_id IN (
    'auto-parts','paint','furniture','grocery','clothing','home-appliances',
    'mobile-digital','tools','cosmetics','building-materials','general','other'
  )),
  trade_label TEXT NOT NULL CHECK (length(trim(trade_label)) BETWEEN 2 AND 160),
  answers_json TEXT NOT NULL CHECK (json_valid(answers_json)),
  archetype TEXT NOT NULL CHECK (archetype IN (
    'standard','variant','batch_expiry','serial','measured','compatibility'
  )),
  labels_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(labels_json)),
  features_json TEXT NOT NULL CHECK (json_valid(features_json)),
  status TEXT NOT NULL DEFAULT 'complete' CHECK (status IN ('complete')),
  completed_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE INDEX ix_tenant_onboarding_trade ON tenant_onboarding(trade_id, status);
CREATE INDEX ix_tenant_onboarding_archetype ON tenant_onboarding(archetype, status);
