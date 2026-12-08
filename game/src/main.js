// Floodlight Derby — boot and the fixed-step loop. A derby under lights:
// Ember United (you, red, attacking right) against Harbor City (blue),
// two minutes on the clock, passing, pressing, stamina and a crowd that
// goes up when the ball crosses the line.

import { W, H, STEP } from './config.js';
import { makeRng } from './random.js';
import { intent, attachInput, clearEdges } from './input.js';
import { createState, stepWorld, resetForKickoff } from './world.js';
import { decideIntents } from './ai.js';
import { draw } from './render.js';
import { playEvent, setMuted } from './audio.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const g = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

let state = createState(makeRng(seed));

if (shot) {
  setupShot(state, shot);
  draw(g, state, 1.25);
  window.__shotReady = true;
} else {
  attachInput(canvas, {
    onPause: () => { state.paused = !state.paused; },
    onRestart: () => { state = createState(makeRng((Math.random() * 1e9) | 0)); },
    onMute: () => { state.muted = !state.muted; setMuted(state.muted); },
  });
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      if (!state.paused) {
        const intents = decideIntents(state, intent, STEP);
        stepWorld(state, intents, STEP);
        for (const ev of state.events) playEvent(ev);
        state.events.length = 0;
        clearEdges();
      }
      acc -= STEP;
    }
    draw(g, state, now / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
