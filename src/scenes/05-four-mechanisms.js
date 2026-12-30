// Scène 5 — Les 4 mécanismes de supervision (16 s)
import { easeOutExpo, easeOutBack, P, clamp } from '../lib/ease.js';
import { PALETTE, drawBackdrop, drawGlassCard, drawIcon, drawProgressBar, drawSparkline } from '../lib/draw.js';
import { drawSceneHeader } from '../lib/text.js';

export function draw(ctx, w, h, { t, lt, scene, has3D }) {
  drawBackdrop(ctx, w, h, t, { transparent: has3D, accent: PALETTE.primary });
  ctx.fillStyle = has3D ? 'rgba(248, 250, 252, 0.84)' : 'rgba(255,255,255,0)';
  ctx.fillRect(0, 0, w, h);

  drawSceneHeader(ctx, scene, lt, {
    x: w / 2,
    y: 118,
    maxWidth: 1500,
    titleSize: 70,
    align: 'center',
    accentWords: ['Quatre', 'mécanismes'],
    accentColor: PALETTE.primary,
  });

  const beats = scene.beats;
  const items = [
    {
      icon: 'activity',
      tag: '5 s',
      title: 'ICMP Ping',
      desc: 'Vérifie la vie et mesure la latence exacte de chaque routeur et switch.',
      metric: '0,8 ms moy.',
      color: PALETTE.emerald,
      t0: beats[1]?.lt0 ?? 4.35,
    },
    {
      icon: 'cpu',
      tag: 'AGENT 2',
      title: 'Zabbix Agent 2',
      desc: 'Collecte CPU, mémoire RAM, charge système et espace disque des serveurs.',
      metric: 'CPU 18 % · OK',
      color: PALETTE.primary,
      t0: beats[2]?.lt0 ?? 8.25,
    },
    {
      icon: 'lock',
      tag: 'AES-128',
      title: 'SNMPv3 authPriv',
      desc: 'Chiffre intégralement la supervision des interfaces routeurs et switches.',
      metric: 'Chiffrement actif',
      color: PALETTE.primaryDark,
      t0: beats[3]?.lt0 ?? 12.05,
    },
    {
      icon: 'radar',
      tag: 'AUTO',
      title: 'Network Discovery',
      desc: 'Scanne le réseau et intègre automatiquement chaque nouvel équipement détecté.',
      metric: '10.10.0.0/16',
      color: PALETTE.emeraldDark,
      t0: (beats[3]?.lt0 ?? 12.05) + 0.35,
    },
  ];

  const cardW = 408;
  const cardH = 445;
  const gap = 28;
  const startX = (w - (cardW * 4 + gap * 3)) / 2;
  const cardY = 398;

  items.forEach((it, i) => {
    const enter = easeOutBack(P(lt, 0.35 + i * 0.1, 0.9 + i * 0.1));
    const focus = easeOutExpo(P(lt, it.t0 - 0.15, it.t0 + 0.5));
    const activeGlow = lt >= it.t0 - 0.15 && (i === items.length - 1 || lt < (items[i + 1].t0 - 0.15));
    const cx = startX + i * (cardW + gap);
    const cy = cardY + (1 - enter) * 34 - (activeGlow ? 12 : 0);

    drawGlassCard(ctx, cx, cy, cardW, cardH, {
      radius: 26,
      alpha: clamp(enter),
      border: activeGlow ? it.color : PALETTE.border,
      borderWidth: activeGlow ? 2 : 1.25,
      accentTop: it.color,
    });

    ctx.save();
    ctx.globalAlpha = clamp(enter);
    // Icône dans pastille
    ctx.beginPath();
    ctx.roundRect(cx + 30, cy + 36, 68, 68, 18);
    ctx.fillStyle = it.color === PALETTE.emerald || it.color === PALETTE.emeraldDark ? PALETTE.emeraldWash : PALETTE.primaryWash;
    ctx.fill();
    drawIcon(ctx, it.icon, cx + 64, cy + 70, 32, it.color);

    // Tag coin haut droit
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = it.color;
    ctx.textAlign = 'right';
    ctx.fillText(it.tag, cx + cardW - 30, cy + 62);

    ctx.textAlign = 'left';
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(it.title, cx + 30, cy + 150);

    ctx.font = '500 19px "Inter", sans-serif';
    ctx.fillStyle = PALETTE.muted;
    const words = it.desc.split(' ');
    let line = '';
    let yy = cy + 194;
    for (const wd of words) {
      const test = line ? `${line} ${wd}` : wd;
      if (ctx.measureText(test).width > cardW - 60 && line) {
        ctx.fillText(line, cx + 30, yy);
        line = wd;
        yy += 27;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, cx + 30, yy);

    // Micro visualisation dédiée
    if (i === 0) {
      drawSparkline(ctx, cx + 30, cy + 300, cardW - 60, 68, t, { color: PALETTE.emerald, seed: 51 });
    } else {
      drawProgressBar(ctx, cx + 30, cy + 332, cardW - 60, 12, 0.35 + 0.55 * focus, it.color);
    }

    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.fillStyle = it.color;
    ctx.fillText(it.metric, cx + 30, cy + 404);
    ctx.restore();
  });
}
