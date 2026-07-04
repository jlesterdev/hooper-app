/* ═══════════════════════════════════
   CourtSide — GCash Payment Step
   Modular: attaches to existing booking modal
═══════════════════════════════════ */

const GCASH_QR_URL = "/asset/images/gcash-qr.png"; // static QR image, replace with your merchant QR
const REF_NUMBER_LENGTH = 13;

let pendingBooking = null; // holds booking details between confirm -> payment step

/* Called instead of confirmBooking() directly */
function proceedToPayment() {
  const courtName = document.getElementById('modal-title').textContent;
  const players    = parseInt(document.getElementById('modal-players').value) || 1;
  const note       = document.getElementById('modal-note').value;
  const totalText  = document.getElementById('modal-total').querySelector('.total-amount').textContent;

  pendingBooking = { courtName, players, note, totalText };

  renderPaymentStep();
}

function renderPaymentStep() {
  const modal = document.getElementById('booking-modal');

  // Swap modal body content into a payment view
  modal.querySelector('.modal-header').style.display = 'none';
  modal.querySelector('.modal-details').style.display = 'none';
  modal.querySelectorAll('.modal-field').forEach(f => f.style.display = 'none');
  modal.querySelector('.modal-total').style.display = 'none';
  modal.querySelector('.modal-actions').style.display = 'none';

  let paymentView = document.getElementById('payment-view');
  if (!paymentView) {
    paymentView = document.createElement('div');
    paymentView.id = 'payment-view';
    modal.appendChild(paymentView);
  }

  paymentView.innerHTML = `
    <div class="payment-header">
      <span class="gcash-badge">GCash</span>
      <h3 class="modal-title">Scan to Pay</h3>
      <p class="payment-sub">${pendingBooking.courtName} — ${pendingBooking.totalText}</p>
    </div>

    <div class="qr-wrap">
      <img src="${GCASH_QR_URL}" alt="GCash QR Code" class="qr-img"/>
    </div>

    <div class="modal-field">
      <label for="gcash-ref">GCash Reference Number</label>
      <input type="text" id="gcash-ref" maxlength="13" placeholder="13-digit reference number"
             oninput="this.value = this.value.replace(/\\D/g,'')"/>
      <p class="field-hint" id="ref-hint"></p>
    </div>

    <div class="payment-divider"><span>or</span></div>

    <div class="modal-field">
      <label class="checkbox-row">
        <input type="checkbox" id="email-proof-toggle" onchange="toggleEmailField()"/>
        Send payment proof to my email instead
      </label>
      <input type="email" id="proof-email" placeholder="you@email.com" style="display:none; margin-top:.5rem;"/>
    </div>

    <div class="modal-actions">
      <button class="btn-cancel" onclick="backToBooking()">Back</button>
      <button class="btn-confirm" id="btn-payment-confirm" onclick="submitPayment()">
        Confirm Payment
      </button>
    </div>
  `;
}

function toggleEmailField() {
  const checked = document.getElementById('email-proof-toggle').checked;
  const emailField = document.getElementById('proof-email');
  const refField    = document.getElementById('gcash-ref');
  emailField.style.display = checked ? 'block' : 'none';
  refField.required = !checked;
}

function backToBooking() {
  document.getElementById('payment-view').remove();
  const modal = document.getElementById('booking-modal');
  modal.querySelector('.modal-header').style.display = '';
  modal.querySelector('.modal-details').style.display = '';
  modal.querySelectorAll('.modal-field').forEach(f => f.style.display = '');
  modal.querySelector('.modal-total').style.display = '';
  modal.querySelector('.modal-actions').style.display = '';
}

function submitPayment() {
  const ref   = document.getElementById('gcash-ref').value;
  const useEmail = document.getElementById('email-proof-toggle').checked;
  const email = document.getElementById('proof-email').value;
  const hint  = document.getElementById('ref-hint');

  if (!useEmail) {
    if (ref.length !== REF_NUMBER_LENGTH) {
      hint.textContent = `Reference number must be exactly ${REF_NUMBER_LENGTH} digits.`;
      hint.classList.add('error');
      return;
    }
  } else if (!email || !email.includes('@')) {
    alert('Please enter a valid email.');
    return;
  }

  // TODO: replace with real API call to your backend
  // fetch('/api/bookings/payment', { method: 'POST', body: JSON.stringify({...pendingBooking, ref, email}) })

  closeModal();
  showToast(`Payment ${useEmail ? 'proof will be sent to ' + email : 'reference received'} — booking pending confirmation! 🎉`);
}