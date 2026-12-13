let ctx = null;
let muted = localStorage.getItem('sala_muted') === 'true';

function getCtx() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(freq, duration, type = 'sine', delay = 0, gainVal = 0.14) {
  if (muted) return;
  const audio = getCtx();
  if (!audio) return;

  const now = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(audio.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sfx = {
  isMuted: () => muted,
  toggleMute() {
    muted = !muted;
    localStorage.setItem('sala_muted', String(muted));
    if (!muted) tone(520, 0.09, 'triangle', 0, 0.12);
    return muted;
  },
  click() {
    tone(460, 0.055, 'triangle', 0, 0.1);
  },
  step(stepIndex = 0) {
    const base = 340 + Math.min(stepIndex, 6) * 32;
    tone(base, 0.065, 'triangle', 0, 0.14);
    tone(base * 1.5, 0.04, 'sine', 0.015, 0.06);
  },
  placeMark(symbol) {
    if (symbol === 'X') {
      tone(320, 0.08, 'triangle', 0, 0.15);
      tone(480, 0.09, 'sine', 0.03, 0.11);
    } else {
      tone(440, 0.08, 'sine', 0, 0.15);
      tone(660, 0.1, 'triangle', 0.03, 0.11);
    }
  },
  dropDisc(row = 3) {
    const fallTime = Math.min(0.16, 0.04 + row * 0.022);
    tone(520, fallTime, 'sine', 0, 0.08);
    tone(240, 0.07, 'triangle', fallTime, 0.16);
    tone(360, 0.05, 'sine', fallTime + 0.045, 0.09);
  },
  cardPlay() {
    tone(390, 0.055, 'triangle', 0, 0.15);
    tone(620, 0.075, 'sine', 0.025, 0.12);
  },
  cardDraw() {
    tone(290, 0.05, 'sine', 0, 0.11);
    tone(360, 0.06, 'triangle', 0.03, 0.1);
  },
  cardSpecial() {
    tone(440, 0.09, 'sawtooth', 0, 0.11);
    tone(587.33, 0.14, 'triangle', 0.06, 0.14);
  },
  wildColor() {
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      tone(freq, 0.12, 'sine', i * 0.04, 0.11);
    });
  },
  unoShout() {
    tone(659.25, 0.11, 'triangle', 0, 0.17);
    tone(880, 0.22, 'triangle', 0.09, 0.18);
  },
  dice() {
    [0, 0.055, 0.11, 0.165, 0.22].forEach((d, i) => {
      tone(210 + i * 50, 0.045, 'square', d, 0.07);
    });
  },
  safe() {
    tone(523.25, 0.11, 'triangle', 0, 0.14);
    tone(659.25, 0.16, 'triangle', 0.08, 0.14);
  },
  capture() {
    tone(310, 0.1, 'sawtooth', 0, 0.14);
    tone(175, 0.22, 'sawtooth', 0.08, 0.16);
  },
  turn() {
    tone(587.33, 0.08, 'sine', 0, 0.08);
    tone(880, 0.11, 'sine', 0.08, 0.08);
  },
  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      tone(n, 0.22, 'triangle', i * 0.1, 0.16);
    });
  },
  draw() {
    tone(330, 0.15, 'triangle', 0, 0.12);
    tone(277.18, 0.24, 'triangle', 0.13, 0.12);
  }
};