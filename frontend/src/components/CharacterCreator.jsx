import { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { AVATAR_PARTS, sanitizeAvatar } from '../../../shared/avatar.js';
import { cycleAvatarPart, drawAvatar } from '../game/avatarRenderer.js';
import { PlayerAvatar } from './PlayerAvatar.jsx';
import { makeCharacter } from '../utils/storage.js';
import { cn } from '../utils/tw.js';

const PART_TABS = [
  { key: 'hairStyle', label: 'Hair' },
  { key: 'hairColor', label: 'Hair color' },
  { key: 'skin', label: 'Skin' },
  { key: 'shirt', label: 'Shirt' },
  { key: 'pants', label: 'Pants' },
  { key: 'shoes', label: 'Shoes' },
  { key: 'eyes', label: 'Eyes' },
  { key: 'accessory', label: 'Extras' },
  { key: 'expression', label: 'Face' }
];

const DIRECTIONS = ['down', 'left', 'right', 'up'];

function isColorKey(key) {
  return ['skin', 'hairColor', 'shirt', 'pants', 'shoes'].includes(key);
}

export function CharacterCreator({ inline = false, onClose, onApply }) {
  const {
    avatar, setAvatar, username, setUsername, profileData,
    saveCharacter, selectCharacter, removeCharacter
  } = useGame();
  const activeCharacter = profileData.characters.find((item) => item.id === profileData.activeCharacterId);
  const [draft, setDraft] = useState(() => ({
    name: activeCharacter?.name || (username && username !== 'Guest' ? username : 'My Character'),
    avatar: sanitizeAvatar(avatar)
  }));
  const [tab, setTab] = useState('hairStyle');
  const [direction, setDirection] = useState('down');
  const [editingId, setEditingId] = useState(activeCharacter?.id || null);
  const canvasRef = useRef(null);

  const applyDraft = (next) => {
    setDraft(next);
    setAvatar(next.avatar);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const dpr = window.devicePixelRatio || 1;
    const width = inline ? 170 : 210;
    const height = inline ? 190 : 230;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let frame = 0;
    const loop = (time) => {
      ctx.clearRect(0, 0, width, height);
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, '#e7f6e6');
      gradient.addColorStop(1, '#cbe9d4');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(0, height - 26, width, 26);
      drawAvatar(ctx, draft.avatar, width / 2, height - 34, {
        direction,
        frame: Math.floor(time / 220) % 8,
        moving: false,
        scale: inline ? 6 : 7
      });
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [draft.avatar, direction, inline]);

  const cycleFromCanvas = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const footY = rect.height - 34;
    const relativeY = event.clientY - rect.top;
    let key = 'shirt';
    if (relativeY < footY - 72) key = 'hairStyle';
    else if (relativeY < footY - 38) key = 'shirt';
    else if (relativeY < footY - 8) key = 'pants';
    else key = 'shoes';
    applyDraft({ ...draft, avatar: cycleAvatarPart(draft.avatar, key) });
    setTab(key);
  };

  const persist = () => {
    const existing = profileData.characters.find((item) => item.id === editingId);
    const character = existing
      ? { ...existing, name: draft.name.trim() || 'My Character', avatar: draft.avatar }
      : makeCharacter(draft.name, draft.avatar);
    const ok = saveCharacter(character);
    if (ok) {
      setEditingId(character.id);
      if (draft.name.trim()) setUsername(draft.name.trim().slice(0, 18));
    }
    return ok;
  };

  const finish = () => {
    persist();
    if (onApply) onApply(draft);
    if (onClose) onClose();
  };

  const body = (
    <div className={cn('flex flex-col gap-4', inline ? '' : 'max-h-[88vh] overflow-y-auto scroll-thin pr-1')}>
      <button
        type="button"
        onClick={cycleFromCanvas}
        title="Click a body part to change it"
        className="self-center rounded-3xl p-1 shadow-inner"
      >
        <canvas
          ref={canvasRef}
          style={{ width: inline ? 170 : 210, height: inline ? 190 : 230 }}
          className="rounded-3xl"
        />
      </button>
      <p className="-mt-2 text-center text-[11px] text-cozy-600">Tap the character to change that part</p>

      <div className="flex justify-center gap-1">
        {DIRECTIONS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setDirection(item)}
            className={cn(
              'rounded-lg px-2 py-1 text-xs font-bold capitalize',
              direction === item ? 'bg-cozy-600 text-white' : 'bg-cozy-100 text-cozy-700'
            )}
          >
            {item}
          </button>
        ))}
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-bold text-cozy-700">Name</span>
        <input
          value={draft.name}
          maxLength={24}
          onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
          className="input"
        />
      </label>

      <div>
        <div className="hide-scrollbar mb-2 flex gap-1 overflow-x-auto">
          {PART_TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                'shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold',
                tab === item.key ? 'bg-cozy-600 text-white' : 'bg-cozy-100 text-cozy-700'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {AVATAR_PARTS[tab].map((value) => (
            <button
              key={value}
              type="button"
              title={value}
              onClick={() => applyDraft({
                ...draft,
                avatar: { ...draft.avatar, [tab]: value }
              })}
              className={cn(
                'flex h-9 items-center justify-center rounded-xl border-2 text-xs font-bold capitalize transition',
                draft.avatar[tab] === value
                  ? 'border-cozy-600 ring-2 ring-cozy-200'
                  : 'border-transparent hover:border-cozy-200'
              )}
              style={isColorKey(tab) ? { backgroundColor: value, minWidth: 36 } : { background: '#e6f4e8', color: '#25604f', padding: '0 10px' }}
            >
              {!isColorKey(tab) && value}
            </button>
          ))}
        </div>
      </div>

      {!inline && profileData.characters.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-bold text-cozy-700">Saved characters ({profileData.characters.length})</p>
          <div className="scroll-thin flex max-h-32 gap-2 overflow-x-auto pb-1">
            {profileData.characters.map((character) => (
              <div key={character.id} className="flex w-20 shrink-0 flex-col items-center rounded-xl bg-cozy-50 p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(character.id);
                    applyDraft({ name: character.name, avatar: character.avatar });
                    selectCharacter(character.id);
                  }}
                  className="flex flex-col items-center"
                >
                  <PlayerAvatar avatar={character.avatar} size={44} />
                  <span className="mt-1 w-full truncate text-center text-[10px] font-bold text-cozy-700">
                    {character.name}
                  </span>
                </button>
                <button
                  type="button"
                  className="mt-1 text-[10px] text-rose-600 hover:underline"
                  onClick={() => {
                    removeCharacter(character.id);
                    if (editingId === character.id) setEditingId(null);
                  }}
                >
                  delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-cozy-100 pt-3">
        <button type="button" className="btn btn-primary flex-1" onClick={finish}>
          {inline ? 'Use this character' : 'Save & use'}
        </button>
        {!inline && (
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => {
              setEditingId(null);
              applyDraft({ name: 'New Character', avatar: sanitizeAvatar(null) });
            }}
          >
            New
          </button>
        )}
        {onClose && (
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        )}
      </div>
    </div>
  );

  if (inline) return <div className="panel rounded-3xl p-4">{body}</div>;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-cozy-900/50 p-3"
      onClick={onClose}
    >
      <section
        className="panel w-full max-w-md rounded-3xl p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-black text-cozy-800">Character creator</h2>
          <button type="button" className="rounded-xl px-3 py-1 text-lg text-cozy-600 hover:bg-cozy-100" onClick={onClose}>
            ✕
          </button>
        </header>
        {body}
      </section>
    </div>
  );
}
