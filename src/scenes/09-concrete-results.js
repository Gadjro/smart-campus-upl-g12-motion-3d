// Scène 9 — Résultats concrets du Groupe 12 (16 s)
import { easeOutBack, easeOutExpo, P, clamp } from '../lib/ease.js';
import { PALETTE, drawBackdrop, drawGlassCard, drawIcon, drawPill } from '../lib/draw.js';
import { drawSceneHeader } from '../lib/text.js';

export function draw(ctx, w, h, { t, lt, scene, has3D }) {
  const b2 = scene.beats[1];
  const b3 = scene.beats[2];

  drawBackdrop(ctx, w, h, t, { transparent: has3D, accent: PALETTE.emerald });
  ctx.fillStyle = has3D ? 'rgba(248, 250, 252, 0.85)' : 'rgba(255,255,255,0)';
  ctx.fillRect(0, 0, w, h);

  drawSceneHeader(ctx, scene, lt, {
    x: w / 2,
    y: 96,
    maxWidth: 1120,
    titleSize: 72,
    align: 'center',
    accentWords: ['prête', 'déployer'],
    accentColor: PALETTE.emerald,
  });

  const cards = [
    {
      icon: 'zap',
      big: '< 5 s',
      title: 'Détection ultra-rapide',
      desc: 'Ping ICMP toutes les 5 s, corrélation GNS3 toutes les 2 s et notifications Telegram ciblées.',
      color: PALETTE.emerald,
      bg: PALETTE.emeraldWash,
    },
    {
      icon: 'git',
      big: '100 %',
      title: 'Docker + GitHub',
      desc: 'Stack Zabbix 7.0 LTS reproductible, scripts Python API JSON-RPC et zéro secret exposé.',
      color: PALETTE.primary,
      bg: PALETTE.primaryWash,
    },
    {
      icon: 'file',
      big: 'PDF + QA',
      title: 'Rapports & preuves',
      desc: 'Documentation technique officielle, plan IP VLAN 150 et captures vérifiées de bout en bout.',
      color: PALETTE.primaryDark,
      bg: PALETTE.primaryWash,
    },
  ];

  const cardW = 540;
  const cardH = 385;
  const gap = 36;
  const startX = (w - (cardW * 3 + gap * 2)) / 2;
  const cardY = 420;

  cards.forEach((c, i) => {
    const tStart = (b2?.lt0 ?? 5.65) - 1.4 + i * 0.22;
    const k = easeOutBack(P(lt, tStart, tStart + 0.65));
    const cx = startX + i * (cardW + gap);
    const cy = cardY + (1 - k) * 34;

    drawGlassCard(ctx, cx, cy, cardW, cardH, {
      radius: 28,
      alpha: 0.25 + 0.75 * clamp(k),
      accentTop: c.color,
    });
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.75 * clamp(k);
    ctx.beginPath();
    ctx.roundRect(cx + 36, cy + 40, 74, 74, 20);
    ctx.fillStyle = c.bg;
    ctx.fill();
    drawIcon(ctx, c.icon, cx + 73, cy + 77, 34, c.color);

    ctx.font = '800 60px "JetBrains Mono", monospace';
    ctx.fillStyle = c.color;
    ctx.fillText(c.big, cx + 36, cy + 190);

    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(c.title, cx + 36, cy + 244);

    ctx.font = '500 20px "Inter", sans-serif';
    ctx.fillStyle = PALETTE.muted;
    const words = c.desc.split(' ');
    let line = '';
    let yy = cy + 286;
    for (const wd of words) {
      const test = line ? `${line} ${wd}` : wd;
      if (ctx.measureText(test).width > cardW - 72 && line) {
        ctx.fillText(line, cx + 36, yy);
        line = wd;
        yy += 29;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, cx + 36, yy);
    ctx.restore();
  });

  const kb = easeOutExpo(P(lt, (b3?.lt0 ?? 10.85) - 0.1, (b3?.lt0 ?? 10.85) + 0.55));
  drawPill(ctx, w / 2, 848, 'GITHUB · Gadjro/smart-campus-upl-g12-noc-zabbix', {
    align: 'center',
    color: PALETTE.primaryDark,
    bg: PALETTE.primaryWash,
    dot: true,
    dotPulse: lt * 0.9,
    alpha: kb,
  });
}
