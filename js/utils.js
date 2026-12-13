// 通用工具函数
const Utils = {
  rand(min, max) { return Math.random() * (max - min) + min; },
  randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; },
  choice(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
  clamp(v, min, max) { return Math.max(min, Math.min(max, v)); },
  lerp(a, b, t) { return a + (b - a) * t; },

  dist(ax, ay, bx, by) {
    const dx = ax - bx, dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  },
  dist2(ax, ay, bx, by) {
    const dx = ax - bx, dy = ay - by;
    return dx * dx + dy * dy;
  },
  angleTo(ax, ay, bx, by) {
    return Math.atan2(by - ay, bx - ax);
  },

  // 圆与圆碰撞
  circleHit(a, b) {
    const r = a.radius + b.radius;
    return this.dist2(a.x, a.y, b.x, b.y) <= r * r;
  },

  // 带法向量的圆-圆重叠，返回 {nx, ny, overlap} 或 null
  circleOverlap(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const d2 = dx * dx + dy * dy;
    const r = a.radius + b.radius;
    if (d2 > r * r) return null;
    const d = Math.sqrt(d2) || 0.0001;
    return { nx: dx / d, ny: dy / d, overlap: r - d };
  },

  // 点是否在圆内
  pointInCircle(px, py, cx, cy, r) {
    return this.dist2(px, py, cx, cy) <= r * r;
  }
};
