export type SfxName =
  | 'roll'
  | 'step'
  | 'card'
  | 'coin'
  | 'pay'
  | 'build'
  | 'bad'
  | 'win'
  | 'click'
  | 'pack-charge'
  | 'pack-walkout';

let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!context) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

function blip(
  frequency: number,
  offset: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.045,
  endFrequency?: number,
): void {
  const audio = getContext();
  if (!audio) return;
  try {
    const start = audio.currentTime + offset;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.04);
  } catch {
    void 0;
  }
}

export function playSfx(name: SfxName): void {
  switch (name) {
    case 'roll':
      [0, 1, 2, 3, 4].forEach((index) => {
        blip(190 + index * 28, index * 0.055, 0.065, 'square', 0.022, 140 + index * 10);
      });
      blip(320, 0.36, 0.1, 'triangle', 0.04);
      break;
    case 'step':
      blip(430, 0, 0.05, 'triangle', 0.03, 300);
      break;
    case 'card':
      blip(520, 0, 0.13, 'sine', 0.045, 780);
      blip(790, 0.1, 0.2, 'sine', 0.04, 990);
      break;
    case 'coin':
      blip(880, 0, 0.08, 'triangle', 0.045);
      blip(1175, 0.07, 0.17, 'triangle', 0.045);
      break;
    case 'pay':
      blip(330, 0, 0.12, 'sawtooth', 0.03, 220);
      blip(220, 0.1, 0.17, 'sine', 0.04, 150);
      break;
    case 'build':
      blip(240, 0, 0.07, 'square', 0.035, 180);
      blip(310, 0.08, 0.1, 'square', 0.03, 210);
      break;
    case 'bad':
      blip(200, 0, 0.18, 'sawtooth', 0.035, 140);
      blip(150, 0.16, 0.25, 'sawtooth', 0.035, 90);
      break;
    case 'win':
      [523, 659, 784, 1047, 1319].forEach((frequency, index) => {
        blip(frequency, index * 0.11, 0.22, 'triangle', 0.05);
      });
      blip(1568, 0.55, 0.5, 'triangle', 0.055);
      break;
    case 'click':
      blip(600, 0, 0.04, 'triangle', 0.025, 480);
      break;
    case 'pack-charge':
      [280, 350, 440, 560].forEach((frequency, index) => {
        blip(frequency, index * 0.09, 0.14, 'sawtooth', 0.028, frequency * 1.15);
      });
      break;
    case 'pack-walkout':
      [523, 659, 784, 988, 1319].forEach((frequency, index) => {
        blip(frequency, index * 0.065, 0.24, 'triangle', 0.052);
      });
      blip(1568, 0.34, 0.48, 'sine', 0.055);
      break;
  }
}
