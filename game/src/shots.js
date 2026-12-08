// Screenshot scenes behind ?shot=cover|goal|shot|late. Each one sets up a
// plausible mid-match state, then plays the real rules forward under a
// scripted human intent — the frame is what a short game really looks like,
// and the same seed always gives the same frame.

import { PITCH, CENTER, STEP } from './config.js';
import { decideIntents } from './ai.js';
import { stepWorld, showBanner } from './world.js';

function player(state, team, role, nth = 0) {
  return state.players.filter((p) => p.team === team && p.role === role)[nth];
}

function place(state, p, x, y, faceX = 1, faceY = 0) {
  p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.faceX = faceX; p.faceY = faceY;
}

function giveBall(state, p) {
  state.ball.owner = p;
  state.ball.lastTouch = p.team;
  state.ball.x = p.x + p.faceX * 31;
  state.ball.y = p.y + p.faceY * 31;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
  state.ball.trail = [];
}

/** Run the real sim for `seconds` with a scripted human intent function. */
function run(state, seconds, script) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    const human = script(i * STEP, state) || {};
    const full = { moveX: 0, moveY: 0, sprint: false, pass: false, shootHeld: false, shootReleased: false, aimX: null, aimY: null, ...human };
    const intents = decideIntents(state, full, STEP);
    stepWorld(state, intents, STEP);
    state.events.length = 0;
  }
}

const idle = () => ({});

/** Seed the match-so-far (stats/momentum/commentary) to match score+clock. */
function seedMatch(state, stats, momentum, line, team) {
  state.stats = stats;
  state.momentum = momentum;
  state.commentary = { text: line, team, t: 0 };
}

export function setupShot(state, shot) {
  state.phase = 'play';
  state.banner = null;

  if (shot === 'cover') {
    // Red attacking right, 1-1 on the board, carrier driving at the box.
    state.score = [1, 1]; state.clock = 72;
    seedMatch(state,
      { possession: [40, 32], shots: [6, 5], onTarget: [3, 2], passes: [38, 31], tackles: [5, 7], saves: [1, 2] },
      46, 'Marlowe drives at the Harbor box!', 0);
    const carrier = player(state, 0, 'FWD', 0);
    place(state, carrier, CENTER.x + 25, CENTER.y - 42, 1, 0.12);
    place(state, player(state, 0, 'FWD', 1), CENTER.x + 268, CENTER.y + 158, 1, 0);
    place(state, player(state, 0, 'MID', 1), CENTER.x + 96, CENTER.y - 168, 1, 0.2);
    place(state, player(state, 0, 'MID', 0), CENTER.x - 40, CENTER.y + 30, 1, 0);
    place(state, player(state, 1, 'DEF', 0), CENTER.x + 338, CENTER.y - 118, -1, 0.2);
    place(state, player(state, 1, 'DEF', 1), CENTER.x + 362, CENTER.y + 84, -1, -0.1);
    place(state, player(state, 1, 'MID', 0), CENTER.x + 190, CENTER.y + 108, -1, -0.3);
    giveBall(state, carrier);
    state.active = carrier;
    // Sprint in, then wind up the shot so power meter + aim arrow show.
    run(state, 1.05, (t) => ({ moveX: 1, moveY: 0.1, sprint: t < 0.5, shootHeld: t >= 0.5 }));
  } else if (shot === 'goal') {
    // A finish into the right-hand net, frozen mid-celebration.
    state.score = [1, 1]; state.clock = 88;
    seedMatch(state,
      { possession: [48, 40], shots: [7, 5], onTarget: [3, 2], passes: [44, 37], tackles: [6, 8], saves: [1, 2] },
      38, 'Marlowe is through on goal!', 0);
    const shooter = player(state, 0, 'FWD', 0);
    place(state, shooter, PITCH.x + PITCH.w - 150, CENTER.y - 34, 1, 0.1);
    place(state, player(state, 0, 'FWD', 1), PITCH.x + PITCH.w - 300, CENTER.y + 130, 1, 0);
    place(state, player(state, 1, 'DEF', 0), PITCH.x + PITCH.w - 230, CENTER.y - 175, -1, 0.3);
    place(state, player(state, 1, 'DEF', 1), PITCH.x + PITCH.w - 120, CENTER.y + 155, -1, -0.2);
    giveBall(state, shooter);
    state.active = shooter;
    let released = false;
    run(state, 1.9, (t) => {
      if (t < 0.6) return { moveX: 0.55, moveY: 0.05, shootHeld: t > 0.05 };
      if (!released) { released = true; return { shootReleased: true, aimX: PITCH.x + PITCH.w, aimY: CENTER.y + 48 }; }
      return idle();
    });
    // If the keeper somehow kept it out, stage the celebration honestly:
    // the banner only ever follows a real goal in the sim above.
  } else if (shot === 'shot') {
    // Full-power strike in flight, keeper at full stretch.
    state.score = [0, 1]; state.clock = 54;
    seedMatch(state,
      { possession: [26, 28], shots: [4, 5], onTarget: [1, 3], passes: [27, 30], tackles: [4, 5], saves: [2, 1] },
      -24, 'Ember chase an equaliser…', 0);
    const shooter = player(state, 0, 'MID', 0);
    place(state, shooter, PITCH.x + PITCH.w - 300, CENTER.y + 66, 1, -0.12);
    place(state, player(state, 0, 'FWD', 0), PITCH.x + PITCH.w - 190, CENTER.y - 128, 1, 0);
    place(state, player(state, 1, 'DEF', 0), PITCH.x + PITCH.w - 195, CENTER.y - 155, -1, 0.4);
    place(state, player(state, 1, 'DEF', 1), PITCH.x + PITCH.w - 165, CENTER.y + 165, -1, -0.2);
    giveBall(state, shooter);
    state.active = shooter;
    let released = false;
    run(state, 0.8, (t) => {
      if (t < 0.45) return { moveX: 0.4, moveY: -0.1, shootHeld: true };
      if (!released) { released = true; return { shootReleased: true, aimX: PITCH.x + PITCH.w, aimY: CENTER.y - 42 }; }
      return idle();
    });
  } else if (shot === 'late') {
    // 1:52 on the clock, red protecting a 2-1 lead under a blue press.
    state.score = [2, 1]; state.clock = 112;
    seedMatch(state,
      { possession: [58, 54], shots: [9, 8], onTarget: [5, 4], passes: [61, 57], tackles: [9, 10], saves: [3, 3] },
      -58, 'Harbor throw everything forward!', 1);
    const carrier = player(state, 1, 'FWD', 0);
    place(state, carrier, CENTER.x - 6, CENTER.y + 46, -1, -0.1);
    place(state, player(state, 0, 'DEF', 0), CENTER.x - 150, CENTER.y + 4, 1, 0.3);
    place(state, player(state, 0, 'MID', 0), CENTER.x - 138, CENTER.y - 96, -1, 0.5);
    place(state, player(state, 1, 'MID', 1), CENTER.x - 40, CENTER.y - 150, -1, 0.2);
    place(state, player(state, 1, 'FWD', 1), CENTER.x - 260, CENTER.y - 90, -1, 0);
    giveBall(state, carrier);
    const presser = player(state, 0, 'DEF', 0);
    presser.stamina = 34; // visibly tired legs late on
    state.active = presser;
    run(state, 0.3, () => ({ moveX: 0.85, moveY: 0.3, sprint: true }));
    if (!state.banner) { showBanner(state, 'LATE PRESSURE', 'Harbor City hunt the equaliser', 99); state.banner.t = 0.3; }
  }
  state.events.length = 0;
}
