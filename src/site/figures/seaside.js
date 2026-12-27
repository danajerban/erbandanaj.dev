import { TAU, box, dot, line, mix, pen, random, smooth, toward } from "./kit";

const FLOORS = 3;
const ACROSS = 5;
const DOOR = 12; // the middle of the ground floor
const WAVES = 13;

/** A small hotel by the sea: pressed, the sun sets and the rooms light up. */
export const seaside = () => {
  let night = false;
  let dusk = 0;
  const rand = random(12);
  const stars = Array.from({ length: 40 }, () => [rand(), rand() * 0.42, 0.6 + rand() * 1.1, rand() * TAU]);
  const lateness = Array.from({ length: FLOORS * ACROSS }, () => rand());

  return {
    draw(c, { w, h, t, dt, p, px, py, on, ink, coral, fill }) {
      dusk = mix(dusk, night ? 1 : 0, toward(dt, 1.8));
      const sea = h * 0.62;
      const sunX = w * 0.27;
      const sunR = Math.min(h * 0.14, w * 0.1);
      const sunY = mix(h * 0.3, sea + sunR * 1.8, smooth(dusk));

      stars.forEach(([x, y, r, phase]) => {
        pen(c, ink, dusk * p * (0.55 + 0.4 * Math.sin(t * 1.4 + phase)));
        dot(c, x * w, 14 + y * h, r);
      });

      c.save();
      c.beginPath();
      c.rect(0, 0, w, sea);
      c.clip();
      pen(c, coral, p);
      dot(c, sunX, sunY, sunR * smooth(p * 2));
      pen(c, coral, 0.7 * p * (1 - dusk));
      for (let i = 1; i <= 3; i++) {
        c.beginPath();
        c.arc(sunX, sunY, sunR + i * 11 + Math.sin(t + i) * 2, 0, TAU);
        c.stroke();
      }
      c.restore();

      // Waves grow towards the shore, and swell under the pointer.
      for (let i = 0; i < WAVES; i++) {
        const near = i / (WAVES - 1);
        const y = mix(sea, h - 12, near ** 1.35);
        const points = [];
        for (let x = -10; x <= w + 10; x += 7) {
          const lift = on * 9 * Math.exp(-(((x - px) / 70) ** 2) - ((y - py) / 34) ** 2);
          const swell = i ? mix(1, 6, near) * Math.sin(x * mix(0.05, 0.018, near) + t * mix(0.9, 1.5, near) + i * 1.7) : 0;
          points.push([x, y + swell - lift]);
        }
        pen(c, ink, mix(0.9, 0.45, near));
        line(c, points, p * 2 - near * 0.8);
        if (!i) continue;
        // The sun's path on the water
        const half = sunR * mix(0.9, 0.4, near) * (0.75 + 0.25 * Math.sin(t * 2 + i * 2));
        pen(c, coral, p * (1 - dusk), 2.5);
        line(c, points.filter(([x]) => Math.abs(x - sunX) < half));
      }

      const wide = Math.min(w * 0.44, 300);
      const tall = Math.min(h * 0.4, wide * 0.66);
      const x0 = w - wide - w * 0.07;
      const y0 = sea - tall;
      pen(c, fill);
      c.fillRect(x0, y0, wide, tall);
      pen(c, ink, 1, 1.75);
      line(c, [[x0, sea], [x0, y0], [x0 + wide, y0], [x0 + wide, sea]], p * 1.8 - 0.2);
      line(c, [[x0 - 9, y0], [x0 + wide + 9, y0]], p * 2 - 1);
      const cell = wide / ACROSS;
      const floor = tall / FLOORS;
      lateness.forEach((late, i) => {
        const door = i === DOOR;
        const x = x0 + (i % ACROSS) * cell + cell * 0.24;
        const y = y0 + Math.floor(i / ACROSS) * floor + floor * 0.22;
        const high = floor * (door ? 0.78 : 0.48);
        const vacant = late > 0.9;
        pen(c, coral, vacant ? 0 : p * smooth(dusk * 2.4 - late * 1.4));
        box(c, x, y, cell * 0.52, high, 2);
        c.fill();
        pen(c, ink, smooth(p * 3 - 1.5));
        c.stroke();
        if (!door) line(c, [[x - cell * 0.09, y + high + 3], [x + cell * 0.61, y + high + 3]]);
      });
    },
    act() {
      night = !night;
      return 3;
    },
    label: () => (night ? "Bring back the sun" : "Turn on the lights"),
  };
};
