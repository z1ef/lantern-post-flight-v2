// Keyboard and mouse controls. Pitch and bank answer at every speed;
// holding the mouse steers toward the pointer for pilots who prefer it.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    mouseHeld: false,
    mouseX: 0,
    mouseY: 0,
    dropQueued: false,
    pauseQueued: false,
    muteQueued: false,
    confirmQueued: false,
    cycleQueued: 0,
  };
  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    keys.add(k);
    if (k === ' ') { input.dropQueued = true; event.preventDefault(); }
    if (k === 'p') input.pauseQueued = true;
    if (k === 'm') input.muteQueued = true;
    if (k === 'enter') input.confirmQueued = true;
    if (k === 'arrowleft' || k === 'arrowright' || k === 'arrowup' || k === 'arrowdown') event.preventDefault();
    if (k === 'tab') { input.cycleQueued = event.shiftKey ? -1 : 1; event.preventDefault(); }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('mousedown', (event) => {
    input.mouseHeld = true;
    input.mouseX = event.offsetX;
    input.mouseY = event.offsetY;
    input.confirmQueued = true;
  });
  window.addEventListener('mouseup', () => { input.mouseHeld = false; });
  canvas.addEventListener('mousemove', (event) => {
    input.mouseX = event.offsetX;
    input.mouseY = event.offsetY;
  });
  return input;
}

export function readControls(input, canvas) {
  const k = input.keys;
  let pitchIn = 0;
  let bankIn = 0;
  if (k.has('w') || k.has('arrowup')) pitchIn += 1;
  if (k.has('s') || k.has('arrowdown')) pitchIn -= 1;
  if (k.has('a') || k.has('arrowleft')) bankIn -= 1;
  if (k.has('d') || k.has('arrowright')) bankIn += 1;
  let throttleDelta = 0;
  if (k.has('shift')) throttleDelta += 1;
  if (k.has('control')) throttleDelta -= 1;
  if (input.mouseHeld && pitchIn === 0 && bankIn === 0) {
    bankIn = Math.max(-1, Math.min(1, (input.mouseX / canvas.width - 0.5) * 2.4));
    pitchIn = Math.max(-1, Math.min(1, (0.5 - input.mouseY / canvas.height) * 2.2));
  }
  return { pitchIn, bankIn, throttleDelta, boost: k.has('b') };
}
