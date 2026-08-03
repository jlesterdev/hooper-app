/* Password visibility toggle */
function togglePwd(id, btn) {
    const input = document.getElementById(id);
    const isText = input.type === 'text';
    input.type = isText ? 'password' : 'text';
    btn.querySelector('svg').innerHTML = isText
    ? '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'
    : '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';
}

/* Password strength */
document.getElementById('password').addEventListener('input', function() {
    const val = this.value;
    let score = 0;
    if (val.length >= 8)              score++;
    if (/[A-Z]/.test(val))            score++;
    if (/[0-9]/.test(val))            score++;
    if (/[^A-Za-z0-9]/.test(val))     score++;
    const bars = document.querySelectorAll('.bar');
    const label = document.getElementById('strength-label');
    const levels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
    const classes = ['', 'weak', 'fair', 'good', 'strong'];
    bars.forEach((b, i) => {
    b.className = 'bar';
    if (i < score) b.classList.add(classes[score]);
    });
    label.textContent = val ? levels[score] : 'Strength';
    label.className = 'strength-label ' + (val ? classes[score] : '');
});

document.querySelector("form").addEventListener("submit", async function (e) {
    e.preventDefault();

    const form = e.target;

    const termsErr = document.getElementById("terms-err");
    if (!form.terms.checked) {
        termsErr.textContent = "You must agree to the Terms of Service and Privacy Policy to continue.";
        return;
    }
    termsErr.textContent = "";

    const submitBtn = form.querySelector(".btn-submit");
    setButtonLoading(submitBtn, true, "Creating account…");

    const data = {
        firstName: form.firstName.value,
        middleName: form.middleName.value,
        lastName: form.lastName.value,
        birthdate: form.birthdate.value,
        gender: form.gender.value,
        email: form.email.value.toLowerCase().trim(),
        mobile: form.mobile.value,
        username: form.username.value.toLowerCase().trim(),
        password: form.password.value,
        confirmPassword: form.confirmPassword.value,
        userType: form.userType.value,
        terms: form.terms.checked
    };

    try {
        const res = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        // ✅ removed the stray `return` that was blocking everything below
        const result = await res.json();

        if (!res.ok) {
            showMessage("error", result.message);
            setButtonLoading(submitBtn, false);
            return;
        }

        showMessage("success", "Registration successful! 🏀 Redirecting...");
        setTimeout(() => { window.location.href = "/login/login.html"; }, 2000);

    } catch (err) {
        console.error(err);
        showMessage("error", "Server error. Try again.");
        setButtonLoading(submitBtn, false);
    }
});

function showMessage(type, text) {
  const toast = document.getElementById("toast");

  if (!toast) {
    console.error("Toast element not found");
    return;
  }

  toast.className = `toast ${type} show`;
  toast.innerText = text;

  setTimeout(() => {
    toast.className = "toast";
  }, 2500);
}