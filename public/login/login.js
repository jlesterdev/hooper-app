function togglePwd(btn) {
  const input = document.getElementById('password');
  const isText = input.type === 'text';
  input.type = isText ? 'password' : 'text';
  btn.querySelector('svg').innerHTML = isText
    ? '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'
    : '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';
}

function rippleEffect(e, btn) {
  const circle = document.createElement('span');
  const diameter = Math.max(btn.clientWidth, btn.clientHeight);
  const radius = diameter / 2;
  const rect = btn.getBoundingClientRect();
  circle.style.width = circle.style.height = `${diameter}px`;
  circle.style.left = `${e.clientX - rect.left - radius}px`;
  circle.style.top = `${e.clientY - rect.top - radius}px`;
  circle.classList.add('ripple');
  btn.querySelector('.ripple')?.remove();
  btn.appendChild(circle);
}

async function login() {
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;
  const btn = document.getElementById("loginBtn");

  btn.disabled = true;
  btn.innerText = "Logging in...";

  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();

    if (res.ok) {
      showMessage("success", "Login successful 🏀 Redirecting...");
      setTimeout(() => { window.location.href = "/booking/booking.html"; }, 1200);
    } else {
      showMessage("error", data.message || "Invalid credentials");
    }
  } catch (error) {
    console.error(error);
    showMessage("error", "Server error. Try again.");
  }

  btn.disabled = false;
  btn.innerText = "Login";
}

function showMessage(type, text) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.className = `toast ${type} show`;
  toast.innerText = text;
  setTimeout(() => { toast.className = "toast"; }, 2500);
}

// Trigger login on Enter, only if username or password fields have a value
function handleEnterKey(e) {
  if (e.key !== "Enter") return;

  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  if (username || password) {
    login();
  }
}

document.getElementById("username").addEventListener("keydown", handleEnterKey);
document.getElementById("password").addEventListener("keydown", handleEnterKey);

if (new URLSearchParams(window.location.search).get('expired') === '1') {
  window.addEventListener('DOMContentLoaded', () => {
    showMessage('error', 'Your session expired due to inactivity. Please log in again.');
  });
}