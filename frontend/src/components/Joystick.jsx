import { useRef, useState } from 'react';
import { cn } from '../utils/tw.js';

export function Joystick({ onChange, className = '' }) {
  const baseRef = useRef(null);
  const maxRef = useRef(40);
  const activeRef = useRef(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const update = (event) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const max = rect.width / 2 - 16;
    maxRef.current = max;
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    if (length > max) {
      dx = (dx / length) * max;
      dy = (dy / length) * max;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / max, dy / max);
  };

  const end = () => {
    activeRef.current = false;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      className={cn(
        'panel relative h-28 w-28 touch-none rounded-full opacity-90 sm:h-32 sm:w-32',
        className
      )}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        activeRef.current = true;
        update(event);
      }}
      onPointerMove={(event) => {
        if (activeRef.current) update(event);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      aria-label="Movement joystick"
    >
      <div className="absolute inset-3 rounded-full border border-cozy-200 bg-cozy-50/70" />
      <div
        className="absolute left-1/2 top-1/2 h-11 w-11 rounded-full bg-cozy-500 shadow-lg"
        style={{
          transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`
        }}
      />
    </div>
  );
}
