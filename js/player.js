/**
 * player.js
 * Player Controller. Handles movement, jumping, dashing (with invincibility
 * frames), light/heavy/aerial combos, directional blocking with Perfect Parry
 * windows, stagger/hitstun, Breathing forms and Demon Blood Arts.
 * Each Player now takes a character id so its look and stats come from
 * characters.js.
 */
const GROUND_Y = 430;      // floor line in canvas coordinates
const ARENA_W = 960;
const GRAVITY = 0.7;

class Player {
  /**
   * @param {object} cfg
   *   id: 1 | 2
   *   x: starting x
   *   keys: key map for this player
   *   character: character id from CHARACTERS
   *   controlled: "human" | "ai"
   *   ai: AIController for AI players
   */
  constructor(cfg) {
    const ch = getCharacter(cfg.character);
    this.id = cfg.id;
    this.character = ch;
    this.name = ch.name;
    this.keys = cfg.keys || null;
    this.palette = ch.palette;
    this.archetype = ch.archetype;
    this.speedMul = ch.speed;
    this.powerMul = ch.power;
    this.controlled = cfg.controlled || "human";
    this.ai = cfg.controlled === "ai" ? cfg.ai : null;

    // Body / physics
    this.w = 46;
    this.h = 92;
    this.x = cfg.x;
    this.y = GROUND_Y - this.h;
    this.vx = 0;
    this.vy = 0;
    this.facing = cfg.x < ARENA_W / 2 ? 1 : -1;
    this.onGround = true;
    this.jumpsLeft = 2;                 // double-jump / air recovery
    this.wallSliding = false;

    // Stats
    this.maxHp = ch.maxHp;
    this.hp = this.maxHp;
    this.maxStamina = 100;
    this.stamina = this.maxStamina;
    this.dead = false;

    // Breathing meter / resource
    this.meter = BreathingMeter.create(this.archetype);

    // Combat state
    this.combo = new ComboCounter();
    this.comboIndex = 0;                // 0..3 for the 4-hit light string
    this.comboTimer = 0;
    this.attackCooldown = 0;
    this.attackTimer = 0;               // frames remaining in current attack animation
    this.attackType = null;             // "light" | "heavy" | "air" | "form"

    this.hitstun = 0;
    this.staggerTimer = 0;
    this.blockHeld = false;
    this.blockTimer = 0;                // frames since block was pressed (parry window)
    this.parryWindow = 8;               // frames before a hit that count as perfect
    this.blockLocked = 0;               // block can't be re-used right after parry
    this.dashTimer = 0;                 // frames of dash remaining
    this.dashCooldown = 0;
    this.invulnFrames = 0;              // i-frames (dash / ultimate)
    this.formTimer = 0;                 // remaining frames of an active breathing form
    this.activeForm = null;
    this.crouching = false;
    this.flash = 0;                     // damage flash
    this.swingTrail = [];               // recent sword positions for trail rendering

    // Demon-specific
    this.regenTimer = 0;
  }

  // ---------- Queries used by other systems ----------

  hurtbox() {
    const h = this.crouching ? this.h * 0.6 : this.h;
    return { x: this.x + 6, y: this.y + (this.h - h), w: this.w - 12, h };
  }

  isBlocking() {
    return this.blockHeld && this.staggerTimer <= 0 && this.hitstun <= 0;
  }

  isBusy() {
    return this.attackTimer > 0 || this.hitstun > 0 || this.staggerTimer > 0 || this.dashTimer > 0 || this.formTimer > 0;
  }

  /** True when a hit landing right now is inside the perfect parry window. */
  tryParry() {
    if (this.blockTimer > 0 && this.blockTimer <= this.parryWindow && this.blockLocked <= 0) {
      this.blockLocked = 20;
      return true;
    }
    return false;
  }

  // ---------- State mutation helpers ----------

  takeDamage(amount, hitstun = 0, knockX = 0, knockY = 0, launch = false, stagger = false) {
    if (this.invulnFrames > 0 || this.dead) return;
    this.hp = Math.max(0, this.hp - amount);
    this.flash = 6;
    if (hitstun > 0) this.hitstun = Math.max(this.hitstun, hitstun);
    this.vx = knockX;
    if (knockY) this.vy = knockY;
    if (launch) { this.vy = -12; this.onGround = false; }
    if (stagger) this.staggerTimer = 30;
    this.attackTimer = 0;
    this.comboIndex = 0;
    this.formTimer = 0;
    if (this.hp <= 0) this.dead = true;
  }

  drainStamina(amount) { this.stamina = Math.max(0, this.stamina - amount); }
  restoreStamina(amount) { this.stamina = Math.min(this.maxStamina, this.stamina + amount); }
  heal(amount) { this.hp = Math.min(this.maxHp, this.hp + amount); }
  applyStagger(frames) { this.staggerTimer = Math.max(this.staggerTimer, frames); this.attackTimer = 0; }

  // ---------- Per-frame update ----------

  /**
   * @param {object} input  Either the keyboard map snapshot (human) or AI command set
   * @param {object} opponent
   */
  update(input, opponent) {
    if (this.dead) return;
    this.facing = opponent.x + opponent.w / 2 > this.x + this.w / 2 ? 1 : -1;

    // Timers
    this.attackCooldown = Math.max(0, this.attackCooldown - 1);
    this.dashCooldown = Math.max(0, this.dashCooldown - 1);
    this.invulnFrames = Math.max(0, this.invulnFrames - 1);
    this.flash = Math.max(0, this.flash - 1);
    this.blockLocked = Math.max(0, this.blockLocked - 1);
    this.hitstun = Math.max(0, this.hitstun - 1);
    this.staggerTimer = Math.max(0, this.staggerTimer - 1);
    this.attackTimer = Math.max(0, this.attackTimer - 1);
    this.dashTimer = Math.max(0, this.dashTimer - 1);
    this.formTimer = Math.max(0, this.formTimer - 1);
    if (this.comboTimer > 0) this.comboTimer--; else this.comboIndex = 0;
    if (this.comboTimer === 0) this.combo.reset();

    // Block timing (time since block was pressed)
    if (this.blockHeld) this.blockTimer++;
    else this.blockTimer = 0;

    // Stamina regen
    this.stamina = Math.min(this.maxStamina, this.stamina + 0.15);

    // Demon passive health regen (Blood Arts)
    if (this.archetype === "demon" && this.meter.sunlight < 40) {
      this.regenTimer++;
      if (this.regenTimer >= 30) { this.heal(1); this.regenTimer = 0; }
    }

    const can = !this.dead && this.hitstun <= 0 && this.staggerTimer <= 0;

    // Breathing meter update
    BreathingMeter.update(this.meter, this);
    this.meter.charging = !!input.charge && this.onGround && !this.isBusy();

    // Movement input (only if free to act)
    if (can && !this.isBusy()) {
      this.crouching = !!input.down && this.onGround;
      this.blockHeld = !!input.block && this.onGround;
      if (this.blockHeld) this.vx *= 0.6; else this.vx = 0;
      const speed = this.crouching ? 0 : 4.2 * this.speedMul;
      if (!this.blockHeld) {
        if (input.left) this.vx = -speed;
        else if (input.right) this.vx = speed;
        else this.vx = 0;
      }
      if (input.jump && this.jumpsLeft > 0 && !this.crouching) {
        this.vy = -13;
        this.jumpsLeft--;
        this.onGround = false;
      }
      if (input.dash && this.dashCooldown <= 0 && this.stamina >= 12) {
        this.startDash();
      }
      if (input.light && this.attackCooldown <= 0) this.startLight(input.light);
      if (input.heavy && this.attackCooldown <= 0) this.startHeavy();
      if (input.form && this.attackCooldown <= 0) this.tryBreathingForm();
      if (input.ultimate && this.attackCooldown <= 0) this.tryUltimate();
    } else {
      this.blockHeld = false;
      if (this.dashTimer <= 0 && this.hitstun > 0) this.vx *= 0.9;
    }

    // Dash override
    if (this.dashTimer > 0) {
      this.vx = this.facing * 13;
      this.invulnFrames = Math.max(this.invulnFrames, 4);
    }

    // Physics
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y + this.h >= GROUND_Y) {
      this.y = GROUND_Y - this.h;
      this.vy = 0;
      if (!this.onGround) this.jumpsLeft = 2;
      this.onGround = true;
    }
    // Wall-run / air recovery: stick briefly on arena walls while falling
    this.wallSliding = false;
    if (!this.onGround && (this.x <= 0 || this.x + this.w >= ARENA_W)) {
      this.wallSliding = this.vy > 0;
      if (this.wallSliding) this.vy = Math.min(this.vy, 2);
      if (this.jumpsLeft < 1) this.jumpsLeft = 1; // air recovery
    }
    this.x = Math.max(0, Math.min(ARENA_W - this.w, this.x));

    // Sword trail history (used by draw)
    this.swingTrail.push({ x: this.x + this.w / 2 + this.facing * 40, y: this.y + 30 });
    if (this.swingTrail.length > 8) this.swingTrail.shift();

    // Attack-only light combo progression
    if (this.attackTimer === 0 && this.attackType === "light") this.attackType = null;

    // Charging indicator blocks movement
    if (this.meter.charging) this.vx = 0;
  }

  // ---------- Actions ----------

  startDash() {
    this.dashTimer = 12;
    this.dashCooldown = 40;
    this.drainStamina(12);
    HitboxManager.addEffect({ type: "wave", x: this.x + this.w / 2, y: this.y + this.h / 2,
                              radius: 40, color: this.palette.trail, life: 12 });
  }

  /** 4-hit light combo string. Each hit is a slightly different slash. */
  startLight() {
    const stepDamage = [6, 7, 8, 12].map(d => Math.round(d * this.powerMul));
    const idx = this.comboIndex;
    this.comboIndex = (idx + 1) % 4;
    this.comboTimer = 40;
    this.attackTimer = 14;
    this.attackCooldown = 12;
    this.attackType = "light";
    const isFinisher = idx === 3;
    this.spawnSlash({
      damage: stepDamage[idx],
      hitstun: isFinisher ? 26 : 16,
      knockX: isFinisher ? 6 : 3,
      stagger: isFinisher,
      duration: 8,
      reach: isFinisher ? 70 : 56,
      color: this.palette.trail
    });
  }

  startHeavy() {
    if (!BreathingMeter.spend(this.meter, 0)) return;
    this.attackTimer = 26;
    this.attackCooldown = 40;
    this.attackType = "heavy";
    this.spawnSlash({
      damage: Math.round(18 * this.powerMul), hitstun: 30, knockX: 5, knockY: -6, launch: true,
      duration: 12, reach: 74, color: this.palette.accent
    });
  }

  /** Aerial combo is triggered when attacking while airborne. */
  startAerial() {
    this.attackTimer = 22;
    this.attackCooldown = 18;
    this.attackType = "air";
    this.spawnSlash({
      damage: Math.round(10 * this.powerMul), hitstun: 22, knockX: 2, knockY: 4,
      duration: 14, reach: 60, color: this.palette.trail, down: true
    });
  }

  spawnSlash(o) {
    const cx = this.x + this.w / 2 + this.facing * (o.reach / 2 + 10);
    const cy = this.y + this.h * 0.4;
    HitboxManager.spawn(this, {
      x: cx - o.reach / 2, y: o.down ? cy : cy - 30,
      w: o.reach, h: o.down ? 60 : 50,
      damage: o.damage, hitstun: o.hitstun,
      knockX: o.knockX, knockY: o.knockY,
      launch: o.launch, stagger: o.stagger,
      duration: o.duration, color: o.color
    });
    HitboxManager.addEffect({
      type: "slash", x: this.x + this.w / 2, y: cy,
      radius: o.reach * 0.7,
      start: this.facing > 0 ? -1.2 : Math.PI - 0.6,
      end: this.facing > 0 ? 0.6 : Math.PI + 1.2,
      color: o.color, life: 10
    });
  }

  /** Breathing Form (Q / 4): Water Surface Slash on ground, Water Wheel in air. */
  tryBreathingForm() {
    if (this.archetype === "demon") return this.bloodArtProjectile();
    if (!this.onGround) {
      const f = BreathingMeter.FORMS.waterSecond;
      if (!BreathingMeter.spend(this.meter, f.cost)) return;
      this.activeForm = "waterSecond";
      this.formTimer = f.duration;
      this.attackCooldown = 30;
      this.vy = -3;
      for (let i = 0; i < f.hits; i++) {
        setTimeout(() => this.spawnSlash({
          damage: Math.round(f.damage * this.powerMul), hitstun: 14, knockX: 2, knockY: 3,
          duration: 10, reach: 80, color: this.palette.trail
        }), i * 260);
      }
    } else {
      const f = BreathingMeter.FORMS.waterFirst;
      if (!BreathingMeter.spend(this.meter, f.cost)) return;
      this.activeForm = "waterFirst";
      this.formTimer = f.duration;
      this.attackCooldown = 30;
      this.dashTimer = 10;
      this.invulnFrames = 10;
      this.spawnSlash({
        damage: Math.round(f.damage * this.powerMul), hitstun: 22, knockX: 7,
        duration: 12, reach: 100, color: this.palette.trail
      });
    }
  }

  /** Ultimate Awakening (E / 5): Constant Flux, cinematic wide strike. */
  tryUltimate() {
    if (this.archetype === "demon") {
      // Demon ultimate: Blood Arts burst that heals on hit
      if (!BreathingMeter.spend(this.meter, 50)) return;
      this.attackCooldown = 60;
      this.attackTimer = 30;
      HitboxManager.spawn(this, {
        x: this.x - 80, y: this.y - 40, w: this.w + 160, h: this.h + 60,
        damage: Math.round(28 * this.powerMul), hitstun: 26, knockX: 6, knockY: -4, launch: true,
        duration: 16, color: this.palette.accent, lifeSteal: 10
      });
      HitboxManager.addEffect({ type: "wave", x: this.x + this.w / 2, y: this.y + this.h / 2,
                                radius: 120, color: this.palette.accent, life: 24 });
      return;
    }
    const f = BreathingMeter.FORMS.waterTenth;
    if (!BreathingMeter.spend(this.meter, f.cost)) return;
    this.activeForm = "waterTenth";
    this.formTimer = f.duration;
    this.attackCooldown = 120;
    this.invulnFrames = 30; // cinematic: invulnerable while the form plays out
    // Multi-wave cinematic
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        if (this.dead) return;
        HitboxManager.spawn(this, {
          x: this.x + this.w / 2 + this.facing * 20 - 120, y: this.y - 60,
          w: 240, h: 150, damage: Math.round(f.damage / 5 * 2 * this.powerMul), hitstun: 20,
          knockX: 4, knockY: -2, launch: i === 4, duration: 10, color: this.palette.accent
        });
        HitboxManager.addEffect({ type: "wave", x: this.x + this.w / 2, y: this.y + this.h / 2,
                                  radius: 60 + i * 40, color: this.palette.accent, life: 16 });
      }, i * 130);
    }
  }

  /** Demon ranged projectile art. */
  bloodArtProjectile() {
    const f = BreathingMeter.FORMS.bloodArtProjectile;
    if (!BreathingMeter.spend(this.meter, f.cost)) return;
    this.attackCooldown = 30;
    this.attackTimer = 10;
    const proj = {
      x: this.x + this.w / 2, y: this.y + this.h * 0.35,
      vx: this.facing * f.speed, life: 120, color: this.palette.accent,
      damage: Math.round(f.damage * this.powerMul), owner: this
    };
    Game.projectiles.push(proj);
  }

  // ---------- Drawing ----------

  /** Draw a simple sword with a glowing edge. */
  drawSword(ctx, handX, handY, len, angle) {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(angle);
    // Blade
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, "#f2f6fb");
    g.addColorStop(1, this.palette.trail);
    ctx.fillStyle = g;
    ctx.fillRect(0, -2.5, len, 5);
    // Guard
    ctx.fillStyle = "#c9a14a";
    ctx.fillRect(-3, -6, 4, 12);
    // Glow
    ctx.shadowColor = this.palette.trail;
    ctx.shadowBlur = 10;
    ctx.fillStyle = this.palette.trail;
    ctx.fillRect(0, -1, len, 2);
    ctx.restore();
  }

  /** Draw the character's hair cap, head and face. */
  drawHead(ctx, cx, cy) {
    const p = this.palette;
    // Head
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    // Hair
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.arc(cx, cy - 3, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - 15, cy - 3, 4, 10);
    // Eyes (accent colour for demons / special characters)
    ctx.fillStyle = this.archetype === "demon" ? p.accent : "#1b1b1b";
    ctx.fillRect(cx - 6 + this.facing * 2, cy - 1, 3, 3);
    ctx.fillRect(cx + 3 + this.facing * 2, cy - 1, 3, 3);
  }

  /** Draw haori/outfit pattern based on character. */
  drawOutfit(ctx, hurt) {
    const p = this.palette;
    const id = this.character.id;
    if (id === "tanjiro") {
      // Checkered haori
      ctx.fillStyle = p.haori;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        if ((i + j) % 2 === 0) ctx.fillRect(hurt.x + 4 + i * 9, hurt.y + 18 + j * 12, 8, 10);
      }
    } else if (id === "zenitsu") {
      // Yellow with lightning zigzags
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hurt.x + 8, hurt.y + 20);
      ctx.lineTo(hurt.x + 18, hurt.y + 34);
      ctx.lineTo(hurt.x + 12, hurt.y + 46);
      ctx.lineTo(hurt.x + 26, hurt.y + 62);
      ctx.stroke();
    } else if (id === "inosuke") {
      // Boar mask: tusks and stripes
      ctx.fillStyle = "#c9b28a";
      ctx.fillRect(hurt.x + 8, hurt.y + 8, 3, 8);
      ctx.fillRect(hurt.x + hurt.w - 11, hurt.y + 8, 3, 8);
      ctx.fillStyle = p.haori;
      ctx.fillRect(hurt.x + 4, hurt.y + 24, hurt.w - 8, 4);
    } else if (id === "shinobu") {
      // Butterfly-wing haori
      ctx.fillStyle = p.accent;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(hurt.x, hurt.y + 20);
      ctx.lineTo(hurt.x - 10, hurt.y + 40);
      ctx.lineTo(hurt.x + 4, hurt.y + 60);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (id === "rengoku") {
      // Flame pattern
      ctx.fillStyle = p.accent;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(hurt.x + 8 + i * 12, hurt.y + hurt.h);
        ctx.lineTo(hurt.x + 12 + i * 12, hurt.y + 40);
        ctx.lineTo(hurt.x + 16 + i * 12, hurt.y + hurt.h);
        ctx.fill();
      }
    } else if (id === "giyu") {
      // Dark haori with water wave hem
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= hurt.w; x += 6) {
        const y = hurt.y + hurt.h - 8 + Math.sin(x / 3) * 2;
        if (x === 0) ctx.moveTo(hurt.x + x, y); else ctx.lineTo(hurt.x + x, y);
      }
      ctx.stroke();
    } else if (id === "nezuko") {
      // Bamboo muzzle
      ctx.fillStyle = "#3e6b2e";
      ctx.fillRect(hurt.x + 10, hurt.y + 2, hurt.w - 20, 6);
    } else if (this.archetype === "demon") {
      // Demon markings
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hurt.x + 6, hurt.y + 10);
      ctx.lineTo(hurt.x + hurt.w - 6, hurt.y + 30);
      ctx.stroke();
      if (id === "kokushibo") {
        // Extra eyes on the body
        ctx.fillStyle = p.accent;
        ctx.fillRect(hurt.x + 10, hurt.y + 40, 3, 3);
        ctx.fillRect(hurt.x + hurt.w - 13, hurt.y + 40, 3, 3);
      }
    }
  }

  draw(ctx) {
    ctx.save();
    const flash = this.flash > 0;
    const p = this.palette;
    const bodyColor = flash ? "#ffffff" : p.body;
    const hurt = this.hurtbox();

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(this.x + this.w / 2, GROUND_Y + 2, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Faint aura behind the body, colour from the character palette
    ctx.globalAlpha = 0.18;
    const aura = ctx.createRadialGradient(hurt.x + hurt.w / 2, hurt.y + hurt.h / 2, 10,
                                          hurt.x + hurt.w / 2, hurt.y + hurt.h / 2, 60);
    aura.addColorStop(0, p.accent);
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aura;
    ctx.fillRect(hurt.x - 40, hurt.y - 30, hurt.w + 80, hurt.h + 60);
    ctx.globalAlpha = 1;

    // Invulnerability aura
    if (this.invulnFrames > 0) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = p.trail;
      ctx.fillRect(hurt.x - 4, hurt.y - 4, hurt.w + 8, hurt.h + 8);
      ctx.globalAlpha = 1;
    }

    // Trail of the sword during attacks
    if (this.attackTimer > 0 && this.swingTrail.length > 1) {
      ctx.lineWidth = 4;
      for (let i = 1; i < this.swingTrail.length; i++) {
        const a = i / this.swingTrail.length;
        ctx.strokeStyle = p.trail;
        ctx.globalAlpha = a * 0.5;
        ctx.beginPath();
        ctx.moveTo(this.swingTrail[i - 1].x, this.swingTrail[i - 1].y);
        ctx.lineTo(this.swingTrail[i].x, this.swingTrail[i].y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Body with a vertical gradient for depth
    const bodyGrad = ctx.createLinearGradient(0, hurt.y, 0, hurt.y + hurt.h);
    bodyGrad.addColorStop(0, bodyColor);
    bodyGrad.addColorStop(1, flash ? "#dddddd" : p.haori);
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(hurt.x, hurt.y, hurt.w, hurt.h);
    this.drawOutfit(ctx, hurt);

    // Outline
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(hurt.x, hurt.y, hurt.w, hurt.h);

    // Head
    this.drawHead(ctx, hurt.x + hurt.w / 2, hurt.y - 12);

    // Sword (angle changes with attack state)
    const handX = hurt.x + hurt.w / 2 + this.facing * 6;
    const handY = hurt.y + 30;
    let angle = this.facing > 0 ? -0.2 : Math.PI + 0.2;
    if (this.attackTimer > 0) angle = this.facing > 0 ? -0.9 + this.attackTimer * 0.04 : Math.PI + 0.9 - this.attackTimer * 0.04;
    this.drawSword(ctx, handX, handY, this.attackType === "heavy" ? 62 : 46, angle);

    // Block shield
    if (this.blockHeld) {
      ctx.strokeStyle = "rgba(155,211,255,0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hurt.x + hurt.w / 2 + this.facing * 16, hurt.y + hurt.h / 2, 36, -Math.PI / 2, Math.PI / 2, this.facing < 0);
      ctx.stroke();
    }

    // Charging aura
    if (this.meter.charging) {
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.arc(hurt.x + hurt.w / 2, hurt.y + hurt.h / 2, 60 + Math.sin(Date.now() / 80) * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Name and style label
    ctx.fillStyle = "#eef3ef";
    ctx.font = "12px Segoe UI, Arial";
    ctx.textAlign = "center";
    ctx.fillText(this.name, hurt.x + hurt.w / 2, hurt.y - 30);
    ctx.fillStyle = p.accent;
    ctx.font = "10px Segoe UI, Arial";
    ctx.fillText(this.character.style, hurt.x + hurt.w / 2, hurt.y - 18);
    ctx.restore();
  }
}

/** Combo counter: tracks consecutive hits and total damage in a string. */
class ComboCounter {
  constructor() { this.hits = 0; this.damage = 0; this.best = 0; }
  register(dmg) {
    this.hits++;
    this.damage += dmg;
    this.best = Math.max(this.best, this.hits);
  }
  reset() { this.hits = 0; this.damage = 0; }
}