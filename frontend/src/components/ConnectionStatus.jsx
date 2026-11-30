import { useGame } from '../context/GameContext.jsx';
import { cn } from '../utils/tw.js';

export function ConnectionStatus() {
  const { status, voice } = useGame();
  const connected = status === 'online';

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center pt-2">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span
          className={cn(
            'panel flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold',
            connected ? 'text-cozy-700' : 'text-amber-800'
          )}
        >
          <span
            className={cn(
              'h-2.5 w-2.5 rounded-full',
              connected ? 'bg-emerald-500 pulse-ring' : 'bg-amber-500 animate-pulse'
            )}
          />
          {connected ? 'Connected' : status === 'reconnecting' ? 'Reconnecting…' : 'Offline'}
        </span>

        {voice.micOn && (
          <span className="panel flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold text-cozy-700">
            🎙️ {voice.deafened ? 'Deafened' : 'Voice on'}
          </span>
        )}

        {voice.error && (
          <span className="panel rounded-full px-3 py-1.5 text-xs font-semibold text-rose-700">
            {voice.error}
          </span>
        )}
      </div>
    </div>
  );
}
