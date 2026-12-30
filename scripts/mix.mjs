// Générateur offline de la piste audio ambient douce + SFX discrets (PCM WAV 44.1 kHz stéréo)
// Accords Cmaj7 -> Am7 -> Fmaj7 -> G, -24 dB, ducking -6 dB pendant les beats voix
// + whoosh transitions + bip doux coupure Scène 8 + carillon rétablissement Scène 8
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const AUDIO_DIR = path.join(ROOT, 'public', 'audio');
fs.mkdirSync(AUDIO_DIR, { recursive: true });

const tlPath = path.join(AUDIO_DIR, 'timeline.json');
const timeline = JSON.parse(
  fs.readFileSync(fs.existsSync(tlPath) ? tlPath : path.join(ROOT, 'storyboard.json'), 'utf8')
);

const SR = 44100;
const DUR = timeline.total || timeline.targetDuration || 150;
const N = Math.floor(SR * DUR);
const left = new Float32Array(N);
const right = new Float32Array(N);

const CHORDS = [
  [261.63, 329.63, 392.00, 493.88], // Cmaj7
  [220.00, 261.63, 329.63, 392.00], // Am7
  [174.61, 220.00, 261.63, 329.63], // Fmaj7
  [196.00, 246.94, 293.66, 392.00], // G
];

// Intervalles où la voix parle (pour ducking -6 dB)
const speakIntervals = [];
for (const s of timeline.scenes) {
  for (const b of s.beats) speakIntervals.push([b.t0, b.t1]);
}
function isSpeaking(t) {
  for (const [a, b] of speakIntervals) {
    if (t >= a && t <= b) return true;
  }
  return false;
}

// Synthèse pad ambient + filtre passe-bas 1 pôle doux
let lpL = 0;
let lpR = 0;
let duck = 1.0;
const chordDur = 4.0;
const padAmp = 0.063; // ~ -24 dB

for (let i = 0; i < N; i++) {
  const t = i / SR;
  const ci = Math.floor(t / chordDur) % CHORDS.length;
  const ct = t % chordDur;
  const env = Math.min(1, ct / 0.85) * Math.min(1, (chordDur - ct) / 0.95);
  const freqs = CHORDS[ci];

  let sL = 0;
  let sR = 0;
  for (let fIdx = 0; fIdx < freqs.length; fIdx++) {
    const f = freqs[fIdx];
    const det = 1.0029; // +5 cents
    const w1 = 2 * Math.PI * f * t;
    const w2 = 2 * Math.PI * f * det * t;
    sL += Math.sin(w1) * 0.65 + (2 / Math.PI) * Math.asin(Math.sin(w2 * 0.5)) * 0.35;
    sR += Math.sin(w1 / det) * 0.65 + (2 / Math.PI) * Math.asin(Math.sin(w2)) * 0.35;
  }
  sL = (sL / freqs.length) * env * padAmp;
  sR = (sR / freqs.length) * env * padAmp;

  // Fade in/out global doux
  const gEnv = Math.min(1, t / 1.5) * Math.min(1, (DUR - t) / 2.2);
  // Ducking lissé
  const targetDuck = isSpeaking(t) ? 0.5 : 1.0; // -6 dB
  duck += (targetDuck - duck) * 0.0005;

  lpL += (sL * duck * gEnv - lpL) * 0.08;
  lpR += (sR * duck * gEnv - lpR) * 0.08;
  left[i] = lpL;
  right[i] = lpR;
}

// SFX Whoosh doux sur chaque transition
function addWhoosh(t0) {
  const start = Math.floor(t0 * SR);
  const len = Math.floor(0.45 * SR);
  let seed = Math.floor(t0 * 1000) + 13;
  let prev = 0;
  for (let i = 0; i < len && start + i < N; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const noise = (seed / 4294967296) * 2 - 1;
    const u = i / len;
    const env = Math.sin(u * Math.PI) * 0.045;
    prev += (noise - prev) * (0.04 + 0.14 * Math.sin(u * Math.PI));
    left[start + i] += prev * env;
    right[start + i] += prev * env * 0.96;
  }
}

function addTone(t0, freq, dur, amp = 0.05) {
  const start = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  for (let i = 0; i < len && start + i < N; i++) {
    const u = i / len;
    const env = Math.min(1, u / 0.06) * Math.pow(1 - u, 1.8);
    const v = Math.sin(2 * Math.PI * freq * (i / SR)) * env * amp;
    left[start + i] += v;
    right[start + i] += v;
  }
}

for (const s of timeline.scenes) {
  if (s.transitionIn && s.transitionIn !== 'none') addWhoosh(s.start);
  if (s.id === 8) {
    // Bip doux coupure CORE-A (t0 + 1.6s)
    addTone(s.start + 1.6, 523.25, 0.18, 0.055);
    addTone(s.start + 1.82, 440.0, 0.24, 0.055);
    // Carillon harmonieux rétablissement (t0 + 12.2s)
    addTone(s.start + 12.2, 523.25, 0.45, 0.05);
    addTone(s.start + 12.32, 659.25, 0.48, 0.05);
    addTone(s.start + 12.44, 783.99, 0.55, 0.05);
  }
}

// Écriture WAV PCM 16-bit stéréo
const dataBytes = N * 4;
const buf = Buffer.alloc(44 + dataBytes);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + dataBytes, 4);
buf.write('WAVE', 8);
buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(dataBytes, 40);

let off = 44;
for (let i = 0; i < N; i++) {
  const l = Math.max(-1, Math.min(1, left[i] * 1.4));
  const r = Math.max(-1, Math.min(1, right[i] * 1.4));
  buf.writeInt16LE(Math.round(l * 32767), off);
  buf.writeInt16LE(Math.round(r * 32767), off + 2);
  off += 4;
}

const outPath = path.join(AUDIO_DIR, 'music_ambient_sfx.wav');
fs.writeFileSync(outPath, buf);
console.log(`[mix] Piste ambient + SFX générée : ${outPath} (${(buf.length / 1048576).toFixed(1)} Mo, ${DUR} s)`);
