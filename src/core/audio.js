// src/core/audio.js — 音频：素材优先复用仓库 local/audio，输出到 assets/audio/
import { GAME } from "config/game.config.js";

const ctx = new (window.AudioContext || window.webkitAudioContext)();
const buffers = new Map();
let gainNode = null;
let music = null;
let muted = false;

function master() {
  if (!gainNode) { gainNode = ctx.createGain(); gainNode.gain.value = GAME.audio.master; gainNode.connect(ctx.destination); }
  return gainNode;
}

export async function loadAudio(names = GAME.audio.files) {
  const results = await Promise.allSettled(
    names.map(async (n) => {
      const res = await fetch(`${GAME.audio.dir}${n}`);
      if (!res.ok) throw new Error(`${n} 404`);
      buffers.set(n.replace(/\.[a-z]+$/i, ""), await ctx.decodeAudioData(await res.arrayBuffer()));
    })
  );
  const missing = results.map((r, i) => (r.status === "rejected" ? names[i] : null)).filter(Boolean);
  if (missing.length) console.warn("[audio] 缺失素材：", missing.join(", "));
  return missing;
}

export function sfx(name, { volume = 1, rate = 1 } = {}) {
  const buf = buffers.get(name);
  if (!buf || muted) return;
  const src = ctx.createBufferSource();
  src.buffer = buf; src.playbackRate.value = rate;
  const g = ctx.createGain(); g.gain.value = volume;
  src.connect(g).connect(master());
  src.start();
}

export function musicStart(name = "bgm", { loop = true, volume = .5 } = {}) {
  const buf = buffers.get(name);
  if (!buf) return;
  musicStop();
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = loop;
  const g = ctx.createGain(); g.gain.value = muted ? 0 : volume;
  src.connect(g).connect(master());
  src.start();
  music = { src, g };
}

export function musicStop() { try { music?.src?.stop(); } catch { /* 已停止 */ } music = null; }

/** 广告播放期间静音，结束后恢复（SDK 文档 onAdStart/onAdEnd 的落点） */
export function muteAll() { muted = true; if (music) music.g.gain.value = 0; }
export function unmuteAll() { muted = false; if (music) music.g.gain.value = .5; }
export function resumeContext() { if (ctx.state === "suspended") ctx.resume(); }
