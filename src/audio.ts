// Bütün sesler kodla üretilir, dışarıdan ses dosyası yoktur.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

export function setMuted(value: boolean): void {
  muted = value;
  if (ctx && master) master.gain.setTargetAtTime(value ? 0 : 0.5, ctx.currentTime, 0.02);
}

/** Tarayıcılar sesi ancak bir tıklamadan sonra açar. */
export function unlock(): void {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

function tone(freq: number, at: number, length: number, type: OscillatorType, volume: number): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + length);
}

/** Tribün uğultusu: süzülmüş gürültü. */
function crowd(length: number, volume: number, pitch: number): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(pitch * 0.7, t);
  filter.frequency.linearRampToValueAtTime(pitch, t + length * 0.3);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + length * 0.25);
  gain.gain.linearRampToValueAtTime(0, t + length);
  source.connect(filter).connect(gain).connect(master);
  source.start(t);
}

function whistle(at: number, length: number): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime + at;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
  gain.gain.setValueAtTime(0.16, t + length - 0.04);
  gain.gain.linearRampToValueAtTime(0, t + length);
  gain.connect(master);
  // Düdüğün içindeki bilyenin titreşimi
  const pea = ctx.createOscillator();
  const depth = ctx.createGain();
  pea.frequency.value = 38;
  depth.gain.value = 130;
  pea.connect(depth);
  pea.start(t);
  pea.stop(t + length);
  for (const freq of [2650, 2900]) {
    const osc = ctx.createOscillator();
    osc.frequency.value = freq;
    depth.connect(osc.frequency);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + length);
  }
}

export const sfx = {
  start: () => { whistle(0, 0.45); crowd(1.8, 0.35, 900); },
  select: () => tone(520, 0, 0.09, 'triangle', 0.35),
  lock: () => { tone(220, 0, 0.25, 'triangle', 0.5); tone(330, 0.08, 0.25, 'triangle', 0.35); },
  correct: () => { [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.35, 'triangle', 0.4)); crowd(1.5, 0.45, 1100); },
  wrong: () => { tone(155, 0, 0.7, 'sawtooth', 0.22); tone(147, 0, 0.7, 'sawtooth', 0.22); crowd(1.3, 0.3, 380); },
  tick: () => tone(980, 0, 0.05, 'square', 0.12),
  card: () => whistle(0, 0.28),
  crowd: () => crowd(1.6, 0.5, 1000),
  end: () => { whistle(0, 0.22); whistle(0.32, 0.22); whistle(0.64, 0.7); },
  champion: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.7, 'triangle', 0.4)); crowd(3.5, 0.6, 1200); },
};
