// Runs before first paint (loaded synchronously in <head>), so the page never flashes the wrong theme.
// An external file rather than an inline script, so a strict Content-Security-Policy still allows it.
(function () {
  var stored = null;
  try {
    stored = localStorage.getItem("theme");
  } catch (e) {}
  var theme =
    stored === "light" || stored === "dark"
      ? stored
      : window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark";
  document.documentElement.dataset.theme = theme;
})();
