/**
 * game.js
 * Game state and the main loop logic: creates players, applies the mode
 * rules (versus / vs AI / training), handles round timer, KO and results,
 * and renders the arena background.
 */
const Game = (() => {
  let canvas, ctx;
  let players = [];
  let ai = null;
  let mode = "versus";
  let timeLeft = 0;
  let running = false;
  let paused = false;
  let over = false;
  let projectiles = [];
  let lastTime = 0;
  let accumulator = 0;
  const STEP = 1000 / 60;   // fixed 60 Hz logic step
  let showHitboxes = false;

  // Key maps
  const P1_KEYS = { left: "KeyA", right: "KeyD", jump: "KeyW", down: "KeyS", light: "KeyJ",
                    heavy: "KeyK", dash: "KeyL", charge: "Space", form: "KeyQ",
                    ultimate: "KeyE", block: "ShiftLeft" };
  const P2_KEYS = { left: "ArrowLeft", right: "ArrowRight", jump: "ArrowUp", down: "ArrowDown",
                    light: "Numpad1", heavy: "Numpad2", dash: "Numpad3", charge: "Numpad0",
                    form: "Numpad4", ultimate: "Numpad5", block: "ShiftRight" };

  function init(cnv) {
    canvas = cnv;
    ctx = canvas.getContext("2d");
  }

  /**
   * Start a match.
   * @param {object} cfg  { mode, aiStyle, aiArchetype }
   */
  function start(cfg) {
    mode = cfg.mode;
    over = false;
    paused = false;
    projectiles = [];
    HitboxManager.clear();

    const p1 = new Player({ id: 1, name: "Tanjiro", x: 160, color: "#2b8a57", archetype: "slayer", keys: P1_KEYS });
    let p2;
    if (mode === "ai") {
      ai = new AIController(cfg.aiStyle || "aggressive");
      p2 = new Player({ id: 2, name: cfg.aiArchetype === "demon" ? "Demon" : "Rival Slayer",
                        x: 720, color: cfg.aiArchetype === "demon" ? "#3a0d1c" : "#6a3b8c",
                        archetype: cfg.aiArchetype === "demon" ? "demon" : "slayer",
                        controlled: "ai", ai });
    } else {
      ai = null;
      p2 = new Player({ id: 2, name: "Rival", x: 720, color: "#8c3b3b", archetype: "slayer", keys: P2_KEYS });
    }
    players = [p1, p2];

    timeLeft = mode === "training" ? Infinity : HUD.ROUND_SECONDS * 60;
    document.getElementById("mode-label").textContent =
      mode === "versus" ? "Local 1v1 Versus" : mode === "ai" ? `vs AI (${cfg.aiStyle})` : "Training Mode";

    if (!running) {
      running = true;
      lastTime = performance.now();
      requestAnimationFrame(loop);
    }
  }

  function setPaused(p) { paused = p; }
  function stop() { running = false; players = []; ai = null; }
  function toggleHitboxes() { showHitboxes = !showHitboxes; }
  function reset(cfg) { start(cfg); }

  /** Build the input snapshot for a human player from the Input manager. */
  function readHumanInput(keys) {
    const d = (c) => Input.isDown(c);
    const p = (c) => Input.wasPressed(c);
    return {
      left: d(keys.left), right: d(keys.right), jump: p(keys.jump), down: d(keys.down),
      light: p(keys.light), heavy: p(keys.heavy), dash: p(keys.dash),
      charge: d(keys.charge), form: p(keys.form), ultimate: p(keys.ultimate),
      block: d(keys.block)
    };
  }

  /** Fixed-step update (60 Hz). */
  function update() {
    if (over || players.length === 0) return;

    const [p1, p2] = players;
    const in1 = p1.controlled === "human" ? readHumanInput(p1.keys) : p1.ai.decide(p1, p2);
    const in2 = p2.controlled === "human" ? readHumanInput(p2.keys) : p2.ai.decide(p2, p1);

    // Player logic
    p1.update(in1, p2);
    p2.update(in2, p1);

    // Projectiles (Blood Arts)
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.x += pr.vx;
      pr.life--;
      const target = players.find(pl => pl !== pr.owner && !pl.dead &&
        pr.x > pl.x && pr.x < pl.x + pl.w && pr.y > pl.y && pr.y < pl.y + pl.h);
      if (target) {
        if (target.isBlocking() && target.tryParry()) {
          pr.owner.applyStagger(20);
          target.restoreStamina(15);
        } else {
          target.takeDamage(pr.damage, 16, pr.vx * 0.4, 0, false);
          pr.owner.combo.register(pr.damage);
        }
        projectiles.splice(i, 1);
        continue;
      }
      if (pr.life <= 0 || pr.x < -20 || pr.x > canvas.width + 20) projectiles.splice(i, 1);
    }

    HitboxManager.update(players);

    if (mode !== "training") timeLeft--;
    checkEnd();
  }

  function checkEnd() {
    const [p1, p2] = players;
    if (p1.dead || p2.dead) {
      over = true;
      const text = p1.dead && p2.dead ? "DRAW" : p1.dead ? `${p2.name} WINS` : `${p1.name} WINS`;
      showResult(text, "KO!");
      return;
    }
    if (mode !== "training" && timeLeft <= 0) {
      over = true;
      const text = p1.hp === p2.hp ? "TIME - DRAW" : p1.hp > p2.hp ? `${p1.name} WINS` : `${p2.name} WINS`;
      showResult(text, "TIME UP");
    }
  }

  function showResult(text, sub) {
    document.getElementById("result-text").textContent = `${sub}: ${text}`;
    document.getElementById("result-overlay").classList.remove("hidden");
  }

  /** Draw the arena background, floor and sun/moon motif. */
  function drawBackground(W, H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1a2d24");
    g.addColorStop(1, "#0a1210");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Ukiyo-e style wave bands at the bottom
    ctx.strokeStyle = "rgba(110,200,255,0.12)";
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) {
        const y = GROUND_Y + 20 + row * 14 + Math.sin((x + row * 30) / 40) * 4;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Floor
    ctx.fillStyle = "#1f3a2a";
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = "#2b5a3e";
    ctx.fillRect(0, GROUND_Y, W, 3);
  }

  function draw() {
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    drawBackground(W, H);
    players.forEach(p => p.draw(ctx));
    // Blood Art projectiles
    for (const pr of projectiles) {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    HitboxManager.draw(ctx, showHitboxes);
    HUD.draw(ctx, players, timeLeft, mode);

    if (paused) {
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.fillRect(0, 0, W, H);
    }
  }

  /** Main RAF loop with a fixed-timestep accumulator. */
  function loop(now) {
    if (!running) return;
    const dt = Math.min(100, now - lastTime);
    lastTime = now;
    if (!paused) {
      accumulator += dt;
      while (accumulator >= STEP) {
        update();
        accumulator -= STEP;
      }
    }
    draw();
    Input.endFrame();
    requestAnimationFrame(loop);
  }

  return { init, start, stop, setPaused, reset, toggleHitboxes, get paused() { return paused; } ,
           get projectiles() { return projectiles; }, set projectiles(v) { projectiles = v; } };
})();