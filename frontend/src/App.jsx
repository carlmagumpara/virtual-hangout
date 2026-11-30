import { useGame } from './context/GameContext.jsx';
import { WelcomeScreen } from './components/WelcomeScreen.jsx';
import { GameCanvas } from './components/GameCanvas.jsx';
import { ConnectionStatus } from './components/ConnectionStatus.jsx';
import { HUD } from './components/HUD.jsx';
import { MiniMap } from './components/MiniMap.jsx';
import { PlayerList } from './components/PlayerList.jsx';
import { InteractionPrompt } from './components/InteractionPrompt.jsx';
import { ChatPanel } from './components/ChatPanel.jsx';
import { EmotePicker } from './components/EmotePicker.jsx';
import { Joystick } from './components/Joystick.jsx';
import { SettingsPanel } from './components/SettingsPanel.jsx';
import { HelpOverlay } from './components/HelpOverlay.jsx';
import { CharacterCreator } from './components/CharacterCreator.jsx';
import { cn } from './utils/tw.js';

export default function App() {
  const { joined, joystickRef, notices, ui, toggleUi } = useGame();

  return (
    <div className="relative h-full w-full overflow-hidden bg-cozy-900">
      {!joined ? (
        <WelcomeScreen />
      ) : (
        <>
          <GameCanvas />
          <ConnectionStatus />
          <HUD />

          <div className="absolute right-3 top-12 z-20 flex flex-col items-end gap-2">
            <MiniMap />
            <PlayerList />
          </div>

          <InteractionPrompt />
          <ChatPanel />

          {ui.emoteOpen && <EmotePicker compact />}

          <div className="absolute bottom-6 left-4 z-20 md:hidden">
            <Joystick onChange={(dx, dy) => {
              joystickRef.current.dx = dx;
              joystickRef.current.dy = dy;
            }} />
          </div>

          <div className="pointer-events-none absolute left-1/2 top-16 z-30 flex w-[min(22rem,90vw)] -translate-x-1/2 flex-col items-center gap-1.5">
            {notices.map((notice) => (
              <div
                key={notice.id}
                className={cn(
                  'panel animate-pop rounded-full px-3 py-1.5 text-center text-xs font-bold',
                  notice.kind === 'error' ? 'text-rose-700' : notice.kind === 'success' ? 'text-emerald-700' : 'text-cozy-700'
                )}
              >
                {notice.message}
              </div>
            ))}
          </div>
        </>
      )}

      {ui.settingsOpen && <SettingsPanel />}
      {ui.helpOpen && <HelpOverlay />}
      {ui.creatorOpen && <CharacterCreator onClose={() => toggleUi('creatorOpen', false)} />}
    </div>
  );
}
