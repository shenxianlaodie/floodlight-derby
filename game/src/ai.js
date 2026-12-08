// Decisions: the human's intent for the active red player, and simple,
// readable AI for everyone else — shape-holding, pressing, runs off the
// ball, a carrier who dribbles, passes under pressure and shoots, and
// keepers who track the ball and dive.

import { PITCH, GOAL, CENTER, TEAMS } from './config.js';
import { attackGoal, goalMouth } from './world.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function toward(p, x, y, arrive = 14) {
  const dx = x - p.x, dy = y - p.y;
  const d = Math.hypot(dx, dy);
  if (d < arrive) return { moveX: 0, moveY: 0 };
  const scale = Math.min(1, d / 70);
  return { moveX: (dx / d) * scale, moveY: (dy / d) * scale };
}

function nearest(state, teamIdx, x, y, skipGk = true) {
  let best = null, bestD = 1e9;
  for (const p of state.players) {
    if (p.team !== teamIdx || (skipGk && p.role === 'GK')) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

/** The pass the human asked for: best teammate ahead of the facing/aim line. */
function humanPassTarget(state, carrier, human) {
  let best = null, bestScore = -1e9;
  for (const p of state.players) {
    if (p.team !== carrier.team || p === carrier || p.role === 'GK') continue;
    let score = (p.x - carrier.x) * TEAMS[carrier.team].dir; // prefer forward
    if (human.aimX !== null && human.aimX !== undefined) {
      score -= Math.hypot(p.x - human.aimX, p.y - human.aimY) * 1.6;
    } else {
      score -= Math.abs(p.y - carrier.y) * 0.4;
    }
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

export function decideIntents(state, human, dt) {
  const intents = new Map();
  const ball = state.ball;
  const owner = ball.owner;

  for (const p of state.players) {
    const team = TEAMS[p.team];
    const it = { moveX: 0, moveY: 0, sprint: false, tackle: false };
    intents.set(p, it);
    p.holdT = owner === p ? (p.holdT || 0) + dt : 0;
    p.decideT = Math.max(0, (p.decideT || 0) - dt);

    // The human drives the active red player.
    if (p === state.active && state.phase === 'play') {
      it.moveX = human.moveX; it.moveY = human.moveY; it.sprint = human.sprint;
      if (owner === p) {
        if (human.pass) it.passTo = humanPassTarget(state, p, human);
        if (human.shootHeld) state.charge = Math.min(1, (state.charge || 0) + dt / 0.75);
        if (human.shootReleased && state.charge !== null) {
          it.shootPower = Math.max(0.18, state.charge);
          it.aimX = human.aimX; it.aimY = human.aimY;
        }
      } else {
        if (human.pass) it.tackle = true; // pass key lunges when defending
        state.charge = null;
      }
      continue;
    }

    if (state.phase !== 'play') continue;

    // --- goalkeeper ---
    if (p.role === 'GK') {
      const g = goalMouth(p.team);
      const lineX = g.x + team.dir * 30;
      if (owner === p) {
        if (p.holdT > 0.9) {
          const mates = state.players.filter((q) => q.team === p.team && q.role === 'MID');
          it.passTo = mates[Math.floor(state.rng.next() * mates.length)];
        }
        continue;
      }
      const ballComing = !owner && Math.sign(ball.vx) === -team.dir && Math.abs(ball.x - g.x) < 340;
      const targetY = clamp(ball.y, g.top - 26, g.bottom + 26);
      const move = toward(p, lineX, targetY, 4);
      it.moveX = move.moveX; it.moveY = move.moveY;
      it.sprint = ballComing; // dive speed across the mouth
      if (ballComing && Math.abs(ball.y - p.y) > 34) { p.diveT = 0.45; p.diveDir = ball.y < p.y ? -1 : 1; }
      continue;
    }

    // --- carrier (AI) ---
    if (owner === p) {
      const goal = attackGoal(p.team);
      const distGoal = Math.hypot(goal.x - p.x, CENTER.y - p.y);
      const presser = nearest(state, 1 - p.team, p.x, p.y);
      const pressDist = presser ? Math.hypot(presser.x - p.x, presser.y - p.y) : 999;
      if (distGoal < 330 && p.decideT <= 0) {
        it.shootPower = clamp(0.45 + (330 - distGoal) / 420, 0.45, 0.95);
        it.aimY = CENTER.y + (state.rng.next() - 0.5) * GOAL.mouth * 0.8;
        p.decideT = 1.2;
        continue;
      }
      if (pressDist < 64 && p.decideT <= 0) {
        // Under pressure: lay it off to the most open teammate.
        let best = null, bestScore = -1e9;
        for (const q of state.players) {
          if (q.team !== p.team || q === p || q.role === 'GK') continue;
          const opp = nearest(state, 1 - p.team, q.x, q.y);
          const open = opp ? Math.hypot(opp.x - q.x, opp.y - q.y) : 300;
          const score = open + (q.x - p.x) * team.dir * 0.7;
          if (score > bestScore) { bestScore = score; best = q; }
        }
        if (best) { it.passTo = best; p.decideT = 0.8; continue; }
      }
      // Dribble: head for goal, veering away from the nearest defender.
      let tx = goal.x, ty = CENTER.y + clamp(p.y - CENTER.y, -120, 120) * 0.4;
      if (presser && pressDist < 110) {
        tx += (p.x - presser.x) * 0.8;
        ty += (p.y - presser.y) * 1.1;
      }
      const move = toward(p, tx, ty, 6);
      it.moveX = move.moveX; it.moveY = move.moveY;
      it.sprint = pressDist > 90 && distGoal > 260;
      continue;
    }

    // --- off the ball ---
    const myTeamHasBall = owner && owner.team === p.team;
    const shapeShift = clamp((ball.x - CENTER.x) * 0.34, -190, 190);
    let tx = p.homeX + shapeShift;
    let ty = p.homeY + (ball.y - CENTER.y) * 0.16;

    if (!owner) {
      // Loose ball: the nearest of each team goes for it.
      const chaser = nearest(state, p.team, ball.x, ball.y);
      if (chaser === p && Math.hypot(ball.x - p.x, ball.y - p.y) < 420) {
        const move = toward(p, ball.x + ball.vx * 0.25, ball.y + ball.vy * 0.25, 4);
        it.moveX = move.moveX; it.moveY = move.moveY; it.sprint = true;
        continue;
      }
    } else if (myTeamHasBall) {
      // Support: forwards run beyond the ball, midfield offers an angle.
      if (p.role === 'FWD') { tx = Math.max(tx, ball.x + team.dir * 150); ty = p.homeY; }
      if (p.role === 'MID') tx = ball.x - team.dir * 60;
    } else {
      // Defending: nearest presses the carrier, the rest drop goal-side.
      const presser = nearest(state, p.team, owner.x, owner.y);
      const second = state.players
        .filter((q) => q.team === p.team && q.role !== 'GK' && q !== presser)
        .sort((a, b) => Math.hypot(a.x - owner.x, a.y - owner.y) - Math.hypot(b.x - owner.x, b.y - owner.y))[0];
      if (presser === p || (second === p && Math.hypot(owner.x - p.x, owner.y - p.y) < 190)) {
        const move = toward(p, owner.x, owner.y, 20);
        it.moveX = move.moveX; it.moveY = move.moveY; it.sprint = true;
        it.tackle = Math.hypot(owner.x - p.x, owner.y - p.y) < 40;
        continue;
      }
      tx = p.homeX + shapeShift * 0.7 - team.dir * 30;
    }
    tx = clamp(tx, PITCH.x + 24, PITCH.x + PITCH.w - 24);
    ty = clamp(ty, PITCH.y + 24, PITCH.y + PITCH.h - 24);
    const move = toward(p, tx, ty, 12);
    it.moveX = move.moveX; it.moveY = move.moveY;
    it.sprint = Math.hypot(tx - p.x, ty - p.y) > 210;
  }
  return intents;
}
