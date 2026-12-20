// Coral Reef Run — entry point. Wires input, world, renderer and audio
// into the frame loop; ?shot=... renders one fixed scene for screenshots.
import { createWorld, stepWorld, EVENT_RING, EVENT_RING_MISSED, EVENT_CRASH, EVENT_LANDED, EVENT_STALL } from './world.js';
import { createInput, readControls } from './input.js';
import { drawScene, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) {
  const { world, screen, best } = stageShot(shotName);
  drawScene(ctx, canvas.width, canvas.height, world, screen, best);
  status.textContent = `Screenshot scene: ${shotName}`;
} else {
  const input = createInput(canvas);
  const audio = createAudio();
  let world = createWorld();
  let screen = SCREEN_TITLE;
  let best = Number(localStorage.getItem('coral-reef-run-best') || 0);
  let last = performance.now();
  let stallBeepAt = 0;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (screen === SCREEN_TITLE) {
      // Idle drift behind the title so the reef is alive.
      stepWorld(world, dt * 0.4, { bank: Math.sin(now / 2400) * 0.3, pitch: 0, throttleDelta: 0 });
      if (world.distance > 600) world = createWorld();
      if (input.startPressed) {
        input.startPressed = false;
        world = createWorld();
        screen = SCREEN_PLAY;
        audio.resume();
        status.textContent = 'Takeoff. Thread the golden rings.';
      }
    } else if (screen === SCREEN_PLAY) {
      const events = stepWorld(world, dt, readControls(input));
      if (events & EVENT_RING) { audio.ring(world.message.includes('CENTRE')); status.textContent = world.message; }
      if (events & EVENT_RING_MISSED) { audio.missed(); status.textContent = 'Ring missed.'; }
      if (events & EVENT_STALL && now - stallBeepAt > 700) { audio.stall(); stallBeepAt = now; }
      if (events & EVENT_LANDED) {
        audio.landed();
        screen = SCREEN_OVER;
        if (world.score > best) { best = world.score; localStorage.setItem('coral-reef-run-best', String(best)); }
        status.textContent = `Landed. Score ${world.score}.`;
      }
      if (events & EVENT_CRASH) {
        audio.crash();
        screen = SCREEN_OVER;
        if (world.score > best) { best = world.score; localStorage.setItem('coral-reef-run-best', String(best)); }
        status.textContent = `Crashed. Score ${world.score}.`;
      }
      audio.setEngine(world.throttle, true);
    } else if (screen === SCREEN_OVER) {
      audio.setEngine(0, false);
      if (input.startPressed) {
        input.startPressed = false;
        world = createWorld();
        screen = SCREEN_TITLE;
      }
    }

    drawScene(ctx, canvas.width, canvas.height, world, screen, best);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
