import { useGame } from '../context/GameContext.jsx';

export function InteractionPrompt() {
  const { interaction, interact } = useGame();
  if (!interaction) return null;

  return (
    <div className="pointer-events-none absolute bottom-24 left-1/2 z-20 -translate-x-1/2 sm:bottom-8">
      <button
        type="button"
        className="panel pointer-events-auto flex animate-pop items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-bold text-cozy-800 active:scale-95"
        onClick={() => interact(interaction.id)}
      >
        <span className="rounded-lg bg-cozy-600 px-2 py-1 text-xs text-white">E</span>
        <span>{interaction.label}</span>
      </button>
    </div>
  );
}
