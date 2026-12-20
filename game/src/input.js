// Keyboard and mouse controls: arrows / WASD steer, W/S or mouse wheel set
// throttle, mouse position banks and pitches the plane, Space starts/restarts.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    mouseBank: 0,
    mousePitch: 0,
    mouseActive: false,
    wheelThrottle: 0,
    startPressed: false,
  };

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys.add(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === ' ' || k === 'enter') state.startPressed = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    state.mouseBank = Math.max(-1, Math.min(1, nx * 1.4));
    state.mousePitch = Math.max(-1, Math.min(1, -ny * 1.2));
    state.mouseActive = true;
  });
  canvas.addEventListener('mouseleave', () => { state.mouseActive = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.wheelThrottle += e.deltaY < 0 ? 0.25 : -0.25;
  }, { passive: false });
  canvas.addEventListener('pointerdown', () => { state.startPressed = true; });

  return state;
}

// Fold the raw input state into the three flight controls for this frame.
export function readControls(input) {
  const k = input.keys;
  let bank = 0;
  let pitch = 0;
  let throttleDelta = input.wheelThrottle;
  input.wheelThrottle = 0;
  if (k.has('arrowleft') || k.has('a')) bank -= 1;
  if (k.has('arrowright') || k.has('d')) bank += 1;
  if (k.has('arrowup')) pitch += 1;
  if (k.has('arrowdown')) pitch -= 1;
  if (k.has('w')) throttleDelta += 1;
  if (k.has('s')) throttleDelta -= 1;
  if (k.has('shift')) throttleDelta += 1;
  if (k.has('control')) throttleDelta -= 1;
  if (input.mouseActive && bank === 0) bank = input.mouseBank;
  if (input.mouseActive && pitch === 0) pitch = input.mousePitch;
  return { bank, pitch, throttleDelta };
}
