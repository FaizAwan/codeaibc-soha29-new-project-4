/**
 * main.js
 * Entry point: builds the character roster on the menu, wires the menu,
 * pause and result overlays to the game, and handles screen switching.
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
  const p1Roster = document.getElementById("p1-roster");
  const p2Roster = document.getElementById("p2-roster");
  const preview = document.getElementById("p1-preview");
  const p2Label = document.getElementById("p2-label");

  // Current selections
  const selected = { p1: "tanjiro", p2: "rengoku" };
  let lastConfig = null;

  function showScreen(name) {
    Object.values(screens).forEach(s => s.classList.remove("active"));
    screens[name].classList.add("active");
  }

  /** Draw a small portrait of a character on a canvas inside a roster card. */
  function drawPortrait(cnv, ch) {
    const c = cnv.getContext("2d");
    cnv.width = 46; cnv.height = 52;
    c.clearRect(0, 0, 46, 52);
    c.fillStyle = "#0b0f0d";
    c.fillRect(0, 0, 46, 52);
    // Body
    const g = c.createLinearGradient(0, 24, 0, 52);
    g.addColorStop(0, ch.palette.body);
    g.addColorStop(1, ch.palette.haori);
    c.fillStyle = g;
    c.fillRect(12, 24, 22, 28);
    // Head
    c.fillStyle = ch.palette.skin;
    c.beginPath(); c.arc(23, 18, 9, 0, Math.PI * 2); c.fill();
    // Hair
    c.fillStyle = ch.palette.hair;
    c.beginPath(); c.arc(23, 15, 9.5, Math.PI, 0); c.fill();
    // Sword glow
    c.strokeStyle = ch.palette.trail;
    c.shadowColor = ch.palette.trail;
    c.shadowBlur = 6;
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(34, 30); c.lineTo(44, 14); c.stroke();
    c.shadowBlur = 0;
  }

  /** Build one roster grid. */
  function buildRoster(container, slot) {
    container.innerHTML = "";
    ROSTER_ORDER.forEach(id => {
      const ch = CHARACTERS[id];
      const card = document.createElement("button");
      card.className = "char-card" + (ch.archetype === "demon" ? " demon-card" : "");
      card.type = "button";
      card.title = ch.name;
      const cnv = document.createElement("canvas");
      drawPortrait(cnv, ch);
      const name = document.createElement("span");
      name.textContent = ch.name.split(" ").slice(-1)[0];
      card.appendChild(cnv);
      card.appendChild(name);
      if (selected[slot] === id) card.classList.add("selected");
      card.addEventListener("click", () => {
        selected[slot] = id;
        buildRoster(p1Roster, "p1");
        buildRoster(p2Roster, "p2");
        updatePreview();
      });
      container.appendChild(card);
    });
  }

  function updatePreview() {
    const ch = CHARACTERS[selected.p1];
    const opp = CHARACTERS[selected.p2];
    preview.innerHTML = `<b>${ch.name}</b> - ${ch.style}. ${ch.desc}<br>` +
      `Opponent: <b>${opp.name}</b> - ${opp.style}.`;
  }

  /** Versus uses P2 selection too; AI uses the same selector for the rival. */
  function refreshModeLabel() {
    const modeVersus = document.querySelector('[data-mode="versus"]');
    p2Label.textContent = "Opponent / Player 2";
  }

  buildRoster(p1Roster, "p1");
  buildRoster(p2Roster, "p2");
  updatePreview();
  refreshModeLabel();

  function startMatch(mode) {
    lastConfig = {
      mode,
      aiStyle: document.getElementById("ai-style").value,
      p1Character: selected.p1,
      p2Character: selected.p2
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