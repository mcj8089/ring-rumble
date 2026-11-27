// config/game.config.js — 数值、身份、资产表唯一来源。
// 玩法事实来自 .analysis/source-facts.md：标 [F] 的取自参考构建的字符串常量/行为脚本，
// 标 [S] 的是编译后被压掉的常量，按手感复原的推测基线，不声称 1:1 原值。
export const GAME = {
  id: "ring-rumble",
  name: "Ring Rumble",
  nameZh: "擂台乱斗",
  slug: "ring-rumble",
  version: "1.0.0",

  // 横屏 16:9 铺满，禁止 9:16 竖屏
  design: { width: 1280, height: 720, aspect: 16 / 9 },

  theme: { hue: 26, accent: null },
  levelsFile: "levels.js",

  frames: {
    dir: "assets/images/frames/",
    manifest: "assets/images/frame-manifest.json",
    canvas: 320,
    baseline: 16
  },

  images: {
    bg: "assets/images/bg_crowd.jpg",
    mat: "assets/images/ring_mat.png",
    ropes: "assets/images/ring_ropes.png"
  },

  audio: {
    dir: "assets/audio/",
    master: 0.8,
    music: "bgm_fight",
    files: [
      "bgm_fight.wav",
      "sfx_gong.wav",
      "sfx_ko.wav",
      "sfx_hit1.wav",
      "sfx_hit2.wav",
      "sfx_attack_left.wav",
      "sfx_attack_right.wav",
      "sfx_fight.wav",
      "sfx_win.wav",
      "sfx_lose.wav",
      "sfx_round1.wav",
      "sfx_ui_click.wav",
      "sfx_ui_confirm.wav"
    ]
  },

  play: {
    gravity: 980,              // [S] Box2D 世界的重力标度
    moveSpeed: 210,            // [S] ApplyForce 行为 _Force 默认 10 的手感换算
    jumpSpeed: 430,            // [S] "Hold down jump" 的蓄力起跳
    shoveRange: 150,           // [S] 甩臂命中半径
    shoveImpulse: 560,         // [S] 命中冲量
    shoveCooldownMs: 380,      // [S] 单臂冷却
    shoveActiveMs: 150,        // 甩击动画第 3 帧进入判定
    stunMs: 360,               // 受击硬直
    knockDrag: 520,            // 被推后的减速，让冲量看得出"滑出去"
    guardMul: 0.55,            // 按住 ↓ 下蹲时的推挤减免
    pointsToWin: 3,            // [F] "First to 3 Wins"
    maxRivals: 3,              // [F] _SpawnMax=3
    warmupMs: 1200,            // [F] runLater(1200, ...) 对手开局预热
    respawnMs: 1200,
    playerRespawnMs: 900,

    ring: {
      cx: 640,                 // 擂台中心
      feetY: 532,              // 台面上站立基线
      matY: 468,               // 台面贴图顶部
      halfWidth: 430,          // 可站立半宽，超出即掉台
      outDepth: 150            // 掉到 feetY + 150 判定出圈
    },

    sprite: { scale: 0.56, bodyW: 72, bodyH: 210, bodyOffsetX: 124, bodyOffsetY: 110 },
    ropeSway: 0.0174,          // [F] setAngle(0.0174*_rotate)
    coinsPerPoint: 12,
    storageKey: "ringrumble.v1"
  }
};
