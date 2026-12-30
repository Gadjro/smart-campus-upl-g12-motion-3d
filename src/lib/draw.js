// Primitives vectorielles Studio (palette stricte 3 couleurs douces, zéro emoji)
import { easeOutExpo, clamp, lerp } from './ease.js';
import { mulberry32 } from './prng.js';

export const PALETTE = {
  bg: '#FFFFFF',
  surface: '#F8FAFC',
  surfaceGlass: 'rgba(255, 255, 255, 0.86)',
  border: '#E2E8F0',
  borderStrong: 'rgba(30, 58, 138, 0.16)',
  primaryDark: '#1E3A8A',
  primary: '#2563EB',
  primarySoft: 'rgba(37, 99, 235, 0.10)',
  primaryWash: '#EFF6FF',
  emerald: '#10B981',
  emeraldDark: '#047857',
  emeraldSoft: 'rgba(16, 185, 129, 0.12)',
  emeraldWash: '#ECFDF5',
  coral: '#EF4444',
  coralDark: '#B91C1C',
  coralSoft: 'rgba(239, 68, 68, 0.12)',
  coralWash: '#FEF2F2',
  ink: '#0F172A',
  muted: '#475569',
  subtle: '#64748B',
  shadow: 'rgba(15, 23, 42, 0.06)',
  shadowDeep: 'rgba(15, 23, 42, 0.10)',
};

// Icônes vectorielles Path2D (style Lucide, trait 2px, zéro emoji)
const ICON_PATHS = {
  router: ['M4 14h16v6H4z', 'M7 17h.01', 'M11 17h.01', 'M15 17h2', 'M8 14V9', 'M16 14V7', 'M5 6a4 4 0 0 1 6 0', 'M13 4a4 4 0 0 1 6 0'],
  switch: ['M2 9h20v6H2z', 'M6 12h.01', 'M10 12h.01', 'M14 12h.01', 'M18 12h.01'],
  server: ['M3 4h18v6H3z', 'M3 14h18v6H3z', 'M7 7h.01', 'M7 17h.01', 'M11 7h6', 'M11 17h6'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M9 12l2 2 4-4'],
  lock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  activity: ['M22 12h-4l-3 9L9 3l-3 9H2'],
  radar: ['M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0', 'M12 12l6-6'],
  cpu: ['M6 6h12v12H6z', 'M9 9h6v6H9z', 'M9 2v4', 'M15 2v4', 'M9 18v4', 'M15 18v4', 'M2 9h4', 'M2 15h4', 'M18 9h4', 'M18 15h4'],
  send: ['M22 2L11 13', 'M22 2l-7 20-4-9-9-4 20-7z'],
  alert: ['M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z', 'M12 9v4', 'M12 17h.01'],
  check: ['M20 6L9 17l-5-5'],
  checkCircle: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M9 12l2 2 4-4'],
  link: ['M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71', 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'],
  unlink: ['M18.84 12.25l1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71', 'M5.16 11.75l-1.72 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71', 'M2 2l20 20'],
  code: ['M16 18l6-6-6-6', 'M8 6l-6 6 6 6'],
  layers: ['M12 2L2 7l10 5 10-5-10-5z', 'M2 17l10 5 10-5', 'M2 12l10 5 10-5'],
  database: ['M12 5c4.97 0 9-1.34 9-3s-4.03-3-9-3-9 1.34-9 3 4.03 3 9 3z', 'M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5', 'M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3'],
  globe: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M2 12h20', 'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z'],
  git: ['M6 3v12', 'M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M18 9a9 9 0 0 1-9 9'],
  file: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M8 13h8', 'M8 17h5'],
  clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
  wifi: ['M5 12.55a11 11 0 0 1 14.08 0', 'M1.42 9a16 16 0 0 1 21.16 0', 'M8.53 16.11a6 6 0 0 1 6.95 0', 'M12 20h.01'],
  phone: ['M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M12 18h.01'],
  zap: ['M13 2L3 14h9l-1 8 10-12h-9l1-8z'],
};

const iconCache = new Map();
export function drawIcon(ctx, name, x, y, size = 24, color = PALETTE.primary, strokeWidth = 2) {
  const cmds = ICON_PATHS[name];
  if (!cmds) return;
  let paths = iconCache.get(name);
  if (!paths) {
    paths = cmds.map((d) => new Path2D(d));
    iconCache.set(name, paths);
  }
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const p of paths) ctx.stroke(p);
  ctx.restore();
}

export function drawBackdrop(ctx, w, h, t, { transparent = false, accent = PALETTE.primary } = {}) {
  if (!transparent) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, PALETTE.bg);
    g.addColorStop(0.55, PALETTE.surface);
    g.addColorStop(1, '#F1F5F9');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // Halo respirant très subtil (calme éditorial Apple/Stripe)
  const rx = w * (0.72 + 0.04 * Math.sin(t * 0.28));
  const ry = h * (0.36 + 0.05 * Math.cos(t * 0.22));
  const halo = ctx.createRadialGradient(rx, ry, 20, rx, ry, 680);
  halo.addColorStop(0, accent === PALETTE.coral ? 'rgba(239,68,68,0.08)' : accent === PALETTE.emerald ? 'rgba(16,185,129,0.08)' : 'rgba(37,99,235,0.075)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Grille technique discrète 48px
  ctx.save();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.032)';
  ctx.lineWidth = 1;
  const step = 60;
  ctx.beginPath();
  for (let x = 0; x <= w; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0; y <= h; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawGlassCard(ctx, x, y, w, h, {
  radius = 24,
  fill = PALETTE.surfaceGlass,
  border = PALETTE.border,
  borderWidth = 1.25,
  shadow = true,
  accentTop = null,
  alpha = 1,
} = {}) {
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  if (shadow) {
    ctx.shadowColor = PALETTE.shadowDeep;
    ctx.shadowBlur = 34;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 14;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  if (accentTop) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.clip();
    ctx.fillStyle = accentTop;
    ctx.fillRect(x, y, w, 4);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.strokeStyle = border;
  ctx.lineWidth = borderWidth;
  ctx.stroke();
  ctx.restore();
}

export function drawPill(ctx, x, y, text, {
  color = PALETTE.primary,
  bg = PALETTE.primaryWash,
  border = 'rgba(37,99,235,0.2)',
  dot = true,
  dotPulse = 0,
  font = '700 13px "JetBrains Mono", ui-monospace, monospace',
  padX = 14,
  h = 32,
  align = 'left',
  alpha = 1,
} = {}) {
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  const extra = dot ? 16 : 0;
  const pw = tw + padX * 2 + extra;
  const px = align === 'center' ? x - pw / 2 : align === 'right' ? x - pw : x;
  ctx.beginPath();
  ctx.roundRect(px, y, pw, h, 999);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.stroke();

  let tx = px + padX;
  if (dot) {
    const r = 4.2 + 1.2 * Math.sin(dotPulse * Math.PI * 2);
    ctx.beginPath();
    ctx.arc(tx + 4, y + h / 2, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    tx += 16;
  }
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, tx, y + h / 2 + 0.5);
  ctx.restore();
  return pw;
}

export function drawBezierFlow(ctx, x1, y1, cx1, cy1, cx2, cy2, x2, y2, {
  t = 0,
  color = PALETTE.emerald,
  baseColor = 'rgba(15,23,42,0.12)',
  width = 3,
  dashed = false,
  packets = 3,
  speed = 0.55,
  active = true,
} = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2);
  ctx.strokeStyle = active ? color : baseColor;
  ctx.globalAlpha *= active ? 0.35 : 1;
  ctx.lineWidth = width;
  if (dashed) ctx.setLineDash([8, 8]);
  ctx.stroke();
  ctx.setLineDash([]);

  if (active && packets > 0) {
    ctx.globalAlpha = 1;
    for (let i = 0; i < packets; i++) {
      const u = ((t * speed + i / packets) % 1 + 1) % 1;
      const omt = 1 - u;
      const px = omt ** 3 * x1 + 3 * omt ** 2 * u * cx1 + 3 * omt * u ** 2 * cx2 + u ** 3 * x2;
      const py = omt ** 3 * y1 + 3 * omt ** 2 * u * cy1 + 3 * omt * u ** 2 * cy2 + u ** 3 * y2;
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.fillStyle = color === PALETTE.coral ? 'rgba(239,68,68,0.22)' : color === PALETTE.primary ? 'rgba(37,99,235,0.22)' : 'rgba(16,185,129,0.22)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawAmbientParticles(ctx, w, h, t, { count = 24, seed = 12150, color = PALETTE.primary, reducedMotion = false } = {}) {
  if (reducedMotion) return;
  const rng = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const bx = rng() * w;
    const by = rng() * h;
    const r = 1.5 + rng() * 2.5;
    const spd = 8 + rng() * 14;
    const ph = rng() * Math.PI * 2;
    const x = bx + Math.sin(t * 0.35 + ph) * 26;
    const y = (by - t * spd) % (h + 40);
    const yy = y < -20 ? y + h + 40 : y;
    ctx.globalAlpha = 0.08 + 0.09 * (0.5 + 0.5 * Math.sin(t * 0.9 + ph));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, yy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawProgressBar(ctx, x, y, w, h, k, color = PALETTE.emerald) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(15,23,42,0.07)';
  ctx.fill();
  const fw = Math.max(0, w * easeOutExpo(clamp(k)));
  if (fw > 1) {
    ctx.beginPath();
    ctx.roundRect(x, y, fw, h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

export function drawSparkline(ctx, x, y, w, h, t, { color = PALETTE.emerald, seed = 7, spike = 0, label = '' } = {}) {
  const pts = 32;
  ctx.save();
  ctx.beginPath();
  let lastX = x;
  let lastY = y + h * 0.65;
  for (let i = 0; i < pts; i++) {
    const u = i / (pts - 1);
    const wave =
      Math.sin(u * 9 + t * 2.6 + seed) * 0.14 +
      Math.sin(u * 19 - t * 3.8 + seed * 1.7) * 0.06;
    const burst = spike > 0 && u > 0.62 ? Math.exp(-((u - 0.78) ** 2) / 0.008) * spike * 0.55 : 0;
    const vy = y + h * clamp(0.68 + wave - burst, 0.08, 0.92);
    const vx = lerp(x, x + w, u);
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
    lastX = vx;
    lastY = vy;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Dégradé sous courbe
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, color === PALETTE.coral ? 'rgba(239,68,68,0.18)' : color === PALETTE.primary ? 'rgba(37,99,235,0.18)' : 'rgba(16,185,129,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(lastX, lastY, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  if (label) {
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillStyle = PALETTE.subtle;
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 8);
  }
  ctx.restore();
}

export function drawBrandLogo(ctx, x, y, size, progress = 1, color = PALETTE.primaryDark, accent = PALETTE.emerald) {
  const k = clamp(progress);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 120, size / 120);

  // Hexagone extérieur dessiné trait par trait
  const hex = [
    [60, 8], [106, 34], [106, 86], [60, 112], [14, 86], [14, 34], [60, 8],
  ];
  ctx.beginPath();
  ctx.moveTo(hex[0][0], hex[0][1]);
  for (let i = 1; i < hex.length; i++) ctx.lineTo(hex[i][0], hex[i][1]);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  const totalLen = 315;
  ctx.setLineDash([totalLen * k, totalLen]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Nœuds internes + liaisons NOC
  if (k > 0.35) {
    const lk = clamp((k - 0.35) / 0.45);
    ctx.globalAlpha = lk;
    ctx.lineWidth = 5;
    ctx.strokeStyle = PALETTE.primary;
    ctx.beginPath();
    ctx.moveTo(38, 72);
    ctx.lineTo(60, 42);
    ctx.lineTo(82, 72);
    ctx.lineTo(38, 72);
    ctx.stroke();

    // Onde cœur émeraude
    const pts = [[60, 42, accent], [38, 72, color], [82, 72, color]];
    for (const [px, py, c] of pts) {
      ctx.beginPath();
      ctx.arc(px, py, 8 * easeOutExpo(lk), 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }
  }
  ctx.restore();
}
