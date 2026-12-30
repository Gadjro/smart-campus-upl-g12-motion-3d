// Scène 8 — Moment fort : Démonstration réelle d'une coupure CORE-A -> VRRP -> Zabbix + Telegram -> Retour vert (18 s)
import { easeOutExpo, P, clamp } from '../lib/ease.js';
import { PALETTE, drawBackdrop, drawGlassCard, drawPill, drawIcon, drawSparkline } from '../lib/draw.js';
import { drawSceneHeader } from '../lib/text.js';

export function draw(ctx, w, h, { t, lt, scene, has3D }) {
  const isCut = lt >= 1.6 && lt < 12.2;
  const isRecovered = lt >= 12.2;
  const statusColor = isCut ? PALETTE.coral : PALETTE.emerald;
  const statusBg = isCut ? PALETTE.coralWash : PALETTE.emeraldWash;
  const statusDark = isCut ? PALETTE.coralDark : PALETTE.emeraldDark;

  drawBackdrop(ctx, w, h, t, { transparent: has3D, accent: isCut ? PALETTE.coral : PALETTE.emerald });
  const veil = ctx.createLinearGradient(0, 0, w * 0.44, 0);
  veil.addColorStop(0, 'rgba(255,255,255,0.92)');
  veil.addColorStop(0.75, 'rgba(255,255,255,0.68)');
  veil.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w * 0.48, h);

  drawSceneHeader(ctx, scene, lt, {
    x: 84,
    y: 96,
    maxWidth: 620,
    titleSize: 60,
    accentWords: ['coupure', 'alerte'],
    accentColor: statusColor,
    kickerColor: statusDark,
    kickerBg: statusBg,
    kickerBorder: isCut ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.28)',
    showSubtitle: false,
  });

  // Mini console Zabbix 7.0 LTS décomposée en direct (colonne gauche)
  const kZ = easeOutExpo(P(lt, 0.25, 0.8));
  drawGlassCard(ctx, 84, 340, 560, 390, {
    radius: 26,
    alpha: kZ,
    border: isCut ? 'rgba(239,68,68,0.4)' : PALETTE.border,
    accentTop: statusColor,
  });

  ctx.save();
  ctx.globalAlpha = kZ;
  ctx.font = '800 18px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.primaryDark;
  ctx.fillText('ZABBIX 7.0 LTS · CONSOLE NOC', 114, 384);

  drawPill(ctx, 616, 362, isCut ? '1 INCIDENT' : isRecovered ? 'RÉTABLI' : 'NOMINAL', {
    color: statusDark,
    bg: statusBg,
    border: isCut ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.3)',
    align: 'right',
    dot: true,
    dotPulse: lt * (isCut ? 2.2 : 0.9),
  });

  // Ligne d'alerte ou de statut
  ctx.beginPath();
  ctx.roundRect(114, 418, 500, 96, 16);
  ctx.fillStyle = statusBg;
  ctx.fill();
  drawIcon(ctx, isCut ? 'alert' : 'checkCircle', 152, 466, 28, statusColor);
  ctx.font = '800 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(
    isCut ? 'Câble CORE-A ↔ SW-VLAN150 coupé' : isRecovered ? 'Liaison CORE-A restaurée (OK)' : '22 / 22 hôtes en ligne',
    182,
    458
  );
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillStyle = statusDark;
  ctx.fillText(
    isCut ? 'VRRP failover -> CORE-B actif · SLA protégé' : isRecovered ? 'OSPF convergée · 0 perte de paquet' : 'ICMP 0,8 ms · SNMPv3 OK',
    182,
    486
  );

  // Sparkline latence temps réel avec pic lors de la coupure
  drawSparkline(ctx, 114, 566, 500, 126, t, {
    color: statusColor,
    seed: 88,
    spike: isCut ? 1 : 0,
    label: isCut ? 'BASCULE VRRP · LATENCE TEMPORAIRE' : 'LATENCE ICMP · 0,8 ms',
  });
  ctx.restore();

  // Timeline d'étapes en bas gauche (espacement dynamique, zéro chevauchement)
  const steps = [
    { label: '1. Coupure L1', active: lt >= 1.6 },
    { label: '2. VRRP CORE-B', active: lt >= 4.2 },
    { label: '3. Telegram', active: lt >= 6.4 },
    { label: '4. Retour vert', active: lt >= 12.2 },
  ];
  let sx = 84;
  steps.forEach((st, i) => {
    const col = !st.active ? PALETTE.subtle : i === 3 ? PALETTE.emeraldDark : PALETTE.coralDark;
    const bg = !st.active ? 'rgba(15,23,42,0.05)' : i === 3 ? PALETTE.emeraldWash : PALETTE.coralWash;
    const pw = drawPill(ctx, sx, 760, st.label, {
      color: col,
      bg,
      border: 'transparent',
      dot: st.active,
      dotPulse: lt,
      font: '700 12px "JetBrains Mono", monospace',
      padX: 12,
      h: 32,
    });
    sx += pw + 10;
  });

  // Ligne de légende placée proprement sous le titre (zéro conflit avec les sous-titres)
  drawPill(ctx, 84, 276, isCut ? 'DÉTECTION EN 1,8 s · ALERTE ENVOYÉE' : isRecovered ? 'RÉTABLISSEMENT AUTOMATIQUE CONFIRMÉ' : 'SURVEILLANCE GNS3 · CYCLE 2 s', {
    color: statusDark,
    bg: 'rgba(255,255,255,0.94)',
    border: isCut ? 'rgba(239,68,68,0.35)' : 'rgba(16,185,129,0.35)',
    dot: true,
    dotPulse: lt,
    alpha: clamp(P(lt, 0.35, 0.9)),
  });
}
