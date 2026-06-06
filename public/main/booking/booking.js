/* ═══════════════════════════════════
   CourtSide — Reserve Page JS
═══════════════════════════════════ */

/* ── User Dropdown ── */
function toggleUserMenu() {
  const wrap    = document.getElementById('user-menu-wrap');
  const btn     = document.getElementById('user-menu-btn');
  const dropdown = document.getElementById('user-dropdown');
  const isOpen  = wrap.classList.toggle('open');
  btn.setAttribute('aria-expanded', isOpen);
  dropdown.setAttribute('aria-hidden', !isOpen);
}

// Close dropdown when clicking outside
document.addEventListener('click', function(e) {
  const wrap = document.getElementById('user-menu-wrap');
  if (wrap && !wrap.contains(e.target)) {
    wrap.classList.remove('open');
    document.getElementById('user-menu-btn').setAttribute('aria-expanded', false);
  }
});

// Close on Escape
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    document.getElementById('user-menu-wrap').classList.remove('open');
    closeModal();
    cancelLogout();
  }
});

/* ── Logout ── */
function confirmLogout() {
  // close user dropdown first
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
  
  // Simulate logout redirect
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
  const dateVal    = document.getElementById('search-date').value;
  const locVal     = document.getElementById('search-loc').value.toLowerCase().trim();

  const cards = document.querySelectorAll('.court-card');
  let visible = 0;

  cards.forEach(card => {
    const status = card.dataset.status; // 'available' | 'full'
    let show = true;

    if (chipText === 'available' && status !== 'available') show = false;
    if (chipText === 'full slot' && status !== 'full')      show = false;

    // Basic location text match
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

/* ── Booking Modal ── */
let currentRate = 0;

function openModal(name, date, time, rate, isFull = false) {
  const rateNum = parseFloat(rate.replace(/[^0-9.]/g, ''));
  currentRate   = rateNum;

  document.getElementById('modal-title').textContent = name;
  document.getElementById('modal-pre').textContent   = isFull ? 'Join Waitlist' : 'Confirm Reservation';

  document.getElementById('modal-details').innerHTML = `
    <div class="modal-detail-item">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
      </svg>${date}
    </div>
    <div class="modal-detail-item">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </svg>${time}
    </div>
    <div class="modal-detail-item" style="grid-column:1/-1">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
      </svg>${rate} per head
    </div>`;

  document.getElementById('modal-players').value = 1;
  document.getElementById('modal-note').value    = '';
  updateTotal();

  const confirmBtn = document.getElementById('btn-confirm');
  if (isFull) {
    confirmBtn.innerHTML = `Join Waitlist <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M18 15l-6-6-6 6"/></svg>`;
    confirmBtn.style.background = 'linear-gradient(135deg,#6b7280,#4b5563)';
    confirmBtn.style.boxShadow  = '0 4px 14px rgba(75,85,99,.3)';
  } else {
    confirmBtn.innerHTML = `Confirm Booking <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><polyline points="20 6 9 17 4 12"/></svg>`;
    confirmBtn.style.background = '';
    confirmBtn.style.boxShadow  = '';
  }

  const backdrop = document.getElementById('modal-backdrop');
  backdrop.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.remove('open');
  document.body.style.overflow = '';
}

function adjustPlayers(delta) {
  const input = document.getElementById('modal-players');
  const next  = Math.max(1, Math.min(25, parseInt(input.value) + delta));
  input.value = next;
  updateTotal();
}

function updateTotal() {
  const players = parseInt(document.getElementById('modal-players').value) || 1;
  const total   = (currentRate * players).toLocaleString('en-PH', { minimumFractionDigits: 2 });
  document.getElementById('modal-total').innerHTML =
    `<span>Total (${players} player${players !== 1 ? 's' : ''})</span>
     <span class="total-amount">₱${total}</span>`;
}

function confirmBooking() {
  const courtName = document.getElementById('modal-title').textContent;
  closeModal();
  showToast(`Booking confirmed for ${courtName}! 🎉`);
}

/* ── Toast ── */
function showToast(msg) {
  const toast  = document.getElementById('toast');
  const msgEl  = document.getElementById('toast-msg');
  msgEl.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}