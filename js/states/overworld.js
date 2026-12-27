// js/states/overworld.js
import { Input } from '../input.js';
import { Sfx } from '../audio.js';
import { TILE_SIZE, drawMap, doorAt } from '../map.js';
import { player, updatePlayer, drawPlayer } from '../player.js';
import { WORLDS, ITEM } from '../world/worlds.js';
import { NPCS } from '../npc/npcs.js';
import { gainFragment, regenTick, pickupConsumable, useConsumableById, playerState } from '../player/playerState.js';

export const INTERACT_DIST = 56;

export function createOverworldState({ game }) {
    let world = null;
    let npcsHere = [];
    let pendingBattle = null;
    let lastStandingTile = null;

    function loadWorld(worldId, spawn) {
        const def = WORLDS[worldId];
        if (!def) return;
        world = def;
        player.x = spawn ? spawn.x : def.spawn.x;
        player.y = spawn ? spawn.y : def.spawn.y;
        player.direction = 'down';
        npcsHere = (def.npcs || []).map(entry => ({
            def: NPCS[entry.npcId],
            x: entry.x,
            y: entry.y,
        }));
        lastStandingTile = `${Math.floor(player.x / TILE_SIZE)},${Math.floor(player.y / TILE_SIZE)}`;
    }

    return {
        name: 'overworld',

        enter(payload) {
            const worldId = payload?.worldId || (world ? world.id : 'overworld');
            const spawn = payload?.spawn || null;
            // IMPORTANT: if spawn is null and worldId is the same as current,
            // keep the player's position exactly where it is.
            if (spawn || !world || world.id !== worldId) {
                loadWorld(worldId, spawn);
            }
            // (If spawn is null AND world is the same, do nothing.)
            pendingBattle = null;
        },

        resumeAfterBattle(result) {
            // Do NOT touch player position or reload world.
            pendingBattle = null;
        },

        update(dt) {
            // Regen HP over time up to 50%
            regenTick(dt);

            updatePlayer(Input, world.tiles);

            // Pickups: tile 9
            const col = Math.floor(player.x / TILE_SIZE);
            const row = Math.floor(player.y / TILE_SIZE);
            if (world.tiles[row] && world.tiles[row][col] === ITEM) {
                const key = `${world.id}:${col},${row}`;
                if (!playerState.consumedItems.has(key)) {
                    playerState.consumedItems.add(key);
                    pickupConsumable('potion_small');
                    Sfx.confirm();
                }
            }

            // Door warp: only on tile *change*
            const currentTileKey = `${col},${row}`;
            if (currentTileKey !== lastStandingTile) {
                lastStandingTile = currentTileKey;
                const door = doorAt(world.tiles, player.x, player.y, world.doors || []);
                if (door) {
                    Sfx.confirm();
                    loadWorld(door.toWorld, door.toSpawn);
                    return;
                }
            }

            // Pause
            if (Input.justPressed('Escape') || Input.justPressed('p')) {
                Input.consume('Escape'); Input.consume('p');
                Sfx.pauseOpen();
                game.setState('pause');
                return;
            }

            if (window.__startBulletHellRequest) {
                const enemyId = window.__startBulletHellRequest;
                window.__startBulletHellRequest = null;
                game.states.bulletHell.setEnemy(enemyId);
                game.setState('bulletHell', { enemyId });
                return;
            }

            // Interact with nearest NPC
            if (Input.justPressed('e')) {
                let best = null, bestDist = Infinity;
                for (const n of npcsHere) {
                    const d = Math.hypot(player.x - n.x, player.y - n.y);
                    if (d < INTERACT_DIST && d < bestDist) { best = n; bestDist = d; }
                }
                if (best) {
                    Input.consume('e');
                    Sfx.confirm();
                    const lines = best.def.dialogue.map(line => ({
                        ...line,
                        options: line.options?.map(o => ({ ...o })),
                    }));
                    pendingBattle = null;

                    // Capture the world we were in — dialogue close returns HERE
                    const returnWorldId = world.id;

                    game.setState('dialogue', {
                        lines,
                        onChoice: (opt) => {
                            if (opt.battle) pendingBattle = opt.battle;
                            if (opt.giveFragment) gainFragment(opt.giveFragment, 1);
                        },
                        onClose: () => {
                            if (pendingBattle) {
                                const b = pendingBattle;
                                pendingBattle = null;
                                game.states.overworld.__returnWorldId = returnWorldId;
                                game.setState('battle', { enemyId: b.enemyId });
                            } else {
                                // Just return to same world with NO spawn —
                                // meaning the player's position is preserved.
                                game.setState('overworld', { worldId: returnWorldId });
                            }
                        },
                    });
                }
            }
        },

        draw(ctx, W, H) {
            if (!world) return;

            const mapW = world.tiles[0].length * TILE_SIZE;
            const mapH = world.tiles.length * TILE_SIZE;
            ctx.save();
            ctx.translate((W - mapW) / 2, (H - mapH) / 2);

            drawMap(ctx, world.tiles, playerState.consumedItems, world.id);

            for (const n of npcsHere) {
                drawNpc(ctx, n, Math.hypot(player.x - n.x, player.y - n.y) < INTERACT_DIST);
            }
            drawPlayer(ctx);

            ctx.strokeStyle = '#5a6b8a';
            ctx.lineWidth = 6;
            ctx.strokeRect(3, 3, mapW - 6, mapH - 6);
            ctx.restore();

            // World name + hints
            ctx.font = 'bold 15px "Courier New"';
            ctx.fillStyle = 'rgba(227, 233, 255, 0.85)';
            ctx.textAlign = 'left';
            ctx.fillText(world.name, 20, 26);

            ctx.font = 'bold 13px "Courier New"';
            ctx.fillStyle = 'rgba(227, 233, 255, 0.6)';
            ctx.fillText('↑↓←→ move   ·   E interact   ·   Esc / P pause', 20, 46);

            // ---- Always-on HP bar top-right ----
            drawTopHpBar(ctx, W);
        },
    };
}

function drawTopHpBar(ctx, W) {
    const barW = 200, barH = 18;
    const x = W - barW - 24;
    const y = 16;

    // Background
    ctx.fillStyle = 'rgba(11, 14, 20, 0.85)';
    ctx.fillRect(x - 8, y - 8, barW + 16, barH + 34);
    ctx.strokeStyle = '#9b7ede';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 8, y - 8, barW + 16, barH + 34);

    // HP fill
    const ratio = Math.max(0, playerState.hp / playerState.maxHp);
    ctx.fillStyle = '#1a1f33';
    ctx.fillRect(x, y, barW, barH);
    ctx.fillStyle = ratio < 0.3 ? '#e86a6a' : '#6aff8a';
    ctx.fillRect(x, y, barW * ratio, barH);
    ctx.strokeStyle = '#e3e9ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, barW, barH);

    // Text
    ctx.font = 'bold 13px "Courier New"';
    ctx.fillStyle = '#e3e9ff';
    ctx.textAlign = 'center';
    ctx.fillText(`HP ${playerState.hp} / ${playerState.maxHp}`, x + barW / 2, y + barH + 16);
}

function drawNpc(ctx, n, nearPlayer) {
    const npc = n.def;
    ctx.fillStyle = '#1e2a1e';
    ctx.beginPath();
    ctx.ellipse(n.x, n.y + 14, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = npc.color;
    ctx.beginPath();
    ctx.arc(n.x, n.y, npc.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(n.x - 10, n.y - 8, 8, 4, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(n.x + 10, n.y - 8, 8, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0b0e14';
    ctx.beginPath(); ctx.arc(n.x - 6, n.y - 4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(n.x + 6, n.y - 4, 3, 0, Math.PI * 2); ctx.fill();

    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0b0e14';
    ctx.fillStyle = '#e3e9ff';
    ctx.strokeText(npc.name, n.x, n.y - 26);
    ctx.fillText(npc.name, n.x, n.y - 26);

    if (nearPlayer) {
        const bounce = Math.sin(performance.now() / 200) * 2;
        ctx.font = 'bold 11px "Courier New"';
        ctx.fillStyle = '#fff9c4';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 6;
        ctx.fillText('press E', n.x, n.y + 40 + bounce);
        ctx.shadowBlur = 0;
    }
}

if (typeof window !== 'undefined') {
    window.startBulletHell = (enemyId = 'cirno') => {
        window.__startBulletHellRequest = enemyId;
    };
}