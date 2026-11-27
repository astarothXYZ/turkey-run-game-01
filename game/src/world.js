// Level generation: one seeded pass per stage lays out obstacles,
// hiding spots and pickups along the stage's length, spaced so the run
// stays fair — a jumpable gap after every threat, a breather before the gate.
import { range, pick, chance } from './random.js';
import { RUN } from './config.js';

const OBSTACLES = {
  farmyard: ['fence', 'fence', 'pumpkin', 'mud', 'fence', 'hay'],
  barn: ['crate', 'fence', 'pumpkin', 'crate', 'mud', 'hay', 'pitchfork'],
  kitchen: ['oven', 'knife', 'crate', 'oven', 'knife', 'pot'],
};

export class World {
  constructor(stage, rng) {
    this.stage = stage;
    this.lengthPx = stage.distanceMeters * RUN.pxPerMeter;
    this.obstacles = [];
    this.pickups = [];
    this.hides = [];
    this.generate(rng);
  }

  generate(rng) {
    const [gapMin, gapMax] = this.stage.obstacleGap;
    let x = 700;
    const pool = OBSTACLES[this.stage.key];
    while (x < this.lengthPx - 500) {
      const kind = pick(rng, pool);
      const w = kind === 'mud' ? range(rng, 120, 190) : kind === 'oven' ? 120 : kind === 'fence' ? 56 : 70;
      this.obstacles.push({ kind, x, w, phase: rng() * Math.PI * 2 });
      if (kind === 'hay') this.hides.push({ x: x + 35, r: 52 });
      if (kind === 'fence' || kind === 'crate') {
        // A corn arc over every jumpable obstacle teaches the jump.
        for (let i = 0; i < 3; i += 1) {
          this.pickups.push({
            kind: 'corn',
            x: x - 30 + i * 42,
            y: -150 - Math.sin((i / 2) * Math.PI) * 55,
            taken: false,
          });
        }
      }
      if (chance(rng, 0.45)) {
        // A loose corn trail between threats.
        const cx = x + range(rng, 90, 200);
        for (let i = 0; i < 3; i += 1) {
          this.pickups.push({ kind: 'corn', x: cx + i * 36, y: -70, taken: false });
        }
      }
      if (chance(rng, 0.16)) {
        this.pickups.push({ kind: 'feather', x: x + range(rng, 150, 320), y: -190, taken: false });
      }
      x += range(rng, gapMin, gapMax);
    }
    // Bushes to hide in, evenly spread and never on top of a threat.
    let bx = 900;
    while (bx < this.lengthPx - 400) {
      const clash = this.obstacles.some((o) => Math.abs(o.x - bx) < 190);
      if (!clash) this.hides.push({ x: bx, r: 58 });
      bx += range(rng, 900, 1500);
    }
    // The gate at the end of the leg.
    this.gateX = this.lengthPx - 160;
  }

  // Everything the turkey can touch right now, in screen space.
  at(turkeyWorldX, screenX0, screenX1) {
    const visible = (list) => list.filter((o) => {
      const sx = o.x - turkeyWorldX + screenX0;
      return sx > screenX1 * -1 && sx < screenX1 + 200;
    });
    return {
      obstacles: visible(this.obstacles),
      pickups: visible(this.pickups),
      hides: visible(this.hides),
    };
  }
}
