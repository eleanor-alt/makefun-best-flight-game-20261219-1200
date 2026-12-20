// Deterministic screenshot scenes behind ?shot=title|flight|ring|landing.
// Each stages the real world at a fixed moment of a scripted flight so the
// same URL always renders the same frame.
import { createWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// Simple autopilot: aim at the next ring, keep speed near cruise.
function autopilot(world) {
  const ring = world.rings.find((r) => r.state === 'open');
  let bank = 0;
  let pitch = 0;
  if (ring) {
    const dx = ring.x - world.x;
    const da = ring.alt - world.alt;
    bank = Math.max(-1, Math.min(1, dx / 60));
    pitch = Math.max(-1, Math.min(1, da / 40));
  } else {
    bank = Math.max(-1, Math.min(1, -world.x / 60));
    pitch = Math.max(-1, Math.min(1, (40 - world.alt) / 60));
  }
  const throttleDelta = world.speed < 70 ? 0.6 : world.speed > 84 ? -0.6 : 0;
  return { bank, pitch, throttleDelta };
}

function fly(world, seconds) {
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, dt, autopilot(world));
    if (world.over) break;
  }
}

export function stageShot(name) {
  const world = createWorld();
  if (name === 'flight') {
    fly(world, 6);
    return { world, screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'ring') {
    // Fly until the next ring is close ahead, then freeze the approach.
    const dt = 1 / 60;
    for (let i = 0; i < 60 * 60; i += 1) {
      const ring = world.rings.find((r) => r.state === 'open');
      if (ring && ring.at - world.distance < 260 && world.ringsPassed >= 2) break;
      stepWorld(world, dt, autopilot(world));
      if (world.over) break;
    }
    return { world, screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'landing') {
    // Jump the course: every ring threaded, settled on final approach.
    world.rings.forEach((r) => { r.state = 'passed'; });
    world.ringsPassed = 8;
    world.score = 3450;
    world.distance = 7920;
    world.x = 10;
    world.alt = 95;
    world.speed = 58;
    world.throttle = 0.3;
    world.heading = 142;
    world.message = 'FINAL APPROACH — ease her down';
    world.messageTimer = 3;
    fly(world, 1.4);
    world.message = 'FINAL APPROACH — ease her down';
    world.messageTimer = 3;
    return { world, screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'over') {
    fly(world, 20);
    world.landed = true;
    world.over = true;
    world.score = 4850;
    world.ringsPassed = 8;
    return { world, screen: SCREEN_OVER, best: 4850 };
  }
  fly(world, 4);
  return { world, screen: SCREEN_TITLE, best: 0 };
}
