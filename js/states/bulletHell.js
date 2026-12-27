import { Input } from '../input.js';
import { Sfx } from '../audio.js';
import {
    createBulletHell, updateBulletHell, drawBulletHell,
} from '../battle/bulletHell.js';
import { playerState, gainExp, resetHpFull } from '../player/playerState.js';
import { inventory } from '../battle/inventory.js';

export function createBulletHellState({ game }) {
    let bh = null;
    let resultT = 0;
    let pendingEnemyId = 'cirno';

    return {
        name: 'bulletHell',

        setEnemy(id) { pendingEnemyId = id; },

        enter(payload) {
            const enemyId = payload?.enemyId || pendingEnemyId;
            bh = createBulletHell(enemyId, {
                onPlayerDamage: () => {
                    if (Sfx.hurt) Sfx.hurt();
                },
                onFinish: (result) => {
                    if (result === 'win') {
                        gainExp(bh.enemy.xp);
                        for (const [type, amt] of Object.entries(bh.enemy.fragments || {})) {
                            inventory.addFragment(type, amt);
                        }
                        playerState.hp = Math.min(
                            playerState.maxHp,
                            playerState.hp + Math.floor(playerState.maxHp * 0.25)
                        );
                        import('../player/playerState.js').then(m => m.checkSpellCardUnlocks());
                    } else {
                        resetHpFull();
                        playerState.mp = playerState.maxMp;
                    }
                },
            });
            bh.player.hp = playerState.hp;
            bh.player.maxHp = playerState.maxHp;
            resultT = 0;
        },

        exit() {
            if (bh) playerState.hp = bh.player.hp;
        },

        update(dt) {
            if (!bh) return;

            if (!bh.finished) {
                updateBulletHell(bh, dt, Input);
                playerState.hp = bh.player.hp;
            }

            if (bh.finished) {
                resultT = Math.min(1, resultT + dt * 2);
                if (Input.justPressed('e') || Input.justPressed('Enter') || Input.justPressed(' ')) {
                    Input.consume('e'); Input.consume('Enter'); Input.consume(' ');
                    if (Sfx.confirm) Sfx.confirm();
                    const result = bh.result;
                    bh = null;
                    if (game.states.overworld.resumeAfterBattle) {
                        game.states.overworld.resumeAfterBattle(result);
                    }
                    const returnWorld = game.states.overworld.__returnWorldId || 'overworld';
                    game.states.overworld.__returnWorldId = null;
                    game.setState('overworld', { worldId: returnWorld });
                }
            }
        },

        draw(ctx, W, H) {
            if (!bh) return;
            drawBulletHell(ctx, bh, W, H);

            if (bh.finished) {
                ctx.fillStyle = `rgba(0,0,0,${0.7 * resultT})`;
                ctx.fillRect(0, 0, W, H);
                ctx.globalAlpha = resultT;
                ctx.textAlign = 'center';
                ctx.font = 'bold 64px "Courier New"';
                const isWin = bh.result === 'win';
                ctx.fillStyle = isWin ? '#9b7ede' : '#e86a6a';
                ctx.strokeStyle = '#0b0e14';
                ctx.lineWidth = 6;
                ctx.strokeText(isWin ? 'VICTORY' : 'DEFEAT', W / 2, H / 2 - 10);
                ctx.fillText(isWin ? 'VICTORY' : 'DEFEAT', W / 2, H / 2 - 10);

                if (isWin) {
                    ctx.font = 'bold 20px "Courier New"';
                    ctx.fillStyle = '#e3e9ff';
                    ctx.fillText(`+${bh.enemy.xp} XP`, W / 2, H / 2 + 40);
                    const frags = Object.entries(bh.enemy.fragments || {})
                        .map(([k, v]) => `+${v} ${k}`).join('   ');
                    ctx.fillText(frags, W / 2, H / 2 + 70);
                } else {
                    ctx.font = 'bold 18px "Courier New"';
                    ctx.fillStyle = '#e3e9ff';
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