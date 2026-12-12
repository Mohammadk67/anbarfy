// ============================================================
// IndexedDB — ذخیره‌سازی محلی برای آفلاین
// ============================================================

const DB_NAME = 'anbar-cache';
const DB_VERSION = 2;
const STORE_KEYVAL  = 'keyval';
const STORE_PENDING = 'pending';

let _dbPromise = null;

function openDB() {
  if (_dbPromise) return _dbPromise;
  _dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_KEYVAL)) {
        db.createObjectStore(STORE_KEYVAL);
      }
      if (!db.objectStoreNames.contains(STORE_PENDING)) {
        db.createObjectStore(STORE_PENDING, { keyPath: 'id', autoIncrement: true });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
  return _dbPromise;
}

async function idbSet(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KEYVAL, 'readwrite');
    tx.objectStore(STORE_KEYVAL).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror    = () => reject(tx.error);
  });
}

async function idbGet(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KEYVAL, 'readonly');
    const req = tx.objectStore(STORE_KEYVAL).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

async function idbDelete(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KEYVAL, 'readwrite');
    tx.objectStore(STORE_KEYVAL).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror    = () => reject(tx.error);
  });
}

// ============================================================
// API اصلی
// ============================================================

export async function saveCache(data) {
  try {
    await idbSet('cache', {
      products:         data.products         || [],
      warehouses:       data.warehouses       || [],
      stockMap:         data.stockMap         || {},
      transactions:     data.transactions     || [],
      transfers:        data.transfers        || [],
      profilesMap:      data.profilesMap      || {},
      customers:        data.customers        || [],
      suppliers:        data.suppliers        || [],
      supplierProducts: data.supplierProducts || {},
      openingBalances:  data.openingBalances  || {},
      invoices:         data.invoices         || [],
      invoiceItems:     data.invoiceItems     || {},
      payments:         data.payments         || [],
      reminders:        data.reminders        || [],
      notes:            data.notes            || [],
      quotations:       data.quotations       || [],
      quotationItems:   data.quotationItems   || {},
      savedAt:          Date.now()
    });
  } catch (e) {
    console.warn('[db] saveCache error:', e);
  }
}

export async function loadCache() {
  try {
    const c = await idbGet('cache');
    return c || null;
  } catch (e) {
    console.warn('[db] loadCache error:', e);
    return null;
  }
}

export async function clearCache() {
  try {
    await idbDelete('cache');
  } catch (e) {
    console.warn('[db] clearCache error:', e);
  }
}

export async function getCacheAge() {
  try {
    const c = await idbGet('cache');
    if (!c || !c.savedAt) return null;
    return Date.now() - c.savedAt;
  } catch (e) {
    return null;
  }
}

// ============================================================
// صف عملیات
// ============================================================

export async function queueOp(op) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING, 'readwrite');
    tx.objectStore(STORE_PENDING).add({ ...op, createdAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror    = () => reject(tx.error);
  });
}

export async function getAllPending() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING, 'readonly');
    const req = tx.objectStore(STORE_PENDING).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror   = () => reject(req.error);
  });
}

export async function deletePending(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING, 'readwrite');
    tx.objectStore(STORE_PENDING).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror    = () => reject(tx.error);
  });
}

export async function updatePendingOp(id, patch) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING, 'readwrite');
    const store = tx.objectStore(STORE_PENDING);
    const req = store.get(id);
    req.onsuccess = () => {
      const cur = req.result;
      if (!cur) { resolve(); return; }
      store.put({ ...cur, ...patch });
    };
    tx.oncomplete = () => resolve();
    tx.onerror    = () => reject(tx.error);
  });
}

export async function getPendingCount() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING, 'readonly');
    const req = tx.objectStore(STORE_PENDING).count();
    req.onsuccess = () => resolve(req.result || 0);
    req.onerror   = () => reject(req.error);
  });
}

export async function clearPending() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING, 'readwrite');
    tx.objectStore(STORE_PENDING).clear();
    tx.oncomplete = () => resolve();
    tx.onerror    = () => reject(tx.error);
  });
}