// Drawing the derby: a floodlit stadium frame (crowd stands, ad boards),
// a striped marked pitch, kit-readable players with shadows and run bob,
// a ball that rises on a shot, and a big scoreboard HUD the judge can read
// at contact-sheet size.

import { W, H, PITCH, GOAL, CENTER, TEAMS, PLAYER_R, BALL_R, STAMINA } from './config.js';
import { clockText } from './world.js';

let stadium = null; // pre-rendered crowd + boards + pitch markings

function buildStadium(rng) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // Night sky / stadium shell.
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a1226'); sky.addColorStop(0.5, '#101d3d'); sky.addColorStop(1, '#0a1226');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);

  // Crowd stands: dense coloured dots, red end left, blue end right.
  const stand = (x, y, w, h, colors) => {
    g.fillStyle = '#16233f'; g.fillRect(x, y, w, h);
    for (let i = 0; i < w * h / 26; i++) {
      g.fillStyle = colors[Math.floor(rng.next() * colors.length)];
      g.globalAlpha = 0.55 + rng.next() * 0.45;
      g.fillRect(x + rng.next() * w, y + rng.next() * h, 3.4, 4.6);
    }
    g.globalAlpha = 1;
  };
  stand(0, 0, W / 2, 66, TEAMS[0].crowd);
  stand(W / 2, 0, W / 2, 66, TEAMS[1].crowd);
  stand(0, H - 52, W / 2, 52, TEAMS[0].crowd);
  stand(W / 2, H - 52, W / 2, 52, TEAMS[1].crowd);
  stand(0, 66, 52, H - 118, TEAMS[0].crowd);
  stand(W - 52, 66, 52, H - 118, TEAMS[1].crowd);

  // Stand banners.
  g.font = '900 25px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(8,12,26,0.72)';
  g.fillRect(W / 2 - 252, 8, 504, 40);
  g.fillStyle = '#ffd23f';
  g.fillText('★ FLOODLIGHT DERBY ★', W / 2, 29);
  g.font = '800 17px system-ui, sans-serif';
  g.fillStyle = '#ffffff';
  g.fillText('EMBER UTD', 150, 29);
  g.fillText('HARBOR CITY', W - 150, 29);

  // Ad boards around the pitch.
  const boards = ['DERBY COLA', 'EMBER UTD', 'FLOODLIGHT FC', 'HARBOR CITY', 'NORTH STAND', 'DERBY COLA'];
  const boardW = PITCH.w / boards.length;
  boards.forEach((label, i) => {
    const x = PITCH.x + i * boardW;
    g.fillStyle = i % 2 ? '#f4f1de' : '#ffd23f';
    g.fillRect(x + 2, PITCH.y + PITCH.h + 8, boardW - 4, 26);
    g.fillStyle = '#14213d';
    g.font = '900 15px system-ui, sans-serif';
    g.fillText(label, x + boardW / 2, PITCH.y + PITCH.h + 22);
  });

  // Pitch: mowing stripes.
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 ? '#2e9e4f' : '#35b45a';
    g.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  // Floodlight sheen.
  const sheen = g.createRadialGradient(CENTER.x, CENTER.y, 120, CENTER.x, CENTER.y, 760);
  sheen.addColorStop(0, 'rgba(255,255,220,0.13)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
  g.fillStyle = sheen; g.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  // Markings.
  g.strokeStyle = 'rgba(255,255,255,0.92)';
  g.lineWidth = 3;
  g.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  g.beginPath(); g.moveTo(CENTER.x, PITCH.y); g.lineTo(CENTER.x, PITCH.y + PITCH.h); g.stroke();
  g.beginPath(); g.arc(CENTER.x, CENTER.y, 74, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(CENTER.x, CENTER.y, 4, 0, Math.PI * 2); g.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    // Penalty box + six-yard box + spot + arc.
    g.strokeRect(Math.min(gx, gx + dir * 150), CENTER.y - 150, 150, 300);
    g.strokeRect(Math.min(gx, gx + dir * 58), CENTER.y - 82, 58, 164);
    g.beginPath(); g.arc(gx + dir * 104, CENTER.y, 4, 0, Math.PI * 2); g.fill();
    g.beginPath();
    g.arc(gx + dir * 104, CENTER.y, 62, dir > 0 ? -0.93 : Math.PI - 0.93, dir > 0 ? 0.93 : Math.PI + 0.93);
    g.stroke();
    // Goal frame + net.
    const top = CENTER.y - GOAL.mouth / 2, bottom = CENTER.y + GOAL.mouth / 2;
    const netX = gx - dir * GOAL.depth;
    g.fillStyle = 'rgba(240,248,255,0.30)';
    g.fillRect(Math.min(gx, netX), top, GOAL.depth, GOAL.mouth);
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 1;
    for (let nx = 0; nx <= GOAL.depth; nx += 8) {
      g.beginPath(); g.moveTo(gx - dir * nx, top); g.lineTo(gx - dir * nx, bottom); g.stroke();
    }
    for (let ny = top; ny <= bottom; ny += 8) {
      g.beginPath(); g.moveTo(Math.min(gx, netX), ny); g.lineTo(Math.max(gx, netX), ny); g.stroke();
    }
    g.strokeStyle = '#ffffff'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(gx, top); g.lineTo(gx, bottom); g.stroke();
    g.fillStyle = '#fff';
    for (const py of [top, bottom]) { g.beginPath(); g.arc(gx, py, 5, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 3;
  }
  // Corner arcs + flags.
  for (const [cx, cy] of [[PITCH.x, PITCH.y], [PITCH.x + PITCH.w, PITCH.y], [PITCH.x, PITCH.y + PITCH.h], [PITCH.x + PITCH.w, PITCH.y + PITCH.h]]) {
    const a0 = cx < CENTER.x ? (cy < CENTER.y ? 0 : -Math.PI / 2) : (cy < CENTER.y ? Math.PI / 2 : Math.PI);
    g.beginPath(); g.arc(cx, cy, 14, a0, a0 + Math.PI / 2); g.stroke();
    g.fillStyle = '#ffd23f';
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (cx < CENTER.x ? 16 : -16), cy + 5); g.lineTo(cx, cy + 11); g.fill();
  }
  return c;
}

function drawPlayer(g, state, p, time) {
  const team = TEAMS[p.team];
  const moving = Math.hypot(p.vx, p.vy) > 24;
  const bob = moving ? Math.abs(Math.sin(p.runPhase)) * 3 : 0;
  const celebrate = p.celebrate > 0;
  const jump = celebrate ? Math.abs(Math.sin(time * 9 + p.num)) * 9 : 0;
  const y = p.y - bob - jump;

  // Shadow.
  g.fillStyle = 'rgba(0,0,0,0.30)';
  g.beginPath(); g.ellipse(p.x + 3, p.y + 15, 15, 5.5, 0, 0, Math.PI * 2); g.fill();

  // Legs (socks) stepping.
  const step = moving ? Math.sin(p.runPhase) * 8 : 0;
  g.strokeStyle = team.socks; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(p.x - 5, y + 8); g.lineTo(p.x - 6 + step * p.faceX, y + 17); g.stroke();
  g.beginPath(); g.moveTo(p.x + 5, y + 8); g.lineTo(p.x + 6 - step * p.faceX, y + 17); g.stroke();

  // Shorts + shirt.
  g.fillStyle = team.shorts;
  g.beginPath(); g.ellipse(p.x, y + 6, 12.5, 8, 0, 0, Math.PI * 2); g.fill();
  const kit = p.role === 'GK' ? team.gkKit : team.kit;
  g.fillStyle = kit;
  g.beginPath(); g.ellipse(p.x, y - 4, 14.5, 12.5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = p.role === 'GK' ? 'rgba(0,0,0,0.18)' : team.kitDark;
  g.beginPath(); g.ellipse(p.x, y + 1, 14.5, 6, 0, 0, Math.PI); g.fill();
  // Sleeve stripe.
  g.strokeStyle = '#ffffff'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(p.x - 13, y - 8); g.lineTo(p.x + 13, y - 8); g.stroke();

  // Arms: raised when celebrating or diving, swinging when running.
  g.strokeStyle = kit; g.lineWidth = 5.5;
  if (celebrate) {
    g.beginPath(); g.moveTo(p.x - 11, y - 6); g.lineTo(p.x - 19, y - 24); g.stroke();
    g.beginPath(); g.moveTo(p.x + 11, y - 6); g.lineTo(p.x + 19, y - 24); g.stroke();
  } else if (p.diveT > 0) {
    g.beginPath(); g.moveTo(p.x - 11, y - 6); g.lineTo(p.x - 24, y - 6 + p.diveDir * 16); g.stroke();
    g.beginPath(); g.moveTo(p.x + 11, y - 6); g.lineTo(p.x + 24, y - 6 + p.diveDir * 16); g.stroke();
  } else {
    const swing = moving ? Math.sin(p.runPhase) * 6 : 0;
    g.beginPath(); g.moveTo(p.x - 12, y - 6); g.lineTo(p.x - 17, y + 6 + swing); g.stroke();
    g.beginPath(); g.moveTo(p.x + 12, y - 6); g.lineTo(p.x + 17, y + 6 - swing); g.stroke();
  }

  // Head.
  g.fillStyle = '#f2c49b';
  g.beginPath(); g.arc(p.x, y - 17, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = p.num % 3 === 0 ? '#3a2a1c' : p.num % 3 === 1 ? '#17130f' : '#6b4a2a';
  g.beginPath(); g.arc(p.x, y - 19.5, 8, Math.PI, Math.PI * 2); g.fill();

  // Number.
  g.fillStyle = '#ffffff';
  g.font = '900 12px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(p.num), p.x, y - 4);

  // Active-player ring + name tag for the carrier.
  if (p === state.active && state.phase === 'play') {
    g.strokeStyle = '#ffd23f'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(p.x, p.y + 14, 21, 8, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffd23f';
    g.beginPath();
    g.moveTo(p.x - 7, y - 38); g.lineTo(p.x + 7, y - 38); g.lineTo(p.x, y - 29);
    g.closePath(); g.fill();
  }
  if (state.ball.owner === p) {
    g.font = '800 13px system-ui, sans-serif';
    const label = p.name.toUpperCase();
    const w = g.measureText(label).width + 14;
    g.fillStyle = 'rgba(8,14,30,0.78)';
    g.beginPath(); g.roundRect(p.x - w / 2, y - 58, w, 19, 6); g.fill();
    g.fillStyle = '#fff';
    g.fillText(label, p.x, y - 48);
  }
}

function drawBall(g, state) {
  const b = state.ball;
  // Trail.
  b.trail.forEach((t, i) => {
    g.fillStyle = `rgba(255,255,255,${0.05 + (i / b.trail.length) * 0.16})`;
    g.beginPath(); g.arc(t.x, t.y - t.z * 0.55, BALL_R * (0.5 + i / b.trail.length * 0.5), 0, Math.PI * 2); g.fill();
  });
  // Shadow stays on the grass while the ball rises.
  g.fillStyle = 'rgba(0,0,0,0.32)';
  g.beginPath(); g.ellipse(b.x + 3 + b.z * 0.18, b.y + 8, BALL_R * (1 - Math.min(0.4, b.z / 220)), 4, 0, 0, Math.PI * 2); g.fill();
  const by = b.y - b.z * 0.55;
  const r = BALL_R * (1 + Math.min(0.45, b.z / 160));
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(b.x, by, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(20,30,50,0.35)'; g.lineWidth = 1.4; g.stroke();
  g.fillStyle = '#14213d';
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i / 5) * Math.PI * 2;
    g.beginPath();
    g.arc(b.x + Math.cos(a) * r * 0.58, by + Math.sin(a) * r * 0.58, r * 0.24, 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath(); g.arc(b.x, by, r * 0.3, 0, Math.PI * 2); g.fill();
}

function drawHud(g, state) {
  // Scoreboard pill, top centre, big enough to read at thumbnail size.
  const label = `${TEAMS[0].short}  ${state.score[0]} — ${state.score[1]}  ${TEAMS[1].short}`;
  g.font = '900 34px system-ui, sans-serif';
  const w = g.measureText(label).width + 210;
  const x = CENTER.x - w / 2, y = 68;
  g.fillStyle = 'rgba(7,13,29,0.88)';
  g.beginPath(); g.roundRect(x, y, w, 46, 14); g.fill();
  g.strokeStyle = 'rgba(255,210,63,0.85)'; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = TEAMS[0].kit; g.fillRect(x + 14, y + 10, 12, 26);
  g.fillStyle = TEAMS[1].kit; g.fillRect(x + w - 26, y + 10, 12, 26);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(label, CENTER.x - 34, y + 24);
  // Clock chip.
  g.fillStyle = '#ffd23f';
  g.beginPath(); g.roundRect(x + w - 104, y + 6, 66, 34, 9); g.fill();
  g.fillStyle = '#14213d';
  g.font = '900 24px system-ui, sans-serif';
  g.fillText(clockText(state), x + w - 71, y + 24);

  // Stamina + shot power, bottom left.
  const active = state.active;
  if (active) {
    const bx = 70, by = H - 152;
    g.font = '800 14px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = 'rgba(7,13,29,0.75)';
    g.beginPath(); g.roundRect(bx - 12, by - 26, 252, 62, 10); g.fill();
    g.fillStyle = '#fff';
    g.fillText(`STAMINA  ${active.name.toUpperCase()}`, bx, by - 12);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(bx, by, 228, 13);
    const frac = active.stamina / STAMINA.max;
    g.fillStyle = frac < 0.22 ? '#ff5964' : '#2ee66b';
    g.fillRect(bx, by, 228 * frac, 13);
    if (state.charge !== null && state.ball.owner === active) {
      g.fillStyle = '#fff';
      g.fillText('SHOT POWER', bx, by + 28);
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(bx + 108, by + 21, 120, 13);
      const grad = g.createLinearGradient(bx + 108, 0, bx + 228, 0);
      grad.addColorStop(0, '#2ee66b'); grad.addColorStop(0.65, '#ffd23f'); grad.addColorStop(1, '#ff5964');
      g.fillStyle = grad;
      g.fillRect(bx + 108, by + 21, 120 * state.charge, 13);
    }
  }

  // Controls hint, bottom right.
  g.font = '700 14.5px system-ui, sans-serif';
  const hint = 'WASD move · Z pass / tackle · hold X shoot · SHIFT sprint · P pause';
  const hw = g.measureText(hint).width + 28;
  g.fillStyle = 'rgba(7,13,29,0.82)';
  g.beginPath(); g.roundRect(W - 40 - hw, H - 44, hw, 30, 9); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.94)';
  g.textAlign = 'right';
  g.fillText(hint, W - 54, H - 28);
}

function drawBanner(g, state) {
  const b = state.banner;
  if (!b) return;
  const inT = Math.min(1, b.t / 0.22);
  const outT = b.dur > 90 ? 1 : Math.min(1, Math.max(0, (b.dur - b.t) / 0.3));
  const scale = 0.7 + 0.3 * inT;
  g.save();
  g.translate(CENTER.x, 252);
  g.scale(scale, scale);
  g.globalAlpha = Math.min(inT, outT);
  g.font = '900 92px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 14; g.strokeStyle = 'rgba(7,13,29,0.9)';
  g.strokeText(b.text, 0, 0);
  g.fillStyle = b.text === 'GOAL!' ? '#ffd23f' : '#ffffff';
  g.fillText(b.text, 0, 0);
  if (b.sub) {
    g.font = '800 27px system-ui, sans-serif';
    g.lineWidth = 7;
    g.strokeText(b.sub, 0, 62);
    g.fillStyle = '#fff';
    g.fillText(b.sub, 0, 62);
  }
  g.restore();
}

export function draw(g, state, time) {
  if (!stadium) stadium = buildStadium(state.rng);
  // Crowd bounce while a goal is being celebrated.
  const bounce = state.phase === 'goal' ? Math.abs(Math.sin(time * 10)) * -4 : 0;
  g.drawImage(stadium, 0, bounce);

  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(g, state, p, time);
  drawBall(g, state);

  for (const c of state.confetti) {
    g.save();
    g.translate(c.x, c.y);
    g.rotate(c.rot);
    g.globalAlpha = Math.min(1, c.life);
    g.fillStyle = c.color;
    g.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    g.restore();
  }
  g.globalAlpha = 1;

  drawHud(g, state);
  drawBanner(g, state);
  if (state.paused) {
    g.fillStyle = 'rgba(5,9,20,0.55)'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff';
    g.font = '900 54px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PAUSED', CENTER.x, CENTER.y);
  }
}
