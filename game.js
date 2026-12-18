// ============================================================
// LIVE TOWER DEFENSE — HTML5 Canvas 2D (9:16 Vertical)
// Upgraded with Animated Procedural Sprites & Rich VFX
// ============================================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 540;            // Logical battlefield width
const H = 960;            // Logical battlefield height
const RENDER_SCALE = canvas.width / W; // 2x Full HD (1080x1920)
const WALL_Y = 710;       // Defense wall line (matches painted castle wall)
const SPAWN_Y = 102;      // Enemy spawn portal line

// Language mode (?lang=en for international Twitch/YouTube streams)
const IS_EN = new URLSearchParams(window.location.search).get("lang") === "en";
const T = (vi, en) => (IS_EN ? en : vi);

function applyStaticLanguage() {
  if (!IS_EN) return;
  document.documentElement.lang = "en";
  document.title = "Endless Blood War";

  const setSel = (sel, txt) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = txt;
  };
  // Top HUD pills
  setSel(".time-pill .label", "⏱ TIME");
  setSel(".gold-pill .label", "💰 GOLD");
  setSel(".kill-pill .label", "💀 KILLS");
  // Base HP label
  setSel(".base-wrap .bar-label span:first-child", "🏰 CASTLE");
  // Skills buttons
  setSel('[data-skill="meteor"] .btn-name', "Meteor");
  setSel('[data-skill="frost"] .btn-name', "Frost");
  setSel('[data-skill="lightning"] .btn-name', "Lightning");
  setSel('[data-skill="rally"] .btn-name', "Rally");
  // Barracks & Wall buttons
  setSel('[data-barrack="knight"] .btn-name', "Knights");
  setSel('[data-barrack="archer"] .btn-name', "Archers");
  setSel('[data-barrack="mage"] .btn-name', "Mages");
  setSel("#btnRepairWall .btn-name", "Castle Wall");

  // Start Modal
  setSel(".start-title", "ENDLESS BLOOD WAR");
  setSel("#startModal .modal-sub", "Summon Heroes • Cast Ultimates • Endless Defense");
  const startGrid = document.querySelectorAll(".start-stats-grid > div");
  if (startGrid[0]) startGrid[0].childNodes[0].textContent = "🏆 Best";
  if (startGrid[1]) startGrid[1].childNodes[0].textContent = "💀 Kills";
  if (startGrid[2]) startGrid[2].childNodes[0].textContent = "👹 Bosses";
  setSel("#btnStartGame", "⚔️ START BATTLE");

  // Pause Modal
  setSel("#pauseModal .modal-title", "⏸ PAUSED");
  setSel("#pauseModal .modal-sub", "Run progress is auto-saved");
  setSel("#btnPauseResume", "▶️ RESUME");
  setSel("#btnPauseRestart", "🔄 RESTART");
  setSel("#btnPauseHome", "🏠 MAIN MENU");

  // Level Up Modal
  const lvTitle = document.querySelector("#levelUpModal .modal-title");
  if (lvTitle) lvTitle.innerHTML = '✨ LEVEL UP <span id="modalLevelNum">2</span>!';
  const lvSub = document.querySelector("#levelUpModal .modal-sub");
  if (lvSub) lvSub.innerHTML = 'Choose 1 skill upgrade (<span id="autoPickTimer">6</span>s auto-pick)';

  // Game Over Modal
  setSel("#gameOverModal .modal-title", "💀 CASTLE FALLEN");
  const goRows = document.querySelectorAll("#gameOverModal .stats-summary > div");
  if (goRows[0]) goRows[0].childNodes[0].textContent = "⏱ Survived: ";
  if (goRows[1]) goRows[1].childNodes[0].textContent = "🏆 Best Time: ";
  if (goRows[2]) goRows[2].childNodes[0].textContent = "💀 Enemies Slain: ";
  if (goRows[3]) goRows[3].childNodes[0].textContent = "⭐ Level Reached: ";
  const arHint = document.getElementById("autoRestartHint");
  if (arHint) arHint.innerHTML = 'Auto-restarting in <strong id="autoRestartTimer">8</strong>s...';
  setSel("#btnRestart", "🔄 PLAY AGAIN");
}
applyStaticLanguage();

// ---------------- Procedural Web Audio SFX ----------------
const SFX = {
  ctx: null,
  masterGain: null,
  recordDest: null,
  muted: false,
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 1.0;
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },
  getRecordStream() {
    this.init();
    if (!this.ctx || !this.masterGain) return null;
    if (!this.recordDest) {
      this.recordDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.recordDest);
    }
    return this.recordDest.stream;
  },
  play(freq, duration, type = "sine", vol = 0.08, slideTo = null) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain || this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  },
  hit() { this.play(260, 0.06, "triangle", 0.05, 110); },
  shoot() { this.play(540, 0.05, "sine", 0.03, 280); },
  kill() { this.play(420, 0.08, "square", 0.04, 680); },
  explode() { this.play(135, 0.36, "sawtooth", 0.12, 32); },
  freeze() { this.play(920, 0.32, "sine", 0.08, 300); },
  zap() { this.play(850, 0.12, "sawtooth", 0.07, 180); },
  pickup() {
    this.play(660, 0.07, "triangle", 0.09, 880);
    setTimeout(() => this.play(990, 0.11, "sine", 0.08, 1320), 55);
  },
  levelUp() {
    this.play(523, 0.12, "triangle", 0.1);
    setTimeout(() => this.play(659, 0.12, "triangle", 0.1), 90);
    setTimeout(() => this.play(784, 0.22, "triangle", 0.11), 180);
  },
  bossWarn() {
    this.play(150, 0.35, "sawtooth", 0.12, 90);
    setTimeout(() => this.play(140, 0.45, "sawtooth", 0.13, 75), 320);
  },
  // Lightweight 16-bit medieval battle BGM loop (zero external audio files!)
  bgmTimer: null,
  bgmStep: 0,
  startBgm() {
    if (this.bgmTimer) return;
    const bassNotes = [146.83, 146.83, 130.81, 130.81, 116.54, 116.54, 130.81, 110.0]; // D3 C3 Bb2 A2
    const leadNotes = [293.66, 349.23, 440.0, 349.23, 329.63, 392.0, 349.23, 293.66, 261.63, 329.63, 392.0, 329.63, 293.66, 261.63, 220.0, 261.63];
    this.bgmTimer = setInterval(() => {
      if (this.muted || !state || state.paused || state.gameOver || document.hidden) return;
      if (!this.ctx || this.ctx.state !== "running") return;
      const step = this.bgmStep++;
      const lead = leadNotes[step % leadNotes.length];
      this.play(lead, 0.18, "triangle", 0.022);
      if (step % 2 === 0) {
        const bass = bassNotes[Math.floor(step / 2) % bassNotes.length];
        this.play(bass, 0.34, "sawtooth", 0.016);
      }
    }, 240);
  },
  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  },
};

const CHAPTER_THEMES = [
  { id: "twilight", name: T("Rừng Chạng Vạng", "Twilight Forest"), icon: "🌲", weather: "fireflies", bgKey: "bg",       buffDesc: T("Cân bằng chuẩn", "Standard Balance") },
  { id: "storm",    name: T("Đêm Mưa Bão",     "Stormy Night"),    icon: "🌧️", weather: "rain",      bgKey: "bg_storm", buffDesc: T("+20% ST Sấm Sét & Sét Trời", "+20% Lightning DMG & Sky Bolts") },
  { id: "blizzard", name: T("Bão Tuyết Băng",  "Blizzard Frost"),  icon: "❄️", weather: "snow",      bgKey: "bg_snow",  buffDesc: T("Gió Rét 2 phe (Cuồng Nộ miễn nhiễm)", "Frost Gusts (Rally Grants Immunity)") },
  { id: "blood",    name: T("Huyết Nguyệt",    "Blood Moon"),      icon: "🔥", weather: "embers",    bgKey: "bg_blood", buffDesc: T("2 phe +15% Tốc Đánh & Sát Thương", "Both Sides +15% Atk Speed & DMG") },
];

function createWeatherPool(count = 52) {
  const pool = [];
  for (let i = 0; i < count; i++) {
    pool.push({
      x: Math.random() * W,
      y: Math.random() * H,
      speed: 80 + Math.random() * 140,
      size: 1.8 + Math.random() * 2.4,
      len: 12 + Math.random() * 14,
      seed: Math.random() * 20,
    });
  }
  return pool;
}

// ---------------- Game State ----------------
let state = {};

function createInitialState() {
  return {
    running: true,
    paused: false,
    gameOver: false,
    elapsed: 0,
    gold: 120,
    kills: 0,
    level: 1,
    xp: 0,
    xpToNext: 100,

    // Base Wall & Turret
    baseHp: 1000,
    baseMaxHp: 1000,
    wallLevel: 1,
    turretTimer: 0,
    turretAngle: -Math.PI / 2,
    turretShotCount: 0,

    // Boss Relics (stackable passive artifacts)
    relics: {},
    relicUiSig: "",

    // Boss Cycle
    bossInterval: 45,
    bossTimer: 45,
    bossCount: 0,
    activeBoss: null,

    // Spawner
    enemySpawnTimer: 0.6,

    // Barracks
    barracks: {
      knight: { level: 1, timer: 1.0, baseCost: 50, baseInterval: 3.4, x: 115 },
      archer: { level: 1, timer: 2.0, baseCost: 70, baseInterval: 4.2, x: 270 },
      mage:   { level: 0, timer: 3.0, baseCost: 100, baseInterval: 5.5, x: 425 },
    },

    // Skills
    skills: {
      meteor:    { level: 1, cd: 0, maxCd: 13, name: T("Mưa Thiên Thạch", "Meteor Shower"), icon: "☄️" },
      frost:     { level: 1, cd: 0, maxCd: 16, name: T("Bão Băng", "Frost Storm"), icon: "❄️" },
      lightning: { level: 1, cd: 0, maxCd: 10, name: T("Sấm Sét", "Chain Lightning"), icon: "⚡" },
      rally:     { level: 1, cd: 0, maxCd: 18, name: T("Cuồng Nộ", "Battle Rally"), icon: "🔥" },
    },
    rallyBuffTimer: 0,

    // Entities
    allies: [],
    enemies: [],
    projectiles: [],
    items: [],

    // Upgraded VFX Pools
    particles: [],
    floatingTexts: [],
    lightningBolts: [],
    shockwaves: [],
    meteors: [],
    craters: [],
    slashArcs: [],
    screenFlash: { color: "#fff", alpha: 0 },

    // Camera Juice
    shakeTime: 0,
    shakePower: 0,

    // Chapter & Weather Atmosphere
    chapter: 1,
    themeIndex: 0,
    prevThemeIndex: 0,
    themeBlend: 1,
    weatherDrops: createWeatherPool(52),
    stormFlashTimer: 4.5,
    stormFlashAlpha: 0,
    blizzardGustTimer: 6.0,
    blizzardGustActive: 0,

    // Level Up / Relic Modal
    levelUpOpen: false,
    modalMode: "skill",
    autoPickCountdown: 0,
    pendingChoices: [],
    autoRestartCountdown: 0,
  };
}

// ---------------- Helpers ----------------
const rand = (min, max) => Math.random() * (max - min) + min;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const fmtTime = (sec) => {
  const m = Math.floor(sec / 60).toString().padStart(2, "0");
  const s = Math.floor(sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
};

function getDifficulty() {
  const mins = state.elapsed / 60;
  return 1 + mins * 0.95 + Math.pow(mins, 1.75) * 0.35;
}

function getBarrackCost(key) {
  const b = state.barracks[key];
  return Math.floor(b.baseCost * Math.pow(1.48, b.level));
}

function getWallCost() {
  return Math.floor(80 * Math.pow(1.45, state.wallLevel - 1));
}

function addShake(power, duration = 0.25) {
  state.shakePower = Math.max(state.shakePower, power);
  state.shakeTime = Math.max(state.shakeTime, duration);
}

function triggerFlash(color, alpha = 0.28) {
  state.screenFlash = { color, alpha };
}

const MAX_PARTICLES = 180;
const MAX_SHOCKWAVES = 28;
const MAX_FLOAT_TEXTS = 42;
const MAX_SLASHES = 28;
const MAX_CRATERS = 16;
const MAX_FIELD_ITEMS = 14;

// ---------------- Boss Relics (Thánh Vật Bị Động) ----------------
const RELIC_DEFS = {
  vampire_blade: {
    icon: "🩸",
    name: T("Kiếm Hút Máu", "Vampire Blade"),
    desc: T("Lính Kiếm hồi 15% máu theo sát thương gây ra (+15%/cấp)", "Knights lifesteal +15% of damage dealt per stack"),
  },
  piercing_arrow: {
    icon: "🏹",
    name: T("Tên Xuyên Thấu", "Piercing Arrow"),
    desc: T("Mũi tên Cung Thủ xuyên thêm +1 mục tiêu (+1/cấp)", "Archer arrows pierce +1 extra enemy per stack"),
  },
  frostfire_staff: {
    icon: "🔮",
    name: T("Trượng Băng Hỏa", "Frostfire Staff"),
    desc: T("Pháp Sư làm chậm quái 2.2s & +25% sát thương lan/cấp", "Mage attacks chill enemies (2.2s) & +25% splash DMG/stack"),
  },
  storm_core: {
    icon: "⚡",
    name: T("Lõi Sấm Sét", "Storm Core"),
    desc: T("Tháp Pháo mỗi 4 phát bắn ra tia sét chuỗi 3 mục tiêu", "Castle Turret fires 3-target chain lightning every 4th shot"),
  },
  thorn_shield: {
    icon: "🛡️",
    name: T("Khiên Gai Cổ Đại", "Thorn Shield"),
    desc: T("Quái đánh Thành bị phản 35% sát thương/cấp & đẩy lùi", "Enemies hitting Castle take +35% reflect DMG & knockback"),
  },
  hourglass: {
    icon: "⏳",
    name: T("Đồng Hồ Cát", "Arcane Hourglass"),
    desc: T("Giảm 12% hồi chiêu toàn bộ 4 Kỹ năng (tối đa -55%)", "-12% cooldown on all 4 Ultimate Skills (max -55%)"),
  },
};

function getRelicCount(key) {
  return (state.relics && state.relics[key]) || 0;
}

function grantRelic(key) {
  const def = RELIC_DEFS[key];
  if (!def) return;
  state.relics[key] = (state.relics[key] || 0) + 1;
  const lv = state.relics[key];
  SFX.levelUp();
  addShockwave(W / 2, WALL_Y - 30, 260, "#facc15", 4.5, 0.55, "gold");
  addFloatText(W / 2, 265, `${def.icon} ${def.name} x${lv}!`, "#fef08a", 18);
  showLiveToast(T(`✨ Nhận Thánh Vật: ${def.icon} ${def.name} (x${lv})!`, `✨ Relic Acquired: ${def.icon} ${def.name} (x${lv})!`), "epic");
}

function openRelicModal() {
  const keys = Object.keys(RELIC_DEFS);
  const shuffled = keys.sort(() => Math.random() - 0.5).slice(0, 3).map((key) => {
    const def = RELIC_DEFS[key];
    const nextLv = getRelicCount(key) + 1;
    return {
      key,
      icon: def.icon,
      title: `${def.name} ${nextLv > 1 ? `(x${nextLv})` : ""}`.trim(),
      desc: def.desc,
    };
  });

  if (window.__RECORDING_STATUS === "recording") {
    grantRelic(shuffled[0].key);
    return;
  }

  state.modalMode = "relic";
  state.pendingChoices = shuffled;
  state.levelUpOpen = true;
  state.autoPickCountdown = 6.0;

  const titleEl = document.querySelector("#levelUpModal .modal-title");
  if (titleEl) titleEl.innerHTML = T("🏆 CHỌN THÁNH VẬT BOSS!", "🏆 CHOOSE A BOSS RELIC!");
  const subEl = document.querySelector("#levelUpModal .modal-sub");
  if (subEl) subEl.innerHTML = T('Chọn 1 Thánh Vật bị động (<span id="autoPickTimer">6</span>s tự chọn)', 'Choose 1 passive Relic (<span id="autoPickTimer">6</span>s auto-pick)');

  const container = document.getElementById("upgradeChoices");
  container.innerHTML = "";
  shuffled.forEach((opt) => {
    const btn = document.createElement("button");
    btn.className = "upgrade-choice-btn";
    btn.innerHTML = `
      <div class="choice-icon">${opt.icon}</div>
      <div>
        <div class="choice-title">${opt.title}</div>
        <div class="choice-desc">${opt.desc}</div>
      </div>
    `;
    btn.onclick = () => selectLevelUpChoice(opt.key);
    container.appendChild(btn);
  });

  document.getElementById("levelUpModal").classList.remove("hidden");
}

const FIELD_ITEM_DEFS = {
  gold_bag: {
    name: "Túi Vàng",
    icon: "💰",
    color: "#facc15",
    accent: "#fef08a",
    bg: "rgba(113, 63, 18, 0.92)",
    mode: "magnet",
    weight: 30,
  },
  heal_potion: {
    name: "Bình Máu Thành",
    icon: "❤️",
    color: "#ef4444",
    accent: "#fca5a5",
    bg: "rgba(127, 29, 29, 0.92)",
    mode: "magnet",
    weight: 18,
  },
  cd_orb: {
    name: "Ngọc Hồi Chiêu",
    icon: "⚡",
    color: "#38bdf8",
    accent: "#bae6fd",
    bg: "rgba(12, 74, 110, 0.92)",
    mode: "magnet",
    weight: 16,
  },
  war_horn: {
    name: "Còi Tiếp Viện",
    icon: "📯",
    color: "#a855f7",
    accent: "#e9d5ff",
    bg: "rgba(88, 28, 135, 0.92)",
    mode: "magnet",
    weight: 16,
  },
  fire_bomb: {
    name: "Bom Lửa",
    icon: "💣",
    color: "#f97316",
    accent: "#fed7aa",
    bg: "rgba(124, 45, 18, 0.92)",
    mode: "detonate",
    weight: 11,
  },
  frost_crystal: {
    name: "Tinh Thể Băng",
    icon: "❄️",
    color: "#22d3ee",
    accent: "#cffafe",
    bg: "rgba(22, 78, 99, 0.92)",
    mode: "detonate",
    weight: 9,
  },
};

function pickRandomFieldItemType() {
  const lowHp = state.baseHp < state.baseMaxHp * 0.65;
  const entries = Object.entries(FIELD_ITEM_DEFS).map(([key, def]) => ({
    key,
    w: key === "heal_potion" && lowHp ? def.weight * 2.2 : def.weight,
  }));
  const total = entries.reduce((sum, e) => sum + e.w, 0);
  let r = Math.random() * total;
  for (const e of entries) {
    r -= e.w;
    if (r <= 0) return e.key;
  }
  return "gold_bag";
}

function spawnFieldItem(x, y, forcedType = null, options = {}) {
  const type = forcedType && FIELD_ITEM_DEFS[forcedType] ? forcedType : pickRandomFieldItemType();
  const def = FIELD_ITEM_DEFS[type];
  if (state.items.length >= MAX_FIELD_ITEMS) {
    // Auto-activate the oldest item so no reward is lost
    const oldest = state.items.shift();
    if (oldest) activateFieldItem(oldest);
  }
  const clampedX = Math.max(44, Math.min(W - 44, x));
  const clampedY = Math.max(145, Math.min(WALL_Y - 46, y));
  const maxWait = options.wait ?? (window.__RECORDING_STATUS === "recording" ? 2.4 : 4.5);
  state.items.push({
    type,
    name: def.name,
    icon: def.icon,
    color: def.color,
    accent: def.accent,
    bg: def.bg,
    mode: def.mode,
    x: clampedX,
    y: clampedY,
    vx: 0,
    vy: 0,
    radius: 19,
    popZ: 18,
    popVz: 110,
    waitTimer: maxWait,
    maxWait,
    magnetizing: false,
    collected: false,
    fromBoss: !!options.fromBoss,
    seed: Math.random() * 10,
  });
  addParticles(clampedX, clampedY, def.color, 6, 85, -20, "diamond");
}

function maybeDropItemFromEnemy(enemy) {
  if (enemy.isBoss) {
    const guaranteed = ["war_horn", "cd_orb", "gold_bag"];
    guaranteed.forEach((t, idx) => {
      const ang = (idx / guaranteed.length) * Math.PI * 2 + rand(-0.3, 0.3);
      spawnFieldItem(enemy.x + Math.cos(ang) * 44, enemy.y + Math.sin(ang) * 32, t, { fromBoss: true });
    });
    return;
  }
  if (enemy.isMiniBoss) {
    for (let i = 0; i < 2; i++) {
      spawnFieldItem(enemy.x + (i === 0 ? -28 : 28), enemy.y + rand(-14, 14), null, { fromBoss: true });
    }
    return;
  }
  const chance = enemy.type === "tank" ? 0.16 : 0.045;
  if (Math.random() < chance) {
    spawnFieldItem(enemy.x + rand(-12, 12), enemy.y + rand(-10, 10));
  }
}

function activateFieldItem(item) {
  if (item.collected) return;
  item.collected = true;
  const diff = getDifficulty();

  if (item.type === "gold_bag") {
    const bonus = Math.round((35 + state.elapsed * 0.55) * (item.fromBoss ? 1.5 : 1));
    state.gold += bonus;
    SFX.pickup();
    addShockwave(item.x, item.y, 58, "#facc15", 3, 0.36, "gold");
    addParticles(item.x, item.y, "#fde047", 14, 140, 30, "diamond");
    addFloatText(item.x, item.y - 16, T(`💰 +${bonus} VÀNG!`, `💰 +${bonus} GOLD!`), "#facc15", 17);
  } else if (item.type === "heal_potion") {
    const heal = Math.round(state.baseMaxHp * 0.15);
    state.baseHp = Math.min(state.baseMaxHp, state.baseHp + heal);
    state.allies.forEach((a) => {
      a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.25);
    });
    SFX.pickup();
    addShockwave(W / 2, WALL_Y, 210, "#4ade80", 4, 0.48, "rally");
    addParticles(item.x, item.y, "#f87171", 12, 120, -30, "diamond");
    addFloatText(W / 2, WALL_Y - 36, T(`❤️ +${heal} HP THÀNH!`, `❤️ +${heal} CASTLE HP!`), "#4ade80", 17);
  } else if (item.type === "cd_orb") {
    for (const key of Object.keys(state.skills)) {
      const s = state.skills[key];
      if (s.cd > 0) {
        s.cd = Math.max(0, Math.min(s.cd * 0.5, s.cd - 4));
      }
    }
    SFX.pickup();
    addShockwave(item.x, item.y, 76, "#38bdf8", 3.5, 0.4, "lightning");
    addParticles(item.x, item.y, "#7dd3fc", 14, 150, 0, "spark");
    addFloatText(item.x, item.y - 16, T("⚡ GIẢM 50% HỒI CHIÊU!", "⚡ -50% COOLDOWN!"), "#7dd3fc", 16);
  } else if (item.type === "war_horn") {
    SFX.levelUp();
    if (item.fromBoss) {
      spawnAlly("knight", Math.max(60, Math.min(W - 60, item.x)), 1.9, T("⭐ Tiếp Viện", "⭐ Champion"));
      spawnAlly("archer", Math.max(60, Math.min(W - 60, item.x - 36)), 1.25);
      spawnAlly("mage", Math.max(60, Math.min(W - 60, item.x + 36)), 1.25);
      addFloatText(item.x, item.y - 18, T("📯 SIÊU TIẾP VIỆN!", "📯 ELITE SQUAD!"), "#e9d5ff", 18);
    } else {
      spawnAlly("knight", Math.max(60, Math.min(W - 60, item.x - 22)), 1.15);
      spawnAlly("knight", Math.max(60, Math.min(W - 60, item.x + 22)), 1.15);
      spawnAlly("archer", Math.max(60, Math.min(W - 60, item.x)), 1.15);
      addFloatText(item.x, item.y - 18, T("📯 +3 QUÂN TIẾP VIỆN!", "📯 +3 REINFORCEMENTS!"), "#e9d5ff", 16);
    }
    addShockwave(item.x, item.y, 82, "#c084fc", 3.5, 0.42, "rally");
    addParticles(item.x, item.y, "#d8b4fe", 14, 130, -25, "diamond");
  } else if (item.type === "fire_bomb") {
    const radius = 128;
    const dmg = (115 + state.level * 32) * Math.sqrt(diff);
    SFX.explode();
    addShake(8, 0.28);
    triggerFlash("#f97316", 0.18);
    addShockwave(item.x, item.y, radius, "#fb923c", 5, 0.46, "fire");
    addShockwave(item.x, item.y, radius * 0.6, "#fde047", 3, 0.3, "fire");
    addParticles(item.x, item.y, "#f97316", 20, 210, 45, "square");
    addParticles(item.x, item.y, "#fde047", 12, 165, 10, "spark");
    if (state.craters.length >= MAX_CRATERS) state.craters.shift();
    state.craters.push({ x: item.x, y: item.y, r: 34, life: 4.5, maxLife: 4.5, seed: Math.random() * 10 });
    state.enemies.forEach((e) => {
      if (e.hp > 0 && Math.hypot(e.x - item.x, e.y - item.y) <= radius + e.radius) {
        damageEnemy(e, dmg, true);
      }
    });
    addFloatText(item.x, item.y - 20, T("💣 BOM LỬA NỔ!", "💣 FIRE BOMB!"), "#fb923c", 17);
  } else if (item.type === "frost_crystal") {
    const radius = 152;
    const dmg = (55 + state.level * 18) * Math.sqrt(diff);
    SFX.freeze();
    addShake(4, 0.18);
    triggerFlash("#38bdf8", 0.16);
    addShockwave(item.x, item.y, radius, "#7dd3fc", 5, 0.56, "frost");
    addShockwave(item.x, item.y, radius * 0.58, "#e0f2fe", 3, 0.38, "frost");
    addParticles(item.x, item.y, "#bae6fd", 18, 150, 0, "shard");
    state.enemies.forEach((e) => {
      if (e.hp > 0 && Math.hypot(e.x - item.x, e.y - item.y) <= radius + e.radius) {
        const freezeDur = e.isBoss ? 1.6 : 3.2;
        e.freezeTimer = Math.max(e.freezeTimer, freezeDur);
        damageEnemy(e, dmg, false);
      }
    });
    addFloatText(item.x, item.y - 20, T("❄️ ĐÓNG BĂNG VÙNG!", "❄️ FROST NOVA!"), "#7dd3fc", 17);
  }
}

function updateFieldItems(dt) {
  const magnetTargetX = W / 2;
  const magnetTargetY = WALL_Y - 12;

  for (const it of state.items) {
    if (it.collected) continue;

    // Short spawn hop physics
    if (it.popZ > 0 || it.popVz > 0) {
      it.popZ += it.popVz * dt;
      it.popVz -= 420 * dt;
      if (it.popZ <= 0) {
        it.popZ = 0;
        it.popVz = 0;
      }
    }

    if (!it.magnetizing) {
      it.waitTimer -= dt;
      if (it.waitTimer <= 0) {
        if (it.mode === "detonate") {
          activateFieldItem(it);
        } else {
          it.magnetizing = true;
        }
      }
    } else {
      const dx = magnetTargetX - it.x;
      const dy = magnetTargetY - it.y;
      const d = Math.hypot(dx, dy) || 1;
      const speed = 640;
      it.vx = (dx / d) * speed;
      it.vy = (dy / d) * speed;
      if (d <= speed * dt + 14) {
        it.x = magnetTargetX;
        it.y = magnetTargetY;
        activateFieldItem(it);
      } else {
        it.x += it.vx * dt;
        it.y += it.vy * dt;
      }
    }
  }
  state.items = state.items.filter((it) => !it.collected);
}

function handleCanvasTap(clientX, clientY) {
  if (!state || state.paused || state.gameOver || state.levelUpOpen) return;
  if (!state.items || state.items.length === 0) return;

  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const cx = ((clientX - rect.left) / rect.width) * W;
  const cy = ((clientY - rect.top) / rect.height) * H;

  let best = null;
  let bestDist = 42; // generous touch/click hit radius
  for (const it of state.items) {
    if (it.collected) continue;
    const d = Math.hypot(it.x - cx, it.y - cy);
    if (d < bestDist) {
      bestDist = d;
      best = it;
    }
  }
  if (best) {
    SFX.init();
    activateFieldItem(best);
  }
}

function addShockwave(x, y, maxR, color, lineWidth = 4, duration = 0.45, style = "default") {
  if (state.shockwaves.length >= MAX_SHOCKWAVES) state.shockwaves.shift();
  state.shockwaves.push({
    x, y, r: 8, maxR, color, lineWidth,
    life: duration, maxLife: duration,
    style,
    seed: Math.random() * 100,
  });
}

function addSlash(x, y, angle, color = "#e0f2fe") {
  if (state.slashArcs.length >= MAX_SLASHES) state.slashArcs.shift();
  state.slashArcs.push({ x, y, angle, color, life: 0.18, maxLife: 0.18 });
}

function addFloatText(x, y, text, color = "#fff", size = 14) {
  if (state.floatingTexts.length >= MAX_FLOAT_TEXTS) state.floatingTexts.shift();
  state.floatingTexts.push({ x, y, text, color, size, life: 0.85, maxLife: 0.85, vy: -38 });
}

function addParticles(x, y, color, count = 8, speed = 110, gravity = 0, shape = "square") {
  const room = MAX_PARTICLES - state.particles.length;
  const n = Math.min(count, Math.max(0, room));
  for (let i = 0; i < n; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = rand(speed * 0.25, speed);
    const maxLife = rand(0.26, 0.62);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      gravity,
      r: rand(2.2, 5.2),
      color,
      shape,
      rot: Math.random() * Math.PI * 2,
      vrot: rand(-7, 7),
      life: maxLife,
      maxLife,
    });
  }
}

function buildLightningSegments(x1, y1, x2, y2, segments = 10, jitter = 26) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const pts = [{ x: x1, y: y1 }];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const env = Math.sin(t * Math.PI); // tighter near endpoints, wider in middle
    const offset = rand(-jitter, jitter) * (0.35 + env * 0.85);
    pts.push({
      x: x1 + dx * t + nx * offset + rand(-4, 4),
      y: y1 + dy * t + ny * offset + rand(-4, 4),
    });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

function createLightningBolt(x1, y1, x2, y2, options = {}) {
  const {
    segments = 11,
    jitter = 28,
    duration = 0.38,
    width = 1,
    withBranches = true,
    colorOuter = "#0ea5e9",
    colorMid = "#7dd3fc",
    colorCore = "#ffffff",
  } = options;
  const main = buildLightningSegments(x1, y1, x2, y2, segments, jitter);
  const branches = [];
  if (withBranches) {
    const branchCount = 2 + Math.floor(Math.random() * 2);
    for (let b = 0; b < branchCount; b++) {
      const idx = 2 + Math.floor(Math.random() * Math.max(1, main.length - 4));
      const origin = main[idx];
      const baseAngle = Math.atan2(y2 - y1, x2 - x1);
      const side = Math.random() < 0.5 ? -1 : 1;
      const bAngle = baseAngle + side * rand(0.42, 0.95);
      const bLen = rand(38, 86);
      const bx = origin.x + Math.cos(bAngle) * bLen;
      const by = origin.y + Math.sin(bAngle) * bLen;
      branches.push(buildLightningSegments(origin.x, origin.y, bx, by, 4, 12));
    }
  }
  state.lightningBolts.push({
    x1, y1, x2, y2,
    points: main,
    branches,
    width,
    colorOuter,
    colorMid,
    colorCore,
    jitter,
    segments,
    reseedTimer: 0.055,
    life: duration,
    maxLife: duration,
  });
}

function showLiveToast(message, type = "normal") {
  const container = document.getElementById("liveToastContainer");
  const el = document.createElement("div");
  el.className = `live-toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  if (container.children.length > 4) container.removeChild(container.firstChild);
  setTimeout(() => el.remove(), 3000);
}

// ---------------- Entity Spawners ----------------
function spawnAlly(type, customX = null, bonusScale = 1, label = "") {
  const b = state.barracks[type] || { level: 1, x: W / 2 };
  const lv = Math.max(1, b.level);
  const x = customX !== null ? customX : Math.max(36, Math.min(W - 36, b.x + rand(-36, 36)));
  const y = WALL_Y - 22;

  const isSuper = bonusScale > 1.3;
  const presets = {
    knight: {
      hp: (95 + lv * 38) * bonusScale,
      dmg: (16 + lv * 6) * bonusScale,
      speed: 58,
      range: 30,
      atkCd: 0.72,
      radius: isSuper ? 17 : 12,
      isRanged: false,
    },
    archer: {
      hp: (55 + lv * 20) * bonusScale,
      dmg: (18 + lv * 7) * bonusScale,
      speed: 52,
      range: 160,
      atkCd: 0.65,
      radius: 11,
      isRanged: true,
      projKind: "arrow",
    },
    mage: {
      hp: (50 + lv * 18) * bonusScale,
      dmg: (24 + lv * 9) * bonusScale,
      speed: 44,
      range: 170,
      atkCd: 1.12,
      radius: 12,
      isRanged: true,
      splash: 62,
      projKind: "arcane",
    },
  };

  const p = presets[type];
  state.allies.push({
    type, x, y,
    hp: p.hp, maxHp: p.hp,
    dmg: p.dmg, speed: p.speed,
    range: p.range, atkCd: p.atkCd, atkTimer: 0, atkAnim: 0,
    radius: p.radius, isSuper,
    isRanged: p.isRanged, splash: p.splash || 0, projKind: p.projKind || "arrow",
    label,
    seed: Math.random() * 10,
  });

  // Spawn sparkle ring
  addParticles(x, y, isSuper ? "#facc15" : "#7dd3fc", isSuper ? 14 : 5, 70);
}

function spawnEnemy(forcedType = null) {
  const diff = getDifficulty();
  const dmgScale = Math.pow(diff, 0.72);
  let type = forcedType;
  if (!type) {
    const r = Math.random();
    if (state.elapsed > 25 && r < 0.22) type = "tank";
    else if (state.elapsed > 12 && r < 0.50) type = "runner";
    else type = "goblin";
  }

  const presets = {
    goblin:   { hp: 85 * diff,  dmg: 16 * dmgScale, speed: 54 + diff * 2.5, radius: 13, color: "#84cc16", gold: 6,  xp: 12 },
    runner:   { hp: 55 * diff,  dmg: 13 * dmgScale, speed: 95 + diff * 3.5, radius: 11, color: "#fb923c", gold: 6,  xp: 11 },
    tank:     { hp: 290 * diff, dmg: 32 * dmgScale, speed: 34,              radius: 18, color: "#f97316", gold: 18, xp: 30 },
    miniboss: {
      hp: 950 * diff, dmg: 48 * dmgScale, speed: 35, radius: 24,
      color: "#ef4444", gold: 60, xp: 90, isMiniBoss: true,
    },
    boss: {
      hp: (2200 + state.bossCount * 1400) * diff,
      dmg: 75 * Math.pow(diff, 0.78),
      speed: 26,
      radius: 32,
      color: "#f43f5e",
      gold: 180 + state.bossCount * 60,
      xp: 240 + state.bossCount * 70,
      isBoss: true,
    },
  };

  const p = presets[type];
  const enemy = {
    type,
    x: type === "boss" ? W / 2 : rand(44, W - 44),
    y: SPAWN_Y + 6,
    hp: p.hp, maxHp: p.hp,
    dmg: p.dmg, speed: p.speed,
    radius: p.radius, color: p.color,
    gold: p.gold, xp: p.xp,
    atkCd: p.isBoss ? 1.1 : 0.9,
    atkTimer: 0,
    freezeTimer: 0,
    hitFlash: 0,
    isBoss: !!p.isBoss,
    isMiniBoss: !!p.isMiniBoss,
    seed: Math.random() * 10,
  };

  state.enemies.push(enemy);
  addParticles(enemy.x, enemy.y, "#f43f5e", enemy.isBoss ? 22 : 5, 90);

  if (enemy.isBoss) {
    state.activeBoss = enemy;
    SFX.bossWarn();
    addShake(10, 0.55);
    triggerFlash("#ef4444", 0.3);
    addShockwave(enemy.x, enemy.y, 160, "#f43f5e", 5, 0.6, "fire");
    showLiveToast(T(`BOSS #${state.bossCount} ĐÃ XUẤT HIỆN!`, `BOSS #${state.bossCount} HAS ARRIVED!`), "danger");
  }
}

// ---------------- Combat & Rewards ----------------
function damageEnemy(enemy, amount, isCrit = false) {
  if (enemy.hp <= 0) return;
  enemy.hp -= amount;
  enemy.hitFlash = 0.09;

  addFloatText(
    enemy.x + rand(-10, 10),
    enemy.y - enemy.radius,
    `${isCrit ? "CRIT " : "-"}${Math.round(amount)}`,
    isCrit ? "#facc15" : "#fca5a5",
    isCrit ? 15 : 12
  );

  if (enemy.hp <= 0) {
    state.kills++;
    recordLifetimeStat("kills", 1);
    state.gold += enemy.gold;
    gainXp(enemy.xp);
    SFX.kill();
    addParticles(enemy.x, enemy.y, enemy.color, enemy.isBoss ? 38 : 11, enemy.isBoss ? 240 : 120, 60);
    addFloatText(enemy.x, enemy.y - 24, `+${enemy.gold}g`, "#facc15", 13);
    maybeDropItemFromEnemy(enemy);

    if (enemy.isBoss) {
      recordLifetimeStat("bosses", 1);
      addShake(14, 0.6);
      triggerFlash("#facc15", 0.32);
      addShockwave(enemy.x, enemy.y, 200, "#facc15", 6, 0.65, "gold");
      showLiveToast(T(`ĐÃ HẠ BOSS #${state.bossCount}! (+${enemy.gold} vàng)`, `BOSS #${state.bossCount} DEFEATED! (+${enemy.gold} gold)`), "epic");
      state.activeBoss = null;
      state.bossTimer = state.bossInterval;
      advanceChapterTheme();
      openRelicModal();
    }
  }
}

function advanceChapterTheme() {
  state.chapter++;
  state.prevThemeIndex = state.themeIndex;
  state.themeIndex = (state.themeIndex + 1) % CHAPTER_THEMES.length;
  state.themeBlend = 0;
  state.blizzardGustTimer = 5.5;
  state.blizzardGustActive = 0;
  const theme = CHAPTER_THEMES[state.themeIndex];
  addFloatText(W / 2, 248, T(`${theme.icon} CHƯƠNG ${state.chapter}: ${theme.name.toUpperCase()}`, `${theme.icon} CHAPTER ${state.chapter}: ${theme.name.toUpperCase()}`), "#fef08a", 18);
  addFloatText(W / 2, 274, theme.buffDesc, "#7dd3fc", 13);
  showLiveToast(T(`${theme.icon} Chương ${state.chapter} (${theme.name}): ${theme.buffDesc}`, `${theme.icon} Chapter ${state.chapter} (${theme.name}): ${theme.buffDesc}`), "epic");
}

function gainXp(amount) {
  state.xp += amount;
  while (state.xp >= state.xpToNext) {
    state.xp -= state.xpToNext;
    state.level++;
    state.xpToNext = Math.floor(100 * Math.pow(1.28, state.level - 1));
    SFX.levelUp();
    openLevelUpModal();
  }
}

// ---------------- Skills with Upgraded VFX ----------------
function castSkill(key, freeCast = false) {
  const s = state.skills[key];
  if (!s) return;
  if (!freeCast && s.cd > 0) return;

  const cdMult = Math.max(0.45, 1 - getRelicCount("hourglass") * 0.12);
  if (!freeCast) s.cd = Math.max(2.5, (s.maxCd - (s.level - 1) * 0.45) * cdMult);
  const diff = getDifficulty();

  if (key === "meteor") {
    const count = 3 + s.level;
    const dmg = (100 + s.level * 50) * Math.sqrt(diff);
    for (let i = 0; i < count; i++) {
      const target = state.enemies.length > 0
        ? state.enemies[Math.floor(Math.random() * state.enemies.length)]
        : null;
      const tx = target ? Math.max(50, Math.min(W - 50, target.x + rand(-40, 40))) : rand(70, W - 70);
      const ty = target ? Math.max(160, Math.min(WALL_Y - 50, target.y + rand(-30, 30))) : rand(200, 620);
      state.meteors.push({
        x: tx + 130,
        y: ty - 290,
        tx, ty,
        delay: i * 0.14,
        speed: 780,
        dmg,
        radius: 90,
      });
    }
    addFloatText(W / 2, 330, T("MƯA THIÊN THẠCH!", "METEOR SHOWER!"), "#fb923c", 20);
  }

  if (key === "frost") {
    const freezeDur = 3.0 + s.level * 0.65;
    const dmg = (42 + s.level * 24) * Math.sqrt(diff);
    SFX.freeze();
    addShake(4.5, 0.22);
    triggerFlash("#38bdf8", 0.26);
    addShockwave(W / 2, WALL_Y - 20, 680, "#7dd3fc", 6, 0.78, "frost");
    addShockwave(W / 2, WALL_Y - 20, 440, "#e0f2fe", 4, 0.56, "frost");
    state.enemies.forEach((e, idx) => {
      e.freezeTimer = Math.max(e.freezeTimer, e.isBoss ? freezeDur * 0.55 : freezeDur);
      damageEnemy(e, dmg, false);
      if (idx < 10) addShockwave(e.x, e.y, 38, "#bae6fd", 2.5, 0.34, "frost");
      if (idx < 18) addParticles(e.x, e.y, "#bae6fd", 4, 95, 10, "shard");
    });
    // Pixel diamond snowflakes & blizzard shards
    for (let i = 0; i < 36; i++) {
      const life = rand(0.85, 1.4);
      state.particles.push({
        x: rand(10, W - 10), y: rand(90, WALL_Y - 30),
        vx: rand(-38, 38), vy: rand(26, 82),
        gravity: 0, r: rand(2.5, 5), color: i % 3 === 0 ? "#ffffff" : "#bae6fd",
        shape: i % 2 === 0 ? "diamond" : "shard",
        rot: rand(0, Math.PI * 2), vrot: rand(-6, 6),
        life, maxLife: life,
      });
    }
    addFloatText(W / 2, 370, T(`BÃO BĂNG (${freezeDur.toFixed(1)}s)`, `FROST STORM (${freezeDur.toFixed(1)}s)`), "#7dd3fc", 20);
  }

  if (key === "lightning") {
    const targets = [...state.enemies]
      .sort((a, b) => b.hp - a.hp)
      .slice(0, 3 + s.level);
    const stormBonus = CHAPTER_THEMES[state.themeIndex].id === "storm" ? 1.2 : 1.0;
    const dmg = (115 + s.level * 58) * Math.sqrt(diff) * stormBonus;
    SFX.zap();
    addShake(7, 0.24);
    triggerFlash("#e0f2fe", 0.2);
    addShockwave(W / 2, WALL_Y - 12, 72, "#38bdf8", 3.5, 0.32, "lightning");
    targets.forEach((e, idx) => {
      // Main crackling sky-and-turret bolt with forked branches
      createLightningBolt(W / 2, WALL_Y - 12, e.x, e.y, {
        segments: 11,
        jitter: 30,
        duration: 0.42,
        width: 1.15,
        withBranches: true,
        colorOuter: "#0284c7",
        colorMid: "#38bdf8",
        colorCore: "#fef9c3",
      });
      // Vertical sky strike on primary / Boss target for extra drama
      if (idx === 0 || e.isBoss) {
        createLightningBolt(e.x + rand(-24, 24), 40, e.x, e.y, {
          segments: 10,
          jitter: 24,
          duration: 0.38,
          width: 1.35,
          withBranches: true,
          colorOuter: "#2563eb",
          colorMid: "#fde047",
          colorCore: "#ffffff",
        });
      }
      // Chain arc to previous target
      if (idx > 0) {
        const prev = targets[idx - 1];
        createLightningBolt(prev.x, prev.y, e.x, e.y, {
          segments: 6,
          jitter: 16,
          duration: 0.28,
          width: 0.72,
          withBranches: false,
          colorOuter: "#0ea5e9",
          colorMid: "#bae6fd",
          colorCore: "#ffffff",
        });
      }
      addShockwave(e.x, e.y, 58, "#fde047", 3.5, 0.34, "lightning");
      addShockwave(e.x, e.y, 34, "#7dd3fc", 2, 0.24, "lightning");
      damageEnemy(e, dmg, true);
      addParticles(e.x, e.y, "#fde047", 10, 170, 0, "spark");
      addParticles(e.x, e.y, "#7dd3fc", 8, 130, 0, "diamond");
    });
  }

  if (key === "rally") {
    const heal = Math.floor(state.baseMaxHp * (0.12 + s.level * 0.03));
    state.baseHp = Math.min(state.baseMaxHp, state.baseHp + heal);
    state.rallyBuffTimer = 6 + s.level * 1.2;
    addShockwave(W / 2, WALL_Y, 460, "#4ade80", 6, 0.68, "rally");
    addShockwave(W / 2, WALL_Y, 280, "#facc15", 4, 0.5, "gold");
    triggerFlash("#4ade80", 0.18);
    state.allies.forEach((a, idx) => {
      a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.45);
      if (idx < 10) addShockwave(a.x, a.y, 34, "#4ade80", 2.2, 0.36, "rally");
      if (idx < 16) addParticles(a.x, a.y, "#facc15", 4, 80, -70, "diamond");
    });
    SFX.levelUp();
    addFloatText(W / 2, WALL_Y - 48, T(`CUỒNG NỘ! +${heal} HP`, `RALLY! +${heal} HP`), "#4ade80", 18);
  }
}

// ---------------- Upgrades & Level Up ----------------
function upgradeBarrack(key) {
  const cost = getBarrackCost(key);
  if (state.gold < cost) return false;
  state.gold -= cost;
  state.barracks[key].level++;
  SFX.levelUp();
  addShockwave(state.barracks[key].x, WALL_Y + 4, 65, "#facc15", 3, 0.38, "gold");
  spawnAlly(key);
  addFloatText(state.barracks[key].x, WALL_Y - 45, `UP LV.${state.barracks[key].level}`, "#facc15", 16);
  return true;
}

function upgradeWall() {
  const cost = getWallCost();
  if (state.gold < cost) return false;
  state.gold -= cost;
  state.wallLevel++;
  state.baseMaxHp += 250;
  state.baseHp = Math.min(state.baseMaxHp, state.baseHp + 350);
  SFX.levelUp();
  addShockwave(W / 2, WALL_Y, 220, "#4ade80", 4, 0.45, "rally");
  addFloatText(W / 2, WALL_Y - 25, T("THÀNH +250 MAX HP", "WALL +250 MAX HP"), "#4ade80", 16);
  return true;
}

function openLevelUpModal() {
  const pool = [
    { key: "meteor", title: `${T("Mưa Thiên Thạch", "Meteor Shower")} Lv.${state.skills.meteor.level + 1}`, desc: T("+1 thiên thạch, tăng mạnh sát thương diện rộng", "+1 meteor & massive AoE damage boost"), icon: "☄️" },
    { key: "frost", title: `${T("Bão Băng", "Frost Storm")} Lv.${state.skills.frost.level + 1}`, desc: T("+0.65s đóng băng toàn sân & giảm hồi chiêu", "+0.65s full-field freeze & shorter cooldown"), icon: "❄️" },
    { key: "lightning", title: `${T("Sấm Sét", "Chain Lightning")} Lv.${state.skills.lightning.level + 1}`, desc: T("+1 mục tiêu giật sét, ưu tiên Boss & Quái trâu", "+1 lightning target, prioritizes Boss & Tanks"), icon: "⚡" },
    { key: "rally", title: `${T("Cuồng Nộ", "Battle Rally")} Lv.${state.skills.rally.level + 1}`, desc: T("Tăng thời gian x1.6 tốc đánh quân ta & hồi máu thành", "Longer 1.6x ally attack speed & castle heal"), icon: "🔥" },
  ];

  const shuffled = pool.sort(() => Math.random() - 0.5).slice(0, 3);

  // When recording Shorts video, auto-pick immediately without pausing canvas (prevents 6s freeze!)
  if (window.__RECORDING_STATUS === "recording") {
    const pick = shuffled[0];
    const s = state.skills[pick.key];
    s.level++;
    s.cd = 0;
    addShockwave(W / 2, WALL_Y - 40, 240, "#facc15", 4, 0.5, "gold");
    addFloatText(W / 2, 290, `✨ LV.${state.level}! ${s.icon} ${s.name} Lv.${s.level}`, "#fef08a", 18);
    showLiveToast(`Nâng cấp ${s.icon} ${s.name} lên Lv.${s.level}!`, "epic");
    return;
  }

  state.modalMode = "skill";
  state.pendingChoices = shuffled;
  state.levelUpOpen = true;
  state.autoPickCountdown = 6.0;

  const titleEl = document.querySelector("#levelUpModal .modal-title");
  if (titleEl) titleEl.innerHTML = T(`✨ LÊN CẤP <span id="modalLevelNum">${state.level}</span>!`, `✨ LEVEL UP <span id="modalLevelNum">${state.level}</span>!`);
  const subEl = document.querySelector("#levelUpModal .modal-sub");
  if (subEl) subEl.innerHTML = T('Chọn 1 kỹ năng nâng cấp (<span id="autoPickTimer">6</span>s tự chọn)', 'Choose 1 skill upgrade (<span id="autoPickTimer">6</span>s auto-pick)');
  const container = document.getElementById("upgradeChoices");
  container.innerHTML = "";
  shuffled.forEach((opt) => {
    const btn = document.createElement("button");
    btn.className = "upgrade-choice-btn";
    btn.innerHTML = `
      <div class="choice-icon">${opt.icon}</div>
      <div>
        <div class="choice-title">${opt.title}</div>
        <div class="choice-desc">${opt.desc}</div>
      </div>
    `;
    btn.onclick = () => selectLevelUpChoice(opt.key);
    container.appendChild(btn);
  });

  document.getElementById("levelUpModal").classList.remove("hidden");
}

function selectLevelUpChoice(choiceKey) {
  if (!state.levelUpOpen) return;
  state.levelUpOpen = false;
  document.getElementById("levelUpModal").classList.add("hidden");
  if (state.modalMode === "relic") {
    state.modalMode = "skill";
    grantRelic(choiceKey);
    return;
  }
  state.skills[choiceKey].level++;
  state.skills[choiceKey].cd = 0;
  showLiveToast(T(`Nâng cấp ${state.skills[choiceKey].icon} ${state.skills[choiceKey].name} lên Lv.${state.skills[choiceKey].level}!`, `Upgraded ${state.skills[choiceKey].icon} ${state.skills[choiceKey].name} to Lv.${state.skills[choiceKey].level}!`), "epic");
}

// ---------------- Live Interactive API ----------------
window.LiveGameAPI = {
  onLike(user = "Viewer", count = 1) {
    const spawns = Math.min(5, Math.max(1, Math.ceil(count / 5)));
    for (let i = 0; i < spawns; i++) spawnAlly("knight", rand(60, W - 60), 1, user);
    showLiveToast(T(`❤️ ${user} thả tim -> Triệu hồi ${spawns} Lính Kiếm!`, `❤️ ${user} liked -> Summoned ${spawns} Knights!`));
  },
  onGift(giftType, user = "VIP") {
    if (giftType === "rose") {
      state.gold += 40;
      for (let i = 0; i < 3; i++) spawnAlly("archer", rand(70, W - 70), 1.15, user);
      showLiveToast(T(`🌹 ${user} tặng Hoa Hồng -> +3 Cung Thủ & +40 vàng!`, `🌹 ${user} sent Rose -> +3 Archers & +40g!`));
    } else if (giftType === "heart") {
      for (let i = 0; i < 2; i++) spawnAlly("mage", rand(90, W - 90), 1.25, user);
      castSkill("rally", true);
      showLiveToast(T(`🫰 ${user} Bắn Tim -> +2 Pháp Sư & Cuồng Nộ!`, `🫰 ${user} sent Heart -> +2 Mages & Rally!`), "epic");
    } else if (giftType === "galaxy") {
      castSkill("meteor", true);
      spawnAlly("knight", W / 2, 2.4, `👑 ${user}`);
      spawnAlly("knight", W / 2 - 48, 1.8, user);
      spawnAlly("knight", W / 2 + 48, 1.8, user);
      showLiveToast(T(`🌌 ${user} tặng GALAXY -> Mưa Thiên Thạch + Siêu Kỵ Sĩ!`, `🌌 ${user} sent GALAXY -> Meteor Shower + Golden Paladin!`), "epic");
    } else if (giftType === "troll") {
      spawnEnemy("miniboss");
      SFX.bossWarn();
      showLiveToast(T(`😈 ${user} tặng Quà Troll -> Triệu hồi MINI-BOSS!`, `😈 ${user} sent Troll Gift -> MINI-BOSS Summoned!`), "danger");
    } else if (giftType === "chest") {
      for (let i = 0; i < 3; i++) {
        spawnFieldItem(W / 2 + (i - 1) * 95 + rand(-18, 18), rand(300, 520), null, { fromBoss: i === 1 });
      }
      SFX.pickup();
      showLiveToast(T(`🎁 ${user} thả Rương Vật Phẩm -> Rơi 3 Item trên sân!`, `🎁 ${user} dropped Treasure Chest -> 3 Field Items!`), "epic");
    }
  },
  dropItem(itemType = null) {
    spawnFieldItem(rand(80, W - 80), rand(260, 540), itemType);
  },
  nextTheme() {
    advanceChapterTheme();
  },
  async recordShorts(durationSec = 32, preset = "default") {
    window.__RECORDING_STATUS = "recording";
    window.__LAST_RECORDING_RESULT = null;
    const chkUpgrade = document.getElementById("chkAutoUpgrade");
    if (chkUpgrade) chkUpgrade.checked = true;
    const chkSkill = document.getElementById("chkAutoSkill");
    if (chkSkill) chkSkill.checked = true;
    const chkPick = document.getElementById("chkAutoPick");
    if (chkPick) chkPick.checked = true;
    if (state.paused || state.gameOver) beginPlay(false);

    // Apply visual & build preset so each episode looks completely fresh!
    if (preset === "storm") {
      state.chapter = 2; state.themeIndex = 1; state.prevThemeIndex = 1; state.themeBlend = 1;
      state.wallLevel = 3; state.barracks.knight.level = 3; state.barracks.archer.level = 3; state.barracks.mage.level = 2;
      state.relics = { storm_core: 2, hourglass: 1 };
    } else if (preset === "blizzard") {
      state.chapter = 3; state.themeIndex = 2; state.prevThemeIndex = 2; state.themeBlend = 1;
      state.wallLevel = 3; state.barracks.archer.level = 4; state.barracks.mage.level = 3; state.barracks.knight.level = 2;
      state.relics = { frostfire_staff: 2, piercing_arrow: 2 };
    } else if (preset === "blood") {
      state.chapter = 4; state.themeIndex = 3; state.prevThemeIndex = 3; state.themeBlend = 1;
      state.wallLevel = 4; state.barracks.knight.level = 4; state.barracks.archer.level = 3; state.barracks.mage.level = 3;
      state.relics = { vampire_blade: 2, thorn_shield: 2 };
    } else if (preset === "boss_rush") {
      state.chapter = 2; state.themeIndex = 1; state.prevThemeIndex = 1; state.themeBlend = 1;
      state.wallLevel = 4; state.barracks.knight.level = 4; state.barracks.archer.level = 4; state.barracks.mage.level = 3;
      state.relics = { vampire_blade: 1, storm_core: 2, piercing_arrow: 1 };
    }

    const videoStream = canvas.captureStream(30);
    const audioStream = SFX.getRecordStream();
    const tracks = [...videoStream.getVideoTracks()];
    if (audioStream) tracks.push(...audioStream.getAudioTracks());
    const combined = new MediaStream(tracks);

    const candidates = [
      { mime: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", ext: "mp4" },
      { mime: "video/mp4", ext: "mp4" },
      { mime: "video/webm;codecs=vp9,opus", ext: "webm" },
      { mime: "video/webm;codecs=vp8,opus", ext: "webm" },
      { mime: "video/webm", ext: "webm" },
    ];
    const picked = candidates.find((c) => window.MediaRecorder && MediaRecorder.isTypeSupported(c.mime)) || { mime: "", ext: "webm" };
    const chunks = [];
    const recorder = picked.mime
      ? new MediaRecorder(combined, { mimeType: picked.mime, videoBitsPerSecond: 6000000 })
      : new MediaRecorder(combined, { videoBitsPerSecond: 6000000 });

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: picked.mime || "video/webm" });
        try {
          const resp = await fetch(`/api/save-video?ext=${picked.ext}`, {
            method: "POST",
            headers: { "Content-Type": "application/octet-stream" },
            body: blob,
          });
          const data = await resp.json();
          window.__LAST_RECORDING_RESULT = data;
          window.__RECORDING_STATUS = "done";
          document.title = `RECORDING_DONE:${data.filename}:${data.bytes}`;
          showLiveToast(`🎬 Đã quay xong Shorts (${(data.bytes / 1024 / 1024).toFixed(1)} MB)!`, "epic");
          resolve(data);
        } catch (err) {
          window.__RECORDING_STATUS = "error";
          resolve({ ok: false, error: String(err) });
        }
      };
    });

    recorder.start(500);
    showLiveToast(`🔴 Đang quay YouTube Shorts (${durationSec}s · ${preset})...`, "epic");

    // Curated action timeline per preset!
    const timers = preset === "blood" ? [
      setTimeout(() => { spawnEnemy("goblin"); spawnEnemy("goblin"); spawnEnemy("tank"); LiveGameAPI.onGift("heart", "HuyetNguyet"); }, 1200),
      setTimeout(() => LiveGameAPI.onGift("troll", "QuyVuong_1"), 4500),
      setTimeout(() => LiveGameAPI.onGift("chest", "KhoBauVIP"), 8500),
      setTimeout(() => LiveGameAPI.onGift("troll", "QuyVuong_2"), 12500),
      setTimeout(() => LiveGameAPI.onGift("galaxy", "SieuKySi"), 16500),
      setTimeout(() => LiveGameAPI.onGift("troll", "QuyVuong_3"), 21500),
      setTimeout(() => { castSkill("lightning", true); LiveGameAPI.onGift("chest", "FinalLoot"); }, 25500),
    ] : preset === "storm" ? [
      setTimeout(() => LiveGameAPI.onGift("rose", "StormArcher"), 1500),
      setTimeout(() => { castSkill("lightning", true); LiveGameAPI.onGift("chest", "ThunderLoot"); }, 6000),
      setTimeout(() => LiveGameAPI.onGift("troll", "StormBoss"), 11000),
      setTimeout(() => LiveGameAPI.onGift("heart", "MageSquad"), 16000),
      setTimeout(() => LiveGameAPI.onGift("galaxy", "SkyStrike"), 22000),
    ] : preset === "blizzard" ? [
      setTimeout(() => LiveGameAPI.onGift("heart", "FrostMage"), 1500),
      setTimeout(() => { castSkill("frost", true); LiveGameAPI.onGift("rose", "IceRanger"); }, 6500),
      setTimeout(() => LiveGameAPI.onGift("troll", "FrostGiant"), 12000),
      setTimeout(() => LiveGameAPI.onGift("chest", "IceChest"), 17500),
      setTimeout(() => LiveGameAPI.onGift("galaxy", "BlizzardKing"), 23000),
    ] : [
      setTimeout(() => LiveGameAPI.onLike("FanGameVN", 15), 2000),
      setTimeout(() => LiveGameAPI.onGift("rose", "HungVIP"), 5500),
      setTimeout(() => LiveGameAPI.onGift("chest", "KhoBau99"), 10000),
      setTimeout(() => LiveGameAPI.onGift("heart", "LinhCute"), 14500),
      setTimeout(() => LiveGameAPI.onGift("troll", "BossTroll"), 18500),
      setTimeout(() => LiveGameAPI.onGift("galaxy", "DaiGiaVIP"), 23000),
      setTimeout(() => LiveGameAPI.nextTheme(), 27000),
    ];

    timers.push(setTimeout(() => {
      timers.forEach(clearTimeout);
      if (recorder.state !== "inactive") recorder.stop();
    }, durationSec * 1000));

    return donePromise;
  },
};

// ---------------- Update Loop ----------------
function update(dt) {
  if (state.paused) return;

  if (state.gameOver) {
    const chk = document.getElementById("chkAutoRestart");
    const hint = document.getElementById("autoRestartHint");
    const timerEl = document.getElementById("autoRestartTimer");
    if (chk && chk.checked) {
      if (hint) hint.classList.remove("hidden");
      state.autoRestartCountdown -= dt;
      if (timerEl) timerEl.textContent = Math.max(0, Math.ceil(state.autoRestartCountdown));
      if (state.autoRestartCountdown <= 0) restartGame();
    } else if (hint) {
      hint.classList.add("hidden");
    }
    return;
  }

  if (state.levelUpOpen) {
    const autoPick = document.getElementById("chkAutoPick").checked;
    if (autoPick) {
      state.autoPickCountdown -= dt;
      document.getElementById("autoPickTimer").textContent = Math.max(0, Math.ceil(state.autoPickCountdown));
      if (state.autoPickCountdown <= 0 && state.pendingChoices.length > 0) {
        selectLevelUpChoice(state.pendingChoices[0].key);
      }
    }
    return;
  }

  state.elapsed += dt;
  const diff = getDifficulty();

  // Camera shake & flash decay
  if (state.shakeTime > 0) {
    state.shakeTime -= dt;
    if (state.shakeTime <= 0) state.shakePower = 0;
  }
  if (state.screenFlash.alpha > 0) {
    state.screenFlash.alpha = Math.max(0, state.screenFlash.alpha - dt * 1.1);
  }

  // Buff & Skill cooldowns
  if (state.rallyBuffTimer > 0) state.rallyBuffTimer -= dt;
  const autoSkill = document.getElementById("chkAutoSkill").checked;
  for (const key of Object.keys(state.skills)) {
    const s = state.skills[key];
    if (s.cd > 0) s.cd = Math.max(0, s.cd - dt);
    if (autoSkill && s.cd <= 0 && state.enemies.length >= (key === "meteor" ? 4 : 2)) {
      castSkill(key);
    }
  }

  // Auto-upgrade barracks
  if (document.getElementById("chkAutoUpgrade").checked) {
    const order = ["knight", "archer", "mage"];
    const cheapest = order.sort((a, b) => getBarrackCost(a) - getBarrackCost(b))[0];
    if (state.gold >= getBarrackCost(cheapest)) upgradeBarrack(cheapest);
  }

  // Boss Timer
  if (!state.activeBoss) {
    state.bossTimer -= dt;
    if (state.bossTimer <= 0) {
      state.bossCount++;
      spawnEnemy("boss");
      // Boss brings an escort squad!
      for (let i = 0; i < 2; i++) spawnEnemy("tank");
      for (let i = 0; i < 3; i++) spawnEnemy("runner");
    }
  }

  // Enemy Spawner (faster & denser over time)
  state.enemySpawnTimer -= dt;
  if (state.enemySpawnTimer <= 0) {
    const count = Math.min(6, 1 + Math.floor(state.elapsed / 40));
    for (let i = 0; i < count; i++) spawnEnemy();
    state.enemySpawnTimer = Math.max(0.24, 1.1 / Math.pow(diff, 0.72));
  }

  // Barracks Spawners
  for (const key of Object.keys(state.barracks)) {
    const b = state.barracks[key];
    if (b.level <= 0) continue;
    b.timer -= dt;
    if (b.timer <= 0) {
      const burst = 1 + Math.floor((b.level - 1) / 4);
      for (let i = 0; i < burst; i++) {
        if (state.allies.length < 75) spawnAlly(key);
      }
      b.timer = Math.max(1.1, b.baseInterval * Math.pow(0.92, b.level - 1));
    }
  }

  // Wall Auto-Turret
  state.turretTimer -= dt;
  if (state.enemies.length > 0) {
    let closest = null;
    let minD = 290;
    for (const e of state.enemies) {
      const d = WALL_Y - e.y;
      if (d < minD) { minD = d; closest = e; }
    }
    if (closest) {
      state.turretAngle = Math.atan2(closest.y - (WALL_Y - 12), closest.x - W / 2);
      if (state.turretTimer <= 0) {
        const tDmg = 10 + state.wallLevel * 5;
        state.turretShotCount = (state.turretShotCount || 0) + 1;
        state.projectiles.push({
          x: W / 2, y: WALL_Y - 12,
          target: closest, speed: 490,
          angle: state.turretAngle,
          dmg: tDmg,
          kind: "bolt", splash: 0,
        });
        SFX.shoot();
        // Relic: Storm Core -> every 4th turret shot triggers chain lightning!
        const stormCore = getRelicCount("storm_core");
        if (stormCore > 0 && state.turretShotCount % 4 === 0) {
          const chainTargets = [...state.enemies]
            .filter((e) => e.hp > 0)
            .sort((a, b) => dist(closest, a) - dist(closest, b))
            .slice(0, 3);
          const boltDmg = tDmg * (1.2 * stormCore);
          let prevX = W / 2, prevY = WALL_Y - 12;
          chainTargets.forEach((ce) => {
            createLightningBolt(prevX, prevY, ce.x, ce.y, {
              segments: 7, jitter: 16, duration: 0.25, width: 0.78, withBranches: false,
            });
            damageEnemy(ce, boltDmg, true);
            prevX = ce.x; prevY = ce.y;
          });
          SFX.zap();
        }
        state.turretTimer = Math.max(0.28, 0.72 - state.wallLevel * 0.04);
      }
    }
  }

  // Update Falling Meteors
  for (const m of state.meteors) {
    if (m.delay > 0) { m.delay -= dt; continue; }
    const d = Math.hypot(m.tx - m.x, m.ty - m.y);
    const step = m.speed * dt;
    // Fiery pixel ember & smoke trail
    addParticles(m.x, m.y, "#f97316", 2, 55, -10, "square");
    if (Math.random() < 0.65) addParticles(m.x, m.y, "#fde047", 1, 35, 0, "diamond");
    if (d <= step) {
      m.hit = true;
      SFX.explode();
      addShake(10, 0.32);
      triggerFlash("#f97316", 0.24);
      addShockwave(m.tx, m.ty, m.radius * 1.08, "#fb923c", 5.5, 0.48, "fire");
      addShockwave(m.tx, m.ty, m.radius * 0.62, "#fde047", 3.5, 0.32, "fire");
      addParticles(m.tx, m.ty, "#f97316", 18, 210, 50, "square");
      addParticles(m.tx, m.ty, "#fde047", 12, 160, 10, "spark");
      addParticles(m.tx, m.ty, "#ef4444", 8, 125, 30, "diamond");
      if (state.craters.length >= MAX_CRATERS) state.craters.shift();
      state.craters.push({ x: m.tx, y: m.ty, r: 38, life: 5.0, maxLife: 5.0, seed: Math.random() * 10 });
      state.enemies.forEach((e) => {
        if (Math.hypot(e.x - m.tx, e.y - m.ty) <= m.radius + e.radius) {
          damageEnemy(e, m.dmg, true);
        }
      });
    } else {
      const ang = Math.atan2(m.ty - m.y, m.tx - m.x);
      m.x += Math.cos(ang) * step;
      m.y += Math.sin(ang) * step;
    }
  }
  state.meteors = state.meteors.filter((m) => !m.hit);

  // Update Allies
  const isBloodMoon = CHAPTER_THEMES[state.themeIndex].id === "blood";
  const atkMult = (state.rallyBuffTimer > 0 ? 1.6 : 1.0) * (isBloodMoon ? 1.15 : 1.0);
  const allyDmgMult = (state.rallyBuffTimer > 0 ? 1.25 : 1.0) * (isBloodMoon ? 1.15 : 1.0);
  for (const a of state.allies) {
    if (a.atkTimer > 0) a.atkTimer -= dt * atkMult;
    if (a.atkAnim > 0) a.atkAnim = Math.max(0, a.atkAnim - dt * 5);

    let target = null;
    let minD = Infinity;
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const d = dist(a, e);
      if (d < minD) { minD = d; target = e; }
    }

    if (target && minD <= a.range + target.radius) {
      if (a.atkTimer <= 0) {
        a.atkTimer = a.atkCd;
        a.atkAnim = 1;
        const ang = Math.atan2(target.y - a.y, target.x - a.x);
        if (a.isRanged) {
          const pierce = a.type === "archer" ? getRelicCount("piercing_arrow") : 0;
          const frostfire = a.type === "mage" ? getRelicCount("frostfire_staff") : 0;
          state.projectiles.push({
            x: a.x, y: a.y, target, speed: 400, angle: ang,
            dmg: a.dmg * allyDmgMult * (frostfire > 0 ? 1 + 0.25 * frostfire : 1),
            kind: a.projKind, splash: a.splash,
            pierce,
            chillDur: frostfire > 0 ? 2.2 : 0,
            hitSet: pierce > 0 ? new Set() : null,
          });
          SFX.shoot();
        } else {
          const dealt = a.dmg * allyDmgMult;
          addSlash(target.x, target.y, ang, a.isSuper ? "#facc15" : "#bae6fd");
          damageEnemy(target, dealt);
          // Relic: Vampire Blade -> Knights lifesteal!
          const vamp = getRelicCount("vampire_blade");
          if (vamp > 0 && a.hp < a.maxHp) {
            a.hp = Math.min(a.maxHp, a.hp + dealt * 0.15 * vamp);
          }
          SFX.hit();
        }
      }
    } else if (target) {
      const angle = Math.atan2(target.y - a.y, target.x - a.x);
      a.x += Math.cos(angle) * a.speed * dt;
      a.y += Math.sin(angle) * a.speed * dt;
    } else if (a.y > 260) {
      a.y -= a.speed * 0.55 * dt;
    }
  }

  // Update Enemies
  const enemyAtkMult = isBloodMoon ? 1.15 : 1.0;
  const enemyDmgMult = isBloodMoon ? 1.15 : 1.0;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    if (e.hitFlash > 0) e.hitFlash -= dt;
    if (e.chillTimer > 0) e.chillTimer = Math.max(0, e.chillTimer - dt);
    if (e.freezeTimer > 0) {
      e.freezeTimer -= dt;
      continue;
    }
    if (e.atkTimer > 0) e.atkTimer -= dt * enemyAtkMult;

    let blocker = null;
    let minD = e.radius + 26;
    for (const a of state.allies) {
      if (a.hp <= 0) continue;
      const d = dist(e, a);
      if (d < minD) { minD = d; blocker = a; }
    }

    if (blocker) {
      if (e.atkTimer <= 0) {
        e.atkTimer = e.atkCd;
        const dealt = e.dmg * enemyDmgMult;
        if (e.isBoss || e.isMiniBoss) {
          // Boss cleave AoE damages all nearby allies
          addShockwave(e.x, e.y, e.radius + 45, "#f43f5e", 3, 0.25);
          state.allies.forEach((a) => {
            if (dist(e, a) <= e.radius + 48) {
              a.hp -= dealt;
              addParticles(a.x, a.y, "#fca5a5", 4, 70);
            }
          });
        } else {
          blocker.hp -= dealt;
          addParticles(blocker.x, blocker.y, "#fca5a5", 4, 60);
        }
      }
    } else if (e.y + e.radius >= WALL_Y - 6) {
      if (e.atkTimer <= 0) {
        e.atkTimer = e.atkCd;
        const wallDmg = e.dmg * enemyDmgMult;
        state.baseHp -= wallDmg;
        addShake(e.isBoss ? 7 : 2.5, 0.14);
        addParticles(e.x, WALL_Y - 4, "#ef4444", 6, 85);
        // Relic: Thorn Shield -> reflect damage & slight knockback
        const thorns = getRelicCount("thorn_shield");
        if (thorns > 0 && e.hp > 0) {
          damageEnemy(e, wallDmg * 0.35 * thorns, false);
          if (!e.isBoss) e.y -= 14;
        }
        if (state.baseHp <= 0) {
          state.baseHp = 0;
          triggerGameOver();
          return;
        }
      }
    } else {
      const chillSlow = e.chillTimer > 0 ? 0.8 : 1.0;
      e.y += e.speed * chillSlow * dt;
    }
  }

  // Update Projectiles
  for (const p of state.projectiles) {
    if (!p.target || p.target.hp <= 0) { p.dead = true; continue; }
    const d = dist(p, p.target);
    p.angle = Math.atan2(p.target.y - p.y, p.target.x - p.x);
    if (p.kind === "arcane") addParticles(p.x, p.y, "#e879f9", 1, 25);

    if (d <= p.speed * dt + p.target.radius) {
      if (p.splash > 0) {
        addShockwave(p.target.x, p.target.y, p.splash, p.chillDur > 0 ? "#38bdf8" : "#e879f9", 3, 0.28);
        addParticles(p.target.x, p.target.y, p.chillDur > 0 ? "#7dd3fc" : "#e879f9", 10, 125);
        state.enemies.forEach((e) => {
          if (dist(p.target, e) <= p.splash + e.radius) {
            if (p.chillDur > 0) e.chillTimer = Math.max(e.chillTimer || 0, p.chillDur);
            damageEnemy(e, p.dmg);
          }
        });
        p.dead = true;
      } else {
        damageEnemy(p.target, p.dmg);
        if (p.pierce > 0 && p.hitSet) {
          p.hitSet.add(p.target);
          p.pierce--;
          let nextTarget = null;
          let nextDist = 140;
          for (const e of state.enemies) {
            if (e.hp > 0 && !p.hitSet.has(e)) {
              const ed = dist(p.target, e);
              if (ed < nextDist) { nextDist = ed; nextTarget = e; }
            }
          }
          if (nextTarget) {
            p.target = nextTarget;
          } else {
            p.dead = true;
          }
        } else {
          p.dead = true;
        }
      }
    } else {
      p.x += Math.cos(p.angle) * p.speed * dt;
      p.y += Math.sin(p.angle) * p.speed * dt;
    }
  }

  // Cleanup entities
  state.allies = state.allies.filter((a) => a.hp > 0);
  state.enemies = state.enemies.filter((e) => e.hp > 0);
  state.projectiles = state.projectiles.filter((p) => !p.dead);

  // Update Field Drop Items
  updateFieldItems(dt);

  // Update VFX pools
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += (pt.gravity || 0) * dt;
    if (pt.vrot) pt.rot = (pt.rot || 0) + pt.vrot * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  for (const sw of state.shockwaves) {
    sw.life -= dt;
    const t = 1 - sw.life / sw.maxLife;
    sw.r = sw.maxR * (1 - Math.pow(1 - t, 3));
  }
  state.shockwaves = state.shockwaves.filter((sw) => sw.life > 0);

  for (const cr of state.craters) cr.life -= dt;
  state.craters = state.craters.filter((cr) => cr.life > 0);

  for (const sl of state.slashArcs) sl.life -= dt;
  state.slashArcs = state.slashArcs.filter((sl) => sl.life > 0);

  for (const ft of state.floatingTexts) {
    ft.y += ft.vy * dt;
    ft.life -= dt;
  }
  state.floatingTexts = state.floatingTexts.filter((ft) => ft.life > 0);

  // Update Chapter Weather Pool & Environmental Mechanics (zero allocation, 60 FPS)
  if (state.themeBlend < 1) state.themeBlend = Math.min(1, state.themeBlend + dt / 1.8);
  const curTheme = CHAPTER_THEMES[state.themeIndex];
  if (curTheme.weather === "rain") {
    state.stormFlashTimer -= dt;
    if (state.stormFlashTimer <= 0) {
      state.stormFlashTimer = rand(5.0, 8.5);
      state.stormFlashAlpha = 0.24;
      // Natural storm sky lightning strikes 1 random enemy!
      const living = state.enemies.filter((e) => e.hp > 0);
      if (living.length > 0) {
        const target = living[Math.floor(Math.random() * living.length)];
        const boltDmg = (60 + state.chapter * 25) * Math.sqrt(getDifficulty());
        createLightningBolt(target.x + rand(-28, 28), 20, target.x, target.y, {
          segments: 9,
          jitter: 22,
          duration: 0.34,
          width: 0.95,
          withBranches: true,
          colorOuter: "#0284c7",
          colorMid: "#7dd3fc",
          colorCore: "#ffffff",
        });
        addShockwave(target.x, target.y, 44, "#7dd3fc", 2.5, 0.28, "lightning");
        damageEnemy(target, boltDmg, true);
        SFX.zap();
      }
    }
  }
  if (state.stormFlashAlpha > 0) state.stormFlashAlpha = Math.max(0, state.stormFlashAlpha - dt * 1.4);

  // Chapter 3 Blizzard Gust: periodic freezing wind damages both sides (allies keep min 1 HP & immune during Rally!)
  if (curTheme.weather === "snow") {
    if (state.blizzardGustActive > 0) state.blizzardGustActive = Math.max(0, state.blizzardGustActive - dt);
    state.blizzardGustTimer -= dt;
    if (state.blizzardGustTimer <= 0) {
      state.blizzardGustTimer = 8.0;
      state.blizzardGustActive = 1.6;
      triggerFlash("#bae6fd", 0.16);
      SFX.freeze();
      addFloatText(W / 2, 310, "❄️ CƠN GIÓ TUYẾT!", "#bae6fd", 17);
      state.enemies.forEach((e, idx) => {
        if (e.hp <= 0) return;
        const pct = e.isBoss ? 0.015 : 0.04;
        e.chillTimer = Math.max(e.chillTimer || 0, 2.2);
        damageEnemy(e, Math.max(4, e.maxHp * pct), false);
        if (idx < 10) addParticles(e.x, e.y, "#e0f2fe", 3, 80, 0, "shard");
      });
      if (state.rallyBuffTimer <= 0) {
        state.allies.forEach((a, idx) => {
          if (a.hp <= 1) return;
          const coldDmg = Math.max(2, a.maxHp * 0.025);
          a.hp = Math.max(1, a.hp - coldDmg);
          if (idx < 8) addParticles(a.x, a.y, "#bae6fd", 2, 55, 0, "shard");
        });
      } else {
        addFloatText(W / 2, WALL_Y - 72, "🔥 CUỒNG NỘ MIỄN NHIỄM RÉT!", "#fde047", 13);
      }
    }
  } else {
    state.blizzardGustActive = 0;
  }

  const gustBoost = state.blizzardGustActive > 0 ? 2.8 : 1.0;
  for (const d of state.weatherDrops) {
    if (curTheme.weather === "rain") {
      d.x -= d.speed * 0.42 * dt;
      d.y += d.speed * 2.8 * dt;
      if (d.y > H + 20) { d.y = -20; d.x = Math.random() * (W + 120); }
      if (d.x < -20) d.x += W + 40;
    } else if (curTheme.weather === "snow") {
      d.x += (Math.sin(state.elapsed * 2 + d.seed) * 32 - 22 * gustBoost) * dt;
      d.y += d.speed * 0.45 * gustBoost * dt;
      if (d.y > H + 10) { d.y = -10; d.x = Math.random() * (W + 80); }
      if (d.x < -10) d.x = W + 8;
      if (d.x > W + 10) d.x = -8;
    } else if (curTheme.weather === "embers") {
      d.x += Math.sin(state.elapsed * 3 + d.seed) * 24 * dt;
      d.y -= d.speed * 0.52 * dt;
      if (d.y < -10) { d.y = H + 10; d.x = Math.random() * W; }
    } else {
      d.x += Math.sin(state.elapsed * 1.2 + d.seed) * 14 * dt;
      d.y += Math.cos(state.elapsed * 0.9 + d.seed) * 10 * dt;
      if (d.x < 0) d.x = W;
      if (d.x > W) d.x = 0;
      if (d.y < 80) d.y = WALL_Y - 20;
      if (d.y > WALL_Y) d.y = 100;
    }
  }

  for (const lb of state.lightningBolts) {
    lb.life -= dt;
    lb.reseedTimer -= dt;
    if (lb.reseedTimer <= 0 && lb.life > 0) {
      lb.reseedTimer = 0.055;
      lb.points = buildLightningSegments(lb.x1, lb.y1, lb.x2, lb.y2, lb.segments || 10, (lb.jitter || 24) * 0.85);
    }
  }
  state.lightningBolts = state.lightningBolts.filter((lb) => lb.life > 0);
}

function triggerGameOver() {
  state.gameOver = true;
  state.autoRestartCountdown = 8.0;
  clearSavedRun();
  const best = Math.max(Number(localStorage.getItem("ltd_best_time") || 0), Math.floor(state.elapsed));
  localStorage.setItem("ltd_best_time", String(best));

  document.getElementById("goTime").textContent = fmtTime(state.elapsed);
  document.getElementById("goBest").textContent = fmtTime(best);
  document.getElementById("goKills").textContent = state.kills;
  document.getElementById("goLevel").textContent = state.level;
  document.getElementById("gameOverModal").classList.remove("hidden");
  document.getElementById("pauseModal").classList.add("hidden");
}

// ---------------- Render Loop ----------------
function draw() {
  ctx.save();
  if (RENDER_SCALE !== 1) ctx.scale(RENDER_SCALE, RENDER_SCALE);
  if (state.shakeTime > 0) {
    ctx.translate(rand(-state.shakePower, state.shakePower), rand(-state.shakePower, state.shakePower));
  }

  // 1. Rich Battlefield + Portal + Castle Wall (smoothly crossfades seasonal ground!)
  Sprites.drawBattlefield(
    ctx, W, H, WALL_Y, SPAWN_Y, state.elapsed, state.rallyBuffTimer, state.wallLevel,
    CHAPTER_THEMES[state.themeIndex].bgKey,
    CHAPTER_THEMES[state.prevThemeIndex].bgKey,
    state.themeBlend
  );

  // 2. Scorched Lava Craters from Meteors
  for (const cr of state.craters) {
    const ratio = Math.max(0, cr.life / cr.maxLife);
    ctx.save();
    ctx.translate(cr.x, cr.y);
    // Outer scorched rim
    ctx.globalAlpha = Math.min(0.75, ratio * 0.85);
    ctx.fillStyle = "#120a0d";
    ctx.beginPath();
    ctx.ellipse(0, 0, cr.r, cr.r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cooling molten magma cracks (fast layered stroke, no shadowBlur)
    if (ratio > 0.25) {
      const heat = (ratio - 0.25) / 0.75;
      ctx.globalAlpha = heat * 0.9;
      ctx.strokeStyle = heat > 0.55 ? "#fb923c" : "#dc2626";
      ctx.lineWidth = 2.4;
      const cracks = 6;
      const seed = cr.seed || 0;
      for (let i = 0; i < cracks; i++) {
        const a = (i / cracks) * Math.PI * 2 + seed;
        const r1 = cr.r * 0.2;
        const r2 = cr.r * (0.68 + ((i * 37) % 10) * 0.02);
        const mx = Math.cos(a + 0.14) * r2 * 0.52;
        const my = Math.sin(a + 0.14) * r2 * 0.52 * 0.62;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.62);
        ctx.lineTo(mx, my);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2 * 0.62);
        ctx.stroke();
      }
      // Glowing ember pit core
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.ellipse(0, 0, cr.r * 0.24 * heat, cr.r * 0.14 * heat, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // 3. Barracks & Auto-Turret on Wall
  for (const key of ["knight", "archer", "mage"]) {
    const b = state.barracks[key];
    Sprites.drawBarrack(ctx, key, b.x, WALL_Y + 34, b.level, state.elapsed);
  }
  Sprites.drawTurret(ctx, W / 2, WALL_Y - 12, state.turretAngle, state.wallLevel);

  // 4. Units (Y-sorted so lower units overlap higher ones naturally)
  const renderList = [
    ...state.allies.map((u) => ({ y: u.y, kind: "ally", u })),
    ...state.enemies.map((u) => ({ y: u.y, kind: "enemy", u })),
  ].sort((a, b) => a.y - b.y);

  for (const item of renderList) {
    if (item.kind === "ally") Sprites.drawAlly(ctx, item.u, state.elapsed, state.rallyBuffTimer);
    else Sprites.drawEnemy(ctx, item.u, state.elapsed);
  }

  // 5. Projectiles & Field Drop Items
  for (const p of state.projectiles) Sprites.drawProjectile(ctx, p);
  for (const it of state.items) Sprites.drawFieldItem(ctx, it, state.elapsed);

  // 6. Tapered Crescent Slash Arcs (zero shadowBlur)
  for (const sl of state.slashArcs) {
    const t = sl.life / sl.maxLife;
    ctx.save();
    ctx.globalAlpha = t * 0.35;
    ctx.translate(sl.x, sl.y);
    ctx.rotate(sl.angle);
    ctx.fillStyle = sl.color;
    ctx.beginPath();
    ctx.arc(0, 0, 25, -1.1, 1.1);
    ctx.arc(-5, 0, 16, 1.0, -1.0, true);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = t;
    ctx.beginPath();
    ctx.arc(0, 0, 22, -1.05, 1.05);
    ctx.arc(-4, 0, 17, 0.95, -0.95, true);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, 20, -0.75, 0.75);
    ctx.arc(-2, 0, 17.5, 0.7, -0.7, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 7. Falling Meteors (Target Reticle + Comet Fireball)
  for (const m of state.meteors) {
    if (m.delay > 0) continue;
    const dist = Math.hypot(m.tx - m.x, m.ty - m.y);
    const prox = Math.max(0, Math.min(1, 1 - dist / 330));

    // Pulsing danger target reticle on ground
    ctx.save();
    ctx.translate(m.tx, m.ty);
    ctx.fillStyle = `rgba(239, 68, 68, ${0.1 + prox * 0.18})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, m.radius * 0.56, m.radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(251, 146, 60, ${0.55 + prox * 0.4})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, m.radius * 0.56, m.radius * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Shrinking lock-on inner ring
    const innerScale = Math.max(0.18, 1 - prox * 0.78);
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, m.radius * 0.52 * innerScale, m.radius * 0.28 * innerScale, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Pixel crosshair ticks
    ctx.strokeStyle = "rgba(254, 240, 138, 0.85)";
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.lineTo(10, 0);
    ctx.moveTo(0, -6); ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();

    // Comet fireball body + blazing tail
    const ang = Math.atan2(m.ty - m.y, m.tx - m.x);
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(ang);

    // Outer fiery comet tail (layered flat polygons, zero gradient/shadowBlur)
    ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-14, -22);
    ctx.lineTo(-88, -6);
    ctx.lineTo(-68, 0);
    ctx.lineTo(-88, 6);
    ctx.lineTo(-14, 22);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(249, 115, 22, 0.78)";
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -15);
    ctx.lineTo(-62, -3);
    ctx.lineTo(-48, 0);
    ctx.lineTo(-62, 3);
    ctx.lineTo(-12, 15);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-6, -10);
    ctx.lineTo(-34, 0);
    ctx.lineTo(-6, 10);
    ctx.closePath();
    ctx.fill();

    // Molten rock core with jagged silhouette
    ctx.fillStyle = "#7c2d12";
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(6, -12);
    ctx.lineTo(-8, -11);
    ctx.lineTo(-14, -2);
    ctx.lineTo(-8, 11);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();

    // White-hot leading edge
    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(4, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 8. Stylized Multi-Layer Skill Shockwaves (zero shadowBlur / zero per-frame gradients)
  for (const sw of state.shockwaves) {
    const a = Math.max(0, sw.life / sw.maxLife);
    const prog = 1 - a;
    const style = sw.style || "default";
    ctx.save();
    ctx.translate(sw.x, sw.y);

    // Translucent wave fill ring (fast stroke halo instead of createRadialGradient)
    if (sw.r > 12) {
      ctx.globalAlpha = a * (style === "frost" ? 0.16 : 0.12);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.min(28, sw.r * 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, sw.r - ctx.lineWidth * 0.4), 0, Math.PI * 2);
      ctx.stroke();
    }

    if (style === "lightning") {
      // Crackling electric jagged ring
      const segs = Math.max(12, Math.min(24, Math.floor(sw.r / 5)));
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const jit = i === segs ? 0 : Math.sin(i * 17.3 + state.elapsed * 45 + sw.seed) * 5.5;
        const rr = Math.max(4, sw.r + jit);
        const px = Math.cos(ang) * rr;
        const py = Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.globalAlpha = a * 0.32;
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = sw.lineWidth + 8;
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.lineWidth = sw.lineWidth + 2;
      ctx.stroke();
      ctx.strokeStyle = "#fef9c3";
      ctx.lineWidth = Math.max(1.5, sw.lineWidth * 0.55);
      ctx.stroke();
    } else if (style === "frost") {
      // Crystalline frost wave with outward pixel ice spikes
      ctx.beginPath();
      ctx.arc(0, 0, sw.r, 0, Math.PI * 2);
      ctx.globalAlpha = a * 0.3;
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = sw.lineWidth + 8;
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth;
      ctx.stroke();

      // Inner rotating frost-rune dashed ring
      ctx.save();
      ctx.rotate(prog * 1.4 + sw.seed);
      ctx.globalAlpha = a * 0.78;
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, sw.r * 0.86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Outward crystal spikes along the ring perimeter
      const spikes = sw.maxR > 200 ? 16 : 8;
      ctx.fillStyle = "#e0f2fe";
      for (let i = 0; i < spikes; i++) {
        const ang = (i / spikes) * Math.PI * 2;
        ctx.save();
        ctx.rotate(ang);
        const sLen = sw.maxR > 200 ? 15 : 8;
        ctx.beginPath();
        ctx.moveTo(sw.r - 2, -3.5);
        ctx.lineTo(sw.r + sLen, 0);
        ctx.lineTo(sw.r - 2, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    } else if (style === "fire") {
      // Double fiery blast ring with radiating heat ticks
      ctx.beginPath();
      ctx.arc(0, 0, sw.r, 0, Math.PI * 2);
      ctx.globalAlpha = a * 0.28;
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = sw.lineWidth + 8;
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth * (0.6 + a * 0.6);
      ctx.stroke();

      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, sw.r * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (style === "rally" || style === "gold") {
      // Emerald/gold aura wave with rotating diamond pips
      ctx.beginPath();
      ctx.arc(0, 0, sw.r, 0, Math.PI * 2);
      ctx.globalAlpha = a * 0.26;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth + 8;
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.lineWidth = sw.lineWidth;
      ctx.stroke();

      ctx.globalAlpha = a * 0.7;
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, sw.r * 0.9, 0, Math.PI * 2);
      ctx.stroke();

      const pips = sw.maxR > 150 ? 12 : 6;
      ctx.fillStyle = "#fef08a";
      for (let i = 0; i < pips; i++) {
        const ang = (i / pips) * Math.PI * 2 + prog * 1.2 + sw.seed;
        const px = Math.cos(ang) * sw.r;
        const py = Math.sin(ang) * sw.r;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
    } else {
      ctx.globalAlpha = a;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth;
      ctx.beginPath();
      ctx.arc(0, 0, sw.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 9. Multi-Layer Forked Crackling Lightning Bolts (zero shadowBlur — layered additive glow)
  const drawBoltPath = (pts) => {
    ctx.beginPath();
    pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
  };
  for (const lb of state.lightningBolts) {
    const a = Math.max(0, lb.life / lb.maxLife);
    const flicker = 0.78 + Math.sin(state.elapsed * 95 + lb.x2) * 0.22;
    const w = lb.width || 1;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "miter";

    // Layer 1: Wide translucent electric outer aura
    ctx.globalAlpha = a * 0.25 * flicker;
    ctx.strokeStyle = lb.colorOuter || "#0284c7";
    ctx.lineWidth = 18 * w;
    drawBoltPath(lb.points);

    ctx.globalAlpha = a * 0.5 * flicker;
    ctx.lineWidth = 10 * w;
    drawBoltPath(lb.points);

    // Layer 2: Mid electric plasma
    ctx.globalAlpha = a * 0.92 * flicker;
    ctx.strokeStyle = lb.colorMid || "#38bdf8";
    ctx.lineWidth = 5 * w;
    drawBoltPath(lb.points);

    // Secondary forked sub-branches
    if (lb.branches && lb.branches.length) {
      ctx.globalAlpha = a * 0.82 * flicker;
      ctx.strokeStyle = lb.colorMid || "#7dd3fc";
      ctx.lineWidth = 2.6 * w;
      for (const br of lb.branches) drawBoltPath(br);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.1 * w;
      for (const br of lb.branches) drawBoltPath(br);
    }

    // Layer 3: Blazing white-hot core
    ctx.globalAlpha = a;
    ctx.strokeStyle = lb.colorCore || "#ffffff";
    ctx.lineWidth = 2.2 * w;
    drawBoltPath(lb.points);

    // Impact electric star burst at target endpoint
    if (a > 0.35) {
      const s = (16 + a * 12) * w;
      ctx.translate(lb.x2, lb.y2);
      ctx.fillStyle = "rgba(253, 224, 71, 0.38)";
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? s : s * 0.28;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 10. Crisp Pixel-Arcade Particles
  for (const pt of state.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    const s = pt.r * (0.45 + a * 0.55);
    if (pt.shape === "spark") {
      const ang = Math.atan2(pt.vy, pt.vx);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(ang);
      ctx.fillRect(-s * 1.9, -s * 0.38, s * 3.8, s * 0.76);
    } else if (pt.shape === "diamond" || pt.shape === "shard") {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot || Math.PI / 4);
      const sx = pt.shape === "shard" ? s * 1.5 : s;
      const sy = pt.shape === "shard" ? s * 0.6 : s;
      ctx.beginPath();
      ctx.moveTo(0, -sy);
      ctx.lineTo(sx, 0);
      ctx.lineTo(0, sy);
      ctx.lineTo(-sx, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      // Crisp pixel square
      ctx.fillRect(Math.round(pt.x - s), Math.round(pt.y - s), Math.max(2, Math.round(s * 2)), Math.max(2, Math.round(s * 2)));
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // 10b. Dynamic Chapter Atmosphere & Weather Overlay
  Sprites.drawWeatherOverlay(
    ctx, W, H,
    CHAPTER_THEMES[state.themeIndex],
    CHAPTER_THEMES[state.prevThemeIndex],
    state.themeBlend,
    state.weatherDrops,
    state.stormFlashAlpha,
    state.elapsed,
    state.blizzardGustActive
  );

  // 11. Floating Combat Texts (with dark outline for crisp readability)
  for (const ft of state.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = `800 ${ft.size}px sans-serif`;
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    ctx.lineWidth = 3;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  // 12. Screen Flash Overlay
  if (state.screenFlash.alpha > 0) {
    ctx.fillStyle = state.screenFlash.color;
    ctx.globalAlpha = state.screenFlash.alpha;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

// ---------------- UI Sync ----------------
function updateUI() {
  document.getElementById("uiTime").textContent = fmtTime(state.elapsed);
  document.getElementById("uiGold").textContent = Math.floor(state.gold);
  document.getElementById("uiKills").textContent = state.kills;

  document.getElementById("uiLevel").textContent = `LV. ${state.level}`;
  document.getElementById("uiXpText").textContent = `${Math.floor(state.xp)} / ${state.xpToNext} XP`;
  document.getElementById("uiXpBar").style.width = `${Math.min(100, (state.xp / state.xpToNext) * 100)}%`;

  const bossBar = document.getElementById("uiBossBar");
  const bossWrap = document.getElementById("bossBarWrap");
  if (bossWrap) bossWrap.classList.toggle("boss-live", Boolean(state.activeBoss));
  if (state.activeBoss) {
    document.getElementById("uiBossLabel").textContent = `👹 BOSS #${state.bossCount}`;
    document.getElementById("uiBossValue").textContent = `${Math.ceil(state.activeBoss.hp)}/${Math.ceil(state.activeBoss.maxHp)}`;
    bossBar.className = "bar-fill boss-hp-fill";
    bossBar.style.width = `${Math.max(0, (state.activeBoss.hp / state.activeBoss.maxHp) * 100)}%`;
  } else {
    document.getElementById("uiBossLabel").textContent = `👹 BOSS #${state.bossCount + 1}`;
    document.getElementById("uiBossValue").textContent = T(`sau ${Math.ceil(state.bossTimer)}s`, `in ${Math.ceil(state.bossTimer)}s`);
    bossBar.className = "bar-fill boss-timer-fill";
    bossBar.style.width = `${Math.min(100, ((state.bossInterval - state.bossTimer) / state.bossInterval) * 100)}%`;
  }

  document.getElementById("uiBaseHpText").textContent = `${Math.ceil(state.baseHp)} / ${state.baseMaxHp}`;
  document.getElementById("uiBaseHpBar").style.width = `${Math.max(0, (state.baseHp / state.baseMaxHp) * 100)}%`;

  for (const key of Object.keys(state.skills)) {
    const s = state.skills[key];
    document.getElementById(`lv-${key}`).textContent = `Lv${s.level}`;
    const cdEl = document.getElementById(`cd-${key}`);
    if (s.cd > 0) {
      cdEl.classList.add("active");
      cdEl.textContent = `${s.cd.toFixed(1)}s`;
    } else {
      cdEl.classList.remove("active");
      cdEl.textContent = "";
    }
  }

  for (const key of ["knight", "archer", "mage"]) {
    const b = state.barracks[key];
    const cost = getBarrackCost(key);
    document.getElementById(`blv-${key}`).textContent = `Lv${b.level}`;
    document.getElementById(`bcost-${key}`).textContent = `💰 ${cost}`;
    const btn = document.querySelector(`[data-barrack="${key}"]`);
    btn.classList.toggle("can-afford", state.gold >= cost);
  }

  const wallCost = getWallCost();
  document.getElementById("blv-wall").textContent = `Lv${state.wallLevel}`;
  document.getElementById("bcost-wall").textContent = `💰 ${wallCost}`;
  document.getElementById("btnRepairWall").classList.toggle("can-afford", state.gold >= wallCost);

  // Sync Boss Relics Bar (only re-render DOM when relics change)
  const relicsBar = document.getElementById("relicsBar");
  if (relicsBar) {
    const entries = Object.entries(state.relics || {}).filter(([, c]) => c > 0);
    const sig = entries.map(([k, c]) => `${k}:${c}`).join(",");
    if (sig !== state.relicUiSig) {
      state.relicUiSig = sig;
      if (entries.length === 0) {
        relicsBar.classList.add("hidden");
        relicsBar.innerHTML = "";
      } else {
        relicsBar.classList.remove("hidden");
        relicsBar.innerHTML = entries.map(([k, c]) => {
          const def = RELIC_DEFS[k];
          return `<span class="relic-pill" title="${def.name}: ${def.desc}">${def.icon}<span class="relic-cnt">x${c}</span></span>`;
        }).join("");
      }
    }
  }

  const fpsEl = document.getElementById("dbgFps");
  if (fpsEl) {
    fpsEl.textContent = `${currentFps}`;
    fpsEl.style.color = currentFps >= 50 ? "#4ade80" : (currentFps >= 30 ? "#facc15" : "#f87171");
  }
  const themeEl = document.getElementById("dbgTheme");
  if (themeEl) {
    const th = CHAPTER_THEMES[state.themeIndex];
    themeEl.textContent = `${th.icon} Ch.${state.chapter} · ${th.name}`;
  }
  document.getElementById("dbgDiff").textContent = `${getDifficulty().toFixed(2)}x`;
  document.getElementById("dbgAllies").textContent = state.allies.length;
  document.getElementById("dbgEnemies").textContent = state.enemies.length;
}

// ---------------- Controls & Events ----------------
document.querySelectorAll(".skill-btn").forEach((btn) => {
  btn.addEventListener("click", () => castSkill(btn.dataset.skill));
});

document.querySelectorAll("[data-barrack]").forEach((btn) => {
  btn.addEventListener("click", () => upgradeBarrack(btn.dataset.barrack));
});

document.getElementById("btnRepairWall").addEventListener("click", upgradeWall);

document.getElementById("btnMute").addEventListener("click", (e) => {
  SFX.muted = !SFX.muted;
  e.target.textContent = SFX.muted ? "🔇" : "🔊";
});

document.getElementById("btnPause").addEventListener("click", () => {
  if (state.gameOver || !startModal.classList.contains("hidden")) return;
  if (state.paused) closePauseModal();
  else openPauseModal();
});

document.getElementById("btnPauseResume").addEventListener("click", closePauseModal);
document.getElementById("btnPauseRestart").addEventListener("click", () => {
  document.getElementById("pauseModal").classList.add("hidden");
  document.getElementById("levelUpModal").classList.add("hidden");
  clearSavedRun();
  state = createInitialState();
  document.getElementById("btnPause").textContent = "⏸";
  SFX.init();
  SFX.startBgm();
});
document.getElementById("btnPauseHome").addEventListener("click", () => {
  saveRunProgress();
  document.getElementById("pauseModal").classList.add("hidden");
  document.getElementById("levelUpModal").classList.add("hidden");
  state.paused = true;
  refreshStartModal();
  startModal.classList.remove("hidden");
});

function restartGame() {
  document.getElementById("gameOverModal").classList.add("hidden");
  document.getElementById("levelUpModal").classList.add("hidden");
  const hint = document.getElementById("autoRestartHint");
  if (hint) hint.classList.add("hidden");
  clearSavedRun();
  state = createInitialState();
  document.getElementById("btnPause").textContent = "⏸";
  SFX.init();
  SFX.startBgm();
}

document.getElementById("btnRestart").addEventListener("click", restartGame);

document.getElementById("simLike").addEventListener("click", () => LiveGameAPI.onLike("MinhAnh", 10));
document.getElementById("simRose").addEventListener("click", () => LiveGameAPI.onGift("rose", "HungVIP"));
document.getElementById("simHeart").addEventListener("click", () => LiveGameAPI.onGift("heart", "LinhCute"));
document.getElementById("simGalaxy").addEventListener("click", () => LiveGameAPI.onGift("galaxy", "DaiGia99"));
document.getElementById("simTroll").addEventListener("click", () => LiveGameAPI.onGift("troll", "TrollMaster"));
canvas.addEventListener("pointerdown", (e) => {
  handleCanvasTap(e.clientX, e.clientY);
});

const simThemeBtn = document.getElementById("simTheme");
if (simThemeBtn) simThemeBtn.addEventListener("click", () => LiveGameAPI.nextTheme());
const simChestBtn = document.getElementById("simChest");
if (simChestBtn) simChestBtn.addEventListener("click", () => LiveGameAPI.onGift("chest", "KhoBauVIP"));

window.addEventListener("keydown", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  if (e.key === "h" || e.key === "H") {
    document.getElementById("livePanel").classList.toggle("hidden");
  }
  if (e.key === "1") LiveGameAPI.onLike("Viewer_1", 10);
  if (e.key === "2") LiveGameAPI.onGift("rose", "Viewer_2");
  if (e.key === "3") LiveGameAPI.onGift("heart", "Viewer_3");
  if (e.key === "4") LiveGameAPI.onGift("galaxy", "BossVIP");
  if (e.key === "5") LiveGameAPI.onGift("troll", "TrollUser");
  if (e.key === "6") LiveGameAPI.nextTheme();
  if (e.key === "7") LiveGameAPI.onGift("chest", "KhoBauVIP");
});

// ---------------- Auto-Save, Resume, Lifetime Stats & Android Lifecycle ----------------
const SAVE_RUN_KEY = "ltd_saved_run_v1";
const LIFETIME_KEY = "ltd_lifetime_stats_v1";

function getLifetimeStats() {
  try {
    return JSON.parse(localStorage.getItem(LIFETIME_KEY) || '{"kills":0,"bosses":0}');
  } catch {
    return { kills: 0, bosses: 0 };
  }
}

function recordLifetimeStat(field, delta = 1) {
  const stats = getLifetimeStats();
  stats[field] = (stats[field] || 0) + delta;
  try { localStorage.setItem(LIFETIME_KEY, JSON.stringify(stats)); } catch {}
}

function saveRunProgress() {
  if (!state || state.gameOver || state.elapsed < 3) return;
  const payload = {
    elapsed: state.elapsed,
    gold: Math.floor(state.gold),
    kills: state.kills,
    level: state.level,
    xp: Math.floor(state.xp),
    xpToNext: state.xpToNext,
    baseHp: Math.ceil(state.baseHp),
    baseMaxHp: state.baseMaxHp,
    wallLevel: state.wallLevel,
    bossTimer: state.bossTimer,
    bossCount: state.bossCount,
    chapter: state.chapter,
    themeIndex: state.themeIndex,
    barracks: {
      knight: state.barracks.knight.level,
      archer: state.barracks.archer.level,
      mage: state.barracks.mage.level,
    },
    skills: {
      meteor: state.skills.meteor.level,
      frost: state.skills.frost.level,
      lightning: state.skills.lightning.level,
      rally: state.skills.rally.level,
    },
    relics: state.relics || {},
  };
  try { localStorage.setItem(SAVE_RUN_KEY, JSON.stringify(payload)); } catch {}
}

function readSavedRun() {
  try {
    const raw = localStorage.getItem(SAVE_RUN_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && data.elapsed >= 3 && data.baseHp > 0 ? data : null;
  } catch {
    return null;
  }
}

function clearSavedRun() {
  try { localStorage.removeItem(SAVE_RUN_KEY); } catch {}
}

function restoreSavedRun(data) {
  state = createInitialState();
  state.elapsed = data.elapsed;
  state.gold = data.gold;
  state.kills = data.kills;
  state.level = data.level;
  state.xp = data.xp;
  state.xpToNext = data.xpToNext;
  state.baseHp = data.baseHp;
  state.baseMaxHp = data.baseMaxHp;
  state.wallLevel = data.wallLevel;
  state.bossTimer = Math.max(5, data.bossTimer || 30);
  state.bossCount = data.bossCount || 0;
  state.chapter = data.chapter || 1;
  state.themeIndex = (data.themeIndex || 0) % CHAPTER_THEMES.length;
  state.prevThemeIndex = state.themeIndex;
  state.themeBlend = 1;
  if (data.barracks) {
    for (const k of ["knight", "archer", "mage"]) {
      if (typeof data.barracks[k] === "number") state.barracks[k].level = data.barracks[k];
    }
  }
  if (data.skills) {
    for (const k of ["meteor", "frost", "lightning", "rally"]) {
      if (typeof data.skills[k] === "number") state.skills[k].level = data.skills[k];
    }
  }
  if (data.relics && typeof data.relics === "object") {
    state.relics = { ...data.relics };
  }
  // Spawn an initial vanguard so the battlefield feels ready right away
  for (const k of ["knight", "archer", "mage"]) {
    if (state.barracks[k].level > 0) spawnAlly(k);
  }
}

const startModal = document.getElementById("startModal");
const pauseModal = document.getElementById("pauseModal");
const btnResumeGame = document.getElementById("btnResumeGame");

function refreshStartModal() {
  const bestSec = Number(localStorage.getItem("ltd_best_time") || 0);
  const life = getLifetimeStats();
  const elBest = document.getElementById("startBestTime");
  const elKills = document.getElementById("startTotalKills");
  const elBoss = document.getElementById("startTotalBosses");
  if (elBest) elBest.textContent = fmtTime(bestSec);
  if (elKills) elKills.textContent = life.kills;
  if (elBoss) elBoss.textContent = life.bosses;

  const saved = readSavedRun();
  if (btnResumeGame) {
    if (saved) {
      btnResumeGame.textContent = `▶️ TIẾP TỤC (${fmtTime(saved.elapsed)} · LV.${saved.level})`;
      btnResumeGame.classList.remove("hidden");
    } else {
      btnResumeGame.classList.add("hidden");
    }
  }
}

function openPauseModal() {
  saveRunProgress();
  state.paused = true;
  document.getElementById("btnPause").textContent = "▶️";
  if (pauseModal) pauseModal.classList.remove("hidden");
}

function closePauseModal() {
  state.paused = false;
  document.getElementById("btnPause").textContent = "⏸";
  if (pauseModal) pauseModal.classList.add("hidden");
  SFX.init();
  SFX.startBgm();
}

function beginPlay(resume = false) {
  if (resume) {
    const saved = readSavedRun();
    if (saved) restoreSavedRun(saved);
  } else {
    clearSavedRun();
    state = createInitialState();
  }
  if (startModal) startModal.classList.add("hidden");
  if (pauseModal) pauseModal.classList.add("hidden");
  state.paused = false;
  document.getElementById("btnPause").textContent = "⏸";
  SFX.init();
  SFX.startBgm();
  try { history.pushState({ inGame: true }, ""); } catch {}
}

// Auto-Pause & Auto-Save when switching apps or locking screen on Android/Mobile
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (state && !state.gameOver && startModal && startModal.classList.contains("hidden")) {
      openPauseModal();
    }
  }
});
window.addEventListener("pagehide", () => saveRunProgress());

// Android hardware Back button handler (invoked natively by MainActivity.java)
window.__onAndroidBack = function () {
  const isStartOpen = startModal && !startModal.classList.contains("hidden");
  const isPauseOpen = pauseModal && !pauseModal.classList.contains("hidden");
  const isGameOver = !document.getElementById("gameOverModal").classList.contains("hidden");
  const isLevelUp = !document.getElementById("levelUpModal").classList.contains("hidden");
  if (isStartOpen) {
    saveRunProgress();
    return "exit";
  }
  if (isGameOver) {
    document.getElementById("gameOverModal").classList.add("hidden");
    refreshStartModal();
    startModal.classList.remove("hidden");
    state.paused = true;
    return "handled";
  }
  if (isLevelUp) {
    return "handled";
  }
  if (isPauseOpen) {
    closePauseModal();
    return "handled";
  }
  openPauseModal();
  return "handled";
};

// ---------------- Main Loop ----------------
state = createInitialState();
state.paused = true;
refreshStartModal();

const btnStart = document.getElementById("btnStartGame");
if (btnStart) {
  btnStart.addEventListener("click", () => beginPlay(false));
}
if (btnResumeGame) {
  btnResumeGame.addEventListener("click", () => beginPlay(true));
}

let lastTime = performance.now();
let uiTimer = 0;
let saveTimer = 0;
let fpsFrames = 0;
let fpsAccum = 0;
let currentFps = 60;
updateUI();

function loop(now) {
  const rawDt = Math.max(0.0001, (now - lastTime) / 1000);
  const dt = Math.min(0.05, rawDt);
  lastTime = now;

  fpsFrames++;
  fpsAccum += rawDt;
  if (fpsAccum >= 0.25) {
    currentFps = Math.round(fpsFrames / fpsAccum);
    fpsFrames = 0;
    fpsAccum = 0;
  }

  update(dt);
  draw();
  uiTimer += dt;
  if (uiTimer >= 0.08) {
    uiTimer = 0;
    updateUI();
  }
  saveTimer += dt;
  if (saveTimer >= 2.5) {
    saveTimer = 0;
    if (!state.paused && !state.gameOver) saveRunProgress();
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// ---------------- TikTok Live WebSocket Bridge Client & OBS Mode ----------------
(function initTikTokLiveBridge() {
  const params = new URLSearchParams(window.location.search);
  const isLocalHost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" || window.location.protocol === "file:";
  const isPublicWeb = !isLocalHost && !window.Capacitor;
  const isObs = params.get("obs") === "1";
  const autoStart = params.get("autostart") === "1";
  const urlUser = (params.get("user") || "").trim().replace(/^@+/, "");

  if (isObs || (isPublicWeb && params.get("sim") !== "1")) {
    const lp = document.getElementById("livePanel");
    if (lp) lp.classList.add("hidden");
  }
  if (isObs) {
    const cmdBar = document.getElementById("chatCmdBar");
    if (cmdBar && !params.get("record")) cmdBar.classList.remove("hidden");
  }
  if (autoStart || isObs) {
    const chkRestart = document.getElementById("chkAutoRestart");
    if (chkRestart) chkRestart.checked = true;
  }
  if (autoStart) {
    const chkUpgrade = document.getElementById("chkAutoUpgrade");
    if (chkUpgrade) chkUpgrade.checked = true;
    beginPlay(false);
  }

  const inputEl = document.getElementById("tiktokUserInput");
  const btnConnect = document.getElementById("btnConnectTikTok");
  const btnCopyObs = document.getElementById("btnCopyObsUrl");
  const statusDot = document.getElementById("liveStatusDot");
  const statusText = document.getElementById("liveStatusText");

  const savedUser = urlUser || localStorage.getItem("ltd_tiktok_user") || "";
  if (inputEl && savedUser) inputEl.value = `@${savedUser}`;

  let ws = null;
  let bridgeReady = false;
  let liveState = "disconnected";
  let reconnectTimer = null;

  function renderLiveStatus(st, message, viewers = 0, username = "") {
    liveState = st;
    if (statusDot) {
      statusDot.className = "status-dot" + (st === "connected" ? " connected" : st === "connecting" ? " connecting" : st === "error" ? " error" : "");
    }
    if (statusText) {
      if (st === "connected") {
        statusText.textContent = `Đang Live @${username}${viewers > 0 ? ` · 👁 ${viewers}` : ""}`;
      } else {
        statusText.textContent = message;
      }
    }
    if (btnConnect) {
      const active = st === "connected" || st === "connecting";
      btnConnect.textContent = active ? "Ngắt" : "Kết nối";
      btnConnect.classList.toggle("connected", active);
    }
  }

  function getBridgeWsUrl() {
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      return `${proto}//${window.location.host}/ws`;
    }
    return "ws://localhost:8090/ws";
  }

  function openBridgeSocket() {
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
    try {
      ws = new WebSocket(getBridgeWsUrl());
    } catch {
      return;
    }

    ws.onopen = () => {
      bridgeReady = true;
      if (liveState === "disconnected") {
        renderLiveStatus("disconnected", "Bridge sẵn sàng — nhập @username để kết nối");
      }
      if (urlUser) {
        ws.send(JSON.stringify({ cmd: "connect", username: urlUser }));
      }
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === "status") {
          renderLiveStatus(msg.state || "disconnected", msg.message || "", msg.viewers || 0, msg.username || "");
        } else if (msg.type === "like") {
          window.LiveGameAPI.onLike(msg.user, msg.count);
        } else if (msg.type === "gift") {
          window.LiveGameAPI.onGift(msg.giftType, msg.user);
        } else if (msg.type === "follow") {
          window.LiveGameAPI.onLike(msg.user, 5);
          showLiveToast(`⭐ ${msg.user} vừa Follow! (+1 Lính Kiếm)`);
        } else if (msg.type === "share") {
          window.LiveGameAPI.onLike(msg.user, 10);
          showLiveToast(`📢 ${msg.user} đã Chia sẻ Live! (+2 Lính Kiếm)`);
        }
      } catch {}
    };

    ws.onclose = () => {
      bridgeReady = false;
      renderLiveStatus("disconnected", "Chưa chạy Bridge (mở terminal chạy: npm run live)");
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(openBridgeSocket, 3500);
    };

    ws.onerror = () => {
      try { ws.close(); } catch {}
    };
  }

  if (btnConnect && inputEl) {
    btnConnect.addEventListener("click", () => {
      if (!bridgeReady || !ws || ws.readyState !== WebSocket.OPEN) {
        showLiveToast("Hãy chạy lệnh `npm run live` trong terminal trước!", "danger");
        openBridgeSocket();
        return;
      }
      if (liveState === "connected" || liveState === "connecting") {
        ws.send(JSON.stringify({ cmd: "disconnect" }));
        return;
      }
      const user = inputEl.value.trim().replace(/^@+/, "");
      if (!user) {
        showLiveToast("Vui lòng nhập @username TikTok!", "danger");
        inputEl.focus();
        return;
      }
      localStorage.setItem("ltd_tiktok_user", user);
      ws.send(JSON.stringify({ cmd: "connect", username: user }));
    });

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") btnConnect.click();
    });
  }

  if (btnCopyObs) {
    btnCopyObs.addEventListener("click", () => {
      const user = (inputEl?.value || "").trim().replace(/^@+/, "");
      const base = (window.location.protocol === "http:" || window.location.protocol === "https:")
        ? `${window.location.origin}/`
        : "http://localhost:8090/";
      const obsUrl = `${base}?obs=1&autostart=1${user ? `&user=${encodeURIComponent(user)}` : ""}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(obsUrl).then(() => {
          showLiveToast("📺 Đã copy link OBS Browser Source!", "epic");
        }).catch(() => {
          prompt("Copy link OBS Browser Source:", obsUrl);
        });
      } else {
        prompt("Copy link OBS Browser Source:", obsUrl);
      }
    });
  }

  const recordSec = Number(params.get("record") || 0);
  const recordPreset = params.get("preset") || "default";
  if (recordSec >= 5) {
    setTimeout(() => {
      window.LiveGameAPI.recordShorts(Math.min(60, recordSec), recordPreset);
    }, 600);
  }

  // Only auto-connect WebSocket on local desktop/OBS bridge (skip on public web & Capacitor Android)
  if (!window.Capacitor && isLocalHost) {
    openBridgeSocket();
  }
})();
