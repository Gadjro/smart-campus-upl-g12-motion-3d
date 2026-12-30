// Musique ambient douce procédurale (Cmaj7 -> Am7 -> Fmaj7 -> G, -24 dB, ducking -6 dB) + SFX discrets
const CHORDS = [
  [261.63, 329.63, 392.00, 493.88], // Cmaj7
  [220.00, 261.63, 329.63, 392.00], // Am7
  [174.61, 220.00, 261.63, 329.63], // Fmaj7
  [196.00, 246.94, 293.66, 392.00], // G
];

export class AmbientSynth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.padGain = null;
    this.running = false;
    this.timer = null;
    this.chordIndex = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(this.ctx.destination);

      this.padGain = this.ctx.createGain();
      this.padGain.gain.value = 0.063; // ~ -24 dB
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 780;
      this.filter.Q.value = 0.7;

      this.padGain.connect(this.filter);
      this.filter.connect(this.master);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  setDucking(speaking) {
    if (!this.padGain || !this.ctx) return;
    const target = speaking ? 0.031 : 0.063; // -6 dB pendant la voix
    this.padGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.16);
  }

  triggerChord() {
    if (!this.running || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = CHORDS[this.chordIndex % CHORDS.length];
    this.chordIndex++;
    for (const f of freqs) {
      for (const detune of [-5, 5]) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = detune < 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = detune;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.18, now + 0.9);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);
        osc.connect(g);
        g.connect(this.padGain);
        osc.start(now);
        osc.stop(now + 4.5);
      }
    }
  }

  start() {
    this.ensureContext();
    if (this.running) return;
    this.running = true;
    this.triggerChord();
    this.timer = setInterval(() => this.triggerChord(), 4000);
  }

  stop() {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  playWhoosh() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const dur = 0.42;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(260, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.16);
    bp.frequency.exponentialRampToValueAtTime(520, now + dur);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.value = 0.06;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playTick() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.05);
    g.gain.setValueAtTime(0.03, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playAlert() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = i === 0 ? 523.25 : 440;
      g.gain.setValueAtTime(0.0001, now + i * 0.16);
      g.gain.linearRampToValueAtTime(0.08, now + i * 0.16 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.16 + 0.14);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.16);
      osc.stop(now + i * 0.16 + 0.15);
    }
  }

  playRecovery() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = n;
      const st = now + i * 0.09;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.075, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.45);
      osc.connect(g);
      g.connect(this.master);
      osc.start(st);
      osc.stop(st + 0.48);
    });
  }

  // Fournit un flux MediaStreamDestination pour l'export navigateur
  connectStreamDestination() {
    const ctx = this.ensureContext();
    const dest = ctx.createMediaStreamDestination();
    this.master.connect(dest);
    return dest.stream;
  }
}
