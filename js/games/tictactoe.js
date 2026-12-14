import { sfx } from '../audio.js';

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

export const tictactoeConfig = {
  maxUsers: 2,
  initialState: {
    board: Array(9).fill(null),
    turn: 'X',
    winner: null,
    winLine: [],
    lastIdx: null,
    moveCount: 0
  }
};

function checkWinner(board) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], winLine: line };
    }
  }
  if (board.every(cell => cell !== null)) {
    return { winner: 'EMPATE', winLine: [] };
  }
  return { winner: null, winLine: [] };
}

export function mountTicTacToe(boardContainer, controlsEl, statusEl, net) {
  let players = [];
  let state = structuredClone(tictactoeConfig.initialState);
  let lastMoveCount = 0;
  let animateIdx = null;

  function handleCellClick(idx) {
    const me = players.find(p => p.id === net.userId);
    const mySymbol = me ? (me.index === 0 ? 'X' : 'O') : null;

    if (
      players.length !== 2 ||
      state.winner !== null ||
      state.turn !== mySymbol ||
      state.board[idx] !== null
    ) {
      return;
    }

    const nextBoard = [...state.board];
    nextBoard[idx] = mySymbol;
    const result = checkWinner(nextBoard);

    net.setState({
      board: nextBoard,
      turn: mySymbol === 'X' ? 'O' : 'X',
      winner: result.winner,
      winLine: result.winLine,
      lastIdx: idx,
      moveCount: (state.moveCount || 0) + 1
    });
  }

  function render() {
    const me = players.find(p => p.id === net.userId);
    const mySymbol = me ? (me.index === 0 ? 'X' : 'O') : '-';
    const canPlay = players.length === 2 && state.winner === null && state.turn === mySymbol;

    controlsEl.innerHTML = `
      <div class="parchis-hud">
        <span>Tú: <strong>${mySymbol}</strong></span>
        <span>Turno: <strong>${state.turn}</strong></span>
      </div>
    `;

    boardContainer.innerHTML = '';
    const boardEl = document.createElement('div');
    boardEl.className = 'ttt-board';
    const winSet = new Set(state.winLine || []);

    state.board.forEach((val, idx) => {
      const cell = document.createElement('div');
      const playable = canPlay && val === null;
      cell.className = [
        'ttt-cell',
        playable ? 'playable' : '',
        winSet.has(idx) ? 'win-cell' : ''
      ]
        .filter(Boolean)
        .join(' ');

      if (val) {
        const mark = document.createElement('span');
        mark.className = `ttt-mark ${animateIdx === idx ? 'pop-in' : ''}`;
        mark.style.color = val === 'X' ? '#f97316' : '#38bdf8';
        mark.textContent = val;
        cell.appendChild(mark);
      }

      if (playable) {
        cell.onclick = () => handleCellClick(idx);
      }

      boardEl.appendChild(cell);
    });

    boardContainer.appendChild(boardEl);

    if (players.length !== 2) {
      statusEl.textContent = `Esperando rival (${players.length}/2)...`;
    } else if (state.winner === 'EMPATE') {
      statusEl.textContent = '¡Empate!';
    } else if (state.winner) {
      const winPlayer = players[state.winner === 'X' ? 0 : 1];
      statusEl.textContent = `🏆 ¡Ganó ${winPlayer ? winPlayer.name : state.winner} (${state.winner})!`;
    } else if (canPlay) {
      statusEl.textContent = `Tu turno (${mySymbol})`;
    } else {
      const rival = players[state.turn === 'X' ? 0 : 1];
      statusEl.textContent = `Turno de ${rival ? rival.name : state.turn}...`;
    }
  }

  return {
    getSeatTags: () => ['X', 'O'],
    updatePlayers(list) {
      players = list;
      render();
    },
    updateState(next) {
      const prevTurn = state.turn;
      const isNewMove = (next.moveCount || 0) > lastMoveCount;
      lastMoveCount = next.moveCount || 0;
      animateIdx = isNewMove ? next.lastIdx : null;
      state = next;

      if (isNewMove) {
        const playedMark = next.lastIdx !== null ? next.board[next.lastIdx] : 'X';
        sfx.placeMark(playedMark);

        const me = players.find(p => p.id === net.userId);
        const mySymbol = me ? (me.index === 0 ? 'X' : 'O') : null;

        if (next.winner === 'EMPATE') {
          setTimeout(() => sfx.draw(), 180);
        } else if (next.winner) {
          setTimeout(() => {
            if (next.winner === mySymbol) sfx.win();
            else sfx.lose();
          }, 180);
        } else if (prevTurn !== next.turn && next.turn === mySymbol) {
          setTimeout(() => sfx.turn(), 200);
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