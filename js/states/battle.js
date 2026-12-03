import { Input } from '../input.js';
import { Sfx } from '../audio.js';
import {
    createBattle, playerUseSkill, playerUseSpellCard,
    playerDefend, playerFlee, enemyTurn, canUseSkill,
} from '../battle/battleEngine.js';
import { playerState, useConsumableById } from '../player/playerState.js';
import { getSkill } from '../battle/skills.js';
import { getSpellCard } from '../battle/spellcards.js';
import { inventory, CONSUMABLE_DEFS } from '../battle/inventory.js';
import { ParticleSystem } from '../ui/particles.js';

export function createBattleState({ game }) {
    let battle = null;
    let phase = 'command';
    let commandIndex = 0;
    let slotIndex = 0;
    let spellIndex = 0;
    let itemIndex = 0;
    let openT = 0;
    let enemySlideT = 0;
    let enemyShake = 0;
    let playerShake = 0;
    let enemyHpDisplay = 0;
    let playerHpDisplay = 0;
    let mpDisplay = 0;
    let enemyFlash = 0;
    let playerFlash = 0;
    let damagePopups = [];
    let particles = new ParticleSystem();
    let lastTurn = 'player';
    let enemyActing = 0;
    let enemyActed = false;
    let resultT = 0;

    const COMMANDS = ['Attack', 'Spell Card', 'Item', 'Defend', 'Flee'];

    function pushDamagePopup(x, y, text, color = '#e3e9ff') {
        damagePopups.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
    }

    return {
        name: 'battle',

        enter(payload) {
            battle = createBattle(payload.enemyId);
            phase = 'command'; commandIndex = 0; slotIndex = 0; spellIndex = 0; itemIndex = 0;
            openT = 0; enemySlideT = 0; enemyShake = 0; playerShake = 0;
            enemyHpDisplay = battle.enemy.hp;
            playerHpDisplay = playerState.hp;
            mpDisplay = playerState.mp;
            enemyFlash = 0; playerFlash = 0;
            damagePopups = []; particles = new ParticleSystem();
            lastTurn = 'player'; enemyActing = 0; enemyActed = false; resultT = 0;
        },

        update(dt) {
            if (!battle) return;

            openT = Math.min(1, openT + dt * 3);
            enemySlideT = Math.min(1, enemySlideT + dt * 2.5);
            enemyShake = Math.max(0, enemyShake - dt * 3);
            playerShake = Math.max(0, playerShake - dt * 3);
            enemyFlash = Math.max(0, enemyFlash - dt * 4);
            playerFlash = Math.max(0, playerFlash - dt * 4);
            resultT = Math.min(1, resultT + dt * 2);

            enemyHpDisplay += (battle.enemy.hp - enemyHpDisplay) * Math.min(1, dt * 8);
            playerHpDisplay += (playerState.hp - playerHpDisplay) * Math.min(1, dt * 8);
            mpDisplay += (playerState.mp - mpDisplay) * Math.min(1, dt * 8);

            if (battle.fx.enemyHit > 0) {
                enemyShake = Math.max(enemyShake, battle.fx.enemyHit);
                const ex = this._enemyX || 0, ey = this._enemyY || 0;
                particles.burst(ex, ey, { count: 18, color: '#ff6a6a', speed: 260 });
                pushDamagePopup(ex, ey - 40, 'HIT', '#ff6a6a');
                enemyFlash = 1;
                battle.fx.enemyHit = 0;
            }
            if (battle.fx.playerHit > 0) {
                playerShake = Math.max(playerShake, battle.fx.playerHit);
                const px = this._playerX || 0, py = this._playerY || 0;
                particles.burst(px, py, { count: 14, color: '#e3e9ff', speed: 200 });
                pushDamagePopup(px, py - 40, 'HIT', '#e3e9ff');
                playerFlash = 1;
                battle.fx.playerHit = 0;
            }
            if (battle.fx.playerHeal > 0) {
                const px = this._playerX || 0, py = this._playerY || 0;
                particles.ring(px, py, { color: '#6aff8a', speed: 160 });
                pushDamagePopup(px, py - 40, '+HP', '#6aff8a');
                battle.fx.playerHeal = 0;
            }

            particles.update(dt);
            for (let i = damagePopups.length - 1; i >= 0; i--) {
                const p = damagePopups[i];
                p.life -= dt;
                p.y -= dt * 40;
                if (p.life <= 0) damagePopups.splice(i, 1);
            }

            // Enemy turn timing
            if (battle.turn === 'enemy' && !battle.finished) {
                if (!enemyActed) {
                    enemyActing += dt;
                    if (enemyActing >= 0.9) {
                        enemyActed = true;
                        enemyTurn(battle);
                        enemyActing = 0;
                    }
                }
            }
            if (battle.turn === 'player' && lastTurn !== 'player') {
                lastTurn = 'player';
                enemyActed = false;
                enemyActing = 0;
            }
            if (battle.turn === 'enemy' && lastTurn !== 'enemy') {
                lastTurn = 'enemy';
                enemyActed = false;
                enemyActing = 0;
            }

            if (battle.finished && phase !== 'result') {
                phase = 'result';
                if (battle.result === 'win') {
                    particles.ring(this._enemyX || 0, this._enemyY || 0, {
                        color: '#9b7ede', speed: 340, count: 40, life: 0.9,
                    });
                }
            }

            if (phase === 'result') {
                if (Input.justPressed('e') || Input.justPressed('Enter') || Input.justPressed(' ')) {
                    Input.consume('e'); Input.consume('Enter'); Input.consume(' ');
                    Sfx.confirm();
                    const result = battle.result;
                    battle = null;
                    if (game.states.overworld.resumeAfterBattle) {
                        game.states.overworld.resumeAfterBattle(result);
                    }
                    const returnWorld = game.states.overworld.__returnWorldId || 'overworld';
                    game.states.overworld.__returnWorldId = null;
                    game.setState('overworld', { worldId: returnWorld });
                }
                return;
            }

            if (phase === 'command' && battle.turn === 'player') {
                if (Input.justPressed('ArrowUp'))   { commandIndex = (commandIndex + COMMANDS.length - 1) % COMMANDS.length; Sfx.menuMove(); Input.consume('ArrowUp'); }
                if (Input.justPressed('ArrowDown')) { commandIndex = (commandIndex + 1) % COMMANDS.length; Sfx.menuMove(); Input.consume('ArrowDown'); }
                if (Input.justPressed('e') || Input.justPressed('Enter') || Input.justPressed(' ')) {
                    Input.consume('e'); Input.consume('Enter'); Input.consume(' ');
                    Sfx.confirm();
                    const cmd = COMMANDS[commandIndex];
                    if (cmd === 'Attack') { phase = 'skill-select'; slotIndex = 0; }
                    else if (cmd === 'Spell Card') { phase = 'spell'; spellIndex = 0; }
                    else if (cmd === 'Item') { phase = 'item'; itemIndex = 0; }
                    else if (cmd === 'Defend') { playerDefend(battle); }
                    else if (cmd === 'Flee') { playerFlee(battle); }
                }
                return;
            }

            if (phase === 'skill-select') {
                if (Input.justPressed('ArrowLeft'))  { slotIndex = (slotIndex + 2) % 3; Sfx.menuMove(); Input.consume('ArrowLeft'); }
                if (Input.justPressed('ArrowRight')) { slotIndex = (slotIndex + 1) % 3; Sfx.menuMove(); Input.consume('ArrowRight'); }
                if (Input.justPressed('Escape')) { Input.consume('Escape'); phase = 'command'; Sfx.back(); return; }
                if (Input.justPressed('e') || Input.justPressed('Enter')) {
                    Input.consume('e'); Input.consume('Enter');
                    const skillId = playerState.deck[slotIndex];
                    const skill = skillId ? getSkill(skillId) : null;
                    const check = skillId ? canUseSkill(battle, skillId, skill) : { ok: false };
                    if (check.ok) { Sfx.confirm(); playerUseSkill(battle, slotIndex); }
                    else Sfx.back();
                }
                return;
            }

            if (phase === 'spell') {
                const unlocked = playerState.spellCards;
                if (unlocked.length === 0) { phase = 'command'; return; }
                if (Input.justPressed('ArrowDown')) { spellIndex = (spellIndex + 1) % unlocked.length; Sfx.menuMove(); Input.consume('ArrowDown'); }
                if (Input.justPressed('ArrowUp'))   { spellIndex = (spellIndex + unlocked.length - 1) % unlocked.length; Sfx.menuMove(); Input.consume('ArrowUp'); }
                if (Input.justPressed('Escape')) { Input.consume('Escape'); phase = 'command'; Sfx.back(); return; }
                if (Input.justPressed('e') || Input.justPressed('Enter')) {
                    Input.consume('e'); Input.consume('Enter');
                    const id = unlocked[spellIndex];
                    const sc = getSpellCard(id);
                    if (sc && playerState.mp >= sc.cost && !(battle.spellCooldowns[id] > 0)) {
                        Sfx.confirm();
                        playerUseSpellCard(battle, id);
                        if (this._enemyX && this._enemyY) {
                            particles.burst(this._enemyX, this._enemyY, {
                                count: 40, color: sc.element === 'fire' ? '#ff8844' : '#9b7ede',
                                speed: 300, life: 0.9, size: 6,
                            });
                        }
                    } else Sfx.back();
                }
                return;
            }

            if (phase === 'item') {
                const items = inventory.listConsumables().filter(c => c.count > 0);
                if (items.length === 0) {
                    if (Input.justPressed('Escape') || Input.justPressed('e')) {
                        Input.consume('Escape'); Input.consume('e');
                        phase = 'command'; Sfx.back();
                    }
                    return;
                }
                if (Input.justPressed('ArrowDown')) { itemIndex = (itemIndex + 1) % items.length; Sfx.menuMove(); Input.consume('ArrowDown'); }
                if (Input.justPressed('ArrowUp'))   { itemIndex = (itemIndex + items.length - 1) % items.length; Sfx.menuMove(); Input.consume('ArrowUp'); }
                if (Input.justPressed('Escape'))    { Input.consume('Escape'); phase = 'command'; Sfx.back(); return; }
                if (Input.justPressed('e') || Input.justPressed('Enter')) {
                    Input.consume('e'); Input.consume('Enter');
                    const chosen = items[itemIndex];
                    if (useConsumableById(chosen.id)) {
                        Sfx.confirm();
                        battle.fx.playerHeal = 1;
                        battle.turn = 'enemy';
                        phase = 'command';
                    } else Sfx.back();
                }
                return;
            }
        },

        draw(ctx, W, H) {
            if (!battle) return;

            // BG
            ctx.fillStyle = '#0b0e14';
            ctx.fillRect(0, 0, W, H);
            const grad = ctx.createRadialGradient(W * 0.5, H * 0.35, 50, W * 0.5, H * 0.35, W * 0.7);
            grad.addColorStop(0, 'rgba(60, 40, 90, 0.6)');
            grad.addColorStop(1, 'rgba(11, 14, 20, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, W, H);

            // Enemy
            const enemyBaseY = H * 0.32, enemyBaseX = W * 0.65;
            const slideOffset = (1 - enemySlideT) * -200;
            const shakeX = (Math.random() - 0.5) * 14 * enemyShake;
            const shakeY = (Math.random() - 0.5) * 14 * enemyShake;
            const ex = enemyBaseX + shakeX + slideOffset;
            const ey = enemyBaseY + shakeY;
            this._enemyX = ex; this._enemyY = ey;

            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.beginPath(); ctx.ellipse(ex, ey + 90, 80, 20, 0, 0, Math.PI * 2); ctx.fill();

            if (battle.enemy.telegraph) {
                const pulse = 1 + Math.sin(performance.now() / 100) * 0.08;
                ctx.fillStyle = `rgba(232, 106, 106, ${0.2 + 0.15 * Math.sin(performance.now() / 150)})`;
                ctx.beginPath(); ctx.arc(ex, ey, 80 * pulse, 0, Math.PI * 2); ctx.fill();
            }

            ctx.fillStyle = enemyFlash > 0 ? '#ffffff' : battle.enemy.color;
            ctx.beginPath(); ctx.arc(ex, ey, 60, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0b0e14';
            ctx.beginPath(); ctx.arc(ex - 20, ey - 10, 6, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(ex + 20, ey - 10, 6, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#0b0e14'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(ex, ey + 16, battle.enemy.telegraph ? 26 : 18, Math.PI, 0); ctx.stroke();

            drawStatuses(ctx, battle.enemy.statuses, ex - 60, ey - 120);

            const barW = 320, barH = 16, barX = ex - barW / 2, barY = ey - 110;
            drawBar(ctx, barX, barY, barW, barH, enemyHpDisplay / battle.enemy.maxHp, '#e86a6a', '#2a1a1a');
            ctx.font = 'bold 17px "Courier New"'; ctx.fillStyle = '#e3e9ff'; ctx.textAlign = 'center';
            ctx.fillText(battle.enemy.name, ex, barY - 12);
            ctx.font = 'bold 13px "Courier New"'; ctx.fillStyle = '#8c9bc0';
            ctx.fillText(`${Math.ceil(enemyHpDisplay)} / ${battle.enemy.maxHp}`, ex, barY + barH + 18);

            // Player
            const pBaseX = W * 0.25, pBaseY = H * 0.68;
            const pShakeX = (Math.random() - 0.5) * 12 * playerShake;
            const pShakeY = (Math.random() - 0.5) * 12 * playerShake;
            const px = pBaseX + pShakeX, py = pBaseY + pShakeY;
            this._playerX = px; this._playerY = py;

            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath(); ctx.ellipse(px, py + 70, 50, 14, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = playerFlash > 0 ? '#ffffff' : (playerState.hp <= 0 ? '#8a3a3a' : '#6aa6ff');
            ctx.beginPath(); ctx.arc(px, py, 45, 0, Math.PI * 2); ctx.fill();

            // Player HP/MP
            const pBarW = 280, pBarH = 14, pBarX = px - pBarW / 2, pBarY = py - 90;
            drawBar(ctx, pBarX, pBarY, pBarW, pBarH, playerHpDisplay / playerState.maxHp, '#6aff8a', '#1a2a1a');
            ctx.font = 'bold 12px "Courier New"'; ctx.fillStyle = '#e3e9ff'; ctx.textAlign = 'center';
            ctx.fillText(`HP ${Math.ceil(playerHpDisplay)} / ${playerState.maxHp}`, px, pBarY + pBarH + 14);
            const mpBarY = pBarY + pBarH + 24;
            drawBar(ctx, pBarX, mpBarY, pBarW, 8, mpDisplay / playerState.maxMp, '#9b7ede', '#1a1a2a');
            ctx.fillStyle = '#b8a9ff';
            ctx.fillText(`MP ${Math.ceil(mpDisplay)} / ${playerState.maxMp}`, px, mpBarY + 22);

            // Particles + popups
            particles.draw(ctx);
            for (const p of damagePopups) {
                ctx.globalAlpha = p.life / p.maxLife;
                ctx.font = 'bold 22px "Courier New"'; ctx.fillStyle = p.color;
                ctx.textAlign = 'center';
                ctx.strokeStyle = '#0b0e14'; ctx.lineWidth = 3;
                ctx.strokeText(p.text, p.x, p.y);
                ctx.fillText(p.text, p.x, p.y);
            }
            ctx.globalAlpha = 1;

            // Message
            if (battle.fx.message && battle.fx.messageTtl > 0) {
                battle.fx.messageTtl -= 1 / 60;
                ctx.font = 'bold 20px "Courier New"'; ctx.textAlign = 'center';
                ctx.fillStyle = '#9b7ede';
                ctx.strokeStyle = '#0b0e14'; ctx.lineWidth = 4;
                ctx.strokeText(battle.fx.message, W / 2, H * 0.12);
                ctx.fillText(battle.fx.message, W / 2, H * 0.12);
            }

            // Command panel
            const panelW = 420, panelH = 290;
            const panelX = W - panelW - 40, panelY = H - panelH - 40;
            ctx.save();
            ctx.translate(panelX, panelY);
            ctx.beginPath();
            ctx.moveTo(20, 0); ctx.lineTo(panelW, 0); ctx.lineTo(panelW - 20, panelH); ctx.lineTo(0, panelH);
            ctx.closePath(); ctx.fillStyle = '#0b0e14'; ctx.fill();
            ctx.strokeStyle = '#e3e9ff'; ctx.lineWidth = 3; ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(30, 12); ctx.lineTo(panelW - 12, 12); ctx.lineTo(panelW - 30, panelH - 12); ctx.lineTo(12, panelH - 12);
            ctx.closePath(); ctx.fillStyle = '#1a1f33'; ctx.fill();
            ctx.strokeStyle = '#9b7ede'; ctx.lineWidth = 2; ctx.stroke();
            ctx.restore();

            if (phase === 'command') {
                COMMANDS.forEach((label, i) => {
                    const isSel = i === commandIndex;
                    const y = panelY + 40 + i * 44;
                    if (isSel) {
                        ctx.fillStyle = '#9b7ede';
                        ctx.fillRect(panelX + 20, y - 24, panelW - 70, 34);
                    }
                    ctx.font = 'bold 20px "Courier New"';
                    ctx.fillStyle = isSel ? '#0b0e14' : '#e3e9ff';
                    ctx.textAlign = 'left';
                    ctx.fillText((isSel ? '▶ ' : '   ') + label, panelX + 30, y);
                });
            } else if (phase === 'skill-select') {
                ctx.font = 'bold 15px "Courier New"'; ctx.fillStyle = '#e3e9ff'; ctx.textAlign = 'left';
                ctx.fillText('Choose skill (← →)', panelX + 30, panelY + 40);
                playerState.deck.forEach((skillId, i) => {
                    const skill = skillId ? getSkill(skillId) : null;
                    const isSel = i === slotIndex;
                    const cd = skillId ? (battle.cooldowns[skillId] || 0) : 0;
                    const mp = skill ? skill.mp : 0;
                    const affordable = playerState.mp >= mp;
                    const y = panelY + 80 + i * 54;
                    if (isSel) { ctx.fillStyle = '#9b7ede'; ctx.fillRect(panelX + 20, y - 26, panelW - 70, 40); }
                    ctx.font = 'bold 17px "Courier New"';
                    ctx.fillStyle = isSel ? '#0b0e14' : '#e3e9ff';
                    let label = skill ? skill.name : '— empty —';
                    if (cd > 0) label += ` [CD ${cd}]`;
                    else if (skill && !affordable) label += ' [MP!]';
                    ctx.fillText((isSel ? '▶ ' : '   ') + label, panelX + 30, y);
                    if (skill) {
                        ctx.font = 'bold 11px "Courier New"';
                        ctx.fillStyle = isSel ? '#3a2a5a' : '#8c9bc0';
                        ctx.fillText(`MP ${skill.mp}`, panelX + 30, y + 14);
                    }
                });
            } else if (phase === 'spell') {
                const unlocked = playerState.spellCards;
                ctx.font = 'bold 15px "Courier New"'; ctx.fillStyle = '#e3e9ff'; ctx.textAlign = 'left';
                ctx.fillText('Spell Cards:', panelX + 30, panelY + 40);
                if (unlocked.length === 0) {
                    ctx.font = 'bold 16px "Courier New"'; ctx.fillStyle = '#8c9bc0';
                    ctx.fillText('None unlocked.', panelX + 30, panelY + 80);
                } else {
                    unlocked.forEach((id, i) => {
                        const sc = getSpellCard(id);
                        const isSel = i === spellIndex;
                        const cd = battle.spellCooldowns[id] || 0;
                        const affordable = playerState.mp >= (sc?.cost || 0);
                        const y = panelY + 80 + i * 54;
                        if (isSel) { ctx.fillStyle = '#9b7ede'; ctx.fillRect(panelX + 20, y - 26, panelW - 70, 40); }
                        ctx.font = 'bold 17px "Courier New"';
                        ctx.fillStyle = isSel ? '#0b0e14' : '#e3e9ff';
                        let label = sc ? sc.name : id;
                        if (cd > 0) label += ` [CD ${cd}]`;
                        else if (sc && !affordable) label += ' [MP!]';
                        ctx.fillText((isSel ? '▶ ' : '   ') + label, panelX + 30, y);
                        if (sc) {
                            ctx.font = 'bold 11px "Courier New"';
                            ctx.fillStyle = isSel ? '#3a2a5a' : '#8c9bc0';
                            ctx.fillText(`MP ${sc.cost}`, panelX + 30, y + 14);
                        }
                    });
                }
            } else if (phase === 'item') {
                const items = inventory.listConsumables().filter(c => c.count > 0);
                ctx.font = 'bold 15px "Courier New"'; ctx.fillStyle = '#e3e9ff'; ctx.textAlign = 'left';
                ctx.fillText('Items:', panelX + 30, panelY + 40);
                if (items.length === 0) {
                    ctx.font = 'bold 16px "Courier New"'; ctx.fillStyle = '#8c9bc0';
                    ctx.fillText('No consumables.', panelX + 30, panelY + 80);
                } else {
                    items.forEach((item, i) => {
                        const isSel = i === itemIndex;
                        const y = panelY + 80 + i * 46;
                        if (isSel) { ctx.fillStyle = '#9b7ede'; ctx.fillRect(panelX + 20, y - 26, panelW - 70, 36); }
                        ctx.font = 'bold 17px "Courier New"';
                        ctx.fillStyle = isSel ? '#0b0e14' : '#e3e9ff';
                        ctx.fillText((isSel ? '▶ ' : '   ') + `${item.name} ×${item.count}`, panelX + 30, y);
                    });
                }
            }

            // Always-visible HP top of screen
            drawTopHpBar(ctx, W);

            if (phase === 'result') {
                ctx.fillStyle = `rgba(0,0,0,${0.7 * resultT})`;
                ctx.fillRect(0, 0, W, H);
                ctx.globalAlpha = resultT;
                ctx.textAlign = 'center';
                ctx.font = 'bold 64px "Courier New"';
                const isWin = battle.result === 'win';
                ctx.fillStyle = isWin ? '#9b7ede' : '#e86a6a';
                ctx.strokeStyle = '#0b0e14'; ctx.lineWidth = 6;
                ctx.strokeText(isWin ? 'VICTORY' : 'DEFEAT', W / 2, H / 2 - 10);
                ctx.fillText(isWin ? 'VICTORY' : 'DEFEAT', W / 2, H / 2 - 10);

                if (isWin) {
                    ctx.font = 'bold 20px "Courier New"'; ctx.fillStyle = '#e3e9ff';
                    ctx.fillText(`+${battle.enemy.xp} XP`, W / 2, H / 2 + 40);
                    const frags = Object.entries(battle.enemy.fragments || {})
                        .map(([k, v]) => `+${v} ${k}`).join('   ');
                    ctx.fillText(frags, W / 2, H / 2 + 70);
                } else {
                    ctx.font = 'bold 18px "Courier New"'; ctx.fillStyle = '#e3e9ff';
                    ctx.fillText('HP restored to full.', W / 2, H / 2 + 40);
                }

                ctx.font = 'bold 16px "Courier New"';
                ctx.fillStyle = 'rgba(227,233,255,0.7)';
                ctx.fillText('Press E to continue', W / 2, H / 2 + 130);
                ctx.globalAlpha = 1;
            }
        },
    };
}

function drawBar(ctx, x, y, w, h, ratio, color, bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
    ctx.strokeStyle = '#e3e9ff'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
}

function drawStatuses(ctx, statuses, x, y) {
    const keys = Object.keys(statuses);
    keys.forEach((k, i) => {
        const colors = { poison: '#6aff8a', burn: '#ff8844', freeze: '#5aa6ff', stun: '#ffdd44' };
        ctx.fillStyle = colors[k] || '#ffffff';
        ctx.beginPath(); ctx.arc(x + i * 22, y, 8, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 11px "Courier New"'; ctx.fillStyle = '#0b0e14'; ctx.textAlign = 'center';
        ctx.fillText(k[0].toUpperCase(), x + i * 22, y + 4);
    });
}

function drawTopHpBar(ctx, W) {
    const barW = 200, barH = 18;
    const x = W - barW - 24;
    const y = 16;
    ctx.fillStyle = 'rgba(11, 14, 20, 0.85)';
    ctx.fillRect(x - 8, y - 8, barW + 16, barH + 34);
    ctx.strokeStyle = '#9b7ede'; ctx.lineWidth = 2;
    ctx.strokeRect(x - 8, y - 8, barW + 16, barH + 34);

    const ratio = Math.max(0, playerState.hp / playerState.maxHp);
    ctx.fillStyle = '#1a1f33';
    ctx.fillRect(x, y, barW, barH);
    ctx.fillStyle = ratio < 0.3 ? '#e86a6a' : '#6aff8a';
    ctx.fillRect(x, y, barW * ratio, barH);
    ctx.strokeStyle = '#e3e9ff'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, barW, barH);

    ctx.font = 'bold 13px "Courier New"'; ctx.fillStyle = '#e3e9ff'; ctx.textAlign = 'center';
    ctx.fillText(`HP ${playerState.hp} / ${playerState.maxHp}`, x + barW / 2, y + barH + 16);
}