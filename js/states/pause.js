import { Input } from '../input.js';
import { Sfx } from '../audio.js';

// Persona-inspired pause menu:
// - Big diagonal slanted background panel
// - Menu items slide in from the right with stagger
// - Selection marker slides along a diagonal accent line
const MENU_ITEMS = [
    { id: 'resume',  label: 'Resume' },
    { id: 'items',   label: 'Items' },
    { id: 'party',   label: 'Party' },
    { id: 'status',  label: 'Status' },
    { id: 'options', label: 'Options' },
    { id: 'quit',    label: 'Quit to Title' },
];

export function createPauseState({ game }) {
    return {
        name: 'pause',
        selected: 0,
        openT: 0,       // 0..1 overall
        itemT: [],      // per-item reveal 0..1

        enter() {
            this.openT = 0;
            this.itemT = MENU_ITEMS.map(() => 0);
            this.selected = 0;
        },

        update(dt) {
            if (this.openT < 1) this.openT = Math.min(1, this.openT + dt * 4);
            // stagger item reveal
            for (let i = 0; i < this.itemT.length; i++) {
                if (this.openT > i * 0.08) {
                    this.itemT[i] = Math.min(1, this.itemT[i] + dt * 6);
                }
            }

            // Don't allow input until mostly open
            if (this.openT < 0.6) return;

            if (Input.justPressed('ArrowUp')) {
                this.selected = (this.selected - 1 + MENU_ITEMS.length) % MENU_ITEMS.length;
                Sfx.menuMove();
                Input.consume('ArrowUp');
            }
            if (Input.justPressed('ArrowDown')) {
                this.selected = (this.selected + 1) % MENU_ITEMS.length;
                Sfx.menuMove();
                Input.consume('ArrowDown');
            }

            if (Input.justPressed('Escape') || Input.justPressed('p') || Input.justPressed('e')) {
                Input.consume('Escape');
                Input.consume('p');
                Input.consume('e');
                Sfx.pauseClose();
                game.setState('overworld');
                return;
            }

            if (Input.justPressed('Enter')) {
                Input.consume('Enter');
                const choice = MENU_ITEMS[this.selected].id;
                Sfx.confirm();
                if (choice === 'resume') {
                    Sfx.pauseClose();
                    game.setState('overworld');
                } else if (choice === 'quit') {
                    // For now, just resume too (no title screen yet)
                    Sfx.pauseClose();
                    game.setState('overworld');
                }
                // Other options are stubs for now
            }
        },

        draw(ctx, W, H) {
            const ease = 1 - Math.pow(1 - this.openT, 3);

            // Dark overlay
            ctx.fillStyle = `rgba(0,0,0,${0.7 * ease})`;
            ctx.fillRect(0, 0, W, H);

            // ---- Big diagonal panel background ----
            ctx.save();
            ctx.translate(W * (1 - ease), 0);
            // panel 1 (black)
            ctx.beginPath();
            ctx.moveTo(W * 0.15, 0);
            ctx.lineTo(W, 0);
            ctx.lineTo(W, H);
            ctx.lineTo(W * 0.35, H);
            ctx.closePath();
            ctx.fillStyle = '#0b0e14';
            ctx.fill();
            ctx.strokeStyle = '#e3e9ff';
            ctx.lineWidth = 4;
            ctx.stroke();

            // panel 2 (accent stripe)
            ctx.beginPath();
            ctx.moveTo(W * 0.22, 0);
            ctx.lineTo(W * 0.28, 0);
            ctx.lineTo(W * 0.48, H);
            ctx.lineTo(W * 0.42, H);
            ctx.closePath();
            ctx.fillStyle = '#9b7ede';
            ctx.fill();

            // panel 3 (inner)
            ctx.beginPath();
            ctx.moveTo(W * 0.30, 0);
            ctx.lineTo(W, 0);
            ctx.lineTo(W, H);
            ctx.lineTo(W * 0.50, H);
            ctx.closePath();
            ctx.fillStyle = '#1a1f33';
            ctx.fill();

            // Title
            ctx.font = 'italic bold 64px "Courier New", monospace';
            ctx.fillStyle = '#e3e9ff';
            ctx.textAlign = 'right';
            ctx.fillText('PAUSE', W - 60, 110);

            // Subtitle
            ctx.font = 'bold 14px "Courier New", monospace';
            ctx.fillStyle = '#9b7ede';
            ctx.textAlign = 'right';
            ctx.fillText('— TOUHOU RPG PROTOTYPE —', W - 62, 140);
            ctx.restore();

            // ---- Menu items (staggered slide + zoom) ----
            const itemStartX = W * 0.56;
            const itemStartY = 210;
            const itemGap = 52;

            MENU_ITEMS.forEach((item, i) => {
                const t = this.itemT[i];
                const itemEase = 1 - Math.pow(1 - t, 3);
                const offsetX = (1 - itemEase) * 300;
                const scale = 0.85 + 0.15 * itemEase;
                const isSel = i === this.selected;
                const baseY = itemStartY + i * itemGap;

                ctx.save();
                ctx.translate(itemStartX + offsetX, baseY);
                ctx.scale(scale, scale);

                // Selection background (slanted)
                if (isSel && this.openT > 0.7) {
                    const pulse = 1 + Math.sin(performance.now() / 180) * 0.03;
                    ctx.save();
                    ctx.scale(pulse, pulse);
                    ctx.beginPath();
                    ctx.moveTo(-20, -32);
                    ctx.lineTo(420, -32);
                    ctx.lineTo(400, 26);
                    ctx.lineTo(-40, 26);
                    ctx.closePath();
                    ctx.fillStyle = '#9b7ede';
                    ctx.fill();
                    ctx.strokeStyle = '#e3e9ff';
                    ctx.lineWidth = 3;
                    ctx.stroke();
                    ctx.restore();
                }

                // Text
                ctx.font = 'bold 30px "Courier New", monospace';
                ctx.textAlign = 'left';
                ctx.fillStyle = isSel ? '#0b0e14' : '#e3e9ff';
                ctx.fillText(item.label, 0, 0);

                // Selection arrow
                if (isSel) {
                    ctx.fillStyle = '#0b0e14';
                    ctx.beginPath();
                    ctx.moveTo(-46, -8);
                    ctx.lineTo(-30, 4);
                    ctx.lineTo(-46, 16);
                    ctx.closePath();
                    ctx.fill();
                }

                ctx.restore();
            });

            // Footer hint
            ctx.font = 'bold 13px "Courier New", monospace';
            ctx.fillStyle = 'rgba(227, 233, 255, 0.6)';
            ctx.textAlign = 'right';
            ctx.fillText('↑↓ navigate   ·   Enter confirm   ·   Esc close', W - 40, H - 30);
        },
    };
}