// Scène 2 — Objectif : Visibilité & SLA 99,9 % (12 s)
import { easeOutExpo, P, clamp, lerp } from '../lib/ease.js';
import { PALETTE, drawBackdrop, drawGlassCard, drawPill, drawIcon, drawAmbientParticles, drawSparkline } from '../lib/draw.js';
import { drawSceneHeader } from '../lib/text.js';

export function draw(ctx, w, h, { t, lt, scene, has3D, reducedMotion }) {
  const b1 = scene.beats[0];
  const b2 = scene.beats[1];

  // Léger voile pour mettre en avant la jauge SLA héros
  drawBackdrop(ctx, w, h, t, { transparent: has3D, accent: PALETTE.emerald });
  ctx.fillStyle = has3D ? 'rgba(248, 250, 252, 0.80)' : 'rgba(255,255,255,0)';
  ctx.fillRect(0, 0, w, h);
  drawAmbientParticles(ctx, w, h, t, { count: 20, seed: 202, color: PALETTE.emerald, reducedMotion });

  drawSceneHeader(ctx, scene, lt, {
    x: 96,
    y: 120,
    maxWidth: 740,
    titleSize: 76,
    accentWords: ['99,9', 'disponibilité'],
    accentColor: PALETTE.emerald,
    kickerColor: PALETTE.emeraldDark,
    kickerBg: PALETTE.emeraldWash,
    kickerBorder: 'rgba(16,185,129,0.28)',
  });

  // Carte héroïque Jauge SLA circulaire à droite
  const kCard = easeOutExpo(P(lt, 0.2, 0.85));
  const cx = 1360;
  const cy = 505;
  drawGlassCard(ctx, 980, 175, 760, 680, {
    radius: 32,
    alpha: kCard,
    accentTop: PALETTE.emerald,
  });

  const slaProg = easeOutExpo(P(lt, (b1?.lt0 ?? 0.6), (b1?.lt0 ?? 0.6) + 3.2));
  const slaVal = lerp(94.2, 99.9, slaProg);
  const ringR = 178;

  ctx.save();
  ctx.globalAlpha = kCard;
  // Fond anneau
  ctx.beginPath();
  ctx.arc(cx, cy - 35, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(15,23,42,0.07)';
  ctx.lineWidth = 22;
  ctx.stroke();

  // Arc actif émeraude
  const sweep = (slaVal / 100) * Math.PI * 2;
  ctx.beginPath();
  ctx.arc(cx, cy - 35, ringR, -Math.PI / 2, -Math.PI / 2 + sweep);
  ctx.strokeStyle = PALETTE.emerald;
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Compteur SLA
  ctx.font = '800 84px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${slaVal.toFixed(1).replace('.', ',')} %`, cx, cy - 48);

  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.emeraldDark;
  ctx.fillText('OBJECTIF SLA · SMART CAMPUS', cx, cy + 16);

  // Sparkline latence en bas de carte
  drawSparkline(ctx, 1052, 690, 616, 110, t, {
    color: PALETTE.emerald,
    seed: 19,
    label: 'LATENCE MOYENNE RÉSEAU · 0,8 ms',
  });
  ctx.restore();

  // 2 cartes à gauche : < 5 s détection & budget d'indisponibilité
  const kB2 = easeOutExpo(P(lt, (b2?.lt0 ?? 6.1) - 0.1, (b2?.lt0 ?? 6.1) + 0.65));
  drawGlassCard(ctx, 96, 515 + (1 - kCard) * 20, 360, 220, { radius: 24, alpha: kCard, accentTop: PALETTE.primary });
  ctx.save();
  ctx.globalAlpha = kCard;
  drawIcon(ctx, 'clock', 148, 568, 28, PALETTE.primary);
  ctx.font = '800 44px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.primaryDark;
  ctx.fillText('43 min', 128, 646);
  ctx.font = '700 18px "Inter", sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('Interruption max / mois', 128, 682);
  ctx.font = '500 15px "Inter", sans-serif';
  ctx.fillStyle = PALETTE.subtle;
  ctx.fillText('Tolérance SLA 99,9 %', 128, 708);
  ctx.restore();

  drawGlassCard(ctx, 486, 515 + (1 - kB2) * 28, 360, 220, { radius: 24, alpha: 0.28 + 0.72 * kB2, accentTop: PALETTE.emerald });
  ctx.save();
  ctx.globalAlpha = 0.28 + 0.72 * kB2;
  drawIcon(ctx, 'zap', 538, 568, 28, PALETTE.emerald);
  ctx.font = '800 44px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.emeraldDark;
  ctx.fillText('< 5 s', 518, 646);
  ctx.font = '700 18px "Inter", sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('Détection proactive', 518, 682);
  ctx.font = '500 15px "Inter", sans-serif';
  ctx.fillStyle = PALETTE.subtle;
  ctx.fillText('Avant les appels utilisateurs', 518, 708);
  ctx.restore();

  drawPill(ctx, 96, 780, 'ICMP 5 s  ·  TRAPPER GNS3 2 s  ·  ALERTE MOBILE', {
    color: PALETTE.primary,
    bg: PALETTE.primaryWash,
    dot: true,
    dotPulse: lt * 0.9,
    alpha: kB2,
  });
}
