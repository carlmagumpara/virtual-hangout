import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { EVENTS, MAX_CHAT_LENGTH, NEARBY_RADIUS } from '../../../shared/constants.js';
import { OBJECTS_BY_ID } from '../../../shared/world.js';
import { validateUsername, validateChat, validateChannel } from '../../../shared/validation.js';
import { sanitizeAvatar } from '../../../shared/avatar.js';
import { socket } from '../net/socket.js';
import { useSocket } from '../hooks/useSocket.js';
import { useVoiceChat } from '../hooks/useVoiceChat.js';
import {
  loadProfile, rememberUsername, saveProfile, saveSettings, saveSocial,
  upsertCharacter, deleteCharacter, setActiveCharacter
} from '../utils/storage.js';
import { playTone } from '../utils/sound.js';

const GameContext = createContext(null);

function initialPlayer() {
  const profile = loadProfile();
  const active = profile.characters.find((item) => item.id === profile.activeCharacterId);
  return {
    username: profile.username || 'Guest',
    avatar: active ? active.avatar : sanitizeAvatar(null)
  };
}

export function GameProvider({ children }) {
  const first = useMemo(initialPlayer, []);
  const [username, setUsername] = useState(first.username);
  const [avatar, setAvatar] = useState(first.avatar);
  const [profileData, setProfileData] = useState(() => loadProfile());
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [roster, setRoster] = useState([]);
  const [chat, setChat] = useState([]);
  const [typing, setTyping] = useState([]);
  const [nearby, setNearby] = useState([]);
  const [voiceEnabledIds, setVoiceEnabledIds] = useState([]);
  const [objectStates, setObjectStates] = useState(new Map());
  const [interaction, setInteraction] = useState(null);
  const [notices, setNotices] = useState([]);
  const [settings, setSettings] = useState(() => loadProfile().settings);
  const [social, setSocial] = useState(() => loadProfile().social);
  const [chatTarget, setChatTarget] = useState(null);
  const [ui, setUi] = useState({
    chatOpen: true,
    helpOpen: false,
    settingsOpen: false,
    creatorOpen: false,
    emoteOpen: false,
    profileId: null
  });

  const { status, connect, disconnect } = useSocket();

  const localRef = useRef({
    id: null,
    x: 32 * 32 + 16,
    y: 28 * 32 + 16,
    dir: 'down',
    moving: false,
    sitting: false,
    seq: 0,
    pending: [],
    username: first.username,
    avatar: first.avatar,
    emote: null,
    emoteAt: 0
  });
  const playersRef = useRef(new Map());
  const objectsRef = useRef(new Map());
  const nearbyRef = useRef([]);
  const joystickRef = useRef({ dx: 0, dy: 0 });
  const cameraRef = useRef({ x: 0, y: 0 });
  const joinedRef = useRef(false);
  const noticeTimers = useRef(new Set());
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const sound = useCallback((kind) => {
    if (settingsRef.current.audio && settingsRef.current.sfx) playTone(kind);
  }, []);

  const addNotice = useCallback((message, kind = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setNotices((items) => [...items.slice(-3), { id, message, kind }]);
    const timer = setTimeout(() => {
      setNotices((items) => items.filter((item) => item.id !== id));
      noticeTimers.current.delete(timer);
    }, 4000);
    noticeTimers.current.add(timer);
  }, []);

  const voice = useVoiceChat({
    socket,
    nearbyIds: nearby,
    voiceEnabledIds,
    voiceVolume: settings.voiceVolume,
    pushToTalk: settings.pushToTalk,
    onError: (message) => addNotice(message, 'error')
  });

  const refreshProfile = useCallback(() => setProfileData(loadProfile()), []);

  const refreshRoster = useCallback(() => {
    const local = localRef.current;
    const list = [];
    if (local.id) {
      list.push({
        id: local.id, username: local.username, avatar: local.avatar,
        voiceEnabled: voice.micOn && !voice.deafened, isSelf: true,
        x: local.x, y: local.y, sitting: local.sitting
      });
    }
    for (const player of playersRef.current.values()) {
      list.push({
        id: player.id, username: player.username || 'Guest', avatar: player.avatar,
        voiceEnabled: Boolean(player.voiceEnabled), isSelf: false,
        x: player.x, y: player.y, sitting: Boolean(player.sitting)
      });
    }
    setRoster(list);
  }, [voice.micOn, voice.deafened]);

  useEffect(() => {
    const noticeTimerSet = noticeTimers.current;
    const onWelcome = ({ id, you, state }) => {
      const local = localRef.current;
      local.id = id;
      if (you) {
        local.x = you.x;
        local.y = you.y;
        local.username = you.username;
        local.avatar = you.avatar;
        local.sitting = Boolean(you.sitting);
      }
      local.pending = [];
      joinedRef.current = true;
      setJoined(true);
      setJoining(false);
      playersRef.current.clear();
      for (const player of state.players || []) {
        if (player.id === id) continue;
        playersRef.current.set(player.id, {
          ...player,
          buffer: [],
          renderX: player.x,
          renderY: player.y
        });
      }
      objectsRef.current.clear();
      for (const objectState of state.objects || []) objectsRef.current.set(objectState.id, objectState);
      setObjectStates(new Map(objectsRef.current));
      refreshRoster();
      addNotice('Welcome to the hangout!', 'success');
    };

    const onFullState = ({ players: allPlayers, objects }) => {
      if (!allPlayers) return;
      for (const player of allPlayers) {
        if (player.id === localRef.current.id) continue;
        playersRef.current.set(player.id, {
          ...player,
          buffer: [],
          renderX: player.x,
          renderY: player.y
        });
      }
      if (objects) {
        for (const objectState of objects) objectsRef.current.set(objectState.id, objectState);
        setObjectStates(new Map(objectsRef.current));
      }
      refreshRoster();
    };

    const onMoves = ({ players: updates }) => {
      const local = localRef.current;
      for (const update of updates) {
        if (update.id === local.id) {
          const ack = update.seq || 0;
          local.seq = Math.max(local.seq, ack);
          local.pending = local.pending.filter((input) => input.seq > ack);
          const error = Math.hypot(update.x - local.x, update.y - local.y);
          if (error > 32 || local.sitting !== update.sitting) {
            local.x = update.x;
            local.y = update.y;
            local.pending = [];
          } else if (error > 2) {
            local.x += (update.x - local.x) * 0.3;
            local.y += (update.y - local.y) * 0.3;
          }
          local.dir = update.dir || local.dir;
          local.moving = update.moving;
          local.sitting = Boolean(update.sitting);
          continue;
        }
        let player = playersRef.current.get(update.id);
        if (!player) {
          player = { ...update, buffer: [], renderX: update.x, renderY: update.y };
          playersRef.current.set(update.id, player);
        }
        player.x = update.x;
        player.y = update.y;
        player.dir = update.dir;
        player.moving = update.moving;
        player.sitting = Boolean(update.sitting);
        player.buffer.push({ x: update.x, y: update.y, t: performance.now() });
        if (player.buffer.length > 12) player.buffer.shift();
      }
    };

    const onJoin = ({ player }) => {
      playersRef.current.set(player.id, { ...player, buffer: [], renderX: player.x, renderY: player.y });
      refreshRoster();
      addNotice(`${player.username} joined`, 'info');
      sound('join');
    };

    const onLeave = ({ id }) => {
      const player = playersRef.current.get(id);
      playersRef.current.delete(id);
      setNearby((ids) => ids.filter((item) => item !== id));
      setVoiceEnabledIds((ids) => ids.filter((item) => item !== id));
      refreshRoster();
      if (player) addNotice(`${player.username} left`, 'info');
      sound('leave');
    };

    const onPlayerUpdate = ({ player }) => {
      if (player.id === localRef.current.id) {
        localRef.current.username = player.username;
        localRef.current.avatar = player.avatar;
        setAvatar(player.avatar);
      } else {
        const existing = playersRef.current.get(player.id);
        if (existing) playersRef.current.set(player.id, { ...existing, ...player });
      }
      refreshRoster();
    };

    const onPlayerState = (update) => {
      if (update.id === localRef.current.id) {
        localRef.current.x = update.x;
        localRef.current.y = update.y;
        localRef.current.sitting = Boolean(update.sitting);
        localRef.current.pending = [];
      } else {
        const player = playersRef.current.get(update.id);
        if (player) {
          player.x = update.x;
          player.y = update.y;
          player.renderX = update.x;
          player.renderY = update.y;
          player.sitting = Boolean(update.sitting);
          player.buffer = [];
        }
      }
      refreshRoster();
    };

    const onChat = (message) => {
      setChat((items) => [...items.slice(-119), message]);
      sound('chat');
    };

    const onTyping = (data) => {
      setTyping((items) => [...items.filter((item) => item.from !== data.from), { ...data, at: Date.now() }]);
    };

    const onEmote = ({ id, emote, at }) => {
      if (id === localRef.current.id) {
        localRef.current.emote = emote;
        localRef.current.emoteAt = at;
      } else {
        const player = playersRef.current.get(id);
        if (player) {
          player.emote = emote;
          player.emoteAt = at;
        }
      }
      sound('emote');
    };

    const onObjectState = (state) => {
      objectsRef.current.set(state.id, { ...(objectsRef.current.get(state.id) || {}), ...state });
      setObjectStates(new Map(objectsRef.current));
      if (state.action === 'interact' || state.occupant !== undefined) sound('interact');
    };

    const onProximity = ({ ids, voices }) => {
      nearbyRef.current = ids || [];
      setNearby(ids || []);
      setVoiceEnabledIds(voices || []);
    };

    const onVoicePresence = ({ id, enabled }) => {
      const player = playersRef.current.get(id);
      if (player) player.voiceEnabled = enabled;
    };

    const onError = ({ message }) => addNotice(message, 'error');
    const onConnect = () => {
      if (joinedRef.current) {
        socket.emit(EVENTS.JOIN, {
          username: localRef.current.username,
          avatar: localRef.current.avatar,
          blockedNames: loadProfile().social.blockedNames
        });
      }
    };
    const onDisconnect = () => addNotice('Connection lost — reconnecting…', 'error');

    const bindings = [
      [EVENTS.WELCOME, onWelcome], [EVENTS.STATE_FULL, onFullState],
      [EVENTS.PLAYERS_MOVE, onMoves], [EVENTS.PLAYER_JOIN, onJoin],
      [EVENTS.PLAYER_LEAVE, onLeave], [EVENTS.PLAYER_UPDATE, onPlayerUpdate],
      [EVENTS.PLAYER_STATE, onPlayerState], [EVENTS.CHAT_MESSAGE, onChat],
      [EVENTS.CHAT_TYPING, onTyping], [EVENTS.EMOTE, onEmote],
      [EVENTS.OBJECT_STATE, onObjectState], [EVENTS.PROXIMITY, onProximity],
      [EVENTS.VOICE_PRESENCE, onVoicePresence], [EVENTS.ERROR, onError],
      ['connect', onConnect], ['disconnect', onDisconnect]
    ];
    for (const [event, handler] of bindings) socket.on(event, handler);

    const rosterTimer = setInterval(refreshRoster, 1200);
    const typingTimer = setInterval(() => {
      setTyping((items) => items.filter((item) => Date.now() - item.at < 2500));
    }, 700);

    return () => {
      for (const [event, handler] of bindings) socket.off(event, handler);
      clearInterval(rosterTimer);
      clearInterval(typingTimer);
      for (const timer of noticeTimerSet) clearTimeout(timer);
      noticeTimerSet.clear();
    };
  }, [addNotice, refreshRoster, sound]);

  const join = useCallback(() => {
    const name = validateUsername(username) || 'Guest';
    setUsername(name);
    rememberUsername(name);
    saveProfile({ username: name });

    const payload = {
      username: name,
      avatar,
      blockedNames: loadProfile().social.blockedNames
    };
    setJoining(true);
    const emitJoin = () => socket.emit(EVENTS.JOIN, payload);
    if (socket.connected) emitJoin();
    else {
      socket.once('connect', emitJoin);
      connect();
    }
  }, [username, avatar, connect]);

  const leave = useCallback(() => {
    socket.emit(EVENTS.VOICE_TOGGLE, { enabled: false });
    disconnect();
    joinedRef.current = false;
    setJoined(false);
    setChat([]);
    setNearby([]);
    playersRef.current.clear();
    refreshRoster();
  }, [disconnect, refreshRoster]);

  const sendInput = useCallback((dx, dy, seq) => {
    if (socket.connected && joinedRef.current) socket.emit(EVENTS.INPUT, { dx, dy, seq });
  }, []);

  const sendChat = useCallback((text, channel = 'world', targetId = null) => {
    const clean = validateChat(text);
    if (!clean || clean.length > MAX_CHAT_LENGTH) return false;
    socket.emit(EVENTS.CHAT_SEND, { text: clean, channel: validateChannel(channel), targetId });
    socket.emit(EVENTS.CHAT_TYPING, {
      channel: validateChannel(channel), targetId, isTyping: false
    });
    return true;
  }, []);

  const sendTyping = useCallback((isTyping, channel = 'world', targetId = null) => {
    socket.emit(EVENTS.CHAT_TYPING, { channel, targetId, isTyping });
  }, []);

  const sendEmote = useCallback((emote) => {
    socket.emit(EVENTS.EMOTE, { emote });
  }, []);

  const interact = useCallback((objectId) => {
    if (!objectId) return;
    socket.emit(EVENTS.INTERACT, { objectId });
  }, []);

  const updatePlayer = useCallback((patch) => {
    const nextUsername = patch.username !== undefined ? validateUsername(patch.username) : localRef.current.username;
    const nextAvatar = patch.avatar !== undefined ? sanitizeAvatar(patch.avatar) : localRef.current.avatar;
    localRef.current.username = nextUsername;
    localRef.current.avatar = nextAvatar;
    if (patch.username !== undefined) setUsername(nextUsername);
    if (patch.avatar !== undefined) setAvatar(nextAvatar);
    socket.emit(EVENTS.PLAYER_UPDATE, { username: nextUsername, avatar: nextAvatar });
    refreshRoster();
  }, [refreshRoster]);

  const setSetting = useCallback((patch) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      saveSettings(patch);
      return next;
    });
  }, []);

  const setBlocked = useCallback((name, blocked) => {
    const lower = String(name).toLowerCase();
    setSocial((current) => {
      const blockedNames = blocked
        ? [...new Set([...current.blockedNames, lower])]
        : current.blockedNames.filter((item) => item !== lower);
      const mutedNames = blocked ? [...new Set([...current.mutedNames, lower])] : current.mutedNames;
      saveSocial({ blockedNames, mutedNames });
      return { blockedNames, mutedNames };
    });
    socket.emit(EVENTS.SOCIAL_BLOCK, { name: lower, blocked });
  }, []);

  const setMuted = useCallback((name, muted) => {
    setSocial((current) => {
      const lower = String(name).toLowerCase();
      const mutedNames = muted
        ? [...new Set([...current.mutedNames, lower])]
        : current.mutedNames.filter((item) => item !== lower);
      saveSocial({ mutedNames });
      return { ...current, mutedNames };
    });
  }, []);

  const saveCharacter = useCallback((character) => {
    const result = upsertCharacter(character);
    refreshProfile();
    if (result.limitReached) {
      addNotice('Character limit reached — delete one first', 'error');
      return false;
    }
    updatePlayer({ avatar: character.avatar, username });
    return true;
  }, [refreshProfile, updatePlayer, username, addNotice]);

  const selectCharacter = useCallback((id) => {
    setActiveCharacter(id);
    const data = loadProfile();
    const character = data.characters.find((item) => item.id === id);
    if (character) {
      setAvatar(character.avatar);
      if (joinedRef.current) updatePlayer({ avatar: character.avatar });
    }
    refreshProfile();
  }, [refreshProfile, updatePlayer]);

  const removeCharacter = useCallback((id) => {
    deleteCharacter(id);
    refreshProfile();
  }, [refreshProfile]);

  const resetLocalData = useCallback(() => {
    const fresh = loadProfile();
    setProfileData(fresh);
    setSettings(fresh.settings);
    setSocial(fresh.social);
    setUsername('');
    setAvatar(sanitizeAvatar(null));
    addNotice('Saved profile cleared', 'success');
  }, [addNotice]);

  const toggleUi = useCallback((key, value) => {
    setUi((current) => ({ ...current, [key]: value === undefined ? !current[key] : value }));
  }, []);

  const nearbyPlayers = useMemo(() => {
    const local = localRef.current;
    return roster.filter((player) => (
      player.isSelf ||
      nearby.includes(player.id) ||
      Math.hypot(player.x - local.x, player.y - local.y) <= NEARBY_RADIUS
    ));
  }, [roster, nearby]);

  const value = {
    socket, status, connect, disconnect,
    username, setUsername, avatar, setAvatar,
    profileData, joined, joining, join, leave,
    roster, nearbyPlayers, nearby, voiceEnabledIds,
    chat, typing, chatTarget, setChatTarget,
    objectStates, interaction, setInteraction,
    notices, addNotice, settings, setSetting, social, setBlocked, setMuted,
    ui, toggleUi,
    localRef, playersRef, objectsRef, joystickRef, nearbyRef, cameraRef,
    sendInput, sendChat, sendTyping, sendEmote, interact, updatePlayer,
    saveCharacter, selectCharacter, removeCharacter, resetLocalData,
    voice, OBJECTS_BY_ID, refreshRoster
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useGame() {
  const context = useContext(GameContext);
  if (!context) throw new Error('useGame must be used inside GameProvider');
  return context;
}
