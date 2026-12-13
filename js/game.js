// 游戏主控
class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = { w: canvas.width, h: canvas.height };

    this.state = 'menu';   // menu | playing | dying | gameover
    this.phase = 'fighting'; // fighting | shop
    this.player = null;
    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.pickups = [];
    this.floatTexts = [];
    this.obstacles = [];
    this.boss = null;

    this.wave = 0;
    this.score = 0;
    this.kills = 0;
    this.coins = 0;
    this.toSpawn = 0;
    this.spawnTimer = 0;
    this.isBossWave = false;
    this._bruteSpawned = false;
    this.shopCounts = {};

    this.shakeMag = 0;
    this.shakeTime = 0;
    this._lastBuffStr = '';

    this.bgCanvas = null;
    this._buildBackground();

    this.best = this._loadBest();

    this.$hud = document.getElementById('hud');
    this.$hpFill = document.getElementById('hp-fill');
    this.$hpText = document.getElementById('hp-text');
    this.$buffs = document.getElementById('buffs');
    this.$wave = document.getElementById('wave-val');
    this.$score = document.getElementById('score-val');
    this.$kills = document.getElementById('kills-val');
    this.$coins = document.getElementById('coin-val');
    this.$weapon = document.getElementById('weapon-name');
    this.$mute = document.getElementById('mute-tag');
    this.$banner = document.getElementById('wave-banner');
    this.$bossBar = document.getElementById('boss-bar');
    this.$bossFill = document.getElementById('boss-fill');
    this.$shop = document.getElementById('shop-screen');
    this.$shopItems = document.getElementById('shop-items');

    this._bindShop();
  }

  // ---------- 存档 ----------
  _loadBest() {
    try {
      const raw = localStorage.getItem('hytw_best');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { wave: 0, score: 0 };
  }

  _saveBest() {
    if (this.score > this.best.score) {
      this.best = { wave: this.wave, score: this.score };
      try { localStorage.setItem('hytw_best', JSON.stringify(this.best)); } catch (e) {}
      return true;
    }
    return false;
  }

  _renderBestLines() {
    const txt = this.best.score > 0
      ? `最高纪录：第 ${this.best.wave} 波 · ${this.best.score} 分`
      : '';
    for (const id of ['best-line', 'best-line2']) {
      const el = document.getElementById(id);
      if (txt) { el.textContent = txt; el.classList.remove('hidden'); }
      else el.classList.add('hidden');
    }
  }

  // ---------- 背景 ----------
  _buildBackground() {
    const c = document.createElement('canvas');
    c.width = this.world.w;
    c.height = this.world.h;
    const g = c.getContext('2d');

    g.fillStyle = '#3d3220';
    g.fillRect(0, 0, c.width, c.height);

    for (let i = 0; i < 700; i++) {
      const x = Utils.rand(0, c.width);
      const y = Utils.rand(0, c.height);
      const r = Utils.rand(1, 3);
      g.fillStyle = Math.random() > 0.5 ? 'rgba(120,95,60,0.22)' : 'rgba(40,30,18,0.22)';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }

    for (let i = 0; i < 110; i++) {
      const x = Utils.rand(0, c.width);
      const y = Utils.rand(0, c.height);
      const s = Utils.rand(6, 14);
      g.fillStyle = `rgba(${Utils.randInt(60, 90)},${Utils.randInt(100, 140)},${Utils.randInt(40, 70)},0.5)`;
      g.beginPath();
      g.ellipse(x, y, s, s * 0.6, Utils.rand(0, Math.PI), 0, Math.PI * 2);
      g.fill();
    }

    const vg = g.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.35,
      c.width / 2, c.height / 2, c.height * 0.85);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = vg;
    g.fillRect(0, 0, c.width, c.height);

    this.bgCanvas = c;
  }

  // ---------- 流程 ----------
  start() {
    this.player = new Player(this.world.w / 2, this.world.h / 2);
    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.pickups = [];
    this.floatTexts = [];
    this.boss = null;
    this.coins = 0;
    this.score = 0;
    this.kills = 0;
    this.wave = 0;
    this.shopCounts = {};
    this.shakeMag = 0;
    this.shakeTime = 0;
    this._lastBuffStr = '';
    this._genObstacles();

    this.state = 'playing';
    this.$hud.classList.remove('hidden');
    this.$bossBar.classList.add('hidden');
    this.$shop.classList.add('hidden');
    this.$mute.classList.toggle('hidden', Sfx.enabled);

    Input.reset();
    this._startWave(1);
  }

  _genObstacles() {
    this.obstacles = [];
    const target = 16;
    let tries = 0;
    while (this.obstacles.length < target && tries < 600) {
      tries++;
      const r = Utils.rand(16, 38);
      const x = Utils.rand(r + 34, this.world.w - r - 34);
      const y = Utils.rand(r + 34, this.world.h - r - 34);
      if (Utils.dist(x, y, this.world.w / 2, this.world.h / 2) < 190) continue;
      if (this.obstacles.some(o => Utils.dist(o.x, o.y, x, y) < o.radius + r + 52)) continue;
      this.obstacles.push(new Obstacle(x, y, r));
    }
  }

  _startWave(n) {
    this.wave = n;
    this.phase = 'fighting';
    this.isBossWave = n % 5 === 0;
    this._bruteSpawned = false;
    this.spawnTimer = 0.4;

    if (this.isBossWave) {
      this.toSpawn = 2 + Math.floor(n / 5);
      this._showBanner(`第 ${n} 波 · 巨兽来袭`);
      this._spawnBoss();
      Sfx.boss();
    } else {
      this.toSpawn = 5 + n * 3;
      this._showBanner(`第 ${n} 波`);
      Sfx.wave();
    }
    this.updateHUD();
  }

  _showBanner(text) {
    this.$banner.textContent = text;
    this.$banner.classList.remove('hidden');
    this.$banner.style.animation = 'none';
    void this.$banner.offsetWidth;
    this.$banner.style.animation = '';
    clearTimeout(this._bannerT);
    this._bannerT = setTimeout(() => this.$banner.classList.add('hidden'), 2000);
  }

  gameOver() {
    this.state = 'gameover';
    this.$hud.classList.add('hidden');
    this.$bossBar.classList.add('hidden');
    const isNew = this._saveBest();
    this._renderBestLines();
    document.getElementById('new-record').classList.toggle('hidden', !isNew);
    document.getElementById('final-wave').textContent = this.wave;
    document.getElementById('final-score').textContent = this.score;
    document.getElementById('final-kills').textContent = this.kills;
    document.getElementById('gameover-screen').classList.remove('hidden');
    Sfx.gameover();
  }

  // ---------- 生成 ----------
  _pickEnemyType() {
    const pool = ['grunt', 'grunt'];
    if (this.wave >= 3) pool.push('runner', 'runner');
    if (this.wave >= 4) pool.push('shooter');
    if (this.wave >= 8) pool.push('shooter');
    return Utils.choice(pool);
  }

  _edgePos(margin) {
    const side = Utils.randInt(0, 3);
    if (side === 0) return { x: Utils.rand(0, this.world.w), y: -margin };
    if (side === 1) return { x: this.world.w + margin, y: Utils.rand(0, this.world.h) };
    if (side === 2) return { x: Utils.rand(0, this.world.w), y: this.world.h + margin };
    return { x: -margin, y: Utils.rand(0, this.world.h) };
  }

  _spawnEnemy() {
    const p = this._edgePos(40);
    this.enemies.push(new Enemy(p.x, p.y, this._pickEnemyType(), this.wave));
  }

  _spawnBrute() {
    const p = this._edgePos(50);
    this.enemies.push(new Enemy(p.x, p.y, 'brute', this.wave));
  }

  _spawnBoss() {
    this.boss = new Boss(this.world.w / 2, -70, this.wave);
    this.boss.y = 80;
    this.$bossBar.classList.remove('hidden');
    this.addShake(8);
  }

  // ---------- 事件 ----------
  onEnemyKilled(e) {
    this.score += e.score;
    this.kills++;
    this.coins += e.coins;

    if (e.type === 'boss') {
      this.boss = null;
      this.$bossBar.classList.add('hidden');
      Particles.explosion(this.particles, e.x, e.y, 3);
      this.addShake(22);
      Sfx.explosion();
      this.floatText(e.x, e.y - 50, '+' + e.coins + ' 金币', '#ffd85a');
      // 清除敌方弹幕
      for (const b of this.bullets) if (b.owner === 'enemy') b.dead = true;
      // 掉一堆道具
      for (let i = 0; i < 3; i++) {
        this.pickups.push(new Pickup(
          e.x + Utils.rand(-50, 50), e.y + Utils.rand(-50, 50),
          Utils.choice(['heal', 'rapid', 'multi', 'speed'])
        ));
      }
    } else {
      Particles.burst(this.particles, e.x, e.y, 14, {
        color: e.color, speed: Utils.rand(80, 220), life: 0.5, size: Utils.rand(2, 5)
      });
      Particles.blood(this.particles, e.x, e.y, '#7a1a1a');
      Sfx.kill();
      if (e.type === 'brute') this.floatText(e.x, e.y - 30, '+' + e.coins + ' 金币', '#ffd85a');
      if (Math.random() < 0.14) {
        const r = Math.random();
        let type;
        if (r < 0.4) type = 'heal';
        else if (r < 0.65) type = 'rapid';
        else if (r < 0.85) type = 'speed';
        else type = 'multi';
        this.pickups.push(new Pickup(e.x, e.y, type));
      }
    }
    this.addShake(e.type === 'brute' || e.type === 'boss' ? 8 : 2);
  }

  onPlayerDeath() {
    Particles.burst(this.particles, this.player.x, this.player.y, 40, {
      color: '#ff6a5a', speed: 260, life: 0.9, size: 5
    });
    this.addShake(14);
    Sfx.explosion();
    this.state = 'dying';
    setTimeout(() => this.gameOver(), 750);
  }

  floatText(x, y, text, color) {
    this.floatTexts.push({ x, y, vy: -38, life: 0.9, maxLife: 0.9, text, color });
  }

  addShake(amount) {
    this.shakeMag = Math.max(this.shakeMag, amount);
    this.shakeTime = 0.25;
  }

  // ---------- 障碍 ----------
  resolveObstacles(entity) {
    for (const o of this.obstacles) {
      if (o.resolve(entity)) break;
    }
  }

  // ---------- 更新 ----------
  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      if (this.shakeTime <= 0) this.shakeMag = 0;
    }

    for (const t of this.floatTexts) {
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= 0.92;
    }
    this.floatTexts = this.floatTexts.filter(t => t.life > 0);

    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter(p => !p.dead);

    if (this.state !== 'playing' || this.phase === 'shop') return;

    // 生成
    if (this.toSpawn > 0) {
      this.spawnTimer -= dt;
      const maxAlive = 10 + this.wave * 2;
      if (this.spawnTimer <= 0 && this.enemies.length < maxAlive) {
        const batch = Math.min(this.toSpawn, Utils.randInt(1, 2));
        for (let i = 0; i < batch; i++) this._spawnEnemy();
        this.toSpawn -= batch;
        if (this.wave >= 6 && this.toSpawn <= 0 && !this._bruteSpawned && !this.isBossWave) {
          const brutes = Math.floor(this.wave / 3);
          for (let i = 0; i < brutes; i++) this._spawnBrute();
          this._bruteSpawned = true;
        }
        this.spawnTimer = 0.55;
      }
    }

    this.player.update(dt, this);
    for (const e of this.enemies) e.update(dt, this, this.player);
    if (this.boss) this.boss.update(dt, this, this.player);
    for (const b of this.bullets) b.update(dt, this.world);
    for (const p of this.pickups) p.update(dt, this.player, this);

    this._separateEnemies();
    this._collisions();

    this.bullets = this.bullets.filter(b => !b.dead);
    this.enemies = this.enemies.filter(e => !e.dead);
    this.pickups = this.pickups.filter(p => !p.dead);

    // 清场 → 补给站
    const cleared = this.toSpawn <= 0 &&
      this.enemies.length === 0 &&
      (!this.isBossWave || !this.boss);
    if (cleared) this.openShop();

    this.updateHUD();
  }

  _separateEnemies() {
    const arr = this.enemies;
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        const o = Utils.circleOverlap(arr[i], arr[j]);
        if (o) {
          const push = o.overlap * 0.5;
          arr[i].x -= o.nx * push;
          arr[i].y -= o.ny * push;
          arr[j].x += o.nx * push;
          arr[j].y += o.ny * push;
        }
      }
    }
    if (this.boss) {
      for (const e of arr) {
        const o = Utils.circleOverlap(this.boss, e);
        if (o) {
          const push = o.overlap;
          e.x += o.nx * push;
          e.y += o.ny * push;
        }
      }
    }
  }

  _collisions() {
    const player = this.player;

    // 玩家子弹
    for (const b of this.bullets) {
      if (b.owner !== 'player' || b.dead) continue;

      // 障碍阻挡
      let blocked = false;
      for (const o of this.obstacles) {
        if (o.blocks(b)) {
          Particles.burst(this.particles, b.x, b.y, 4,
            { color: '#a89870', speed: 90, life: 0.25, size: 2.5 });
          b.dead = true;
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      const targets = this.boss ? [this.boss, ...this.enemies] : this.enemies;
      for (const e of targets) {
        if (e.dead || b.hitSet.has(e)) continue;
        if (Utils.circleHit(b, e)) {
          b.hitSet.add(e);
          e.takeDamage(b.damage, this);
          Particles.burst(this.particles, b.x, b.y, 5,
            { color: e.color, speed: 120, life: 0.3, size: 3 });
          if (b.pierce > 0) { b.pierce--; }
          else { b.dead = true; break; }
        }
      }
    }

    // 敌方子弹
    for (const b of this.bullets) {
      if (b.owner !== 'enemy' || b.dead) continue;
      let blocked = false;
      for (const o of this.obstacles) {
        if (o.blocks(b)) { b.dead = true; blocked = true; break; }
      }
      if (blocked) continue;
      if (Utils.circleHit(b, player)) {
        player.takeDamage(b.damage, this);
        b.dead = true;
      }
    }
  }

  // ---------- 商店 ----------
  _bindShop() {
    document.getElementById('shop-continue').addEventListener('click', () => {
      Sfx.buy();
      this.closeShop();
    });
  }

  _priceOf(item) {
    const bought = this.shopCounts[item.id] || 0;
    return item.cost + (item.growth || 0) * bought;
  }

  openShop() {
    this.phase = 'shop';
    Input.reset();
    document.getElementById('shop-wave').textContent = this.wave;
    this._refreshShop();
    this.$shop.classList.remove('hidden');
  }

  closeShop() {
    this.$shop.classList.add('hidden');
    this._startWave(this.wave + 1);
  }

  _refreshShop() {
    document.getElementById('shop-coins').textContent = this.coins;
    this.$shopItems.innerHTML = '';

    for (const item of SHOP_ITEMS) {
      const price = this._priceOf(item);
      const owned = item.kind === 'weapon' && this.player.ownedWeapons.has(item.weapon);
      const equipped = item.kind === 'weapon' && this.player.weaponKey === item.weapon;
      const affordable = owned || this.coins >= price;

      const el = document.createElement('div');
      el.className = 'shop-item';
      if (!affordable) el.classList.add('disabled');
      if (owned) el.classList.add('owned');

      let priceText;
      if (equipped) priceText = '装备中';
      else if (owned) priceText = '点击装备';
      else priceText = `${price} 金币`;

      el.innerHTML = `
        <div class="item-name">${item.name}</div>
        <div class="item-desc">${item.desc}</div>
        <div class="item-price">${priceText}</div>
      `;

      el.addEventListener('click', () => this._buy(item, price));
      this.$shopItems.appendChild(el);
    }
  }

  _buy(item, price) {
    if (this.state !== 'playing' || this.phase !== 'shop') return;
    const p = this.player;

    if (item.kind === 'weapon') {
      if (p.ownedWeapons.has(item.weapon)) {
        p.weaponKey = item.weapon;
        Sfx.buy();
      } else if (this.coins >= price) {
        this.coins -= price;
        p.ownedWeapons.add(item.weapon);
        p.weaponKey = item.weapon;
        this.shopCounts[item.id] = (this.shopCounts[item.id] || 0) + 1;
        Sfx.buy();
      } else {
        Sfx.deny();
        return;
      }
    } else {
      if (this.coins < price) { Sfx.deny(); return; }
      this.coins -= price;
      this.shopCounts[item.id] = (this.shopCounts[item.id] || 0) + 1;
      switch (item.kind) {
        case 'hp': p.maxHp += 20; p.hp = p.maxHp; break;
        case 'dmg': p.damageMul += 0.12; break;
        case 'speed': p.speedMul += 0.07; break;
        case 'rate': p.rateMul += 0.08; break;
        case 'heal': p.hp = p.maxHp; break;
      }
      Sfx.buy();
    }
    this._refreshShop();
    this.updateHUD();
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

    ctx.drawImage(this.bgCanvas, 0, 0);

    for (const o of this.obstacles) o.draw(ctx);
    for (const p of this.pickups) p.draw(ctx);
    for (const e of this.enemies) e.draw(ctx);
    if (this.boss) this.boss.draw(ctx);
    if (this.player && !this.player.dead) this.player.draw(ctx);
    for (const b of this.bullets) b.draw(ctx);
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

    // 触屏控件（不参与震屏）
    if (this.state === 'playing' && this.phase === 'fighting' && this.player) {
      Input.drawTouchControls(ctx, this.player.dash.cooldown <= 0 && !this.player.dead);
    }
  }

  // ---------- HUD ----------
  updateHUD() {
    if (!this.player) return;
    const p = this.player;

    this.$hpFill.style.width = ((p.hp / p.maxHp) * 100) + '%';
    this.$hpText.textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;
    this.$wave.textContent = this.wave;
    this.$score.textContent = this.score;
    this.$kills.textContent = this.kills;
    this.$coins.textContent = this.coins;
    this.$weapon.textContent = p.weapon.name;

    if (this.boss) {
      this.$bossFill.style.width = ((this.boss.hp / this.boss.maxHp) * 100) + '%';
    }

    let keyStr = '';
    for (const k of ['rapid', 'multi', 'speed']) {
      if (p.buffs[k] > 0) keyStr += k;
    }
    if (keyStr !== this._lastBuffStr) {
      this._lastBuffStr = keyStr;
      this.$buffs.innerHTML = '';
      for (const k of ['rapid', 'multi', 'speed']) {
        if (p.buffs[k] > 0) {
          const def = PickupTypes[k];
          const el = document.createElement('span');
          el.className = 'buff';
          el.style.borderColor = def.color;
          el.style.color = def.color;
          el.dataset.buff = k;
          this.$buffs.appendChild(el);
        }
      }
    }
    // 只更新文字（保留元素）
    for (const el of this.$buffs.children) {
      const k = el.dataset.buff;
      if (k && p.buffs[k] > 0) {
        el.textContent = `${PickupTypes[k].name} ${p.buffs[k].toFixed(1)}s`;
      }
    }
  }
}
