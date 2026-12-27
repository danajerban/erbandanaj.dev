import { TAU, along, box, curve, dot, line, mix, pen, smooth, span, text, tick } from "./kit";

const SOURCES = ["PubMed", "ClinicalTrials.gov", "Web", "Your files"];
const OUTPUTS = [
  { name: "Report", label: "Make a report" },
  { name: "Slides", label: "Make slides" },
  { name: "Dashboard", label: "Make a dashboard" },
  { name: "Excel", label: "Make an Excel file" },
];
const CALL = 1.1; // seconds for one trip to a source and back
const READ = SOURCES.length * CALL;
const RUN = READ + 5;

/** What each deliverable looks like at k from 0 (blank) to 1 (drafted). */
const CONTENTS = [
  // Report: a heading and paragraphs
  (c, x, y, w, h, k) => {
    line(c, [[x, y + 4], [x + w * 0.55, y + 4]], k * 4);
    for (let i = 0; i < 8; i++) {
      const at = y + 22 + (i * (h - 26)) / 7.5;
      line(c, [[x, at], [x + w * (i % 4 === 3 ? 0.6 : 1), at]], k * 4 - i * 0.35);
    }
  },
  // Slides: a title over two panels
  (c, x, y, w, h, k) => {
    line(c, [[x, y + 6], [x + w * 0.7, y + 6]], k * 3);
    const half = (w - 10) / 2;
    c.globalAlpha *= span(k, 0.3, 0.8);
    for (const left of [x, x + half + 10]) {
      box(c, left, y + 24, half, h - 30, 4);
      c.stroke();
    }
    line(c, curve(x + 6, y + h - 16, x + half - 6, y + 36), span(k, 0.5, 1));
  },
  // Dashboard: bars and a trend
  (c, x, y, w, h, k) => {
    for (let i = 0; i < 7; i++) {
      const tall = h * (0.25 + 0.08 * i + 0.1 * Math.sin(i * 2.3)) * span(k, i * 0.07, 0.55 + i * 0.07);
      box(c, x + (i * w) / 7, y + h - tall, w / 7 - 5, tall, 2);
      c.stroke();
    }
    line(c, curve(x, y + h * 0.55, x + w, y + 4), span(k, 0.5, 1));
  },
  // Excel: a grid
  (c, x, y, w, h, k) => {
    for (let i = 0; i <= 6; i++) line(c, [[x, y + (i * h) / 6], [x + w, y + (i * h) / 6]], k * 3 - i * 0.2);
    for (let i = 0; i <= 3; i++) line(c, [[x + (i * w) / 3, y], [x + (i * w) / 3, y + h]], k * 3 - i * 0.3);
  },
];

/** An agent loop calls its sources one by one, then drafts the deliverable. */
export const agent = () => {
  let output = 0;
  let began = 0;

  return {
    draw(c, { w, h, t, p, px, py, on, ink, accent, fill }) {
      const run = (t - began) % RUN;
      const small = w < 520;
      const cx = w * (small ? 0.47 : 0.46);
      const cy = h * 0.5;
      const r = Math.min(h * 0.2, w * 0.115);
      const left = small ? 18 : w * 0.08;
      c.lineCap = "round";

      SOURCES.forEach((name, i) => {
        const y = h * (0.2 + 0.2 * i);
        const lift = px < cx ? on * 6 * Math.exp(-(((py - y) / 30) ** 2)) : 0;
        const label = small && i === 1 ? "Trials" : name;
        c.font = '600 13px "Inter Variable", system-ui, sans-serif';
        const end = left + lift + c.measureText(label).width + 8;
        const path = curve(end, y, cx - r - 8, cy + (i - 1.5) * r * 0.32);
        const trip = (run - i * CALL) / CALL;
        const busy = trip > 0 && trip < 1;
        pen(c, busy ? accent : ink, busy ? 1 : 0.35, busy ? 1.75 : 1.25);
        line(c, path, p * 2 - i * 0.2);
        if (busy) {
          // Out to the source and back again
          const [x, at] = along(path, 1 - Math.sin(trip * Math.PI));
          dot(c, x, at, 4);
        }
        pen(c, busy ? accent : ink, p * (trip > 0 ? 1 : 0.65));
        text(c, label, left + lift, y);
      });

      // The loop: one segment closes for each source read.
      SOURCES.forEach((_, i) => {
        const from = -TAU / 4 + (i * TAU) / 4 + 0.07;
        const sweep = TAU / 4 - 0.14;
        const read = smooth((run - i * CALL) / CALL);
        for (const [color, alpha, part] of [[ink, 0.3, 1], [accent, 1, read]]) {
          if (!part) continue;
          pen(c, color, alpha * p, 5);
          c.beginPath();
          c.arc(cx, cy, r, from, from + sweep * part);
          c.stroke();
        }
      });
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU + t * 0.35;
        pen(c, ink, 0.55 * p, 1.1);
        line(c, [
          [cx + Math.cos(a) * r * 0.68, cy + Math.sin(a) * r * 0.68],
          [cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8],
        ]);
      }
      pen(c, ink, p);
      text(c, "Agent", cx, cy, { align: "center", size: small ? 12 : 14 });

      // The deliverable drafts itself once the reading is done.
      const drafted = span(run, READ, READ + 2);
      const pageW = Math.min(w * 0.27, 210);
      const pageH = Math.min(h * 0.62, pageW * 1.25);
      const x = w - pageW - (small ? 18 : w * 0.07);
      const y = cy - pageH / 2;
      pen(c, drafted ? accent : ink, drafted ? 1 : 0.35, 1.5);
      line(c, [[cx + r + 8, cy], [x - 6, cy]], p * 2 - 0.8);
      pen(c, fill, p);
      box(c, x, y, pageW, pageH, 10);
      c.fill();
      pen(c, ink, mix(0.35, 1, drafted) * p, 1.5);
      c.stroke();
      const pad = pageW * 0.12;
      pen(c, ink, 0.85, 1.4);
      CONTENTS[output](c, x + pad, y + pad, pageW - pad * 2, pageH - pad * 2, drafted);
      pen(c, drafted ? accent : ink, p);
      text(c, OUTPUTS[output].name, x + pageW / 2, y + pageH + 18, { align: "center" });
      const done = span(run, READ + 2, READ + 2.5);
      if (done) {
        pen(c, accent);
        dot(c, x + pageW, y, 12 * done);
        pen(c, fill, 1, 2);
        tick(c, x + pageW, y, 5, done);
      }
    },
    act({ t }) {
      output = (output + 1) % OUTPUTS.length;
      // Straight to the drafting: the sources are already read.
      began = t - READ;
      return 3;
    },
    label: () => OUTPUTS[(output + 1) % OUTPUTS.length].label,
  };
};
