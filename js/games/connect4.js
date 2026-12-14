import { sfx } from '../audio.js';

const ROWS = 6;
const COLS = 7;

const PLAYERS_META = [
  { num: 1, name: 'Rojo', hex: '#ef4444' },
  { num: 2, name: 'Amarillo', hex: '#eab308' }
];

export const connect4Config = {
  maxUsers: 2,
  initialState: {
    board: Array(ROWS * COLS).fill(0),
    turn: 1,
    winner: null,
    winCells: [],
    lastIdx: null,
    lastRow: 0,
    moveCount: 0
  }
};

function getDropRow(board, col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r * COLS + col] === 0) return r;
  }
  return -1;
}

function evaluateBoard(board, lastRow, lastCol, playerNum) {
  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1]
  ];

  for (const [dr, dc] of directions) {
    const line = [lastRow * COLS + lastCol];

    for (const sign of [-1, 1]) {
      let r = lastRow + dr * sign;
      let c = lastCol + dc * sign;
      while (
        r >= 0 && r < ROWS &&
        c >= 0 && c < COLS &&
        board[r * COLS + c] === playerNum
      ) {
        line.push(r * COLS + c);
        r += dr * sign;
        c += dc * sign;
      }
    }

    if (line.length >= 4) {
      return { winner: playerNum, winCells: line };
    }
  }

  let isFull = true;
  for (let c = 0; c < COLS; c++) {
    if (board[c] === 0) {
      isFull = false;
      break;
    }
  }

  return { winner: isFull ? 'EMPATE' : null, winCells: [] };
}

export function mountConnect4(boardContainer, controlsEl, statusEl, net) {
  let players = [];
  let state = structuredClone(connect4Config.initialState);
  let lastMoveCount = 0;
  let animateIdx = null;
  let animateRow = 0;

  function handleColumnClick(col) {
    const me = players.find(p => p.id === net.userId);
    const myNum = me ? me.index + 1 : 0;

    if (players.length < 2 || state.winner !== null || state.turn !== myNum) return;

    const targetRow = getDropRow(state.board, col);
    if (targetRow === -1) return;

    const nextBoard = [...state.board];
    const targetIdx = targetRow * COLS + col;
    nextBoard[targetIdx] = myNum;

    const result = evaluateBoard(nextBoard, targetRow, col, myNum);

    net.setState({
      board: nextBoard,
      turn: myNum === 1 ? 2 : 1,
      winner: result.winner,
      winCells: result.winCells,
      lastIdx: targetIdx,
      lastRow: targetRow,
      moveCount: (state.moveCount || 0) + 1
    });
  }

  function render() {
    if (!state) return;
    const me = players.find(p => p.id === net.userId);
    const myNum = me && me.index < 2 ? me.index + 1 : 0;
    const myMeta = myNum ? PLAYERS_META[myNum - 1] : null;
    const turnMeta = PLAYERS_META[state.turn - 1];
    const canPlay = players.length >= 2 && state.winner === null && state.turn === myNum;

    controlsEl.innerHTML = `
      <div class="parchis-hud">
        <div class="turn-indicator">
          <span class="color-dot" style="background:${myMeta ? myMeta.hex : '#64748b'}"></span>
          <span>Tú: <strong>${myMeta ? myMeta.name : 'Espectador'}</strong></span>
        </div>
        <div class="turn-indicator">
          <span class="color-dot" style="background:${turnMeta.hex}"></span>
          <span>Turno: <strong>${turnMeta.name}</strong></span>
        </div>
      </div>
    `;

    boardContainer.innerHTML = '';
    const boardEl = document.createElement('div');
    boardEl.className = `c4-board ${canPlay ? 'interactive' : ''}`;

    const winSet = new Set(state.winCells || []);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = r * COLS + c;
        const val = state.board[idx];
        const colAvailable = canPlay && getDropRow(state.board, c) !== -1;

        const cell = document.createElement('div');
        cell.className = `c4-cell ${colAvailable ? 'playable' : ''}`;
        cell.dataset.col = String(c);

        const hole = document.createElement('div');
        hole.className = 'c4-hole';

        if (val !== 0) {
          const disc = document.createElement('div');
          const isDropping = animateIdx === idx;
          const isWinner = winSet.has(idx);

          disc.className = [
            'c4-disc',
            val === 1 ? 'disc-red' : 'disc-yellow',
            isDropping ? 'dropping' : '',
            isWinner ? 'win-disc' : ''
          ]
            .filter(Boolean)
            .join(' ');

          if (isDropping) {
            disc.style.setProperty('--drop-from', `-${(animateRow + 1) * 118}%`);
          }

          hole.appendChild(disc);
        }

        cell.appendChild(hole);
        cell.onclick = () => handleColumnClick(c);
        boardEl.appendChild(cell);
      }
    }

    boardEl.onmouseover = e => {
      if (!canPlay) return;
      const cell = e.target.closest('.c4-cell');
      if (!cell) return;
      const col = cell.dataset.col;
      boardEl.querySelectorAll(`.c4-cell[data-col="${col}"]`).forEach(el => {
        el.classList.add('col-hover');
      });
    };

    boardEl.onmouseout = e => {
      const cell = e.target.closest('.c4-cell');
      if (!cell) return;
      const col = cell.dataset.col;
      boardEl.querySelectorAll(`.c4-cell[data-col="${col}"]`).forEach(el => {
        el.classList.remove('col-hover');
      });
    };

    boardContainer.appendChild(boardEl);

    if (players.length < 2) {
      statusEl.textContent = `Esperando rival (${players.length}/2)...`;
    } else if (state.winner === 'EMPATE') {
      statusEl.textContent = '¡Tablero lleno! Empate';
    } else if (state.winner) {
      const winPlayer = players[state.winner - 1];
      const winColor = PLAYERS_META[state.winner - 1].name;
      statusEl.textContent = `🏆 ¡Ganó ${winPlayer ? winPlayer.name : winColor} (${winColor})!`;
    } else if (canPlay) {
      statusEl.textContent = `Tu turno (${myMeta.name}): elige una columna`;
    } else {
      const rival = players[state.turn - 1];
      statusEl.textContent = `Turno de ${rival ? rival.name : turnMeta.name}...`;
    }
  }

  return {
    getSeatTags: () => ['Rojo', 'Amarillo'],
    updatePlayers(list) {
      players = list;
      render();
    },
    updateState(next) {
      if (!next) return;
      const prevTurn = state.turn;
      const isNewMove = (next.moveCount || 0) > lastMoveCount;
      lastMoveCount = next.moveCount || 0;
      animateIdx = isNewMove ? next.lastIdx : null;
      animateRow = isNewMove ? (next.lastRow || 0) : 0;
      state = next;

      if (isNewMove) {
        sfx.dropDisc(animateRow);
        const me = players.find(p => p.id === net.userId);
        const myNum = me ? me.index + 1 : 0;

        if (next.winner === 'EMPATE') {
          setTimeout(() => sfx.draw(), 220);
        } else if (next.winner) {
          setTimeout(() => {
            if (next.winner === myNum) sfx.win();
            else sfx.lose();
          }, 220);
        } else if (prevTurn !== next.turn && next.turn === myNum) {
          setTimeout(() => sfx.turn(), 240);
        }
      }
      render();
    },
    reset() {
      lastMoveCount = 0;
      animateIdx = null;
      net.setState(structuredClone(connect4Config.initialState));
    },
    destroy() {}
  };
}