/* Runs before first paint: applies the saved theme (dark is the default). */
(function () {
  try { var t = localStorage.getItem('ix27_theme'); if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); } catch (e) {}
})();
