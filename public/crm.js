// ============================================================
// crm.js — هوشمندی مشتریان
// فاز ۴.۸.۱ — خط زمانی مشتری
// ============================================================

// ─────────────────────────────────────────
// ۱) ساخت لیست رویدادها
// ─────────────────────────────────────────
export function buildCustomerTimeline(customerId, state) {
  const events = [];
  const customer = state.customers.find(c => c.id === customerId);
  if (!customer) return events;

  // فاکتورها
  state.invoices
    .filter(i => i.customer_id === customerId && i.status === 'issued')
    .forEach(inv => {
      events.push({
        kind: 'invoice',
        date_iso: inv.date_iso,
        created_at: inv.created_at || inv.date_iso,
        data: inv
      });
    });

  // پرداخت‌ها
  state.payments
    .filter(p => p.customer_id === customerId)
    .forEach(p => {
      events.push({
        kind: 'payment',
        date_iso: p.date_iso,
        created_at: p.created_at || p.date_iso,
        data: p
      });
    });

  // بدهی اول دوره
  (state.openingBalances[customerId] || []).forEach(b => {
    events.push({
      kind: 'opening_balance',
      date_iso: b.date,
      created_at: b.created_at || b.date,
      data: b
    });
  });

  // ثبت مشتری
  if (customer.created_at) {
    events.push({
      kind: 'customer_created',
      date_iso: customer.created_at.slice(0, 10),
      created_at: customer.created_at,
      data: customer
    });
  }

  // مرتب‌سازی جدید → قدیم
  events.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  return events;
}

// ─────────────────────────────────────────
// ۲) گروه‌بندی بر اساس بازه‌ی زمانی
// ─────────────────────────────────────────
export function groupByDateRange(events) {
  const groups = [
    { key: 'today',     label: 'امروز',     events: [] },
    { key: 'yesterday', label: 'دیروز',     events: [] },
    { key: 'week',      label: '۷ روز اخیر', events: [] },
    { key: 'month',     label: '۳۰ روز اخیر', events: [] },
    { key: 'older',     label: 'قدیمی‌تر',   events: [] }
  ];
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startYesterday = new Date(startToday); startYesterday.setDate(startYesterday.getDate() - 1);
  const startWeek = new Date(startToday); startWeek.setDate(startWeek.getDate() - 7);
  const startMonth = new Date(startToday); startMonth.setDate(startMonth.getDate() - 30);

  events.forEach(ev => {
    const d = ev.date_iso ? new Date(ev.date_iso) : null;
    if (!d || isNaN(d.getTime())) { groups[4].events.push(ev); return; }
    if (d >= startToday) groups[0].events.push(ev);
    else if (d >= startYesterday) groups[1].events.push(ev);
    else if (d >= startWeek) groups[2].events.push(ev);
    else if (d >= startMonth) groups[3].events.push(ev);
    else groups[4].events.push(ev);
  });

  return groups.filter(g => g.events.length > 0);
}

// ─────────────────────────────────────────
// ۳) رندر HTML کامل
// ─────────────────────────────────────────
export function renderTimelineHtml(customerId, h) {
  const { state, esc, faNum, toFa, paymentMethodLabel, paymentMethodIcon,
          paymentTypeLabel, customerBalance } = h;

  const events = buildCustomerTimeline(customerId, state);
  const groups = groupByDateRange(events);

  // خلاصه
  const bal = customerBalance(customerId);
  const invoices = state.invoices.filter(i =>
    i.customer_id === customerId && i.status === 'issued'
  );
  const lastInvoice = [...invoices]
    .filter(i => i.date_iso)
    .sort((a, b) => (b.date_iso || '').localeCompare(a.date_iso || ''))[0];

  const lastPurchaseText = lastInvoice
    ? `آخرین خرید: ${toFa(lastInvoice.date_iso)}`
    : 'بدون خرید';

  const summaryHtml = `
    <div class="timeline-summary">
      <div class="timeline-summary-row">
        <span><i class="ph ph-receipt"></i> تعداد فاکتور</span>
        <b>${faNum(invoices.length)}</b>
      </div>
      <div class="timeline-summary-row">
        <span><i class="ph ph-shopping-bag"></i> مجموع خرید</span>
        <b>${faNum(bal.invoices)} ت</b>
      </div>
      <div class="timeline-summary-row">
        <span><i class="ph ph-coins"></i> مجموع پرداخت</span>
        <b style="color:var(--success)">${faNum(bal.paid)} ت</b>
      </div>
      <div class="timeline-summary-row total">
        <span><i class="ph ph-wallet"></i> مانده حساب</span>
        <b style="color:${bal.balance > 0 ? 'var(--danger)' : 'var(--success)'}">
          ${faNum(Math.abs(bal.balance))} ${bal.balance > 0 ? 'بدهکار' : 'بستانکار'}
        </b>
      </div>
      <div class="timeline-summary-hint">${lastPurchaseText}</div>
    </div>`;

  if (!events.length) {
    return summaryHtml + `
      <div class="empty-state" style="padding:30px">
        <i class="ph ph-clock-counter-clockwise"></i>
        هنوز رویدادی برای این مشتری ثبت نشده
      </div>`;
  }

  const groupsHtml = groups.map(g => `
    <div class="timeline-group">
      <div class="timeline-group-title">${g.label}</div>
      <div class="timeline-list">
        ${g.events.map(ev => renderEventHtml(ev, h)).join('')}
      </div>
    </div>`).join('');

  return summaryHtml + groupsHtml;
}

// ─────────────────────────────────────────
// ۴) رندر یک رویداد
// ─────────────────────────────────────────
function renderEventHtml(ev, h) {
  const { esc, faNum, toFa, paymentMethodLabel, paymentMethodIcon,
          paymentTypeLabel, state } = h;
  const d = ev.data;

  if (ev.kind === 'invoice') {
    const items = state.invoiceItems[d.id] || [];
    const remain = Math.max(0, (d.final || 0) - (d.paid_amount || 0));
    return `
      <div class="timeline-item timeline-item-invoice">
        <div class="timeline-icon"><i class="ph ph-receipt"></i></div>
        <div class="timeline-body">
          <div class="timeline-title">فاکتور #${faNum(d.no)}</div>
          <div class="timeline-sub">
            ${faNum(items.length)} قلم • ${paymentTypeLabel(d.payment_type)}
            ${d.payment_type !== 'cash' && remain > 0 ? ` • مانده: ${faNum(remain)} ت` : ''}
          </div>
          <div class="timeline-meta">${toFa(d.date_iso)}</div>
        </div>
        <div class="timeline-amount">${faNum(d.final)} ت</div>
      </div>`;
  }

  if (ev.kind === 'payment') {
    const isRefund = d.type === 'refund';
    return `
      <div class="timeline-item timeline-item-payment">
        <div class="timeline-icon">
          <i class="ph ${isRefund ? 'ph-arrow-u-up-left' : 'ph-coins'}"></i>
        </div>
        <div class="timeline-body">
          <div class="timeline-title">${isRefund ? 'برگشت پرداخت' : 'پرداخت'}</div>
          <div class="timeline-sub">
            <i class="ph ${paymentMethodIcon(d.method)}"></i> ${paymentMethodLabel(d.method)}
            ${d.invoice_id ? ' • بابت فاکتور' : ' • علی‌الحساب'}
            ${d.check_no ? ` • چک: ${esc(d.check_no)}` : ''}
          </div>
          <div class="timeline-meta">${toFa(d.date_iso)}</div>
        </div>
        <div class="timeline-amount" style="color:${isRefund ? 'var(--danger)' : 'var(--success)'}">
          ${isRefund ? '−' : '+'}${faNum(d.amount)} ت
        </div>
      </div>`;
  }

  if (ev.kind === 'opening_balance') {
    return `
      <div class="timeline-item timeline-item-ob">
        <div class="timeline-icon"><i class="ph ph-hourglass"></i></div>
        <div class="timeline-body">
          <div class="timeline-title">بدهی اول دوره</div>
          <div class="timeline-sub">${esc(d.description || 'بدون توضیح')}</div>
          <div class="timeline-meta">${toFa(d.date)}</div>
        </div>
        <div class="timeline-amount" style="color:var(--danger)">+${faNum(d.amount)} ت</div>
      </div>`;
  }

  if (ev.kind === 'customer_created') {
    return `
      <div class="timeline-item timeline-item-created">
        <div class="timeline-icon"><i class="ph ph-user-plus"></i></div>
        <div class="timeline-body">
          <div class="timeline-title">مشتری ثبت شد</div>
          <div class="timeline-sub">${esc(d.name || '')}</div>
          <div class="timeline-meta">${toFa(d.created_at?.slice(0, 10))}</div>
        </div>
      </div>`;
  }

  return '';
}
// ============================================================
// فاز ۴.۸.۲ — یادآورها (Reminders)
// ============================================================

export const REMINDER_TYPES = [
  { value: 'followup', label: 'پیگیری',  icon: 'ph-phone-call' },
  { value: 'call',     label: 'تماس',     icon: 'ph-phone' },
  { value: 'visit',    label: 'ویزیت',    icon: 'ph-map-pin' },
  { value: 'payment',  label: 'پرداخت',   icon: 'ph-coins' },
  { value: 'order',    label: 'سفارش',    icon: 'ph-shopping-cart' },
  { value: 'other',    label: 'سایر',     icon: 'ph-dots-three' }
];

export const REMINDER_PRIORITIES = [
  { value: 'low',    label: 'کم',      color: 'var(--muted)' },
  { value: 'normal', label: 'معمولی',  color: 'var(--primary)' },
  { value: 'high',   label: 'بالا',     color: 'var(--warn)' },
  { value: 'urgent', label: 'فوری',    color: 'var(--danger)' }
];

export function reminderTypeInfo(v) {
  return REMINDER_TYPES.find(t => t.value === v) || REMINDER_TYPES[0];
}
export function reminderPriorityInfo(v) {
  return REMINDER_PRIORITIES.find(p => p.value === v) || REMINDER_PRIORITIES[1];
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  d.setHours(0, 0, 0, 0);
  return Math.round((d - today) / 86400000);
}

export function renderRemindersTabHtml(customerId, h) {
  const { state, faNum } = h;
  const list = (state.reminders || [])
    .filter(r => r.customer_id === customerId)
    .sort((a, b) => {
      if (a.status !== b.status) {
        if (a.status === 'pending') return -1;
        if (b.status === 'pending') return 1;
      }
      return (a.due_date || '').localeCompare(b.due_date || '');
    });

  const pendingCount = list.filter(r => r.status === 'pending').length;

  const listHtml = !list.length
    ? `<div class="empty-state" style="padding:30px">
        <i class="ph ph-bell-slash"></i>
        هنوز یادآوری ثبت نشده
      </div>`
    : `<div class="reminders-list">${list.map(r => renderReminderCard(r, h)).join('')}</div>`;

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <div style="font-size:12.5px;color:var(--muted);font-weight:700">
        ${pendingCount > 0 ? `${faNum(pendingCount)} یادآور در انتظار` : 'همه انجام شده'}
      </div>
    </div>
    <button class="btn-save" id="addReminderBtn" style="margin-bottom:14px">
      <i class="ph ph-plus"></i> افزودن یادآور
    </button>
    ${listHtml}`;
}

function renderReminderCard(r, h) {
  const { esc, faNum, toFa } = h;
  const typeInfo = reminderTypeInfo(r.type);
  const prioInfo = reminderPriorityInfo(r.priority);
  const days = daysUntil(r.due_date);
  const isDone = r.status === 'done';
  const isOverdue = !isDone && days !== null && days < 0;
  const isToday = !isDone && days === 0;
  const isTomorrow = !isDone && days === 1;

  let dueBadge = '';
  if (isDone) {
    dueBadge = `<span class="rem-badge done"><i class="ph ph-check-circle"></i> انجام شده</span>`;
  } else if (isOverdue) {
    dueBadge = `<span class="rem-badge overdue"><i class="ph ph-warning"></i> ${faNum(Math.abs(days))} روز گذشته</span>`;
  } else if (isToday) {
    dueBadge = `<span class="rem-badge today"><i class="ph ph-bell-ringing"></i> امروز</span>`;
  } else if (isTomorrow) {
    dueBadge = `<span class="rem-badge soon"><i class="ph ph-bell"></i> فردا</span>`;
  } else if (days !== null) {
    dueBadge = `<span class="rem-badge"><i class="ph ph-calendar"></i> ${faNum(days)} روز مانده</span>`;
  }

  return `
    <div class="reminder-card ${isDone ? 'done' : ''} ${isOverdue ? 'overdue' : ''}" data-rem-id="${r.id}">
      <div class="reminder-header">
        <div class="reminder-icon" style="color:${prioInfo.color}">
          <i class="ph ${typeInfo.icon}"></i>
        </div>
        <div class="reminder-title-wrap">
          <div class="reminder-title ${isDone ? 'done' : ''}">${esc(r.title)}</div>
          <div class="reminder-sub">
            <span class="rem-type">${typeInfo.label}</span>
            ${dueBadge}
          </div>
        </div>
        <div class="reminder-actions">
          ${!isDone ? `<button class="btn-icon" data-rem-done="${r.id}" title="انجام شد"><i class="ph ph-check"></i></button>` : ''}
          <button class="btn-icon cardex" data-rem-edit="${r.id}" title="ویرایش"><i class="ph ph-pencil"></i></button>
          <button class="btn-icon danger" data-rem-del="${r.id}" title="حذف"><i class="ph ph-trash"></i></button>
        </div>
      </div>
      ${r.description ? `<div class="reminder-desc">${esc(r.description)}</div>` : ''}
      <div class="reminder-meta">
        <i class="ph ph-calendar"></i> ${toFa(r.due_date)}
      </div>
    </div>`;
}