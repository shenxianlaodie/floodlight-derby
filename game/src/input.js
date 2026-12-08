// Keyboard and mouse state for the human player. The world reads a plain
// intent object each step; the screenshot autopilot fills the same shape,
// so scripted scenes play by exactly the human's rules.

export const intent = {
  moveX: 0, moveY: 0, sprint: false,
  pass: false, shootHeld: false, shootReleased: false,
  aimX: null, aimY: null, // mouse aim point in canvas coordinates
};

const keys = new Set();

function readKeys() {
  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  const up = keys.has('arrowup') || keys.has('w');
  const down = keys.has('arrowdown') || keys.has('s');
  intent.moveX = (right ? 1 : 0) - (left ? 1 : 0);
  intent.moveY = (down ? 1 : 0) - (up ? 1 : 0);
  intent.sprint = keys.has('shift');
  intent.shootHeld = keys.has('x') || keys.has('k') || keys.has(' ');
}

export function attachInput(canvas, hooks) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === 'z' || k === 'j') intent.pass = true;
    if (k === 'p') hooks.onPause();
    if (k === 'r') hooks.onRestart();
    if (k === 'm') hooks.onMute();
    readKeys();
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    keys.delete(k);
    if (k === 'x' || k === 'k' || k === ' ') intent.shootReleased = true;
    readKeys();
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    intent.aimX = (e.clientX - r.left) * (canvas.width / r.width);
    intent.aimY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) intent.pass = true;
    if (e.button === 2) { keys.add('x'); readKeys(); }
  });
  canvas.addEventListener('mouseup', (e) => {
    if (e.button === 2) { keys.delete('x'); intent.shootReleased = true; readKeys(); }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

/** Consume the one-step edges (pass press, shot release) after a step. */
export function clearEdges() {
  intent.pass = false;
  intent.shootReleased = false;
}
