// Shared helper: toggle a spinning-circle loading state on a button while an
// async action (login, payment, save, etc.) is in flight.
function setButtonLoading(btn, isLoading, loadingText = 'Please wait…') {
  if (!btn) return;

  if (isLoading) {
    if (btn.dataset.originalHtml === undefined) {
      btn.dataset.originalHtml = btn.innerHTML;
    }
    btn.disabled = true;
    btn.classList.add('is-loading');
    btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${loadingText}</span>`;
  } else {
    btn.disabled = false;
    btn.classList.remove('is-loading');
    if (btn.dataset.originalHtml !== undefined) {
      btn.innerHTML = btn.dataset.originalHtml;
      delete btn.dataset.originalHtml;
    }
  }
}
