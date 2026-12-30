// Scène 7 — Le Bot Telegram NOC Temps Réel & Diagnostic 2 s (16 s)
import { easeOutExpo, easeOutBack, P, clamp } from '../lib/ease.js';
import { PALETTE, drawBackdrop, drawGlassCard, drawPill, drawIcon } from '../lib/draw.js';
import { drawSceneHeader } from '../lib/text.js';

export function draw(ctx, w, h, { t, lt, scene, has3D }) {
  const b2 = scene.beats[1];
  const b3 = scene.beats[2];

  drawBackdrop(ctx, w, h, t, { transparent: has3D, accent: PALETTE.primary });
  const veil = ctx.createLinearGradient(0, 0, w * 0.56, 0);
  veil.addColorStop(0, 'rgba(255,255,255,0.95)');
  veil.addColorStop(0.75, 'rgba(255,255,255,0.75)');
  veil.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w * 0.62, h);

  drawSceneHeader(ctx, scene, lt, {
    x: 96,
    y: 112,
    maxWidth: 740,
    titleSize: 70,
    accentWords: ['diagnostic', 'poche'],
    accentColor: PALETTE.primary,
  });

  // Cycle 2 secondes illustré
  const kEngine = easeOutExpo(P(lt, (b2?.lt0 ?? 5.75) - 0.15, (b2?.lt0 ?? 5.75) + 0.55));
  drawPill(ctx, 96, 444, 'CORRÉLATION ZABBIX + API GNS3 TOUTES LES 2 SECONDES', {
    color: PALETTE.primary,
    bg: PALETTE.primaryWash,
    dot: true,
    dotPulse: lt * 1.4,
    alpha: 0.35 + 0.65 * kEngine,
  });

  // 3 cartes de diagnostic intelligent distinctes (beat 3)
  const causes = [
    {
      icon: 'unlink',
      title: 'Câble coupé',
      desc: 'Identifie exactement les deux ports et équipements impactés.',
      badge: 'L1 / L2 LINK DOWN',
      color: PALETTE.coral,
    },
    {
      icon: 'router',
      title: 'Routeur éteint',
      desc: 'Détecte l’arrêt ou la suspension d’un nœud dans GNS3.',
      badge: 'NODE STOPPED',
      color: PALETTE.primary,
    },
    {
      icon: 'layers',
      title: 'Panne en cascade',
      desc: 'Évite le bruit d’alertes en remontant la cause racine unique.',
      badge: 'ROOT CAUSE',
      color: PALETTE.emeraldDark,
    },
  ];

  const tCauses = b3?.lt0 ?? 10.85;
  causes.forEach((c, i) => {
    const k = easeOutBack(P(lt, tCauses - 0.7 + i * 0.16, tCauses - 0.05 + i * 0.16));
    const cy = 508 + i * 116 + (1 - k) * 20;
    drawGlassCard(ctx, 96, cy, 720, 98, {
      radius: 20,
      alpha: 0.25 + 0.75 * clamp(k),
      accentTop: c.color,
    });
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.75 * clamp(k);
    drawIcon(ctx, c.icon, 144, cy + 49, 28, c.color);
    ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(c.title, 184, cy + 38);
    ctx.font = '500 17px "Inter", sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(c.desc, 184, cy + 68);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = c.color;
    ctx.textAlign = 'right';
    ctx.fillText(c.badge, 788, cy + 40);
    ctx.restore();
  });

  if (!has3D) {
    // Repli UI Telegram si WebGL indisponible
    drawGlassCard(ctx, 1140, 160, 440, 760, { radius: 44, fill: PALETTE.ink, border: PALETTE.primaryDark });
    drawGlassCard(ctx, 1160, 182, 400, 716, { radius: 34, fill: PALETTE.surface, shadow: false });
    drawIcon(ctx, 'send', 1360, 320, 64, PALETTE.primary);
  }
}
