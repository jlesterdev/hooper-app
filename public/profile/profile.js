document.addEventListener('DOMContentLoaded', () => {
  init();
});

/* ── Deterministic "jersey number" from the username, so every player has one without a schema change ── */
function jerseyNumberFrom(username) {
  let hash = 0;
  for (let i = 0; i < username.length; i++) hash = (hash * 31 + username.charCodeAt(i)) >>> 0;
  return String(hash % 100).padStart(2, '0');
}

/* ── Fun progression tag based on confirmed games played ── */
function playerTier(gamesPlayed) {
  if (gamesPlayed >= 10) return { icon: '🏆', label: 'MVP Candidate' };
  if (gamesPlayed >= 5) return { icon: '🔥', label: 'Baller' };
  if (gamesPlayed >= 1) return { icon: '⛹️', label: 'Regular' };
  return { icon: '🌱', label: 'Rookie' };
}

async function init() {
  const card = document.getElementById('profile-card');

  try {
    const [profileRes, bookingsRes] = await Promise.all([
      fetch('/api/profile/me', { credentials: 'include' }),
      fetch('/api/bookings/mine', { credentials: 'include' }),
    ]);

    if (profileRes.status === 401) {
      window.location.href = '/login/login.html';
      return;
    }

    const profileData = await profileRes.json();
    if (!profileRes.ok) throw new Error(profileData.message || 'Failed to load profile');

    const bookingsData = bookingsRes.ok
      ? await bookingsRes.json()
      : { stats: { gamesPlayed: 0, active: 0, waitlisted: 0 } };

    renderProfile(profileData.user, bookingsData.stats);
  } catch (err) {
    console.error(err);
    card.innerHTML = `<p class="error-text">Could not load your profile. Please try again later.</p>`;
  }
}

function renderProfile(user, stats) {
  const card = document.getElementById('profile-card');
  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
  const role = user.user_type === 1 ? 'Organizer' : 'Player';
  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '';
  const bio = user.bio || '';
  const tier = playerTier(stats.gamesPlayed);

  const coverStyle = user.cover_url
    ? ` style="background-image:url('${user.cover_url}');background-size:cover;background-position:center;background-repeat:no-repeat;"`
    : '';
  const avatarInner = user.photo_url
    ? `<img class="avatar-img" src="${user.photo_url}" alt="Profile photo" />`
    : initials;
  const jerseyNumber = user.jersey_number != null ? user.jersey_number : parseInt(jerseyNumberFrom(user.user_name), 10);

  card.innerHTML = `
    <div class="profile-cover"${coverStyle}>
      <button type="button" class="cover-edit-btn" id="btn-edit-cover">
        <svg viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
        Change Cover
      </button>
      <input type="file" id="cover-input" accept="image/*" hidden />
    </div>

    <div class="profile-header">
      <div class="avatar-wrap">
        <div class="profile-avatar">${avatarInner}</div>
        <span class="jersey-number"><span id="jersey-badge-text">#${String(jerseyNumber).padStart(2, '0')}</span></span>
        <button type="button" class="avatar-edit-btn" id="btn-edit-avatar" aria-label="Change profile photo">
          <svg viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
        </button>
        <input type="file" id="avatar-input" accept="image/*" hidden />
      </div>
      <div class="profile-name-row">
        <div>
          <h1 class="profile-name">${escapeHtml(user.first_name)} ${escapeHtml(user.last_name)}</h1>
          <div class="badge-row">
            <div class="profile-role-badge">🏀 ${role}</div>
            <div class="profile-tier-badge">${tier.icon} ${tier.label}</div>
          </div>
          <div class="profile-username">@${escapeHtml(user.user_name)}</div>
          <div class="jersey-edit-row">
            <label for="jersey-input">Jersey #</label>
            <input type="number" id="jersey-input" min="0" max="99" value="${jerseyNumber}" />
            <button type="button" class="btn-save-jersey" id="btn-save-jersey">Save</button>
            <span class="save-status" id="jersey-save-status">Saved ✓</span>
          </div>
        </div>
        ${memberSince ? `<div class="member-since">Member since ${memberSince}</div>` : ''}
      </div>
    </div>

    <div class="stat-row">
      <div class="stat-tile highlight">
        <span class="stat-n">${stats.gamesPlayed}</span>
        <span class="stat-l">Games Played</span>
      </div>
      <div class="stat-tile">
        <span class="stat-n">${stats.active}</span>
        <span class="stat-l">Active Bookings</span>
      </div>
      ${stats.waitlisted > 0 ? `
        <div class="stat-tile">
          <span class="stat-n">${stats.waitlisted}</span>
          <span class="stat-l">On Waitlist</span>
        </div>` : ''}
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

  const avatarInput = document.getElementById('avatar-input');
  const avatarBtn = document.getElementById('btn-edit-avatar');
  avatarBtn.addEventListener('click', () => avatarInput.click());
  avatarInput.addEventListener('change', () =>
    handleImageUpload(avatarInput, avatarBtn, '/api/profile/me/photo', 'photo', applyAvatar));

  const coverInput = document.getElementById('cover-input');
  const coverBtn = document.getElementById('btn-edit-cover');
  coverBtn.addEventListener('click', () => coverInput.click());
  coverInput.addEventListener('change', () =>
    handleImageUpload(coverInput, coverBtn, '/api/profile/me/cover', 'cover', applyCover));

  document.getElementById('btn-save-jersey').addEventListener('click', saveJerseyNumber);
}

async function saveJerseyNumber() {
  const input = document.getElementById('jersey-input');
  const btn = document.getElementById('btn-save-jersey');
  const status = document.getElementById('jersey-save-status');
  const value = parseInt(input.value, 10);

  if (!Number.isInteger(value) || value < 0 || value > 99) {
    alert('Jersey number must be between 0 and 99.');
    return;
  }

  setButtonLoading(btn, true, 'Saving…');

  try {
    const res = await fetch('/api/profile/me/jersey-number', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ jerseyNumber: value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Could not save jersey number');

    document.getElementById('jersey-badge-text').textContent = `#${String(value).padStart(2, '0')}`;
    status.classList.add('show');
    setTimeout(() => status.classList.remove('show'), 2000);
  } catch (err) {
    console.error(err);
    alert('Could not save jersey number: ' + err.message);
  } finally {
    setButtonLoading(btn, false);
  }
}

/* ── Profile photo / cover upload — mirrors the court-photo pattern: read as a
   data URL client-side, store it as-is (no separate file storage/CDN) ── */
async function handleImageUpload(input, triggerBtn, endpoint, field, onSuccess) {
  const file = input.files && input.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Please choose an image file.');
    input.value = '';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    alert('Image is too large — please keep it under 5MB.');
    input.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = async (e) => {
    const dataUrl = e.target.result;
    setButtonLoading(triggerBtn, true, '');
    try {
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ [field]: dataUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not update photo');

      onSuccess(dataUrl);
    } catch (err) {
      console.error(err);
      alert('Could not update photo: ' + err.message);
    } finally {
      input.value = '';
      setButtonLoading(triggerBtn, false);
    }
  };
  reader.readAsDataURL(file);
}

function applyAvatar(dataUrl) {
  const avatar = document.querySelector('.profile-avatar');
  avatar.innerHTML = `<img class="avatar-img" src="${dataUrl}" alt="Profile photo" />`;
}

function applyCover(dataUrl) {
  const cover = document.querySelector('.profile-cover');
  cover.style.backgroundImage = `url('${dataUrl}')`;
  cover.style.backgroundSize = 'cover';
  cover.style.backgroundPosition = 'center';
  cover.style.backgroundRepeat = 'no-repeat';
}

async function saveBio() {
  const bioInput = document.getElementById('bio-input');
  const bio = bioInput.value.trim();
  const btn = document.getElementById('btn-save-bio');
  const status = document.getElementById('save-status');

  setButtonLoading(btn, true, 'Saving…');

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
    setButtonLoading(btn, false);
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}