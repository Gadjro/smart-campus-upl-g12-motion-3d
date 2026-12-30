// Scène 4 — Construction du NOC : Stack Docker Zabbix 7.0 LTS + API JSON-RPC (16 s)
import { easeOutExpo, easeOutBack, P, clamp } from '../lib/ease.js';
import { PALETTE, drawBackdrop, drawGlassCard, drawPill, drawIcon } from '../lib/draw.js';
import { drawSceneHeader } from '../lib/text.js';

export function draw(ctx, w, h, { t, lt, scene, has3D }) {
  const b2 = scene.beats[1];
  const b3 = scene.beats[2];

  drawBackdrop(ctx, w, h, t, { transparent: has3D, accent: PALETTE.primary });
  const veil = ctx.createLinearGradient(0, 0, w * 0.56, 0);
  veil.addColorStop(0, 'rgba(255,255,255,0.93)');
  veil.addColorStop(0.76, 'rgba(255,255,255,0.72)');
  veil.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w * 0.62, h);

  drawSceneHeader(ctx, scene, lt, {
    x: 96,
    y: 112,
    maxWidth: 740,
    titleSize: 70,
    accentWords: ['Docker', 'Zabbix', '7.0'],
    accentColor: PALETTE.primary,
  });

  const containers = [
    { name: 'g12-zabbix-db', role: 'PostgreSQL 16', ip: '10.10.68.10', icon: 'database', color: PALETTE.primaryDark },
    { name: 'g12-nms-01', role: 'Zabbix Server 7.0 LTS', ip: '10.10.68.11', icon: 'server', color: PALETTE.primary },
    { name: 'g12-zabbix-web', role: 'Interface Web Nginx :8088', ip: '10.10.68.13', icon: 'globe', color: PALETTE.emerald },
    { name: 'g12-nms-agent', role: 'Zabbix Agent 2', ip: '10.10.68.14', icon: 'cpu', color: PALETTE.emeraldDark },
  ];

  const tStack = b2?.lt0 ?? 5.65;
  containers.forEach((c, i) => {
    const k = easeOutBack(P(lt, tStack - 0.6 + i * 0.16, tStack + 0.05 + i * 0.16));
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = 96 + col * 372;
    const cy = 445 + row * 126 + (1 - k) * 24;
    drawGlassCard(ctx, cx, cy, 352, 108, {
      radius: 20,
      alpha: 0.25 + 0.75 * clamp(k),
      accentTop: c.color,
    });
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.75 * clamp(k);
    drawIcon(ctx, c.icon, cx + 38, cy + 54, 28, c.color);
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(c.name, cx + 68, cy + 40);
    ctx.font = '500 15px "Inter", sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(c.role, cx + 68, cy + 64);
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillStyle = c.color;
    ctx.fillText(c.ip, cx + 68, cy + 88);
    ctx.restore();
  });

  // Mini éditeur code API JSON-RPC animé (beat 3)
  const kApi = easeOutExpo(P(lt, (b3?.lt0 ?? 10.85) - 0.2, (b3?.lt0 ?? 10.85) + 0.6));
  const codeLines = [
    'POST /api_jsonrpc.php   { "method": "hostgroup.create" }',
    '-> 9 groupes UPL créés · SLA 99,9 % activé',
    '-> Dashboard NOC 72 colonnes déployé (200 OK)',
  ];
  drawGlassCard(ctx, 96, 718 + (1 - kApi) * 24, 724, 134, {
    radius: 20,
    fill: '#0F172A',
    border: 'rgba(37,99,235,0.4)',
    alpha: 0.2 + 0.8 * kApi,
  });
  ctx.save();
  ctx.globalAlpha = 0.2 + 0.8 * kApi;
  ctx.font = '600 15px "JetBrains Mono", monospace';
  codeLines.forEach((line, i) => {
    const lk = P(lt, (b3?.lt0 ?? 10.85) + i * 0.45, (b3?.lt0 ?? 10.85) + 0.35 + i * 0.45);
    ctx.globalAlpha = (0.2 + 0.8 * kApi) * (0.25 + 0.75 * lk);
    ctx.fillStyle = i === 0 ? '#93C5FD' : '#6EE7B7';
    ctx.fillText(line, 126, 760 + i * 32);
  });
  ctx.restore();

  drawPill(ctx, 96, 872, 'scripts/setup_zabbix_noc.py · AUTOMATISÉ', {
    color: PALETTE.primary,
    bg: PALETTE.primaryWash,
    alpha: kApi,
    dot: true,
    dotPulse: lt * 0.9,
  });
}
