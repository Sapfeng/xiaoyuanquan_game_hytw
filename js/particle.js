// 粒子（爆炸、血迹、枪口火焰、尘土）
class Particle {
  constructor(x, y, opts = {}) {
    this.x = x;
    this.y = y;
    const angle = opts.angle ?? Utils.rand(0, Math.PI * 2);
    const speed = opts.speed ?? Utils.rand(40, 160);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = opts.life ?? Utils.rand(0.25, 0.6);
    this.maxLife = this.life;
    this.size = opts.size ?? Utils.rand(2, 4);
    this.color = opts.color ?? '#ffd27a';
    this.gravity = opts.gravity ?? 0;
    this.drag = opts.drag ?? 3;
    this.glow = opts.glow ?? false;
    this.dead = false;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) { this.dead = true; return; }
    this.vy += this.gravity * dt;
    const dragF = Math.max(0, 1 - this.drag * dt);
    this.vx *= dragF;
    this.vy *= dragF;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  draw(ctx) {
    const a = Math.max(0, this.life / this.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = this.color;
    if (this.glow) { ctx.shadowColor = this.color; ctx.shadowBlur = 8; }
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * a, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

const Particles = {
  burst(arr, x, y, count, opts = {}) {
    for (let i = 0; i < count; i++) arr.push(new Particle(x, y, opts));
  },
  blood(arr, x, y, color = '#a83232') {
    for (let i = 0; i < 8; i++) {
      arr.push(new Particle(x, y, {
        color, speed: Utils.rand(60, 200), life: Utils.rand(0.3, 0.7),
        size: Utils.rand(2, 5), drag: 4
      }));
    }
  },
  muzzle(arr, x, y, angle, color = '#ffd27a') {
    for (let i = 0; i < 4; i++) {
      arr.push(new Particle(x, y, {
        angle: angle + Utils.rand(-0.3, 0.3), color,
        speed: Utils.rand(120, 260), life: Utils.rand(0.08, 0.18),
        size: Utils.rand(2, 4), drag: 6, glow: true
      }));
    }
  },
  dust(arr, x, y) {
    for (let i = 0; i < 6; i++) {
      arr.push(new Particle(x, y, {
        color: '#8a7a52', speed: Utils.rand(20, 80), life: Utils.rand(0.3, 0.6),
        size: Utils.rand(2, 5), drag: 2
      }));
    }
  },
  explosion(arr, x, y, scale = 1) {
    this.burst(arr, x, y, Math.round(18 * scale), {
      color: '#ffb04a', speed: Utils.rand(120, 320) * scale,
      life: Utils.rand(0.3, 0.7), size: Utils.rand(3, 7) * scale, drag: 3, glow: true
    });
    this.burst(arr, x, y, Math.round(10 * scale), {
      color: '#ff5a3a', speed: Utils.rand(40, 160) * scale,
      life: Utils.rand(0.4, 0.9), size: Utils.rand(4, 9) * scale, drag: 2
    });
  }
};
