import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { EVENTS, SERVER_TICK_MS, MOVE_SPEED, PLAYER_RADIUS, NEARBY_RADIUS, VOICE_RADIUS } from '../../shared/constants.js';
import { WORLD, OBJECTS_BY_ID, spawnPoints } from '../../shared/world.js';
import { moveWithCollision, distance } from '../../shared/collision.js';
import {
  validateUsername, validateChat, validateChannel, validateEmote,
  validateAvatar, validateVector, validateId, RateLimiter
} from '../../shared/validation.js';

function origins() {
  const value = process.env.CLIENT_ORIGIN ||
    'http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5176,http://localhost:4173';
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function directionFrom(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

function round(value) {
  return Math.round(value * 10) / 10;
}

function publicPlayer(player) {
  return {
    id: player.id,
    username: player.username,
    avatar: player.avatar,
    x: round(player.x),
    y: round(player.y),
    dir: player.dir,
    moving: player.moving,
    sitting: player.sitting,
    voiceEnabled: player.voiceEnabled,
    emote: player.emote || null,
    emoteAt: player.emoteAt || 0
  };
}

export function createGameServer() {
  const app = express();
  const allowedOrigins = origins();
  app.use(cors({ origin: allowedOrigins }));
  app.get('/health', (_req, res) => res.json({ ok: true, players: players.size }));

  const server = http.createServer(app);
  const io = new Server(server, {
    path: process.env.SOCKET_IO_PATH || '/socket.io',
    cors: { origin: allowedOrigins, methods: ['GET', 'POST'] },
    maxHttpBufferSize: 1e5
  });

  const players = new Map();
  const objectStates = new Map();
  const rateLimiter = new RateLimiter();
  let tickCount = 0;
  let lastProximity = 0;

  for (const object of WORLD.objects) {
    objectStates.set(object.id, { id: object.id, occupant: null });
  }

  function nearbyOf(player, radius = NEARBY_RADIUS) {
    const ids = [];
    for (const other of players.values()) {
      if (other.id === player.id) continue;
      if (distance(player, other) <= radius) ids.push(other.id);
    }
    return ids;
  }

  function fail(socket, message) {
    socket.emit(EVENTS.ERROR, { message });
  }

  function fullState() {
    return {
      players: [...players.values()].map(publicPlayer),
      objects: [...objectStates.values()]
    };
  }

  function sendToChannel(player, channel, event, payload, targetId = null) {
    if (channel === 'world') {
      io.to('world').emit(event, payload);
      return;
    }
    if (channel === 'nearby') {
      for (const id of nearbyOf(player)) io.to(id).emit(event, payload);
      io.to(player.id).emit(event, payload);
      return;
    }
    if (channel === 'private' && targetId) {
      io.to(targetId).emit(event, payload);
      io.to(player.id).emit(event, payload);
    }
  }

  function isBlockedBetween(sender, recipient) {
    return Boolean(
      recipient.blockedNames.has(sender.username.toLowerCase()) ||
      sender.blockedNames.has(recipient.username.toLowerCase())
    );
  }

  io.on('connection', (socket) => {
    let player = null;

    socket.on(EVENTS.JOIN, (payload = {}) => {
      if (player) return;
      if (!rateLimiter.allow(`join:${socket.id}`, 5, 10000)) return fail(socket, 'Too many join attempts');

      const spawn = spawnPoints()[Math.floor(Math.random() * spawnPoints().length)];
      player = {
        id: socket.id,
        username: validateUsername(payload.username),
        avatar: validateAvatar(payload.avatar),
        x: spawn.x,
        y: spawn.y,
        dir: 'down',
        moving: false,
        sitting: false,
        input: { dx: 0, dy: 0 },
        seq: 0,
        voiceEnabled: false,
        emote: null,
        emoteAt: 0,
        blockedNames: new Set(
          Array.isArray(payload.blockedNames)
            ? payload.blockedNames.filter((name) => typeof name === 'string').slice(0, 40).map((name) => name.toLowerCase())
            : []
        ),
        joinedAt: Date.now()
      };
      players.set(socket.id, player);
      socket.join('world');

      const state = fullState();
      socket.emit(EVENTS.WELCOME, { id: socket.id, you: publicPlayer(player), state });
      socket.broadcast.to('world').emit(EVENTS.PLAYER_JOIN, { player: publicPlayer(player) });
    });

    socket.on(EVENTS.INPUT, (payload = {}) => {
      if (!player) return;
      if (!rateLimiter.allow(`input:${socket.id}`, 40, 1000)) return;
      const vector = validateVector(payload.dx, payload.dy);
      player.input = vector;
      player.seq = Number.isInteger(payload.seq) ? payload.seq : player.seq + 1;
    });

    socket.on(EVENTS.PLAYER_UPDATE, (payload = {}) => {
      if (!player) return;
      if (!rateLimiter.allow(`update:${socket.id}`, 5, 1000)) return;
      if (payload.username !== undefined) player.username = validateUsername(payload.username);
      if (payload.avatar !== undefined) player.avatar = validateAvatar(payload.avatar);
      io.to('world').emit(EVENTS.PLAYER_UPDATE, { player: publicPlayer(player) });
    });

    socket.on(EVENTS.CHAT_SEND, (payload = {}) => {
      if (!player) return;
      if (!rateLimiter.allow(`chat:${socket.id}`, 3, 1000)) return fail(socket, 'You are chatting too fast');
      const text = validateChat(payload.text);
      if (!text) return;
      const channel = validateChannel(payload.channel);
      const targetId = channel === 'private' ? validateId(payload.targetId) : null;
      if (channel === 'private' && (!targetId || !players.has(targetId))) return fail(socket, 'Player not found');

      const message = {
        id: `${socket.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        from: player.id,
        name: player.username,
        avatar: player.avatar,
        channel,
        text,
        ts: Date.now()
      };

      const recipients = channel === 'private'
        ? [targetId, player.id]
        : channel === 'nearby'
          ? [...nearbyOf(player), player.id]
          : [...players.keys()];

      for (const id of new Set(recipients)) {
        const recipient = players.get(id);
        if (!recipient || isBlockedBetween(player, recipient)) continue;
        io.to(id).emit(EVENTS.CHAT_MESSAGE, message);
      }
    });

    socket.on(EVENTS.CHAT_TYPING, (payload = {}) => {
      if (!player) return;
      if (!rateLimiter.allow(`typing:${socket.id}`, 8, 1000)) return;
      const channel = validateChannel(payload.channel);
      const typing = { from: player.id, name: player.username, channel, isTyping: Boolean(payload.isTyping) };
      sendToChannel(player, channel, EVENTS.CHAT_TYPING, typing, validateId(payload.targetId));
    });

    socket.on(EVENTS.EMOTE, (payload = {}) => {
      if (!player) return;
      if (!rateLimiter.allow(`emote:${socket.id}`, 2, 1000)) return;
      const emote = validateEmote(payload.emote);
      if (!emote) return;
      player.emote = emote;
      player.emoteAt = Date.now();
      io.to('world').emit(EVENTS.EMOTE, { id: player.id, emote, at: player.emoteAt });
    });

    socket.on(EVENTS.INTERACT, (payload = {}) => {
      if (!player) return;
      if (!rateLimiter.allow(`interact:${socket.id}`, 6, 1000)) return;
      const object = OBJECTS_BY_ID.get(validateId(payload.objectId));
      if (!object) return;
      if (distance(player, object) > object.radius + PLAYER_RADIUS) return fail(socket, 'Move closer to interact');

      const state = objectStates.get(object.id);
      if (object.type === 'bench' || object.type === 'chair') {
        if (state.occupant === player.id) {
          state.occupant = null;
          player.sitting = false;
          player.y = Math.min(WORLD.height - PLAYER_RADIUS, object.y + 26);
        } else if (!state.occupant) {
          state.occupant = player.id;
          player.sitting = true;
          player.x = object.x;
          player.y = object.y + 8;
          player.input = { dx: 0, dy: 0 };
        } else {
          return fail(socket, 'Someone is already sitting here');
        }
        io.to('world').emit(EVENTS.OBJECT_STATE, {
          id: object.id,
          occupant: state.occupant,
          occupantName: state.occupant ? players.get(state.occupant)?.username || '' : ''
        });
        io.to('world').emit(EVENTS.PLAYER_STATE, {
          id: player.id, sitting: player.sitting, x: round(player.x), y: round(player.y)
        });
        return;
      }

      if (object.type === 'door') {
        const goingInside = player.y >= object.y;
        const target = goingInside ? object.enter : object.exit;
        if (target) {
          player.x = target.x;
          player.y = target.y;
          player.input = { dx: 0, dy: 0 };
          io.to('world').emit(EVENTS.PLAYER_STATE, {
            id: player.id, sitting: false, x: round(player.x), y: round(player.y), teleport: true
          });
        }
        return;
      }

      io.to('world').emit(EVENTS.OBJECT_STATE, { id: object.id, action: 'interact', by: player.id });
    });

    socket.on(EVENTS.SOCIAL_BLOCK, (payload = {}) => {
      if (!player) return;
      if (!rateLimiter.allow(`social:${socket.id}`, 10, 1000)) return;
      const name = typeof payload.name === 'string' ? payload.name.toLowerCase().slice(0, MAX_NAME_LEN) : '';
      if (!name) return;
      if (payload.blocked) player.blockedNames.add(name);
      else player.blockedNames.delete(name);
    });

    socket.on(EVENTS.VOICE_TOGGLE, (payload = {}) => {
      if (!player) return;
      if (!rateLimiter.allow(`voice-toggle:${socket.id}`, 4, 1000)) return;
      player.voiceEnabled = Boolean(payload.enabled);
      io.to('world').emit(EVENTS.VOICE_PRESENCE, { id: player.id, enabled: player.voiceEnabled });
    });

    function relayVoice(type, payload = {}) {
      if (!player) return;
      if (!rateLimiter.allow(`voice-signal:${socket.id}`, 20, 1000)) return;
      const targetId = validateId(payload.targetId);
      const target = players.get(targetId);
      if (!target || target.id === player.id) return;
      if (!player.voiceEnabled || !target.voiceEnabled) return;
      if (distance(player, target) > VOICE_RADIUS) return;
      io.to(targetId).emit(EVENTS.VOICE_SIGNAL, {
        fromId: player.id,
        type,
        payload: payload.payload ?? payload.sdp ?? payload.candidate ?? null
      });
    }

    socket.on(EVENTS.VOICE_OFFER, (payload) => relayVoice('offer', payload));
    socket.on(EVENTS.VOICE_ANSWER, (payload) => relayVoice('answer', payload));
    socket.on(EVENTS.VOICE_ICE, (payload) => relayVoice('ice', payload));
    socket.on(EVENTS.VOICE_END, (payload) => relayVoice('end', payload));

    socket.on('disconnect', () => {
      if (!player) return;
      for (const state of objectStates.values()) {
        if (state.occupant === player.id) {
          state.occupant = null;
          io.to('world').emit(EVENTS.OBJECT_STATE, { id: state.id, occupant: null, occupantName: '' });
        }
      }
      players.delete(socket.id);
      rateLimiter.remove(`chat:${socket.id}`);
      socket.broadcast.to('world').emit(EVENTS.PLAYER_LEAVE, { id: player.id });
      socket.broadcast.to('world').emit(EVENTS.VOICE_PRESENCE, { id: player.id, enabled: false });
      player = null;
    });
  });

  const timer = setInterval(() => {
    const dt = SERVER_TICK_MS / 1000;
    const snapshot = [];
    for (const player of players.values()) {
      if (!player.sitting && (player.input.dx || player.input.dy)) {
        const result = moveWithCollision(
          player.x, player.y,
          player.input.dx * MOVE_SPEED * dt, player.input.dy * MOVE_SPEED * dt,
          PLAYER_RADIUS, WORLD
        );
        player.x = result.x;
        player.y = result.y;
        player.moving = !(result.blockedX && result.blockedY);
        player.dir = directionFrom(player.input.dx, player.input.dy);
      } else {
        player.moving = false;
      }
      snapshot.push({
        id: player.id,
        x: round(player.x),
        y: round(player.y),
        dir: player.dir,
        moving: player.moving,
        sitting: player.sitting,
        seq: player.seq
      });
    }
    tickCount += 1;
    if (players.size) io.to('world').emit(EVENTS.PLAYERS_MOVE, { tick: tickCount, players: snapshot });

    const now = Date.now();
    if (now - lastProximity >= 500) {
      lastProximity = now;
      for (const player of players.values()) {
        socketEmitProximity(player);
      }
    }
  }, SERVER_TICK_MS);

  function socketEmitProximity(player) {
    const ids = nearbyOf(player);
    io.to(player.id).emit(EVENTS.PROXIMITY, {
      ids,
      voices: ids.filter((id) => players.get(id)?.voiceEnabled)
    });
  }

  function dispose() {
    clearInterval(timer);
    rateLimiter.dispose();
    players.clear();
    io.close();
  }

  return { app, server, io, dispose, players, objectStates };
}

const MAX_NAME_LEN = 32;
