// Lecteur audio dual-mode (Loi 6) : voix studio MP3/WAV ou aperçu speechSynthesis fr-FR
import { AmbientSynth } from './synth.js';

export class AudioPlayer {
  constructor() {
    this.synth = new AmbientSynth();
    this.mixAudio = null;
    this.hasStudioMix = false;
    this.hasStudioVoices = false;
    this.lastBeatKey = null;
    this.lastSceneId = null;
    this.muted = false;
    this.usingFallbackSpeech = true;
    this.outageSfxDone = false;
    this.recoverySfxDone = false;
    this.beatAudios = new Map();
  }

  async loadStudioAssets(timeline) {
    // 1. Tenter mix.wav pré-calculé
    try {
      const r = await fetch('./public/audio/mix.wav', { method: 'HEAD' });
      if (r.ok) {
        this.mixAudio = new Audio('./public/audio/mix.wav');
        this.mixAudio.preload = 'auto';
        this.hasStudioMix = true;
      }
    } catch {
      this.hasStudioMix = false;
    }

    // 2. Charger les voix par beat si présentes
    let found = 0;
    for (const s of timeline.scenes) {
      for (const b of s.beats) {
        if (!b.file) continue;
        try {
          const path = b.file.startsWith('./') ? b.file : `./${b.file}`;
          const res = await fetch(path, { method: 'HEAD' });
          if (res.ok) {
            const a = new Audio(path);
            a.preload = 'auto';
            this.beatAudios.set(`${s.code}_${b.index}`, a);
            found++;
          }
        } catch {
          // ignore
        }
      }
    }
    this.hasStudioVoices = found > 0;
    this.usingFallbackSpeech = !this.hasStudioMix && !this.hasStudioVoices;
    return { hasStudioMix: this.hasStudioMix, hasStudioVoices: this.hasStudioVoices };
  }

  start(t = 0) {
    if (this.muted) return;
    if (this.hasStudioMix && this.mixAudio) {
      this.mixAudio.currentTime = t;
      this.mixAudio.play().catch(() => {});
      return;
    }
    this.synth.start();
  }

  pause() {
    if (this.mixAudio) this.mixAudio.pause();
    for (const a of this.beatAudios.values()) a.pause();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    this.synth.stop();
  }

  seek(t) {
    this.lastBeatKey = null;
    if (this.mixAudio) this.mixAudio.currentTime = t;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    this.outageSfxDone = t > 104.2;
    this.recoverySfxDone = t > 114.5;
  }

  sync(t, scene, activeBeat, isPlaying) {
    if (!isPlaying || this.muted || this.hasStudioMix) return;

    if (scene && scene.id !== this.lastSceneId) {
      if (this.lastSceneId !== null && scene.transitionIn !== 'none') {
        this.synth.playWhoosh();
      }
      this.lastSceneId = scene.id;
    }

    // SFX narratifs Scène 8
    if (scene?.id === 8) {
      const lt = t - scene.start;
      if (lt >= 1.6 && lt < 2.2 && !this.outageSfxDone) {
        this.synth.playAlert();
        this.outageSfxDone = true;
      }
      if (lt >= 12.2 && lt < 12.8 && !this.recoverySfxDone) {
        this.synth.playRecovery();
        this.recoverySfxDone = true;
      }
    }

    const speaking = Boolean(activeBeat?.beat);
    this.synth.setDucking(speaking);

    if (activeBeat) {
      const key = `${activeBeat.scene.code}_${activeBeat.beat.index}`;
      if (key !== this.lastBeatKey) {
        this.lastBeatKey = key;
        const studioVoice = this.beatAudios.get(key);
        if (studioVoice) {
          studioVoice.currentTime = 0;
          studioVoice.play().catch(() => {});
        } else if ('speechSynthesis' in window && activeBeat.beat.voice) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(activeBeat.beat.voice);
          u.lang = 'fr-FR';
          u.rate = 1.08;
          u.pitch = 1.0;
          const voices = window.speechSynthesis.getVoices();
          const fr = voices.find((v) => v.lang.startsWith('fr') && /henri|thomas|nicolas|denise/i.test(v.name)) || voices.find((v) => v.lang.startsWith('fr'));
          if (fr) u.voice = fr;
          window.speechSynthesis.speak(u);
        }
      }
    }
  }

  setMuted(m) {
    this.muted = m;
    if (m) this.pause();
  }
}
