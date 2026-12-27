// Shared helpers for the line drawings. Each drawing gets a canvas context and
// a frame: { w, h, t, dt, p, px, py, on, ink, accent, coral, fill }.
//   t, dt   seconds of motion so far, and since the last frame
//   p       how much of the drawing has appeared, 0 to 1
//   px, py  pointer position; on is how strongly it counts, 0 to 1
//   ink, accent, coral, fill  theme colours from site.css

export const TAU = Math.PI * 2;
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n));
/** Progress of one part of a longer motion: 0 before start, 1 after end. */
export const span = (n, start, end) => smooth((n - start) / (end - start));
/** The share of the way to a target to move in dt seconds. */
export const toward = (dt, rate) => 1 - Math.exp(-rate * dt);

/** A repeatable stream of random numbers from 0 to 1. */
export const random = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let n = Math.imul(s ^ (s >>> 15), 1 | s);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
};

export const pen = (c, color, alpha = 1, width = 1.25) => {
  c.strokeStyle = color;
  c.fillStyle = color;
  c.globalAlpha = clamp(alpha);
  c.lineWidth = width;
};

/** Strokes a polyline, as far along as `part`. */
export const line = (c, points, part = 1) => {
  const last = (points.length - 1) * clamp(part);
  if (last <= 0) return;
  c.beginPath();
  c.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i <= Math.floor(last); i++) c.lineTo(points[i][0], points[i][1]);
  const rest = last % 1;
  if (rest) {
    const a = points[Math.floor(last)];
    const b = points[Math.floor(last) + 1];
    c.lineTo(mix(a[0], b[0], rest), mix(a[1], b[1], rest));
  }
  c.stroke();
};

/** Points along an S-curve that leaves and arrives horizontally. */
export const curve = (x0, y0, x1, y1, steps = 32) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const k = i / steps;
    return [mix(x0, x1, k), mix(y0, y1, smooth(k))];
  });

export const along = (points, k) => {
  const at = clamp(k) * (points.length - 1);
  const i = Math.min(points.length - 2, Math.floor(at));
  return [mix(points[i][0], points[i + 1][0], at - i), mix(points[i][1], points[i + 1][1], at - i)];
};

export const dot = (c, x, y, r) => {
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.fill();
};

export const box = (c, x, y, w, h, r = 6) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};

export const text = (c, words, x, y, { size = 13, weight = 600, align = "left" } = {}) => {
  c.font = `${weight} ${size}px "Inter Variable", system-ui, sans-serif`;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(words, x, y);
};

/** A filled label centred on x, y and kept inside the drawing. */
export const tag = (c, { w, fill }, words, x, y, color, alpha = 1) => {
  c.font = '600 13px "Inter Variable", system-ui, sans-serif';
  const wide = c.measureText(words).width + 16;
  const left = clamp(x - wide / 2, 8, w - 8 - wide);
  pen(c, color, alpha);
  box(c, left, y - 12, wide, 24, 6);
  c.fill();
  c.fillStyle = fill;
  text(c, words, left + 8, y + 1);
};

export const tick = (c, x, y, size, part = 1) =>
  line(c, [[x - size, y], [x - size * 0.25, y + size * 0.7], [x + size, y - size * 0.75]], part);
