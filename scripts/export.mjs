// Export MP4 1920x1080 60fps via Chromium CDP + FFmpeg (sinon guide recorder navigateur)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'video');
fs.mkdirSync(OUT_DIR, { recursive: true });

let hasFfmpeg = false;
try {
  execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  hasFfmpeg = true;
} catch {
  hasFfmpeg = false;
}

if (!hasFfmpeg) {
  console.log('[export] FFmpeg n’est pas installé sur cette machine.');
  console.log('[export] Option 1 (immédiate) : ouvrez http://127.0.0.1:5180 et cliquez sur « Exporter vidéo » (captureStream 60fps + audio Web Audio).');
  console.log('[export] Option 2 (studio H.264/AAC) : installez FFmpeg puis relancez `npm run export`.');
  process.exit(0);
}

const tlPath = path.join(ROOT, 'public', 'audio', 'timeline.json');
const tl = JSON.parse(fs.readFileSync(fs.existsSync(tlPath) ? tlPath : path.join(ROOT, 'storyboard.json'), 'utf8'));
const total = tl.total || tl.targetDuration || 150;
const fps = tl.fps || 60;
const frames = Math.round(total * fps);
const outMp4 = path.join(OUT_DIR, 'video_16x9.mp4');
const mixPath = path.join(ROOT, 'public', 'audio', 'music_ambient_sfx.wav');

const PORT = 5193;
const CDP_PORT = 9334;
const server = spawn(process.execPath, [path.join(ROOT, 'scripts', 'serve.mjs')], { env: { ...process.env, PORT: String(PORT) } });
const chrome = spawn('/usr/bin/chromium', [
  '--headless=new', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
  `--remote-debugging-port=${CDP_PORT}`, '--window-size=1920,1080', 'about:blank',
]);

const ffArgs = [
  '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  ...(fs.existsSync(mixPath) ? ['-i', mixPath, '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
  '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart',
  outMp4,
];
const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });

try {
  let targets = null;
  for (let i = 0; i < 30; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json(); if (targets.length) break; } catch { await new Promise((r) => setTimeout(r, 250)); }
  }
  const page = targets.find((t) => t.type === 'page') || targets[0];
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res) => { ws.onopen = res; });
  let id = 1;
  const pending = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res) => { const k = id++; pending.set(k, res); ws.send(JSON.stringify({ id: k, method, params })); });

  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?record=1` });
  await new Promise((r) => setTimeout(r, 1500));

  for (let f = 0; f < frames; f++) {
    const t = f / fps;
    await send('Runtime.evaluate', { expression: `window.renderAt(${t})` });
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    ff.stdin.write(Buffer.from(shot.data, 'base64'));
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  ws.close();
  console.log(`[export] MP4 exporté : ${outMp4}`);
} finally {
  chrome.kill('SIGTERM');
  server.kill('SIGTERM');
}
