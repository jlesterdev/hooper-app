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

// /* User type conditional sections */
// function onUserTypeChange(val) {
//     document.getElementById('section-player').classList.toggle('hidden', val !== 'player');
//     document.getElementById('section-owner').classList.toggle('hidden', val !== 'owner');

//     // Update step 3
//     const step3 = document.querySelector('[data-step="3"]');
//     if (val === 'player')  { step3.querySelector('.step-label').textContent = 'Player Info'; step3.classList.add('active'); }
//     else if (val === 'owner') { step3.querySelector('.step-label').textContent = 'Organizer Info'; step3.classList.add('active'); }
//     else { step3.classList.remove('active'); }

//     // Step 2 active
//     document.querySelector('[data-step="2"]').classList.add('active');
// }

/* Basic submit handler */
function handleSubmit(e) {
    e.preventDefault();
    const btn = document.querySelector('.btn-submit');
    btn.classList.add('loading');
    btn.querySelector('.btn-text').textContent = 'Creating…';
    setTimeout(() => {
    btn.classList.remove('loading');
    btn.querySelector('.btn-text').textContent = 'Account Created! 🎉';
    btn.style.background = 'var(--success)';
    setTimeout(() => {
        btn.querySelector('.btn-text').textContent = 'Create Account';
        btn.style.background = '';
    }, 2500);
    }, 1800);
}