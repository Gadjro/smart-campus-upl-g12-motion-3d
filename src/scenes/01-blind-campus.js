// Scène 1 — Accroche : Le campus connecté, sans visibilité (10 s)
import { easeOutExpo, easeOutBack, P, clamp } from '../lib/ease.js';
import { PALETTE, drawBackdrop, drawGlassCard, drawPill, drawIcon, drawAmbientParticles, drawBezierFlow } from '../lib/draw.js';
import { drawSceneHeader } from '../lib/text.js';

export function draw(ctx, w, h, { t, lt, scene, has3D, reducedMotion }) {
  const b1 = scene.beats[0];
  const b2 = scene.beats[1];
  const isOutage = lt >= (b2 ? b2.lt0 + 0.3 : 5.8);
  const accent = isOutage ? PALETTE.coral : PALETTE.emerald;

  drawBackdrop(ctx, w, h, t, { transparent: has3D, accent: isOutage ? PALETTE.coral : PALETTE.primary });
  drawAmbientParticles(ctx, w, h, t, { count: 22, seed: 101, color: isOutage ? PALETTE.coral : PALETTE.primary, reducedMotion });

  // Léger voile éditorial gauche pour contraster le titre face au rack 3D
  const veil = ctx.createLinearGradient(0, 0, w * 0.56, 0);
  veil.addColorStop(0, 'rgba(255,255,255,0.92)');
  veil.addColorStop(0.75, 'rgba(255,255,255,0.72)');
  veil.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w * 0.62, h);

  drawSceneHeader(ctx, scene, lt, {
    x: 96,
    y: 120,
    maxWidth: 760,
    titleSize: 78,
    accentWords: ['visibilité', 'sans'],
    accentColor: isOutage ? PALETTE.coral : PALETTE.primary,
    kickerColor: isOutage ? PALETTE.coralDark : PALETTE.primary,
    kickerBg: isOutage ? PALETTE.coralWash : PALETTE.primaryWash,
    kickerBorder: isOutage ? 'rgba(239,68,68,0.28)' : 'rgba(37,99,235,0.2)',
  });

  // 3 indicateurs campus qui passent au corail lors du blackout (beat 2)
  const metrics = [
    { icon: 'server', label: 'Serveurs critiques', value: isOutage ? 'ALERTE' : '22 / 22', sub: 'Production campus' },
    { icon: 'layers', label: 'VLANs actifs', value: isOutage ? 'AVEUGLE' : '15 VLANs', sub: 'Étudiants & Profs' },
    { icon: 'activity', label: 'Supervision', value: isOutage ? 'AUCUNE' : 'En attente', sub: 'Avant le NOC G12' },
  ];

  const cardY = 540;
  metrics.forEach((m, i) => {
    const k = easeOutBack(P(lt, (b1?.lt0 ?? 0.4) + i * 0.14, (b1?.lt0 ?? 0.4) + 0.6 + i * 0.14));
    const cx = 96 + i * 246;
    const cy = cardY + (1 - k) * 32;
    drawGlassCard(ctx, cx, cy, 228, 176, {
      radius: 22,
      alpha: clamp(k),
      border: isOutage ? 'rgba(239,68,68,0.35)' : PALETTE.border,
      accentTop: isOutage ? PALETTE.coral : PALETTE.primary,
    });
    ctx.save();
    ctx.globalAlpha = clamp(k);
    drawIcon(ctx, isOutage && i === 2 ? 'alert' : m.icon, cx + 38, cy + 44, 28, isOutage ? PALETTE.coral : PALETTE.primary);
    ctx.font = '800 30px "JetBrains Mono", monospace';
    ctx.fillStyle = isOutage ? PALETTE.coralDark : PALETTE.ink;
    ctx.textAlign = 'left';
    ctx.fillText(m.value, cx + 22, cy + 104);
    ctx.font = '700 16px "Inter", sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(m.label, cx + 22, cy + 134);
    ctx.font = '500 14px "Inter", sans-serif';
    ctx.fillStyle = PALETTE.subtle;
    ctx.fillText(m.sub, cx + 22, cy + 156);
    ctx.restore();
  });

  // Badge d'alerte discret lors du blackout
  if (isOutage) {
    const kb = easeOutExpo(P(lt, (b2?.lt0 ?? 5.55) + 0.3, (b2?.lt0 ?? 5.55) + 0.75));
    drawPill(ctx, 96, 756 + (1 - kb) * 14, 'INCIDENT INCONNU — PERSONNE N’EST ALERTÉ', {
      color: PALETTE.coralDark,
      bg: PALETTE.coralWash,
      border: 'rgba(239,68,68,0.32)',
      dot: true,
      dotPulse: lt * 2.1,
      alpha: kb,
    });
  }

  // Repli graphique vectoriel élégant uniquement si WebGL indisponible
  if (!has3D) {
    drawGlassCard(ctx, 1020, 180, 780, 680, { radius: 32, accentTop: accent });
    drawBezierFlow(ctx, 1180, 360, 1340, 260, 1520, 260, 1660, 360, { t, color: accent, active: !isOutage });
    drawBezierFlow(ctx, 1180, 520, 1360, 440, 1500, 600, 1660, 520, { t, color: accent, active: !isOutage });
    drawIcon(ctx, isOutage ? 'unlink' : 'router', 1410, 440, 96, accent);
  }
}
