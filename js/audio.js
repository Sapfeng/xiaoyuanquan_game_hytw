// 程序化音效（WebAudio 合成，无需音频资源）
const Sfx = {
  ctx: null,
  master: null,
  enabled: true,
  _noiseBuf: null,

  init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { this.enabled = false; return; }
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.ctx.destination);
    this._buildNoise();
  },

  _ensure() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return !!this.ctx;
  },

  _buildNoise() {
    const len = this.ctx.sampleRate * 0.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
  },

  toggle() {
    this.enabled = !this.enabled;
    if (this.master) this.master.gain.value = this.enabled ? 0.32 : 0;
    return this.enabled;
  },

  _tone(freq, dur, type = 'square', vol = 0.5, slideTo = null, delay = 0) {
    if (!this.enabled || !this._ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  _noise(dur, vol = 0.5, filterFreq = 1200, delay = 0) {
    if (!this.enabled || !this._ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(filterFreq, t0);
    filt.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreq * 0.25), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filt).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  },

  shoot(weapon) {
    switch (weapon) {
      case 'smg':
        this._tone(680, 0.05, 'square', 0.18, 320);
        this._noise(0.05, 0.18, 3000);
        break;
      case 'shotgun':
        this._tone(180, 0.14, 'sawtooth', 0.3, 60);
        this._noise(0.16, 0.42, 1800);
        break;
      case 'rifle':
        this._tone(1100, 0.16, 'square', 0.3, 140);
        this._noise(0.18, 0.35, 4200);
        break;
      default: // pistol
        this._tone(760, 0.07, 'square', 0.24, 260);
        this._noise(0.07, 0.2, 2600);
    }
  },

  hit() { this._noise(0.06, 0.22, 2600); },
  kill() {
    this._tone(220, 0.12, 'sawtooth', 0.26, 90);
    this._noise(0.16, 0.3, 1400);
  },
  explosion() {
    this._noise(0.45, 0.6, 900);
    this._tone(90, 0.4, 'sawtooth', 0.4, 30);
  },
  hurt() {
    this._tone(180, 0.22, 'sawtooth', 0.45, 70);
    this._noise(0.12, 0.25, 700);
  },
  pickup() {
    this._tone(620, 0.08, 'triangle', 0.3);
    this._tone(920, 0.12, 'triangle', 0.28, null, 0.07);
  },
  buy() {
    this._tone(780, 0.07, 'triangle', 0.3);
    this._tone(1180, 0.12, 'triangle', 0.26, null, 0.07);
  },
  deny() { this._tone(180, 0.14, 'square', 0.25, 120); },
  wave() {
    this._tone(330, 0.16, 'triangle', 0.3);
    this._tone(440, 0.18, 'triangle', 0.3, null, 0.12);
    this._tone(660, 0.26, 'triangle', 0.28, null, 0.26);
  },
  boss() {
    this._tone(70, 0.9, 'sawtooth', 0.5, 45);
    this._noise(0.7, 0.4, 500);
  },
  dash() { this._noise(0.16, 0.22, 1800); },
  gameover() {
    this._tone(320, 0.4, 'sawtooth', 0.35, 120);
    this._tone(160, 0.7, 'sawtooth', 0.35, 50, 0.28);
  }
};
