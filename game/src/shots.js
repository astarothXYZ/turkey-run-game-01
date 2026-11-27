// Deterministic screenshot staging: ?shot=start|play|kitchen|end with a
// seed arranges one frozen frame of the game, the way shots.json asks.
// The frame never ticks, so the screenshot is the same every run.
import { RUN } from './config.js';

export function stageShot(game, shot, seed) {
  game.resetRun(seed);
  game.time = 1.23; // fixed clock: every flame, bob and cloud sits still
  game.frozen = true;

  if (shot === 'start') {
    game.state = 'title';
    return;
  }

  if (shot === 'play') {
    game.state = 'play';
    game.start();
    game.state = 'play';
    game.banner = null;
    game.bannerTimer = 0;
    // Put the turkey mid-jump over the first fence, farmer on his heels.
    const fence = game.world.obstacles.find((o) => o.kind === 'fence');
    const fx = fence ? fence.x : 1400;
    game.turkey.worldX = fx - 200;
    game.turkey.y = 95;
    game.turkey.vy = -220;
    game.turkey.onGround = false;
    game.farmer.x = game.turkey.worldX - 250;
    game.farmer.state = 'chase';
    game.farmer.alertTimer = 9;
    game.farmer.dir = 1;
    game.score = 3420;
    game.corn = 14;
    game.stageDistance = game.turkey.worldX / RUN.pxPerMeter;
    return;
  }

  if (shot === 'kitchen') {
    game.loadStage(2);
    game.state = 'play';
    game.audio.muted = true;
    game.banner = null;
    game.bannerTimer = 0;
    // Slide under the first swinging knife, oven flaring beside it.
    const knife = game.world.obstacles.find((o) => o.kind === 'knife');
    const kx = knife ? knife.x : 1600;
    game.turkey.worldX = kx - 120;
    game.turkey.sliding = true;
    game.turkey.slideTimer = 9;
    game.farmer.x = game.turkey.worldX - 200;
    game.farmer.state = 'chase';
    game.farmer.alertTimer = 9;
    game.farmer.dir = 1;
    game.score = 9180;
    game.corn = 31;
    game.lives = 2;
    game.stageDistance = game.turkey.worldX / RUN.pxPerMeter;
    return;
  }

  if (shot === 'end') {
    game.loadStage(2);
    game.state = 'escaped';
    game.score = 12480;
    game.corn = 37;
    game.stageIndex = 2;
    game.turkey.worldX = game.world.gateX;
    game.stageDistance = game.turkey.worldX / RUN.pxPerMeter;
    return;
  }

  game.state = 'title';
}
