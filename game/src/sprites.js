// Every picture in the game is drawn here in code — no image files, no
// network. Turkey, farmer, farm, barn and kitchen are all canvas vector
// art in one autumn palette.
import { VIEW } from './config.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBackground(ctx, stage, scroll, time) {
  const { width, height, groundY } = VIEW;
  const grad = ctx.createLinearGradient(0, 0, 0, groundY);
  grad.addColorStop(0, stage.sky[0]);
  grad.addColorStop(0.6, stage.sky[1]);
  grad.addColorStop(1, stage.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, groundY);

  // Sun low on the horizon, drifting slowly.
  ctx.fillStyle = '#fff3c4';
  circle(ctx, 1080 - (scroll * 0.01) % 200, 120, 46);
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  circle(ctx, 1080 - (scroll * 0.01) % 200, 120, 70);

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * 12 - scroll * 0.05) % 1500 + 1500) % 1500 - 110;
    ellipse(ctx, cx, 90 + i * 34, 62, 20);
    ellipse(ctx, cx + 44, 100 + i * 34, 46, 16);
  }

  if (stage.key === 'kitchen') {
    // Kitchen wall, window with evening light, hanging pots.
    ctx.fillStyle = '#5a2d1c';
    ctx.fillRect(0, 0, width, groundY);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(150, 90, 210, 170);
    ctx.fillStyle = '#3a1c10';
    ctx.fillRect(165, 105, 180, 140);
    ctx.fillStyle = '#ffb35c';
    circle(ctx, 250, 165, 42);
    ctx.strokeStyle = '#2e150b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(255, 105);
    ctx.lineTo(255, 245);
    ctx.moveTo(165, 175);
    ctx.lineTo(345, 175);
    ctx.stroke();
    ctx.fillStyle = '#2e150b';
    for (let i = 0; i < 3; i += 1) {
      const px = 520 + i * 190 - ((scroll * 0.1) % 190);
      ctx.fillRect(px, 60, 10, 60);
      ellipse(ctx, px + 5, 150, 42, 26);
    }
  } else {
    // Distant tree line and the old red barn, parallaxed.
    const off = scroll * 0.15;
    ctx.fillStyle = stage.key === 'barn' ? '#5f3a1a' : '#4d6b2f';
    for (let i = 0; i < 10; i += 1) {
      const tx = ((i * 173 - off) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.moveTo(tx, groundY);
      ctx.lineTo(tx + 34, groundY - 110 - (i % 3) * 22);
      ctx.lineTo(tx + 68, groundY);
      ctx.closePath();
      ctx.fill();
    }
    const barnX = 900 - ((scroll * 0.08) % 1600);
    ctx.fillStyle = '#a33327';
    ctx.fillRect(barnX, groundY - 150, 180, 150);
    ctx.fillStyle = '#7c241b';
    ctx.beginPath();
    ctx.moveTo(barnX - 12, groundY - 150);
    ctx.lineTo(barnX + 90, groundY - 205);
    ctx.lineTo(barnX + 192, groundY - 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    ctx.fillRect(barnX + 70, groundY - 90, 40, 90);
  }

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, groundY, width, 14);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let i = 0; i < 26; i += 1) {
    const gx = ((i * 97 - scroll) % 1400 + 1400) % 1400 - 60;
    ctx.fillRect(gx, groundY + 30 + (i % 4) * 20, 46, 5);
  }
}

// The turkey. pose: 'run' | 'jump' | 'slide' | 'hide'. runPhase drives legs.
export function drawTurkey(ctx, x, y, pose, runPhase, opts = {}) {
  const blink = opts.blink ? 0.2 : 1;
  ctx.save();
  ctx.translate(x, y);
  if (opts.invulnerable && Math.floor(opts.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  if (pose === 'slide') {
    ctx.rotate(-0.12);
    ctx.scale(1.25, 0.62);
  } else if (pose === 'hide') {
    ctx.scale(0.85, 0.62);
  }

  // Tail fan.
  ctx.fillStyle = '#7a4a21';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.42 - 0.15);
    ellipse(ctx, -26, -26, 9, 26);
    ctx.restore();
  }
  ctx.fillStyle = '#b5762e';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.42 - 0.15);
    ellipse(ctx, -26, -22, 5, 18);
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, 0, -18, 30, 26);
  ctx.fillStyle = '#a06a33';
  ellipse(ctx, 6, -14, 22, 18);

  // Wing.
  ctx.fillStyle = '#6e4520';
  ctx.save();
  ctx.translate(-4, -20);
  ctx.rotate(pose === 'jump' ? -0.9 : Math.sin(runPhase * 2) * 0.25);
  ellipse(ctx, -6, 0, 16, 10);
  ctx.restore();

  // Legs.
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const step = pose === 'run' ? Math.sin(runPhase) * 12 : 0;
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.lineTo(-8 + step, 26);
  ctx.moveTo(8, 4);
  ctx.lineTo(8 - step, 26);
  ctx.stroke();

  // Head, beak, wattle, eye.
  ctx.fillStyle = '#7a4a21';
  circle(ctx, 26, -46, 15);
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.moveTo(38, -50);
  ctx.lineTo(54, -44);
  ctx.lineTo(38, -40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d23b2e';
  ellipse(ctx, 34, -34, 5, 9);
  ctx.fillStyle = '#1c1c1c';
  if (blink > 0.5) circle(ctx, 30, -50, 3);
  else {
    ctx.strokeStyle = '#1c1c1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, -50);
    ctx.lineTo(34, -50);
    ctx.stroke();
  }
  ctx.restore();
}

// The farmer, with a straw hat and a pitchfork. alert: null | '!' | '?'.
export function drawFarmer(ctx, x, y, runPhase, alert, facingLeft) {
  ctx.save();
  ctx.translate(x, y);
  if (facingLeft) ctx.scale(-1, 1);

  // Legs.
  ctx.strokeStyle = '#2e4a6b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const step = Math.sin(runPhase) * 14;
  ctx.beginPath();
  ctx.moveTo(-6, -52);
  ctx.lineTo(-6 + step, 0);
  ctx.moveTo(8, -52);
  ctx.lineTo(8 - step, 0);
  ctx.stroke();

  // Overalls and shirt.
  ctx.fillStyle = '#c94f3d';
  ctx.fillRect(-18, -104, 38, 54);
  ctx.fillStyle = '#2e4a6b';
  ctx.fillRect(-18, -78, 38, 28);
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(-14, -104, 8, 26);
  ctx.fillRect(8, -104, 8, 26);

  // Head and straw hat.
  ctx.fillStyle = '#e8b98a';
  circle(ctx, 2, -118, 16);
  ctx.fillStyle = '#d8b25e';
  ellipse(ctx, 2, -130, 30, 8);
  ctx.fillStyle = '#b98f3e';
  ellipse(ctx, 2, -136, 18, 9);
  ctx.fillStyle = '#1c1c1c';
  circle(ctx, 8, -120, 2.5);
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, -106);
  ctx.quadraticCurveTo(2, -98, 12, -106);
  ctx.stroke();

  // Pitchfork.
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(20, -96);
  ctx.lineTo(34, -150);
  ctx.stroke();
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(34 + i * 7, -150);
    ctx.lineTo(34 + i * 9, -168);
    ctx.stroke();
  }
  ctx.restore();

  if (alert) {
    ctx.save();
    ctx.translate(x, y - 185 + Math.sin(Date.now() / 240) * 4);
    ctx.fillStyle = '#fff';
    circle(ctx, 0, 0, 20);
    ctx.fillStyle = alert === '!' ? '#d23b2e' : '#2e6b34';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(alert, 0, 1);
    ctx.restore();
  }
}

export function drawFence(ctx, x, y, w) {
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x, y - 64, 10, 64);
  ctx.fillRect(x + w - 10, y - 64, 10, 64);
  ctx.fillRect(x - 6, y - 56, w + 12, 9);
  ctx.fillRect(x - 6, y - 32, w + 12, 9);
}

export function drawHay(ctx, x, y, r) {
  ctx.fillStyle = '#d8b25e';
  circle(ctx, x, y - r * 0.55, r);
  ctx.strokeStyle = '#b98f3e';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i += 1) {
    const a = -Math.PI * (0.15 + i * 0.12);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.4, y - r * 0.55 + Math.sin(a) * r * 0.4);
    ctx.lineTo(x + Math.cos(a) * r * 0.95, y - r * 0.55 + Math.sin(a) * r * 0.95);
    ctx.stroke();
  }
}

export function drawBush(ctx, x, y, r) {
  ctx.fillStyle = '#3f7031';
  circle(ctx, x - r * 0.4, y - r * 0.4, r * 0.62);
  circle(ctx, x + r * 0.4, y - r * 0.4, r * 0.62);
  circle(ctx, x, y - r * 0.75, r * 0.7);
  ctx.fillStyle = '#d23b2e';
  circle(ctx, x - r * 0.3, y - r * 0.6, 5);
  circle(ctx, x + r * 0.35, y - r * 0.85, 5);
}

export function drawPumpkin(ctx, x, y, r, roll) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(roll);
  ctx.fillStyle = '#e8762a';
  ellipse(ctx, 0, -r * 0.8, r, r * 0.85);
  ctx.strokeStyle = '#c25a16';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r * 0.45, -r * 1.55);
  ctx.quadraticCurveTo(-r * 0.5, -r * 0.8, -r * 0.45, -r * 0.05);
  ctx.moveTo(r * 0.45, -r * 1.55);
  ctx.quadraticCurveTo(r * 0.5, -r * 0.8, r * 0.45, -r * 0.05);
  ctx.stroke();
  ctx.fillStyle = '#3f7031';
  ctx.fillRect(-4, -r * 1.85, 8, 16);
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 1.05);
  ctx.lineTo(-r * 0.2, -r * 0.85);
  ctx.lineTo(-r * 0.5, -r * 0.65);
  ctx.closePath();
  ctx.moveTo(r * 0.5, -r * 1.05);
  ctx.lineTo(r * 0.2, -r * 0.85);
  ctx.lineTo(r * 0.5, -r * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawMud(ctx, x, y, w) {
  ctx.fillStyle = '#5a3a1c';
  ellipse(ctx, x + w / 2, y - 4, w / 2, 10);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ellipse(ctx, x + w * 0.35, y - 6, w * 0.16, 3);
}

export function drawCrate(ctx, x, y, s) {
  ctx.fillStyle = '#a97a3f';
  ctx.fillRect(x, y - s, s, s);
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y - s, s, s);
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s, y);
  ctx.moveTo(x + s, y - s);
  ctx.lineTo(x, y);
  ctx.stroke();
}

export function drawOven(ctx, x, y, flameH, time) {
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(x, y - 150, 120, 150);
  ctx.fillStyle = '#222';
  ctx.fillRect(x + 14, y - 110, 92, 70);
  const flick = Math.sin(time * 14) * 8;
  const grad = ctx.createLinearGradient(0, y - 40, 0, y - 110);
  grad.addColorStop(0, '#ff7a1a');
  grad.addColorStop(1, '#ffd23d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x + 20, y - 40);
  ctx.quadraticCurveTo(x + 60, y - 40 - flameH - flick, x + 100, y - 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9c9c9';
  ctx.fillRect(x + 14, y - 140, 92, 10);
  circle(ctx, x + 60, y - 156, 6);
}

export function drawSwingKnife(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 92);
  ctx.stroke();
  ctx.fillStyle = '#d9d9d9';
  ctx.beginPath();
  ctx.moveTo(-14, 92);
  ctx.lineTo(14, 92);
  ctx.lineTo(0, 168);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a1c';
  ctx.fillRect(-16, 84, 32, 12);
  ctx.restore();
  ctx.fillStyle = '#5a3a1c';
  circle(ctx, x, y, 8);
}

export function drawCorn(ctx, x, y, bob) {
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#ffd23d';
  ellipse(ctx, 0, 0, 11, 17);
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 6, -14);
    ctx.lineTo(i * 6, 14);
    ctx.stroke();
  }
  ctx.fillStyle = '#3f7031';
  ctx.beginPath();
  ctx.moveTo(-8, 12);
  ctx.lineTo(-16, 26);
  ctx.lineTo(-2, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawFeather(ctx, x, y, bob) {
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(-0.4);
  ctx.fillStyle = '#ffd23d';
  ellipse(ctx, 0, 0, 10, 22);
  ctx.fillStyle = '#d23b2e';
  ellipse(ctx, 0, -8, 6, 12);
  ctx.strokeStyle = '#b98f3e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(0, 22);
  ctx.stroke();
  ctx.restore();
}

export function drawGate(ctx, x, y, label) {
  ctx.fillStyle = '#5a3a1c';
  ctx.fillRect(x - 8, y - 190, 16, 190);
  ctx.fillRect(x + 92, y - 190, 16, 190);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x - 8, y - 196, 116, 14);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 50, y - 206);
  ctx.fillStyle = 'rgba(255, 243, 196, 0.85)';
  ctx.fillRect(x + 8, y - 182, 84, 182);
  ctx.fillStyle = '#3f7031';
  ctx.beginPath();
  ctx.moveTo(x + 50, y - 182);
  ctx.lineTo(x + 20, y - 60);
  ctx.lineTo(x + 80, y - 60);
  ctx.closePath();
  ctx.fill();
}
