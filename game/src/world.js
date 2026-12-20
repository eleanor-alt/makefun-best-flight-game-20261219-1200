// Flight model and course state for Coral Reef Run.
// The plane flies forward along +distance; x is lateral offset in metres,
// alt is height above the sea. Rings and the runway sit at fixed distances.
import { COURSE, PLANE, SCORE } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_RING = 1;
export const EVENT_RING_MISSED = 2;
export const EVENT_CRASH = 4;
export const EVENT_LANDED = 8;
export const EVENT_STALL = 16;

function makeRings() {
  const offsets = [0, -90, 70, -140, 120, -60, 150, 0];
  const heights = [260, 300, 210, 340, 240, 310, 220, 180];
  const rings = [];
  for (let i = 0; i < COURSE.ringCount; i += 1) {
    rings.push({
      index: i,
      at: COURSE.firstRing + i * COURSE.ringSpacing,
      x: offsets[i],
      alt: heights[i],
      radius: 55,
      state: 'open', // open | passed | missed
    });
  }
  return rings;
}

export function createWorld() {
  return {
    distance: 0,
    x: 0,
    alt: PLANE.startAlt,
    speed: PLANE.cruiseSpeed,
    throttle: 0.55,
    bank: 0,
    pitch: 0,
    heading: 142, // degrees, drifts with bank
    fuel: COURSE.fuelSeconds,
    score: 0,
    ringsPassed: 0,
    damage: 0,
    over: false,
    landed: false,
    message: '',
    messageTimer: 0,
    rings: makeRings(),
    time: 0,
  };
}

export function nextRing(world) {
  return world.rings.find((r) => r.state === 'open') || null;
}

export function onRunway(world) {
  return world.distance >= COURSE.runwayAt && world.distance <= COURSE.runwayAt + COURSE.runwayLength;
}

// Advance the flight by dt seconds. controls: {bank, pitch, throttleDelta} each -1..1-ish.
export function stepWorld(world, dt, controls) {
  if (world.over) return EVENT_NONE;
  let events = EVENT_NONE;
  world.time += dt;

  world.throttle = clamp(world.throttle + controls.throttleDelta * dt * 0.9, 0, 1);
  const targetBank = clamp(controls.bank, -1, 1) * PLANE.maxBank;
  const targetPitch = clamp(controls.pitch, -1, 1) * PLANE.maxPitch;
  world.bank += (targetBank - world.bank) * Math.min(1, dt * 5);
  world.pitch += (targetPitch - world.pitch) * Math.min(1, dt * 4);

  // Thrust versus drag, plus gravity trading speed for height.
  const thrust = world.throttle * PLANE.accel;
  const dragForce = world.speed * PLANE.drag + Math.abs(world.bank) * 3.2;
  world.speed += (thrust - dragForce - world.pitch * 22) * dt;
  world.speed = clamp(world.speed, 12, PLANE.maxSpeed + 20);

  const stalling = world.speed < PLANE.minSpeed;
  if (stalling) events |= EVENT_STALL;

  const lift = stalling ? -14 : world.pitch * PLANE.climbRate * (world.speed / PLANE.cruiseSpeed);
  world.alt += lift * dt;
  world.alt = Math.min(world.alt, PLANE.ceiling);

  world.x += Math.sin(world.bank) * PLANE.turnRate * (world.speed / PLANE.cruiseSpeed) * dt * 1.6;
  world.x = clamp(world.x, -420, 420);
  world.heading = (world.heading + world.bank * 26 * dt + 360) % 360;
  world.distance += world.speed * dt;

  world.fuel -= dt * (0.55 + world.throttle * 0.75);
  if (world.fuel <= 0) {
    world.fuel = 0;
    world.throttle = 0;
  }

  // Ring crossings.
  for (const ring of world.rings) {
    if (ring.state !== 'open') continue;
    if (world.distance >= ring.at) {
      const dx = world.x - ring.x;
      const da = world.alt - ring.alt;
      const dist = Math.hypot(dx, da);
      if (dist <= ring.radius) {
        ring.state = 'passed';
        world.ringsPassed += 1;
        const centred = dist <= ring.radius * 0.45;
        world.score += centred ? SCORE.ringCentre : SCORE.ringEdge;
        world.message = centred ? 'RING CENTRE! +500' : 'THROUGH THE RING +250';
        world.messageTimer = 2.2;
        events |= EVENT_RING;
      } else {
        ring.state = 'missed';
        world.damage = Math.min(100, world.damage + 12);
        world.message = 'RING MISSED — the reef is unforgiving';
        world.messageTimer = 2.2;
        events |= EVENT_RING_MISSED;
      }
    }
  }

  // Ground contact: a gentle arrival on the runway wins, anything else is a crash.
  if (world.alt <= 0) {
    world.alt = 0;
    const gentle = world.speed <= 62 && Math.abs(world.pitch) < 0.16 && Math.abs(world.bank) < 0.2;
    if (onRunway(world) && Math.abs(world.x) < 46 && gentle && world.ringsPassed >= 5) {
      world.landed = true;
      world.over = true;
      world.score += SCORE.landingBonus + Math.round(world.fuel) * SCORE.fuelPerSecondLeft;
      events |= EVENT_LANDED;
    } else {
      world.over = true;
      world.damage = 100;
      events |= EVENT_CRASH;
    }
  }
  if (world.distance > COURSE.runwayAt + COURSE.runwayLength + 400 && !world.over) {
    world.over = true;
    world.damage = 100;
    events |= EVENT_CRASH;
  }
  if (world.fuel <= 0 && world.alt <= 2 && !world.over) {
    world.over = true;
    events |= EVENT_CRASH;
  }
  if (world.messageTimer > 0) world.messageTimer -= dt;
  return events;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
