/* ═══════════════════════════════════
   Hooper — Reserve Page JS
   Handles: nav, filters, the merged
   Details → Payment → Success modal flow,
   the Add Court listing modal, and session/user info
═══════════════════════════════════ */

/* ── Load current user into nav dropdown ── */
async function loadCurrentUser() {
  try {
    const res = await fetch('/api/profile/me', { credentials: 'include' });

    if (res.status === 401) {
      window.location.href = '/login/login.html';
      return;
    }
    if (!res.ok) return;

    const { user } = await res.json();
    const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
    const role = user.user_type === 1 ? 'Organizer' : 'Player';

    document.querySelector('.avatar-name').textContent = `${user.first_name} ${user.last_name?.[0] || ''}.`;
    document.querySelector('.dh-avatar').textContent = initials;
    document.querySelector('.dh-name').textContent = `${user.first_name} ${user.last_name}`;
    document.querySelector('.dh-role').textContent = `🏀 ${role}`;

    const organizerTab = document.getElementById('nav-organizer-tab');
    if (organizerTab && user.user_type === 1) organizerTab.style.display = '';
  } catch (err) {
    console.error('Failed to load current user:', err);
  }
}

/* ── User Dropdown ── */
function toggleUserMenu() {
  const wrap = document.getElementById('user-menu-wrap');
  const btn = document.getElementById('user-menu-btn');
  const dropdown = document.getElementById('user-dropdown');
  const isOpen = wrap.classList.toggle('open');
  btn.setAttribute('aria-expanded', isOpen);
  dropdown.setAttribute('aria-hidden', !isOpen);
}

// Close dropdown when clicking outside
document.addEventListener('click', function (e) {
  const wrap = document.getElementById('user-menu-wrap');
  if (wrap && !wrap.contains(e.target)) {
    wrap.classList.remove('open');
    document.getElementById('user-menu-btn').setAttribute('aria-expanded', false);
  }
});

// Close on Escape
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    document.getElementById('user-menu-wrap').classList.remove('open');
    closeModal();
    closeAddCourtModal();
    cancelLogout();
  }
});

// Toast
function showMessage(type, text) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.className = `toast ${type} show`;
  toast.innerText = text;
  setTimeout(() => { toast.className = "toast"; }, 2500);
}

/* ── Logout ── */
function confirmLogout() {
  document.getElementById('user-menu-wrap').classList.remove('open');
  const backdrop = document.getElementById('logout-backdrop');
  backdrop.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function cancelLogout() {
  const backdrop = document.getElementById('logout-backdrop');
  backdrop.classList.remove('open');
  document.body.style.overflow = '';
}

async function doLogout() {
  const btn = document.querySelector('.btn-logout-confirm');
  btn.textContent = 'Logging out…';
  btn.disabled = true;

  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  } catch (e) {
    console.error('Logout request failed:', e);
  }

  setTimeout(() => {
    window.location.href = "/login/login.html";
  }, 800);
}

/* ── Filter Chips ── */
function toggleChip(chip) {
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  chip.classList.add('active');
  filterCourts();
}

/* ── Search / Filter ── */
function filterCourts() {
  const activeChip = document.querySelector('.chip.active');
  const chipText = activeChip ? activeChip.textContent.toLowerCase() : 'all courts';
  const locVal = document.getElementById('search-loc').value.toLowerCase().trim();

  const cards = document.querySelectorAll('.court-card');
  let visible = 0;

  cards.forEach(card => {
    const status = card.dataset.status; // 'available' | 'full'
    let show = true;

    if (chipText === 'available' && status !== 'available') show = false;
    if (chipText === 'full slot' && status !== 'full') show = false;

    if (locVal) {
      const addr = card.querySelector('.court-addr')?.textContent.toLowerCase() || '';
      const name = card.querySelector('.court-name')?.textContent.toLowerCase() || '';
      if (!addr.includes(locVal) && !name.includes(locVal)) show = false;
    }

    card.style.display = show ? '' : 'none';
    if (show) visible++;
  });

  const countEl = document.getElementById('result-count');
  if (countEl) countEl.innerHTML = `Showing <strong>${visible}</strong> court${visible !== 1 ? 's' : ''}`;
}

/* ══════════════════════════════════════
   BOOKING + PAYMENT — single modal flow
   Steps live as .view elements inside
   #booking-modal: view-details → view-payment → view-success
══════════════════════════════════════ */
let booking = { name: '', date: '', time: '', rateText: '', rate: 0, isFull: false, players: 1 };

function iconCalendar() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
}
function iconClock() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
}
function iconPeso() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`;
}
function iconCheck() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/></svg>`;
}
function iconChevronRight() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><polyline points="9 18 15 12 9 6"/></svg>`;
}
function iconCheckSmall() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><polyline points="20 6 9 17 4 12"/></svg>`;
}
function iconArrowUp() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M18 15l-6-6-6 6"/></svg>`;
}

/* ── Open modal (Step 1: Details) ── */
function openModal(name, date, time, rate, isFull = false) {
  const rateNum = parseFloat(rate.replace(/[^0-9.]/g, ''));
  booking = { name, date, time, rateText: rate, rate: rateNum, isFull, players: 1 };

  document.getElementById('modal-title').textContent = name;
  document.getElementById('modal-pre').textContent = isFull ? 'Join Waitlist' : 'Confirm Reservation';

  document.getElementById('modal-details').innerHTML = `
    <div class="modal-detail-item">${iconCalendar()}${date}</div>
    <div class="modal-detail-item">${iconClock()}${time}</div>
    <div class="modal-detail-item" style="grid-column:1/-1">${iconPeso()}${rate} per head</div>`;

  document.getElementById('modal-players').value = 1;
  document.getElementById('modal-note').value = '';
  updateTotal();

  const confirmBtn = document.getElementById('btn-confirm');
  if (isFull) {
    confirmBtn.innerHTML = `Join Waitlist ${iconArrowUp()}`;
    confirmBtn.style.background = 'linear-gradient(135deg,#6b7280,#4b5563)';
    confirmBtn.style.boxShadow = '0 4px 14px rgba(75,85,99,.3)';
  } else {
    confirmBtn.innerHTML = `Continue to Payment ${iconChevronRight()}`;
    confirmBtn.style.background = '';
    confirmBtn.style.boxShadow = '';
  }

  showView('view-details');

  const backdrop = document.getElementById('modal-backdrop');
  backdrop.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.remove('open');
  document.body.style.overflow = '';
  setTimeout(() => showView('view-details'), 250);
}

function adjustPlayers(delta) {
  const input = document.getElementById('modal-players');
  const next = Math.max(1, Math.min(25, parseInt(input.value) + delta));
  input.value = next;
  booking.players = next;
  updateTotal();
}

function updateTotal() {
  const players = parseInt(document.getElementById('modal-players').value) || 1;
  booking.players = players;
  const total = (booking.rate * players).toLocaleString('en-PH', { minimumFractionDigits: 2 });
  document.getElementById('modal-total').innerHTML =
    `<span>Total (${players} player${players !== 1 ? 's' : ''})</span>
     <span class="total-amount">₱${total}</span>`;
}

/* ── Step switching helper ── */
const STEP_ORDER = ['view-details', 'view-payment', 'view-success'];

function showView(id) {
  document.querySelectorAll('#booking-modal .view').forEach(v => v.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  updateStepper(STEP_ORDER.indexOf(id) + 1);
}

function updateStepper(activeStep) {
  const nodes = document.querySelectorAll('#modal-stepper .step-node');
  const lines = document.querySelectorAll('#modal-stepper .step-line');

  nodes.forEach(node => {
    const step = parseInt(node.dataset.step);
    const circle = node.querySelector('.step-circle');
    node.classList.remove('active', 'done');
    if (step < activeStep) {
      node.classList.add('done');
      circle.textContent = '✓';
    } else {
      circle.textContent = step;
      if (step === activeStep) node.classList.add('active');
    }
  });

  lines.forEach((line, i) => {
    line.classList.toggle('done', (i + 1) < activeStep);
  });
}

function backToDetails() { showView('view-details'); }

/* ── Step 1 → Step 2: Payment ── */
async function proceedToPayment() {
  if (booking.isFull) {
    finishBooking({ waitlist: true });
    return;
  }

  const confirmBtn = document.getElementById('btn-confirm');
  const originalHtml = confirmBtn.innerHTML;
  confirmBtn.disabled = true;
  confirmBtn.innerHTML = 'Please wait…';

  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        court: booking.name,
        date: booking.date,
        time: booking.time,
        price: booking.rate,
        players: booking.players
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Could not start booking. Please try again.');

    booking.id = data.bookingId;
  } catch (err) {
    console.error('Failed to create booking:', err);
    alert(err.message || 'Could not start booking. Please try again.');
    return;
  } finally {
    confirmBtn.disabled = false;
    confirmBtn.innerHTML = originalHtml;
  }

  const total = (booking.rate * booking.players).toLocaleString('en-PH', { minimumFractionDigits: 2 });

  document.getElementById('pay-court-name').textContent = booking.name;
  document.getElementById('pay-total').innerHTML =
    `<span>Total Due</span><span class="total-amount">₱${total}</span>`;

  const ref = 'CS' + Date.now().toString().slice(-8);
  document.getElementById('qr-img').src =
    `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=CourtSide-${ref}`;

  const refInput = document.getElementById('gcash-ref');
  const hint = document.getElementById('gcash-ref-hint');
  refInput.value = '';
  hint.textContent = 'Enter the 13-digit reference number from your GCash receipt.';
  hint.classList.remove('error');
  document.getElementById('agree-policy').checked = false;

  showView('view-payment');
}

/* ── Step 2: Confirm Payment → submits the reference for organizer verification ── */
async function confirmPayment() {
  const refInput = document.getElementById('gcash-ref');
  const hint = document.getElementById('gcash-ref-hint');
  const agree = document.getElementById('agree-policy');
  const ref = refInput.value.trim();

  if (!/^\d{13}$/.test(ref)) {
    hint.textContent = 'Reference number must be exactly 13 digits.';
    hint.classList.add('error');
    refInput.focus();
    return;
  }

  if (!agree.checked) {
    hint.textContent = 'Please agree to the cancellation policy to continue.';
    hint.classList.add('error');
    return;
  }

  hint.classList.remove('error');

  const btn = document.getElementById('btn-pay-confirm');
  const originalText = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = 'Submitting…';

  try {
    const res = await fetch(`/api/bookings/${booking.id}/payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ reference: ref })
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      hint.textContent = data.message || 'Could not submit payment. Please try again.';
      hint.classList.add('error');
      return;
    }

    finishBooking({ waitlist: false, ref });
  } catch (err) {
    console.error('Failed to submit payment:', err);
    hint.textContent = 'Network error — please try again.';
    hint.classList.add('error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalText;
  }
}

/* ── Step 3: Display the payment result inside the same modal ── */
function finishBooking({ waitlist, ref }) {
  const total = (booking.rate * booking.players).toLocaleString('en-PH', { minimumFractionDigits: 2 });

  document.getElementById('success-title').textContent = waitlist ? 'Added to Waitlist' : 'Payment Submitted — Awaiting Confirmation';
  document.getElementById('success-court').textContent = booking.name;

  document.getElementById('success-details').innerHTML = waitlist
    ? `<div class="modal-detail-item" style="grid-column:1/-1">
         You'll be notified when a slot opens up for ${booking.date}, ${booking.time}.
       </div>`
    : `<div class="modal-detail-item">${iconCalendar()}${booking.date}</div>
       <div class="modal-detail-item">${iconClock()}${booking.time}</div>
       <div class="modal-detail-item" style="grid-column:1/-1">${iconCheck()}Ref: ${ref}</div>
       <div class="modal-detail-item" style="grid-column:1/-1">${iconPeso()}₱${total} — we'll email you once it's confirmed</div>`;

  showView('view-success');

  document.body.style.overflow = 'hidden';
  document.getElementById('modal-backdrop').classList.add('open');

  showToast(waitlist ? `Added to waitlist for ${booking.name}` : `Payment submitted for ${booking.name} — awaiting confirmation`);
}

/* ── Toast ── */
function showToast(msg) {
  const toast = document.getElementById('toast');
  const msgEl = document.getElementById('toast-msg');
  msgEl.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

/* ══════════════════════════════════════
   PH ADDRESS HIERARCHY
   Region → Province → City/Municipality → Barangay
══════════════════════════════════════ */
let PHAddress = null;
let phAddressReady = null;

function loadPHAddressLib() {
  if (!phAddressReady) {
    phAddressReady = import('https://cdn.jsdelivr.net/npm/select-philippines-address@1.0.6/+esm')
      .then(mod => { PHAddress = mod; return mod; })
      .catch(err => {
        console.error('Failed to load PH address library:', err);
        const regionSelect = document.getElementById('ac-region');
        if (regionSelect) regionSelect.innerHTML = '<option value="" disabled selected>Could not load regions</option>';
        throw err;
      });
  }
  return phAddressReady;
}

const ZIP_BY_CITY_CODE = {
  '133900': '1000',
  '133901': '1012',
  '133902': '1013',
  '137404': '1100',
  '137401': '1200',
  '045521': '4026',
  '137405': '1300',
  '137402': '1550',
  '137403': '1500',
  '137406': '1600',
  '137607': '1700',
  '137602': '1800',
  '137601': '1900',
  '137606': '1630',
  '137605': '1750',
};

function resetSelect(select, placeholder) {
  select.innerHTML = `<option value="" disabled selected>${placeholder}</option>`;
  select.disabled = true;
}

async function populateRegions() {
  const regionSelect = document.getElementById('ac-region');
  resetSelect(regionSelect, 'Loading regions…');

  await loadPHAddressLib();
  const regions = await PHAddress.regions();

  regionSelect.innerHTML = '<option value="" disabled selected>Select region</option>' +
    regions.map(r => `<option value="${r.region_code}">${escapeHtml(r.region_name)}</option>`).join('');
  regionSelect.disabled = false;
}

async function onRegionChange() {
  const regionCode = document.getElementById('ac-region').value;
  const provinceSelect = document.getElementById('ac-province');
  const citySelect = document.getElementById('ac-city');
  const barangaySelect = document.getElementById('ac-barangay');

  resetSelect(citySelect, 'Select province first');
  resetSelect(barangaySelect, 'Select city first');
  clearZip();

  if (!regionCode) { resetSelect(provinceSelect, 'Select region first'); return; }

  resetSelect(provinceSelect, 'Loading provinces…');
  const provinces = await PHAddress.provinces(regionCode);

  if (!provinces || !provinces.length) {
    provinceSelect.innerHTML = '<option value="' + regionCode + '">N/A (Metro Manila)</option>';
    provinceSelect.disabled = false;
    onProvinceChange();
    return;
  }

  provinceSelect.innerHTML = '<option value="" disabled selected>Select province</option>' +
    provinces.map(p => `<option value="${p.province_code}">${escapeHtml(p.province_name)}</option>`).join('');
  provinceSelect.disabled = false;
}

async function onProvinceChange() {
  const provinceCode = document.getElementById('ac-province').value;
  const citySelect = document.getElementById('ac-city');
  const barangaySelect = document.getElementById('ac-barangay');

  resetSelect(barangaySelect, 'Select city first');
  clearZip();

  if (!provinceCode) { resetSelect(citySelect, 'Select province first'); return; }

  resetSelect(citySelect, 'Loading cities…');
  const cities = await PHAddress.cities(provinceCode);

  citySelect.innerHTML = '<option value="" disabled selected>Select city / municipality</option>' +
    cities.map(c => `<option value="${c.city_code}" data-name="${escapeHtml(c.city_name)}">${escapeHtml(c.city_name)}</option>`).join('');
  citySelect.disabled = false;
}

async function onCityChange() {
  const citySelect = document.getElementById('ac-city');
  const cityCode = citySelect.value;
  const barangaySelect = document.getElementById('ac-barangay');

  clearZip();
  if (!cityCode) { resetSelect(barangaySelect, 'Select city first'); return; }

  resetSelect(barangaySelect, 'Loading barangays…');
  const barangays = await PHAddress.barangays(cityCode);

  barangaySelect.innerHTML = '<option value="" disabled selected>Select barangay</option>' +
    barangays.map(b => `<option value="${b.brgy_code}">${escapeHtml(b.brgy_name)}</option>`).join('');
  barangaySelect.disabled = false;

  const zipInput = document.getElementById('ac-zip');
  const zip = ZIP_BY_CITY_CODE[cityCode];
  zipInput.value = zip || '';
  const zipHint = document.getElementById('ac-zip-hint');
  if (zipHint) {
    zipHint.textContent = zip ? '' : 'ZIP not on file for this city — please verify with PHLPost.';
    zipHint.classList.toggle('error', !zip);
  }
}

function clearZip() {
  const zipInput = document.getElementById('ac-zip');
  if (zipInput) zipInput.value = '';
  const zipHint = document.getElementById('ac-zip-hint');
  if (zipHint) { zipHint.textContent = ''; zipHint.classList.remove('error'); }
}

function getSelectedText(select) {
  const opt = select.options[select.selectedIndex];
  return opt ? opt.textContent : '';
}

/* ══════════════════════════════════════
   ADD COURT — listing modal
══════════════════════════════════════ */
let newCourtPhotoDataUrl = null;
const FALLBACK_COURT_PHOTOS = [
  'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=480&q=80',
  'https://images.unsplash.com/photo-1519861531473-9200262188bf?w=480&q=80',
  'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=480&q=80'
];

function openAddCourtModal() {
  document.getElementById('add-court-form').reset();
  newCourtPhotoDataUrl = null;

  const preview = document.getElementById('ac-photo-preview');
  const empty = document.getElementById('photo-drop-empty');
  preview.src = '';
  preview.hidden = true;
  empty.hidden = false;

  document.getElementById('ac-photo-hint').textContent = '';
  document.getElementById('ac-photo-hint').classList.remove('error');
  document.getElementById('ac-form-hint').textContent = '';
  document.getElementById('ac-form-hint').classList.remove('error');

  resetSelect(document.getElementById('ac-province'), 'Select region first');
  resetSelect(document.getElementById('ac-city'), 'Select province first');
  resetSelect(document.getElementById('ac-barangay'), 'Select city first');
  clearZip();
  populateRegions();

  const backdrop = document.getElementById('add-court-backdrop');
  backdrop.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeAddCourtModal() {
  document.getElementById('add-court-backdrop').classList.remove('open');
  document.body.style.overflow = '';
}

document.addEventListener('DOMContentLoaded', () => {
  const photoInput = document.getElementById('ac-photo-input');
  if (photoInput) {
    photoInput.addEventListener('change', () => {
      const file = photoInput.files && photoInput.files[0];
      const hint = document.getElementById('ac-photo-hint');
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        hint.textContent = 'Please choose an image file.';
        hint.classList.add('error');
        photoInput.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        hint.textContent = 'Image is too large — please keep it under 5MB.';
        hint.classList.add('error');
        photoInput.value = '';
        return;
      }

      hint.textContent = '';
      hint.classList.remove('error');

      const reader = new FileReader();
      reader.onload = (e) => {
        newCourtPhotoDataUrl = e.target.result;
        const preview = document.getElementById('ac-photo-preview');
        const empty = document.getElementById('photo-drop-empty');
        preview.src = newCourtPhotoDataUrl;
        preview.hidden = false;
        empty.hidden = true;
      };
      reader.readAsDataURL(file);
    });
  }

  const form = document.getElementById('add-court-form');
  if (form) form.addEventListener('submit', handleAddCourtSubmit);

  const regionSelect = document.getElementById('ac-region');
  const provinceSelect = document.getElementById('ac-province');
  const citySelect = document.getElementById('ac-city');
  if (regionSelect) regionSelect.addEventListener('change', onRegionChange);
  if (provinceSelect) provinceSelect.addEventListener('change', onProvinceChange);
  if (citySelect) citySelect.addEventListener('change', onCityChange);
});

function formatDatePH(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${m}/${d}/${y}`;
}

function formatTime12h(timeStr) {
  if (!timeStr) return '';
  let [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${period}`;
}

async function handleAddCourtSubmit(e) {
  e.preventDefault();

  const formHint = document.getElementById('ac-form-hint');
  formHint.textContent = '';
  formHint.classList.remove('error');

  const name = document.getElementById('ac-name').value.trim();
  const street = document.getElementById('ac-street').value.trim();

  const regionSelect = document.getElementById('ac-region');
  const provinceSelect = document.getElementById('ac-province');
  const citySelect = document.getElementById('ac-city');
  const barangaySelect = document.getElementById('ac-barangay');

  const regionCode = regionSelect.value;
  const provinceCode = provinceSelect.value;
  const cityCode = citySelect.value;
  const barangayCode = barangaySelect.value;

  const zip = document.getElementById('ac-zip').value.trim();
  const country = document.getElementById('ac-country').value.trim();
  const mapLink = document.getElementById('ac-map-link').value.trim();

  const date = document.getElementById('ac-date').value;
  const timeStart = document.getElementById('ac-time-start').value;
  const timeEnd = document.getElementById('ac-time-end').value;
  const price = parseFloat(document.getElementById('ac-price').value);
  const maxPlayers = parseInt(document.getElementById('ac-max-players').value, 10);

  if (!name || !street || !regionCode || !cityCode || !barangayCode ||
      !date || !timeStart || !timeEnd || isNaN(price) || isNaN(maxPlayers)) {
    formHint.textContent = 'Please fill in every field, including the full address, before listing your court.';
    formHint.classList.add('error');
    return;
  }
  if (price < 0) {
    formHint.textContent = 'Price per head can\'t be negative.';
    formHint.classList.add('error');
    return;
  }
  if (maxPlayers < 2) {
    formHint.textContent = 'Max players should be at least 2.';
    formHint.classList.add('error');
    return;
  }

  const photo = newCourtPhotoDataUrl ||
    FALLBACK_COURT_PHOTOS[Math.floor(Math.random() * FALLBACK_COURT_PHOTOS.length)];

  const courtData = {
    name,
    photo,
    address: { street, regionCode, provinceCode, cityCode, barangayCode, zip, country, mapLink },
    schedule: { date, timeStart, timeEnd, price, maxPlayers }
  };

  const submitBtn = document.getElementById('btn-add-court-submit');
  const originalHtml = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = 'Loading…';

  try {
    const res = await fetch("/api/court/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(courtData)
    });

    const data = await res.json();

    if (res.ok) {
      showMessage("success", "✅ Court has been scheduled!");
      e.target.reset();
      closeAddCourtModal();

      addCourtCard({
        name,
        address: [street, `Brgy. ${getSelectedText(barangaySelect)}`, getSelectedText(citySelect),
                  /N\/A/i.test(getSelectedText(provinceSelect)) ? null : getSelectedText(provinceSelect),
                  zip, country].filter(Boolean).join(', '),
        dateDisplay: formatDatePH(date),
        timeDisplay: `${formatTime12h(timeStart)} – ${formatTime12h(timeEnd)}`,
        price,
        maxPlayers,
        photo: (data.court && data.court.photoUrl) || photo
      });
    } else {
      formHint.textContent = data.message || "Unable to save court.";
      formHint.classList.add('error');
    }
  } catch (err) {
    console.error(err);
    showMessage("error", "❌ Server error. Try again.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalHtml;
  }
}

function addCourtCard({ name, address, dateDisplay, timeDisplay, price, maxPlayers, photo }) {
  const list = document.getElementById('court-list');

  const priceText = `₱${price.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
  const slotsLeft = maxPlayers;
  const circumference = 87.96;
  const dashOffset = circumference;

  const card = document.createElement('article');
  card.className = 'court-card';
  card.dataset.status = 'available';
  card.style.setProperty('--delay', '.05s');

  card.innerHTML = `
    <div class="card-img-wrap">
      <img src="${photo}" alt="${escapeHtml(name)} court" class="card-img" loading="lazy" />
      <span class="img-badge new-badge">
        <span class="pulse-dot"></span> New Listing
      </span>
      <div class="img-overlay"></div>
    </div>

    <div class="card-body">
      <div class="card-head-row">
        <div>
          <div class="court-name-row">
            <svg class="ball-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M4.93 4.93c4.25 4.25 10.2 5.4 15.14 3.35M4.93 19.07c4.25-4.25 5.4-10.2 3.35-15.14M19.07 19.07c-4.25-4.25-5.4-10.2-3.35-15.14" />
            </svg>
            <h2 class="court-name">${escapeHtml(name)}</h2>
          </div>
          <div class="court-addr">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            ${escapeHtml(address)}
          </div>
        </div>
        <div class="slots-ring" title="${slotsLeft} remaining slots">
          <svg viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="14" fill="none" stroke="#e8f0fe" stroke-width="4" />
            <circle cx="18" cy="18" r="14" fill="none" stroke="#22c55e" stroke-width="4" stroke-dasharray="${circumference}"
              stroke-dashoffset="${dashOffset}" stroke-linecap="round" transform="rotate(-90 18 18)" />
          </svg>
          <div class="ring-label"><span class="ring-n">${slotsLeft}</span><span class="ring-s">left</span></div>
        </div>
      </div>

      <div class="info-grid">
        <div class="info-item">
          ${iconCalendar()}
          <span>${dateDisplay}</span>
        </div>
        <div class="info-item">
          ${iconClock()}
          <span>${timeDisplay}</span>
        </div>
        <div class="info-item highlight">
          ${iconPeso()}
          <span>${priceText} <em>/ head</em></span>
        </div>
        <div class="info-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span>${maxPlayers} Max Players</span>
        </div>
      </div>

      <div class="card-footer">
        <div class="slots-text available-text">
          ${iconCheck()}
          ${slotsLeft} Remaining Slots
        </div>
        <button class="btn-book" onclick="openModal('${escapeJs(name)}','${dateDisplay}','${timeDisplay}','${priceText}')">
          Book Now
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>
      </div>
    </div>
  `;

  list.prepend(card);
  filterCourts();
  updateHeroStats();
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function escapeJs(str) {
  return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function updateHeroStats() {
  const courtsEl = document.getElementById('stat-courts');
  const slotsEl = document.getElementById('stat-slots');
  if (courtsEl) courtsEl.textContent = document.querySelectorAll('.court-card').length;
  if (slotsEl) {
    const total = Array.from(document.querySelectorAll('.slots-ring .ring-n'))
      .reduce((sum, el) => sum + (parseInt(el.textContent, 10) || 0), 0);
    slotsEl.textContent = total;
  }
}

/* ── Idle session timeout (moved out of updateHeroStats — registers exactly once) ── */
const IDLE_LIMIT_MS = 15 * 60 * 1000; // must match server IDLE_TIMEOUT_MS
let idleTimer;

function resetIdleTimer() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(handleIdleTimeout, IDLE_LIMIT_MS);
}

async function handleIdleTimeout() {
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  } catch (e) {
    console.error('Logout request failed:', e);
  }
  window.location.href = '/login/login.html?expired=1';
}

['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(evt =>
  document.addEventListener(evt, resetIdleTimer)
);

/* ── Init on page load ── */
document.addEventListener('DOMContentLoaded', () => {
  loadCurrentUser();
  resetIdleTimer();
});