import { TAU, clamp, dot, line, mix, pen, random, smooth, span, tag, text, toward } from "./kit";

// Sample questions, each at the middle of its topic's passages.
const TOPICS = [
  { name: "Courses", x: 0.22, y: 0.32, ask: "Which course should I start with?" },
  { name: "Onboarding", x: 0.76, y: 0.3, ask: "How do I set up my profile?" },
  { name: "Schedules", x: 0.32, y: 0.78, ask: "When is the next live call?" },
  { name: "FAQs", x: 0.72, y: 0.77, ask: "Where are my certificates?" },
];
const NEAREST = 7;
const HOLD = 6; // seconds before the next question
const TOP = 52; // room for the question

/** A question lands among the passages and lights up the closest ones. */
export const chatbot = () => {
  const rand = random(19);
  const spread = () => rand() + rand() + rand() - 1.5;
  const passages = TOPICS.flatMap((topic) =>
    Array.from({ length: 46 }, () => ({
      x: topic.x + spread() * 0.17,
      y: topic.y + spread() * 0.2,
      r: 1.4 + rand() * 1.8,
      phase: rand() * TAU,
    })),
  );
  const middle = ({ x, y }) => ({ x: x + 0.02, y: y + 0.03 });
  let topic = 0;
  let asked = 0;
  let spot = middle(TOPICS[0]);
  const at = { ...spot };

  const ask = (next, t, where = middle(TOPICS[next])) => {
    topic = next;
    asked = t;
    spot = where;
  };

  return {
    draw(c, frame) {
      const { w, h, t, dt, p, px, py, on, ink, accent, fill } = frame;
      if (t - asked > HOLD) ask((topic + 1) % TOPICS.length, t);
      at.x = mix(at.x, spot.x, toward(dt, 5));
      at.y = mix(at.y, spot.y, toward(dt, 5));
      const X = (u) => u * w;
      const Y = (v) => TOP + v * (h - TOP - 14);
      const qx = X(at.x);
      const qy = Y(at.y);
      const since = t - asked;
      const found = span(since, 0.6, 1.4);

      const placed = passages.map((d) => {
        const x = clamp(X(d.x) + Math.sin(t * 0.5 + d.phase) * 3, 8, w - 8);
        const y = clamp(Y(d.y) + Math.cos(t * 0.4 + d.phase) * 3, TOP, h - 8);
        return { x, y, r: d.r, far: Math.hypot(x - qx, y - qy) };
      });
      placed.forEach(({ x, y, r }, i) => {
        const near = on * Math.exp(-((Math.hypot(x - px, y - py) / 60) ** 2));
        pen(c, ink, smooth(p * 2 - i / placed.length) * mix(0.45, 1, near));
        dot(c, x, y, r + near * 1.5);
      });

      const nearest = placed.sort((a, b) => a.far - b.far).slice(0, NEAREST);
      pen(c, accent, found * 0.45, 1);
      c.beginPath();
      c.arc(qx, qy, (nearest[NEAREST - 1].far + 9) * found, 0, TAU);
      c.stroke();
      for (const { x, y } of nearest) {
        pen(c, accent, found, 1.5);
        line(c, [[qx, qy], [x, y]], found);
        dot(c, x, y, 4 * found);
      }
      pen(c, fill, p);
      dot(c, qx, qy, 9);
      pen(c, accent, p);
      dot(c, qx, qy, 6.5);

      TOPICS.forEach((item, i) => {
        const x = X(item.x);
        const y = Math.max(TOP + 6, Y(item.y) - h * 0.21);
        if (i === topic) tag(c, frame, item.name, x, y, accent, p);
        else {
          pen(c, ink, 0.75 * p);
          text(c, item.name, x, y, { align: "center", size: 12 });
        }
      });

      const words = TOPICS[topic].ask;
      pen(c, ink, p);
      text(c, words.slice(0, Math.ceil(words.length * clamp(since / 0.9))), w < 520 ? 18 : w * 0.05, 28, { size: 15 });
    },
    act({ t, w, h }, pressed) {
      if (!pressed) {
        ask((topic + 1) % TOPICS.length, t);
        return 3;
      }
      const where = { x: pressed.x / w, y: clamp((pressed.y - TOP) / (h - TOP - 14)) };
      const far = (item) => Math.hypot((item.x - where.x) * w, (item.y - where.y) * h);
      ask(TOPICS.reduce((best, item, i) => (far(item) < far(TOPICS[best]) ? i : best), 0), t, where);
      return 3;
    },
    label: () => "Ask another",
  };
};
