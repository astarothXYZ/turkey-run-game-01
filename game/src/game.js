// Gobble Run — the game itself: states, loop, collisions, scoring, HUD
// and the three stages of the escape. The turkey, the farmer and the
// world are the other files; this one decides what happens when they meet.
import { VIEW, TURKEY, RUN, STAGES, SCORE, KEYS } from './config.js';
import { mulberry32 } from './random.js';
import { World } from './world.js';
import { Farmer } from './farmer.js';
import { Turkey } from './turkey.js';
import {
  drawBackground, drawTurkey, drawFarmer, drawFence, drawHay, drawBush,
  drawPumpkin, drawMud, drawCrate, drawOven, drawSwingKnife, drawCorn,
  drawFeather, drawGate,
} from './sprites.js';

const OBSTACLE_HEIGHT = {
  fence: 64, crate: 56, pot: 46, pitchfork: 34, pumpkin: 44, oven: 70, knife: 130,
};

export class Game {
  constructor(canvas, audio, input) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.input = input;
    this.state = 'title'; // title | play | caught | escaped | paused
    this.time = 0;
    this.frozen = false; // shot mode: render a staged scene, no ticking
    this.shake = 0;
    this.banner = null;
    this.bannerTimer = 0;
    this.score = 0;
    this.corn = 0;
    this.lives = TURKEY.lives;
    this.stageIndex = 0;
    this.stageDistance = 0;
    this.checkpoint = 0;
    this.pumpkins = [];
    this.resetRun(7);
  }

  get stage() {
    return STAGES[this.stageIndex];
  }

  resetRun(seed) {
    this.seed = seed;
    this.score = 0;
    this.corn = 0;
    this.lives = TURKEY.lives;
    this.stageIndex = 0;
    this.turkey = new Turkey();
    this.loadStage(0);
    this.state = 'title';
  }

  loadStage(index) {
    this.stageIndex = index;
    const rng = mulberry32(this.seed * 1000 + index * 77 + 13);
    this.world = new World(this.stage, rng);
    this.farmer = new Farmer(this.stage, -320);
    this.stageDistance = 0;
    this.checkpoint = 0;
    this.pumpkins = [];
    this.turkey.worldX = 0;
    this.turkey.y = 0;
    this.turkey.vy = 0;
    this.turkey.onGround = true;
    this.turkey.hidden = false;
  }

  showBanner(text, sub, seconds = 1.8) {
    this.banner = { text, sub };
    this.bannerTimer = seconds;
  }

  speed() {
    const stage = this.stage;
    const m = this.stageDistance;
    return Math.min(
      RUN.baseSpeed + RUN.speedPer100m * (m / 100),
      RUN.baseSpeed * 1.6,
    );
  }

  start() {
    this.audio.ensure();
    this.audio.startMusic();
    this.state = 'play';
    this.showBanner(this.stage.name, this.stage.subtitle, 2.2);
  }

  restart() {
    this.resetRun(this.seed + 1);
    this.start();
  }

  update(dt) {
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake -= dt;

    if (this.state === 'title') {
      if (this.input.wasPressed(KEYS.start) || this.input.mouse.clicked) this.start();
      this.turkey.runPhase += dt * 6;
      return;
    }
    if (this.state === 'caught' || this.state === 'escaped') {
      if (this.input.wasPressed(KEYS.restart) || this.input.mouse.clicked) this.restart();
      return;
    }
    if (this.state === 'paused') {
      if (this.input.wasPressed(KEYS.pause)) this.state = 'play';
      return;
    }

    // --- play ---
    if (this.input.wasPressed(KEYS.pause)) {
      this.state = 'paused';
      return;
    }
    if (this.input.wasPressed(KEYS.mute)) {
      this.audio.toggleMute();
    }

    const t = this.turkey;
    const speed = this.speed();
    const ctrl = {
      jumpPressed: this.input.wasPressed(KEYS.jump),
      slideHeld: this.input.isHeld(KEYS.slide),
      sprint: this.input.isHeld(KEYS.sprint),
    };

    // Hide: only inside a hay bale or a bush, only on the ground.
    const nearHide = this.world.hides.some(
      (h) => Math.abs(h.x - t.worldX) < h.r + 40,
    );
    if (this.input.wasPressed(KEYS.hide) && nearHide && t.onGround) {
      t.hide();
      this.audio.gobble();
    }
    if (t.hidden && (ctrl.jumpPressed || ctrl.sprint)) t.unhide();

    if (!t.hidden) {
      t.update(dt, ctrl, speed);
    } else {
      t.runPhase += dt * 2;
    }

    this.stageDistance = t.worldX / RUN.pxPerMeter;
    if (this.stageDistance >= this.stage.distanceMeters / 2 && this.checkpoint === 0) {
      this.checkpoint = t.worldX;
      this.showBanner('Checkpoint', 'Halfway — the farmer is getting closer', 1.6);
    }

    // Farmer.
    const event = this.farmer.update(dt, {
      x: t.worldX,
      y: t.y,
      hidden: t.hidden,
      sliding: t.sliding,
    }, t.worldX);
    if (event === 'spotted') {
      this.audio.alarm();
      this.showBanner('SPOTTED!', 'Run! The farmer is coming!', 1.4);
    }

    // Caught by the farmer — unless the turkey is jumping clean over him.
    if (!t.invulnerable && Math.abs(this.farmer.x - t.worldX) < 46 && t.y < 50) {
      this.loseLife('caught');
      return;
    }

    // Rolling pumpkins chase the turkey down the slope; drop the ones
    // that have rolled far behind so they can never camp the spawn.
    for (const p of this.pumpkins) {
      p.x -= 70 * dt;
      p.roll += dt * 6;
    }
    this.pumpkins = this.pumpkins.filter((p) => p.x > t.worldX - 400);
    for (const o of this.world.obstacles) {
      if (o.kind === 'pumpkin' && !o.rolled && o.x - t.worldX < 420 && o.x - t.worldX > 0) {
        o.rolled = true;
        this.pumpkins.push({ x: o.x, y: 0, roll: 0 });
      }
    }

    this.collideObstacles(dt);
    this.collectPickups();
    this.checkGate();
  }

  collideObstacles(dt) {
    const t = this.turkey;
    if (t.invulnerable) return;
    const tx0 = t.worldX - 20;
    const tx1 = t.worldX + 44;
    const top = t.y + t.height;

    for (const o of this.world.obstacles) {
      if (o.x + o.w < tx0 || o.x > tx1) continue;
      if (o.kind === 'hay') continue; // a hiding spot, never a hazard
      if (o.kind === 'mud') {
        if (t.onGround) t.mudTimer = 0.5;
        continue;
      }
      if (o.kind === 'oven') {
        const cycle = (this.time + o.phase) % 2.4;
        const flameHigh = cycle < 1.2;
        if (flameHigh && t.y < OBSTACLE_HEIGHT.oven) {
          this.loseLife('burned');
          return;
        }
        continue;
      }
      if (o.kind === 'knife') {
        const angle = Math.sin(this.time * 1.8 + o.phase) * 0.7;
        if (Math.abs(angle) > 0.45 && t.y < OBSTACLE_HEIGHT.knife) {
          this.loseLife('sliced');
          return;
        }
        continue;
      }
      // Jumpable hazards: clear them by being above their height.
      const h = OBSTACLE_HEIGHT[o.kind] ?? 60;
      if (t.y < h && top > 0) {
        this.loseLife('tripped');
        return;
      }
    }

    // Rolling pumpkins.
    for (const p of this.pumpkins) {
      if (Math.abs(p.x - t.worldX) < 44 && t.y < 44) {
        this.loseLife('squashed');
        return;
      }
    }
  }

  collectPickups() {
    const t = this.turkey;
    const tx0 = t.worldX - 26;
    const tx1 = t.worldX + 50;
    const top = t.y + t.height;
    for (const p of this.world.pickups) {
      if (p.taken) continue;
      if (p.x < tx0 || p.x > tx1) continue;
      const py = -p.y; // pickup height above ground
      if (py > top + 10 || py < t.y - 30) continue;
      p.taken = true;
      if (p.kind === 'corn') {
        this.corn += 1;
        this.score += SCORE.corn;
        this.audio.pickup();
      } else {
        this.score += SCORE.feather;
        t.stamina = TURKEY.staminaMax;
        this.audio.feather();
        this.showBanner('Golden feather!', '+50 and a full sprint', 1.2);
      }
    }
  }

  checkGate() {
    const t = this.turkey;
    if (t.worldX < this.world.gateX) return;
    this.score += SCORE.stageClear + this.lives * SCORE.lifeBonus;
    if (this.stageIndex >= STAGES.length - 1) {
      this.state = 'escaped';
      this.audio.stopMusic();
      this.audio.fanfare();
      return;
    }
    this.showBanner(`${this.stage.name} cleared!`, `+${SCORE.stageClear} — on to the next leg`, 2);
    this.loadStage(this.stageIndex + 1);
  }

  loseLife(how) {
    const t = this.turkey;
    this.lives -= 1;
    this.audio.hit();
    this.shake = 0.45;
    if (this.lives <= 0) {
      this.state = 'caught';
      this.audio.stopMusic();
      this.showBanner('CAUGHT!', how === 'burned' ? 'The oven got you.' : how === 'sliced' ? 'The carving knife got you.' : 'The farmer got you.', 999);
      return;
    }
    this.showBanner('Ouch!', how === 'burned' ? 'The oven singed your feathers!' : how === 'sliced' ? 'The knife nicked you!' : how === 'squashed' ? 'Squashed by a pumpkin!' : 'Tripped!', 1.4);
    t.worldX = this.checkpoint;
    t.y = 0;
    t.vy = 0;
    t.hurt();
    // A fresh attempt: the rollers are gone and their obstacles may roll again.
    this.pumpkins = [];
    for (const o of this.world.obstacles) o.rolled = false;
    this.farmer.reset(this.checkpoint - 320);
  }

  // ---- rendering ----
  screenX(worldX) {
    return worldX - this.turkey.worldX + TURKEY.screenX;
  }

  render() {
    const ctx = this.ctx;
    const { width, height, groundY } = VIEW;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake * 30, (Math.random() - 0.5) * this.shake * 20);
    }
    const scroll = this.turkey.worldX;
    drawBackground(ctx, this.stage, scroll, this.time);

    if (this.state !== 'title') {
      this.renderWorld(ctx);
      this.renderFarmer(ctx);
      this.renderTurkey(ctx);
      if (this.state === 'play' || this.state === 'paused') this.renderHud(ctx);
    } else {
      this.renderTitle(ctx);
    }

    if (this.state === 'paused') this.renderCenter(ctx, 'PAUSED', 'Press P to keep running');
    if (this.state === 'caught') this.renderEnd(ctx, false);
    if (this.state === 'escaped') this.renderEnd(ctx, true);

    if (this.banner && this.bannerTimer > 0 && this.state === 'play') {
      const alpha = Math.min(1, this.bannerTimer);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(20, 12, 6, 0.72)';
      ctx.fillRect(width / 2 - 320, 108, 640, 84);
      ctx.fillStyle = '#ffd23d';
      ctx.font = 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.banner.text, width / 2, 146);
      ctx.fillStyle = '#fff3d6';
      ctx.font = '22px sans-serif';
      ctx.fillText(this.banner.sub, width / 2, 178);
      ctx.restore();
    }
    ctx.restore();
  }

  renderWorld(ctx) {
    const { groundY } = VIEW;
    const t = this.turkey;
    const { obstacles, pickups, hides } = this.world.at(
      t.worldX, TURKEY.screenX, VIEW.width,
    );
    for (const h of hides) {
      const sx = this.screenX(h.x);
      drawBush(ctx, sx, groundY, h.r);
    }
    for (const o of obstacles) {
      const sx = this.screenX(o.x);
      if (o.kind === 'fence') drawFence(ctx, sx, groundY, o.w);
      else if (o.kind === 'hay') drawHay(ctx, sx, groundY, 52);
      else if (o.kind === 'mud') drawMud(ctx, sx, groundY, o.w);
      else if (o.kind === 'crate') drawCrate(ctx, sx, groundY, 56);
      else if (o.kind === 'pumpkin' && !o.rolled) drawPumpkin(ctx, sx, groundY, 26, 0);
      else if (o.kind === 'pitchfork') drawFence(ctx, sx, groundY, 40);
      else if (o.kind === 'pot') drawCrate(ctx, sx, groundY, 46);
      else if (o.kind === 'oven') {
        const cycle = (this.time + o.phase) % 2.4;
        drawOven(ctx, sx, groundY, cycle < 1.2 ? 66 : 18, this.time + o.phase);
      } else if (o.kind === 'knife') {
        drawSwingKnife(ctx, sx + 35, groundY - 260, Math.sin(this.time * 1.8 + o.phase) * 0.7);
      }
    }
    for (const p of this.pumpkins) {
      drawPumpkin(ctx, this.screenX(p.x), groundY, 26, p.roll);
    }
    for (const p of pickups) {
      if (p.taken) continue;
      const sx = this.screenX(p.x);
      const bob = Math.sin(this.time * 3 + p.x) * 5;
      if (p.kind === 'corn') drawCorn(ctx, sx, groundY + p.y, bob);
      else drawFeather(ctx, sx, groundY + p.y, bob);
    }
    // The gate at the end of the leg.
    const gateSx = this.screenX(this.world.gateX);
    if (gateSx > -140 && gateSx < VIEW.width + 140) {
      drawGate(ctx, gateSx, groundY, this.stageIndex >= STAGES.length - 1 ? 'WOODS' : 'NEXT');
    }
  }

  renderTurkey(ctx) {
    const { groundY } = VIEW;
    const t = this.turkey;
    const pose = t.hidden ? 'hide' : t.sliding ? 'slide' : !t.onGround ? 'jump' : 'run';
    drawTurkey(ctx, TURKEY.screenX, groundY - t.y, pose, t.runPhase, {
      invulnerable: t.invulnerable,
      time: this.time,
    });
    if (t.hidden) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN — hold still…', TURKEY.screenX, groundY - 150);
    }
  }

  renderFarmer(ctx) {
    const { groundY } = VIEW;
    const f = this.farmer;
    const sx = this.screenX(f.x);
    if (sx < -160 || sx > VIEW.width + 160) return;
    drawFarmer(ctx, sx, groundY, f.runPhase, f.alert, f.dir < 0);
  }

  renderHud(ctx) {
    const { width } = VIEW;
    ctx.fillStyle = 'rgba(20, 12, 6, 0.66)';
    ctx.fillRect(0, 0, width, 56);
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${this.score}`, 20, 37);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '22px sans-serif';
    ctx.fillText(`🌽 ${this.corn}`, 220, 36);
    // Lives as hearts.
    ctx.font = '26px sans-serif';
    ctx.fillText('♥'.repeat(this.lives) + '♡'.repeat(Math.max(0, TURKEY.lives - this.lives)), 330, 37);
    // Stamina bar.
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(520, 18, 180, 18);
    ctx.fillStyle = this.turkey.sprinting ? '#ff9a1a' : '#7fae4c';
    ctx.fillRect(520, 18, 180 * (this.turkey.stamina / TURKEY.staminaMax), 18);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '18px sans-serif';
    ctx.fillText('SPRINT', 520, 52);
    // Stage + progress.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`${this.stage.name} — ${Math.floor(this.stageDistance)} / ${this.stage.distanceMeters} m`, width - 20, 30);
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(width - 320, 40, 300, 8);
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(width - 320, 40, 300 * Math.min(1, this.stageDistance / this.stage.distanceMeters), 8);
    if (this.audio.muted) {
      ctx.fillStyle = '#fff3d6';
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🔇 M to unmute', 730, 36);
    }
  }

  renderTitle(ctx) {
    const { width, height, groundY } = VIEW;
    // A calm farmyard behind the title, turkey front and centre.
    drawTurkey(ctx, width / 2 - 260, groundY, 'run', this.time * 6, { time: this.time });
    drawFarmer(ctx, width / 2 + 300, groundY, this.time * 6, null, true);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 92px sans-serif';
    ctx.fillText('GOBBLE RUN', width / 2, 210);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('The Great Thanksgiving Escape', width / 2, 262);
    ctx.font = '22px sans-serif';
    ctx.fillText('Outrun the farmer. Dodge the oven. Reach the woods.', width / 2, 310);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    const pulse = 0.65 + Math.sin(this.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillText('▶  Press ENTER to run', width / 2, 400);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '20px sans-serif';
    ctx.fillText('Space jump  ·  S slide  ·  Shift sprint  ·  H hide in hay  ·  M mute  ·  P pause', width / 2, 470);
    ctx.fillText('Farmyard → Barn → Kitchen — three legs, one hungry farmer.', width / 2, 505);
  }

  renderCenter(ctx, title, sub) {
    const { width, height } = VIEW;
    ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(title, width / 2, height / 2 - 10);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '24px sans-serif';
    ctx.fillText(sub, width / 2, height / 2 + 36);
  }

  renderEnd(ctx, escaped) {
    const { width, height, groundY } = VIEW;
    ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? '#8ae06a' : '#ff6a4d';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', width / 2, 250);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '28px sans-serif';
    ctx.fillText(
      escaped
        ? 'The turkey made it to the woods — Thanksgiving is saved!'
        : 'The farmer got you. The oven was already warm…',
      width / 2, 305,
    );
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(`SCORE ${this.score}   ·   🌽 ${this.corn} corn   ·   ${this.stageIndex + 1}/3 legs`, width / 2, 375);
    const pulse = 0.65 + Math.sin(this.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Press R to run again', width / 2, 450);
    ctx.globalAlpha = 1;
  }
}
