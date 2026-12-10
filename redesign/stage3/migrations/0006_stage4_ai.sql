-- Stage 4 correction/extension: visible AI analysis module, per-account
-- enable/disable and quota controls, cached analyses and usage accounting.
-- Incremental only; all existing staging rows are preserved.

CREATE TABLE tenant_ai_settings (
  tenant_id TEXT PRIMARY KEY REFERENCES tenants(id),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)),
  plan_code TEXT NOT NULL DEFAULT 'included-free' CHECK (plan_code IN ('included-free','custom-quota')),
  provider_code TEXT NOT NULL DEFAULT 'cloudflare-workers-ai' CHECK (provider_code IN ('cloudflare-workers-ai')),
  model_id TEXT NOT NULL DEFAULT '@cf/google/gemma-4-26b-a4b-it',
  daily_quota INTEGER NOT NULL DEFAULT 20 CHECK (daily_quota BETWEEN 0 AND 1000),
  monthly_quota INTEGER NOT NULL DEFAULT 200 CHECK (monthly_quota BETWEEN 0 AND 10000),
  updated_by_admin_id TEXT REFERENCES platform_admins(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
);

INSERT OR IGNORE INTO tenant_ai_settings(tenant_id,created_at,updated_at)
SELECT id,created_at,updated_at FROM tenants;

CREATE TABLE ai_analyses (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('customer','admin')),
  tenant_id TEXT REFERENCES tenants(id),
  platform_admin_id TEXT REFERENCES platform_admins(id),
  input_hash TEXT NOT NULL,
  metrics_json TEXT NOT NULL CHECK (json_valid(metrics_json)),
  summary_text TEXT NOT NULL,
  recommendations_json TEXT NOT NULL CHECK (json_valid(recommendations_json)),
  source TEXT NOT NULL CHECK (source IN ('ai','internal')),
  provider_code TEXT NOT NULL,
  model_id TEXT NOT NULL,
  usage_neurons_milli INTEGER NOT NULL DEFAULT 0 CHECK (usage_neurons_milli >= 0),
  input_tokens INTEGER CHECK (input_tokens IS NULL OR input_tokens >= 0),
  output_tokens INTEGER CHECK (output_tokens IS NULL OR output_tokens >= 0),
  created_at INTEGER NOT NULL,
  CHECK ((scope='customer' AND tenant_id IS NOT NULL AND platform_admin_id IS NULL)
      OR (scope='admin' AND tenant_id IS NULL AND platform_admin_id IS NOT NULL))
);
CREATE INDEX ai_analyses_customer_idx ON ai_analyses(scope,tenant_id,created_at DESC);
CREATE INDEX ai_analyses_admin_idx ON ai_analyses(scope,platform_admin_id,created_at DESC);

CREATE TABLE ai_usage_events (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('customer','admin')),
  tenant_id TEXT REFERENCES tenants(id),
  platform_admin_id TEXT REFERENCES platform_admins(id),
  event_type TEXT NOT NULL CHECK (event_type IN ('request','success','failure','fallback','cache_hit','quota_denied','disabled_denied')),
  plan_code TEXT NOT NULL,
  provider_code TEXT NOT NULL,
  model_id TEXT NOT NULL,
  usage_neurons_milli INTEGER NOT NULL DEFAULT 0 CHECK (usage_neurons_milli >= 0),
  input_tokens INTEGER CHECK (input_tokens IS NULL OR input_tokens >= 0),
  output_tokens INTEGER CHECK (output_tokens IS NULL OR output_tokens >= 0),
  error_code TEXT,
  created_at INTEGER NOT NULL,
  CHECK ((scope='customer' AND tenant_id IS NOT NULL) OR (scope='admin' AND tenant_id IS NULL))
);
CREATE INDEX ai_usage_tenant_time_idx ON ai_usage_events(scope,tenant_id,created_at DESC);
CREATE INDEX ai_usage_admin_time_idx ON ai_usage_events(scope,platform_admin_id,created_at DESC);
CREATE INDEX ai_usage_type_time_idx ON ai_usage_events(event_type,created_at DESC);
