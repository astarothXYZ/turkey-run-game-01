// The turkey: run, jump, slide, sprint and hide. Physics live here;
// the game decides what the turkey may do, this file decides how it moves.
import { TURKEY } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.worldX = 0; // distance travelled, px
    this.y = 0; // height above ground, px (0 = on the ground)
    this.vy = 0;
    this.onGround = true;
    this.sliding = false;
    this.slideTimer = 0;
    this.hidden = false;
    this.stamina = TURKEY.staminaMax;
    this.sprinting = false;
    this.invulnerableTimer = 0;
    this.runPhase = 0;
    this.mudTimer = 0;
  }

  get height() {
    return this.sliding ? TURKEY.slideHeight : TURKEY.height;
  }

  get width() {
    return TURKEY.width;
  }

  update(dt, input, speed) {
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.mudTimer > 0) this.mudTimer -= dt;

    this.sprinting = input.sprint && this.stamina > 1 && this.onGround;
    if (this.sprinting) {
      this.stamina = Math.max(0, this.stamina - TURKEY.staminaDrain * dt);
    } else {
      this.stamina = Math.min(TURKEY.staminaMax, this.stamina + TURKEY.staminaRegen * dt);
    }

    if (input.jumpPressed && this.onGround && !this.sliding) {
      this.vy = TURKEY.jumpVelocity;
      this.onGround = false;
      this.hidden = false;
    }
    if (input.slideHeld && this.onGround) {
      if (!this.sliding) this.slideTimer = 0.55;
      this.sliding = true;
      this.hidden = false;
    }
    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.sliding = false;
    } else {
      this.sliding = false;
    }

    if (!this.onGround) {
      this.vy = Math.max(-TURKEY.maxFall, this.vy - TURKEY.gravity * dt);
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.onGround = true;
      }
    }

    const mult = (this.sprinting ? TURKEY.sprintMultiplier : 1)
      * (this.mudTimer > 0 ? 0.55 : 1);
    this.worldX += speed * mult * dt;
    this.runPhase += dt * (this.sprinting ? 16 : 11) * (this.onGround ? 1 : 0.3);
  }

  hide() {
    if (this.onGround && !this.sliding) this.hidden = true;
  }

  unhide() {
    this.hidden = false;
  }

  hurt() {
    this.invulnerableTimer = TURKEY.invulnerableSeconds;
    this.hidden = false;
  }

  get invulnerable() {
    return this.invulnerableTimer > 0;
  }
}
