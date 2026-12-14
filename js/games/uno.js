import { sfx } from '../audio.js';

const COLORS = ['red', 'yellow', 'green', 'blue'];

const COLOR_META = {
  red: { name: 'Rojo', hex: '#e11d48' },
  yellow: { name: 'Amarillo', hex: '#eab308' },
  green: { name: 'Verde', hex: '#16a34a' },
  blue: { name: 'Azul', hex: '#2563eb' },
  wild: { name: 'Comodín', hex: '#18181b' }
};

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildDeck() {
  const cards = [];
  let uid = 0;

  for (const color of COLORS) {
    cards.push({ id: `u${uid++}`, color, value: '0' });
    for (let n = 1; n <= 9; n++) {
      cards.push({ id: `u${uid++}`, color, value: String(n) });
      cards.push({ id: `u${uid++}`, color, value: String(n) });
    }
    for (const action of ['skip', 'reverse', 'draw2']) {
      cards.push({ id: `u${uid++}`, color, value: action });
      cards.push({ id: `u${uid++}`, color, value: action });
    }
  }

  for (let i = 0; i < 4; i++) {
    cards.push({ id: `u${uid++}`, color: 'wild', value: 'wild' });
    cards.push({ id: `u${uid++}`, color: 'wild', value: 'wild4' });
  }

  return shuffle(cards);
}

function drawCards(deck, discard, count) {
  const d = [...deck];
  let disc = [...discard];
  const drawn = [];

  for (let i = 0; i < count; i++) {
    if (d.length === 0) {
      if (disc.length <= 1) break;
      const top = disc[disc.length - 1];
      const rest = shuffle(disc.slice(0, -1));
      d.push(...rest);
      disc = [top];
    }
    if (d.length > 0) {
      drawn.push(d.pop());
    }
  }

  return { deck: d, discard: disc, drawn };
}

function canPlayCard(card, topCard, activeColor) {
  if (!card || !topCard) return false;
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.value === topCard.value) return true;
  return false;
}

function getNextSeat(current, direction, total) {
  return (current + direction + total) % total;
}

function cardSymbol(value, size = 'md') {
  if (value === 'skip') return '⊘';
  if (value === 'reverse') return '⇄';
  if (value === 'draw2') return '+2';
  if (value === 'wild4') return '+4';
  if (value === 'wild') {
    return `<span class="uno-wild-quad ${size}"><i></i><i></i><i></i><i></i></span>`;
  }
  return value;
}

function renderCardMarkup(card, extraClass = '', playable = false) {
  const corner = card.value === 'wild' ? 'W' : cardSymbol(card.value, 'sm');
  const center = cardSymbol(card.value, 'lg');

  return `
    <div class="uno-card card-${card.color} ${playable ? 'playable' : ''} ${extraClass}" data-card-id="${card.id}">
      <div class="uno-card-inner">
        <span class="uno-corner top-left">${corner}</span>
        <div class="uno-oval">
          <span class="uno-center-val ${card.value === 'wild' ? 'is-wild' : ''}">${center}</span>
        </div>
        <span class="uno-corner bottom-right">${corner}</span>
      </div>
    </div>
  `;
}

export function createUnoConfig(rawCount = 4) {
  const playerCount = [2, 3, 4].includes(Number(rawCount)) ? Number(rawCount) : 4;
  let deck = buildDeck();
  const hands = Array.from({ length: playerCount }, () => []);

  for (let r = 0; r < 7; r++) {
    for (let p = 0; p < playerCount; p++) {
      hands[p].push(deck.pop());
    }
  }

  let firstCard = deck.pop();
  while (firstCard && (firstCard.color === 'wild' || ['skip', 'reverse', 'draw2'].includes(firstCard.value))) {
    deck.unshift(firstCard);
    deck = shuffle(deck);
    firstCard = deck.pop();
  }

  return {
    maxUsers: playerCount,
    initialState: {
      playerCount,
      deck,
      discard: [firstCard],
      hands,
      turn: 0,
      direction: 1,
      activeColor: firstCard.color,
      pendingWild: null,
      hasDrawn: false,
      unoCalled: Array(playerCount).fill(false),
      winner: null,
      lastEvent: 'START',
      lastMsg: 'Partida iniciada',
      moveCount: 0
    }
  };
}

export function mountUno(boardContainer, controlsEl, statusEl, net, rawCount = 4) {
  const playerCount = [2, 3, 4].includes(Number(rawCount)) ? Number(rawCount) : 4;
  let players = [];
  let state = createUnoConfig(playerCount).initialState;
  let lastMoveCount = 0;

  function getMySeat() {
    const me = players.find(p => p.id === net.userId);
    return me ? me.index : -1;
  }

  function seatName(seatIdx) {
    return players[seatIdx] ? players[seatIdx].name : `Jugador ${seatIdx + 1}`;
  }

  function playCard(cardId) {
    const mySeat = getMySeat();
    if (
      players.length < playerCount ||
      state.winner !== null ||
      state.pendingWild !== null ||
      state.turn !== mySeat
    ) {
      return;
    }

    const myHand = [...state.hands[mySeat]];
    const cardIdx = myHand.findIndex(c => c.id === cardId);
    if (cardIdx === -1) return;

    const card = myHand[cardIdx];
    const topCard = state.discard[state.discard.length - 1];
    if (!canPlayCard(card, topCard, state.activeColor)) return;

    myHand.splice(cardIdx, 1);
    const nextHands = state.hands.map((h, i) => (i === mySeat ? myHand : [...h]));
    const nextDiscard = [...state.discard, card];
    const nextUno = [...state.unoCalled];
    if (myHand.length !== 1) nextUno[mySeat] = false;

    if (myHand.length === 0) {
      net.setState({
        ...state,
        hands: nextHands,
        discard: nextDiscard,
        activeColor: card.color === 'wild' ? state.activeColor : card.color,
        pendingWild: null,
        hasDrawn: false,
        unoCalled: nextUno,
        winner: mySeat,
        lastEvent: 'WIN',
        lastMsg: `🏆 ¡${seatName(mySeat)} se quedó sin cartas y ganó!`,
        moveCount: (state.moveCount || 0) + 1
      });
      return;
    }

    if (card.color === 'wild') {
      net.setState({
        ...state,
        hands: nextHands,
        discard: nextDiscard,
        pendingWild: { type: card.value, bySeat: mySeat },
        hasDrawn: false,
        unoCalled: nextUno,
        lastEvent: 'SPECIAL',
        lastMsg: `${seatName(mySeat)} lanzó ${card.value === 'wild4' ? '+4' : 'Comodín'} y elige color...`,
        moveCount: (state.moveCount || 0) + 1
      });
      return;
    }

    let nextDeck = [...state.deck];
    let cleanDiscard = nextDiscard;
    let nextDirection = state.direction;
    let nextTurn = getNextSeat(mySeat, nextDirection, playerCount);
    let eventType = 'PLAY';
    let msg = `${seatName(mySeat)} jugó ${COLOR_META[card.color].name} ${card.value.toUpperCase()}`;

    if (card.value === 'skip') {
      const skipped = nextTurn;
      nextTurn = getNextSeat(skipped, nextDirection, playerCount);
      eventType = 'SPECIAL';
      msg = `⊘ ${seatName(mySeat)} saltó el turno de ${seatName(skipped)}`;
    } else if (card.value === 'reverse') {
      eventType = 'SPECIAL';
      if (playerCount === 2) {
        nextTurn = mySeat;
        msg = `⇄ ${seatName(mySeat)} jugó Reversa y repite turno`;
      } else {
        nextDirection = state.direction * -1;
        nextTurn = getNextSeat(mySeat, nextDirection, playerCount);
        msg = `⇄ ${seatName(mySeat)} cambió el sentido de la ronda`;
      }
    } else if (card.value === 'draw2') {
      const victim = nextTurn;
      const res = drawCards(nextDeck, cleanDiscard, 2);
      nextDeck = res.deck;
      cleanDiscard = res.discard;
      nextHands[victim] = [...nextHands[victim], ...res.drawn];
      nextUno[victim] = false;
      nextTurn = getNextSeat(victim, nextDirection, playerCount);
      eventType = 'SPECIAL';
      msg = `+2 cartas y turno perdido para ${seatName(victim)}`;
    }

    net.setState({
      ...state,
      deck: nextDeck,
      discard: cleanDiscard,
      hands: nextHands,
      turn: nextTurn,
      direction: nextDirection,
      activeColor: card.color,
      pendingWild: null,
      hasDrawn: false,
      unoCalled: nextUno,
      lastEvent: eventType,
      lastMsg: msg,
      moveCount: (state.moveCount || 0) + 1
    });
  }

  function chooseWildColor(chosenColor) {
    const mySeat = getMySeat();
    if (!state.pendingWild || state.pendingWild.bySeat !== mySeat || !COLORS.includes(chosenColor)) {
      return;
    }

    let nextDeck = [...state.deck];
    let nextDiscard = [...state.discard];
    const nextHands = state.hands.map(h => [...h]);
    const nextUno = [...state.unoCalled];
    let nextTurn = getNextSeat(mySeat, state.direction, playerCount);
    let msg = `${seatName(mySeat)} cambió el color a ${COLOR_META[chosenColor].name}`;

    if (state.pendingWild.type === 'wild4') {
      const victim = nextTurn;
      const res = drawCards(nextDeck, nextDiscard, 4);
      nextDeck = res.deck;
      nextDiscard = res.discard;
      nextHands[victim] = [...nextHands[victim], ...res.drawn];
      nextUno[victim] = false;
      nextTurn = getNextSeat(victim, state.direction, playerCount);
      msg = `+4 y color ${COLOR_META[chosenColor].name}: ${seatName(victim)} roba 4 cartas`;
    }

    net.setState({
      ...state,
      deck: nextDeck,
      discard: nextDiscard,
      hands: nextHands,
      turn: nextTurn,
      activeColor: chosenColor,
      pendingWild: null,
      hasDrawn: false,
      unoCalled: nextUno,
      lastEvent: 'WILD',
      lastMsg: msg,
      moveCount: (state.moveCount || 0) + 1
    });
  }

  function handleDrawDeck() {
    const mySeat = getMySeat();
    if (
      players.length < playerCount ||
      state.winner !== null ||
      state.pendingWild !== null ||
      state.turn !== mySeat ||
      state.hasDrawn
    ) {
      return;
    }

    const res = drawCards(state.deck, state.discard, 1);
    if (res.drawn.length === 0) return;

    const nextHands = state.hands.map((h, i) =>
      i === mySeat ? [...h, ...res.drawn] : [...h]
    );
    const nextUno = [...state.unoCalled];
    nextUno[mySeat] = false;

    net.setState({
      ...state,
      deck: res.deck,
      discard: res.discard,
      hands: nextHands,
      hasDrawn: true,
      unoCalled: nextUno,
      lastEvent: 'DRAW',
      lastMsg: `${seatName(mySeat)} robó 1 carta del mazo`,
      moveCount: (state.moveCount || 0) + 1
    });
  }

  function handlePassTurn() {
    const mySeat = getMySeat();
    if (
      players.length < playerCount ||
      state.winner !== null ||
      state.pendingWild !== null ||
      state.turn !== mySeat ||
      !state.hasDrawn
    ) {
      return;
    }

    const nextTurn = getNextSeat(mySeat, state.direction, playerCount);
    net.setState({
      ...state,
      turn: nextTurn,
      hasDrawn: false,
      lastEvent: 'PASS',
      lastMsg: `${seatName(mySeat)} pasó el turno`,
      moveCount: (state.moveCount || 0) + 1
    });
  }

  function handleCallUno() {
    const mySeat = getMySeat();
    if (mySeat < 0 || state.winner !== null) return;
    const count = state.hands[mySeat].length;
    if (count > 2 || state.unoCalled[mySeat]) return;

    const nextUno = [...state.unoCalled];
    nextUno[mySeat] = true;

    net.setState({
      ...state,
      unoCalled: nextUno,
      lastEvent: 'UNO',
      lastMsg: `🔥 ¡${seatName(mySeat)} gritó UNO!`,
      moveCount: (state.moveCount || 0) + 1
    });
  }

  function handleCatchUno(targetSeat) {
    const mySeat = getMySeat();
    if (mySeat < 0 || mySeat === targetSeat || state.winner !== null) return;
    if (state.hands[targetSeat].length !== 1 || state.unoCalled[targetSeat]) return;

    const res = drawCards(state.deck, state.discard, 2);
    const nextHands = state.hands.map((h, i) =>
      i === targetSeat ? [...h, ...res.drawn] : [...h]
    );
    const nextUno = [...state.unoCalled];
    nextUno[targetSeat] = false;

    net.setState({
      ...state,
      deck: res.deck,
      discard: res.discard,
      hands: nextHands,
      unoCalled: nextUno,
      lastEvent: 'SPECIAL',
      lastMsg: `🚨 ¡${seatName(mySeat)} pilló a ${seatName(targetSeat)} sin decir UNO! (+2 cartas)`,
      moveCount: (state.moveCount || 0) + 1
    });
  }

  function getOpponentPositions(mySeat) {
    const base = mySeat >= 0 ? mySeat : 0;
    if (playerCount === 2) {
      return [{ seat: (base + 1) % 2, pos: 'top' }];
    }
    if (playerCount === 3) {
      return [
        { seat: (base + 1) % 3, pos: 'left' },
        { seat: (base + 2) % 3, pos: 'right' }
      ];
    }
    return [
      { seat: (base + 1) % 4, pos: 'left' },
      { seat: (base + 2) % 4, pos: 'top' },
      { seat: (base + 3) % 4, pos: 'right' }
    ];
  }

  function render() {
    if (!state) return;
    const mySeat = getMySeat();
    const activeSeat = mySeat >= 0 ? mySeat : 0;
    const isMyTurn = players.length >= playerCount && state.winner === null && state.turn === mySeat;
    const isPickingColor = state.pendingWild && state.pendingWild.bySeat === mySeat;
    const topCard = state.discard[state.discard.length - 1];
    const activeColorObj = COLOR_META[state.activeColor] || COLOR_META.red;

    controlsEl.innerHTML = `
      <div class="uno-sidebar-panel">
        <div class="uno-meta-row">
          <span>Color activo</span>
          <span class="uno-color-chip" style="background:${activeColorObj.hex}">${activeColorObj.name}</span>
        </div>
        <div class="uno-meta-row">
          <span>Sentido</span>
          <strong>${state.direction === 1 ? '↻ Horario' : '↺ Inverso'}</strong>
        </div>
        <div class="uno-meta-row">
          <span>Mazo</span>
          <strong>${state.deck.length} cartas</strong>
        </div>
        <div class="uno-last-log">${state.lastMsg || 'Listo para jugar'}</div>
      </div>
    `;

    const opponents = getOpponentPositions(activeSeat);
    const opponentsHtml = opponents
      .map(({ seat, pos }) => {
        const handLen = state.hands[seat] ? state.hands[seat].length : 0;
        const turnNow = state.turn === seat && state.winner === null;
        const isUno = handLen === 1 && state.unoCalled[seat];
        const canCatch = handLen === 1 && !state.unoCalled[seat] && mySeat >= 0 && state.winner === null;
        const visibleBacks = Math.min(handLen, 10);
        const backsHtml = Array.from({ length: visibleBacks }, () => `<span class="uno-mini-back"></span>`).join('');

        return `
          <div class="uno-opponent pos-${pos} ${turnNow ? 'is-turn' : ''}">
            <div class="uno-opp-header">
              <span class="uno-opp-name">${seatName(seat)}</span>
              <span class="uno-opp-count">${handLen}</span>
              ${isUno ? `<span class="uno-badge-called">¡UNO!</span>` : ''}
            </div>
            <div class="uno-opp-cards">${backsHtml}</div>
            ${canCatch ? `<button type="button" class="uno-catch-btn" data-catch-seat="${seat}">¡Pillar +2!</button>` : ''}
          </div>
        `;
      })
      .join('');

    const recentDiscard = state.discard.slice(-3);
    const discardHtml = recentDiscard
      .map((c, idx) => {
        const isTop = idx === recentDiscard.length - 1;
        const angle = isTop ? 0 : idx === 0 ? -9 : 7;
        return `<div class="uno-discard-layer" style="transform: rotate(${angle}deg)">${renderCardMarkup(c, isTop ? 'top-discard' : '')}</div>`;
      })
      .join('');

    const myHand = state.hands[activeSeat] || [];
    const canUnoNow = mySeat >= 0 && myHand.length <= 2 && !state.unoCalled[mySeat] && state.winner === null;
    const myCardsHtml = myHand
      .map(card => {
        const playable = isMyTurn && !isPickingColor && canPlayCard(card, topCard, state.activeColor);
        return renderCardMarkup(card, 'in-hand', playable);
      })
      .join('');

    boardContainer.innerHTML = `
      <div class="uno-table" style="--active-color: ${activeColorObj.hex}">
        ${opponentsHtml}

        <div class="uno-center-zone">
          <div class="uno-direction-ring ${state.direction === -1 ? 'reverse' : ''}"></div>

          <div class="uno-piles">
            <button type="button" class="uno-draw-pile ${isMyTurn && !state.hasDrawn && !isPickingColor ? 'can-draw' : ''}" id="unoDrawBtn" ${!(isMyTurn && !state.hasDrawn && !isPickingColor) ? 'disabled' : ''}>
              <div class="uno-card card-back">
                <div class="uno-card-inner">
                  <div class="uno-oval"><span class="uno-back-logo">UNO</span></div>
                </div>
              </div>
              <span class="uno-pile-label">Robar (${state.deck.length})</span>
            </button>

            <div class="uno-discard-pile">
              ${discardHtml}
            </div>
          </div>

          ${
            isPickingColor
              ? `
            <div class="uno-color-picker">
              <div class="uno-picker-title">Elige el nuevo color</div>
              <div class="uno-picker-grid">
                <button type="button" class="pick-btn pick-red" data-pick-color="red">Rojo</button>
                <button type="button" class="pick-btn pick-yellow" data-pick-color="yellow">Amarillo</button>
                <button type="button" class="pick-btn pick-green" data-pick-color="green">Verde</button>
                <button type="button" class="pick-btn pick-blue" data-pick-color="blue">Azul</button>
              </div>
            </div>
          `
              : ''
          }
        </div>

        <div class="uno-player-dock ${isMyTurn ? 'my-turn' : ''}">
          <div class="uno-dock-bar">
            <div class="uno-dock-identity">
              <strong>${seatName(activeSeat)} ${mySeat >= 0 ? '(Tú)' : '(Espectador)'}</strong>
              <span class="uno-hand-count">${myHand.length} cartas</span>
              ${state.unoCalled[activeSeat] ? `<span class="uno-badge-called">¡UNO CANTADO!</span>` : ''}
            </div>
            <div class="uno-dock-actions">
              ${
                isMyTurn && state.hasDrawn && !isPickingColor
                  ? `<button type="button" id="unoPassBtn" class="uno-action-btn pass">Pasar turno</button>`
                  : ''
              }
              <button type="button" id="unoShoutBtn" class="uno-action-btn shout ${canUnoNow ? 'urgent' : ''}" ${!canUnoNow ? 'disabled' : ''}>¡UNO!</button>
            </div>
          </div>
          <div class="uno-hand-tray">
            ${myCardsHtml}
          </div>
        </div>
      </div>
    `;

    boardContainer.querySelectorAll('.uno-card.in-hand.playable').forEach(el => {
      el.onclick = () => playCard(el.dataset.cardId);
    });

    const drawBtn = boardContainer.querySelector('#unoDrawBtn');
    if (drawBtn) drawBtn.onclick = handleDrawDeck;

    const passBtn = boardContainer.querySelector('#unoPassBtn');
    if (passBtn) passBtn.onclick = handlePassTurn;

    const shoutBtn = boardContainer.querySelector('#unoShoutBtn');
    if (shoutBtn) shoutBtn.onclick = handleCallUno;

    boardContainer.querySelectorAll('.pick-btn').forEach(btn => {
      btn.onclick = () => chooseWildColor(btn.dataset.pickColor);
    });

    boardContainer.querySelectorAll('.uno-catch-btn').forEach(btn => {
      btn.onclick = () => handleCatchUno(Number(btn.dataset.catchSeat));
    });

    if (players.length < playerCount) {
      statusEl.textContent = `Faltan jugadores (${players.length}/${playerCount})...`;
    } else if (state.winner !== null) {
      statusEl.textContent = `🏆 ¡Ganó ${seatName(state.winner)}!`;
    } else if (state.pendingWild) {
      statusEl.textContent =
        state.pendingWild.bySeat === mySeat
          ? 'Elige un color en el centro de la mesa'
          : `${seatName(state.pendingWild.bySeat)} está eligiendo color...`;
    } else if (isMyTurn) {
      statusEl.textContent = state.hasDrawn
        ? 'Juega la carta robada o pulsa Pasar turno'
        : 'Tu turno: lanza una carta o roba del mazo';
    } else {
      statusEl.textContent = `Turno de ${seatName(state.turn)}...`;
    }
  }

  return {
    getSeatTags: () => Array.from({ length: playerCount }, (_, i) => `J${i + 1}`),
    updatePlayers(list) {
      players = list;
      render();
    },
    updateState(next) {
      if (!next) return;
      const prevTurn = state.turn;
      const isNewMove = (next.moveCount || 0) > lastMoveCount;
      lastMoveCount = next.moveCount || 0;
      state = next;

      if (isNewMove) {
        const mySeat = getMySeat();
        if (next.lastEvent === 'WIN') {
          if (next.winner === mySeat) sfx.win();
          else sfx.lose();
        } else if (next.lastEvent === 'UNO') {
          sfx.unoShout();
        } else if (next.lastEvent === 'WILD') {
          sfx.wildColor();
        } else if (next.lastEvent === 'SPECIAL') {
          sfx.cardSpecial();
        } else if (next.lastEvent === 'DRAW') {
          sfx.cardDraw();
        } else if (next.lastEvent === 'PASS') {
          sfx.uiAlt();
        } else {
          sfx.cardPlay();
        }

        if (next.winner === null && prevTurn !== next.turn && next.turn === mySeat) {
          setTimeout(() => sfx.turn(), 220);
        }
      }
      render();
    },
    reset() {
      lastMoveCount = 0;
      net.setState(createUnoConfig(playerCount).initialState);
    },
    destroy() {}
  };
}