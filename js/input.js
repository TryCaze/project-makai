// Centralized keyboard input. Tracks held keys + edge-triggered presses.
const held = new Set();
const pressedThisFrame = new Set();

window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
    if (!held.has(k)) pressedThisFrame.add(k);
    held.add(k);
});

window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    held.delete(k);
});

export const Input = {
    isHeld(key) { return held.has(key); },
    // edge-triggered: true only on the frame the key went down
    justPressed(key) { return pressedThisFrame.has(key); },
    // called at the END of each frame by main.js
    endFrame() { pressedThisFrame.clear(); },
    // allow a state to consume a press so another state doesn't double-handle it
    consume(key) { pressedThisFrame.delete(key); },
};