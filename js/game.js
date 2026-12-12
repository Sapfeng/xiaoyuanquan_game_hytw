// 游戏主控
class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = { w: canvas.width, h: canvas.height };

    this.state = 'menu'; // menu | playing | gameover
    this.player = null;
    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.pickups = [];
    this.floatTexts = [];

    this.wave = 0;
    this.score = 0;
    this.kills = 0;
    this.toSpawn = 0;
    this.spawnTimer = 0;
    this.phase = 'idle'; // fighting | break
    this.breakTimer = 0;

    this.shakeMag = 0;
    this.shakeTime = 0;

    this.bgCanvas = null;
    this._buildBackground();

    // DOM
    this.$hud = document.getElementById('hud');
    this.$hpFill = document.getElementById('hp-fill');
    this.$hpText = document.getElementById('hp-text');
    this.$buffs = document.getElementById('buffs');
    this.$wave = document.getElementById('wave-val');
    this.$score = document.getElementById('score-val');
    this.$kills = document.getElementById('kills-val');
    this.$banner = document.getElementById('wave-banner');
  }

  // ---------- 背景 ----------
  _buildBackground() {
    const c = document.createElement('canvas');
    c.width = this.world.w;
    c.height = this.world.h;
    const g = c.getContext('2d');

    // 沙地底色
    g.fillStyle = '#3d3220';
    g.fillRect(0, 0, c.width, c.height);

    // 沙斑噪点
    for (let i = 0; i < 600; i++) {
      const x = Utils.rand(0, c.width);
      const y = Utils.rand(0, c.height);
      const r = Utils.rand(1, 3);
      const shade = Utils.rand(0, 1);
      g.fillStyle = shade > 0.5 ? 'rgba(120,95,60,0.25)' : 'rgba(40,30,18,0.25)';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }

    // 草丛簇
    for (let i = 0; i < 90; i++) {
      const x = Utils.rand(0, c.width);
      const y = Utils.rand(0, c.height);
      const s = Utils.rand(6, 14);
      g.fillStyle = `rgba(${Utils.randInt(60, 90)},${Utils.randInt(100, 140)},${Utils.randInt(40, 70)},0.55)`;
      g.beginPath();
      g.ellipse(x, y, s, s * 0.6, Utils.rand(0, Math.PI), 0, Math.PI * 2);
      g.fill();
    }
    // 石头
    for (let i = 0; i < 25; i++) {
      const x = Utils.rand(0, c.width);
      const y = Utils.rand(0, c.height);
      const s = Utils.rand(4, 10);
      g.fillStyle = `rgba(${Utils.randInt(90, 120)},${Utils.randInt(80, 100)},${Utils.randInt(70, 90)},0.7)`;
      g.beginPath();
      g.ellipse(x, y, s, s * 0.7, 0, 0, Math.PI * 2);
      g.fill();
    }

    // 边缘暗角
    const vg = g.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.35,
      c.width / 2, c.height / 2, c.height * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.fillStyle = vg;
    g.fillRect(0, 0, c.width, c.height);

    this.bgCanvas = c;
  }

  // ---------- 流程控制 ----------
  start() {
    this.player = new Player(this.world.w / 2, this.world.h / 2);
    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.pickups = [];
    this.floatTexts = [];
    this.score = 0;
    this.kills = 0;
    this.wave = 0;
    this.shakeMag = 0;
    this.shakeTime = 0;
    this.state = 'playing';
    this.$hud.classList.remove('hidden');
    this._startWave(1);
  }

  _startWave(n) {
    this.wave = n;
    this.phase = 'fighting';
    this.toSpawn = 5 + n * 3;
    this.spawnTimer = 0.4;
    this._showBanner(`第 ${n} 波`);
    this.updateHUD();
  }

  _showBanner(text) {
    this.$banner.textContent = text;
    this.$banner.classList.remove('hidden');
    // 重启动画
    this.$banner.style.animation = 'none';
    void this.$banner.offsetWidth;
    this.$banner.style.animation = '';
    clearTimeout(this._bannerT);
    this._bannerT = setTimeout(() => this.$banner.classList.add('hidden'), 2000);
  }

  gameOver() {
    this.state = 'gameover';
    this.$hud.classList.add('hidden');
    document.getElementById('final-wave').textContent = this.wave;
    document.getElementById('final-score').textContent = this.score;
    document.getElementById('final-kills').textContent = this.kills;
    document.getElementById('gameover-screen').classList.remove('hidden');
  }

  // ---------- 生成 ----------
  _pickEnemyType() {
    const pool = ['grunt', 'grunt'];
    if (this.wave >= 3) pool.push('runner');
    if (this.wave >= 4) pool.push('shooter');
    if (this.wave >= 3) pool.push('runner'); // runner 权重更高
    return Utils.choice(pool);
  }

  _spawnEnemy() {
    const type = this._pickEnemyType();
    // 从画布边缘外生成
    const side = Utils.randInt(0, 3);
    let x, y;
    const m = 40;
    if (side === 0) { x = Utils.rand(0, this.world.w); y = -m; }
    else if (side === 1) { x = this.world.w + m; y = Utils.rand(0, this.world.h); }
    else if (side === 2) { x = Utils.rand(0, this.world.w); y = this.world.h + m; }
    else { x = -m; y = Utils.rand(0, this.world.h); }

    this.enemies.push(new Enemy(x, y, type, this.wave));
  }

  _spawnBrute() {
    const side = Utils.randInt(0, 3);
    let x, y; const m = 50;
    if (side === 0) { x = Utils.rand(0, this.world.w); y = -m; }
    else if (side === 1) { x = this.world.w + m; y = Utils.rand(0, this.world.h); }
    else if (side === 2) { x = Utils.rand(0, this.world.w); y = this.world.h + m; }
    else { x = -m; y = Utils.rand(0, this.world.h); }
    this.enemies.push(new Enemy(x, y, 'brute', this.wave));
  }

  // ---------- 事件 ----------
  onEnemyKilled(enemy) {
    this.score += enemy.score;
    this.kills++;
    Particles.burst(this.particles, enemy.x, enemy.y, 14, {
      color: enemy.color, speed: Utils.rand(80, 220), life: 0.5, size: Utils.rand(2, 5)
    });
    Particles.blood(this.particles, enemy.x, enemy.y, '#7a1a1a');

    // 掉落
    if (Math.random() < 0.16) {
      const r = Math.random();
      let type;
      if (r < 0.4) type = 'heal';
      else if (r < 0.65) type = 'rapid';
      else if (r < 0.85) type = 'speed';
      else type = 'multi';
      this.pickups.push(new Pickup(enemy.x, enemy.y, type));
    }
    this.addShake(enemy.type === 'brute' ? 8 : 2);
  }

  onPlayerDeath() {
    Particles.burst(this.particles, this.player.x, this.player.y, 40, {
      color: '#ff6a5a', speed: 260, life: 0.9, size: 5
    });
    this.addShake(14);
    setTimeout(() => this.gameOver(), 700);
  }

  floatText(x, y, text, color) {
    this.floatTexts.push({ x, y, vy: -38, life: 0.9, maxLife: 0.9, text, color });
  }

  addShake(amount) {
    this.shakeMag = Math.max(this.shakeMag, amount);
    this.shakeTime = 0.25;
  }

  // ---------- 主更新 ----------
  update(dt) {
    // 震动衰减
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      if (this.shakeTime <= 0) this.shakeMag = 0;
    }

    // 漂浮文字
    for (const t of this.floatTexts) {
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= 0.92;
    }
    this.floatTexts = this.floatTexts.filter(t => t.life > 0);

    // 粒子
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter(p => !p.dead);

    if (this.state !== 'playing') return;

    // 波次休息
    if (this.phase === 'break') {
      this.breakTimer -= dt;
      if (this.breakTimer <= 0) this._startWave(this.wave + 1);
      this.player.update(dt, this);
      this._collisions();
      this.updateHUD();
      return;
    }

    // 生成
    if (this.toSpawn > 0) {
      this.spawnTimer -= dt;
      const maxAlive = 10 + this.wave * 2;
      if (this.spawnTimer <= 0 && this.enemies.length < maxAlive) {
        const batch = Math.min(this.toSpawn, Utils.randInt(1, 2));
        for (let i = 0; i < batch; i++) this._spawnEnemy();
        this.toSpawn -= batch;
        // 精英：每 3 波追加 brute
        if (this.wave >= 6 && this.toSpawn <= 0 && !this._bruteSpawned) {
          const brutes = Math.floor(this.wave / 3);
          for (let i = 0; i < brutes; i++) this._spawnBrute();
          this._bruteSpawned = true;
        }
        this.spawnTimer = 0.55;
      }
    }

    // 更新实体
    this.player.update(dt, this);
    for (const e of this.enemies) e.update(dt, this, this.player);
    for (const b of this.bullets) b.update(dt, this.world);
    for (const p of this.pickups) p.update(dt, this.player, this);

    // 敌人之间分离（避免堆叠）
    this._separateEnemies();

    // 碰撞
    this._collisions();

    // 清理
    this.bullets = this.bullets.filter(b => !b.dead);
    this.enemies = this.enemies.filter(e => !e.dead);
    this.pickups = this.pickups.filter(p => !p.dead);

    // 波次完成判定
    if (this.phase === 'fighting' && this.toSpawn <= 0 && this.enemies.length === 0) {
      this.phase = 'break';
      this.breakTimer = 3;
      this._bruteSpawned = false;
      this._showBanner('区域肃清！准备下一波');
      // 波次奖励：确保至少掉一个道具
      if (Math.random() < 0.6) {
        const px = Utils.rand(120, this.world.w - 120);
        const py = Utils.rand(120, this.world.h - 120);
        this.pickups.push(new Pickup(px, py, 'heal'));
      }
    }

    this.updateHUD();
  }

  _separateEnemies() {
    const arr = this.enemies;
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        const a = arr[i], b = arr[j];
        const o = Utils.circleOverlap(a, b);
        if (o) {
          const push = o.overlap * 0.5;
          a.x -= o.nx * push;
          a.y -= o.ny * push;
          b.x += o.nx * push;
          b.y += o.ny * push;
        }
      }
    }
  }

  _collisions() {
    const player = this.player;
    // 玩家子弹 vs 敌人
    for (const b of this.bullets) {
      if (b.owner !== 'player' || b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (Utils.circleHit(b, e)) {
          e.takeDamage(b.damage, this);
          b.dead = true;
          Particles.burst(this.particles, b.x, b.y, 5, {
            color: e.color, speed: 120, life: 0.3, size: 3
          });
          break;
        }
      }
    }
    // 敌人子弹 vs 玩家
    for (const b of this.bullets) {
      if (b.owner !== 'enemy' || b.dead) continue;
      if (Utils.circleHit(b, player)) {
        player.takeDamage(b.damage, this);
        b.dead = true;
      }
    }
  }

  // ---------- 渲染 ----------
  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.world.w, this.world.h);

    ctx.save();
    if (this.shakeMag > 0) {
      const m = this.shakeMag * (this.shakeTime / 0.25);
      ctx.translate(Utils.rand(-m, m), Utils.rand(-m, m));
    }

    // 背景
    ctx.drawImage(this.bgCanvas, 0, 0);

    // 休息倒计时圈（玩家周围）
    if (this.phase === 'break' && this.state === 'playing') {
      ctx.strokeStyle = 'rgba(255,210,122,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.player.x, this.player.y, 40, -Math.PI / 2,
        -Math.PI / 2 + (1 - this.breakTimer / 3) * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd27a';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`下一波 ${Math.ceil(this.breakTimer)}`, this.player.x, this.player.y - 50);
    }

    // 掉落
    for (const p of this.pickups) p.draw(ctx);
    // 敌人
    for (const e of this.enemies) e.draw(ctx);
    // 玩家
    if (this.player && !this.player.dead) this.player.draw(ctx);
    // 子弹
    for (const b of this.bullets) b.draw(ctx);
    // 粒子
    for (const p of this.particles) p.draw(ctx);

    // 漂浮文字
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px sans-serif';
    for (const t of this.floatTexts) {
      const a = Math.max(0, t.life / t.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = t.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.lineWidth = 3;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  // ---------- HUD ----------
  updateHUD() {
    if (!this.player) return;
    const p = this.player;
    const hpPct = (p.hp / p.maxHp) * 100;
    this.$hpFill.style.width = hpPct + '%';
    this.$hpText.textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;
    this.$wave.textContent = this.wave;
    this.$score.textContent = this.score;
    this.$kills.textContent = this.kills;

    // buffs
    this.$buffs.innerHTML = '';
    for (const k of ['rapid', 'multi', 'speed']) {
      if (p.buffs[k] > 0) {
        const def = PickupTypes[k];
        const el = document.createElement('span');
        el.className = 'buff';
        el.style.borderColor = def.color;
        el.style.color = def.color;
        el.textContent = `${def.name} ${p.buffs[k].toFixed(1)}s`;
        this.$buffs.appendChild(el);
      }
    }
  }
}
