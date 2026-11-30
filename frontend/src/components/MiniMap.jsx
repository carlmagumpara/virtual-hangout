import { useEffect, useRef } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { WORLD, TILES } from '../../../shared/world.js';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../../../shared/constants.js';
import { cn } from '../utils/tw.js';

const COLORS = {
  [TILES.GRASS]: '#7cbd70',
  [TILES.FLOWER]: '#9bd08a',
  [TILES.PATH]: '#d9c8a3',
  [TILES.WATER]: '#4da9d6',
  [TILES.SAND]: '#eeddb0',
  [TILES.FLOOR]: '#c49c6c',
  [TILES.WALL]: '#5d4635',
  [TILES.BUILDING]: '#8a6948',
  [TILES.DOOR]: '#ffd166'
};

function makeBackground(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const sx = width / WORLD.cols;
  const sy = height / WORLD.rows;
  for (let y = 0; y < WORLD.rows; y++) {
    for (let x = 0; x < WORLD.cols; x++) {
      ctx.fillStyle = COLORS[WORLD.grid[y][x]] || '#7cbd70';
      ctx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
    }
  }
  return canvas;
}

export function MiniMap({ width = 176, height = 132, className = '' }) {
  const { localRef, playersRef, cameraRef, settings } = useGame();
  const canvasRef = useRef(null);
  const backgroundRef = useRef(null);

  useEffect(() => {
    if (!settings.showMinimap) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    backgroundRef.current = makeBackground(width, height);

    let frame = 0;
    let last = 0;
    const loop = (time) => {
      if (time - last > 90) {
        last = time;
        const sx = width / WORLD_WIDTH;
        const sy = height / WORLD_HEIGHT;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(backgroundRef.current, 0, 0, width, height);

        const camera = cameraRef.current;
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1;
        ctx.strokeRect(camera.x * sx, camera.y * sy, Math.max(4, (canvas.clientWidth || width) * sx), Math.max(4, (canvas.clientHeight || height) * sy));

        for (const player of playersRef.current.values()) {
          ctx.fillStyle = '#e2503f';
          ctx.beginPath();
          ctx.arc(player.x * sx, player.y * sy, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        const local = localRef.current;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(local.x * sx, local.y * sy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2f7d6e';
        ctx.beginPath();
        ctx.arc(local.x * sx, local.y * sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [cameraRef, height, localRef, playersRef, settings.showMinimap, width]);

  if (!settings.showMinimap) return null;

  return (
    <div className={cn('panel rounded-2xl p-1.5', className)}>
      <canvas
        ref={canvasRef}
        style={{ width, height }}
        className="rounded-xl"
        aria-label="World minimap"
      />
    </div>
  );
}
