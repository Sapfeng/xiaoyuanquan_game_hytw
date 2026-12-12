// 玩家
class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 13;
    this.maxHp = 100;
    this.hp = 100;
    this.baseSpeed = 215;
    this.aimAngle = 0;

    this.fireCooldown = 0;
    this.fireRate = 0.26; // 秒/发

    this.buffs = { rapid: 0, multi: 0, speed: 0 };

    this.dash = { time: 0, cooldown: 0 };
    this.dashDuration = 0.18;
    this.dashCooldown = 1.1;
    this.dashSpeedMul = 2.7;

    this.invuln = 0; // 受击无敌帧
    this.dead = false;
  }

  update(dt, game) {
    // Buff 倒计时
    for (const k in this.buffs) {
      if (this.buffs[k] > 0) this.buffs[k] = Math.max(0, this.buffs[k] - dt);
    }
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.dash.time > 0) this.dash.time -= dt;
    if (this.dash.cooldown > 0) this.dash.cooldown -= dt;

    // 移动输入
    let dx = 0, dy = 0;
    if (Input.isDown('KeyW') || Input.isDown('ArrowUp')) dy -= 1;
    if (Input.isDown('KeyS') || Input.isDown('ArrowDown')) dy += 1;
    if (Input.isDown('KeyA') || Input.isDown('ArrowLeft')) dx -= 1;
    if (Input.isDown('KeyD') || Input.isDown('ArrowRight')) dx += 1;

    const len = Math.hypot(dx, dy);
    if (len > 0) { dx /= len; dy /= len; }

    // 冲刺
    if (Input.isDown('Space') && this.dash.cooldown <= 0 && len > 0) {
      this.dash.time = this.dashDuration;
      this.dash.cooldown = this.dashCooldown;
      this.invuln = Math.max(this.invuln, this.dashDuration + 0.05);
      Particles.dust(game.particles, this.x, this.y);
    }

    let speed = this.baseSpeed;
    if (this.buffs.speed > 0) speed *= 1.5;
    if (this.dash.time > 0) speed *= this.dashSpeedMul;

    this.x += dx * speed * dt;
    this.y += dy * speed * dt;

    // 边界
    const w = game.world.w, h = game.world.h;
    this.x = Utils.clamp(this.x, this.radius, w - this.radius);
    this.y = Utils.clamp(this.y, this.radius, h - this.radius);

    // 瞄准
    this.aimAngle = Utils.angleTo(this.x, this.y, Input.mouse.x, Input.mouse.y);

    // 射击
    const rate = this.fireRate * (this.buffs.rapid > 0 ? 0.45 : 1);
    if (Input.mouse.down && this.fireCooldown <= 0) {
      this.shoot(game);
      this.fireCooldown = rate;
    }

    // 冲刺残影
    if (this.dash.time > 0) {
      game.particles.push(new Particle(this.x, this.y, {
        color: '#ffd27a', speed: 10, life: 0.25, size: this.radius * 0.8, drag: 1
      }));
    }
  }

  shoot(game) {
    const muzzle = this.radius + 4;
    const ox = this.x + Math.cos(this.aimAngle) * muzzle;
    const oy = this.y + Math.sin(this.aimAngle) * muzzle;

    const make = (ang) => game.bullets.push(new Bullet(ox, oy, ang, {
      owner: 'player', damage: 26, speed: 560, color: '#ffe08a', radius: 4
    }));

    if (this.buffs.multi > 0) {
      make(this.aimAngle - 0.16);
      make(this.aimAngle);
      make(this.aimAngle + 0.16);
    } else {
      make(this.aimAngle);
    }
    Particles.muzzle(game.particles, ox, oy, this.aimAngle, '#ffe08a');
    // 后坐力小震动
    game.addShake(1.2);
  }

  takeDamage(amount, game) {
    if (this.invuln > 0 || this.dead) return;
    this.hp -= amount;
    this.invuln = 0.55;
    game.addShake(6);
    Particles.blood(game.particles, this.x, this.y, '#ff5a5a');
    game.floatText(this.x, this.y - 18, '-' + Math.round(amount), '#ff6a6a');
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      game.onPlayerDeath();
    }
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  draw(ctx) {
    const blink = this.invuln > 0 && Math.floor(this.invuln * 20) % 2 === 0;
    if (blink) { ctx.globalAlpha = 0.4; }

    // 身体
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.aimAngle);

    // 冲刺光环
    if (this.dash.time > 0) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255,210,122,0.6)';
      ctx.lineWidth = 3;
      ctx.arc(0, 0, this.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 枪管
    ctx.fillStyle = '#2a2018';
    ctx.fillRect(this.radius - 2, -3, 14, 6);
    ctx.fillStyle = '#5a4a30';
    ctx.fillRect(this.radius - 2, -3, 14, 2);

    // 身体圆
    const grad = ctx.createRadialGradient(-3, -3, 2, 0, 0, this.radius);
    grad.addColorStop(0, '#f0d28a');
    grad.addColorStop(1, '#b8863a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
    ctx.globalAlpha = 1;
  }
}
