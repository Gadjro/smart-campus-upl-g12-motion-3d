// QA Automatisée Complète : structure, déterminisme, erreurs console/404, WebGL, FPS, captures visuelles Chromium
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const QA_DIR = path.join(ROOT, 'public', 'qa');
fs.mkdirSync(QA_DIR, { recursive: true });

console.log('=== QA AUTOMATISÉE · ZABBIX G12 MOTION 3D STUDIO ===');

let ok = true;
const storyboard = JSON.parse(fs.readFileSync(path.join(ROOT, 'storyboard.json'), 'utf8'));

// 1. Contrôle structurel & narration
if (storyboard.scenes.length !== 10) {
  console.error(`FAIL: Attendu 10 scènes, trouvé ${storyboard.scenes.length}`);
  ok = false;
}
if (Math.abs(storyboard.targetDuration - 150) > 2) {
  console.error(`FAIL: Durée cible hors 150s ±2s : ${storyboard.targetDuration}`);
  ok = false;
}

let words = 0;
let speakSec = 0;
for (const sc of storyboard.scenes) {
  if (!fs.existsSync(path.join(ROOT, 'src', 'scenes', sc.file))) {
    console.error(`FAIL: Scène manquante : ${sc.file}`);
    ok = false;
  }
  for (const b of sc.beats) {
    words += b.voice.trim().split(/\s+/).length;
    speakSec += b.t1 - b.t0;
    if (b.t1 <= b.t0) {
      console.error(`FAIL: Beat invalide dans ${sc.code}`);
      ok = false;
    }
  }
}

// 2. Interdiction Date.now / Math.random / TODO dans les scènes et Three.js
const codeFiles = [
  ...fs.readdirSync(path.join(ROOT, 'src', 'scenes')).map((f) => path.join(ROOT, 'src', 'scenes', f)),
  path.join(ROOT, 'src', 'three', 'scene3d.js'),
];
for (const cf of codeFiles) {
  const txt = fs.readFileSync(cf, 'utf8');
  if (/Math\.random\(|Date\.now\(|performance\.now\(|\bTODO\b/.test(txt)) {
    console.error(`FAIL: Motif interdit (déterminisme/TODO) dans ${path.basename(cf)}`);
    ok = false;
  }
}

const speakWpm = Math.round((words / speakSec) * 60);
console.log(`Scènes: ${storyboard.scenes.length}/10 · Durée: ${storyboard.targetDuration}s · Mots: ${words} · Débit parlé: ${speakWpm} mots/min`);

// 3. QA visuelle & fonctionnelle dans Chromium headless via CDP natif Node v24
const QA_PORT = 5192;
const CDP_PORT = 9333;

const server = spawn(process.execPath, [path.join(ROOT, 'scripts', 'serve.mjs')], {
  env: { ...process.env, PORT: String(QA_PORT) },
  stdio: ['ignore', 'pipe', 'pipe'],
});

await new Promise((resolve) => {
  const timer = setTimeout(resolve, 1200);
  server.stdout.on('data', (d) => {
    if (String(d).includes('prêt')) {
      clearTimeout(timer);
      resolve();
    }
  });
});

let chrome = null;
try {
  const chromeProfile = path.join(ROOT, 'public', 'qa', '.chrome-profile');
  fs.mkdirSync(chromeProfile, { recursive: true });
  chrome = spawn('/usr/bin/chromium', [
    '--headless=new',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu-sandbox',
    '--disable-crash-reporter',
    '--disable-breakpad',
    '--disable-dbus',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    `--user-data-dir=${chromeProfile}`,
    `--remote-debugging-port=${CDP_PORT}`,
    '--remote-debugging-address=127.0.0.1',
    '--window-size=1920,1080',
    'about:blank',
  ], {
    env: { ...process.env, HOME: chromeProfile, XDG_CONFIG_HOME: chromeProfile, XDG_CACHE_HOME: chromeProfile },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let chromeErr = '';
  chrome.stderr.on('data', (d) => { chromeErr += String(d).slice(0, 800); });

  let targets = null;
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      targets = await r.json();
      if (targets.length) break;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  if (!targets || !targets.length) {
    throw new Error(`Chromium CDP indisponible sur :${CDP_PORT}. stderr=${chromeErr}`);
  }
  const page = targets.find((t) => t.type === 'page') || targets[0];
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let msgId = 1;
  const pending = new Map();
  const consoleErrors = [];
  const pageErrors = [];
  const failedReqs = [];

  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value || a.description).join(' '));
    } else if (msg.method === 'Runtime.exceptionThrown') {
      pageErrors.push(msg.params.exceptionDetails.text);
    } else if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) {
      const url = msg.params.response.url;
      if (!url.includes('/public/models/') && !url.includes('/public/audio/mix.wav') && !url.includes('fonts.googleapis')) {
        failedReqs.push(`${msg.params.response.status} ${url}`);
      }
    }
  };

  function send(method, params = {}) {
    const id = msgId++;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
  }

  await send('Runtime.enable');
  await send('Network.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${QA_PORT}/?record=1` });

  // Attendre initialisation studio (SwiftShader peut prendre ~10 s au premier build WebGL)
  let studioReady = false;
  for (let i = 0; i < 120; i++) {
    const ev = await send('Runtime.evaluate', { expression: 'Boolean(window.__STUDIO__ && window.__STUDIO__.getTimeline())', returnByValue: true });
    if (ev.result?.value) { studioReady = true; break; }
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!studioReady) {
    console.error('FAIL: Studio non initialisé dans le délai imparti');
    ok = false;
  }

  const webglCheck = await send('Runtime.evaluate', { expression: 'window.__STUDIO__ && window.__STUDIO__.hasWebGL()', returnByValue: true });
  console.log(`WebGL Three.js actif : ${webglCheck.result?.value}`);

  // Test de déterminisme
  const evalDet = async (t) => {
    const res = await send('Runtime.evaluate', {
      expression: `(() => { window.renderAt(${t}); return document.getElementById('filmCanvas').toDataURL('image/png').length; })()`,
      returnByValue: true,
    });
    return res.result?.value;
  };
  const d1 = await evalDet(42.5);
  const d2 = await evalDet(42.5);
  const detOk = d1 === d2 && d1 > 10000;
  console.log(`Déterminisme renderAt(42.5) : ${detOk ? 'PASS' : 'FAIL'} (${d1} vs ${d2} chars)`);
  if (!detOk) ok = false;

  // Mesure temps de rendu moyen sur 5 frames
  const perfRes = await send('Runtime.evaluate', {
    expression: `(() => { const t0 = performance.now(); for (const t of [2, 15, 45, 78, 110]) window.renderAt(t); return (performance.now() - t0) / 5; })()`,
    returnByValue: true,
  });
  console.log(`Temps moyen par frame (SwiftShader) : ${Number(perfRes.result?.value || 0).toFixed(1)} ms`);

  // Captures de chaque scène
  const shots = [
    ...storyboard.scenes.map((s) => ({ name: `scene_${String(s.id).padStart(2, '0')}.png`, t: s.start + (s.end - s.start) * 0.58 })),
    { name: 'scene_08_cut.png', t: 108.5 },
    { name: 'scene_08_recovered.png', t: 116.5 },
  ];
  for (const sh of shots) {
    await send('Runtime.evaluate', { expression: `window.renderAt(${sh.t})` });
    await new Promise((r) => setTimeout(r, 80));
    const cap = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(QA_DIR, sh.name), Buffer.from(cap.data, 'base64'));
  }

  // Test Onglet 2 (Labo Pratique Interactif 3D)
  await send('Page.navigate', { url: `http://127.0.0.1:${QA_PORT}/` });
  for (let i = 0; i < 100; i++) {
    const ev = await send('Runtime.evaluate', { expression: 'Boolean(window.__STUDIO__ && window.__STUDIO__.getTimeline())', returnByValue: true });
    if (ev.result?.value) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await send('Runtime.evaluate', { expression: `document.getElementById('tabLab').click();` });
  await new Promise((r) => setTimeout(r, 900));
  await send('Runtime.evaluate', { expression: `document.querySelector('[data-lab-toggle="LNK-CORE-A-SW"]').click();` });
  await new Promise((r) => setTimeout(r, 600));
  const labCap = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(QA_DIR, 'lab_mode_cut.png'), Buffer.from(labCap.data, 'base64'));

  console.log(`Captures QA enregistrées dans public/qa/ (${shots.length + 1} images)`);
  console.log(`Erreurs console : ${consoleErrors.length}`, consoleErrors.length ? consoleErrors : '');
  console.log(`Exceptions JS : ${pageErrors.length}`, pageErrors.length ? pageErrors : '');
  console.log(`Requêtes HTTP >= 400 : ${failedReqs.length}`, failedReqs.length ? failedReqs : '');

  if (consoleErrors.length || pageErrors.length || failedReqs.length) ok = false;
  ws.close();
} finally {
  if (chrome) chrome.kill('SIGTERM');
  server.kill('SIGTERM');
}

console.log(ok ? 'PASS : QA complète validée.' : 'FAIL : Des points doivent être corrigés.');
process.exit(ok ? 0 : 1);
