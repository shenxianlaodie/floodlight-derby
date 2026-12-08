// The match itself: players, ball, possession, goals, restarts and the
// clock. AI and the human both hand in per-player intents; this file is the
// only place the rules are applied, so a scripted screenshot scene and a
// human match obey exactly the same laws.

import { PITCH, GOAL, CENTER, MATCH_SECONDS, TEAMS, FORMATION, BLUE_NAMES, PLAYER_R, BALL_R, SPEED, BALL, STAMINA } from './config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function goalMouth(teamIdx) {
  // The goal a team defends: red (dir +1) guards the left line.
  const x = TEAMS[teamIdx].dir > 0 ? PITCH.x : PITCH.x + PITCH.w;
  return { x, top: CENTER.y - GOAL.mouth / 2, bottom: CENTER.y + GOAL.mouth / 2 };
}
export function attackGoal(teamIdx) { return goalMouth(1 - teamIdx); }

function homeSpot(teamIdx, slot) {
  const fx = TEAMS[teamIdx].dir > 0 ? slot.fx : 1 - slot.fx;
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + slot.fy * PITCH.h };
}

export function createState(rng) {
  const players = [];
  TEAMS.forEach((team, ti) => {
    FORMATION.forEach((slot, si) => {
      const home = homeSpot(ti, slot);
      players.push({
        team: ti, role: slot.role, num: slot.num,
        name: ti === 0 ? slot.name : BLUE_NAMES[si],
        x: home.x, y: home.y, vx: 0, vy: 0, homeX: home.x, homeY: home.y,
        faceX: team.dir, faceY: 0, stamina: STAMINA.max,
        tackleCd: 0, diveT: 0, diveDir: 0, celebrate: 0, runPhase: rng.range(0, 6),
        form: 6.1 + (slot.num % 5) * 0.12, // match rating, moved by real events
      });
    });
  });
  const state = {
    rng, players,
    ball: { x: CENTER.x, y: CENTER.y, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, looseT: 0, spin: 0, trail: [] },
    score: [0, 0], clock: 0, phase: 'kickoff', phaseT: 0,
    banner: null, confetti: [], events: [], active: null, charge: null,
    scorer: null, paused: false, muted: false, kickoffTeam: 0,
    // Live match stats, all counted from play: possession seconds, shots,
    // passes, tackles, saves. Momentum -100 (all Harbor) .. +100 (all Ember).
    stats: { possession: [0, 0], shots: [0, 0], onTarget: [0, 0], passes: [0, 0], tackles: [0, 0], saves: [0, 0] },
    momentum: 0,
    commentary: { text: 'Derby night under the floodlights!', team: -1, t: 0 },
  };
  resetForKickoff(state, 0);
  return state;
}

export function resetForKickoff(state, teamIdx) {
  for (const p of state.players) {
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0;
    p.faceX = TEAMS[p.team].dir; p.faceY = 0; p.celebrate = 0; p.diveT = 0;
  }
  const taker = state.players.find((p) => p.team === teamIdx && p.role === 'MID');
  taker.x = CENTER.x - TEAMS[teamIdx].dir * 24; taker.y = CENTER.y;
  const partner = state.players.find((p) => p.team === teamIdx && p.role === 'FWD');
  partner.x = CENTER.x - TEAMS[teamIdx].dir * 70; partner.y = CENTER.y + 46;
  state.ball.x = CENTER.x; state.ball.y = CENTER.y;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
  state.ball.owner = taker; state.ball.lastTouch = teamIdx; state.ball.trail = [];
  state.phase = 'kickoff'; state.phaseT = 0; state.charge = null;
  showBanner(state, 'KICK OFF', `${TEAMS[0].name}  v  ${TEAMS[1].name}`, 1.4);
  say(state, `${TEAMS[teamIdx].name} get us under way.`, teamIdx);
}

export function showBanner(state, text, sub, dur) {
  state.banner = { text, sub, t: 0, dur };
}

/** Commentary ticker line, always driven by a real match event. */
export function say(state, text, team = -1) {
  state.commentary = { text, team, t: 0 };
}

/** Momentum swings toward a team on chances, tackles, saves and goals. */
function swingMomentum(state, teamIdx, amount) {
  state.momentum = clamp(state.momentum + (teamIdx === 0 ? amount : -amount), -100, 100);
}

function burstConfetti(state, x, y, teamIdx) {
  const colors = [...TEAMS[teamIdx].crowd, '#ffffff', '#ffd23f'];
  for (let i = 0; i < 160; i++) {
    state.confetti.push({
      x: x + state.rng.range(-30, 30), y: y + state.rng.range(-70, 10),
      vx: state.rng.range(-190, 190), vy: state.rng.range(-330, -60),
      rot: state.rng.range(0, 6.28), vr: state.rng.range(-9, 9),
      w: state.rng.range(4, 8), h: state.rng.range(6, 12),
      color: state.rng.pick(colors), life: state.rng.range(1.6, 2.8),
    });
  }
}

function onGoal(state, scoringTeam) {
  state.score[scoringTeam]++;
  state.phase = 'goal'; state.phaseT = 0; state.charge = null;
  const scorer = state.scorer;
  showBanner(state, 'GOAL!', scorer ? `${scorer.name} scores for ${TEAMS[scoringTeam].name}` : TEAMS[scoringTeam].name, 2.6);
  state.stats.onTarget[scoringTeam]++;
  swingMomentum(state, scoringTeam, 42);
  if (scorer) scorer.form = Math.min(9.9, scorer.form + 0.6);
  say(state, `GOAL! ${scorer ? scorer.name : TEAMS[scoringTeam].name} buries it — ${TEAMS[0].short} ${state.score[0]}-${state.score[1]} ${TEAMS[1].short}!`, scoringTeam);
  burstConfetti(state, state.ball.x, state.ball.y, scoringTeam);
  for (const p of state.players) if (p.team === scoringTeam) p.celebrate = 2.6;
  state.events.push({ type: 'goal' });
}

function restartBall(state, teamIdx, x, y, label) {
  // Arcade restart: the nearest player of the awarded team takes the ball
  // at the spot (throw-in, corner, goal kick) and play flows on.
  let best = null, bestD = 1e9;
  for (const p of state.players) {
    if (p.team !== teamIdx || p.role === 'GK') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  best.x = clamp(x, PITCH.x + 16, PITCH.x + PITCH.w - 16);
  best.y = clamp(y, PITCH.y + 16, PITCH.y + PITCH.h - 16);
  best.faceX = TEAMS[teamIdx].dir; best.faceY = 0;
  state.ball.owner = best; state.ball.lastTouch = teamIdx;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
  showBanner(state, label, TEAMS[teamIdx].name + ' ball', 1.1);
  say(state, `${label.charAt(0) + label.slice(1).toLowerCase()} — ${TEAMS[teamIdx].name} ball.`, teamIdx);
  state.events.push({ type: 'whistle-short' });
}

function kickBall(state, player, tx, ty, speed, lift) {
  const dx = tx - state.ball.x, dy = ty - state.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  state.ball.vx = (dx / d) * speed;
  state.ball.vy = (dy / d) * speed;
  state.ball.vz = lift;
  state.ball.owner = null;
  state.ball.looseT = 0;
  state.ball.lastTouch = player.team;
  state.scorer = player;
  player.faceX = dx / d; player.faceY = dy / d;
  state.events.push({ type: 'kick', power: speed / BALL.shotMax });
}

/** One fixed step. intents: Map from player to {moveX, moveY, sprint, pass, tackle, shootPower, aimX, aimY}. */
export function stepWorld(state, intents, dt) {
  state.phaseT += dt;
  if (state.banner) {
    state.banner.t += dt;
    if (state.banner.t > state.banner.dur) state.banner = null;
  }
  for (const c of state.confetti) {
    c.life -= dt; c.vy += 420 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
  }
  state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < 740);
  for (const p of state.players) {
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    p.diveT = Math.max(0, p.diveT - dt);
    p.celebrate = Math.max(0, p.celebrate - dt);
  }

  if (state.phase === 'kickoff') {
    if (state.phaseT > 1.15) { state.phase = 'play'; state.events.push({ type: 'whistle' }); }
    updateActive(state);
    return;
  }
  if (state.phase === 'goal') {
    stepBallFlight(state, dt, true);
    for (const p of state.players) {
      if (p.celebrate > 0) { p.y += Math.sin(state.phaseT * 14 + p.num) * 26 * dt; }
    }
    if (state.phaseT > 2.7) resetForKickoff(state, 1 - (state.scorer ? state.scorer.team : 0));
    return;
  }
  if (state.phase === 'fulltime') return;

  // --- play ---
  state.clock += dt;
  if (state.clock >= MATCH_SECONDS) {
    state.clock = MATCH_SECONDS;
    state.phase = 'fulltime'; state.phaseT = 0;
    const [a, b] = state.score;
    showBanner(state, 'FULL TIME', a === b ? 'Honours even' : `${TEAMS[a > b ? 0 : 1].name} take the derby`, 99);
    say(state, a === b ? 'Full time — honours even in the derby.' : `Full time — ${TEAMS[a > b ? 0 : 1].name} take the derby!`, a === b ? -1 : (a > b ? 0 : 1));
    state.events.push({ type: 'whistle-long' });
    return;
  }

  const ball = state.ball;
  if (ball.owner) state.stats.possession[ball.owner.team] += dt;
  state.momentum *= Math.max(0, 1 - dt * 0.045); // pressure fades if not renewed
  state.commentary.t += dt;
  // Player movement + stamina.
  for (const p of state.players) {
    const it = intents.get(p) || {};
    let mx = it.moveX || 0, my = it.moveY || 0;
    const mLen = Math.hypot(mx, my);
    if (mLen > 1) { mx /= mLen; my /= mLen; }
    const tired = p.stamina < STAMINA.tiredAt;
    const wantSprint = it.sprint && mLen > 0.1 && !tired;
    let speed = p.team === 0 && p === state.active ? SPEED.walk : SPEED.ai;
    if (p.role === 'GK') speed = SPEED.gk;
    if (wantSprint) {
      speed = p.team === 0 && p === state.active ? SPEED.sprint : SPEED.aiSprint;
      p.stamina = Math.max(0, p.stamina - STAMINA.drain * dt);
    } else {
      p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.regen * dt);
    }
    if (tired) speed *= 0.78;
    if (ball.owner === p) speed *= 0.94; // dribbling is a touch slower
    p.vx = mx * speed; p.vy = my * speed;
    p.x = clamp(p.x + p.vx * dt, PITCH.x - 26, PITCH.x + PITCH.w + 26);
    p.y = clamp(p.y + p.vy * dt, PITCH.y - 8, PITCH.y + PITCH.h + 8);
    if (mLen > 0.1) { p.faceX = mx; p.faceY = my; p.runPhase += dt * (wantSprint ? 13 : 9); }
  }
  // Gentle separation so bodies do not stack.
  for (let i = 0; i < state.players.length; i++) {
    for (let j = i + 1; j < state.players.length; j++) {
      const a = state.players[i], b = state.players[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < PLAYER_R * 1.7) {
        const push = (PLAYER_R * 1.7 - d) / 2;
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        b.x += (dx / d) * push; b.y += (dy / d) * push;
      }
    }
  }

  // Tackles: a defender lunging at the carrier.
  if (ball.owner) {
    for (const p of state.players) {
      if (p.team === ball.owner.team || p.role === 'GK' || p.tackleCd > 0) continue;
      const it = intents.get(p);
      if (!it || !it.tackle) continue;
      if (dist(p, ball.owner) < 47) {
        p.tackleCd = 0.9;
        const facing = ball.owner.faceX * (p.x - ball.owner.x) + ball.owner.faceY * (p.y - ball.owner.y);
        const chance = facing > 0 ? 0.72 : 0.45; // harder to nick it from behind
        if (state.rng.next() < chance) {
          const beaten = ball.owner;
          ball.owner = p; ball.lastTouch = p.team; state.charge = null;
          state.stats.tackles[p.team]++;
          p.form = Math.min(9.9, p.form + 0.18);
          swingMomentum(state, p.team, 11);
          say(state, `${p.name} wins it back off ${beaten.name}!`, p.team);
          state.events.push({ type: 'tackle' });
          break;
        }
        // Missed lunge: carrier keeps it, tackler is beaten for a beat.
        p.stamina = Math.max(0, p.stamina - 6);
      }
    }
  }

  // The carrier's actions.
  if (ball.owner) {
    const owner = ball.owner;
    const it = intents.get(owner) || {};
    ball.x = owner.x + owner.faceX * 31;
    ball.y = owner.y + owner.faceY * 31;
    ball.z = 0; ball.vx = owner.vx; ball.vy = owner.vy;
    if (it.passTo) {
      const t = it.passTo;
      state.stats.passes[owner.team]++;
      owner.form = Math.min(9.9, owner.form + 0.04);
      if (t.role === 'FWD' && (t.x - owner.x) * TEAMS[owner.team].dir > 90) {
        swingMomentum(state, owner.team, 6);
        say(state, `${owner.name} threads it through to ${t.name}!`, owner.team);
      }
      const lead = 0.45;
      kickBall(state, owner, t.x + t.vx * lead, t.y + t.vy * lead, BALL.passSpeed, 0);
    } else if (it.shootPower !== undefined && it.shootPower !== null) {
      const power = clamp(it.shootPower, 0, 1);
      const goal = attackGoal(owner.team);
      const aimY = it.aimY !== null && it.aimY !== undefined
        ? it.aimY
        : CENTER.y + (state.rng.next() - 0.5) * GOAL.mouth * (0.55 + power * 0.75);
      const aimX = it.aimX !== null && it.aimX !== undefined ? it.aimX : goal.x;
      const speed = BALL.shotMin + (BALL.shotMax - BALL.shotMin) * power;
      state.stats.shots[owner.team]++;
      owner.form = Math.min(9.9, owner.form + 0.1);
      swingMomentum(state, owner.team, 9 + power * 12);
      say(state, power > 0.72 ? `${owner.name} lets fly from distance!` : `${owner.name} shoots!`, owner.team);
      kickBall(state, owner, aimX, aimY, speed, 90 + power * 260);
      state.charge = null;
    }
  } else {
    stepBallFlight(state, dt, false);
  }

  updateActive(state);
}

function stepBallFlight(state, dt, celebrating) {
  const ball = state.ball;
  ball.looseT += dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 900 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; ball.vx *= 0.82; ball.vy *= 0.82; }
  }
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > 0 && ball.z === 0) {
    const ns = Math.max(0, sp - BALL.friction * dt);
    ball.vx *= ns / sp; ball.vy *= ns / sp;
  }
  ball.spin += sp * dt * 0.05;
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();
  if (celebrating) {
    // Let it nestle in the net, not through it.
    ball.vx *= 0.82; ball.vy *= 0.82;
    ball.x = clamp(ball.x, PITCH.x - GOAL.depth + 8, PITCH.x + PITCH.w + GOAL.depth - 8);
    return;
  }

  // Posts.
  for (const ti of [0, 1]) {
    const g = goalMouth(ti);
    for (const py of [g.top, g.bottom]) {
      const dx = ball.x - g.x, dy = ball.y - py;
      const d = Math.hypot(dx, dy);
      if (d < BALL_R + 5 && d > 0.01) {
        const nx = dx / d, ny = dy / d;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 1.7 * dot * nx; ball.vy -= 1.7 * dot * ny;
          ball.x = g.x + nx * (BALL_R + 5); ball.y = py + ny * (BALL_R + 5);
          say(state, 'Off the post! So close!', ball.lastTouch);
          swingMomentum(state, ball.lastTouch, 8);
          state.events.push({ type: 'post' });
        }
      }
    }
  }

  // Goal? Crossed a goal line inside the mouth, under the bar.
  for (const ti of [0, 1]) {
    const g = goalMouth(ti);
    const crossed = ti === 0 ? ball.x < g.x - 4 : ball.x > g.x + 4;
    if (crossed && ball.y > g.top + 4 && ball.y < g.bottom - 4 && ball.z < 48) {
      onGoal(state, 1 - ti);
      return;
    }
  }

  // Out of play.
  if (ball.y < PITCH.y - 6 || ball.y > PITCH.y + PITCH.h + 6) {
    const awarded = 1 - ball.lastTouch;
    restartBall(state, awarded, clamp(ball.x, PITCH.x + 30, PITCH.x + PITCH.w - 30),
      ball.y < PITCH.y ? PITCH.y + 14 : PITCH.y + PITCH.h - 14, 'THROW-IN');
    return;
  }
  if (ball.x < PITCH.x - GOAL.depth - 8 || ball.x > PITCH.x + PITCH.w + GOAL.depth + 8) {
    const defending = ball.x < CENTER.x ? 0 : 1;
    if (ball.lastTouch === defending) {
      const cx = defending === 0 ? PITCH.x + 18 : PITCH.x + PITCH.w - 18;
      const cy = ball.y < CENTER.y ? PITCH.y + 18 : PITCH.y + PITCH.h - 18;
      restartBall(state, 1 - defending, cx, cy, 'CORNER');
    } else {
      const gk = state.players.find((p) => p.team === defending && p.role === 'GK');
      gk.x = defending === 0 ? PITCH.x + 44 : PITCH.x + PITCH.w - 44;
      gk.y = CENTER.y;
      state.ball.owner = gk; state.ball.lastTouch = defending;
      state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0;
      showBanner(state, 'GOAL KICK', TEAMS[defending].name + ' ball', 1.1);
      state.events.push({ type: 'whistle-short' });
    }
    return;
  }

  // Pickup / interception / save.
  if (ball.looseT > 0.12) {
    for (const p of state.players) {
      const reach = p.role === 'GK' ? 40 : BALL.controlR;
      if (Math.hypot(p.x - ball.x, p.y - ball.y) < reach && ball.z < 40) {
        const speed = Math.hypot(ball.vx, ball.vy);
        if (p.role === 'GK' && speed > 380 && p.team !== ball.lastTouch) {
          // A strong shot: the keeper parries it away unless it is straight at him.
          const straight = Math.abs(ball.y - p.y) < 16;
          if (!straight && state.rng.next() < 0.55) {
            ball.vx = -ball.vx * 0.35 + state.rng.range(-60, 60);
            ball.vy = (ball.y < p.y ? -1 : 1) * state.rng.range(180, 300);
            ball.looseT = 0; ball.lastTouch = p.team;
            p.diveT = 0.5; p.diveDir = ball.y < p.y ? -1 : 1;
            state.stats.saves[p.team]++;
            state.stats.onTarget[ball.lastTouch]++;
            p.form = Math.min(9.9, p.form + 0.35);
            swingMomentum(state, p.team, 16);
            say(state, `SAVED! ${p.name} tips it round the post!`, p.team);
            showBanner(state, 'SAVED!', `${p.name} tips it away`, 1.2);
            state.events.push({ type: 'save' });
            return;
          }
        }
        ball.owner = p; ball.lastTouch = p.team; ball.z = 0; ball.vz = 0;
        if (p.role === 'GK') state.events.push({ type: 'catch' });
        return;
      }
    }
  }
}

function updateActive(state) {
  const reds = state.players.filter((p) => p.team === 0 && p.role !== 'GK');
  if (state.ball.owner && state.ball.owner.team === 0) {
    state.active = state.ball.owner;
    return;
  }
  let best = null, bestD = 1e9;
  for (const p of reds) {
    const d = dist(p, state.ball);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (!state.active || state.active.team !== 0 || dist(state.active, state.ball) > bestD + 46) {
    state.active = best;
  }
}

export function clockText(state) {
  const s = Math.floor(state.clock);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
