// src/ui/ui.js — 全部界面由 styles.css 材质组件 + 内联 SVG 组成，UI 零生图。
// 红线 16：每个覆盖层的主按钮行只放 1–2 个文字按钮，其余动作收进右上角 .corner-actions 图标。
import { t } from "core/i18n.js";
import { PLATFORMS, open as openShare, shareUrl } from "core/share.js";
import { GAME } from "config/game.config.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const ICONS = {
  play: ["M9 6.5l9 5.5-9 5.5z"],
  pause: ["M8.5 7v10", "M15.5 7v10"],
  share: ["M7 12h10", "M12 7v10"],
  help: ["M9.2 9a2.8 2.8 0 1 1 4.2 2.4c-.9.5-1.4 1-1.4 2.2", "M12 17.4v.2"],
  sound: ["M5 9.5h3l4-3v11l-4-3H5z", "M15 9a4 4 0 0 1 0 6"],
  muted: ["M5 9.5h3l4-3v11l-4-3H5z", "M15.5 9.5l4 5", "M19.5 9.5l-4 5"],
  close: ["M7 7l10 10", "M17 7l-10 10"],
  replay: ["M19 12a7 7 0 1 1-3.2-5.9", "M19 5.5v4h-4"],
  trophy: ["M7 7h10v4a5 5 0 0 1-10 0z", "M12 16v3", "M9 19h6"]
};

function icon(name, size = 20) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "ico");
  for (const d of ICONS[name] || []) {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "2");
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("stroke-linejoin", "round");
    p.setAttribute("fill", "none");
    svg.appendChild(p);
  }
  return svg;
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

/** 图标按钮：次要动作的唯一形态（标题走 title/aria-label，不占主按钮行） */
export function iconBtn(name, titleKey, onClick, extraClass = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `btn btn--icon ${extraClass}`.trim();
  b.title = t(titleKey);
  b.setAttribute("aria-label", t(titleKey));
  b.appendChild(icon(name));
  b.addEventListener("click", (e) => { e.stopPropagation(); onClick?.(); });
  return b;
}

/** 文字按钮：尺寸由 padding 撑开，不写死 height，长文案换行不裁字 */
function textBtn(labelKey, variant, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `btn btn--${variant}`;
  b.appendChild(el("span", "btn__label", t(labelKey)));
  b.addEventListener("click", (e) => { e.stopPropagation(); onClick?.(); });
  return b;
}

export const UI = {
  root: null,
  hudEl: null,
  toastEl: null,
  guideEl: null,
  modalWrap: null,
  touchEl: null,

  init() {
    if (this.root) return this;
    let root = document.getElementById("ui-root");
    if (!root) {
      root = el("div");
      root.id = "ui-root";
      document.body.appendChild(root);
    }
    this.root = root;
    this.root.textContent = "";
    this.hudEl = el("div", "hud is-hidden");
    this.root.appendChild(this.hudEl);
    this.modalWrap = el("div", "ui-modals");
    this.root.appendChild(this.modalWrap);
    this.guideEl = el("div", "guide is-hidden");
    this.root.appendChild(this.guideEl);
    this.touchEl = el("div", "touch-controls is-hidden");
    this.root.appendChild(this.touchEl);
    this.toastEl = el("div", "toast is-hidden");
    this.root.appendChild(this.toastEl);
    return this;
  },

  // ── 开屏：真实资源进度，禁止静态进度条 ───────────────────────────────
  bootProgress(p) {
    const fill = document.getElementById("boot-fill");
    if (fill) fill.style.width = `${Math.round(Math.max(0, Math.min(1, p)) * 100)}%`;
    const tip = document.getElementById("boot-tip");
    if (tip) tip.textContent = t("boot.loading");
  },

  bootDone() {
    this.bootProgress(1);
    const boot = document.getElementById("boot");
    if (boot) setTimeout(() => boot.classList.add("is-hidden"), 320);
  },

  // ── HUD ──────────────────────────────────────────────────────────────
  hud() {
    this.init();
    this.hudEl.classList.remove("is-hidden");
    this.hudEl.textContent = "";
    const line = el("div", "scoreline");
    const left = el("div", "scoreline__team scoreline__team--red");
    left.appendChild(el("span", "scoreline__name", t("hud.red")));
    const redPips = el("div", "scoreline__pips");
    redPips.id = "pips-red";
    left.appendChild(redPips);
    const mid = el("div", "scoreline__tier");
    mid.id = "hud-tier";
    const right = el("div", "scoreline__team scoreline__team--blue");
    right.appendChild(el("span", "scoreline__name", t("hud.blue")));
    const bluePips = el("div", "scoreline__pips");
    bluePips.id = "pips-blue";
    right.appendChild(bluePips);
    line.append(left, mid, right);
    this.hudEl.appendChild(line);

    const purse = el("div", "chip chip--purse");
    purse.id = "hud-purse";
    this.hudEl.appendChild(purse);
    return this.hudEl;
  },

  hudUpdate({ red = 0, blue = 0, tier = 1, total = 20, coins = 0 } = {}) {
    const rp = document.getElementById("pips-red");
    const bp = document.getElementById("pips-blue");
    for (const [node, n] of [[rp, red], [bp, blue]]) {
      if (!node) continue;
      node.textContent = "";
      for (let i = 0; i < GAME.play.pointsToWin; i++) {
        const d = el("i", i < n ? "pip is-on" : "pip");
        node.appendChild(d);
      }
    }
    const tierEl = document.getElementById("hud-tier");
    if (tierEl) tierEl.textContent = t("ui.circuit", { n: tier, total });
    const purseEl = document.getElementById("hud-purse");
    if (purseEl) purseEl.textContent = t("hud.purse", { coins });
  },

  /** 右上角图标区：暂停 / 声音 / 分享 / 玩法 这类可省略动作全放这里，不占主按钮行 */
  corner(buttons) {
    this.init();
    this.root.querySelectorAll(".corner-actions").forEach((n) => n.remove());
    const box = el("div", "corner-actions");
    buttons.forEach((b) => box.appendChild(b));
    this.root.appendChild(box);
    return box;
  },

  hudHide() { this.hudEl?.classList.add("is-hidden"); },

  // ── 通用模态 ─────────────────────────────────────────────────────────
  modal({ id = "modal", titleKey, subKey, sub, body, buttons = [], onClose, dismissible = false }) {
    this.init();
    this.closeModals();
    this.guideEl?.classList.add("is-hidden");   // 面板打开时别让引导卡片压在下面
    const wrap = el("div", "modal");
    wrap.dataset.modal = id;
    const box = el("div", "modal__box");
    if (titleKey) box.appendChild(el("h2", "modal__title", t(titleKey)));
    if (subKey) box.appendChild(el("p", "panel__sub", t(subKey)));
    else if (sub) box.appendChild(el("p", "panel__sub", sub));
    if (body) box.appendChild(body);
    if (buttons.length) {
      const row = el("div", "btn-row");
      // 红线 16：主行最多两个文字按钮，且至少一个核心动作
      buttons.slice(0, 2).forEach((b) => row.appendChild(textBtn(b.labelKey, b.variant || "primary", b.onClick)));
      box.appendChild(row);
    }
    if (dismissible) {
      wrap.addEventListener("click", (e) => { if (e.target === wrap) { this.closeModals(); onClose?.(); } });
    }
    wrap.appendChild(box);
    this.modalWrap.appendChild(wrap);
    return wrap;
  },

  closeModals() {
    if (this.modalWrap) this.modalWrap.textContent = "";
    // 面板关掉后，若新手引导仍在进行中则恢复显示
    if (this.guideEl?.dataset.active === "1") this.guideEl.classList.remove("is-hidden");
  },

  menu({ onPlay, onHelp, onShare, best = 0 }) {
    const body = el("div", "panel__hero");
    body.appendChild(el("div", "brand__mark", "Ring Rumble"));
    body.appendChild(el("p", "brand__tag", t("menu.tagline")));
    body.appendChild(el("p", "panel__sub", t("menu.sub")));
    if (best > 1) body.appendChild(el("p", "brand__best", t("menu.best", { n: best })));
    this.modal({
      id: "menu",
      body,
      buttons: [{ labelKey: "ui.play", variant: "primary btn--big", onClick: onPlay }]
    });
    // 右上角图标由场景 bindCorner("menu") 统一接管（含声音开关），这里不再重复创建
  },

  pause({ onResume, onMenu }) {
    return this.modal({
      id: "pause",
      titleKey: "pause.title",
      subKey: "pause.sub",
      buttons: [
        { labelKey: "ui.resume", variant: "primary", onClick: onResume },
        { labelKey: "ui.menu", variant: "ghost", onClick: onMenu }
      ]
    });
  },

  clearPanel({ tier, coins, onNext, onDouble, done = false, adDouble = true }) {
    const buttons = [{ labelKey: done ? "ui.menu" : "ui.next", variant: "primary", onClick: onNext }];
    if (adDouble && !done) buttons.push({ labelKey: "ui.doubleReward", variant: "warn", onClick: onDouble });
    return this.modal({
      id: "clear",
      titleKey: done ? "ui.circuitDone" : "clear.title",
      sub: done ? t("ui.circuitDone") : t("clear.sub", { n: tier, coins }),
      buttons
    });
  },

  failPanel({ red, blue, onRetry, onExtra, onMenu, adExtra = true }) {
    const buttons = [{ labelKey: "ui.retry", variant: "primary", onClick: onRetry }];
    if (adExtra) buttons.push({ labelKey: "ui.extraChance", variant: "warn", onClick: onExtra });
    return this.modal({
      id: "fail",
      titleKey: "fail.title",
      sub: t("fail.sub", { red, blue }),
      buttons,
      dismissible: true,
      onClose: onMenu
    });
  },

  revivePanel({ onAccept, onDecline }) {
    return this.modal({
      id: "revive",
      titleKey: "revive.title",
      subKey: "revive.sub",
      buttons: [
        { labelKey: "ui.revive", variant: "primary", onClick: onAccept },
        { labelKey: "ui.noThanks", variant: "ghost", onClick: onDecline }
      ]
    });
  },

  rewardPanel({ id, titleKey, subKey, onAccept, onDecline }) {
    return this.modal({
      id,
      titleKey,
      subKey,
      buttons: [
        { labelKey: "ui.play", variant: "primary", onClick: onAccept },
        { labelKey: "ui.noThanks", variant: "ghost", onClick: onDecline }
      ]
    });
  },

  helpPanel({ onClose }) {
    const body = el("div", "help-list");
    ["help.move", "help.jump", "help.shove", "help.guard", "help.goal"].forEach((k) => {
      body.appendChild(el("p", "help-list__item", t(k)));
    });
    return this.modal({
      id: "help",
      titleKey: "help.title",
      body,
      buttons: [{ labelKey: "ui.close", variant: "primary", onClick: onClose }]
    });
  },

  // ── 分享面板：昵称 + 10 平台 + 卡片下载 ───────────────────────────────
  sharePanel({ canvas, name = "", score = "", onClose }) {
    this.init();
    const body = el("div", "share");

    const field = el("label", "share__field");
    field.appendChild(el("span", "share__label", t("share.nameLabel")));
    const input = document.createElement("input");
    input.className = "input";
    input.type = "text";
    input.maxLength = 24;                      // 红线：昵称上限 24
    input.placeholder = t("share.namePh");
    input.value = name;
    field.appendChild(input);
    body.appendChild(field);

    const grid = el("div", "share__grid");
    for (const p of PLATFORMS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "share__item";
      b.textContent = t(p.labelKey);
      b.addEventListener("click", async () => {
        await openShare(p.id, { name: input.value.trim(), canvas, score });
        if (p.cardOnly) this.toast("toast.card");
      });
      grid.appendChild(b);
    }
    body.appendChild(grid);

    const copyRow = el("div", "btn-row");
    const copy = textBtn("share.copy", "ghost", async () => {
      try { await navigator.clipboard.writeText(shareUrl()); this.toast("toast.copied"); }
      catch { this.toast("toast.adFail"); }
    });
    copyRow.appendChild(copy);
    body.appendChild(copyRow);
    body.appendChild(el("p", "share__note", t("share.note")));

    return this.modal({
      id: "share",
      titleKey: "share.title",
      subKey: "share.sub",
      body,
      buttons: [{ labelKey: "ui.close", variant: "primary", onClick: () => { this.closeModals(); onClose?.(); } }]
    });
  },

  // ── 新手引导：一次一步，玩家照做后由场景调用 nextGuideStep ───────────
  guide(stepKey, index, total) {
    this.init();
    this.guideEl.dataset.active = "1";
    this.guideEl.classList.remove("is-hidden");
    this.guideEl.textContent = "";
    const card = el("div", "guide__card");
    card.appendChild(el("span", "guide__count", `${index + 1}/${total}`));
    card.appendChild(el("p", "guide__text", t(stepKey)));
    card.appendChild(el("p", "guide__hint", t("guide.tap")));
    this.guideEl.appendChild(card);
  },

  closeGuide() { if (this.guideEl) { this.guideEl.dataset.active = "0"; this.guideEl.classList.add("is-hidden"); } },

  toast(key) {
    this.init();
    this.toastEl.textContent = t(key);
    this.toastEl.classList.remove("is-hidden");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.add("is-hidden"), 1800);
  },

  // ── 触屏控制：与键盘共用同一输入状态机 ───────────────────────────────
  touchControls({ onDown, onUp }) {
    this.init();
    this.touchEl.classList.remove("is-hidden");
    this.touchEl.textContent = "";
    const pad = el("div", "touch-controls__pad");
    const acts = [
      ["left", "◀"], ["up", "▲"], ["right", "▶"], ["down", "▼"]
    ];
    acts.forEach(([act, glyph]) => {
      const b = el("button", "touch-btn", glyph);
      b.type = "button";
      b.dataset.act = act;
      if (act === "down") b.style.gridColumn = "2";   // ▼ 落在 ▲ 正下方，形成十字方向键
      pad.appendChild(b);
    });
    const hits = el("div", "touch-controls__hits");
    [["shoveF", "Z"], ["shoveB", "X"]].forEach(([act, glyph]) => {
      const b = el("button", "touch-btn touch-btn--act", glyph);
      b.type = "button";
      b.dataset.act = act;
      hits.appendChild(b);
    });
    this.touchEl.append(pad, hits);

    const down = (e) => {
      const b = e.target.closest(".touch-btn");
      if (!b) return;
      e.preventDefault();
      b.classList.add("is-down");
      onDown?.(b.dataset.act);
    };
    const up = (e) => {
      const b = e.target.closest(".touch-btn");
      if (!b) return;
      e.preventDefault();
      b.classList.remove("is-down");
      onUp?.(b.dataset.act);
    };
    this.touchEl.addEventListener("pointerdown", down);
    this.touchEl.addEventListener("pointerup", up);
    this.touchEl.addEventListener("pointercancel", up);
    this.touchEl.addEventListener("pointerleave", up);
  },

  touchHide() { this.touchEl?.classList.add("is-hidden"); }
};
