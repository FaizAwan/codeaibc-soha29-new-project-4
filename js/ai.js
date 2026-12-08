/**
 * ai.js
 * Finite state machine for the computer opponent.
 * States: APPROACH (move in), ATTACK (swing), RETREAT, GUARD, COUNTER.
 * Behaviour style (aggressive / defensive / counter) biases state transitions.
 * The AI produces an input object with the same shape as keyboard input,
 * so the same Player.update() code drives both human and AI players.
 */
class AIController {
  /**
   * @param {string} style  "aggressive" | "defensive" | "counter"
   */
  constructor(style = "aggressive") {
    this.style = style;
    this.state = "approach";
    this.stateTimer = 0;
    this.reactionTimer = 0;   // delay before reacting to an opponent attack
    this.lastOppAttack = false;
  }

  /** Returns an input snapshot for the player this AI controls. */
  decide(self, opp) {
    const input = {};
    const dx = (opp.x + opp.w / 2) - (self.x + self.w / 2);
    const dist = Math.abs(dx);
    const dir = dx > 0 ? 1 : -1;
    const oppAttacking = opp.attackTimer > 0;
    const hpRatio = self.hp / self.maxHp;

    this.stateTimer--;

    // Reaction to opponent attacks (the AI "sees" a swing after a short delay)
    if (oppAttacking && !this.lastOppAttack) this.reactionTimer = this.reactionDelay();
    this.lastOppAttack = oppAttacking;
    if (this.reactionTimer > 0) this.reactionTimer--;

    // ----- State transitions -----
    if (this.stateTimer <= 0 || this.state === "approach" && dist < 80) {
      this.state = this.pickState(dist, oppAttacking, hpRatio, self);
      this.stateTimer = 20 + Math.floor(Math.random() * 30);
    }
    if (this.reactionTimer === 0 && oppAttacking && this.style !== "aggressive" && dist < 140) {
      this.state = this.style === "counter" ? "counter" : "guard";
      this.stateTimer = 14;
    }

    // ----- State actions -----
    switch (this.state) {
      case "approach":
        if (dist > 70) { if (dir > 0) input.right = true; else input.left = true; }
        else if (Math.random() < 0.08) input.light = true;
        break;

      case "attack":
        if (dist > 90) { if (dir > 0) input.right = true; else input.left = true; }
        else {
          const r = Math.random();
          if (r < 0.5) input.light = true;
          else if (r < 0.75) input.heavy = true;
          else if (r < 0.85) input.jump = true;
          else if (self.meter.value >= 25) input.form = true;
        }
        break;

      case "retreat":
        if (dir > 0) input.left = true; else input.right = true;
        if (dist < 120 && Math.random() < 0.05) input.jump = true;
        break;

      case "guard":
        input.block = true;
        break;

      case "counter":
        // Block the incoming hit, then counter the moment the opponent is recovering
        if (oppAttacking && this.reactionTimer === 0) input.block = true;
        else if (!oppAttacking && dist < 90) input.light = true;
        break;

      case "charge":
        if (dist > 220) input.charge = true;
        else { input.charge = false; input.light = true; }
        break;
    }

    // Use Ultimate when charged enough and in range
    if (self.meter.value >= 60 && dist < 120 && Math.random() < 0.02) input.ultimate = true;

    // Dash in to close the gap sometimes
    if (this.state === "approach" && dist > 200 && Math.random() < 0.02 && self.stamina > 20) input.dash = true;

    return input;
  }

  pickState(dist, oppAttacking, hpRatio, self) {
    const r = Math.random();
    const lowMeter = self.meter.value < 25;

    switch (this.style) {
      case "aggressive":
        if (dist > 220 && lowMeter && r < 0.6) return "charge";
        if (dist > 100) return "approach";
        return r < 0.7 ? "attack" : "retreat";

      case "defensive":
        if (hpRatio < 0.4 && r < 0.5) return "retreat";
        if (dist > 160 && lowMeter) return "charge";
        if (dist < 90) return r < 0.4 ? "guard" : "attack";
        return r < 0.5 ? "approach" : "retreat";

      case "counter":
        if (oppAttacking) return "counter";
        if (dist > 120) return "approach";
        return r < 0.35 ? "guard" : (r < 0.8 ? "counter" : "attack");

      default:
        return "approach";
    }
  }

  /** Human-like reaction delay in frames, per difficulty style. */
  reactionDelay() {
    const base = this.style === "counter" ? 6 : this.style === "defensive" ? 10 : 16;
    return base + Math.floor(Math.random() * 6);
  }
}