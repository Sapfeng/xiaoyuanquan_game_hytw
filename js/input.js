// 输入管理：键盘 + 鼠标 + 触屏虚拟摇杆
const Input = {
  keys: {},
  mouse: { x: 0, y: 0, down: false },
  isTouch: false,
  joy: { active: false, id: null, baseX: 0, baseY: 0, curX: 0, curY: 0, vx: 0, vy: 0 },
  dashPressed: false,
  aimTouchId: null,
  _canvas: null,

  init(canvas) {
    this._canvas = canvas;
    this.keys = {};
    this.mouse = { x: canvas.width / 2, y: canvas.height / 2, down: false };
    this.isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'Space') e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

    canvas.addEventListener('mousemove', (e) => this._updateMouse(e));
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) { this.mouse.down = true; this._updateMouse(e); }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.down = false;
    });

    if (this.isTouch) {
      canvas.addEventListener('touchstart', (e) => this._onTouchStart(e), { passive: false });
      canvas.addEventListener('touchmove', (e) => this._onTouchMove(e), { passive: false });
      canvas.addEventListener('touchend', (e) => this._onTouchEnd(e), { passive: false });
      canvas.addEventListener('touchcancel', (e) => this._onTouchEnd(e), { passive: false });
    }
  },

  // ---------- 坐标换算 ----------
  _toCanvas(clientX, clientY) {
    const rect = this._canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (this._canvas.width / rect.width),
      y: (clientY - rect.top) * (this._canvas.height / rect.height)
    };
  },

  _updateMouse(e) {
    const p = this._toCanvas(e.clientX, e.clientY);
    this.mouse.x = p.x;
    this.mouse.y = p.y;
  },

  // ---------- 触屏 ----------
  dashButton() {
    return { x: this._canvas.width - 76, y: this._canvas.height - 76, r: 40 };
  },

  _onTouchStart(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const p = this._toCanvas(t.clientX, t.clientY);
      const db = this.dashButton();
      if (Utils.pointInCircle(p.x, p.y, db.x, db.y, db.r)) {
        this.dashPressed = true;
        continue;
      }
      // 左半屏：摇杆
      if (p.x < this._canvas.width * 0.5 && !this.joy.active) {
        this.joy.active = true;
        this.joy.id = t.identifier;
        this.joy.baseX = p.x;
        this.joy.baseY = p.y;
        this.joy.curX = p.x;
        this.joy.curY = p.y;
        this.joy.vx = 0;
        this.joy.vy = 0;
      } else {
        // 右半屏：瞄准 + 射击
        this.aimTouchId = t.identifier;
        this.mouse.x = p.x;
        this.mouse.y = p.y;
        this.mouse.down = true;
      }
    }
  },

  _onTouchMove(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const p = this._toCanvas(t.clientX, t.clientY);
      if (this.joy.active && t.identifier === this.joy.id) {
        this.joy.curX = p.x;
        this.joy.curY = p.y;
        const maxR = 56;
        let dx = p.x - this.joy.baseX;
        let dy = p.y - this.joy.baseY;
        const len = Math.hypot(dx, dy);
        if (len > maxR) {
          // 摇杆底座跟随，实现"拖动式"手感
          this.joy.baseX = p.x - (dx / len) * maxR;
          this.joy.baseY = p.y - (dy / len) * maxR;
          dx = (dx / len) * maxR;
          dy = (dy / len) * maxR;
        }
        this.joy.vx = dx / maxR;
        this.joy.vy = dy / maxR;
      } else if (t.identifier === this.aimTouchId) {
        this.mouse.x = p.x;
        this.mouse.y = p.y;
      }
    }
  },

  _onTouchEnd(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === this.joy.id) {
        this.joy.active = false;
        this.joy.id = null;
        this.joy.vx = 0;
        this.joy.vy = 0;
      }
      if (t.identifier === this.aimTouchId) {
        this.aimTouchId = null;
        this.mouse.down = false;
      }
    }
  },

  // ---------- 查询 ----------
  isDown(code) { return !!this.keys[code]; },

  // 返回归一化移动向量 {x, y}
  moveVec() {
    let dx = 0, dy = 0;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) dy -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) dy += 1;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) dx -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      return { x: dx / len, y: dy / len };
    }
    // 摇杆
    if (this.joy.active) {
      const len = Math.hypot(this.joy.vx, this.joy.vy);
      if (len > 0.12) {
        const mag = Math.min(1, len);
        return { x: (this.joy.vx / len) * mag, y: (this.joy.vy / len) * mag };
      }
    }
    return { x: 0, y: 0 };
  },

  consumeDash() {
    if (this.dashPressed) { this.dashPressed = false; return true; }
    return false;
  },

  // ---------- 触屏控件绘制 ----------
  drawTouchControls(ctx, dashReady) {
    if (!this.isTouch) return;

    // 摇杆
    if (this.joy.active) {
      const j = this.joy;
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(j.baseX, j.baseY, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#ffd27a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(j.baseX, j.baseY, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd27a';
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(j.baseX + j.vx * 56, j.baseY + j.vy * 56, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 冲刺按钮
    const db = this.dashButton();
    ctx.globalAlpha = dashReady ? 0.85 : 0.3;
    ctx.beginPath();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.arc(db.x, db.y, db.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dashReady ? '#ffd27a' : '#6a5a3a';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = dashReady ? '#ffd27a' : '#8a7a5a';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('冲刺', db.x, db.y);
    ctx.globalAlpha = 1;
  },

  reset() {
    this.mouse.down = false;
    this.dashPressed = false;
    this.joy.active = false;
    this.joy.id = null;
    this.joy.vx = this.joy.vy = 0;
    this.aimTouchId = null;
  }
};
