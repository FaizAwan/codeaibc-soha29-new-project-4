/**
 * input.js
 * Keyboard state manager. Tracks which keys are held down and which were
 * pressed this frame ("just pressed"), so game logic can use either.
 */
const Input = (() => {
  const held = new Set();
  const pressed = new Set();   // pressed this frame
  const released = new Set();  // released this frame

  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (!held.has(code)) pressed.add(code);
    held.add(code);
    // Stop arrow keys / space from scrolling the page
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
      e.preventDefault();
    }
  });

  window.addEventListener("keyup", (e) => {
    held.delete(e.code);
    released.add(e.code);
  });

  // Clear per-frame sets; call once at the end of every frame
  function endFrame() {
    pressed.clear();
    released.clear();
  }

  return {
    isDown: (code) => held.has(code),
    wasPressed: (code) => pressed.has(code),
    wasReleased: (code) => released.has(code),
    endFrame,
    clearAll() { held.clear(); pressed.clear(); released.clear(); }
  };
})();