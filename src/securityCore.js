const ROLE_PERMISSIONS = {
  OWNER: ['*'],
  ADMIN: ['inventory:read', 'inventory:write', 'audit:read', 'users:manage'],
  WAREHOUSE_KEEPER: ['inventory:read', 'inventory:write'],
  USER: ['inventory:read', 'inventory:write'],
  VIEWER: ['inventory:read']
};

export class SecurityCore {
  constructor(db, context) {
    if (!context?.tenantId || !context?.userId || !context?.role) {
      throw new Error('Unauthorized: Missing tenant or user security context.');
    }
    this.db = db;
    this.tenantId = context.tenantId;
    this.userId = context.userId;
    this.role = String(context.role).toUpperCase();
  }

  authorize(permission) {
    const allowed = ROLE_PERMISSIONS[this.role] || [];
    if (!allowed.includes('*') && !allowed.includes(permission)) {
      throw new Error(`Forbidden: Role [${this.role}] lacks permission [${permission}]`);
    }
  }

  async logAudit(action, entity, entityId = null, payload = {}) {
    const id = crypto.randomUUID();
    await this.db.prepare(
      `INSERT INTO audit_logs (id, tenant_id, user_id, action, entity, entity_id, payload)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      this.tenantId,
      this.userId,
      action,
      entity,
      entityId ? String(entityId) : null,
      JSON.stringify(payload)
    ).run();
  }

  async executeQuery(permission, sql, params = []) {
    this.authorize(permission);
    if (!sql.toLowerCase().includes('tenant_id')) {
      throw new Error('Security Violation: Query must be scoped by tenant_id.');
    }
    return await this.db.prepare(sql).bind(this.tenantId, ...params).all();
  }

  async executeCommand(permission, { action, entity, entityId, sql, params = [], payload = {} }) {
    this.authorize(permission);
    if (!sql.toLowerCase().includes('tenant_id')) {
      throw new Error('Security Violation: Command must be scoped by tenant_id.');
    }
    const result = await this.db.prepare(sql).bind(this.tenantId, ...params).run();
    await this.logAudit(action, entity, entityId, payload);
    return result;
  }
}
