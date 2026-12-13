import { sfx } from '../audio.js';

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

export const tictactoeConfig = {
  maxUsers: 2,
  initialState: {
    board: Array(9).fill(''),
    turn: 'X',
    winner: null,
    winLine: null,
    lastIdx: null,
    moveCount: 0
  }
};

function evaluateBoard(board) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], winLine: line };
    }
  }
  return { winner: board.includes('') ? null : 'EMPATE', winLine: null };
}

export function mountTicTacToe(boardContainer, controlsEl, statusEl, net) {
  let players = [];
  let state = structuredClone(tictactoeConfig.initialState);
  let lastMoveCount = 0;
  let animateIdx = null;

  function render() {
    const me = players.find(p => p.id === net.userId);
    const mySymbol = me ? (me.index === 0 ? 'X' : 'O') : null;

    // Indicador compacto en el panel lateral izquierdo
    controlsEl.innerHTML = `
      <div class="parchis-hud">
        <div class="turn-indicator">
          <span>Tu ficha: <strong style="color:${mySymbol === 'X' ? '#38bdf8' : '#f43f5e'}">${mySymbol || '-'}</strong></span>
        </div>
        <div class="turn-indicator">
          <span>Turno: <strong>${state.turn}</strong></span>
        </div>
      </div>
    `;

    boardContainer.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'ttt-board';

    state.board.forEach((cellVal, idx) => {
      const cell = document.createElement('div');
      const isWinCell = Array.isArray(state.winLine) && state.winLine.includes(idx);
      const isPlayable =
        players.length === 2 &&
        !state.winner &&
        !cellVal &&
        state.turn === mySymbol;

      cell.className = [
        'ttt-cell',
        isPlayable ? 'playable' : '',
        isWinCell ? 'win-cell' : ''
      ]
        .filter(Boolean)
        .join(' ');

      if (cellVal) {
        const mark = document.createElement('span');
        mark.className = `ttt-mark ${animateIdx === idx ? 'pop-in' : ''}`;
        mark.textContent = cellVal;
        mark.style.color = cellVal === 'X' ? '#38bdf8' : '#f43f5e';
        cell.appendChild(mark);
      }

      cell.onclick = () => {
        if (!isPlayable) return;
        const nextBoard = [...state.board];
        nextBoard[idx] = mySymbol;
        const result = evaluateBoard(nextBoard);

        net.setState({
          board: nextBoard,
          turn: mySymbol === 'X' ? 'O' : 'X',
          winner: result.winner,
          winLine: result.winLine,
          lastIdx: idx,
          moveCount: (state.moveCount || 0) + 1
        });
      };

      grid.appendChild(cell);
    });

    boardContainer.appendChild(grid);

    if (players.length !== 2) {
      statusEl.textContent = `Esperando rival (${players.length}/2)...`;
    } else if (state.winner === 'EMPATE') {
      statusEl.textContent = '¡Empate!';
    } else if (state.winner) {
      statusEl.textContent = `🏆 ¡Ganó ${state.winner}!`;
    } else {
      statusEl.textContent =
        state.turn === mySymbol ? `Tu turno (${mySymbol})` : `Turno del rival (${state.turn})`;
    }
  }

  return {
    getSeatTags: () => ['X', 'O'],
    updatePlayers(list) {
      players = list;
      render();
    },
    updateState(next) {
      const isNewMove = (next.moveCount || 0) > lastMoveCount;
      lastMoveCount = next.moveCount || 0;
      animateIdx = isNewMove ? next.lastIdx : null;
      state = next;

      if (isNewMove) {
        const placedSymbol = next.board[next.lastIdx];
        if (placedSymbol) sfx.placeMark(placedSymbol);

        if (next.winner === 'EMPATE') {
          setTimeout(() => sfx.draw(), 140);
        } else if (next.winner) {
          setTimeout(() => sfx.win(), 140);
        }
      }
      render();
    },
    reset() {
      sfx.click();
      lastMoveCount = 0;
      animateIdx = null;
      net.setState(structuredClone(tictactoeConfig.initialState));
    }
  };
}