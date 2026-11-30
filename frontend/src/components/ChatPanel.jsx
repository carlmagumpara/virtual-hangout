import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { MAX_CHAT_LENGTH } from '../../../shared/constants.js';
import { cn } from '../utils/tw.js';

const TABS = [
  { id: 'world', label: 'World' },
  { id: 'nearby', label: 'Nearby' },
  { id: 'private', label: 'Private' }
];

const QUICK_EMOJI = ['😀', '😂', '❤️', '👋', '🎉', '✨'];

export function ChatPanel() {
  const {
    chat, typing, sendChat, sendTyping, ui, toggleUi,
    chatTarget, setChatTarget, roster, localRef, social, setBlocked, setMuted
  } = useGame();
  const [channel, setChannel] = useState('world');
  const [draft, setDraft] = useState('');
  const lastSent = useRef(0);
  const listRef = useRef(null);

  const selfId = localRef.current.id;
  const visible = useMemo(() => {
    return chat.filter((message) => {
      if (social.mutedNames.includes(message.name.toLowerCase()) && message.from !== selfId) return false;
      if (channel === 'private') {
        return (
          message.channel === 'private' &&
          (message.from === chatTarget?.id || message.from === selfId)
        );
      }
      return message.channel === channel;
    });
  }, [chat, channel, chatTarget, selfId, social.mutedNames]);

  const activeTyping = typing.filter((item) => {
    if (item.from === selfId) return false;
    if (item.channel !== channel) return false;
    if (social.mutedNames.includes(item.name.toLowerCase())) return false;
    if (channel === 'private' && item.from !== chatTarget?.id) return false;
    return true;
  });

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [visible.length, ui.chatOpen, channel]);

  const submit = (event) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const now = Date.now();
    if (now - lastSent.current < 450) return;
    lastSent.current = now;
    const ok = sendChat(text, channel, channel === 'private' ? chatTarget?.id : null);
    if (ok) setDraft('');
  };

  if (!ui.chatOpen) {
    return (
      <button
        type="button"
        onClick={() => toggleUi('chatOpen', true)}
        className="panel absolute bottom-3 right-3 z-20 rounded-full px-4 py-3 text-sm font-bold text-cozy-700 shadow-lg active:scale-95"
      >
        💬 Chat
      </button>
    );
  }

  return (
    <section className="panel absolute bottom-3 right-3 z-20 flex max-h-[min(24rem,70vh)] w-[min(24rem,calc(100vw-1.5rem))] flex-col rounded-2xl">
      <header className="flex items-center justify-between gap-2 border-b border-cozy-100 px-3 py-2">
        <div className="flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setChannel(tab.id)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-bold transition',
                channel === tab.id ? 'bg-cozy-600 text-white' : 'text-cozy-700 hover:bg-cozy-100'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => toggleUi('chatOpen', false)}
          className="rounded-lg px-2 py-1 text-sm font-bold text-cozy-600 hover:bg-cozy-100"
          aria-label="Collapse chat"
        >
          ▾
        </button>
      </header>

      {channel === 'private' && (
        <div className="border-b border-cozy-100 px-3 py-2 text-xs">
          <span className="mr-2 font-bold text-cozy-700">To:</span>
          <select
            value={chatTarget?.id || ''}
            onChange={(event) => {
              const player = roster.find((item) => item.id === event.target.value);
              setChatTarget(player ? { id: player.id, name: player.username } : null);
            }}
            className="max-w-[14rem] rounded-lg border border-cozy-200 bg-white px-2 py-1"
          >
            <option value="">Choose a player…</option>
            {roster.filter((player) => !player.isSelf).map((player) => (
              <option key={player.id} value={player.id}>{player.username}</option>
            ))}
          </select>
        </div>
      )}

      <div ref={listRef} className="scroll-thin min-h-[8rem] flex-1 space-y-2 overflow-y-auto px-3 py-2">
        {visible.length === 0 && (
          <p className="py-6 text-center text-xs text-cozy-700/60">
            {channel === 'private' ? 'Pick a player to start a private chat.' : 'No messages yet. Say hello!'}
          </p>
        )}
        {visible.map((message) => {
          const blocked = social.blockedNames.includes(message.name.toLowerCase()) && message.from !== selfId;
          const sender = roster.find((player) => player.id === message.from);
          return (
            <div key={message.id} className="group text-sm leading-snug">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 shrink-0 font-bold text-cozy-600">{message.name}:</span>
                <span className="min-w-0 break-words text-cozy-900">{blocked ? '[blocked]' : message.text}</span>
              </div>
              <div className="mt-0.5 hidden gap-2 pl-1 text-[10px] text-cozy-700/70 group-hover:flex">
                <button type="button" onClick={() => setMuted(message.name, true)}>mute</button>
                <button type="button" onClick={() => setBlocked(message.name, true)}>block</button>
                {sender && !sender.isSelf && (
                  <button
                    type="button"
                    onClick={() => {
                      setChatTarget({ id: sender.id, name: sender.username });
                      setChannel('private');
                    }}
                  >
                    whisper
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="min-h-5 px-3 text-[11px] italic text-cozy-600">
        {activeTyping.map((item) => `${item.name} is typing…`).join(' ')}
      </div>

      <form onSubmit={submit} className="flex items-center gap-2 border-t border-cozy-100 p-2">
        <div className="hidden gap-1 sm:flex">
          {QUICK_EMOJI.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="rounded-lg px-1 text-base hover:bg-cozy-100"
              onClick={() => setDraft((value) => (value + emoji).slice(0, MAX_CHAT_LENGTH))}
            >
              {emoji}
            </button>
          ))}
        </div>
        <input
          value={draft}
          maxLength={MAX_CHAT_LENGTH}
          onChange={(event) => {
            setDraft(event.target.value);
            if (event.target.value.trim()) sendTyping(true, channel, channel === 'private' ? chatTarget?.id : null);
            else sendTyping(false, channel);
          }}
          onBlur={() => sendTyping(false, channel)}
          placeholder="Message…"
          className="input min-w-0 flex-1 py-1.5 text-sm"
          aria-label="Chat message"
        />
        <button type="submit" className="btn btn-primary px-3 py-1.5 text-xs">Send</button>
      </form>
    </section>
  );
}
