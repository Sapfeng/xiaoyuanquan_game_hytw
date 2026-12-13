// 武器与商店配置
const WEAPONS = {
  pistol: {
    name: '手枪', damage: 26, speed: 560, bulletR: 4, cooldown: 0.26,
    pellets: 1, spread: 0, pierce: 0, color: '#ffe08a', cost: 0,
    desc: '均衡可靠的基础武器'
  },
  smg: {
    name: '冲锋枪', damage: 14, speed: 660, bulletR: 3, cooldown: 0.095,
    pellets: 1, spread: 0.06, pierce: 0, color: '#8ad6ff', cost: 70,
    desc: '高射速，持续压制'
  },
  shotgun: {
    name: '霰弹枪', damage: 15, speed: 540, bulletR: 3.5, cooldown: 0.72,
    pellets: 6, spread: 0.36, pierce: 0, color: '#ffb46a', cost: 90,
    desc: '六发散射，近身致命'
  },
  rifle: {
    name: '狙击枪', damage: 95, speed: 1150, bulletR: 5, cooldown: 0.9,
    pellets: 1, spread: 0, pierce: 2, color: '#ff6ad6', cost: 150,
    desc: '超高伤害，可穿透 2 个敌人'
  }
};

const SHOP_ITEMS = [
  { id: 'weapon:smg', kind: 'weapon', weapon: 'smg', name: '冲锋枪', desc: '高射速，持续压制', cost: 70 },
  { id: 'weapon:shotgun', kind: 'weapon', weapon: 'shotgun', name: '霰弹枪', desc: '六发散射，近身致命', cost: 90 },
  { id: 'weapon:rifle', kind: 'weapon', weapon: 'rifle', name: '狙击枪', desc: '超高伤害，穿透 2 个', cost: 150 },
  { id: 'up:hp', kind: 'hp', name: '强健体魄', desc: '最大生命 +20 并回满', cost: 45, growth: 20 },
  { id: 'up:dmg', kind: 'dmg', name: '火力强化', desc: '子弹伤害 +12%', cost: 50, growth: 25 },
  { id: 'up:spd', kind: 'speed', name: '轻装疾行', desc: '移动速度 +7%', cost: 40, growth: 20 },
  { id: 'up:rate', kind: 'rate', name: '快速装填', desc: '射速 +8%', cost: 55, growth: 25 },
  { id: 'heal', kind: 'heal', name: '急救包', desc: '立即回满生命', cost: 35, growth: 0 }
];
