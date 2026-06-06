/* Dropdown */
function handleChange(el) {
  const ph = document.getElementById('placeholder');
  if (el.value) {
    ph.classList.add('hidden');
    el.classList.add('selected');
  } else {
    ph.classList.remove('hidden');
    el.classList.remove('selected');
  }
}