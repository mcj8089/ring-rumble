// src/game/main.js — 唯一场景：擂台推挤。
// 事实依据（.analysis/source-facts.md）：角色 = 躯干 + 两条可甩手臂；移动靠持续推力；
// 甩人靠 Z / X 两次手臂动作；同屏最多 3 对手；先到 3 分获胜；出圈即减员。
// 表现层全部逐帧 PNG（src/core/animator.js），禁止两张静止图来回切。
import { GAME } from "config/game.config.js";
import { levelAt, CIRCUIT_LENGTH } from "config/levels.js";
import { t } from "core/i18n.js";
import { UI, iconBtn } from "ui/ui.js";
import { preloadFrames, createAnims, Animator, makeSprite, playFx } from "core/animator.js";
import { bindKeys, detectTouch } from "game/input.js";
import { sfx, musicStart, loadAudio, muteAll, unmuteAll, resumeContext } from "core/audio.js";
import {
  bindGamePause, runStart, levelCleared, runFail, rewarded, canShow, AdPlacement, track
} from "core/ads.js";
import { DEPTH, applyTheme, tintBackground } from "art/theme.js";

const ACTIONS = {
  left: ["LEFT", "A"],
  right: ["RIGHT", "D"],
  up: ["UP", "W"],
  guard: ["DOWN", "S"],
  shoveF: ["Z"],
  shoveB: ["X"]
};

const RIVAL_CHARS = ["rival", "rival2", "rival"];

const store = {
  read() {
    try { return JSON.parse(localStorage.getItem(GAME.play.storageKey) || "{}") || {}; }
    catch { return {}; }
  },
  write(patch) {
    try { localStorage.setItem(GAME.play.storageKey, JSON.stringify({ ...store.read(), ...patch })); }
    catch { /* 隐私模式忽略 */ }
  }
};

export class MainScene extends Phaser.Scene {
  constructor() { super("main"); }

  init(data) {
    // 逐帧清单来自启动器：scene data 优先，registry 兜底（Phaser 4 的 add(key, scene, autoStart, data) 传参不稳定）
    this.frameManifest = data?.frameManifest || this.registry.get("frameManifest");
    if (!this.frameManifest) throw new Error("[main] 缺少 frameManifest，检查 src/main.js 是否写入 registry");
    this.phase = "boot";                 // boot | menu | play | paused | over
    this.tierIndex = 0;
    this.score = { red: 0, blue: 0 };
    this.purse = Number(store.read().purse) || 0;
    this.best = Number(store.read().best) || 0;
    this.tutorialDone = !!store.read().tutorialDone;
    this.earned = 0;
    this.reviveUsed = false;
    this.muted = false;
    this.tutStep = null;
    this.fighters = [];
    this.rivals = [];
    this.colliders = [];
  }

  preload() {
    this.load.on("progress", (p) => UI.bootProgress(p));
    preloadFrames(this, this.frameManifest);
    this.load.image("bg", GAME.images.bg);
    this.load.image("mat", GAME.images.mat);
    this.load.image("ropes", GAME.images.ropes);
  }

  create() {
    applyTheme(GAME.theme.hue);
    UI.init();

    this.bg = this.add.image(GAME.design.width / 2, GAME.design.height / 2, "bg")
      .setDisplaySize(GAME.design.width, GAME.design.height).setDepth(DEPTH.bg);
    this.mat = this.add.image(GAME.play.ring.cx, GAME.play.ring.matY, "mat")
      .setOrigin(0.5, 0).setDepth(DEPTH.mat);
    this.ropes = this.add.image(GAME.play.ring.cx, GAME.play.ring.feetY, "ropes")
      .setOrigin(0.5, 1).setDepth(DEPTH.ropes).setScale(0.94);

    // 绳子逐帧摆动（参考构建：setAngle(0.0174*_rotate)）
    this.tweens.add({
      targets: this.ropes,
      angle: { from: -GAME.play.ropeSway * 60, to: GAME.play.ropeSway * 60 },
      duration: 2200, yoyo: true, repeat: -1, ease: "Sine.easeInOut"
    });

    this.anim = new Animator(this, this.frameManifest);
    createAnims(this, this.frameManifest);

    this.keys = bindKeys(this, ACTIONS);
    this.isTouch = detectTouch();
    if (this.isTouch) {
      UI.touchControls({
        onDown: (a) => this.keys.setTouch(a, true),
        onUp: (a) => this.keys.setTouch(a, false)
      });
    }

    bindGamePause(
      () => { if (this.phase === "play") { this.phase = "paused"; this.physics.pause(); } },
      () => { if (this.phase === "paused") { this.phase = "play"; this.physics.resume(); } },
      muteAll, unmuteAll
    );

    loadAudio().then(() => {
      this.audioReady = true;
      if (this.phase === "play") musicStart(GAME.audio.music, { loop: true, volume: 0.32 });
    });

    UI.bootDone();
    this.showMenu();
  }

  // ── 菜单 ────────────────────────────────────────────────────────────────
  showMenu() {
    this.phase = "menu";
    this.setKeys(true);
    this.buildFighters(1);
    this.physics.pause();
    this.fighters.forEach((f) => this.anim.play(f.sp, f.char, "idle"));
    UI.hudHide();
    this.renderMenu();
    this.bindCorner("menu");
  }

  /** 只重画菜单面板：从玩法/分享返回时用，避免重建角色造成闪跳 */
  renderMenu() {
    UI.menu({
      best: this.best,
      onPlay: () => this.startCircuit(this.best > 1 ? Math.min(this.best - 1, CIRCUIT_LENGTH - 1) : 0),
      onHelp: () => this.helpPanel(),
      onShare: () => this.sharePanel()
    });
    this.bindCorner("menu");
  }

  // 主按钮行只放核心动作；暂停 / 声音 / 分享 / 玩法 一律走右上角图标
  bindCorner(mode = "play") {
    if (mode === "menu") {
      UI.corner([
        iconBtn("help", "ui.help", () => this.helpPanel()),
        iconBtn(this.muted ? "muted" : "sound", this.muted ? "ui.muted" : "ui.mute", () => this.toggleMute()),
        iconBtn("share", "ui.share", () => this.sharePanel())
      ]);
      return;
    }
    UI.corner([
      iconBtn("pause", "ui.pause", () => this.pauseGame()),
      iconBtn(this.muted ? "muted" : "sound", this.muted ? "ui.muted" : "ui.mute", () => this.toggleMute()),
      iconBtn("share", "ui.share", () => this.sharePanel())
    ]);
  }

  helpPanel() {
    const from = this.phase;
    if (from === "play") { this.phase = "paused"; this.physics.pause(); }
    this.setKeys(false);
    UI.helpPanel({ onClose: () => {
      this.setKeys(true);
      UI.closeModals();
      if (from === "play") { this.phase = "play"; this.physics.resume(); }
      else if (from === "menu") { this.renderMenu(); }
    } });
  }

  sharePanel() {
    const from = this.phase;
    if (from === "play") { this.phase = "paused"; this.physics.pause(); }
    this.setKeys(false);
    UI.sharePanel({
      canvas: this.game.canvas,
      score: String(this.purse),
      onClose: () => {
        this.setKeys(true);
        UI.closeModals();
        if (from === "play") { this.phase = "play"; this.physics.resume(); }
        else if (from === "menu") { this.renderMenu(); }
      }
    });
  }

  /**
   * 面板打开时关掉 Phaser 的键盘捕获：
   * A/S/D 等已被 addKey 捕获，会 preventDefault，导致分享面板昵称框打不出这几个字母。
   */
  setKeys(on) {
    if (this.input?.keyboard) this.input.keyboard.enabled = on;
  }

  pauseGame() {
    if (this.phase !== "play") return;
    this.phase = "paused";
    this.physics.pause();
    this.setKeys(false);
    sfx("sfx_ui_click", { volume: 0.8 });
    UI.pause({
      onResume: () => this.resumeGame(),
      onMenu: () => this.showMenu()
    });
  }

  resumeGame() {
    this.phase = "play";
    this.physics.resume();
    this.setKeys(true);
    UI.closeModals();
    sfx("sfx_ui_confirm", { volume: 0.7 });
  }

  toggleMute() {
    this.muted = !this.muted;
    this.muted ? muteAll() : unmuteAll();
    this.bindCorner(this.phase === "menu" ? "menu" : "play");
  }

  // ── 一场比赛 ────────────────────────────────────────────────────────────
  startCircuit(tier) {
    resumeContext();
    this.tierIndex = Math.max(0, Math.min(CIRCUIT_LENGTH - 1, tier));
    this.level = levelAt(this.tierIndex);
    this.score = { red: 0, blue: 0 };
    this.earned = 0;
    this.reviveUsed = false;
    this.phase = "play";
    this.tutStep = null;
    this.setKeys(true);
    UI.closeModals();
    UI.closeGuide();
    tintBackground(this.bg, this.level.bgTint);
    UI.hud();
    UI.hudUpdate({ ...this.score, tier: this.level.tier, total: CIRCUIT_LENGTH, coins: this.purse });
    this.buildFighters(this.level.rivals);
    this.physics.resume();
    sfx("sfx_gong", { volume: 0.8 });
    if (this.audioReady) musicStart(GAME.audio.music, { loop: true, volume: 0.32 });
    this.warmupUntil = this.time.now + GAME.play.warmupMs;
    runStart({ tier: this.level.tier, rivals: this.level.rivals });
    this.bindCorner();
    if (!this.tutorialDone && this.tierIndex === 0) this.startTutorial();
  }

  buildFighters(rivalCount) {
    this.colliders.forEach((c) => c.destroy());
    this.colliders = [];
    this.fighters.forEach((f) => f.sp?.destroy());
    this.fighters = [];
    this.rivals = [];

    const ring = GAME.play.ring;
    this.player = this.spawnFighter("hero", "red", ring.cx - 190, true);
    for (let i = 0; i < rivalCount; i++) {
      const x = ring.cx + 150 + i * 120;
      this.rivals.push(this.spawnFighter(RIVAL_CHARS[i % RIVAL_CHARS.length], "blue", x, false));
    }
    this.fighters = [this.player, ...this.rivals];
    for (let i = 0; i < this.fighters.length; i++) {
      for (let j = i + 1; j < this.fighters.length; j++) {
        this.colliders.push(this.physics.add.collider(this.fighters[i].sp, this.fighters[j].sp));
      }
    }
    if (this.phase === "play") this.anim.play(this.player.sp, "hero", "idle");
  }

  spawnFighter(char, side, x, isPlayer) {
    const ring = GAME.play.ring;
    const sp = makeSprite(this, this.frameManifest, char, x, ring.feetY);
    sp.setOrigin(0.5, 1).setDepth(DEPTH.fighter);
    this.physics.add.existing(sp);
    sp.body.setSize(GAME.play.sprite.bodyW, GAME.play.sprite.bodyH, false);
    sp.body.setOffset(GAME.play.sprite.bodyOffsetX, GAME.play.sprite.bodyOffsetY);
    sp.body.setCollideWorldBounds(false);
    sp.body.setBounce(0);
    sp.setScale(GAME.play.sprite.scale);        // 先设 body 再缩放，Body 每帧按 scale 同步包围盒
    const f = {
      char, side, sp, isPlayer: !!isPlayer,
      // 出生即面对擂台中间：红方在左、朝右；蓝方在右、朝左
      facing: x < ring.cx ? 1 : -1,
      grounded: true, guard: false,
      stunUntil: 0, lastShove: { F: 0, B: 0 },
      out: false, aiNextShove: 0
    };
    this.face(f);                               // 先摆好朝向再进场，避免开局两人同向
    return f;
  }

  // ── 每帧 ────────────────────────────────────────────────────────────────
  update(time) {
    if (this.phase !== "play") return;
    this.controlPlayer(time);
    this.rivals.forEach((r) => this.controlAI(r, time));
    this.fighters.forEach((f) => this.applyFloor(f));
    this.checkRingOut();
    this.tutorialTick();
    this.keys.endFrame();
  }

  controlPlayer(time) {
    const p = this.player;
    if (!p || p.out) return;
    if (time < p.stunUntil) return;
    const k = this.keys;
    const dir = (k.isDown("right") ? 1 : 0) - (k.isDown("left") ? 1 : 0);
    p.guard = k.isDown("guard");

    if (dir !== 0) {
      p.facing = dir;
      p.sp.body.setVelocityX(dir * GAME.play.moveSpeed);
      if (p.grounded) this.anim.play(p.sp, "hero", "walk");
    } else {
      p.sp.body.setVelocityX(0);
      if (p.grounded && this.anim.current(p.sp) !== "shove") this.anim.play(p.sp, "hero", "idle");
    }

    if (k.justPressed("up") && p.grounded) {
      p.sp.body.setVelocityY(-GAME.play.jumpSpeed);
      p.grounded = false;
    }
    if (k.justPressed("shoveF")) this.tryShove(p, p.facing, "F");
    if (k.justPressed("shoveB")) this.tryShove(p, -p.facing, "B");
    this.face(p);
  }

  controlAI(r, time) {
    if (r.out) return;
    if (time < r.stunUntil || time < this.warmupUntil) return;
    const ring = GAME.play.ring;
    const target = this.player && !this.player.out ? this.player : null;
    if (!target) return;
    const dx = target.sp.x - r.sp.x;
    const nearEdge = Math.abs(r.sp.x - ring.cx) > ring.halfWidth - 80;
    let dir = 0;
    if (nearEdge) dir = -Math.sign(r.sp.x - ring.cx);           // 先回台中央，避免自己掉下去
    else if (Math.abs(dx) > 108) dir = Math.sign(dx);
    r.facing = dx >= 0 ? 1 : -1;

    if (dir !== 0) {
      r.sp.body.setVelocityX(dir * GAME.play.moveSpeed * this.level.aiSpeed);
      this.anim.play(r.sp, r.char, "walk");
    } else {
      r.sp.body.setVelocityX(0);
      this.anim.play(r.sp, r.char, "idle");
      if (Math.abs(dx) <= GAME.play.shoveRange && time > r.aiNextShove) {
        r.aiNextShove = time + 780 + Math.random() * 620;
        if (Math.random() < this.level.aiAggro) this.tryShove(r, r.facing, "F");
      }
    }
    this.face(r);
  }

  face(f) { f.sp.setFlipX(f.facing < 0); }

  applyFloor(f) {
    if (f.out) return;
    const ring = GAME.play.ring;
    const within = Math.abs(f.sp.x - ring.cx) <= ring.halfWidth;
    if (within && f.sp.y >= ring.feetY && f.sp.body.velocity.y >= 0) {
      f.sp.y = ring.feetY;
      f.sp.body.setVelocityY(0);
      if (!f.grounded) f.grounded = true;
    } else {
      f.grounded = false;
    }
  }

  // ── 甩臂与命中 ──────────────────────────────────────────────────────────
  tryShove(f, dirSign, arm) {
    const now = this.time.now;
    if (now - f.lastShove[arm] < GAME.play.shoveCooldownMs) return;
    f.lastShove[arm] = now;
    this.anim.play(f.sp, f.char, "shove", { force: true, restart: true });
    sfx(arm === "F" ? "sfx_attack_left" : "sfx_attack_right", { volume: 0.75, rate: 1.04 });
    this.time.delayedCall(GAME.play.shoveActiveMs, () => this.resolveShove(f, dirSign));
  }

  resolveShove(f, dirSign) {
    if (f.out) return;
    for (const o of this.fighters) {
      if (o === f || o.out || o.side === f.side) continue;
      const dx = o.sp.x - f.sp.x;
      if (Math.sign(dx) !== Math.sign(dirSign) || Math.abs(dx) > GAME.play.shoveRange) continue;
      if (Math.abs(o.sp.y - f.sp.y) > 150) continue;
      this.applyHit(o, dirSign);
    }
  }

  applyHit(o, dirSign) {
    const now = this.time.now;
    o.stunUntil = now + GAME.play.stunMs;
    o.sp.body.setVelocityX(dirSign * GAME.play.shoveImpulse * (o.guard ? GAME.play.guardMul : 1));
    o.sp.body.setVelocityY(-70);
    o.sp.body.setDragX(GAME.play.knockDrag);
    o.grounded = false;
    this.anim.play(o.sp, o.char, "hit", { force: true, restart: true });
    playFx(this, "shock", o.sp.x + dirSign * 26, o.sp.y - 92, { scale: 0.5, depth: DEPTH.fx });
    this.cameras.main.shake(90, 0.006);
    sfx(Math.random() < 0.5 ? "sfx_hit1" : "sfx_hit2", { volume: 0.9 });
    this.tweens.add({ targets: this.ropes, angle: dirSign * 1.6, duration: 150, yoyo: true, ease: "Sine.easeOut" });
    track("shove_hit", { tier: this.level.tier });
    this.time.delayedCall(GAME.play.stunMs, () => {
      if (!o.out) { o.sp.body.setDragX(0); o.stunUntil = 0; }
    });
  }

  // ── 出圈与比分 ──────────────────────────────────────────────────────────
  checkRingOut() {
    const ring = GAME.play.ring;
    for (const f of this.fighters) {
      if (f.out) continue;
      if (f.sp.y > ring.feetY + ring.outDepth) this.ringOut(f);
    }
  }

  ringOut(f) {
    f.out = true;
    this.anim.play(f.sp, f.char, "out", { force: true, restart: true });
    sfx("sfx_ko", { volume: 0.9 });
    this.cameras.main.shake(150, 0.011);

    const scorer = f.side === "red" ? "blue" : "red";
    this.score[scorer] += 1;
    if (scorer === "red") {
      this.earned += this.level.coins;
      this.purse += this.level.coins;
      store.write({ purse: this.purse });
    }
    UI.hudUpdate({ ...this.score, tier: this.level.tier, total: CIRCUIT_LENGTH, coins: this.purse });

    if (this.score.red >= GAME.play.pointsToWin) { this.finishMatch("red"); return; }
    if (this.score.blue >= GAME.play.pointsToWin) { this.finishMatch("blue"); return; }

    this.time.delayedCall(f.isPlayer ? GAME.play.playerRespawnMs : GAME.play.respawnMs,
      () => this.respawn(f));
  }

  respawn(f) {
    if (this.phase !== "play") return;
    const ring = GAME.play.ring;
    const x = f.isPlayer ? ring.cx - 190 : ring.cx + 170;
    f.out = false;
    f.stunUntil = 0;
    f.grounded = true;
    f.sp.setPosition(x, ring.feetY);
    f.sp.body.setVelocity(0, 0);
    f.sp.body.setDragX(0);
    f.sp.setVisible(true);
    f.aiNextShove = this.time.now + 600;
    f.facing = x < ring.cx ? 1 : -1;   // 复活后同样面向擂台中间
    this.face(f);
    this.anim.play(f.sp, f.char, "idle", { force: true });
    this.blink(f.sp);                  // 复活动画：闪几下提示「人回来了」
  }

  /** 复活闪烁：透明度 1 ↔ 0.25 来回 4 次，收尾强制回到不透明 */
  blink(sp) {
    if (!sp || !sp.active) return;
    this.tweens.killTweensOf(sp);
    sp.setAlpha(0.25);
    this.tweens.add({
      targets: sp,
      alpha: 1,
      duration: 110,
      yoyo: true,
      repeat: 3,
      onComplete: () => { if (sp.active) sp.setAlpha(1); }
    });
  }

  finishMatch(winner) {
    this.phase = "over";
    this.tutStep = null;
    UI.closeGuide();
    // 结算期间必须冻结物理：否则残余速度会让双方在弹窗背后继续滑出擂台
    this.fighters.forEach((f) => f.sp.body.setVelocity(0, 0));
    this.physics.pause();
    if (winner === "red") this.onClear();
    else this.onFail();
  }

  onClear() {
    levelCleared({ tier: this.level.tier, score: this.score });
    sfx("sfx_win", { volume: 0.9 });
    this.best = Math.max(this.best, this.level.tier);
    store.write({ best: this.best });
    const done = this.level.tier >= CIRCUIT_LENGTH;
    UI.clearPanel({
      tier: this.level.tier, coins: this.earned, done,
      onNext: () => {
        if (done) { this.showMenu(); return; }
        this.startCircuit(this.tierIndex + 1);
      },
      onDouble: () => this.doubleReward()
    });
  }

  async doubleReward() {
    if (!canShow(AdPlacement.doubleCoins)) { UI.toast("toast.adFail"); return; }
    const ok = await rewarded(AdPlacement.doubleCoins, (good) => {
      if (!good) return;
      this.purse += this.earned;
      this.earned *= 2;
      store.write({ purse: this.purse });
      UI.hudUpdate({ ...this.score, tier: this.level.tier, total: CIRCUIT_LENGTH, coins: this.purse });
      UI.toast("toast.reward");
      track("reward_double", { tier: this.level.tier });
    });
    if (!ok) UI.toast("toast.adFail");
  }

  onFail() {
    runFail({ tier: this.level.tier, score: this.score });
    sfx("sfx_lose", { volume: 0.9 });
    if (!this.reviveUsed && canShow(AdPlacement.revive)) {
      UI.revivePanel({
        onAccept: () => this.doRevive(),
        onDecline: () => this.showFail()
      });
      return;
    }
    this.showFail();
  }

  async doRevive() {
    const ok = await rewarded(AdPlacement.revive, (good) => {
      if (!good) return;
      this.reviveUsed = true;
      this.score.blue = Math.max(0, this.score.blue - 1);
      this.phase = "play";
      this.physics.resume();
      UI.closeModals();
      UI.hudUpdate({ ...this.score, tier: this.level.tier, total: CIRCUIT_LENGTH, coins: this.purse });
      this.respawn(this.player);
      this.rivals.forEach((r) => { if (r.out) this.respawn(r); });
      track("reward_revive", { tier: this.level.tier });
    });
    if (!ok) {
      UI.toast("toast.adFail");
      this.showFail();
    }
  }

  showFail() {
    UI.failPanel({
      red: this.score.red,
      blue: this.score.blue,
      onRetry: () => this.startCircuit(this.tierIndex),
      onExtra: () => this.extraChance(),
      onMenu: () => this.showMenu()
    });
  }

  async extraChance() {
    if (!canShow(AdPlacement.gameOver)) { UI.toast("toast.adFail"); return; }
    const ok = await rewarded(AdPlacement.gameOver, (good) => {
      if (!good) return;
      this.score = { red: 0, blue: 0 };
      this.phase = "play";
      this.physics.resume();
      UI.closeModals();
      UI.hudUpdate({ ...this.score, tier: this.level.tier, total: CIRCUIT_LENGTH, coins: this.purse });
      this.respawn(this.player);
      this.rivals.forEach((r) => this.respawn(r));
      this.warmupUntil = this.time.now + GAME.play.warmupMs;
      track("reward_extra_chance", { tier: this.level.tier });
    });
    if (!ok) UI.toast("toast.adFail");
  }

  // ── 新手引导：照做即前进 ────────────────────────────────────────────────
  startTutorial() {
    this.tutStep = 0;
    UI.guide("guide.move", 0, 3);
  }

  tutorialTick() {
    if (this.tutStep == null) return;
    const k = this.keys;
    if (this.tutStep === 0 && (k.justPressed("left") || k.justPressed("right") || k.justPressed("up"))) {
      this.tutStep = 1;
      UI.guide("guide.shove", 1, 3);
    } else if (this.tutStep === 1 && (k.justPressed("shoveF") || k.justPressed("shoveB"))) {
      this.tutStep = 2;
      UI.guide("guide.goal", 2, 3);
      this.time.delayedCall(2400, () => this.endTutorial());
    }
  }

  endTutorial() {
    if (this.tutStep == null) return;
    this.tutStep = null;
    this.tutorialDone = true;
    store.write({ tutorialDone: true });
    UI.closeGuide();
  }
}
