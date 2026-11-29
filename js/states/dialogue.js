import { Input } from '../input.js';
import { DialogueBox } from '../ui/dialogueBox.js';

export function createDialogueState({ game, payload }) {
    const box = new DialogueBox();
    let closed = false;

    return {
        name: 'dialogue',

        enter() {
            closed = false;
            box.start(payload.lines, () => {
                if (closed) return;
                closed = true;
                if (payload.onClose) payload.onClose();
            });
        },

        update(dt) {
            box.update(dt, Input);
        },

        draw(ctx, W, H) {
            // Re-draw overworld underneath (dimmed by the dialogue box)
            const overworld = game.states.overworld;
            if (overworld) overworld.draw(ctx, W, H);
            box.draw(ctx, W, H);
        },
    };
}