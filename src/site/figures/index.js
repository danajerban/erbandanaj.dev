import { agent } from "./agent";
import { card } from "./card";
import { chatbot } from "./chatbot";
import { evidence } from "./evidence";
import { forecast } from "./forecast";
import { seaside } from "./seaside";

const DRAWINGS = { agent, card, chatbot, evidence, forecast, seaside };
const APPEAR_SECONDS = 1.6;
/** Two steps after which every drawing shows a finished picture. */
const SETTLE_STEPS = [6.5, 2.6];

/** Runs one drawing while it is on screen. Paused, it holds its frame. */
const run = (figure) => {
  const canvas = figure.querySelector("canvas");
  const button = figure.querySelector("button");
  const c = canvas.getContext("2d");
  const drawing = DRAWINGS[figure.dataset.figure]();
  // Stays live, so each frame picks up the current theme.
  const theme = getComputedStyle(canvas);
  const color = (name) => theme.getPropertyValue(name).trim();
  const state = { t: 0, dt: 0, p: 0, px: 0, py: 0, on: 0 };
  let paused = false;
  let visible = false;
  let pointer = null;
  let request = 0;
  let before = 0;

  const frame = () => ({
    ...state,
    w: canvas.clientWidth,
    h: canvas.clientHeight,
    ink: color("--ink"),
    accent: color("--accent"),
    coral: color("--coral"),
    fill: color("--fill"),
  });

  const render = () => {
    const now = frame();
    if (!now.w || !now.h) return;
    const scale = Math.min(window.devicePixelRatio, 2);
    const width = Math.round(now.w * scale);
    const height = Math.round(now.h * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.clearRect(0, 0, now.w, now.h);
    drawing.draw(c, now);
    const label = drawing.label();
    if (button.textContent !== label) button.textContent = label;
  };

  /** Draws the current moment again, for a new size or theme. */
  const redraw = () => {
    state.dt = 0;
    render();
  };

  const step = (seconds) => {
    state.dt = seconds;
    state.t += seconds;
    state.p = Math.min(1, state.p + seconds / APPEAR_SECONDS);
    const ease = 1 - Math.exp(-seconds * 7);
    if (pointer) {
      state.px += (pointer.x - state.px) * ease;
      state.py += (pointer.y - state.py) * ease;
    }
    state.on += ((pointer && !paused ? 1 : 0) - state.on) * ease;
    render();
  };

  const loop = (now) => {
    // Capped, so a background tab does not jump ahead on return.
    step(before ? Math.min(0.05, (now - before) / 1000) : 0);
    before = now;
    request = requestAnimationFrame(loop);
  };

  const sync = () => {
    cancelAnimationFrame(request);
    before = 0;
    if (visible && !paused) request = requestAnimationFrame(loop);
  };

  const point = (event) => {
    const area = canvas.getBoundingClientRect();
    return { x: event.clientX - area.left, y: event.clientY - area.top };
  };
  const press = (at) => {
    const seconds = drawing.act(frame(), at);
    // Nothing is moving, so go straight to the result.
    if (paused) step(seconds);
  };

  new ResizeObserver(redraw).observe(canvas);
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      sync();
    },
    { threshold: 0.15 },
  ).observe(canvas);
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const at = point(event);
    if (!pointer && state.on < 0.05) Object.assign(state, { px: at.x, py: at.y });
    pointer = at;
  });
  canvas.addEventListener("pointerleave", () => {
    pointer = null;
  });
  canvas.addEventListener("click", (event) => press(point(event)));
  button.addEventListener("click", () => press());

  return {
    redraw,
    pause(value) {
      paused = value;
      if (paused && state.p < 1) SETTLE_STEPS.forEach(step);
      sync();
    },
  };
};

export const startFigures = () => {
  const figures = [...document.querySelectorAll("[data-figure]")].map(run);
  const toggle = document.querySelector("[data-figures-pause]");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false;

  const setPaused = (value) => {
    paused = value;
    toggle.textContent = paused ? "Play drawings" : "Pause drawings";
    figures.forEach((figure) => figure.pause(paused));
  };
  toggle.addEventListener("click", () => setPaused(!paused));
  calm.addEventListener("change", () => setPaused(calm.matches));
  setPaused(calm.matches);
  toggle.hidden = false;

  // A paused drawing has nothing else to redraw it in the new colours.
  new MutationObserver(() => figures.forEach((figure) => figure.redraw())).observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
};
