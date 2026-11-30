import { useState } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { PlayerAvatar } from './PlayerAvatar.jsx';
import { NEARBY_RADIUS } from '../../../shared/constants.js';
import { cn } from '../utils/tw.js';

export function PlayerList() {
  const {
    roster, localRef, social, setMuted, setBlocked, setChatTarget,
    toggleUi, ui, voice
  } = useGame();
  const [open, setOpen] = useState(false);

  const self = localRef.current;
  const selected = roster.find((player) => player.id === ui.profileId);
  const sorted = [...roster].sort((a, b) => Number(b.isSelf) - Number(a.isSelf));

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="panel rounded-full px-3 py-2 text-xs font-bold text-cozy-700 active:scale-95"
      >
        👥 {roster.length} online {open ? '▴' : '▾'}
      </button>

      {open && (
        <div className="panel scroll-thin max-h-[min(22rem,60vh)] w-60 overflow-y-auto rounded-2xl p-2">
          {sorted.map((player) => {
            const distance = Math.hypot(player.x - self.x, player.y - self.y);
            const isNear = distance <= NEARBY_RADIUS;
            const muted = social.mutedNames.includes(player.username.toLowerCase());
            return (
              <div key={player.id} className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-cozy-100">
                <PlayerAvatar avatar={player.avatar} size={34} speaking={voice.speakingIds.includes(player.id)} />
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => toggleUi('profileId', player.id === ui.profileId ? null : player.id)}
                >
                  <p className="truncate text-sm font-bold text-cozy-800">
                    {player.username} {player.isSelf ? '(you)' : ''}
                  </p>
                  <p className="text-[10px] text-cozy-600">
                    {player.isSelf ? 'Your character' : isNear ? 'Nearby' : `${Math.round(distance / 32)} tiles away`}
                    {player.voiceEnabled ? ' · 🎙️' : ''}
                  </p>
                </button>
                {!player.isSelf && (
                  <button
                    type="button"
                    title={muted ? 'Unmute' : 'Mute'}
                    className={cn('rounded-lg px-1.5 py-1 text-xs', muted ? 'bg-amber-200' : 'hover:bg-cozy-100')}
                    onClick={() => setMuted(player.username, !muted)}
                  >
                    {muted ? '🔇' : '🔊'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {selected && !selected.isSelf && (
        <div className="panel animate-pop w-60 rounded-2xl p-3 text-xs">
          <div className="mb-2 flex items-center gap-2">
            <PlayerAvatar avatar={selected.avatar} size={44} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-cozy-800">{selected.username}</p>
              <p className="text-cozy-600">Virtual hangout visitor</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className="btn btn-soft px-2 py-1 text-[11px]"
              onClick={() => {
                setChatTarget({ id: selected.id, name: selected.username });
                toggleUi('chatOpen', true);
              }}
            >
              Whisper
            </button>
            <button
              type="button"
              className="btn btn-soft px-2 py-1 text-[11px]"
              onClick={() => setMuted(selected.username, !social.mutedNames.includes(selected.username.toLowerCase()))}
            >
              {social.mutedNames.includes(selected.username.toLowerCase()) ? 'Unmute' : 'Mute'}
            </button>
            <button
              type="button"
              className="btn btn-soft px-2 py-1 text-[11px]"
              onClick={() => setBlocked(selected.username, !social.blockedNames.includes(selected.username.toLowerCase()))}
            >
              {social.blockedNames.includes(selected.username.toLowerCase()) ? 'Unblock' : 'Block'}
            </button>
          </div>
          <button
            type="button"
            className="mt-2 w-full text-center text-[10px] text-cozy-600 hover:underline"
            onClick={() => toggleUi('profileId', null)}
          >
            Close profile
          </button>
        </div>
      )}
    </div>
  );
}
