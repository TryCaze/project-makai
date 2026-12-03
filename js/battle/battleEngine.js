import { playerState, resolveSkill, gainExp, resetHpFull } from '../player/playerState.js';
import { getSpellCard } from './spellcards.js';
import { getSkill } from './skills.js';
import { inventory } from './inventory.js';

const ENEMIES = {
    cirno: {
        id: 'cirno', name: 'Cirno', color: '#5aa6ff',
        hp: 90, maxHp: 90, atk: 14, xp: 18,
        fragments: { water: 1 },
        moves: [
            { name: 'Ice Sign "Icicle Fall"', weight: 3, damage: 10, effect: 'freeze', effectChance: 0.3 },
            { name: 'Frost Charge', weight: 2, damage: 5, heal: 6 },
            { name: 'Perfect Freeze', weight: 1, damage: 24, telegraph: 'Cirno is winding up a big attack!', cooldown: 3 },
        ],
    },
    fairy: {
        id: 'fairy', name: 'Fairy', color: '#ff9ec4',
        hp: 45, maxHp: 45, atk: 8, xp: 10,
        fragments: { nature: 1 },
        moves: [
            { name: 'Sparkle', weight: 3, damage: 7 },
            { name: 'Dust Kick', weight: 2, damage: 6, effect: 'poison', effectChance: 0.35 },
        ],
    },
    youmu: {
        id: 'youmu', name: 'Youmu', color: '#9b7ede',
        hp: 110, maxHp: 110, atk: 16, xp: 30,
        fragments: { spirit: 2 },
        moves: [
            { name: 'Slash of Present', weight: 3, damage: 12 },
            { name: 'Rohankyaku', weight: 2, damage: 7, hits: 2 },
            { name: 'Enlightenment', weight: 1, damage: 32, telegraph: 'Youmu is charging her blade!', cooldown: 4 },
        ],
    },
};

export function createBattle(enemyId) {
    const template = ENEMIES[enemyId];
    if (!template) throw new Error('Unknown enemy: ' + enemyId);
    const enemy = {
        ...template,
        statuses: {},
        moveCooldowns: {},
        telegraph: null,
    };
    return {
        enemy,
        turn: 'player',
        turnCount: 0,
        log: [`${enemy.name} appears!`],
        finished: false,
        result: null,
        playerStatuses: {},
        playerBuffs: {},
        cooldowns: {},
        spellCooldowns: {},
        fx: { enemyHit: 0, playerHit: 0, playerHeal: 0, message: null, messageTtl: 0, crit: false },
    };
}

function isOnCooldown(battle, id) { return (battle.cooldowns[id] || 0) > 0; }
function isSpellOnCooldown(battle, id) { return (battle.spellCooldowns[id] || 0) > 0; }

export function canUseSkill(battle, skillId, skill) {
    if (battle.turn !== 'player') return { ok: false, reason: 'Not your turn' };
    if (!skill) return { ok: false, reason: 'No skill' };
    if (isOnCooldown(battle, skillId)) return { ok: false, reason: `Cooldown ${battle.cooldowns[skillId]}` };
    if (playerState.mp < skill.mp) return { ok: false, reason: 'Not enough MP' };
    return { ok: true };
}

function rollDamage(base) {
    const variance = 0.85 + Math.random() * 0.30;
    const crit = Math.random() < 0.10;
    const mult = crit ? 1.5 : 1.0;
    return { damage: Math.round(base * variance * mult), crit };
}

function flashFx(battle, key, amount = 1) { battle.fx[key] = Math.max(battle.fx[key] || 0, amount); }
function setMessage(battle, text, ttl = 0.9) { battle.fx.message = text; battle.fx.messageTtl = ttl; }

export function playerUseSkill(battle, slotIndex) {
    if (battle.finished || battle.turn !== 'player') return;
    const skillId = playerState.deck[slotIndex];
    if (!skillId) { setMessage(battle, 'Slot is empty'); return; }
    const skill = getSkill(skillId);
    const check = canUseSkill(battle, skillId, skill);
    if (!check.ok) { setMessage(battle, check.reason); return; }

    const resolved = resolveSkill(skillId);
    playerState.mp = Math.max(0, playerState.mp - skill.mp);
    // Raw cooldown value; ticks down at end of enemy turn.
    // We add +1 here to represent "the turn you used it" not counting.
    battle.cooldowns[skillId] = skill.cooldown + 1;

    if (resolved.damage) {
        const hits = resolved.hits || 1;
        let total = 0;
        for (let i = 0; i < hits && battle.enemy.hp > 0; i++) {
            const roll = rollDamage(resolved.damage);
            let dmg = roll.damage;
            if (battle.playerBuffs.atk_up) dmg += battle.playerBuffs.atk_up * 2;
            battle.enemy.hp = Math.max(0, battle.enemy.hp - dmg);
            total += dmg;
        }
        flashFx(battle, 'enemyHit', 1);
        setMessage(battle, `${total} dmg${battle.fx.crit ? ' CRIT!' : ''}`);
    }
    if (resolved.heal) {
        const before = playerState.hp;
        playerState.hp = Math.min(playerState.maxHp, playerState.hp + resolved.heal);
        const healed = playerState.hp - before;
        if (healed > 0) { flashFx(battle, 'playerHeal', 1); setMessage(battle, `+${healed} HP`); }
    }
    if (resolved.buff === 'atk_up') {
        battle.playerBuffs.atk_up = resolved.amount;
        setMessage(battle, 'Attack up!');
    }
    if (resolved.effect && battle.enemy.hp > 0 && Math.random() < (resolved.effectChance || 1)) {
        battle.enemy.statuses[resolved.effect] = 2;
        setMessage(battle, `${battle.enemy.name} is ${resolved.effect}ed!`);
    }
    if (battle.enemy.hp <= 0) { finishBattle(battle, 'win'); return; }
    battle.turn = 'enemy';
}

export function playerUseSpellCard(battle, spellId) {
    if (battle.finished || battle.turn !== 'player') return;
    if (!playerState.spellCards.includes(spellId)) { setMessage(battle, 'Not unlocked'); return; }
    const sc = getSpellCard(spellId);
    if (isSpellOnCooldown(battle, spellId)) { setMessage(battle, 'Spell on cooldown'); return; }
    if (playerState.mp < sc.cost) { setMessage(battle, 'Not enough MP'); return; }

    playerState.mp = Math.max(0, playerState.mp - sc.cost);
    battle.spellCooldowns[spellId] = sc.cooldown + 1;

    const resolved = sc.resolve();
    setMessage(battle, `✦ ${sc.name}!`);

    if (resolved.damage) {
        const hits = resolved.hits || 1;
        let total = 0;
        for (let i = 0; i < hits && battle.enemy.hp > 0; i++) {
            const roll = rollDamage(resolved.damage);
            battle.enemy.hp = Math.max(0, battle.enemy.hp - roll.damage);
            total += roll.damage;
        }
        flashFx(battle, 'enemyHit', 2);
        setMessage(battle, `${sc.name} — ${total} dmg!`);
    }
    if (resolved.effect && battle.enemy.hp > 0 && Math.random() < (resolved.effectChance || 1)) {
        battle.enemy.statuses[resolved.effect] = 2;
    }
    if (battle.enemy.hp <= 0) { finishBattle(battle, 'win'); return; }
    battle.turn = 'enemy';
}

export function playerDefend(battle) {
    if (battle.finished || battle.turn !== 'player') return;
    battle.playerBuffs.defending = true;
    setMessage(battle, 'Bracing');
    battle.turn = 'enemy';
}

export function playerFlee(battle) {
    if (battle.finished || battle.turn !== 'player') return;
    if (Math.random() < 0.4) {
        setMessage(battle, 'Escaped!');
        battle.finished = true;
        battle.result = 'flee';
    } else {
        setMessage(battle, "Can't escape!");
        battle.turn = 'enemy';
    }
}

export function enemyTurn(battle) {
    if (battle.finished || battle.turn !== 'enemy') return;

    tickStatuses(battle, 'enemy');
    if (battle.enemy.hp <= 0) { finishBattle(battle, 'win'); return; }

    const enemy = battle.enemy;

    // Execute a telegraphed attack
    if (enemy.telegraph) {
        const move = enemy.moves.find(m => m.name === enemy.telegraph);
        enemy.telegraph = null;
        if (move) {
            executeEnemyMove(battle, enemy, move);
            if (battle.finished) return;
        }
        finishEnemyTurn(battle);
        return;
    }

    // Pick a move, respecting cooldowns
    const eligible = enemy.moves.filter(m => !(enemy.moveCooldowns[m.name] > 0));
    if (eligible.length === 0) {
        executeEnemyMove(battle, enemy, { name: 'Struggle', damage: 4 });
        finishEnemyTurn(battle);
        return;
    }

    const totalWeight = eligible.reduce((s, m) => s + (m.weight || 1), 0);
    let roll = Math.random() * totalWeight;
    let chosen = eligible[0];
    for (const m of eligible) {
        roll -= (m.weight || 1);
        if (roll <= 0) { chosen = m; break; }
    }

    if (chosen.telegraph) {
        enemy.telegraph = chosen.name;
        setMessage(battle, chosen.telegraph, 1.2);
        enemy.moveCooldowns[chosen.name] = (chosen.cooldown || 2) + 1;
        finishEnemyTurn(battle);
        return;
    }

    executeEnemyMove(battle, enemy, chosen);
    if (battle.finished) return;

    finishEnemyTurn(battle);
}

function executeEnemyMove(battle, enemy, move) {
    setMessage(battle, `${enemy.name}: ${move.name}`, 1.0);

    if (move.damage) {
        const hits = move.hits || 1;
        let total = 0;
        for (let i = 0; i < hits && playerState.hp > 0; i++) {
            const roll = rollDamage(move.damage);
            let dmg = roll.damage;
            if (battle.playerBuffs.defending) dmg = Math.floor(dmg / 2);
            playerState.hp = Math.max(0, playerState.hp - dmg);
            total += dmg;
        }
        if (battle.playerBuffs.defending) battle.playerBuffs.defending = false;
        flashFx(battle, 'playerHit', 1);
        setMessage(battle, `${total} dmg taken!`);

        if (move.effect && Math.random() < (move.effectChance || 1)) {
            battle.playerStatuses[move.effect] = 2;
        }
    }
    if (move.heal) {
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.heal);
        flashFx(battle, 'enemyHeal', 1);
    }
    if (playerState.hp <= 0) finishBattle(battle, 'lose');
}

function finishEnemyTurn(battle) {
    if (battle.finished) return;
    tickStatuses(battle, 'player');
    if (playerState.hp <= 0) { finishBattle(battle, 'lose'); return; }

    // MP regen
    playerState.mp = Math.min(playerState.maxMp, playerState.mp + 2);

    // Tick all cooldowns by 1
    for (const k of Object.keys(battle.cooldowns)) {
        battle.cooldowns[k]--;
        if (battle.cooldowns[k] <= 0) delete battle.cooldowns[k];
    }
    for (const k of Object.keys(battle.spellCooldowns)) {
        battle.spellCooldowns[k]--;
        if (battle.spellCooldowns[k] <= 0) delete battle.spellCooldowns[k];
    }
    for (const k of Object.keys(battle.enemy.moveCooldowns)) {
        battle.enemy.moveCooldowns[k]--;
        if (battle.enemy.moveCooldowns[k] <= 0) delete battle.enemy.moveCooldowns[k];
    }

    battle.turnCount++;
    battle.turn = 'player';
}

function tickStatuses(battle, who) {
    const target = who === 'player' ? battle.playerStatuses : battle.enemy.statuses;
    const hpRef = who === 'player' ? playerState : battle.enemy;
    for (const key of Object.keys(target)) {
        if (key === 'poison' || key === 'burn') {
            hpRef.hp = Math.max(0, hpRef.hp - 3);
        }
        target[key]--;
        if (target[key] <= 0) delete target[key];
    }
}

function finishBattle(battle, result) {
    if (battle.finished) return;
    battle.finished = true;
    battle.result = result;

    if (result === 'win') {
        gainExp(battle.enemy.xp);
        for (const [type, amt] of Object.entries(battle.enemy.fragments || {})) {
            inventory.addFragment(type, amt);
        }
        // Small heal on win
        playerState.hp = Math.min(playerState.maxHp, playerState.hp + Math.floor(playerState.maxHp * 0.25));
        import('../player/playerState.js').then(m => m.checkSpellCardUnlocks());
    } else if (result === 'lose') {
        // FULL HP RESET on death
        resetHpFull();
        playerState.mp = playerState.maxMp;
    }
}