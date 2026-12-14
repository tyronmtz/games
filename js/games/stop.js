import { renderAvatarBadge } from '../profiles.js';
import { sfx } from '../audio.js';

const LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
  'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'Z'
];

const CATEGORIES = [
  { key: 'nombre', label: 'Nombre', placeholder: 'Ej. Mateo' },
  { key: 'apellido', label: 'Apellido', placeholder: 'Ej. Martínez' },
  { key: 'lugar', label: 'País / Ciudad', placeholder: 'Ej. Managua' },
  { key: 'animal', label: 'Animal', placeholder: 'Ej. Mono' },
  { key: 'comida', label: 'Fruta / Comida', placeholder: 'Ej. Mango' },
  { key: 'objeto', label: 'Objeto', placeholder: 'Ej. Mesa' }
];

const MAX_ROUNDS = 5;
const ROUND_SECONDS = 60;

function pickNextLetter(usedLetters = []) {
  const available = LETTERS.filter(l => !usedLetters.includes(l));
  const pool = available.length > 0 ? available : LETTERS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function normalizeText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function startsWithRoundLetter(value, letter) {
  const clean = normalizeText(value);
  const target = normalizeText(letter);
  if (!clean || !target) return false;
  return clean.startsWith(target);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function injectStopStyles() {
  if (document.getElementById('stop-game-styles')) return;
  const style = document.createElement('style');
  style.id = 'stop-game-styles';
  style.textContent = `
    .stop-wrap {
      width: 100%;
      max-width: 780px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .stop-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: rgba(13, 23, 36, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      padding: 12px 16px;
      flex-wrap: wrap;
    }

    .stop-letter-box {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .stop-letter-tile {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      background: #dc2626;
      color: #ffffff;
      font-size: 1.65rem;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      letter-spacing: 0;
      box-shadow: 0 6px 16px rgba(220, 38, 38, 0.32);
      flex-shrink: 0;
    }

    .stop-round-meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .stop-round-title {
      font-weight: 700;
      font-size: 0.98rem;
      color: #f8fafc;
    }

    .stop-round-sub {
      font-size: 0.78rem;
      color: #94a3b8;
    }

    .stop-timer-box {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 5px;
      min-width: 120px;
    }

    .stop-timer-readout {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      font-size: 0.95rem;
      color: #e2e8f0;
    }

    .stop-timer-readout.is-urgent {
      color: #f87171;
    }

    .stop-timer-track {
      width: 130px;
      height: 6px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.1);
      overflow: hidden;
    }

    .stop-timer-fill {
      height: 100%;
      background: #4e9650;
      transition: width 0.25s linear, background-color 0.25s ease;
    }

    .stop-timer-fill.is-urgent {
      background: #dc2626;
    }

    .stop-categories-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    @media (max-width: 620px) {
      .stop-categories-grid {
        grid-template-columns: 1fr;
      }
    }

    .stop-field-card {
      background: rgba(13, 23, 36, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-radius: 10px;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      transition: border-color 0.18s ease;
    }

    .stop-field-card.is-valid {
      border-color: rgba(78, 150, 80, 0.55);
    }

    .stop-field-card.is-wrong-letter {
      border-color: rgba(220, 38, 38, 0.55);
    }

    .stop-field-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.78rem;
      font-weight: 600;
      color: #cbd5e1;
    }

    .stop-field-hint {
      font-size: 0.7rem;
      color: #64748b;
    }

    .stop-field-card.is-wrong-letter .stop-field-hint {
      color: #f87171;
    }

    .stop-field-card.is-valid .stop-field-hint {
      color: #86efac;
    }

    .stop-field-input {
      width: 100%;
      margin: 0 !important;
      padding: 9px 11px !important;
      font-size: 0.94rem !important;
      background: rgba(8, 15, 25, 0.85) !important;
      border: 1px solid rgba(255, 255, 255, 0.12) !important;
      border-radius: 8px !important;
      color: #f8fafc !important;
    }

    .stop-field-input:focus {
      outline: none;
      border-color: #4e9650 !important;
    }

    .stop-action-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: rgba(13, 23, 36, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      padding: 12px 16px;
      flex-wrap: wrap;
    }

    .stop-progress-txt {
      font-size: 0.84rem;
      color: #94a3b8;
    }

    .stop-big-btn {
      background: #dc2626 !important;
      border-color: #dc2626 !important;
      color: #ffffff !important;
      font-weight: 800 !important;
      letter-spacing: 0.04em;
      padding: 10px 22px !important;
      min-width: 150px;
    }

    .stop-big-btn:hover:not(:disabled) {
      background: #b91c1c !important;
    }

    .stop-big-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .stop-review-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 10px;
      background: rgba(13, 23, 36, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.1);
      font-size: 0.84rem;
      color: #cbd5e1;
      flex-wrap: wrap;
    }

    .stop-review-table-wrap {
      width: 100%;
      overflow-x: auto;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(13, 23, 36, 0.88);
    }

    .stop-review-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;
      text-align: left;
    }

    .stop-review-table th,
    .stop-review-table td {
      padding: 9px 11px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      vertical-align: middle;
    }

    .stop-review-table th {
      background: rgba(255, 255, 255, 0.03);
      color: #94a3b8;
      font-weight: 600;
      font-size: 0.76rem;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .stop-word-chip {
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
      padding: 5px 8px;
      border-radius: 7px;
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(255, 255, 255, 0.04);
      color: #f1f5f9;
      font-size: 0.82rem;
      cursor: pointer;
      text-align: left;
    }

    .stop-word-chip:hover:not(:disabled) {
      border-color: rgba(255, 255, 255, 0.28);
    }

    .stop-word-chip.is-invalid {
      text-decoration: line-through;
      color: #94a3b8;
      background: rgba(220, 38, 38, 0.12);
      border-color: rgba(220, 38, 38, 0.35);
    }

    .stop-word-chip.is-empty {
      color: #64748b;
      cursor: default;
      background: transparent;
      border-color: transparent;
    }

    .stop-pts-pill {
      font-size: 0.7rem;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 999px;
      flex-shrink: 0;
    }

    .stop-pts-100 {
      background: rgba(78, 150, 80, 0.25);
      color: #86efac;
    }

    .stop-pts-50 {
      background: rgba(245, 158, 11, 0.22);
      color: #fcd34d;
    }

    .stop-pts-0 {
      background: rgba(148, 163, 184, 0.15);
      color: #94a3b8;
    }

    .stop-podium-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .stop-podium-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 11px 14px;
      border-radius: 10px;
      background: rgba(13, 23, 36, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .stop-podium-row.is-first {
      border-color: rgba(245, 158, 11, 0.55);
      background: rgba(245, 158, 11, 0.08);
    }
  `;
  document.head.appendChild(style);
}

export function createStopConfig(playerCount = 4) {
  const firstLetter = pickNextLetter([]);
  return {
    playerCount,
    initialState: {
      phase: 'WRITING',
      round: 1,
      maxRounds: MAX_ROUNDS,
      letter: firstLetter,
      usedLetters: [firstLetter],
      roundStartedAt: Date.now(),
      roundDurationSec: ROUND_SECONDS,
      stoppedBy: null,
      stoppedByName: '',
      submissions: {},
      invalidations: {},
      scores: {}
    }
  };
}

export function mountStop(boardEl, controlsEl, statusEl, net) {
  injectStopStyles();

  let players = net.getPlayers();
  let state = net.getState() || createStopConfig(players.length).initialState;
  let localAnswers = {};
  let activeRoundNum = null;
  let activePhase = null;
  let hasSubmittedRound = false;
  let pausedElapsedMs = 0;
  let lastPauseTick = null;

  function resetLocalAnswers() {
    localAnswers = {};
    CATEGORIES.forEach(c => {
      localAnswers[c.key] = '';
    });
  }

  resetLocalAnswers();

  function isAdmin() {
    const rState = net.getRoomState();
    return rState && rState.adminId === net.userId;
  }

  function getMyPlayer() {
    return players.find(p => p.id === net.userId) || {
      id: net.userId,
      name: 'Jugador',
      index: 0
    };
  }

  function isCellValid(curState, playerId, catKey) {
    const raw = curState.submissions?.[playerId]?.[catKey] || '';
    if (!startsWithRoundLetter(raw, curState.letter)) return false;
    const invKey = `${playerId}:${catKey}`;
    return !curState.invalidations?.[invKey];
  }

  function computeRoundBreakdown(curState, activePlayers) {
    const cellPoints = {};
    const roundTotals = {};
    activePlayers.forEach(p => {
      roundTotals[p.id] = 0;
    });

    CATEGORIES.forEach(cat => {
      const counts = new Map();
      activePlayers.forEach(p => {
        if (isCellValid(curState, p.id, cat.key)) {
          const norm = normalizeText(curState.submissions?.[p.id]?.[cat.key]);
          counts.set(norm, (counts.get(norm) || 0) + 1);
        }
      });

      activePlayers.forEach(p => {
        const key = `${p.id}:${cat.key}`;
        if (!isCellValid(curState, p.id, cat.key)) {
          cellPoints[key] = 0;
        } else {
          const norm = normalizeText(curState.submissions?.[p.id]?.[cat.key]);
          const pts = (counts.get(norm) || 0) > 1 ? 50 : 100;
          cellPoints[key] = pts;
          roundTotals[p.id] = (roundTotals[p.id] || 0) + pts;
        }
      });
    });

    return { cellPoints, roundTotals };
  }

  function triggerStop(reason = 'button') {
    const latest = net.getState();
    if (!latest || latest.phase !== 'WRITING') return;

    const me = getMyPlayer();
    hasSubmittedRound = true;
    sfx.uiNotify();

    net.setState({
      ...latest,
      phase: 'REVIEW',
      stoppedBy: net.userId,
      stoppedByName: reason === 'timeout' ? 'Tiempo agotado' : me.name,
      submissions: {
        ...(latest.submissions || {}),
        [net.userId]: { ...localAnswers }
      },
      invalidations: {}
    });

    if (reason === 'timeout') {
      net.pushSystemChat(`Se acabó el tiempo de la ronda ${latest.round}.`);
    } else {
      net.pushSystemChat(`${me.name} presionó STOP (letra ${latest.letter}).`);
    }
  }

  function ensurePeerSubmission(curState) {
    if (curState.phase !== 'REVIEW') return;
    if (curState.submissions && curState.submissions[net.userId]) return;
    if (hasSubmittedRound) return;

    hasSubmittedRound = true;
    const me = getMyPlayer();
    const delay = 70 + (me.index || 0) * 110;

    setTimeout(() => {
      const latest = net.getState();
      if (!latest || latest.phase !== 'REVIEW' || latest.round !== curState.round) return;
      if (latest.submissions && latest.submissions[net.userId]) return;

      net.setState({
        ...latest,
        submissions: {
          ...(latest.submissions || {}),
          [net.userId]: { ...localAnswers }
        }
      });
    }, delay);
  }

  function getRemainingSeconds() {
    if (!state || state.phase !== 'WRITING') return 0;
    const elapsed = Math.max(0, Date.now() - (state.roundStartedAt || Date.now()) - pausedElapsedMs);
    return Math.max(0, (state.roundDurationSec || ROUND_SECONDS) - Math.floor(elapsed / 1000));
  }

  function updateTimerDisplay() {
    const readout = boardEl.querySelector('#stopTimerReadout');
    const fill = boardEl.querySelector('#stopTimerFill');
    if (!readout || !fill || state.phase !== 'WRITING') return;

    const left = getRemainingSeconds();
    const total = state.roundDurationSec || ROUND_SECONDS;
    const pct = Math.max(0, Math.min(100, (left / total) * 100));
    const mins = String(Math.floor(left / 60)).padStart(2, '0');
    const secs = String(left % 60).padStart(2, '0');

    readout.innerHTML = `<span class="ms-icon">timer</span> ${mins}:${secs}`;
    readout.classList.toggle('is-urgent', left <= 10);
    fill.style.width = `${pct}%`;
    fill.classList.toggle('is-urgent', left <= 10);
  }

  function updateWritingControlsState() {
    let validCount = 0;
    CATEGORIES.forEach(cat => {
      const val = localAnswers[cat.key] || '';
      const trimmed = val.trim();
      const card = boardEl.querySelector(`[data-stop-card="${cat.key}"]`);
      const hint = boardEl.querySelector(`[data-stop-hint="${cat.key}"]`);

      if (!trimmed) {
        if (card) card.classList.remove('is-valid', 'is-wrong-letter');
        if (hint) hint.textContent = `Empieza con ${state.letter}`;
      } else if (!startsWithRoundLetter(trimmed, state.letter)) {
        if (card) {
          card.classList.remove('is-valid');
          card.classList.add('is-wrong-letter');
        }
        if (hint) hint.textContent = `Debe iniciar con ${state.letter}`;
      } else {
        validCount++;
        if (card) {
          card.classList.remove('is-wrong-letter');
          card.classList.add('is-valid');
        }
        if (hint) hint.textContent = 'Listo';
      }
    });

    const progEl = boardEl.querySelector('#stopProgressTxt');
    if (progEl) {
      progEl.textContent = `${validCount} de ${CATEGORIES.length} categorías listas`;
    }

    const stopBtn = boardEl.querySelector('#stopTriggerBtn');
    if (stopBtn) {
      stopBtn.disabled = validCount < CATEGORIES.length;
    }
  }

  function renderWritingView() {
    statusEl.textContent = `Ronda ${state.round}/${state.maxRounds} · Letra ${state.letter}`;
    controlsEl.innerHTML = '';

    boardEl.innerHTML = `
      <div class="stop-wrap">
        <div class="stop-topbar">
          <div class="stop-letter-box">
            <div class="stop-letter-tile">${escapeHtml(state.letter)}</div>
            <div class="stop-round-meta">
              <div class="stop-round-title">Ronda ${state.round} de ${state.maxRounds}</div>
              <div class="stop-round-sub">Completa todas las categorías con la letra <strong>${escapeHtml(state.letter)}</strong></div>
            </div>
          </div>
          <div class="stop-timer-box">
            <div id="stopTimerReadout" class="stop-timer-readout">
              <span class="ms-icon">timer</span> 01:00
            </div>
            <div class="stop-timer-track">
              <div id="stopTimerFill" class="stop-timer-fill" style="width:100%;"></div>
            </div>
          </div>
        </div>

        <div class="stop-categories-grid">
          ${CATEGORIES.map(cat => `
            <div class="stop-field-card" data-stop-card="${cat.key}">
              <div class="stop-field-head">
                <span>${cat.label}</span>
                <span class="stop-field-hint" data-stop-hint="${cat.key}">Empieza con ${escapeHtml(state.letter)}</span>
              </div>
              <input
                type="text"
                class="stop-field-input"
                data-stop-input="${cat.key}"
                placeholder="${cat.placeholder}"
                maxlength="28"
                autocomplete="off"
                value="${escapeHtml(localAnswers[cat.key] || '')}"
              />
            </div>
          `).join('')}
        </div>

        <div class="stop-action-footer">
          <span id="stopProgressTxt" class="stop-progress-txt">0 de ${CATEGORIES.length} categorías listas</span>
          <button type="button" id="stopTriggerBtn" class="stop-big-btn" disabled>
            <span class="ms-icon">pan_tool</span> STOP
          </button>
        </div>
      </div>
    `;

    boardEl.querySelectorAll('[data-stop-input]').forEach(input => {
      input.oninput = () => {
        localAnswers[input.dataset.stopInput] = input.value;
        updateWritingControlsState();
      };
      input.onkeydown = e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const inputs = Array.from(boardEl.querySelectorAll('[data-stop-input]'));
          const idx = inputs.indexOf(input);
          if (idx >= 0 && idx < inputs.length - 1) {
            inputs[idx + 1].focus();
          } else {
            const btn = boardEl.querySelector('#stopTriggerBtn');
            if (btn && !btn.disabled) triggerStop('button');
          }
        }
      };
    });

    const stopBtn = boardEl.querySelector('#stopTriggerBtn');
    if (stopBtn) {
      stopBtn.onclick = () => triggerStop('button');
    }

    updateTimerDisplay();
    updateWritingControlsState();

    const firstInput = boardEl.querySelector('[data-stop-input="nombre"]');
    if (firstInput && window.innerWidth >= 768) {
      firstInput.focus();
    }
  }

  function renderReviewView() {
    const admin = isAdmin();
    const { cellPoints, roundTotals } = computeRoundBreakdown(state, players);

    statusEl.textContent = `Revisión Ronda ${state.round}/${state.maxRounds} · Letra ${state.letter}`;
    controlsEl.innerHTML = '';

    const stopOrigin = state.stoppedBy === 'timeout'
      ? 'Tiempo agotado'
      : `Detenido por ${escapeHtml(state.stoppedByName || 'un jugador')}`;

    boardEl.innerHTML = `
      <div class="stop-wrap">
        <div class="stop-topbar">
          <div class="stop-letter-box">
            <div class="stop-letter-tile">${escapeHtml(state.letter)}</div>
            <div class="stop-round-meta">
              <div class="stop-round-title">Revisión · Ronda ${state.round} de ${state.maxRounds}</div>
              <div class="stop-round-sub">${stopOrigin} · Haz clic en una palabra para invalidarla</div>
            </div>
          </div>
        </div>

        <div class="stop-review-table-wrap">
          <table class="stop-review-table">
            <thead>
              <tr>
                <th>Categoría</th>
                ${players.map(p => `
                  <th>
                    <div style="display:flex;align-items:center;gap:6px;color:#f8fafc;text-transform:none;font-size:0.82rem;">
                      ${renderAvatarBadge(p.avatarId, 18)}
                      <span>${escapeHtml(p.name)}</span>
                    </div>
                  </th>
                `).join('')}
              </tr>
            </thead>
            <tbody>
              ${CATEGORIES.map(cat => `
                <tr>
                  <td style="font-weight:600;color:#cbd5e1;white-space:nowrap;">${cat.label}</td>
                  ${players.map(p => {
                    const rawWord = (state.submissions?.[p.id]?.[cat.key] || '').trim();
                    const cellKey = `${p.id}:${cat.key}`;
                    const pts = cellPoints[cellKey] || 0;
                    const wrongStart = rawWord && !startsWithRoundLetter(rawWord, state.letter);
                    const manuallyInvalid = Boolean(state.invalidations?.[cellKey]);

                    if (!rawWord) {
                      return `<td><span class="stop-word-chip is-empty">—</span></td>`;
                    }

                    const badgeClass = pts === 100
                      ? 'stop-pts-100'
                      : pts === 50
                        ? 'stop-pts-50'
                        : 'stop-pts-0';

                    return `
                      <td>
                        <button
                          type="button"
                          class="stop-word-chip ${wrongStart || manuallyInvalid ? 'is-invalid' : ''}"
                          data-toggle-cell="${cellKey}"
                          ${wrongStart ? 'disabled title="No empieza con la letra de la ronda"' : 'title="Clic para validar o invalidar"'}
                        >
                          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(rawWord)}</span>
                          <span class="stop-pts-pill ${badgeClass}">+${pts}</span>
                        </button>
                      </td>
                    `;
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td style="font-weight:700;color:#f8fafc;">Puntos ronda</td>
                ${players.map(p => `
                  <td style="font-weight:800;color:#86efac;">+${roundTotals[p.id] || 0} pts</td>
                `).join('')}
              </tr>
            </tfoot>
          </table>
        </div>

        <div class="stop-action-footer">
          <span class="stop-progress-txt">
            ${admin ? 'Confirma los puntos para continuar.' : 'Esperando al administrador para continuar.'}
          </span>
          ${admin ? `
            <button type="button" id="stopNextRoundBtn" class="emerald-btn">
              <span class="ms-icon">${state.round >= state.maxRounds ? 'emoji_events' : 'arrow_forward'}</span>
              ${state.round >= state.maxRounds ? 'Finalizar partida' : `Siguiente ronda (${state.round + 1}/${state.maxRounds})`}
            </button>
          ` : ''}
        </div>
      </div>
    `;

    boardEl.querySelectorAll('[data-toggle-cell]').forEach(btn => {
      btn.onclick = () => {
        const key = btn.dataset.toggleCell;
        const latest = net.getState();
        if (!latest || latest.phase !== 'REVIEW') return;
        sfx.click();
        const nextInv = { ...(latest.invalidations || {}) };
        if (nextInv[key]) delete nextInv[key];
        else nextInv[key] = true;

        net.setState({
          ...latest,
          invalidations: nextInv
        });
      };
    });

    const nextBtn = boardEl.querySelector('#stopNextRoundBtn');
    if (nextBtn) {
      nextBtn.onclick = () => {
        const latest = net.getState();
        if (!latest || latest.phase !== 'REVIEW') return;
        sfx.selectGame();

        const { roundTotals: committedTotals } = computeRoundBreakdown(latest, players);
        const updatedScores = { ...(latest.scores || {}) };
        players.forEach(p => {
          updatedScores[p.id] = (updatedScores[p.id] || 0) + (committedTotals[p.id] || 0);
        });

        if (latest.round >= latest.maxRounds) {
          net.setState({
            ...latest,
            phase: 'FINISHED',
            scores: updatedScores
          });
          net.pushSystemChat('Partida de Stop finalizada.');
        } else {
          const nextRound = latest.round + 1;
          const nextLetter = pickNextLetter(latest.usedLetters || []);
          net.setState({
            ...latest,
            phase: 'WRITING',
            round: nextRound,
            letter: nextLetter,
            usedLetters: [...(latest.usedLetters || []), nextLetter],
            roundStartedAt: Date.now(),
            stoppedBy: null,
            stoppedByName: '',
            submissions: {},
            invalidations: {},
            scores: updatedScores
          });
          net.pushSystemChat(`Ronda ${nextRound}: letra ${nextLetter}.`);
        }
      };
    }
  }

  function renderFinishedView() {
    const admin = isAdmin();
    statusEl.textContent = 'Partida finalizada';
    controlsEl.innerHTML = '';

    const ranked = [...players]
      .map(p => ({ ...p, total: state.scores?.[p.id] || 0 }))
      .sort((a, b) => b.total - a.total);

    boardEl.innerHTML = `
      <div class="stop-wrap">
        <div class="stop-topbar">
          <div class="stop-letter-box">
            <div class="stop-letter-tile" style="background:#4e9650;box-shadow:none;">
              <span class="ms-icon" style="font-size:28px;">emoji_events</span>
            </div>
            <div class="stop-round-meta">
              <div class="stop-round-title">Resultados finales · Stop</div>
              <div class="stop-round-sub">${state.maxRounds} rondas completadas</div>
            </div>
          </div>
        </div>

        <div class="stop-podium-list">
          ${ranked.map((p, idx) => `
            <div class="stop-podium-row ${idx === 0 ? 'is-first' : ''}">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-weight:800;width:22px;color:${idx === 0 ? '#fcd34d' : '#94a3b8'};">#${idx + 1}</span>
                ${renderAvatarBadge(p.avatarId, 26)}
                <span style="font-weight:700;color:#f8fafc;">${escapeHtml(p.name)}</span>
              </div>
              <span style="font-weight:800;font-size:0.95rem;color:#86efac;">${p.total} pts</span>
            </div>
          `).join('')}
        </div>

        ${admin ? `
          <div class="stop-action-footer" style="justify-content:flex-end;">
            <button type="button" id="stopPlayAgainBtn" class="emerald-btn">
              <span class="ms-icon">refresh</span> Jugar otra vez
            </button>
          </div>
        ` : ''}
      </div>
    `;

    const againBtn = boardEl.querySelector('#stopPlayAgainBtn');
    if (againBtn) {
      againBtn.onclick = () => {
        sfx.selectGame();
        const fresh = createStopConfig(players.length).initialState;
        net.setState(fresh);
        net.pushSystemChat(`Nueva partida de Stop · Letra ${fresh.letter}.`);
      };
    }
  }

  function syncUI() {
    if (!state) return;

    const roundChanged = activeRoundNum !== state.round || activePhase !== state.phase;
    if (roundChanged) {
      activeRoundNum = state.round;
      activePhase = state.phase;
      pausedElapsedMs = 0;
      lastPauseTick = null;

      if (state.phase === 'WRITING') {
        hasSubmittedRound = false;
        resetLocalAnswers();
        renderWritingView();
        return;
      }
    }

    if (state.phase === 'WRITING') {
      updateTimerDisplay();
      return;
    }

    if (state.phase === 'REVIEW') {
      ensurePeerSubmission(state);
      renderReviewView();
      return;
    }

    if (state.phase === 'FINISHED') {
      renderFinishedView();
    }
  }

  const tickTimer = setInterval(() => {
    if (!state || state.phase !== 'WRITING') return;
    const rState = net.getRoomState();
    if (rState && rState.isPaused) {
      if (lastPauseTick === null) lastPauseTick = Date.now();
      return;
    }
    if (lastPauseTick !== null) {
      pausedElapsedMs += Date.now() - lastPauseTick;
      lastPauseTick = null;
    }

    updateTimerDisplay();

    if (getRemainingSeconds() <= 0 && isAdmin()) {
      triggerStop('timeout');
    }
  }, 250);

  syncUI();

  return {
    updateState(nextState) {
      state = nextState;
      syncUI();
    },
    updatePlayers(nextPlayers) {
      players = nextPlayers;
      if (state && (state.phase === 'REVIEW' || state.phase === 'FINISHED')) {
        syncUI();
      }
    },
    getSeatTags() {
      return players.map(p => `${state?.scores?.[p.id] || 0} pts`);
    },
    destroy() {
      clearInterval(tickTimer);
    }
  };
}