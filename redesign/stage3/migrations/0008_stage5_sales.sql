-- Stage 5: customers, sales invoices/proformas/returns, receipts, cheques,
-- reminders, business settings logo and delivery queue.
-- Incremental only. Existing staging tenants, inventory, purchase and AI
-- rows are preserved. Finalized sales documents are immutable; corrections
-- use returns, reversals and corrective cancellations, never silent edits.
-- Customer balance is always SUM(customer_ledger_entries), never a stored
-- copy. A positive customer ledger balance means the customer owes the
-- business; a receipt or a cleared cheque reduces it.

CREATE TABLE customers (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  phone TEXT,
  city TEXT,
  address TEXT,
  economic_code TEXT,
  national_id TEXT,
  credit_limit_toman INTEGER NOT NULL DEFAULT 0 CHECK (credit_limit_toman >= 0),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  client_request_id TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, normalized_name)
);
CREATE UNIQUE INDEX customers_client_request_unique ON customers(tenant_id, client_request_id) WHERE client_request_id IS NOT NULL;
CREATE INDEX customers_status_idx ON customers(tenant_id, status, normalized_name);

CREATE TABLE customer_ledger_entries (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('opening','sale','sale_return','receipt','receipt_reversal','cheque_cleared','sale_cancellation')),
  signed_amount_toman INTEGER NOT NULL CHECK (signed_amount_toman <> 0),
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  occurred_date TEXT NOT NULL,
  notes TEXT,
  actor_user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, entry_type, source_type, source_id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers(tenant_id, id)
);
CREATE INDEX customer_ledger_customer_idx ON customer_ledger_entries(tenant_id, customer_id, occurred_date, created_at);

CREATE TABLE sales_invoices (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  proforma_id TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','finalized','cancelled')),
  document_number INTEGER CHECK (document_number IS NULL OR document_number >= 1),
  document_year TEXT,
  invoice_date TEXT NOT NULL,
  due_date TEXT,
  subtotal_toman INTEGER NOT NULL DEFAULT 0 CHECK (subtotal_toman >= 0),
  line_discount_toman INTEGER NOT NULL DEFAULT 0 CHECK (line_discount_toman >= 0),
  document_discount_toman INTEGER NOT NULL DEFAULT 0 CHECK (document_discount_toman >= 0),
  tax_bps INTEGER NOT NULL DEFAULT 0 CHECK (tax_bps >= 0 AND tax_bps <= 10000),
  tax_toman INTEGER NOT NULL DEFAULT 0 CHECK (tax_toman >= 0),
  shipping_toman INTEGER NOT NULL DEFAULT 0 CHECK (shipping_toman >= 0),
  other_charges_toman INTEGER NOT NULL DEFAULT 0 CHECK (other_charges_toman >= 0),
  total_toman INTEGER NOT NULL DEFAULT 0 CHECK (total_toman >= 0),
  cost_snapshot_toman INTEGER NOT NULL DEFAULT 0 CHECK (cost_snapshot_toman >= 0),
  seller_snapshot_json TEXT,
  buyer_snapshot_json TEXT,
  payment_terms TEXT,
  bank_account TEXT,
  sheba TEXT,
  notes TEXT,
  client_request_id TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  finalized_at INTEGER,
  cancelled_at INTEGER,
  cancel_reason TEXT,
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers(tenant_id, id),
  FOREIGN KEY (tenant_id, warehouse_id) REFERENCES warehouses(tenant_id, id),
  FOREIGN KEY (tenant_id, proforma_id) REFERENCES sales_proformas(tenant_id, id)
);
CREATE UNIQUE INDEX sales_invoices_client_request_unique ON sales_invoices(tenant_id, client_request_id) WHERE client_request_id IS NOT NULL;
CREATE UNIQUE INDEX sales_invoices_number_unique ON sales_invoices(tenant_id, document_year, document_number) WHERE document_number IS NOT NULL;
CREATE INDEX sales_invoices_list_idx ON sales_invoices(tenant_id, status, invoice_date DESC, created_at DESC);
CREATE INDEX sales_invoices_customer_idx ON sales_invoices(tenant_id, customer_id, status, invoice_date DESC);

CREATE TABLE sales_invoice_items (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  invoice_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name_snapshot TEXT NOT NULL,
  unit_name_snapshot TEXT NOT NULL,
  qty_milli INTEGER NOT NULL CHECK (qty_milli > 0),
  unit_price_toman INTEGER NOT NULL CHECK (unit_price_toman >= 0),
  unit_cost_toman INTEGER CHECK (unit_cost_toman IS NULL OR unit_cost_toman >= 0),
  line_discount_toman INTEGER NOT NULL DEFAULT 0 CHECK (line_discount_toman >= 0),
  line_total_toman INTEGER NOT NULL CHECK (line_total_toman >= 0),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, invoice_id, product_id),
  FOREIGN KEY (tenant_id, invoice_id) REFERENCES sales_invoices(tenant_id, id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id)
);

CREATE TABLE sales_proformas (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','converted','cancelled')),
  document_number INTEGER CHECK (document_number IS NULL OR document_number >= 1),
  document_year TEXT,
  proforma_date TEXT NOT NULL,
  valid_until_date TEXT,
  subtotal_toman INTEGER NOT NULL DEFAULT 0 CHECK (subtotal_toman >= 0),
  line_discount_toman INTEGER NOT NULL DEFAULT 0 CHECK (line_discount_toman >= 0),
  document_discount_toman INTEGER NOT NULL DEFAULT 0 CHECK (document_discount_toman >= 0),
  tax_bps INTEGER NOT NULL DEFAULT 0 CHECK (tax_bps >= 0 AND tax_bps <= 10000),
  tax_toman INTEGER NOT NULL DEFAULT 0 CHECK (tax_toman >= 0),
  shipping_toman INTEGER NOT NULL DEFAULT 0 CHECK (shipping_toman >= 0),
  other_charges_toman INTEGER NOT NULL DEFAULT 0 CHECK (other_charges_toman >= 0),
  total_toman INTEGER NOT NULL DEFAULT 0 CHECK (total_toman >= 0),
  seller_snapshot_json TEXT,
  buyer_snapshot_json TEXT,
  payment_terms TEXT,
  notes TEXT,
  converted_invoice_id TEXT,
  client_request_id TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  cancelled_at INTEGER,
  cancel_reason TEXT,
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers(tenant_id, id),
  FOREIGN KEY (tenant_id, warehouse_id) REFERENCES warehouses(tenant_id, id),
  FOREIGN KEY (tenant_id, converted_invoice_id) REFERENCES sales_invoices(tenant_id, id)
);
CREATE UNIQUE INDEX sales_proformas_client_request_unique ON sales_proformas(tenant_id, client_request_id) WHERE client_request_id IS NOT NULL;
CREATE UNIQUE INDEX sales_proformas_number_unique ON sales_proformas(tenant_id, document_year, document_number) WHERE document_number IS NOT NULL;
CREATE INDEX sales_proformas_list_idx ON sales_proformas(tenant_id, status, proforma_date DESC, created_at DESC);

CREATE TABLE sales_proforma_items (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  proforma_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name_snapshot TEXT NOT NULL,
  unit_name_snapshot TEXT NOT NULL,
  qty_milli INTEGER NOT NULL CHECK (qty_milli > 0),
  unit_price_toman INTEGER NOT NULL CHECK (unit_price_toman >= 0),
  line_discount_toman INTEGER NOT NULL DEFAULT 0 CHECK (line_discount_toman >= 0),
  line_total_toman INTEGER NOT NULL CHECK (line_total_toman >= 0),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, proforma_id, product_id),
  FOREIGN KEY (tenant_id, proforma_id) REFERENCES sales_proformas(tenant_id, id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id)
);

CREATE TABLE sales_returns (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  original_invoice_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','finalized','cancelled')),
  document_number INTEGER CHECK (document_number IS NULL OR document_number >= 1),
  document_year TEXT,
  return_date TEXT NOT NULL,
  reason TEXT NOT NULL,
  subtotal_toman INTEGER NOT NULL DEFAULT 0 CHECK (subtotal_toman >= 0),
  line_discount_toman INTEGER NOT NULL DEFAULT 0 CHECK (line_discount_toman >= 0),
  document_discount_toman INTEGER NOT NULL DEFAULT 0 CHECK (document_discount_toman >= 0),
  tax_toman INTEGER NOT NULL DEFAULT 0 CHECK (tax_toman >= 0),
  shipping_toman INTEGER NOT NULL DEFAULT 0 CHECK (shipping_toman >= 0),
  total_toman INTEGER NOT NULL DEFAULT 0 CHECK (total_toman >= 0),
  notes TEXT,
  client_request_id TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  finalized_at INTEGER,
  cancelled_at INTEGER,
  cancel_reason TEXT,
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers(tenant_id, id),
  FOREIGN KEY (tenant_id, warehouse_id) REFERENCES warehouses(tenant_id, id),
  FOREIGN KEY (tenant_id, original_invoice_id) REFERENCES sales_invoices(tenant_id, id)
);
CREATE UNIQUE INDEX sales_returns_client_request_unique ON sales_returns(tenant_id, client_request_id) WHERE client_request_id IS NOT NULL;
CREATE UNIQUE INDEX sales_returns_number_unique ON sales_returns(tenant_id, document_year, document_number) WHERE document_number IS NOT NULL;
CREATE INDEX sales_returns_list_idx ON sales_returns(tenant_id, status, return_date DESC, created_at DESC);
CREATE INDEX sales_returns_original_idx ON sales_returns(tenant_id, original_invoice_id, status);

CREATE TABLE sales_return_items (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  return_id TEXT NOT NULL,
  original_item_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name_snapshot TEXT NOT NULL,
  unit_name_snapshot TEXT NOT NULL,
  qty_milli INTEGER NOT NULL CHECK (qty_milli > 0),
  unit_price_toman INTEGER NOT NULL CHECK (unit_price_toman >= 0),
  line_discount_toman INTEGER NOT NULL DEFAULT 0 CHECK (line_discount_toman >= 0),
  line_total_toman INTEGER NOT NULL CHECK (line_total_toman >= 0),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, return_id, original_item_id),
  FOREIGN KEY (tenant_id, return_id) REFERENCES sales_returns(tenant_id, id),
  FOREIGN KEY (tenant_id, original_item_id) REFERENCES sales_invoice_items(tenant_id, id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id)
);

CREATE TABLE customer_receipts (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'receipt' CHECK (kind IN ('receipt','reversal','cheque_clearance')),
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('posted','reversed')),
  amount_toman INTEGER NOT NULL CHECK (amount_toman > 0),
  method TEXT NOT NULL CHECK (method IN ('cash','card','transfer','cheque','other')),
  receipt_date TEXT NOT NULL,
  reference TEXT,
  notes TEXT,
  reversal_of_id TEXT,
  reversal_reason TEXT,
  cheque_id TEXT,
  client_request_id TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers(tenant_id, id),
  FOREIGN KEY (tenant_id, reversal_of_id) REFERENCES customer_receipts(tenant_id, id),
  FOREIGN KEY (tenant_id, cheque_id) REFERENCES cheques(tenant_id, id)
);
CREATE UNIQUE INDEX customer_receipts_client_request_unique ON customer_receipts(tenant_id, client_request_id) WHERE client_request_id IS NOT NULL;
CREATE UNIQUE INDEX customer_receipts_reversal_unique ON customer_receipts(tenant_id, reversal_of_id) WHERE reversal_of_id IS NOT NULL;
CREATE UNIQUE INDEX customer_receipts_cheque_unique ON customer_receipts(tenant_id, cheque_id) WHERE cheque_id IS NOT NULL;
CREATE INDEX customer_receipts_list_idx ON customer_receipts(tenant_id, customer_id, receipt_date DESC, created_at DESC);

CREATE TABLE receipt_allocations (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  receipt_id TEXT NOT NULL,
  invoice_id TEXT NOT NULL,
  amount_toman INTEGER NOT NULL CHECK (amount_toman > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','released')),
  created_at INTEGER NOT NULL,
  released_at INTEGER,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, receipt_id, invoice_id),
  FOREIGN KEY (tenant_id, receipt_id) REFERENCES customer_receipts(tenant_id, id),
  FOREIGN KEY (tenant_id, invoice_id) REFERENCES sales_invoices(tenant_id, id)
);
CREATE INDEX receipt_allocations_invoice_idx ON receipt_allocations(tenant_id, invoice_id, status);

CREATE TABLE cheques (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  cheque_number TEXT NOT NULL,
  bank_name TEXT,
  due_date TEXT NOT NULL,
  amount_toman INTEGER NOT NULL CHECK (amount_toman > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','cleared','bounced')),
  receipt_id TEXT,
  notes TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  cleared_at INTEGER,
  bounced_at INTEGER,
  bounce_reason TEXT,
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers(tenant_id, id),
  FOREIGN KEY (tenant_id, receipt_id) REFERENCES customer_receipts(tenant_id, id)
);
CREATE INDEX cheques_customer_idx ON cheques(tenant_id, customer_id, status, due_date);
CREATE INDEX cheques_due_idx ON cheques(tenant_id, status, due_date);

CREATE TABLE sales_reminders (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  invoice_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('overdue','due_soon')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','contacted','promised','paid','dismissed')),
  note TEXT,
  follow_up_date TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, invoice_id, kind),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers(tenant_id, id),
  FOREIGN KEY (tenant_id, invoice_id) REFERENCES sales_invoices(tenant_id, id)
);
CREATE INDEX sales_reminders_list_idx ON sales_reminders(tenant_id, status, follow_up_date);

-- Delivery is prepared/queued in Stage 5 only. No live Telegram/Rubika
-- sending is faked: status stays 'queued' until Stage 7 wires the central
-- bot / Rubika credentials that Mohammad authorizes.
CREATE TABLE delivery_queue (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('invoice','daily_report')),
  channel TEXT NOT NULL CHECK (channel IN ('telegram','rubika')),
  target TEXT NOT NULL,
  reference_type TEXT,
  reference_id TEXT,
  payload_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','failed','not_configured')),
  error TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id)
);
CREATE INDEX delivery_queue_list_idx ON delivery_queue(tenant_id, status, created_at DESC);

-- Business logo for the formal invoice header and the business PWA.
-- Staging cap is 200 KB base64 in D1; file storage migration is required
-- before launch, same as product photos.
ALTER TABLE tenant_settings ADD COLUMN logo_mime_type TEXT;
ALTER TABLE tenant_settings ADD COLUMN logo_base64 TEXT;
ALTER TABLE tenant_settings ADD COLUMN logo_byte_size INTEGER;

-- Expand document sequences and stock movement types for sales.
CREATE TABLE document_sequences_stage5 (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  doc_type TEXT NOT NULL CHECK (doc_type IN ('purchase_invoice','purchase_return','sales_invoice','sales_proforma','sales_return')),
  year_key TEXT NOT NULL,
  next_number INTEGER NOT NULL CHECK (next_number >= 1),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, doc_type, year_key)
);
INSERT INTO document_sequences_stage5 (tenant_id,doc_type,year_key,next_number,updated_at)
SELECT tenant_id,doc_type,year_key,next_number,updated_at FROM document_sequences;
DROP TABLE document_sequences;
ALTER TABLE document_sequences_stage5 RENAME TO document_sequences;

CREATE TABLE stock_movements_stage5 (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('opening','adjustment_in','adjustment_out','transfer_in','transfer_out','purchase_in','purchase_return_out','purchase_cancel_out','sale_out','sale_return_in','sale_cancel_out')),
  qty_delta_milli INTEGER NOT NULL CHECK (qty_delta_milli <> 0),
  balance_after_milli INTEGER NOT NULL CHECK (balance_after_milli >= 0),
  movement_group_id TEXT,
  source_type TEXT,
  source_id TEXT,
  source_item_id TEXT,
  unit_cost_toman INTEGER CHECK (unit_cost_toman IS NULL OR unit_cost_toman >= 0),
  reason TEXT NOT NULL,
  actor_user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id),
  FOREIGN KEY (tenant_id, warehouse_id) REFERENCES warehouses(tenant_id, id)
);
INSERT INTO stock_movements_stage5 (tenant_id,id,product_id,warehouse_id,movement_type,qty_delta_milli,balance_after_milli,movement_group_id,source_type,source_id,source_item_id,unit_cost_toman,reason,actor_user_id,created_at)
SELECT tenant_id,id,product_id,warehouse_id,movement_type,qty_delta_milli,balance_after_milli,movement_group_id,source_type,source_id,source_item_id,unit_cost_toman,reason,actor_user_id,created_at FROM stock_movements;
DROP TABLE stock_movements;
ALTER TABLE stock_movements_stage5 RENAME TO stock_movements;
CREATE INDEX stock_movements_product_idx ON stock_movements(tenant_id, product_id, created_at DESC);
CREATE INDEX stock_movements_tenant_idx ON stock_movements(tenant_id, created_at DESC);
CREATE UNIQUE INDEX stock_movements_group_effect_unique ON stock_movements(tenant_id, movement_group_id, movement_type, product_id, warehouse_id) WHERE movement_group_id IS NOT NULL;
CREATE UNIQUE INDEX stock_movements_source_effect_unique ON stock_movements(tenant_id, source_type, source_id, source_item_id, movement_type) WHERE source_id IS NOT NULL AND source_item_id IS NOT NULL;
