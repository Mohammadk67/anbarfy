// ============================================================
// notes.js — دفترچه یادداشت
// ============================================================

const NOTE_CATEGORIES = [
  { value: 'contact',  label: 'تماس / پیگیری', icon: 'ph-phone-call',   color: '#0891b2', hasDate: true  },
  { value: 'customer', label: 'مشتری',        icon: 'ph-user',         color: '#3b82f6', hasDate: true  },
  { value: 'product',  label: 'کالا',         icon: 'ph-package',      color: '#8b5cf6', hasDate: true  },
  { value: 'finance',  label: 'مالی',         icon: 'ph-coins',        color: '#f59e0b', hasDate: true  },
  { value: 'task',     label: 'کار',          icon: 'ph-check-square', color: '#059669', hasDate: true  },
  { value: 'idea',     label: 'ایده',         icon: 'ph-lightbulb',    color: '#eab308', hasDate: false },
  { value: 'general',  label: 'عمومی',        icon: 'ph-note',         color: '#6b7280', hasDate: false }
];

function noteCategoryInfo(v) {
  return NOTE_CATEGORIES.find(c => c.value === v) || NOTE_CATEGORIES[0];
}

// ─── state ───
const notesState = {
  search: '',
  category: 'all',
  editingId: null
};

// ─── helpers ───
function noteEsc(s) {
  return String(s || '').replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
}

function noteFaNum(n) {
  const num = Math.round(Number(n) || 0);
  return Math.abs(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '٬').replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}

function noteToFa(iso) {
  try { return new Date(iso).toLocaleDateString('fa-IR'); } catch { return iso || ''; }
}

function noteTimeAgo(iso) {
  if (!iso) return '';
  const sec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 60) return 'الآن';
  const min = Math.floor(sec / 60);
  if (min < 60) return noteFaNum(min) + ' دقیقه پیش';
  const hr = Math.floor(min / 60);
  if (hr < 24) return noteFaNum(hr) + ' ساعت پیش';
  const day = Math.floor(hr / 24);
  if (day < 30) return noteFaNum(day) + ' روز پیش';
  return noteToFa(iso);
}

function noteNewId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// ─── CRUD روی state ───
function getNotes(state) {
  return (state.notes || []).filter(n => !n.deleted_at);
}

// ─── رندر لیست ───
function renderNotesListHtml(state) {
  let list = getNotes(state);

  // فیلتر دسته
  if (notesState.category !== 'all') {
    list = list.filter(n => n.category === notesState.category);
  }

  // جستجو
  const q = (notesState.search || '').trim().toLowerCase();
  if (q) {
    list = list.filter(n =>
      (n.title || '').toLowerCase().includes(q) ||
      (n.content || '').toLowerCase().includes(q)
    );
  }

  // مرتب: پین‌شده‌ها اول، بعد جدیدترین
  list.sort((a, b) => {
    const pa = a.is_pinned ? 1 : 0;
    const pb = b.is_pinned ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || '');
  });

  // فیلترها
  const filtersHtml = `
    <div class="filter-tabs" style="margin-bottom:10px">
      <button class="filter-tab ${notesState.category === 'all' ? 'active' : ''}" data-note-cat="all">
        <i class="ph ph-list"></i> همه
      </button>
      ${NOTE_CATEGORIES.map(c => `
        <button class="filter-tab ${notesState.category === c.value ? 'active' : ''}" data-note-cat="${c.value}">
          <i class="ph ${c.icon}"></i> ${c.label}
        </button>
      `).join('')}
    </div>
    <input id="notesSearchInput" class="search-input small" type="search"
           placeholder="جستجو در یادداشت‌ها..." value="${noteEsc(notesState.search)}">
  `;

  // دکمه افزودن
  const addBtn = `
    <button class="btn-save" id="addNoteBtn" style="margin-bottom:14px">
      <i class="ph ph-plus"></i> یادداشت جدید
    </button>
  `;

  if (!list.length) {
    return filtersHtml + addBtn + `
      <div class="empty-state" style="padding:40px 20px">
        <i class="ph ph-notebook"></i>
        ${q || notesState.category !== 'all' ? 'یادداشتی پیدا نشد' : 'هنوز یادداشتی ثبت نشده'}
      </div>`;
  }

  const listHtml = list.map(n => {
    const catInfo = noteCategoryInfo(n.category);
    const pinned = n.is_pinned ? '<i class="ph ph-push-pin-fill note-pin"></i>' : '';
    return `
      <div class="note-card ${n.is_pinned ? 'pinned' : ''}" data-note-id="${n.id}">
        <div class="note-head">
          <div class="note-icon" style="color:${catInfo.color};background:${catInfo.color}20"><i class="ph ${catInfo.icon}"></i></div>
          <div class="note-title-wrap">
            <div class="note-title">${pinned}${noteEsc(n.title)}</div>
            <div class="note-meta">
              <span class="note-cat">${catInfo.label}</span>
              <span>${noteTimeAgo(n.updated_at || n.created_at)}</span>
            </div>
          </div>
          <div class="note-actions">
            <button class="btn-icon cardex" data-note-pin="${n.id}" title="${n.is_pinned ? 'برداشتن پین' : 'پین'}">
              <i class="ph ${n.is_pinned ? 'ph-push-pin-fill' : 'ph-push-pin'}"></i>
            </button>
            <button class="btn-icon cardex" data-note-edit="${n.id}" title="ویرایش">
              <i class="ph ph-pencil"></i>
            </button>
            <button class="btn-icon danger" data-note-del="${n.id}" title="حذف">
              <i class="ph ph-trash"></i>
            </button>
          </div>
        </div>
        ${n.due_date && n.category === 'task' ? `<div class="reminder-meta" style="margin-top:8px"><i class="ph ph-calendar"></i> سررسید: ${noteToFa(n.due_date)}${n.due_date < new Date().toISOString().slice(0,10) ? ' (عقب‌افتاده)' : ''}</div>` : ''}
        ${n.content ? `<div class="note-content">${noteEsc(n.content).replace(/\n/g, '<br>')}</div>` : ''}
      </div>`;
  }).join('');

  return filtersHtml + addBtn + `<div class="notes-list">${listHtml}</div>`;
}

// ─── خروجی اصلی برای اپ ───
export function openNotesModal(deps, options) {
  const { openModal, closeModal, esc } = deps;
  const opts = options || {};

  if (opts.category) {
    notesState.category = opts.category;
  }

  const html = `<div id="notesRoot">${renderNotesListHtml(deps.state)}</div>`;
  openModal('دفترچه یادداشت', html);

  setTimeout(() => bindNotesEvents(deps), 50);
}

function bindNotesEvents(deps) {
  const { state, closeModal, toast, pushOp } = deps;
  const root = document.getElementById('notesRoot');
  if (!root) return;

  // جستجو
  const searchInput = document.getElementById('notesSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      notesState.search = e.target.value;
      refreshNotesRoot(deps);
      // فوکوس رو برگردون
      const inp = document.getElementById('notesSearchInput');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }

  // فیلترها
  root.querySelectorAll('[data-note-cat]').forEach(b => {
    b.addEventListener('click', () => {
      notesState.category = b.dataset.noteCat;
      refreshNotesRoot(deps);
    });
  });

  // افزودن
  document.getElementById('addNoteBtn')?.addEventListener('click', () => openNoteForm(deps, null, notesState.category));

  // پین
  root.querySelectorAll('[data-note-pin]').forEach(b => {
    b.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = b.dataset.notePin;
      const n = getNotes(state).find(x => x.id === id);
      if (!n) return;
      const newVal = n.is_pinned ? 0 : 1;
      const res = await pushOp({
        type: 'note_upsert',
        payload: { ...n, is_pinned: newVal, _existing: true }
      });
      if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
      toast(newVal ? '<i class="ph ph-push-pin"></i> پین شد' : 'پین برداشته شد', 'success');
      refreshNotesRoot(deps);
    });
  });

  // ویرایش
  root.querySelectorAll('[data-note-edit]').forEach(b => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const n = getNotes(state).find(x => x.id === b.dataset.noteEdit);
      if (n) openNoteForm(deps, n);
    });
  });

  // حذف
  root.querySelectorAll('[data-note-del]').forEach(b => {
    b.addEventListener('click', async (e) => {
      e.stopPropagation();
      const n = getNotes(state).find(x => x.id === b.dataset.noteDel);
      if (!n) return;
      if (!confirm(`یادداشت «${n.title}» حذف شود؟`)) return;
      const res = await pushOp({ type: 'note_delete', payload: { id: n.id, title: n.title } });
      if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
      toast('<i class="ph ph-check-circle"></i> حذف شد', 'success');
      refreshNotesRoot(deps);
    });
  });
}

function refreshNotesRoot(deps) {
  const root = document.getElementById('notesRoot');
  if (!root) return;
  root.innerHTML = renderNotesListHtml(deps.state);
  setTimeout(() => bindNotesEvents(deps), 30);
}

function openNoteForm(deps, note, defaultCategory) {
  const { openModal, toast, pushOp, state } = deps;
  const isEdit = !!note;
  const n = note || {};
  const today = new Date().toISOString().slice(0, 10);
  const initialCategory = n.category || defaultCategory || "general";

  const catOpts = NOTE_CATEGORIES.map(c =>
    `<option value="${c.value}" ${initialCategory === c.value ? "selected" : ""}>${c.label}</option>`
  ).join("");

  const initialCatInfo = NOTE_CATEGORIES.find(c => c.value === initialCategory) || NOTE_CATEGORIES[0];
  const showDateInitial = initialCatInfo.hasDate;

  const html = `
    <div class="form-group">
      <label>عنوان *</label>
      <input id="noteTitle" class="form-input" type="text" value="${noteEsc(n.title || "")}" placeholder="مثلاً تماس با فلانی">
    </div>
    <div class="form-group">
      <label>دسته‌بندی</label>
      <select id="noteCat" class="form-input">${catOpts}</select>
    </div>
    <div class="form-group" id="noteDueDateGroup" style="${showDateInitial ? "" : "display:none"}">
      <label>تاریخ سررسید (اختیاری)</label>
      <input id="noteDueDate" class="form-input" type="text" value="${n.due_date || ""}" placeholder="YYYY-MM-DD" data-jalali-picker readonly>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        <button type="button" class="filter-tab" data-note-quick="0">امروز</button>
        <button type="button" class="filter-tab" data-note-quick="1">فردا</button>
        <button type="button" class="filter-tab" data-note-quick="3">۳ روز</button>
        <button type="button" class="filter-tab" data-note-quick="7">۱ هفته</button>
        <button type="button" class="filter-tab" data-note-clear="1">پاک کردن</button>
      </div>
    </div>
    <div class="form-group">
      <label>متن</label>
      <textarea id="noteContent" class="form-input" rows="6" style="min-height:140px">${noteEsc(n.content || "")}</textarea>
    </div>
    <div class="form-group">
      <label>پین</label>
      <select id="notePin" class="form-input">
        <option value="0" ${!n.is_pinned ? "selected" : ""}>عادی</option>
        <option value="1" ${n.is_pinned ? "selected" : ""}>📌 پین شده</option>
      </select>
    </div>
    <button id="saveNoteBtn" class="btn-save">
      <i class="ph ph-floppy-disk"></i> ${isEdit ? "ذخیره تغییرات" : "افزودن یادداشت"}
    </button>
    <button id="cancelNoteBtn" class="btn-secondary">
      <i class="ph ph-arrow-right"></i> بازگشت
    </button>`;

  openModal(isEdit ? "ویرایش یادداشت" : "یادداشت جدید", html);

  document.getElementById("noteCat").addEventListener("change", function(e) {
    const cat = NOTE_CATEGORIES.find(c => c.value === e.target.value);
    const group = document.getElementById("noteDueDateGroup");
    if (group) group.style.display = (cat && cat.hasDate) ? "" : "none";
  });

  document.querySelectorAll("[data-note-quick]").forEach(function(b) {
    b.addEventListener("click", function() {
      const d = Number(b.dataset.noteQuick);
      const dt = new Date();
      dt.setDate(dt.getDate() + d);
      const inp = document.getElementById("noteDueDate");
      if (inp) inp.value = dt.toISOString().slice(0, 10);
    });
  });

  document.querySelectorAll("[data-note-clear]").forEach(function(b) {
    b.addEventListener("click", function() {
      const inp = document.getElementById("noteDueDate");
      if (inp) inp.value = "";
    });
  });

  document.getElementById("cancelNoteBtn").addEventListener("click", () => {
    openNotesModal(deps);
  });

  document.getElementById("saveNoteBtn").addEventListener("click", async () => {
    const title = document.getElementById("noteTitle").value.trim();
    const category = document.getElementById("noteCat").value;
    const content = document.getElementById("noteContent").value;
    const is_pinned = document.getElementById("notePin").value === "1" ? 1 : 0;
    const catInfo = NOTE_CATEGORIES.find(c => c.value === category);
    const dueDateInput = document.getElementById("noteDueDate");
    const dueDate = (catInfo && catInfo.hasDate && dueDateInput) ? dueDateInput.value.trim() : "";

    if (!title) { toast("عنوان را وارد کن"); return; }

    const btn = document.getElementById("saveNoteBtn");
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> ذخیره...';

    const now = new Date().toISOString();
    const payload = {
      id: isEdit ? n.id : noteNewId(),
      title, content, category, is_pinned,
      due_date: dueDate || null,
      created_by: isEdit ? (n.created_by || null) : null,
      created_at: isEdit ? n.created_at : now,
      updated_at: now,
      deleted_at: null,
      _existing: isEdit
    };

    const res = await pushOp({ type: "note_upsert", payload });
    if (res.error) {
      toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || ""), "error");
      btn.disabled = false;
      btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ' + (isEdit ? "ذخیره تغییرات" : "افزودن یادداشت");
      return;
    }

    toast('<i class="ph ph-check-circle"></i> ' + (isEdit ? "ذخیره شد" : "یادداشت اضافه شد"), "success");
    openNotesModal(deps);
  });
}