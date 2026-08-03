const statusEl = document.getElementById('payments-status');
const tableEl = document.getElementById('payments-table');
const bodyEl = document.getElementById('payments-body');

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

async function checkAccess() {
  const res = await fetch('/api/profile/me', { credentials: 'include' });

  if (res.status === 401) {
    window.location.href = '/login/login.html';
    return false;
  }
  if (!res.ok) {
    statusEl.textContent = 'Could not load your profile.';
    statusEl.classList.add('error');
    return false;
  }

  const { user } = await res.json();
  if (user.user_type !== 1) {
    window.location.href = '/booking/booking.html';
    return false;
  }
  return true;
}

function renderRow(p) {
  const tr = document.createElement('tr');
  tr.dataset.bookingId = p.booking_id;

  const amount = Number(p.amount_due).toLocaleString('en-PH', { minimumFractionDigits: 2 });
  const submitted = new Date(p.submitted_at).toLocaleString('en-PH');

  tr.innerHTML = `
    <td>${escapeHtml(p.first_name)} ${escapeHtml(p.last_name)} (@${escapeHtml(p.user_name)})</td>
    <td>${escapeHtml(p.court_name)}</td>
    <td>${escapeHtml(p.event_date)}, ${escapeHtml(p.event_time)}</td>
    <td>${p.players}</td>
    <td>₱${amount}</td>
    <td>${escapeHtml(p.reference_number)}</td>
    <td>${submitted}</td>
    <td>
      <button class="btn-verify" data-action="verify">Verify</button>
      <button class="btn-reject" data-action="reject">Reject</button>
    </td>
  `;

  const verifyBtn = tr.querySelector('[data-action="verify"]');
  const rejectBtn = tr.querySelector('[data-action="reject"]');
  verifyBtn.addEventListener('click', () => actOnBooking(p.booking_id, 'verify', verifyBtn));
  rejectBtn.addEventListener('click', () => actOnBooking(p.booking_id, 'reject', rejectBtn));

  return tr;
}

async function loadPending() {
  statusEl.hidden = false;
  statusEl.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span>Loading…';
  statusEl.classList.remove('error');
  tableEl.hidden = true;

  try {
    const res = await fetch('/api/bookings/pending', { credentials: 'include' });
    if (!res.ok) throw new Error('Failed to load pending payments');

    const { pending } = await res.json();

    bodyEl.innerHTML = '';
    if (!pending.length) {
      statusEl.textContent = 'No payments waiting for review.';
      return;
    }

    pending.forEach(p => bodyEl.appendChild(renderRow(p)));
    statusEl.hidden = true;
    tableEl.hidden = false;
  } catch (err) {
    console.error(err);
    statusEl.textContent = 'Could not load pending payments.';
    statusEl.classList.add('error');
  }
}

async function actOnBooking(bookingId, action, clickedBtn) {
  const row = document.querySelector(`tr[data-booking-id="${bookingId}"]`);
  const buttons = row ? row.querySelectorAll('button') : [];

  let reason = null;
  if (action === 'reject') {
    reason = prompt('Reason for rejecting this payment (optional):') || '';
  }

  buttons.forEach(b => b.disabled = true);
  setButtonLoading(clickedBtn, true, action === 'reject' ? 'Rejecting…' : 'Verifying…');

  try {
    const res = await fetch(`/api/bookings/${bookingId}/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(action === 'reject' ? { reason } : {})
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Could not ${action} this payment`);

    row?.remove();
    if (!bodyEl.children.length) {
      tableEl.hidden = true;
      statusEl.hidden = false;
      statusEl.textContent = 'No payments waiting for review.';
    }
  } catch (err) {
    console.error(err);
    alert(err.message);
    buttons.forEach(b => b.disabled = false);
    setButtonLoading(clickedBtn, false);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const allowed = await checkAccess();
  if (allowed) loadPending();
});
