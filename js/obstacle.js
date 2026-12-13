// 荒野场景障碍物（不可破坏的岩石）
class Obstacle {
  constructor(x, y, radius) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.bump = 1 + (100 - radius) / 260; // 半径越小，凸起越明显
    // 预生成不规则形状顶点
    this.points = [];
    const n = Utils.randInt(8, 11);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = radius * (0.84 + Math.random() * 0.22);
      this.points.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    this.hue = Utils.randInt(24, 34);
    this.light = Utils.randInt(24, 34);
  }

  // 将实体推出障碍（实体需有 x/y/radius），返回是否发生碰撞
  resolve(entity) {
    const o = Utils.circleOverlap(this, entity);
    if (!o) return false;
    entity.x -= o.nx * o.overlap;
    entity.y -= o.ny * o.overlap;
    return true;
  }

  blocks(bullet) {
    return Utils.pointInCircle(bullet.x, bullet.y, this.x, this.y, this.radius);
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // 阴影
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(4, 6, this.radius * 0.95, this.radius * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();

    // 石体
    ctx.beginPath();
    const pts = this.points;
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = `hsl(${this.hue}, 18%, ${this.light}%)`;
    ctx.fill();
    ctx.strokeStyle = `hsl(${this.hue}, 20%, ${Math.max(10, this.light - 14)}%)`;
    ctx.lineWidth = 2;
    ctx.stroke();

    // 顶部高光
    ctx.beginPath();
    ctx.moveTo(pts[0].x * 0.55, pts[0].y * 0.55);
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].y < 0) ctx.lineTo(pts[i].x * 0.55, pts[i].y * 0.55);
    }
    ctx.closePath();
    ctx.fillStyle = `hsla(${this.hue}, 25%, ${this.light + 14}%, 0.5)`;
    ctx.fill();

    ctx.restore();
  }
}
