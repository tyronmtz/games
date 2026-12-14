import { joinRoom } from 'https://esm.run/trystero';

const APP_ID = 'sala-de-mesa-navidad-2026-v3';
const DIRECTORY_ROOM = 'directorio-salas-publicas-2026';
const LOCAL_DIR_KEY = 'sala_navidad_public_dir_v3';

function readLocalDirectory() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_DIR_KEY) || '{}');
    const now = Date.now();
    const valid = {};
    for (const [code, entry] of Object.entries(raw)) {
      if (entry && now - entry.updatedAt < 14000) {
        valid[code] = entry;
      }
    }
    return valid;
  } catch {
    return {};
  }
}

function writeLocalRoomEntry(entry) {
  try {
    const current = readLocalDirectory();
    current[entry.code] = { ...entry, updatedAt: Date.now() };
    localStorage.setItem(LOCAL_DIR_KEY, JSON.stringify(current));
  } catch {}
}

function removeLocalRoomEntry(code) {
  try {
    const current = readLocalDirectory();
    delete current[code];
    localStorage.setItem(LOCAL_DIR_KEY, JSON.stringify(current));
  } catch {}
}

export function connectPublicDirectory(onUpdate) {
  const roomsMap = new Map(Object.entries(readLocalDirectory()));
  let dirRoom = null;
  let roomAdAct = null;
  let roomCloseAct = null;

  function emitRooms() {
    const now = Date.now();
    const list = [];
    for (const [code, info] of roomsMap.entries()) {
      if (now - info.updatedAt > 15000) {
        roomsMap.delete(code);
      } else {
        list.push(info);
      }
    }
    list.sort((a, b) => b.updatedAt - a.updatedAt);
    onUpdate(list);
  }

  try {
    dirRoom = joinRoom({ appId: APP_ID, identity: 'none' }, DIRECTORY_ROOM);
    dirRoom.onError(() => {});

    roomAdAct = dirRoom.makeAction('roomAd');
    roomCloseAct = dirRoom.makeAction('roomClose');

    roomAdAct.onMessage(data => {
      if (!data || !data.code) return;
      const entry = { ...data, updatedAt: Date.now() };
      roomsMap.set(data.code, entry);
      writeLocalRoomEntry(entry);
      emitRooms();
    });

    roomCloseAct.onMessage(data => {
      if (!data || !data.code) return;
      roomsMap.delete(data.code);
      removeLocalRoomEntry(data.code);
      emitRooms();
    });
  } catch (err) {
    console.warn('Directorio P2P en modo local:', err);
  }

  const onStorage = e => {
    if (e.key === LOCAL_DIR_KEY) {
      const local = readLocalDirectory();
      roomsMap.clear();
      for (const [k, v] of Object.entries(local)) roomsMap.set(k, v);
      emitRooms();
    }
  };
  window.addEventListener('storage', onStorage);

  const sweepTimer = setInterval(() => {
    const local = readLocalDirectory();
    for (const [k, v] of Object.entries(local)) {
      if (!roomsMap.has(k) || v.updatedAt > roomsMap.get(k).updatedAt) {
        roomsMap.set(k, v);
      }
    }
    emitRooms();
  }, 2500);

  emitRooms();

  return {
    announceRoom(info) {
      const payload = { ...info, updatedAt: Date.now() };
      roomsMap.set(info.code, payload);
      writeLocalRoomEntry(payload);
      if (roomAdAct) {
        roomAdAct.send(payload).catch(() => {});
      }
    },
    closeRoom(code) {
      roomsMap.delete(code);
      removeLocalRoomEntry(code);
      if (roomCloseAct) {
        roomCloseAct.send({ code }).catch(() => {});
      }
    },
    destroy() {
      clearInterval(sweepTimer);
      window.removeEventListener('storage', onStorage);
      if (dirRoom) {
        try {
          dirRoom.leave();
        } catch {}
      }
    }
  };
}

export async function connectUnifiedRoom({
  roomCode,
  playerName,
  avatarId,
  isMobile,
  isCreator,
  initialRoomConfig,
  onPlayers,
  onRoomState,
  onChat,
  onFull
}) {
  const room = joinRoom(
    { appId: APP_ID, identity: 'none', maxUsers: 6 },
    `sala-${roomCode}`
  );

  room.onError(err => {
    if (err && err.code === 'room-full' && Object.keys(room.getPeers()).length === 0) {
      try {
        room.leave();
      } catch {}
      onFull();
    }
  });

  const { userId: myId } = await room.getSelf();

  const profileAct = room.makeAction('profile');
  const roomSyncAct = room.makeAction('roomSync');
  const chatMsgAct = room.makeAction('chatMsg');
  const chatHistAct = room.makeAction('chatHist');
  const castVoteAct = room.makeAction('castVote');

  const joinedAt = Date.now();
  const peersMeta = new Map();
  let chatHistory = [];
  let hasWelcomed = false;

  peersMeta.set(myId, {
    id: myId,
    name: playerName,
    avatarId,
    isMobile: Boolean(isMobile),
    joinedAt
  });

  let roomState = isCreator
    ? {
        roomCode,
        roomType: initialRoomConfig.roomType || 'private',
        roomName: initialRoomConfig.roomName || `Sala de ${playerName}`,
        adminId: myId,
        phase: 'LOBBY',
        selectedGame: initialRoomConfig.selectedGame || 'stop',
        playerCount: initialRoomConfig.playerCount || 4,
        stopDurationSec: initialRoomConfig.stopDurationSec || 120,
        isPaused: false,
        activeVote: null,
        gameState: null,
        version: 1
      }
    : null;

  function getSortedPlayers() {
    const arr = Array.from(peersMeta.values());
    arr.sort((a, b) => {
      if (roomState && roomState.adminId) {
        if (a.id === roomState.adminId) return -1;
        if (b.id === roomState.adminId) return 1;
      }
      if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
      return a.id.localeCompare(b.id);
    });
    return arr.map((p, index) => ({
      ...p,
      index,
      isAdmin: roomState ? p.id === roomState.adminId : index === 0
    }));
  }

  function notifyPlayers() {
    const list = getSortedPlayers();
    onPlayers(list, myId);
  }

  function appendChat(msg) {
    if (chatHistory.some(m => m.id === msg.id)) return;
    chatHistory.push(msg);
    if (chatHistory.length > 60) chatHistory = chatHistory.slice(-60);
    onChat(chatHistory, msg);
  }

  function pushSystemChat(text) {
    const msg = {
      id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      system: true,
      text,
      ts: Date.now()
    };
    appendChat(msg);
    chatMsgAct.send(msg).catch(() => {});
  }

  function updateRoomState(updater) {
    if (!roomState) return;
    const next = typeof updater === 'function' ? updater(roomState) : updater;
    next.version = (roomState.version || 0) + 1;
    roomState = next;
    roomSyncAct.send(roomState).catch(() => {});
    notifyPlayers();
    onRoomState(roomState);
  }

  profileAct.onMessage((data, { userId: senderId }) => {
    if (!data || !senderId) return;
    const isNew = !peersMeta.has(senderId);
    peersMeta.set(senderId, {
      id: senderId,
      name: data.name || 'Invitado',
      avatarId: data.avatarId || 'snow',
      isMobile: Boolean(data.isMobile),
      joinedAt: data.joinedAt || Date.now()
    });

    if (roomState && peersMeta.size > 6 && senderId === myId) {
      try {
        room.leave();
      } catch {}
      onFull();
      return;
    }

    notifyPlayers();
    if (isNew && roomState && roomState.adminId === myId) {
      roomSyncAct.send(roomState, { target: senderId }).catch(() => {});
      chatHistAct.send(chatHistory, { target: senderId }).catch(() => {});
    }
  });

  roomSyncAct.onMessage(incoming => {
    if (!incoming) return;
    if (!roomState || (incoming.version || 0) >= (roomState.version || 0)) {
      roomState = incoming;
      notifyPlayers();
      onRoomState(roomState);
    }
  });

  chatMsgAct.onMessage(msg => {
    if (msg) appendChat(msg);
  });

  chatHistAct.onMessage(hist => {
    if (Array.isArray(hist)) {
      hist.forEach(m => appendChat(m));
    }
  });

  castVoteAct.onMessage(({ voteId, voterId, approve }) => {
    if (!roomState || !roomState.activeVote || roomState.activeVote.id !== voteId) return;
    updateRoomState(prev => {
      if (!prev.activeVote || prev.activeVote.id !== voteId) return prev;
      return {
        ...prev,
        activeVote: {
          ...prev.activeVote,
          votes: {
            ...prev.activeVote.votes,
            [voterId]: Boolean(approve)
          }
        }
      };
    });
  });

  room.onUserJoin(({ userId: joinedId }) => {
    profileAct
      .send(
        { name: playerName, avatarId, isMobile: Boolean(isMobile), joinedAt },
        { target: joinedId }
      )
      .catch(() => {});

    if (roomState && roomState.adminId === myId) {
      roomSyncAct.send(roomState, { target: joinedId }).catch(() => {});
      chatHistAct.send(chatHistory, { target: joinedId }).catch(() => {});
    }
  });

  room.onUserLeave(({ userId: leftId }) => {
    const leaving = peersMeta.get(leftId);
    peersMeta.delete(leftId);

    if (leaving && roomState && roomState.adminId === myId) {
      pushSystemChat(`${leaving.name} salió de la sala.`);
    }

    if (roomState && roomState.adminId === leftId) {
      const remaining = getSortedPlayers();
      if (remaining.length > 0 && remaining[0].id === myId) {
        updateRoomState(prev => ({
          ...prev,
          adminId: myId,
          activeVote: null
        }));
        pushSystemChat(`${playerName} es ahora el administrador de la sala.`);
      }
    }
    notifyPlayers();
  });

  profileAct
    .send({ name: playerName, avatarId, isMobile: Boolean(isMobile), joinedAt })
    .catch(() => {});
  notifyPlayers();

  if (isCreator && roomState) {
    onRoomState(roomState);
    if (!hasWelcomed) {
      hasWelcomed = true;
      appendChat({
        id: `welcome-${Date.now()}`,
        system: true,
        text: `Sala ${roomState.roomType === 'public' ? 'pública' : 'privada'} creada. Elige un juego para comenzar.`,
        ts: Date.now()
      });
    }
  }

  return {
    userId: myId,
    getPlayers: getSortedPlayers,
    getRoomState: () => roomState,
    setRoomState: updateRoomState,
    getState: () => (roomState ? roomState.gameState : null),
    setState: nextGameState => {
      updateRoomState(prev => ({
        ...prev,
        gameState: nextGameState
      }));
    },
    sendUserChat(text) {
      const clean = text.trim();
      if (!clean) return;
      const msg = {
        id: `c-${myId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        senderId: myId,
        senderName: playerName,
        avatarId,
        text: clean,
        system: false,
        ts: Date.now()
      };
      appendChat(msg);
      chatMsgAct.send(msg).catch(() => {});
    },
    pushSystemChat,
    castVote(voteId, approve) {
      if (!roomState || !roomState.activeVote || roomState.activeVote.id !== voteId) return;
      updateRoomState(prev => ({
        ...prev,
        activeVote: {
          ...prev.activeVote,
          votes: {
            ...prev.activeVote.votes,
            [myId]: Boolean(approve)
          }
        }
      }));
      castVoteAct
        .send({ voteId, voterId: myId, approve: Boolean(approve) })
        .catch(() => {});
    },
    leave() {
      try {
        room.leave();
      } catch {}
    }
  };
}