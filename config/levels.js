// config/levels.js — 20 场巡演赛（Circuit）。本作是"多局比分"赛制，不是关卡地图，
// 因此关卡表表达的是难度递进与场地灯光变体（变体只靠 bg_tint，不额外产图）。
// rivals = 同屏对手数（上限 3，对应参考构建 _SpawnMax=3）；
// aiSpeed / aiAggro 是 AI 推挤与移动的强度倍率。
const looks = {
  house: { bgTint: 0xffffff },   // 老式体育馆暖光
  night: { bgTint: 0x9fb4ff },   // 冷蓝夜场
  gold:  { bgTint: 0xffc46b }    // 金灯大赛
};

const table = [
  { rivals: 1, aiSpeed: 0.60, aiAggro: 0.42, look: "house" },
  { rivals: 1, aiSpeed: 0.66, aiAggro: 0.46, look: "house" },
  { rivals: 1, aiSpeed: 0.72, aiAggro: 0.50, look: "house" },
  { rivals: 1, aiSpeed: 0.78, aiAggro: 0.54, look: "night" },
  { rivals: 1, aiSpeed: 0.82, aiAggro: 0.58, look: "night" },
  { rivals: 1, aiSpeed: 0.86, aiAggro: 0.62, look: "night" },
  { rivals: 2, aiSpeed: 0.80, aiAggro: 0.56, look: "house" },
  { rivals: 2, aiSpeed: 0.84, aiAggro: 0.60, look: "house" },
  { rivals: 2, aiSpeed: 0.88, aiAggro: 0.64, look: "house" },
  { rivals: 2, aiSpeed: 0.92, aiAggro: 0.68, look: "gold" },
  { rivals: 2, aiSpeed: 0.96, aiAggro: 0.72, look: "gold" },
  { rivals: 2, aiSpeed: 1.00, aiAggro: 0.76, look: "gold" },
  { rivals: 3, aiSpeed: 0.88, aiAggro: 0.60, look: "night" },
  { rivals: 3, aiSpeed: 0.92, aiAggro: 0.64, look: "night" },
  { rivals: 3, aiSpeed: 0.96, aiAggro: 0.68, look: "night" },
  { rivals: 3, aiSpeed: 1.00, aiAggro: 0.72, look: "house" },
  { rivals: 3, aiSpeed: 1.04, aiAggro: 0.76, look: "house" },
  { rivals: 3, aiSpeed: 1.08, aiAggro: 0.80, look: "gold" },
  { rivals: 3, aiSpeed: 1.12, aiAggro: 0.84, look: "gold" },
  { rivals: 3, aiSpeed: 1.18, aiAggro: 0.90, look: "gold" }
];

export const LEVELS = table.map((lv, i) => ({
  tier: i + 1,
  ...lv,
  bgTint: looks[lv.look].bgTint,
  coins: 12 + i * 3,                 // 每拿 1 分的奖金随场次上浮
  label: `Circuit ${i + 1}`
}));

export const levelAt = (i) => LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i))];
export const CIRCUIT_LENGTH = LEVELS.length;
