import { useEffect, useRef } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { useKeyboard } from '../hooks/useKeyboard.js';
import { WORLD } from '../../../shared/world.js';
import { MOVE_SPEED, PLAYER_RADIUS, INPUT_HZ } from '../../../shared/constants.js';
import { moveWithCollision } from '../../../shared/collision.js';
import { createStaticLayer, createCamera, updateCamera, renderScene } from '../game/renderer.js';

function objectLabel(object, state, local) {
  if (object.type === 'bench' || object.type === 'chair') {
    if (state?.occupant === local.id) return 'Stand up';
    if (state?.occupant) return `${state.occupantName || 'Someone'} is sitting here`;
    return object.type === 'bench' ? 'Sit on bench' : 'Sit on chair';
  }
  if (object.type === 'door') {
    return local.y >= object.y ? `Enter ${object.label}` : `Leave ${object.label}`;
  }
  if (object.type === 'sign') return `Read: ${object.label}`;
  if (object.type === 'fountain') return 'Make a wish';
  if (object.type === 'table') return 'Admire the table';
  return null;
}

export function GameCanvas() {
  const {
    localRef, playersRef, objectsRef, joystickRef, cameraRef,
    sendInput, interact, setInteraction, chat, settings, voice, toggleUi
  } = useGame();
  const { keysRef, consume } = useKeyboard(true);
  const canvasRef = useRef(null);
  const bubblesRef = useRef(new Map());
  const inputRef = useRef({ seq: 0, lastEmit: 0, dx: 0, dy: 0, interactionId: null });
  const cameraInstance = useRef(createCamera());
  const liveRef = useRef({});
  liveRef.current = { consume, interact, sendInput, setInteraction, toggleUi, settings, voice };

  useEffect(() => {
    const messages = new Map();
    for (const message of chat) {
      if (message.channel === 'private') continue;
      messages.set(message.from, { text: message.text, at: performance.now() });
    }
    bubblesRef.current = messages;
  }, [chat]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const layer = createStaticLayer();
    const size = { width: 0, height: 0, scale: 1 };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const scale = Math.min(2, window.devicePixelRatio || 1);
      size.width = rect.width;
      size.height = rect.height;
      size.scale = scale;
      canvas.width = Math.max(1, Math.round(rect.width * scale));
      canvas.height = Math.max(1, Math.round(rect.height * scale));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };

    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    resize();

    let frame = 0;
    let previous = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - previous) / 1000));
      previous = now;
      const local = localRef.current;
      const keys = keysRef.current;

      const live = liveRef.current;
      if (live.consume('interact') && inputRef.current.interactionId) {
        live.interact(inputRef.current.interactionId);
      }
      if (live.consume('escape')) live.toggleUi('helpOpen', false);
      if (live.consume('mute')) live.voice.toggleMic();

      let dx = 0;
      let dy = 0;
      if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
      if (keys.has('d') || keys.has('arrowright')) dx += 1;
      if (keys.has('w') || keys.has('arrowup')) dy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) dy += 1;
      const joystick = joystickRef.current;
      dx += joystick.dx;
      dy += joystick.dy;
      const length = Math.hypot(dx, dy);
      if (length > 1) {
        dx /= length;
        dy /= length;
      }
      inputRef.current.dx = dx;
      inputRef.current.dy = dy;

      if (!local.sitting && (dx || dy)) {
        const moved = moveWithCollision(
          local.x, local.y, dx * MOVE_SPEED * dt, dy * MOVE_SPEED * dt,
          PLAYER_RADIUS, WORLD
        );
        local.x = moved.x;
        local.y = moved.y;
        local.moving = !(moved.blockedX && moved.blockedY);
        if (Math.abs(dx) > Math.abs(dy)) local.dir = dx > 0 ? 'right' : 'left';
        else local.dir = dy > 0 ? 'down' : 'up';
      } else if (!local.sitting) {
        local.moving = false;
      }

      if (now - inputRef.current.lastEmit >= 1000 / INPUT_HZ) {
        inputRef.current.lastEmit = now;
        const seq = ++inputRef.current.seq;
        live.sendInput(dx, dy, seq);
        if (dx || dy) local.pending.push({ seq, x: local.x, y: local.y });
        if (local.pending.length > 40) local.pending.splice(0, local.pending.length - 40);
      }

      let nearest = null;
      let best = Infinity;
      for (const object of WORLD.objects) {
        if (object.type === 'tree' || object.type === 'palm') continue;
        const distance = Math.hypot(local.x - object.x, local.y - object.y);
        if (distance <= object.radius + PLAYER_RADIUS && distance < best) {
          best = distance;
          nearest = object;
        }
      }
      const nearestId = nearest ? nearest.id : null;
      if (nearestId !== inputRef.current.interactionId) {
        inputRef.current.interactionId = nearestId;
        const label = nearest ? objectLabel(nearest, objectsRef.current.get(nearest.id), local) : null;
        live.setInteraction(label ? { id: nearest.id, label } : null);
      }

      cameraInstance.current = cameraRef.current;
      updateCamera(
        cameraRef.current, local, size.width, size.height, dt,
        live.settings.reducedMotion
      );

      const entities = [];
      for (const player of playersRef.current.values()) entities.push(player);
      if (local.id) {
        entities.push({
          id: local.id,
          username: local.username,
          avatar: local.avatar,
          x: local.x,
          y: local.y,
          renderX: local.x,
          renderY: local.y,
          dir: local.dir,
          moving: local.moving,
          sitting: local.sitting,
          emote: local.emote,
          emoteAt: local.emoteAt,
          isSelf: true
        });
      }

      const ctx = canvas.getContext('2d');
      renderScene(ctx, {
        layer,
        camera: cameraRef.current,
        width: size.width,
        height: size.height,
        scale: size.scale,
        local,
        players: entities,
        objectStates: objectsRef.current,
        bubbles: bubblesRef.current,
        speakingIds: live.voice.speakingIds,
        interactionId: nearestId,
        showNames: live.settings.showNames,
        now
      });

      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [cameraRef, joystickRef, keysRef, localRef, objectsRef, playersRef, sendInput, setInteraction]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full touch-none"
      onPointerDown={(event) => {
        if (event.pointerType === 'touch') return;
        if (inputRef.current.interactionId) interact(inputRef.current.interactionId);
      }}
      aria-label="Virtual world"
    />
  );
}
