const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');

function backup(relPath) {
  const full = path.join(__dirname, '..', relPath);
  if (fs.existsSync(full)) {
    const safeName = relPath.replace(/[\\\/]/g, '_');
    fs.copyFileSync(full, path.join(backupDir, safeName + '.' + ts + '.bak'));
    console.log('💾 ' + relPath);
  }
}

const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

backup('public/index.html');
backup('public/app2.js');

let html = fs.readFileSync(htmlPath, 'utf8');
let app = fs.readFileSync(appPath, 'utf8');
let changes = 0;

// ═══════════════════════════════════════════
// ۱. دکمه مرجوعی در HTML
// ═══════════════════════════════════════════
const btnMarker = '<button id="quickInvoiceBtn" class="btn-add" style="background:linear-gradient(135deg,#fbbf24,#d97706)"><i class="ph ph-lightning"></i> سریع</button>';
if (!html.includes('returnInvoiceBtn')) {
  html = html.replace(btnMarker, btnMarker + '\n    <button id="returnInvoiceBtn" class="btn-add" style="background:linear-gradient(135deg,#ef4444,#dc2626)"><i class="ph ph-arrow-u-down-left"></i> مرجوعی</button>');
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('✅ ۱. دکمه مرجوعی اضافه شد');
  changes++;
}

// ═══════════════════════════════════════════
// ۲. کدهای مرجوعی و بدهی
// ═══════════════════════════════════════════
if (!app.includes('__returnInjected')) {
  const returnCode = `
// ═══════════════════════════════════════════════════════════
// مرجوعی (Return Invoice) — fix-100
// ═══════════════════════════════════════════════════════════
window.__returnInjected = true;

function startReturn() {
  const html = \`
    <div class="form-group">
      <label>نوع مرجوعی</label>
      <select id="retType" class="form-input">
        <option value="return_sale">مرجوعی از مشتری (فروش)</option>
        <option value="return_purchase">مرجوعی به تأمین‌کننده (خرید)</option>
      </select>
    </div>
    <div class="form-group">
      <label>فاکتور اصلی *</label>
      <select id="retInvoiceId" class="form-input">
        <option value="">— انتخاب فاکتور —</option>
      </select>
    </div>
    <button id="retNextBtn" class="btn-save" style="margin-top:10px"><i class="ph ph-arrow-left"></i> ادامه</button>
  \`;
  openModal('انتخاب فاکتور برای مرجوعی', html);
  
  const retType = document.getElementById('retType');
  const retInv = document.getElementById('retInvoiceId');
  
  const updateInvoices = () => {
    const type = retType.value;
    const mainType = type === 'return_sale' ? 'sale' : 'purchase';
    const list = state.invoices.filter(i => i.type === mainType && i.status === 'issued');
    retInv.innerHTML = '<option value="">— انتخاب فاکتور —</option>' + 
      list.map(i => \`<option value="\${i.id}">#\${faNum(i.no)} - \${esc(i.customer_name || '—')} - \${faNum(i.final)} ت</option>\`).join('');
  };
  
  retType.addEventListener('change', updateInvoices);
  updateInvoices();
  
  document.getElementById('retNextBtn').addEventListener('click', () => {
    const invId = retInv.value;
    if (!invId) { toast('فاکتور را انتخاب کن'); return; }
    const origInv = state.invoices.find(i => i.id === invId);
    if (!origInv) return;
    
    closeModal();
    setTimeout(() => openReturnBuilder(origInv, retType.value), 200);
  });
}

function openReturnBuilder(origInv, returnType) {
  const items = invoiceItemsOf(origInv.id);
  const isSale = returnType === 'return_sale';
  
  const html = \`
    <div class="inv-section" style="border-inline-start:3px solid #ef4444">
      <div class="inv-section-title" style="color:#dc2626">
        <i class="ph ph-arrow-u-down-left"></i> \${isSale ? 'مرجوعی از مشتری' : 'مرجوعی به تأمین‌کننده'}
      </div>
      <div style="font-size:13px;margin-bottom:10px;color:var(--muted-dark)">
        بابت فاکتور #\${faNum(origInv.no)} - \${esc(origInv.customer_name || '—')}
      </div>
    </div>

    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-list"></i> انتخاب اقلام برای مرجوعی</div>
      <div id="retItems"></div>
      <div class="inv-totals" style="background:transparent;padding:0;margin-top:10px">
        <div class="inv-totals-row final"><span>مبلغ مرجوعی</span><b id="retTotal">۰ ت</b></div>
      </div>
    </div>

    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-warehouse"></i> انبار</div>
      <select id="retWarehouse" class="form-input">
        \${state.warehouses.map(w => \`<option value="\${w.id}" \${origInv.warehouse_id === w.id ? 'selected' : ''}>\${esc(w.name)}</option>\`).join('')}
      </select>
    </div>

    <button id="retSaveBtn" class="btn-save" style="background:linear-gradient(135deg,#ef4444,#dc2626)">
      <i class="ph ph-floppy-disk"></i> ثبت مرجوعی
    </button>
    <button id="retCancelBtn" class="btn-secondary">انصراف</button>
  \`;
  
  openModal('ثبت مرجوعی', html);
  
  const itemsBox = document.getElementById('retItems');
  itemsBox.innerHTML = items.map((it, idx) => \`
    <div class="inv-item" style="margin-bottom:8px">
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-bottom:6px">
        <input type="checkbox" class="ret-check" data-idx="\${idx}" style="width:18px;height:18px">
        <span style="font-weight:800">\${esc(it.product_name)}</span>
      </label>
      <div class="inv-item-fields" style="opacity:0.4;pointer-events:none" id="ret-fields-\${idx}">
        <div><label>مقدار (از \${faNumD(it.qty)} \${esc(it.unit)})</label>
          <input type="text" inputmode="decimal" class="ret-qty" data-idx="\${idx}" value="0">
        </div>
        <div><label>قیمت واحد</label>
          <input type="text" value="\${faNum(it.piece_price)}" readonly disabled>
        </div>
      </div>
    </div>
  \`).join('');
  
  const updateTotal = () => {
    let total = 0;
    document.querySelectorAll('.ret-check').forEach(cb => {
      if (cb.checked) {
        const idx = Number(cb.dataset.idx);
        const qtyInput = document.querySelector('.ret-qty[data-idx="' + idx + '"]');
        const qty = parseNum(qtyInput.value);
        if (qty > 0) total += qty * (items[idx].piece_price || 0);
      }
    });
    document.getElementById('retTotal').textContent = faNum(total) + ' ت';
  };
  
  document.querySelectorAll('.ret-check').forEach(cb => {
    cb.addEventListener('change', (e) => {
      const idx = Number(e.target.dataset.idx);
      const fields = document.getElementById('ret-fields-' + idx);
      if (e.target.checked) {
        fields.style.opacity = '1';
        fields.style.pointerEvents = 'auto';
        const qtyInput = document.querySelector('.ret-qty[data-idx="' + idx + '"]');
        qtyInput.value = items[idx].qty;
        updateTotal();
      } else {
        fields.style.opacity = '0.4';
        fields.style.pointerEvents = 'none';
        document.querySelector('.ret-qty[data-idx="' + idx + '"]').value = '0';
        updateTotal();
      }
    });
  });
  
  document.querySelectorAll('.ret-qty').forEach(inp => {
    inp.addEventListener('input', updateTotal);
  });
  
  document.getElementById('retCancelBtn').addEventListener('click', closeModal);
  
  document.getElementById('retSaveBtn').addEventListener('click', async () => {
    const whId = document.getElementById('retWarehouse').value;
    const retItems = [];
    let total = 0;
    
    document.querySelectorAll('.ret-check').forEach(cb => {
      if (cb.checked) {
        const idx = Number(cb.dataset.idx);
        const qty = parseNum(document.querySelector('.ret-qty[data-idx="' + idx + '"]').value);
        if (qty > 0) {
          const orig = items[idx];
          const finalTotal = qty * (orig.piece_price || 0);
          retItems.push({
            id: newId(), product_id: orig.product_id, product_name: orig.product_name,
            unit: orig.unit, qty: qty, piece_qty: qty, piece_price: orig.piece_price,
            price: orig.piece_price, total: finalTotal, final_total: finalTotal,
            total_before_discount: finalTotal, discount_amount: 0
          });
          total += finalTotal;
        }
      }
    });
    
    if (retItems.length === 0) { toast('حداقل یک کالا انتخاب کن'); return; }
    
    const btn = document.getElementById('retSaveBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> ثبت...';
    
    const invoiceId = newId();
    const invoiceNo = nextInvoiceNo();
    const now = new Date();
    
    const invoice = {
      id: invoiceId, no: invoiceNo, type: returnType,
      related_invoice_id: origInv.id,
      customer_id: origInv.customer_id, customer_name: origInv.customer_name,
      warehouse_id: whId, date_fa: now.toLocaleDateString('fa-IR'), date_iso: todayISO(),
      sum: total, discount: 0, tax: 0, final: total, paid_amount: 0,
      payment_type: 'cash', due_date: null, status: 'issued',
      note: 'مرجوعی بابت فاکتور #' + origInv.no,
      created_by: state.user?.id || null
    };
    
    const stockOps = retItems.map(it => ({
      product_id: it.product_id, warehouse_id: whId,
      delta: isSale ? it.qty : -it.qty
    }));
    
    const res = await pushOp({
      type: 'invoice_upsert',
      payload: { invoice, items: retItems },
      stockOps
    });
    
    if (res.error) {
      toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || ''), 'error');
      btn.disabled = false;
      btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ثبت مرجوعی';
      return;
    }
    
    toast('<i class="ph ph-check-circle"></i> مرجوعی ثبت شد', 'success');
    closeModal();
    renderInvoices();
  });
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#returnInvoiceBtn')) {
    startReturn();
  }
});

// ═══════════════════════════════════════════════════════════
// باکس بدهی نهایی
// ═══════════════════════════════════════════════════════════
function renderCustomerDebtInForm(customerId, currentTotal) {
  const cust = state.customers.find(x => x.id === customerId);
  if (!cust) return;
  const bal = customerBalance(customerId);
  const newTotal = bal.balance + currentTotal;
  const isOverLimit = cust.credit_limit > 0 && newTotal > cust.credit_limit;
  
  const html = '<div style="margin-top:12px;padding:12px;border-radius:12px;font-size:13px;border:1.5px solid ' + (isOverLimit ? '#dc2626' : '#3b82f6') + ';background:' + (isOverLimit ? 'rgba(220,38,38,.05)' : 'rgba(59,130,246,.05)') + '">' +
      '<div style="font-weight:800;margin-bottom:8px;color:' + (isOverLimit ? '#dc2626' : '#1e293b') + '"><i class="ph ph-chart-bar"></i> وضعیت حساب مشتری</div>' +
      '<div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>بدهی قبلی:</span><b>' + faNum(bal.balance) + ' ت</b></div>' +
      '<div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>این فاکتور:</span><b>' + faNum(currentTotal) + ' ت</b></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px dashed rgba(0,0,0,.1)"><span>بدهی کل:</span><b style="font-size:15px">' + faNum(newTotal) + ' ت</b></div>' +
      (isOverLimit ? '<div style="margin-top:8px;color:#dc2626;font-weight:800;font-size:12px"><i class="ph ph-warning"></i> از سقف اعتبار عبور کرد!</div>' : '') +
    '</div>';
  
  const box = document.getElementById('invCustomerDebtBox');
  if (box) box.innerHTML = html;
}
`;

  app += returnCode;
  console.log('✅ ۲. کدهای مرجوعی و بدهی اضافه شد');
  changes++;
}

// ═══════════════════════════════════════════
// ۳. اصلاح customerBalance (با احتساب مرجوعی)
// ═══════════════════════════════════════════
const cbStart = app.indexOf('function customerBalance(customerId) {');
if (cbStart !== -1) {
  let depth = 0, i = cbStart, foundStart = false, cbEnd = -1;
  while (i < app.length) {
    if (app[i] === '{') { depth++; foundStart = true; }
    else if (app[i] === '}') {
      depth--;
      if (foundStart && depth === 0) { cbEnd = i + 1; break; }
    }
    i++;
  }
  
  if (cbEnd !== -1) {
    const newCB = `function customerBalance(customerId) {
  const balances = state.openingBalances[customerId] || [];
  const opening = balances.reduce((s, b) => s + (Number(b.amount) || 0), 0);

  const invs = state.invoices.filter(i => i.customer_id === customerId && i.type === 'sale' && i.status === 'issued');
  const invoicesSum = invs.reduce((s, i) => s + (Number(i.final) || 0), 0);
  const invoicePaid = invs.reduce((s, i) => s + (Number(i.paid_amount) || 0), 0);

  const returns = state.invoices.filter(i => i.customer_id === customerId && i.type === 'return_sale' && i.status === 'issued');
  const returnsSum = returns.reduce((s, i) => s + (Number(i.final) || 0), 0);

  const paymentList = state.payments.filter(p => p.customer_id === customerId);
  const paymentsSum = paymentList.reduce((s, p) => {
    const t = p.type || 'receive';
    if (t === 'receive') return s + (Number(p.amount) || 0);
    if (t === 'refund')  return s - (Number(p.amount) || 0);
    return s;
  }, 0);

  const paid = invoicePaid + paymentsSum;
  return {
    opening: opening,
    invoices: invoicesSum,
    paid: paid,
    invoicePaid: invoicePaid,
    paymentsSum: paymentsSum,
    paymentList: paymentList,
    returnsSum: returnsSum,
    balance: opening + invoicesSum - returnsSum - paid
  };
}`;
    app = app.slice(0, cbStart) + newCB + app.slice(cbEnd);
    console.log('✅ ۳. customerBalance با احتساب مرجوعی');
    changes++;
  }
}

// ═══════════════════════════════════════════
// ۴. اضافه کردن باکس بدهی بعد از انتخاب مشتری
// ═══════════════════════════════════════════
const oldListenerStart = app.indexOf("state.invDraft.customer_id = cust.id;");
if (oldListenerStart !== -1 && !app.includes('invCustomerDebtBox')) {
  const oldListenerEnd = app.indexOf("</i>`;", oldListenerStart);
  if (oldListenerEnd !== -1) {
    const endPos = oldListenerEnd + 7;
    const injectCode = `\n        if (typeof renderCustomerDebtInForm === 'function') {
          const currentTotal = state.invDraft.items.reduce((s, it) => s + (Number(it.final_total) || 0), 0) - (Number(state.invDraft.discount_amount) || 0);
          let debtBox = document.getElementById('invCustomerDebtBox');
          if (!debtBox) {
            debtBox = document.createElement('div');
            debtBox.id = 'invCustomerDebtBox';
            const custSection = $('#invCustDisplay')?.closest('.inv-section');
            if (custSection) custSection.appendChild(debtBox);
          }
          renderCustomerDebtInForm(cust.id, currentTotal);
        }`;
    app = app.slice(0, endPos) + injectCode + app.slice(endPos);
    console.log('✅ ۴. باکس بدهی به listener مشتری اضافه شد');
    changes++;
  }
}

fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ app2.js ذخیره شد (' + changes + ' تغییر)');

// ═══════════════════════════════════════════
// CACHE_VERSION
// ═══════════════════════════════════════════
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
backup('public/service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, "const CACHE_VERSION = 'v" + Date.now() + "';");
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');