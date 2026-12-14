import { renderAvatarBadge } from '../profiles.js';
import { sfx } from '../audio.js';

const LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
  'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'Z'
];

const CATEGORIES = [
  { key: 'nombre', label: 'Nombre' },
  { key: 'apellido', label: 'Apellido' },
  { key: 'lugar', label: 'País / Ciudad' },
  { key: 'animal', label: 'Animal' },
  { key: 'comida', label: 'Fruta / Comida' },
  { key: 'color', label: 'Color' },
  { key: 'objeto', label: 'Objeto' },
  { key: 'profesion', label: 'Profesión' },
  { key: 'entretenimiento', label: 'Película / Serie' },
  { key: 'verbo', label: 'Verbo' }
];

const MAX_ROUNDS = 5;
const DEFAULT_ROUND_SECONDS = 120;
const SPIN_DURATION_MS = 3200;
const PRE_ROUND_COUNTDOWN_SEC = 10;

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
      max-width: 820px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding-bottom: 14px;
    }

    .stop-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: rgba(13, 23, 36, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      padding: 10px 14px;
      flex-wrap: wrap;
    }

    .stop-letter-box {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .stop-letter-tile {
      width: 46px;
      height: 46px;
      border-radius: 10px;
      background: #dc2626;
      color: #ffffff;
      font-size: 1.6rem;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 6px 16px rgba(220, 38, 38, 0.32);
      flex-shrink: 0;
      transition: transform 0.2s ease, background-color 0.2s ease;
    }

    .stop-letter-tile.is-spinning {
      background: #1e3a5f;
      box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.2);
    }

    .stop-letter-tile.is-locked-in {
      animation: stopLetterPop 0.38s ease;
    }

    @keyframes stopLetterPop {
      0% { transform: scale(0.82); }
      60% { transform: scale(1.1); }
      100% { transform: scale(1); }
    }

    .stop-round-meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .stop-round-title {
      font-weight: 700;
      font-size: 0.95rem;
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
      gap: 4px;
      min-width: 118px;
    }

    .stop-timer-readout {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      font-size: 0.94rem;
      color: #e2e8f0;
    }

    .stop-timer-readout.is-urgent {
      color: #f87171;
    }

    .stop-timer-track {
      width: 124px;
      height: 5px;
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

    .stop-draw-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      background: rgba(18, 34, 54, 0.92);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 12px;
      padding: 11px 16px;
      flex-wrap: wrap;
    }

    .stop-draw-status {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 0.9rem;
      color: #f1f5f9;
      font-weight: 600;
    }

    .stop-countdown-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      background: rgba(220, 38, 38, 0.2);
      border: 1px solid rgba(220, 38, 38, 0.45);
      color: #fca5a5;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      font-size: 0.9rem;
    }

    .stop-categories-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 9px;
    }

    @media (max-width: 640px) {
      .stop-categories-grid {
        grid-template-columns: 1fr;
      }
    }

    .stop-field-card {
      background: rgba(13, 23, 36, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-radius: 10px;
      padding: 8px 11px;
      display: flex;
      flex-direction: column;
      gap: 5px;
      transition: border-color 0.18s ease, opacity 0.18s ease;
    }

    .stop-field-card.is-locked-card {
      opacity: 0.56;
    }

    .stop-field-card.is-valid {
      border-color: rgba(78, 150, 80, 0.55);
    }

    .stop-field-card.is-wrong-letter {
      border-color: rgba(220, 38, 38, 0.65);
    }

    .stop-field-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.78rem;
      font-weight: 600;
      color: #cbd5e1;
    }

    .stop-field-err {
      font-size: 0.7rem;
      color: #f87171;
      font-weight: 600;
    }

    .stop-field-input {
      width: 100%;
      margin: 0 !important;
      padding: 8px 10px !important;
      font-size: 0.92rem !important;
      background: rgba(8, 15, 25, 0.88) !important;
      border: 1px solid rgba(255, 255, 255, 0.12) !important;
      border-radius: 8px !important;
      color: #f8fafc !important;
    }

    .stop-field-input:disabled {
      cursor: not-allowed;
      color: #64748b !important;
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
      background: rgba(13, 23, 36, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      padding: 10px 14px;
      flex-wrap: wrap;
    }

    .stop-progress-txt {
      font-size: 0.82rem;
      color: #94a3b8;
    }

    .stop-big-btn {
      background: #dc2626 !important;
      border-color: #dc2626 !important;
      color: #ffffff !important;
      font-weight: 800 !important;
      letter-spacing: 0.04em;
      padding: 9px 20px !important;
      min-width: 145px;
    }

    .stop-big-btn:hover:not(:disabled) {
      background: #b91c1c !important;
    }

    .stop-big-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    /* REVISIÓN INDIVIDUAL Y VOTACIÓN */
    .stop-stepper-row {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .stop-step-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 600;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      color: #94a3b8;
    }

    .stop-step-pill.is-active {
      background: rgba(78, 150, 80, 0.2);
      border-color: rgba(78, 150, 80, 0.6);
      color: #f8fafc;
    }

    .stop-step-pill.is-done {
      color: #86efac;
      border-color: rgba(134, 239, 172, 0.25);
    }

    .stop-review-player-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 11px 14px;
      border-radius: 12px;
      background: rgba(18, 34, 54, 0.92);
      border: 1px solid rgba(255, 255, 255, 0.12);
      flex-wrap: wrap;
    }

    .stop-review-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .stop-review-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 9px 12px;
      border-radius: 10px;
      background: rgba(13, 23, 36, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.09);
      flex-wrap: wrap;
    }

    .stop-review-row.is-rejected {
      border-color: rgba(220, 38, 38, 0.4);
      background: rgba(220, 38, 38, 0.07);
    }

    .stop-review-word-col {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 180px;
      flex: 1 1 220px;
    }

    .stop-review-cat {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #94a3b8;
      font-weight: 700;
    }

    .stop-review-answer-line {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .stop-review-answer-txt {
      font-size: 0.96rem;
      font-weight: 700;
      color: #f8fafc;
    }

    .stop-review-answer-txt.is-struck {
      text-decoration: line-through;
      color: #94a3b8;
    }

    .stop-review-answer-txt.is-blank {
      color: #64748b;
      font-weight: 500;
      font-style: italic;
    }

    .stop-dup-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.71rem;
      font-weight: 700;
      background: rgba(245, 158, 11, 0.2);
      border: 1px solid rgba(245, 158, 11, 0.45);
      color: #fcd34d;
    }

    .stop-review-controls-col {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .stop-vote-btn {
      padding: 5px 10px !important;
      font-size: 0.78rem !important;
      font-weight: 700 !important;
      border-radius: 8px !important;
      background: rgba(255, 255, 255, 0.05) !important;
      border: 1px solid rgba(255, 255, 255, 0.14) !important;
      color: #cbd5e1 !important;
    }

    .stop-vote-btn.is-approve.is-chosen {
      background: rgba(78, 150, 80, 0.28) !important;
      border-color: #4e9650 !important;
      color: #bbf7d0 !important;
    }

    .stop-vote-btn.is-reject.is-chosen {
      background: rgba(220, 38, 38, 0.28) !important;
      border-color: #dc2626 !important;
      color: #fecaca !important;
    }

    .stop-pts-pill {
      font-size: 0.74rem;
      font-weight: 800;
      padding: 3px 9px;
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
      padding: 10px 14px;
      border-radius: 10px;
      background: rgba(13, 23, 36, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .stop-podium-row.is-first {
      border-color: rgba(245, 158, 11, 0.55);
      background: rgba(245, 158, 11, 0.08);
    }
  `;
  document.head.appendChild(style);
}

export function createStopConfig(playerCount = 4, roundDurationSec = DEFAULT_ROUND_SECONDS) {
  const firstLetter = pickNextLetter([]);
  const cleanDuration = Number(roundDurationSec) > 0 ? Number(roundDurationSec) : DEFAULT_ROUND_SECONDS;
  return {
    playerCount,
    initialState: {
      phase: 'DRAWING',
      round: 1,
      maxRounds: MAX_ROUNDS,
      letter: firstLetter,
      usedLetters: [firstLetter],
      drawStartedAt: Date.now(),
      spinDurationMs: SPIN_DURATION_MS,
      countdownDurationSec: PRE_ROUND_COUNTDOWN_SEC,
      roundStartedAt: null,
      roundDurationSec: cleanDuration,
      stoppedBy: null,
      stoppedByName: '',
      reviewPlayerIndex: 0,
      submissions: {},
      votes: {},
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
  let lastSpinIndex = -1;
  let hasPlayedRevealSound = false;
  let lastCountdownSecShown = null;
  let transitioningToWriting = false;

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

  function getCellVoteSummary(curState, targetPlayerId, catKey) {
    const raw = (curState.submissions?.[targetPlayerId]?.[catKey] || '').trim();
    if (!raw || !startsWithRoundLetter(raw, curState.letter)) {
      return {
        raw,
        hasValidStart: false,
        validVotes: 0,
        invalidVotes: 0,
        isApproved: false,
        voteMap: {}
      };
    }

    const cellKey = `${targetPlayerId}:${catKey}`;
    const voteMap = curState.votes?.[cellKey] || {};
    let validVotes = 0;
    let invalidVotes = 0;

    for (const [voterId, choice] of Object.entries(voteMap)) {
      if (voterId === targetPlayerId) continue;
      if (choice === true) validVotes++;
      else if (choice === false) invalidVotes++;
    }

    const isApproved = invalidVotes <= validVotes;

    return {
      raw,
      hasValidStart: true,
      validVotes,
      invalidVotes,
      isApproved,
      voteMap
    };
  }

  function computeRoundBreakdown(curState, activePlayers) {
    const cellInfo = {};
    const roundTotals = {};
    activePlayers.forEach(p => {
      roundTotals[p.id] = 0;
    });

    CATEGORIES.forEach(cat => {
      const normGroups = new Map();

      activePlayers.forEach(p => {
        const info = getCellVoteSummary(curState, p.id, cat.key);
        const key = `${p.id}:${cat.key}`;
        cellInfo[key] = {
          ...info,
          duplicatesWith: [],
          points: 0
        };

        if (info.isApproved) {
          const norm = normalizeText(info.raw);
          if (!normGroups.has(norm)) normGroups.set(norm, []);
          normGroups.get(norm).push(p);
        }
      });

      activePlayers.forEach(p => {
        const key = `${p.id}:${cat.key}`;
        const entry = cellInfo[key];
        if (!entry.isApproved) return;

        const norm = normalizeText(entry.raw);
        const group = normGroups.get(norm) || [];
        const others = group.filter(other => other.id !== p.id).map(other => other.name);

        entry.duplicatesWith = others;
        entry.points = others.length > 0 ? 50 : 100;
        roundTotals[p.id] = (roundTotals[p.id] || 0) + entry.points;
      });
    });

    return { cellInfo, roundTotals };
  }

  function transitionDrawingToWriting() {
    if (transitioningToWriting) return;
    transitioningToWriting = true;

    const latest = net.getState();
    if (!latest || latest.phase !== 'DRAWING') return;

    sfx.selectGame();

    if (isAdmin()) {
      net.setState({
        ...latest,
        phase: 'WRITING',
        roundStartedAt: Date.now()
      });
    } else {
      state = {
        ...latest,
        phase: 'WRITING',
        roundStartedAt: Date.now()
      };
      activePhase = 'WRITING';
      pausedElapsedMs = 0;
      lastPauseTick = null;
      renderWritingView(false);
    }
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
      reviewPlayerIndex: 0,
      submissions: {
        ...(latest.submissions || {}),
        [net.userId]: { ...localAnswers }
      },
      votes: {}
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
    const delay = 60 + (me.index || 0) * 100;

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
    const totalSec = state.roundDurationSec || DEFAULT_ROUND_SECONDS;
    return Math.max(0, totalSec - Math.floor(elapsed / 1000));
  }

  function formatDurationMMSS(seconds) {
    const safe = Math.max(0, Math.floor(seconds));
    const mins = String(Math.floor(safe / 60)).padStart(2, '0');
    const secs = String(safe % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function updateTimerDisplay() {
    const readout = boardEl.querySelector('#stopTimerReadout');
    const fill = boardEl.querySelector('#stopTimerFill');
    if (!readout || !fill || state.phase !== 'WRITING') return;

    const left = getRemainingSeconds();
    const total = state.roundDurationSec || DEFAULT_ROUND_SECONDS;
    const pct = Math.max(0, Math.min(100, (left / total) * 100));

    readout.innerHTML = `<span class="ms-icon">timer</span> ${formatDurationMMSS(left)}`;
    readout.classList.toggle('is-urgent', left <= 15);
    fill.style.width = `${pct}%`;
    fill.classList.toggle('is-urgent', left <= 15);
  }

  function updateWritingControlsState() {
    const locked = state.phase === 'DRAWING';
    let validCount = 0;

    CATEGORIES.forEach(cat => {
      const val = localAnswers[cat.key] || '';
      const trimmed = val.trim();
      const card = boardEl.querySelector(`[data-stop-card="${cat.key}"]`);
      const errEl = boardEl.querySelector(`[data-stop-err="${cat.key}"]`);

      if (locked) {
        if (card) {
          card.classList.add('is-locked-card');
          card.classList.remove('is-valid', 'is-wrong-letter');
        }
        if (errEl) errEl.textContent = '';
        return;
      }

      if (card) card.classList.remove('is-locked-card');

      if (!trimmed) {
        if (card) card.classList.remove('is-valid', 'is-wrong-letter');
        if (errEl) errEl.textContent = '';
      } else if (!startsWithRoundLetter(trimmed, state.letter)) {
        if (card) {
          card.classList.remove('is-valid');
          card.classList.add('is-wrong-letter');
        }
        if (errEl) errEl.textContent = `Letra ${state.letter}`;
      } else {
        validCount++;
        if (card) {
          card.classList.remove('is-wrong-letter');
          card.classList.add('is-valid');
        }
        if (errEl) errEl.textContent = '';
      }
    });

    const progEl = boardEl.querySelector('#stopProgressTxt');
    if (progEl) {
      progEl.textContent = locked
        ? 'Espera a que termine la cuenta regresiva'
        : `${validCount} de ${CATEGORIES.length} completadas`;
    }

    const stopBtn = boardEl.querySelector('#stopTriggerBtn');
    if (stopBtn) {
      stopBtn.disabled = locked || validCount < CATEGORIES.length;
    }
  }

  function updateDrawingAnimation() {
    if (!state || state.phase !== 'DRAWING') return;
    const elapsed = Math.max(0, Date.now() - (state.drawStartedAt || Date.now()) - pausedElapsedMs);
    const spinMs = state.spinDurationMs || SPIN_DURATION_MS;
    const countdownSec = state.countdownDurationSec || PRE_ROUND_COUNTDOWN_SEC;
    const totalPreMs = spinMs + countdownSec * 1000;

    const tileEl = boardEl.querySelector('#stopLetterTile');
    const titleEl = boardEl.querySelector('#stopRoundTitle');
    const subEl = boardEl.querySelector('#stopRoundSub');
    const drawBannerEl = boardEl.querySelector('#stopDrawBanner');
    const drawTextEl = boardEl.querySelector('#stopDrawStatusTxt');
    const countdownPillEl = boardEl.querySelector('#stopCountdownPill');

    if (elapsed < spinMs) {
      const progress = elapsed / spinMs;
      const eased = 1 - Math.pow(1 - progress, 2.3);
      const stepIndex = Math.floor(eased * 28);
      const shownLetter = LETTERS[stepIndex % LETTERS.length];

      if (stepIndex !== lastSpinIndex) {
        lastSpinIndex = stepIndex;
        sfx.click();
      }

      if (tileEl) {
        tileEl.textContent = shownLetter;
        tileEl.classList.add('is-spinning');
        tileEl.classList.remove('is-locked-in');
      }
      if (titleEl) titleEl.textContent = `Ronda ${state.round} de ${state.maxRounds} · Sorteando letra`;
      if (subEl) subEl.textContent = 'Eligiendo letra al azar...';
      if (drawTextEl) {
        drawTextEl.innerHTML = `<span class="ms-icon">casino</span> Sorteando letra...`;
      }
      if (countdownPillEl) {
        countdownPillEl.innerHTML = `<span class="ms-icon">hourglass_top</span> Sorteo`;
      }
      statusEl.textContent = `Ronda ${state.round}/${state.maxRounds} · Sorteando letra...`;
      return;
    }

    if (!hasPlayedRevealSound) {
      hasPlayedRevealSound = true;
      sfx.uiNotify();
      if (tileEl) {
        tileEl.textContent = state.letter;
        tileEl.classList.remove('is-spinning');
        tileEl.classList.add('is-locked-in');
      }
    } else if (tileEl && tileEl.textContent !== state.letter) {
      tileEl.textContent = state.letter;
      tileEl.classList.remove('is-spinning');
    }

    const countdownElapsedMs = elapsed - spinMs;
    const secsLeft = Math.max(0, countdownSec - Math.floor(countdownElapsedMs / 1000));

    if (secsLeft !== lastCountdownSecShown && secsLeft > 0 && secsLeft <= 3) {
      sfx.click();
    }
    lastCountdownSecShown = secsLeft;

    if (titleEl) titleEl.textContent = `Ronda ${state.round} de ${state.maxRounds} · Letra ${state.letter}`;
    if (subEl) subEl.innerHTML = `Letra elegida: <strong>${escapeHtml(state.letter)}</strong>`;
    if (drawBannerEl) drawBannerEl.classList.remove('hidden');
    if (drawTextEl) {
      drawTextEl.innerHTML = `<span class="ms-icon">campaign</span> Letra elegida: <strong>${escapeHtml(state.letter)}</strong>`;
    }
    if (countdownPillEl) {
      countdownPillEl.innerHTML = `<span class="ms-icon">timer</span> Empieza en ${secsLeft}s`;
    }
    statusEl.textContent = `Letra ${state.letter} · Empieza en ${secsLeft}s`;

    if (elapsed >= totalPreMs) {
      transitionDrawingToWriting();
    }
  }

  function renderWritingView(isLocked = false) {
    const totalSec = state.roundDurationSec || DEFAULT_ROUND_SECONDS;
    statusEl.textContent = isLocked
      ? `Ronda ${state.round}/${state.maxRounds} · Sorteo`
      : `Ronda ${state.round}/${state.maxRounds} · Letra ${state.letter}`;
    controlsEl.innerHTML = '';

    boardEl.innerHTML = `
      <div class="stop-wrap">
        <div class="stop-topbar">
          <div class="stop-letter-box">
            <div id="stopLetterTile" class="stop-letter-tile ${isLocked ? 'is-spinning' : ''}">${isLocked ? '?' : escapeHtml(state.letter)}</div>
            <div class="stop-round-meta">
              <div id="stopRoundTitle" class="stop-round-title">Ronda ${state.round} de ${state.maxRounds}</div>
              <div id="stopRoundSub" class="stop-round-sub">
                ${isLocked ? 'Sorteando letra...' : `Letra <strong>${escapeHtml(state.letter)}</strong>`}
              </div>
            </div>
          </div>
          <div class="stop-timer-box">
            <div id="stopTimerReadout" class="stop-timer-readout">
              <span class="ms-icon">timer</span> ${formatDurationMMSS(totalSec)}
            </div>
            <div class="stop-timer-track">
              <div id="stopTimerFill" class="stop-timer-fill" style="width:100%;"></div>
            </div>
          </div>
        </div>

        <div id="stopDrawBanner" class="stop-draw-banner ${isLocked ? '' : 'hidden'}">
          <div id="stopDrawStatusTxt" class="stop-draw-status">
            <span class="ms-icon">casino</span> Sorteando letra...
          </div>
          <div id="stopCountdownPill" class="stop-countdown-pill">
            <span class="ms-icon">hourglass_top</span> Sorteo
          </div>
        </div>

        <div class="stop-categories-grid">
          ${CATEGORIES.map(cat => `
            <div class="stop-field-card ${isLocked ? 'is-locked-card' : ''}" data-stop-card="${cat.key}">
              <div class="stop-field-head">
                <span>${cat.label}</span>
                <span class="stop-field-err" data-stop-err="${cat.key}"></span>
              </div>
              <input
                type="text"
                class="stop-field-input"
                data-stop-input="${cat.key}"
                maxlength="28"
                autocomplete="off"
                ${isLocked ? 'disabled' : ''}
                value="${escapeHtml(localAnswers[cat.key] || '')}"
              />
            </div>
          `).join('')}
        </div>

        <div class="stop-action-footer">
          <span id="stopProgressTxt" class="stop-progress-txt">0 de ${CATEGORIES.length} completadas</span>
          <button type="button" id="stopTriggerBtn" class="stop-big-btn" disabled>
            <span class="ms-icon">pan_tool</span> STOP
          </button>
        </div>
      </div>
    `;

    boardEl.querySelectorAll('[data-stop-input]').forEach(input => {
      input.oninput = () => {
        if (state.phase !== 'WRITING') return;
        localAnswers[input.dataset.stopInput] = input.value;
        updateWritingControlsState();
      };
      input.onkeydown = e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (state.phase !== 'WRITING') return;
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

    if (isLocked) {
      updateDrawingAnimation();
    } else {
      updateTimerDisplay();
      updateWritingControlsState();
      const firstInput = boardEl.querySelector('[data-stop-input="nombre"]');
      if (firstInput && window.innerWidth >= 768) {
        firstInput.focus();
      }
    }
  }

  function renderReviewView() {
    if (!players.length) return;
    const admin = isAdmin();
    const safeIdx = Math.max(0, Math.min(state.reviewPlayerIndex || 0, players.length - 1));
    const reviewedPlayer = players[safeIdx];
    const isSelfReview = reviewedPlayer.id === net.userId;
    const isLastPlayer = safeIdx >= players.length - 1;
    const nextPlayer = !isLastPlayer ? players[safeIdx + 1] : null;

    const { cellInfo, roundTotals } = computeRoundBreakdown(state, players);

    statusEl.textContent = `Votación (${safeIdx + 1}/${players.length}) · ${reviewedPlayer.name}`;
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
              <div class="stop-round-title">Votación · Ronda ${state.round} de ${state.maxRounds}</div>
              <div class="stop-round-sub">${stopOrigin} · Turno ${safeIdx + 1} de ${players.length}</div>
            </div>
          </div>
          <div class="stop-stepper-row">
            ${players.map((p, idx) => `
              <span class="stop-step-pill ${idx === safeIdx ? 'is-active' : idx < safeIdx ? 'is-done' : ''}">
                ${idx < safeIdx ? '<span class="ms-icon" style="font-size:14px;">check_circle</span>' : ''}
                ${escapeHtml(p.name)}
              </span>
            `).join('')}
          </div>
        </div>

        <div class="stop-review-player-card">
          <div style="display:flex;align-items:center;gap:10px;">
            ${renderAvatarBadge(reviewedPlayer.avatarId, 28)}
            <div>
              <div style="font-weight:800;font-size:0.96rem;color:#f8fafc;">
                Respuestas de ${escapeHtml(reviewedPlayer.name)}${isSelfReview ? ' (Tú)' : ''}
              </div>
              <div style="font-size:0.76rem;color:#94a3b8;">
                ${isSelfReview
                  ? 'Los demás jugadores están votando tus palabras.'
                  : 'Marca si cada palabra corresponde a la categoría.'}
              </div>
            </div>
          </div>
          <div style="font-weight:800;font-size:0.92rem;color:#86efac;">
            Total ronda: +${roundTotals[reviewedPlayer.id] || 0} pts
          </div>
        </div>

        <div class="stop-review-list">
          ${CATEGORIES.map(cat => {
            const cellKey = `${reviewedPlayer.id}:${cat.key}`;
            const info = cellInfo[cellKey] || {
              raw: '',
              hasValidStart: false,
              validVotes: 0,
              invalidVotes: 0,
              isApproved: false,
              voteMap: {},
              duplicatesWith: [],
              points: 0
            };

            if (!info.raw) {
              return `
                <div class="stop-review-row">
                  <div class="stop-review-word-col">
                    <span class="stop-review-cat">${cat.label}</span>
                    <span class="stop-review-answer-txt is-blank">Sin respuesta</span>
                  </div>
                  <span class="stop-pts-pill stop-pts-0">0 pts</span>
                </div>
              `;
            }

            if (!info.hasValidStart) {
              return `
                <div class="stop-review-row is-rejected">
                  <div class="stop-review-word-col">
                    <span class="stop-review-cat">${cat.label}</span>
                    <div class="stop-review-answer-line">
                      <span class="stop-review-answer-txt is-struck">${escapeHtml(info.raw)}</span>
                      <span class="stop-dup-badge" style="background:rgba(220,38,38,0.18);border-color:rgba(220,38,38,0.45);color:#fca5a5;">
                        No inicia con ${escapeHtml(state.letter)}
                      </span>
                    </div>
                  </div>
                  <span class="stop-pts-pill stop-pts-0">0 pts</span>
                </div>
              `;
            }

            const myVote = Object.prototype.hasOwnProperty.call(info.voteMap, net.userId)
              ? info.voteMap[net.userId]
              : null;

            const badgeClass = !info.isApproved
              ? 'stop-pts-0'
              : info.points === 50
                ? 'stop-pts-50'
                : 'stop-pts-100';

            const dupLabel = info.isApproved && info.duplicatesWith.length > 0
              ? `<span class="stop-dup-badge"><span class="ms-icon" style="font-size:14px;">content_copy</span> Repetida con ${escapeHtml(info.duplicatesWith.join(', '))}</span>`
              : '';

            return `
              <div class="stop-review-row ${!info.isApproved ? 'is-rejected' : ''}">
                <div class="stop-review-word-col">
                  <span class="stop-review-cat">${cat.label}</span>
                  <div class="stop-review-answer-line">
                    <span class="stop-review-answer-txt ${!info.isApproved ? 'is-struck' : ''}">${escapeHtml(info.raw)}</span>
                    ${dupLabel}
                  </div>
                </div>

                <div class="stop-review-controls-col">
                  ${!isSelfReview ? `
                    <button
                      type="button"
                      class="stop-vote-btn is-approve ${myVote === true ? 'is-chosen' : ''}"
                      data-vote-cell="${cellKey}"
                      data-vote-val="true"
                    >
                      <span class="ms-icon" style="font-size:15px;">check</span> Válida (${info.validVotes})
                    </button>
                    <button
                      type="button"
                      class="stop-vote-btn is-reject ${myVote === false ? 'is-chosen' : ''}"
                      data-vote-cell="${cellKey}"
                      data-vote-val="false"
                    >
                      <span class="ms-icon" style="font-size:15px;">close</span> Inválida (${info.invalidVotes})
                    </button>
                  ` : `
                    <span style="font-size:0.75rem;color:#94a3b8;">
                      Votos: ${info.validVotes} válidas · ${info.invalidVotes} inválidas
                    </span>
                  `}
                  <span class="stop-pts-pill ${badgeClass}">+${info.points} pts</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="stop-action-footer">
          <span class="stop-progress-txt">
            ${admin
              ? (isLastPlayer ? 'Todos revisados. Avanza cuando estén listos.' : 'Pasa al siguiente jugador cuando termine la votación.')
              : 'Esperando a que el administrador avance.'}
          </span>
          ${admin ? `
            <button type="button" id="stopAdvanceReviewBtn" class="emerald-btn">
              <span class="ms-icon">${isLastPlayer ? (state.round >= state.maxRounds ? 'emoji_events' : 'arrow_forward') : 'person'}</span>
              ${!isLastPlayer
                ? `Siguiente: ${escapeHtml(nextPlayer.name)} (${safeIdx + 2}/${players.length})`
                : state.round >= state.maxRounds
                  ? 'Finalizar partida'
                  : `Siguiente ronda (${state.round + 1}/${state.maxRounds})`}
            </button>
          ` : ''}
        </div>
      </div>
    `;

    boardEl.querySelectorAll('[data-vote-cell]').forEach(btn => {
      btn.onclick = () => {
        const key = btn.dataset.voteCell;
        const val = btn.dataset.voteVal === 'true';
        if (!key || key.startsWith(`${net.userId}:`)) return;

        const latest = net.getState();
        if (!latest || latest.phase !== 'REVIEW') return;

        sfx.click();
        const prevCellVotes = { ...(latest.votes?.[key] || {}) };
        if (prevCellVotes[net.userId] === val) {
          delete prevCellVotes[net.userId];
        } else {
          prevCellVotes[net.userId] = val;
        }

        net.setState({
          ...latest,
          votes: {
            ...(latest.votes || {}),
            [key]: prevCellVotes
          }
        });
      };
    });

    const advanceBtn = boardEl.querySelector('#stopAdvanceReviewBtn');
    if (advanceBtn) {
      advanceBtn.onclick = () => {
        const latest = net.getState();
        if (!latest || latest.phase !== 'REVIEW') return;
        sfx.selectGame();

        const currentIdx = Math.max(0, Math.min(latest.reviewPlayerIndex || 0, players.length - 1));
        if (currentIdx < players.length - 1) {
          const nextIdx = currentIdx + 1;
          net.setState({
            ...latest,
            reviewPlayerIndex: nextIdx
          });
          net.pushSystemChat(`Revisando respuestas de ${players[nextIdx].name}.`);
          return;
        }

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
            phase: 'DRAWING',
            round: nextRound,
            letter: nextLetter,
            usedLetters: [...(latest.usedLetters || []), nextLetter],
            drawStartedAt: Date.now(),
            spinDurationMs: SPIN_DURATION_MS,
            countdownDurationSec: PRE_ROUND_COUNTDOWN_SEC,
            roundStartedAt: null,
            stoppedBy: null,
            stoppedByName: '',
            reviewPlayerIndex: 0,
            submissions: {},
            votes: {},
            scores: updatedScores
          });
          net.pushSystemChat(`Ronda ${nextRound}: sorteando letra...`);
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
              <span class="ms-icon" style="font-size:26px;">emoji_events</span>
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
        const duration = state.roundDurationSec || DEFAULT_ROUND_SECONDS;
        const fresh = createStopConfig(players.length, duration).initialState;
        net.setState(fresh);
        net.pushSystemChat('Nueva partida de Stop · Sorteando letra...');
      };
    }
  }

  function syncUI() {
    if (!state) return;

    const roundChanged = activeRoundNum !== state.round || activePhase !== state.phase;
    if (roundChanged) {
      const wasSameRoundTransition = activeRoundNum === state.round && activePhase === 'DRAWING' && state.phase === 'WRITING';
      activeRoundNum = state.round;
      activePhase = state.phase;
      pausedElapsedMs = 0;
      lastPauseTick = null;

      if (state.phase === 'DRAWING') {
        hasSubmittedRound = false;
        lastSpinIndex = -1;
        hasPlayedRevealSound = false;
        lastCountdownSecShown = null;
        transitioningToWriting = false;
        resetLocalAnswers();
        renderWritingView(true);
        return;
      }

      if (state.phase === 'WRITING') {
        transitioningToWriting = false;
        if (!wasSameRoundTransition) {
          hasSubmittedRound = false;
          resetLocalAnswers();
        }
        renderWritingView(false);
        return;
      }
    }

    if (state.phase === 'DRAWING') {
      updateDrawingAnimation();
      return;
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
    if (!state) return;
    if (state.phase !== 'DRAWING' && state.phase !== 'WRITING') return;

    const rState = net.getRoomState();
    if (rState && rState.isPaused) {
      if (lastPauseTick === null) lastPauseTick = Date.now();
      return;
    }
    if (lastPauseTick !== null) {
      pausedElapsedMs += Date.now() - lastPauseTick;
      lastPauseTick = null;
    }

    if (state.phase === 'DRAWING') {
      updateDrawingAnimation();
      return;
    }

    if (state.phase === 'WRITING') {
      updateTimerDisplay();
      if (getRemainingSeconds() <= 0 && isAdmin()) {
        triggerStop('timeout');
      }
    }
  }, 120);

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