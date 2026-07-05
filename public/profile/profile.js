document.addEventListener('DOMContentLoaded', () => {
  loadProfile();
  renderMockBookings(); // prototype sidebar — swap for a real fetch later
});

async function loadProfile() {
  const card = document.getElementById('profile-card');

  try {
    const res = await fetch('/api/profile/me', { credentials: 'include' });

    if (res.status === 401) {
      window.location.href = '/login/login.html';
      return;
    }

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to load profile');

    renderProfile(data.user);
  } catch (err) {
    console.error(err);
    card.innerHTML = `<p class="error-text">Could not load your profile. Please try again later.</p>`;
  }
}

function renderProfile(user) {
  const card = document.getElementById('profile-card');
  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
  const role = user.user_type === 1 ? 'Organizer' : 'Player';
  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '';
  const bio = user.bio || '';

  card.innerHTML = `
    <div class="profile-cover"></div>

    <div class="profile-header">
      <div class="profile-avatar">${initials}</div>
      <div class="profile-name-row">
        <div>
          <h1 class="profile-name">${escapeHtml(user.first_name)} ${escapeHtml(user.last_name)}</h1>
          <div class="profile-role-badge">🏀 ${role}</div>
          <div class="profile-username">@${escapeHtml(user.user_name)}</div>
        </div>
        ${memberSince ? `<div class="member-since">Member since ${memberSince}</div>` : ''}
      </div>
    </div>

    <div class="contact-strip">
      <div class="contact-item">
        <svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
        ${escapeHtml(user.email)}
      </div>
      <div class="contact-item">
        <svg viewBox="0 0 24 24"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
        ${escapeHtml(user.mobile)}
      </div>
    </div>

    <div class="profile-section">
      <div class="section-label">
        <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        Bio
      </div>
      <p class="bio-text ${bio ? '' : 'placeholder'}" id="bio-display">${escapeHtml(bio) || 'No bio yet — tell other players a bit about yourself.'}</p>
      <div class="bio-edit-row">
        <textarea id="bio-input" rows="3" maxlength="300" placeholder="e.g. Point guard, weekend warrior, always down for a 3v3…">${escapeHtml(bio)}</textarea>
        <div class="bio-edit-footer">
          <span class="char-count" id="char-count">${bio.length}/300</span>
          <div style="display:flex; align-items:center; gap:.75rem;">
            <span class="save-status" id="save-status">Saved ✓</span>
            <button class="btn-save-bio" id="btn-save-bio" onclick="saveBio()">Save Bio</button>
          </div>
        </div>
      </div>
    </div>

    <div class="profile-section">
      <div class="section-label">
        <svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 4h3a2 2 0 0 1 2 2 5 5 0 0 1-5 5M7 4H4a2 2 0 0 0-2 2 5 5 0 0 0 5 5"/></svg>
        Tournament History
      </div>
      <div class="history-empty-state">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        <p>No tournaments played yet.</p>
        <span>Your game history and stats will show up here after your first match.</span>
      </div>
    </div>
  `;

  const bioInput = document.getElementById('bio-input');
  bioInput.addEventListener('input', () => {
    document.getElementById('char-count').textContent = `${bioInput.value.length}/300`;
  });
}

async function saveBio() {
  const bioInput = document.getElementById('bio-input');
  const bio = bioInput.value.trim();
  const btn = document.getElementById('btn-save-bio');
  const status = document.getElementById('save-status');

  btn.disabled = true;
  btn.textContent = 'Saving…';

  try {
    const res = await fetch('/api/profile/me/bio', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ bio })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    const bioDisplay = document.getElementById('bio-display');
    bioDisplay.textContent = bio || 'No bio yet — tell other players a bit about yourself.';
    bioDisplay.classList.toggle('placeholder', !bio);

    status.classList.add('show');
    setTimeout(() => status.classList.remove('show'), 2000);
  } catch (err) {
    console.error(err);
    alert('Could not save bio: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Bio';
  }
}

/* ── PROTOTYPE: static mock data for the sidebar ── */
function renderMockBookings() {
  const list = document.getElementById('upcoming-list');

  const mockBookings = [
    { court: 'NBS College', date: 'Mar 3, 2026', time: '8:00 – 10:00 PM', price: '₱280.00', players: 3, status: 'confirmed' },
    { court: 'Laguna Sports Arena', date: 'Mar 4, 2026', time: '6:00 – 9:00 PM', price: '₱350.00', players: 5, status: 'confirmed' },
    { court: 'Tondo Court', date: 'Mar 8, 2026', time: '8:00 – 10:00 PM', price: '₱280.00', players: 1, status: 'waitlist' },
  ];

  if (!mockBookings.length) {
    list.innerHTML = `
      <div class="sidebar-empty">
        <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        <p>No upcoming games</p>
        <span>Book a court to see it here.</span>
      </div>`;
    return;
  }

  list.innerHTML = mockBookings.map(b => `
    <div class="booking-item">
      <div class="booking-court">${escapeHtml(b.court)}</div>
      <div class="booking-meta">
        <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        ${escapeHtml(b.date)}
      </div>
      <div class="booking-meta">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        ${escapeHtml(b.time)}
      </div>
      <div class="booking-meta">
        <svg viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
        ${escapeHtml(b.price)} · ${b.players} player${b.players !== 1 ? 's' : ''}
      </div>
      <span class="booking-badge ${b.status}">${b.status === 'confirmed' ? 'Confirmed' : 'Waitlisted'}</span>
    </div>
  `).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}