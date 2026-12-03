import { getSkill } from '../battle/skills.js';
import { getSpellCard } from '../battle/spellcards.js';
import { inventory, CONSUMABLE_DEFS } from '../battle/inventory.js';

export const playerState = {
    name: 'You',
    level: 1,
    exp: 0,
    hp: 60,
    maxHp: 60,
    mp: 30,
    maxMp: 30,
    deck: ['ofuda', null, null],
    spellCards: [],
    upgraded: {},

    // World pickups consumed so far: 'worldId:col,row'
    consumedItems: new Set(),

    // Timers
    regenTimer: 0,
    regenCapFraction: 0.5,   // regen up to 50% of max HP passively
};

export function gainFragment(type, amount = 1) {
    inventory.addFragment(type, amount);
    checkSpellCardUnlocks();
}

export function checkSpellCardUnlocks() {
    const f = inventory.fragments;
    if (!playerState.spellCards.includes('master_spark') && f.fire >= 3 && f.spirit >= 1) {
        playerState.spellCards.push('master_spark');
    }
    if (!playerState.spellCards.includes('fantasy_seal') && f.nature >= 3 && f.water >= 1) {
        playerState.spellCards.push('fantasy_seal');
    }
}

export function skillLevel(skillId) { return playerState.upgraded[skillId] || 1; }
export function upgradeSkill(skillId) {
    const cur = skillLevel(skillId);
    if (cur >= 3) return false;
    playerState.upgraded[skillId] = cur + 1;
    return true;
}
export function resolveSkill(skillId) {
    const s = getSkill(skillId);
    return s ? s.scale(skillLevel(skillId)) : null;
}
export function resolveSpellCard(id) {
    const sc = getSpellCard(id);
    return sc ? sc.resolve() : null;
}

export function gainExp(amount) {
    playerState.exp += amount;
    const needed = playerState.level * 20;
    if (playerState.exp >= needed) {
        playerState.exp -= needed;
        playerState.level++;
        playerState.maxHp += 10;
        playerState.maxMp += 5;
        playerState.hp = playerState.maxHp;
        playerState.mp = playerState.maxMp;
    }
}

// --- HP helpers ---

export function heal(amount) {
    const before = playerState.hp;
    playerState.hp = Math.min(playerState.maxHp, playerState.hp + amount);
    return playerState.hp - before;
}

export function resetHpFull() {
    playerState.hp = playerState.maxHp;
}

// Passive regen: only kicks in when below 50% of max HP.
// Called every frame from overworld with dt.
export function regenTick(dt) {
    const cap = Math.floor(playerState.maxHp * playerState.regenCapFraction);
    if (playerState.hp >= cap || playerState.hp <= 0) {
        playerState.regenTimer = 0;
        return;
    }
    playerState.regenTimer += dt;
    if (playerState.regenTimer >= 2.0) {
        playerState.regenTimer -= 2.0;
        playerState.hp = Math.min(cap, playerState.hp + 1);
    }
}

// --- Consumables ---

export function pickupConsumable(id) {
    inventory.addConsumable(id, 1);
}

export function useConsumableById(id) {
    const def = CONSUMABLE_DEFS[id];
    if (!def) return false;
    if (!inventory.useConsumable(id)) return false;
    if (def.heal) heal(def.heal);
    return true;
}

// --- Spell card display ---

export function listOwnedSpellCards() {
    return playerState.spellCards.map(id => {
        const def = getSpellCard(id);
        return def ? {
            id: def.id, name: def.name, description: def.description,
            element: def.element, cost: def.cost, cooldown: def.cooldown,
        } : { id, name: id, description: '(missing)', element: 'none', cost: 0, cooldown: 0 };
    });
}
export function listLockedSpellCards() {
    return ['master_spark', 'fantasy_seal']
        .filter(id => !playerState.spellCards.includes(id))
        .map(id => {
            const def = getSpellCard(id);
            return {
                id,
                name: def?.name || id,
                description: def?.description || '',
                hint: id === 'master_spark' ? '3× Fire + 1× Spirit' : '3× Nature + 1× Water',
            };
        });
}