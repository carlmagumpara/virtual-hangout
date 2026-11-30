import { useGame } from '../context/GameContext.jsx';
import { cn } from '../utils/tw.js';

function IconButton({ label, onClick, active = false, children }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'panel flex h-9 w-9 items-center justify-center rounded-xl text-base transition active:scale-95 sm:h-10 sm:w-10',
        active ? 'bg-cozy-600 text-white' : 'text-cozy-700'
      )}
    >
      {children}
    </button>
  );
}

export function HUD() {
  const { roster, ui, toggleUi, voice, settings } = useGame();

  return (
    <div className="absolute left-3 top-12 z-20 flex flex-wrap items-center gap-1.5 sm:gap-2">
      <div className="panel hidden rounded-xl px-3 py-2 text-sm font-black text-cozy-800 sm:block">
        🌳 Virtual Hangout
      </div>
      <div className="panel rounded-xl px-2.5 py-2 text-xs font-bold text-cozy-700 sm:text-sm">
        👥 {roster.length}
      </div>
      <IconButton label="Customize character" onClick={() => toggleUi('creatorOpen', true)}>🎨</IconButton>
      <IconButton label="Emotes" active={ui.emoteOpen} onClick={() => toggleUi('emoteOpen')}>😊</IconButton>
      <IconButton
        label={voice.micOn ? 'Turn microphone off' : 'Turn microphone on'}
        active={voice.micOn && !voice.deafened}
        onClick={voice.toggleMic}
      >
        {voice.micOn ? '🎙️' : '🎤'}
      </IconButton>
      {voice.micOn && (
        <IconButton
          label={voice.deafened ? 'Undeafen' : 'Deafen'}
          active={voice.deafened}
          onClick={voice.toggleDeafen}
        >
          {voice.deafened ? '🔇' : '🔊'}
        </IconButton>
      )}
      {voice.micOn && settings.pushToTalk && (
        <button
          type="button"
          className="panel hidden h-10 items-center rounded-xl px-3 text-xs font-bold text-cozy-700 active:bg-cozy-600 active:text-white sm:flex"
          onPointerDown={() => voice.setPttActive(true)}
          onPointerUp={() => voice.setPttActive(false)}
          onPointerCancel={() => voice.setPttActive(false)}
          onPointerLeave={() => voice.setPttActive(false)}
        >
          Hold to talk
        </button>
      )}
      <IconButton label="Settings" active={ui.settingsOpen} onClick={() => toggleUi('settingsOpen')}>⚙️</IconButton>
      <IconButton label="Help and controls" active={ui.helpOpen} onClick={() => toggleUi('helpOpen')}>❓</IconButton>
    </div>
  );
}
