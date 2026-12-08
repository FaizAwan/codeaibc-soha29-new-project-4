/**
 * hud.js
 * Heads-up display: health bars, Breathing / Sunlight gauge, stamina,
 * combo counter, round timer (99 s), and Awakening / Ultimate indicator.
 */
const HUD = (() => {
  const ROUND_SECONDS = 99;

  function draw(ctx, players, timeLeftFrames, mode) {
    const W = ctx.canvas.width;
    const [p1, p2] = players;
    drawPlayerPanel(ctx, p1, 20, 20, false);
    drawPlayerPanel(ctx, p2, W - 20 - 300, 20, true);

    // Round timer
    const seconds = Math.max(0, Math.ceil(timeLeftFrames / 60));
    ctx.save();
    ctx.fillStyle = seconds <= 10 ? "#ff6b6b" : "#eef3ef";
    ctx.font = "bold 36px Segoe UI, Arial";
    ctx.textAlign = "center";
    ctx.fillText(mode === "training" ? "∞" : String(seconds).padStart(2, "0"), W / 2, 56);
    ctx.restore();

    // Combo counters
    drawCombo(ctx, p1, 20, 110, "left");
    drawCombo(ctx, p2, W - 20, 110, "right");
  }

  function drawPlayerPanel(ctx, p, x, y, mirrored) {
    const w = 300;
    ctx.save();
    // Health bar
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(x, y, w, 22);
    const hpRatio = p.hp / p.maxHp;
    ctx.fillStyle = hpRatio > 0.3 ? "#6fd39a" : "#ff6b6b";
    const hpW = w * hpRatio;
    ctx.fillRect(mirrored ? x + (w - hpW) : x, y, hpW, 22);
    // Ghost (damage) bar: shows recent drop
    ctx.strokeStyle = "#ffffff55";
    ctx.strokeRect(x, y, w, 22);

    // Stamina bar
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(x, y + 28, w, 8);
    ctx.fillStyle = "#ffd166";
    const stW = w * (p.stamina / p.maxStamina);
    ctx.fillRect(mirrored ? x + (w - stW) : x, y + 28, stW, 8);

    // Breathing / Sunlight gauge
    const meterY = y + 42;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(x, meterY, w, 12);
    const isDemon = p.archetype === "demon";
    ctx.fillStyle = isDemon ? "#ff4d6d" : "#6ec8ff";
    const mW = w * (p.meter.value / p.meter.max);
    ctx.fillRect(mirrored ? x + (w - mW) : x, meterY, mW, 12);
    ctx.fillStyle = "#eef3ef";
    ctx.font = "11px Segoe UI, Arial";
    ctx.textAlign = mirrored ? "right" : "left";
    ctx.fillText(isDemon ? "Blood Gauge" : "Breathing", mirrored ? x + w : x, meterY + 26);

    // Awakening / Ultimate indicator
    const ready = p.meter.value >= 60;
    const ulX = mirrored ? x + w : x;
    ctx.textAlign = mirrored ? "right" : "left";
    ctx.fillStyle = ready ? "#ffe066" : "#7d8f84";
    ctx.font = "bold 12px Segoe UI, Arial";
    ctx.fillText(ready ? (isDemon ? "BLOOD ARTS READY" : "AWAKENING READY") : "AWAKENING", ulX, meterY + 42);

    // Name
    ctx.fillStyle = "#eef3ef";
    ctx.font = "bold 14px Segoe UI, Arial";
    ctx.fillText(p.name, ulX, y - 6);
    ctx.restore();
  }

  function drawCombo(ctx, p, x, y, side) {
    if (p.combo.hits < 2) return;
    ctx.save();
    ctx.textAlign = side === "left" ? "left" : "right";
    ctx.fillStyle = "#ffe066";
    ctx.font = "bold 28px Segoe UI, Arial";
    ctx.fillText(`${p.combo.hits} HIT`, x, y);
    ctx.font = "14px Segoe UI, Arial";
    ctx.fillStyle = "#eef3ef";
    ctx.fillText(`${p.combo.damage} dmg`, x, y + 20);
    ctx.restore();
  }

  return { draw, ROUND_SECONDS };
})();