import { sfx } from '../audio.js';

const COLORS = [
  { key: 'red', name: 'Rojo', hex: '#ef4444', start: 0 },
  { key: 'blue', name: 'Azul', hex: '#3b82f6', start: 13 },
  { key: 'yellow', name: 'Amarillo', hex: '#eab308', start: 26 },
  { key: 'green', name: 'Verde', hex: '#22c55e', start: 39 }
];

const SEAT_MAP = {
  2: [0, 2],
  3: [0, 1, 2],
  4: [0, 1, 2, 3]
};

const MAIN_TRACK = [
  [6,1],[6,2],[6,3],[6,4],[6,5],
  [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
  [0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],
  [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
  [7,14],[8,14],
  [8,13],[8,12],[8,11],[8,10],[8,9],
  [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
  [14,7],[14,6],
  [13,6],[12,6],[11,6],[10,6],[9,6],
  [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
  [7,0],[6,0]
];

const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

const HOME_LANES = {
  0: [[7,1],[7,2],[7,3],[7,4],[7,5]],
  1: [[1,7],[2,7],[3,7],[4,7],[5,7]],
  2: [[7,13],[7,12],[7,11],[7,10],[7,9]],
  3: [[13,7],[12,7],[11,7],[10,7],[9,7]]
};

const BASE_SLOTS = {
  0: [[1,1],[1,4],[4,1],[4,4]],
  1: [[1,10],[1,13],[4,10],[4,13]],
  2: [[10,10],[10,13],[13,10],[13,13]],
  3: [[10,1],[10,4],[13,1],[13,4]]
};

const GOAL_SLOTS = {
  0: [7, 6],
  1: [6, 7],
  2: [7, 8],
  3: [8, 7]
};

const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export function createParchisConfig(maxPlayers = 4) {
  const count = [2, 3, 4].includes(Number(maxPlayers)) ? Number(maxPlayers) : 4;
  return {
    maxUsers: count,
    initialState: {
      maxPlayers: count,
      turnSeat: 0,
      dice: null,
      rolled: false,
      sixStreak: 0,
      tokens: {
        0: [-1, -1, -1, -1],
        1: [-1, -1, -1, -1],
        2: [-1, -1, -1, -1],
        3: [-1, -1, -1, -1]
      },
      winnerSeat: null,
      lastEvent: null,
      eventId: 0
    }
  };
}

function getGlobalSquare(colorIdx, progress) {
  if (progress < 0 || progress > 50) return null;
  return (COLORS[colorIdx].start + progress) % 52;
}

function getValidTokenIndices(tokensArr, dice) {
  if (!dice) return [];
  const valid = [];
  tokensArr.forEach((prog, idx) => {
    if (prog === -1 && dice === 5) valid.push(idx);
    else if (prog >= 0 && prog + dice <= 56) valid.push(idx);
  });
  return valid;
}

export function mountParchis(boardContainer, controlsEl, statusEl, net, maxPlayers = 4) {
  let players = [];
  let state = createParchisConfig(maxPlayers).initialState;
  let displayTokens = structuredClone(state.tokens);
  let hoppingToken = null; // { colorIdx, tokenIdx }
  let diceAnimating = false;
  let lastPlayedEventId = 0;
  let autoPassTimer = null;
  let hopInterval = null;

  const activeSeats = () => SEAT_MAP[state.maxPlayers || maxPlayers] || SEAT_MAP[4];

  function clearTimers() {
    clearTimeout(autoPassTimer);
    clearInterval(hopInterval);
    hopInterval = null;
    hoppingToken = null;
  }

  function nextTurnState(baseState, keepTurn = false) {
    const total = baseState.maxPlayers || maxPlayers;
    const nextSeat = keepTurn ? baseState.turnSeat : (baseState.turnSeat + 1) % total;
    return {
      ...baseState,
      turnSeat: nextSeat,
      dice: null,
      rolled: false,
      sixStreak: keepTurn ? baseState.sixStreak : 0
    };
  }

  function handleRoll() {
    const me = players.find(p => p.id === net.userId);
    const mySeat = me ? me.index : -1;
    if (players.length < state.maxPlayers || hopInterval) return;
    if (state.winnerSeat !== null || mySeat !== state.turnSeat || state.rolled) return;

    const value = Math.floor(Math.random() * 6) + 1;
    const colorIdx = activeSeats()[mySeat];
    const nextSixStreak = value === 6 ? state.sixStreak + 1 : 0;

    if (nextSixStreak >= 3) {
      net.setState(
        nextTurnState(
          { ...state, dice: value, rolled: true, lastEvent: 'dice', eventId: state.eventId + 1 },
          false
        )
      );
      return;
    }

    const validMoves = getValidTokenIndices(state.tokens[colorIdx], value);

    net.setState({
      ...state,
      dice: value,
      rolled: true,
      sixStreak: nextSixStreak,
      lastEvent: 'dice',
      eventId: state.eventId + 1
    });

    if (validMoves.length === 0) {
      clearTimeout(autoPassTimer);
      autoPassTimer = setTimeout(() => {
        const latest = net.getState();
        if (latest.rolled && latest.turnSeat === mySeat && latest.winnerSeat === null) {
          net.setState(nextTurnState(latest, false));
        }
      }, 1150);
    }
  }

  function handleMoveToken(tokenIdx) {
    const me = players.find(p => p.id === net.userId);
    const mySeat = me ? me.index : -1;
    if (state.winnerSeat !== null || mySeat !== state.turnSeat || !state.rolled || hopInterval) return;

    const colorIdx = activeSeats()[mySeat];
    const valid = getValidTokenIndices(state.tokens[colorIdx], state.dice);
    if (!valid.includes(tokenIdx)) return;

    const updatedTokens = structuredClone(state.tokens);
    const currentProg = updatedTokens[colorIdx][tokenIdx];
    const nextProg = currentProg === -1 ? 0 : currentProg + state.dice;
    updatedTokens[colorIdx][tokenIdx] = nextProg;

    let eventType = 'move';
    let bonusTurn = state.dice === 6;

    if (nextProg === 56) {
      eventType = 'safe';
      bonusTurn = true;
    } else if (nextProg >= 0 && nextProg <= 50) {
      const targetSq = getGlobalSquare(colorIdx, nextProg);
      if (SAFE_INDICES.has(targetSq)) {
        eventType = 'safe';
      } else {
        activeSeats().forEach(otherColor => {
          if (otherColor === colorIdx) return;
          updatedTokens[otherColor] = updatedTokens[otherColor].map(p => {
            if (p >= 0 && p <= 50 && getGlobalSquare(otherColor, p) === targetSq) {
              eventType = 'capture';
              bonusTurn = true;
              return -1;
            }
            return p;
          });
        });
      }
    }

    const won = updatedTokens[colorIdx].every(p => p === 56);
    if (won) {
      net.setState({
        ...state,
        tokens: updatedTokens,
        winnerSeat: mySeat,
        rolled: false,
        lastEvent: 'win',
        eventId: state.eventId + 1
      });
      return;
    }

    net.setState(
      nextTurnState(
        {
          ...state,
          tokens: updatedTokens,
          lastEvent: eventType,
          eventId: state.eventId + 1
        },
        bonusTurn
      )
    );
  }

  function animateTransition(prev, next, mySeat) {
    if (!next.eventId || next.eventId === lastPlayedEventId) {
      displayTokens = structuredClone(next.tokens);
      render();
      return;
    }
    lastPlayedEventId = next.eventId;

    // Si solo fue lanzamiento de dado
    if (next.lastEvent === 'dice') {
      displayTokens = structuredClone(next.tokens);
      diceAnimating = true;
      sfx.dice();
      render();
      setTimeout(() => {
        diceAnimating = false;
        render();
      }, 340);
      return;
    }

    // Buscar si alguna ficha avanzó para animarla casilla por casilla
    let moved = null;
    if (prev && prev.tokens) {
      for (const cIdx of activeSeats()) {
        for (let tIdx = 0; tIdx < 4; tIdx++) {
          const from = prev.tokens[cIdx][tIdx];
          const to = next.tokens[cIdx][tIdx];
          if (to > from) {
            moved = { cIdx, tIdx, from, to };
            break;
          }
        }
        if (moved) break;
      }
    }

    if (!moved) {
      displayTokens = structuredClone(next.tokens);
      if (next.lastEvent === 'win') sfx.win();
      render();
      return;
    }

    clearInterval(hopInterval);
    const steps = [];
    if (moved.from === -1) {
      steps.push(0);
    } else {
      for (let p = moved.from + 1; p <= moved.to; p++) steps.push(p);
    }

    // Mantener posiciones previas mientras la ficha salta
    displayTokens = structuredClone(prev.tokens);
    let stepIdx = 0;

    const runStep = () => {
      const targetStep = steps[stepIdx];
      displayTokens[moved.cIdx][moved.tIdx] = targetStep;
      hoppingToken = { colorIdx: moved.cIdx, tokenIdx: moved.tIdx };
      sfx.step(stepIdx);
      render();

      stepIdx++;
      if (stepIdx >= steps.length) {
        clearInterval(hopInterval);
        hopInterval = null;

        setTimeout(() => {
          hoppingToken = null;
          displayTokens = structuredClone(next.tokens);

          if (next.lastEvent === 'capture') sfx.capture();
          else if (next.lastEvent === 'safe') sfx.safe();
          else if (next.lastEvent === 'win') sfx.win();

          if (
            prev &&
            next.winnerSeat === null &&
            prev.turnSeat !== next.turnSeat &&
            next.turnSeat === mySeat
          ) {
            setTimeout(() => sfx.turn(), 220);
          }

          render();
        }, 120);
      }
    };

    runStep();
    if (steps.length > 1) {
      hopInterval = setInterval(runStep, 115);
    }
  }

  function buildBoardDOM(mySeat) {
    const seats = activeSeats();
    const myColor = mySeat >= 0 ? seats[mySeat] : -1;
    const validTokens =
      mySeat === state.turnSeat && state.rolled && myColor >= 0 && !hopInterval
        ? getValidTokenIndices(state.tokens[myColor], state.dice)
        : [];

    const cellTokens = {};
    const pushToken = (r, c, colorIdx, tokenIdx, clickable, isHopping) => {
      const k = `${r},${c}`;
      if (!cellTokens[k]) cellTokens[k] = [];
      cellTokens[k].push({ colorIdx, tokenIdx, clickable, isHopping });
    };

    seats.forEach(colorIdx => {
      displayTokens[colorIdx].forEach((prog, tokenIdx) => {
        const clickable = colorIdx === myColor && validTokens.includes(tokenIdx);
        const isHopping =
          hoppingToken &&
          hoppingToken.colorIdx === colorIdx &&
          hoppingToken.tokenIdx === tokenIdx;

        let coord;
        if (prog === -1) coord = BASE_SLOTS[colorIdx][tokenIdx];
        else if (prog <= 50) coord = MAIN_TRACK[getGlobalSquare(colorIdx, prog)];
        else if (prog <= 55) coord = HOME_LANES[colorIdx][prog - 51];
        else coord = GOAL_SLOTS[colorIdx];

        pushToken(coord[0], coord[1], colorIdx, tokenIdx, clickable, isHopping);
      });
    });

    const board = document.createElement('div');
    board.className = 'parchis-board';

    const trackMap = new Map();
    MAIN_TRACK.forEach(([r, c], idx) => trackMap.set(`${r},${c}`, idx));

    const laneMap = new Map();
    Object.entries(HOME_LANES).forEach(([cIdx, coords]) => {
      coords.forEach(([r, c]) => laneMap.set(`${r},${c}`, Number(cIdx)));
    });

    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        const key = `${r},${c}`;
        const cell = document.createElement('div');
        cell.className = 'p-cell';

        if (r < 6 && c < 6) cell.classList.add('yard-red');
        else if (r < 6 && c > 8) cell.classList.add('yard-blue');
        else if (r > 8 && c > 8) cell.classList.add('yard-yellow');
        else if (r > 8 && c < 6) cell.classList.add('yard-green');
        else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) {
          cell.classList.add('goal-zone', `goal-${r}-${c}`);
          if (r === 7 && c === 7) cell.textContent = '🏆';
        } else if (laneMap.has(key)) {
          cell.classList.add(`lane-${COLORS[laneMap.get(key)].key}`);
        } else if (trackMap.has(key)) {
          const sqIdx = trackMap.get(key);
          cell.classList.add('track-cell');
          if (sqIdx === 0) cell.classList.add('start-red');
          else if (sqIdx === 13) cell.classList.add('start-blue');
          else if (sqIdx === 26) cell.classList.add('start-yellow');
          else if (sqIdx === 39) cell.classList.add('start-green');
          else if (SAFE_INDICES.has(sqIdx)) {
            cell.classList.add('safe-star');
            cell.textContent = '★';
          }
        }

        const tokensHere = cellTokens[key] || [];
        if (tokensHere.length > 0) {
          const stack = document.createElement('div');
          stack.className = `token-stack count-${Math.min(tokensHere.length, 4)}`;

          tokensHere.forEach(t => {
            const piece = document.createElement('button');
            piece.type = 'button';
            piece.className = [
              'p-token',
              `token-${COLORS[t.colorIdx].key}`,
              t.clickable ? 'selectable' : '',
              t.isHopping ? 'hopping' : ''
            ]
              .filter(Boolean)
              .join(' ');

            if (t.clickable) {
              piece.onclick = () => handleMoveToken(t.tokenIdx);
            }
            stack.appendChild(piece);
          });
          cell.appendChild(stack);
        }

        board.appendChild(cell);
      }
    }

    return board;
  }

  function render() {
    const me = players.find(p => p.id === net.userId);
    const mySeat = me ? me.index : -1;
    const seats = activeSeats();
    const currentTurnColor = COLORS[seats[state.turnSeat]];
    const isMyTurn =
      players.length >= state.maxPlayers &&
      state.winnerSeat === null &&
      mySeat === state.turnSeat;

    // Renderizar controles en el panel lateral izquierdo
    controlsEl.innerHTML = '';
    const hud = document.createElement('div');
    hud.className = 'parchis-hud';

    const turnBadge = document.createElement('div');
    turnBadge.className = 'turn-indicator';
    turnBadge.innerHTML = `
      <span class="color-dot" style="background:${currentTurnColor.hex}"></span>
      <span>Turno: <strong>${currentTurnColor.name}</strong></span>
    `;

    const diceBox = document.createElement('div');
    diceBox.className = 'dice-controls';

    const diceDisplay = document.createElement('div');
    diceDisplay.className = `dice-face ${diceAnimating ? 'rolling' : ''}`;
    diceDisplay.textContent = state.dice ? DICE_FACES[state.dice - 1] : '🎲';

    const rollBtn = document.createElement('button');
    rollBtn.type = 'button';
    rollBtn.className = 'roll-btn';
    rollBtn.textContent = state.rolled ? `Dado: ${state.dice}` : 'Lanzar Dado';
    rollBtn.disabled = !isMyTurn || state.rolled || Boolean(hopInterval);
    rollBtn.onclick = handleRoll;

    diceBox.appendChild(diceDisplay);
    diceBox.appendChild(rollBtn);
    hud.appendChild(turnBadge);
    hud.appendChild(diceBox);
    controlsEl.appendChild(hud);

    // Renderizar tablero en el área principal derecha
    boardContainer.innerHTML = '';
    boardContainer.appendChild(buildBoardDOM(mySeat));

    if (players.length < state.maxPlayers) {
      statusEl.textContent = `Esperando jugadores (${players.length}/${state.maxPlayers})...`;
    } else if (state.winnerSeat !== null) {
      const winPlayer = players[state.winnerSeat];
      const winColor = COLORS[seats[state.winnerSeat]];
      statusEl.textContent = `🏆 ¡Ganó ${winPlayer ? winPlayer.name : winColor.name} (${winColor.name})!`;
    } else if (isMyTurn) {
      if (!state.rolled) {
        statusEl.textContent = 'Tu turno: lanza el dado (sacas ficha con 5)';
      } else {
        const valid = getValidTokenIndices(state.tokens[seats[mySeat]], state.dice);
        statusEl.textContent = valid.length > 0
          ? 'Toca una ficha iluminada para moverla'
          : 'Sin movimientos posibles, pasando turno...';
      }
    } else {
      const activePlayer = players[state.turnSeat];
      statusEl.textContent = `Jugando ${activePlayer ? activePlayer.name : currentTurnColor.name}...`;
    }
  }

  return {
    getSeatTags() {
      return activeSeats().map(cIdx => COLORS[cIdx].name);
    },
    updatePlayers(list) {
      players = list;
      render();
    },
    updateState(next) {
      const prev = state;
      state = next;
      const me = players.find(p => p.id === net.userId);
      animateTransition(prev, next, me ? me.index : -1);
    },
    reset() {
      clearTimers();
      sfx.click();
      lastPlayedEventId = 0;
      const fresh = createParchisConfig(state.maxPlayers || maxPlayers).initialState;
      displayTokens = structuredClone(fresh.tokens);
      net.setState(fresh);
    }
  };
}