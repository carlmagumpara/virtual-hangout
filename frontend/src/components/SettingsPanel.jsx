import { useGame } from '../context/GameContext.jsx';

function Toggle({ label, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-cozy-50 px-3 py-2.5">
      <span>
        <span className="block text-sm font-bold text-cozy-800">{label}</span>
        {description && <span className="block text-[11px] text-cozy-600">{description}</span>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 accent-cozy-600"
      />
    </label>
  );
}

export function SettingsPanel() {
  const { ui, toggleUi, settings, setSetting, resetLocalData, leave } = useGame();
  if (!ui.settingsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-cozy-900/50 p-4"
      onClick={() => toggleUi('settingsOpen', false)}
    >
      <section
        className="panel scroll-thin max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-black text-cozy-800">Settings</h2>
          <button
            type="button"
            className="rounded-xl px-3 py-1 text-lg text-cozy-600 hover:bg-cozy-100"
            onClick={() => toggleUi('settingsOpen', false)}
          >
            ✕
          </button>
        </header>

        <div className="space-y-2">
          <Toggle label="Sound effects" checked={settings.sfx} onChange={(sfx) => setSetting({ sfx })} />
          <Toggle label="Show name labels" checked={settings.showNames} onChange={(showNames) => setSetting({ showNames })} />
          <Toggle label="Show minimap" checked={settings.showMinimap} onChange={(showMinimap) => setSetting({ showMinimap })} />
          <Toggle
            label="Reduced camera motion"
            checked={settings.reducedMotion}
            onChange={(reducedMotion) => setSetting({ reducedMotion })}
          />
          <Toggle
            label="Push to talk (hold 🎙️)"
            description="Your mic stays muted unless you hold the voice button."
            checked={settings.pushToTalk}
            onChange={(pushToTalk) => setSetting({ pushToTalk })}
          />
          <label className="block rounded-2xl bg-cozy-50 px-3 py-2.5">
            <span className="mb-1 block text-sm font-bold text-cozy-800">Voice volume</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.voiceVolume}
              onChange={(event) => setSetting({ voiceVolume: Number(event.target.value) })}
              className="w-full accent-cozy-600"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-cozy-100 pt-4">
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => {
              toggleUi('settingsOpen', false);
              toggleUi('creatorOpen', true);
            }}
          >
            🎨 Edit character
          </button>
          <button
            type="button"
            className="btn btn-soft text-rose-700"
            onClick={() => {
              if (window.confirm('Clear your saved username, characters, and preferences?')) resetLocalData();
            }}
          >
            Clear saved data
          </button>
          <button
            type="button"
            className="btn btn-ghost ml-auto"
            onClick={() => {
              toggleUi('settingsOpen', false);
              leave();
            }}
          >
            Leave world
          </button>
        </div>
      </section>
    </div>
  );
}
