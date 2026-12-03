// js/player.js
import { TILE_SIZE, circleCollidesWithMap } from './map.js';

export const player = {
    x: 2 * TILE_SIZE,
    y: 2 * TILE_SIZE,
    radius: 14,
    speed: 2.8,
    color: '#6aa6ff',
    direction: 'down',
};

export function updatePlayer(Input, tiles) {
    let dx = 0, dy = 0;
    if (Input.isHeld('ArrowUp'))    dy -= 1;
    if (Input.isHeld('ArrowDown'))  dy += 1;
    if (Input.isHeld('ArrowLeft'))  dx -= 1;
    if (Input.isHeld('ArrowRight')) dx += 1;

    if (dx === 0 && dy === 0) return;

    const len = Math.hypot(dx, dy);
    dx = (dx / len) * player.speed;
    dy = (dy / len) * player.speed;

    if (Math.abs(dx) > Math.abs(dy)) player.direction = dx > 0 ? 'right' : 'left';
    else if (dy !== 0)               player.direction = dy > 0 ? 'down' : 'up';

    const nx = player.x + dx;
    if (!circleCollidesWithMap(tiles, nx, player.y, player.radius)) player.x = nx;

    const ny = player.y + dy;
    if (!circleCollidesWithMap(tiles, player.x, ny, player.radius)) player.y = ny;
}

export function drawPlayer(ctx) {
    ctx.fillStyle = '#1e2a1e';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 14, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2a3a7a';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y - 10, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(player.x - 5, player.y - 4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(player.x + 5, player.y - 4, 3, 0, Math.PI * 2); ctx.fill();

    const lookOffset = player.direction === 'left' ? -1 : 1;
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(player.x - 5 + lookOffset, player.y - 5, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(player.x + 5 + lookOffset, player.y - 5, 1.5, 0, Math.PI * 2); ctx.fill();
}