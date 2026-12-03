const SKILLS = {
    ofuda: {
        id: 'ofuda',
        name: 'Ofuda',
        description: 'A paper talisman. Basic damage.',
        type: 'attack',
        element: 'spirit',
        mp: 0,
        cooldown: 0,
        scale: (lvl) => ({ damage: 6 + lvl * 3, hits: 1 }),
    },
    yin_yang_orb: {
        id: 'yin_yang_orb',
        name: 'Yin-Yang Orb',
        description: 'A spinning orb of spiritual energy.',
        type: 'attack',
        element: 'spirit',
        mp: 4,
        cooldown: 2,
        scale: (lvl) => ({ damage: 12 + lvl * 6, hits: 1 }),
    },
    magic_missile: {
        id: 'magic_missile',
        name: 'Magic Missile',
        description: 'Marisa-style beams. Multiple hits.',
        type: 'attack',
        element: 'fire',
        mp: 6,
        cooldown: 3,
        scale: (lvl) => ({ damage: 5 + lvl * 2, hits: 2 + lvl }),
    },
    ice_shard: {
        id: 'ice_shard',
        name: 'Ice Shard',
        description: 'Chance to freeze the enemy.',
        type: 'attack',
        element: 'water',
        mp: 5,
        cooldown: 2,
        scale: (lvl) => ({ damage: 10 + lvl * 5, hits: 1, effect: 'freeze', effectChance: 0.25 + lvl * 0.05 }),
    },
    prayer: {
        id: 'prayer',
        name: 'Prayer',
        description: 'Restore HP.',
        type: 'heal',
        element: 'spirit',
        mp: 4,
        cooldown: 2,
        scale: (lvl) => ({ heal: 12 + lvl * 8 }),
    },
    focus: {
        id: 'focus',
        name: 'Focus',
        description: 'Next attack is stronger. No damage.',
        type: 'buff',
        element: 'none',
        mp: 3,
        cooldown: 1,
        scale: (lvl) => ({ buff: 'atk_up', amount: 2 + lvl }),
    },
    talisman_rain: {
        id: 'talisman_rain',
        name: 'Talisman Rain',
        description: 'Many small hits. Cheap.',
        type: 'attack',
        element: 'spirit',
        mp: 6,
        cooldown: 3,
        scale: (lvl) => ({ damage: 3 + lvl, hits: 4 + lvl }),
    },
};

export function getSkill(id) {
    return SKILLS[id] || null;
}

export function listSkills() {
    return Object.values(SKILLS);
}