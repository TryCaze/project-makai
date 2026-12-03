// js/states/dialogue.js
import { Input } from '../input.js';
import { DialogueBox } from '../ui/dialogueBox.js';

export function createDialogueState({ game, payload }) {
    const box = new DialogueBox();
    let closed = false;

    // Wrap the box so confirmChoice calls a hook with the chosen option.
    const originalConfirm = box.confirmChoice.bind(box);
    box.confirmChoice = function () {
        const line = this.current();
        const opt = line?.options?.[this.choiceIndex];
        if (opt && payload.onChoice) payload.onChoice(opt);
        originalConfirm();
    };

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
            const overworld = game.states.overworld;
            if (overworld) overworld.draw(ctx, W, H);
            box.draw(ctx, W, H);
        },
    };
}