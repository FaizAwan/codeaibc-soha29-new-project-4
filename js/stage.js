/**
 * stage.js
 * Renders the Infinite Castle arena: a dark endless hall of shifting
 * paper screens, lanterns, floating stone platforms, drifting ink mist,
 * and a parallax layer of blood-red cracks in the distance.
 * Pure drawing module; it does not affect gameplay (except for the
 * floor line exported as GROUND_Y in player.js).
 */
const Stage = (() => {
  // Pre-generated random data so the scene stays stable frame-to-frame
  const lanterns = [];
  const mists = [];
  const cracks = [];
  const pillars = [];
  let t = 0;

  function seed() {
    if (lanterns.length) return;
    for (let i = 0; i < 9; i++) {
      lanterns.push({ x: 60 + i * 110, y: 80 + (i % 3) * 30, phase: Math.random() * 6 });
    }
    for (let i = 0; i < 30; i++) {
      mists.push({ x: Math.random() * 960, y: 260 + Math.random() * 200,
                   r: 40 + Math.random() * 60, speed: 0.15 + Math.random() * 0.25 });
    }
    for (let i = 0; i < 6; i++) {
      cracks.push({ x: Math.random() * 960, y: 40 + Math.random() * 180,
                    len: 60 + Math.random() * 90, ang: Math.random() * 0.8 - 0.4 });
    }
    for (let i = 0; i < 14; i++) {
      pillars.push({ x: i * 80 - 20, w: 26 + (i % 3) * 8, h: 320 + (i % 4) * 40 });
    }
  }

  /** Background sky-hall gradient and blood-moon glow. */
  function drawSky(ctx, W, H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0a0410");
    g.addColorStop(0.55, "#1d0b1f");
    g.addColorStop(1, "#050308");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Blood moon
    const moon = ctx.createRadialGradient(W * 0.5, 120, 10, W * 0.5, 120, 140);
    moon.addColorStop(0, "rgba(255,80,110,0.55)");
    moon.addColorStop(1, "rgba(255,80,110,0)");
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#8c1d33";
    ctx.beginPath();
    ctx.arc(W * 0.5, 120, 36, 0, Math.PI * 2);
    ctx.fill();

    // Distant cracked space with thin red fissures
    ctx.strokeStyle = "rgba(255,60,90,0.35)";
    ctx.lineWidth = 1.5;
    for (const c of cracks) {
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + Math.cos(c.ang) * c.len, c.y + Math.sin(c.ang) * c.len);
      ctx.stroke();
    }
  }

  /** Parallax pillars and paper-screen walls of the castle hall. */
  function drawHall(ctx, W, H, camShift) {
    // Far wall with latticed shoji screens
    const wallTop = 150;
    ctx.fillStyle = "#1a0f1c";
    ctx.fillRect(0, wallTop, W, 280);
    ctx.strokeStyle = "rgba(255,200,140,0.12)";
    ctx.lineWidth = 1;
    for (let x = -((camShift * 0.3) % 80); x < W; x += 80) {
      ctx.strokeRect(x, wallTop + 20, 70, 220);
      for (let k = 1; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(x + k * 17.5, wallTop + 20);
        ctx.lineTo(x + k * 17.5, wallTop + 240);
        ctx.stroke();
      }
    }

    // Pillars (parallax, slightly faster than the wall)
    for (const p of pillars) {
      const px = ((p.x - camShift * 0.6) % (W + 160) + W + 160) % (W + 160) - 80;
      const g = ctx.createLinearGradient(px, 0, px + p.w, 0);
      g.addColorStop(0, "#241226");
      g.addColorStop(0.5, "#3a1d3c");
      g.addColorStop(1, "#1a0c1c");
      ctx.fillStyle = g;
      ctx.fillRect(px, 430 - p.h, p.w, p.h);
    }

    // Floating stone platforms
    ctx.fillStyle = "rgba(60,30,60,0.85)";
    const plats = [[120, 300, 150], [700, 290, 160], [420, 210, 120]];
    for (const [x, y, w] of plats) {
      ctx.fillRect(x, y, w, 10);
      ctx.fillStyle = "rgba(255,120,150,0.25)";
      ctx.fillRect(x, y, w, 2);
      ctx.fillStyle = "rgba(60,30,60,0.85)";
    }
  }

  /** Lanterns that flicker and light the scene. */
  function drawLanterns(ctx) {
    for (const l of lanterns) {
      const flick = 0.75 + Math.sin(t * 0.08 + l.phase) * 0.15;
      const glow = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 60);
      glow.addColorStop(0, `rgba(255,170,90,${0.35 * flick})`);
      glow.addColorStop(1, "rgba(255,170,90,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(l.x - 60, l.y - 60, 120, 120);
      ctx.fillStyle = `rgba(255,190,110,${flick})`;
      ctx.beginPath();
      ctx.ellipse(l.x, l.y, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(20,10,10,0.9)";
      ctx.beginPath();
      ctx.moveTo(l.x, 0);
      ctx.lineTo(l.x, l.y - 12);
      ctx.stroke();
    }
  }

  /** Floor: dark wood planks with ink-wash reflections. */
  function drawFloor(ctx, W, H, groundY) {
    const g = ctx.createLinearGradient(0, groundY, 0, H);
    g.addColorStop(0, "#2a1220");
    g.addColorStop(1, "#0a0408");
    ctx.fillStyle = g;
    ctx.fillRect(0, groundY, W, H - groundY);

    ctx.strokeStyle = "rgba(255,150,170,0.08)";
    ctx.lineWidth = 1;
    for (let y = groundY + 14; y < H; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.fillStyle = "#ff4d6d";
    ctx.globalAlpha = 0.5;
    ctx.fillRect(0, groundY, W, 2);
    ctx.globalAlpha = 1;
  }

  /** Drifting ink mist in the foreground. */
  function drawMist(ctx, W) {
    for (const m of mists) {
      m.x += m.speed;
      if (m.x - m.r > W) m.x = -m.r;
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
      g.addColorStop(0, "rgba(140,90,150,0.12)");
      g.addColorStop(1, "rgba(140,90,150,0)");
      ctx.fillStyle = g;
      ctx.fillRect(m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
    }
  }

  /**
   * Draw the full stage.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} W
   * @param {number} H
   * @param {number} groundY
   * @param {number} camShift  optional horizontal offset for parallax (fights move the camera slightly)
   */
  function draw(ctx, W, H, groundY, camShift = 0) {
    seed();
    t++;
    drawSky(ctx, W, H);
    drawHall(ctx, W, H, camShift);
    drawLanterns(ctx);
    drawFloor(ctx, W, H, groundY);
    drawMist(ctx, W);
  }

  return { draw };
})();