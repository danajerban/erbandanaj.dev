import "./site.css";

// Only the main page has drawings.
if (document.querySelector("[data-figure]")) {
  import("./figures").then(({ startFigures }) => startFigures());
}

// Warsaw's wall-clock time in the footer, refreshed on the minute.
const clock = document.querySelector("[data-warsaw-time]");
if (clock) {
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Warsaw",
    hour: "2-digit",
    minute: "2-digit",
  });
  const tick = () => {
    clock.textContent = format.format(new Date());
  };
  tick();
  setInterval(tick, 30_000);
}
