import { sfx } from '../audio.js';

const COLOR_ORDER = [
  { key: 'red', name: 'Rojo', hex: '#ef4444', startTrack: 1 },
  { key: 'blue', name: 'Azul', hex: '#3b82f6', startTrack: 14 },
  { key: 'yellow', name: 'Amarillo', hex: '#eab308', startTrack: 27 },
  { key: 'green', name: 'Verde', hex: '#22c55e', startTrack: 40 }
];

const SEAT_SETS = {
  2: [0, 2],
  3: [0, 1, 2],
  4: [0, 1, 2, 3]
};

const MAIN_TRACK = [
  [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0]
];

const SAFE_TRACK_INDICES = new Set([1, 9, 14, 22, 27, 35, 40, 48]);
const STAR_TRACK_INDICES = new Set([9, 22, 35, 48]);

const HOME_LANES = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  blue: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  green: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]]
};

const YARD_SLOTS = {
  red: [[2, 2], [2, 3], [3, 2], [3, 3]],
  blue: [[2, 11], [2, 12], [3, 11], [3, 12]],
  yellow: [[11, 11], [11, 12], [12, 11], [12, 12]],
  green: [[11, 2], [11, 3], [12, 2], [12, 3]]
};

const GOAL_SLOTS = {
  red: [[7, 6], [6, 6], [8, 6], [7, 6]],
  blue: [[6, 7], [6, 6], [6, 8], [6, 7]],
  yellow: [[7, 8], [6, 8], [8, 8], [7, 8]],
  green: [[8, 7], [8, 6], [8, 8], [8, 7]]
};

const DICE_GLYPHS = ['🎲', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

function relToGlobalTrack(colorIdx, relPos) {
  const start = COLOR_ORDER[colorIdx].startTrack;
  return (start + relPos) % 52;
}

function getTokenCoords(colorIdx, tokenIdx, relPos) {
  const colorKey = COLOR_ORDER[colorIdx].key;
  if (relPos === -1) return YARD_SLOTS[colorKey][tokenIdx];
  if (relPos >= 0 && relPos <= 50) return MAIN_TRACK[relToGlobalTrack(colorIdx, relPos)];
  if (relPos >= 51 && relPos <= 55) return HOME_LANES[colorKey][relPos - 51];
  return GOAL_SLOTS[colorKey][tokenIdx];
}

function getMovableTokens(tokens, dice) {
  if (!dice) return [];
  const movable = [];
  tokens.forEach((pos, idx) => {
    if (pos === -1 && dice === 6) movable.push(idx);
    else if (pos >= 0 && pos + dice <= 56) movable.push(idx);
  });
  return movable;
}

export function createParchisConfig(rawCount = 4) {
  const playerCount = [2, 3, 4].includes(Number(rawCount)) ? Number(rawCount) : 4;
  const activeColors = SEAT_SETS[playerCount];

  return {
    maxUsers: playerCount,
    initialState: {
      playerCount,
      activeColors,
      tokens: Array.from({ length: playerCount }, () => [-1, -1, -1, -1]),
      turnSeat: 0,
      dice: null,
      phase: 'ROLL',
      winnerSeat: null,
      lastEvent: 'START',
      lastMsg: 'Lanza el dado para comenzar',
      lastMove: null,
      moveCount: 0
    }
  };
}

export function mountParchis(boardContainer, controlsEl, statusEl, net, rawCount = 4) {
  const playerCount = [2, 3, 4].includes(Number(rawCount)) ? Number(rawCount) : 4;
  let players = [];
  let state = createParchisConfig(playerCount).initialState;
  let lastMoveCount = 0;
  let animState = null;
  let animTimer = null;

  function getMySeat() {
    const me = players.find(p => p.id === net.userId);
    return me ? me.index : -1;
  }

  function seatColorMeta(seatIdx) {
    const colorIdx = state.activeColors[seatIdx] ?? 0;
    return COLOR_ORDER[colorIdx];
  }

  function seatName(seatIdx) {
    return players[seatIdx] ? players[seatIdx].name : seatColorMeta(seatIdx).name;
  }

  function handleRollDice() {
    const mySeat = getMySeat();
    if (
      players.length < playerCount ||
      state.winnerSeat !== null ||
      state.turnSeat !== mySeat ||
      state.phase !== 'ROLL'
    ) {
      return;
    }

    const rolled = Math.floor(Math.random() * 6) + 1;
    const myTokens = state.tokens[mySeat];
    const movable = getMovableTokens(myTokens, rolled);

    if (movable.length === 0) {
      const nextSeat = (mySeat + 1) % playerCount;
      net.setState({
        ...state,
        dice: rolled,
        turnSeat: nextSeat,
        phase: 'ROLL',
        lastEvent: 'DICE_SKIP',
        lastMsg: `${seatName(mySeat)} sacó ${rolled} sin movimientos`,
        lastMove: null,
        moveCount: (state.moveCount || 0) + 1
      });
      return;
    }

    net.setState({
      ...state,
      dice: rolled,
      phase: 'MOVE',
      lastEvent: 'DICE',
      lastMsg: `${seatName(mySeat)} sacó ${rolled}: elige una ficha`,
      lastMove: null,
      moveCount: (state.moveCount || 0) + 1
    });
  }

  function handleMoveToken(tokenIdx) {
    const mySeat = getMySeat();
    if (
      players.length < playerCount ||
      state.winnerSeat !== null ||
      state.turnSeat !== mySeat ||
      state.phase !== 'MOVE' ||
      !state.dice
    ) {
      return;
    }

    const myTokens = [...state.tokens[mySeat]];
    const currentPos = myTokens[tokenIdx];
    const movable = getMovableTokens(myTokens, state.dice);
    if (!movable.includes(tokenIdx)) return;

    const newPos = currentPos === -1 ? 0 : currentPos + state.dice;
    myTokens[tokenIdx] = newPos;

    const nextTokens = state.tokens.map((arr, s) => (s === mySeat ? myTokens : [...arr]));
    const myColorIdx = state.activeColors[mySeat];

    let captured = false;
    let landedSafe = false;
    let reachedGoal = newPos === 56;

    if (newPos >= 0 && newPos <= 50) {
      const globalIdx = relToGlobalTrack(myColorIdx, newPos);
      if (SAFE_TRACK_INDICES.has(globalIdx)) {
        landedSafe = true;
      } else {
        for (let s = 0; s < playerCount; s++) {
          if (s === mySeat) continue;
          const oppColorIdx = state.activeColors[s];
          nextTokens[s] = nextTokens[s].map(oppPos => {
            if (oppPos >= 0 && oppPos <= 50 && relToGlobalTrack(oppColorIdx, oppPos) === globalIdx) {
              captured = true;
              return -1;
            }
            return oppPos;
          });
        }
      }
    }

    const allInGoal = myTokens.every(p => p === 56);
    const extraTurn = !allInGoal && (state.dice === 6 || captured || reachedGoal);
    const nextSeat = extraTurn ? mySeat : (mySeat + 1) % playerCount;

    let eventType = 'MOVE';
    let msg = `${seatName(mySeat)} avanzó ${state.dice} casillas`;
    if (allInGoal) {
      eventType = 'WIN';
      msg = `🏆 ¡${seatName(mySeat)} metió sus 4 fichas y ganó!`;
    } else if (captured) {
      eventType = 'CAPTURE';
      msg = `💥 ¡${seatName(mySeat)} comió una ficha rival y repite turno!`;
    } else if (reachedGoal) {
      eventType = 'GOAL';
      msg = `🎯 ¡Ficha de ${seatName(mySeat)} entró al centro! Repite turno`;
    } else if (landedSafe) {
      eventType = 'SAFE';
      msg = `★ ${seatName(mySeat)} cayó en casilla segura`;
    } else if (state.dice === 6) {
      eventType = 'SAFE';
      msg = `${seatName(mySeat)} sacó 6 y vuelve a tirar`;
    }

    net.setState({
      ...state,
      tokens: nextTokens,
      turnSeat: nextSeat,
      dice: null,
      phase: 'ROLL',
      winnerSeat: allInGoal ? mySeat : null,
      lastEvent: eventType,
      lastMsg: msg,
      lastMove: { seat: mySeat, token: tokenIdx, from: currentPos, to: newPos },
      moveCount: (state.moveCount || 0) + 1
    });
  }

  function startHopAnimation(move) {
    if (animTimer) clearInterval(animTimer);
    if (!move) {
      animState = null;
      render();
      return;
    }

    const startStep = move.from === -1 ? 0 : move.from + 1;
    let step = startStep;
    let hopIndex = 0;

    animState = { seat: move.seat, token: move.token, pos: step };
    sfx.step(hopIndex++);
    render();

    if (step >= move.to) {
      setTimeout(() => {
        animState = null;
        render();
      }, 150);
      return;
    }

    animTimer = setInterval(() => {
      step += 1;
      if (step > move.to) {
        clearInterval(animTimer);
        animTimer = null;
        animState = null;
        render();
        return;
      }
      animState = { seat: move.seat, token: move.token, pos: step };
      sfx.step(hopIndex++);
      render();
    }, 115);
  }

  function buildCellMap() {
    const map = new Map();
    const key = (r, c) => `${r},${c}`;

    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        let cls = 'p-cell';
        let icon = '';

        if (r < 6 && c < 6) cls += ' yard-red';
        else if (r < 6 && c > 8) cls += ' yard-blue';
        else if (r > 8 && c > 8) cls += ' yard-yellow';
        else if (r > 8 && c < 6) cls += ' yard-green';
        else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) {
          cls += ` goal-zone goal-${r}-${c}`;
          if (r === 7 && c === 7) icon = '🏆';
        } else {
          cls += ' track-cell';
        }

        map.set(key(r, c), { r, c, cls, icon, tokens: [] });
      }
    }

    MAIN_TRACK.forEach(([r, c], idx) => {
      const cell = map.get(key(r, c));
      if (idx === 1) cell.cls += ' start-red';
      else if (idx === 14) cell.cls += ' start-blue';
      else if (idx === 27) cell.cls += ' start-yellow';
      else if (idx === 40) cell.cls += ' start-green';
      else if (STAR_TRACK_INDICES.has(idx)) {
        cell.cls += ' safe-star';
        cell.icon = '★';
      }
    });

    HOME_LANES.red.forEach(([r, c]) => (map.get(key(r, c)).cls += ' lane-red'));
    HOME_LANES.blue.forEach(([r, c]) => (map.get(key(r, c)).cls += ' lane-blue'));
    HOME_LANES.yellow.forEach(([r, c]) => (map.get(key(r, c)).cls += ' lane-yellow'));
    HOME_LANES.green.forEach(([r, c]) => (map.get(key(r, c)).cls += ' lane-green'));

    return map;
  }

  function render() {
    if (!state) return;
    const mySeat = getMySeat();
    const myMeta = mySeat >= 0 ? seatColorMeta(mySeat) : null;
    const turnMeta = seatColorMeta(state.turnSeat);
    const canRoll =
      players.length >= playerCount &&
      state.winnerSeat === null &&
      state.turnSeat === mySeat &&
      state.phase === 'ROLL';
    const canPickToken =
      players.length >= playerCount &&
      state.winnerSeat === null &&
      state.turnSeat === mySeat &&
      state.phase === 'MOVE';

    const movableSet = new Set(
      canPickToken ? getMovableTokens(state.tokens[mySeat], state.dice) : []
    );

    const diceGlyph = DICE_GLYPHS[state.dice || 0];

    controlsEl.innerHTML = `
      <div class="parchis-hud">
        <div>
          <div class="turn-indicator" style="margin-bottom:4px;">
            <span class="color-dot" style="background:${myMeta ? myMeta.hex : '#64748b'}"></span>
            <span>Tú: <strong>${myMeta ? myMeta.name : 'Espectador'}</strong></span>
          </div>
          <div class="turn-indicator">
            <span class="color-dot" style="background:${turnMeta.hex}"></span>
            <span>Turno: <strong>${turnMeta.name}</strong></span>
          </div>
        </div>
        <div class="dice-controls">
          <span class="dice-face ${state.lastEvent === 'DICE' ? 'rolling' : ''}">${diceGlyph}</span>
          <button type="button" id="rollDiceBtn" class="roll-btn" ${!canRoll ? 'disabled' : ''}>Tirar Dado</button>
        </div>
      </div>
    `;

    const rollBtn = controlsEl.querySelector('#rollDiceBtn');
    if (rollBtn) rollBtn.onclick = handleRollDice;

    const cellMap = buildCellMap();

    for (let s = 0; s < playerCount; s++) {
      const colorIdx = state.activeColors[s];
      const colorKey = COLOR_ORDER[colorIdx].key;

      state.tokens[s].forEach((pos, tIdx) => {
        const isHopping = animState && animState.seat === s && animState.token === tIdx;
        const effectivePos = isHopping ? animState.pos : pos;
        const [r, c] = getTokenCoords(colorIdx, tIdx, effectivePos);
        const cell = cellMap.get(`${r},${c}`);
        if (cell) {
          cell.tokens.push({
            seat: s,
            tokenIdx: tIdx,
            colorKey,
            selectable: s === mySeat && movableSet.has(tIdx),
            hopping: isHopping
          });
        }
      });
    }

    boardContainer.innerHTML = '';
    const boardEl = document.createElement('div');
    boardEl.className = 'parchis-board';

    cellMap.forEach(cell => {
      const div = document.createElement('div');
      div.className = cell.cls;
      if (cell.icon) div.textContent = cell.icon;

      if (cell.tokens.length > 0) {
        const stack = document.createElement('div');
        stack.className = `token-stack count-${Math.min(cell.tokens.length, 4)}`;

        cell.tokens.forEach(tok => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = [
            'p-token',
            `token-${tok.colorKey}`,
            tok.selectable ? 'selectable' : '',
            tok.hopping ? 'hopping' : ''
          ]
            .filter(Boolean)
            .join(' ');

          if (tok.selectable) {
            btn.onclick = () => handleMoveToken(tok.tokenIdx);
          } else {
            btn.disabled = true;
          }
          stack.appendChild(btn);
        });

        div.appendChild(stack);
      }

      boardEl.appendChild(div);
    });

    boardContainer.appendChild(boardEl);

    if (players.length < playerCount) {
      statusEl.textContent = `Faltan jugadores (${players.length}/${playerCount})...`;
    } else if (state.winnerSeat !== null) {
      statusEl.textContent = `🏆 ¡Ganó ${seatName(state.winnerSeat)}!`;
    } else {
      statusEl.textContent = state.lastMsg;
    }
  }

  return {
    getSeatTags: () =>
      state.activeColors.map(cIdx => COLOR_ORDER[cIdx].name),
    updatePlayers(list) {
      players = list;
      render();
    },
    updateState(next) {
      if (!next) return;
      const prevTurn = state.turnSeat;
      const isNewMove = (next.moveCount || 0) > lastMoveCount;
      lastMoveCount = next.moveCount || 0;
      state = next;

      if (isNewMove) {
        const mySeat = getMySeat();
        if (next.lastEvent === 'DICE' || next.lastEvent === 'DICE_SKIP') {
          sfx.dice();
        } else if (next.lastEvent === 'WIN') {
          if (next.winnerSeat === mySeat) sfx.win();
          else sfx.lose();
        } else if (next.lastEvent === 'CAPTURE') {
          sfx.capture();
        } else if (next.lastEvent === 'GOAL') {
          sfx.goalEntry();
        } else if (next.lastEvent === 'SAFE') {
          sfx.safe();
        }

        if (next.lastMove) {
          startHopAnimation(next.lastMove);
        } else {
          render();
        }

        if (next.winnerSeat === null && prevTurn !== next.turnSeat && next.turnSeat === mySeat) {
          setTimeout(() => sfx.turn(), 260);
        }
      } else {
        render();
      }
    },
    reset() {
      lastMoveCount = 0;
      if (animTimer) clearInterval(animTimer);
      animState = null;
      net.setState(createParchisConfig(playerCount).initialState);
    },
    destroy() {
      if (animTimer) clearInterval(animTimer);
      animTimer = null;
    }
  };
}