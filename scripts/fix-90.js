const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const notesPath = path.join(__dirname, '..', 'public', 'notes.js');

fs.copyFileSync(notesPath, path.join(backupDir, 'notes.js.' + ts + '.bak'));
console.log('💾 بکاپ گرفته شد\n');

let notes = fs.readFileSync(notesPath, 'utf8');
let changes = 0;

// تشخیص EOL
const eol = notes.includes('\r\n') ? '\r\n' : '\n';
console.log('📌 EOL detected: ' + (eol === '\r\n' ? 'CRLF' : 'LF') + '\n');

function replaceMultiline(oldText, newText, label) {
  const oldCRLF = oldText.replace(/\n/g, '\r\n');
  const oldLF = oldText.replace(/\r\n/g, '\n');
  
  if (notes.includes(oldCRLF)) {
    notes = notes.replace(oldCRLF, newText.replace(/\n/g, '\r\n'));
    console.log('✅ ' + label + ' (CRLF)');
    changes++;
    return true;
  }
  if (notes.includes(oldLF)) {
    notes = notes.replace(oldLF, newText);
    console.log('✅ ' + label + ' (LF)');
    changes++;
    return true;
  }
  console.log('⚠️ ' + label + ' — پیدا نشد');
  return false;
}

// ═══════════════════════════════════════════
// ۱. NOTE_CATEGORIES
// ═══════════════════════════════════════════
const oldCats = `const NOTE_CATEGORIES = [
  { value: 'general',  label: 'عمومی',     icon: 'ph-note' },
  { value: 'customer', label: 'مشتری',     icon: 'ph-user' },
  { value: 'product',  label: 'کالا',      icon: 'ph-package' },
  { value: 'task',     label: 'کار',       icon: 'ph-check-square' },
  { value: 'idea',     label: 'ایده',      icon: 'ph-lightbulb' }
];`;

const newCats = `const NOTE_CATEGORIES = [
  { value: 'general',  label: 'عمومی',  icon: 'ph-note',         color: '#6b7280', hasDate: false },
  { value: 'customer', label: 'مشتری',  icon: 'ph-user',         color: '#3b82f6', hasDate: false },
  { value: 'product',  label: 'کالا',   icon: 'ph-package',      color: '#8b5cf6', hasDate: false },
  { value: 'task',     label: 'کار',    icon: 'ph-check-square', color: '#059669', hasDate: true  },
  { value: 'idea',     label: 'ایده',   icon: 'ph-lightbulb',    color: '#f59e0b', hasDate: false }
];`;

replaceMultiline(oldCats, newCats, '۱. NOTE_CATEGORIES');

// ═══════════════════════════════════════════
// ۲. openNotesModal — پارامتر options
// ═══════════════════════════════════════════
const oldModalLF = `export function openNotesModal(deps) {
  const { openModal, closeModal, esc } = deps;

  const html = \`<div id="notesRoot">\${renderNotesListHtml(deps.state)}</div>\`;
  openModal('دفترچه یادداشت', html);

  // بایند رویدادها
  setTimeout(() => bindNotesEvents(deps), 50);
}`;

const newModalLF = `export function openNotesModal(deps, options) {
  const { openModal, closeModal, esc } = deps;
  const opts = options || {};

  if (opts.category) {
    notesState.category = opts.category;
  }

  const html = \`<div id="notesRoot">\${renderNotesListHtml(deps.state)}</div>\`;
  openModal('دفترچه یادداشت', html);

  setTimeout(() => bindNotesEvents(deps), 50);
}`;

replaceMultiline(oldModalLF, newModalLF, '۲. openNotesModal با options');

// ═══════════════════════════════════════════
// ۳. openNoteForm — فیلد تاریخ + پارامتر defaultCategory
// ═══════════════════════════════════════════
// پیدا کردن openNoteForm
const formStart = notes.indexOf('function openNoteForm(deps, note) {');
if (formStart === -1) {
  console.log('❌ openNoteForm پیدا نشد');
} else {
  // پیدا کردن پایان تابع
  let depth = 0;
  let i = formStart;
  let foundStart = false;
  let end = -1;
  while (i < notes.length) {
    if (notes[i] === '{') { depth++; foundStart = true; }
    else if (notes[i] === '}') {
      depth--;
      if (foundStart && depth === 0) { end = i + 1; break; }
    }
    i++;
  }
  
  if (end === -1) {
    console.log('❌ پایان openNoteForm پیدا نشد');
  } else {
    const nl = eol;
    const newForm = [
      'function openNoteForm(deps, note, defaultCategory) {',
      '  const { openModal, toast, pushOp, state } = deps;',
      '  const isEdit = !!note;',
      '  const n = note || {};',
      '  const today = new Date().toISOString().slice(0, 10);',
      '  const initialCategory = n.category || defaultCategory || "general";',
      '',
      '  const catOpts = NOTE_CATEGORIES.map(c =>',
      '    `<option value="${c.value}" ${initialCategory === c.value ? "selected" : ""}>${c.label}</option>`',
      '  ).join("");',
      '',
      '  const initialCatInfo = NOTE_CATEGORIES.find(c => c.value === initialCategory) || NOTE_CATEGORIES[0];',
      '  const showDateInitial = initialCatInfo.hasDate;',
      '',
      '  const html = `',
      '    <div class="form-group">',
      '      <label>عنوان *</label>',
      '      <input id="noteTitle" class="form-input" type="text" value="${noteEsc(n.title || "")}" placeholder="مثلاً تماس با فلانی">',
      '    </div>',
      '    <div class="form-group">',
      '      <label>دسته‌بندی</label>',
      '      <select id="noteCat" class="form-input">${catOpts}</select>',
      '    </div>',
      '    <div class="form-group" id="noteDueDateGroup" style="${showDateInitial ? "" : "display:none"}">',
      '      <label>تاریخ سررسید (اختیاری)</label>',
      '      <input id="noteDueDate" class="form-input" type="text" value="${n.due_date || ""}" placeholder="YYYY-MM-DD">',
      '      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">',
      '        <button type="button" class="filter-tab" data-note-quick="0">امروز</button>',
      '        <button type="button" class="filter-tab" data-note-quick="1">فردا</button>',
      '        <button type="button" class="filter-tab" data-note-quick="3">۳ روز</button>',
      '        <button type="button" class="filter-tab" data-note-quick="7">۱ هفته</button>',
      '        <button type="button" class="filter-tab" data-note-clear="1">پاک کردن</button>',
      '      </div>',
      '    </div>',
      '    <div class="form-group">',
      '      <label>متن</label>',
      '      <textarea id="noteContent" class="form-input" rows="6" style="min-height:140px">${noteEsc(n.content || "")}</textarea>',
      '    </div>',
      '    <div class="form-group">',
      '      <label>پین</label>',
      '      <select id="notePin" class="form-input">',
      '        <option value="0" ${!n.is_pinned ? "selected" : ""}>عادی</option>',
      '        <option value="1" ${n.is_pinned ? "selected" : ""}>📌 پین شده</option>',
      '      </select>',
      '    </div>',
      '    <button id="saveNoteBtn" class="btn-save">',
      '      <i class="ph ph-floppy-disk"></i> ${isEdit ? "ذخیره تغییرات" : "افزودن یادداشت"}',
      '    </button>',
      '    <button id="cancelNoteBtn" class="btn-secondary">',
      '      <i class="ph ph-arrow-right"></i> بازگشت',
      '    </button>`;',
      '',
      '  openModal(isEdit ? "ویرایش یادداشت" : "یادداشت جدید", html);',
      '',
      '  document.getElementById("noteCat").addEventListener("change", function(e) {',
      '    const cat = NOTE_CATEGORIES.find(c => c.value === e.target.value);',
      '    const group = document.getElementById("noteDueDateGroup");',
      '    if (group) group.style.display = (cat && cat.hasDate) ? "" : "none";',
      '  });',
      '',
      '  document.querySelectorAll("[data-note-quick]").forEach(function(b) {',
      '    b.addEventListener("click", function() {',
      '      const d = Number(b.dataset.noteQuick);',
      '      const dt = new Date();',
      '      dt.setDate(dt.getDate() + d);',
      '      const inp = document.getElementById("noteDueDate");',
      '      if (inp) inp.value = dt.toISOString().slice(0, 10);',
      '    });',
      '  });',
      '',
      '  document.querySelectorAll("[data-note-clear]").forEach(function(b) {',
      '    b.addEventListener("click", function() {',
      '      const inp = document.getElementById("noteDueDate");',
      '      if (inp) inp.value = "";',
      '    });',
      '  });',
      '',
      '  document.getElementById("cancelNoteBtn").addEventListener("click", () => {',
      '    openNotesModal(deps);',
      '  });',
      '',
      '  document.getElementById("saveNoteBtn").addEventListener("click", async () => {',
      '    const title = document.getElementById("noteTitle").value.trim();',
      '    const category = document.getElementById("noteCat").value;',
      '    const content = document.getElementById("noteContent").value;',
      '    const is_pinned = document.getElementById("notePin").value === "1" ? 1 : 0;',
      '    const catInfo = NOTE_CATEGORIES.find(c => c.value === category);',
      '    const dueDateInput = document.getElementById("noteDueDate");',
      '    const dueDate = (catInfo && catInfo.hasDate && dueDateInput) ? dueDateInput.value.trim() : "";',
      '',
      '    if (!title) { toast("عنوان را وارد کن"); return; }',
      '',
      '    const btn = document.getElementById("saveNoteBtn");',
      '    btn.disabled = true;',
      '    btn.innerHTML = \'<i class="ph ph-hourglass"></i> ذخیره...\';',
      '',
      '    const now = new Date().toISOString();',
      '    const payload = {',
      '      id: isEdit ? n.id : noteNewId(),',
      '      title, content, category, is_pinned,',
      '      due_date: dueDate || null,',
      '      created_by: isEdit ? (n.created_by || null) : null,',
      '      created_at: isEdit ? n.created_at : now,',
      '      updated_at: now,',
      '      deleted_at: null,',
      '      _existing: isEdit',
      '    };',
      '',
      '    const res = await pushOp({ type: "note_upsert", payload });',
      '    if (res.error) {',
      '      toast(\'<i class="ph ph-warning"></i> خطا: \' + (res.error.message || ""), "error");',
      '      btn.disabled = false;',
      '      btn.innerHTML = \'<i class="ph ph-floppy-disk"></i> \' + (isEdit ? "ذخیره تغییرات" : "افزودن یادداشت");',
      '      return;',
      '    }',
      '',
      '    toast(\'<i class="ph ph-check-circle"></i> \' + (isEdit ? "ذخیره شد" : "یادداشت اضافه شد"), "success");',
      '    openNotesModal(deps);',
      '  });',
      '}'
    ].join(nl);
    
    notes = notes.slice(0, formStart) + newForm + notes.slice(end);
    console.log('✅ ۳. openNoteForm بازنویسی شد');
    changes++;
  }
}

// ═══════════════════════════════════════════
// ۴. کارت یادداشت — نمایش due_date
// ═══════════════════════════════════════════
const oldCardLF = `        \${n.content ? \`<div class="note-content">\${noteEsc(n.content).replace(/\\n/g, '<br>')}</div>\` : ''}
      </div>\`;`;

const newCardLF = `        \${n.due_date && n.category === 'task' ? \`<div class="reminder-meta" style="margin-top:8px"><i class="ph ph-calendar"></i> سررسید: \${noteToFa(n.due_date)}\${n.due_date < new Date().toISOString().slice(0,10) ? ' (عقب‌افتاده)' : ''}</div>\` : ''}
        \${n.content ? \`<div class="note-content">\${noteEsc(n.content).replace(/\\n/g, '<br>')}</div>\` : ''}
      </div>\`;`;

replaceMultiline(oldCardLF, newCardLF, '۴. کارت یادداشت با due_date');

// ═══════════════════════════════════════════
// ۵. اصلاح رنگ آیکون (چون CATEGORIES قبلاً رنگی نبود)
// ═══════════════════════════════════════════
// چک کن اگه fix-89 رنگ‌بندی رو خراب کرده (color:undefined)
if (notes.includes('color:undefined;background:undefined20')) {
  notes = notes.replace(
    'color:undefined;background:undefined20',
    ''
  );
  console.log('🔧 ۵. رنگ‌بندی قبلی fix-89 پاک شد');
  changes++;
}

// اگه catInfo.color حالا داره، رنگ‌بندی درست رو اضافه کن
const oldIconLF = `<div class="note-icon"><i class="ph \${catInfo.icon}"></i></div>`;
const newIconLF = `<div class="note-icon" style="color:\${catInfo.color || 'var(--primary)'};background:\${(catInfo.color || '#4f46e5')}20"><i class="ph \${catInfo.icon}"></i></div>`;

replaceMultiline(oldIconLF, newIconLF, '۵. آیکون رنگی درست');

// ═══════════════════════════════════════════
// ۶. اطمینان از وجود noteToFa
// ═══════════════════════════════════════════
if (!notes.includes('function noteToFa')) {
  console.log('⚠️ noteToFa وجود نداره — باید اضافه بشه');
  // اضافه کن اگه نیست
  const toFaFunc = `function noteToFa(iso) {
  try { return new Date(iso).toLocaleDateString('fa-IR'); } catch { return iso || ''; }
}

`;
  // قبل از first export
  const firstExport = notes.indexOf('export ');
  if (firstExport !== -1) {
    notes = notes.slice(0, firstExport) + toFaFunc + notes.slice(firstExport);
    console.log('✅ ۶. noteToFa اضافه شد');
    changes++;
  }
} else {
  console.log('✅ ۶. noteToFa از قبل هست');
}

fs.writeFileSync(notesPath, notes, 'utf8');
console.log('\n✅ تمام! (' + changes + ' تغییر)');