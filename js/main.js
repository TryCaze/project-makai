// js/main.js
import { Input } from './input.js';
import { createOverworldState } from './states/overworld.js';
import { createPauseState } from './states/pause.js';
import { createDialogueState } from './states/dialogue.js';
import { createBattleState } from './states/battle.js';
import { preloadPortraits } from './ui/portraits.js';
import { createBulletHellState } from './states/bulletHell.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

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
game.states.battle    = createBattleState({ game });
game.states.bulletHell = createBulletHellState({ game });
// Fresh dialogue state each time (needs a payload)
const baseSetState = game.setState.bind(game);
game.setState = function (name, payload) {
    if (name === 'dialogue') {
        this.states.dialogue = createDialogueState({ game, payload });
    }
    baseSetState(name, payload);
};

game.setState('overworld', { worldId: 'overworld' });

preloadPortraits().then(() => {
    console.log('[portraits] preload complete');
});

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