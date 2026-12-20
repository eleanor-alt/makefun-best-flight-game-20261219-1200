// Lit cockpit instruments and HUD tapes: airspeed, altitude, heading,
// throttle, fuel, damage and score. Drawn over the chase view each frame.
import { COURSE, PLANE } from './config.js';
import { nextRing } from './world.js';

const LIT = '#7dffb0';
const LIT_DIM = 'rgba(125,255,176,0.55)';
const AMBER = '#ffc857';
const PANEL = 'rgba(8,18,24,0.72)';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(125,255,176,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function tape(ctx, x, y, w, label, value, unit, frac, warn) {
  panel(ctx, x, y, w, 58);
  ctx.fillStyle = LIT_DIM;
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 10, y + 17);
  ctx.fillStyle = warn ? AMBER : LIT;
  ctx.font = 'bold 24px monospace';
  ctx.fillText(String(value), x + 10, y + 42);
  ctx.font = '11px monospace';
  ctx.fillStyle = LIT_DIM;
  ctx.fillText(unit, x + w - 34, y + 42);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x + 10, y + 48, w - 20, 4);
  ctx.fillStyle = warn ? AMBER : LIT;
  ctx.fillRect(x + 10, y + 48, (w - 20) * Math.max(0, Math.min(1, frac)), 4);
}

function compass(ctx, cx, y, heading) {
  panel(ctx, cx - 130, y, 260, 44);
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let off = -60; off <= 60; off += 15) {
    const deg = ((Math.round(heading / 15) * 15 + off) % 360 + 360) % 360;
    const px = cx + (off - (heading - Math.round(heading / 15) * 15)) * 2.1;
    ctx.fillStyle = names[deg] ? LIT : LIT_DIM;
    ctx.fillText(names[deg] || String(deg), px, y + 20);
    ctx.fillRect(px - 1, y + 26, 2, deg % 45 === 0 ? 10 : 6);
  }
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(cx - 6, y + 44);
  ctx.lineTo(cx + 6, y + 44);
  ctx.lineTo(cx, y + 34);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`HDG ${String(Math.round(heading)).padStart(3, '0')}°`, cx, y + 60);
}

function attitude(ctx, cx, cy, bank, pitch) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-bank);
  ctx.translate(0, pitch * 70);
  ctx.fillStyle = '#3f8fd2';
  ctx.fillRect(-70, -90, 140, 90);
  ctx.fillStyle = '#7a5a33';
  ctx.fillRect(-70, 0, 140, 90);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-70, 0);
  ctx.lineTo(70, 0);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(125,255,176,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy);
  ctx.lineTo(cx - 8, cy);
  ctx.lineTo(cx, cy + 6);
  ctx.lineTo(cx + 8, cy);
  ctx.lineTo(cx + 26, cy);
  ctx.stroke();
  ctx.fillStyle = LIT_DIM;
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', cx, cy + 58);
}

export function drawHud(ctx, W, H, world, screen) {
  const knots = Math.round(world.speed * 1.944);
  const feet = Math.round(world.alt * 3.281);
  tape(ctx, 16, H - 76, 150, 'AIRSPEED', knots, 'kt', world.speed / PLANE.maxSpeed, world.speed < PLANE.minSpeed + 6);
  tape(ctx, W - 166, H - 76, 150, 'ALTITUDE', feet, 'ft', world.alt / PLANE.ceiling, world.alt < 60);
  compass(ctx, W / 2, 14, world.heading);
  attitude(ctx, W / 2, H - 66, world.bank, world.pitch);

  // Throttle, fuel and damage column on the left.
  panel(ctx, 16, 14, 150, 118);
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = LIT_DIM;
  ctx.fillText('THROTTLE', 26, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(26, 40, 130, 10);
  ctx.fillStyle = LIT;
  ctx.fillRect(26, 40, 130 * world.throttle, 10);
  ctx.fillStyle = LIT_DIM;
  ctx.fillText('FUEL', 26, 70);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(26, 76, 130, 10);
  ctx.fillStyle = world.fuel < 25 ? AMBER : LIT;
  ctx.fillRect(26, 76, 130 * (world.fuel / COURSE.fuelSeconds), 10);
  ctx.fillStyle = LIT_DIM;
  ctx.fillText('DAMAGE', 26, 106);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(26, 112, 130, 10);
  ctx.fillStyle = world.damage > 50 ? '#ff6b5e' : AMBER;
  ctx.fillRect(26, 112, 130 * (world.damage / 100), 10);

  // Score and next objective on the right.
  panel(ctx, W - 216, 14, 200, 100);
  ctx.fillStyle = LIT_DIM;
  ctx.fillText('SCORE', W - 206, 34);
  ctx.fillStyle = LIT;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(String(world.score), W - 206, 62);
  ctx.font = '12px monospace';
  ctx.fillStyle = LIT_DIM;
  const ring = nextRing(world);
  if (ring) {
    ctx.fillText(`RING ${ring.index + 1}/${COURSE.ringCount} · ${Math.max(0, Math.round(ring.at - world.distance))} m`, W - 206, 84);
  } else {
    ctx.fillText(`LAND · ${Math.max(0, Math.round(COURSE.runwayAt - world.distance))} m`, W - 206, 84);
  }
  ctx.fillText(`RINGS ${world.ringsPassed}/${COURSE.ringCount}`, W - 206, 96);

  if (world.speed < PLANE.minSpeed && screen === 'play') {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ STALL — nose down, add throttle', W / 2, 92);
  }
  if (world.messageTimer > 0 && screen === 'play') {
    ctx.fillStyle = AMBER;
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, W / 2, 128);
  }
}
