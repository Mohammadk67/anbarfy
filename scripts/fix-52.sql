-- ═══════════════════════════════════════════════════════════
-- Migration: فیچر فاکتور سریع + سیستم درخواست مشتری
-- تاریخ: 1405/07/10
-- ═══════════════════════════════════════════════════════════

-- ─── فیچر ۱: مشتری یکبار مصرف (فاکتور سریع) ───
ALTER TABLE customers ADD COLUMN is_temp INTEGER DEFAULT 0;
ALTER TABLE customers ADD COLUMN converted_at DATETIME DEFAULT NULL;

-- ─── فیچر ۲: توکن دائمی مشتری برای QR ───
ALTER TABLE customers ADD COLUMN qr_token TEXT DEFAULT NULL;
ALTER TABLE customers ADD COLUMN qr_token_created_at DATETIME DEFAULT NULL;

-- ─── فیچر ۲: جدول درخواست‌های مشتریان ───
CREATE TABLE IF NOT EXISTS customer_requests (
  id TEXT PRIMARY KEY,
  customer_id TEXT,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  items TEXT NOT NULL,
  note TEXT,
  status TEXT DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  processed_at DATETIME DEFAULT NULL,
  converted_invoice_id TEXT DEFAULT NULL,
  deleted_at DATETIME DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_customer_requests_customer ON customer_requests(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_requests_status ON customer_requests(status);
CREATE INDEX IF NOT EXISTS idx_customer_requests_created ON customer_requests(created_at);