-- Phase 1: Optional Telegram & Rubika IDs and default walk-in customer flag
ALTER TABLE customers ADD COLUMN telegram_id TEXT;
ALTER TABLE customers ADD COLUMN rubika_id TEXT;
ALTER TABLE customers ADD COLUMN is_system_default INTEGER NOT NULL DEFAULT 0 CHECK (is_system_default IN (0, 1));
CREATE UNIQUE INDEX customers_system_default_unique ON customers(tenant_id) WHERE is_system_default = 1;
