import { useEffect, useRef } from 'react';

const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

export function useKeyboard(enabled) {
  const keysRef = useRef(new Set());
  const actionsRef = useRef(new Set());

  useEffect(() => {
    if (!enabled) {
      keysRef.current.clear();
      actionsRef.current.clear();
      return undefined;
    }

    const onDown = (event) => {
      if (TYPING_TAGS.has(event.target?.tagName) || event.target?.isContentEditable) return;
      const key = event.key.toLowerCase();
      keysRef.current.add(key);
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
      if (key === 'e') actionsRef.current.add('interact');
      if (key === 'escape') actionsRef.current.add('escape');
      if (key === 'm') actionsRef.current.add('mute');
    };

    const onUp = (event) => {
      keysRef.current.delete(event.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
      actionsRef.current.clear();
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
      onBlur();
    };
  }, [enabled]);

  const consume = (action) => {
    if (!actionsRef.current.has(action)) return false;
    actionsRef.current.delete(action);
    return true;
  };

  return { keysRef, consume };
}
