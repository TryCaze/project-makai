import { playerState } from '../player/playerState.js';

const TAU = Math.PI * 2;

// ---- Bullet patterns ----
// NOTE: All speeds are in NORMALIZED arena units per second (arena is 0..1).
// A speed of ~0.35 means a bullet crosses the full arena in ~3 seconds.
const BULLET_PATTERNS = {
    icicle_fall: {
        name: 'Icicle Fall',
        color: '#5aa6ff',
        glow: '#aaddff',
        pattern(bullets, origin, time, params) {
            const count = 8;
            const speed = 0.32 + params.difficulty * 0.04;
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * TAU + time * 0.8;
                bullets.push({
                    x: origin.x, y: origin.y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    radius: 8, color: '#5aa6ff', glow: '#aaddff',
                    life: 9, type: 'ice',
                });
            }
        },
        fireRate: 0.9,
    },
    sparkle_shot: {
        name: 'Sparkle Shot',
        color: '#ff9ec4',
        glow: '#ffccee',
        pattern(bullets, origin, time, params, playerPos) {
            const angle = Math.atan2(playerPos.y - origin.y, playerPos.x - origin.x);
            const speed = 0.40 + params.difficulty * 0.03;
            const spread = 0.3;
            for (let i = -1; i <= 1; i++) {
                const a = angle + i * spread;
                bullets.push({
                    x: origin.x, y: origin.y,
                    vx: Math.cos(a) * speed,
                    vy: Math.sin(a) * speed,
                    radius: 7, color: '#ff9ec4', glow: '#ffccee',
                    life: 9, type: 'star',
                });
            }
        },
        fireRate: 1.1,
    },
    rohankyaku: {
        name: 'Rohankyaku',
        color: '#9b7ede',
        glow: '#ccbbff',
        pattern(bullets, origin, time, params) {
            const count = 4;
            const speed = 0.36 + params.difficulty * 0.05;
            const baseAngle = time * 2.5;
            for (let i = 0; i < count; i++) {
                const angle = baseAngle + (i / count) * TAU;
                bullets.push({
                    x: origin.x, y: origin.y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    radius: 9, color: '#9b7ede', glow: '#ccbbff',
                    life: 9, type: 'blade',
                });
            }
        },
        fireRate: 0.7,
    },
};

// ---- Enemy bullet hell configs ----
export const BULLET_HELL_ENEMIES = {
    cirno: {
        id: 'cirno',
        name: 'Cirno',
        color: '#5aa6ff',
        hp: 90,
        maxHp: 90,
        xp: 18,
        fragments: { water: 1 },
        phaseDuration: 14,
        patterns: ['icicle_fall'],
        difficulty: 1,
        bulletsPerWave: 3,
        waveInterval: 1.2,
    },
    fairy: {
        id: 'fairy',
        name: 'Fairy',
        color: '#ff9ec4',
        hp: 45,
        maxHp: 45,
        xp: 10,
        fragments: { nature: 1 },
        phaseDuration: 12,
        patterns: ['sparkle_shot'],
        difficulty: 1,
        bulletsPerWave: 3,
        waveInterval: 1.0,
    },
    youmu: {
        id: 'youmu',
        name: 'Youmu',
        color: '#9b7ede',
        hp: 110,
        maxHp: 110,
        xp: 30,
        fragments: { spirit: 2 },
        phaseDuration: 18,
        patterns: ['rohankyaku'],
        difficulty: 2,
        bulletsPerWave: 4,
        waveInterval: 0.9,
    },
};

// ---- Bullet Hell State ----
export function createBulletHell(enemyId, options = {}) {
    const template = BULLET_HELL_ENEMIES[enemyId];
    if (!template) throw new Error('Unknown bullet hell enemy: ' + enemyId);

    return {
        enemy: { ...template },
        player: {
            x: 0.5,
            y: 0.8,
            radius: 0.018,     // hitbox radius (normalized)
            speed: 0.55,       // normalized units/sec
            invulnerable: 0,
            hp: playerState.hp,
            maxHp: playerState.maxHp,
        },
        arena: { x: 0, y: 0, w: 1, h: 1 },
        bullets: [],
        time: 0,
        phaseTime: 0,
        phaseDuration: template.phaseDuration,
        waveTimer: 0,          // fires immediately on first frame
        difficulty: template.difficulty,
        patternIndex: 0,
        finished: false,
        result: null,
        playerHitFlash: 0,
        enemyHitFlash: 0,
        bulletDamage: 6,
        grazeCount: 0,
        grazeRadius: 0.045,
        onPlayerDamage: null,
        onFinish: null,
        ...options,
    };
}

export function updateBulletHell(state, dt, input) {
    if (state.finished) return;

    state.time += dt;
    state.phaseTime += dt;
    state.player.invulnerable = Math.max(0, state.player.invulnerable - dt);
    state.playerHitFlash = Math.max(0, state.playerHitFlash - dt * 4);
    state.enemyHitFlash = Math.max(0, state.enemyHitFlash - dt * 4);

    // --- Player movement ---
    let dx = 0, dy = 0;
    if (input.isHeld('ArrowLeft')  || input.isHeld('a')) dx -= 1;
    if (input.isHeld('ArrowRight') || input.isHeld('d')) dx += 1;
    if (input.isHeld('ArrowUp')    || input.isHeld('w')) dy -= 1;
    if (input.isHeld('ArrowDown')  || input.isHeld('s')) dy += 1;

    if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len; dy /= len;
        state.player.x += dx * state.player.speed * dt;
        state.player.y += dy * state.player.speed * dt;
        const r = state.player.radius;
        state.player.x = Math.max(r, Math.min(1 - r, state.player.x));
        state.player.y = Math.max(r, Math.min(1 - r, state.player.y));
    }

    // --- Spawn waves ---
    state.waveTimer -= dt;
    if (state.waveTimer <= 0) {
        state.waveTimer = state.enemy.waveInterval;
        const patternKey = state.enemy.patterns[state.patternIndex % state.enemy.patterns.length];
        const pattern = BULLET_PATTERNS[patternKey];
        if (pattern) {
            const origin = { x: 0.5, y: 0.2 };
            const playerPos = { x: state.player.x, y: state.player.y };
            for (let w = 0; w < state.enemy.bulletsPerWave; w++) {
                pattern.pattern(
                    state.bullets,
                    origin,
                    state.time + w * 0.15,
                    { difficulty: state.difficulty },
                    playerPos
                );
            }
            state.patternIndex++;
        }
    }

    // --- Update bullets ---
    const bullets = state.bullets;
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;

        // Cull out-of-arena or expired
        if (b.life <= 0 || b.x < -0.15 || b.x > 1.15 || b.y < -0.15 || b.y > 1.15) {
            bullets.splice(i, 1);
            continue;
        }

        // Collision: bullet radius stored in pixels; convert to normalized
        const bulletNormR = b.radius * 0.0012; // ~8px -> 0.0096 normalized
        const dist = Math.hypot(b.x - state.player.x, b.y - state.player.y);
        const hitRadius = state.player.radius + bulletNormR;

        if (dist < hitRadius && state.player.invulnerable <= 0) {
            state.player.hp = Math.max(0, state.player.hp - state.bulletDamage);
            state.player.invulnerable = 1.2;
            state.playerHitFlash = 1;
            if (state.onPlayerDamage) state.onPlayerDamage(state.bulletDamage);
            bullets.splice(i, 1);
            if (state.player.hp <= 0) {
                finishBulletHell(state, 'lose');
                return;
            }
        } else if (dist < state.grazeRadius && !b.grazed) {
            b.grazed = true;
            state.grazeCount++;
        }
    }

    // --- Survive to win ---
    if (state.phaseTime >= state.phaseDuration) {
        finishBulletHell(state, 'win');
    }
}

function finishBulletHell(state, result) {
    if (state.finished) return;
    state.finished = true;
    state.result = result;
    if (state.onFinish) state.onFinish(result);
}

// ---- Drawing ----
export function drawBulletHell(ctx, state, W, H) {
    const padX = W * 0.08;
    const padY = H * 0.06;
    const topBarH = 70;
    const arenaX = padX;
    const arenaY = padY + topBarH;
    const arenaW = W - padX * 2;
    const arenaH = H - arenaY - padY;

    state.arena = { x: arenaX, y: arenaY, w: arenaW, h: arenaH };

    // Background
    ctx.fillStyle = '#06080f';
    ctx.fillRect(0, 0, W, H);

    // Arena background
    const grad = ctx.createRadialGradient(
        arenaX + arenaW / 2, arenaY + arenaH * 0.3, 50,
        arenaX + arenaW / 2, arenaY + arenaH * 0.5, arenaW * 0.7
    );
    grad.addColorStop(0, 'rgba(40, 25, 70, 0.9)');
    grad.addColorStop(1, 'rgba(6, 8, 15, 0.95)');
    ctx.fillStyle = grad;
    ctx.fillRect(arenaX, arenaY, arenaW, arenaH);

    // Arena border
    ctx.strokeStyle = '#9b7ede';
    ctx.lineWidth = 4;
    ctx.strokeRect(arenaX, arenaY, arenaW, arenaH);
    ctx.strokeStyle = 'rgba(155, 126, 222, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(arenaX + 10, arenaY + 10, arenaW - 20, arenaH - 20);

    // ---- Enemy (top center) ----
    const enemyScreenX = arenaX + arenaW * 0.5;
    const enemyScreenY = arenaY + arenaH * 0.18;
    const enemyR = 34;

    const pulse = 1 + Math.sin(state.time * 4) * 0.08;
    ctx.fillStyle = `rgba(155, 126, 222, ${0.15 + 0.1 * Math.sin(state.time * 3)})`;
    ctx.beginPath();
    ctx.arc(enemyScreenX, enemyScreenY, enemyR * 1.8 * pulse, 0, TAU);
    ctx.fill();

    ctx.fillStyle = state.enemyHitFlash > 0 ? '#ffffff' : state.enemy.color;
    ctx.beginPath();
    ctx.arc(enemyScreenX, enemyScreenY, enemyR, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#06080f';
    ctx.beginPath();
    ctx.arc(enemyScreenX - 12, enemyScreenY - 6, 4, 0, TAU);
    ctx.arc(enemyScreenX + 12, enemyScreenY - 6, 4, 0, TAU);
    ctx.fill();

    ctx.font = 'bold 16px "Courier New"';
    ctx.fillStyle = '#e3e9ff';
    ctx.textAlign = 'center';
    ctx.fillText(state.enemy.name, enemyScreenX, enemyScreenY - enemyR - 12);

    // ---- Bullets ----
    for (const b of state.bullets) {
        const sx = arenaX + b.x * arenaW;
        const sy = arenaY + b.y * arenaH;
        const sr = Math.max(4, b.radius * (arenaW / 900));

        // Glow
        ctx.fillStyle = b.glow || b.color;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(sx, sy, sr * 1.8, 0, TAU);
        ctx.fill();

        // Core
        ctx.globalAlpha = 1;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, TAU);
        ctx.fill();

        // Highlight
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(sx - sr * 0.3, sy - sr * 0.3, sr * 0.35, 0, TAU);
        ctx.fill();
    }

    // ---- Player ----
    const px = arenaX + state.player.x * arenaW;
    const py = arenaY + state.player.y * arenaH;
    const pr = state.player.radius * arenaW * 2.2;
    const hitboxR = state.player.radius * arenaW;

    if (state.player.invulnerable > 0) {
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(state.time * 20);
    }
    ctx.fillStyle = state.playerHitFlash > 0 ? '#ffffff' : '#6aa6ff';
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, TAU);
    ctx.fill();

    // Hitbox indicator
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, hitboxR * 0.5, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(px, py, hitboxR * 0.2, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;

    // ---- Top bar ----
    drawTopBar(ctx, state, W, topBarH);

    // ---- Phase progress bar ----
    const phaseRatio = Math.min(1, state.phaseTime / state.phaseDuration);
    const barW = arenaW * 0.5, barH = 10;
    const barX = arenaX + (arenaW - barW) / 2;
    const barY = arenaY - 14;
    ctx.fillStyle = '#1a1f33';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = phaseRatio > 0.75 ? '#6aff8a' : phaseRatio > 0.4 ? '#ffdd44' : '#e86a6a';
    ctx.fillRect(barX, barY, barW * phaseRatio, barH);
    ctx.strokeStyle = '#e3e9ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barW, barH);
    ctx.font = 'bold 11px "Courier New"';
    ctx.fillStyle = '#e3e9ff';
    ctx.textAlign = 'center';
    ctx.fillText('SURVIVE', barX + barW / 2, barY - 4);

    // Debug: bullet count + graze
    ctx.font = 'bold 12px "Courier New"';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffdd44';
    ctx.fillText(`bullets: ${state.bullets.length}`, arenaX + 10, arenaY + arenaH - 10);

    if (state.grazeCount > 0) {
        ctx.font = 'bold 13px "Courier New"';
        ctx.fillStyle = '#ffdd44';
        ctx.textAlign = 'right';
        ctx.fillText(`GRAZE ×${state.grazeCount}`, arenaX + arenaW - 12, arenaY + arenaH - 10);
    }
}

function drawTopBar(ctx, state, W, barH) {
    const hpRatio = Math.max(0, state.player.hp / state.player.maxHp);
    const barW = 260, barH2 = 18;
    const x = 24, y = 18;

    ctx.fillStyle = 'rgba(11, 14, 20, 0.9)';
    ctx.fillRect(x - 8, y - 8, barW + 16, barH2 + 30);
    ctx.strokeStyle = '#9b7ede';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 8, y - 8, barW + 16, barH2 + 30);

    ctx.fillStyle = '#1a1f33';
    ctx.fillRect(x, y, barW, barH2);
    ctx.fillStyle = hpRatio < 0.3 ? '#e86a6a' : hpRatio < 0.6 ? '#ffdd44' : '#6aff8a';
    ctx.fillRect(x, y, barW * hpRatio, barH2);
    ctx.strokeStyle = '#e3e9ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, barW, barH2);

    ctx.font = 'bold 14px "Courier New"';
    ctx.fillStyle = '#e3e9ff';
    ctx.textAlign = 'center';
    ctx.fillText(`HP ${state.player.hp} / ${state.player.maxHp}`, x + barW / 2, y + barH2 + 18);

    ctx.font = 'bold 12px "Courier New"';
    ctx.fillStyle = 'rgba(227, 233, 255, 0.6)';
    ctx.textAlign = 'right';
    ctx.fillText('WASD / Arrows to move · Survive the danmaku!', W - 24, 30);
    ctx.fillText('Your hitbox is the small circle at your center', W - 24, 48);
}