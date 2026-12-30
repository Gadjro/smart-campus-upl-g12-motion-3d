// Scène 10 — Conclusion, Logo vectoriel animé trait par trait & Signature (14 s)
import { easeOutExpo, P, clamp } from '../lib/ease.js';
import { PALETTE, drawBackdrop, drawBrandLogo, drawGlassCard, drawPill, drawAmbientParticles } from '../lib/draw.js';
import { drawKineticTitle } from '../lib/text.js';

export function draw(ctx, w, h, { t, lt, scene, has3D, reducedMotion }) {
  const b2 = scene.beats[1];

  drawBackdrop(ctx, w, h, t, { transparent: has3D, accent: PALETTE.primary });
  ctx.fillStyle = has3D ? 'rgba(255, 255, 255, 0.84)' : 'rgba(255,255,255,0)';
  ctx.fillRect(0, 0, w, h);
  drawAmbientParticles(ctx, w, h, t, { count: 26, seed: 1010, color: PALETTE.primary, reducedMotion });

  // Logo dessiné trait par trait au centre haut
  const logoProg = easeOutExpo(P(lt, 0.15, 2.1));
  drawBrandLogo(ctx, w / 2 - 86, 152, 172, logoProg, PALETTE.primaryDark, PALETTE.emerald);

  drawPill(ctx, w / 2, 358, scene.kicker, {
    align: 'center',
    color: PALETTE.primary,
    bg: PALETTE.primaryWash,
    dot: true,
    dotPulse: lt * 0.9,
    alpha: easeOutExpo(P(lt, 0.5, 1.0)),
  });

  drawKineticTitle(ctx, 'Supervision NOC Zabbix 7.0', w / 2, 424, lt, {
    t0: 0.7,
    size: 82,
    maxWidth: 1400,
    align: 'center',
    accentWords: ['NOC', '7.0'],
    accentColor: PALETTE.primary,
  });

  // Carte signature épurée des deux auteurs
  const ks = easeOutExpo(P(lt, (b2?.lt0 ?? 7.05) - 0.8, (b2?.lt0 ?? 7.05) + 0.1));
  drawGlassCard(ctx, w / 2 - 520, 560 + (1 - ks) * 26, 1040, 210, {
    radius: 30,
    alpha: 0.35 + 0.65 * clamp(ks),
    accentTop: PALETTE.emerald,
  });

  ctx.save();
  ctx.globalAlpha = 0.35 + 0.65 * clamp(ks);
  ctx.textAlign = 'center';
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.emeraldDark;
  ctx.fillText('RÉALISÉ PAR LE GROUPE 12 · LICENCE 3 R&T · UTT LOKO', w / 2, 616);

  ctx.font = '800 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('DJAKO GADJRO MARC ANDRE  &  TARNAGDA MARIAM', w / 2, 676);

  ctx.font = '600 19px "Inter", sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Zabbix 7.0 LTS  ·  Laboratoire GNS3 v3  ·  Bot Telegram Temps Réel', w / 2, 728);
  ctx.restore();

  drawPill(ctx, w / 2, 822, 'SMART CAMPUS UPL · MERCI POUR VOTRE ATTENTION', {
    align: 'center',
    color: PALETTE.emeraldDark,
    bg: PALETTE.emeraldWash,
    border: 'rgba(16,185,129,0.28)',
    dot: true,
    dotPulse: lt * 0.8,
    alpha: ks,
  });
}
