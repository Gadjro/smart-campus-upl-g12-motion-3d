// Scène 6 — Connexion réelle au laboratoire GNS3 v3 (16 s)
import { easeOutExpo, easeOutBack, P, clamp } from '../lib/ease.js';
import { PALETTE, drawBackdrop, drawGlassCard, drawPill, drawIcon, drawBezierFlow } from '../lib/draw.js';
import { drawSceneHeader } from '../lib/text.js';

export function draw(ctx, w, h, { t, lt, scene, has3D }) {
  const b2 = scene.beats[1];
  const b3 = scene.beats[2];

  drawBackdrop(ctx, w, h, t, { transparent: has3D, accent: PALETTE.primary });
  const veil = ctx.createLinearGradient(0, 0, w * 0.56, 0);
  veil.addColorStop(0, 'rgba(255,255,255,0.94)');
  veil.addColorStop(0.76, 'rgba(255,255,255,0.72)');
  veil.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w * 0.62, h);

  drawSceneHeader(ctx, scene, lt, {
    x: 96,
    y: 112,
    maxWidth: 740,
    titleSize: 70,
    accentWords: ['vraie', 'topologie'],
    accentColor: PALETTE.primary,
  });

  // Schéma vectoriel décomposé de la topologie GNS3 connectée au pont NOC-Zabbix-G12
  const kOspf = easeOutExpo(P(lt, (b2?.lt0 ?? 5.75) - 0.15, (b2?.lt0 ?? 5.75) + 0.6));
  const kBridge = easeOutExpo(P(lt, (b3?.lt0 ?? 10.95) - 0.15, (b3?.lt0 ?? 10.95) + 0.6));

  drawGlassCard(ctx, 96, 445, 735, 360, { radius: 28, accentTop: PALETTE.primary });

  // Nœuds GNS3
  const nodes = [
    { id: 'CORE-A', role: 'OSPF · VRRP Master', ip: '10.10.68.2', x: 140, y: 492, c: PALETTE.primary, icon: 'router' },
    { id: 'CORE-B', role: 'OSPF · VRRP Backup', ip: '10.10.68.3', x: 465, y: 492, c: PALETTE.primaryDark, icon: 'router' },
    { id: 'SW-VLAN10..150', role: 'Commutation L2', ip: '10.10.68.4', x: 140, y: 660, c: PALETTE.emerald, icon: 'switch' },
    { id: 'NOC-Zabbix-G12', role: 'Pont Cloud / Trapper 2s', ip: '10.10.68.11', x: 465, y: 660, c: PALETTE.emeraldDark, icon: 'link' },
  ];

  // Liaisons actives
  drawBezierFlow(ctx, 412, 536, 438, 536, 438, 536, 465, 536, {
    t,
    color: PALETTE.primary,
    packets: 2,
    speed: 0.7,
    active: kOspf > 0.2,
  });
  drawBezierFlow(ctx, 276, 580, 276, 620, 276, 620, 276, 660, { t, color: PALETTE.emerald, packets: 2, speed: 0.55 });
  drawBezierFlow(ctx, 602, 580, 500, 620, 380, 620, 276, 660, { t, color: PALETTE.emerald, dashed: true, packets: 1, speed: 0.4 });
  drawBezierFlow(ctx, 412, 706, 438, 706, 438, 706, 465, 706, {
    t,
    color: PALETTE.emerald,
    packets: 3,
    speed: 0.9,
    active: kBridge > 0.1,
  });

  nodes.forEach((n, i) => {
    const k = easeOutBack(P(lt, 0.35 + i * 0.14, 0.9 + i * 0.14));
    drawGlassCard(ctx, n.x, n.y + (1 - k) * 16, 272, 92, {
      radius: 18,
      shadow: false,
      border: i === 3 && kBridge > 0.3 ? PALETTE.emerald : PALETTE.border,
      borderWidth: i === 3 && kBridge > 0.3 ? 2 : 1.25,
      fill: PALETTE.surface,
      alpha: clamp(k),
    });
    ctx.save();
    ctx.globalAlpha = clamp(k);
    drawIcon(ctx, n.icon, n.x + 34, n.y + 46, 24, n.c);
    ctx.font = '800 18px "JetBrains Mono", monospace';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(n.id, n.x + 60, n.y + 34);
    ctx.font = '500 13px "Inter", sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(n.role, n.x + 60, n.y + 56);
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = n.c;
    ctx.fillText(n.ip, n.x + 60, n.y + 76);
    ctx.restore();
  });

  drawPill(ctx, 96, 834, 'DHCP-01 / DHCP-02 KEA HA  ·  OSPF + VRRP ACTIFS', {
    color: PALETTE.emeraldDark,
    bg: PALETTE.emeraldWash,
    border: 'rgba(16,185,129,0.28)',
    dot: true,
    dotPulse: lt * 0.95,
    alpha: kOspf,
  });
}
