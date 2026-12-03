export const FRAGMENT_DEFS = {
    fire:   { id: 'fire',   name: 'Fire Fragment',   color: '#e86a6a', description: 'A warm shard of flame. Master Spark needs 3.' },
    water:  { id: 'water',  name: 'Water Fragment',  color: '#5aa6ff', description: 'Cool and clear. Fantasy Seal needs 1.' },
    nature: { id: 'nature', name: 'Nature Fragment', color: '#4a9d5c', description: 'Faintly smells of moss. Fantasy Seal needs 3.' },
    spirit: { id: 'spirit', name: 'Spirit Fragment', color: '#9b7ede', description: 'It hums when you hold it. Master Spark needs 1.' },
};

export const CONSUMABLE_DEFS = {
    potion_small: { id: 'potion_small', name: 'Small Potion', color: '#6aff8a', description: 'Restores 20 HP.', heal: 20 },
    potion_big:   { id: 'potion_big',   name: 'Big Potion',   color: '#6affb8', description: 'Restores 50 HP.', heal: 50 },
};

export const inventory = {
    fragments: { fire: 0, water: 0, nature: 0, spirit: 0 },
    consumables: { potion_small: 0, potion_big: 0 },

    addFragment(type, amount = 1) {
        if (!(type in this.fragments)) return;
        this.fragments[type] += amount;
    },

    addConsumable(id, amount = 1) {
        if (!(id in this.consumables)) this.consumables[id] = 0;
        this.consumables[id] += amount;
    },

    useConsumable(id) {
        if ((this.consumables[id] || 0) <= 0) return false;
        this.consumables[id]--;
        return true;
    },

    listFragments() {
        return Object.entries(this.fragments)
            .filter(([, count]) => count > 0)
            .map(([id, count]) => ({ ...FRAGMENT_DEFS[id], count }));
    },

    listAllFragments() {
        return Object.entries(FRAGMENT_DEFS).map(([id, def]) => ({
            ...def,
            count: this.fragments[id] || 0,
        }));
    },

    listConsumables() {
        return Object.entries(CONSUMABLE_DEFS).map(([id, def]) => ({
            ...def,
            count: this.consumables[id] || 0,
        }));
    },
};