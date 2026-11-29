import { Input } from '../input.js';
import { Sfx } from '../audio.js';
import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT, drawMap } from '../map.js';
import { player, updatePlayer, drawPlayer } from '../player.js';
import { npc, drawNPC, distanceToPlayer, reimuDialogue } from '../npc.js';

export const INTERACT_DIST = 56;

export function createOverworldState({ game }) {
    return {
        name: 'overworld',

        enter() {
            // nothing special
        },

        update(dt) {
            updatePlayer(Input);

            // Open pause menu with Escape or P
            if (Input.justPressed('Escape') || Input.justPressed('p')) {
                Input.consume('Escape');
                Input.consume('p');
                Sfx.pauseOpen();
                game.setState('pause');
                return;
            }

            // Interact with NPC
            if (Input.justPressed('e')) {
                if (distanceToPlayer() < INTERACT_DIST) {
                    Input.consume('e');
                    Sfx.confirm();
                    game.setState('dialogue', {
                        lines: reimuDialogue.map(l => ({ ...l })),
                        onClose: () => game.setState('overworld'),
                    });
                }
            }
        },

        draw(ctx, W, H) {
            ctx.save();
            ctx.translate(
                (W - MAP_WIDTH * TILE_SIZE) / 2,
                (H - MAP_HEIGHT * TILE_SIZE) / 2
            );

            drawMap(ctx);
            drawNPC(ctx, distanceToPlayer() < INTERACT_DIST);
            drawPlayer(ctx);

            // vignette border
            ctx.strokeStyle = '#5a6b8a';
            ctx.lineWidth = 6;
            ctx.strokeRect(3, 3, MAP_WIDTH * TILE_SIZE - 6, MAP_HEIGHT * TILE_SIZE - 6);

            ctx.restore();

            // Hint bar
            ctx.font = 'bold 13px "Courier New"';
            ctx.fillStyle = 'rgba(227, 233, 255, 0.7)';
            ctx.textAlign = 'left';
            ctx.fillText('↑↓←→ move   ·   E interact   ·   Esc / P pause', 20, 26);
        },
    };
}