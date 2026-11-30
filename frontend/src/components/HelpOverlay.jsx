import { useGame } from '../context/GameContext.jsx';

const CONTROLS = [
  ['W A S D / Arrows', 'Walk around the world'],
  ['E', 'Interact with benches, chairs, signs and doors'],
  ['Enter', 'Send a chat message while typing'],
  ['M', 'Leave the world and return to the welcome screen'],
  ['Joystick', 'Move on touch devices'],
  ['🎙️ button', 'Enable proximity voice chat'],
  ['😊 button', 'Send an emote']
];

export function HelpOverlay() {
  const { ui, toggleUi } = useGame();
  if (!ui.helpOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-cozy-900/50 p-4"
      onClick={() => toggleUi('helpOpen', false)}
    >
      <section
        className="panel w-full max-w-lg rounded-3xl p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-black text-cozy-800">How to play</h2>
          <button
            type="button"
            className="rounded-xl px-3 py-1 text-lg text-cozy-600 hover:bg-cozy-100"
            onClick={() => toggleUi('helpOpen', false)}
          >
            ✕
          </button>
        </header>

        <p className="mb-4 text-sm text-cozy-700">
          Explore the plaza, park, café, cottages and beach. Your character is saved on this device, and
          other visitors see you move, chat and emote in real time.
        </p>

        <div className="divide-y divide-cozy-100 rounded-2xl bg-cozy-50 px-3">
          {CONTROLS.map(([key, description]) => (
            <div key={key} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="font-bold text-cozy-800">{key}</span>
              <span className="text-right text-cozy-600">{description}</span>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-cozy-600">
          Voice chat connects only to players within earshot. Chat is rate limited and filtered; block or
          mute anyone from the player list.
        </p>
      </section>
    </div>
  );
}
