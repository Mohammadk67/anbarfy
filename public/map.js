// ============================================================
// map.js — نقشه و موقعیت مکانی
// Leaflet + OpenStreetMap (رایگان)
// ============================================================

let _mapPickerMap = null;
let _mapPickerMarker = null;
let _mapPickerState = null;

// ─────────────────────────────────────────
// مودال انتخاب موقعیت
// ─────────────────────────────────────────
export function openMapPicker(initialLat, initialLng, onSelect) {
  // پاک کردن مودال قبلی اگه هست
  closeMapPicker();

  _mapPickerState = { onSelect };

  const defaultLat = initialLat != null ? initialLat : 35.6892;
  const defaultLng = initialLng != null ? initialLng : 51.3890;
  const hasPin = initialLat != null && initialLng != null;

  const modal = document.createElement('div');
  modal.className = 'map-modal';
  modal.id = 'mapPickerModal';
  modal.innerHTML = `
    <div class="map-modal-box">
      <div class="map-modal-header">
        <h3>انتخاب موقعیت</h3>
        <button type="button" id="mapPickerClose"><i class="ph ph-x"></i></button>
      </div>
      <div class="map-modal-hint">
        <i class="ph ph-info"></i>
        پین رو بکش یا روی نقشه کلیک کن
      </div>
      <div id="mapPickerContainer" class="map-container"></div>
      <div class="map-coords-row">
        <div>
          <div class="map-coord-label">عرض</div>
          <div class="map-coord-value" id="mapPickerLat">${hasPin ? defaultLat.toFixed(6) : '—'}</div>
        </div>
        <div>
          <div class="map-coord-label">طول</div>
          <div class="map-coord-value" id="mapPickerLng">${hasPin ? defaultLng.toFixed(6) : '—'}</div>
        </div>
      </div>
      <div class="map-modal-actions">
        <button type="button" class="btn-secondary" id="mapPickerMyLoc">
          <i class="ph ph-crosshair"></i> موقعیت من
        </button>
        <button type="button" class="btn-save" id="mapPickerSave">
          <i class="ph ph-check"></i> تأیید موقعیت
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  setTimeout(() => modal.classList.add('open'), 10);

  // ساخت نقشه
  setTimeout(() => {
    const container = document.getElementById('mapPickerContainer');
    if (!container) return;

    _mapPickerMap = L.map(container, { zoomControl: true }).setView([defaultLat, defaultLng], hasPin ? 16 : 12);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(_mapPickerMap);

    // اگر مختصات داشتیم، پین بذار
    if (hasPin) {
      _mapPickerMarker = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(_mapPickerMap);
      bindMarkerEvents();
    }

    // کلیک روی نقشه → پین بذار یا جابه‌جا کن
    _mapPickerMap.on('click', (e) => {
      const { lat, lng } = e.latlng;
      if (_mapPickerMarker) {
        _mapPickerMarker.setLatLng([lat, lng]);
      } else {
        _mapPickerMarker = L.marker([lat, lng], { draggable: true }).addTo(_mapPickerMap);
        bindMarkerEvents();
      }
      updateCoordsDisplay(lat, lng);
    });

    // invalidateSize برای اطمینان از رندر درست
    setTimeout(() => _mapPickerMap.invalidateSize(), 200);
  }, 100);

  // بستن
  document.getElementById('mapPickerClose').addEventListener('click', closeMapPicker);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeMapPicker(); });

  // موقعیت من
  document.getElementById('mapPickerMyLoc').addEventListener('click', () => {
    if (!navigator.geolocation) {
      alert('مرورگر شما از موقعیت‌یابی پشتیبانی نمی‌کند');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        _mapPickerMap.setView([latitude, longitude], 17);
        if (_mapPickerMarker) {
          _mapPickerMarker.setLatLng([latitude, longitude]);
        } else {
          _mapPickerMarker = L.marker([latitude, longitude], { draggable: true }).addTo(_mapPickerMap);
          bindMarkerEvents();
        }
        updateCoordsDisplay(latitude, longitude);
      },
      (err) => {
        alert('خطا در دریافت موقعیت: ' + err.message);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  // تأیید
  document.getElementById('mapPickerSave').addEventListener('click', () => {
    if (!_mapPickerMarker) {
      alert('لطفاً ابتدا موقعیت را روی نقشه انتخاب کن');
      return;
    }
    const ll = _mapPickerMarker.getLatLng();
    if (_mapPickerState && _mapPickerState.onSelect) {
      _mapPickerState.onSelect(ll.lat, ll.lng);
    }
    closeMapPicker();
  });
}

function bindMarkerEvents() {
  if (!_mapPickerMarker) return;
  _mapPickerMarker.on('dragend', (e) => {
    const ll = e.target.getLatLng();
    updateCoordsDisplay(ll.lat, ll.lng);
  });
}

function updateCoordsDisplay(lat, lng) {
  const latEl = document.getElementById('mapPickerLat');
  const lngEl = document.getElementById('mapPickerLng');
  if (latEl) latEl.textContent = lat.toFixed(6);
  if (lngEl) lngEl.textContent = lng.toFixed(6);
}

function closeMapPicker() {
  const modal = document.getElementById('mapPickerModal');
  if (modal) {
    modal.classList.remove('open');
    setTimeout(() => modal.remove(), 200);
  }
  if (_mapPickerMap) {
    try { _mapPickerMap.remove(); } catch (e) {}
    _mapPickerMap = null;
  }
  _mapPickerMarker = null;
  _mapPickerState = null;
}

// ─────────────────────────────────────────
// مودال نمایش موقعیت مشتری
// ─────────────────────────────────────────
let _viewerMap = null;
let _viewerMarker = null;

export function openMapViewer(lat, lng, title) {
  closeMapViewer();
  if (lat == null || lng == null) {
    alert('موقعیت این مشتری ثبت نشده');
    return;
  }

  const modal = document.createElement('div');
  modal.className = 'map-modal';
  modal.id = 'mapViewerModal';
  modal.innerHTML = `
    <div class="map-modal-box">
      <div class="map-modal-header">
        <h3>${title || 'موقعیت مشتری'}</h3>
        <button type="button" id="mapViewerClose"><i class="ph ph-x"></i></button>
      </div>
      <div id="mapViewerContainer" class="map-container"></div>
      <div class="map-coords-row">
        <div>
          <div class="map-coord-label">عرض</div>
          <div class="map-coord-value">${Number(lat).toFixed(6)}</div>
        </div>
        <div>
          <div class="map-coord-label">طول</div>
          <div class="map-coord-value">${Number(lng).toFixed(6)}</div>
        </div>
      </div>
      <div class="map-modal-actions">
        <button type="button" class="btn-save" id="mapViewerNavigate">
          <i class="ph ph-navigation-arrow"></i> مسیریابی
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  setTimeout(() => modal.classList.add('open'), 10);

  setTimeout(() => {
    const container = document.getElementById('mapViewerContainer');
    if (!container) return;

    _viewerMap = L.map(container).setView([lat, lng], 16);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(_viewerMap);

    _viewerMarker = L.marker([lat, lng]).addTo(_viewerMap);
    setTimeout(() => _viewerMap.invalidateSize(), 200);
  }, 100);

  document.getElementById('mapViewerClose').addEventListener('click', closeMapViewer);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeMapViewer(); });

  document.getElementById('mapViewerNavigate').addEventListener('click', () => {
    openNavigationChooser(lat, lng, title);
  });
}

function closeMapViewer() {
  const modal = document.getElementById('mapViewerModal');
  if (modal) {
    modal.classList.remove('open');
    setTimeout(() => modal.remove(), 200);
  }
  if (_viewerMap) {
    try { _viewerMap.remove(); } catch (e) {}
    _viewerMap = null;
  }
  _viewerMarker = null;
}

// ─────────────────────────────────────────
// انتخاب اپ مسیریابی
// ─────────────────────────────────────────
function openNavigationChooser(lat, lng, title) {
  const isAndroid = /Android/i.test(navigator.userAgent);
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);

  const apps = [
    {
      name: 'نشان',
      icon: 'ph-map-pin',
      color: '#00aeef',
      url: `https://nshn.ir/?lat=${lat}&lng=${lng}`
    },
    {
      name: 'بلد',
      icon: 'ph-map-trifold',
      color: '#4caf50',
      url: isAndroid
        ? `intent://navigation?destination=${lat},${lng}#Intent;scheme=balad;package=ir.balad.navigation;end`
        : `https://balad.ir/directions?destination=${lat},${lng}`
    },
    {
      name: 'گوگل مپس',
      icon: 'ph-google-logo',
      color: '#4285f4',
      url: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    }
  ];

  const modal = document.createElement('div');
  modal.className = 'map-modal nav-chooser-modal';
  modal.id = 'navChooserModal';
  modal.innerHTML = `
    <div class="nav-chooser-box">
      <div class="map-modal-header">
        <h3>مسیریابی</h3>
        <button type="button" id="navChooserClose"><i class="ph ph-x"></i></button>
      </div>
      <div class="nav-chooser-hint">با کدام اپ مسیریابی شود؟</div>
      <div class="nav-chooser-list">
        ${apps.map((a, i) => `
          <button type="button" class="nav-app-btn" data-nav-idx="${i}">
            <div class="nav-app-icon" style="background:${a.color}1a;color:${a.color}">
              <i class="ph ${a.icon}"></i>
            </div>
            <div class="nav-app-name">${a.name}</div>
            <i class="ph ph-caret-left"></i>
          </button>
        `).join('')}
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  setTimeout(() => modal.classList.add('open'), 10);

  document.getElementById('navChooserClose').addEventListener('click', () => closeNavChooser());
  modal.addEventListener('click', (e) => { if (e.target === modal) closeNavChooser(); });

  modal.querySelectorAll('[data-nav-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.navIdx);
      const app = apps[idx];
      if (app) window.open(app.url, '_blank');
      closeNavChooser();
    });
  });
}

function closeNavChooser() {
  const modal = document.getElementById('navChooserModal');
  if (modal) {
    modal.classList.remove('open');
    setTimeout(() => modal.remove(), 200);
  }
}