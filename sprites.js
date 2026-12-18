// ============================================================
// SPRITES.JS — Real Painted PNG Sprites + Procedural 2D Motion
// ============================================================

const ASSET_PATHS = {
  bg: "assets/bg_battlefield.jpg",
  bg_storm: "assets/bg_storm.jpg",
  bg_snow: "assets/bg_snow.jpg",
  bg_blood: "assets/bg_blood.jpg",
  turret: "assets/turret.png",
  knight: "assets/knight.png",
  knight_walk: "assets/knight_walk.png",
  knight_attack: "assets/knight_attack.png",
  super_knight: "assets/super_knight.png",
  super_knight_walk: "assets/super_knight_walk.png",
  super_knight_attack: "assets/super_knight_attack.png",
  archer: "assets/archer.png",
  archer_walk: "assets/archer_walk.png",
  archer_attack: "assets/archer_attack.png",
  mage: "assets/mage.png",
  mage_walk: "assets/mage_walk.png",
  mage_attack: "assets/mage_attack.png",
  goblin: "assets/goblin.png",
  goblin_walk: "assets/goblin_walk.png",
  runner: "assets/runner.png",
  runner_walk: "assets/runner_walk.png",
  tank: "assets/tank.png",
  tank_walk: "assets/tank_walk.png",
  boss: "assets/boss.png",
  boss_walk: "assets/boss_walk.png",
};

const Images = {};
for (const [key, src] of Object.entries(ASSET_PATHS)) {
  const img = new Image();
  img.src = src;
  Images[key] = img;
}

function isReady(img) {
  return img && img.complete && img.naturalWidth > 0;
}

const Sprites = {
  // ---------------- Battlefield Background (with smooth seasonal crossfade) ----------------
  drawBattlefield(ctx, W, H, WALL_Y, SPAWN_Y, time, rallyBuff, wallLevel, bgKey = "bg", prevBgKey = "bg", bgBlend = 1) {
    const curImg = Images[bgKey] || Images.bg;
    const prevImg = Images[prevBgKey] || Images.bg;
    ctx.imageSmoothingEnabled = true;

    if (bgBlend < 1 && prevImg !== curImg && isReady(prevImg)) {
      ctx.drawImage(prevImg, 0, 0, W, H);
      if (isReady(curImg)) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, bgBlend));
        ctx.drawImage(curImg, 0, 0, W, H);
        ctx.restore();
      }
    } else if (isReady(curImg)) {
      ctx.drawImage(curImg, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#111a26";
      ctx.fillRect(0, 0, W, H);
    }

    // Animated pulsing glow over the top demonic portal (layered translucent circles, zero gradient alloc)
    const pulse = 0.16 + Math.sin(time * 3.8) * 0.08;
    ctx.fillStyle = `rgba(168, 85, 247, ${pulse * 0.55})`;
    ctx.beginPath();
    ctx.arc(W / 2, SPAWN_Y - 5, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(244, 63, 94, ${pulse * 0.75})`;
    ctx.beginPath();
    ctx.arc(W / 2, SPAWN_Y - 5, 50, 0, Math.PI * 2);
    ctx.fill();

    // Subtle energy defense barrier line along castle battlements (layered glow, no shadowBlur)
    const barOuter = rallyBuff > 0
      ? "rgba(249, 115, 22, 0.28)"
      : (wallLevel >= 3 ? "rgba(250, 204, 21, 0.22)" : "rgba(56, 189, 248, 0.2)");
    const barInner = rallyBuff > 0
      ? "rgba(253, 224, 71, 0.85)"
      : (wallLevel >= 3 ? "rgba(250, 204, 21, 0.65)" : "rgba(56, 189, 248, 0.55)");
    ctx.strokeStyle = barOuter;
    ctx.lineWidth = rallyBuff > 0 ? 9 : 6;
    ctx.beginPath();
    ctx.moveTo(0, WALL_Y - 4);
    ctx.lineTo(W, WALL_Y - 4);
    ctx.stroke();
    ctx.strokeStyle = barInner;
    ctx.lineWidth = rallyBuff > 0 ? 3 : 2;
    ctx.stroke();

    // Flickering warm glow on wall torches (fast dual circles, no gradient alloc)
    const torchPositions = [
      [26, WALL_Y + 2], [160, WALL_Y + 2], [202, WALL_Y + 2],
      [338, WALL_Y + 2], [380, WALL_Y + 2], [514, WALL_Y + 2],
    ];
    for (const [tx, ty] of torchPositions) {
      const f = Math.sin(time * 16 + tx) * 2.5;
      ctx.fillStyle = "rgba(249, 115, 22, 0.2)";
      ctx.beginPath();
      ctx.arc(tx, ty, 16 + f, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(254, 240, 138, 0.42)";
      ctx.beginPath();
      ctx.arc(tx, ty, 7 + f * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  // ---------------- Turret on Castle Gate (Pixel Art Cannon) ----------------
  drawTurret(ctx, x, y, angle, wallLevel) {
    ctx.save();
    ctx.translate(x, y);

    // Subtle energy ring under turret when wall is upgraded (no shadowBlur)
    if (wallLevel >= 3) {
      ctx.strokeStyle = "rgba(245, 158, 11, 0.28)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(250, 204, 21, 0.8)";
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    ctx.rotate(angle);
    const img = Images.turret;
    if (isReady(img)) {
      const size = wallLevel >= 3 ? 52 : 46;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
    } else {
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = wallLevel >= 3 ? "#facc15" : "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(-5, -5, 20, 10);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(10, -3, 9, 6);
    }

    ctx.restore();
  },

  // ---------------- Barracks Markers on Castle Wall ----------------
  drawBarrack(ctx, key, x, y, level, time) {
    ctx.save();
    ctx.translate(x, y);
    const active = level > 0;
    ctx.globalAlpha = active ? 1 : 0.48;

    const colors = {
      knight: "#38bdf8",
      archer: "#4ade80",
      mage: "#c084fc",
    };
    const borderCol = colors[key] || "#fff";

    // Circular stone crest emblem (fast layered ring, no shadowBlur)
    if (active) {
      ctx.strokeStyle = borderCol;
      ctx.globalAlpha = 0.22 + Math.sin(time * 4 + x) * 0.08;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
    ctx.strokeStyle = active ? borderCol : "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw miniature unit portrait inside the barrack crest
    const img = Images[key];
    if (isReady(img)) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, -19, -19, 38, 38);
      ctx.restore();
    }

    // Level pill below crest
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = active ? "#facc15" : "rgba(255,255,255,0.2)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-16, 14, 32, 14, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = active ? "#facc15" : "#94a3b8";
    ctx.font = "800 9.5px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(active ? `Lv.${level}` : "LOCK", 0, 21);

    ctx.restore();
  },

  // ---------------- Allied Units (Pixel Art + Sprite Sheet Animation) ----------------
  drawAlly(ctx, a, time, rallyBuff) {
    const spriteKey = a.isSuper ? "super_knight" : a.type;
    const sheetKey = a.atkAnim > 0 ? `${spriteKey}_attack` : `${spriteKey}_walk`;
    const sheetImg = Images[sheetKey];
    const useSheet = sheetImg && isReady(sheetImg);
    const img = Images[spriteKey];
    const drawSize = a.isSuper ? 92 : (a.type === "knight" ? 66 : 64);

    // Motion juice: animated sprite sheets use lighter procedural motion so pixel frames shine
    const walkPhase = time * 11 + a.seed;
    const bob = useSheet
      ? (a.atkAnim > 0 ? 0 : Math.abs(Math.sin(walkPhase)) * -1.8)
      : Math.abs(Math.sin(walkPhase)) * -4;
    const tilt = useSheet ? 0 : Math.sin(walkPhase) * 0.08;
    const lungeY = a.atkAnim > 0 ? -Math.sin(a.atkAnim * Math.PI) * (useSheet ? 5 : 10) : 0;
    const scalePop = a.atkAnim > 0 ? 1 + Math.sin(a.atkAnim * Math.PI) * (useSheet ? 0.06 : 0.14) : 1;

    ctx.save();
    ctx.translate(a.x, a.y);

    // Soft ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, drawSize * 0.36, drawSize * 0.34, drawSize * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Super-Knight golden halo & Rally ("Cuồng Nộ") fiery berserk aura under feet
    if (rallyBuff > 0 || a.isSuper) {
      const footY = drawSize * 0.35;
      const baseRx = drawSize * 0.44;
      const pulse = Math.sin(time * 9 + a.seed);
      const rx = baseRx + pulse * 2.2;
      const ry = rx * 0.36;
      const isRally = rallyBuff > 0;
      const outerCol = isRally ? "#f97316" : "#facc15";
      const midCol = isRally ? "#fde047" : "#fef08a";
      const fade = isRally ? Math.min(1, rallyBuff * 1.4) : 1;

      // 1. Soft pulsing ground glow pad (fast concentric ellipses, zero gradient/shadowBlur)
      ctx.save();
      ctx.translate(0, footY);
      ctx.globalAlpha = 0.16 * fade;
      ctx.fillStyle = outerCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.18, ry * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.24 * fade;
      ctx.fillStyle = midCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.72, ry * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Perspective-flattened rotating double magic ring + 4 diamond runes
      ctx.scale(1, 0.36);
      ctx.globalAlpha = 0.28 * fade;
      ctx.strokeStyle = outerCol;
      ctx.lineWidth = isRally ? 9 : 6.5;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.92 * fade;
      ctx.lineWidth = isRally ? 3 : 2.2;
      ctx.stroke();

      // Inner rotating rune-dashed ring
      ctx.save();
      ctx.rotate(time * (isRally ? 3.2 : 1.6) + a.seed);
      ctx.strokeStyle = midCol;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4 orbiting pixel diamond runes
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const px = Math.cos(ang) * rx;
        const py = Math.sin(ang) * rx;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
        ctx.restore();
      }
      ctx.restore();
      ctx.restore();

      // 3. Rising battle-spirit flame wisps behind the unit (when Rally is active)
      if (isRally) {
        ctx.save();
        ctx.globalAlpha = 0.55 * fade;
        for (let i = 0; i < 3; i++) {
          const p = (time * 2.2 + a.seed * 0.37 + i * 0.33) % 1;
          const wx = Math.sin(time * 5 + a.seed + i * 2.1) * (drawSize * 0.24);
          const wy = footY - p * (drawSize * 0.88);
          const h = (1 - p) * 14 + 4;
          ctx.fillStyle = i % 2 === 0 ? "#fb923c" : "#fde047";
          ctx.fillRect(Math.round(wx - 1.5), Math.round(wy - h), 3, Math.round(h));
        }
        ctx.restore();
      }
    }

    // Apply motion transforms
    ctx.save();
    ctx.translate(0, bob + lungeY);
    ctx.rotate(tilt);
    ctx.scale(scalePop, scalePop);

    if (useSheet) {
      const frames = 4;
      const frameIdx = a.atkAnim > 0
        ? Math.min(frames - 1, Math.floor((1 - a.atkAnim) * frames))
        : Math.floor((time * 7 + a.seed) % frames);
      const cellW = sheetImg.naturalWidth / frames;
      const cellH = sheetImg.naturalHeight;
      ctx.imageSmoothingEnabled = cellH >= 128;
      if (ctx.imageSmoothingEnabled) ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        sheetImg,
        frameIdx * cellW, 0, cellW, cellH,
        -drawSize / 2, -drawSize / 2, drawSize, drawSize
      );
    } else if (isReady(img)) {
      ctx.imageSmoothingEnabled = img.naturalHeight >= 128;
      if (ctx.imageSmoothingEnabled) ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    } else {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(0, 0, a.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Foreground spiraling pixel flame embers wrapping around buffed unit
    if (rallyBuff > 0) {
      const fade = Math.min(1, rallyBuff * 1.4);
      const footY = drawSize * 0.34;
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const p = (time * 1.85 + a.seed * 0.73 + i * 0.25) % 1;
        const ang = time * 4.5 + a.seed + i * (Math.PI / 2);
        // Only draw front half of spiral in foreground for 3D depth
        if (Math.sin(ang) < -0.15) continue;
        const ex = Math.cos(ang) * (drawSize * 0.34);
        const ey = footY - p * (drawSize * 0.82);
        const sz = p < 0.6 ? 3 : 2;
        ctx.globalAlpha = (1 - p) * 0.95 * fade;
        ctx.fillStyle = i % 2 === 0 ? "#fef08a" : "#fb923c";
        ctx.fillRect(Math.round(ex - sz / 2), Math.round(ey - sz / 2), sz, sz);
      }
      ctx.restore();
    }

    ctx.restore();

    // HP Bar
    if (a.hp < a.maxHp) {
      const bw = drawSize * 0.72;
      const by = a.y - drawSize * 0.56;
      ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
      ctx.fillRect(a.x - bw / 2, by, bw, 4.5);
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(a.x - bw / 2, by, bw * Math.max(0, a.hp / a.maxHp), 4.5);
    }

    // Viewer Name Tag (for Live gifts)
    if (a.label) {
      ctx.font = "800 10.5px sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(0,0,0,0.9)";
      ctx.lineWidth = 3;
      ctx.strokeText(a.label, a.x, a.y - drawSize * 0.62);
      ctx.fillStyle = "#fef08a";
      ctx.fillText(a.label, a.x, a.y - drawSize * 0.62);
    }
  },

  // ---------------- Enemies & Bosses (Pixel Art + Sprite Sheet Animation) ----------------
  drawEnemy(ctx, e, time) {
    const spriteKey = (e.isBoss || e.isMiniBoss) ? "boss" : e.type;
    const sheetImg = Images[`${spriteKey}_walk`];
    const useSheet = sheetImg && isReady(sheetImg);
    const img = Images[spriteKey];
    const drawSize = e.isBoss ? 136 : (e.isMiniBoss ? 96 : (e.type === "tank" ? 82 : (e.type === "runner" ? 64 : 54)));

    const isFrozen = e.freezeTimer > 0;
    const speedFactor = e.type === "runner" ? 18 : (e.isBoss ? 6.5 : 10);
    const phase = time * speedFactor + e.seed;
    const bob = isFrozen ? 0 : Math.abs(Math.sin(phase)) * (useSheet ? (e.type === "runner" ? -3 : -1.5) : (e.type === "runner" ? -7 : -3.5));
    const tilt = (isFrozen || useSheet) ? 0 : Math.sin(phase) * (e.isBoss ? 0.05 : 0.09);
    const scaleX = (e.type === "runner" && !isFrozen && !useSheet) ? 1 + Math.sin(phase * 1.5) * 0.08 : 1;

    ctx.save();
    ctx.translate(e.x, e.y);

    // Soft ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
    ctx.beginPath();
    ctx.ellipse(0, drawSize * 0.36, drawSize * 0.36, drawSize * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boss pulsing crimson magic ring under feet (fast layered stroke, no shadowBlur)
    if (e.isBoss || e.isMiniBoss) {
      const rx = drawSize * 0.48 + Math.sin(time * 5) * 3;
      const ry = drawSize * 0.19;
      ctx.strokeStyle = e.isBoss ? "rgba(244, 63, 94, 0.28)" : "rgba(251, 146, 60, 0.25)";
      ctx.lineWidth = e.isBoss ? 9 : 6;
      ctx.beginPath();
      ctx.ellipse(0, drawSize * 0.34, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = e.isBoss ? "rgba(244, 63, 94, 0.9)" : "rgba(251, 146, 60, 0.85)";
      ctx.lineWidth = e.isBoss ? 3 : 2;
      ctx.stroke();
    }

    ctx.translate(0, bob);
    ctx.rotate(tilt);
    ctx.scale(scaleX, 1);

    if (useSheet) {
      const frames = 4;
      const fps = e.type === "runner" ? 11 : (e.isBoss ? 5.5 : (e.type === "tank" ? 6 : 8));
      const frameIdx = isFrozen ? 0 : Math.floor((time * fps + e.seed) % frames);
      const cellW = sheetImg.naturalWidth / frames;
      const cellH = sheetImg.naturalHeight;
      ctx.imageSmoothingEnabled = cellH >= 128;
      if (ctx.imageSmoothingEnabled) ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        sheetImg,
        frameIdx * cellW, 0, cellW, cellH,
        -drawSize / 2, -drawSize / 2, drawSize, drawSize
      );
      // Zero-cost additive hit-flash (replaces expensive ctx.filter)
      if (e.hitFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.65;
        ctx.drawImage(
          sheetImg,
          frameIdx * cellW, 0, cellW, cellH,
          -drawSize / 2, -drawSize / 2, drawSize, drawSize
        );
        ctx.restore();
      }
    } else if (isReady(img)) {
      ctx.imageSmoothingEnabled = img.naturalHeight >= 128;
      if (ctx.imageSmoothingEnabled) ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      if (e.hitFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.65;
        ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ice crystal shell overlay when frozen (crisp tint + crystal facets, zero ctx.filter)
    if (isFrozen) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.36)";
      ctx.strokeStyle = "rgba(224, 242, 254, 0.9)";
      ctx.lineWidth = 1.6;
      const r = drawSize * 0.4;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.85, -r * 0.25);
      ctx.lineTo(r * 0.65, r * 0.85);
      ctx.lineTo(-r * 0.65, r * 0.85);
      ctx.lineTo(-r * 0.85, -r * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    // Enemy HP Bar
    const bw = drawSize * 0.78;
    const by = e.y - drawSize * 0.56;
    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(e.x - bw / 2, by, bw, e.isBoss ? 6 : 4.5);
    ctx.fillStyle = e.isBoss ? "#f43f5e" : "#ef4444";
    ctx.fillRect(e.x - bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), e.isBoss ? 6 : 4.5);
  },

  // ---------------- Projectiles ----------------
  drawProjectile(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle || 0);

    if (p.kind === "arrow") {
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(5, -3.5); ctx.lineTo(5, 3.5); ctx.fill();
    } else if (p.kind === "arcane") {
      ctx.fillStyle = "rgba(192, 132, 252, 0.32)";
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e879f9";
      ctx.beginPath(); ctx.arc(0, 0, 5.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "rgba(245, 158, 11, 0.32)";
      ctx.fillRect(-11, -5.2, 22, 10.4);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(-8, -2.8, 16, 5.6);
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(-4, -1.4, 8, 2.8);
    }

    ctx.restore();
  },

  // ---------------- Dynamic Chapter Atmosphere & Weather (60 FPS lightweight) ----------------
  // ---------------- Field Drop Items (60 FPS, zero shadowBlur) ----------------
  drawFieldItem(ctx, item, time) {
    const bob = item.magnetizing ? 0 : Math.sin(time * 5.2 + item.seed) * 3.5;
    const x = item.x;
    const y = item.y + bob - (item.popZ || 0);
    const r = item.radius || 18;
    const pulse = 0.5 + 0.5 * Math.sin(time * 7 + item.seed);

    ctx.save();

    // Ground shadow (stays on ground even while popping/bobbing)
    if (!item.magnetizing) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
      ctx.beginPath();
      ctx.ellipse(item.x, item.y + r * 0.72, r * 0.75, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Glowing magnet flight trail
      ctx.strokeStyle = item.color;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - (item.vx || 0) * 0.045, y - (item.vy || 0) * 0.045);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.translate(x, y);

    // Soft outer aura ring
    ctx.globalAlpha = 0.22 + pulse * 0.18;
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(0, 0, r + 6 + pulse * 3, 0, Math.PI * 2);
    ctx.fill();

    // Auto-collect / auto-trigger countdown ring
    if (!item.magnetizing && item.maxWait > 0) {
      const ratio = Math.max(0, Math.min(1, item.waitTimer / item.maxWait));
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = item.accent || "#ffffff";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 3.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
    }

    // Main circular medal badge
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = item.bg || "rgba(30, 41, 59, 0.92)";
    ctx.beginPath();
    ctx.arc(0, 0, r - 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Rim stroke
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r - 1.2, 0, Math.PI * 2);
    ctx.stroke();

    // Top glossy highlight arc
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r - 4.5, -Math.PI * 0.82, -Math.PI * 0.18);
    ctx.stroke();

    // Crisp Emoji Icon
    ctx.font = "18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(item.icon, 0, 1);

    ctx.restore();
  },

  drawWeatherOverlay(ctx, W, H, theme, prevTheme, blend, drops, stormFlash, time, gustActive = 0) {
    // 1. Distant rainstorm lightning sky flash
    if (stormFlash > 0.01) {
      ctx.fillStyle = `rgba(224, 242, 254, ${stormFlash.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Natural layered weather particles (zero shadowBlur, fixed recycled pool)
    const mode = theme.weather;
    if (!drops || !drops.length) return;
    ctx.save();
    if (mode === "rain") {
      // Background & foreground slanted rain streaks
      ctx.strokeStyle = "rgba(186, 230, 253, 0.45)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (const d of drops) {
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.28, d.y + d.len);
      }
      ctx.stroke();

      // Animated raindrop ground splash ripples on wet road & grass
      ctx.strokeStyle = "rgba(186, 230, 253, 0.42)";
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 14; i++) {
        const d = drops[i];
        const p = (time * 2.8 + d.seed) % 1;
        if (p < 0.35) {
          const sx = (d.seed * 73.1 + i * 37) % (W - 40) + 20;
          const sy = (d.seed * 119.3 + i * 53) % 560 + 130;
          const r = 2 + (p / 0.35) * 7;
          ctx.globalAlpha = (1 - p / 0.35) * 0.5;
          ctx.beginPath();
          ctx.ellipse(sx, sy, r, r * 0.45, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else if (mode === "snow") {
      // Sweeping translucent wind-blown frost mist bands (intensify during Blizzard Gust!)
      const gustAlpha = gustActive > 0 ? 0.13 : 0.055;
      const bandSpeed = gustActive > 0 ? 110 : 28;
      ctx.fillStyle = `rgba(224, 242, 254, ${gustAlpha})`;
      for (let i = 0; i < (gustActive > 0 ? 3 : 2); i++) {
        const my = ((time * (bandSpeed + i * 24) + i * 320) % (H + 220)) - 110;
        ctx.save();
        ctx.translate(W / 2, my);
        ctx.rotate(-0.18);
        ctx.fillRect(-W, -32, W * 2, 64);
        ctx.restore();
      }
      // Multi-depth drifting snowflakes
      for (const d of drops) {
        const big = d.size > 3;
        ctx.fillStyle = big ? "rgba(255, 255, 255, 0.85)" : "rgba(224, 242, 254, 0.62)";
        const s = Math.round(d.size);
        ctx.fillRect(Math.round(d.x), Math.round(d.y), s, s);
      }
    } else if (mode === "embers") {
      // Rising glowing embers & dark ash flakes
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        const flick = 0.48 + Math.sin(time * 9 + d.seed) * 0.38;
        ctx.globalAlpha = flick;
        if (i % 4 === 0) {
          ctx.fillStyle = "#1c1917"; // dark volcanic ash flake
        } else {
          ctx.fillStyle = d.size > 2.8 ? "#fde047" : (d.size > 2 ? "#fb923c" : "#ef4444");
        }
        const s = Math.max(2, Math.round(d.size));
        ctx.fillRect(Math.round(d.x), Math.round(d.y), s, s);
      }
    } else {
      // Gentle fireflies in Twilight Forest
      for (let i = 0; i < Math.min(18, drops.length); i++) {
        const d = drops[i];
        const glow = 0.25 + Math.sin(time * 3.5 + d.seed) * 0.25;
        ctx.globalAlpha = Math.max(0.08, glow);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(Math.round(d.x), Math.round(d.y), 3, 3);
      }
    }
    ctx.restore();
  },
};
