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
    this.weaponKey = 'pistol';
    this.ownedWeapons = new Set(['pistol']);
    this.damageMul = 1;
    this.speedMul = 1;
    this.rateMul = 1;
    this.multiShotBonus = 0;

    this.buffs = { rapid: 0, multi: 0, speed: 0 };

    this.dash = { time: 0, cooldown: 0 };
    this.dashDuration = 0.18;
    this.dashCooldown = 1.1;
    this.dashSpeedMul = 2.7;

    this.invuln = 0;
    this.dead = false;
  }

  get weapon() { return WEAPONS[this.weaponKey]; }

  update(dt, game) {
    for (const k in this.buffs) {
      if (this.buffs[k] > 0) this.buffs[k] = Math.max(0, this.buffs[k] - dt);
    }
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.dash.time > 0) this.dash.time -= dt;
    if (this.dash.cooldown > 0) this.dash.cooldown -= dt;

    const mv = Input.moveVec();
    const moving = mv.x !== 0 || mv.y !== 0;

    // 冲刺
    const wantDash = Input.consumeDash() ||
      (Input.isDown('Space') && this.dash.cooldown <= 0);
    if (wantDash && this.dash.cooldown <= 0) {
      this.dash.time = this.dashDuration;
      this.dash.cooldown = this.dashCooldown;
      this.invuln = Math.max(this.invuln, this.dashDuration + 0.05);
      Particles.dust(game.particles, this.x, this.y);
      Sfx.dash();
    }

    let speed = this.baseSpeed * this.speedMul;
    if (this.buffs.speed > 0) speed *= 1.5;
    if (this.dash.time > 0) speed *= this.dashSpeedMul;

    this.x += mv.x * speed * dt;
    this.y += mv.y * speed * dt;

    const w = game.world.w, h = game.world.h;
    this.x = Utils.clamp(this.x, this.radius, w - this.radius);
    this.y = Utils.clamp(this.y, this.radius, h - this.radius);

    game.resolveObstacles(this);

    this.aimAngle = Utils.angleTo(this.x, this.y, Input.mouse.x, Input.mouse.y);

    const wdef = this.weapon;
    const rate = wdef.cooldown / (this.rateMul * (this.buffs.rapid > 0 ? 1.8 : 1));
    if (Input.mouse.down && this.fireCooldown <= 0) {
      this.shoot(game);
      this.fireCooldown = rate;
    }

    if (this.dash.time > 0) {
      game.particles.push(new Particle(this.x, this.y, {
        color: '#ffd27a', speed: 10, life: 0.25, size: this.radius * 0.8, drag: 1, glow: true
      }));
    }
  }

  shoot(game) {
    const w = this.weapon;
    const muzzle = this.radius + 4;
    const ox = this.x + Math.cos(this.aimAngle) * muzzle;
    const oy = this.y + Math.sin(this.aimAngle) * muzzle;

    const pellets = w.pellets + (this.buffs.multi > 0 ? 2 : 0) + this.multiShotBonus;
    const spread = w.spread + (this.buffs.multi > 0 ? 0.14 : 0);

    for (let i = 0; i < pellets; i++) {
      let ang;
      if (pellets === 1) {
        ang = this.aimAngle;
      } else {
        const t = pellets === 1 ? 0 : (i / (pellets - 1)) - 0.5;
        ang = this.aimAngle + t * spread * 2 + Utils.rand(-0.02, 0.02);
      }
      game.bullets.push(new Bullet(ox, oy, ang, {
        owner: 'player',
        damage: w.damage * this.damageMul,
        speed: w.speed,
        radius: w.bulletR,
        color: w.color,
        pierce: w.pierce
      }));
    }

    Particles.muzzle(game.particles, ox, oy, this.aimAngle, w.color);
    game.addShake(w.pellets > 1 ? 3 : 1.2);
    Sfx.shoot(this.weaponKey);
  }

  takeDamage(amount, game) {
    if (this.invuln > 0 || this.dead) return;
    this.hp -= amount;
    this.invuln = 0.55;
    game.addShake(6);
    Particles.blood(game.particles, this.x, this.y, '#ff5a5a');
    game.floatText(this.x, this.y - 18, '-' + Math.round(amount), '#ff6a6a');
    Sfx.hurt();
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
    if (blink) ctx.globalAlpha = 0.45;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.aimAngle);

    if (this.dash.time > 0) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255,210,122,0.6)';
      ctx.lineWidth = 3;
      ctx.arc(0, 0, this.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 枪管（按武器变色）
    ctx.fillStyle = '#2a2018';
    ctx.fillRect(this.radius - 2, -3, 15, 6);
    ctx.fillStyle = this.weapon.color;
    ctx.globalAlpha = blink ? 0.3 : 0.85;
    ctx.fillRect(this.radius + 9, -2, 4, 4);
    ctx.globalAlpha = blink ? 0.45 : 1;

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
