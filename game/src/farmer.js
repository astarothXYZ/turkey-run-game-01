// The farmer: patrol, suspicion, chase and search. He walks his beat
// until the turkey crosses his vision cone — then the "!" goes up and he
// runs. Break line of sight (hide in hay, or just outrun him) and he
// searches the last place he saw you, then goes back to his beat.
export class Farmer {
  constructor(stage, startX) {
    this.stage = stage;
    this.x = startX; // world x
    this.y = 0; // ground offset, always 0 (he stays on the ground)
    this.state = 'patrol'; // patrol | suspicious | chase | search
    this.dir = 1;
    this.speed = stage.farmerSpeed;
    this.vision = stage.farmerVision;
    this.wanderT = 0;
    this.alertTimer = 0;
    this.searchTimer = 0;
    this.lastSeenX = startX;
    this.runPhase = 0;
    this.suspicion = 0; // 0..1, fills while the turkey is in view
  }

  reset(x) {
    this.x = x;
    this.state = 'patrol';
    this.dir = 1;
    this.suspicion = 0;
    this.alertTimer = 0;
    this.searchTimer = 0;
  }

  // turkey: {x (world), y (height above ground), hidden, sliding}
  // Returns 'spotted' on the frame the chase begins, else null.
  update(dt, turkey, turkeyWorldX) {
    const dx = turkeyWorldX - this.x;
    const dist = Math.abs(dx);
    const sees = !turkey.hidden && dist < this.vision
      && Math.sign(dx) === this.dir;
    let event = null;

    if (this.state === 'patrol') {
      // He trails the run ~320 px behind, wandering around that spot.
      // Drift too close and his vision cone fills with suspicion.
      this.wanderT += dt;
      const target = turkeyWorldX - 320 + Math.sin(this.wanderT * 0.7) * 120;
      const d = target - this.x;
      if (Math.abs(d) > 8) {
        this.dir = d >= 0 ? 1 : -1;
        this.x += this.dir * this.speed * 0.6 * dt;
      } else {
        this.dir = 1;
      }
      if (sees) {
        this.suspicion += dt * 1.8;
        if (this.suspicion >= 1) {
          this.state = 'chase';
          this.alertTimer = 0.7;
          event = 'spotted';
        }
      } else {
        this.suspicion = Math.max(0, this.suspicion - dt * 2);
      }
    } else if (this.state === 'chase') {
      this.dir = dx >= 0 ? 1 : -1;
      this.x += this.dir * this.speed * dt;
      this.lastSeenX = turkeyWorldX;
      if (dist > this.vision * 1.9 || turkey.hidden) {
        this.state = 'search';
        this.searchTimer = 3;
      }
    } else if (this.state === 'search') {
      this.searchTimer -= dt;
      const toLast = this.lastSeenX - this.x;
      if (Math.abs(toLast) > 12) {
        this.dir = toLast >= 0 ? 1 : -1;
        this.x += this.dir * this.speed * 0.5 * dt;
      } else {
        this.dir = -this.dir;
        this.x += this.dir * this.speed * 0.3 * dt;
      }
      if (sees) {
        this.state = 'chase';
        this.alertTimer = 0.7;
        event = 'spotted';
      } else if (this.searchTimer <= 0) {
        this.state = 'patrol';
        this.suspicion = 0;
      }
    }

    if (this.alertTimer > 0) this.alertTimer -= dt;
    this.runPhase += dt * (this.state === 'chase' ? 14 : 8);
    return event;
  }

  get alert() {
    if (this.state === 'chase' && this.alertTimer > 0) return '!';
    if (this.state === 'search') return '?';
    if (this.state === 'patrol' && this.suspicion > 0.25) return '!';
    return null;
  }
}
