// Light or dark for the document pages. A plain blocking script in <head>, so
// the page never flashes the wrong theme (the CSP rules out an inline one).
// The system setting decides until the visitor picks a theme with the button.
(() => {
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const read = () => {
    try {
      return localStorage.getItem("theme");
    } catch {
      return null; // storage blocked
    }
  };
  const save = (theme) => {
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // The choice still holds for this page.
    }
  };
  const apply = (theme) => {
    root.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      .setAttribute("content", theme === "dark" ? "#1f1f1f" : "#f2f0e3");
  };

  const chosen = read();
  apply(chosen === "dark" || chosen === "light" ? chosen : system.matches ? "dark" : "light");
  system.addEventListener("change", () => {
    if (!read()) apply(system.matches ? "dark" : "light");
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-theme-toggle]")) return;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    save(next);
    apply(next);
  });
})();
