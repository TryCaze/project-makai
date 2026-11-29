import { Input } from './input.js';
import { createOverworldState } from './states/overworld.js';
import { createPauseState } from './states/pause.js';
import { createDialogueState } from './states/dialogue.js';
import { preloadPortraits } from './ui/portraits.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Keep the internal canvas resolution proportional to the window
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// -------- Game state machine --------
const game = {
    states: {},
    current: null,
    setState(name, payload) {
        const next = this.states[name];
        if (!next) return;
        if (this.current && this.current.exit) this.current.exit();
        this.current = next;
        if (next.enter) next.enter(payload);
    },
};

game.states.overworld = createOverworldState({ game });
game.states.pause     = createPauseState({ game });
game.states.dialogue  = createDialogueState({ game, payload: { lines: [], onClose: null } });

// The dialogue state is created per-use because it needs a payload.
// Patch setState to build a fresh dialogue state each time:
const baseSetState = game.setState.bind(game);
game.setState = function (name, payload) {
    if (name === 'dialogue') {
        this.states.dialogue = createDialogueState({ game, payload });
    }
    baseSetState(name, payload);
};

game.setState('overworld');

preloadPortraits().then(() => {
    console.log('[portraits] preload complete');
});

// -------- Game loop --------
let last = performance.now();
function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (game.current.update) game.current.update(dt);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (game.current.draw) game.current.draw(ctx, canvas.width, canvas.height);

    Input.endFrame();
    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);