// Stage 5 sales domain: customers, formal sales invoices and proformas,
// sales returns, receipts, cheques, reminders, strong business settings
// (invoice profile + logo) and prepared delivery records.
//
// Data-flow contract (same as purchases, mirrored for the sales side):
// - tenant identity always comes from the server session, never the body;
// - customer balance is always SUM(customer_ledger_entries), never a
//   stored copy; positive means the customer owes the business;
// - stock_movements is the source of truth for stock; a sale above the
//   available stock in the chosen warehouse is rejected in Persian and
//   never creates negative stock;
// - finalized documents are immutable; corrections use returns, reversals
//   and corrective cancellations with audit history, never silent edits;
// - the formal invoice header/profile is snapshotted at finalization, so
//   later settings changes never rewrite an issued invoice;
// - the invoice is a formal *business* invoice modelled on Iranian
//   accounting/warehouse software (Holoo, Sepidar and similar): logo and
//   business identity, seller and buyer identity, sequential number,
//   Jalali dates, item table, totals, total in words, payment terms and
//   Sheba, signature/seal area. It is NOT an official tax e-invoice and
//   is NOT connected to سامانه مودیان; that is stated on the document.
// - delivery records are prepared/queued only in Stage 5; no live
//   Telegram/Rubika sending is faked. Live sending and the scheduled
//   daily report are Stage 7 work.
import { normalizeName } from './inventory.js';
import { lineTotalToman, documentTotals } from './purchases.js';
import { faDigits, groupFa, jalaliText, jalaliShort, jalaliYearKey, amountInWordsToman, normalizeSheba, isValidSheba } from './format.js';
import { DEFAULT_RUBIKA_API_BASE, maskToken, validateRubikaApiBase, testBotConnection, sendBotMessage } from './messengers.js';

export const MAX_LOGO_BYTES = 204800;

export function createSales(deps) {
  const { db, HttpError, requireCustomer, withLock, auditStatement, readJson, readJsonLarge,
    requireObject, cleanText, normalizeDigits, uuid, nowFn, json,
    cipher = { encrypt: async v => v, decrypt: async v => v },
    fetchFn = (...a) => globalThis.fetch(...a) } = deps;
  const qtyText = milli => faDigits(String(milli / 1000).replace(/\.?0+$/, '') || '0');
  const err = (status, code, message) => { throw new HttpError(status, code, message); };

  function parseQty(value, label = 'مقدار') {
    const text = normalizeDigits(value).trim();
    if (!/^\d+(\.\d{1,3})?$/.test(text)) err(400, 'validation', `${label} معتبر نیست و حداکثر سه رقم اعشار دارد`);
    const [whole, frac = ''] = text.split('.');
    const milli = Number(whole) * 1000 + Number((frac + '000').slice(0, 3));
    if (!Number.isSafeInteger(milli) || milli <= 0 || milli > 1000000000) err(400, 'validation', `${label} معتبر نیست`);
    return milli;
  }
  function parseMoney(value, label, { required = false, allowZero = true } = {}) {
    if (value === undefined || value === null || value === '') {
      if (required) err(400, 'validation', `${label} لازم است`);
      return allowZero ? 0 : null;
    }
    // Amounts arrive as raw numbers, but entry fields show Persian digits
    // and thousands separators (٬) — strip them before validating.
    const text = String(value).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim().replace(/[,٬\s]/g, '');
    if (!/^\d+$/.test(text) || Number(text) > 1000000000000 || (!allowZero && Number(text) === 0)) {
      err(400, 'validation', `${label} باید مبلغ تومان کامل و ${allowZero ? 'نامنفی' : 'بزرگ‌تر از صفر'} باشد`);
    }
    return Number(text);
  }
  function parseSignedMoney(value, label) {
    if (value === undefined || value === null || value === '') return 0;
    const text = String(value).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).trim().replace(/[,٬\s]/g, '');
    if (!/^-?\d+$/.test(text) || Math.abs(Number(text)) > 1000000000000) err(400, 'validation', `${label} معتبر نیست`);
    return Number(text);
  }
  function parseTaxBps(body) {
    if (body.taxBps !== undefined && body.taxBps !== null && body.taxBps !== '') {
      const n = Number(normalizeDigits(body.taxBps));
      if (!Number.isInteger(n) || n < 0 || n > 10000) err(400, 'validation', 'نرخ مالیات معتبر نیست');
      return n;
    }
    if (body.taxPercent === undefined || body.taxPercent === null || body.taxPercent === '') return 0;
    const text = normalizeDigits(body.taxPercent).trim();
    if (!/^\d+(\.\d{1,2})?$/.test(text)) err(400, 'validation', 'درصد مالیات معتبر نیست');
    const [w, f = ''] = text.split('.');
    const bps = Number(w) * 100 + Number((f + '00').slice(0, 2));
    if (bps > 10000) err(400, 'validation', 'درصد مالیات نمی‌تواند بیش از صد باشد');
    return bps;
  }
  function parseDate(value, label, required = true) {
    if ((value === undefined || value === null || value === '') && !required) return null;
    const text = normalizeDigits(value).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(`${text}T00:00:00Z`))) err(400, 'validation', `${label} معتبر نیست`);
    return text;
  }
  function today() { return new Date(nowFn()).toISOString().slice(0, 10); }
  function optionalText(value, max, label) {
    if (value === undefined || value === null || String(value).trim() === '') return null;
    return cleanText(value, 1, max, label);
  }
  function clientRequestId(body) {
    if (body.clientRequestId === undefined || body.clientRequestId === null || body.clientRequestId === '') return null;
    return cleanText(body.clientRequestId, 8, 100, 'شناسه درخواست');
  }
  async function context(req, meta, csrf = false) {
    const { session, tenant } = await requireCustomer(req, meta, csrf);
    if (session.user_kind !== 'owner') err(403, 'owner_only', 'فقط مالک کسب‌وکار به فروش و مشتری دسترسی دارد');
    const onboarding = await db.first('SELECT * FROM tenant_onboarding WHERE tenant_id=?', [tenant.id]);
    if (!onboarding) err(409, 'setup_required', 'اول راه‌اندازی نوع کسب‌وکار را کامل کنید');
    return { session, tenant };
  }
  async function audit(meta, ctx, action, entityType, entityId, before, after, reason) {
    return auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
      action, entityType, entityId, before, after, reason });
  }

  // ---- business settings / invoice profile ----
  async function readSettingsRow(tenantId) {
    let row = await db.first('SELECT * FROM tenant_settings WHERE tenant_id=?', [tenantId]);
    if (!row) {
      const now = nowFn();
      await db.run('INSERT OR IGNORE INTO tenant_settings(tenant_id,created_at,updated_at) VALUES (?,?,?)', [tenantId, now, now]);
      row = await db.first('SELECT * FROM tenant_settings WHERE tenant_id=?', [tenantId]);
    }
    return row;
  }
  function settingsJson(row) {
    try { return JSON.parse(row.settings_json || '{}'); } catch { return {}; }
  }

  function tehranNowParts(ms = nowFn()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tehran',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(new Date(ms));
    const pick = t => (parts.find(p => p.type === t) || {}).value || '00';
    const year = pick('year');
    const month = pick('month');
    const day = pick('day');
    const rawHour = Number(pick('hour'));
    const hour = rawHour === 24 ? 0 : rawHour;
    const minute = Number(pick('minute'));
    return {
      dateIso: `${year}-${month}-${day}`,
      hour,
      minute,
      hhmm: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      minutesOfDay: hour * 60 + minute
    };
  }

  function addDaysIso(isoDate, days) {
    const ms = Date.parse(isoDate + 'T00:00:00Z');
    return new Date(ms + days * 86400000).toISOString().slice(0, 10);
  }

  function parseHhmmMinutes(hhmm) {
    const m = String(hhmm || '08:00').trim().match(/^([01]\d|2[0-3]):([0-5]\d)$/);
    if (!m) return 8 * 60;
    return Number(m[1]) * 60 + Number(m[2]);
  }

  const fmtTomanFa = v => `${faDigits(groupFa(Math.max(0, Math.round(Number(v) || 0))))} تومان`;

  async function buildDailyReport(tenant, dateIso = tehranNowParts().dateIso) {
    const { profile } = await getSettings(tenant);
    const soonDate = addDaysIso(dateIso, 3);
    const [salesRow, receiptsRow, lowStockRows, chequeRows, openInvRows, sentTodayRows] = await Promise.all([
      db.first(`SELECT COUNT(*) cnt,
        COALESCE(SUM(total_toman), 0) total_toman,
        COALESCE(SUM(CASE WHEN payment_method IN ('instant_cash','instant_card','instant_transfer') THEN total_toman ELSE 0 END), 0) instant_toman,
        COALESCE(SUM(CASE WHEN payment_method NOT IN ('instant_cash','instant_card','instant_transfer') OR payment_method IS NULL THEN total_toman ELSE 0 END), 0) credit_toman
        FROM sales_invoices WHERE tenant_id=? AND status='finalized' AND invoice_date=?`, [tenant.id, dateIso]),
      db.first(`SELECT COUNT(*) cnt, COALESCE(SUM(amount_toman), 0) total_toman
        FROM customer_receipts WHERE tenant_id=? AND status='posted' AND kind!='reversal' AND receipt_date=?`, [tenant.id, dateIso]),
      db.all(`SELECT p.id, p.name, p.low_stock_threshold_milli, u.name unit_name,
        COALESCE(SUM(sb.qty_milli), 0) qty_milli
        FROM products p
        JOIN units u ON u.tenant_id=p.tenant_id AND u.id=p.unit_id
        LEFT JOIN stock_balances sb ON sb.tenant_id=p.tenant_id AND sb.product_id=p.id
        WHERE p.tenant_id=? AND p.status='active' AND p.low_stock_threshold_milli > 0
        GROUP BY p.id, p.name, p.low_stock_threshold_milli, u.name
        HAVING COALESCE(SUM(sb.qty_milli), 0) <= p.low_stock_threshold_milli
        ORDER BY qty_milli ASC, p.name ASC`, [tenant.id]),
      db.all(`SELECT c.id, c.customer_id, cu.name customer_name, c.cheque_number cheque_number, c.bank_name bank_name, c.due_date, c.amount_toman
        FROM cheques c
        JOIN customers cu ON cu.tenant_id=c.tenant_id AND cu.id=c.customer_id
        WHERE c.tenant_id=? AND c.status='pending' AND c.due_date <= ?
        ORDER BY c.due_date ASC`, [tenant.id, soonDate]),
      db.all(`SELECT i.id, i.document_year, i.document_number, i.due_date, i.total_toman, cu.name customer_name,
        COALESCE((SELECT SUM(a.amount_toman) FROM receipt_allocations a WHERE a.tenant_id=i.tenant_id AND a.invoice_id=i.id), 0) allocated_toman
        FROM sales_invoices i
        JOIN customers cu ON cu.tenant_id=i.tenant_id AND cu.id=i.customer_id
        WHERE i.tenant_id=? AND i.status='finalized'
        ORDER BY i.due_date ASC`, [tenant.id]),
      db.all(`SELECT channel, status, created_at FROM delivery_queue
        WHERE tenant_id=? AND kind='daily_report' AND reference_type='daily_report' AND reference_id=?
        ORDER BY created_at DESC`, [tenant.id, dateIso])
    ]);

    const openInvoices = openInvRows
      .map(r => {
        const openToman = Math.max(0, Number(r.total_toman || 0) - Number(r.allocated_toman || 0));
        const displayNumber = r.document_number ? `${faDigits(r.document_year || '')}-${faDigits(r.document_number)}` : r.id.slice(0, 8);
        return {
          id: r.id,
          displayNumber,
          customerName: r.customer_name,
          dueDate: r.due_date || null,
          jalaliDueDate: r.due_date ? jalaliShort(r.due_date) : null,
          openToman
        };
      })
      .filter(x => x.openToman > 0);

    const totalOpenReceivablesToman = openInvoices.reduce((s, x) => s + x.openToman, 0);
    const overdueInvoices = openInvoices.filter(x => x.dueDate && x.dueDate < dateIso);
    const dueSoonInvoices = openInvoices.filter(x => x.dueDate && x.dueDate >= dateIso && x.dueDate <= soonDate);

    const cheques = chequeRows.map(c => ({
      id: c.id,
      customerId: c.customer_id,
      customerName: c.customer_name,
      chequeNumber: c.cheque_number || '',
      bankName: c.bank_name || '',
      dueDate: c.due_date,
      jalaliDueDate: jalaliShort(c.due_date),
      amountToman: Number(c.amount_toman || 0),
      kind: c.due_date < dateIso ? 'overdue' : (c.due_date === dateIso ? 'due_today' : 'due_soon')
    }));

    const lowStock = lowStockRows.map(p => ({
      id: p.id,
      name: p.name,
      unitName: p.unit_name,
      qtyMilli: Number(p.qty_milli || 0),
      thresholdMilli: Number(p.low_stock_threshold_milli || 0)
    }));

    const summary = {
      dateIso,
      jalaliDate: jalaliText(dateIso),
      brandName: profile.brandName || profile.displayName || tenant.business_name,
      dailyReportEnabled: profile.dailyReportEnabled,
      dailyReportTime: profile.dailyReportTime || '08:00',
      salesCount: Number(salesRow?.cnt || 0),
      salesTotalToman: Number(salesRow?.total_toman || 0),
      instantSalesToman: Number(salesRow?.instant_toman || 0),
      creditSalesToman: Number(salesRow?.credit_toman || 0),
      receiptsCount: Number(receiptsRow?.cnt || 0),
      receiptsTotalToman: Number(receiptsRow?.total_toman || 0),
      openInvoicesCount: openInvoices.length,
      totalOpenReceivablesToman,
      overdueInvoicesCount: overdueInvoices.length,
      dueSoonInvoicesCount: dueSoonInvoices.length,
      chequesAlertCount: cheques.length,
      lowStockCount: lowStock.length,
      sentTodayChannels: [...new Set(sentTodayRows.filter(x => x.status === 'sent').map(x => x.channel))]
    };

    const lines = [
      `📊 گزارش روزانه ${summary.brandName}`,
      `📅 ${summary.jalaliDate}`,
      '────────────────',
      `💰 فروش امروز: ${faDigits(summary.salesCount)} فاکتور | ${fmtTomanFa(summary.salesTotalToman)}`,
      `• تسویه آنی: ${fmtTomanFa(summary.instantSalesToman)} | اعتباری/چکی: ${fmtTomanFa(summary.creditSalesToman)}`,
      `📥 دریافتی امروز: ${faDigits(summary.receiptsCount)} مورد | ${fmtTomanFa(summary.receiptsTotalToman)}`,
      `🧾 مطالبات باز کل: ${fmtTomanFa(summary.totalOpenReceivablesToman)} (${faDigits(summary.openInvoicesCount)} فاکتور)`
    ];

    if (cheques.length) {
      lines.push('', `🏦 هشدار سررسید چک‌ها (${faDigits(cheques.length)} فقره):`);
      cheques.slice(0, 6).forEach(c => {
        const tag = c.kind === 'overdue' ? 'سررسیدگذشته' : (c.kind === 'due_today' ? 'سررسید امروز' : 'نزدیک سررسید');
        lines.push(`• [${tag}] ${c.customerName} — چک ${faDigits(c.chequeNumber)}${c.bankName ? ' (' + c.bankName + ')' : ''} | ${fmtTomanFa(c.amountToman)} | ${c.jalaliDueDate}`);
      });
      if (cheques.length > 6) lines.push(`… و ${faDigits(cheques.length - 6)} چک دیگر`);
    } else {
      lines.push('', '🏦 چک در سررسید (تا ۳ روز آینده): ندارد ✅');
    }

    const alertInvoices = [...overdueInvoices, ...dueSoonInvoices];
    if (alertInvoices.length) {
      lines.push('', `⏰ فاکتورهای سررسیدگذشته و نزدیک سررسید (${faDigits(alertInvoices.length)} فقره):`);
      alertInvoices.slice(0, 6).forEach(inv => {
        const tag = inv.dueDate < dateIso ? 'معوق' : 'نزدیک سررسید';
        lines.push(`• [${tag}] ${inv.customerName} — فاکتور ${inv.displayNumber} | مانده ${fmtTomanFa(inv.openToman)} | سررسید ${inv.jalaliDueDate}`);
      });
      if (alertInvoices.length > 6) lines.push(`… و ${faDigits(alertInvoices.length - 6)} فاکتور دیگر`);
    } else {
      lines.push('', '⏰ فاکتور سررسیدگذشته یا نزدیک سررسید: ندارد ✅');
    }

    if (lowStock.length) {
      lines.push('', `📦 هشدار کم‌موجودی انبار (${faDigits(lowStock.length)} کالا):`);
      lowStock.slice(0, 8).forEach(p => {
        lines.push(`• ${p.name}: ${qtyText(p.qtyMilli)} ${p.unitName} (حد هشدار: ${qtyText(p.thresholdMilli)})`);
      });
      if (lowStock.length > 8) lines.push(`… و ${faDigits(lowStock.length - 8)} کالای کم‌موجود دیگر`);
    } else {
      lines.push('', '📦 موجودی انبار: همه کالاها بالای حد هشدار ✅');
    }

    let text = lines.join('\n');
    if (text.length > 3900) text = text.slice(0, 3890) + '\n…';

    return {
      summary,
      text,
      cheques,
      lowStock,
      overdueInvoices,
      dueSoonInvoices
    };
  }

  async function runScheduledDailyReports(event = {}) {
    const now = nowFn();
    const tehran = tehranNowParts(now);
    const tenants = await db.all(
      `SELECT * FROM tenants WHERE status='active' AND access_until > ?`,
      [now]
    );
    const results = [];
    for (const tenant of tenants) {
      const { profile } = await getSettings(tenant);
      if (!profile.dailyReportEnabled) continue;
      const targetMinutes = parseHhmmMinutes(profile.dailyReportTime || '08:00');
      if (tehran.minutesOfDay < targetMinutes) continue;

      const botRows = await db.all('SELECT * FROM tenant_messenger_bots WHERE tenant_id=?', [tenant.id]);
      if (!botRows.length) continue;

      let report = null;
      for (const botRow of botRows) {
        const channel = botRow.channel;
        const target = botRow.default_target || (channel === 'telegram' ? profile.telegramChannel : profile.rubikaChannel);
        if (!target) continue;

        const alreadySent = await db.first(
          `SELECT id FROM delivery_queue WHERE tenant_id=? AND kind='daily_report' AND channel=? AND reference_type='daily_report' AND reference_id=? AND status='sent' LIMIT 1`,
          [tenant.id, channel, tehran.dateIso]
        );
        if (alreadySent) {
          results.push({ tenantId: tenant.id, channel, status: 'skipped_already_sent' });
          continue;
        }

        if (!report) report = await buildDailyReport(tenant, tehran.dateIso);
        const id = uuid();
        const token = await cipher.decrypt(botRow.bot_token_enc);
        const sendRes = await sendBotMessage({
          channel,
          token,
          target,
          text: report.text,
          rubikaApiBase: botRow.rubika_api_base || DEFAULT_RUBIKA_API_BASE,
          fetchFn
        });
        const status = sendRes.ok ? 'sent' : 'failed';
        const errText = sendRes.ok ? null : (sendRes.error || 'ارسال خودکار گزارش روزانه ناموفق بود');

        const stmts = [{
          sql: `INSERT INTO delivery_queue(tenant_id,id,kind,channel,target,reference_type,reference_id,payload_text,status,error,version,created_by,created_at,updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,1,'system:cron',?,?)`,
          params: [tenant.id, id, 'daily_report', channel, target, 'daily_report', tehran.dateIso, report.text, status, errText, now, now]
        }];
        
        await db.batch(stmts);
        results.push({ tenantId: tenant.id, channel, status, id, error: errText });
      }
    }
    return { ok: true, dateIso: tehran.dateIso, tehranTime: tehran.hhmm, processed: results.length, results };
  }

  async function getSettings(tenant, { includeLogo = false } = {}) {
    const row = await readSettingsRow(tenant.id);
    const s = settingsJson(row);
    const profile = {
      displayName: s.displayName || tenant.business_name,
      brandName: s.brandName || tenant.business_name,
      ownerName: s.ownerName || tenant.owner_full_name,
      phone: s.phone || tenant.contact_phone_e164,
      address: s.address || null,
      postalCode: s.postalCode || null,
      province: s.province || tenant.province,
      city: s.city || tenant.city,
      economicCode: s.economicCode || null,
      nationalId: s.nationalId || null,
      taxPercent: s.taxPercent ?? null,
      paymentTerms: s.paymentTerms || null,
      bankAccount: s.bankAccount || null,
      sheba: s.sheba || null,
      telegramChannel: s.telegramChannel || null,
      rubikaChannel: s.rubikaChannel || null,
      dailyReportEnabled: Boolean(s.dailyReportEnabled),
      dailyReportTime: s.dailyReportTime || '08:00',
      hasLogo: Boolean(row.logo_base64),
      logoMimeType: row.logo_mime_type || null,
      logoByteSize: row.logo_byte_size || null,
      hasStamp: Boolean(s.stampBase64),
      stampMimeType: s.stampMimeType || null,
      stampByteSize: s.stampByteSize || null
    };
    // Address/postal code fall back to the encrypted registration values
    // only when the owner has not set a profile address yet; the tenant
    // row values are already decrypted by the caller when available.
    if (includeLogo && row.logo_base64) profile.logoDataUrl = `data:${row.logo_mime_type};base64,${row.logo_base64}`;
    if (includeLogo && s.stampBase64) profile.stampDataUrl = `data:${s.stampMimeType || 'image/png'};base64,${s.stampBase64}`;
    return { profile, row, json: s };
  }
  function sellerSnapshot(profile) {
    return {
      businessName: profile.brandName, brandName: profile.brandName, displayName: profile.displayName, ownerName: profile.ownerName,
      phone: profile.phone, address: profile.address, postalCode: profile.postalCode,
      province: profile.province, city: profile.city,
      economicCode: profile.economicCode, nationalId: profile.nationalId,
      logoMimeType: profile.logoMimeType || null, logoDataUrl: profile.logoDataUrl || null,
      stampMimeType: profile.stampMimeType || null, stampDataUrl: profile.stampDataUrl || null
    };
  }
  function buyerSnapshot(customer) {
    return { name: customer.name, phone: customer.phone, city: customer.city, address: customer.address,
      economicCode: customer.economic_code, nationalId: customer.national_id };
  }

  // ---- customers ----
  const customerSql = `SELECT c.*, COALESCE((SELECT SUM(l.signed_amount_toman) FROM customer_ledger_entries l WHERE l.tenant_id=c.tenant_id AND l.customer_id=c.id),0) balance_toman,
    (SELECT COUNT(*) FROM sales_invoices i WHERE i.tenant_id=c.tenant_id AND i.customer_id=c.id AND i.status='finalized') finalized_sales,
    (SELECT COALESCE(SUM(i.total_toman),0) FROM sales_invoices i WHERE i.tenant_id=c.tenant_id AND i.customer_id=c.id AND i.status='finalized') finalized_total
    FROM customers c`;
  function normalizeMessengerId(value, label) {
    if (value === undefined || value === null || String(value).trim() === '') return null;
    const cleaned = cleanText(String(value).trim().replace(/^@+/, ''), 2, 64, label);
    if (!/^[a-zA-Z0-9_.-]+$/.test(cleaned)) err(400, 'validation', `${label} فقط می‌تواند شامل حروف انگلیسی، عدد و خط زیر باشد`);
    return cleaned;
  }
  const mapCustomer = r => ({ id: r.id, name: r.name, phone: r.phone, city: r.city, address: r.address,
    economicCode: r.economic_code, nationalId: r.national_id,
    telegramId: r.telegram_id || null, rubikaId: r.rubika_id || null,
    isSystemDefault: Boolean(r.is_system_default),
    creditLimitToman: Number(r.credit_limit_toman || 0), notes: r.notes, status: r.status,
    balanceToman: Number(r.balance_toman || 0), finalizedSales: Number(r.finalized_sales || 0),
    finalizedTotalToman: Number(r.finalized_total || 0), version: r.version,
    createdAt: r.created_at, updatedAt: r.updated_at });
  async function getCustomer(tenantId, id, required = true) {
    const row = await db.first(`${customerSql} WHERE c.tenant_id=? AND c.id=?`, [tenantId, id]);
    if (!row && required) err(404, 'not_found', 'مشتری پیدا نشد');
    return row;
  }
  function customerInput(body) {
    return {
      name: cleanText(body.name, 2, 160, 'نام مشتری'),
      phone: optionalText(normalizeDigits(body.phone ?? ''), 30, 'تلفن'),
      city: optionalText(body.city, 80, 'شهر'), address: optionalText(body.address, 500, 'نشانی'),
      economicCode: optionalText(normalizeDigits(body.economicCode ?? ''), 30, 'کد اقتصادی'),
      nationalId: optionalText(normalizeDigits(body.nationalId ?? ''), 30, 'شناسه ملی'),
      creditLimitToman: parseMoney(body.creditLimitToman, 'سقف اعتبار مشتری'),
      telegramId: normalizeMessengerId(body.telegramId, 'آیدی تلگرام'),
      rubikaId: normalizeMessengerId(body.rubikaId, 'آیدی روبیکا'),
      notes: optionalText(body.notes, 1000, 'توضیح')
    };
  }
  function customerLedgerStatement(ctx, customerId, entryType, signedAmount, sourceType, sourceId, occurredDate, notes, now) {
    if (signedAmount === 0) return null;
    return { sql: `INSERT INTO customer_ledger_entries(tenant_id,id,customer_id,entry_type,signed_amount_toman,source_type,source_id,occurred_date,notes,actor_user_id,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`, params: [ctx.tenant.id, uuid(), customerId, entryType, signedAmount, sourceType, sourceId, occurredDate, notes || null, ctx.session.user_id, now] };
  }

  const INVOICE_PAYMENT_METHODS = ['instant_cash', 'instant_card', 'instant_transfer', 'credit', 'cheque'];
  const INSTANT_PAYMENT_MAP = { instant_cash: 'cash', instant_card: 'card', instant_transfer: 'transfer' };
  const INVOICE_PAYMENT_LABELS = {
    instant_cash: 'پرداخت و تسویه آنی در محل (نقدی)',
    instant_card: 'پرداخت و تسویه آنی در محل (کارت‌خوان)',
    instant_transfer: 'پرداخت و تسویه آنی در محل (کارت‌به‌کارت / واریز)',
    credit: 'نسیه (اعتباری)',
    cheque: 'چکی'
  };

  // ---- sales documents ----
  const invoiceSql = `SELECT i.*, c.name customer_name, w.name warehouse_name,
    COALESCE((SELECT SUM(a.amount_toman) FROM receipt_allocations a WHERE a.tenant_id=i.tenant_id AND a.invoice_id=i.id AND a.status='active'),0) allocated_toman,
    COALESCE((SELECT SUM(r.total_toman) FROM sales_returns r WHERE r.tenant_id=i.tenant_id AND r.original_invoice_id=i.id AND r.status='finalized'),0) returned_toman
    FROM sales_invoices i
    JOIN customers c ON c.tenant_id=i.tenant_id AND c.id=i.customer_id
    JOIN warehouses w ON w.tenant_id=i.tenant_id AND w.id=i.warehouse_id`;
  const mapInvoice = r => {
    const allocated = Number(r.allocated_toman || 0), returned = Number(r.returned_toman || 0);
    const open = r.status === 'finalized' ? Math.max(0, Number(r.total_toman) - allocated - returned) : 0;
    return { id: r.id, customerId: r.customer_id, customerName: r.customer_name, warehouseId: r.warehouse_id,
      warehouseName: r.warehouse_name, proformaId: r.proforma_id, status: r.status,
      documentNumber: r.document_number, documentYear: r.document_year,
      displayNumber: r.document_number ? `${faDigits(r.document_year)}-${faDigits(r.document_number)}` : 'پیش‌نویس بدون شماره',
      invoiceDate: r.invoice_date, dueDate: r.due_date,
      jalaliDate: jalaliText(r.invoice_date), jalaliDueDate: r.due_date ? jalaliText(r.due_date) : null,
      subtotalToman: Number(r.subtotal_toman), lineDiscountToman: Number(r.line_discount_toman),
      documentDiscountToman: Number(r.document_discount_toman), taxBps: Number(r.tax_bps), taxToman: Number(r.tax_toman),
      shippingToman: Number(r.shipping_toman), otherChargesToman: Number(r.other_charges_toman),
      totalToman: Number(r.total_toman), costSnapshotToman: Number(r.cost_snapshot_toman || 0),
      allocatedToman: allocated, returnedToman: returned, openToman: open,
      paymentState: r.status !== 'finalized' ? r.status : open === 0 ? 'paid' : allocated + returned > 0 ? 'partial' : 'open',
      paymentMethod: r.payment_method || 'credit',
      paymentMethodLabel: INVOICE_PAYMENT_LABELS[r.payment_method || 'credit'] || 'نسیه (اعتباری)',
      isInstantPayment: Boolean(INSTANT_PAYMENT_MAP[r.payment_method || 'credit']),
      paymentTerms: r.payment_terms, bankAccount: r.bank_account, sheba: r.sheba,
      sellerSnapshot: r.seller_snapshot_json ? JSON.parse(r.seller_snapshot_json) : null,
      buyerSnapshot: r.buyer_snapshot_json ? JSON.parse(r.buyer_snapshot_json) : null,
      hasSnapshot: Boolean(r.seller_snapshot_json), notes: r.notes, version: r.version,
      createdAt: r.created_at, updatedAt: r.updated_at, finalizedAt: r.finalized_at,
      cancelledAt: r.cancelled_at, cancelReason: r.cancel_reason };
  };
  async function getInvoice(tenantId, id, required = true) {
    const row = await db.first(`${invoiceSql} WHERE i.tenant_id=? AND i.id=?`, [tenantId, id]);
    if (!row && required) err(404, 'not_found', 'فاکتور فروش پیدا نشد');
    return row;
  }
  async function invoiceItems(tenantId, invoiceId) {
    const rows = await db.all(`SELECT it.*, COALESCE((SELECT SUM(ri.qty_milli) FROM sales_return_items ri
      JOIN sales_returns r ON r.tenant_id=ri.tenant_id AND r.id=ri.return_id AND r.status='finalized'
      WHERE ri.tenant_id=it.tenant_id AND ri.original_item_id=it.id),0) returned_qty_milli
      FROM sales_invoice_items it WHERE it.tenant_id=? AND it.invoice_id=? ORDER BY it.created_at, it.id`, [tenantId, invoiceId]);
    return rows.map(r => ({ id: r.id, productId: r.product_id, productName: r.product_name_snapshot,
      unitName: r.unit_name_snapshot, qtyMilli: Number(r.qty_milli), returnedQtyMilli: Number(r.returned_qty_milli || 0),
      remainingQtyMilli: Number(r.qty_milli) - Number(r.returned_qty_milli || 0),
      unitPriceToman: Number(r.unit_price_toman), unitCostToman: r.unit_cost_toman === null ? null : Number(r.unit_cost_toman),
      lineDiscountToman: Number(r.line_discount_toman), lineTotalToman: Number(r.line_total_toman) }));
  }
  async function validateInvoiceInput(ctx, body, { proforma = false } = {}) {
    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 200) err(400, 'validation', 'فاکتور فروش دست‌کم یک قلم کالا لازم دارد');
    const customer = await getCustomer(ctx.tenant.id, String(body.customerId || ''));
    if (customer.status !== 'active') err(409, 'invalid_state', 'مشتری بایگانی است و برای فروش تازه اول آن را فعال کنید');
    const warehouse = await db.first('SELECT * FROM warehouses WHERE tenant_id=? AND id=?', [ctx.tenant.id, String(body.warehouseId || '')]);
    if (!warehouse) err(404, 'not_found', 'انبار پیدا نشد');
    if (warehouse.status !== 'active') err(409, 'invalid_state', 'انبار فروش فعال نیست');
    const seen = new Set(); const lines = [];
    for (const raw of body.items) {
      if (!raw || typeof raw !== 'object') err(400, 'validation', 'قلم فاکتور معتبر نیست');
      const productId = String(raw.productId || '');
      if (seen.has(productId)) err(400, 'validation', 'هر کالا در یک فاکتور فقط یک ردیف دارد و مقدارها را در همان ردیف جمع کنید');
      seen.add(productId);
      const product = await db.first(`SELECT p.*, u.name unit_name FROM products p JOIN units u ON u.tenant_id=p.tenant_id AND u.id=p.unit_id
        WHERE p.tenant_id=? AND p.id=?`, [ctx.tenant.id, productId]);
      if (!product) err(404, 'not_found', 'یکی از کالاهای فاکتور پیدا نشد');
      if (product.status !== 'active') err(409, 'invalid_state', `کالای ${product.name} فعال نیست و نمی‌توان آن را فروخت`);
      const qtyMilli = raw.qtyMilli !== undefined ? Number(raw.qtyMilli) : parseQty(raw.quantity, `مقدار ${product.name}`);
      if (!Number.isInteger(qtyMilli) || qtyMilli <= 0 || qtyMilli > 1000000000) err(400, 'validation', `مقدار ${product.name} معتبر نیست`);
      const unitPriceToman = parseMoney(raw.unitPriceToman, `قیمت فروش ${product.name}`, { required: true });
      const lineDiscountToman = parseMoney(raw.lineDiscountToman, `تخفیف ردیف ${product.name}`);
      let calc;
      try { calc = lineTotalToman(qtyMilli, unitPriceToman, lineDiscountToman); }
      catch { err(400, 'validation', `تخفیف ردیف ${product.name} از مبلغ ردیف بیشتر است یا مبلغ ردیف بیش از حد بزرگ است`); }
      lines.push({ id: uuid(), productId, productName: product.name, unitName: product.unit_name, qtyMilli,
        unitPriceToman, unitCostToman: product.purchase_price_toman === null ? null : Number(product.purchase_price_toman),
        lineDiscountToman, grossToman: calc.grossToman, lineTotalToman: calc.totalToman });
    }
    let totals;
    try {
      totals = documentTotals({ lines, documentDiscountToman: parseMoney(body.documentDiscountToman, 'تخفیف کلی'),
        taxBps: parseTaxBps(body), shippingToman: parseMoney(body.shippingToman, 'هزینه حمل'),
        otherChargesToman: parseMoney(body.otherChargesToman, 'سایر هزینه‌ها') });
    } catch { err(400, 'validation', 'تخفیف کلی از جمع فاکتور بیشتر است یا مبلغ نهایی معتبر نیست'); }
    const dateField = proforma ? 'proformaDate' : 'invoiceDate';
    const dateLabel = proforma ? 'تاریخ پیش‌فاکتور' : 'تاریخ فاکتور';
    const paymentMethod = body.paymentMethod ? String(body.paymentMethod).trim() : 'credit';
    if (!INVOICE_PAYMENT_METHODS.includes(paymentMethod)) err(400, 'validation', 'روش پرداخت فاکتور معتبر نیست');
    return { customer, warehouse, lines, totals, paymentMethod,
      invoiceDate: parseDate(body[dateField] || today(), dateLabel),
      dueDate: parseDate(body.dueDate, 'تاریخ سررسید', false),
      validUntilDate: parseDate(body.validUntilDate, 'تاریخ اعتبار پیش‌فاکتور', false),
      paymentTerms: optionalText(body.paymentTerms, 500, 'شرایط پرداخت'),
      notes: optionalText(body.notes, 1000, 'توضیح') };
  }
  function invoiceHeaderParams(v) {
    return [v.customer.id, v.warehouse.id, v.invoiceDate, v.dueDate,
      v.totals.subtotalToman, v.totals.lineDiscountToman, v.totals.documentDiscountToman, v.totals.taxBps,
      v.totals.taxToman, v.totals.shippingToman, v.totals.otherChargesToman, v.totals.totalToman, v.notes];
  }
  function invoiceItemStatements(tenantId, invoiceId, lines, now) {
    return lines.map(l => ({ sql: `INSERT INTO sales_invoice_items(tenant_id,id,invoice_id,product_id,product_name_snapshot,unit_name_snapshot,qty_milli,unit_price_toman,unit_cost_toman,line_discount_toman,line_total_toman,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, params: [tenantId, l.id, invoiceId, l.productId, l.productName, l.unitName, l.qtyMilli, l.unitPriceToman, l.unitCostToman, l.lineDiscountToman, l.lineTotalToman, now] }));
  }
  async function stockStatements(ctx, { warehouseId, items, sign, movementType, sourceType, sourceId, reason, now }) {
    const stmts = []; const groupId = uuid();
    for (const item of items) {
      const balance = await db.first('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=? AND warehouse_id=?',
        [ctx.tenant.id, item.productId, warehouseId]);
      const beforeQty = Number(balance?.qty_milli || 0);
      const delta = sign * item.qtyMilli;
      const afterQty = beforeQty + delta;
      if (afterQty < 0) {
        err(409, 'insufficient_stock', `موجودی ${item.productName} در انبار انتخاب‌شده فقط ${qtyText(beforeQty)} ${item.unitName} است و فروش بیشتر ممکن نیست؛ موجودی منفی ساخته نمی‌شود`);
      }
      stmts.push({ sql: `INSERT INTO stock_balances(tenant_id,product_id,warehouse_id,qty_milli,updated_at,version) VALUES (?,?,?,?,?,1)
        ON CONFLICT(tenant_id,product_id,warehouse_id) DO UPDATE SET qty_milli=excluded.qty_milli,updated_at=excluded.updated_at,version=stock_balances.version+1`,
        params: [ctx.tenant.id, item.productId, warehouseId, afterQty, now] });
      stmts.push({ sql: `INSERT INTO stock_movements(tenant_id,id,product_id,warehouse_id,movement_type,qty_delta_milli,balance_after_milli,movement_group_id,source_type,source_id,source_item_id,unit_cost_toman,reason,actor_user_id,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, params: [ctx.tenant.id, uuid(), item.productId, warehouseId, movementType, delta, afterQty,
        groupId, sourceType, sourceId, item.id, item.unitCostToman ?? null, reason, ctx.session.user_id, now] });
    }
    return stmts;
  }
  async function nextDocumentNumber(ctx, docType, date, now) {
    const yearKey = jalaliYearKey(date);
    const row = await db.first('SELECT next_number FROM document_sequences WHERE tenant_id=? AND doc_type=? AND year_key=?',
      [ctx.tenant.id, docType, yearKey]);
    const number = Number(row?.next_number || 1);
    const stmt = { sql: `INSERT INTO document_sequences(tenant_id,doc_type,year_key,next_number,updated_at) VALUES (?,?,?,?,?)
      ON CONFLICT(tenant_id,doc_type,year_key) DO UPDATE SET next_number=excluded.next_number,updated_at=excluded.updated_at`,
      params: [ctx.tenant.id, docType, yearKey, number + 1, now] };
    return { yearKey, number, stmt };
  }

  // ---- proformas ----
  const proformaSql = `SELECT p.*, c.name customer_name, w.name warehouse_name
    FROM sales_proformas p JOIN customers c ON c.tenant_id=p.tenant_id AND c.id=p.customer_id
    JOIN warehouses w ON w.tenant_id=p.tenant_id AND w.id=p.warehouse_id`;
  const mapProforma = r => ({ id: r.id, customerId: r.customer_id, customerName: r.customer_name,
    warehouseId: r.warehouse_id, warehouseName: r.warehouse_name, status: r.status,
    documentNumber: r.document_number, documentYear: r.document_year,
    displayNumber: r.document_number ? `${faDigits(r.document_year)}-${faDigits(r.document_number)}` : 'پیش‌نویس بدون شماره',
    proformaDate: r.proforma_date, validUntilDate: r.valid_until_date,
    jalaliDate: jalaliText(r.proforma_date), jalaliValidUntil: r.valid_until_date ? jalaliText(r.valid_until_date) : null,
    subtotalToman: Number(r.subtotal_toman), lineDiscountToman: Number(r.line_discount_toman),
    documentDiscountToman: Number(r.document_discount_toman), taxBps: Number(r.tax_bps), taxToman: Number(r.tax_toman),
    shippingToman: Number(r.shipping_toman), otherChargesToman: Number(r.other_charges_toman),
    totalToman: Number(r.total_toman), paymentTerms: r.payment_terms, notes: r.notes,
    convertedInvoiceId: r.converted_invoice_id, version: r.version,
    createdAt: r.created_at, updatedAt: r.updated_at, cancelledAt: r.cancelled_at, cancelReason: r.cancel_reason });
  async function getProforma(tenantId, id, required = true) {
    const row = await db.first(`${proformaSql} WHERE p.tenant_id=? AND p.id=?`, [tenantId, id]);
    if (!row && required) err(404, 'not_found', 'پیش‌فاکتور پیدا نشد');
    return row;
  }
  async function proformaItems(tenantId, proformaId) {
    const rows = await db.all('SELECT * FROM sales_proforma_items WHERE tenant_id=? AND proforma_id=? ORDER BY created_at,id', [tenantId, proformaId]);
    return rows.map(r => ({ id: r.id, productId: r.product_id, productName: r.product_name_snapshot,
      unitName: r.unit_name_snapshot, qtyMilli: Number(r.qty_milli),
      unitPriceToman: Number(r.unit_price_toman), lineDiscountToman: Number(r.line_discount_toman),
      lineTotalToman: Number(r.line_total_toman) }));
  }

  // ---- sales returns ----
  const returnSql = `SELECT r.*, c.name customer_name, w.name warehouse_name, i.document_number original_number, i.document_year original_year
    FROM sales_returns r JOIN customers c ON c.tenant_id=r.tenant_id AND c.id=r.customer_id
    JOIN warehouses w ON w.tenant_id=r.tenant_id AND w.id=r.warehouse_id
    JOIN sales_invoices i ON i.tenant_id=r.tenant_id AND i.id=r.original_invoice_id`;
  const mapReturn = r => ({ id: r.id, customerId: r.customer_id, customerName: r.customer_name,
    warehouseId: r.warehouse_id, warehouseName: r.warehouse_name, originalInvoiceId: r.original_invoice_id,
    originalDisplayNumber: r.original_number ? `${faDigits(r.original_year)}-${faDigits(r.original_number)}` : '',
    status: r.status, documentNumber: r.document_number, documentYear: r.document_year,
    displayNumber: r.document_number ? `${faDigits(r.document_year)}-${faDigits(r.document_number)}` : 'پیش‌نویس بدون شماره',
    returnDate: r.return_date, jalaliDate: jalaliText(r.return_date), reason: r.reason,
    subtotalToman: Number(r.subtotal_toman), lineDiscountToman: Number(r.line_discount_toman),
    documentDiscountToman: Number(r.document_discount_toman), taxToman: Number(r.tax_toman),
    shippingToman: Number(r.shipping_toman), totalToman: Number(r.total_toman),
    notes: r.notes, version: r.version, createdAt: r.created_at, finalizedAt: r.finalized_at,
    cancelledAt: r.cancelled_at, cancelReason: r.cancel_reason });
  async function getReturn(tenantId, id, required = true) {
    const row = await db.first(`${returnSql} WHERE r.tenant_id=? AND r.id=?`, [tenantId, id]);
    if (!row && required) err(404, 'not_found', 'سند برگشت فروش پیدا نشد');
    return row;
  }
  async function returnItems(tenantId, returnId) {
    const rows = await db.all('SELECT * FROM sales_return_items WHERE tenant_id=? AND return_id=? ORDER BY created_at,id', [tenantId, returnId]);
    return rows.map(r => ({ id: r.id, originalItemId: r.original_item_id, productId: r.product_id,
      productName: r.product_name_snapshot, unitName: r.unit_name_snapshot, qtyMilli: Number(r.qty_milli),
      unitPriceToman: Number(r.unit_price_toman), lineDiscountToman: Number(r.line_discount_toman),
      lineTotalToman: Number(r.line_total_toman) }));
  }
  async function validateReturnInput(ctx, body, excludeReturnId = null) {
    const invoice = await getInvoice(ctx.tenant.id, String(body.originalInvoiceId || ''));
    if (invoice.status !== 'finalized') err(409, 'invalid_state', 'برگشت فروش فقط برای فاکتور فروش نهایی‌شده ثبت می‌شود');
    const warehouseId = String(body.warehouseId || invoice.warehouse_id);
    const warehouse = await db.first('SELECT * FROM warehouses WHERE tenant_id=? AND id=?', [ctx.tenant.id, warehouseId]);
    if (!warehouse) err(404, 'not_found', 'انبار پیدا نشد');
    if (warehouse.status !== 'active') err(409, 'invalid_state', 'انبار برگشت فعال نیست');
    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 200) err(400, 'validation', 'برگشت فروش دست‌کم یک قلم لازم دارد');
    const originalItems = await invoiceItems(ctx.tenant.id, invoice.id);
    const byId = new Map(originalItems.map(x => [x.id, x]));
    const seen = new Set(); const lines = [];
    for (const raw of body.items) {
      const originalItemId = String(raw?.originalItemId || '');
      if (seen.has(originalItemId)) err(400, 'validation', 'هر ردیف فاکتور اصلی در برگشت فقط یک بار می‌آید');
      seen.add(originalItemId);
      const original = byId.get(originalItemId);
      if (!original) err(404, 'not_found', 'ردیف فاکتور اصلی پیدا نشد');
      let already = original.returnedQtyMilli;
      if (excludeReturnId) {
        const own = await db.first(`SELECT COALESCE(SUM(ri.qty_milli),0) q FROM sales_return_items ri
          JOIN sales_returns r ON r.tenant_id=ri.tenant_id AND r.id=ri.return_id AND r.status='finalized'
          WHERE ri.tenant_id=? AND ri.return_id=? AND ri.original_item_id=?`, [ctx.tenant.id, excludeReturnId, originalItemId]);
        already -= Number(own.q || 0);
      }
      const qtyMilli = raw.qtyMilli !== undefined ? Number(raw.qtyMilli) : parseQty(raw.quantity, `مقدار برگشت ${original.productName}`);
      if (!Number.isInteger(qtyMilli) || qtyMilli <= 0) err(400, 'validation', `مقدار برگشت ${original.productName} معتبر نیست`);
      if (qtyMilli > original.qtyMilli - already) {
        err(409, 'return_exceeds_original', `مقدار برگشت ${original.productName} از مقدار باقی‌مانده فاکتور اصلی بیشتر است و حداکثر ${qtyText(original.qtyMilli - already)} ${original.unitName} قابل برگشت است`);
      }
      const gross = lineTotalToman(qtyMilli, original.unitPriceToman, 0).grossToman;
      const lineDiscountToman = original.qtyMilli === qtyMilli && already === 0
        ? original.lineDiscountToman
        : Number((BigInt(original.lineDiscountToman) * BigInt(qtyMilli) + BigInt(original.qtyMilli) / 2n) / BigInt(original.qtyMilli));
      const calc = lineTotalToman(qtyMilli, original.unitPriceToman, Math.min(lineDiscountToman, gross));
      lines.push({ id: uuid(), originalItemId, productId: original.productId, productName: original.productName,
        unitName: original.unitName, qtyMilli, unitPriceToman: original.unitPriceToman,
        lineDiscountToman: Math.min(lineDiscountToman, gross), grossToman: calc.grossToman, lineTotalToman: calc.totalToman });
    }
    const documentDiscountToman = parseMoney(body.documentDiscountToman, 'تخفیف کلی برگشت');
    const taxToman = parseMoney(body.taxToman, 'مالیات برگشت');
    const shippingToman = parseMoney(body.shippingToman, 'هزینه حمل برگشت');
    const subtotalToman = lines.reduce((s, l) => s + l.grossToman, 0);
    const lineDiscountToman = lines.reduce((s, l) => s + l.lineDiscountToman, 0);
    const totalToman = subtotalToman - lineDiscountToman - documentDiscountToman + taxToman + shippingToman;
    if (totalToman < 0 || !Number.isSafeInteger(totalToman)) err(400, 'validation', 'مبلغ نهایی برگشت معتبر نیست');
    const prior = await db.first(`SELECT COALESCE(SUM(total_toman),0) total FROM sales_returns
      WHERE tenant_id=? AND original_invoice_id=? AND status='finalized' AND id<>?`,
      [ctx.tenant.id, invoice.id, excludeReturnId || '']);
    if (Number(prior.total) + totalToman > Number(invoice.total_toman)) {
      err(409, 'return_exceeds_original', 'جمع مبلغ برگشت‌ها نمی‌تواند از مبلغ فاکتور فروش اصلی بیشتر شود');
    }
    return { invoice, warehouse, lines, totals: { subtotalToman, lineDiscountToman, documentDiscountToman, taxToman, shippingToman, totalToman },
      returnDate: parseDate(body.returnDate || today(), 'تاریخ برگشت'),
      reason: cleanText(body.reason, 2, 500, 'دلیل برگشت'), notes: optionalText(body.notes, 1000, 'توضیح') };
  }
  function returnItemStatements(tenantId, returnId, lines, now) {
    return lines.map(l => ({ sql: `INSERT INTO sales_return_items(tenant_id,id,return_id,original_item_id,product_id,product_name_snapshot,unit_name_snapshot,qty_milli,unit_price_toman,line_discount_toman,line_total_toman,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, params: [tenantId, l.id, returnId, l.originalItemId, l.productId, l.productName, l.unitName, l.qtyMilli, l.unitPriceToman, l.lineDiscountToman, l.lineTotalToman, now] }));
  }

  // ---- receipts and cheques ----
  const receiptSql = `SELECT p.*, c.name customer_name,
    COALESCE((SELECT SUM(a.amount_toman) FROM receipt_allocations a WHERE a.tenant_id=p.tenant_id AND a.receipt_id=p.id AND a.status='active'),0) allocated_toman
    FROM customer_receipts p JOIN customers c ON c.tenant_id=p.tenant_id AND c.id=p.customer_id`;
  const mapReceipt = r => ({ id: r.id, customerId: r.customer_id, customerName: r.customer_name, kind: r.kind,
    status: r.status, amountToman: Number(r.amount_toman), method: r.method, receiptDate: r.receipt_date,
    jalaliDate: jalaliText(r.receipt_date), reference: r.reference, notes: r.notes,
    reversalOfId: r.reversal_of_id, reversalReason: r.reversal_reason, chequeId: r.cheque_id,
    allocatedToman: Number(r.allocated_toman || 0), createdAt: r.created_at, version: r.version });
  async function getReceipt(tenantId, id, required = true) {
    const row = await db.first(`${receiptSql} WHERE p.tenant_id=? AND p.id=?`, [tenantId, id]);
    if (!row && required) err(404, 'not_found', 'دریافت وجه پیدا نشد');
    return row;
  }
  const mapCheque = r => ({ id: r.id, customerId: r.customer_id, customerName: r.customer_name,
    chequeNumber: r.cheque_number, bankName: r.bank_name, dueDate: r.due_date, jalaliDueDate: jalaliText(r.due_date),
    amountToman: Number(r.amount_toman), status: r.status, receiptId: r.receipt_id, notes: r.notes,
    bounceReason: r.bounce_reason, createdAt: r.created_at, updatedAt: r.updated_at });
  async function getCheque(tenantId, id, required = true) {
    const row = await db.first(`SELECT ch.*, c.name customer_name FROM cheques ch JOIN customers c ON c.tenant_id=ch.tenant_id AND c.id=ch.customer_id WHERE ch.tenant_id=? AND ch.id=?`, [tenantId, id]);
    if (!row && required) err(404, 'not_found', 'چک پیدا نشد');
    return row;
  }
  async function allocateReceipt(ctx, receiptId, customerId, amount, allocationsInput, now) {
    let allocations = [];
    if (Array.isArray(allocationsInput) && allocationsInput.length) {
      const seen = new Set();
      for (const raw of allocationsInput) {
        const invoiceId = String(raw?.invoiceId || '');
        if (seen.has(invoiceId)) err(400, 'validation', 'هر فاکتور در تخصیص دریافت فقط یک بار می‌آید');
        seen.add(invoiceId);
        const invoice = await getInvoice(ctx.tenant.id, invoiceId);
        if (invoice.customer_id !== customerId || invoice.status !== 'finalized') err(409, 'invalid_state', 'دریافت فقط به فاکتور نهایی‌شده همان مشتری تخصیص می‌یابد');
        const allocAmount = parseMoney(raw.amountToman, 'مبلغ تخصیص', { required: true, allowZero: false });
        const open = mapInvoice(invoice).openToman;
        if (allocAmount > open) err(409, 'allocation_exceeds_open', `مبلغ تخصیص از مانده باز فاکتور ${mapInvoice(invoice).displayNumber} بیشتر است`);
        allocations.push({ invoiceId, amountToman: allocAmount });
      }
      if (allocations.reduce((s, a) => s + a.amountToman, 0) > amount) err(400, 'validation', 'جمع تخصیص‌ها از مبلغ دریافت بیشتر است');
    } else {
      const openRows = (await db.all(`${invoiceSql} WHERE i.tenant_id=? AND i.customer_id=? AND i.status='finalized'
        ORDER BY i.document_year,i.document_number,i.created_at`, [ctx.tenant.id, customerId])).map(mapInvoice).filter(x => x.openToman > 0);
      let remaining = amount;
      for (const invoice of openRows) {
        if (remaining <= 0) break;
        const allocAmount = Math.min(remaining, invoice.openToman);
        allocations.push({ invoiceId: invoice.id, amountToman: allocAmount });
        remaining -= allocAmount;
      }
    }
    return { stmts: allocations.map(a => ({ sql: `INSERT INTO receipt_allocations(tenant_id,id,receipt_id,invoice_id,amount_toman,status,created_at)
      VALUES (?,?,?,?,?,'active',?)`, params: [ctx.tenant.id, uuid(), receiptId, a.invoiceId, a.amountToman, now] })), allocations };
  }

  // ---- formal invoice (Holoo/Sepidar-style, fully Persian) ----
  function formalLines(items, taxToman) {
    // Tax is shown per line as a proportional share of the document tax,
    // with the rounding remainder on the last line so the column sums
    // exactly to the document tax.
    const base = items.reduce((s, x) => s + x.lineTotalToman, 0);
    let assigned = 0;
    return items.map((x, i) => {
      let lineTax = 0;
      if (taxToman > 0 && base > 0) {
        lineTax = i === items.length - 1 ? taxToman - assigned
          : Math.floor((taxToman * x.lineTotalToman) / base);
        assigned += lineTax;
      }
      return { row: i + 1, productName: x.productName, qtyMilli: x.qtyMilli,
        qtyText: qtyText(x.qtyMilli), unitName: x.unitName, unitPriceToman: x.unitPriceToman,
        lineDiscountToman: x.lineDiscountToman, lineTaxToman: lineTax,
        lineTotalToman: x.lineTotalToman + lineTax };
    });
  }
  async function formalData(ctx, { kind, doc, items, seller, buyer }) {
    const isInvoice = kind === 'sales_invoice';
    const number = doc.documentNumber ? `${faDigits(doc.documentYear)}-${faDigits(doc.documentNumber)}` : 'پیش‌نویس بدون شماره';
    const lines = formalLines(items, doc.taxToman);
    return {
      kind, title: isInvoice ? 'فاکتور فروش' : 'پیش‌فاکتور فروش',
      documentTypeLabel: isInvoice ? 'فاکتور فروش رسمی کسب‌وکار' : 'پیش‌فاکتور فروش',
      status: doc.status, displayNumber: number, documentNumber: doc.documentNumber, documentYear: doc.documentYear,
      issueDate: isInvoice ? doc.invoiceDate : doc.proformaDate,
      jalaliIssueDate: isInvoice ? jalaliText(doc.invoiceDate) : jalaliText(doc.proformaDate),
      jalaliIssueShort: isInvoice ? jalaliShort(doc.invoiceDate) : jalaliShort(doc.proformaDate),
      dueDate: doc.dueDate || null, jalaliDueDate: doc.dueDate ? jalaliText(doc.dueDate) : null,
      validUntilDate: doc.validUntilDate || null, jalaliValidUntil: doc.validUntilDate ? jalaliText(doc.validUntilDate) : null,
      seller, buyer, lines,
      subtotalToman: doc.subtotalToman, lineDiscountToman: doc.lineDiscountToman,
      documentDiscountToman: doc.documentDiscountToman, taxBps: doc.taxBps, taxToman: doc.taxToman,
      shippingToman: doc.shippingToman, otherChargesToman: doc.otherChargesToman,
      totalToman: doc.totalToman, totalInWords: amountInWordsToman(doc.totalToman),
      paymentMethod: isInvoice ? (doc.paymentMethod || 'credit') : null,
      paymentMethodLabel: isInvoice ? (doc.paymentMethodLabel || INVOICE_PAYMENT_LABELS[doc.paymentMethod || 'credit'] || null) : null,
      isInstantPayment: isInvoice ? Boolean(doc.isInstantPayment) : false,
      paymentTerms: doc.paymentTerms || null, bankAccount: doc.bankAccount || null, sheba: doc.sheba || null,
      notes: doc.notes || null,
      disclaimer: 'این فاکتور، صورت‌حساب رسمی کسب‌وکار است و صورت‌حساب رسمی مالیاتی نیست و به سامانه مودیان متصل نیست'
    };
  }
  async function sellerForDoc(ctx, docRow) {
    if (docRow?.seller_snapshot_json) {
      const snap = JSON.parse(docRow.seller_snapshot_json);
      return { ...snap, snapshot: true };
    }
    const { profile } = await getSettings(ctx.tenant, { includeLogo: true });
    return { ...sellerSnapshot(profile), snapshot: false };
  }
  async function buyerForDoc(ctx, docRow, customerId) {
    if (docRow?.buyer_snapshot_json) return { ...JSON.parse(docRow.buyer_snapshot_json), snapshot: true };
    const customer = await getCustomer(ctx.tenant.id, customerId);
    return { ...buyerSnapshot(customer), snapshot: false };
  }

  async function tenantSummary(tenantId) {
    // Stage 5 tables may not exist yet on a database that only has the
    // stage 1-4 migrations (older tests / a pre-stage-5 deployment), so
    // the super-admin tenant detail must not 500 there; it reports zeros.
    const hasSalesTables = await db.first(`SELECT name FROM sqlite_master WHERE type='table' AND name='customers'`);
    if (!hasSalesTables) {
      return { activeCustomers: 0, archivedCustomers: 0, customerBalanceToman: 0, draftSales: 0,
        finalizedSales: 0, finalizedSalesTotalToman: 0, draftProformas: 0, finalizedReturns: 0,
        finalizedReturnTotalToman: 0, receiptsTotalToman: 0, pendingCheques: 0, pendingChequesTotalToman: 0,
        openSalesInvoices: 0, openSalesToman: 0, lastSaleDate: null };
    }
    const row = await db.first(`SELECT
      (SELECT COUNT(*) FROM customers WHERE tenant_id=? AND status='active') active_customers,
      (SELECT COUNT(*) FROM customers WHERE tenant_id=? AND status='archived') archived_customers,
      (SELECT COALESCE(SUM(signed_amount_toman),0) FROM customer_ledger_entries WHERE tenant_id=?) customer_balance,
      (SELECT COUNT(*) FROM sales_invoices WHERE tenant_id=? AND status='draft') draft_sales,
      (SELECT COUNT(*) FROM sales_invoices WHERE tenant_id=? AND status='finalized') finalized_sales,
      (SELECT COALESCE(SUM(total_toman),0) FROM sales_invoices WHERE tenant_id=? AND status='finalized') finalized_sales_total,
      (SELECT COUNT(*) FROM sales_proformas WHERE tenant_id=? AND status='draft') draft_proformas,
      (SELECT COUNT(*) FROM sales_returns WHERE tenant_id=? AND status='finalized') finalized_returns,
      (SELECT COALESCE(SUM(total_toman),0) FROM sales_returns WHERE tenant_id=? AND status='finalized') finalized_return_total,
      (SELECT COALESCE(SUM(amount_toman),0) FROM customer_receipts WHERE tenant_id=? AND kind='receipt' AND status='posted') receipts_total,
      (SELECT COUNT(*) FROM cheques WHERE tenant_id=? AND status='pending') pending_cheques,
      (SELECT COALESCE(SUM(amount_toman),0) FROM cheques WHERE tenant_id=? AND status='pending') pending_cheques_total,
      (SELECT MAX(invoice_date) FROM sales_invoices WHERE tenant_id=? AND status='finalized') last_sale_date`,
      [tenantId, tenantId, tenantId, tenantId, tenantId, tenantId, tenantId, tenantId, tenantId, tenantId, tenantId, tenantId, tenantId]);
    const openRows = await db.all(`SELECT i.total_toman,
      COALESCE((SELECT SUM(a.amount_toman) FROM receipt_allocations a WHERE a.tenant_id=i.tenant_id AND a.invoice_id=i.id AND a.status='active'),0) allocated,
      COALESCE((SELECT SUM(r.total_toman) FROM sales_returns r WHERE r.tenant_id=i.tenant_id AND r.original_invoice_id=i.id AND r.status='finalized'),0) returned
      FROM sales_invoices i WHERE i.tenant_id=? AND i.status='finalized'`, [tenantId]);
    const openAmounts = openRows.map(x => Math.max(0, Number(x.total_toman) - Number(x.allocated) - Number(x.returned))).filter(x => x > 0);
    return { activeCustomers: Number(row.active_customers), archivedCustomers: Number(row.archived_customers),
      customerBalanceToman: Number(row.customer_balance), draftSales: Number(row.draft_sales),
      finalizedSales: Number(row.finalized_sales), finalizedSalesTotalToman: Number(row.finalized_sales_total),
      draftProformas: Number(row.draft_proformas), finalizedReturns: Number(row.finalized_returns),
      finalizedReturnTotalToman: Number(row.finalized_return_total), receiptsTotalToman: Number(row.receipts_total),
      pendingCheques: Number(row.pending_cheques), pendingChequesTotalToman: Number(row.pending_cheques_total),
      openSalesInvoices: openAmounts.length, openSalesToman: openAmounts.reduce((s, x) => s + x, 0),
      lastSaleDate: row.last_sale_date };
  }

  async function handle(req, url, meta) {
    const path = url.pathname;
    if (!path.startsWith('/api/sales')) return null;
    if (req.method === 'DELETE') err(405, 'delete_forbidden', 'حذف مشتری و سند فروش مجاز نیست و فقط بایگانی، برگشت یا سند اصلاحی ثبت می‌شود');
    const ctx = await context(req, meta, req.method !== 'GET');
    const execute = async () => {
      const now = nowFn();

      if (req.method === 'GET' && path === '/api/sales/bootstrap') {
        const [customers, products, warehouses, summary] = await Promise.all([
          db.all(`${customerSql} WHERE c.tenant_id=? ORDER BY c.is_system_default DESC,c.status,c.normalized_name`, [ctx.tenant.id]),
          db.all(`SELECT p.id,p.name,p.code,p.barcode,p.sale_price_toman,p.purchase_price_toman,p.status,u.name unit_name,
            COALESCE((SELECT SUM(b.qty_milli) FROM stock_balances b WHERE b.tenant_id=p.tenant_id AND b.product_id=p.id),0) total_qty_milli
            FROM products p JOIN units u ON u.tenant_id=p.tenant_id AND u.id=p.unit_id
            WHERE p.tenant_id=? ORDER BY p.status,p.normalized_name`, [ctx.tenant.id]),
          db.all('SELECT * FROM warehouses WHERE tenant_id=? ORDER BY is_default DESC,status,normalized_name', [ctx.tenant.id]),
          tenantSummary(ctx.tenant.id)
        ]);
        const { profile } = await getSettings(ctx.tenant);
        return json({ ok: true, customers: customers.map(mapCustomer),
          products: products.map(p => ({ id: p.id, name: p.name, code: p.code, barcode: p.barcode, status: p.status,
            unitName: p.unit_name, salePriceToman: p.sale_price_toman === null ? null : Number(p.sale_price_toman),
            purchasePriceToman: p.purchase_price_toman === null ? null : Number(p.purchase_price_toman),
            totalQtyMilli: Number(p.total_qty_milli || 0) })),
          warehouses: warehouses.map(w => ({ id: w.id, name: w.name, status: w.status, isDefault: Boolean(w.is_default) })),
          summary, settings: profile });
      }

      // ---- settings / invoice profile ----
      if (req.method === 'GET' && path === '/api/sales/settings') {
        const { profile } = await getSettings(ctx.tenant);
        return json({ ok: true, settings: profile });
      }
      if (req.method === 'GET' && path === '/api/sales/settings/logo') {
        const row = await readSettingsRow(ctx.tenant.id);
        if (!row.logo_base64) err(404, 'not_found', 'لوگوی کسب‌وکار ثبت نشده است');
        const bin = atob(row.logo_base64); const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Response(bytes, { headers: { 'content-type': row.logo_mime_type, 'cache-control': 'private, no-store' } });
      }
      if (req.method === 'GET' && path === '/api/sales/settings/stamp') {
        const row = await readSettingsRow(ctx.tenant.id);
        const s = settingsJson(row);
        if (!s.stampBase64) err(404, 'not_found', 'مهر شرکت ثبت نشده است');
        const bin = atob(s.stampBase64); const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Response(bytes, { headers: { 'content-type': s.stampMimeType || 'image/png', 'cache-control': 'private, no-store' } });
      }
      if (req.method === 'PUT' && path === '/api/sales/settings') {
        const body = await readJsonLarge(req);
        requireObject(body, ['displayName','brandName','ownerName','phone','address','postalCode','province','city',
          'economicCode','nationalId','taxPercent','paymentTerms','bankAccount','sheba',
          'telegramChannel','rubikaChannel','dailyReportEnabled','dailyReportTime',
          'logoDataBase64','logoMimeType','removeLogo','stampDataBase64','stampMimeType','removeStamp']);
        const { json: current } = await getSettings(ctx.tenant);
        const next = { ...current };
        const setText = (key, value, max, label) => { if (value !== undefined) next[key] = optionalText(value, max, label); };
        setText('displayName', body.displayName, 160, 'نام نمایشی کسب‌وکار');
        setText('brandName', body.brandName, 160, 'نام برند');
        setText('ownerName', body.ownerName, 120, 'نام مالک');
        if (body.phone !== undefined) next.phone = optionalText(normalizeDigits(body.phone ?? ''), 30, 'تلفن کسب‌وکار');
        setText('address', body.address, 500, 'نشانی کسب‌وکار');
        if (body.postalCode !== undefined) {
          const pc = normalizeDigits(body.postalCode ?? '').replace(/\D/g, '');
          if (pc && !/^\d{10}$/.test(pc)) err(400, 'validation', 'کد پستی باید ده رقم باشد');
          next.postalCode = pc || null;
        }
        if (body.province !== undefined) next.province = optionalText(body.province, 80, 'استان');
        setText('city', body.city, 80, 'شهر');
        if (body.economicCode !== undefined) next.economicCode = optionalText(normalizeDigits(body.economicCode ?? ''), 30, 'کد اقتصادی');
        if (body.nationalId !== undefined) next.nationalId = optionalText(normalizeDigits(body.nationalId ?? ''), 30, 'شناسه ملی');
        if (body.taxPercent !== undefined && body.taxPercent !== null && body.taxPercent !== '') {
          const text = normalizeDigits(body.taxPercent).trim();
          if (!/^\d+(\.\d{1,2})?$/.test(text) || Number(text) > 100) err(400, 'validation', 'درصد مالیات پیش‌فرض معتبر نیست');
          next.taxPercent = Number(text);
        } else if (body.taxPercent !== undefined) next.taxPercent = null;
        setText('paymentTerms', body.paymentTerms, 500, 'شرایط پرداخت');
        if (body.bankAccount !== undefined) next.bankAccount = optionalText(normalizeDigits(body.bankAccount ?? ''), 40, 'شماره حساب بانکی');
        if (body.sheba !== undefined) {
          if (body.sheba && !isValidSheba(body.sheba)) err(400, 'validation', 'شماره شبا باید ۲۴ رقم باشد و با IR شروع شود');
          next.sheba = normalizeSheba(body.sheba);
        }
        setText('telegramChannel', body.telegramChannel, 120, 'کانال تلگرام');
        setText('rubikaChannel', body.rubikaChannel, 120, 'کانال روبیکا');
        if (body.dailyReportEnabled !== undefined) next.dailyReportEnabled = Boolean(body.dailyReportEnabled);
        if (body.dailyReportTime !== undefined) {
          const t = String(body.dailyReportTime || '').trim();
          if (t && !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) err(400, 'validation', 'ساعت گزارش روزانه معتبر نیست');
          next.dailyReportTime = t || '08:00';
        }
        if (body.removeStamp) {
          delete next.stampBase64; delete next.stampMimeType; delete next.stampByteSize;
        } else if (body.stampDataBase64 !== undefined && body.stampDataBase64 !== null && body.stampDataBase64 !== '') {
          const mime = String(body.stampMimeType || 'image/png').toLowerCase();
          if (!['image/png','image/jpeg','image/webp'].includes(mime)) err(400, 'validation', 'فرمت تصویر مهر باید PNG، JPG یا WebP باشد');
          const rawB64 = String(body.stampDataBase64).replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
          if (!/^[A-Za-z0-9+/=]+$/.test(rawB64)) err(400, 'validation', 'داده تصویر مهر معتبر نیست');
          const byteLen = Math.floor((rawB64.length * 3) / 4) - (rawB64.endsWith('==') ? 2 : rawB64.endsWith('=') ? 1 : 0);
          if (byteLen > 210 * 1024) err(400, 'validation', 'حجم تصویر مهر نباید بیشتر از ۲۰۰ کیلوبایت باشد');
          next.stampBase64 = rawB64; next.stampMimeType = mime; next.stampByteSize = byteLen;
        }
        const row = await readSettingsRow(ctx.tenant.id);
        let logoSql = null, logoParams = [];
        if (body.removeLogo) {
          logoSql = 'UPDATE tenant_settings SET logo_mime_type=NULL,logo_base64=NULL,logo_byte_size=NULL WHERE tenant_id=?';
          logoParams = [ctx.tenant.id];
        } else if (body.logoDataBase64 !== undefined && body.logoDataBase64 !== null && String(body.logoDataBase64).trim() !== '') {
          const mime = body.logoMimeType;
          if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) err(400, 'validation', 'لوگو فقط JPEG یا PNG یا WebP مجاز است');
          const base64 = String(body.logoDataBase64).replace(/\s/g, '');
          if (!base64 || base64.length > Math.ceil(MAX_LOGO_BYTES * 4 / 3) + 8 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
            err(413, 'too_large', 'حجم لوگو باید حداکثر ۲۰۰ کیلوبایت باشد');
          }
          let bin; try { bin = atob(base64); } catch { err(400, 'validation', 'فایل لوگو معتبر نیست'); }
          if (bin.length < 1 || bin.length > MAX_LOGO_BYTES) err(413, 'too_large', 'حجم لوگو باید حداکثر ۲۰۰ کیلوبایت باشد');
          const b = i => bin.charCodeAt(i);
          const magicOk = mime === 'image/jpeg' ? (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff)
            : mime === 'image/png' ? (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47)
            : (bin.slice(0, 4) === 'RIFF' && bin.slice(8, 12) === 'WEBP');
          if (!magicOk) err(400, 'validation', 'نوع واقعی فایل لوگو با نوع اعلام‌شده یکی نیست');
          logoSql = 'UPDATE tenant_settings SET logo_mime_type=?,logo_base64=?,logo_byte_size=?,updated_at=?,version=version+1 WHERE tenant_id=?';
          logoParams = [mime, base64, bin.length, now, ctx.tenant.id];
        }
        const stmts = [{ sql: `UPDATE tenant_settings SET settings_json=?,updated_at=?,version=version+1 WHERE tenant_id=?`,
          params: [JSON.stringify(next), now, ctx.tenant.id] }];
        if (logoSql) stmts.push({ sql: logoSql, params: logoParams });
        stmts.push(await audit(meta, ctx, 'sales.settings_update', 'tenant_settings', ctx.tenant.id,
          { brandName: current.brandName, displayName: current.displayName },
          { brandName: next.brandName, displayName: next.displayName, hasLogo: body.removeLogo ? false : (body.logoDataBase64 ? true : Boolean(row.logo_base64)) }));
        await db.batch(stmts);
        const { profile } = await getSettings(ctx.tenant);
        return json({ ok: true, settings: profile, message: 'تنظیمات کسب‌وکار و سربرگ فاکتور ثبت شد و روی فاکتورهای تازه صادرشده اعمال می‌شود' });
      }

      // ---- customers ----
      if (req.method === 'GET' && path === '/api/sales/customers') {
        const q = normalizeName(url.searchParams.get('q') || '');
        const status = url.searchParams.get('status') || '';
        const balance = url.searchParams.get('balance') || '';
        let rows = await db.all(`${customerSql} WHERE c.tenant_id=? ORDER BY c.status,c.normalized_name`, [ctx.tenant.id]);
        rows = rows.filter(r => (!q || r.normalized_name.includes(q) || normalizeName(r.phone || '').includes(q) || normalizeName(r.city || '').includes(q))
          && (!status || r.status === status)
          && (!balance || (balance === 'receivable' && Number(r.balance_toman) > 0) || (balance === 'credit' && Number(r.balance_toman) < 0) || (balance === 'zero' && Number(r.balance_toman) === 0)));
        return json({ ok: true, items: rows.map(mapCustomer) });
      }
      if (req.method === 'POST' && path === '/api/sales/customers') {
        const body = await readJson(req);
        requireObject(body, ['name','phone','city','address','economicCode','nationalId','telegramId','rubikaId','creditLimitToman','notes','openingBalanceToman','clientRequestId']);
        const requestId = clientRequestId(body);
        if (requestId) {
          const existing = await db.first(`${customerSql} WHERE c.tenant_id=? AND c.client_request_id=?`, [ctx.tenant.id, requestId]);
          if (existing) return json({ ok: true, item: mapCustomer(existing), duplicate: true, message: 'این مشتری قبلاً با همین درخواست ثبت شده بود' });
        }
        const input = customerInput(body);
        const opening = parseSignedMoney(body.openingBalanceToman, 'مانده اول دوره');
        const duplicate = await db.first('SELECT id,status FROM customers WHERE tenant_id=? AND normalized_name=?', [ctx.tenant.id, normalizeName(input.name)]);
        if (duplicate) err(409, 'duplicate', duplicate.status === 'archived'
          ? 'مشتری‌ای با همین نام بایگانی شده است و از فهرست بایگانی آن را دوباره فعال کنید'
          : 'مشتری‌ای با همین نام از قبل وجود دارد');
        const id = uuid();
        const stmts = [{ sql: `INSERT INTO customers(tenant_id,id,name,normalized_name,phone,city,address,economic_code,national_id,telegram_id,rubika_id,credit_limit_toman,notes,status,client_request_id,version,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'active',?,1,?,?)`, params: [ctx.tenant.id, id, input.name, normalizeName(input.name), input.phone, input.city,
          input.address, input.economicCode, input.nationalId, input.telegramId, input.rubikaId, input.creditLimitToman, input.notes, requestId, now, now] }];
        const openingStmt = customerLedgerStatement(ctx, id, 'opening', opening, 'customer', id, today(), 'مانده اول دوره مشتری', now);
        if (openingStmt) stmts.push(openingStmt);
        stmts.push(await audit(meta, ctx, 'sales.customer_create', 'customer', id, null, { ...input, openingBalanceToman: opening, status: 'active' }));
        await db.batch(stmts);
        return json({ ok: true, item: mapCustomer(await getCustomer(ctx.tenant.id, id)), message: 'مشتری ثبت شد' }, 201);
      }
      if (req.method === 'POST' && path === '/api/sales/customers/ensure-default') {
        const existing = await db.first(`${customerSql} WHERE c.tenant_id=? AND c.is_system_default=1`, [ctx.tenant.id]);
        if (existing) return json({ ok: true, item: mapCustomer(existing), created: false });
        const id = uuid();
        const defName = 'مشتری عمومی (گذری)';
        await db.batch([
          { sql: `INSERT INTO customers(tenant_id,id,name,normalized_name,credit_limit_toman,is_system_default,status,version,created_at,updated_at)
            VALUES (?,?,?,?,0,1,'active',1,?,?)`, params: [ctx.tenant.id, id, defName, normalizeName(defName), now, now] },
          await audit(meta, ctx, 'sales.customer_create', 'customer', id, null, { name: defName, isSystemDefault: true, status: 'active' })
        ]);
        return json({ ok: true, item: mapCustomer(await getCustomer(ctx.tenant.id, id)), created: true, message: 'پروفایل مشتری عمومی آماده شد' }, 201);
      }
      const customerMatch = path.match(/^\/api\/sales\/customers\/([^/]+)$/);
      const customerStatusMatch = path.match(/^\/api\/sales\/customers\/([^/]+)\/status$/);
      if (req.method === 'GET' && customerMatch) {
        const id = decodeURIComponent(customerMatch[1]);
        const customer = await getCustomer(ctx.tenant.id, id);
        const [invoices, returns, receipts, cheques, ledger, reminders] = await Promise.all([
          db.all(`${invoiceSql} WHERE i.tenant_id=? AND i.customer_id=? ORDER BY i.invoice_date DESC,i.created_at DESC LIMIT 100`, [ctx.tenant.id, id]),
          db.all(`${returnSql} WHERE r.tenant_id=? AND r.customer_id=? ORDER BY r.return_date DESC,r.created_at DESC LIMIT 100`, [ctx.tenant.id, id]),
          db.all(`${receiptSql} WHERE p.tenant_id=? AND p.customer_id=? ORDER BY p.receipt_date DESC,p.created_at DESC LIMIT 100`, [ctx.tenant.id, id]),
          db.all('SELECT ch.*, c.name customer_name FROM cheques ch JOIN customers c ON c.tenant_id=ch.tenant_id AND c.id=ch.customer_id WHERE ch.tenant_id=? AND ch.customer_id=? ORDER BY ch.due_date DESC,ch.created_at DESC LIMIT 100', [ctx.tenant.id, id]),
          db.all('SELECT * FROM customer_ledger_entries WHERE tenant_id=? AND customer_id=? ORDER BY occurred_date DESC,created_at DESC LIMIT 100', [ctx.tenant.id, id]),
          db.all('SELECT * FROM sales_reminders WHERE tenant_id=? AND customer_id=? ORDER BY follow_up_date,created_at DESC LIMIT 100', [ctx.tenant.id, id])
        ]);
        return json({ ok: true, item: mapCustomer(customer), invoices: invoices.map(mapInvoice), returns: returns.map(mapReturn),
          receipts: receipts.map(mapReceipt), cheques: cheques.map(mapCheque),
          ledger: ledger.map(r => ({ id: r.id, entryType: r.entry_type, signedAmountToman: Number(r.signed_amount_toman),
            sourceType: r.source_type, sourceId: r.source_id, occurredDate: r.occurred_date, notes: r.notes, createdAt: r.created_at })),
          reminders: reminders.map(r => ({ id: r.id, invoiceId: r.invoice_id, kind: r.kind, status: r.status, note: r.note, followUpDate: r.follow_up_date })) });
      }
      if (req.method === 'PUT' && customerMatch) {
        const body = await readJson(req);
        requireObject(body, ['name','phone','city','address','economicCode','nationalId','telegramId','rubikaId','creditLimitToman','notes']);
        const id = decodeURIComponent(customerMatch[1]);
        const before = await getCustomer(ctx.tenant.id, id);
        const input = customerInput(body);
        const duplicate = await db.first('SELECT id FROM customers WHERE tenant_id=? AND normalized_name=? AND id<>?', [ctx.tenant.id, normalizeName(input.name), id]);
        if (duplicate) err(409, 'duplicate', 'مشتری دیگری با همین نام وجود دارد');
        await db.batch([{ sql: `UPDATE customers SET name=?,normalized_name=?,phone=?,city=?,address=?,economic_code=?,national_id=?,telegram_id=?,rubika_id=?,credit_limit_toman=?,notes=?,updated_at=?,version=version+1
          WHERE tenant_id=? AND id=?`, params: [input.name, normalizeName(input.name), input.phone, input.city, input.address, input.economicCode,
          input.nationalId, input.telegramId, input.rubikaId, input.creditLimitToman, input.notes, now, ctx.tenant.id, id] },
          await audit(meta, ctx, 'sales.customer_update', 'customer', id, mapCustomer(before), input)]);
        return json({ ok: true, item: mapCustomer(await getCustomer(ctx.tenant.id, id)), message: 'مشتری ویرایش شد' });
      }
      if (req.method === 'POST' && customerStatusMatch) {
        const body = await readJson(req); requireObject(body, ['status']);
        if (!['active', 'archived'].includes(body.status)) err(400, 'validation', 'وضعیت مشتری معتبر نیست');
        const id = decodeURIComponent(customerStatusMatch[1]);
        const before = await getCustomer(ctx.tenant.id, id);
        if (before.is_system_default && body.status === 'archived') err(409, 'invalid_state', 'مشتری عمومی پیش‌فرض سیستم است و قابل بایگانی نیست');
        await db.batch([{ sql: 'UPDATE customers SET status=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?', params: [body.status, now, ctx.tenant.id, id] },
          await audit(meta, ctx, 'sales.customer_status', 'customer', id, { status: before.status, balanceToman: Number(before.balance_toman) }, { status: body.status })]);
        return json({ ok: true, item: mapCustomer(await getCustomer(ctx.tenant.id, id)),
          message: body.status === 'active' ? 'مشتری دوباره فعال شد' : 'مشتری بایگانی شد و مانده و سابقه او حفظ می‌شود' });
      }

      // ---- sales invoices ----
      if (req.method === 'GET' && path === '/api/sales/invoices') {
        const q = normalizeName(url.searchParams.get('q') || '');
        const status = url.searchParams.get('status') || '';
        const customerId = url.searchParams.get('customerId') || '';
        let rows = await db.all(`${invoiceSql} WHERE i.tenant_id=? ORDER BY i.invoice_date DESC,i.created_at DESC LIMIT 300`, [ctx.tenant.id]);
        rows = rows.filter(r => (!status || r.status === status) && (!customerId || r.customer_id === customerId)
          && (!q || normalizeName(r.customer_name).includes(q) || String(r.document_number || '').includes(normalizeDigits(q))));
        return json({ ok: true, items: rows.map(mapInvoice) });
      }
      if (req.method === 'POST' && path === '/api/sales/invoices') {
        const body = await readJson(req);
        requireObject(body, ['customerId','warehouseId','invoiceDate','dueDate','items','documentDiscountToman','taxBps','taxPercent','shippingToman','otherChargesToman','paymentMethod','paymentTerms','notes','chequeNumber','chequeBankName','chequeDueDate','clientRequestId','finalize']);
        const requestId = clientRequestId(body);
        const chequeOpts = body.chequeNumber ? { chequeNumber: body.chequeNumber, chequeBankName: body.chequeBankName, chequeDueDate: body.chequeDueDate } : null;
        if (requestId) {
          const existing = await db.first(`${invoiceSql} WHERE i.tenant_id=? AND i.client_request_id=?`, [ctx.tenant.id, requestId]);
          if (existing) {
            if (body.finalize && existing.status === 'draft') return finalizeInvoice(ctx, meta, existing.id, chequeOpts);
            return json({ ok: true, item: mapInvoice(existing), items: await invoiceItems(ctx.tenant.id, existing.id), duplicate: true,
              message: 'این فاکتور قبلاً با همین درخواست ثبت شده بود و دوباره ساخته نشد' });
          }
        }
        const v = await validateInvoiceInput(ctx, body);
        const isInstant = Boolean(INSTANT_PAYMENT_MAP[v.paymentMethod]);
        if (body.finalize) {
          for (const item of v.lines) {
            const balance = await db.first('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=? AND warehouse_id=?',
              [ctx.tenant.id, item.productId, v.warehouse.id]);
            const available = Number(balance?.qty_milli || 0);
            if (available < item.qtyMilli) {
              err(409, 'insufficient_stock', `موجودی ${item.productName} در انبار انتخاب‌شده فقط ${qtyText(available)} ${item.unitName} است و فروش ${qtyText(item.qtyMilli)} ممکن نیست؛ موجودی منفی ساخته نمی‌شود`);
            }
          }
          if (!isInstant) {
            if (Number(v.customer.is_system_default || 0) === 1) {
              err(409, 'credit_limit', 'فروش نسیه یا چکی برای «مشتری عمومی (گذری)» مجاز نیست؛ روش پرداخت را «پرداخت و تسویه آنی در محل» انتخاب کنید یا مشتری مشخص برگزینید');
            }
            const creditLimit = Number(v.customer.credit_limit_toman || 0);
            const balanceAfter = Number(v.customer.balance_toman || 0) + Number(v.totals.totalToman);
            if (creditLimit > 0 && balanceAfter > creditLimit) {
              err(409, 'credit_limit', `با این فاکتور (${INVOICE_PAYMENT_LABELS[v.paymentMethod]}) مانده مشتری به ${faDigits(groupFa(balanceAfter))} تومان می‌رسد و از سقف اعتبار ${faDigits(groupFa(creditLimit))} تومان او بیشتر می‌شود؛ اول سقف اعتبار را در پرونده مشتری به‌روز کنید یا دریافت ثبت کنید`);
            }
          }
        }
        const id = uuid();
        const stmts = [{ sql: `INSERT INTO sales_invoices(tenant_id,id,customer_id,warehouse_id,status,invoice_date,due_date,subtotal_toman,line_discount_toman,document_discount_toman,tax_bps,tax_toman,shipping_toman,other_charges_toman,total_toman,payment_method,payment_terms,notes,client_request_id,version,created_by,created_at,updated_at)
          VALUES (?,?,?,?,'draft',?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)`,
          params: [ctx.tenant.id, id, ...invoiceHeaderParams(v).slice(0, 12), v.paymentMethod, v.paymentTerms, v.notes, requestId, ctx.session.user_id, now, now] },
          ...invoiceItemStatements(ctx.tenant.id, id, v.lines, now),
          await audit(meta, ctx, 'sales.invoice_draft_create', 'sales_invoice', id, null,
            { customerId: v.customer.id, warehouseId: v.warehouse.id, totalToman: v.totals.totalToman, paymentMethod: v.paymentMethod, itemCount: v.lines.length, status: 'draft' })];
        await db.batch(stmts);
        if (body.finalize) return finalizeInvoice(ctx, meta, id, chequeOpts);
        return json({ ok: true, item: mapInvoice(await getInvoice(ctx.tenant.id, id)), items: await invoiceItems(ctx.tenant.id, id),
          message: 'پیش‌نویس فاکتور فروش ثبت شد و هنوز موجودی و مانده مشتری تغییر نکرده است' }, 201);
      }
      async function finalizeInvoice(ctx2, meta2, id, chequeOpts = null) {
        const invoice = await getInvoice(ctx2.tenant.id, id);
        if (invoice.status === 'finalized') {
          return json({ ok: true, item: mapInvoice(invoice), items: await invoiceItems(ctx2.tenant.id, id), duplicate: true,
            message: 'این فاکتور قبلاً نهایی شده بود و موجودی و مانده دوباره ثبت نشد' });
        }
        if (invoice.status !== 'draft') err(409, 'invalid_state', 'فاکتور لغوشده نهایی نمی‌شود');
        const customer = await getCustomer(ctx2.tenant.id, invoice.customer_id);
        if (customer.status !== 'active') err(409, 'invalid_state', 'مشتری بایگانی است و فاکتور نهایی نمی‌شود');
        const warehouse = await db.first('SELECT * FROM warehouses WHERE tenant_id=? AND id=?', [ctx2.tenant.id, invoice.warehouse_id]);
        if (!warehouse || warehouse.status !== 'active') err(409, 'invalid_state', 'انبار فروش فعال نیست');
        const items = await invoiceItems(ctx2.tenant.id, id);
        if (!items.length) err(409, 'invalid_state', 'فاکتور بدون قلم نهایی نمی‌شود');
        for (const item of items) {
          const product = await db.first('SELECT status,name FROM products WHERE tenant_id=? AND id=?', [ctx2.tenant.id, item.productId]);
          if (!product || product.status !== 'active') err(409, 'invalid_state', `کالای ${item.productName} فعال نیست و فاکتور نهایی نمی‌شود`);
          const balance = await db.first('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=? AND warehouse_id=?',
            [ctx2.tenant.id, item.productId, invoice.warehouse_id]);
          const available = Number(balance?.qty_milli || 0);
          if (available < item.qtyMilli) {
            err(409, 'insufficient_stock', `موجودی ${item.productName} در انبار انتخاب‌شده فقط ${qtyText(available)} ${item.unitName} است و فروش ${qtyText(item.qtyMilli)} ممکن نیست؛ موجودی منفی ساخته نمی‌شود`);
          }
        }
        const paymentMethod = invoice.payment_method || 'credit';
        const instantMethod = INSTANT_PAYMENT_MAP[paymentMethod] || null;
        if (!instantMethod) {
          if (Number(customer.is_system_default || 0) === 1) {
            err(409, 'credit_limit', 'فروش نسیه یا چکی برای «مشتری عمومی (گذری)» مجاز نیست؛ روش پرداخت را «پرداخت و تسویه آنی در محل» انتخاب کنید یا مشتری مشخص برگزینید');
          }
          const creditLimit = Number(customer.credit_limit_toman || 0);
          const balanceAfter = Number(customer.balance_toman || 0) + Number(invoice.total_toman);
          if (creditLimit > 0 && balanceAfter > creditLimit) {
            err(409, 'credit_limit', `با این فاکتور (${INVOICE_PAYMENT_LABELS[paymentMethod]}) مانده مشتری به ${faDigits(groupFa(balanceAfter))} تومان می‌رسد و از سقف اعتبار ${faDigits(groupFa(creditLimit))} تومان او بیشتر می‌شود؛ اول سقف اعتبار را در پرونده مشتری به‌روز کنید یا دریافت ثبت کنید`);
          }
        }
        const seq = await nextDocumentNumber(ctx2, 'sales_invoice', invoice.invoice_date, now);
        const displayNum = `${faDigits(seq.yearKey)}-${faDigits(seq.number)}`;
        const { profile } = await getSettings(ctx2.tenant, { includeLogo: true });
        const seller = sellerSnapshot(profile);
        const buyer = buyerSnapshot(customer);
        const paymentTerms = invoice.payment_terms || profile.paymentTerms;
        const costSnapshot = items.reduce((s, x) => s + (x.unitCostToman === null ? 0 : Math.round((x.qtyMilli * x.unitCostToman) / 1000)), 0);
        const stmts = [seq.stmt,
          { sql: `UPDATE sales_invoices SET status='finalized',document_number=?,document_year=?,cost_snapshot_toman=?,seller_snapshot_json=?,buyer_snapshot_json=?,payment_terms=?,bank_account=?,sheba=?,finalized_at=?,updated_at=?,version=version+1
            WHERE tenant_id=? AND id=? AND status='draft'`, params: [seq.number, seq.yearKey, costSnapshot, JSON.stringify(seller), JSON.stringify(buyer),
            paymentTerms, profile.bankAccount, profile.sheba, now, now, ctx2.tenant.id, id] },
          ...await stockStatements(ctx2, { warehouseId: invoice.warehouse_id, items, sign: -1, movementType: 'sale_out',
            sourceType: 'sales_invoice', sourceId: id, reason: `فروش رسمی ${displayNum}`, now })];
        const ledger = customerLedgerStatement(ctx2, invoice.customer_id, 'sale', Number(invoice.total_toman), 'sales_invoice', id,
          invoice.invoice_date, `فاکتور فروش رسمی ${displayNum}`, now);
        if (ledger) stmts.push(ledger);
        let instantReceiptId = null;
        let createdChequeId = null;
        if (instantMethod && Number(invoice.total_toman) > 0) {
          instantReceiptId = uuid();
          stmts.push(
            { sql: `INSERT INTO customer_receipts(tenant_id,id,customer_id,kind,status,amount_toman,method,receipt_date,reference,notes,version,created_by,created_at,updated_at)
              VALUES (?,?,?,'receipt','posted',?,?,?,?,?,1,?,?,?)`, params: [ctx2.tenant.id, instantReceiptId, invoice.customer_id, Number(invoice.total_toman), instantMethod, invoice.invoice_date, displayNum, `تسویه آنی در محل - فاکتور ${displayNum}`, ctx2.session.user_id, now, now] },
            { sql: `INSERT INTO receipt_allocations(tenant_id,id,receipt_id,invoice_id,amount_toman,status,created_at) VALUES (?,?,?,?,?,'active',?)`,
              params: [ctx2.tenant.id, uuid(), instantReceiptId, id, Number(invoice.total_toman), now] }
          );
          const rcptLedger = customerLedgerStatement(ctx2, invoice.customer_id, 'receipt', -Number(invoice.total_toman), 'customer_receipt', instantReceiptId,
            invoice.invoice_date, `تسویه آنی در محل فاکتور ${displayNum}`, now);
          if (rcptLedger) stmts.push(rcptLedger);
          stmts.push(await audit(meta2, ctx2, 'sales.receipt_create', 'customer_receipt', instantReceiptId, null,
            { customerId: invoice.customer_id, amountToman: Number(invoice.total_toman), method: instantMethod, receiptDate: invoice.invoice_date, invoiceId: id, instant: true }));
        } else if (paymentMethod === 'cheque' && chequeOpts && String(chequeOpts.chequeNumber || '').trim() && Number(invoice.total_toman) > 0) {
          createdChequeId = uuid();
          const chequeNo = cleanText(chequeOpts.chequeNumber, 1, 40, 'شماره چک');
          const chequeBank = optionalText(chequeOpts.chequeBankName, 120, 'نام بانک');
          const chequeDue = parseDate(chequeOpts.chequeDueDate || invoice.due_date || invoice.invoice_date, 'تاریخ سررسید چک');
          stmts.push(
            { sql: `INSERT INTO cheques(tenant_id,id,customer_id,cheque_number,bank_name,due_date,amount_toman,status,notes,version,created_by,created_at,updated_at)
              VALUES (?,?,?,?,?,?,?,'pending',?,1,?,?,?)`, params: [ctx2.tenant.id, createdChequeId, invoice.customer_id, chequeNo, chequeBank, chequeDue, Number(invoice.total_toman), `بابت فاکتور فروش ${displayNum}`, ctx2.session.user_id, now, now] },
            await audit(meta2, ctx2, 'sales.cheque_create', 'cheque', createdChequeId, null,
              { customerId: invoice.customer_id, chequeNumber: chequeNo, dueDate: chequeDue, amountToman: Number(invoice.total_toman), invoiceId: id })
          );
        }
        stmts.push(await audit(meta2, ctx2, 'sales.invoice_finalize', 'sales_invoice', id,
          { status: 'draft', totalToman: Number(invoice.total_toman), paymentMethod },
          { status: 'finalized', documentNumber: seq.number, documentYear: seq.yearKey, customerId: invoice.customer_id,
            warehouseId: invoice.warehouse_id, totalToman: Number(invoice.total_toman), paymentMethod, instantReceiptId, createdChequeId, itemCount: items.length }));
        await db.batch(stmts);
        const finalMsg = instantMethod
          ? 'فاکتور فروش رسمی نهایی شد و پرداخت و تسویه آنی در محل ثبت گردید (مانده فاکتور صفر است)'
          : createdChequeId
            ? 'فاکتور فروش رسمی نهایی شد، موجودی انبار کم شد و چک بابت این فاکتور در دفتر چک‌ها ثبت گردید'
            : 'فاکتور فروش رسمی نهایی شد و موجودی انبار کم شد و طلب از مشتری از همان سند ثبت شد';
        return json({ ok: true, item: mapInvoice(await getInvoice(ctx2.tenant.id, id)), items, instantReceiptId, createdChequeId, message: finalMsg });
      }
      const invoiceMatch = path.match(/^\/api\/sales\/invoices\/([^/]+)$/);
      const invoiceActionMatch = path.match(/^\/api\/sales\/invoices\/([^/]+)\/(finalize|cancel)$/);
      const formalMatch = path.match(/^\/api\/sales\/invoices\/([^/]+)\/formal$/);
      if (req.method === 'GET' && formalMatch) {
        const id = decodeURIComponent(formalMatch[1]);
        const invoice = await getInvoice(ctx.tenant.id, id);
        const items = await invoiceItems(ctx.tenant.id, id);
        const seller = await sellerForDoc(ctx, invoice);
        const buyer = await buyerForDoc(ctx, invoice, invoice.customer_id);
        return json({ ok: true, formal: await formalData(ctx, { kind: 'sales_invoice', doc: mapInvoice(invoice), items, seller, buyer }) });
      }
      if (req.method === 'GET' && invoiceMatch) {
        const id = decodeURIComponent(invoiceMatch[1]);
        return json({ ok: true, item: mapInvoice(await getInvoice(ctx.tenant.id, id)), items: await invoiceItems(ctx.tenant.id, id) });
      }
      if (req.method === 'PUT' && invoiceMatch) {
        const body = await readJson(req);
        requireObject(body, ['customerId','warehouseId','invoiceDate','dueDate','items','documentDiscountToman','taxBps','taxPercent','shippingToman','otherChargesToman','paymentMethod','paymentTerms','notes']);
        const id = decodeURIComponent(invoiceMatch[1]);
        const before = await getInvoice(ctx.tenant.id, id);
        if (before.status !== 'draft') err(409, 'invalid_state', 'فاکتور نهایی‌شده یا لغوشده مستقیم ویرایش نمی‌شود و اصلاح آن با برگشت یا سند اصلاحی است');
        const v = await validateInvoiceInput(ctx, body);
        await db.batch([
          { sql: `UPDATE sales_invoices SET customer_id=?,warehouse_id=?,invoice_date=?,due_date=?,subtotal_toman=?,line_discount_toman=?,document_discount_toman=?,tax_bps=?,tax_toman=?,shipping_toman=?,other_charges_toman=?,total_toman=?,payment_method=?,payment_terms=?,notes=?,updated_at=?,version=version+1
            WHERE tenant_id=? AND id=? AND status='draft'`, params: [...invoiceHeaderParams(v).slice(0, 12), v.paymentMethod, v.paymentTerms, v.notes, now, ctx.tenant.id, id] },
          { sql: 'DELETE FROM sales_invoice_items WHERE tenant_id=? AND invoice_id=?', params: [ctx.tenant.id, id] },
          ...invoiceItemStatements(ctx.tenant.id, id, v.lines, now),
          await audit(meta, ctx, 'sales.invoice_draft_update', 'sales_invoice', id,
            { totalToman: Number(before.total_toman), customerId: before.customer_id, paymentMethod: before.payment_method },
            { totalToman: v.totals.totalToman, customerId: v.customer.id, paymentMethod: v.paymentMethod, itemCount: v.lines.length })]);
        return json({ ok: true, item: mapInvoice(await getInvoice(ctx.tenant.id, id)), items: await invoiceItems(ctx.tenant.id, id),
          message: 'پیش‌نویس فاکتور فروش ویرایش شد' });
      }
      if (req.method === 'POST' && invoiceActionMatch && invoiceActionMatch[2] === 'finalize') {
        const body = await readJson(req);
        requireObject(body, ['chequeNumber','chequeBankName','chequeDueDate']);
        const chequeOpts = body.chequeNumber ? { chequeNumber: body.chequeNumber, chequeBankName: body.chequeBankName, chequeDueDate: body.chequeDueDate } : null;
        return finalizeInvoice(ctx, meta, decodeURIComponent(invoiceActionMatch[1]), chequeOpts);
      }
      if (req.method === 'POST' && invoiceActionMatch && invoiceActionMatch[2] === 'cancel') {
        const body = await readJson(req); requireObject(body, ['reason']);
        const reason = cleanText(body.reason, 2, 500, 'دلیل لغو');
        const id = decodeURIComponent(invoiceActionMatch[1]);
        const invoice = await getInvoice(ctx.tenant.id, id);
        if (invoice.status === 'cancelled') return json({ ok: true, item: mapInvoice(invoice), duplicate: true, message: 'این فاکتور قبلاً لغو شده بود' });
        const items = await invoiceItems(ctx.tenant.id, id);
        const stmts = [];
        if (invoice.status === 'finalized') {
          const finalizedReturns = await db.first(`SELECT COUNT(*) c FROM sales_returns WHERE tenant_id=? AND original_invoice_id=? AND status='finalized'`, [ctx.tenant.id, id]);
          if (Number(finalizedReturns.c) > 0) err(409, 'invalid_state', 'برای این فاکتور برگشت فروش نهایی ثبت شده است و لغو کامل ممکن نیست');
          const allocated = await db.first(`SELECT COUNT(*) c FROM receipt_allocations WHERE tenant_id=? AND invoice_id=? AND status='active'`, [ctx.tenant.id, id]);
          if (Number(allocated.c) > 0) err(409, 'invalid_state', 'برای این فاکتور دریافت تخصیص‌یافته وجود دارد و اول برگشت دریافت ثبت کنید، بعد لغو را بررسی کنید');
          stmts.push(...await stockStatements(ctx, { warehouseId: invoice.warehouse_id, items, sign: 1,
            movementType: 'sale_cancel_out', sourceType: 'sales_invoice_cancellation', sourceId: id,
            reason: `لغو فاکتور فروش رسمی: ${reason}`, now }));
          const ledger = customerLedgerStatement(ctx, invoice.customer_id, 'sale_cancellation', -Number(invoice.total_toman),
            'sales_invoice', id, today(), reason, now);
          if (ledger) stmts.push(ledger);
        }
        stmts.push({ sql: `UPDATE sales_invoices SET status='cancelled',cancelled_at=?,cancel_reason=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?`,
          params: [now, reason, now, ctx.tenant.id, id] });
        stmts.push(await audit(meta, ctx, 'sales.invoice_cancel', 'sales_invoice', id,
          { status: invoice.status, totalToman: Number(invoice.total_toman) }, { status: 'cancelled', totalToman: Number(invoice.total_toman) }, reason));
        await db.batch(stmts);
        return json({ ok: true, item: mapInvoice(await getInvoice(ctx.tenant.id, id)),
          message: invoice.status === 'draft' ? 'پیش‌نویس لغو شد و سابقه آن حفظ می‌شود' : 'فاکتور با سند لغو اصلاح شد و موجودی برگشت و طلب مشتری کم شد' });
      }

      // ---- proformas ----
      if (req.method === 'GET' && path === '/api/sales/proformas') {
        const status = url.searchParams.get('status') || '';
        const customerId = url.searchParams.get('customerId') || '';
        let rows = await db.all(`${proformaSql} WHERE p.tenant_id=? ORDER BY p.proforma_date DESC,p.created_at DESC LIMIT 300`, [ctx.tenant.id]);
        rows = rows.filter(r => (!status || r.status === status) && (!customerId || r.customer_id === customerId));
        return json({ ok: true, items: rows.map(mapProforma) });
      }
      if (req.method === 'POST' && path === '/api/sales/proformas') {
        const body = await readJson(req);
        requireObject(body, ['customerId','warehouseId','proformaDate','validUntilDate','items','documentDiscountToman','taxBps','taxPercent','shippingToman','otherChargesToman','paymentTerms','notes','clientRequestId']);
        const requestId = clientRequestId(body);
        if (requestId) {
          const existing = await db.first(`${proformaSql} WHERE p.tenant_id=? AND p.client_request_id=?`, [ctx.tenant.id, requestId]);
          if (existing) return json({ ok: true, item: mapProforma(existing), items: await proformaItems(ctx.tenant.id, existing.id), duplicate: true,
            message: 'این پیش‌فاکتور قبلاً با همین درخواست ثبت شده بود' });
        }
        const v = await validateInvoiceInput(ctx, body, { proforma: true });
        const id = uuid();
        const seq = await nextDocumentNumber(ctx, 'sales_proforma', v.invoiceDate, now);
        const { profile } = await getSettings(ctx.tenant, { includeLogo: true });
        const seller = sellerSnapshot(profile);
        const buyer = buyerSnapshot(v.customer);
        await db.batch([seq.stmt,
          { sql: `INSERT INTO sales_proformas(tenant_id,id,customer_id,warehouse_id,status,document_number,document_year,proforma_date,valid_until_date,subtotal_toman,line_discount_toman,document_discount_toman,tax_bps,tax_toman,shipping_toman,other_charges_toman,total_toman,seller_snapshot_json,buyer_snapshot_json,payment_terms,notes,client_request_id,version,created_by,created_at,updated_at)
          VALUES (?,?,?,?,'draft',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)`,
          params: [ctx.tenant.id, id, v.customer.id, v.warehouse.id, seq.number, seq.yearKey, v.invoiceDate, v.validUntilDate,
            v.totals.subtotalToman, v.totals.lineDiscountToman, v.totals.documentDiscountToman, v.totals.taxBps,
            v.totals.taxToman, v.totals.shippingToman, v.totals.otherChargesToman, v.totals.totalToman,
            JSON.stringify(seller), JSON.stringify(buyer), v.paymentTerms || profile.paymentTerms, v.notes, requestId, ctx.session.user_id, now, now] },
          ...v.lines.map(l => ({ sql: `INSERT INTO sales_proforma_items(tenant_id,id,proforma_id,product_id,product_name_snapshot,unit_name_snapshot,qty_milli,unit_price_toman,line_discount_toman,line_total_toman,created_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?)`, params: [ctx.tenant.id, l.id, id, l.productId, l.productName, l.unitName, l.qtyMilli, l.unitPriceToman, l.lineDiscountToman, l.lineTotalToman, now] })),
          await audit(meta, ctx, 'sales.proforma_create', 'sales_proforma', id, null,
            { customerId: v.customer.id, totalToman: v.totals.totalToman, documentNumber: seq.number, documentYear: seq.yearKey, status: 'draft' })]);
        return json({ ok: true, item: mapProforma(await getProforma(ctx.tenant.id, id)), items: await proformaItems(ctx.tenant.id, id),
          message: 'پیش‌فاکتور با شماره ترتیبی ثبت شد و موجودی و مانده مشتری تغییر نکرد' }, 201);
      }
      const proformaMatch = path.match(/^\/api\/sales\/proformas\/([^/]+)$/);
      const proformaActionMatch = path.match(/^\/api\/sales\/proformas\/([^/]+)\/(convert|cancel)$/);
      const proformaFormalMatch = path.match(/^\/api\/sales\/proformas\/([^/]+)\/formal$/);
      if (req.method === 'GET' && proformaFormalMatch) {
        const id = decodeURIComponent(proformaFormalMatch[1]);
        const proforma = await getProforma(ctx.tenant.id, id);
        const items = await proformaItems(ctx.tenant.id, id);
        const seller = proforma.seller_snapshot_json ? JSON.parse(proforma.seller_snapshot_json) : (await getSettings(ctx.tenant, { includeLogo: true })).profile;
        const buyer = proforma.buyer_snapshot_json ? JSON.parse(proforma.buyer_snapshot_json) : buyerSnapshot(await getCustomer(ctx.tenant.id, proforma.customer_id));
        return json({ ok: true, formal: await formalData(ctx, { kind: 'sales_proforma', doc: mapProforma(proforma), items, seller, buyer }) });
      }
      if (req.method === 'GET' && proformaMatch) {
        const id = decodeURIComponent(proformaMatch[1]);
        return json({ ok: true, item: mapProforma(await getProforma(ctx.tenant.id, id)), items: await proformaItems(ctx.tenant.id, id) });
      }
      if (req.method === 'PUT' && proformaMatch) {
        const body = await readJson(req);
        requireObject(body, ['customerId','warehouseId','proformaDate','validUntilDate','items','documentDiscountToman','taxBps','taxPercent','shippingToman','otherChargesToman','paymentTerms','notes']);
        const id = decodeURIComponent(proformaMatch[1]);
        const before = await getProforma(ctx.tenant.id, id);
        if (before.status !== 'draft') err(409, 'invalid_state', 'پیش‌فاکتور تبدیل‌شده یا لغوشده ویرایش نمی‌شود');
        const v = await validateInvoiceInput(ctx, body, { proforma: true });
        await db.batch([
          { sql: `UPDATE sales_proformas SET customer_id=?,warehouse_id=?,proforma_date=?,valid_until_date=?,subtotal_toman=?,line_discount_toman=?,document_discount_toman=?,tax_bps=?,tax_toman=?,shipping_toman=?,other_charges_toman=?,total_toman=?,payment_terms=?,notes=?,updated_at=?,version=version+1
            WHERE tenant_id=? AND id=? AND status='draft'`, params: [v.customer.id, v.warehouse.id, v.invoiceDate, v.validUntilDate,
            v.totals.subtotalToman, v.totals.lineDiscountToman, v.totals.documentDiscountToman, v.totals.taxBps,
            v.totals.taxToman, v.totals.shippingToman, v.totals.otherChargesToman, v.totals.totalToman,
            v.paymentTerms, v.notes, now, ctx.tenant.id, id] },
          { sql: 'DELETE FROM sales_proforma_items WHERE tenant_id=? AND proforma_id=?', params: [ctx.tenant.id, id] },
          ...v.lines.map(l => ({ sql: `INSERT INTO sales_proforma_items(tenant_id,id,proforma_id,product_id,product_name_snapshot,unit_name_snapshot,qty_milli,unit_price_toman,line_discount_toman,line_total_toman,created_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?)`, params: [ctx.tenant.id, l.id, id, l.productId, l.productName, l.unitName, l.qtyMilli, l.unitPriceToman, l.lineDiscountToman, l.lineTotalToman, now] })),
          await audit(meta, ctx, 'sales.proforma_update', 'sales_proforma', id,
            { totalToman: Number(before.total_toman) }, { totalToman: v.totals.totalToman })]);
        return json({ ok: true, item: mapProforma(await getProforma(ctx.tenant.id, id)), items: await proformaItems(ctx.tenant.id, id),
          message: 'پیش‌فاکتور ویرایش شد' });
      }
      if (req.method === 'POST' && proformaActionMatch && proformaActionMatch[2] === 'convert') {
        const body = await readJson(req); requireObject(body, ['invoiceDate','dueDate','clientRequestId']);
        const id = decodeURIComponent(proformaActionMatch[1]);
        const proforma = await getProforma(ctx.tenant.id, id);
        if (proforma.status === 'converted') {
          return json({ ok: true, item: mapProforma(proforma), invoiceId: proforma.converted_invoice_id, duplicate: true,
            message: 'این پیش‌فاکتور قبلاً به فاکتور تبدیل شده بود' });
        }
        if (proforma.status !== 'draft') err(409, 'invalid_state', 'پیش‌فاکتور لغوشده تبدیل نمی‌شود');
        const requestId = clientRequestId(body);
        if (requestId) {
          const existing = await db.first(`${invoiceSql} WHERE i.tenant_id=? AND i.client_request_id=?`, [ctx.tenant.id, requestId]);
          if (existing) return json({ ok: true, item: mapProforma(await getProforma(ctx.tenant.id, id)), invoiceId: existing.id, duplicate: true,
            message: 'فاکتور این پیش‌فاکتور قبلاً با همین درخواست ساخته شده بود' });
        }
        const items = await proformaItems(ctx.tenant.id, id);
        const invoiceId = uuid();
        const invoiceDate = parseDate(body.invoiceDate || today(), 'تاریخ فاکتور');
        const dueDate = parseDate(body.dueDate, 'تاریخ سررسید', false);
        await db.batch([
          { sql: `INSERT INTO sales_invoices(tenant_id,id,customer_id,warehouse_id,proforma_id,status,invoice_date,due_date,subtotal_toman,line_discount_toman,document_discount_toman,tax_bps,tax_toman,shipping_toman,other_charges_toman,total_toman,payment_terms,notes,client_request_id,version,created_by,created_at,updated_at)
            VALUES (?,?,?,?,?,'draft',?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)`,
            params: [ctx.tenant.id, invoiceId, proforma.customer_id, proforma.warehouse_id, id, invoiceDate, dueDate,
              Number(proforma.subtotal_toman), Number(proforma.line_discount_toman), Number(proforma.document_discount_toman),
              Number(proforma.tax_bps), Number(proforma.tax_toman), Number(proforma.shipping_toman), Number(proforma.other_charges_toman),
              Number(proforma.total_toman), proforma.payment_terms, proforma.notes, requestId, ctx.session.user_id, now, now] },
          ...items.map(l => ({ sql: `INSERT INTO sales_invoice_items(tenant_id,id,invoice_id,product_id,product_name_snapshot,unit_name_snapshot,qty_milli,unit_price_toman,unit_cost_toman,line_discount_toman,line_total_toman,created_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, params: [ctx.tenant.id, uuid(), invoiceId, l.productId, l.productName, l.unitName, l.qtyMilli, l.unitPriceToman, null, l.lineDiscountToman, l.lineTotalToman, now] })),
          { sql: `UPDATE sales_proformas SET status='converted',converted_invoice_id=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=? AND status='draft'`,
            params: [invoiceId, now, ctx.tenant.id, id] },
          await audit(meta, ctx, 'sales.proforma_convert', 'sales_proforma', id,
            { status: 'draft' }, { status: 'converted', convertedInvoiceId: invoiceId })]);
        return json({ ok: true, item: mapProforma(await getProforma(ctx.tenant.id, id)), invoiceId,
          invoice: mapInvoice(await getInvoice(ctx.tenant.id, invoiceId)),
          message: 'پیش‌فاکتور به پیش‌نویس فاکتور فروش تبدیل شد و هنوز موجودی و مانده تغییر نکرده است؛ نهایی‌سازی فاکتور جدا انجام می‌شود' });
      }
      if (req.method === 'POST' && proformaActionMatch && proformaActionMatch[2] === 'cancel') {
        const body = await readJson(req); requireObject(body, ['reason']);
        const reason = cleanText(body.reason, 2, 500, 'دلیل لغو');
        const id = decodeURIComponent(proformaActionMatch[1]);
        const proforma = await getProforma(ctx.tenant.id, id);
        if (proforma.status === 'cancelled') return json({ ok: true, item: mapProforma(proforma), duplicate: true, message: 'این پیش‌فاکتور قبلاً لغو شده بود' });
        if (proforma.status !== 'draft') err(409, 'invalid_state', 'پیش‌فاکتور تبدیل‌شده لغو نمی‌شود');
        await db.batch([{ sql: `UPDATE sales_proformas SET status='cancelled',cancelled_at=?,cancel_reason=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?`,
          params: [now, reason, now, ctx.tenant.id, id] },
          await audit(meta, ctx, 'sales.proforma_cancel', 'sales_proforma', id, { status: proforma.status }, { status: 'cancelled' }, reason)]);
        return json({ ok: true, item: mapProforma(await getProforma(ctx.tenant.id, id)), message: 'پیش‌فاکتور لغو شد و سابقه آن حفظ می‌شود' });
      }

      // ---- receipts ----
      if (req.method === 'GET' && path === '/api/sales/receipts') {
        const customerId = url.searchParams.get('customerId') || '';
        const rows = customerId
          ? await db.all(`${receiptSql} WHERE p.tenant_id=? AND p.customer_id=? ORDER BY p.receipt_date DESC,p.created_at DESC LIMIT 300`, [ctx.tenant.id, customerId])
          : await db.all(`${receiptSql} WHERE p.tenant_id=? ORDER BY p.receipt_date DESC,p.created_at DESC LIMIT 300`, [ctx.tenant.id]);
        return json({ ok: true, items: rows.map(mapReceipt) });
      }
      if (req.method === 'POST' && path === '/api/sales/receipts') {
        const body = await readJson(req);
        requireObject(body, ['customerId','amountToman','method','receiptDate','reference','notes','allocations','clientRequestId']);
        const requestId = clientRequestId(body);
        if (requestId) {
          const existing = await db.first(`${receiptSql} WHERE p.tenant_id=? AND p.client_request_id=?`, [ctx.tenant.id, requestId]);
          if (existing) return json({ ok: true, item: mapReceipt(existing), duplicate: true, message: 'این دریافت قبلاً با همین درخواست ثبت شده بود و دوباره از مانده کم نشد' });
        }
        const customer = await getCustomer(ctx.tenant.id, String(body.customerId || ''));
        const amount = parseMoney(body.amountToman, 'مبلغ دریافت', { required: true, allowZero: false });
        const method = String(body.method || 'transfer');
        if (!['cash', 'card', 'transfer', 'cheque', 'other'].includes(method)) err(400, 'validation', 'روش دریافت معتبر نیست');
        const receiptDate = parseDate(body.receiptDate || today(), 'تاریخ دریافت');
        const id = uuid();
        const alloc = await allocateReceipt(ctx, id, customer.id, amount, body.allocations, now);
        const allocStmts = alloc.stmts;
        const stmts = [{ sql: `INSERT INTO customer_receipts(tenant_id,id,customer_id,kind,status,amount_toman,method,receipt_date,reference,notes,client_request_id,version,created_by,created_at,updated_at)
          VALUES (?,?,?,'receipt','posted',?,?,?,?,?,?,1,?,?,?)`, params: [ctx.tenant.id, id, customer.id, amount, method, receiptDate,
          optionalText(normalizeDigits(body.reference ?? ''), 120, 'شماره پیگیری'), optionalText(body.notes, 1000, 'توضیح'),
          requestId, ctx.session.user_id, now, now] },
          ...allocStmts];
        const ledger = customerLedgerStatement(ctx, customer.id, 'receipt', -amount, 'customer_receipt', id, receiptDate, 'دریافت وجه از مشتری', now);
        if (ledger) stmts.push(ledger);
        stmts.push(await audit(meta, ctx, 'sales.receipt_create', 'customer_receipt', id, null,
          { customerId: customer.id, amountToman: amount, method, receiptDate,
            balanceBeforeToman: Number(customer.balance_toman), balanceAfterToman: Number(customer.balance_toman) - amount }));
        await db.batch(stmts);
        const after = await getCustomer(ctx.tenant.id, customer.id);
        return json({ ok: true, item: mapReceipt(await getReceipt(ctx.tenant.id, id)),
          allocations: alloc.allocations,
          customerBalanceToman: Number(after.balance_toman),
          message: Number(after.balance_toman) < 0 ? 'دریافت ثبت شد و مبلغ اضافه به صورت طلب مشتری از شما در مانده دیده می‌شود' : 'دریافت وجه از مشتری ثبت شد' }, 201);
      }
      const receiptReverseMatch = path.match(/^\/api\/sales\/receipts\/([^/]+)\/reverse$/);
      if (req.method === 'POST' && receiptReverseMatch) {
        const body = await readJson(req); requireObject(body, ['reason']);
        const reason = cleanText(body.reason, 2, 500, 'دلیل برگشت دریافت');
        const id = decodeURIComponent(receiptReverseMatch[1]);
        const receipt = await getReceipt(ctx.tenant.id, id);
        if (receipt.kind !== 'receipt') err(409, 'invalid_state', 'سند برگشت دریافت دوباره برگشت نمی‌خورد');
        if (receipt.status === 'reversed') {
          const reversal = await db.first(`${receiptSql} WHERE p.tenant_id=? AND p.reversal_of_id=?`, [ctx.tenant.id, id]);
          return json({ ok: true, item: mapReceipt(receipt), reversal: reversal ? mapReceipt(reversal) : null, duplicate: true,
            message: 'این دریافت قبلاً برگشت خورده بود و دوباره به مانده اضافه نشد' });
        }
        const reversalId = uuid();
        const stmts = [
          { sql: `UPDATE customer_receipts SET status='reversed',updated_at=?,version=version+1 WHERE tenant_id=? AND id=?`, params: [now, ctx.tenant.id, id] },
          { sql: `INSERT INTO customer_receipts(tenant_id,id,customer_id,kind,status,amount_toman,method,receipt_date,reference,notes,reversal_of_id,reversal_reason,version,created_by,created_at,updated_at)
            VALUES (?,?,?,'reversal','posted',?,?,?,?,?,?,?,1,?,?,?)`, params: [ctx.tenant.id, reversalId, receipt.customer_id,
            Number(receipt.amount_toman), receipt.method, today(), receipt.reference, receipt.notes, id, reason, ctx.session.user_id, now, now] },
          { sql: `UPDATE receipt_allocations SET status='released',released_at=? WHERE tenant_id=? AND receipt_id=? AND status='active'`, params: [now, ctx.tenant.id, id] }];
        const ledger = customerLedgerStatement(ctx, receipt.customer_id, 'receipt_reversal', Number(receipt.amount_toman),
          'customer_receipt', reversalId, today(), reason, now);
        if (ledger) stmts.push(ledger);
        stmts.push(await audit(meta, ctx, 'sales.receipt_reverse', 'customer_receipt', id,
          { status: 'posted', amountToman: Number(receipt.amount_toman) },
          { status: 'reversed', reversalId, amountToman: Number(receipt.amount_toman) }, reason));
        await db.batch(stmts);
        return json({ ok: true, item: mapReceipt(await getReceipt(ctx.tenant.id, id)),
          reversal: mapReceipt(await getReceipt(ctx.tenant.id, reversalId)),
          message: 'دریافت با سند برگشت اصلاح شد و دریافت اصلی و سابقه آن حذف نشد' });
      }

      // ---- cheques ----
      if (req.method === 'GET' && path === '/api/sales/cheques') {
        const customerId = url.searchParams.get('customerId') || '';
        const status = url.searchParams.get('status') || '';
        let rows = await db.all(`SELECT ch.*, c.name customer_name FROM cheques ch JOIN customers c ON c.tenant_id=ch.tenant_id AND c.id=ch.customer_id
          WHERE ch.tenant_id=? ORDER BY ch.due_date,ch.created_at LIMIT 300`, [ctx.tenant.id]);
        rows = rows.filter(r => (!customerId || r.customer_id === customerId) && (!status || r.status === status));
        return json({ ok: true, items: rows.map(mapCheque) });
      }
      if (req.method === 'POST' && path === '/api/sales/cheques') {
        const body = await readJson(req);
        requireObject(body, ['customerId','chequeNumber','bankName','dueDate','amountToman','notes','clientRequestId']);
        const requestId = clientRequestId(body);
        if (requestId) {
          const existing = await db.first('SELECT ch.*, c.name customer_name FROM cheques ch JOIN customers c ON c.tenant_id=ch.tenant_id AND c.id=ch.customer_id WHERE ch.tenant_id=? AND ch.client_request_id=?', [ctx.tenant.id, requestId]);
          if (existing) return json({ ok: true, item: mapCheque(existing), duplicate: true, message: 'این چک قبلاً با همین درخواست ثبت شده بود' });
        }
        const customer = await getCustomer(ctx.tenant.id, String(body.customerId || ''));
        const amount = parseMoney(body.amountToman, 'مبلغ چک', { required: true, allowZero: false });
        const id = uuid();
        await db.batch([{ sql: `INSERT INTO cheques(tenant_id,id,customer_id,cheque_number,bank_name,due_date,amount_toman,status,notes,client_request_id,version,created_by,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?,'pending',?,?,1,?,?,?)`, params: [ctx.tenant.id, id, customer.id,
          cleanText(body.chequeNumber, 1, 40, 'شماره چک'), optionalText(body.bankName, 120, 'نام بانک'),
          parseDate(body.dueDate, 'تاریخ سررسید چک'), amount, optionalText(body.notes, 1000, 'توضیح'), requestId, ctx.session.user_id, now, now] },
          await audit(meta, ctx, 'sales.cheque_create', 'cheque', id, null,
            { customerId: customer.id, amountToman: amount, dueDate: parseDate(body.dueDate, 'تاریخ سررسید چک'), status: 'pending',
              note: 'چک در انتظار وصول است و تا زمان وصول از مانده مشتری کم نمی‌شود' })]);
        return json({ ok: true, item: mapCheque(await getCheque(ctx.tenant.id, id)),
          message: 'چک ثبت شد و چون هنوز وصول نشده است مانده مشتری تغییر نکرد' }, 201);
      }
      const chequeActionMatch = path.match(/^\/api\/sales\/cheques\/([^/]+)\/(clear|bounce)$/);
      if (req.method === 'POST' && chequeActionMatch) {
        const body = await readJson(req); requireObject(body, ['reason','clearDate']);
        const id = decodeURIComponent(chequeActionMatch[1]);
        const action = chequeActionMatch[2];
        const cheque = await getCheque(ctx.tenant.id, id);
        if (cheque.status !== 'pending') err(409, 'invalid_state', 'این چک قبلاً تعیین تکلیف شده است');
        if (action === 'bounce') {
          const reason = cleanText(body.reason, 2, 500, 'دلیل برگشت چک');
          await db.batch([{ sql: `UPDATE cheques SET status='bounced',bounced_at=?,bounce_reason=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=? AND status='pending'`,
            params: [now, reason, now, ctx.tenant.id, id] },
            await audit(meta, ctx, 'sales.cheque_bounce', 'cheque', id, { status: 'pending' }, { status: 'bounced' }, reason)]);
          return json({ ok: true, item: mapCheque(await getCheque(ctx.tenant.id, id)), message: 'چک برگشت خورد و هیچ مبلغی از مانده مشتری کم نشد' });
        }
        const clearDate = parseDate(body.clearDate || today(), 'تاریخ وصول چک');
        const customer = await getCustomer(ctx.tenant.id, cheque.customer_id);
        const receiptId = uuid();
        const allocStmts = (await allocateReceipt(ctx, receiptId, cheque.customer_id, Number(cheque.amount_toman), null, now)).stmts;
        const stmts = [
          { sql: `INSERT INTO customer_receipts(tenant_id,id,customer_id,kind,status,amount_toman,method,receipt_date,reference,notes,cheque_id,version,created_by,created_at,updated_at)
            VALUES (?,?,?,'cheque_clearance','posted',?,'cheque',?,?,'وصول چک',?,1,?,?,?)`, params: [ctx.tenant.id, receiptId, cheque.customer_id,
            Number(cheque.amount_toman), clearDate, cheque.cheque_number, cheque.id, ctx.session.user_id, now, now] },
          ...allocStmts,
          { sql: `UPDATE cheques SET status='cleared',cleared_at=?,receipt_id=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=? AND status='pending'`,
            params: [now, receiptId, now, ctx.tenant.id, id] }];
        const ledger = customerLedgerStatement(ctx, cheque.customer_id, 'cheque_cleared', -Number(cheque.amount_toman),
          'customer_receipt', receiptId, clearDate, `وصول چک ${cheque.cheque_number}`, now);
        if (ledger) stmts.push(ledger);
        stmts.push(await audit(meta, ctx, 'sales.cheque_clear', 'cheque', id,
          { status: 'pending', amountToman: Number(cheque.amount_toman) },
          { status: 'cleared', receiptId, amountToman: Number(cheque.amount_toman) }));
        await db.batch(stmts);
        return json({ ok: true, item: mapCheque(await getCheque(ctx.tenant.id, id)),
          receipt: mapReceipt(await getReceipt(ctx.tenant.id, receiptId)),
          customerBalanceToman: Number((await getCustomer(ctx.tenant.id, cheque.customer_id)).balance_toman),
          message: 'چک وصول شد و مبلغ آن با سند دریافت جدا از مانده مشتری کم شد' });
      }

      // ---- sales returns ----
      if (req.method === 'GET' && path === '/api/sales/returns') {
        const status = url.searchParams.get('status') || '';
        const customerId = url.searchParams.get('customerId') || '';
        let rows = await db.all(`${returnSql} WHERE r.tenant_id=? ORDER BY r.return_date DESC,r.created_at DESC LIMIT 300`, [ctx.tenant.id]);
        rows = rows.filter(r => (!status || r.status === status) && (!customerId || r.customer_id === customerId));
        return json({ ok: true, items: rows.map(mapReturn) });
      }
      if (req.method === 'POST' && path === '/api/sales/returns') {
        const body = await readJson(req);
        requireObject(body, ['originalInvoiceId','warehouseId','returnDate','reason','items','documentDiscountToman','taxToman','shippingToman','notes','clientRequestId','finalize']);
        const requestId = clientRequestId(body);
        if (requestId) {
          const existing = await db.first(`${returnSql} WHERE r.tenant_id=? AND r.client_request_id=?`, [ctx.tenant.id, requestId]);
          if (existing) {
            if (body.finalize && existing.status === 'draft') return finalizeReturn(ctx, meta, existing.id);
            return json({ ok: true, item: mapReturn(existing), items: await returnItems(ctx.tenant.id, existing.id), duplicate: true,
              message: 'این برگشت فروش قبلاً با همین درخواست ثبت شده بود' });
          }
        }
        const v = await validateReturnInput(ctx, body);
        const id = uuid();
        await db.batch([{ sql: `INSERT INTO sales_returns(tenant_id,id,customer_id,warehouse_id,original_invoice_id,status,return_date,reason,subtotal_toman,line_discount_toman,document_discount_toman,tax_toman,shipping_toman,total_toman,notes,client_request_id,version,created_by,created_at,updated_at)
          VALUES (?,?,?,?,?,'draft',?,?,?,?,?,?,?,?,?,?,1,?,?,?)`, params: [ctx.tenant.id, id, v.invoice.customer_id, v.warehouse.id, v.invoice.id,
          v.returnDate, v.reason, v.totals.subtotalToman, v.totals.lineDiscountToman, v.totals.documentDiscountToman,
          v.totals.taxToman, v.totals.shippingToman, v.totals.totalToman, v.notes, requestId, ctx.session.user_id, now, now] },
          ...returnItemStatements(ctx.tenant.id, id, v.lines, now),
          await audit(meta, ctx, 'sales.return_draft_create', 'sales_return', id, null,
            { originalInvoiceId: v.invoice.id, customerId: v.invoice.customer_id, totalToman: v.totals.totalToman, status: 'draft' }, v.reason)]);
        if (body.finalize) return finalizeReturn(ctx, meta, id);
        return json({ ok: true, item: mapReturn(await getReturn(ctx.tenant.id, id)), items: await returnItems(ctx.tenant.id, id),
          message: 'پیش‌نویس برگشت فروش ثبت شد و هنوز موجودی و مانده تغییر نکرده است' }, 201);
      }
      async function finalizeReturn(ctx2, meta2, id) {
        const ret = await getReturn(ctx2.tenant.id, id);
        if (ret.status === 'finalized') return json({ ok: true, item: mapReturn(ret), items: await returnItems(ctx2.tenant.id, id), duplicate: true,
          message: 'این برگشت فروش قبلاً نهایی شده بود و موجودی و مانده دوباره تغییر نکرد' });
        if (ret.status !== 'draft') err(409, 'invalid_state', 'برگشت لغوشده نهایی نمی‌شود');
        const items = await returnItems(ctx2.tenant.id, id);
        const body = { originalInvoiceId: ret.original_invoice_id, warehouseId: ret.warehouse_id, returnDate: ret.return_date,
          reason: ret.reason, documentDiscountToman: Number(ret.document_discount_toman), taxToman: Number(ret.tax_toman),
          shippingToman: Number(ret.shipping_toman), notes: ret.notes,
          items: items.map(x => ({ originalItemId: x.originalItemId, qtyMilli: x.qtyMilli })) };
        const v = await validateReturnInput(ctx2, body, id);
        if (v.totals.totalToman !== Number(ret.total_toman)) err(409, 'invalid_state', 'مبلغ برگشت با فاکتور اصلی هم‌خوان نیست و پیش‌نویس را دوباره بررسی کنید');
        const seq = await nextDocumentNumber(ctx2, 'sales_return', ret.return_date, now);
        const stmts = [seq.stmt,
          { sql: `UPDATE sales_returns SET status='finalized',document_number=?,document_year=?,finalized_at=?,updated_at=?,version=version+1
            WHERE tenant_id=? AND id=? AND status='draft'`, params: [seq.number, seq.yearKey, now, now, ctx2.tenant.id, id] },
          ...await stockStatements(ctx2, { warehouseId: ret.warehouse_id, items, sign: 1, movementType: 'sale_return_in',
            sourceType: 'sales_return', sourceId: id, reason: `برگشت فروش رسمی ${faDigits(seq.yearKey)}-${faDigits(seq.number)}: ${ret.reason}`, now })];
        const ledger = customerLedgerStatement(ctx2, ret.customer_id, 'sale_return', -Number(ret.total_toman), 'sales_return', id,
          ret.return_date, ret.reason, now);
        if (ledger) stmts.push(ledger);
        stmts.push(await audit(meta2, ctx2, 'sales.return_finalize', 'sales_return', id,
          { status: 'draft', totalToman: Number(ret.total_toman) },
          { status: 'finalized', documentNumber: seq.number, documentYear: seq.yearKey, originalInvoiceId: ret.original_invoice_id,
            customerId: ret.customer_id, warehouseId: ret.warehouse_id, totalToman: Number(ret.total_toman) }, ret.reason));
        await db.batch(stmts);
        return json({ ok: true, item: mapReturn(await getReturn(ctx2.tenant.id, id)), items,
          message: 'برگشت فروش نهایی شد و کالا به انبار برگشت و طلب از مشتری کم شد' });
      }
      const returnMatch = path.match(/^\/api\/sales\/returns\/([^/]+)$/);
      const returnActionMatch = path.match(/^\/api\/sales\/returns\/([^/]+)\/(finalize|cancel)$/);
      if (req.method === 'GET' && returnMatch) {
        const id = decodeURIComponent(returnMatch[1]);
        return json({ ok: true, item: mapReturn(await getReturn(ctx.tenant.id, id)), items: await returnItems(ctx.tenant.id, id) });
      }
      if (req.method === 'PUT' && returnMatch) {
        const body = await readJson(req);
        requireObject(body, ['originalInvoiceId','warehouseId','returnDate','reason','items','documentDiscountToman','taxToman','shippingToman','notes']);
        const id = decodeURIComponent(returnMatch[1]);
        const before = await getReturn(ctx.tenant.id, id);
        if (before.status !== 'draft') err(409, 'invalid_state', 'برگشت نهایی‌شده یا لغوشده مستقیم ویرایش نمی‌شود');
        const v = await validateReturnInput(ctx, body, id);
        await db.batch([
          { sql: `UPDATE sales_returns SET customer_id=?,warehouse_id=?,original_invoice_id=?,return_date=?,reason=?,subtotal_toman=?,line_discount_toman=?,document_discount_toman=?,tax_toman=?,shipping_toman=?,total_toman=?,notes=?,updated_at=?,version=version+1
            WHERE tenant_id=? AND id=? AND status='draft'`, params: [v.invoice.customer_id, v.warehouse.id, v.invoice.id, v.returnDate, v.reason,
            v.totals.subtotalToman, v.totals.lineDiscountToman, v.totals.documentDiscountToman, v.totals.taxToman,
            v.totals.shippingToman, v.totals.totalToman, v.notes, now, ctx.tenant.id, id] },
          { sql: 'DELETE FROM sales_return_items WHERE tenant_id=? AND return_id=?', params: [ctx.tenant.id, id] },
          ...returnItemStatements(ctx.tenant.id, id, v.lines, now),
          await audit(meta, ctx, 'sales.return_draft_update', 'sales_return', id,
            { totalToman: Number(before.total_toman) }, { totalToman: v.totals.totalToman, originalInvoiceId: v.invoice.id }, v.reason)]);
        return json({ ok: true, item: mapReturn(await getReturn(ctx.tenant.id, id)), items: await returnItems(ctx.tenant.id, id),
          message: 'پیش‌نویس برگشت فروش ویرایش شد' });
      }
      if (req.method === 'POST' && returnActionMatch && returnActionMatch[2] === 'finalize') {
        const body = await readJson(req); requireObject(body, []);
        return finalizeReturn(ctx, meta, decodeURIComponent(returnActionMatch[1]));
      }
      if (req.method === 'POST' && returnActionMatch && returnActionMatch[2] === 'cancel') {
        const body = await readJson(req); requireObject(body, ['reason']);
        const reason = cleanText(body.reason, 2, 500, 'دلیل لغو برگشت');
        const id = decodeURIComponent(returnActionMatch[1]);
        const ret = await getReturn(ctx.tenant.id, id);
        if (ret.status === 'cancelled') return json({ ok: true, item: mapReturn(ret), duplicate: true, message: 'این برگشت قبلاً لغو شده بود' });
        if (ret.status === 'finalized') err(409, 'invalid_state', 'برگشت فروش نهایی‌شده لغو مستقیم نمی‌شود و اصلاح آن با سند فروش یا اصلاحی تازه است');
        await db.batch([{ sql: `UPDATE sales_returns SET status='cancelled',cancelled_at=?,cancel_reason=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?`,
          params: [now, reason, now, ctx.tenant.id, id] },
          await audit(meta, ctx, 'sales.return_cancel', 'sales_return', id, { status: ret.status }, { status: 'cancelled' }, reason)]);
        return json({ ok: true, item: mapReturn(await getReturn(ctx.tenant.id, id)), message: 'پیش‌نویس برگشت لغو شد و سابقه آن حفظ می‌شود' });
      }

      // ---- reminders ----
      if (req.method === 'GET' && path === '/api/sales/reminders') {
        const openRows = (await db.all(`${invoiceSql} WHERE i.tenant_id=? AND i.status='finalized'`, [ctx.tenant.id]))
          .map(mapInvoice).filter(x => x.openToman > 0);
        const items = [];
        for (const inv of openRows) {
          // Due soon = due within the next 10 days: with a 3-day window an
          // invoice due in 8 days never surfaced, even though the owner
          // still needs to chase it before the due date.
          const kind = !inv.dueDate ? null : inv.dueDate < today() ? 'overdue' : inv.dueDate <= new Date(nowFn() + 10 * 86400000).toISOString().slice(0, 10) ? 'due_soon' : null;
          if (!kind) continue;
          const stored = await db.first('SELECT * FROM sales_reminders WHERE tenant_id=? AND invoice_id=? AND kind=?', [ctx.tenant.id, inv.id, kind]);
          if (!stored) {
            await db.run(`INSERT OR IGNORE INTO sales_reminders(tenant_id,id,customer_id,invoice_id,kind,status,created_at,updated_at)
              VALUES (?,?,?,?,?,'pending',?,?)`, [ctx.tenant.id, uuid(), inv.customerId, inv.id, kind, now, now]);
          }
          const row = stored || await db.first('SELECT * FROM sales_reminders WHERE tenant_id=? AND invoice_id=? AND kind=?', [ctx.tenant.id, inv.id, kind]);
          items.push({ id: row.id, customerId: inv.customerId, customerName: inv.customerName, invoiceId: inv.id,
            displayNumber: inv.displayNumber, kind, status: row.status, note: row.note, followUpDate: row.follow_up_date,
            openToman: inv.openToman, dueDate: inv.dueDate, jalaliDueDate: inv.jalaliDueDate,
            daysOverdue: inv.dueDate ? Math.floor((Date.parse(today() + 'T00:00:00Z') - Date.parse(inv.dueDate + 'T00:00:00Z')) / 86400000) : null });
        }
        items.sort((a, b) => (a.kind === 'overdue' ? 0 : 1) - (b.kind === 'overdue' ? 0 : 1) || (a.dueDate || '').localeCompare(b.dueDate || ''));
        return json({ ok: true, items });
      }
      const reminderMatch = path.match(/^\/api\/sales\/reminders\/([^/]+)$/);
      if (req.method === 'PUT' && reminderMatch) {
        const body = await readJson(req); requireObject(body, ['status','note','followUpDate']);
        if (!['pending', 'contacted', 'promised', 'paid', 'dismissed'].includes(body.status)) err(400, 'validation', 'وضعیت پیگیری معتبر نیست');
        const id = decodeURIComponent(reminderMatch[1]);
        const before = await db.first('SELECT * FROM sales_reminders WHERE tenant_id=? AND id=?', [ctx.tenant.id, id]);
        if (!before) err(404, 'not_found', 'یادآوری پیدا نشد');
        const followUpDate = parseDate(body.followUpDate, 'تاریخ پیگیری بعدی', false);
        await db.batch([{ sql: `UPDATE sales_reminders SET status=?,note=?,follow_up_date=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?`,
          params: [body.status, optionalText(body.note, 500, 'یادداشت پیگیری'), followUpDate, now, ctx.tenant.id, id] },
          await audit(meta, ctx, 'sales.reminder_update', 'sales_reminder', id,
            { status: before.status }, { status: body.status, invoiceId: before.invoice_id })]);
        const updated = await db.first('SELECT * FROM sales_reminders WHERE tenant_id=? AND id=?', [ctx.tenant.id, id]);
        return json({ ok: true, item: { id: updated.id, customerId: updated.customer_id, invoiceId: updated.invoice_id,
          kind: updated.kind, status: updated.status, note: updated.note, followUpDate: updated.follow_up_date },
          message: 'وضعیت پیگیری ثبت شد' });
      }

      // ---- Phase 3: Telegram & Rubika bot connections + live delivery ----
      const publicBot = (channel, row) => row ? {
        channel,
        configured: true,
        status: row.status,
        tokenHint: row.token_hint,
        botUsername: row.bot_username || null,
        botDisplayName: row.bot_display_name || null,
        defaultTarget: row.default_target || null,
        rubikaApiBase: channel === 'rubika' ? (row.rubika_api_base || DEFAULT_RUBIKA_API_BASE) : null,
        lastTestedAt: row.last_tested_at || null,
        lastTestOk: Boolean(row.last_test_ok),
        lastError: row.last_error || null,
        updatedAt: row.updated_at
      } : {
        channel,
        configured: false,
        status: 'not_configured',
        tokenHint: null,
        botUsername: null,
        botDisplayName: null,
        defaultTarget: null,
        rubikaApiBase: channel === 'rubika' ? DEFAULT_RUBIKA_API_BASE : null,
        lastTestedAt: null,
        lastTestOk: false,
        lastError: null,
        updatedAt: null
      };

      async function getTenantBots(tenantId) {
        const rows = await db.all('SELECT * FROM tenant_messenger_bots WHERE tenant_id=?', [tenantId]);
        const byCh = { telegram: null, rubika: null };
        for (const r of rows) if (r.channel === 'telegram' || r.channel === 'rubika') byCh[r.channel] = r;
        return {
          raw: byCh,
          public: { telegram: publicBot('telegram', byCh.telegram), rubika: publicBot('rubika', byCh.rubika) },
          liveSending: Boolean(byCh.telegram || byCh.rubika)
        };
      }

      async function dispatchDeliveryRow(row) {
        const botRow = await db.first('SELECT * FROM tenant_messenger_bots WHERE tenant_id=? AND channel=?', [ctx.tenant.id, row.channel]);
        const chFa = row.channel === 'telegram' ? 'تلگرام' : 'روبیکا';
        if (!botRow) {
          const msgErr = `ربات ${chFa} هنوز متصل نشده است؛ ابتدا از بخش ویزارد ربات، توکن ربات ${chFa} را ثبت و تست کنید`;
          await db.batch([
            { sql: 'UPDATE delivery_queue SET status=?,error=?,version=version+1,updated_at=? WHERE tenant_id=? AND id=?',
              params: ['not_configured', msgErr, now, ctx.tenant.id, row.id] },
            await audit(meta, ctx, 'sales.delivery_send', 'delivery_queue', row.id, { status: row.status }, { status: 'not_configured', channel: row.channel, error: msgErr })
          ]);
          return { status: 'not_configured', sent: false, error: msgErr };
        }
        const token = await cipher.decrypt(botRow.bot_token_enc);
        const sendRes = await sendBotMessage({
          channel: row.channel,
          token,
          target: row.target,
          text: row.payload_text,
          rubikaApiBase: botRow.rubika_api_base || DEFAULT_RUBIKA_API_BASE,
          fetchFn
        });
        const nextStatus = sendRes.ok ? 'sent' : 'failed';
        const nextErr = sendRes.ok ? null : (sendRes.error || 'ارسال پیام ناموفق بود');
        await db.batch([
          { sql: 'UPDATE delivery_queue SET status=?,error=?,version=version+1,updated_at=? WHERE tenant_id=? AND id=?',
            params: [nextStatus, nextErr, now, ctx.tenant.id, row.id] },
          await audit(meta, ctx, 'sales.delivery_send', 'delivery_queue', row.id, { status: row.status },
            { status: nextStatus, channel: row.channel, target: row.target, externalMessageId: sendRes.externalMessageId || null, error: nextErr })
        ]);
        return { status: nextStatus, sent: sendRes.ok, error: nextErr, externalMessageId: sendRes.externalMessageId || null };
      }

      if (req.method === 'GET' && path === '/api/sales/messengers') {
        const bots = await getTenantBots(ctx.tenant.id);
        return json({ ok: true, bots: bots.public, liveSending: bots.liveSending });
      }

      const messengerMatch = path.match(/^\/api\/sales\/messengers\/(telegram|rubika)(?:\/(test|disconnect))?$/);
      if (messengerMatch) {
        const channel = messengerMatch[1];
        const subRoute = messengerMatch[2] || '';
        const isTestRoute = subRoute === 'test';
        const isDisconnectRoute = subRoute === 'disconnect';
        const chFa = channel === 'telegram' ? 'تلگرام' : 'روبیکا';

        if (req.method === 'PUT' && !subRoute) {
          const body = await readJson(req);
          requireObject(body, ['botToken', 'defaultTarget', 'rubikaApiBase', 'testConnection']);
          const existing = await db.first('SELECT * FROM tenant_messenger_bots WHERE tenant_id=? AND channel=?', [ctx.tenant.id, channel]);
          const incomingToken = body.botToken !== undefined && body.botToken !== null ? String(body.botToken).trim() : '';
          if (!existing && !incomingToken) err(400, 'validation', `توکن ربات ${chFa} لازم است`);
          if (incomingToken && (incomingToken.length < 10 || incomingToken.length > 300 || /\s/.test(incomingToken))) {
            err(400, 'validation', `فرمت توکن ربات ${chFa} معتبر نیست`);
          }
          let rubikaApiBase = existing?.rubika_api_base || DEFAULT_RUBIKA_API_BASE;
          if (channel === 'rubika' && body.rubikaApiBase !== undefined) {
            try { rubikaApiBase = validateRubikaApiBase(body.rubikaApiBase); }
            catch (e) { err(400, 'validation', e.message); }
          }
          const defaultTarget = body.defaultTarget !== undefined
            ? optionalText(body.defaultTarget, 120, 'مقصد پیش‌فرض')
            : (existing?.default_target || null);

          const plainToken = incomingToken || await cipher.decrypt(existing.bot_token_enc);
          const tokenEnc = incomingToken ? await cipher.encrypt(incomingToken) : existing.bot_token_enc;
          const tokenHint = incomingToken ? maskToken(incomingToken) : existing.token_hint;

          let status = existing?.status || 'configured';
          let botUsername = existing?.bot_username || null;
          let botDisplayName = existing?.bot_display_name || null;
          let lastTestedAt = existing?.last_tested_at || null;
          let lastTestOk = existing?.last_test_ok ? 1 : 0;
          let lastError = existing?.last_error || null;
          let testResult = null;

          if (body.testConnection !== false) {
            testResult = await testBotConnection({ channel, token: plainToken, rubikaApiBase, fetchFn });
            lastTestedAt = now;
            lastTestOk = testResult.ok ? 1 : 0;
            status = testResult.ok ? 'verified' : 'error';
            lastError = testResult.ok ? null : testResult.error;
            if (testResult.ok) {
              botUsername = testResult.botUsername || botUsername;
              botDisplayName = testResult.botDisplayName || botDisplayName;
            }
          }

          await db.batch([
            {
              sql: `INSERT INTO tenant_messenger_bots(tenant_id,channel,bot_token_enc,token_hint,bot_username,bot_display_name,default_target,rubika_api_base,status,last_tested_at,last_test_ok,last_error,updated_by,created_at,updated_at)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                ON CONFLICT(tenant_id,channel) DO UPDATE SET
                  bot_token_enc=excluded.bot_token_enc,
                  token_hint=excluded.token_hint,
                  bot_username=excluded.bot_username,
                  bot_display_name=excluded.bot_display_name,
                  default_target=excluded.default_target,
                  rubika_api_base=excluded.rubika_api_base,
                  status=excluded.status,
                  last_tested_at=excluded.last_tested_at,
                  last_test_ok=excluded.last_test_ok,
                  last_error=excluded.last_error,
                  updated_by=excluded.updated_by,
                  updated_at=excluded.updated_at`,
              params: [ctx.tenant.id, channel, tokenEnc, tokenHint, botUsername, botDisplayName, defaultTarget,
                channel === 'rubika' ? rubikaApiBase : null, status, lastTestedAt, lastTestOk, lastError,
                ctx.session.user_id, existing?.created_at || now, now]
            },
            await audit(meta, ctx, 'sales.bot_save', 'tenant_messenger_bots', channel,
              existing ? { status: existing.status, tokenHint: existing.token_hint } : null,
              { channel, status, tokenHint, botUsername, defaultTarget, lastTestOk: Boolean(lastTestOk) })
          ]);

          const saved = await db.first('SELECT * FROM tenant_messenger_bots WHERE tenant_id=? AND channel=?', [ctx.tenant.id, channel]);
          const message = testResult
            ? (testResult.ok
                ? `ربات ${chFa} (${botUsername || botDisplayName || tokenHint}) ذخیره و اتصال زنده تأیید شد`
                : `توکن ربات ${chFa} ذخیره شد اما تست اتصال ناموفق بود: ${testResult.error}`)
            : `تنظیمات ربات ${chFa} ذخیره شد`;
          return json({ ok: true, bot: publicBot(channel, saved), testResult, message });
        }

        if (req.method === 'POST' && isTestRoute) {
          const body = await readJson(req);
          requireObject(body, ['sendTestMessage', 'target']);
          const existing = await db.first('SELECT * FROM tenant_messenger_bots WHERE tenant_id=? AND channel=?', [ctx.tenant.id, channel]);
          if (!existing) err(404, 'not_found', `ابتدا توکن ربات ${chFa} را ثبت کنید`);
          const token = await cipher.decrypt(existing.bot_token_enc);
          const rubikaApiBase = existing.rubika_api_base || DEFAULT_RUBIKA_API_BASE;
          const meRes = await testBotConnection({ channel, token, rubikaApiBase, fetchFn });

          let messageSent = false;
          let sendErr = null;
          let finalOk = meRes.ok;
          let finalErr = meRes.ok ? null : meRes.error;

          if (meRes.ok && body.sendTestMessage) {
            const { profile } = await getSettings(ctx.tenant);
            const fallbackTarget = channel === 'telegram' ? profile.telegramChannel : profile.rubikaChannel;
            const target = optionalText(body.target, 120, 'مقصد تست') || existing.default_target || fallbackTarget;
            if (!target) err(400, 'validation', `برای ارسال پیام تست، مقصد (کانال یا شناسه ${chFa}) را وارد کنید`);
            const testText = `✅ تست اتصال زنده انبارفی\nکسب‌وکار: ${profile.brandName || profile.businessName}\nکانال: ${chFa}\nاتصال ربات آماده ارسال فاکتور است.`;
            const sRes = await sendBotMessage({ channel, token, target, text: testText, rubikaApiBase, fetchFn });
            messageSent = sRes.ok;
            sendErr = sRes.ok ? null : sRes.error;
            if (!sRes.ok) { finalOk = false; finalErr = sRes.error; }
          }

          await db.batch([
            {
              sql: 'UPDATE tenant_messenger_bots SET bot_username=?,bot_display_name=?,status=?,last_tested_at=?,last_test_ok=?,last_error=?,updated_by=?,updated_at=? WHERE tenant_id=? AND channel=?',
              params: [meRes.botUsername || existing.bot_username, meRes.botDisplayName || existing.bot_display_name,
                finalOk ? 'verified' : 'error', now, finalOk ? 1 : 0, finalErr, ctx.session.user_id, now, ctx.tenant.id, channel]
            },
            await audit(meta, ctx, 'sales.bot_test', 'tenant_messenger_bots', channel, null,
              { channel, verified: meRes.ok, messageSent, error: finalErr })
          ]);
          const updated = await db.first('SELECT * FROM tenant_messenger_bots WHERE tenant_id=? AND channel=?', [ctx.tenant.id, channel]);
          const message = !meRes.ok
            ? `تست اتصال ربات ${chFa} ناموفق بود: ${meRes.error}`
            : (body.sendTestMessage
                ? (messageSent ? `پیام تست با موفقیت در ${chFa} ارسال شد` : `ربات متصل است اما ارسال پیام تست ناموفق بود: ${sendErr}`)
                : `اتصال زنده ربات ${chFa} (${updated.bot_username || updated.bot_display_name || ''}) برقرار است`);
          return json({ ok: true, verified: meRes.ok, messageSent, bot: publicBot(channel, updated), error: finalErr, message });
        }

        if (req.method === 'POST' && isDisconnectRoute) {
          const existing = await db.first('SELECT * FROM tenant_messenger_bots WHERE tenant_id=? AND channel=?', [ctx.tenant.id, channel]);
          if (!existing) err(404, 'not_found', `ربات ${chFa} ثبت نشده است`);
          await db.batch([
            { sql: 'DELETE FROM tenant_messenger_bots WHERE tenant_id=? AND channel=?', params: [ctx.tenant.id, channel] },
            await audit(meta, ctx, 'sales.bot_delete', 'tenant_messenger_bots', channel, { tokenHint: existing.token_hint }, null)
          ]);
          return json({ ok: true, bot: publicBot(channel, null), message: `اتصال ربات ${chFa} حذف شد` });
        }
      }

      // ---- delivery queue (queued or live send via connected Telegram/Rubika bot) ----
      if (req.method === 'GET' && path === '/api/sales/deliveries') {
        const [rows, bots] = await Promise.all([
          db.all('SELECT * FROM delivery_queue WHERE tenant_id=? ORDER BY created_at DESC LIMIT 100', [ctx.tenant.id]),
          getTenantBots(ctx.tenant.id)
        ]);
        return json({ ok: true, items: rows.map(r => ({ id: r.id, kind: r.kind, channel: r.channel, target: r.target,
          referenceType: r.reference_type, referenceId: r.reference_id, payloadText: r.payload_text,
          status: r.status, error: r.error, createdAt: r.created_at, updatedAt: r.updated_at })),
          liveSending: bots.liveSending,
          bots: bots.public,
          note: bots.liveSending
            ? 'ارسال زنده از طریق ربات متصل‌شده فعال است و می‌توانید هر پیام صف را با یک کلیک ارسال کنید'
            : 'برای ارسال زنده، ابتدا از ویزارد اتصال ربات توکن تلگرام یا روبیکا را ثبت و تست کنید' });
      }
      if (req.method === 'POST' && path === '/api/sales/deliveries') {
        const body = await readJson(req);
        requireObject(body, ['kind','channel','target','referenceType','referenceId','payloadText','sendNow']);
        if (!['invoice', 'daily_report'].includes(body.kind)) err(400, 'validation', 'نوع ارسال معتبر نیست');
        if (!['telegram', 'rubika'].includes(body.channel)) err(400, 'validation', 'کانال ارسال معتبر نیست');
        const target = cleanText(body.target, 2, 120, 'مقصد ارسال');
        const payloadText = cleanText(body.payloadText, 1, 4000, 'متن ارسال');
        const id = uuid();
        await db.batch([{ sql: `INSERT INTO delivery_queue(tenant_id,id,kind,channel,target,reference_type,reference_id,payload_text,status,version,created_by,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?,?,'queued',1,?,?,?)`, params: [ctx.tenant.id, id, body.kind, body.channel, target,
          optionalText(body.referenceType, 60, 'نوع مرجع'), optionalText(body.referenceId, 80, 'شناسه مرجع'),
          payloadText, ctx.session.user_id, now, now] },
          await audit(meta, ctx, 'sales.delivery_queue', 'delivery_queue', id, null,
            { kind: body.kind, channel: body.channel, target, status: 'queued', sendNow: Boolean(body.sendNow) })]);
        if (body.sendNow) {
          const row = await db.first('SELECT * FROM delivery_queue WHERE tenant_id=? AND id=?', [ctx.tenant.id, id]);
          const resSend = await dispatchDeliveryRow(row);
          const chFa = body.channel === 'telegram' ? 'تلگرام' : 'روبیکا';
          return json({ ok: true, id, status: resSend.status, sent: resSend.sent, error: resSend.error || null,
            message: resSend.sent
              ? `پیام با موفقیت از طریق ربات ${chFa} ارسال شد`
              : (resSend.error || `ارسال زنده در ${chFa} ناموفق بود و در صف نگهداری شد`) }, 201);
        }
        return json({ ok: true, id, status: 'queued', sent: false,
          message: 'درخواست ارسال در صف ثبت شد؛ هر زمان می‌توانید از بخش ارسال‌ها آن را زنده بفرستید' }, 201);
      }
      const deliverySendMatch = path.match(/^\/api\/sales\/deliveries\/([^/]+)\/send$/);
      if (req.method === 'POST' && deliverySendMatch) {
        const id = deliverySendMatch[1];
        const row = await db.first('SELECT * FROM delivery_queue WHERE tenant_id=? AND id=?', [ctx.tenant.id, id]);
        if (!row) err(404, 'not_found', 'آیتم صف ارسال پیدا نشد');
        if (row.status === 'sent') err(409, 'already_sent', 'این پیام قبلاً با موفقیت ارسال شده است');
        const resSend = await dispatchDeliveryRow(row);
        const updated = await db.first('SELECT * FROM delivery_queue WHERE tenant_id=? AND id=?', [ctx.tenant.id, id]);
        const chFa = row.channel === 'telegram' ? 'تلگرام' : 'روبیکا';
        return json({
          ok: true,
          item: { id: updated.id, kind: updated.kind, channel: updated.channel, target: updated.target,
            referenceType: updated.reference_type, referenceId: updated.reference_id, payloadText: updated.payload_text,
            status: updated.status, error: updated.error, createdAt: updated.created_at, updatedAt: updated.updated_at },
          status: resSend.status,
          sent: resSend.sent,
          error: resSend.error || null,
          message: resSend.sent
            ? `پیام با موفقیت به ${chFa} ارسال شد`
            : (resSend.error || `ارسال پیام در ${chFa} ناموفق بود`)
        });
      }

      // ---- Phase 4: Daily report preview & manual live dispatch ----
      if (req.method === 'GET' && path === '/api/sales/reports/daily') {
        const dateParam = optionalText(url.searchParams.get('date'), 20, 'تاریخ گزارش');
        const dateIso = dateParam ? parseDate(dateParam, 'تاریخ گزارش', true) : tehranNowParts().dateIso;
        const [report, bots] = await Promise.all([
          buildDailyReport(ctx.tenant, dateIso),
          getTenantBots(ctx.tenant.id)
        ]);
        return json({ ok: true, ...report, bots: bots.public, liveSending: bots.liveSending });
      }
      if (req.method === 'POST' && path === '/api/sales/reports/daily/send') {
        const body = await readJson(req);
        requireObject(body, ['channel', 'target', 'date', 'sendNow']);
        const reqCh = body.channel || 'all';
        if (!['telegram', 'rubika', 'all'].includes(reqCh)) err(400, 'validation', 'کانال ارسال معتبر نیست');
        const dateIso = body.date ? parseDate(body.date, 'تاریخ گزارش', true) : tehranNowParts().dateIso;
        const sendNow = body.sendNow !== false;
        const [report, bots, settingsObj] = await Promise.all([
          buildDailyReport(ctx.tenant, dateIso),
          getTenantBots(ctx.tenant.id),
          getSettings(ctx.tenant)
        ]);
        const profile = settingsObj.profile;

        let channels = reqCh === 'all'
          ? ['telegram', 'rubika'].filter(ch => bots.raw[ch])
          : [reqCh];
        if (!channels.length) {
          err(400, 'not_configured', 'هیچ ربات تلگرام یا روبیکایی متصل نیست؛ ابتدا از بخش ارسال‌ها ویزارد ربات را تنظیم کنید');
        }

        const outcomes = [];
        for (const ch of channels) {
          const chFa = ch === 'telegram' ? 'تلگرام' : 'روبیکا';
          const botRow = bots.raw[ch];
          const fallbackTarget = ch === 'telegram' ? profile.telegramChannel : profile.rubikaChannel;
          const target = (reqCh !== 'all' && body.target ? optionalText(body.target, 120, 'مقصد ارسال') : null)
            || botRow?.default_target || fallbackTarget;
          if (!target) {
            if (reqCh !== 'all') err(400, 'validation', `مقصد پیش‌فرض ${chFa} مشخص نشده است`);
            outcomes.push({ channel: ch, status: 'failed', sent: false, error: `مقصد پیش‌فرض ${chFa} تنظیم نشده است` });
            continue;
          }
          const id = uuid();
          await db.batch([
            {
              sql: `INSERT INTO delivery_queue(tenant_id,id,kind,channel,target,reference_type,reference_id,payload_text,status,version,created_by,created_at,updated_at)
                VALUES (?,?,?,?,?,?,?,?,'queued',1,?,?,?)`,
              params: [ctx.tenant.id, id, 'daily_report', ch, target, 'daily_report', dateIso, report.text, ctx.session.user_id, now, now]
            },
            await audit(meta, ctx, 'sales.delivery_queue', 'delivery_queue', id, null,
              { kind: 'daily_report', channel: ch, target, dateIso, sendNow })
          ]);
          if (sendNow) {
            const row = await db.first('SELECT * FROM delivery_queue WHERE tenant_id=? AND id=?', [ctx.tenant.id, id]);
            const resSend = await dispatchDeliveryRow(row);
            outcomes.push({ channel: ch, id, target, ...resSend });
          } else {
            outcomes.push({ channel: ch, id, target, status: 'queued', sent: false, error: null });
          }
        }

        const sentCount = outcomes.filter(x => x.sent).length;
        const firstErr = outcomes.find(x => x.error)?.error || null;
        const message = !sendNow
          ? 'گزارش روزانه در صف ارسال ثبت شد'
          : (sentCount > 0
              ? `گزارش روزانه با موفقیت به ${faDigits(sentCount)} کانال ارسال شد`
              : (firstErr || 'ارسال زنده گزارش روزانه ناموفق بود'));
        return json({ ok: true, dateIso, outcomes, sentCount, message }, 201);
      }

      err(404, 'not_found', 'مسیر فروش و مشتری پیدا نشد');
    };
    return req.method === 'GET' ? execute() : withLock(`tenant:${ctx.tenant.id}`, execute);
  }

  return { handle, tenantSummary, runScheduledDailyReports };
}
