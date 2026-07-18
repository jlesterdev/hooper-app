const statusEl = document.getElementById('reports-status');
const bodyEl = document.getElementById('reports-body');

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
}

function peso(amount) {
    return `₱${Number(amount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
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

async function loadStats() {
    const res = await fetch('/api/reports/stats', { credentials: 'include' });
    if (!res.ok) throw new Error('Failed to load stats');
    const stats = await res.json();

    const tiles = [
        { n: stats.totalGames, l: 'Active Games' },
        { n: stats.totalConfirmedBookings, l: 'Confirmed Bookings' },
        { n: stats.totalPendingBookings, l: 'Pending Bookings' },
        { n: stats.totalPlayers, l: 'Unique Players' },
        { n: peso(stats.revenueConfirmed), l: 'Revenue Confirmed' },
        { n: peso(stats.revenuePending), l: 'Revenue Pending' },
    ];

    document.getElementById('stat-tiles').innerHTML = tiles.map(t =>
        `<div class="stat-tile"><div class="n">${t.n}</div><div class="l">${t.l}</div></div>`
    ).join('');
}

function renderReceivableDetail(bookings) {
    const body = document.getElementById('receivable-detail-body');
    body.innerHTML = bookings.map(b => `
        <tr>
            <td>${escapeHtml(b.first_name)} ${escapeHtml(b.last_name)} (@${escapeHtml(b.user_name)})</td>
            <td>${escapeHtml(b.court_name)}</td>
            <td>${escapeHtml(b.event_date)}, ${escapeHtml(b.event_time)}</td>
            <td>${b.players}</td>
            <td>${peso(b.amount_due)}</td>
            <td>${escapeHtml(b.status)}</td>
        </tr>
    `).join('');
}

async function loadReceivable() {
    const res = await fetch('/api/reports/receivable', { credentials: 'include' });
    if (!res.ok) throw new Error('Failed to load receivable report');
    const { pending, collected } = await res.json();

    document.getElementById('pending-amount').textContent = peso(pending.total);
    document.getElementById('pending-count').textContent = `${pending.count} booking${pending.count !== 1 ? 's' : ''} not yet collected`;
    document.getElementById('collected-amount').textContent = peso(collected.total);
    document.getElementById('collected-count').textContent = `${collected.count} booking${collected.count !== 1 ? 's' : ''} collected`;

    const detailWrap = document.getElementById('receivable-detail-wrap');
    let activeBucket = null;

    function showBucket(bucket, bookings) {
        if (activeBucket === bucket) {
            detailWrap.classList.add('hidden');
            activeBucket = null;
            return;
        }
        renderReceivableDetail(bookings);
        detailWrap.classList.remove('hidden');
        activeBucket = bucket;
    }

    document.getElementById('card-pending').addEventListener('click', () => showBucket('pending', pending.bookings));
    document.getElementById('card-collected').addEventListener('click', () => showBucket('collected', collected.bookings));
}

function renderLeaderboard(leaderboard) {
    if (!leaderboard.length) return '<p class="subtitle">No confirmed players yet.</p>';
    return `<ul class="leaderboard-list">${leaderboard.map((p, i) =>
        `<li><span><span class="rank">${i + 1}.</span>${escapeHtml(p.name)}</span><span>${p.players} player${p.players !== 1 ? 's' : ''}</span></li>`
    ).join('')}</ul>`;
}

async function loadGames() {
    const res = await fetch('/api/reports/games', { credentials: 'include' });
    if (!res.ok) throw new Error('Failed to load games report');
    const { games } = await res.json();

    const body = document.getElementById('games-body');
    body.innerHTML = '';

    games.forEach(game => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${escapeHtml(game.courtName)}</td>
            <td>${escapeHtml(game.dateDisplay)}, ${escapeHtml(game.timeDisplay)}</td>
            <td>${game.slotsRemaining} / ${game.maxPlayers}</td>
            <td>${game.confirmedCount}</td>
            <td>${game.pendingCount}</td>
            <td>${peso(game.revenueConfirmed)}</td>
            <td>${peso(game.revenuePending)}</td>
        `;

        const lbRow = document.createElement('tr');
        lbRow.className = 'leaderboard-row hidden';
        const lbCell = document.createElement('td');
        lbCell.colSpan = 7;
        lbCell.innerHTML = renderLeaderboard(game.leaderboard);
        lbRow.appendChild(lbCell);

        row.addEventListener('click', () => lbRow.classList.toggle('hidden'));

        body.appendChild(row);
        body.appendChild(lbRow);
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    const allowed = await checkAccess();
    if (!allowed) return;

    try {
        await Promise.all([loadStats(), loadReceivable(), loadGames()]);
        statusEl.hidden = true;
        bodyEl.hidden = false;
    } catch (err) {
        console.error(err);
        statusEl.textContent = 'Could not load reports.';
        statusEl.classList.add('error');
    }
});
