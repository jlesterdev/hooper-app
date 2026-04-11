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
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();

    if (res.ok && data.token) {
      localStorage.setItem("token", data.token);

      showMessage("success", "Login successful 🏀 Redirecting...");

      setTimeout(() => {
        window.location.href = "/dashboard/dashboard.html";
      }, 1200);

    } else {
      // 🔥 WRONG LOGIN MESSAGE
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

  toast.className = `toast ${type} show`;
  toast.innerText = text;

  setTimeout(() => {
    toast.className = "toast";
  }, 2500);
}

