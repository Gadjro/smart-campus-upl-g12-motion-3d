// Typographie cinétique — Loi 4 (mot par mot easeOutExpo, zones de sécurité)
import { easeOutExpo, clamp, P } from './ease.js';
import { PALETTE, drawPill } from './draw.js';

export function wrapLines(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawKineticTitle(ctx, text, x, y, lt, {
  t0 = 0.08,
  size = 76,
  weight = 800,
  family = '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
  color = PALETTE.ink,
  accentWords = [],
  accentColor = PALETTE.primary,
  maxWidth = 920,
  lineHeight = 1.06,
  align = 'left',
  wordGap = 0.055,
  wordDur = 0.55,
} = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const lines = wrapLines(ctx, text, maxWidth);
  const accentSet = new Set(accentWords.map((w) => w.toLowerCase()));
  let idx = 0;

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    const words = line.split(' ');
    const lineW = ctx.measureText(line).width;
    let curX = align === 'center' ? x - lineW / 2 : align === 'right' ? x - lineW : x;
    const ly = y + li * size * lineHeight;

    for (let wi = 0; wi < words.length; wi++) {
      const w = words[wi];
      const clean = w.replace(/[.,:;!?()]/g, '').toLowerCase();
      const k = easeOutExpo(P(lt, t0 + idx * wordGap, t0 + idx * wordGap + wordDur));
      const dy = (1 - k) * 18;
      ctx.save();
      ctx.globalAlpha *= clamp(k);
      ctx.fillStyle = accentSet.has(clean) ? accentColor : color;
      ctx.fillText(w, curX, ly + dy);
      ctx.restore();
      curX += ctx.measureText(w + ' ').width;
      idx++;
    }
  }
  ctx.restore();
  return y + lines.length * size * lineHeight;
}

export function drawSubtitleBlock(ctx, text, x, y, lt, {
  t0 = 0.42,
  dur = 0.55,
  size = 27,
  color = PALETTE.muted,
  maxWidth = 760,
  lineHeight = 1.42,
  align = 'left',
} = {}) {
  const k = easeOutExpo(P(lt, t0, t0 + dur));
  if (k <= 0.01) return y;
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.font = `500 ${size}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  ctx.textAlign = align;
  const lines = wrapLines(ctx, text, maxWidth);
  const dy = (1 - k) * 14;
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, y + dy + i * size * lineHeight);
  }
  ctx.restore();
  return y + lines.length * size * lineHeight;
}

export function drawSceneHeader(ctx, scene, lt, {
  x = 96,
  y = 112,
  maxWidth = 780,
  titleSize = 72,
  accentColor = PALETTE.primary,
  accentWords = [],
  align = 'left',
  kickerColor = PALETTE.primary,
  kickerBg = PALETTE.primaryWash,
  kickerBorder = 'rgba(37,99,235,0.2)',
  showSubtitle = true,
} = {}) {
  const kp = easeOutExpo(P(lt, 0.02, 0.4));
  const pillX = align === 'center' ? x : x;
  drawPill(ctx, pillX, y - (1 - kp) * 10, scene.kicker, {
    color: kickerColor,
    bg: kickerBg,
    border: kickerBorder,
    dot: true,
    dotPulse: lt * 0.9,
    align,
    alpha: kp,
  });

  const afterTitle = drawKineticTitle(ctx, scene.title, x, y + 52, lt, {
    t0: 0.1,
    size: titleSize,
    maxWidth,
    align,
    accentWords,
    accentColor,
  });

  if (showSubtitle && scene.subtitle) {
    return drawSubtitleBlock(ctx, scene.subtitle, x, afterTitle + 18, lt, {
      t0: 0.42,
      maxWidth: maxWidth - 20,
      align,
    });
  }
  return afterTitle;
}

export function drawLiveCaption(ctx, text, w, h, visible = true) {
  if (!visible || !text) return;
  ctx.save();
  ctx.font = '600 24px "Inter", system-ui, sans-serif';
  const lines = wrapLines(ctx, text, w - 340);
  const lineH = 34;
  const padX = 28;
  const padY = 14;
  const boxW = Math.min(w - 220, Math.max(...lines.map((l) => ctx.measureText(l).width)) + padX * 2);
  const boxH = lines.length * lineH + padY * 2;
  const bx = (w - boxW) / 2;
  const by = h - boxH - 42;

  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 18);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], w / 2, by + padY + lineH * (i + 0.5));
  }
  ctx.restore();
}
