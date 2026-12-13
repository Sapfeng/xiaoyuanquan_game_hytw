// Boss：荒野巨兽（每 5 波出现）
class Boss {
  constructor(x, y, wave) {
    this.type = 'boss';
    this.x = x;
    this.y = y;
    this.radius = 42;
    this.maxHp = 1100 + wave * 170;
    this.hp = this.maxHp;
    this.speed = 52;
    this.damage = 30;
    this.score = 300;
    this.coins = 120;
    this.color = '#9a3030';
    this.dead = false;

    this.phase = 1;
    this.attackCd = 2.2;
    this.chargeCd = 4.6;
    this.charge = { time: 0, dirX: 0, dirY: 0, cd: 0 };
    this.hitFlash = 0;
    this.angle = 0;
    this.wobble = 0;
    this.wave = wave;
    this.spawnAnim = 0.8;
  }

  update(dt, game, player) {
    if (this.spawnAnim > 0) { this.spawnAnim -= dt; }
    if (this.hitFlash > 0) this.hitFlash -= dt;
    this.wobble += dt * 2;

    // 阶段切换
    if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
      this.phase = 2;
      this.speed = 72;
      this.attackCd = 1.2;
      this.chargeCd = 3.2;
      game.floatText(this.x, this.y - this.radius - 20, '暴怒！', '#ff5a3a');
      game.addShake(10);
      Sfx.boss();
      Particles.explosion(game.particles, this.x, this.y, 1.4);
    }

    const d = Utils.dist(this.x, this.y, player.x, player.y);
    const ang = Utils.angleTo(this.x, this.y, player.x, player.y);
    this.angle = ang;

    // 冲撞状态
    if (this.charge.time > 0) {
      this.charge.time -= dt;
      const cs = this.speed * 4.2;
      this.x += this.charge.dirX * cs * dt;
      this.y += this.charge.dirY * cs * dt;
      if (this.charge.time <= 0) this.charge.cd = this.chargeCd;
      // 冲撞火花
      if (Math.random() < 0.6) {
        game.particles.push(new Particle(this.x, this.y, {
          color: '#ff7a4a', speed: Utils.rand(20, 80), life: 0.3, size: Utils.rand(2, 5), drag: 2, glow: true
        }));
      }
    } else {
      // 追击
      this.x += Math.cos(ang) * this.speed * dt;
      this.y += Math.sin(ang) * this.speed * dt;

      if (this.charge.cd > 0) this.charge.cd -= dt;

      // 阶段 2：冲撞
      if (this.phase === 2 && this.charge.cd <= 0 && d > 120 && this.spawnAnim <= 0) {
        this.charge.time = 0.65;
        this.charge.dirX = Math.cos(ang);
        this.charge.dirY = Math.sin(ang);
        game.addShake(5);
        Sfx.dash();
      }
    }

    // 弹幕
    if (this.attackCd > 0) this.attackCd -= dt;
    if (this.attackCd <= 0 && this.spawnAnim <= 0) {
      this.attackCd = this.phase === 2 ? 1.55 : 2.4;
      const count = this.phase === 2 ? 16 : 12;
      const offset = Math.random() * Math.PI;
      for (let i = 0; i < count; i++) {
        const a = offset + (i / count) * Math.PI * 2;
        game.bullets.push(new Bullet(this.x, this.y, a, {
          owner: 'enemy', damage: 16, speed: 235, color: '#ff7a5a',
          radius: 6, life: 3.2
        }));
      }
      game.addShake(3);
    }

    this.x = Utils.clamp(this.x, this.radius, game.world.w - this.radius);
    this.y = Utils.clamp(this.y, this.radius, game.world.h - this.radius);
    game.resolveObstacles(this);

    // 接触伤害
    if (Utils.circleHit(this, player)) {
      player.takeDamage(this.damage, game);
    }
  }

  takeDamage(amount, game) {
    this.hp -= amount;
    this.hitFlash = 0.07;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      game.onEnemyKilled(this);
    } else {
      Sfx.hit();
    }
  }

  draw(ctx) {
    const spawnScale = this.spawnAnim > 0 ? Utils.lerp(1.35, 1, 1 - this.spawnAnim / 0.8) : 1;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(spawnScale, spawnScale);

    // 外圈光环
    const glowA = this.phase === 2 ? 0.55 : 0.3;
    ctx.beginPath();
    ctx.fillStyle = `rgba(255,80,50,${glowA})`;
    ctx.shadowColor = '#ff4a2a';
    ctx.shadowBlur = 24;
    ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 尖刺外壳
    const spikes = 14;
    ctx.rotate(this.wobble * 0.15);
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? this.radius + 12 : this.radius;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = this.hitFlash > 0 ? '#ffffff' : this.color;
    ctx.fill();
    ctx.strokeStyle = '#3a0a0a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 内层
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.68, 0, Math.PI * 2);
    ctx.fillStyle = this.phase === 2 ? '#b0281a' : '#6a1a1a';
    ctx.fill();

    // 眼睛
    ctx.rotate(this.angle);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.fillStyle = '#ffe08a';
      ctx.arc(this.radius * 0.34, side * this.radius * 0.24, this.radius * 0.17, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = '#1a0000';
      ctx.arc(this.radius * 0.4, side * this.radius * 0.24, this.radius * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
