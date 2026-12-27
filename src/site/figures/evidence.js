import { along, box, curve, dot, line, mix, pen, random, span, text, tick } from "./kit";

// Sample papers, with the values the pipeline looks for in each.
const PAPERS = [
  {
    title: "Paper A",
    values: ["Incidence", "Prevalence", "Median age", "Stage", "5-year survival", "Relapse rate", "Treated share", "Response rate"],
  },
  {
    title: "Paper B",
    values: ["Patients", "Dose", "Follow-up", "Endpoint", "Hazard ratio", "Dropouts", "Safety events", "Trial sites"],
  },
];
const ROWS = 20;
const SCAN = 5; // seconds for the first pass
const RUN = 11;

/** A scan ties each value to its line in the paper, then a second pass checks it. */
export const evidence = () => {
  let paper = 0;
  let began = 0;
  const pages = PAPERS.map(({ values }, k) => {
    const rand = random(31 + k * 7);
    const lines = Array.from({ length: ROWS }, (_, i) => (i % 6 === 5 ? 0.35 + rand() * 0.3 : 0.86 + rand() * 0.14));
    const cited = values.map((_, i) => {
      const row = Math.round(1 + (i * (ROWS - 3)) / (values.length - 1));
      const long = 0.2 + rand() * 0.2;
      return { row, from: rand() * Math.max(0, lines[row] - long), long };
    });
    return { lines, cited };
  });

  return {
    draw(c, { w, h, t, p, px, py, on, ink, accent, fill }) {
      const run = (t - began) % RUN;
      const small = w < 520;
      const pageH = h * 0.82;
      const pageW = Math.min(pageH * 0.74, w * 0.4);
      const x = small ? 16 : w * 0.09;
      const y = (h - pageH) / 2 + 6;
      const pad = pageW * 0.1;
      const inner = pageW - pad * 2;
      const rowY = (row) => y + pad + 18 + (row * (pageH - pad * 2 - 18)) / (ROWS - 1);
      const { lines, cited } = pages[paper];
      c.lineCap = "round";

      // Two more papers wait behind the one being read.
      for (const back of [2, 1, 0]) {
        pen(c, fill);
        box(c, x + back * 7, y - back * 7, pageW, pageH, 8);
        c.fill();
        pen(c, ink, (back ? 0.35 : 1) * p, 1.5);
        c.stroke();
      }
      pen(c, ink, p);
      text(c, PAPERS[paper].title, x + pad, y + pad + 1, { size: 12 });
      lines.forEach((long, i) => {
        pen(c, ink, 0.32, 1.5);
        line(c, [[x + pad, rowY(i)], [x + pad + inner * long, rowY(i)]], p * 2 - i * 0.04);
      });
      if (run < SCAN) {
        const at = mix(y, y + pageH, run / SCAN);
        pen(c, accent, p, 2);
        line(c, [[x - 8, at], [x + pageW + 8, at]]);
      }

      const listX = w * 0.61;
      cited.forEach(({ row, from, long }, i) => {
        const at = rowY(row);
        const listY = h * (0.1 + (0.8 * i) / (cited.length - 1));
        const reached = ((at - y) / pageH) * SCAN;
        const found = span(run, reached, reached + 0.7);
        const checked = span(run, SCAN + 0.8 + i * 0.3, SCAN + 1.2 + i * 0.3);
        const near = on * Math.exp(-(((py - (px > listX - 30 ? listY : at)) / 16) ** 2));
        const start = x + pad + inner * from;
        const end = start + inner * long;
        pen(c, accent, found, 4);
        line(c, [[start, at], [end, at]], found);
        const path = curve(end + 5, at, listX - 12, listY);
        pen(c, near > 0.4 ? accent : ink, mix(0.45, 1, near), 1 + near);
        line(c, path, found);
        if (found > 0 && found < 1) {
          pen(c, accent);
          dot(c, ...along(path, found), 3);
        }
        pen(c, ink, mix(0.3, 1, found) * p);
        text(c, PAPERS[paper].values[i], listX, listY, { size: small ? 11.5 : 13 });
        pen(c, accent, 1, 2);
        tick(c, w - (small ? 16 : w * 0.09), listY, 4.5, checked);
      });
    },
    act({ t }) {
      paper = (paper + 1) % PAPERS.length;
      began = t;
      return RUN - 1;
    },
    label: () => "Next paper",
  };
};
