import { useGame } from '../context/GameContext.jsx';
import { EMOTES } from '../../../shared/constants.js';
import { cn } from '../utils/tw.js';

const ICONS = {
  wave: '👋', dance: '💃', laugh: '😂', clap: '👏',
  heart: '💚', cheer: '🎉', sleep: '😴', sit: '🪑'
};

const LABELS = {
  wave: 'Wave', dance: 'Dance', laugh: 'Laugh', clap: 'Clap',
  heart: 'Heart', cheer: 'Cheer', sleep: 'Sleep', sit: 'Sit'
};

export function EmotePicker({ compact = false }) {
  const { sendEmote, toggleUi } = useGame();

  const buttons = (
    <div className={cn('grid gap-2', compact ? 'grid-cols-4' : 'grid-cols-4 sm:grid-cols-8')}>
      {EMOTES.map((emote) => (
        <button
          key={emote}
          type="button"
          title={LABELS[emote]}
          className="btn btn-soft flex-col gap-1 px-2 py-2 text-lg"
          onClick={() => {
            sendEmote(emote);
            if (compact) toggleUi('emoteOpen', false);
          }}
        >
          <span>{ICONS[emote]}</span>
          <span className="text-[10px] font-bold">{LABELS[emote]}</span>
        </button>
      ))}
    </div>
  );

  if (compact) {
    return (
      <div className="fixed inset-x-3 bottom-20 z-30 mx-auto max-w-md">
        <div className="panel animate-pop rounded-2xl p-3">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-xs font-bold text-cozy-700">Pick an emote</span>
            <button
              type="button"
              className="px-2 text-sm text-cozy-600"
              onClick={() => toggleUi('emoteOpen', false)}
            >
              ✕
            </button>
          </div>
          {buttons}
        </div>
      </div>
    );
  }

  return buttons;
}
