// 子弹
class Bullet {
  constructor(x, y, angle, opts = {}) {
    this.x = x;
    this.y = y;
    const speed = opts.speed ?? 520;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.radius = opts.radius ?? 4;
    this.damage = opts.damage ?? 25;
    this.life = opts.life ?? 1.1;
    this.owner = opts.owner ?? 'player';
    this.color = opts.color ?? (this.owner === 'player' ? '#ffe08a' : '#c08aff');
    this.pierce = opts.pierce ?? 0;   // 可穿透的额外敌人数
    this.hitSet = new Set();          // 已命中的敌人，避免重复计算
    this.dead = false;
    this.trail = [];
  }

  update(dt, world) {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 5) this.trail.shift();

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;

    if (this.x < -20 || this.x > world.w + 20 ||
        this.y < -20 || this.y > world.h + 20 ||
        this.life <= 0) {
      this.dead = true;
    }
  }

  draw(ctx) {
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      const a = (i / this.trail.length) * 0.45;
      ctx.globalAlpha = a;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(t.x, t.y, this.radius * (i / this.trail.length), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 10;
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}
