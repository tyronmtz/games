import { renderAvatarBadge } from '../profiles.js';
import { sfx } from '../audio.js';

const CARD_SYMBOLS = [
  {
    id: 'bolt',
    color: '#f59e0b',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z"/></svg>`
  },
  {
    id: 'star',
    color: '#eab308',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>`
  },
  {
    id: 'heart',
    color: '#ef4444',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
  },
  {
    id: 'diamond',
    color: '#06b6d4',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5L2 9l10 12L22 9l-3-6zM9.62 8l1.5-3h1.76l1.5 3H9.62zM11 10v6.68L5.44 10H11zm2 0h5.56L13 16.68V10zm6.26-2h-2.65l-1.5-3h2.65l1.5 3zM6.24 5h2.65l-1.5 3H4.74l1.5-3z"/></svg>`
  },
  {
    id: 'leaf',
    color: '#10b981',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z"/></svg>`
  },
  {
    id: 'moon',
    color: '#818cf8',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.34 2.02C6.59 1.82 2 6.42 2 12c0 5.52 4.48 10 10 10 3.71 0 6.93-2.02 8.66-5.02-7.51-.25-12.09-8.43-8.32-14.96z"/></svg>`
  },
  {
    id: 'sun',
    color: '#f97316',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.79 1.42-1.41zM4 10.5H1v2h3v-2zm9-9.95h-2V3.5h2V.55zm7.45 3.91l-1.41-1.41-1.79 1.79 1.41 1.41 1.79-1.79zm-3.21 13.7l1.79 1.8 1.41-1.41-1.8-1.79-1.4 1.4zM20 10.5v2h3v-2h-3zm-8-5c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm-1 16.95h2V19.5h-2v2.95zm-7.45-3.91l1.41 1.41 1.79-1.8-1.41-1.41-1.79 1.8z"/></svg>`
  },
  {
    id: 'shield',
    color: '#3b82f6',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>`
  },
  {
    id: 'crown',
    color: '#facc15',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/></svg>`
  },
  {
    id: 'flame',
    color: '#f43f5e',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z"/></svg>`
  },
  {
    id: 'anchor',
    color: '#14b8a6',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17 15l1.55 1.55c-.96 1.69-3.33 3.04-5.55 3.37V11h3V9h-3V7.82C14.16 7.4 15 6.3 15 5c0-1.65-1.35-3-3-3S9 3.35 9 5c0 1.3.84 2.4 2 2.82V9H8v2h3v8.92c-2.22-.33-4.59-1.68-5.55-3.37L7 15l-4-3v3c0 3.88 4.92 7 9 7s9-3.12 9-7v-3l-4 3zm-5-11c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1z"/></svg>`
  },
  {
    id: 'rocket',
    color: '#a855f7',
    svg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.19 6.35c-2.04 2.29-3.44 5.58-3.57 5.89L2 10.69l4.05-4.05c.47-.47 1.15-.68 1.81-.55l1.33.26zM11.17 17s3.74-1.55 5.89-3.7c5.4-5.4 4.5-9.62 4.21-10.57-.95-.3-5.17-1.19-10.57 4.21C8.55 9.09 7 12.83 7 12.83L11.17 17zm6.48-2.19c-2.29 2.04-5.58 3.44-5.89 3.57L13.31 22l4.05-4.05c.47-.47.68-1.15.55-1.81l-.26-1.33zM9 18c0 .83-.34 1.58-.88 2.12C6.94 21.3 2 22 2 22s.7-4.94 1.88-6.12C4.42 15.34 5.17 15 6 15c1.66 0 3 1.34 3 3zm4-9c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2z"/></svg>`
  }
];

const SYMBOL_MAP = Object.fromEntries(CARD_SYMBOLS.map(s => [s.id, s]));
const RESOLVE_DELAY_MS = 1250;
const ADMIN_FALLBACK_MS = 3600;

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildDeck(pairCount = 10) {
  const safePairs = [8, 10, 12].includes(Number(pairCount)) ? Number(pairCount) : 10;
  const chosen = shuffleArray(CARD_SYMBOLS).slice(0, safePairs);
  const doubled = [];
  chosen.forEach(sym => {
    doubled.push({ symbolId: sym.id, matchedBy: null });
    doubled.push({ symbolId: sym.id, matchedBy: null });
  });
  return shuffleArray(doubled).map((card, idx) => ({
    id: idx,
    symbolId: card.symbolId,
    matchedBy: null
  }));
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function injectMemoramaStyles() {
  if (document.getElementById('memorama-game-styles')) return;
  const style = document.createElement('style');
  style.id = 'memorama-game-styles';
  style.textContent = `
    .memo-wrap {
      width: 100%;
      height: 100%;
      max-width: 760px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 10px;
      box-sizing: border-box;
    }

    .memo-wrap.is-finished {
      height: auto;
      margin: auto;
      padding-bottom: 10px;
    }

    .memo-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: rgba(13, 23, 36, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      padding: 9px 14px;
      flex-shrink: 0;
      flex-wrap: wrap;
    }

    .memo-turn-box {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .memo-turn-title {
      font-weight: 700;
      font-size: 0.92rem;
      color: #f8fafc;
    }

    .memo-turn-sub {
      font-size: 0.76rem;
      color: #94a3b8;
    }

    .memo-stats-pills {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .memo-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 700;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #e2e8f0;
    }

    .memo-pill.is-streak {
      background: rgba(78, 150, 80, 0.22);
      border-color: rgba(78, 150, 80, 0.5);
      color: #86efac;
    }

    .memo-grid {
      display: grid;
      gap: 8px;
      margin: 0 auto;
      flex-shrink: 1;
    }

    .memo-grid.cols-4 {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      width: min(100%, calc(100dvh - 185px), 470px);
    }

    .memo-grid.cols-5 {
      grid-template-columns: repeat(5, minmax(0, 1fr));
      width: min(100%, calc((100dvh - 185px) * 1.25), 590px);
    }

    .memo-grid.cols-6 {
      grid-template-columns: repeat(6, minmax(0, 1fr));
      width: min(100%, calc((100dvh - 185px) * 1.5), 710px);
    }

    @media (max-width: 600px) {
      .memo-wrap {
        height: auto;
        justify-content: flex-start;
      }

      .memo-grid.cols-4,
      .memo-grid.cols-5,
      .memo-grid.cols-6 {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        width: 100%;
        max-width: 420px;
        gap: 7px;
      }
    }

    .memo-card {
      position: relative;
      aspect-ratio: 1 / 1;
      background: transparent !important;
      border: none !important;
      padding: 0 !important;
      margin: 0 !important;
      perspective: 800px;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }

    .memo-card:disabled {
      cursor: default;
    }

    .memo-card-inner {
      position: relative;
      width: 100%;
      height: 100%;
      transform-style: preserve-3d;
      transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
      border-radius: 11px;
    }

    .memo-card.is-flipped .memo-card-inner,
    .memo-card.is-matched .memo-card-inner {
      transform: rotateY(180deg);
    }

    .memo-face {
      position: absolute;
      inset: 0;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      border-radius: 11px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid rgba(255, 255, 255, 0.12);
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .memo-back {
      background: linear-gradient(145deg, rgba(24, 42, 66, 0.96), rgba(14, 26, 42, 0.98));
      box-shadow: 0 4px 12px rgba(4, 10, 18, 0.35);
    }

    .memo-card:not(:disabled):hover .memo-back {
      border-color: rgba(78, 150, 80, 0.7);
      box-shadow: 0 6px 16px rgba(78, 150, 80, 0.2);
    }

    .memo-back-pattern {
      width: 24px;
      height: 24px;
      border-radius: 6px;
      border: 2px solid rgba(255, 255, 255, 0.14);
      transform: rotate(45deg);
    }

    .memo-front {
      transform: rotateY(180deg);
      background: rgba(13, 23, 36, 0.96);
      border-color: var(--card-accent, rgba(255, 255, 255, 0.24));
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
    }

    .memo-card.is-mismatch .memo-front {
      border-color: rgba(239, 68, 68, 0.75);
      box-shadow: 0 0 0 1px rgba(239, 68, 68, 0.35);
    }

    .memo-card.is-matched .memo-front {
      background: rgba(15, 31, 42, 0.85);
      border-color: rgba(78, 150, 80, 0.65);
      opacity: 0.86;
    }

    .memo-symbol-icon {
      width: 46%;
      height: 46%;
      max-width: 42px;
      max-height: 42px;
      color: var(--card-accent, #f8fafc);
      display: flex;
      align-items: center;
      justify-content: center;
      filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.35));
    }

    .memo-symbol-icon svg {
      width: 100%;
      height: 100%;
      display: block;
    }

    .memo-owner-badge {
      position: absolute;
      bottom: 5px;
      right: 5px;
      display: inline-flex;
      border-radius: 999px;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
    }

    .memo-podium-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .memo-podium-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 14px;
      border-radius: 10px;
      background: rgba(13, 23, 36, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .memo-podium-row.is-first {
      border-color: rgba(245, 158, 11, 0.55);
      background: rgba(245, 158, 11, 0.08);
    }

    .memo-footer-bar {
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

export function createMemoramaConfig(playerCount = 2, pairCount = 10) {
  const cleanPairs = [8, 10, 12].includes(Number(pairCount)) ? Number(pairCount) : 10;
  return {
    playerCount,
    initialState: {
      phase: 'PLAYING',
      pairCount: cleanPairs,
      cards: buildDeck(cleanPairs),
      flippedIndices: [],
      turnIndex: 0,
      scores: {},
      streak: 0,
      resolving: false,
      resolveKey: null
    }
  };
}

export function mountMemorama(boardEl, controlsEl, statusEl, net) {
  injectMemoramaStyles();

  let players = net.getPlayers();
  let state = net.getState() || createMemoramaConfig(players.length).initialState;
  let renderedBoardKey = '';
  let resolveTimeout = null;
  let scheduledResolveKey = null;

  function isAdmin() {
    const rState = net.getRoomState();
    return rState && rState.adminId === net.userId;
  }

  function isPaused() {
    const rState = net.getRoomState();
    return Boolean(rState && rState.isPaused);
  }

  function getActivePlayer() {
    if (!players.length) return { id: net.userId, name: 'Jugador', avatarId: 'snow', index: 0 };
    const idx = (state.turnIndex || 0) % players.length;
    return players[idx];
  }

  function isMyTurn() {
    const active = getActivePlayer();
    return active && active.id === net.userId;
  }

  function clearPendingResolve() {
    if (resolveTimeout) {
      clearTimeout(resolveTimeout);
      resolveTimeout = null;
    }
    scheduledResolveKey = null;
  }

  function completeMismatchResolve(expectedKey) {
    clearPendingResolve();
    const latest = net.getState();
    if (!latest || latest.phase !== 'PLAYING' || !latest.resolving) return;
    if (expectedKey && latest.resolveKey && latest.resolveKey !== expectedKey) return;
    if (isPaused()) return;

    const totalPlayers = Math.max(1, players.length);
    const nextTurn = ((latest.turnIndex || 0) + 1) % totalPlayers;

    net.setState({
      ...latest,
      flippedIndices: [],
      resolving: false,
      resolveKey: null,
      streak: 0,
      turnIndex: nextTurn
    });
  }

  function scheduleMismatchResolveIfNeeded() {
    if (!state || state.phase !== 'PLAYING' || !state.resolving) {
      clearPendingResolve();
      return;
    }
    if (isPaused()) {
      clearPendingResolve();
      return;
    }

    const activeTurn = isMyTurn();
    const adminBackup = !activeTurn && isAdmin();
    if (!activeTurn && !adminBackup) return;

    const flipped = Array.isArray(state.flippedIndices) ? state.flippedIndices : [];
    const currentKey = state.resolveKey || `${state.turnIndex}-${flipped.join(',')}`;
    const timerTag = `${activeTurn ? 'turn' : 'admin'}:${currentKey}`;

    if (scheduledResolveKey === timerTag && resolveTimeout) return;

    clearPendingResolve();
    scheduledResolveKey = timerTag;

    const waitMs = activeTurn ? RESOLVE_DELAY_MS : ADMIN_FALLBACK_MS;
    resolveTimeout = setTimeout(() => {
      completeMismatchResolve(state.resolveKey || null);
    }, waitMs);
  }

  function handleCardClick(cardIndex) {
    const latest = net.getState();
    if (!latest || latest.phase !== 'PLAYING') return;
    if (isPaused() || latest.resolving) return;
    if (!isMyTurn()) return;

    const flipped = Array.isArray(latest.flippedIndices) ? latest.flippedIndices : [];
    if (flipped.length >= 2 || flipped.includes(cardIndex)) return;

    const card = latest.cards?.[cardIndex];
    if (!card || card.matchedBy) return;

    sfx.click();

    if (flipped.length === 0) {
      net.setState({
        ...latest,
        flippedIndices: [cardIndex]
      });
      return;
    }

    const firstIdx = flipped[0];
    const firstCard = latest.cards[firstIdx];
    const isMatch = firstCard && firstCard.symbolId === card.symbolId;

    if (isMatch) {
      sfx.uiNotify();
      const updatedCards = latest.cards.map((c, idx) =>
        idx === firstIdx || idx === cardIndex ? { ...c, matchedBy: net.userId } : c
      );
      const nextScores = { ...(latest.scores || {}) };
      nextScores[net.userId] = (nextScores[net.userId] || 0) + 1;
      const nextStreak = (latest.streak || 0) + 1;
      const allMatched = updatedCards.every(c => Boolean(c.matchedBy));

      if (allMatched) {
        sfx.selectGame();
        const ranked = [...players]
          .map(p => ({ ...p, pts: nextScores[p.id] || 0 }))
          .sort((a, b) => b.pts - a.pts);
        const top = ranked[0];
        const isTie = ranked.length > 1 && ranked[0].pts === ranked[1].pts;

        net.setState({
          ...latest,
          phase: 'FINISHED',
          cards: updatedCards,
          flippedIndices: [],
          resolving: false,
          resolveKey: null,
          streak: nextStreak,
          scores: nextScores
        });
        net.pushSystemChat(
          isTie
            ? `Partida de Memorama terminada en empate (${top.pts} pares).`
            : `${top.name} ganó la partida de Memorama con ${top.pts} pares.`
        );
      } else {
        net.setState({
          ...latest,
          cards: updatedCards,
          flippedIndices: [],
          resolving: false,
          resolveKey: null,
          streak: nextStreak,
          scores: nextScores
        });
      }
    } else {
      const uniqueKey = `${latest.turnIndex || 0}-${firstIdx}-${cardIndex}-${Math.random().toString(36).slice(2, 6)}`;
      net.setState({
        ...latest,
        flippedIndices: [firstIdx, cardIndex],
        resolving: true,
        resolveKey: uniqueKey
      });
    }
  }

  function getGridColClass(pairCount) {
    if (pairCount === 8) return 'cols-4';
    if (pairCount === 12) return 'cols-6';
    return 'cols-5';
  }

  function renderBoardSkeleton() {
    const cards = state.cards || [];
    const colClass = getGridColClass(state.pairCount || 10);

    controlsEl.innerHTML = '';
    boardEl.innerHTML = `
      <div class="memo-wrap">
        <div class="memo-topbar">
          <div class="memo-turn-box">
            <div id="memoTurnAvatar"></div>
            <div>
              <div id="memoTurnTitle" class="memo-turn-title">Turno</div>
              <div id="memoTurnSub" class="memo-turn-sub">Encuentra los pares</div>
            </div>
          </div>
          <div class="memo-stats-pills">
            <span id="memoStreakPill" class="memo-pill is-streak hidden"></span>
            <span id="memoRemainingPill" class="memo-pill"></span>
          </div>
        </div>

        <div id="memoGrid" class="memo-grid ${colClass}">
          ${cards.map((card, idx) => {
            const sym = SYMBOL_MAP[card.symbolId] || CARD_SYMBOLS[0];
            return `
              <button
                type="button"
                class="memo-card"
                data-memo-idx="${idx}"
                style="--card-accent: ${sym.color};"
                aria-label="Carta ${idx + 1}"
              >
                <div class="memo-card-inner">
                  <div class="memo-face memo-back">
                    <div class="memo-back-pattern"></div>
                  </div>
                  <div class="memo-face memo-front">
                    <div class="memo-symbol-icon">${sym.svg}</div>
                    <span class="memo-owner-badge" data-memo-owner="${idx}"></span>
                  </div>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    boardEl.querySelectorAll('[data-memo-idx]').forEach(btn => {
      btn.onclick = () => handleCardClick(Number(btn.dataset.memoIdx));
    });
  }

  function updateBoardInPlace() {
    const active = getActivePlayer();
    const myTurn = active.id === net.userId;
    const flipped = Array.isArray(state.flippedIndices) ? state.flippedIndices : [];
    const cards = state.cards || [];
    const matchedPairs = cards.filter(c => Boolean(c.matchedBy)).length / 2;
    const totalPairs = Math.floor(cards.length / 2);
    const remainingPairs = Math.max(0, totalPairs - matchedPairs);

    statusEl.textContent = myTurn
      ? 'Tu turno · Elige dos cartas'
      : `Turno de ${active.name}`;

    const avatarEl = boardEl.querySelector('#memoTurnAvatar');
    const titleEl = boardEl.querySelector('#memoTurnTitle');
    const subEl = boardEl.querySelector('#memoTurnSub');
    const streakEl = boardEl.querySelector('#memoStreakPill');
    const remEl = boardEl.querySelector('#memoRemainingPill');

    if (avatarEl) {
      avatarEl.innerHTML = renderAvatarBadge(active.avatarId, 30);
    }
    if (titleEl) {
      titleEl.textContent = myTurn ? 'Es tu turno' : `Turno de ${active.name}`;
    }
    if (subEl) {
      subEl.textContent = state.resolving
        ? 'No coinciden...'
        : myTurn
          ? (flipped.length === 1 ? 'Elige la segunda carta' : 'Voltea una carta')
          : 'Observando jugada';
    }
    if (streakEl) {
      if ((state.streak || 0) >= 2) {
        streakEl.classList.remove('hidden');
        streakEl.innerHTML = `<span class="ms-icon" style="font-size:15px;">local_fire_department</span> Racha ×${state.streak}`;
      } else {
        streakEl.classList.add('hidden');
      }
    }
    if (remEl) {
      remEl.innerHTML = `<span class="ms-icon" style="font-size:15px;">style</span> Quedan ${remainingPairs} ${remainingPairs === 1 ? 'par' : 'pares'}`;
    }

    const playerById = new Map(players.map(p => [p.id, p]));
    const canInteract = myTurn && !state.resolving && !isPaused() && flipped.length < 2;

    boardEl.querySelectorAll('[data-memo-idx]').forEach(btn => {
      const idx = Number(btn.dataset.memoIdx);
      const card = cards[idx];
      if (!card) return;

      const isMatched = Boolean(card.matchedBy);
      const isFlipped = flipped.includes(idx);

      btn.classList.toggle('is-matched', isMatched);
      btn.classList.toggle('is-flipped', isFlipped);
      btn.classList.toggle('is-mismatch', Boolean(state.resolving && isFlipped && !isMatched));
      btn.disabled = !canInteract || isMatched || isFlipped;

      const ownerEl = btn.querySelector(`[data-memo-owner="${idx}"]`);
      if (ownerEl) {
        if (isMatched && playerById.has(card.matchedBy)) {
          const owner = playerById.get(card.matchedBy);
          ownerEl.innerHTML = renderAvatarBadge(owner.avatarId, 16);
        } else {
          ownerEl.innerHTML = '';
        }
      }
    });
  }

  function renderFinishedView() {
    clearPendingResolve();
    const admin = isAdmin();
    statusEl.textContent = 'Partida finalizada';
    controlsEl.innerHTML = '';

    const ranked = [...players]
      .map(p => ({ ...p, pairs: state.scores?.[p.id] || 0 }))
      .sort((a, b) => b.pairs - a.pairs);

    boardEl.innerHTML = `
      <div class="memo-wrap is-finished">
        <div class="memo-topbar">
          <div class="memo-turn-box">
            <div style="width:42px;height:42px;border-radius:10px;background:#4e9650;color:#fff;display:flex;align-items:center;justify-content:center;">
              <span class="ms-icon" style="font-size:24px;">emoji_events</span>
            </div>
            <div>
              <div class="memo-turn-title">Resultados · Memorama</div>
              <div class="memo-turn-sub">${state.pairCount || 10} pares encontrados</div>
            </div>
          </div>
        </div>

        <div class="memo-podium-list">
          ${ranked.map((p, idx) => `
            <div class="memo-podium-row ${idx === 0 ? 'is-first' : ''}">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-weight:800;width:22px;color:${idx === 0 ? '#fcd34d' : '#94a3b8'};">#${idx + 1}</span>
                ${renderAvatarBadge(p.avatarId, 26)}
                <span style="font-weight:700;color:#f8fafc;">${escapeHtml(p.name)}</span>
              </div>
              <span style="font-weight:800;font-size:0.94rem;color:#86efac;">
                ${p.pairs} ${p.pairs === 1 ? 'par' : 'pares'}
              </span>
            </div>
          `).join('')}
        </div>

        ${admin ? `
          <div class="memo-footer-bar">
            <button type="button" id="memoPlayAgainBtn" class="emerald-btn">
              <span class="ms-icon">refresh</span> Jugar otra vez
            </button>
          </div>
        ` : ''}
      </div>
    `;

    const againBtn = boardEl.querySelector('#memoPlayAgainBtn');
    if (againBtn) {
      againBtn.onclick = () => {
        sfx.selectGame();
        const fresh = createMemoramaConfig(players.length, state.pairCount || 10).initialState;
        net.setState(fresh);
        net.pushSystemChat('Nueva partida de Memorama.');
      };
    }
  }

  function syncUI() {
    if (!state) return;

    if (state.phase === 'FINISHED') {
      renderedBoardKey = 'FINISHED';
      renderFinishedView();
      return;
    }

    const deckSig = `PLAYING-${(state.cards || []).length}-${(state.cards || []).map(c => c.symbolId).join(',')}`;
    if (renderedBoardKey !== deckSig) {
      renderedBoardKey = deckSig;
      renderBoardSkeleton();
    }

    updateBoardInPlace();
    scheduleMismatchResolveIfNeeded();
  }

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
        const count = state?.scores?.[p.id] || 0;
        return `${count} ${count === 1 ? 'par' : 'pares'}`;
      });
    },
    destroy() {
      clearPendingResolve();
    }
  };
}