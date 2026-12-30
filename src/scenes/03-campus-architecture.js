// Scène 3 — Architecture Smart Campus UPL : 15 VLANs / 9 groupes / 22 serveurs → VLAN 150 (16 s)
import { easeOutExpo, easeOutBack, P, clamp } from '../lib/ease.js';
import { PALETTE, drawBackdrop, drawGlassCard, drawPill, drawIcon, drawBezierFlow } from '../lib/draw.js';
import { drawSceneHeader } from '../lib/text.js';

export function draw(ctx, w, h, { t, lt, scene, has3D }) {
  const b2 = scene.beats[1];
  const b3 = scene.beats[2];

  drawBackdrop(ctx, w, h, t, { transparent: has3D, accent: PALETTE.primary });
  const veil = ctx.createLinearGradient(0, 0, w * 0.56, 0);
  veil.addColorStop(0, 'rgba(255,255,255,0.92)');
  veil.addColorStop(0.75, 'rgba(255,255,255,0.72)');
  veil.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w * 0.62, h);

  drawSceneHeader(ctx, scene, lt, {
    x: 96,
    y: 112,
    maxWidth: 740,
    titleSize: 70,
    accentWords: ['VLAN', '150'],
    accentColor: PALETTE.primary,
  });

  // Mini-graphe de convergence des groupes vers le VLAN 150
  const groups = [
    { label: 'G01 Routage', ip: 'CORE-A / B', y: 455 },
    { label: 'G03 DHCP HA', ip: 'Kea 01 / 02', y: 545 },
    { label: 'G08 Wi-Fi', ip: 'RADIUS / AP', y: 635 },
    { label: 'G14 IoT Edge', ip: 'Capteurs UPL', y: 725 },
  ];

  const kFocus = easeOutExpo(P(lt, (b2?.lt0 ?? 5.8) - 0.1, (b2?.lt0 ?? 5.8) + 0.7));
  const kSub = easeOutExpo(P(lt, (b3?.lt0 ?? 10.9) - 0.1, (b3?.lt0 ?? 10.9) + 0.65));

  // Hub VLAN 150
  drawGlassCard(ctx, 515, 510, 320, 200, {
    radius: 26,
    alpha: 0.45 + 0.55 * kFocus,
    accentTop: PALETTE.emerald,
    border: 'rgba(16,185,129,0.38)',
  });
  ctx.save();
  ctx.globalAlpha = 0.45 + 0.55 * kFocus;
  drawIcon(ctx, 'shield', 565, 560, 28, PALETTE.emerald);
  ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('VLAN 150 · NOC', 545, 618);
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.primary;
  ctx.fillText('10.10.68.0/24', 545, 656);
  ctx.font = '600 14px "Inter", sans-serif';
  ctx.fillStyle = PALETTE.emeraldDark;
  ctx.fillText('Zone dédiée de supervision', 545, 686);
  ctx.restore();

  groups.forEach((g, i) => {
    const k = easeOutBack(P(lt, 0.35 + i * 0.12, 0.95 + i * 0.12));
    drawBezierFlow(ctx, 360, g.y + 34, 435, g.y + 34, 445, 610, 515, 610, {
      t,
      color: i % 2 === 0 ? PALETTE.primary : PALETTE.emerald,
      packets: 2,
      speed: 0.42 + i * 0.06,
      active: k > 0.4,
    });
    drawGlassCard(ctx, 96, g.y + (1 - k) * 18, 264, 68, { radius: 16, alpha: clamp(k) });
    ctx.save();
    ctx.globalAlpha = clamp(k);
    ctx.font = '700 17px "Inter", sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(g.label, 120, g.y + 28);
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillStyle = PALETTE.subtle;
    ctx.fillText(g.ip, 120, g.y + 50);
    ctx.restore();
  });

  // Ligne de compteurs synthétiques
  drawPill(ctx, 96, 828, '15 VLANs   ·   9 GROUPES D’HÔTES   ·   22 SERVEURS', {
    color: PALETTE.primaryDark,
    bg: PALETTE.primaryWash,
    dot: true,
    dotPulse: lt * 0.8,
    alpha: 0.4 + 0.6 * kSub,
  });
}
