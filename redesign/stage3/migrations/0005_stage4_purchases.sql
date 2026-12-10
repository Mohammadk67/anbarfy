-- Stage 4: suppliers, purchase invoices, supplier ledger/payments and purchase returns.
-- Incremental only. Existing staging tenants, inventory and ledger rows are preserved.

CREATE TABLE suppliers (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  phone TEXT,
  city TEXT,
  address TEXT,
  economic_code TEXT,
  national_id TEXT,
  deliverer_name TEXT,
  delivery_method TEXT NOT NULL DEFAULT 'at_supplier' CHECK (delivery_method IN ('at_supplier','by_supplier','two_way')),
  freight_cost_toman INTEGER NOT NULL DEFAULT 0 CHECK (freight_cost_toman >= 0),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  client_request_id TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, normalized_name)
);
CREATE UNIQUE INDEX suppliers_client_request_unique ON suppliers(tenant_id, client_request_id) WHERE client_request_id IS NOT NULL;
CREATE INDEX suppliers_status_idx ON suppliers(tenant_id, status, normalized_name);

CREATE TABLE supplier_products (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  supplier_id TEXT NOT NULL,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  code TEXT,
  category_text TEXT,
  color TEXT,
  dimensions TEXT,
  unit_name TEXT,
  purchase_price_toman INTEGER CHECK (purchase_price_toman IS NULL OR purchase_price_toman >= 0),
  qty_per_carton_milli INTEGER CHECK (qty_per_carton_milli IS NULL OR qty_per_carton_milli > 0),
  carton_price_toman INTEGER CHECK (carton_price_toman IS NULL OR carton_price_toman >= 0),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, supplier_id) REFERENCES suppliers(tenant_id, id)
);
CREATE INDEX supplier_products_supplier_idx ON supplier_products(tenant_id, supplier_id, status, normalized_name);

CREATE TABLE document_sequences (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  doc_type TEXT NOT NULL CHECK (doc_type IN ('purchase_invoice','purchase_return')),
  year_key TEXT NOT NULL,
  next_number INTEGER NOT NULL CHECK (next_number >= 1),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, doc_type, year_key)
);

CREATE TABLE purchase_invoices (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  supplier_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','finalized','cancelled')),
  document_number INTEGER CHECK (document_number IS NULL OR document_number >= 1),
  document_year TEXT,
  supplier_invoice_number TEXT,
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
  FOREIGN KEY (tenant_id, supplier_id) REFERENCES suppliers(tenant_id, id),
  FOREIGN KEY (tenant_id, warehouse_id) REFERENCES warehouses(tenant_id, id)
);
CREATE UNIQUE INDEX purchase_invoices_client_request_unique ON purchase_invoices(tenant_id, client_request_id) WHERE client_request_id IS NOT NULL;
CREATE UNIQUE INDEX purchase_invoices_number_unique ON purchase_invoices(tenant_id, document_year, document_number) WHERE document_number IS NOT NULL;
CREATE INDEX purchase_invoices_list_idx ON purchase_invoices(tenant_id, status, invoice_date DESC, created_at DESC);
CREATE INDEX purchase_invoices_supplier_idx ON purchase_invoices(tenant_id, supplier_id, status, invoice_date DESC);

CREATE TABLE purchase_invoice_items (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  invoice_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name_snapshot TEXT NOT NULL,
  unit_name_snapshot TEXT NOT NULL,
  qty_milli INTEGER NOT NULL CHECK (qty_milli > 0),
  unit_price_toman INTEGER NOT NULL CHECK (unit_price_toman >= 0),
  line_discount_toman INTEGER NOT NULL DEFAULT 0 CHECK (line_discount_toman >= 0),
  line_total_toman INTEGER NOT NULL CHECK (line_total_toman >= 0),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, invoice_id, product_id),
  FOREIGN KEY (tenant_id, invoice_id) REFERENCES purchase_invoices(tenant_id, id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id)
);

CREATE TABLE purchase_returns (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  supplier_id TEXT NOT NULL,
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
  FOREIGN KEY (tenant_id, supplier_id) REFERENCES suppliers(tenant_id, id),
  FOREIGN KEY (tenant_id, warehouse_id) REFERENCES warehouses(tenant_id, id),
  FOREIGN KEY (tenant_id, original_invoice_id) REFERENCES purchase_invoices(tenant_id, id)
);
CREATE UNIQUE INDEX purchase_returns_client_request_unique ON purchase_returns(tenant_id, client_request_id) WHERE client_request_id IS NOT NULL;
CREATE UNIQUE INDEX purchase_returns_number_unique ON purchase_returns(tenant_id, document_year, document_number) WHERE document_number IS NOT NULL;
CREATE INDEX purchase_returns_list_idx ON purchase_returns(tenant_id, status, return_date DESC, created_at DESC);
CREATE INDEX purchase_returns_original_idx ON purchase_returns(tenant_id, original_invoice_id, status);

CREATE TABLE purchase_return_items (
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
  FOREIGN KEY (tenant_id, return_id) REFERENCES purchase_returns(tenant_id, id),
  FOREIGN KEY (tenant_id, original_item_id) REFERENCES purchase_invoice_items(tenant_id, id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id)
);

CREATE TABLE supplier_payments (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  supplier_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'payment' CHECK (kind IN ('payment','reversal')),
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('posted','reversed')),
  amount_toman INTEGER NOT NULL CHECK (amount_toman > 0),
  method TEXT NOT NULL CHECK (method IN ('cash','card','transfer','cheque','other')),
  payment_date TEXT NOT NULL,
  reference TEXT,
  notes TEXT,
  reversal_of_id TEXT,
  reversal_reason TEXT,
  client_request_id TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, supplier_id) REFERENCES suppliers(tenant_id, id),
  FOREIGN KEY (tenant_id, reversal_of_id) REFERENCES supplier_payments(tenant_id, id)
);
CREATE UNIQUE INDEX supplier_payments_client_request_unique ON supplier_payments(tenant_id, client_request_id) WHERE client_request_id IS NOT NULL;
CREATE UNIQUE INDEX supplier_payments_reversal_unique ON supplier_payments(tenant_id, reversal_of_id) WHERE reversal_of_id IS NOT NULL;
CREATE INDEX supplier_payments_list_idx ON supplier_payments(tenant_id, supplier_id, payment_date DESC, created_at DESC);

CREATE TABLE supplier_payment_allocations (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  payment_id TEXT NOT NULL,
  invoice_id TEXT NOT NULL,
  amount_toman INTEGER NOT NULL CHECK (amount_toman > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','released')),
  created_at INTEGER NOT NULL,
  released_at INTEGER,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, payment_id, invoice_id),
  FOREIGN KEY (tenant_id, payment_id) REFERENCES supplier_payments(tenant_id, id),
  FOREIGN KEY (tenant_id, invoice_id) REFERENCES purchase_invoices(tenant_id, id)
);
CREATE INDEX supplier_payment_allocations_invoice_idx ON supplier_payment_allocations(tenant_id, invoice_id, status);

CREATE TABLE party_ledger_entries (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  supplier_id TEXT NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('opening','purchase','purchase_return','payment','payment_reversal','purchase_cancellation')),
  signed_amount_toman INTEGER NOT NULL CHECK (signed_amount_toman <> 0),
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  occurred_date TEXT NOT NULL,
  notes TEXT,
  actor_user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, entry_type, source_type, source_id),
  FOREIGN KEY (tenant_id, supplier_id) REFERENCES suppliers(tenant_id, id)
);
CREATE INDEX party_ledger_supplier_idx ON party_ledger_entries(tenant_id, supplier_id, occurred_date, created_at);

-- Expand stock movement types and attach document provenance without losing rows.
CREATE TABLE stock_movements_stage4 (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('opening','adjustment_in','adjustment_out','transfer_in','transfer_out','purchase_in','purchase_return_out','purchase_cancel_out')),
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
INSERT INTO stock_movements_stage4 (tenant_id,id,product_id,warehouse_id,movement_type,qty_delta_milli,balance_after_milli,movement_group_id,reason,actor_user_id,created_at)
SELECT tenant_id,id,product_id,warehouse_id,movement_type,qty_delta_milli,balance_after_milli,movement_group_id,reason,actor_user_id,created_at FROM stock_movements;
DROP TABLE stock_movements;
ALTER TABLE stock_movements_stage4 RENAME TO stock_movements;
CREATE INDEX stock_movements_product_idx ON stock_movements(tenant_id, product_id, created_at DESC);
CREATE INDEX stock_movements_tenant_idx ON stock_movements(tenant_id, created_at DESC);
CREATE UNIQUE INDEX stock_movements_group_effect_unique ON stock_movements(tenant_id, movement_group_id, movement_type, product_id, warehouse_id) WHERE movement_group_id IS NOT NULL;
CREATE UNIQUE INDEX stock_movements_source_effect_unique ON stock_movements(tenant_id, source_type, source_id, source_item_id, movement_type) WHERE source_id IS NOT NULL AND source_item_id IS NOT NULL;
