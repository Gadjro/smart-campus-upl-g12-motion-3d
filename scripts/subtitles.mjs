import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SUB_DIR = path.join(ROOT, 'public', 'subtitles');
fs.mkdirSync(SUB_DIR, { recursive: true });

const tlPath = path.join(ROOT, 'public', 'audio', 'timeline.json');
const source = JSON.parse(
  fs.readFileSync(fs.existsSync(tlPath) ? tlPath : path.join(ROOT, 'storyboard.json'), 'utf8')
);

function fmt(sec, sep = ',') {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(r).padStart(3, '0')}`;
}

let idx = 1;
const srt = [];
const vtt = ['WEBVTT', ''];

for (const sc of source.scenes) {
  for (const b of sc.beats) {
    srt.push(`${idx}\n${fmt(b.t0, ',')} --> ${fmt(b.t1, ',')}\n${b.voice}\n`);
    vtt.push(`${idx}\n${fmt(b.t0, '.')} --> ${fmt(b.t1, '.')}\n${b.voice}\n`);
    idx++;
  }
}

fs.writeFileSync(path.join(SUB_DIR, 'fr.srt'), srt.join('\n'), 'utf8');
fs.writeFileSync(path.join(SUB_DIR, 'fr.vtt'), vtt.join('\n'), 'utf8');
console.log(`[subs] ${idx - 1} sous-titres générés -> public/subtitles/fr.srt & fr.vtt`);
