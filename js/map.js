export const TILE_SIZE = 40;

export const MAP_WIDTH = 16;
export const MAP_HEIGHT = 12;

// 0 = grass, 1 = tree/wall, 2 = path, 3 = flower
export const map = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,0,2,2,2,0,0,1],
    [1,0,3,0,0,0,0,0,0,0,2,0,2,0,3,1],
    [1,0,0,0,1,1,0,0,0,0,2,0,2,0,0,1],
    [1,0,0,0,1,1,0,0,0,0,2,2,2,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,3,0,0,0,0,0,0,0,0,0,0,0,3,1],
    [1,0,0,0,1,1,0,0,0,0,0,1,1,0,0,1],
    [1,0,0,0,1,1,0,0,2,2,0,1,1,0,0,1],
    [1,0,0,0,0,0,0,0,2,2,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

export function isSolidTile(col, row) {
    if (col < 0 || col >= MAP_WIDTH || row < 0 || row >= MAP_HEIGHT) return true;
    return map[row][col] === 1;
}

export function circleCollidesWithMap(cx, cy, radius) {
    const leftCol = Math.floor((cx - radius) / TILE_SIZE);
    const rightCol = Math.floor((cx + radius) / TILE_SIZE);
    const topRow = Math.floor((cy - radius) / TILE_SIZE);
    const bottomRow = Math.floor((cy + radius) / TILE_SIZE);

    for (let row = topRow; row <= bottomRow; row++) {
        for (let col = leftCol; col <= rightCol; col++) {
            if (isSolidTile(col, row)) {
                const tileX = col * TILE_SIZE;
                const tileY = row * TILE_SIZE;
                const closestX = Math.max(tileX, Math.min(cx, tileX + TILE_SIZE));
                const closestY = Math.max(tileY, Math.min(cy, tileY + TILE_SIZE));
                const dx = cx - closestX;
                const dy = cy - closestY;
                if (dx * dx + dy * dy < radius * radius) return true;
            }
        }
    }
    return false;
}

export function drawMap(ctx) {
    for (let row = 0; row < MAP_HEIGHT; row++) {
        for (let col = 0; col < MAP_WIDTH; col++) {
            const tile = map[row][col];
            const x = col * TILE_SIZE;
            const y = row * TILE_SIZE;

            if (tile === 0) {
                ctx.fillStyle = '#3f6b3f';
                ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                ctx.fillStyle = '#4a7a4a';
                ctx.fillRect(x + 4, y + 6, 6, 6);
                ctx.fillRect(x + 20, y + 24, 8, 8);
            } else if (tile === 1) {
                ctx.fillStyle = '#2d4a2d';
                ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                ctx.fillStyle = '#1f3a1f';
                ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
                ctx.fillStyle = '#5b8c5b';
                ctx.beginPath();
                ctx.arc(x + 20, y + 18, 10, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#3d6b3d';
                ctx.beginPath();
                ctx.arc(x + 12, y + 26, 7, 0, Math.PI * 2);
                ctx.fill();
            } else if (tile === 2) {
                ctx.fillStyle = '#8b7a5c';
                ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                ctx.fillStyle = '#a08e6b';
                ctx.fillRect(x + 8, y + 8, 6, 6);
                ctx.fillRect(x + 24, y + 20, 8, 8);
            } else if (tile === 3) {
                ctx.fillStyle = '#3f6b3f';
                ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                ctx.fillStyle = '#f5b0d0';
                ctx.beginPath();
                ctx.arc(x + 20, y + 20, 7, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#f7e05e';
                ctx.beginPath();
                ctx.arc(x + 20, y + 20, 4, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.strokeStyle = '#2b3a2b';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
        }
    }
}