# Virtual Hangout

A cozy, browser-based multiplayer 2D world. Create a character, explore a plaza / park / café / beach, chat with nearby or distant players, emote, sit on benches, enter buildings and talk by voice when someone is close enough.

Built with React + Vite + Tailwind CSS on the frontend, Express + Socket.IO on the backend, and a plain-JS `shared/` module so client and server use the exact same map and collision rules. No TypeScript, no database, no external runtime services.

## Project structure

```
shared/            constant definitions, tile map, collision, avatar catalog, validation
frontend/          React app, canvas renderer, UI, hooks, localStorage profile
backend/           Express + Socket.IO server, authoritative movement and chat validation
backend/api/socket-io.js  Vercel Function entrypoint for the backend service
vercel.json               Vercel Services + routing configuration (one deployment)
```

Frontend highlights:

- `src/game/renderer.js` — pre-rendered world layer, camera, interpolation, scene drawing
- `src/game/avatarRenderer.js` — the single avatar drawing function used by the world and the character creator
- `src/components/CharacterCreator.jsx` — canvas editor; tap a body part to cycle it
- `src/context/GameContext.jsx` — network wiring, refs for gameplay state, React state for UI
- `src/hooks/useVoiceChat.js` — WebRTC peer management and speaking detection
- `src/utils/storage.js` — versioned localStorage profile (username, all characters, settings, social prefs)

## Local development

Requires Node.js 22+.

```bash
npm install
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
npm run dev          # frontend :5173, backend :3001
```

Open http://localhost:5173 in two browser windows and enter different names. Open two windows side by side to watch movement interpolate.

Other commands:

```bash
npm run build        # production frontend bundle in frontend/dist
npm run lint         # ESLint both packages
npm test             # collision / validation unit tests
npm start            # standalone backend on PORT (default 3001)
```

Open two windows side by side to watch movement interpolate, chat and see avatars update live.

## Controls

| Input | Action |
| --- | --- |
| WASD / Arrow keys | Walk |
| Virtual joystick (touch device) | Walk |
| E / tap the prompt | Interact with the highlighted object |
| Enter | Send chat |
| 🎨 | Character creator |
| 😊 | Emote picker |
| 🎤 | Toggle proximity voice chat |
| ❓ | Help overlay |
| ⚙️ | Settings (display, audio, push-to-talk, clear saved data) |

Everything you create — username history, every character, the active character, settings and mute/block lists — is stored in `localStorage` under `virtual-hangout:v1`. The server assigns a fresh temporary ID on each join; the client never sends or stores its own authority.

## Socket.IO events

| Direction | Event | Purpose |
| --- | --- | --- |
| C→S | `join` | Username, avatar, blocked names |
| S→C | `welcome` / `state:full` | Assigned ID and initial world state |
| C→S | `input` | Normalized direction vector + sequence number (20 Hz) |
| S→C | `players:move` | Authoritative positions/directions (20 Hz) |
| S→C | `player:join` / `player:leave` / `player:update` / `player:state` | Presence and profile changes |
| C→S | `chat:send` / `chat:typing` | World, nearby or private chat; typing state |
| S→C | `chat:message` / `chat:typing` | Delivered chat and typing indicators |
| C→S | `emote` / `interact` | Animated emotes and object interactions |
| S→C | `object:state` | Bench/chair occupancy and object reactions |
| S→C | `proximity` | Nearby player IDs and nearby voice participants |
| C→S | `voice:toggle` / `voice:offer` / `voice:answer` / `voice:ice` / `voice:end` | WebRTC signaling |
| S→C | `voice:presence` / `voice:signal` | Voice availability and relayed signaling |
| C→S | `social:block` | Server-side chat suppression for a blocked name |
| S→C | `error` | Validation/rate-limit feedback |

The server owns every player position and validates all incoming events (types, limits, rates, distances, target identity). Clients send intent only — never coordinates. Remote players are interpolated between snapshots; local movement is predicted and reconciled.

## Voice chat

Voice uses browser-native WebRTC (`getUserMedia` + `RTCPeerConnection`). The server relays signaling only between players inside `VOICE_RADIUS` and rejects anything else. A public STUN server is configured by default; adjust `VITE_STUN_SERVERS` for your own. For production-grade NAT traversal, add a TURN provider and mint short-lived credentials on the server (never ship TURN secrets to the client). Browsers require a user gesture and HTTPS (or localhost) for microphone access.

## Deployment

### Vercel (one project, one deployment)

`vercel.json` declares two Vercel Services that ship together in a single deployment: the Vite frontend (`frontend/`) and the Node/Socket.IO backend (`backend/`, via `backend/api/socket-io.js`). Top-level rewrites send `/api/(.*)` to the backend and everything else to the frontend. This is Vercel Services (beta on all plans).

The client uses `transports: ['websocket']` with the path `/api/socket-io/socket.io` in production. The backend sets `SOCKET_IO_PATH` to that same value via a project environment variable so Socket.IO matches the routed path. No CORS configuration is needed — the app and socket share an origin.

Deploy from the repository root:

```bash
vercel deploy --prod --yes
```

If deployment protection is enabled, use `vercel curl <url>` for HTTP checks and attach a Vercel OIDC token as `x-vercel-trusted-oidc-idp-token` for browser automation.

> **In-memory state caveat:** Vercel Functions pin a WebSocket to an instance for its lifetime but give no instance affinity across connections. A reconnect or new deployment may place players on different instances, so each would only see the players on its own instance. That is acceptable for demos and small groups. For a consistent single world, either (a) deploy the backend to a persistent Node host and point the Vercel frontend at it via `VITE_SOCKET_URL`, or (b) add `@socketio/redis-adapter` with a Marketplace Redis store. Connections also close at the function's `maxDuration` (300s); clients automatically reconnect and reload the full world state.

### GitHub Pages + separate Node host

Set `VITE_SOCKET_URL` to your backend URL at build time, deploy `frontend/dist` to Pages (the build uses relative asset paths via `base: './'`), and run `npm start` in `backend/` on a host with persistent WebSocket support (Render, Fly.io, Railway, etc.). Set `CLIENT_ORIGIN` on the backend to your Pages origin. GitHub Pages cannot host the multiplayer server itself.

## Notes

- Static world tiles are drawn once to an offscreen canvas; only players and interactive objects redraw each `requestAnimationFrame`.
- React does not re-render during movement — gameplay reads refs, and only chat/roster/presence updates touch React state.
- All animation frames, socket listeners and media streams are cleaned up on unmount.
