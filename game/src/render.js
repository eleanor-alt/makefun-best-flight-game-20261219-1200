// Chase-view renderer: sky, sea, coral islands, rings, runway and the
// aircraft, drawn with plain canvas paths in one warm late-afternoon style.
import { COURSE } from './config.js';
import { drawHud } from './hud.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

// Fixed island chain the course threads between (x lateral metres, at distance).
const ISLANDS = [
  { x: -260, at: 500, r: 150 }, { x: 300, at: 1200, r: 190 },
  { x: -330, at: 2100, r: 170 }, { x: 240, at: 3000, r: 210 },
  { x: -200, at: 3900, r: 160 }, { x: 350, at: 4700, r: 230 },
  { x: -300, at: 5600, r: 180 }, { x: 210, at: 6400, r: 170 },
  { x: -240, at: 7200, r: 200 }, { x: 0, at: 7900, r: 260 },
];
const CLOUDS = [
  { x: -500, at: 900, alt: 480 }, { x: 420, at: 1800, alt: 520 },
  { x: -350, at: 2900, alt: 450 }, { x: 520, at: 4100, alt: 540 },
  { x: -460, at: 5300, alt: 500 }, { x: 380, at: 6600, alt: 470 },
];

function project(world, W, H, x, alt, at) {
  const z = at - world.distance;
  if (z < 12) return null;
  const scale = 900 / z;
  const horizon = H * 0.44 + world.pitch * H * 0.5;
  return {
    sx: W / 2 + (x - world.x) * scale * 0.9 - world.bank * 60,
    sy: horizon - (alt - world.alt) * scale * 0.9,
    scale,
    z,
  };
}

function drawSkyAndSea(ctx, W, H, world) {
  const horizon = H * 0.44 + world.pitch * H * 0.5;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#2b6cb8');
  sky.addColorStop(0.55, '#7db9e8');
  sky.addColorStop(1, '#f7c873');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon);
  // Sun low over the reef.
  const sunX = W * 0.72 - world.bank * 120;
  const sunY = horizon - H * 0.16;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(0.25, 'rgba(255,205,110,0.55)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();

  const sea = ctx.createLinearGradient(0, horizon, 0, H);
  sea.addColorStop(0, '#f2b879');
  sea.addColorStop(0.12, '#2e8fb8');
  sea.addColorStop(1, '#14597e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, W, H - horizon);
  // Moving wave sparkle lines give the speed cue.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const lane = (i * 173 + 41) % W;
    const depth = ((i * 97 + world.distance * 2.2) % 300) / 300;
    const y = horizon + 6 + depth * depth * (H - horizon);
    const len = 14 + depth * 70;
    ctx.beginPath();
    ctx.moveTo(lane, y);
    ctx.lineTo(lane + len, y);
    ctx.stroke();
  }
  return horizon;
}

function drawIsland(ctx, p, r) {
  const w = r * p.scale * 0.9;
  const h = w * 0.22;
  ctx.fillStyle = '#e8d29a';
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d9d63';
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy - h * 0.35, w * 0.78, h * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c7a4b';
  ctx.beginPath();
  ctx.ellipse(p.sx - w * 0.2, p.sy - h * 0.8, w * 0.34, h * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Palm dots.
  ctx.fillStyle = '#1f5c38';
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.arc(p.sx + i * w * 0.22, p.sy - h * (0.9 + (i % 2) * 0.25), Math.max(1.5, w * 0.03), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRing(ctx, world, W, H, ring, isNext) {
  const p = project(world, W, H, ring.x, ring.alt, ring.at);
  if (!p) return;
  const r = ring.radius * p.scale * 0.9;
  if (r < 3) return;
  const passed = ring.state === 'passed';
  const missed = ring.state === 'missed';
  ctx.save();
  ctx.lineWidth = Math.max(3, r * 0.16);
  ctx.strokeStyle = passed ? 'rgba(125,255,176,0.85)' : missed ? 'rgba(255,107,94,0.6)' : isNext ? '#ffd24d' : 'rgba(255,210,77,0.55)';
  ctx.shadowColor = isNext ? '#ffd24d' : 'transparent';
  ctx.shadowBlur = isNext ? 22 : 0;
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Beacon ticks so the ring reads at distance.
  ctx.fillStyle = ctx.strokeStyle;
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + 0.4;
    ctx.beginPath();
    ctx.arc(p.sx + Math.cos(a) * r, p.sy + Math.sin(a) * r * 0.92, Math.max(2, r * 0.07), 0, Math.PI * 2);
    ctx.fill();
  }
  if (isNext && p.z > 60) {
    ctx.font = `bold ${Math.max(12, Math.min(26, r * 0.4))}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(`RING ${ring.index + 1}`, p.sx, p.sy - r - 12);
  }
  ctx.restore();
}

function drawRunway(ctx, world, W, H) {
  const near = project(world, W, H, 0, 0, COURSE.runwayAt);
  const far = project(world, W, H, 0, 0, COURSE.runwayAt + COURSE.runwayLength);
  if (!near && !far) return;
  const horizon = H * 0.44 + world.pitch * H * 0.5;
  const n = near || { sx: W / 2 - world.x * 2, sy: H + 40, scale: 30 };
  const f = far || { sx: W / 2 - world.x * 0.1, sy: horizon, scale: 1 };
  const nw = Math.max(10, 46 * n.scale * 0.9);
  const fw = Math.max(3, 46 * f.scale * 0.9);
  ctx.fillStyle = '#3a3f47';
  ctx.beginPath();
  ctx.moveTo(n.sx - nw, n.sy);
  ctx.lineTo(n.sx + nw, n.sy);
  ctx.lineTo(f.sx + fw, f.sy);
  ctx.lineTo(f.sx - fw, f.sy);
  ctx.closePath();
  ctx.fill();
  // Threshold stripes and centreline.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, nw * 0.05);
  ctx.setLineDash([Math.max(6, nw * 0.18), Math.max(6, nw * 0.14)]);
  ctx.beginPath();
  ctx.moveTo(n.sx, n.sy);
  ctx.lineTo(f.sx, f.sy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  for (let i = -2; i <= 2; i += 1) {
    ctx.fillRect(n.sx + i * nw * 0.32 - nw * 0.07, n.sy - nw * 0.12, nw * 0.14, nw * 0.1);
  }
  // Edge lights.
  ctx.fillStyle = '#ffd24d';
  for (let i = 0; i <= 6; i += 1) {
    const t = i / 6;
    const lx = n.sx - nw + (f.sx - fw - (n.sx - nw)) * t;
    const rx = n.sx + nw + (f.sx + fw - (n.sx + nw)) * t;
    const ly = n.sy + (f.sy - n.sy) * t;
    const rr = Math.max(1.5, 4 * (1 - t * 0.7));
    ctx.beginPath(); ctx.arc(lx, ly, rr, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(rx, ly, rr, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlane(ctx, W, H, world) {
  const cx = W / 2;
  const cy = H * 0.68 + world.pitch * 40;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(world.bank * 0.85);
  const s = Math.min(W, H) / 420;
  ctx.scale(s, s);
  // Propeller blur disc.
  ctx.fillStyle = 'rgba(30,30,30,0.16)';
  ctx.beginPath();
  ctx.ellipse(0, -58, 62, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wings.
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(-150, 6); ctx.lineTo(-30, -8); ctx.lineTo(30, -8); ctx.lineTo(150, 6);
  ctx.lineTo(146, 20); ctx.lineTo(-146, 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c7431f';
  ctx.fillRect(-150, 6, 26, 14);
  ctx.fillRect(124, 6, 26, 14);
  // Fuselage.
  const body = ctx.createLinearGradient(0, -70, 0, 60);
  body.addColorStop(0, '#f6f1e7');
  body.addColorStop(1, '#d9cfba');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -72);
  ctx.bezierCurveTo(20, -50, 22, 10, 12, 52);
  ctx.lineTo(-12, 52);
  ctx.bezierCurveTo(-22, 10, -20, -50, 0, -72);
  ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.fillRect(-13, 30, 26, 9);
  // Canopy with lit glint.
  ctx.fillStyle = '#173a4d';
  ctx.beginPath();
  ctx.ellipse(0, -26, 13, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(170,230,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-4, -34, 5, 10, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(-52, 52); ctx.lineTo(0, 40); ctx.lineTo(52, 52); ctx.lineTo(48, 62); ctx.lineTo(-48, 62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c7431f';
  ctx.beginPath();
  ctx.moveTo(-5, 38); ctx.lineTo(5, 38); ctx.lineTo(8, 62); ctx.lineTo(-8, 62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawClouds(ctx, world, W, H) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const c of CLOUDS) {
    const p = project(world, W, H, c.x, c.alt, c.at);
    if (!p) continue;
    const w = 130 * p.scale * 0.9;
    if (w < 8) continue;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, w, w * 0.3, 0, 0, Math.PI * 2);
    ctx.ellipse(p.sx - w * 0.4, p.sy + w * 0.08, w * 0.6, w * 0.22, 0, 0, Math.PI * 2);
    ctx.ellipse(p.sx + w * 0.4, p.sy + w * 0.08, w * 0.6, w * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCockpitFrame(ctx, W, H) {
  // Subtle canopy pillars so the chase view still reads as "in the aircraft".
  ctx.fillStyle = 'rgba(10,16,22,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, H * 0.55); ctx.lineTo(W * 0.05, H);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, H); ctx.lineTo(W, H * 0.55); ctx.lineTo(W * 0.95, H);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(0, H - 10, W, 10);
}

function banner(ctx, W, title, lines, accent) {
  ctx.fillStyle = 'rgba(6,14,22,0.45)';
  ctx.fillRect(0, 0, W, 9999);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(title, W / 2, 150);
  ctx.fillStyle = '#eef6ff';
  ctx.font = '19px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 205 + i * 30));
}

export function drawScene(ctx, W, H, world, screen, best) {
  drawSkyAndSea(ctx, W, H, world);
  // Islands far to near.
  const sorted = [...ISLANDS].sort((a, b) => b.at - a.at);
  for (const isl of sorted) {
    const p = project(world, W, H, isl.x, 0, isl.at);
    if (p) drawIsland(ctx, p, isl.r);
  }
  drawRunway(ctx, world, W, H);
  const next = world.rings.find((r) => r.state === 'open');
  for (const ring of [...world.rings].sort((a, b) => b.at - a.at)) {
    drawRing(ctx, world, W, H, ring, ring === next);
  }
  drawClouds(ctx, world, W, H);
  drawPlane(ctx, W, H, world);
  drawCockpitFrame(ctx, W, H);
  drawHud(ctx, W, H, world, screen);

  if (screen === SCREEN_TITLE) {
    banner(ctx, W, 'CORAL REEF RUN', [
      'Thread 8 golden rings over the reef, then land on the home strip.',
      'Steer: ← → ↑ ↓ or mouse · Throttle: W / S or wheel · Space to fly',
      'Watch your speed — slow means stall. Fuel burns faster at full throttle.',
      best > 0 ? `Best score: ${best}` : 'Press SPACE or click to take off',
    ], '#ffd24d');
  } else if (screen === SCREEN_OVER) {
    if (world.landed) {
      banner(ctx, W, 'TOUCHDOWN!', [
        `Rings ${world.ringsPassed}/${COURSE.ringCount} · Score ${world.score}`,
        `Fuel left ${Math.round(world.fuel)}s · Damage ${world.damage}%`,
        'A clean reef run, pilot. Press SPACE to fly again.',
      ], '#7dffb0');
    } else {
      banner(ctx, W, 'IN THE REEF', [
        `Rings ${world.ringsPassed}/${COURSE.ringCount} · Score ${world.score}`,
        world.fuel <= 0 ? 'The tank ran dry over open water.' : 'The sea is a hard runway.',
        'Press SPACE to try the course again.',
      ], '#ff6b5e');
    }
  }
}
