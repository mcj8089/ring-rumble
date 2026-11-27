// src/game/input.js — 键盘 + 触屏双输入；语义动作，不直接判 keyCode。
export function detectTouch() {
  const touch = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  document.body.classList.toggle("pg-touch", touch);
  return touch;
}

/**
 * 绑定按键 -> 语义动作。返回 { isDown, justPressed, endFrame, setTouch, keys }。
 * actions: { left:["A","LEFT"], ... }，键名走 Phaser KeyCodes 字符串。
 */
export function bindKeys(scene, actions) {
  const map = {};
  for (const [name, keys] of Object.entries(actions)) {
    // enableCapture=false：不让 Phaser 对方向键 / A / S / Z / X 做 preventDefault，
    // 否则分享面板的昵称输入框打不出 a、s 这些字母（页面本身 overflow:hidden，不会滚屏）
    map[name] = keys.map((k) => scene.input.keyboard.addKey(k, false));
  }
  const state = {};
  const pressed = new Set();
  for (const name of Object.keys(actions)) state[name] = false;

  // 键盘状态在场景 update 事件里刷新，触屏按钮通过 setTouch 注入同一状态机
  scene.events.on("update", () => {
    for (const [name, list] of Object.entries(map)) {
      const down = list.some((k) => k.isDown);
      if (down && !state[name]) pressed.add(name);
      if (down) state[name] = true;
      else if (!state[name + "_touch"]) state[name] = false;
    }
  });

  return {
    keys: map,
    isDown: (n) => !!state[n] || !!state[n + "_touch"],
    justPressed: (n) => pressed.has(n),
    endFrame: () => pressed.clear(),
    setTouch: (n, down) => {
      state[n + "_touch"] = down;
      state[n] = down;
      if (down) pressed.add(n);
    }
  };
}
