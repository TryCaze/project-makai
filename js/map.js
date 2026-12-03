// js/map.js
export const TILE_SIZE = 40;
const SOLID_TILES = new Set([1, 5, 8]);

export function isSolidTile(tiles, col, row) {
    if (row < 0 || row >= tiles.length) return true;
    if (col < 0 || col >= tiles[row].length) return true;
    return SOLID_TILES.has(tiles[row][col]);
}

export function circleCollidesWithMap(tiles, cx, cy, radius) {
    const leftCol = Math.floor((cx - radius) / TILE_SIZE);
    const rightCol = Math.floor((cx + radius) / TILE_SIZE);
    const topRow = Math.floor((cy - radius) / TILE_SIZE);
    const bottomRow = Math.floor((cy + radius) / TILE_SIZE);

    for (let row = topRow; row <= bottomRow; row++) {
        for (let col = leftCol; col <= rightCol; col++) {
            if (isSolidTile(tiles, col, row)) {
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

export function doorAt(tiles, cx, cy, doors) {
    const col = Math.floor(cx / TILE_SIZE);
    const row = Math.floor(cy / TILE_SIZE);
    if (isSolidTile(tiles, col, row)) return null;
    if (tiles[row]?.[col] !== 4) return null;
    return doors.find(d => d.col === col && d.row === row) || null;
}

export function drawMap(ctx, tiles, consumedItems = null, worldId = null) {
    for (let row = 0; row < tiles.length; row++) {
        for (let col = 0; col < tiles[row].length; col++) {
            const tile = tiles[row][col];
            const x = col * TILE_SIZE;
            const y = row * TILE_SIZE;

            // Skip consumed pickups
            if (tile === 9 && consumedItems && worldId) {
                const key = `${worldId}:${col},${row}`;
                if (consumedItems.has(key)) {
                    // Draw as floor (grass/path underneath)
                    drawTile(ctx, 0, x, y);
                    ctx.strokeStyle = '#2b3a2b'; ctx.lineWidth = 1;
                    ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
                    continue;
                }
            }

            drawTile(ctx, tile, x, y);
            ctx.strokeStyle = '#2b3a2b';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
        }
    }
}

function drawTile(ctx, tile, x, y) {
    const S = TILE_SIZE;
    if (tile === 0) {
        ctx.fillStyle = '#3f6b3f'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = '#4a7a4a';
        ctx.fillRect(x + 4, y + 6, 6, 6);
        ctx.fillRect(x + 20, y + 24, 8, 8);
    } else if (tile === 1) {
        ctx.fillStyle = '#2d4a2d'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = '#1f3a1f'; ctx.fillRect(x + 4, y + 4, S - 8, S - 8);
        ctx.fillStyle = '#5b8c5b';
        ctx.beginPath(); ctx.arc(x + 20, y + 18, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3d6b3d';
        ctx.beginPath(); ctx.arc(x + 12, y + 26, 7, 0, Math.PI * 2); ctx.fill();
    } else if (tile === 2) {
        ctx.fillStyle = '#8b7a5c'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = '#a08e6b';
        ctx.fillRect(x + 8, y + 8, 6, 6);
        ctx.fillRect(x + 24, y + 20, 8, 8);
    } else if (tile === 3) {
        ctx.fillStyle = '#3f6b3f'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = '#f5b0d0';
        ctx.beginPath(); ctx.arc(x + 20, y + 20, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f7e05e';
        ctx.beginPath(); ctx.arc(x + 20, y + 20, 4, 0, Math.PI * 2); ctx.fill();
    } else if (tile === 4) {
        ctx.fillStyle = '#8b7a5c'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x + 8, y + 6, S - 16, S - 6);
        ctx.fillStyle = '#d4a040';
        ctx.beginPath(); ctx.arc(x + S - 14, y + S / 2, 3, 0, Math.PI * 2); ctx.fill();
    } else if (tile === 5) {
        ctx.fillStyle = '#4a2f1f'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = '#6a4a2f'; ctx.fillRect(x + 4, y + 4, S - 8, S - 8);
        ctx.strokeStyle = '#2a1f0f'; ctx.lineWidth = 2;
        ctx.strokeRect(x + 4, y + 4, S - 8, S - 8);
    } else if (tile === 6) {
        ctx.fillStyle = '#c0a070'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = '#d0b080'; ctx.fillRect(x + 6, y + 6, S - 12, S - 12);
    } else if (tile === 7) {
        ctx.fillStyle = '#c0a070'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = '#9b7ede'; ctx.fillRect(x + 4, y + 4, S - 8, S - 8);
        ctx.strokeStyle = '#e3e9ff'; ctx.lineWidth = 2;
        ctx.strokeRect(x + 8, y + 8, S - 16, S - 16);
    } else if (tile === 8) {
        ctx.fillStyle = '#c0a070'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = '#6a4a2f'; ctx.fillRect(x + 4, y + 4, S - 8, S - 8);
        ctx.fillStyle = '#8a6a4f'; ctx.fillRect(x + 10, y + 10, S - 20, S - 20);
    } else if (tile === 9) {
        // Healing potion
        ctx.fillStyle = '#3f6b3f'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = '#6aff8a';
        ctx.beginPath(); ctx.arc(x + 20, y + 22, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(x + 20, y + 22, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c0a070';
        ctx.fillRect(x + 16, y + 6, 8, 8);
    }
}