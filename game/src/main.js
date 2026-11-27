// Gobble Run boot: canvas, input, audio, game loop. A ?shot= query
// stages one frozen frame for screenshots instead of playing.
import { VIEW } from './config.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { Game } from './game.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const audio = new AudioEngine();
const input = new Input(canvas);
input.onFirstGesture = () => audio.ensure();

const game = new Game(canvas, audio, input);
window.__game = game; // for automated play-testing and debugging
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 7);

if (shot) {
  stageShot(game, shot, seed);
}

if (params.get('debug')) {
  const t = game.turkey;
  document.title = JSON.stringify({
    state: game.state, frozen: game.frozen, worldX: Math.round(t.worldX),
    y: Math.round(t.y), stageDistance: Math.round(game.stageDistance),
    farmerX: Math.round(game.farmer.x), farmerState: game.farmer.state,
    score: game.score, lives: game.lives,
  });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) {
    game.update(dt);
  }
  game.render();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
