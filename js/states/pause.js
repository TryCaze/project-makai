// js/states/pause.js
import { Input } from '../input.js';
import { Sfx } from '../audio.js';
import { inventory } from '../battle/inventory.js';
import { listOwnedSpellCards, listLockedSpellCards, useConsumableById } from '../player/playerState.js';

const MENU_ITEMS = [
    { id: 'resume',  label: 'Resume' },
    { id: 'items',   label: 'Items' },
    { id: 'spells',  label: 'Spell Cards' },
    { id: 'options', label: 'Options' },
    { id: 'quit',    label: 'Quit to Title' },
];

export function createPauseState({ game }) {
    return {
        name: 'pause',
        selected: 0, openT: 0, itemT: [], page: 'main',
        itemsIndex: 0, spellsIndex: 0, pageT: 0, itemActionMsg: '', itemActionTtl: 0,

        enter() {
            this.openT = 0;
            this.itemT = MENU_ITEMS.map(() => 0);
            this.selected = 0;
            this.page = 'main';
            this.itemsIndex = 0;
            this.spellsIndex = 0;
            this.pageT = 0;
            this.itemActionMsg = '';
            this.itemActionTtl = 0;
        },

        update(dt) {
            if (this.openT < 1) this.openT = Math.min(1, this.openT + dt * 4);
            for (let i = 0; i < this.itemT.length; i++) {
                if (this.openT > i * 0.08) this.itemT[i] = Math.min(1, this.itemT[i] + dt * 6);
            }
            this.pageT = Math.min(1, this.pageT + dt * 5);
            if (this.itemActionTtl > 0) {
                this.itemActionTtl -= dt;
                if (this.itemActionTtl <= 0) this.itemActionMsg = '';
            }
            if (this.openT < 0.6) return;

            if (this.page === 'main')    return this.updateMain();
            if (this.page === 'items')   return this.updateItems();
            if (this.page === 'spells')  return this.updateSpells();
        },

        updateMain() {
            if (Input.justPressed('ArrowUp')) {
                this.selected = (this.selected + MENU_ITEMS.length - 1) % MENU_ITEMS.length;
                Sfx.menuMove(); Input.consume('ArrowUp');
            }
            if (Input.justPressed('ArrowDown')) {
                this.selected = (this.selected + 1) % MENU_ITEMS.length;
                Sfx.menuMove(); Input.consume('ArrowDown');
            }
            if (Input.justPressed('Escape') || Input.justPressed('p') || Input.justPressed('e')) {
                Input.consume('Escape'); Input.consume('p'); Input.consume('e');
                Sfx.pauseClose();
                game.setState('overworld');
                return;
            }
            if (Input.justPressed('Enter')) {
                Input.consume('Enter');
                const choice = MENU_ITEMS[this.selected].id;
                Sfx.confirm();
                if (choice === 'resume' || choice === 'quit') {
                    Sfx.pauseClose();
                    game.setState('overworld');
                } else if (choice === 'items') {
                    this.page = 'items'; this.itemsIndex = 0; this.pageT = 0;
                } else if (choice === 'spells') {
                    this.page = 'spells'; this.spellsIndex = 0; this.pageT = 0;
                }
            }
        },

        updateItems() {
            const frags = inventory.listAllFragments();
            const consumables = inventory.listConsumables().filter(c => c.count > 0);
            const total = frags.length + consumables.length;
            if (total === 0) return;

            if (Input.justPressed('ArrowLeft')) {
                this.itemsIndex = (this.itemsIndex + total - 1) % total;
                Sfx.menuMove(); Input.consume('ArrowLeft');
            }
            if (Input.justPressed('ArrowRight')) {
                this.itemsIndex = (this.itemsIndex + 1) % total;
                Sfx.menuMove(); Input.consume('ArrowRight');
            }
            if (Input.justPressed('e') || Input.justPressed('Enter')) {
                Input.consume('e'); Input.consume('Enter');
                // If a consumable is selected, use it
                if (this.itemsIndex >= frags.length) {
                    const c = consumables[this.itemsIndex - frags.length];
                    if (useConsumableById(c.id)) {
                        Sfx.confirm();
                        this.itemActionMsg = `Used ${c.name}`;
                        this.itemActionTtl = 1.5;
                        // Recompute; if no more items, clamp
                        const newConsumables = inventory.listConsumables().filter(x => x.count > 0);
                        if (this.itemsIndex >= frags.length + newConsumables.length) {
                            this.itemsIndex = Math.max(0, frags.length + newConsumables.length - 1);
                        }
                    } else Sfx.back();
                }
            }
            if (Input.justPressed('Escape')) {
                Input.consume('Escape');
                Sfx.back();
                this.page = 'main'; this.pageT = 0;
            }
        },

        updateSpells() {
            const owned = listOwnedSpellCards();
            const locked = listLockedSpellCards();
            const total = owned.length + locked.length;
            if (total === 0) return;
            if (Input.justPressed('ArrowDown')) {
                this.spellsIndex = (this.spellsIndex + 1) % total;
                Sfx.menuMove(); Input.consume('ArrowDown');
            }
            if (Input.justPressed('ArrowUp')) {
                this.spellsIndex = (this.spellsIndex + total - 1) % total;
                Sfx.menuMove(); Input.consume('ArrowUp');
            }
            if (Input.justPressed('Escape') || Input.justPressed('e')) {
                Input.consume('Escape'); Input.consume('e');
                Sfx.back();
                this.page = 'main'; this.pageT = 0;
            }
        },

        draw(ctx, W, H) {
            const ease = 1 - Math.pow(1 - this.openT, 3);
            ctx.fillStyle = `rgba(0,0,0,${0.7 * ease})`;
            ctx.fillRect(0, 0, W, H);

            ctx.save();
            ctx.translate(W * (1 - ease), 0);
            ctx.beginPath();
            ctx.moveTo(W * 0.15, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * 0.35, H);
            ctx.closePath(); ctx.fillStyle = '#0b0e14'; ctx.fill();
            ctx.strokeStyle = '#e3e9ff'; ctx.lineWidth = 4; ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(W * 0.22, 0); ctx.lineTo(W * 0.28, 0); ctx.lineTo(W * 0.48, H); ctx.lineTo(W * 0.42, H);
            ctx.closePath(); ctx.fillStyle = '#9b7ede'; ctx.fill();

            ctx.beginPath();
            ctx.moveTo(W * 0.30, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * 0.50, H);
            ctx.closePath(); ctx.fillStyle = '#1a1f33'; ctx.fill();

            ctx.font = 'italic bold 64px "Courier New", monospace';
            ctx.fillStyle = '#e3e9ff'; ctx.textAlign = 'right';
            ctx.fillText('PAUSE', W - 60, 110);

            ctx.font = 'bold 14px "Courier New", monospace';
            ctx.fillStyle = '#9b7ede';
            ctx.fillText('— TOUHOU RPG —', W - 62, 140);
            ctx.restore();

            if (this.page === 'main') this.drawMain(ctx, W, H);
            else if (this.page === 'items') this.drawItems(ctx, W, H);
            else if (this.page === 'spells') this.drawSpells(ctx, W, H);

            ctx.font = 'bold 13px "Courier New", monospace';
            ctx.fillStyle = 'rgba(227, 233, 255, 0.6)';
            ctx.textAlign = 'right';
            ctx.fillText(this.page === 'main'
                ? '↑↓ navigate · Enter select · Esc close'
                : '↑↓ / ←→ select · Enter use · Esc back', W - 40, H - 30);
        },

        drawMain(ctx, W, H) {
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
                if (isSel && this.openT > 0.7) {
                    const pulse = 1 + Math.sin(performance.now() / 180) * 0.03;
                    ctx.save(); ctx.scale(pulse, pulse);
                    ctx.beginPath();
                    ctx.moveTo(-20, -32); ctx.lineTo(420, -32); ctx.lineTo(400, 26); ctx.lineTo(-40, 26);
                    ctx.closePath(); ctx.fillStyle = '#9b7ede'; ctx.fill();
                    ctx.strokeStyle = '#e3e9ff'; ctx.lineWidth = 3; ctx.stroke();
                    ctx.restore();
                }
                ctx.font = 'bold 30px "Courier New", monospace';
                ctx.textAlign = 'left';
                ctx.fillStyle = isSel ? '#0b0e14' : '#e3e9ff';
                ctx.fillText(item.label, 0, 0);
                if (isSel) {
                    ctx.fillStyle = '#0b0e14';
                    ctx.beginPath();
                    ctx.moveTo(-46, -8); ctx.lineTo(-30, 4); ctx.lineTo(-46, 16);
                    ctx.closePath(); ctx.fill();
                }
                ctx.restore();
            });
        },

        drawItems(ctx, W, H) {
            const fade = this.pageT;
            ctx.globalAlpha = fade;
            ctx.font = 'bold 32px "Courier New"';
            ctx.fillStyle = '#e3e9ff'; ctx.textAlign = 'left';
            ctx.fillText('ITEMS', 60, 90);

            const frags = inventory.listAllFragments();
            const consumables = inventory.listConsumables().filter(c => c.count > 0);
            const allItems = [...frags, ...consumables];

            const cardW = 130, cardH = 130, gap = 24;
            const startX = 60, startY = 140;

            allItems.forEach((item, i) => {
                const col = i % 5;
                const row = Math.floor(i / 5);
                const x = startX + col * (cardW + gap);
                const y = startY + row * (cardH + gap);
                const isSel = i === this.itemsIndex;
                const has = item.count > 0;

                ctx.fillStyle = has ? item.color : '#222';
                ctx.globalAlpha = fade * (has ? 1 : 0.4);
                ctx.fillRect(x, y, cardW, cardH);
                ctx.strokeStyle = isSel ? '#e3e9ff' : '#0b0e14';
                ctx.lineWidth = isSel ? 4 : 2;
                ctx.strokeRect(x, y, cardW, cardH);

                ctx.globalAlpha = fade;
                ctx.font = 'bold 44px "Courier New"';
                ctx.fillStyle = has ? '#0b0e14' : '#555';
                ctx.textAlign = 'center';
                ctx.fillText(item.name[0], x + cardW / 2, y + cardH / 2 + 10);

                ctx.font = 'bold 15px "Courier New"';
                ctx.fillStyle = '#e3e9ff';
                ctx.textAlign = 'right';
                ctx.fillText(`×${item.count}`, x + cardW - 8, y + cardH - 10);
            });

            // Detail
            const sel = allItems[this.itemsIndex];
            if (sel) {
                const panelX = 60, panelY = H - 160, panelW = W - 120, panelH = 120;
                ctx.globalAlpha = fade;
                ctx.fillStyle = 'rgba(11, 14, 20, 0.9)';
                ctx.fillRect(panelX, panelY, panelW, panelH);
                ctx.strokeStyle = '#9b7ede'; ctx.lineWidth = 3;
                ctx.strokeRect(panelX, panelY, panelW, panelH);

                ctx.font = 'bold 22px "Courier New"';
                ctx.fillStyle = sel.color;
                ctx.textAlign = 'left';
                ctx.fillText(sel.name, panelX + 24, panelY + 34);

                ctx.font = 'bold 14px "Courier New"';
                ctx.fillStyle = '#e3e9ff';
                ctx.fillText(sel.description, panelX + 24, panelY + 62);

                ctx.font = 'bold 13px "Courier New"';
                ctx.fillStyle = '#8c9bc0';
                ctx.fillText(`Owned: ${sel.count}`, panelX + 24, panelY + 90);

                // If it's a consumable and selected, show "press E to use"
                if (this.itemsIndex >= frags.length) {
                    ctx.fillStyle = '#9b7ede';
                    ctx.textAlign = 'right';
                    ctx.fillText('Press E to use', panelX + panelW - 24, panelY + 90);
                }

                if (this.itemActionMsg && this.itemActionTtl > 0) {
                    ctx.font = 'bold 16px "Courier New"';
                    ctx.fillStyle = '#6aff8a';
                    ctx.textAlign = 'center';
                    ctx.fillText(this.itemActionMsg, W / 2, panelY - 20);
                }
            }
            ctx.globalAlpha = 1;
        },

        drawSpells(ctx, W, H) {
            const fade = this.pageT;
            ctx.globalAlpha = fade;
            ctx.font = 'bold 32px "Courier New"';
            ctx.fillStyle = '#e3e9ff'; ctx.textAlign = 'left';
            ctx.fillText('SPELL CARDS', 60, 90);

            const owned = listOwnedSpellCards();
            const locked = listLockedSpellCards();
            const total = owned.length + locked.length;
            const listX = 60, listY = 130, rowH = 44;

            for (let i = 0; i < total; i++) {
                const isOwned = i < owned.length;
                const entry = isOwned ? owned[i] : locked[i - owned.length];
                const isSel = i === this.spellsIndex;
                const y = listY + i * rowH;
                if (isSel) {
                    ctx.fillStyle = '#9b7ede';
                    ctx.fillRect(listX - 10, y - 28, 400, 36);
                }
                ctx.font = 'bold 18px "Courier New"';
                ctx.fillStyle = isSel ? '#0b0e14' : (isOwned ? '#e3e9ff' : '#5a6080');
                ctx.textAlign = 'left';
                ctx.fillText((isSel ? '▶ ' : '   ') + entry.name, listX, y);
                if (!isOwned) {
                    ctx.font = 'bold 12px "Courier New"';
                    ctx.fillStyle = isSel ? '#3a2a5a' : '#5a6080';
                    ctx.fillText('🔒 locked', listX + 260, y);
                }
            }

            const sel = this.spellsIndex < owned.length
                ? owned[this.spellsIndex]
                : locked[this.spellsIndex - owned.length];
            if (sel) {
                const panelX = 60, panelY = H - 200, panelW = W - 120, panelH = 160;
                ctx.fillStyle = 'rgba(11, 14, 20, 0.9)';
                ctx.fillRect(panelX, panelY, panelW, panelH);
                ctx.strokeStyle = '#9b7ede'; ctx.lineWidth = 3;
                ctx.strokeRect(panelX, panelY, panelW, panelH);

                ctx.font = 'bold 26px "Courier New"';
                ctx.fillStyle = '#9b7ede'; ctx.textAlign = 'left';
                ctx.fillText(sel.name || sel.id, panelX + 24, panelY + 40);

                if ('element' in sel) {
                    const elColors = { fire: '#e86a6a', water: '#5aa6ff', nature: '#4a9d5c', spirit: '#9b7ede', none: '#8c9bc0' };
                    ctx.font = 'bold 13px "Courier New"';
                    ctx.fillStyle = elColors[sel.element] || '#8c9bc0';
                    ctx.fillText((sel.element || 'none').toUpperCase(), panelX + 24, panelY + 64);

                    ctx.fillStyle = '#e3e9ff';
                    ctx.fillText(`MP cost: ${sel.cost}    Cooldown: ${sel.cooldown} turns`, panelX + 24, panelY + 88);

                    ctx.font = 'bold 15px "Courier New"';
                    ctx.fillText(sel.description, panelX + 24, panelY + 118);
                } else if (sel.hint) {
                    ctx.font = 'bold 15px "Courier New"';
                    ctx.fillStyle = '#8c9bc0';
                    ctx.fillText('Unlock: ' + sel.hint, panelX + 24, panelY + 84);
                }
            }
            ctx.globalAlpha = 1;
        },
    };
}