// 掉落道具
const PickupTypes = {
  heal:  { color: '#ff6a6a', label: '+',  name: '回血',     duration: 0 },
  rapid: { color: '#6ad6ff', label: 'R',  name: '急速射击', duration: 8 },
  multi: { color: '#c08aff', label: 'M',  name: '多重射击', duration: 10 },
  speed: { color: '#a8ff6a', label: 'S',  name: '加速',     duration: 8 }
};

class Pickup {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.def = PickupTypes[type];
    this.radius = 12;
    this.life = 12; // 12 秒后消失
    this.bob = Math.random() * Math.PI * 2;
    this.dead = false;
  }

  update(dt, player, game) {
    this.life -= dt;
    this.bob += dt * 3;
    if (this.life <= 0) { this.dead = true; return; }

    // 磁吸：靠近时吸附到玩家
    const d = Utils.dist(this.x, this.y, player.x, player.y);
    if (d < 90) {
      const ang = Utils.angleTo(this.x, this.y, player.x, player.y);
      const pull = Utils.lerp(60, 320, 1 - d / 90);
      this.x += Math.cos(ang) * pull * dt;
      this.y += Math.sin(ang) * pull * dt;
    }
    if (Utils.circleHit(this, player)) {
      this.apply(player, game);
      this.dead = true;
    }
  }

  apply(player, game) {
    switch (this.type) {
      case 'heal':
        player.heal(35);
        game.floatText(player.x, player.y - 20, '+35 HP', '#ff8a8a');
        break;
      case 'rapid':
        player.buffs.rapid = this.def.duration;
        game.floatText(player.x, player.y - 20, '急速射击!', this.def.color);
        break;
      case 'multi':
        player.buffs.multi = this.def.duration;
        game.floatText(player.x, player.y - 20, '多重射击!', this.def.color);
        break;
      case 'speed':
        player.buffs.speed = this.def.duration;
        game.floatText(player.x, player.y - 20, '加速!', this.def.color);
        break;
    }
    Particles.burst(game.particles, this.x, this.y, 12, { color: this.def.color, speed: 140, life: 0.5 });
  }

  draw(ctx) {
    const blink = this.life < 3 ? (Math.sin(this.life * 12) > 0 ? 1 : 0.3) : 1;
    const y = this.y + Math.sin(this.bob) * 3;
    ctx.globalAlpha = blink;

    // 光晕
    ctx.beginPath();
    ctx.fillStyle = this.def.color;
    ctx.shadowColor = this.def.color;
    ctx.shadowBlur = 14;
    ctx.arc(this.x, y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 标签
    ctx.fillStyle = '#1a1208';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.def.label, this.x, y + 1);

    ctx.globalAlpha = 1;
  }
}
