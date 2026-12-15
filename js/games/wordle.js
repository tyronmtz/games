import { renderAvatarBadge } from '../profiles.js';
import { sfx } from '../audio.js';
import {
  VALID_WORDS,
  normalizeWordleText,
  pickRandomTargetWord
} from '../data/wordle-words.js';

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK']
];

const MAX_ATTEMPTS = 6;
const WORD_LENGTH = 5;
const GRACE_SECONDS = 45;
const GRACE_DURATION_MS = GRACE_SECONDS * 1000;

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function evaluateGuess(guess, secret) {
  const g = normalizeWordleText(guess);
  const s = normalizeWordleText(secret);
  const result = Array(WORD_LENGTH).fill('absent');
  const remaining = {};

  for (let i = 0; i < WORD_LENGTH; i++) {
    const ch = s[i];
    if (g[i] === ch) {
      result[i] = 'correct';
    } else {
      remaining[ch] = (remaining[ch] || 0) + 1;
    }
  }

  for (let i = 0; i < WORD_LENGTH; i++) {
    if (result[i] === 'correct') continue;
    const ch = g[i];
    if (remaining[ch] > 0) {
      result[i] = 'present';
      remaining[ch] -= 1;
    }
  }

  return result;
}

function injectWordleStyles() {
  if (document.getElementById('wordle-game-styles')) return;
  const style = document.createElement('style');
  style.id = 'wordle-game-styles';
  style.textContent = `
    .wdl-wrap {
      width: 100%;
      height: 100%;
      max-width: 780px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      box-sizing: border-box;
      position: relative;
    }

    .wdl-wrap.is-finished {
      height: auto;
      margin: auto;
      justify-content: flex-start;
      gap: 12px;
      padding-bottom: 10px;
    }

    .wdl-topbar {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: rgba(13, 23, 36, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      padding: 8px 12px;
      flex-shrink: 0;
      flex-wrap: wrap;
    }

    .wdl-rivals-strip {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      flex: 1 1 auto;
    }

    .wdl-rival-chip {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 5px 9px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .wdl-rival-chip.is-solved {
      border-color: rgba(78, 150, 80, 0.6);
      background: rgba(78, 150, 80, 0.14);
    }

    .wdl-rival-chip.is-failed {
      border-color: rgba(239, 68, 68, 0.45);
      background: rgba(239, 68, 68, 0.1);
    }

    .wdl-rival-meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .wdl-rival-name {
      font-size: 0.74rem;
      font-weight: 700;
      color: #f8fafc;
      max-width: 82px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .wdl-rival-sub {
      font-size: 0.66rem;
      color: #94a3b8;
      font-weight: 600;
    }

    .wdl-mini-grid {
      display: grid;
      grid-template-columns: repeat(5, 5px);
      grid-template-rows: repeat(6, 5px);
      gap: 2px;
    }

    .wdl-mini-cell {
      width: 5px;
      height: 5px;
      border-radius: 1.5px;
      background: rgba(255, 255, 255, 0.12);
    }

    .wdl-mini-cell.correct {
      background: #4e9650;
    }

    .wdl-mini-cell.present {
      background: #eab308;
    }

    .wdl-mini-cell.absent {
      background: #475569;
    }

    .wdl-status-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 700;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      white-space: nowrap;
    }

    .wdl-status-pill.is-grace {
      background: rgba(234, 179, 8, 0.16);
      border-color: rgba(234, 179, 8, 0.55);
      color: #fde047;
    }

    .wdl-status-pill.is-urgent {
      background: rgba(239, 68, 68, 0.2);
      border-color: rgba(239, 68, 68, 0.65);
      color: #fca5a5;
    }

    .wdl-toast {
      position: absolute;
      top: 58px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 20;
      background: #f8fafc;
      color: #0f172a;
      font-weight: 800;
      font-size: 0.8rem;
      padding: 6px 14px;
      border-radius: 999px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.18s ease;
    }

    .wdl-toast.is-visible {
      opacity: 1;
    }

    .wdl-board-area {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
    }

    .wdl-board {
      display: grid;
      grid-template-rows: repeat(6, minmax(0, 1fr));
      gap: 6px;
      height: min(100%, calc(100dvh - 305px), 340px);
      aspect-ratio: 5 / 6;
      max-width: 100%;
    }

    .wdl-row {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 6px;
    }

    .wdl-row.is-shake {
      animation: wdlShake 0.34s ease;
    }

    @keyframes wdlShake {
      0%, 100% { transform: translateX(0); }
      20% { transform: translateX(-6px); }
      40% { transform: translateX(6px); }
      60% { transform: translateX(-4px); }
      80% { transform: translateX(4px); }
    }

    .wdl-tile {
      width: 100%;
      height: 100%;
      border-radius: 8px;
      border: 2px solid rgba(255, 255, 255, 0.14);
      background: rgba(13, 23, 36, 0.82);
      color: #f8fafc;
      font-weight: 800;
      font-size: clamp(1.05rem, 2.6dvh, 1.45rem);
      display: flex;
      align-items: center;
      justify-content: center;
      user-select: none;
      transition: transform 0.12s ease, background-color 0.25s ease, border-color 0.25s ease;
    }

    .wdl-tile.has-letter {
      border-color: rgba(255, 255, 255, 0.38);
      animation: wdlPop 0.12s ease;
    }

    @keyframes wdlPop {
      0% { transform: scale(0.92); }
      60% { transform: scale(1.06); }
      100% { transform: scale(1); }
    }

    .wdl-tile.correct {
      background: #4e9650;
      border-color: #4e9650;
      color: #ffffff;
    }

    .wdl-tile.present {
      background: #ca8a04;
      border-color: #eab308;
      color: #ffffff;
    }

    .wdl-tile.absent {
      background: rgba(30, 41, 59, 0.9);
      border-color: rgba(71, 85, 105, 0.5);
      color: #94a3b8;
    }

    .wdl-keyboard {
      width: 100%;
      max-width: 540px;
      display: flex;
      flex-direction: column;
      gap: 5px;
      flex-shrink: 0;
    }

    .wdl-kb-row {
      display: flex;
      justify-content: center;
      gap: 4px;
    }

    .wdl-key {
      flex: 1 1 0;
      height: 38px;
      min-width: 0;
      padding: 0 4px !important;
      margin: 0 !important;
      border-radius: 7px !important;
      background: rgba(30, 46, 68, 0.95) !important;
      border: 1px solid rgba(255, 255, 255, 0.12) !important;
      color: #f8fafc !important;
      font-weight: 800 !important;
      font-size: 0.8rem !important;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
      transition: background-color 0.2s ease, border-color 0.2s ease;
    }

    .wdl-key:hover:not(:disabled) {
      border-color: rgba(255, 255, 255, 0.32) !important;
    }

    .wdl-key.is-wide {
      flex: 1.55 1 0;
      font-size: 0.72rem !important;
    }

    .wdl-key.correct {
      background: #4e9650 !important;
      border-color: #4e9650 !important;
      color: #ffffff !important;
    }

    .wdl-key.present {
      background: #ca8a04 !important;
      border-color: #eab308 !important;
      color: #ffffff !important;
    }

    .wdl-key.absent {
      background: rgba(15, 23, 36, 0.75) !important;
      border-color: rgba(255, 255, 255, 0.05) !important;
      color: #64748b !important;
    }

    @media (max-width: 600px) {
      .wdl-board {
        height: min(290px, calc(100dvh - 320px));
      }

      .wdl-key {
        height: 36px;
        font-size: 0.75rem !important;
      }
    }

    .wdl-secret-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      width: 100%;
      background: rgba(13, 23, 36, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      padding: 12px 16px;
      flex-wrap: wrap;
    }

    .wdl-secret-letters {
      display: flex;
      gap: 5px;
    }

    .wdl-secret-box {
      width: 34px;
      height: 34px;
      border-radius: 7px;
      background: #4e9650;
      color: #ffffff;
      font-weight: 800;
      font-size: 1rem;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .wdl-podium-list {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .wdl-podium-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 10px;
      background: rgba(13, 23, 36, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .wdl-podium-row.is-first {
      border-color: rgba(245, 158, 11, 0.55);
      background: rgba(245, 158, 11, 0.08);
    }

    .wdl-footer-bar {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding: 10px 14px;
      border-radius: 12px;
      background: rgba(13, 23, 36, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
  `;
  document.head.appendChild(style);
}

export function createWordleConfig(playerCount = 2) {
  return {
    playerCount,
    initialState: {
      phase: 'PLAYING',
      secretWord: pickRandomTargetWord(),
      startedAt: Date.now(),
      graceEndsAt: null,
      graceStartedBy: null,
      progress: {}
    }
  };
}

export function mountWordle(boardEl, controlsEl, statusEl, net) {
  injectWordleStyles();

  let players = net.getPlayers();
  let state = net.getState() || createWordleConfig(players.length).initialState;
  let currentInput = '';
  let renderedViewKey = '';
  let toastTimer = null;
  let shakeTimer = null;
  let pausedRemainingMs = null;
  let roundClosing = false;

  function isAdmin() {
    const rState = net.getRoomState();
    return rState && rState.adminId === net.userId;
  }

  function isPaused() {
    const rState = net.getRoomState();
    return Boolean(rState && rState.isPaused);
  }

  function getGraceThreshold() {
    return Math.max(1, Math.ceil(players.length / 2));
  }

  function getFinishedCount(targetState = state) {
    const progressMap = targetState?.progress || {};
    return players.filter(p => Boolean(progressMap[p.id]?.finished)).length;
  }

  function getMyProgress(targetState = state) {
    const entry = targetState?.progress?.[net.userId];
    return {
      guesses: Array.isArray(entry?.guesses) ? entry.guesses : [],
      solved: Boolean(entry?.solved),
      finished: Boolean(entry?.finished),
      finishedAt: entry?.finishedAt || null
    };
  }

  function showToast(msg) {
    const toastEl = boardEl.querySelector('#wdlToast');
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 1500);
  }

  function triggerRowShake(rowIdx) {
    const rowEl = boardEl.querySelector(`[data-wdl-row="${rowIdx}"]`);
    if (!rowEl) return;
    rowEl.classList.remove('is-shake');
    void rowEl.offsetWidth;
    rowEl.classList.add('is-shake');
    if (shakeTimer) clearTimeout(shakeTimer);
    shakeTimer = setTimeout(() => {
      rowEl.classList.remove('is-shake');
    }, 360);
  }

  function rankPlayers(currentState) {
    const progressMap = currentState?.progress || {};
    return [...players]
      .map(p => {
        const pr = progressMap[p.id] || { guesses: [], solved: false, finished: false, finishedAt: null };
        const guesses = Array.isArray(pr.guesses) ? pr.guesses : [];
        return {
          ...p,
          guesses,
          attempts: guesses.length,
          solved: Boolean(pr.solved),
          finished: Boolean(pr.finished),
          finishedAt: pr.finishedAt || Number.MAX_SAFE_INTEGER
        };
      })
      .sort((a, b) => {
        if (a.solved !== b.solved) return a.solved ? -1 : 1;
        if (a.attempts !== b.attempts) return a.attempts - b.attempts;
        return a.finishedAt - b.finishedAt;
      });
  }

  function finishRoundNow(latestState) {
    if (roundClosing) return;
    if (!latestState || latestState.phase === 'FINISHED') return;
    roundClosing = true;

    const ranked = rankPlayers(latestState);
    const top = ranked[0];
    const secret = normalizeWordleText(latestState.secretWord || 'PLAYA');

    net.setState({
      ...latestState,
      phase: 'FINISHED'
    });

    if (top && top.solved) {
      net.pushSystemChat(
        `${top.name} ganó el Duelo de Palabras en ${top.attempts}/${MAX_ATTEMPTS} intentos (${secret}).`
      );
    } else {
      net.pushSystemChat(`Nadie adivinó la palabra (${secret}).`);
    }
  }

  function submitCurrentGuess() {
    const latest = net.getState();
    if (!latest || latest.phase !== 'PLAYING' || isPaused()) return;

    const myProg = getMyProgress(latest);
    if (myProg.finished) return;

    const cleanGuess = normalizeWordleText(currentInput);
    const activeRow = myProg.guesses.length;

    if (cleanGuess.length < WORD_LENGTH) {
      sfx.rivalLeave();
      triggerRowShake(activeRow);
      showToast('Faltan letras');
      return;
    }

    if (!VALID_WORDS.has(cleanGuess)) {
      sfx.rivalLeave();
      triggerRowShake(activeRow);
      showToast('Palabra no válida');
      return;
    }

    const secret = normalizeWordleText(latest.secretWord);
    const nextGuesses = [...myProg.guesses, cleanGuess];
    const isSolved = cleanGuess === secret;
    const isFinished = isSolved || nextGuesses.length >= MAX_ATTEMPTS;

    if (isSolved) {
      sfx.selectGame();
    } else if (isFinished) {
      sfx.uiClose();
    } else {
      sfx.uiNotify();
    }

    currentInput = '';

    const updatedProgress = {
      ...(latest.progress || {}),
      [net.userId]: {
        guesses: nextGuesses,
        solved: isSolved,
        finished: isFinished,
        finishedAt: isFinished ? Date.now() : null
      }
    };

    const finishedCount = players.filter(p => Boolean(updatedProgress[p.id]?.finished)).length;
    const allDone = players.length > 0 && finishedCount >= players.length;
    const threshold = getGraceThreshold();
    const shouldStartGrace = !allDone && !latest.graceEndsAt && finishedCount >= threshold;

    const nextGraceEndsAt = shouldStartGrace
      ? Date.now() + GRACE_DURATION_MS
      : (latest.graceEndsAt || null);
    const nextGraceStartedBy = shouldStartGrace
      ? net.userId
      : (latest.graceStartedBy || null);

    const nextState = {
      ...latest,
      phase: allDone ? 'FINISHED' : 'PLAYING',
      graceEndsAt: nextGraceEndsAt,
      graceStartedBy: nextGraceStartedBy,
      progress: updatedProgress
    };

    net.setState(nextState);

    if (allDone) {
      roundClosing = true;
      const ranked = rankPlayers(nextState);
      const top = ranked[0];
      if (top && top.solved) {
        net.pushSystemChat(
          `${top.name} ganó el Duelo de Palabras en ${top.attempts}/${MAX_ATTEMPTS} intentos (${secret}).`
        );
      } else {
        net.pushSystemChat(`Nadie adivinó la palabra (${secret}).`);
      }
    } else {
      const myName = players.find(p => p.id === net.userId)?.name || 'Un jugador';
      if (isSolved) {
        net.pushSystemChat(`${myName} adivinó la palabra en ${nextGuesses.length}/${MAX_ATTEMPTS}.`);
      } else if (isFinished) {
        net.pushSystemChat(`${myName} agotó sus ${MAX_ATTEMPTS} intentos.`);
      }

      if (shouldStartGrace) {
        net.pushSystemChat(`Tiempo de gracia iniciado: ${GRACE_SECONDS}s para terminar.`);
      }
    }
  }

  function handleKeyInput(key) {
    if (!state || state.phase !== 'PLAYING' || isPaused()) return;
    const myProg = getMyProgress();
    if (myProg.finished) return;

    if (key === 'ENTER') {
      submitCurrentGuess();
      return;
    }

    if (key === 'BACK') {
      if (currentInput.length > 0) {
        sfx.click();
        currentInput = currentInput.slice(0, -1);
        updatePlayingView();
      }
      return;
    }

    if (/^[A-ZÑ]$/.test(key) && currentInput.length < WORD_LENGTH) {
      sfx.click();
      currentInput += key;
      updatePlayingView();
    }
  }

  function onPhysicalKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (!state || state.phase !== 'PLAYING' || isPaused()) return;

    if (e.key === 'Enter') {
      e.preventDefault();
      handleKeyInput('ENTER');
      return;
    }

    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      handleKeyInput('BACK');
      return;
    }

    const upper = normalizeWordleText(e.key);
    if (upper.length === 1 && /^[A-ZÑ]$/.test(upper)) {
      e.preventDefault();
      handleKeyInput(upper);
    }
  }

  window.addEventListener('keydown', onPhysicalKeyDown);

  function renderPlayingSkeleton() {
    controlsEl.innerHTML = '';
    boardEl.innerHTML = `
      <div class="wdl-wrap">
        <div id="wdlToast" class="wdl-toast"></div>

        <div class="wdl-topbar">
          <div id="wdlRivalsStrip" class="wdl-rivals-strip"></div>
          <div id="wdlTopActions"></div>
        </div>

        <div class="wdl-board-area">
          <div class="wdl-board">
            ${Array.from({ length: MAX_ATTEMPTS }, (_, r) => `
              <div class="wdl-row" data-wdl-row="${r}">
                ${Array.from({ length: WORD_LENGTH }, (__, c) => `
                  <div class="wdl-tile" data-wdl-cell="${r}-${c}"></div>
                `).join('')}
              </div>
            `).join('')}
          </div>
        </div>

        <div class="wdl-keyboard">
          ${KEYBOARD_ROWS.map(row => `
            <div class="wdl-kb-row">
              ${row.map(k => {
                const isWide = k === 'ENTER' || k === 'BACK';
                const label = k === 'BACK'
                  ? '<span class="ms-icon" style="font-size:17px;">backspace</span>'
                  : k === 'ENTER'
                    ? 'Enviar'
                    : k;
                return `
                  <button
                    type="button"
                    class="wdl-key ${isWide ? 'is-wide' : ''}"
                    data-wdl-key="${k}"
                  >${label}</button>
                `;
              }).join('')}
            </div>
          `).join('')}
        </div>
      </div>
    `;

    boardEl.querySelectorAll('[data-wdl-key]').forEach(btn => {
      btn.onclick = () => handleKeyInput(btn.dataset.wdlKey);
    });
  }

  function updateGraceStatusBadge() {
    const topActions = boardEl.querySelector('#wdlTopActions');
    if (!topActions || !state || state.phase !== 'PLAYING') return;

    const myProg = getMyProgress();
    const finishedCount = getFinishedCount();
    const threshold = getGraceThreshold();

    if (!state.graceEndsAt) {
      if (myProg.finished) {
        statusEl.textContent = myProg.solved
          ? `Resuelto (${myProg.guesses.length}/6) · Esperando rivales`
          : 'Sin intentos · Esperando rivales';
      } else {
        statusEl.textContent = `Duelo de Palabras · Intento ${myProg.guesses.length + 1}/6`;
      }

      topActions.innerHTML = players.length > 1
        ? `<span class="wdl-status-pill">${finishedCount}/${threshold} para tiempo límite</span>`
        : '';
      return;
    }

    let remainingMs;
    if (isPaused()) {
      if (pausedRemainingMs === null) {
        pausedRemainingMs = Math.max(0, state.graceEndsAt - Date.now());
      }
      remainingMs = pausedRemainingMs;
    } else {
      if (pausedRemainingMs !== null) {
        if (isAdmin()) {
          const adjusted = Date.now() + pausedRemainingMs;
          pausedRemainingMs = null;
          net.setState({
            ...state,
            graceEndsAt: adjusted
          });
          return;
        }
        pausedRemainingMs = null;
      }
      remainingMs = Math.max(0, state.graceEndsAt - Date.now());
    }

    const formatted = formatCountdown(remainingMs);
    const isUrgent = remainingMs <= 10000;

    if (myProg.finished) {
      statusEl.textContent = `Tiempo de gracia · ${formatted}`;
    } else {
      statusEl.textContent = `Intento ${myProg.guesses.length + 1}/6 · Quedan ${formatted}`;
    }

    topActions.innerHTML = `
      <span class="wdl-status-pill is-grace ${isUrgent ? 'is-urgent' : ''}">
        <span class="ms-icon" style="font-size:15px;">timer</span> ${formatted}
      </span>
    `;

    if (remainingMs <= 0 && !isPaused()) {
      const initiatorPresent = players.some(p => p.id === state.graceStartedBy);
      const isInitiator = state.graceStartedBy === net.userId;
      const overdueMs = Date.now() - state.graceEndsAt;

      if (isInitiator || (!initiatorPresent && isAdmin()) || (isAdmin() && overdueMs >= 1500)) {
        finishRoundNow(net.getState() || state);
      }
    }
  }

  function updatePlayingView() {
    const secret = normalizeWordleText(state.secretWord);
    const myProg = getMyProgress();
    const activeRow = myProg.guesses.length;

    updateGraceStatusBadge();

    const rivalsStrip = boardEl.querySelector('#wdlRivalsStrip');
    if (rivalsStrip) {
      const progressMap = state.progress || {};
      const listToShow = players.length > 1
        ? players.filter(p => p.id !== net.userId)
        : players;

      rivalsStrip.innerHTML = listToShow.map(p => {
        const pr = progressMap[p.id] || { guesses: [], solved: false, finished: false };
        const guesses = Array.isArray(pr.guesses) ? pr.guesses : [];
        const statusText = pr.solved
          ? `Resuelto (${guesses.length}/6)`
          : pr.finished
            ? 'Agotado (6/6)'
            : `${guesses.length}/6 intentos`;

        const miniCells = [];
        for (let r = 0; r < MAX_ATTEMPTS; r++) {
          const g = guesses[r];
          const evalRow = g ? evaluateGuess(g, secret) : null;
          for (let c = 0; c < WORD_LENGTH; c++) {
            const cls = evalRow ? evalRow[c] : '';
            miniCells.push(`<span class="wdl-mini-cell ${cls}"></span>`);
          }
        }

        return `
          <div class="wdl-rival-chip ${pr.solved ? 'is-solved' : pr.finished ? 'is-failed' : ''}">
            ${renderAvatarBadge(p.avatarId, 24)}
            <div class="wdl-rival-meta">
              <span class="wdl-rival-name">${escapeHtml(p.name)}</span>
              <span class="wdl-rival-sub">${statusText}</span>
            </div>
            <div class="wdl-mini-grid">${miniCells.join('')}</div>
          </div>
        `;
      }).join('');
    }

    const keyRanks = {};
    const rankWeight = { correct: 3, present: 2, absent: 1 };

    for (let r = 0; r < MAX_ATTEMPTS; r++) {
      const submittedWord = myProg.guesses[r];
      const evalRow = submittedWord ? evaluateGuess(submittedWord, secret) : null;

      for (let c = 0; c < WORD_LENGTH; c++) {
        const cell = boardEl.querySelector(`[data-wdl-cell="${r}-${c}"]`);
        if (!cell) continue;

        if (submittedWord) {
          const letter = submittedWord[c] || '';
          const statusClass = evalRow[c];
          cell.textContent = letter;
          cell.className = `wdl-tile ${statusClass}`;

          const prevRank = keyRanks[letter] || 0;
          if (rankWeight[statusClass] > prevRank) {
            keyRanks[letter] = rankWeight[statusClass];
          }
        } else if (r === activeRow && !myProg.finished) {
          const letter = currentInput[c] || '';
          cell.textContent = letter;
          cell.className = `wdl-tile ${letter ? 'has-letter' : ''}`;
        } else {
          cell.textContent = '';
          cell.className = 'wdl-tile';
        }
      }
    }

    const lockedKeyboard = myProg.finished || isPaused();
    boardEl.querySelectorAll('[data-wdl-key]').forEach(btn => {
      const k = btn.dataset.wdlKey;
      btn.disabled = lockedKeyboard;
      btn.classList.remove('correct', 'present', 'absent');
      const rVal = keyRanks[k];
      if (rVal === 3) btn.classList.add('correct');
      else if (rVal === 2) btn.classList.add('present');
      else if (rVal === 1) btn.classList.add('absent');
    });
  }

  function renderFinishedView() {
    const admin = isAdmin();
    const secret = normalizeWordleText(state.secretWord);
    const ranked = rankPlayers(state);

    statusEl.textContent = `Palabra: ${secret}`;
    controlsEl.innerHTML = '';

    boardEl.innerHTML = `
      <div class="wdl-wrap is-finished">
        <div class="wdl-secret-banner">
          <div>
            <div style="font-size:0.74rem;color:#94a3b8;font-weight:700;text-transform:uppercase;">Palabra secreta</div>
            <div style="font-size:0.86rem;color:#e2e8f0;">Resultados del duelo</div>
          </div>
          <div class="wdl-secret-letters">
            ${secret.split('').map(ch => `<span class="wdl-secret-box">${ch}</span>`).join('')}
          </div>
        </div>

        <div class="wdl-podium-list">
          ${ranked.map((p, idx) => {
            const badgeText = p.solved
              ? `${p.attempts}/${MAX_ATTEMPTS} intentos`
              : 'No adivinó';
            const badgeColor = p.solved ? '#86efac' : '#f87171';
            return `
              <div class="wdl-podium-row ${idx === 0 && p.solved ? 'is-first' : ''}">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span style="font-weight:800;width:22px;color:${idx === 0 && p.solved ? '#fcd34d' : '#94a3b8'};">#${idx + 1}</span>
                  ${renderAvatarBadge(p.avatarId, 26)}
                  <span style="font-weight:700;color:#f8fafc;">${escapeHtml(p.name)}</span>
                </div>
                <span style="font-weight:800;font-size:0.9rem;color:${badgeColor};">${badgeText}</span>
              </div>
            `;
          }).join('')}
        </div>

        ${admin ? `
          <div class="wdl-footer-bar">
            <button type="button" id="wdlPlayAgainBtn" class="emerald-btn">
              <span class="ms-icon">refresh</span> Siguiente palabra
            </button>
          </div>
        ` : ''}
      </div>
    `;

    const againBtn = boardEl.querySelector('#wdlPlayAgainBtn');
    if (againBtn) {
      againBtn.onclick = () => {
        sfx.selectGame();
        currentInput = '';
        roundClosing = false;
        pausedRemainingMs = null;
        const fresh = createWordleConfig(players.length).initialState;
        net.setState(fresh);
        net.pushSystemChat('Nueva palabra en Duelo de Palabras.');
      };
    }
  }

  function checkRosterConditions() {
    if (!state || state.phase !== 'PLAYING' || players.length === 0) return;
    if (!isAdmin()) return;

    const finishedCount = getFinishedCount();
    const allDone = finishedCount >= players.length;

    if (allDone) {
      finishRoundNow(state);
      return;
    }

    if (!state.graceEndsAt && finishedCount >= getGraceThreshold()) {
      net.setState({
        ...state,
        graceEndsAt: Date.now() + GRACE_DURATION_MS,
        graceStartedBy: net.userId
      });
      net.pushSystemChat(`Tiempo de gracia iniciado: ${GRACE_SECONDS}s para terminar.`);
    }
  }

  function syncUI() {
    if (!state) return;

    if (state.phase === 'FINISHED') {
      renderedViewKey = 'FINISHED';
      renderFinishedView();
      return;
    }

    const roundKey = `PLAYING-${state.startedAt || 0}-${state.secretWord || ''}`;
    if (renderedViewKey !== roundKey) {
      renderedViewKey = roundKey;
      currentInput = '';
      roundClosing = false;
      pausedRemainingMs = null;
      renderPlayingSkeleton();
    }

    updatePlayingView();
    checkRosterConditions();
  }

  const tickInterval = setInterval(() => {
    if (state && state.phase === 'PLAYING') {
      updateGraceStatusBadge();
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
      syncUI();
    },
    getSeatTags() {
      return players.map(p => {
        const pr = state?.progress?.[p.id];
        if (!pr) return '0/6';
        const count = Array.isArray(pr.guesses) ? pr.guesses.length : 0;
        if (pr.solved) return `${count}/6 ✓`;
        if (pr.finished) return '6/6 ✕';
        return `${count}/6`;
      });
    },
    destroy() {
      clearInterval(tickInterval);
      window.removeEventListener('keydown', onPhysicalKeyDown);
      if (toastTimer) clearTimeout(toastTimer);
      if (shakeTimer) clearTimeout(shakeTimer);
    }
  };
}