// src/main.js — 启动：域名锁 → 逐帧清单 → Phaser 初始化（横屏 16:9 等比铺满）
// 引擎来自线上 <script src="https://pipygames.com/lib/phaser.4.2.1.min.js">，是 UMD，
// 只挂 window.Phaser，没有 ESM 默认导出：禁止 import Phaser from "phaser"。
const Phaser = window.Phaser;
if (!Phaser) {
  const tip = document.getElementById("boot-tip");
  if (tip) tip.textContent = "Engine failed to load (phaser.4.2.1.min.js)";
  throw new Error("Phaser 未加载：检查 index.html 是否引入线上引擎脚本");
}

import("core/domainlock.js").then(async ({ enforceDomainLock }) => {
  enforceDomainLock();                                    // 非授权域名：3 秒后跳 pipygames.com

  const { GAME } = await import("config/game.config.js");
  const { UI } = await import("ui/ui.js");
  const { MainScene } = await import("game/main.js");
  const { ensureMeta } = await import("core/share.js");
  const { whenReady } = await import("core/ads.js");
  const { resumeContext } = await import("core/audio.js");

  ensureMeta({
    title: document.title.replace(" | pipygames.com", ""),
    description: document.querySelector('meta[name="description"]')?.content || "",
    image: "poster.jpg"
  });

  UI.init();
  UI.bootProgress(0.02);

  const res = await fetch(GAME.frames.manifest);
  const frameManifest = await res.json();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game-root",
    backgroundColor: "#140d07",                       // 仅作画布底色，画面内容由背景图铺满（红线 8）
    width: GAME.design.width,
    height: GAME.design.height,
    scale: {
      mode: Phaser.Scale.FIT,                         // 等比铺满视口：PC 与移动端共用同一设计分辨率
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    physics: { default: "arcade", arcade: { gravity: { y: GAME.play.gravity }, debug: false } },  // debug 必须 false
    render: { antialias: true, roundPixels: false },
    fullscreenTarget: document.getElementById("stage")
  });

  // 逐帧清单在启动前已取到，写进 registry 供 MainScene 使用
  game.registry.set("frameManifest", frameManifest);
  game.scene.add("main", MainScene, false, { frameManifest });
  game.scene.start("main");

  // 首次交互解锁 WebAudio（浏览器自动播放策略）
  const unlock = () => { resumeContext(); document.removeEventListener("pointerdown", unlock); };
  document.addEventListener("pointerdown", unlock);

  whenReady().then((ok) => { if (!ok) console.warn("[boot] pipysdk 未就绪，广告按钮自动隐藏"); });
});
