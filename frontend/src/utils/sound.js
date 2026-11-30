let context = null;

function getContext() {
  if (!context) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
  return context;
}

const PRESETS = {
  chat: [660, 0.06],
  join: [440, 0.09],
  leave: [330, 0.09],
  emote: [880, 0.07],
  interact: [520, 0.08]
};

export function playTone(kind = 'chat') {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const [frequency, duration] = PRESETS[kind] || PRESETS.chat;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  } catch {
    // Audio is cosmetic; never let it break gameplay.
  }
}
