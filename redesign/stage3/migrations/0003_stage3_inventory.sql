-- Stage 3 additive migration only: categories, units, warehouses, products,
-- bounded product photos, stock balances and the immutable stock ledger.
-- Existing Stage 1/2 accounts, onboarding, sessions and audit rows are
-- preserved. Products/categories/units/warehouses are never hard-deleted by
-- the application; they move between active/paused/archived states so the
-- movement and audit history remains intact.
PRAGMA foreign_keys = ON;

CREATE TABLE units (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 60),
  normalized_name TEXT NOT NULL,
  symbol TEXT CHECK (symbol IS NULL OR length(trim(symbol)) BETWEEN 1 AND 20),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  PRIMARY KEY (tenant_id, id)
);
CREATE UNIQUE INDEX ux_units_tenant_name ON units(tenant_id, normalized_name);

CREATE TABLE categories (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 100),
  normalized_name TEXT NOT NULL,
  description TEXT CHECK (description IS NULL OR length(description) <= 300),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  PRIMARY KEY (tenant_id, id)
);
CREATE UNIQUE INDEX ux_categories_tenant_name ON categories(tenant_id, normalized_name);

CREATE TABLE warehouses (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 100),
  normalized_name TEXT NOT NULL,
  address TEXT CHECK (address IS NULL OR length(address) <= 300),
  is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0,1)),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','archived')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  PRIMARY KEY (tenant_id, id),
  CHECK (is_default = 0 OR status = 'active')
);
CREATE UNIQUE INDEX ux_warehouses_tenant_name ON warehouses(tenant_id, normalized_name);
CREATE UNIQUE INDEX ux_warehouses_one_default ON warehouses(tenant_id) WHERE is_default = 1;

CREATE TABLE products (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  id TEXT NOT NULL,
  category_id TEXT,
  unit_id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  normalized_name TEXT NOT NULL,
  code TEXT CHECK (code IS NULL OR length(trim(code)) BETWEEN 1 AND 64),
  barcode TEXT CHECK (barcode IS NULL OR length(trim(barcode)) BETWEEN 3 AND 64),
  description TEXT CHECK (description IS NULL OR length(description) <= 500),
  purchase_price_toman INTEGER CHECK (purchase_price_toman IS NULL OR purchase_price_toman >= 0),
  sale_price_toman INTEGER CHECK (sale_price_toman IS NULL OR sale_price_toman >= 0),
  low_stock_threshold_milli INTEGER NOT NULL DEFAULT 0 CHECK (low_stock_threshold_milli >= 0),
  attributes_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(attributes_json)),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','archived')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, category_id) REFERENCES categories(tenant_id, id),
  FOREIGN KEY (tenant_id, unit_id) REFERENCES units(tenant_id, id)
);
CREATE UNIQUE INDEX ux_products_tenant_code ON products(tenant_id, code) WHERE code IS NOT NULL;
CREATE UNIQUE INDEX ux_products_tenant_barcode ON products(tenant_id, barcode) WHERE barcode IS NOT NULL;
CREATE INDEX ix_products_tenant_status_name ON products(tenant_id, status, normalized_name);
CREATE INDEX ix_products_tenant_category ON products(tenant_id, category_id, status);

-- One bounded photo per product, stored in D1 for this staging stage.
-- The API enforces JPEG/PNG/WebP magic bytes and a 307200-byte ceiling and
-- only serves the photo to the owning tenant session. A later stage can move
-- the bytes to object storage without changing the product/photo identity.
CREATE TABLE product_photos (
  tenant_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg','image/png','image/webp')),
  byte_size INTEGER NOT NULL CHECK (byte_size BETWEEN 1 AND 307200),
  data_base64 TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  PRIMARY KEY (tenant_id, product_id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id)
);

CREATE TABLE stock_balances (
  tenant_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  qty_milli INTEGER NOT NULL DEFAULT 0 CHECK (qty_milli >= 0),
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  PRIMARY KEY (tenant_id, product_id, warehouse_id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id),
  FOREIGN KEY (tenant_id, warehouse_id) REFERENCES warehouses(tenant_id, id)
);
CREATE INDEX ix_stock_balances_warehouse ON stock_balances(tenant_id, warehouse_id, qty_milli);

-- Immutable ledger: application code only inserts rows here. Balances are a
-- same-transaction projection and must always equal SUM(qty_delta_milli).
CREATE TABLE stock_movements (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('opening','adjustment_in','adjustment_out','transfer_in','transfer_out')),
  qty_delta_milli INTEGER NOT NULL CHECK (qty_delta_milli <> 0),
  balance_after_milli INTEGER NOT NULL CHECK (balance_after_milli >= 0),
  movement_group_id TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 2 AND 300),
  actor_user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id),
  FOREIGN KEY (tenant_id, warehouse_id) REFERENCES warehouses(tenant_id, id),
  FOREIGN KEY (tenant_id, actor_user_id) REFERENCES users(tenant_id, id),
  CHECK (
    (movement_type IN ('opening','adjustment_in','transfer_in') AND qty_delta_milli > 0) OR
    (movement_type IN ('adjustment_out','transfer_out') AND qty_delta_milli < 0)
  )
);
CREATE UNIQUE INDEX ux_stock_movements_group_leg
  ON stock_movements(tenant_id, movement_group_id, movement_type, product_id, warehouse_id);
CREATE INDEX ix_stock_movements_product_time ON stock_movements(tenant_id, product_id, created_at);
CREATE INDEX ix_stock_movements_tenant_time ON stock_movements(tenant_id, created_at);
CREATE INDEX ix_stock_movements_warehouse_time ON stock_movements(tenant_id, warehouse_id, created_at);
