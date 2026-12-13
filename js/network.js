import { joinRoom } from 'https://esm.run/trystero';

export async function connectRoom({
  appId,
  roomCode,
  playerName,
  maxUsers,
  initialState,
  onPlayers,
  onState,
  onFull
}) {
  const room = joinRoom({ appId, maxUsers }, roomCode);
  const { userId } = await room.getSelf();
  let currentState = structuredClone(initialState);

  room.onError(err => {
    if (err.code === 'room-full' && onFull) onFull();
  });

  const playersState = room.makeUserState('players', { name: '', joinedAt: 0 });
  const gameState = room.makeState('game', initialState);

  const getSortedPlayers = () =>
    Object.entries(playersState.getAll())
      .filter(([, data]) => data.joinedAt > 0)
      .sort((a, b) => a[1].joinedAt - b[1].joinedAt || a[0].localeCompare(b[0]))
      .map(([id, data], index) => ({ id, index, ...data }));

  playersState.set({ name: playerName || 'Invitado', joinedAt: Date.now() });

  playersState.onChange(() => onPlayers(getSortedPlayers(), userId));
  gameState.onChange(next => {
    currentState = next;
    onState(next);
  });

  onPlayers(getSortedPlayers(), userId);

  return {
    userId,
    getPlayers: getSortedPlayers,
    getState: () => currentState,
    setState: next => gameState.set(next)
  };
}