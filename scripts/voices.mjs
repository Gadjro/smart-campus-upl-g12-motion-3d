import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const AUDIO_DIR = path.join(ROOT, 'public', 'audio');
fs.mkdirSync(AUDIO_DIR, { recursive: true });

// Charger .env sans afficher ni exposer les secrets
const envPath = path.join(ROOT, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq > 0) {
      const k = t.slice(0, eq).trim();
      const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const storyboard = JSON.parse(fs.readFileSync(path.join(ROOT, 'storyboard.json'), 'utf8'));
const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'votre_cle_api_gemini_ici');

let hasEdgeTts = false;
try {
  execFileSync('edge-tts', ['--version'], { stdio: 'ignore' });
  hasEdgeTts = true;
} catch {
  hasEdgeTts = false;
}

async function generateWithGemini(text, outFile) {
  const { GoogleGenAI } = await import('@google/genai');
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const interaction = await client.interactions.create({
    model: process.env.GEMINI_TTS_MODEL || 'gemini-3.1-flash-tts-preview',
    input: text,
    generation_config: {
      speech_config: { voice_name: 'Orus' },
    },
  });
  if (interaction.output_audio?.data) {
    fs.writeFileSync(outFile, Buffer.from(interaction.output_audio.data, 'base64'));
    return true;
  }
  return false;
}

let totalWords = 0;
let generatedCount = 0;
const timeline = {
  project: storyboard.project,
  total: storyboard.targetDuration,
  fps: storyboard.fps || 60,
  mode: hasGeminiKey ? 'gemini-tts' : hasEdgeTts ? 'edge-tts' : 'preview-speech-synthesis',
  scenes: [],
};

for (const sc of storyboard.scenes) {
  const scOut = { id: sc.id, code: sc.code, start: sc.start, end: sc.end, beats: [] };
  for (let i = 0; i < sc.beats.length; i++) {
    const b = sc.beats[i];
    const words = b.voice.trim().split(/\s+/).length;
    totalWords += words;
    const base = `voix_${sc.code}_B${i + 1}`;
    const mp3Path = path.join(AUDIO_DIR, `${base}.mp3`);
    let ok = false;

    if (hasGeminiKey) {
      try {
        ok = await generateWithGemini(b.voice, mp3Path);
      } catch (err) {
        console.warn(`[voices] Gemini TTS indisponible pour ${base} (${err.message})`);
      }
    }

    if (!ok && hasEdgeTts) {
      try {
        execFileSync('edge-tts', ['--voice', 'fr-FR-HenriNeural', '--rate=+8%', '--text', b.voice, '--write-media', mp3Path], {
          stdio: 'ignore',
        });
        ok = true;
      } catch {
        ok = false;
      }
    }

    if (ok) generatedCount++;
    scOut.beats.push({
      file: ok ? `public/audio/${base}.mp3` : null,
      t0: b.t0,
      t1: b.t1,
      voice: b.voice,
      action: b.action,
      words,
    });
  }
  timeline.scenes.push(scOut);
}

const rawWpm = Math.round((totalWords / timeline.total) * 60);
const speakingSec = timeline.scenes.reduce((acc, s) => acc + s.beats.reduce((a, b) => a + (b.t1 - b.t0), 0), 0);
const speakWpm = Math.round((totalWords / speakingSec) * 60);

timeline.metrics = { totalWords, speakingSec: Number(speakingSec.toFixed(1)), rawWpm, speakWpm, generatedFiles: generatedCount };
fs.writeFileSync(path.join(AUDIO_DIR, 'timeline.json'), JSON.stringify(timeline, null, 2));

console.log(`[voices] Mode: ${timeline.mode} · Fichiers audio générés: ${generatedCount}`);
console.log(`[voices] Durée: ${timeline.total}s · Mots: ${totalWords} · Débit global: ${rawWpm} mots/min · Débit parlé: ${speakWpm} mots/min`);
console.log('[voices] public/audio/timeline.json prêt.');
