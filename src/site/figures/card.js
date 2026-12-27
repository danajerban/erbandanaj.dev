import { TAU, clamp, line, mix, pen, random, smooth, text, toward } from "./kit";

const RATIO = 0.63; // height of an ID card over its width
const PHOTO = { u: 0.075, v: 0.32, w: 0.27, h: 0.56 };
const PHOTO_ROWS = 34;
const CYCLE = 6; // seconds between scans

/** Half the width of a head and shoulders at height v, 0 at the top. */
const portrait = (v) => {
  const head = (v - 0.36) / 0.24;
  return Math.max(
    Math.abs(head) < 1 ? 0.19 * Math.sqrt(1 - head * head) : 0,
    v > 0.5 ? 0.09 : 0,
    v > 0.66 ? 0.4 * Math.sqrt(clamp((v - 0.66) / 0.2)) : 0,
  );
};

/** A sample student card that tilts with the pointer and turns over when pressed. */
export const card = () => {
  let turns = 0; // half turns asked for
  let angle = 0;
  const rand = random(5);
  const bars = Array.from({ length: 56 }, () => 0.4 + rand() * 1.4);

  return {
    draw(c, { w, h, t, dt, p, px, py, on, ink, accent, fill }) {
      angle = mix(angle, turns * Math.PI, toward(dt, 4.5));
      const wide = Math.min(w * 0.7, h * 1.08);
      const tall = wide * RATIO;
      const yaw = angle + mix(Math.sin(t * 0.6) * 0.28, (px / w - 0.5) * 0.9, on);
      const pitch = mix(Math.cos(t * 0.5) * 0.12 + 0.1, (0.5 - py / h) * 0.7, on);
      const back = Math.cos(yaw) < 0;
      /** Projects a point on the side facing us, u and v from 0 to 1. */
      const at = (u, v) => {
        const x = (back ? 0.5 - u : u - 0.5) * wide;
        const y = (v - 0.5) * tall;
        const away = x * Math.sin(yaw);
        const depth = y * Math.sin(pitch) - away * Math.cos(pitch);
        const scale = (wide * 3) / (wide * 3 - depth);
        return [w / 2 + x * Math.cos(yaw) * scale, h / 2 + (y * Math.cos(pitch) + away * Math.sin(pitch)) * scale];
      };
      const outline = (u0, v0, u1, v1, r) => {
        const q = r / RATIO;
        const points = [];
        for (const [u, v, from] of [[u1 - r, v0 + q, -0.25], [u1 - r, v1 - q, 0], [u0 + r, v1 - q, 0.25], [u0 + r, v0 + q, 0.5]]) {
          for (let i = 0; i <= 6; i++) {
            const a = (from + i / 24) * TAU;
            points.push(at(u + Math.cos(a) * r, v + Math.sin(a) * q));
          }
        }
        return [...points, points[0]];
      };
      const solid = (points) => {
        c.beginPath();
        points.forEach(([x, y]) => c.lineTo(x, y));
        c.fill();
      };
      const band = (u0, v0, u1, v1) => solid([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
      const print = (words, u, v, size, color, alpha = 1) => {
        const [x, y] = at(u, v);
        const [rightX, rightY] = at(u + 0.1, v);
        const [downX, downY] = at(u, v + 0.1);
        c.save();
        c.transform((rightX - x) / (wide / 10), (rightY - y) / (wide / 10), (downX - x) / (tall / 10), (downY - y) / (tall / 10), x, y);
        pen(c, color, alpha * p);
        text(c, words, 0, 0, { size: wide * size });
        c.restore();
      };

      c.lineJoin = "round";
      const edge = outline(0, 0, 1, 1, 0.05);
      // Fainter outlines below it lift the card off the page.
      for (let i = 5; i > 0; i--) {
        pen(c, ink, 0.12 * p);
        line(c, edge.map(([x, y]) => [x + i * 3, y + i * 4]));
      }
      pen(c, fill);
      solid(edge);
      pen(c, ink, 1, 1.75);
      line(c, edge, p * 1.6);

      if (back) {
        pen(c, ink, 0.85 * p);
        band(0, 0.14, 1, 0.32);
        let u = 0.1;
        pen(c, ink, p);
        bars.forEach((bar, i) => {
          const step = bar * 0.0125;
          if (i % 2 === 0) band(u, 0.5, u + step, 0.76);
          u += step;
        });
        print("Sample card", 0.1, 0.87, 0.034, ink, 0.8);
        return;
      }

      pen(c, accent, p);
      band(0.055, 0.1, 0.945, 0.24);
      print("STUDENT", 0.085, 0.172, 0.05, fill);

      // A scan turns the selfie into the engraved ID photo.
      pen(c, ink, 0.8, 1.25);
      line(c, outline(PHOTO.u, PHOTO.v, PHOTO.u + PHOTO.w, PHOTO.v + PHOTO.h, 0.015), p * 2 - 0.5);
      const scan = clamp((t % CYCLE) / 2.4);
      const across = (k) => PHOTO.u + PHOTO.w * k;
      for (let i = 1; i < PHOTO_ROWS; i++) {
        const v = i / PHOTO_ROWS;
        const half = portrait(v);
        if (!half) continue;
        const done = smooth((scan - v) * 8);
        const y = PHOTO.v + PHOTO.h * v;
        pen(c, ink, mix(0.35, 1, done) * p, mix(0.8, (tall * PHOTO.h) / PHOTO_ROWS / 1.9, done));
        line(c, [at(across(0.5 - half), y), at(across(0.5 + half), y)]);
      }
      if (scan < 1) {
        const y = PHOTO.v + PHOTO.h * scan;
        pen(c, accent, p, 2);
        line(c, [at(PHOTO.u - 0.02, y), at(PHOTO.u + PHOTO.w + 0.02, y)]);
      }

      print("Name", 0.41, 0.37, 0.03, ink, 0.75);
      print("Sample Student", 0.41, 0.46, 0.05, ink);
      print("University", 0.41, 0.6, 0.03, ink, 0.75);
      print("Sample University", 0.41, 0.69, 0.042, ink);
      print("Valid to 09/2027", 0.41, 0.845, 0.032, ink);
    },
    act() {
      turns += 1;
      return CYCLE;
    },
    label: () => "Turn it over",
  };
};
