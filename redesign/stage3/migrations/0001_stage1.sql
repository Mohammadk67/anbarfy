PRAGMA foreign_keys = ON;

CREATE TABLE platform_admins (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 120),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE TABLE registration_requests (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL CHECK (length(trim(full_name)) BETWEEN 2 AND 120),
  phone_e164 TEXT NOT NULL CHECK (phone_e164 LIKE '+%'),
  business_name TEXT NOT NULL CHECK (length(trim(business_name)) BETWEEN 2 AND 160),
  province TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','expired')),
  reviewed_by_admin_id TEXT REFERENCES platform_admins(id),
  reviewed_at INTEGER,
  rejection_reason TEXT,
  created_tenant_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK ((status = 'pending' AND reviewed_at IS NULL) OR (status <> 'pending' AND reviewed_at IS NOT NULL))
);
CREATE UNIQUE INDEX ux_registration_pending_phone ON registration_requests(phone_e164) WHERE status = 'pending';
CREATE INDEX ix_registration_status_created ON registration_requests(status, created_at);

CREATE TABLE tenants (
  id TEXT PRIMARY KEY,
  business_name TEXT NOT NULL,
  owner_full_name TEXT NOT NULL,
  contact_phone_e164 TEXT NOT NULL UNIQUE,
  province TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','closed')),
  subscription_status TEXT NOT NULL DEFAULT 'trial' CHECK (subscription_status IN ('trial','active','expired')),
  trial_started_at INTEGER,
  trial_ends_at INTEGER,
  access_until INTEGER NOT NULL,
  paid_until INTEGER,
  suspended_at INTEGER,
  suspension_reason TEXT,
  plan_code TEXT NOT NULL DEFAULT 'stage1-full',
  created_from_registration_id TEXT UNIQUE REFERENCES registration_requests(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE INDEX ix_tenants_status ON tenants(status, created_at);

CREATE TABLE tenant_settings (
  tenant_id TEXT PRIMARY KEY REFERENCES tenants(id),
  currency_code TEXT NOT NULL DEFAULT 'IRT_TOMAN',
  timezone TEXT NOT NULL DEFAULT 'Asia/Tehran',
  settings_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE TABLE users (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  user_kind TEXT NOT NULL CHECK (user_kind IN ('owner','subaccount')),
  role_template TEXT NOT NULL DEFAULT 'custom' CHECK (role_template IN ('owner','manager','accountant','warehouseman','salesperson','viewer','custom')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('invited','active','disabled','expired')),
  access_expires_at INTEGER,
  last_login_at INTEGER,
  created_by_user_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, created_by_user_id) REFERENCES users(tenant_id, id),
  CHECK (user_kind <> 'owner' OR role_template = 'owner')
);
CREATE UNIQUE INDEX ux_one_owner_per_tenant ON users(tenant_id) WHERE user_kind = 'owner' AND deleted_at IS NULL;
CREATE INDEX ix_users_tenant_status ON users(tenant_id, status, deleted_at);

CREATE TABLE auth_identities (
  id TEXT PRIMARY KEY,
  tenant_id TEXT,
  user_id TEXT,
  platform_admin_id TEXT REFERENCES platform_admins(id),
  identity_type TEXT NOT NULL CHECK (identity_type IN ('phone','username')),
  identifier_normalized TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_changed_at INTEGER,
  failed_login_count INTEGER NOT NULL DEFAULT 0 CHECK (failed_login_count >= 0),
  locked_until INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  UNIQUE (identity_type, identifier_normalized),
  FOREIGN KEY (tenant_id, user_id) REFERENCES users(tenant_id, id),
  CHECK ((tenant_id IS NOT NULL AND user_id IS NOT NULL AND platform_admin_id IS NULL) OR (tenant_id IS NULL AND user_id IS NULL AND platform_admin_id IS NOT NULL))
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT,
  user_id TEXT,
  platform_admin_id TEXT REFERENCES platform_admins(id),
  token_hash TEXT NOT NULL UNIQUE,
  csrf_hash TEXT NOT NULL,
  device_id TEXT,
  ip_hash TEXT,
  user_agent_hash TEXT,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER,
  revoke_reason TEXT,
  FOREIGN KEY (tenant_id, user_id) REFERENCES users(tenant_id, id),
  CHECK ((tenant_id IS NOT NULL AND user_id IS NOT NULL AND platform_admin_id IS NULL) OR (tenant_id IS NULL AND user_id IS NULL AND platform_admin_id IS NOT NULL)),
  CHECK (expires_at > created_at)
);
CREATE INDEX ix_sessions_user_active ON sessions(tenant_id, user_id, revoked_at, expires_at);
CREATE INDEX ix_sessions_admin_active ON sessions(platform_admin_id, revoked_at, expires_at);

CREATE TABLE audit_events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  tenant_id TEXT REFERENCES tenants(id),
  actor_type TEXT NOT NULL CHECK (actor_type IN ('anonymous','owner','subaccount','platform_admin','system')),
  actor_user_id TEXT,
  platform_admin_id TEXT REFERENCES platform_admins(id),
  action TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('success','failure','denied')),
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  before_json TEXT,
  after_json TEXT,
  reason TEXT,
  ip_hash TEXT,
  user_agent_hash TEXT,
  request_id TEXT NOT NULL,
  prev_hash TEXT NOT NULL,
  event_hash TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (tenant_id, actor_user_id) REFERENCES users(tenant_id, id)
);
CREATE INDEX ix_audit_tenant_time ON audit_events(tenant_id, created_at);
CREATE INDEX ix_audit_entity ON audit_events(entity_type, entity_id, created_at);
CREATE INDEX ix_audit_action_time ON audit_events(action, created_at);

CREATE TABLE rate_limits (
  rate_key TEXT PRIMARY KEY,
  window_started_at INTEGER NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE system_lock (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  owner TEXT,
  expires_at INTEGER NOT NULL DEFAULT 0
);
INSERT INTO system_lock(id, owner, expires_at) VALUES (1, NULL, 0);
