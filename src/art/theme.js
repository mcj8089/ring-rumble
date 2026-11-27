// src/art/theme.js — 主题与层级常量。UI 主色随 GAME.theme.hue 走，画面上只调背景气氛。
export const DEPTH = {
  bg: -10,
  mat: -6,
  ropes: -4,
  fighter: 0,
  fx: 8
};

/** 把主题色写进 CSS 变量，全站 UI（styles.css）随之变色 */
export function applyTheme(hue = 26) {
  document.documentElement.style.setProperty("--hue", String(hue));
}

/** 关卡灯光变体：只对背景图做 setTint，不额外产图（清单②的变体策略） */
export function tintBackground(bg, tint = 0xffffff) {
  bg.setTint(tint);
  return bg;
}
