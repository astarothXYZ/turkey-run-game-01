// Gobble Run — tuning constants. One place for every number the game
// balances on, so a tweak here retunes the whole run.
export const VIEW = { width: 1280, height: 720, groundY: 600 };

export const TURKEY = {
  screenX: 260,
  width: 64,
  height: 72,
  slideHeight: 38,
  jumpVelocity: 1050, // upward; y is height above ground, positive up
  gravity: 2000, // floaty cartoon jump: long airtime to clear fences
  maxFall: 1200,
  sprintMultiplier: 1.45,
  staminaMax: 100,
  staminaDrain: 34, // per second while sprinting
  staminaRegen: 22, // per second while not sprinting
  invulnerableSeconds: 1.6,
  lives: 3,
};

export const RUN = {
  baseSpeed: 260, // px per second at stage start
  speedPer100m: 8, // extra px/s every 100 m inside a stage
  pxPerMeter: 14, // world scroll per meter of distance
  mudMultiplier: 0.55,
};

// One stage per leg of the escape. distanceMeters is the length of the leg;
// obstacle sets, palette and farmer temper change with it.
export const STAGES = [
  {
    key: 'farmyard',
    name: 'The Farmyard',
    subtitle: 'Dawn — out of the pen, past the fences',
    distanceMeters: 600,
    sky: ['#ffd98a', '#ffb35c', '#f78d3f'],
    ground: '#8a5a2b',
    grass: '#7fae4c',
    farmerSpeed: 282,
    farmerVision: 300,
    obstacleGap: [300, 540],
  },
  {
    key: 'barn',
    name: 'The Barn',
    subtitle: 'Midday — crates, pitchforks and dark corners',
    distanceMeters: 800,
    sky: ['#e8a04c', '#c97a2e', '#8f4d1d'],
    ground: '#6e4520',
    grass: '#8a7a3a',
    farmerSpeed: 296,
    farmerVision: 330,
    obstacleGap: [270, 500],
  },
  {
    key: 'kitchen',
    name: 'The Kitchen',
    subtitle: 'Dusk — the oven is lit and the knives are out',
    distanceMeters: 1000,
    sky: ['#5c2e1e', '#7a3d24', '#a3542f'],
    ground: '#4a2418',
    grass: '#6b4a2a',
    farmerSpeed: 312,
    farmerVision: 360,
    obstacleGap: [240, 460],
  },
];

export const SCORE = {
  corn: 10,
  feather: 50,
  meter: 1,
  stageClear: 250,
  lifeBonus: 100,
};

export const KEYS = {
  jump: ['Space', 'ArrowUp', 'KeyW'],
  slide: ['ArrowDown', 'KeyS'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  hide: ['KeyH'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  start: ['Enter'],
  restart: ['KeyR'],
};
