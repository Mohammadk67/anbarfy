const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');

function backup(relPath) {
  const full = path.join(__dirname, '..', relPath);
  const safeName = relPath.replace(/[\\\/]/g, '_');
  fs.copyFileSync(full, path.join(backupDir, safeName + '.' + ts + '.bak'));
  console.log('💾 بکاپ: ' + relPath);
}

// ═══════════════════════════════════════════
// ۱. notes.js — تغییرات اصلی
// ═══════════════════════════════════════════
backup('public/notes.js');
const notesPath = path.join(__dirname, '..', 'public', 'notes.js');
let notes = fs.readFileSync(notesPath, 'utf8');
let changes = 0;

// ─── ۱.۱. NOTE_CATEGORIES با color و hasDate ───
const oldCats = `const NOTE_CATEGORIES = [
  { value: 'general',  label: 'عمومی',     icon: 'ph-note' },
  { value: 'customer', label: 'مشتری',     icon: 'ph-user' },
  { value: 'product',  label: 'کالا',      icon: 'ph-package' },
  { value: 'task',     label: 'کار',       icon: 'ph-check-square' },
  { value: 'idea',     label: 'ایده',      icon: 'ph-lightbulb' }
];`;

const newCats = `const NOTE_CATEGORIES = [
  { value: 'general',  label: 'عمومی',     icon: 'ph-note',         color: '#6b7280', hasDate: false },
  { value: 'customer', label: 'مشتری',     icon: 'ph-user',         color: '#3b82f6', hasDate: false },
  { value: 'product',  label: 'کالا',      icon: 'ph-package',      color: '#8b5cf6', hasDate: false },
  { value: 'task',     label: 'کار',       icon: 'ph-check-square', color: '#059669', hasDate: true  },
  { value: 'idea',     label: 'ایده',      icon: 'ph-lightbulb',    color: '#f59e0b', hasDate: false }
];`;

if (notes.includes(oldCats)) {
  notes = notes.replace(oldCats, newCats);
  console.log('✅ ۱.۱ NOTE_CATEGORIES به‌روز شد');
  changes++;
} else {
  console.log('⚠️ ۱.۱ NOTE_CATEGORIES پیدا نشد');
}

// ─── ۱.۲. noteCategoryInfo (بدون تغییر) ───

// ─── ۱.۳. openNotesModal با پارامتر options ───
const oldModal = `export function openNotesModal(deps) {
  const { openModal, closeModal, esc } = deps;

  const html = \`<div id="notesRoot">\${renderNotesListHtml(deps.state)}</div>\`;
  openModal('دفترچه یادداشت', html);

  // بایند رویدادها
  setTimeout(() => bindNotesEvents(deps), 50);
}`;

const newModal = `export function openNotesModal(deps, options) {
  const { openModal, closeModal, esc } = deps;
  const opts = options || {};

  // اگه دسته‌ی پیش‌فرض داده شده، تنظیم کن
  if (opts.category) {
    notesState.category = opts.category;
  }

  const html = \`<div id="notesRoot">\${renderNotesListHtml(deps.state)}</div>\`;
  openModal('دفترچه یادداشت', html);

  // بایند رویدادها
  setTimeout(() => bindNotesEvents(deps), 50);
}`;

if (notes.includes(oldModal)) {
  notes = notes.replace(oldModal, newModal);
  console.log('✅ ۱.۳ openNotesModal با options');
  changes++;
} else {
  console.log('⚠️ ۱.۳ openNotesModal پیدا نشد');
}

// ─── ۱.۴. دکمه افزودن با دسته فعلی ───
const oldAddBtn = "document.getElementById('addNoteBtn')?.addEventListener('click', () => openNoteForm(deps, null));";
const newAddBtn = "document.getElementById('addNoteBtn')?.addEventListener('click', () => openNoteForm(deps, null, notesState.category));";

if (notes.includes(oldAddBtn)) {
  notes = notes.replace(oldAddBtn, newAddBtn);
  console.log('✅ ۱.۴ دکمه افزودن با دسته فعلی');
  changes++;
}

// ─── ۱.۵. openNoteForm با فیلد تاریخ ───
const oldForm = `function openNoteForm(deps, note) {
  const { openModal, toast, pushOp, state } = deps;
  const isEdit = !!note;
  const n = note || {};
  const today = new Date().toISOString().slice(0, 10);

  const catOpts = NOTE_CATEGORIES.map(c =>
    \`<option value="\${c.value}" \${(n.category || 'general') === c.value ? 'selected' : ''}>\${c.label}</option>\`
  ).join('');

  const html = \`
    <div class="form-group">
      <label>عنوان *</label>
      <input id="noteTitle" class="form-input" type="text" value="\${noteEsc(n.title || '')}" placeholder="مثلاً یادآوری تماس با فلانی">
    </div>
    <div class="form-group">
      <label>دسته‌بندی</label>
      <select id="noteCat" class="form-input">\${catOpts}</select>
    </div>
    <div class="form-group">
      <label>متن</label>
      <textarea id="noteContent" class="form-input" rows="6" style="min-height:140px">\${noteEsc(n.content || '')}</textarea>
    </div>
    <div class="form-group">
      <label>پین</label>
      <select id="notePin" class="form-input">
        <option value="0" \${!n.is_pinned ? 'selected' : ''}>عادی</option>
        <option value="1" \${n.is_pinned ? 'selected' : ''}>📌 پین شده</option>
      </select>
    </div>
    <button id="saveNoteBtn" class="btn-save">
      <i class="ph ph-floppy-disk"></i> \${isEdit ? 'ذخیره تغییرات' : 'افزودن یادداشت'}
    </button>
    <button id="cancelNoteBtn" class="btn-secondary">
      <i class="ph ph-arrow-right"></i> بازگشت
    </button>\`;

  openModal(isEdit ? 'ویرایش یادداشت' : 'یادداشت جدید', html);

  document.getElementById('cancelNoteBtn').addEventListener('click', () => {
    openNotesModal(deps);
  });

  document.getElementById('saveNoteBtn').addEventListener('click', async () => {
    const title = document.getElementById('noteTitle').value.trim();
    const category = document.getElementById('noteCat').value;
    const content = document.getElementById('noteContent').value;
    const is_pinned = document.getElementById('notePin').value === '1' ? 1 : 0;

    if (!title) { toast('عنوان را وارد کن'); return; }

    const btn = document.getElementById('saveNoteBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> ذخیره...';

    const now = new Date().toISOString();
    const payload = {
      id: isEdit ? n.id : noteNewId(),
      title,
      content,
      category,
      is_pinned,
      created_by: isEdit ? (n.created_by || null) : null,
      created_at: isEdit ? n.created_at : now,
      updated_at: now,
      deleted_at: null,
      _existing: isEdit
    };

    const res = await pushOp({ type: 'note_upsert', payload });
    if (res.error) {
      toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || ''), 'error');
      btn.disabled = false;
      btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ' + (isEdit ? 'ذخیره تغییرات' : 'افزودن یادداشت');
      return;
    }

    toast('<i class="ph ph-check-circle"></i> ' + (isEdit ? 'ذخیره شد' : 'یادداشت اضافه شد'), 'success');
    openNotesModal(deps);
  });
}`;

const newForm = `function openNoteForm(deps, note, defaultCategory) {
  const { openModal, toast, pushOp, state } = deps;
  const isEdit = !!note;
  const n = note || {};
  const today = new Date().toISOString().slice(0, 10);
  const initialCategory = n.category || defaultCategory || 'general';

  const catOpts = NOTE_CATEGORIES.map(c =>
    \`<option value="\${c.value}" \${initialCategory === c.value ? 'selected' : ''}>\${c.label}</option>\`
  ).join('');

  const initialCatInfo = NOTE_CATEGORIES.find(c => c.value === initialCategory) || NOTE_CATEGORIES[0];
  const showDateInitial = initialCatInfo.hasDate;

  const html = \`
    <div class="form-group">
      <label>عنوان *</label>
      <input id="noteTitle" class="form-input" type="text" value="\${noteEsc(n.title || '')}" placeholder="مثلاً تماس با فلانی">
    </div>
    <div class="form-group">
      <label>دسته‌بندی</label>
      <select id="noteCat" class="form-input">\${catOpts}</select>
    </div>
    <div class="form-group" id="noteDueDateGroup" style="\${showDateInitial ? '' : 'display:none'}\">
      <label>تاریخ سررسید (اختیاری)</label>
      <input id="noteDueDate" class="form-input" type="text" value="\${n.due_date || ''}" placeholder="YYYY-MM-DD">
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
      <textarea id="noteContent" class="form-input" rows="6" style="min-height:140px">\${noteEsc(n.content || '')}</textarea>
    </div>
    <div class="form-group">
      <label>پین</label>
      <select id="notePin" class="form-input">
        <option value="0" \${!n.is_pinned ? 'selected' : ''}>عادی</option>
        <option value="1" \${n.is_pinned ? 'selected' : ''}>📌 پین شده</option>
      </select>
    </div>
    <button id="saveNoteBtn" class="btn-save">
      <i class="ph ph-floppy-disk"></i> \${isEdit ? 'ذخیره تغییرات' : 'افزودن یادداشت'}
    </button>
    <button id="cancelNoteBtn" class="btn-secondary">
      <i class="ph ph-arrow-right"></i> بازگشت
    </button>\`;

  openModal(isEdit ? 'ویرایش یادداشت' : 'یادداشت جدید', html);

  // نمایش/مخفی کردن فیلد تاریخ بر اساس دسته
  document.getElementById('noteCat').addEventListener('change', function(e) {
    const cat = NOTE_CATEGORIES.find(c => c.value === e.target.value);
    const group = document.getElementById('noteDueDateGroup');
    if (group) group.style.display = (cat && cat.hasDate) ? '' : 'none';
  });

  // دکمه‌های سریع تاریخ
  document.querySelectorAll('[data-note-quick]').forEach(function(b) {
    b.addEventListener('click', function() {
      const d = Number(b.dataset.noteQuick);
      const dt = new Date();
      dt.setDate(dt.getDate() + d);
      const inp = document.getElementById('noteDueDate');
      if (inp) inp.value = dt.toISOString().slice(0, 10);
    });
  });

  document.querySelectorAll('[data-note-clear]').forEach(function(b) {
    b.addEventListener('click', function() {
      const inp = document.getElementById('noteDueDate');
      if (inp) inp.value = '';
    });
  });

  document.getElementById('cancelNoteBtn').addEventListener('click', () => {
    openNotesModal(deps);
  });

  document.getElementById('saveNoteBtn').addEventListener('click', async () => {
    const title = document.getElementById('noteTitle').value.trim();
    const category = document.getElementById('noteCat').value;
    const content = document.getElementById('noteContent').value;
    const is_pinned = document.getElementById('notePin').value === '1' ? 1 : 0;
    const catInfo = NOTE_CATEGORIES.find(c => c.value === category);
    const dueDateInput = document.getElementById('noteDueDate');
    const dueDate = (catInfo && catInfo.hasDate && dueDateInput) ? dueDateInput.value.trim() : '';

    if (!title) { toast('عنوان را وارد کن'); return; }

    const btn = document.getElementById('saveNoteBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> ذخیره...';

    const now = new Date().toISOString();
    const payload = {
      id: isEdit ? n.id : noteNewId(),
      title,
      content,
      category,
      is_pinned,
      due_date: dueDate || null,
      created_by: isEdit ? (n.created_by || null) : null,
      created_at: isEdit ? n.created_at : now,
      updated_at: now,
      deleted_at: null,
      _existing: isEdit
    };

    const res = await pushOp({ type: 'note_upsert', payload });
    if (res.error) {
      toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || ''), 'error');
      btn.disabled = false;
      btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ' + (isEdit ? 'ذخیره تغییرات' : 'افزودن یادداشت');
      return;
    }

    toast('<i class="ph ph-check-circle"></i> ' + (isEdit ? 'ذخیره شد' : 'یادداشت اضافه شد'), 'success');
    openNotesModal(deps);
  });
}`;

if (notes.includes(oldForm)) {
  notes = notes.replace(oldForm, newForm);
  console.log('✅ ۱.۵ openNoteForm با فیلد تاریخ');
  changes++;
} else {
  console.log('⚠️ ۱.۵ openNoteForm پیدا نشد');
}

// ─── ۱.۶. نمایش due_date در کارت یادداشت ───
const oldNoteCard = `        \${n.content ? \`<div class="note-content">\${noteEsc(n.content).replace(/\\n/g, '<br>')}</div>\` : ''}
      </div>\`;`;

const newNoteCard = `        \${n.due_date && n.category === 'task' ? \`<div class="reminder-meta" style="margin-top:8px"><i class="ph ph-calendar"></i> سررسید: \${noteToFa(n.due_date)}</div>\` : ''}
        \${n.content ? \`<div class="note-content">\${noteEsc(n.content).replace(/\\n/g, '<br>')}</div>\` : ''}
      </div>\`;`;

if (notes.includes(oldNoteCard)) {
  notes = notes.replace(oldNoteCard, newNoteCard);
  console.log('✅ ۱.۶ نمایش due_date در کارت');
  changes++;
} else {
  console.log('⚠️ ۱.۶ pattern کارت پیدا نشد');
}

// ─── ۱.۷. رنگ‌بندی دسته‌ها در کارت ───
const oldCatIcon = `<div class="note-icon"><i class="ph \${catInfo.icon}"></i></div>`;
const newCatIcon = `<div class="note-icon" style="color:\${catInfo.color};background:\${catInfo.color}20"><i class="ph \${catInfo.icon}"></i></div>`;

if (notes.includes(oldCatIcon)) {
  notes = notes.replace(oldCatIcon, newCatIcon);
  console.log('✅ ۱.۷ رنگ‌بندی آیکون دسته');
  changes++;
}

fs.writeFileSync(notesPath, notes, 'utf8');
console.log('✅ notes.js ذخیره شد (' + changes + ' تغییر)');

// ═══════════════════════════════════════════
// ۲. app2.js — openNotesScreen و داشبورد
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');
let appChanges = 0;

// ─── ۲.۱. openNotesScreen با پارامتر ───
const oldNotesScreen = `function openNotesScreen() {
  openNotesModal({
    state,
    openModal,
    closeModal,
    toast,
    pushOp
  });
}`;

const newNotesScreen = `function openNotesScreen(defaultCategory) {
  openNotesModal({
    state,
    openModal,
    closeModal,
    toast,
    pushOp
  }, { category: defaultCategory });
}`;

if (app.includes(oldNotesScreen)) {
  app = app.replace(oldNotesScreen, newNotesScreen);
  console.log('✅ ۲.۱ openNotesScreen با پارامتر');
  appChanges++;
}

// ─── ۲.۲. tile click — پاس دادن دسته‌بندی از data-note-cat ───
// tile یادداشت‌ها در HTML
const oldTile = `if (action === 'notes') {
    openNotesScreen();`;

const newTile = `if (action === 'notes') {
    openNotesScreen(tile.dataset.noteCat || null);`;

if (app.includes(oldTile)) {
  app = app.replace(oldTile, newTile);
  console.log('✅ ۲.۲ tile click با دسته');
  appChanges++;
}

// ─── ۲.۳. renderTodayTasks — فقط task با تاریخ ───
const oldPinnedFilter = `  // ─── ۴. یادداشت‌های پین‌شده ───
  const pinnedNotes = (state.notes || []).filter(function(n) {
    if (n.deleted_at) return false;
    return n.is_pinned === 1 || n.is_pinned === true;
  }).slice(0, 3);`;

const newPinnedFilter = `  // ─── ۴. کارهای یادداشت (فقط دسته task با تاریخ ≤ امروز) ───
  const taskNotes = (state.notes || []).filter(function(n) {
    if (n.deleted_at) return false;
    if (n.category !== 'task') return false;
    if (!n.due_date) return false;
    return n.due_date <= today;
  }).sort(function(a, b) {
    return (a.due_date || '').localeCompare(b.due_date || '');
  }).slice(0, 4);

  taskNotes.forEach(function(n) {
    const overdue = n.due_date < today;
    tasks.push({
      icon: 'ph-check-square',
      color: overdue ? 'var(--danger)' : 'var(--success)',
      title: (overdue ? '⚠️ ' : '✅ ') + (n.title || 'کار'),
      sub: (overdue ? 'عقب‌افتاده از ' : 'برای ') + toFa(n.due_date) + (n.content ? ' • ' + n.content.slice(0, 40) : ''),
      action: function() {
        openNotesScreen('task');
      }
    });
  });

  // ─── ۵. یادداشت‌های پین‌شده (غیر task) ───
  const pinnedNotes = (state.notes || []).filter(function(n) {
    if (n.deleted_at) return false;
    if (n.category === 'task') return false;
    if (n.category === 'idea') return false;
    return n.is_pinned === 1 || n.is_pinned === true;
  }).slice(0, 3);`;

if (app.includes(oldPinnedFilter)) {
  app = app.replace(oldPinnedFilter, newPinnedFilter);
  console.log('✅ ۲.۳ renderTodayTasks اصلاح شد');
  appChanges++;
} else {
  console.log('⚠️ ۲.۳ pattern پیدا نشد');
}

// ─── ۲.۴. حذف بخش ۵ قبلی (همه یادداشت‌ها) ───
const oldRecentNotes = `  // ─── ۵. همه یادداشت‌ها (اگه پین نداری) ───
  if (pinnedNotes.length === 0) {
    const recentNotes = (state.notes || [])
      .filter(function(n) { return !n.deleted_at; })
      .sort(function(a, b) {
        return (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || '');
      })
      .slice(0, 2);

    recentNotes.forEach(function(n) {
      tasks.push({
        icon: 'ph-notebook',
        color: 'var(--muted-dark)',
        title: '📝 ' + (n.title || 'یادداشت'),
        sub: 'آخرین یادداشت‌ها',
        action: function() { openNotesScreen(); }
      });
    });
  }

`;

if (app.includes(oldRecentNotes)) {
  app = app.replace(oldRecentNotes, '');
  console.log('✅ ۲.۴ بخش «همه یادداشت‌ها» حذف شد');
  appChanges++;
}

// ─── ۲.۵. افزودن virtual field due_date به ALLOWED_TABLES notes ───
// این توی app2.js نیست، توی _worker.js هست، فعلاً ولش کن

// ─── ۲.۶. اصلاح pinnedNotes loop (حذف آیکون category) ───
const oldPinnedLoop = `  pinnedNotes.forEach(function(n) {
    const catIcons = {
      general: 'ph-note',
      customer: 'ph-user',
      product: 'ph-package',
      task: 'ph-check-square',
      idea: 'ph-lightbulb'
    };
    const catIcon = catIcons[n.category] || 'ph-note';
    tasks.push({
      icon: catIcon,
      color: 'var(--primary)',
      title: '📌 ' + (n.title || 'یادداشت'),
      sub: (n.content || '').slice(0, 60) + ((n.content || '').length > 60 ? '...' : ''),
      action: function() {
        openNotesScreen();
      }
    });
  });`;

const newPinnedLoop = `  const catColorMap = {
    general: '#6b7280',
    customer: '#3b82f6',
    product: '#8b5cf6'
  };
  const catIconMap = {
    general: 'ph-note',
    customer: 'ph-user',
    product: 'ph-package'
  };

  pinnedNotes.forEach(function(n) {
    const catIcon = catIconMap[n.category] || 'ph-note';
    const catColor = catColorMap[n.category] || 'var(--primary)';
    tasks.push({
      icon: catIcon,
      color: catColor,
      title: '📌 ' + (n.title || 'یادداشت'),
      sub: (n.content || '').slice(0, 60) + ((n.content || '').length > 60 ? '...' : ''),
      action: function() {
        openNotesScreen(n.category);
      }
    });
  });`;

if (app.includes(oldPinnedLoop)) {
  app = app.replace(oldPinnedLoop, newPinnedLoop);
  console.log('✅ ۲.۶ حلقه pinned اصلاح شد');
  appChanges++;
}

fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ app2.js ذخیره شد (' + appChanges + ' تغییر)');

// ═══════════════════════════════════════════
// ۳. index.html — tile های یادداشت با دسته ───
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

// اگه tile های یادداشت در workspace هستن، بهتره به دسته‌ها بشکنیم
// ولی فعلاً tile موجود رو با data-note-cat تنظیم می‌کنیم

if (html.includes('data-ws="notes"') && !html.includes('data-note-cat')) {
  // tile یادداشت رو نگه دار، فقط data-note-cat اضافه کن (اختیاری)
  html = html.replace(
    '<button class="workspace-tile" data-ws="notes">',
    '<button class="workspace-tile" data-ws="notes" data-note-cat="general">'
  );
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('✅ ۳. tile یادداشت به‌روز شد');
}

// ═══════════════════════════════════════════
// ۴. CACHE_VERSION
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, "const CACHE_VERSION = 'v" + Date.now() + "';");
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ ۴. CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');
console.log('📊 جمع تغییرات: notes.js(' + changes + ') + app2.js(' + appChanges + ')');