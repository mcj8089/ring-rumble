// config/locales.js — 双语词表：en / zh 键一一对应，默认英文，页面不放语言切换按钮。
// 键名约定：ui.* 通用动作、menu.* 开屏、hud.* 抬头、guide.* 新手引导、share.* 分享、help.* 玩法。
export const DEFAULT_LANG = "en";

export const LOCALES = {
  en: {
    "ui.play": "Play",
    "ui.resume": "Resume",
    "ui.restart": "Restart",
    "ui.next": "Next bout",
    "ui.retry": "Try again",
    "ui.menu": "Main menu",
    "ui.close": "Close",
    "ui.skip": "Skip",
    "ui.mute": "Sound",
    "ui.muted": "Sound off",
    "ui.pause": "Pause",
    "ui.help": "How to play",
    "ui.share": "Share",
    "ui.noThanks": "No thanks",
    "ui.revive": "Revive",
    "ui.extraChance": "One more chance",
    "ui.doubleReward": "Double reward",
    "ui.circuit": "Circuit {n} / {total}",
    "ui.circuitDone": "Circuit complete",
    "ui.coins": "Purse",

    "menu.tagline": "Shove them off the canvas",
    "menu.sub": "First to 3 falls takes the bout",
    "menu.best": "Best circuit reached: {n}",

    "hud.red": "You",
    "hud.blue": "Rivals",
    "hud.purse": "Purse {coins}",
    "hud.score": "Purse",

    "guide.move": "Arrow keys to move and jump",
    "guide.shove": "Z and X to wrassle",
    "guide.goal": "Toss them off the mat — first to 3",
    "guide.tap": "Do it and this closes by itself",

    "pause.title": "Paused",
    "pause.sub": "The crowd is waiting",

    "clear.title": "Bout won!",
    "clear.sub": "Circuit {n} cleared · purse {coins}",

    "fail.title": "You got tossed",
    "fail.sub": "Rivals took the bout {blue}–{red}",

    "revive.title": "One fall from losing",
    "revive.sub": "Watch a short ad to take that fall back",

    "extra.title": "Down but not out",
    "extra.sub": "Watch a short ad for one more shot at this circuit",

    "double.title": "Purse on the table",
    "double.sub": "Watch a short ad to double this circuit's purse",

    "share.title": "Share the rumble",
    "share.sub": "Any platform works — the card carries pipygames.com",
    "share.nameLabel": "Nickname",
    "share.namePh": "Your nickname",
    "share.copy": "Copy link",
    "share.copied": "Link copied",
    "share.cardSaved": "Share card saved",
    "share.invite": "{name} invites you to Ring Rumble",
    "share.note": "TikTok, Instagram and YouTube get a share card image",
    "share.fb": "Facebook",
    "share.x": "X",
    "share.reddit": "Reddit",
    "share.discord": "Discord",
    "share.whatsapp": "WhatsApp",
    "share.telegram": "Telegram",
    "share.linkedin": "LinkedIn",
    "share.yt": "YouTube",
    "share.tiktok": "TikTok",
    "share.ig": "Instagram",

    "help.title": "How to wrassle",
    "help.move": "Left and right arrow keys to walk",
    "help.jump": "Up arrow to jump",
    "help.shove": "Z shoves forward, X shoves backward",
    "help.guard": "Hold the down arrow to brace for the push",
    "help.goal": "Knock every rival off the mat. 3 falls wins",

    "boot.loading": "Loading the arena…",
    "boot.tip": "Warming up the crowd",

    "toast.adFail": "Ad not ready — try again in a moment",
    "toast.reward": "Reward added",
    "toast.copied": "Link copied",
    "toast.card": "Share card saved"
  },

  zh: {
    "ui.play": "开始",
    "ui.resume": "继续",
    "ui.restart": "重开",
    "ui.next": "下一场",
    "ui.retry": "再来一次",
    "ui.menu": "主菜单",
    "ui.close": "关闭",
    "ui.skip": "跳过",
    "ui.mute": "声音",
    "ui.muted": "已静音",
    "ui.pause": "暂停",
    "ui.help": "怎么玩",
    "ui.share": "分享",
    "ui.noThanks": "不用了",
    "ui.revive": "复活",
    "ui.extraChance": "再来一次机会",
    "ui.doubleReward": "奖励翻倍",
    "ui.circuit": "第 {n} 场 / 共 {total}",
    "ui.circuitDone": "巡演通关",
    "ui.coins": "奖金",

    "menu.tagline": "把对手推下擂台",
    "menu.sub": "先拿到 3 分者获胜",
    "menu.best": "最高已打到第 {n} 场",

    "hud.red": "我方",
    "hud.blue": "对手",
    "hud.purse": "奖金 {coins}",
    "hud.score": "奖金",

    "guide.move": "方向键移动与跳跃",
    "guide.shove": "Z 和 X 甩臂",
    "guide.goal": "把人扔下台，先得 3 分",
    "guide.tap": "照做之后提示会自动关闭",

    "pause.title": "已暂停",
    "pause.sub": "观众还在等着",

    "clear.title": "这局赢了！",
    "clear.sub": "第 {n} 场通过 · 奖金 {coins}",

    "fail.title": "你被扔出去了",
    "fail.sub": "比分 {blue} 比 {red}，对手拿走了这一局",

    "revive.title": "再丢一分就结束",
    "revive.sub": "看一段短片，把这一分拿回来",

    "extra.title": "被摔倒，但还没输",
    "extra.sub": "看一段短片，换一次重打这局的机会",

    "double.title": "奖金摆在台上",
    "double.sub": "看一段短片，本场奖金翻倍",

    "share.title": "分享这场乱斗",
    "share.sub": "十个平台都能发，卡片自带 pipygames.com",
    "share.nameLabel": "昵称",
    "share.namePh": "你的昵称",
    "share.copy": "复制链接",
    "share.copied": "链接已复制",
    "share.cardSaved": "分享卡片已保存",
    "share.invite": "{name} 邀你来玩「擂台乱斗」",
    "share.note": "短视频与图片类平台会下载一张分享卡片",
    "share.fb": "Facebook",
    "share.x": "X",
    "share.reddit": "Reddit",
    "share.discord": "Discord",
    "share.whatsapp": "WhatsApp",
    "share.telegram": "Telegram",
    "share.linkedin": "LinkedIn",
    "share.yt": "YouTube",
    "share.tiktok": "TikTok",
    "share.ig": "Instagram",

    "help.title": "怎么打",
    "help.move": "左右方向键走路",
    "help.jump": "上方向键起跳",
    "help.shove": "Z 是前手甩击，X 是后手甩击",
    "help.guard": "按住下方向键稳住重心，少被打飞",
    "help.goal": "把对手一个个推下台，拿到 3 分就赢",

    "boot.loading": "正在布置擂台…",
    "boot.tip": "让观众先热起来",

    "toast.adFail": "广告还没准备好，稍后再试",
    "toast.reward": "奖励已到账",
    "toast.copied": "链接已复制",
    "toast.card": "分享卡片已保存"
  }
};
