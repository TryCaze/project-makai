// js/ui/dialogueBox.js
import { Sfx } from '../audio.js';
import { getPortrait } from './portraits.js';

const PORTRAIT_COLORS = {
    reimu_happy:    { bg: '#ffe9a8', fg: '#e86a6a', accent: '#ff9ec4' },
    reimu_smirk:    { bg: '#ffe9a8', fg: '#d45a5a', accent: '#ffb3d9' },
    reimu_serious:  { bg: '#ffd6d6', fg: '#c94a4a', accent: '#ff8888' },
    reimu_annoyed:  { bg: '#f0d0d0', fg: '#b03a3a', accent: '#cc6666' },
    reimu_thinking: { bg: '#e0eaff', fg: '#7a6ac9', accent: '#a899ff' },

    marisa_happy:   { bg: '#fff2c0', fg: '#e0a020', accent: '#ffd966' },
    marisa_smirk:   { bg: '#ffe9b8', fg: '#c88a10', accent: '#f0c040' },
    marisa_serious: { bg: '#ffe2b0', fg: '#b07800', accent: '#e8b030' },
    marisa_annoyed: { bg: '#f0dda8', fg: '#9a6a00', accent: '#d0a020' },
    marisa_thinking:{ bg: '#e8dcc0', fg: '#8a7040', accent: '#c0a060' },
};

const DEFAULT_COLORS = { bg: '#1a1f33', fg: '#e3e9ff', accent: '#9b7ede' };

export class DialogueBox {
    constructor() {
        this.visible = false;
        this.lines = [];
        this.index = 0;
        this.charIndex = 0;
        this.typing = false;
        this.openT = 0;
        this.lineOpenT = 0;
        this.choiceIndex = 0;
        this.choiceConfirmed = false;
        this.onClose = null;
        this.typeTimer = 0;

        // Last expression shown per side, keyed by side.
        // Falls back to line.portrait at first.
        this.lastPortraitBySide = { left: null, right: null };
    }

    start(lines, onClose) {
        this.lines = lines;
        this.index = 0;
        this.charIndex = 0;
        this.typing = true;
        this.visible = true;
        this.openT = 0;
        this.lineOpenT = 0;
        this.choiceIndex = 0;
        this.choiceConfirmed = false;
        this.onClose = onClose;
        this.typeTimer = 0;
        this.lastPortraitBySide = { left: null, right: null };
    }

    current() { return this.lines[this.index]; }

    advance(Input) {
        if (!this.visible) return;
        const line = this.current();
        if (!line) return;

        if (line.type === 'text') {
            if (this.typing) {
                this.charIndex = line.text.length;
                this.typing = false;
                Sfx.blip();
                return;
            }
            Sfx.confirm();
            this.index++;
            if (this.index >= this.lines.length) {
                this.close();
            } else {
                this.charIndex = 0;
                this.typing = true;
                this.lineOpenT = 0;
            }
        } else if (line.type === 'choice') {
            this.confirmChoice();
        }
    }

    confirmChoice() {
        const line = this.current();
        const opt = line.options[this.choiceIndex];
        Sfx.confirm();

        const replyLine = {
            speaker: opt.speaker || line.speaker,
            portrait: opt.reply,
            cast: opt.cast || line.cast,
            text: opt.next,
            type: 'text',
        };

        this.lines.splice(this.index + 1, 0, replyLine);
        this.index++;
        this.charIndex = 0;
        this.typing = true;
        this.lineOpenT = 0;
        this.choiceConfirmed = true;
    }

    update(dt, Input) {
        if (!this.visible) return;

        if (this.openT < 1) this.openT = Math.min(1, this.openT + dt * 6);
        if (this.lineOpenT < 1) this.lineOpenT = Math.min(1, this.lineOpenT + dt * 8);

        const line = this.current();
        if (!line) return;

        if (line.type === 'text') {
            if (this.typing) {
                this.typeTimer += dt;
                const speed = 0.035;
                while (this.typeTimer >= speed && this.charIndex < line.text.length) {
                    this.typeTimer -= speed;
                    this.charIndex++;
                    if (this.charIndex % 2 === 0) Sfx.textBlip();
                }
                if (this.charIndex >= line.text.length) {
                    this.typing = false;
                    this.typeTimer = 0;
                }
            }
            if (Input.justPressed('e') || Input.justPressed(' ') || Input.justPressed('Enter')) {
                Input.consume('e'); Input.consume(' ');
                this.advance(Input);
            }
        } else if (line.type === 'choice') {
            if (Input.justPressed('ArrowUp')) {
                this.choiceIndex = (this.choiceIndex - 1 + line.options.length) % line.options.length;
                Sfx.choiceHover();
                Input.consume('ArrowUp');
            }
            if (Input.justPressed('ArrowDown')) {
                this.choiceIndex = (this.choiceIndex + 1) % line.options.length;
                Sfx.choiceHover();
                Input.consume('ArrowDown');
            }
            if (Input.justPressed('e') || Input.justPressed(' ') || Input.justPressed('Enter')) {
                Input.consume('e'); Input.consume(' ');
                this.confirmChoice();
            }
        }
    }

    close() {
        this.visible = false;
        Sfx.back();
        if (this.onClose) this.onClose();
    }

    // ----------------------------------------------------------------
    // Drawing
    // ----------------------------------------------------------------

    drawPortrait(ctx, frame, portraitKey, name, active, t) {
        const { x, y, w, h } = frame;
        const colors = PORTRAIT_COLORS[portraitKey] || DEFAULT_COLORS;

        const dimAlpha   = active ? 1.0 : 0.55;
        const slideY     = active ? 0 : 18;
        const slideX     = active ? 0 : (x < 100 ? -14 : 14);
        const targetScale = active ? 1.0 : 0.92;

        const popEase = 1 - Math.pow(1 - t, 3);
        const scl = 0.6 + 0.4 * popEase * targetScale;

        ctx.save();
        ctx.globalAlpha = popEase * dimAlpha;

        const cx = x + w / 2 + slideX;
        const cy = y + h / 2 + slideY;
        ctx.translate(cx, cy);
        ctx.scale(scl, scl);
        ctx.translate(-w / 2, -h / 2);

        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, w, h);

        const img = getPortrait(portraitKey);

        if (img) {
            const scale = Math.min(w / img.width, h / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            const dx = (w - dw) / 2;
            const dy = (h - dh) / 2;

            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, w, h);
            ctx.clip();
            ctx.drawImage(img, dx, dy, dw, dh);
            ctx.restore();
        } else {
            ctx.fillStyle = colors.fg;
            ctx.beginPath();
            ctx.arc(w / 2, h / 2 - 8, w * 0.30, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = colors.accent;
            ctx.beginPath();
            ctx.arc(w / 2, 40, w * 0.27, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#0b0e14';
            ctx.beginPath(); ctx.arc(w / 2 - 16, h / 2 - 8, 6, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(w / 2 + 16, h / 2 - 8, 6, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = 'rgba(200, 40, 40, 0.9)';
            ctx.fillRect(0, h - 34, w, 20);
            ctx.font = 'bold 12px "Courier New", monospace';
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.fillText('MISSING: ' + portraitKey, w / 2, h - 19);
        }

        ctx.strokeStyle = active ? '#e3e9ff' : '#5a6080';
        ctx.lineWidth = active ? 4 : 3;
        ctx.strokeRect(0, 0, w, h);

        ctx.fillStyle = '#0b0e14';
        ctx.fillRect(8, 8, 70, 22);
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.fillStyle = active ? colors.bg : '#8c9bc0';
        ctx.textAlign = 'left';
        ctx.fillText(name, 14, 24);

        ctx.restore();
    }

    draw(ctx, W, H) {
        if (!this.visible) return;

        const ease = 1 - Math.pow(1 - this.openT, 3);

        ctx.fillStyle = `rgba(0,0,0,${0.55 * ease})`;
        ctx.fillRect(0, 0, W, H);

        const boxW = Math.min(1100, W - 80);
        const boxH = 210;
        const boxX = (W - boxW) / 2;
        const boxY = H - boxH - 40;
        const slideOffset = (1 - ease) * 160;

        ctx.save();
        ctx.translate(boxX, boxY + slideOffset);
        ctx.beginPath();
        ctx.moveTo(24, 0);
        ctx.lineTo(boxW, 0);
        ctx.lineTo(boxW - 24, boxH);
        ctx.lineTo(0, boxH);
        ctx.closePath();
        ctx.fillStyle = '#0b0e14';
        ctx.fill();
        ctx.strokeStyle = '#e3e9ff';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(34, 14);
        ctx.lineTo(boxW - 14, 14);
        ctx.lineTo(boxW - 34, boxH - 14);
        ctx.lineTo(14, boxH - 14);
        ctx.closePath();
        ctx.fillStyle = '#1a1f33';
        ctx.fill();
        ctx.strokeStyle = '#9b7ede';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        const line = this.current();
        const portW = 170;
        const portH = boxH - 40;
        const portY = boxY + 20 + slideOffset;

        let cast;
        if (Array.isArray(line.cast) && line.cast.length > 0) {
            cast = line.cast;
        } else {
            cast = [{
                name: line.speaker,
                side: 'left',
            }];
        }

        const hasLeft  = cast.some(c => c.side === 'left');
        const hasRight = cast.some(c => c.side === 'right');

        const leftX  = boxX + 28;
        const rightX = boxX + boxW - portW - 28;

        const leftChar  = cast.find(c => c.side === 'left');
        const rightChar = cast.find(c => c.side === 'right');

        // Who is speaking? Match by name — this is the *only* source of truth.
        const speaker = line.speaker;

        if (leftChar) {
            const isActive = !hasRight || leftChar.name === speaker;
            const key = isActive
                ? line.portrait
                : (this.lastPortraitBySide.left || this.fallbackPortrait(leftChar.name));
            if (isActive) this.lastPortraitBySide.left = line.portrait;
            this.drawPortrait(
                ctx,
                { x: leftX, y: portY, w: portW, h: portH },
                key,
                leftChar.name,
                isActive,
                this.lineOpenT
            );
        }
        if (rightChar) {
            const isActive = !hasLeft || rightChar.name === speaker;
            const key = isActive
                ? line.portrait
                : (this.lastPortraitBySide.right || this.fallbackPortrait(rightChar.name));
            if (isActive) this.lastPortraitBySide.right = line.portrait;
            this.drawPortrait(
                ctx,
                { x: rightX, y: portY, w: portW, h: portH },
                key,
                rightChar.name,
                isActive,
                this.lineOpenT
            );
        }

        const leftEdge  = hasLeft  ? leftX + portW + 30 : boxX + 40;
        const rightEdge = hasRight ? rightX - 30        : boxX + boxW - 40;
        const textX = leftEdge;
        const textY = portY + 46;
        const textW = rightEdge - leftEdge;

        const textScale = 0.85 + 0.15 * (1 - Math.pow(1 - this.lineOpenT, 2));
        ctx.save();
        ctx.translate(textX, textY);
        ctx.scale(textScale, textScale);
        ctx.translate(-textX, -textY);

        if (line.type === 'text' || this.choiceConfirmed) {
            const shown = line.text.slice(0, this.charIndex);
            ctx.font = 'bold 22px "Courier New", monospace';
            ctx.fillStyle = '#e3e9ff';
            ctx.textAlign = 'left';

            const words = shown.split(' ');
            let lineStr = '';
            let lineY = textY;
            for (let i = 0; i < words.length; i++) {
                const test = lineStr + words[i] + ' ';
                if (ctx.measureText(test).width > textW && lineStr !== '') {
                    ctx.fillText(lineStr.trim(), textX, lineY);
                    lineStr = words[i] + ' ';
                    lineY += 32;
                } else {
                    lineStr = test;
                }
            }
            ctx.fillText(lineStr.trim(), textX, lineY);

            if (!this.typing) {
                const bob = Math.sin(performance.now() / 180) * 4;
                ctx.fillStyle = '#9b7ede';
                ctx.beginPath();
                ctx.moveTo(boxX + boxW - 60, boxY + boxH - 30 + slideOffset + bob);
                ctx.lineTo(boxX + boxW - 40, boxY + boxH - 30 + slideOffset + bob);
                ctx.lineTo(boxX + boxW - 50, boxY + boxH - 16 + slideOffset + bob);
                ctx.closePath();
                ctx.fill();
            }
        } else if (line.type === 'choice' && !this.choiceConfirmed) {
            ctx.font = 'bold 20px "Courier New", monospace';
            line.options.forEach((opt, i) => {
                const isSel = i === this.choiceIndex;
                const optY = textY + i * 44;
                if (isSel) {
                    ctx.fillStyle = '#9b7ede';
                    ctx.fillRect(textX - 20, optY - 24, textW + 30, 36);
                }
                ctx.fillStyle = isSel ? '#0b0e14' : '#e3e9ff';
                ctx.textAlign = 'left';
                ctx.fillText((isSel ? '▶ ' : '   ') + opt.label, textX - 10, optY);
            });
            ctx.font = 'bold 12px "Courier New"';
            ctx.fillStyle = '#8c9bc0';
            ctx.textAlign = 'right';
            ctx.fillText('↑↓ select · E confirm', boxX + boxW - 40, boxY + boxH - 22 + slideOffset);
        }

        ctx.restore();
    }

    // Fallback expression for a character who hasn't spoken yet.
    fallbackPortrait(name) {
        if (name === 'Reimu')  return 'reimu_happy';
        if (name === 'Marisa') return 'marisa_happy';
        return 'reimu_happy';
    }
}