import { useState } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { PlayerAvatar } from './PlayerAvatar.jsx';
import { CharacterCreator } from './CharacterCreator.jsx';

export function WelcomeScreen() {
  const {
    username, setUsername, avatar, profileData, selectCharacter,
    join, joining, status
  } = useGame();
  const [showCreator, setShowCreator] = useState(false);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-y-auto bg-[radial-gradient(circle_at_20%_20%,#8fd3a4,#2f7d6e_55%,#173a32)] p-3 sm:p-6">
      <div className="panel w-full max-w-4xl rounded-[2rem] p-5 sm:p-8">
        <header className="mb-5 text-center">
          <p className="text-4xl">🌳</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-cozy-800 sm:text-4xl">Virtual Hangout</h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-cozy-700">
            A cozy little world to wander, meet people, chat and hang out — no download needed.
          </p>
        </header>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-bold text-cozy-800">Your name</span>
              <input
                value={username}
                maxLength={18}
                onChange={(event) => setUsername(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') join();
                }}
                placeholder="e.g. Sunny"
                className="input text-lg"
              />
            </label>

            {profileData.usernames.length > 0 && (
              <div>
                <p className="mb-1 text-xs font-bold text-cozy-700">Previously used</p>
                <div className="flex flex-wrap gap-1.5">
                  {profileData.usernames.slice(0, 5).map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setUsername(name)}
                      className="rounded-full bg-cozy-100 px-2.5 py-1 text-xs font-bold text-cozy-700 hover:bg-cozy-200"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-1 text-xs font-bold text-cozy-700">Your character</p>
              <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-cozy-50 p-2">
                <PlayerAvatar avatar={avatar} size={56} className="bg-white" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-cozy-800">
                    {profileData.characters.find((item) => item.id === profileData.activeCharacterId)?.name || 'Default look'}
                  </p>
                  <p className="text-[11px] text-cozy-600">Saved on this device automatically</p>
                </div>
                <button type="button" className="btn btn-soft text-xs" onClick={() => setShowCreator((value) => !value)}>
                  {showCreator ? 'Hide editor' : 'Create'}
                </button>
              </div>
            </div>

            {profileData.characters.length > 0 && !showCreator && (
              <div className="flex flex-wrap gap-2">
                {profileData.characters.slice(0, 6).map((character) => (
                  <button
                    key={character.id}
                    type="button"
                    title={character.name}
                    onClick={() => selectCharacter(character.id)}
                    className="rounded-xl bg-cozy-50 p-1 transition hover:bg-cozy-200"
                  >
                    <PlayerAvatar avatar={character.avatar} size={36} />
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={joining}
              onClick={join}
              className="btn btn-primary w-full py-3 text-base disabled:opacity-60"
            >
              {joining ? 'Entering…' : 'Enter the world →'}
            </button>
            <p className="text-center text-[11px] text-cozy-600">
              {status === 'reconnecting' ? 'Reconnecting to the server…' : 'Uses a temporary session ID — no account needed.'}
            </p>
          </div>

          <div className={showCreator ? '' : 'hidden md:block'}>
            {showCreator ? (
              <CharacterCreator inline onClose={() => setShowCreator(false)} />
            ) : (
              <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-3xl bg-gradient-to-b from-cozy-100 to-cozy-200 p-4 text-center">
                <PlayerAvatar avatar={avatar} size={110} className="bg-white/70 shadow-lg" />
                <p className="mt-3 text-sm font-bold text-cozy-800">Make it yours</p>
                <p className="mt-1 max-w-xs text-xs text-cozy-700">
                  Pick hair, outfit, colors and accessories. Every character you create is saved locally.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
