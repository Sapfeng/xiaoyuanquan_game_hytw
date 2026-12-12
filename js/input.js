// 键鼠输入管理（单例）
const Input = {
  keys: {},
  mouse: { x: 0, y: 0, down: false },
  _canvas: null,

  init(canvas) {
    this._canvas = canvas;
    this.keys = {};
    this.mouse = { x: canvas.width / 2, y: canvas.height / 2, down: false };

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      // 阻止空格滚动页面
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
    // 触屏：按下/移动当作鼠标
    canvas.addEventListener('touchstart', (e) => {
      this.mouse.down = true;
      this._updateTouch(e.touches[0]);
      e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      this._updateTouch(e.touches[0]);
      e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchend', () => { this.mouse.down = false; });
  },

  _updateMouse(e) {
    const rect = this._canvas.getBoundingClientRect();
    const scaleX = this._canvas.width / rect.width;
    const scaleY = this._canvas.height / rect.height;
    this.mouse.x = (e.clientX - rect.left) * scaleX;
    this.mouse.y = (e.clientY - rect.top) * scaleY;
  },
  _updateTouch(t) {
    const rect = this._canvas.getBoundingClientRect();
    const scaleX = this._canvas.width / rect.width;
    const scaleY = this._canvas.height / rect.height;
    this.mouse.x = (t.clientX - rect.left) * scaleX;
    this.mouse.y = (t.clientY - rect.top) * scaleY;
  },

  isDown(code) { return !!this.keys[code]; }
};
