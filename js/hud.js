/**
 * hud.js
 * Heads-up display: health bars with portrait tint, Breathing / Blood gauge,
 * stamina, combo counter, round timer (99 s), and Awakening / Ultimate indicator.
 */
const HUD = (() => {
  const ROUND_SECONDS = 99;

  function draw(ctx, players, timeLeftFrames, mode) {
    const W = ctx.canvas.width;
    const [p1, p2] = players;
    drawPlayerPanel(ctx, p1, 20, 20, false);
    drawPlayerPanel(ctx, p2, W - 20 - 300, 20, true);

    // Round timer in a small plaque
    const seconds = Math.max(0, Math.ceil(timeLeftFrames / 60));
    ctx.save();
    ctx.fillStyle = "rgba(10,4,12,0.7)";
    ctx.fillRect(W / 2 - 46, 14, 92, 54);
    ctx.strokeStyle = "#ff4d6d55";
    ctx.strokeRect(W / 2 - 46, 14, 92, 54);
    ctx.fillStyle = seconds <= 10 && mode !== "training" ? "#ff6b6b" : "#eef3ef";
    ctx.font = "bold 36px Segoe UI, Arial";
    ctx.textAlign = "center";
    ctx.fillText(mode === "training" ? "∞" : String(seconds).padStart(2, "0"), W / 2, 56);
    ctx.restore();

    // Combo counters
    drawCombo(ctx, p1, 20, 120, "left");
    drawCombo(ctx, p2, W - 20, 120, "right");
  }

  function drawPlayerPanel(ctx, p, x, y, mirrored) {
    const w = 300;
    ctx.save();
    // Character name + style
    ctx.textAlign = mirrored ? "right" : "left";
    ctx.fillStyle = "#eef3ef";
    ctx.font = "bold 14px Segoe UI, Arial";
    ctx.fillText(p.name, mirrored ? x + w : x, y - 6);
    ctx.fillStyle = p.palette.accent;
    ctx.font = "11px Segoe UI, Arial";
    ctx.fillText(p.character.style, mirrored ? x + w : x + 0, y - 6 + 0);

    // Health bar with gradient
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(x, y, w, 22);
    const hpRatio = p.hp / p.maxHp;
    const hpGrad = ctx.createLinearGradient(x, y, x + w, y);
    hpGrad.addColorStop(0, hpRatio > 0.3 ? "#6fd39a" : "#ff6b6b");
    hpGrad.addColorStop(1, hpRatio > 0.3 ? "#2b8a57" : "#b3263e");
    ctx.fillStyle = hpGrad;
    const hpW = w * hpRatio;
    ctx.fillRect(mirrored ? x + (w - hpW) : x, y, hpW, 22);
    ctx.strokeStyle = "#ffffff55";
    ctx.strokeRect(x, y, w, 22);

    // Stamina bar
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(x, y + 28, w, 8);
    ctx.fillStyle = "#ffd166";
    const stW = w * (p.stamina / p.maxStamina);
    ctx.fillRect(mirrored ? x + (w - stW) : x, y + 28, stW, 8);

    // Breathing / Blood gauge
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
    ctx.fillStyle = ready ? "#ffe066" : "#7d8f84";
    ctx.font = "bold 12px Segoe UI, Arial";
    ctx.fillText(ready ? (isDemon ? "BLOOD ARTS READY" : "AWAKENING READY") : "AWAKENING",
                 mirrored ? x + w : x, meterY + 42);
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