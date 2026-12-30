// Orchestrateur principal — Film Motion 3D (renderAt(t) déterministe) + Labo Interactif 3D
import { buildTimeline, getSceneAt, getActiveBeat } from './engine/timeline.js';
import { applyTransitionMask, TRANSITION_DUR } from './engine/transitions.js';
import { drawLiveCaption } from './lib/text.js';
import { PALETTE } from './lib/draw.js';
import { NocScene3D } from './three/scene3d.js';
import { AudioPlayer } from './audio/player.js';
import { BrowserRecorder } from './export/recorder.js';
import { InteractiveLabController } from './lab/lab.js';

import * as s01 from './scenes/01-blind-campus.js';
import * as s02 from './scenes/02-sla-objective.js';
import * as s03 from './scenes/03-campus-architecture.js';
import * as s04 from './scenes/04-docker-noc-stack.js';
import * as s05 from './scenes/05-four-mechanisms.js';
import * as s06 from './scenes/06-gns3-bridge.js';
import * as s07 from './scenes/07-telegram-bot.js';
import * as s08 from './scenes/08-live-outage-demo.js';
import * as s09 from './scenes/09-concrete-results.js';
import * as s10 from './scenes/10-outro-signature.js';

const SCENE_MODULES = { 1: s01, 2: s02, 3: s03, 4: s04, 5: s05, 6: s06, 7: s07, 8: s08, 9: s09, 10: s10 };
const WIDTH = 1920;
const HEIGHT = 1080;
const REDUCED_MOTION = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const params = new URLSearchParams(window.location.search);
const RECORD_MODE = params.get('record') === '1';

const filmCanvas = document.getElementById('filmCanvas');
const ctx = filmCanvas.getContext('2d');
filmCanvas.width = WIDTH;
filmCanvas.height = HEIGHT;

// Canvas WebGL hors écran pour le rendu 3D composité proprement dans filmCanvas (export & déterminisme)
const webglCanvas = document.createElement('canvas');
webglCanvas.width = WIDTH;
webglCanvas.height = HEIGHT;
let noc3d = null;
try {
  noc3d = new NocScene3D(webglCanvas, { interactive: false, width: WIDTH, height: HEIGHT });
} catch {
  noc3d = null;
}

const audioPlayer = new AudioPlayer();
const recorder = new BrowserRecorder(filmCanvas, audioPlayer);

let timeline = null;
let playing = false;
let currentTime = 0;
let lastRafTs = null;
let showCaptions = true;
let activeTab = 'film';
let labController = null;

// UI refs
const btnPlay = document.getElementById('btnPlay');
const btnRestart = document.getElementById('btnRestart');
const btnSubs = document.getElementById('btnSubs');
const btnMute = document.getElementById('btnMute');
const btnFullscreen = document.getElementById('btnFullscreen');
const btnExport = document.getElementById('btnExport');
const scrub = document.getElementById('scrub');
const timeReadout = document.getElementById('timeReadout');
const sceneReadout = document.getElementById('sceneReadout');
const sceneChips = document.getElementById('sceneChips');
const audioBanner = document.getElementById('audioBanner');
const tabFilm = document.getElementById('tabFilm');
const tabLab = document.getElementById('tabLab');
const viewFilm = document.getElementById('viewFilm');
const viewLab = document.getElementById('viewLab');

function fmtTime(s) {
  const sec = Math.max(0, Math.floor(s));
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function drawSceneLayer(targetCtx, sceneObj, lt, p, t) {
  const mod = SCENE_MODULES[sceneObj.id];
  if (!mod) return;
  const has3D = Boolean(noc3d?.ready);
  if (has3D) {
    // Fond neutre puis rendu WebGL Three.js composité
    const g = targetCtx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    g.addColorStop(0, PALETTE.bg);
    g.addColorStop(0.55, PALETTE.surface);
    g.addColorStop(1, '#EFF6FF');
    targetCtx.fillStyle = g;
    targetCtx.fillRect(0, 0, WIDTH, HEIGHT);
    noc3d.renderFilm({ t, sceneId: sceneObj.id, lt, p });
    targetCtx.drawImage(webglCanvas, 0, 0, WIDTH, HEIGHT);
  }
  mod.draw(targetCtx, WIDTH, HEIGHT, { t, lt, p, scene: sceneObj, has3D, reducedMotion: REDUCED_MOTION });
}

// Fonction pure déterministe : appelée par la boucle rAF, le scrub, QA et export
function renderAt(t) {
  if (!timeline) return;
  const clamped = Math.max(0, Math.min(timeline.total, t));
  currentTime = clamped;
  const info = getSceneAt(timeline, clamped);
  const { scene, prev, lt, p } = info;

  ctx.save();
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  const inTransition = prev && scene.transitionIn !== 'none' && lt < TRANSITION_DUR;
  if (inTransition) {
    const trP = lt / TRANSITION_DUR;
    // Scène sortante légèrement réduite
    ctx.save();
    const sc = 1 - 0.045 * trP;
    ctx.translate(WIDTH / 2, HEIGHT / 2);
    ctx.scale(sc, sc);
    ctx.translate(-WIDTH / 2, -HEIGHT / 2);
    drawSceneLayer(ctx, prev, prev.dur, 1, clamped);
    ctx.restore();

    const finishMask = applyTransitionMask(
      ctx,
      WIDTH,
      HEIGHT,
      scene.transitionIn,
      trP,
      REDUCED_MOTION,
      scene.id === 8 ? PALETTE.coral : PALETTE.primary
    );
    drawSceneLayer(ctx, scene, lt, p, clamped);
    finishMask();
  } else {
    drawSceneLayer(ctx, scene, lt, p, clamped);
  }

  // Sous-titre dynamique synchronisé
  const activeBeat = getActiveBeat(timeline, clamped);
  if (showCaptions && activeBeat?.beat?.voice) {
    drawLiveCaption(ctx, activeBeat.beat.voice, WIDTH, HEIGHT, true);
  }

  // Barre de progression discrète en bas du cadre (masquée en mode export)
  if (!RECORD_MODE) {
    ctx.fillStyle = 'rgba(15,23,42,0.08)';
    ctx.fillRect(0, HEIGHT - 5, WIDTH, 5);
    ctx.fillStyle = scene.id === 8 && lt >= 1.6 && lt < 12.2 ? PALETTE.coral : PALETTE.primary;
    ctx.fillRect(0, HEIGHT - 5, WIDTH * (clamped / timeline.total), 5);
  }

  ctx.restore();

  // Mise à jour UI
  if (scrub) scrub.value = String((clamped / timeline.total) * 1000);
  if (timeReadout) timeReadout.textContent = `${fmtTime(clamped)} / ${fmtTime(timeline.total)}`;
  if (sceneReadout) sceneReadout.textContent = `S${String(scene.id).padStart(2, '0')} · ${scene.kicker}`;

  document.querySelectorAll('.scene-chip').forEach((el) => {
    el.classList.toggle('active', Number(el.dataset.id) === scene.id);
  });
}

window.renderAt = renderAt;
window.__STUDIO__ = {
  getTimeline: () => timeline,
  hasWebGL: () => Boolean(noc3d?.ready),
  setCaptions: (v) => { showCaptions = Boolean(v); renderAt(currentTime); },
};

function tick(ts) {
  if (activeTab === 'lab' && labController) {
    labController.renderFrame(ts / 1000);
  }
  if (activeTab === 'film' && playing && timeline) {
    if (lastRafTs === null) lastRafTs = ts;
    const dt = Math.min(0.1, (ts - lastRafTs) / 1000);
    lastRafTs = ts;
    const next = currentTime + dt;
    if (next >= timeline.total) {
      renderAt(timeline.total);
      setPlaying(false);
      if (recorder.recording) recorder.stop();
    } else {
      renderAt(next);
      const info = getSceneAt(timeline, next);
      audioPlayer.sync(next, info.scene, getActiveBeat(timeline, next), true);
    }
  } else {
    lastRafTs = ts;
  }
  requestAnimationFrame(tick);
}

function setPlaying(v) {
  playing = v;
  lastRafTs = null;
  if (btnPlay) btnPlay.textContent = v ? 'Pause' : 'Lecture';
  if (v) audioPlayer.start(currentTime);
  else audioPlayer.pause();
}

function switchTab(tab) {
  activeTab = tab;
  tabFilm.classList.toggle('active', tab === 'film');
  tabLab.classList.toggle('active', tab === 'lab');
  viewFilm.hidden = tab !== 'film';
  viewLab.hidden = tab !== 'lab';
  if (tab === 'lab') {
    setPlaying(false);
    if (!labController) {
      labController = new InteractiveLabController({
        canvas: document.getElementById('labCanvas'),
        statusHost: document.getElementById('labStatusPill'),
        zabbixHost: document.getElementById('labZabbixBody'),
        telegramHost: document.getElementById('labTelegramBody'),
        logHost: document.getElementById('labEventsBody'),
        onSfx: (kind) => {
          if (audioPlayer.muted) return;
          if (kind === 'alert') audioPlayer.synth.playAlert();
          else audioPlayer.synth.playRecovery();
        },
      });
      document.querySelectorAll('[data-lab-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => labController.toggleTarget(btn.dataset.labToggle));
      });
      document.getElementById('btnLabReset')?.addEventListener('click', () => labController.resetAll());
      document.getElementById('btnLabSim')?.addEventListener('click', (e) => {
        e.currentTarget.classList.add('active');
        document.getElementById('btnLabLive')?.classList.remove('active');
        labController.setMode('sim');
      });
      document.getElementById('btnLabLive')?.addEventListener('click', (e) => {
        e.currentTarget.classList.add('active');
        document.getElementById('btnLabSim')?.classList.remove('active');
        labController.setMode('live');
      });
      window.addEventListener('resize', () => labController?.resize());
    }
    setTimeout(() => labController?.resize(), 30);
  }
}

async function init() {
  if (RECORD_MODE) document.body.classList.add('record-mode');

  const sbRes = await fetch('./storyboard.json');
  const storyboard = await sbRes.json();

  let audioTimeline = null;
  try {
    const tlRes = await fetch('./public/audio/timeline.json');
    if (tlRes.ok) audioTimeline = await tlRes.json();
  } catch {
    audioTimeline = null;
  }

  timeline = buildTimeline(storyboard, audioTimeline);
  const audioStatus = await audioPlayer.loadStudioAssets(timeline);

  if (audioBanner) {
    if (audioStatus.hasStudioMix || audioStatus.hasStudioVoices) {
      audioBanner.textContent = 'Audio studio chargé (voix synchronisées + musique ambient)';
      audioBanner.classList.add('studio');
    } else {
      audioBanner.textContent = 'Aperçu audio navigateur (speechSynthesis fr-FR + musique Web Audio douce) — non enregistrable';
    }
  }

  // Chips de navigation par scène
  if (sceneChips) {
    sceneChips.innerHTML = timeline.scenes
      .map((s) => `<button class="scene-chip" data-id="${s.id}" data-start="${s.start}">S${String(s.id).padStart(2, '0')}</button>`)
      .join('');
    sceneChips.querySelectorAll('.scene-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = Number(btn.dataset.start);
        audioPlayer.seek(st);
        renderAt(st + 0.05);
      });
    });
  }

  // Attendre les polices avant la première image (Loi 4)
  if (document.fonts?.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]);
  }

  // Bind controls
  btnPlay?.addEventListener('click', () => setPlaying(!playing));
  btnRestart?.addEventListener('click', () => {
    audioPlayer.seek(0);
    renderAt(0);
    setPlaying(true);
  });
  btnSubs?.addEventListener('click', () => {
    showCaptions = !showCaptions;
    btnSubs.classList.toggle('active', showCaptions);
    renderAt(currentTime);
  });
  btnMute?.addEventListener('click', () => {
    const next = !audioPlayer.muted;
    audioPlayer.setMuted(next);
    btnMute.textContent = next ? 'Son coupé' : 'Son actif';
  });
  scrub?.addEventListener('input', () => {
    const t = (Number(scrub.value) / 1000) * timeline.total;
    audioPlayer.seek(t);
    renderAt(t);
  });
  btnExport?.addEventListener('click', () => {
    if (recorder.recording) {
      recorder.stop();
      setPlaying(false);
      btnExport.textContent = 'Exporter vidéo';
      return;
    }
    audioPlayer.seek(0);
    renderAt(0);
    btnExport.textContent = 'Arrêter export';
    recorder.start({
      fps: 60,
      onDone: ({ ext, sizeMB }) => {
        btnExport.textContent = 'Exporter vidéo';
        if (audioBanner) audioBanner.textContent = `Export terminé : smartcampus_g12_noc_16x9.${ext} (${sizeMB} Mo)`;
      },
    });
    setPlaying(true);
  });

  // Dimensionnement exact 16:9 dans .stage-wrap (garanti 0 débordement sous Firefox/Chrome/Safari)
  const stageWrap = document.querySelector('.stage-wrap');
  function fitFilmCanvas() {
    if (RECORD_MODE || !stageWrap) return;
    const style = getComputedStyle(stageWrap);
    const padX = parseFloat(style.paddingLeft || 0) + parseFloat(style.paddingRight || 0);
    const padY = parseFloat(style.paddingTop || 0) + parseFloat(style.paddingBottom || 0);
    const availW = Math.max(160, stageWrap.clientWidth - padX);
    const availH = Math.max(90, stageWrap.clientHeight - padY);
    const ratio = WIDTH / HEIGHT;
    let cw = availW;
    let ch = cw / ratio;
    if (ch > availH) {
      ch = availH;
      cw = ch * ratio;
    }
    filmCanvas.style.width = `${Math.floor(cw)}px`;
    filmCanvas.style.height = `${Math.floor(ch)}px`;
  }
  if (stageWrap && 'ResizeObserver' in window) {
    new ResizeObserver(fitFilmCanvas).observe(stageWrap);
  }
  window.addEventListener('resize', fitFilmCanvas);
  document.addEventListener('fullscreenchange', () => {
    setTimeout(fitFilmCanvas, 50);
    if (btnFullscreen) btnFullscreen.textContent = document.fullscreenElement ? 'Quitter plein écran' : 'Plein écran';
  });

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      viewFilm?.requestFullscreen?.();
    }
  }
  btnFullscreen?.addEventListener('click', toggleFullscreen);

  tabFilm?.addEventListener('click', () => {
    switchTab('film');
    setTimeout(fitFilmCanvas, 30);
  });
  tabLab?.addEventListener('click', () => switchTab('lab'));

  // Raccourcis clavier (Loi 5 / Accessibilité)
  window.addEventListener('keydown', (e) => {
    if (activeTab !== 'film' || ['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      setPlaying(!playing);
    } else if (e.code === 'ArrowRight') {
      const next = Math.min(timeline.total, currentTime + 5);
      audioPlayer.seek(next);
      renderAt(next);
    } else if (e.code === 'ArrowLeft') {
      const prev = Math.max(0, currentTime - 5);
      audioPlayer.seek(prev);
      renderAt(prev);
    } else if (e.key.toLowerCase() === 's') {
      showCaptions = !showCaptions;
      btnSubs?.classList.toggle('active', showCaptions);
      renderAt(currentTime);
    } else if (e.key.toLowerCase() === 'f') {
      toggleFullscreen();
    }
  });

  fitFilmCanvas();
  renderAt(0);
  requestAnimationFrame(tick);
}

init();
