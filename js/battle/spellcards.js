const SPELLCARDS = {
    master_spark: {
        id: 'master_spark',
        name: 'Master Spark',
        description: "Marisa's signature beam. Massive damage.",
        element: 'fire',
        cost: 12,
        cooldown: 4,
        resolve: () => ({
            damage: 45,
            hits: 1,
            effect: 'burn',
            effectChance: 1.0,
        }),
    },
    fantasy_seal: {
        id: 'fantasy_seal',
        name: 'Fantasy Seal',
        description: "Reimu's homing orbs. Always hits.",
        element: 'spirit',
        cost: 12,
        cooldown: 4,
        resolve: () => ({
            damage: 18,
            hits: 4,
            effect: 'stun',
            effectChance: 0.4,
        }),
    },
};

export function getSpellCard(id) {
    return SPELLCARDS[id] || null;
}

export function listSpellCards() {
    return Object.values(SPELLCARDS);
}