let muted = localStorage.getItem('sala_muted') === 'true';

const SOUND_FILES = {
  selectGame: 'SeleccionarJuego.mp3',
  putCard: 'PonerCarta.mp3',
  drawCard: 'SacarCarta.mp3',
  extraCard: 'SonidoCartaExtra.mp3',
  bonus: 'Bonus.mp3',
  centerOrUno: 'FichaEntrandoAlCentroOAlTocarUNO.mp3',
  dice: 'DadoGirando.mp3',
  win: 'Ganar.mp3',
  lose: 'Perder.mp3'
};

const audioPool = {};

for (const [key, fileName] of Object.entries(SOUND_FILES)) {
  const url = new URL(`../sounds/${fileName}`, import.meta.url).href;
  const baseAudio = new Audio(url);
  baseAudio.preload = 'auto';
  audioPool[key] = baseAudio;
}

function playSound(key, { volume = 0.85, rate = 1.0 } = {}) {
  if (muted) return;
  const base = audioPool[key];
  if (!base) return;

  try {
    const instance = base.cloneNode();
    instance.volume = Math.min(1, Math.max(0, volume));
    instance.playbackRate = rate;
    instance.play().catch(() => {});
  } catch {
    // Ignorar bloqueo de autoplay si aún no hubo interacción
  }
}

export const sfx = {
  isMuted: () => muted,
  toggleMute() {
    muted = !muted;
    localStorage.setItem('sala_muted', String(muted));
    if (!muted) playSound('selectGame', { volume: 0.65, rate: 1.15 });
    return muted;
  },
  selectGame() {
    playSound('selectGame', { volume: 0.9, rate: 1.0 });
  },
  click() {
    playSound('selectGame', { volume: 0.5, rate: 1.25 });
  },
  step(stepIndex = 0) {
    const rate = Math.min(1.45, 1.15 + stepIndex * 0.04);
    playSound('putCard', { volume: 0.45, rate });
  },
  placeMark(symbol) {
    playSound('putCard', { volume: 0.8, rate: symbol === 'X' ? 0.96 : 1.08 });
  },
  dropDisc(row = 3) {
    const rate = Math.max(0.88, 1.06 - row * 0.025);
    playSound('putCard', { volume: 0.85, rate });
  },
  cardPlay() {
    playSound('putCard', { volume: 0.9, rate: 1.0 });
  },
  cardDraw() {
    playSound('drawCard', { volume: 0.9, rate: 1.0 });
  },
  cardSpecial() {
    playSound('extraCard', { volume: 0.95, rate: 1.0 });
  },
  wildColor() {
    playSound('bonus', { volume: 0.9, rate: 1.05 });
  },
  unoShout() {
    playSound('centerOrUno', { volume: 1.0, rate: 1.0 });
  },
  goalEntry() {
    playSound('centerOrUno', { volume: 0.95, rate: 1.0 });
  },
  dice() {
    playSound('dice', { volume: 0.95, rate: 1.0 });
  },
  safe() {
    playSound('bonus', { volume: 0.85, rate: 1.0 });
  },
  capture() {
    playSound('lose', { volume: 0.75, rate: 1.15 });
  },
  turn() {
    playSound('bonus', { volume: 0.4, rate: 1.2 });
  },
  win() {
    playSound('win', { volume: 0.95, rate: 1.0 });
  },
  lose() {
    playSound('lose', { volume: 0.9, rate: 1.0 });
  },
  draw() {
    playSound('lose', { volume: 0.65, rate: 0.92 });
  }
};