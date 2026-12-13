import { createApp } from './core.js';

function d1Adapter(db) {
  return {
    async all(sql, params = []) { const r = await db.prepare(sql).bind(...params).all(); return r.results || []; },
    async first(sql, params = []) { return db.prepare(sql).bind(...params).first(); },
    async run(sql, params = []) { const r = await db.prepare(sql).bind(...params).run(); return { changes: r.meta?.changes || 0 }; },
    async batch(statements) { return db.batch(statements.map(s => db.prepare(s.sql).bind(...(s.params || [])))); }
  };
}

function buildApp(env) {
  return createApp({
    db: d1Adapter(env.DB),
    environment: env.ENVIRONMENT || 'staging',
    adminSetupCodeHash: env.ADMIN_SETUP_CODE_HASH || '',
    dataEncryptionKey: env.DATA_ENCRYPTION_KEY || '',
    fontAssets: env.FONT_ASSETS ? { get: key => env.FONT_ASSETS.get(key, 'arrayBuffer') } : null,
    ai: env.AI || null
  });
}

export default {
  async fetch(request, env) {
    return buildApp(env).fetch(request);
  },
  async scheduled(controller, env, ctx) {
    const app = buildApp(env);
    const task = app.scheduled(controller);
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(task);
    else await task;
  }
};
