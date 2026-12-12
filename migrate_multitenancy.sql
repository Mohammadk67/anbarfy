INSERT OR IGNORE INTO tenants (id, name, is_active) VALUES ('default-tenant', 'انبار اصلی', 1);
ALTER TABLE profiles ADD COLUMN tenant_id TEXT DEFAULT 'default-tenant';
UPDATE profiles SET tenant_id = 'default-tenant' WHERE tenant_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_tenant ON profiles(tenant_id);
