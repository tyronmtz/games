import { joinRoom, selfId } from 'https://esm.run/trystero';

const APP_ID = 'sala-de-mesa-navidad-2026-v2';
const DIRECTORY_ROOM = 'directorio-salas-publicas-2026';
const LOCAL_DIR_KEY = 'sala_navidad_public_dir_v2';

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
  const current = readLocalDirectory();
  current[entry.code] = { ...entry, updatedAt: Date.now() };
  localStorage.setItem(LOCAL_DIR_KEY, JSON.stringify(current));
}

function removeLocalRoomEntry(code) {
  const current = readLocalDirectory();
  delete current[code];
  localStorage.setItem(LOCAL_DIR_KEY, JSON.stringify(current));
}

export function connectPublicDirectory(onUpdate) {
  const dirRoom = joinRoom({ appId: APP_ID }, DIRECTORY_ROOM);
  const [sendRoomAd, getRoomAd] = dirRoom.makeAction('roomAd');
  const [sendRoomClose, getRoomClose] = dirRoom.makeAction('roomClose');

  const roomsMap = new Map(Object.entries(readLocalDirectory()));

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

  getRoomAd(data => {
    if (!data || !data.code) return;
    const entry = { ...data, updatedAt: Date.now() };
    roomsMap.set(data.code, entry);
    writeLocalRoomEntry(entry);
    emitRooms();
  });

  getRoomClose(data => {
    if (!data || !data.code) return;
    roomsMap.delete(data.code);
    removeLocalRoomEntry(data.code);
    emitRooms();
  });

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
      sendRoomAd(payload);
    },
    closeRoom(code) {
      roomsMap.delete(code);
      removeLocalRoomEntry(code);
      sendRoomClose({ code });
    },
    destroy() {
      clearInterval(sweepTimer);
      window.removeEventListener('storage', onStorage);
      dirRoom.leave();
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
  const room = joinRoom({ appId: APP_ID }, `sala-${roomCode}`);
  const [sendProfile, getProfile] = room.makeAction('profile');
  const [sendRoomSync, getRoomSync] = room.makeAction('roomSync');
  const [sendChatMsg, getChatMsg] = room.makeAction('chatMsg');
  const [sendChatHistory, getChatHistory] = room.makeAction('chatHist');
  const [sendCastVote, getCastVote] = room.makeAction('castVote');

  const joinedAt = Date.now();
  const peersMeta = new Map();
  let chatHistory = [];
  let hasWelcomed = false;

  peersMeta.set(selfId, {
    id: selfId,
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
        adminId: selfId,
        phase: 'LOBBY',
        selectedGame: initialRoomConfig.selectedGame || 'uno',
        playerCount: initialRoomConfig.playerCount || 4,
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
    onPlayers(list, selfId);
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
    sendChatMsg(msg);
  }

  function updateRoomState(updater) {
    if (!roomState) return;
    const next = typeof updater === 'function' ? updater(roomState) : updater;
    next.version = (roomState.version || 0) + 1;
    roomState = next;
    sendRoomSync(roomState);
    notifyPlayers();
    onRoomState(roomState);
  }

  getProfile((data, peerId) => {
    if (!data) return;
    const isNew = !peersMeta.has(peerId);
    peersMeta.set(peerId, {
      id: peerId,
      name: data.name || 'Invitado',
      avatarId: data.avatarId || 'snow',
      isMobile: Boolean(data.isMobile),
      joinedAt: data.joinedAt || Date.now()
    });

    if (roomState && peersMeta.size > 4 && peerId === selfId) {
      room.leave();
      onFull();
      return;
    }

    notifyPlayers();
    if (isNew && roomState && roomState.adminId === selfId) {
      sendRoomSync(roomState, peerId);
      sendChatHistory(chatHistory, peerId);
    }
  });

  getRoomSync(incoming => {
    if (!incoming) return;
    if (!roomState || (incoming.version || 0) >= (roomState.version || 0)) {
      roomState = incoming;
      notifyPlayers();
      onRoomState(roomState);
    }
  });

  getChatMsg(msg => {
    if (msg) appendChat(msg);
  });

  getChatHistory(hist => {
    if (Array.isArray(hist)) {
      hist.forEach(m => appendChat(m));
    }
  });

  getCastVote(({ voteId, voterId, approve }) => {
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

  room.onPeerJoin(peerId => {
    sendProfile(
      { name: playerName, avatarId, isMobile: Boolean(isMobile), joinedAt },
      peerId
    );
    if (roomState && roomState.adminId === selfId) {
      sendRoomSync(roomState, peerId);
      sendChatHistory(chatHistory, peerId);
    }
  });

  room.onPeerLeave(peerId => {
    const leaving = peersMeta.get(peerId);
    peersMeta.delete(peerId);

    if (leaving && roomState && roomState.adminId === selfId) {
      pushSystemChat(`${leaving.name} salió de la sala.`);
    }

    if (roomState && roomState.adminId === peerId) {
      const remaining = getSortedPlayers();
      if (remaining.length > 0 && remaining[0].id === selfId) {
        updateRoomState(prev => ({
          ...prev,
          adminId: selfId,
          activeVote: null
        }));
        pushSystemChat(`${playerName} es ahora el administrador de la sala.`);
      }
    }
    notifyPlayers();
  });

  sendProfile({ name: playerName, avatarId, isMobile: Boolean(isMobile), joinedAt });
  notifyPlayers();

  if (isCreator && roomState) {
    onRoomState(roomState);
    if (!hasWelcomed) {
      hasWelcomed = true;
      appendChat({
        id: `welcome-${Date.now()}`,
        system: true,
        text: `🎄 Sala ${roomState.roomType === 'public' ? 'pública' : 'privada'} creada. Elige un juego para comenzar.`,
        ts: Date.now()
      });
    }
  }

  return {
    userId: selfId,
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
        id: `c-${selfId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        senderId: selfId,
        senderName: playerName,
        avatarId,
        text: clean,
        system: false,
        ts: Date.now()
      };
      appendChat(msg);
      sendChatMsg(msg);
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
            [selfId]: Boolean(approve)
          }
        }
      }));
      sendCastVote({ voteId, voterId: selfId, approve: Boolean(approve) });
    },
    leave() {
      room.leave();
    }
  };
}