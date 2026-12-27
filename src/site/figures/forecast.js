import { clamp, line, mix, pen, random, smooth, tag, text, toward } from "./kit";

const FIRST = 2027;
const YEARS = 14;
const PATHS = 44;
const TOP = 1150; // $M at the top of the chart
// Made-up scenarios: years until launch, peak in $M, years to reach it, and
// the yearly loss once the patent ends.
const SCENARIOS = [
  { name: "Base case", launch: 1.5, peak: 620, ramp: 4.5, loss: 0.24 },
  { name: "Early launch", launch: 0.4, peak: 760, ramp: 3.8, loss: 0.24 },
  { name: "Strong rival", launch: 1.5, peak: 390, ramp: 5.5, loss: 0.32 },
];
const INPUTS = ["launch", "peak", "ramp", "loss"];
const MEDIAN = { launch: 0, peak: 1, ramp: 1, loss: 1 };

const revenue = (scenario, draw, year) => {
  const since = year - scenario.launch - draw.launch;
  if (since <= 0) return 0;
  const uptake = smooth(since / (scenario.ramp * draw.ramp * 1.35));
  return scenario.peak * draw.peak * uptake * Math.exp(-Math.max(0, year - 10) * scenario.loss * draw.loss);
};

/** Monte Carlo revenue paths that spread around a scenario's median. */
export const forecast = () => {
  const rand = random(7);
  const noise = () => rand() + rand() + rand() - 1.5; // bell-shaped, -1.5 to 1.5
  const draws = Array.from({ length: PATHS }, () => ({
    launch: noise() * 0.7,
    peak: 1 + noise() * 0.42,
    ramp: 1 + noise() * 0.25,
    loss: 1 + noise() * 0.3,
  }));
  let current = 0;
  const now = { ...SCENARIOS[0] };

  return {
    draw(c, frame) {
      const { w, h, dt, p, px, on, ink, accent } = frame;
      const target = SCENARIOS[current];
      for (const key of INPUTS) now[key] = mix(now[key], target[key], toward(dt, 4));

      const small = w < 520;
      const left = small ? 20 : w * 0.07;
      const right = w - left;
      const base = h - 46;
      const X = (year) => mix(left, right, year / (YEARS - 1));
      const Y = (value) => mix(base, 56, value / TOP);
      const path = (draw) =>
        Array.from({ length: 65 }, (_, i) => {
          const year = (i / 64) * (YEARS - 1);
          return [X(year), Y(revenue(now, draw, year))];
        });

      pen(c, ink, 0.35);
      line(c, [[left, base], [right, base]], p * 2);
      const every = small ? 4 : 2;
      for (let i = 0; i < YEARS; i++) {
        const named = i % every === 0;
        pen(c, ink, 0.35 * p);
        line(c, [[X(i), base], [X(i), base + (named ? 8 : 4)]]);
        if (!named) continue;
        pen(c, ink, 0.75 * p);
        text(c, String(FIRST + i), X(i), base + 22, { size: 12, weight: 500, align: i ? "center" : "left" });
      }

      c.lineJoin = "round";
      draws.forEach((draw, i) => {
        pen(c, ink, 0.26, 1);
        line(c, path(draw), p * 2 - i / PATHS);
      });
      pen(c, accent, 1, 3);
      line(c, path(MEDIAN), p * 1.6 - 0.6);

      pen(c, ink, p);
      text(c, target.name, left, 28, { size: 14 });
      pen(c, ink, 0.75 * p);
      text(c, small ? "Sample data" : "Yearly revenue, sample data", right, 28, { size: 12, weight: 500, align: "right" });

      // The reading follows the pointer, and rests near the peak without one.
      const year = Math.round(clamp(mix(9, ((px - left) / (right - left)) * (YEARS - 1), on), 0, YEARS - 1));
      const values = draws.map((draw) => revenue(now, draw, year)).sort((a, b) => a - b);
      const low = values[Math.floor(PATHS * 0.1)];
      const high = values[Math.floor(PATHS * 0.9)];
      const shown = smooth(p * 3 - 2);
      pen(c, accent, shown, 1.5);
      line(c, [[X(year), Y(low)], [X(year), Y(high)]]);
      for (const value of [low, high]) line(c, [[X(year) - 5, Y(value)], [X(year) + 5, Y(value)]]);
      const reading = `${FIRST + year}: $${Math.round(revenue(now, MEDIAN, year))}M`;
      tag(c, frame, reading, X(year), Math.max(58, Y(high) - 20), accent, shown);
    },
    act() {
      current = (current + 1) % SCENARIOS.length;
      return 2;
    },
    label: () => `Try "${SCENARIOS[(current + 1) % SCENARIOS.length].name}"`,
  };
};
