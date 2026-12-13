-- Phase 3: Encrypted per-tenant Telegram & Rubika bot connections for live delivery
CREATE TABLE IF NOT EXISTS tenant_messenger_bots (
  tenant_id TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('telegram', 'rubika')),
  bot_token_enc TEXT NOT NULL,
  token_hint TEXT NOT NULL,
  bot_username TEXT,
  bot_display_name TEXT,
  default_target TEXT,
  rubika_api_base TEXT,
  status TEXT NOT NULL DEFAULT 'configured' CHECK (status IN ('configured', 'verified', 'error')),
  last_tested_at INTEGER,
  last_test_ok INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  updated_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, channel)
);
