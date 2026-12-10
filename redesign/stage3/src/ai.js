export const AI_MODEL_ID = '@cf/google/gemma-4-26b-a4b-it';
export const AI_PROVIDER_CODE = 'cloudflare-workers-ai';
const DAY = 86400000;
const ADMIN_DAILY_QUOTA = 30;
const ADMIN_MONTHLY_QUOTA = 300;
const MAX_PROMPT_CHARS = 6000;
const MAX_OUTPUT_CHARS = 3500;

const n = value => Number(value || 0);
const faNum = value => String(Math.round(n(value))).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const faMoney = value => faNum(n(value).toLocaleString('en-US').replace(/,/g, ''));

export function sanitizeAiText(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/```[a-z]*|```/gi, ' ')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_OUTPUT_CHARS);
}

export function parseAiOutput(value) {
  const text = sanitizeAiText(value);
  if (!text) return null;
  const lines = text.split(/\n+/).map(x => x.replace(/^[-•*\d۰-۹.)\s]+/, '').trim()).filter(Boolean);
  const summary = (lines[0] || text).slice(0, 900);
  const recommendations = lines.slice(1, 6).map(x => x.slice(0, 450)).filter(Boolean);
  return { summary, recommendations };
}

function extractModelText(result) {
  return result?.choices?.[0]?.message?.content || result?.response || result?.result?.response || '';
}

function usageFromResult(result, promptChars, outputChars) {
  const usage = result?.usage || {};
  const inputTokens = Number.isFinite(Number(usage.prompt_tokens)) ? Number(usage.prompt_tokens) : Math.ceil(promptChars / 4);
  const outputTokens = Number.isFinite(Number(usage.completion_tokens)) ? Number(usage.completion_tokens) : Math.ceil(outputChars / 4);
  const neurons = Number(usage.neurons);
  return {
    inputTokens,
    outputTokens,
    usageNeuronsMilli: Number.isFinite(neurons) && neurons > 0 ? Math.round(neurons * 1000) : Math.max(1, Math.round((inputTokens + outputTokens) / 10))
  };
}

function periodStarts(now) {
  const d = new Date(now);
  const dayStart = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const monthStart = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  return { dayStart, monthStart };
}

function internalCustomerAnalysis(m) {
  const recommendations = [];
  if (m.outOfStock > 0) recommendations.push(`${faNum(m.outOfStock)} کالای فعال موجودی صفر دارد؛ پیش از فروش یا ثبت سفارش، رسید خرید یا اصلاح موجودی آن‌ها را بررسی کنید`);
  if (m.lowStock > m.outOfStock) recommendations.push(`${faNum(m.lowStock - m.outOfStock)} کالا به حد هشدار رسیده است؛ برای جلوگیری از اتمام موجودی، خرید یا انتقال بین انبارها را در اولویت بگذارید`);
  if (m.overdueOpenInvoices > 0) recommendations.push(`${faNum(m.overdueOpenInvoices)} فاکتور خرید باز از سررسید گذشته و مانده آن ${faMoney(m.overdueOpenToman)} تومان است؛ پرداخت یا توافق با تأمین‌کننده را پیگیری کنید`);
  else if (m.openInvoices > 0) recommendations.push(`${faNum(m.openInvoices)} فاکتور خرید باز با مانده ${faMoney(m.openToman)} تومان وجود دارد؛ سررسید پرداخت‌ها را زیر نظر بگیرید`);
  if (m.draftPurchases > 0) recommendations.push(`${faNum(m.draftPurchases)} فاکتور خرید پیش‌نویس مانده است؛ اگر کالا رسیده، آن را نهایی کنید تا موجودی و بدهی درست ثبت شود`);
  if (m.activeProducts === 0) recommendations.push('هنوز کالای فعالی ثبت نشده است؛ با افزودن کالا و موجودی اول دوره، تحلیل دقیق‌تر می‌شود');
  if (!recommendations.length) recommendations.push('نشانه فوری از کم‌موجودی یا بدهی سررسیدگذشته دیده نمی‌شود؛ ثبت منظم حرکت‌ها و خریدها را ادامه دهید');
  return {
    summary: `در حال حاضر ${faNum(m.activeProducts)} کالای فعال در ${faNum(m.activeWarehouses)} انبار فعال دارید، ${faNum(m.lowStock)} کالا کم‌موجود است و مانده فاکتورهای خرید باز ${faMoney(m.openToman)} تومان است`,
    recommendations: recommendations.slice(0, 5)
  };
}

function internalAdminAnalysis(m) {
  const recommendations = [];
  if (m.pendingRegistrations > 0) recommendations.push(`${faNum(m.pendingRegistrations)} ثبت‌نام در انتظار بررسی است؛ آن‌ها را پیش از کارهای کم‌اولویت بررسی کنید`);
  if (m.expiringSoon > 0) recommendations.push(`${faNum(m.expiringSoon)} کسب‌وکار در سه روز آینده به پایان دسترسی می‌رسد؛ برای تمدید یا آزادسازی پس از پرداخت پیگیری کنید`);
  if (m.incompleteOnboarding > 0) recommendations.push(`${faNum(m.incompleteOnboarding)} کسب‌وکار راه‌اندازی را کامل نکرده است؛ علت توقف آن‌ها را بررسی کنید`);
  if (m.highAiUseTenants > 0) recommendations.push(`${faNum(m.highAiUseTenants)} حساب مصرف هوش مصنوعی بالایی دارد؛ در بخش هوش مصنوعی مصرف آن‌ها را ببینید و در صورت نیاز سهمیه را کم یا ماژول را غیرفعال کنید`);
  if (m.securityFailures7d > 0) recommendations.push(`در هفت روز گذشته ${faNum(m.securityFailures7d)} رویداد ناموفق یا رد دسترسی ثبت شده است؛ بخش جداگانه ممیزی را بررسی کنید`);
  if (!recommendations.length) recommendations.push('کار فوری عملیاتی از شاخص‌های فعلی دیده نمی‌شود؛ ثبت‌نام‌ها، پایان دسترسی و مصرف هوش مصنوعی را به‌صورت دوره‌ای زیر نظر بگیرید');
  return {
    summary: `سامانه ${faNum(m.totalBusinesses)} کسب‌وکار دارد، ${faNum(m.pendingRegistrations)} ثبت‌نام در انتظار است، ${faNum(m.activeCustomerSessions)} نشست مشتری فعال است و امروز ${faNum(m.aiRequestsToday)} درخواست تحلیل ثبت شده است`,
    recommendations: recommendations.slice(0, 5)
  };
}

export function createAi(deps) {
  const { db, HttpError, requireCustomer, withLock, auditStatement, audit, readJson, requireObject,
    uuid, nowFn, json, accessState, sha256, stable } = deps;
  const aiBinding = deps.ai || null;

  async function ensureSettings(tenantId) {
    const now = nowFn();
    await db.run('INSERT OR IGNORE INTO tenant_ai_settings(tenant_id,created_at,updated_at) VALUES (?,?,?)', [tenantId, now, now]);
    return db.first('SELECT * FROM tenant_ai_settings WHERE tenant_id=?', [tenantId]);
  }

  function publicSettings(row) {
    if (!row) return { enabled: true, planCode: 'included-free', providerCode: AI_PROVIDER_CODE, modelId: AI_MODEL_ID, dailyQuota: 20, monthlyQuota: 200 };
    return { enabled: row.enabled === 1, planCode: row.plan_code, providerCode: row.provider_code, modelId: row.model_id,
      dailyQuota: n(row.daily_quota), monthlyQuota: n(row.monthly_quota), updatedAt: row.updated_at, version: row.version };
  }

  async function usageSummary(scope, tenantId, adminId) {
    const now = nowFn(); const { dayStart, monthStart } = periodStarts(now);
    const where = scope === 'customer' ? 'scope=? AND tenant_id=?' : 'scope=? AND platform_admin_id=?';
    const id = scope === 'customer' ? tenantId : adminId;
    const row = await db.first(`SELECT
      SUM(CASE WHEN event_type='request' AND created_at>=? THEN 1 ELSE 0 END) requests_today,
      SUM(CASE WHEN event_type='request' AND created_at>=? THEN 1 ELSE 0 END) requests_month,
      SUM(CASE WHEN event_type='success' AND created_at>=? THEN 1 ELSE 0 END) success_today,
      SUM(CASE WHEN event_type='failure' AND created_at>=? THEN 1 ELSE 0 END) failure_today,
      SUM(CASE WHEN event_type='fallback' AND created_at>=? THEN 1 ELSE 0 END) fallback_today,
      SUM(CASE WHEN event_type='cache_hit' AND created_at>=? THEN 1 ELSE 0 END) cache_hits_today,
      SUM(CASE WHEN event_type IN ('success','fallback') AND created_at>=? THEN usage_neurons_milli ELSE 0 END) neurons_month_milli,
      MAX(CASE WHEN event_type='request' THEN created_at END) last_request_at
      FROM ai_usage_events WHERE ${where}`, [dayStart, monthStart, dayStart, dayStart, dayStart, dayStart, monthStart, scope, id]);
    return { requestsToday: n(row?.requests_today), requestsMonth: n(row?.requests_month),
      successToday: n(row?.success_today), failureToday: n(row?.failure_today), fallbackToday: n(row?.fallback_today),
      cacheHitsToday: n(row?.cache_hits_today), usageNeuronsMonth: n(row?.neurons_month_milli) / 1000,
      lastRequestAt: row?.last_request_at || null };
  }

  async function customerMetrics(tenantId) {
    const now = nowFn();
    const row = await db.first(`SELECT
      (SELECT COUNT(*) FROM products WHERE tenant_id=? AND status='active') active_products,
      (SELECT COUNT(*) FROM products WHERE tenant_id=? AND status='paused') paused_products,
      (SELECT COUNT(*) FROM products WHERE tenant_id=? AND status='archived') archived_products,
      (SELECT COUNT(*) FROM categories WHERE tenant_id=? AND status='active') active_categories,
      (SELECT COUNT(*) FROM warehouses WHERE tenant_id=? AND status='active') active_warehouses,
      (SELECT COUNT(*) FROM products p WHERE p.tenant_id=? AND p.status='active' AND COALESCE((SELECT SUM(b.qty_milli) FROM stock_balances b WHERE b.tenant_id=p.tenant_id AND b.product_id=p.id),0) <= p.low_stock_threshold_milli) low_stock,
      (SELECT COUNT(*) FROM products p WHERE p.tenant_id=? AND p.status='active' AND COALESCE((SELECT SUM(b.qty_milli) FROM stock_balances b WHERE b.tenant_id=p.tenant_id AND b.product_id=p.id),0)=0) out_of_stock,
      (SELECT COUNT(*) FROM stock_movements WHERE tenant_id=?) movements_total,
      (SELECT COUNT(*) FROM stock_movements WHERE tenant_id=? AND created_at>=?) movements_7d,
      (SELECT COUNT(*) FROM suppliers WHERE tenant_id=? AND status='active') active_suppliers,
      (SELECT COUNT(*) FROM purchase_invoices WHERE tenant_id=? AND status='draft') draft_purchases,
      (SELECT COUNT(*) FROM purchase_invoices WHERE tenant_id=? AND status='finalized') finalized_purchases,
      (SELECT COALESCE(SUM(total_toman),0) FROM purchase_invoices WHERE tenant_id=? AND status='finalized') finalized_purchase_total,
      (SELECT COUNT(*) FROM purchase_returns WHERE tenant_id=? AND status='finalized') finalized_returns,
      (SELECT COALESCE(SUM(total_toman),0) FROM purchase_returns WHERE tenant_id=? AND status='finalized') finalized_return_total,
      (SELECT COUNT(*) FROM supplier_payments WHERE tenant_id=? AND kind='payment' AND status='posted' AND created_at>=?) payments_30d,
      (SELECT COALESCE(SUM(amount_toman),0) FROM supplier_payments WHERE tenant_id=? AND kind='payment' AND status='posted' AND created_at>=?) payments_30d_total,
      (SELECT COALESCE(SUM(signed_amount_toman),0) FROM party_ledger_entries WHERE tenant_id=?) supplier_balance_net`,
      [tenantId,tenantId,tenantId,tenantId,tenantId,tenantId,tenantId,tenantId,tenantId,now-7*DAY,tenantId,tenantId,tenantId,tenantId,tenantId,tenantId,tenantId,now-30*DAY,tenantId,now-30*DAY,tenantId]);
    const openRows = await db.all(`SELECT i.total_toman,i.due_date,
      COALESCE((SELECT SUM(a.amount_toman) FROM supplier_payment_allocations a WHERE a.tenant_id=i.tenant_id AND a.invoice_id=i.id AND a.status='active'),0) allocated,
      COALESCE((SELECT SUM(r.total_toman) FROM purchase_returns r WHERE r.tenant_id=i.tenant_id AND r.original_invoice_id=i.id AND r.status='finalized'),0) returned
      FROM purchase_invoices i WHERE i.tenant_id=? AND i.status='finalized'`, [tenantId]);
    const today = new Date(now).toISOString().slice(0, 10);
    let openInvoices = 0, openToman = 0, overdueOpenInvoices = 0, overdueOpenToman = 0;
    for (const x of openRows) {
      const amount = Math.max(0, n(x.total_toman) - n(x.allocated) - n(x.returned));
      if (amount > 0) { openInvoices++; openToman += amount; if (x.due_date && x.due_date < today) { overdueOpenInvoices++; overdueOpenToman += amount; } }
    }
    const balances = await db.all('SELECT supplier_id,SUM(signed_amount_toman) balance FROM party_ledger_entries WHERE tenant_id=? GROUP BY supplier_id', [tenantId]);
    return { activeProducts:n(row.active_products), pausedProducts:n(row.paused_products), archivedProducts:n(row.archived_products),
      activeCategories:n(row.active_categories), activeWarehouses:n(row.active_warehouses), lowStock:n(row.low_stock),
      outOfStock:n(row.out_of_stock), movementsTotal:n(row.movements_total), movements7d:n(row.movements_7d),
      activeSuppliers:n(row.active_suppliers), draftPurchases:n(row.draft_purchases), finalizedPurchases:n(row.finalized_purchases),
      finalizedPurchaseTotalToman:n(row.finalized_purchase_total), finalizedReturns:n(row.finalized_returns),
      finalizedReturnTotalToman:n(row.finalized_return_total), payments30d:n(row.payments_30d),
      payments30dTotalToman:n(row.payments_30d_total), supplierBalanceNetToman:n(row.supplier_balance_net),
      payableSuppliers:balances.filter(x=>n(x.balance)>0).length,
      payableSuppliersToman:balances.reduce((s,x)=>s+Math.max(0,n(x.balance)),0),
      openInvoices, openToman, overdueOpenInvoices, overdueOpenToman };
  }

  async function adminMetrics() {
    const now = nowFn(); const { dayStart, monthStart } = periodStarts(now);
    const tenants = await db.all('SELECT t.*,o.status onboarding_status FROM tenants t LEFT JOIN tenant_onboarding o ON o.tenant_id=t.id');
    const byAccess = { trial:0, active:0, expired:0, suspended:0 };
    let expiringSoon = 0, incompleteOnboarding = 0;
    for (const t of tenants) { const s = accessState(t, now); byAccess[s] = (byAccess[s] || 0) + 1;
      if (s !== 'suspended' && t.access_until > now && t.access_until <= now + 3 * DAY) expiringSoon++;
      if (!t.onboarding_status) incompleteOnboarding++; }
    const row = await db.first(`SELECT
      (SELECT COUNT(*) FROM registration_requests WHERE status='pending') pending_registrations,
      (SELECT COUNT(*) FROM sessions WHERE tenant_id IS NOT NULL AND revoked_at IS NULL AND expires_at>?) customer_sessions,
      (SELECT COUNT(*) FROM sessions WHERE platform_admin_id IS NOT NULL AND revoked_at IS NULL AND expires_at>?) admin_sessions,
      (SELECT COUNT(*) FROM audit_events WHERE result<>'success' AND created_at>=?) security_failures_7d,
      (SELECT COUNT(*) FROM products WHERE status='active') active_products,
      (SELECT COUNT(*) FROM warehouses WHERE status='active') active_warehouses,
      (SELECT COUNT(*) FROM products p WHERE p.status='active' AND COALESCE((SELECT SUM(b.qty_milli) FROM stock_balances b WHERE b.tenant_id=p.tenant_id AND b.product_id=p.id),0) <= p.low_stock_threshold_milli) low_stock,
      (SELECT COUNT(*) FROM suppliers WHERE status='active') active_suppliers,
      (SELECT COUNT(*) FROM purchase_invoices WHERE status='draft') draft_purchases,
      (SELECT COUNT(*) FROM purchase_invoices WHERE status='finalized') finalized_purchases,
      (SELECT COALESCE(SUM(total_toman),0) FROM purchase_invoices WHERE status='finalized') finalized_purchase_total,
      (SELECT COUNT(*) FROM tenant_ai_settings WHERE enabled=1) ai_enabled_tenants,
      (SELECT COUNT(*) FROM tenant_ai_settings WHERE enabled=0) ai_disabled_tenants,
      (SELECT COUNT(*) FROM ai_usage_events WHERE scope='customer' AND event_type='request' AND created_at>=?) ai_requests_today,
      (SELECT COUNT(*) FROM ai_usage_events WHERE scope='customer' AND event_type='request' AND created_at>=?) ai_requests_month,
      (SELECT COUNT(*) FROM ai_usage_events WHERE scope='customer' AND event_type='failure' AND created_at>=?) ai_failures_today`,
      [now,now,now-7*DAY,dayStart,monthStart,dayStart]);
    const usage = await tenantUsageRows();
    return { totalBusinesses:tenants.length, byAccess, expiringSoon, incompleteOnboarding,
      pendingRegistrations:n(row.pending_registrations), activeCustomerSessions:n(row.customer_sessions),
      activeAdminSessions:n(row.admin_sessions), securityFailures7d:n(row.security_failures_7d),
      activeProducts:n(row.active_products), activeWarehouses:n(row.active_warehouses), lowStock:n(row.low_stock),
      activeSuppliers:n(row.active_suppliers), draftPurchases:n(row.draft_purchases),
      finalizedPurchases:n(row.finalized_purchases), finalizedPurchaseTotalToman:n(row.finalized_purchase_total),
      aiEnabledTenants:n(row.ai_enabled_tenants), aiDisabledTenants:n(row.ai_disabled_tenants),
      aiRequestsToday:n(row.ai_requests_today), aiRequestsMonth:n(row.ai_requests_month),
      aiFailuresToday:n(row.ai_failures_today), highAiUseTenants:usage.filter(x=>x.highUse).length };
  }

  async function latestAnalysis(scope, tenantId, adminId) {
    const row = scope === 'customer'
      ? await db.first('SELECT * FROM ai_analyses WHERE scope=? AND tenant_id=? ORDER BY created_at DESC LIMIT 1', [scope, tenantId])
      : await db.first('SELECT * FROM ai_analyses WHERE scope=? AND platform_admin_id=? ORDER BY created_at DESC LIMIT 1', [scope, adminId]);
    if (!row) return null;
    return { id:row.id, inputHash:row.input_hash, metrics:JSON.parse(row.metrics_json), summary:row.summary_text,
      recommendations:JSON.parse(row.recommendations_json), source:row.source, providerCode:row.provider_code,
      modelId:row.model_id, usageNeurons:n(row.usage_neurons_milli)/1000, createdAt:row.created_at };
  }

  function promptFor(scope, metrics) {
    const system = 'تو دستیار تحلیل یک سامانه انبارداری هستی. فقط فارسی ساده و کوتاه بنویس. عددها و واقعیت‌های داده‌شده را تغییر نده و هیچ عدد یا واقعیت تازه‌ای نساز. نام شخص، کسب‌وکار، کالا یا تأمین‌کننده در داده نیست و نباید نامی حدس بزنی. فروش، مشتری و سود در این مرحله وجود ندارد و درباره آن‌ها ادعا نکن. خروجی دقیقاً یک خط خلاصه و سپس حداکثر چهار خط پیشنهاد عملی باشد و هر پیشنهاد در خط جدا بیاید.';
    const user = (scope === 'customer' ? 'شاخص‌های قطعی موجودی، خرید و تأمین‌کننده یک کسب‌وکار: ' : 'شاخص‌های تجمیعی و بدون نام کل سامانه: ')
      + JSON.stringify(metrics);
    if ((system + user).length > MAX_PROMPT_CHARS) throw new HttpError(413, 'ai_input_too_large', 'داده تحلیل بیش از حد بزرگ است');
    return [{ role:'system', content:system }, { role:'user', content:user }];
  }

  async function insertUsage(scope, tenantId, adminId, eventType, settings, extra = {}) {
    await db.run(`INSERT INTO ai_usage_events(id,scope,tenant_id,platform_admin_id,event_type,plan_code,provider_code,model_id,usage_neurons_milli,input_tokens,output_tokens,error_code,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`, [uuid(), scope, tenantId || null, adminId || null, eventType,
      settings.planCode || 'included-free', settings.providerCode || AI_PROVIDER_CODE, settings.modelId || AI_MODEL_ID,
      extra.usageNeuronsMilli || 0, extra.inputTokens ?? null, extra.outputTokens ?? null, extra.errorCode || null, nowFn()]);
  }

  async function generate({ scope, tenantId, adminId, actor, meta, refresh }) {
    const metrics = scope === 'customer' ? await customerMetrics(tenantId) : await adminMetrics();
    const inputHash = await sha256(stable(metrics));
    const prepared = await withLock(async () => {
      const settings = scope === 'customer' ? publicSettings(await ensureSettings(tenantId))
        : { enabled:true, planCode:'included-free', providerCode:AI_PROVIDER_CODE, modelId:AI_MODEL_ID, dailyQuota:ADMIN_DAILY_QUOTA, monthlyQuota:ADMIN_MONTHLY_QUOTA };
      const usage = await usageSummary(scope, tenantId, adminId);
      const last = await latestAnalysis(scope, tenantId, adminId);
      if (!settings.enabled) {
        await insertUsage(scope, tenantId, adminId, 'disabled_denied', settings);
        await audit(meta, { tenantId:tenantId || null, actorType:actor.type, actorUserId:actor.userId || null,
          platformAdminId:adminId || null, action:'ai.analysis_generate', result:'denied', entityType:'ai_module', entityId:tenantId || adminId, after:{ reason:'disabled' } });
        return { denied:'disabled', settings, usage, last };
      }
      if (last && last.inputHash === inputHash && !refresh) {
        await insertUsage(scope, tenantId, adminId, 'cache_hit', settings);
        await audit(meta, { tenantId:tenantId || null, actorType:actor.type, actorUserId:actor.userId || null,
          platformAdminId:adminId || null, action:'ai.analysis_cache_hit', entityType:'ai_module', entityId:tenantId || adminId, after:{ analysisId:last.id } });
        return { cached:true, settings, usage, last };
      }
      if (usage.requestsToday >= settings.dailyQuota || usage.requestsMonth >= settings.monthlyQuota) {
        await insertUsage(scope, tenantId, adminId, 'quota_denied', settings);
        await audit(meta, { tenantId:tenantId || null, actorType:actor.type, actorUserId:actor.userId || null,
          platformAdminId:adminId || null, action:'ai.analysis_generate', result:'denied', entityType:'ai_module', entityId:tenantId || adminId,
          after:{ reason:'quota', requestsToday:usage.requestsToday, dailyQuota:settings.dailyQuota, requestsMonth:usage.requestsMonth, monthlyQuota:settings.monthlyQuota } });
        return { denied:'quota', settings, usage, last };
      }
      await insertUsage(scope, tenantId, adminId, 'request', settings);
      return { settings, usage, last };
    });
    if (prepared.denied === 'disabled') throw new HttpError(403, 'ai_disabled', 'ماژول تحلیل هوشمند برای این حساب فعال نیست');
    if (prepared.denied === 'quota') throw new HttpError(429, 'ai_quota_exceeded', 'سهمیه تحلیل هوشمند این دوره تمام شده است');
    if (prepared.cached) return { metrics, settings:prepared.settings, usage:prepared.usage, analysis:prepared.last, cached:true, serviceAvailable:Boolean(aiBinding?.run) };

    const messages = promptFor(scope, metrics);
    const promptChars = messages.reduce((s,x)=>s+x.content.length,0);
    let parsed = null, usageInfo = { inputTokens:null, outputTokens:null, usageNeuronsMilli:0 }, errorCode = null;
    if (aiBinding?.run) {
      try {
        let timer;
        const result = await Promise.race([
          aiBinding.run(prepared.settings.modelId || AI_MODEL_ID, { messages, max_tokens:700, temperature:0.2, chat_template_kwargs:{ enable_thinking:false } }),
          new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('ai_timeout')), 25000); })
        ]).finally(() => clearTimeout(timer));
        const text = extractModelText(result);
        parsed = parseAiOutput(text);
        if (!parsed) throw new Error('ai_empty_output');
        usageInfo = usageFromResult(result, promptChars, text.length);
      } catch (err) {
        errorCode = String(err?.message || 'ai_unavailable').slice(0, 80);
        parsed = null;
      }
    } else errorCode = 'ai_binding_unavailable';

    const source = parsed ? 'ai' : 'internal';
    const analysisBody = parsed || (scope === 'customer' ? internalCustomerAnalysis(metrics) : internalAdminAnalysis(metrics));
    const analysis = await withLock(async () => {
      const id = uuid(); const now = nowFn();
      await db.run(`INSERT INTO ai_analyses(id,scope,tenant_id,platform_admin_id,input_hash,metrics_json,summary_text,recommendations_json,source,provider_code,model_id,usage_neurons_milli,input_tokens,output_tokens,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [id, scope, tenantId || null, adminId || null, inputHash, stable(metrics),
        analysisBody.summary, stable(analysisBody.recommendations), source, prepared.settings.providerCode,
        prepared.settings.modelId, usageInfo.usageNeuronsMilli, usageInfo.inputTokens, usageInfo.outputTokens, now]);
      await insertUsage(scope, tenantId, adminId, source === 'ai' ? 'success' : 'fallback', prepared.settings,
        { ...usageInfo, errorCode });
      if (errorCode && aiBinding?.run) await insertUsage(scope, tenantId, adminId, 'failure', prepared.settings, { errorCode });
      await audit(meta, { tenantId:tenantId || null, actorType:actor.type, actorUserId:actor.userId || null,
        platformAdminId:adminId || null, action:'ai.analysis_generate', result:source === 'ai' ? 'success' : 'failure',
        entityType:'ai_module', entityId:tenantId || adminId,
        after:{ analysisId:id, source, providerCode:prepared.settings.providerCode, modelId:prepared.settings.modelId,
          usageNeurons:usageInfo.usageNeuronsMilli/1000, errorCode } });
      return latestAnalysis(scope, tenantId, adminId);
    });
    return { metrics, settings:prepared.settings, usage:await usageSummary(scope, tenantId, adminId), analysis,
      cached:false, serviceAvailable:Boolean(aiBinding?.run) && source === 'ai', fallback:source === 'internal', errorCode };
  }

  async function tenantUsageRows() {
    const now = nowFn(); const { dayStart, monthStart } = periodStarts(now);
    const rows = await db.all(`SELECT t.id,t.business_name,t.owner_full_name,t.status,t.subscription_status,t.access_until,
      COALESCE(s.enabled,1) ai_enabled,COALESCE(s.plan_code,'included-free') plan_code,
      COALESCE(s.provider_code,?) provider_code,COALESCE(s.model_id,?) model_id,
      COALESCE(s.daily_quota,20) daily_quota,COALESCE(s.monthly_quota,200) monthly_quota,
      SUM(CASE WHEN u.event_type='request' AND u.created_at>=? THEN 1 ELSE 0 END) requests_today,
      SUM(CASE WHEN u.event_type='request' AND u.created_at>=? THEN 1 ELSE 0 END) requests_month,
      SUM(CASE WHEN u.event_type='request' THEN 1 ELSE 0 END) requests_total,
      SUM(CASE WHEN u.event_type='success' THEN 1 ELSE 0 END) success_total,
      SUM(CASE WHEN u.event_type='failure' THEN 1 ELSE 0 END) failure_total,
      SUM(CASE WHEN u.event_type='fallback' THEN 1 ELSE 0 END) fallback_total,
      SUM(CASE WHEN u.event_type IN ('success','fallback') AND u.created_at>=? THEN u.usage_neurons_milli ELSE 0 END) neurons_month_milli,
      SUM(CASE WHEN u.event_type IN ('success','fallback') THEN u.usage_neurons_milli ELSE 0 END) neurons_total_milli,
      MAX(CASE WHEN u.event_type='request' THEN u.created_at END) last_request_at
      FROM tenants t LEFT JOIN tenant_ai_settings s ON s.tenant_id=t.id
      LEFT JOIN ai_usage_events u ON u.scope='customer' AND u.tenant_id=t.id
      GROUP BY t.id ORDER BY requests_today DESC,requests_month DESC,t.created_at DESC`,
      [AI_PROVIDER_CODE, AI_MODEL_ID, dayStart, monthStart, monthStart]);
    return rows.map(r => {
      const dailyQuota = n(r.daily_quota), monthlyQuota = n(r.monthly_quota);
      const requestsToday = n(r.requests_today), requestsMonth = n(r.requests_month);
      const highUse = (dailyQuota > 0 && requestsToday >= Math.min(dailyQuota, Math.max(5, Math.ceil(dailyQuota * 0.8))))
        || (monthlyQuota > 0 && requestsMonth >= Math.ceil(monthlyQuota * 0.8));
      return { tenantId:r.id, businessName:r.business_name, ownerName:r.owner_full_name, status:r.status,
        subscriptionStatus:r.subscription_status, accessUntil:r.access_until, enabled:r.ai_enabled === 1,
        planCode:r.plan_code, providerCode:r.provider_code, modelId:r.model_id, dailyQuota, monthlyQuota,
        requestsToday, requestsMonth, requestsTotal:n(r.requests_total), successTotal:n(r.success_total),
        failureTotal:n(r.failure_total), fallbackTotal:n(r.fallback_total),
        usageNeuronsMonth:n(r.neurons_month_milli)/1000, usageNeuronsTotal:n(r.neurons_total_milli)/1000,
        lastRequestAt:r.last_request_at || null, highUse };
    });
  }

  async function handleCustomer(req, url, meta) {
    if (url.pathname === '/api/ai/overview' && req.method === 'GET') {
      const { session, tenant } = await requireCustomer(req, meta);
      return withLock(async () => {
        const settings = publicSettings(await ensureSettings(tenant.id));
        await audit(meta, { tenantId:tenant.id, actorType:session.user_kind, actorUserId:session.user_id,
          action:'ai.overview_view', entityType:'ai_module', entityId:tenant.id, after:{ enabled:settings.enabled } });
        return json({ ok:true, metrics:await customerMetrics(tenant.id), settings,
          usage:await usageSummary('customer', tenant.id, null),
          analysis:await latestAnalysis('customer', tenant.id, null), serviceAvailable:Boolean(aiBinding?.run) });
      });
    }
    if (url.pathname === '/api/ai/analysis' && req.method === 'POST') {
      const { session, tenant } = await requireCustomer(req, meta, true);
      const body = await readJson(req); requireObject(body, ['refresh']);
      const result = await generate({ scope:'customer', tenantId:tenant.id, adminId:null,
        actor:{ type:session.user_kind, userId:session.user_id }, meta, refresh:body.refresh === true });
      return json({ ok:true, ...result, message:result.cached ? 'تحلیل ذخیره‌شده نمایش داده شد و سهمیه تازه مصرف نشد'
        : result.fallback ? 'سرویس هوش مصنوعی در دسترس نبود و تحلیل داخلی قطعی نمایش داده شد' : 'تحلیل هوشمند آماده شد' });
    }
    return null;
  }

  async function handleAdmin(req, url, meta, admin) {
    const adminId = admin.platform_admin_id;
    if (url.pathname === '/api/admin/ai/overview' && req.method === 'GET') {
      return withLock(async () => {
        await audit(meta, { actorType:'platform_admin', platformAdminId:adminId, action:'ai.admin_overview_view', entityType:'ai_module' });
        return json({ ok:true, metrics:await adminMetrics(),
          settings:{ enabled:true, planCode:'included-free', providerCode:AI_PROVIDER_CODE, modelId:AI_MODEL_ID, dailyQuota:ADMIN_DAILY_QUOTA, monthlyQuota:ADMIN_MONTHLY_QUOTA },
          usage:await usageSummary('admin', null, adminId), analysis:await latestAnalysis('admin', null, adminId),
          serviceAvailable:Boolean(aiBinding?.run) });
      });
    }
    if (url.pathname === '/api/admin/ai/analysis' && req.method === 'POST') {
      const body = await readJson(req); requireObject(body, ['refresh']);
      const result = await generate({ scope:'admin', tenantId:null, adminId,
        actor:{ type:'platform_admin', userId:null }, meta, refresh:body.refresh === true });
      return json({ ok:true, ...result, message:result.cached ? 'تحلیل ذخیره‌شده نمایش داده شد و سهمیه تازه مصرف نشد'
        : result.fallback ? 'سرویس هوش مصنوعی در دسترس نبود و تحلیل داخلی قطعی نمایش داده شد' : 'تحلیل هوشمند آماده شد' });
    }
    if (url.pathname === '/api/admin/ai/usage' && req.method === 'GET') {
      const filter = url.searchParams.get('filter') || 'all';
      const sort = url.searchParams.get('sort') || 'usage';
      if (!['all','high','enabled','disabled'].includes(filter)) throw new HttpError(400, 'validation', 'فیلتر مصرف هوش مصنوعی معتبر نیست');
      if (!['usage','last','failures'].includes(sort)) throw new HttpError(400, 'validation', 'مرتب‌سازی مصرف هوش مصنوعی معتبر نیست');
      return withLock(async () => {
        await audit(meta, { actorType:'platform_admin', platformAdminId:adminId, action:'ai.usage_view', entityType:'ai_module', after:{ filter, sort } });
        let items = await tenantUsageRows();
        if (filter === 'high') items = items.filter(x=>x.highUse);
        if (filter === 'enabled') items = items.filter(x=>x.enabled);
        if (filter === 'disabled') items = items.filter(x=>!x.enabled);
        if (sort === 'last') items.sort((a,b)=>(b.lastRequestAt||0)-(a.lastRequestAt||0));
        if (sort === 'failures') items.sort((a,b)=>b.failureTotal-a.failureTotal);
        return json({ ok:true, items });
      });
    }
    const settingsMatch = url.pathname.match(/^\/api\/admin\/tenants\/([^/]+)\/ai-settings$/);
    if (settingsMatch && req.method === 'PUT') {
      const tenantId = decodeURIComponent(settingsMatch[1]);
      const body = await readJson(req); requireObject(body, ['enabled','dailyQuota','monthlyQuota','planCode','providerCode','modelId']);
      if (typeof body.enabled !== 'boolean') throw new HttpError(400, 'validation', 'وضعیت فعال بودن ماژول هوش مصنوعی معتبر نیست');
      const dailyQuota = Number(body.dailyQuota), monthlyQuota = Number(body.monthlyQuota);
      if (!Number.isInteger(dailyQuota) || dailyQuota < 0 || dailyQuota > 1000 || !Number.isInteger(monthlyQuota) || monthlyQuota < 0 || monthlyQuota > 10000 || monthlyQuota < dailyQuota)
        throw new HttpError(400, 'validation', 'سهمیه هوش مصنوعی معتبر نیست');
      const planCode = body.planCode || 'included-free';
      const providerCode = body.providerCode || AI_PROVIDER_CODE;
      const modelId = body.modelId || AI_MODEL_ID;
      if (!['included-free','custom-quota'].includes(planCode) || providerCode !== AI_PROVIDER_CODE || modelId !== AI_MODEL_ID)
        throw new HttpError(400, 'validation', 'برنامه یا ارائه‌دهنده هوش مصنوعی در این مرحله پشتیبانی نمی‌شود');
      return withLock(async () => {
        const tenant = await db.first('SELECT id FROM tenants WHERE id=?', [tenantId]);
        if (!tenant) throw new HttpError(404, 'not_found', 'کسب‌وکار پیدا نشد');
        const before = publicSettings(await ensureSettings(tenantId));
        const after = { enabled:body.enabled, planCode, providerCode, modelId, dailyQuota, monthlyQuota };
        const auditStmt = await auditStatement(meta, { tenantId, actorType:'platform_admin', platformAdminId:adminId,
          action:'ai.settings_update', entityType:'ai_module', entityId:tenantId, before, after });
        await db.batch([
          { sql:`UPDATE tenant_ai_settings SET enabled=?,plan_code=?,provider_code=?,model_id=?,daily_quota=?,monthly_quota=?,updated_by_admin_id=?,updated_at=?,version=version+1 WHERE tenant_id=?`,
            params:[body.enabled ? 1 : 0, planCode, providerCode, modelId, dailyQuota, monthlyQuota, adminId, nowFn(), tenantId] },
          auditStmt
        ]);
        return json({ ok:true, settings:publicSettings(await ensureSettings(tenantId)),
          message:body.enabled ? 'ماژول تحلیل هوشمند این حساب فعال شد' : 'ماژول تحلیل هوشمند این حساب غیرفعال شد' });
      });
    }
    return null;
  }

  async function tenantSummary(tenantId) {
    const settings = publicSettings(await ensureSettings(tenantId));
    const usage = (await tenantUsageRows()).find(x=>x.tenantId===tenantId) || null;
    return { settings, usage };
  }

  async function overviewSummary() {
    const rows = await tenantUsageRows();
    const { dayStart, monthStart } = periodStarts(nowFn());
    const row = await db.first(`SELECT
      SUM(CASE WHEN event_type='request' AND created_at>=? THEN 1 ELSE 0 END) requests_today,
      SUM(CASE WHEN event_type='request' AND created_at>=? THEN 1 ELSE 0 END) requests_month,
      SUM(CASE WHEN event_type='failure' AND created_at>=? THEN 1 ELSE 0 END) failures_today
      FROM ai_usage_events WHERE scope='customer'`, [dayStart, monthStart, dayStart]);
    return { enabledTenants:rows.filter(x=>x.enabled).length, disabledTenants:rows.filter(x=>!x.enabled).length,
      highUseTenants:rows.filter(x=>x.highUse).length, requestsToday:n(row?.requests_today),
      requestsMonth:n(row?.requests_month), failuresToday:n(row?.failures_today), serviceAvailable:Boolean(aiBinding?.run), modelId:AI_MODEL_ID };
  }

  return { handleCustomer, handleAdmin, tenantSummary, overviewSummary, customerMetrics, adminMetrics };
}
