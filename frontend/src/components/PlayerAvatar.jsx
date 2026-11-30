import { useEffect, useRef } from 'react';
import { drawAvatar } from '../game/avatarRenderer.js';
import { cn } from '../utils/tw.js';

export function PlayerAvatar({ avatar, size = 42, speaking = false, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !avatar) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawAvatar(ctx, avatar, size / 2, size - 3, {
      scale: Math.max(1, size / 30),
      direction: 'down',
      speaking
    });
  }, [avatar, size, speaking]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={cn('rounded-xl', className)}
      aria-label="Character preview"
    />
  );
}
