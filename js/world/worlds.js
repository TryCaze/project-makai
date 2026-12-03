// Tile legend:
//   0 grass, 1 tree/wall, 2 path, 3 flower
//   4 door (walkable, warps)
//   5 building wall (solid)
//   6 floor, 7 rug, 8 table (solid)
//   9 item pickup (healing potion)

export const TILE = 40;

export const WORLDS = {
    overworld: {
        id: 'overworld',
        name: 'Gensokyo Overworld',
        tiles: [
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
            [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
            [1,0,3,0,0,0,2,2,2,2,0,0,0,3,0,0,0,0,0,3,0,0,0,1],
            [1,0,0,0,0,0,2,4,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
            [1,0,0,0,1,1,2,2,2,2,0,0,0,0,0,1,1,1,0,0,0,0,0,1],
            [1,0,0,0,1,1,0,0,0,0,0,0,0,0,0,1,5,1,0,0,0,0,0,1],
            [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,4,1,0,0,0,0,0,1],
            [1,0,3,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,3,0,1],
            [1,0,0,0,1,1,0,0,0,0,2,2,2,2,0,0,0,0,0,0,0,0,0,1],
            [1,0,0,0,1,1,0,0,0,0,2,0,0,2,0,0,0,0,0,0,0,0,0,1],
            [1,0,0,0,0,0,0,0,0,0,2,0,0,2,0,0,0,1,1,1,1,0,0,1],
            [1,0,0,0,0,0,0,0,0,0,2,2,2,2,0,0,0,1,5,5,1,0,0,1],
            [1,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,4,5,1,0,0,1],
            [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,1],
            [1,0,0,0,0,0,3,0,0,0,0,0,0,3,0,9,0,0,0,0,0,0,0,1],
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        ],
        spawn: { x: 3 * TILE, y: 3 * TILE },
        doors: [
            { col: 7, row: 3,  toWorld: 'shrine',      toSpawn: { x: 4 * TILE, y: 4 * TILE } },
            { col: 16, row: 6, toWorld: 'marisaHouse', toSpawn: { x: 4 * TILE, y: 5 * TILE } },
            { col: 18, row: 12, toWorld: 'forestCabin', toSpawn: { x: 4 * TILE, y: 5 * TILE } },
        ],
        npcs: [
            { npcId: 'reimu',   x: 10 * TILE, y: 7 * TILE },
            { npcId: 'marisa',  x: 19 * TILE, y: 9 * TILE },
            { npcId: 'cirno',   x: 13 * TILE, y: 12 * TILE },
            { npcId: 'aya',     x: 5 * TILE,  y: 12 * TILE },
        ],
    },

    shrine: {
        id: 'shrine',
        name: "Reimu's Shrine",
        tiles: [
            [5,5,5,5,5,5,5,5,5,5],
            [5,6,6,6,6,6,6,6,6,5],
            [5,6,7,7,6,6,7,7,6,5],
            [5,6,7,7,6,6,7,7,6,5],
            [5,6,6,6,6,6,6,6,6,5],
            [5,6,6,8,8,6,6,6,6,5],
            [5,6,6,8,8,6,6,6,6,5],
            [5,6,6,6,6,6,6,6,6,5],
            [5,6,6,6,6,6,4,6,6,5],
            [5,5,5,5,5,5,5,5,5,5],
        ],
        spawn: { x: 4 * TILE, y: 4 * TILE },   // ← floor tile now
        doors: [
            { col: 6, row: 8, toWorld: 'overworld', toSpawn: { x: 7 * TILE, y: 4 * TILE } },
        ],
        npcs: [
            { npcId: 'reimu', x: 6 * TILE, y: 2 * TILE },
        ],
    },

    marisaHouse: {
        id: 'marisaHouse',
        name: "Marisa's House",
        tiles: [
            [5,5,5,5,5,5,5,5,5,5],
            [5,6,6,6,6,6,6,6,6,5],
            [5,6,8,8,6,6,7,7,6,5],
            [5,6,8,8,6,6,7,7,6,5],
            [5,6,6,6,6,6,6,6,6,5],
            [5,6,6,6,6,6,6,6,6,5],
            [5,6,6,6,6,6,6,6,6,5],
            [5,6,6,6,6,6,6,6,6,5],
            [5,6,6,6,6,6,4,6,6,5],
            [5,5,5,5,5,5,5,5,5,5],
        ],
        spawn: { x: 4 * TILE, y: 5 * TILE },
        doors: [
            { col: 6, row: 8, toWorld: 'overworld', toSpawn: { x: 16 * TILE, y: 7 * TILE } },
        ],
        npcs: [
            { npcId: 'marisa', x: 5 * TILE, y: 2 * TILE },
        ],
    },

    forestCabin: {
        id: 'forestCabin',
        name: 'Forest Cabin',
        tiles: [
            [5,5,5,5,5,5,5,5,5,5],
            [5,6,6,6,6,6,6,6,6,5],
            [5,6,6,6,7,7,6,6,6,5],
            [5,6,6,6,7,7,6,6,6,5],
            [5,6,6,6,6,6,6,6,6,5],
            [5,6,8,8,6,6,8,8,6,5],
            [5,6,8,8,6,6,8,8,6,5],
            [5,6,6,6,6,6,6,6,6,5],
            [5,6,6,6,6,6,4,6,6,5],
            [5,5,5,5,5,5,5,5,5,5],
        ],
        spawn: { x: 4 * TILE, y: 5 * TILE },
        doors: [
            { col: 6, row: 8, toWorld: 'overworld', toSpawn: { x: 18 * TILE, y: 13 * TILE } },
        ],
        npcs: [
            { npcId: 'aya', x: 7 * TILE, y: 4 * TILE },
        ],
    },
};

export const SOLID = new Set([1, 5, 8]);
export const DOOR  = 4;
export const ITEM  = 9;