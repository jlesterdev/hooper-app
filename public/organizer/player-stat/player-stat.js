(function () {
    'use strict';

    // Adjust this to wherever playerStatRoute.js is mounted, e.g. app.use('/api/stat', playerStatRoute)
    const API_BASE = '/api/stat';

    const STAT_COLS = ['pts', 'oreb', 'dreb', 'ast', 'stl', 'blk', 'tov'];

    // ---------------------------------------------------------------
    // State
    // ---------------------------------------------------------------
    let games = [];
    let activeGameId = null;
    let activeSheet = null; // { game, players } for the currently open schedule

    // ---------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------
    function formatDate(iso) {
        const d = new Date(iso);
        return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    }

    function formatTime(value) {
        // Accepts "HH:MM:SS" or "HH:MM" from the DB (time / timestamp columns).
        const [h, m] = String(value).split(':').map(Number);
        const period = h >= 12 ? 'PM' : 'AM';
        const hour12 = h % 12 === 0 ? 12 : h % 12;
        return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
    }

    function formatAddress(game) {
        return [game.streetAddress, game.brgyName, game.cityName].filter(Boolean).join(', ');
    }

    function playerDisplayName(p) {
        const middle = p.middleName ? ` ${p.middleName}` : '';
        return `${p.lastName}, ${p.firstName}${middle}`;
    }

    function initials(p) {
        const a = (p.firstName || '')[0] || '';
        const b = (p.lastName || '')[0] || '';
        return (a + b).toUpperCase();
    }

    function el(tag, className, html) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (html !== undefined) node.innerHTML = html;
        return node;
    }

    /** Keep only digits, and cap at 2 digits (0-99). */
    function sanitizeStatValue(raw) {
        return String(raw).replace(/[^0-9]/g, '').slice(0, 2);
    }

    function clampStat(value) {
        value = Number(value);
        if (isNaN(value)) return 0;
        return Math.max(0, Math.min(99, value));
    }

    function updatePlayerStat(player, stat, value, input, tr) {
        value = clampStat(value);
        player[stat] = value;
        input.value = value;
        input.classList.add("dirty");
        setRowSaved(tr, false);
    }

    function setStatus(message, isError) {
        const statusEl = document.getElementById('stats-status');
        if (!message) {
            statusEl.classList.add('hidden');
            return;
        }
        statusEl.textContent = message;
        statusEl.classList.remove('hidden');
        statusEl.classList.toggle('error', !!isError);
    }

    async function apiFetch(path, options) {
        const res = await fetch(`${API_BASE}${path}`, {
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            ...options,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.message || 'Something went wrong.');
        }
        return data;
    }

    // ---------------------------------------------------------------
    // Rendering: games list (left / upper-on-mobile)
    // ---------------------------------------------------------------
    function renderGamesList() {
        const list = document.getElementById('games-list');
        list.innerHTML = '';

        if (games.length === 0) {
            list.appendChild(el('li', 'games-empty', 'No scheduled games yet.'));
            return;
        }

        games.forEach((game) => {
            const li = el('li');
            const card = el('div', 'game-card');
            if (game.id === activeGameId) card.classList.add('active');
            card.dataset.gameId = game.id;

            card.innerHTML = `
                <div class="game-card-court">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M4.93 4.93c4.25 4.25 10.2 5.4 15.14 3.35M4.93 19.07c4.25-4.25 5.4-10.2 3.35-15.14M19.07 19.07c-4.25-4.25-5.4-10.2-3.35-15.14" />
                    </svg>
                    <span>${game.courtName}</span>
                </div>
                <div class="game-card-datetime">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <span>${formatDate(game.eventDate)} · ${formatTime(game.startTime)}–${formatTime(game.endTime)}</span>
                </div>
            `;
            card.addEventListener('click', () => selectGame(game.id));
            li.appendChild(card);
            list.appendChild(li);
        });
    }

    // ---------------------------------------------------------------
    // Rendering: header card (court + address + date/time)
    // ---------------------------------------------------------------
    function renderHeaderCard(game) {
        document.querySelector('[data-el="name"]').textContent = game.courtName;
        document.querySelector('[data-el="addr"]').textContent = formatAddress(game);
        document.querySelector('[data-el="date"]').textContent = formatDate(game.eventDate);
        document.querySelector('[data-el="time"]').textContent =
            `${formatTime(game.startTime)} – ${formatTime(game.endTime)}`;
    }

    // ---------------------------------------------------------------
    // Rendering: player stat entry rows
    // ---------------------------------------------------------------
    function renderEntryBody(sheet) {
        document.getElementById('entry-title').textContent = 'Stat Sheet';
        document.getElementById('entry-subtitle').textContent =
            `${sheet.players.length} confirmed player${sheet.players.length === 1 ? '' : 's'} — enter each line, then save.`;

        const tbody = document.getElementById('entry-body');
        tbody.innerHTML = '';

        sheet.players.forEach((player) => {
            const tr = document.createElement('tr');
            tr.dataset.playerId = player.player_id;

            const playerCell = el('td', 'col-player');
            const wrap = el('div', 'player-cell');

            if (player.photo) {
                const img = el('img', 'player-avatar');
                img.src = player.photo;
                img.alt = playerDisplayName(player);
                wrap.appendChild(img);
            } else {
                wrap.appendChild(el('div', 'player-avatar-fallback', initials(player)));
            }

            wrap.appendChild(el('span', 'player-name', playerDisplayName(player)));
            playerCell.appendChild(wrap);
            tr.appendChild(playerCell);

            STAT_COLS.forEach((stat) => {

                const td = document.createElement("td");

                //--------------------------------------------------
                // wrapper
                //--------------------------------------------------

                const wrapper = document.createElement("div");
                wrapper.className = "stat-control";

                //--------------------------------------------------
                // minus button
                //--------------------------------------------------

                const minusBtn = document.createElement("button");
                minusBtn.type = "button";
                minusBtn.className = "stat-btn";
                minusBtn.textContent = "-";

                //--------------------------------------------------
                // input
                //--------------------------------------------------

                const input = document.createElement("input");

                input.type = "text";
                input.inputMode = "numeric";
                input.pattern = "[0-9]*";
                input.maxLength = 2;
                input.className = "stat-input";
                input.dataset.stat = stat;

                input.value = player[stat];

                //--------------------------------------------------
                // plus button
                //--------------------------------------------------

                const plusBtn = document.createElement("button");
                plusBtn.type = "button";
                plusBtn.className = "stat-btn";
                plusBtn.textContent = "+";

                //--------------------------------------------------
                // minus click
                //--------------------------------------------------

                minusBtn.addEventListener("click", () => {

                    updatePlayerStat(
                        player,
                        stat,
                        player[stat] - 1,
                        input,
                        tr
                    );

                });

                //--------------------------------------------------
                // plus click
                //--------------------------------------------------

                plusBtn.addEventListener("click", () => {

                    updatePlayerStat(
                        player,
                        stat,
                        player[stat] + 1,
                        input,
                        tr
                    );

                });

                //--------------------------------------------------
                // keyboard
                //--------------------------------------------------

                input.addEventListener("keydown", (e) => {

                    const allowed = [
                        "Backspace",
                        "Delete",
                        "Tab",
                        "Enter",
                        "Escape",
                        "ArrowLeft",
                        "ArrowRight",
                        "Home",
                        "End"
                    ];

                    if (allowed.includes(e.key))
                        return;

                    if (e.ctrlKey || e.metaKey)
                        return;

                    if (!/^[0-9]$/.test(e.key))
                        e.preventDefault();

                });

                //--------------------------------------------------
                // input
                //--------------------------------------------------

                input.addEventListener("input", () => {

                    const clean = sanitizeStatValue(input.value);

                    updatePlayerStat(
                        player,
                        stat,
                        clean,
                        input,
                        tr
                    );

                });

                //--------------------------------------------------
                // paste
                //--------------------------------------------------

                input.addEventListener("paste", (e) => {

                    e.preventDefault();

                    const pasted =
                        (e.clipboardData || window.clipboardData)
                            .getData("text");

                    updatePlayerStat(
                        player,
                        stat,
                        sanitizeStatValue(pasted),
                        input,
                        tr
                    );

                });

                //--------------------------------------------------
                // blur
                //--------------------------------------------------

                input.addEventListener("blur", () => {

                    if (input.value === "") {

                        updatePlayerStat(
                            player,
                            stat,
                            0,
                            input,
                            tr
                        );

                    }

                });

                wrapper.appendChild(minusBtn);
                wrapper.appendChild(input);
                wrapper.appendChild(plusBtn);

                td.appendChild(wrapper);

                tr.appendChild(td);

            });

            const saveTd = el('td', 'col-save');
            const saveBtn = el('button', 'row-save-btn', 'Save');
            saveBtn.addEventListener('click', () => saveRow(player, tr, saveBtn));
            saveTd.appendChild(saveBtn);
            tr.appendChild(saveTd);

            tbody.appendChild(tr);
        });
    }

    function setRowSaved(tr, saved) {
        const btn = tr.querySelector('.row-save-btn');
        btn.textContent = saved ? 'Saved' : 'Save';
        btn.classList.toggle('saved', saved);
        tr.querySelectorAll('.stat-input').forEach((i) => i.classList.remove('dirty'));
    }

    function collectPlayerPayload(player) {
        return {
            player_id: player.player_id,
            pts: player.pts, oreb: player.oreb, dreb: player.dreb,
            ast: player.ast, stl: player.stl, blk: player.blk, tov: player.tov,
        };
    }

    // ---------------------------------------------------------------
    // Actions
    // ---------------------------------------------------------------
    async function selectGame(gameId) {
        activeGameId = gameId;
        renderGamesList();
        setStatus('Loading stat sheet…', false);
        document.getElementById('entry-wrap').classList.add('hidden');

        try {
            const sheet = await apiFetch(`/game/${gameId}`);
            activeSheet = sheet;
            renderHeaderCard(sheet.game);
            renderEntryBody(sheet);
            document.getElementById('entry-wrap').classList.remove('hidden');
            setStatus('', false);
        } catch (err) {
            setStatus(err.message, true);
        }
    }

    async function saveRow(player, tr, saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving…';

        console.log(collectPlayerPayload(player));

        try {
            await apiFetch(`/game/${activeGameId}/player`, {
                method: 'POST',
                body: JSON.stringify(collectPlayerPayload(player)),
            });
            setRowSaved(tr, true);
        } catch (err) {
            setStatus(err.message, true);
            saveBtn.textContent = 'Save';
        } finally {
            saveBtn.disabled = false;
        }
    }

    async function saveAll() {
        if (!activeSheet) return;
        const saveAllBtn = document.getElementById('save-all-btn');
        saveAllBtn.disabled = true;
        saveAllBtn.textContent = 'Saving…';

        try {
            await apiFetch(`/game/${activeGameId}/save-all`, {
                method: 'POST',
                body: JSON.stringify({ players: activeSheet.players.map(collectPlayerPayload) }),
            });
            document.querySelectorAll('#entry-body tr').forEach((tr) => setRowSaved(tr, true));
        } catch (err) {
            setStatus(err.message, true);
        } finally {
            saveAllBtn.disabled = false;
            saveAllBtn.textContent = 'Save All';
        }
    }

    // ---------------------------------------------------------------
    // Init
    // ---------------------------------------------------------------
    async function init() {
        document.getElementById('save-all-btn').addEventListener('click', saveAll);
        setStatus('Loading games…', false);

        try {
            const data = await apiFetch('/games');
            games = data.games || [];
            setStatus('', false);
            renderGamesList();

            if (games.length) {
                selectGame(games[0].id);
            } else {
                document.getElementById('entry-wrap').classList.add('hidden');
            }
        } catch (err) {
            setStatus(err.message, true);
        }
    }

    document.addEventListener('DOMContentLoaded', init);
})();