/**
 * main.js
 * Entry point: wires the menu, pause, and result overlays to the game,
 * and handles screen switching.
 */
(function () {
  const canvas = document.getElementById("arena");
  Game.init(canvas);

  const screens = {
    menu: document.getElementById("menu"),
    game: document.getElementById("game")
  };
  const pauseOverlay = document.getElementById("pause-overlay");
  const resultOverlay = document.getElementById("result-overlay");

  let lastConfig = null;

  function showScreen(name) {
    Object.values(screens).forEach(s => s.classList.remove("active"));
    screens[name].classList.add("active");
  }

  function startMatch(mode) {
    lastConfig = {
      mode,
      aiStyle: document.getElementById("ai-style").value,
      aiArchetype: document.getElementById("ai-archetype").value
    };
    resultOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    showScreen("game");
    Game.start(lastConfig);
  }

  // Menu buttons
  document.querySelectorAll("[data-mode]").forEach(btn => {
    btn.addEventListener("click", () => startMatch(btn.dataset.mode));
  });

  // Pause
  function togglePause(force) {
    const next = typeof force === "boolean" ? force : !Game.paused;
    Game.setPaused(next);
    pauseOverlay.classList.toggle("hidden", !next);
  }
  document.getElementById("btn-pause").addEventListener("click", () => togglePause());
  document.getElementById("btn-resume").addEventListener("click", () => togglePause(false));

  function quitToMenu() {
    Game.stop();
    pauseOverlay.classList.add("hidden");
    resultOverlay.classList.add("hidden");
    showScreen("menu");
  }
  document.getElementById("btn-menu").addEventListener("click", quitToMenu);
  document.getElementById("btn-quit").addEventListener("click", quitToMenu);
  document.getElementById("btn-quit-result").addEventListener("click", quitToMenu);

  document.getElementById("btn-rematch").addEventListener("click", () => {
    if (lastConfig) startMatch(lastConfig.mode);
  });

  // Keyboard shortcuts for overlays and debug
  window.addEventListener("keydown", (e) => {
    if (!screens.game.classList.contains("active")) return;
    if (e.code === "Escape") togglePause();
    if (e.code === "F1") { e.preventDefault(); Game.toggleHitboxes(); }
  });
})();