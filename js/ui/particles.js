// Simple particle system for battle FX.
// Usage:
//   const fx = new ParticleSystem();
//   fx.burst(x, y, { count: 20, color: '#e86a6a', speed: 200 });
//   fx.update(dt);
//   fx.draw(ctx);

export class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    burst(x, y, opts = {}) {
        const {
            count = 15,
            color = '#9b7ede',
            speed = 180,
            life = 0.6,
            size = 4,
            gravity = 0,
        } = opts;

        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = speed * (0.4 + Math.random() * 0.8);
            this.particles.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                life,
                maxLife: life,
                color,
                size: size * (0.6 + Math.random() * 0.8),
                gravity,
            });
        }
    }

    ring(x, y, opts = {}) {
        const { count = 24, color = '#9b7ede', speed = 240, life = 0.5, size = 3 } = opts;
        for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2;
            this.particles.push({
                x, y,
                vx: Math.cos(a) * speed,
                vy: Math.sin(a) * speed,
                life, maxLife: life,
                color, size, gravity: 0,
            });
        }
    }

    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += p.gravity * dt;
            p.life -= dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
    }

    draw(ctx) {
        for (const p of this.particles) {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
}