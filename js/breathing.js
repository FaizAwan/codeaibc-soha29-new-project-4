/**
 * breathing.js
 * Breathing Meter (resource system) and Breathing Styles (special moves).
 * The meter regenerates slowly, can be charged by holding the Breathe button
 * (which leaves the player vulnerable), and is spent on forms.
 */
const BreathingMeter = (() => {
  const MAX = 100;

  /**
   * Factory: create a meter for one player.
   * @param {string} archetype  "slayer" uses Breathing, "demon" uses Sunlight/Blood Arts gauge
   */
  function create(archetype = "slayer") {
    return {
      archetype,
      value: archetype === "demon" ? 40 : 60,
      max: MAX,
      charging: false,
      chargeRate: archetype === "demon" ? 0.6 : 1.2, // per frame while charging
      regenRate: 0.05,                                // passive regen per frame
      sunlight: archetype === "demon" ? 0 : null,     // demon-only exposure gauge (0..100)
      cooldownFrames: 0                               // brief lockout after heavy use
    };
  }

  /** Called every frame by the owning player. */
  function update(meter, player) {
    if (meter.cooldownFrames > 0) meter.cooldownFrames--;

    if (meter.charging && !player.isBusy()) {
      meter.value = Math.min(meter.max, meter.value + meter.chargeRate);
    } else if (!meter.charging) {
      meter.value = Math.min(meter.max, meter.value + meter.regenRate);
    }

    // Demon Blood Arts: passive health regen when not in sunlight
    if (meter.archetype === "demon") {
      meter.sunlight = Math.max(0, meter.sunlight - 0.08);
    }
  }

  /** Spend an amount; returns true if successful. */
  function spend(meter, amount) {
    if (meter.value < amount || meter.cooldownFrames > 0) return false;
    meter.value -= amount;
    return true;
  }

  /** Start/stop charging (holding the Breathe key). */
  function setCharging(meter, state) {
    meter.charging = state;
  }

  /**
   * Breathing Styles definitions. The engine reads these data tables
   * so adding a new form only requires adding an entry here.
   */
  const FORMS = {
    // Water Breathing - First Form: Water Surface Slash (fast dash strike)
    waterFirst: {
      name: "Water Surface Slash",
      cost: 20,
      type: "dash",
      damage: 14,
      speed: 14,
      duration: 14,
      color: "#6ec8ff"
    },
    // Water Breathing - Second Form: Water Wheel (aerial spin)
    waterSecond: {
      name: "Water Wheel",
      cost: 25,
      type: "spin",
      damage: 12,
      hits: 3,
      duration: 40,
      color: "#4aa8ff"
    },
    // Water Breathing - Tenth Form: Constant Flux (ultimate cinematic)
    waterTenth: {
      name: "Constant Flux",
      cost: 60,
      type: "ultimate",
      damage: 35,
      duration: 90,
      color: "#bff0ff"
    },
    // Demon Blood Art: ranged projectile
    bloodArtProjectile: {
      name: "Blood Demon Art: Flying Blade",
      cost: 20,
      type: "projectile",
      damage: 12,
      speed: 9,
      color: "#ff4d6d"
    }
  };

  return { create, update, spend, setCharging, FORMS, MAX };
})();