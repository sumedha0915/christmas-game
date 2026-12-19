(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI elements
  const scoreVal = document.getElementById("scoreVal");
  const bestVal = document.getElementById("bestVal");
  const levelVal = document.getElementById("levelVal");
  const heartsVal = document.getElementById("heartsVal");
  const comboBadge = document.getElementById("comboBadge");
  const powerupBar = document.getElementById("powerupBar");
  const banterBox = document.getElementById("banterBox");
  const banterAvatar = document.getElementById("banterAvatar");
  const banterSpeaker = document.getElementById("banterSpeaker");
  const banterText = document.getElementById("banterText");

  const landingScreen = document.getElementById("landingScreen");
  const landingSnowCanvas = document.getElementById("landingSnow");
  const landingSnowCtx = landingSnowCanvas ? landingSnowCanvas.getContext("2d") : null;
  const gameShell = document.getElementById("gameShell");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");

  const playBtn = document.getElementById("playBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const restartFromPauseBtn = document.getElementById("restartFromPauseBtn");
  const homeFromPauseBtn = document.getElementById("homeFromPauseBtn");
  const homeFromOverBtn = document.getElementById("homeFromOverBtn");
  const playAgainBtn = document.getElementById("playAgainBtn");
  const musicBtn = document.getElementById("musicBtn");
  const sfxBtn = document.getElementById("sfxBtn");
  const pauseBtn = document.getElementById("pauseBtn");

  const finalScore = document.getElementById("finalScore");
  const finalBest = document.getElementById("finalBest");
  const finalGifts = document.getElementById("finalGifts");
  const finalCombo = document.getElementById("finalCombo");
  const finalJoke = document.getElementById("finalJoke");

  const leftTouchBtn = document.getElementById("leftTouchBtn");
  const rightTouchBtn = document.getElementById("rightTouchBtn");
  const fireTouchBtn = document.getElementById("fireTouchBtn");

  const W = canvas.width;
  const H = canvas.height;
  const GROUND_Y = H - 62;

  // Wholesome Santa & Banta Christmas jokes & banter
  const JOKES = [
    { who: "Banta", text: "Santa, why does Santa Claus go down the chimney? Because it soot-s him!" },
    { who: "Santa", text: "Banta, I asked for a sled with GPS, not a sled with Ghee-P-S!" },
    { who: "Banta", text: "Oye Santa! If we eat all the Christmas cookies, do we get extra horsepower?" },
    { who: "Santa", text: "Why is it always cold at Christmas, Banta? Because it's in Decem-brrr!" },
    { who: "Banta", text: "Santa, Rudolph's nose is so bright, I don't even need my phone flashlight!" },
    { who: "Santa", text: "Catch the gifts, Banta, not the coal! We aren't opening a tandoor tonight!" },
    { who: "Banta", text: "What do snowmen eat for breakfast, Santa? Frosted Flakes, oye!" },
    { who: "Santa", text: "Hold onto your turban, Banta — next stop is the North Pole Chai Stall!" },
    { who: "Banta", text: "Santa, why did the snowman smile? He saw the snow-blower leaving!" },
    { who: "Santa", text: "Merry Christmas! Even the icicles are dancing to our sleigh bells!" }
  ];

  const STAGE_NAMES = [
    "Snowy Village",
    "Frosty Bazaar",
    "Jingle Express",
    "Northern Lights",
    "Midnight Miracle"
  ];

  // Web Audio API synthesizer (no external assets needed)
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxOn = true;
      this.musicOn = true;
      this.musicTimer = null;
      this.noteIndex = 0;
      // Jingle Bells melody (freq in Hz, duration in beats)
      this.melody = [
        [659.25, 1], [659.25, 1], [659.25, 2],
        [659.25, 1], [659.25, 1], [659.25, 2],
        [659.25, 1], [783.99, 1], [523.25, 1.5], [587.33, 0.5], [659.25, 3], [0, 1],
        [698.46, 1], [698.46, 1], [698.46, 1.5], [698.46, 0.5],
        [698.46, 1], [659.25, 1], [659.25, 1], [659.25, 0.5], [659.25, 0.5],
        [659.25, 1], [587.33, 1], [587.33, 1], [659.25, 1], [587.33, 2], [783.99, 2]
      ];
    }

    ensureCtx() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    }

    playTone(freq, duration = 0.12, type = "triangle", gainVal = 0.12, slideTo = null) {
      if (!this.sfxOn) return;
      this.ensureCtx();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    playGift(combo = 1) {
      const base = 520 + Math.min(combo, 10) * 45;
      this.playTone(base, 0.11, "triangle", 0.14, base * 1.35);
      setTimeout(() => this.playTone(base * 1.5, 0.1, "sine", 0.1), 55);
    }

    playPowerup() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 0.14, "sine", 0.12), i * 55);
      });
    }

    playThrow() {
      this.playTone(620, 0.09, "sine", 0.08, 300);
    }

    playSmash() {
      this.playTone(260, 0.14, "sawtooth", 0.1, 90);
      setTimeout(() => this.playTone(760, 0.08, "triangle", 0.08), 40);
    }

    playHit() {
      this.playTone(180, 0.28, "sawtooth", 0.16, 65);
    }

    playLevelUp() {
      [440, 554, 659, 880].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 0.18, "triangle", 0.14), i * 75);
      });
    }

    startMusic() {
      this.stopMusic();
      if (!this.musicOn) return;
      this.ensureCtx();
      const step = () => {
        if (!this.musicOn || state.mode !== "playing") return;
        const [freq, beats] = this.melody[this.noteIndex % this.melody.length];
        this.noteIndex++;
        if (freq > 0 && this.ctx) {
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now);
          const dur = beats * 0.21;
          gain.gain.setValueAtTime(0.045, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + dur);
        }
        this.musicTimer = setTimeout(step, beats * 230);
      };
      step();
    }

    stopMusic() {
      if (this.musicTimer) {
        clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
    }
  }

  const sound = new SoundEngine();

  // Persistent best score
  const BEST_KEY = "santa_banta_xmas_best_v1";
  let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
  const padScore = (n) => String(Math.floor(n)).padStart(4, "0");
  bestVal.textContent = padScore(bestScore);

  // Game state
  const state = {
    mode: "start", // start | playing | paused | gameover
    score: 0,
    level: 1,
    lives: 3,
    combo: 0,
    maxCombo: 1,
    giftsCaught: 0,
    shakeTime: 0,
    spawnTimer: 0,
    banterTimer: 0,
    nextJokeScore: 120,
    wind: 0,
    time: 0,
    powerups: {
      chai: 0,    // 2x score + speed boost
      magnet: 0,  // pulls gifts
      shield: 0   // 1 hit shield (boolean-like > 0)
    }
  };

  const player = {
    x: W / 2,
    y: GROUND_Y - 12,
    w: 118,
    h: 54,
    vx: 0,
    speed: 480,
    facing: 1,
    shootCooldown: 0,
    invuln: 0,
    bob: 0
  };

  const keys = { left: false, right: false };
  let pointerTargetX = null;

  // World entities
  let items = [];
  let snowballs = [];
  let particles = [];
  let floatingTexts = [];
  let snowflakes = [];
  let stars = [];
  let houses = [];

  function initScenery() {
    stars = Array.from({ length: 65 }, () => ({
      x: Math.random() * W,
      y: Math.random() * (H * 0.52),
      r: 0.8 + Math.random() * 1.8,
      twinkle: Math.random() * Math.PI * 2
    }));

    snowflakes = Array.from({ length: 95 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1.2 + Math.random() * 2.8,
      vy: 28 + Math.random() * 58,
      vx: -12 + Math.random() * 24,
      alpha: 0.4 + Math.random() * 0.55
    }));

    houses = [];
    let hx = -15;
    while (hx < W + 40) {
      const hw = 66 + Math.random() * 44;
      const hh = 56 + Math.random() * 48;
      houses.push({
        x: hx,
        w: hw,
        h: hh,
        color: ["#243b5e", "#2c3654", "#3b2c4a", "#1e3a4c"][Math.floor(Math.random() * 4)],
        roof: ["#c93b47", "#2d6a62", "#7c3f58"][Math.floor(Math.random() * 3)],
        lit: Math.random() > 0.2
      });
      hx += hw + 10 + Math.random() * 24;
    }
  }

  initScenery();

  function showBanter(who, text, duration = 3.8) {
    banterSpeaker.textContent = who.toUpperCase();
    banterText.textContent = text;
    if (banterAvatar) {
      banterAvatar.textContent = who.charAt(0).toUpperCase();
      banterAvatar.classList.toggle("banta", who.toLowerCase() === "banta");
    }
    banterBox.classList.remove("hidden");
    state.banterTimer = duration;
  }

  function showRandomJoke() {
    const j = JOKES[Math.floor(Math.random() * JOKES.length)];
    showBanter(j.who, j.text, 4.2);
  }

  function addFloatingText(x, y, text, color = "#ffd166", size = 18) {
    floatingTexts.push({ x, y, text, color, size, life: 1.0, vy: -52 });
  }

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 170;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0.55 + Math.random() * 0.4
      });
    }
  }

  function resetGame() {
    state.mode = "playing";
    state.score = 0;
    state.level = 1;
    state.lives = 3;
    state.combo = 0;
    state.maxCombo = 1;
    state.giftsCaught = 0;
    state.shakeTime = 0;
    state.spawnTimer = 0.5;
    state.nextJokeScore = 100;
    state.wind = 0;
    state.powerups = { chai: 0, magnet: 0, shield: 0 };

    player.x = W / 2;
    player.vx = 0;
    player.shootCooldown = 0;
    player.invuln = 0;
    pointerTargetX = null;

    items = [];
    snowballs = [];
    particles = [];
    floatingTexts = [];

    landingScreen.classList.add("hidden");
    gameShell.classList.remove("hidden");
    pauseOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");

    updateHUD();
    showBanter("Santa", "Ho Ho Oye! Let's fill the sleigh, Banta!", 3.2);
    sound.startMusic();
  }

  function returnToLanding() {
    state.mode = "start";
    sound.stopMusic();
    pauseOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
    gameShell.classList.add("hidden");
    landingScreen.classList.remove("hidden");
  }

  function updateHUD() {
    scoreVal.textContent = padScore(state.score);
    bestVal.textContent = padScore(bestScore);
    levelVal.textContent = state.level;
    heartsVal.textContent = "❤️".repeat(Math.max(0, state.lives)) + "🤍".repeat(Math.max(0, 3 - state.lives));

    const mult = getComboMultiplier();
    if (mult > 1) {
      comboBadge.textContent = `x${mult} STREAK!`;
      comboBadge.classList.remove("hidden");
    } else {
      comboBadge.classList.add("hidden");
    }

    const chips = [];
    if (state.powerups.chai > 0) {
      chips.push(`<span class="pu-chip">☕ Chai 2x (${Math.ceil(state.powerups.chai)}s)</span>`);
    }
    if (state.powerups.magnet > 0) {
      chips.push(`<span class="pu-chip">🧲 Magnet (${Math.ceil(state.powerups.magnet)}s)</span>`);
    }
    if (state.powerups.shield > 0) {
      chips.push(`<span class="pu-chip">🛡️ Jalebi Shield</span>`);
    }
    powerupBar.innerHTML = chips.join("");
  }

  function getComboMultiplier() {
    if (state.combo >= 12) return 4;
    if (state.combo >= 7) return 3;
    if (state.combo >= 3) return 2;
    return 1;
  }

  function fireSnowball() {
    if (state.mode !== "playing" || player.shootCooldown > 0) return;
    player.shootCooldown = state.powerups.chai > 0 ? 0.18 : 0.28;
    snowballs.push({
      x: player.x + (player.facing * 12),
      y: player.y - 26,
      r: 8,
      vy: -540
    });
    sound.playThrow();
    spawnParticles(player.x, player.y - 24, "#e0f7ff", 5);
  }

  function spawnFallingItem() {
    const roll = Math.random();
    const hazardChance = Math.min(0.22 + (state.level - 1) * 0.045, 0.42);
    const powerupChance = 0.09;

    const x = 44 + Math.random() * (W - 88);
    const speedScale = 1 + (state.level - 1) * 0.16;

    if (roll < hazardChance) {
      const isIcicle = Math.random() < 0.5;
      items.push({
        kind: isIcicle ? "icicle" : "coal",
        x,
        y: -28,
        r: 20,
        vy: (165 + Math.random() * 85) * speedScale,
        vx: (Math.random() - 0.5) * 40,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 3.5,
        hazard: true
      });
    } else if (roll < hazardChance + powerupChance) {
      const puTypes = ["chai", "magnet", "shield"];
      const kind = puTypes[Math.floor(Math.random() * puTypes.length)];
      items.push({
        kind,
        x,
        y: -28,
        r: 20,
        vy: (135 + Math.random() * 45) * speedScale,
        vx: 0,
        rot: 0,
        vrot: 0,
        powerup: true
      });
    } else {
      // Gift tiers
      const gRoll = Math.random();
      let kind = "gift_red";
      let pts = 10;
      let color = "#e63946";
      let ribbon = "#ffd166";
      if (gRoll > 0.86) {
        kind = "gift_gold";
        pts = 50;
        color = "#ffb703";
        ribbon = "#ffffff";
      } else if (gRoll > 0.55) {
        kind = "gift_green";
        pts = 20;
        color = "#2a9d8f";
        ribbon = "#ffd166";
      } else if (gRoll > 0.42) {
        kind = "candy";
        pts = 30;
        color = "#ff5d8f";
        ribbon = "#ffffff";
      }
      items.push({
        kind,
        pts,
        color,
        ribbon,
        x,
        y: -28,
        r: 19,
        vy: (140 + Math.random() * 75) * speedScale,
        vx: (Math.random() - 0.5) * 28,
        rot: (Math.random() - 0.5) * 0.4,
        vrot: (Math.random() - 0.5) * 1.4
      });
    }
  }

  function triggerGameOver() {
    state.mode = "gameover";
    sound.stopMusic();
    if (state.score > bestScore) {
      bestScore = state.score;
      localStorage.setItem(BEST_KEY, String(bestScore));
    }
    finalScore.textContent = state.score;
    finalBest.textContent = bestScore;
    finalGifts.textContent = state.giftsCaught;
    finalCombo.textContent = `x${state.maxCombo}`;
    const j = JOKES[Math.floor(Math.random() * JOKES.length)];
    finalJoke.textContent = `${j.who}: "${j.text}"`;
    updateHUD();
    gameOverOverlay.classList.remove("hidden");
  }

  function update(dt) {
    state.time += dt;

    // Background snow always falls
    for (const f of snowflakes) {
      f.y += f.vy * dt;
      f.x += (f.vx + state.wind * 18) * dt;
      if (f.y > H + 5) {
        f.y = -5;
        f.x = Math.random() * W;
      }
      if (f.x < -10) f.x = W + 10;
      if (f.x > W + 10) f.x = -10;
    }

    if (state.mode !== "playing") return;

    // Banter timer
    if (state.banterTimer > 0) {
      state.banterTimer -= dt;
      if (state.banterTimer <= 0) {
        banterBox.classList.add("hidden");
      }
    }

    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (player.shootCooldown > 0) player.shootCooldown -= dt;
    if (player.invuln > 0) player.invuln -= dt;

    // Power-up timers
    let hudDirty = false;
    if (state.powerups.chai > 0) {
      state.powerups.chai = Math.max(0, state.powerups.chai - dt);
      hudDirty = true;
    }
    if (state.powerups.magnet > 0) {
      state.powerups.magnet = Math.max(0, state.powerups.magnet - dt);
      hudDirty = true;
    }

    // Gentle wind shifts on higher stages
    state.wind = state.level >= 3 ? Math.sin(state.time * 0.7) * (state.level - 2) * 0.8 : 0;

    // Player movement
    const moveSpeed = player.speed * (state.powerups.chai > 0 ? 1.32 : 1);
    let moveDir = 0;
    if (keys.left) moveDir -= 1;
    if (keys.right) moveDir += 1;

    if (moveDir !== 0) {
      pointerTargetX = null;
      player.vx = moveDir * moveSpeed;
      player.facing = moveDir;
    } else if (pointerTargetX !== null) {
      const diff = pointerTargetX - player.x;
      if (Math.abs(diff) > 6) {
        player.vx = Math.sign(diff) * Math.min(Math.abs(diff) * 11, moveSpeed * 1.15);
        player.facing = Math.sign(diff);
      } else {
        player.vx = 0;
      }
    } else {
      player.vx *= Math.pow(0.001, dt);
    }

    player.x += player.vx * dt;
    const halfW = player.w / 2;
    if (player.x < halfW + 8) player.x = halfW + 8;
    if (player.x > W - halfW - 8) player.x = W - halfW - 8;
    player.bob = Math.sin(state.time * 7) * 2.5;

    // Spawn falling items
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnFallingItem();
      const baseInterval = Math.max(0.32, 0.92 - (state.level - 1) * 0.11);
      state.spawnTimer = baseInterval * (0.75 + Math.random() * 0.5);
    }

    // Snowballs
    for (let i = snowballs.length - 1; i >= 0; i--) {
      const sb = snowballs[i];
      sb.y += sb.vy * dt;
      if (sb.y < -20) {
        snowballs.splice(i, 1);
        continue;
      }
      // Check hit against hazards
      for (let j = items.length - 1; j >= 0; j--) {
        const it = items[j];
        if (!it.hazard) continue;
        const dx = sb.x - it.x;
        const dy = sb.y - it.y;
        if (dx * dx + dy * dy < (sb.r + it.r) * (sb.r + it.r)) {
          sound.playSmash();
          spawnParticles(it.x, it.y, it.kind === "icicle" ? "#8ecae6" : "#ff9f1c", 16);
          const bonus = 15 * (state.powerups.chai > 0 ? 2 : 1);
          state.score += bonus;
          addFloatingText(it.x, it.y, `+${bonus} SMASH!`, "#8ecae6", 16);
          items.splice(j, 1);
          snowballs.splice(i, 1);
          hudDirty = true;
          break;
        }
      }
    }

    // Falling items
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];

      // Magnet pulls non-hazard items
      if (!it.hazard && state.powerups.magnet > 0) {
        const dx = player.x - it.x;
        const dy = player.y - it.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 250 && dist > 1) {
          it.x += (dx / dist) * 320 * dt;
          it.y += (dy / dist) * 260 * dt;
        }
      }

      it.x += (it.vx + state.wind * 20) * dt;
      it.y += it.vy * dt;
      it.rot += it.vrot * dt;

      if (it.x < 22) { it.x = 22; it.vx = Math.abs(it.vx); }
      if (it.x > W - 22) { it.x = W - 22; it.vx = -Math.abs(it.vx); }

      // Sleigh collision
      const hitX = Math.abs(it.x - player.x) < player.w * 0.46 + it.r * 0.65;
      const hitY = Math.abs(it.y - (player.y - 6)) < player.h * 0.45 + it.r * 0.65;

      if (hitX && hitY) {
        if (it.hazard) {
          if (state.powerups.shield > 0) {
            state.powerups.shield = 0;
            sound.playSmash();
            spawnParticles(player.x, player.y - 10, "#ffd166", 20);
            addFloatingText(player.x, player.y - 45, "SHIELD SAVED!", "#ffd166", 18);
            showBanter("Banta", "Oye! That Jalebi Shield just saved our turban!", 3.0);
          } else if (player.invuln <= 0) {
            state.lives -= 1;
            state.combo = 0;
            player.invuln = 1.4;
            state.shakeTime = 0.32;
            sound.playHit();
            spawnParticles(it.x, it.y, "#e63946", 22);
            addFloatingText(player.x, player.y - 45, "OUCH!", "#ff6b6b", 20);
            showBanter("Santa", "Careful Banta! Shoot the coal with SPACE!", 3.2);
            if (state.lives <= 0) {
              items.splice(i, 1);
              triggerGameOver();
              return;
            }
          }
        } else if (it.powerup) {
          sound.playPowerup();
          spawnParticles(it.x, it.y, "#2a9d8f", 18);
          if (it.kind === "chai") {
            state.powerups.chai = 8;
            addFloatingText(it.x, it.y, "☕ CHAI TURBO 2x!", "#ffd166", 19);
            showBanter("Banta", "Garam Masala Chai! Now we fly faster than Rudolph!", 3.2);
          } else if (it.kind === "magnet") {
            state.powerups.magnet = 8;
            addFloatingText(it.x, it.y, "🧲 GIFT MAGNET!", "#8ecae6", 19);
            showBanter("Santa", "Magnet ON! The gifts are jumping into the sleigh!", 3.2);
          } else if (it.kind === "shield") {
            state.powerups.shield = 1;
            addFloatingText(it.x, it.y, "🛡️ JALEBI SHIELD!", "#a8f0e6", 19);
            showBanter("Banta", "Sweet Jalebi Shield! Bring on the snowballs!", 3.2);
          }
        } else {
          // Gift caught!
          state.combo += 1;
          state.giftsCaught += 1;
          const mult = getComboMultiplier();
          if (mult > state.maxCombo) state.maxCombo = mult;
          const chaiMult = state.powerups.chai > 0 ? 2 : 1;
          const gained = it.pts * mult * chaiMult;
          state.score += gained;
          sound.playGift(state.combo);
          spawnParticles(it.x, it.y, it.color, 14);
          addFloatingText(it.x, it.y - 10, `+${gained}`, it.kind === "gift_gold" ? "#ffd166" : "#ffffff", it.kind === "gift_gold" ? 22 : 17);

          // Check level up
          const newLevel = Math.min(5, 1 + Math.floor(state.score / 280));
          if (newLevel > state.level) {
            state.level = newLevel;
            sound.playLevelUp();
            addFloatingText(W / 2, H * 0.35, `STAGE ${state.level}: ${STAGE_NAMES[state.level - 1]}!`, "#ffd166", 26);
            showBanter("Santa", `Stage ${state.level} — ${STAGE_NAMES[state.level - 1]}! Hold tight, Banta!`, 3.6);
          } else if (state.score >= state.nextJokeScore) {
            state.nextJokeScore += 220;
            showRandomJoke();
          }
        }

        items.splice(i, 1);
        hudDirty = true;
        continue;
      }

      // Ground miss
      if (it.y > GROUND_Y + 14) {
        if (!it.hazard && !it.powerup) {
          // Reset combo if a gift drops
          if (state.combo > 0) {
            state.combo = 0;
            hudDirty = true;
          }
        }
        items.splice(i, 1);
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Floating texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt * 1.15;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    if (hudDirty) {
      if (state.score > bestScore) {
        bestScore = state.score;
        localStorage.setItem(BEST_KEY, String(bestScore));
      }
      updateHUD();
    }
  }

  // Drawing helpers
  function drawBackground() {
    // Twilight sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#051026");
    sky.addColorStop(0.55, "#0d2549");
    sky.addColorStop(1, "#183d66");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Northern Lights aurora ribbon
    ctx.save();
    for (let band = 0; band < 2; band++) {
      ctx.beginPath();
      const baseY = 95 + band * 48;
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= W; x += 30) {
        const y = baseY + Math.sin(x * 0.008 + state.time * 0.9 + band * 2) * 26;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, baseY + 75);
      ctx.lineTo(0, baseY + 75);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, baseY - 20, 0, baseY + 75);
      grad.addColorStop(0, band === 0 ? "rgba(42, 245, 152, 0.14)" : "rgba(0, 180, 216, 0.12)");
      grad.addColorStop(1, "rgba(42, 245, 152, 0)");
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();

    // Twinkling stars
    for (const s of stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 2 + s.twinkle));
      ctx.fillStyle = `rgba(255, 250, 230, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing Moon
    ctx.save();
    const moonX = W - 110;
    const moonY = 82;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 72);
    moonGlow.addColorStop(0, "rgba(255, 244, 200, 0.95)");
    moonGlow.addColorStop(0.45, "rgba(255, 232, 160, 0.25)");
    moonGlow.addColorStop(1, "rgba(255, 232, 160, 0)");
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff5d6";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Distant snowy hills
    ctx.fillStyle = "#122b4d";
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= W; x += 60) {
      ctx.lineTo(x, GROUND_Y - 58 - Math.sin(x * 0.008) * 28);
    }
    ctx.lineTo(W, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Cozy village silhouettes
    for (const h of houses) {
      const topY = GROUND_Y - h.h;
      ctx.fillStyle = h.color;
      ctx.fillRect(h.x, topY, h.w, h.h);

      // Pitched roof with snow cap
      ctx.fillStyle = h.roof;
      ctx.beginPath();
      ctx.moveTo(h.x - 6, topY);
      ctx.lineTo(h.x + h.w / 2, topY - 24);
      ctx.lineTo(h.x + h.w + 6, topY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#eaf6ff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(h.x - 5, topY - 1);
      ctx.lineTo(h.x + h.w / 2, topY - 24);
      ctx.lineTo(h.x + h.w + 5, topY - 1);
      ctx.stroke();

      // Warm glowing windows
      ctx.fillStyle = h.lit ? "#ffd166" : "#18283e";
      const winW = 12;
      const winH = 14;
      ctx.fillRect(h.x + 12, topY + 14, winW, winH);
      if (h.w > 78) {
        ctx.fillRect(h.x + h.w - 24, topY + 14, winW, winH);
      }

      // Twinkling miniature fairy lights along the eaves
      const lightColors = ["#ff4d5a", "#ffd154", "#38d39f", "#fff5d6"];
      for (let lx = h.x + 4; lx < h.x + h.w - 2; lx += 14) {
        const idx = Math.floor(lx + h.x) % lightColors.length;
        const glow = 0.55 + 0.45 * Math.sin(state.time * 4 + lx);
        ctx.fillStyle = lightColors[idx];
        ctx.globalAlpha = glow;
        ctx.beginPath();
        ctx.arc(lx, topY + 3, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Snowy ground
    const groundGrad = ctx.createLinearGradient(0, GROUND_Y, 0, H);
    groundGrad.addColorStop(0, "#edf7ff");
    groundGrad.addColorStop(1, "#bdd7ee");
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

    // Subtle snow mound ridge
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 4);
    for (let x = 0; x <= W; x += 45) {
      ctx.lineTo(x, GROUND_Y - 3 + Math.sin(x * 0.04) * 3);
    }
    ctx.lineTo(W, GROUND_Y + 12);
    ctx.lineTo(0, GROUND_Y + 12);
    ctx.closePath();
    ctx.fill();
  }

  function drawSantaAndBanta() {
    ctx.save();
    ctx.translate(player.x, player.y + player.bob);

    // Invulnerability blink
    if (player.invuln > 0 && Math.floor(state.time * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Power-up aura
    if (state.powerups.chai > 0 || state.powerups.magnet > 0) {
      const auraColor = state.powerups.chai > 0 ? "rgba(255, 209, 102, 0.32)" : "rgba(142, 202, 230, 0.3)";
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.ellipse(0, -6, 76, 40, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Jalebi Shield bubble
    if (state.powerups.shield > 0) {
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(0, -8, 72, 42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Sleigh runners (gold)
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-54, 18);
    ctx.lineTo(50, 18);
    ctx.quadraticCurveTo(64, 18, 66, 6);
    ctx.stroke();

    // Runner struts
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-34, 8); ctx.lineTo(-34, 18);
    ctx.moveTo(28, 8); ctx.lineTo(28, 18);
    ctx.stroke();

    // Sleigh body
    ctx.fillStyle = "#c9182b";
    ctx.beginPath();
    ctx.moveTo(-52, -8);
    ctx.lineTo(44, -8);
    ctx.quadraticCurveTo(56, -8, 54, 8);
    ctx.lineTo(-46, 10);
    ctx.quadraticCurveTo(-56, 8, -52, -8);
    ctx.closePath();
    ctx.fill();

    // Gold trim on sleigh
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 3;
    ctx.stroke();

    // --- BANTA (left passenger, green festive turban & scarf) ---
    ctx.save();
    ctx.translate(-22, -22);
    // Body
    ctx.fillStyle = "#2a9d8f";
    ctx.beginPath();
    ctx.arc(0, 10, 13, Math.PI, 0);
    ctx.fill();
    // Head
    ctx.fillStyle = "#f1c29b";
    ctx.beginPath();
    ctx.arc(0, -4, 11, 0, Math.PI * 2);
    ctx.fill();
    // Cute mustache & smile
    ctx.strokeStyle = "#2b1d12";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -1, 5, 0.2, Math.PI - 0.2);
    ctx.stroke();
    // Eyes
    ctx.fillStyle = "#1b1b1b";
    ctx.beginPath();
    ctx.arc(-3.5, -6, 1.7, 0, Math.PI * 2);
    ctx.arc(3.5, -6, 1.7, 0, Math.PI * 2);
    ctx.fill();
    // Green festive turban with gold pin
    ctx.fillStyle = "#1f8a70";
    ctx.beginPath();
    ctx.ellipse(0, -13, 12.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(0, -15, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // --- SANTA SINGH (right driver, red turban + fluffy white beard + pom-pom) ---
    ctx.save();
    ctx.translate(18, -24);
    // Red coat
    ctx.fillStyle = "#e63946";
    ctx.beginPath();
    ctx.arc(0, 12, 15, Math.PI, 0);
    ctx.fill();
    // Head
    ctx.fillStyle = "#f1c29b";
    ctx.beginPath();
    ctx.arc(0, -4, 12, 0, Math.PI * 2);
    ctx.fill();
    // Fluffy white beard
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 2, 11, 0, Math.PI);
    ctx.fill();
    // Eyes
    ctx.fillStyle = "#1b1b1b";
    ctx.beginPath();
    ctx.arc(-4, -6, 1.8, 0, Math.PI * 2);
    ctx.arc(4, -6, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Festive red Santa-turban with white fur trim
    ctx.fillStyle = "#d90429";
    ctx.beginPath();
    ctx.ellipse(0, -14, 13.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(11, -10);
    ctx.stroke();
    // Pom-pom
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(12, -18, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sleigh front lantern glow
    ctx.fillStyle = "#fff3b0";
    ctx.beginPath();
    ctx.arc(48, -4, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawItem(it) {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(it.rot);

    if (it.kind === "coal") {
      // Lumpy dark coal with glowing ember
      ctx.fillStyle = "#2b2d42";
      ctx.beginPath();
      ctx.moveTo(-16, -6);
      ctx.lineTo(-6, -17);
      ctx.lineTo(11, -14);
      ctx.lineTo(18, 2);
      ctx.lineTo(8, 16);
      ctx.lineTo(-12, 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ef233c";
      ctx.lineWidth = 2;
      ctx.stroke();
      // Grumpy eyes
      ctx.fillStyle = "#ff4d6d";
      ctx.fillRect(-7, -3, 4, 4);
      ctx.fillRect(3, -3, 4, 4);
    } else if (it.kind === "icicle") {
      ctx.fillStyle = "#90e0ef";
      ctx.beginPath();
      ctx.moveTo(-13, -18);
      ctx.lineTo(13, -18);
      ctx.lineTo(0, 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (it.powerup) {
      // Glowing badge
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.font = "20px Segoe UI Emoji, Apple Color Emoji, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const icon = it.kind === "chai" ? "☕" : it.kind === "magnet" ? "🧲" : "🛡️";
      ctx.fillText(icon, 0, 1);
    } else if (it.kind === "candy") {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(0, -6);
      ctx.arc(7, -6, 7, Math.PI, 0, false);
      ctx.stroke();

      ctx.strokeStyle = "#e63946";
      ctx.lineWidth = 4;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // Wrapped Gift Box
      const s = 17;
      ctx.fillStyle = it.color;
      ctx.fillRect(-s, -s, s * 2, s * 2);
      ctx.fillStyle = it.ribbon;
      ctx.fillRect(-4, -s, 8, s * 2);
      ctx.fillRect(-s, -4, s * 2, 8);
      // Bow
      ctx.strokeStyle = it.ribbon;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(-6, -s - 3, 6, 4, -0.3, 0, Math.PI * 2);
      ctx.ellipse(6, -s - 3, 6, 4, 0.3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function draw() {
    ctx.save();
    if (state.shakeTime > 0) {
      const mag = state.shakeTime * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawBackground();

    // Snowflakes behind entities
    for (const f of snowflakes) {
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Falling items
    for (const it of items) {
      drawItem(it);
    }

    // Player snowballs
    for (const sb of snowballs) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(sb.x, sb.y, sb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#90e0ef";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    drawSantaAndBanta();

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating score texts
    for (const ft of floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life);
      ctx.font = `900 ${ft.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#081529";
      ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  // HiDPI atmospheric snow overlay on the landing screen
  let landingFlakes = [];
  function resizeLandingSnow() {
    if (!landingSnowCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    landingSnowCanvas.width = Math.floor(w * dpr);
    landingSnowCanvas.height = Math.floor(h * dpr);
    landingSnowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (landingFlakes.length === 0) {
      landingFlakes = Array.from({ length: 85 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 2.4,
        vy: 16 + Math.random() * 34,
        vx: -8 + Math.random() * 16,
        sway: Math.random() * Math.PI * 2,
        gold: Math.random() < 0.14,
        alpha: 0.3 + Math.random() * 0.55
      }));
    }
  }
  resizeLandingSnow();
  window.addEventListener("resize", resizeLandingSnow);

  function updateAndDrawLandingSnow(dt) {
    if (!landingSnowCtx || state.mode !== "start") return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    landingSnowCtx.clearRect(0, 0, w, h);
    for (const f of landingFlakes) {
      f.sway += dt * 1.2;
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(f.sway) * 10) * dt;
      if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
      if (f.x < -6) f.x = w + 6;
      if (f.x > w + 6) f.x = -6;

      landingSnowCtx.fillStyle = f.gold
        ? `rgba(255, 224, 140, ${f.alpha * 0.85})`
        : `rgba(245, 250, 255, ${f.alpha})`;
      landingSnowCtx.beginPath();
      landingSnowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      landingSnowCtx.fill();
    }
  }

  // Main loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (state.mode === "start") {
      updateAndDrawLandingSnow(dt);
    } else {
      update(dt);
      draw();
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Controls
  window.addEventListener("keydown", (e) => {
    if (state.mode === "start" && (e.code === "Enter" || e.code === "Space")) {
      e.preventDefault();
      resetGame();
      return;
    }
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "Space") {
      e.preventDefault();
      if (state.mode === "playing") fireSnowball();
    }
    if (e.code === "KeyP" || e.code === "Escape") {
      togglePause();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
  });

  function canvasClientToX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * W;
  }

  canvas.addEventListener("pointermove", (e) => {
    if (state.mode === "playing") {
      pointerTargetX = canvasClientToX(e.clientX);
    }
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (state.mode === "playing") {
      pointerTargetX = canvasClientToX(e.clientX);
      fireSnowball();
    }
  });

  // Mobile touch buttons
  const bindHold = (btn, keyName) => {
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); keys[keyName] = true; });
    btn.addEventListener("pointerup", () => { keys[keyName] = false; });
    btn.addEventListener("pointerleave", () => { keys[keyName] = false; });
    btn.addEventListener("pointercancel", () => { keys[keyName] = false; });
  };
  bindHold(leftTouchBtn, "left");
  bindHold(rightTouchBtn, "right");
  fireTouchBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    fireSnowball();
  });

  function togglePause() {
    if (state.mode === "playing") {
      state.mode = "paused";
      sound.stopMusic();
      pauseOverlay.classList.remove("hidden");
    } else if (state.mode === "paused") {
      state.mode = "playing";
      pauseOverlay.classList.add("hidden");
      sound.startMusic();
    }
  }

  // UI Button handlers
  playBtn.addEventListener("click", resetGame);
  playAgainBtn.addEventListener("click", resetGame);
  resumeBtn.addEventListener("click", togglePause);
  restartFromPauseBtn.addEventListener("click", resetGame);
  homeFromPauseBtn.addEventListener("click", returnToLanding);
  homeFromOverBtn.addEventListener("click", returnToLanding);
  pauseBtn.addEventListener("click", togglePause);

  musicBtn.addEventListener("click", () => {
    sound.musicOn = !sound.musicOn;
    musicBtn.classList.toggle("muted", !sound.musicOn);
    if (sound.musicOn && state.mode === "playing") {
      sound.startMusic();
    } else {
      sound.stopMusic();
    }
  });

  sfxBtn.addEventListener("click", () => {
    sound.sfxOn = !sound.sfxOn;
    sfxBtn.classList.toggle("muted", !sound.sfxOn);
    sfxBtn.textContent = sound.sfxOn ? "🔊" : "🔇";
  });

  // Initialize HUD
  updateHUD();
})();
