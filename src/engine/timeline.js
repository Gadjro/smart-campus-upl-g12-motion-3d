// Calcul temporel déterministe à partir de storyboard.json + timeline.json optionnel
import { clamp } from '../lib/ease.js';

export function buildTimeline(storyboard, audioTimeline = null) {
  const scenes = storyboard.scenes.map((sc, idx) => {
    const audioSc = audioTimeline?.scenes?.find((s) => s.id === sc.id || s.code === sc.code);
    const start = audioSc?.start ?? sc.start;
    const end = audioSc?.end ?? sc.end;
    const dur = Math.max(0.5, end - start);
    const beats = sc.beats.map((b, bi) => {
      const ab = audioSc?.beats?.[bi];
      const t0 = ab?.t0 ?? b.t0;
      const t1 = ab?.t1 ?? b.t1;
      return {
        ...b,
        index: bi,
        t0,
        t1,
        lt0: t0 - start,
        lt1: t1 - start,
        file: ab?.file ?? null,
      };
    });
    return {
      ...sc,
      index: idx,
      start,
      end,
      dur,
      beats,
    };
  });

  const total = audioTimeline?.total ?? storyboard.targetDuration ?? scenes[scenes.length - 1]?.end ?? 150;
  return { total, scenes, fps: storyboard.fps || 60 };
}

export function getSceneAt(timeline, t) {
  const ct = clamp(t, 0, timeline.total);
  for (let i = 0; i < timeline.scenes.length; i++) {
    const s = timeline.scenes[i];
    if (ct >= s.start && (ct < s.end || i === timeline.scenes.length - 1)) {
      const lt = ct - s.start;
      const p = clamp(lt / s.dur);
      return { scene: s, prev: i > 0 ? timeline.scenes[i - 1] : null, lt, p, t: ct };
    }
  }
  const last = timeline.scenes[timeline.scenes.length - 1];
  return { scene: last, prev: null, lt: last.dur, p: 1, t: ct };
}

export function getActiveBeat(timeline, t) {
  for (const s of timeline.scenes) {
    for (const b of s.beats) {
      if (t >= b.t0 && t <= b.t1 + 0.12) {
        return { scene: s, beat: b };
      }
    }
  }
  return null;
}
