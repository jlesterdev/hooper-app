/* ═══════════════════════════════════
   CourtSide — Reserve Page JS
   Handles: nav, filters, and the merged
   Details → Payment → Success modal flow
═══════════════════════════════════ */

/* ── User Dropdown ── */
function toggleUserMenu() {
  const wrap     = document.getElementById('user-menu-wrap');
  const btn      = document.getElementById('user-menu-btn');
  const dropdown = document.getElementById('user-dropdown');
  const isOpen   = wrap.classList.toggle('open');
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
    cancelLogout();
  }
});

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

function doLogout() {
  const btn = document.querySelector('.btn-logout-confirm');
  btn.textContent = 'Logging out…';
  btn.disabled = true;

  setTimeout(() => {
    localStorage.removeItem("username");
    window.location.href = "/login/login.html";
  }, 1000);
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
  const chipText   = activeChip ? activeChip.textContent.toLowerCase() : 'all courts';
  const locVal     = document.getElementById('search-loc').value.toLowerCase().trim();

  const cards = document.querySelectorAll('.court-card');
  let visible = 0;

  cards.forEach(card => {
    const status = card.dataset.status; // 'available' | 'full'
    let show = true;

    if (chipText === 'available' && status !== 'available') show = false;
    if (chipText === 'full slot' && status !== 'full')      show = false;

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
  document.getElementById('modal-pre').textContent   = isFull ? 'Join Waitlist' : 'Confirm Reservation';

  document.getElementById('modal-details').innerHTML = `
    <div class="modal-detail-item">${iconCalendar()}${date}</div>
    <div class="modal-detail-item">${iconClock()}${time}</div>
    <div class="modal-detail-item" style="grid-column:1/-1">${iconPeso()}${rate} per head</div>`;

  document.getElementById('modal-players').value = 1;
  document.getElementById('modal-note').value    = '';
  updateTotal();

  const confirmBtn = document.getElementById('btn-confirm');
  if (isFull) {
    confirmBtn.innerHTML = `Join Waitlist ${iconArrowUp()}`;
    confirmBtn.style.background = 'linear-gradient(135deg,#6b7280,#4b5563)';
    confirmBtn.style.boxShadow  = '0 4px 14px rgba(75,85,99,.3)';
  } else {
    confirmBtn.innerHTML = `Continue to Payment ${iconChevronRight()}`;
    confirmBtn.style.background = '';
    confirmBtn.style.boxShadow  = '';
  }

  showView('view-details');

  const backdrop = document.getElementById('modal-backdrop');
  backdrop.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.remove('open');
  document.body.style.overflow = '';
  // Reset back to step 1 after the close transition finishes
  setTimeout(() => showView('view-details'), 250);
}

function adjustPlayers(delta) {
  const input = document.getElementById('modal-players');
  const next  = Math.max(1, Math.min(25, parseInt(input.value) + delta));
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
function proceedToPayment() {
  // Waitlist entries skip payment entirely
  if (booking.isFull) {
    finishBooking({ waitlist: true });
    return;
  }

  const total = (booking.rate * booking.players).toLocaleString('en-PH', { minimumFractionDigits: 2 });

  document.getElementById('pay-court-name').textContent = booking.name;
  document.getElementById('pay-total').innerHTML =
    `<span>Total Due</span><span class="total-amount">₱${total}</span>`;

  const ref = 'CS' + Date.now().toString().slice(-8);
  document.getElementById('qr-img').src =
    `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=CourtSide-${ref}`;

  const refInput = document.getElementById('gcash-ref');
  const hint     = document.getElementById('gcash-ref-hint');
  refInput.value = '';
  hint.textContent = 'Enter the 13-digit reference number from your GCash receipt.';
  hint.classList.remove('error');
  document.getElementById('agree-policy').checked = false;

  showView('view-payment');
}

/* ── Step 2: Confirm Payment → shows the payment result in Step 3 ── */
function confirmPayment() {
  const refInput = document.getElementById('gcash-ref');
  const hint     = document.getElementById('gcash-ref-hint');
  const agree    = document.getElementById('agree-policy');
  const ref      = refInput.value.trim();

  if (ref.length < 6) {
    hint.textContent = 'Please enter a valid GCash reference number.';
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
  btn.innerHTML = 'Verifying…';

  // Simulate a brief verification step before showing the payment result
  setTimeout(() => {
    btn.disabled = false;
    btn.innerHTML = originalText;
    finishBooking({ waitlist: false, ref });
  }, 1100);
}

/* ── Step 3: Display the payment result inside the same modal ── */
function finishBooking({ waitlist, ref }) {
  const total = (booking.rate * booking.players).toLocaleString('en-PH', { minimumFractionDigits: 2 });

  document.getElementById('success-title').textContent = waitlist ? 'Added to Waitlist' : 'Payment Successful';
  document.getElementById('success-court').textContent = booking.name;

  document.getElementById('success-details').innerHTML = waitlist
    ? `<div class="modal-detail-item" style="grid-column:1/-1">
         You'll be notified when a slot opens up for ${booking.date}, ${booking.time}.
       </div>`
    : `<div class="modal-detail-item">${iconCalendar()}${booking.date}</div>
       <div class="modal-detail-item">${iconClock()}${booking.time}</div>
       <div class="modal-detail-item" style="grid-column:1/-1">${iconCheck()}Ref: ${ref}</div>
       <div class="modal-detail-item" style="grid-column:1/-1">${iconPeso()}₱${total} paid via GCash</div>`;

  showView('view-success');

  document.body.style.overflow = 'hidden';
  document.getElementById('modal-backdrop').classList.add('open');

  showToast(waitlist ? `Added to waitlist for ${booking.name}` : `Payment confirmed for ${booking.name}! 🎉`);
}

/* ── Toast ── */
function showToast(msg) {
  const toast = document.getElementById('toast');
  const msgEl = document.getElementById('toast-msg');
  msgEl.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

/* ── Email confirmation ── */
async function sendBookingEmail(ref) {
  const token = localStorage.getItem('token'); // set this in login.js on successful login
  const name  = localStorage.getItem('username') || 'Player';

  if (!token) {
    console.warn('No auth token on file — skipping confirmation email.');
    return;
  }

  const total = (booking.rate * booking.players).toFixed(2);

  try {
    const res = await fetch('/api/bookings/send-confirmation', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        name,
        court: booking.name,
        date: booking.date,
        time: booking.time,
        price: `₱${total}`,
        players: booking.players,
        ref
      })
    });

    if (!res.ok) throw new Error('Email request failed');
  } catch (err) {
    console.error('Failed to send confirmation email:', err);
  }
}

function finishBooking({ waitlist, ref }) {
  const total = (booking.rate * booking.players).toLocaleString('en-PH', { minimumFractionDigits: 2 });

  document.getElementById('success-title').textContent = waitlist ? 'Added to Waitlist' : 'Payment Successful';
  document.getElementById('success-court').textContent = booking.name;

  document.getElementById('success-details').innerHTML = waitlist
    ? `<div class="modal-detail-item" style="grid-column:1/-1">
         You'll be notified when a slot opens up for ${booking.date}, ${booking.time}.
       </div>`
    : `<div class="modal-detail-item">${iconCalendar()}${booking.date}</div>
       <div class="modal-detail-item">${iconClock()}${booking.time}</div>
       <div class="modal-detail-item" style="grid-column:1/-1">${iconCheck()}Ref: ${ref}</div>
       <div class="modal-detail-item" style="grid-column:1/-1">${iconPeso()}₱${total} paid via GCash</div>`;

  showView('view-success');

  document.body.style.overflow = 'hidden';
  document.getElementById('modal-backdrop').classList.add('open');

  showToast(waitlist ? `Added to waitlist for ${booking.name}` : `Payment confirmed for ${booking.name}! 🎉`);

  if (!waitlist) {
    sendBookingEmail(ref); // fire-and-forget, doesn't block the success view
  }
}