/**
 * hitbox.js
 * Combat / Hitbox Manager. Handles rectangle hitboxes that exist for a short
 * time (active frames), detects overlaps, applies damage, hitstun, knockback
 * and parries. Also spawns simple visual effects (slashes, sparks).
 */
const HitboxManager = (() => {
  const active = [];   // live hitboxes
  const effects = [];  // visual effects (no gameplay impact)

  /**
   * Create a hitbox attached to an owner.
   * @param {object} owner    Player who created it
   * @param {object} opts     { x, y, w, h, damage, duration, hitstun, knockX, knockY,
   *                            launch, stagger, color, lifeSteal, onHit }
   */
  function spawn(owner, opts) {
    active.push({
      owner,
      x: opts.x, y: opts.y, w: opts.w, h: opts.h,
      damage: opts.damage ?? 8,
      timer: opts.duration ?? 8,        // frames it stays active
      hitstun: opts.hitstun ?? 18,
      knockX: opts.knockX ?? 4,
      knockY: opts.knockY ?? 0,
      launch: !!opts.launch,            // pops target into the air
      stagger: !!opts.stagger,          // heavy stagger, can't be blocked well
      color: opts.color ?? "#ffffff",
      lifeSteal: opts.lifeSteal ?? 0,   // Demon Blood Arts heal on hit
      onHit: opts.onHit || null,
      hasHit: new Set()                 // each target hit at most once per hitbox
    });
  }

  /** Visual-only effect (slash arc, particles, text). */
  function addEffect(fx) {
    effects.push({ life: fx.life ?? 20, maxLife: fx.life ?? 20, ...fx });
  }

  /**
   * Resolve all hitboxes against all targets. Called once per frame.
   * @param {Array} players  Array of Player objects
   */
  function update(players) {
    for (let i = active.length - 1; i >= 0; i--) {
      const hb = active[i];
      hb.timer--;

      for (const target of players) {
        if (target === hb.owner || target.dead) continue;
        if (hb.hasHit.has(target)) continue;
        if (!rectsOverlap(hb, target.hurtbox())) continue;

        hb.hasHit.add(target);
        resolveHit(hb, target);
      }

      if (hb.timer <= 0) active.splice(i, 1);
    }

    // Update effects
    for (let i = effects.length - 1; i >= 0; i--) {
      effects[i].life--;
      if (effects[i].life <= 0) effects.splice(i, 1);
    }
  }

  /** Apply hit outcome: block, perfect parry, or damage. */
  function resolveHit(hb, target) {
    // Blocking / parrying check
    if (target.isBlocking()) {
      const parry = target.tryParry();
      if (parry) {
        // PERFECT PARRY: stagger attacker, restore target stamina
        hb.owner.applyStagger(40);
        target.restoreStamina(25);
        addEffect({ type: "text", x: target.x + target.w / 2, y: target.y - 30,
                    text: "PERFECT PARRY!", color: "#ffe066", life: 45 });
        addEffect({ type: "spark", x: target.x + target.w / 2, y: target.y + target.h / 2, color: "#ffe066", life: 18 });
        return;
      }
      // Normal guard: reduced damage, chip stamina
      const chip = Math.ceil(hb.damage * 0.25);
      target.takeDamage(chip, 0, 0, 0, false);
      target.drainStamina(hb.damage * 1.2);
      addEffect({ type: "spark", x: target.x + target.w / 2, y: target.y + target.h / 2, color: "#9bd3ff", life: 12 });
      return;
    }

    // Clean hit
    const dir = hb.owner.facing;
    target.takeDamage(hb.damage, hb.hitstun, hb.knockX * dir, hb.knockY, hb.launch, hb.stagger);
    hb.owner.combo.register(hb.damage);
    if (hb.lifeSteal) hb.owner.heal(hb.lifeSteal);
    addEffect({ type: "spark", x: target.x + target.w / 2, y: target.y + target.h / 2, color: hb.color, life: 14 });
    if (hb.onHit) hb.onHit(target);
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /** Draw all hitboxes (debug, toggled) and effects. */
  function draw(ctx, debug = false) {
    if (debug) {
      ctx.save();
      ctx.strokeStyle = "rgba(255,60,60,0.8)";
      for (const hb of active) ctx.strokeRect(hb.x, hb.y, hb.w, hb.h);
      ctx.restore();
    }
    for (const fx of effects) drawEffect(ctx, fx);
  }

  function drawEffect(ctx, fx) {
    const t = fx.life / fx.maxLife;
    ctx.save();
    ctx.globalAlpha = t;
    if (fx.type === "spark") {
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 3;
      const r = (1 - t) * 30 + 6;
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(fx.x + Math.cos(ang) * r * 0.4, fx.y + Math.sin(ang) * r * 0.4);
        ctx.lineTo(fx.x + Math.cos(ang) * r, fx.y + Math.sin(ang) * r);
        ctx.stroke();
      }
    } else if (fx.type === "slash") {
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 6 * t + 1;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius, fx.start, fx.end);
      ctx.stroke();
    } else if (fx.type === "text") {
      ctx.fillStyle = fx.color;
      ctx.font = "bold 18px Segoe UI, Arial";
      ctx.textAlign = "center";
      ctx.fillText(fx.text, fx.x, fx.y - (1 - t) * 20);
    } else if (fx.type === "wave") {
      // Water wave ring used by Breathing forms
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, (1 - t) * fx.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function clear() { active.length = 0; effects.length = 0; }

  return { spawn, addEffect, update, draw, clear };
})();