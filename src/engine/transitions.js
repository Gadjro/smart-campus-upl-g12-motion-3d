// Loi 2 — Transitions par masques (0,85 s) avec liseré lumineux 2px
import { easeInOutCubic, clamp } from '../lib/ease.js';
import { PALETTE } from '../lib/draw.js';

export const TRANSITION_DUR = 0.85;

export function applyTransitionMask(ctx, w, h, type, rawProgress, reducedMotion = false, accent = PALETTE.primary) {
  const p = easeInOutCubic(clamp(rawProgress));
  if (reducedMotion || type === 'none') {
    ctx.globalAlpha = p;
    return () => {};
  }

  ctx.save();
  if (type === 'iris') {
    const maxR = Math.hypot(w / 2, h / 2) + 40;
    const r = p * maxR;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    ctx.clip();
    return () => {
      ctx.restore();
      if (p > 0.02 && p < 0.98) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }
    };
  }

  if (type === 'wipe') {
    const skew = 220;
    const edgeX = w + skew - p * (w + skew * 2);
    ctx.beginPath();
    ctx.moveTo(edgeX, 0);
    ctx.lineTo(w + skew, 0);
    ctx.lineTo(w + skew, h);
    ctx.lineTo(edgeX - skew, h);
    ctx.closePath();
    ctx.clip();
    return () => {
      ctx.restore();
      if (p > 0.02 && p < 0.98) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(edgeX, 0);
        ctx.lineTo(edgeX - skew, h);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }
    };
  }

  if (type === 'curtain') {
    const tilt = 120;
    const edgeY = h + tilt - p * (h + tilt * 2);
    ctx.beginPath();
    ctx.moveTo(0, edgeY);
    ctx.lineTo(w, edgeY - tilt);
    ctx.lineTo(w, h + tilt);
    ctx.lineTo(0, h + tilt);
    ctx.closePath();
    ctx.clip();
    return () => {
      ctx.restore();
      if (p > 0.02 && p < 0.98) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, edgeY);
        ctx.lineTo(w, edgeY - tilt);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }
    };
  }

  // 'shared' : zoom partagé doux style Apple + léger masque arrondi
  const pad = (1 - p) * 140;
  const rad = (1 - p) * 48;
  ctx.beginPath();
  ctx.roundRect(pad, pad * 0.55, w - pad * 2, h - pad * 1.1, rad);
  ctx.clip();
  ctx.globalAlpha = 0.25 + 0.75 * p;
  return () => {
    ctx.restore();
    if (p > 0.02 && p < 0.98) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, pad * 0.55, w - pad * 2, h - pad * 1.1, rad);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  };
}
