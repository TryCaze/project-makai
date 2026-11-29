// js/npc.js
import { TILE_SIZE } from './map.js';
import { player } from './player.js';

export const npc = {
    x: 7 * TILE_SIZE + 10,
    y: 5 * TILE_SIZE + 10,
    radius: 14,
    color: '#e86a6a',
    name: 'Reimu',
};

// Cast only describes WHO is on screen — no portraits here.
// The expression is always taken from line.portrait.
const CAST_REIMU_MARISA = [
    { name: 'Reimu',  side: 'left'  },
    { name: 'Marisa', side: 'right' },
];

// Helper: a line by a single speaker, with both cast members visible.
function L(speaker, portrait, text, extra = {}) {
    return {
        speaker,
        portrait,
        text,
        cast: CAST_REIMU_MARISA,
        type: 'text',
        ...extra,
    };
}

export const reimuDialogue = [
    {
        speaker: 'Reimu',
        portrait: 'reimu_happy',
        text: "Oh, another face. You're not a youkai, are you?",
        type: 'text',
    },
    L('Marisa', 'marisa_smirk',
        "Probably not. Youkai don't usually wear clothes this normal."),
    L('Reimu', 'reimu_serious',
        "There's been weird activity in the forest. Marisa thinks we should check it out."),
    L('Marisa', 'marisa_happy',
        "Duh! A new incident means new treasure. Or at least new spellcards."),
    L('Reimu', 'reimu_thinking',
        "So — what do you think we should do?",
        {
            type: 'choice',
            options: [
                {
                    label: "Let's investigate together!",
                    reply: 'reimu_happy',
                    next: "Really? You're braver than you look. Fine, let's go!",
                },
                {
                    label: "Sounds dangerous. I'll pass.",
                    reply: 'reimu_annoyed',
                    next: "Hmph. Typical. Guess I'll handle it myself.",
                },
                {
                    label: "First, tell me about the shrine.",
                    reply: 'reimu_thinking',
                    next: "Curious one, huh? I like that. I'll explain on the way.",
                },
            ],
        }),

    L('Reimu', 'reimu_happy',
        "Well then — let's see what kind of incident this turns out to be!"),
];

export function drawNPC(ctx, nearPlayer) {
    ctx.fillStyle = '#1e2a1e';
    ctx.beginPath();
    ctx.ellipse(npc.x, npc.y + 14, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = npc.color;
    ctx.beginPath();
    ctx.arc(npc.x, npc.y, npc.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(npc.x - 10, npc.y - 8, 8, 4, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(npc.x + 10, npc.y - 8, 8, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0b0e14';
    ctx.beginPath(); ctx.arc(npc.x - 6, npc.y - 4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(npc.x + 6, npc.y - 4, 3, 0, Math.PI * 2); ctx.fill();

    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0b0e14';
    ctx.fillStyle = '#e3e9ff';
    ctx.strokeText(npc.name, npc.x, npc.y - 26);
    ctx.fillText(npc.name, npc.x, npc.y - 26);

    if (nearPlayer) {
        const bounce = Math.sin(performance.now() / 200) * 2;
        ctx.font = 'bold 11px "Courier New"';
        ctx.fillStyle = '#fff9c4';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 6;
        ctx.fillText('press E', npc.x, npc.y + 40 + bounce);
        ctx.shadowBlur = 0;
    }
}

export function distanceToPlayer() {
    const dx = player.x - npc.x;
    const dy = player.y - npc.y;
    return Math.hypot(dx, dy);
}