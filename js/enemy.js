// 敌人配置
const ENEMY_TYPES = {
  grunt:   { radius: 14, hp: 55,  speed: 55,  damage: 12, score: 10, color: '#7ab05a', ranged: false },
  runner:  { radius: 11, hp: 30,  speed: 138, damage: 8,  score: 15, color: '#e08a3a', ranged: false },
  shooter: { radius: 13, hp: 44,  speed: 50,  damage: 0,  score: 25, color: '#a06ad6', ranged: true,  fireRate: 1.7, bulletDamage: 14, preferDist: 270 },
  brute:   { radius: 23, hp: 210, speed: 44,  damage: 24, score: 60, color: '#c04040', ranged: false }
};

class Enemy {
  constructor(x, y, type, wave) {
    const def = ENEMY_TYPES[type];
    this.type = type;
    this.def = def;
    this.x = x;
    this.y = y;
    this.radius = def.radius;
    // 随波次成长
    const hpScale = 1 + wave * 0.09;
    const dmgScale = 1 + wave * 0.04;
    this.maxHp = Math.round(def.hp * hpScale);
    this.hp = this.maxHp;
    this.speed = def.speed;
    this.damage = def.damage * dmgScale;
    this.score = def.score;
    this.color = def.color;
    this.attackCd = 0;
    this.fireCd = def.ranged ? Utils.rand(0.5, def.fireRate) : 0;
    this.hitFlash = 0;
    this.angle = 0; // 朝向
    this.dead = false;
    this.wobble = Math.random() * Math.PI * 2;
  }

  update(dt, game, player) {
    if (this.attackCd > 0) this.attackCd -= dt;
    if (this.fireCd > 0) this.fireCd -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    this.wobble += dt * 4;

    const d = Utils.dist(this.x, this.y, player.x, player.y);
    const ang = Utils.angleTo(this.x, this.y, player.x, player.y);
    this.angle = ang;

    let mvx = 0, mvy = 0;

    if (this.def.ranged) {
      const pref = this.def.preferDist;
      if (d > pref + 30) { mvx = Math.cos(ang); mvy = Math.sin(ang); }
      else if (d < pref - 40) { mvx = -Math.cos(ang); mvy = -Math.sin(ang); }
      else {
        // 侧向绕圈
        const side = Math.sin(this.wobble) > 0 ? 1 : -1;
        mvx = -Math.sin(ang) * side;
        mvy = Math.cos(ang) * side;
      }
      // 射击
      if (this.fireCd <= 0 && d < 460) {
        this.fireCd = this.def.fireRate;
        game.bullets.push(new Bullet(this.x, this.y, ang, {
          owner: 'enemy', damage: this.def.bulletDamage, speed: 280,
          color: '#c08aff', radius: 5, life: 2.2
        }));
      }
    } else {
      mvx = Math.cos(ang);
      mvy = Math.sin(ang);
    }

    this.x += mvx * this.speed * dt;
    this.y += mvy * this.speed * dt;

    // 边界
    this.x = Utils.clamp(this.x, this.radius, game.world.w - this.radius);
    this.y = Utils.clamp(this.y, this.radius, game.world.h - this.radius);

    // 近战接触伤害
    if (!this.def.ranged && this.attackCd <= 0 && Utils.circleHit(this, player)) {
      player.takeDamage(this.damage, game);
      this.attackCd = 0.8;
      // 小击退
      const kb = 80;
      this.x -= Math.cos(ang) * kb * dt * 6;
      this.y -= Math.sin(ang) * kb * dt * 6;
    }
  }

  takeDamage(amount, game) {
    this.hp -= amount;
    this.hitFlash = 0.08;
    if (this.hp <= 0) {
      this.dead = true;
      game.onEnemyKilled(this);
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const flash = this.hitFlash > 0;

    if (this.type === 'runner') {
      // 三角形
      ctx.rotate(this.angle);
      ctx.beginPath();
      ctx.moveTo(this.radius, 0);
      ctx.lineTo(-this.radius * 0.8, -this.radius * 0.75);
      ctx.lineTo(-this.radius * 0.5, 0);
      ctx.lineTo(-this.radius * 0.8, this.radius * 0.75);
      ctx.closePath();
      ctx.fillStyle = flash ? '#fff' : this.color;
      ctx.fill();
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (this.type === 'shooter') {
      // 圆 + 大眼
      ctx.fillStyle = flash ? '#fff' : this.color;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a2a4a';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 眼睛
      ctx.rotate(this.angle);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(3, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a0a2a';
      ctx.beginPath();
      ctx.arc(5, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // grunt / brute：带刺圆
      const spikes = this.type === 'brute' ? 10 : 7;
      ctx.rotate(this.wobble * 0.2);
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? this.radius + 4 : this.radius;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = flash ? '#fff' : this.color;
      ctx.fill();
      ctx.strokeStyle = '#2a1a10';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 中心
      ctx.fillStyle = flash ? '#fff' : 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 血条（受伤后）
    if (this.hp < this.maxHp) {
      const w = this.radius * 2;
      const bx = this.x - w / 2, by = this.y - this.radius - 9;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bx, by, w, 4);
      ctx.fillStyle = '#e04040';
      ctx.fillRect(bx, by, w * (this.hp / this.maxHp), 4);
    }
  }
}
