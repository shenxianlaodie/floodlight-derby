// Drawing the derby: a floodlit stadium frame (four light towers throwing
// beams over a striped pitch, tifo banners, flag rows, ad boards), big
// kit-readable players with name tags, a ball with a glowing trail, and a
// broadcast HUD — scoreboard with momentum bar, live match stats, stamina
// and shot power, and a commentary ticker — all readable at contact-sheet
// size, because that is how the match is first seen.

import { W, H, PITCH, GOAL, CENTER, TEAMS, BALL_R, STAMINA } from './config.js';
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
    for (let i = 0; i < w * h / 17; i++) {
      g.fillStyle = colors[Math.floor(rng.next() * colors.length)];
      g.globalAlpha = 0.55 + rng.next() * 0.45;
      g.fillRect(x + rng.next() * w, y + rng.next() * h, 3.8, 5.2);
    }
    g.globalAlpha = 1;
  };
  stand(0, 0, W / 2, 66, TEAMS[0].crowd);
  stand(W / 2, 0, W / 2, 66, TEAMS[1].crowd);
  stand(0, H - 52, W / 2, 52, TEAMS[0].crowd);
  stand(W / 2, H - 52, W / 2, 52, TEAMS[1].crowd);
  stand(0, 66, 52, H - 118, TEAMS[0].crowd);
  stand(W - 52, 66, 52, H - 118, TEAMS[1].crowd);

  // Tifo banners held up in the top stand, one per end.
  const tifo = (cx, text, bg, fg) => {
    g.fillStyle = bg;
    g.beginPath(); g.roundRect(cx - 128, 40, 256, 24, 4); g.fill();
    g.fillStyle = fg;
    g.font = '900 17px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, cx, 53);
  };
  tifo(210, '★ EMBER TILL WE DIE ★', '#9e1428', '#ffffff');
  tifo(W - 210, '★ HARBOR NEVER SINK ★', '#123f8f', '#ffffff');

  // Stand banners.
  g.font = '900 27px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(8,12,26,0.78)';
  g.fillRect(W / 2 - 262, 6, 524, 42);
  g.strokeStyle = 'rgba(255,210,63,0.6)'; g.lineWidth = 2;
  g.strokeRect(W / 2 - 262, 6, 524, 42);
  g.fillStyle = '#ffd23f';
  g.fillText('★ FLOODLIGHT DERBY ★', W / 2, 28);
  g.font = '900 19px system-ui, sans-serif';
  g.fillStyle = '#ffffff';
  g.fillText('EMBER UTD', 205, 20);
  g.fillText('HARBOR CITY', W - 205, 20);

  // Flag rows along the front of the top and bottom stands.
  for (let x = 14; x < W - 10; x += 34) {
    const team = x < W / 2 ? 0 : 1;
    g.fillStyle = TEAMS[team].kit;
    g.beginPath(); g.moveTo(x, 66); g.lineTo(x + 20, 70); g.lineTo(x, 76); g.fill();
    g.fillStyle = x % 68 < 34 ? '#ffd23f' : '#ffffff';
    g.beginPath(); g.moveTo(x, H - 52); g.lineTo(x + 20, H - 48); g.lineTo(x, H - 42); g.fill();
  }

  // Ad boards top and bottom of the pitch.
  const boards = ['DERBY COLA', 'EMBER UTD', 'FLOODLIGHT FC', 'HARBOR CITY', 'NORTH STAND', 'DERBY COLA'];
  const boardW = PITCH.w / boards.length;
  boards.forEach((label, i) => {
    const x = PITCH.x + i * boardW;
    for (const by of [PITCH.y - 34, PITCH.y + PITCH.h + 8]) {
      g.fillStyle = i % 2 ? '#f4f1de' : '#ffd23f';
      g.fillRect(x + 2, by, boardW - 4, 26);
      g.fillStyle = '#14213d';
      g.font = '900 15px system-ui, sans-serif';
      g.fillText(label, x + boardW / 2, by + 14);
    }
  });

  // Pitch: mowing stripes both ways (checker sheen), worn patches.
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 ? '#2b9a4b' : '#37b95e';
    g.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  for (let j = 0; j < 7; j++) {
    if (j % 2) continue;
    g.fillStyle = 'rgba(255,255,255,0.045)';
    g.fillRect(PITCH.x, PITCH.y + (PITCH.h / 7) * j, PITCH.w, PITCH.h / 7);
  }
  g.fillStyle = 'rgba(146,110,62,0.20)';
  for (const [wx, wy, wr] of [[PITCH.x + 70, CENTER.y, 66], [PITCH.x + PITCH.w - 70, CENTER.y, 66], [CENTER.x, CENTER.y, 52]]) {
    g.beginPath(); g.ellipse(wx, wy, wr, wr * 0.55, 0, 0, Math.PI * 2); g.fill();
  }
  // Centre-circle derby crest.
  g.fillStyle = 'rgba(255,210,63,0.16)';
  g.beginPath(); g.arc(CENTER.x, CENTER.y, 74, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.20)';
  g.font = '900 30px system-ui, sans-serif';
  g.fillText('★', CENTER.x, CENTER.y - 26);
  g.font = '900 15px system-ui, sans-serif';
  g.fillText('DERBY', CENTER.x, CENTER.y + 34);

  // Floodlight sheen.
  const sheen = g.createRadialGradient(CENTER.x, CENTER.y, 120, CENTER.x, CENTER.y, 760);
  sheen.addColorStop(0, 'rgba(255,255,220,0.14)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.17)');
  g.fillStyle = sheen; g.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  // Markings.
  g.strokeStyle = 'rgba(255,255,255,0.94)';
  g.lineWidth = 3.5;
  g.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  g.beginPath(); g.moveTo(CENTER.x, PITCH.y); g.lineTo(CENTER.x, PITCH.y + PITCH.h); g.stroke();
  g.beginPath(); g.arc(CENTER.x, CENTER.y, 74, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(CENTER.x, CENTER.y, 4.5, 0, Math.PI * 2); g.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    g.strokeRect(Math.min(gx, gx + dir * 150), CENTER.y - 150, 150, 300);
    g.strokeRect(Math.min(gx, gx + dir * 58), CENTER.y - 82, 58, 164);
    g.beginPath(); g.arc(gx + dir * 104, CENTER.y, 4.5, 0, Math.PI * 2); g.fill();
    g.beginPath();
    g.arc(gx + dir * 104, CENTER.y, 62, dir > 0 ? -0.93 : Math.PI - 0.93, dir > 0 ? 0.93 : Math.PI + 0.93);
    g.stroke();
    // Goal frame + net.
    const top = CENTER.y - GOAL.mouth / 2, bottom = CENTER.y + GOAL.mouth / 2;
    const netX = gx - dir * GOAL.depth;
    g.fillStyle = 'rgba(240,248,255,0.34)';
    g.fillRect(Math.min(gx, netX), top, GOAL.depth, GOAL.mouth);
    g.strokeStyle = 'rgba(255,255,255,0.6)';
    g.lineWidth = 1.2;
    for (let nx = 0; nx <= GOAL.depth; nx += 8) {
      g.beginPath(); g.moveTo(gx - dir * nx, top); g.lineTo(gx - dir * nx, bottom); g.stroke();
    }
    for (let ny = top; ny <= bottom; ny += 8) {
      g.beginPath(); g.moveTo(Math.min(gx, netX), ny); g.lineTo(Math.max(gx, netX), ny); g.stroke();
    }
    g.strokeStyle = '#ffffff'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(gx, top); g.lineTo(gx, bottom); g.stroke();
    g.fillStyle = '#fff';
    for (const py of [top, bottom]) { g.beginPath(); g.arc(gx, py, 6, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,0.94)'; g.lineWidth = 3.5;
  }
  // Corner arcs + flags.
  for (const [cx, cy] of [[PITCH.x, PITCH.y], [PITCH.x + PITCH.w, PITCH.y], [PITCH.x, PITCH.y + PITCH.h], [PITCH.x + PITCH.w, PITCH.y + PITCH.h]]) {
    const a0 = cx < CENTER.x ? (cy < CENTER.y ? 0 : -Math.PI / 2) : (cy < CENTER.y ? Math.PI / 2 : Math.PI);
    g.beginPath(); g.arc(cx, cy, 15, a0, a0 + Math.PI / 2); g.stroke();
    g.fillStyle = '#ffd23f';
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (cx < CENTER.x ? 19 : -19), cy + 6); g.lineTo(cx, cy + 13); g.fill();
  }

  // Four floodlight towers: beams first (over the grass), then the masts.
  const towers = [[44, 40], [W - 44, 40], [44, H - 34], [W - 44, H - 34]];
  for (const [tx, ty] of towers) {
    const aimX = CENTER.x + (tx < CENTER.x ? -190 : 190);
    const aimY = CENTER.y + (ty < CENTER.y ? -70 : 70);
    const beam = g.createLinearGradient(tx, ty, aimX, aimY);
    beam.addColorStop(0, 'rgba(255,244,190,0.20)');
    beam.addColorStop(1, 'rgba(255,244,190,0)');
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(tx, ty);
    g.lineTo(aimX - 150, aimY + (ty < CENTER.y ? 130 : -130));
    g.lineTo(aimX + 150, aimY + (ty < CENTER.y ? -60 : 60));
    g.closePath(); g.fill();
  }
  for (const [tx, ty] of towers) {
    g.strokeStyle = '#2a3857'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(tx, ty + 34); g.lineTo(tx, ty); g.stroke();
    g.fillStyle = '#1b2947';
    g.beginPath(); g.roundRect(tx - 30, ty - 22, 60, 26, 5); g.fill();
    g.strokeStyle = 'rgba(255,210,63,0.75)'; g.lineWidth = 2; g.stroke();
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const lx = tx - 21 + i * 14, ly = ty - 15 + r * 12;
      const glow = g.createRadialGradient(lx, ly, 1, lx, ly, 17);
      glow.addColorStop(0, 'rgba(255,250,205,0.95)');
      glow.addColorStop(1, 'rgba(255,250,205,0)');
      g.fillStyle = glow;
      g.beginPath(); g.arc(lx, ly, 17, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fffbe8';
      g.beginPath(); g.arc(lx, ly, 4.4, 0, Math.PI * 2); g.fill();
    }
  }
  return c;
}

function drawPlayer(g, state, p, time) {
  const team = TEAMS[p.team];
  const moving = Math.hypot(p.vx, p.vy) > 24;
  const bob = moving ? Math.abs(Math.sin(p.runPhase)) * 4 : 0;
  const celebrate = p.celebrate > 0;
  const jump = celebrate ? Math.abs(Math.sin(time * 9 + p.num)) * 11 : 0;
  const y = p.y - bob - jump;

  // Shadow.
  g.fillStyle = 'rgba(0,0,0,0.32)';
  g.beginPath(); g.ellipse(p.x + 4, p.y + 20, 20, 7, 0, 0, Math.PI * 2); g.fill();

  // Legs (socks + boots) stepping.
  const step = moving ? Math.sin(p.runPhase) * 10 : 0;
  g.strokeStyle = team.socks; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(p.x - 7, y + 10); g.lineTo(p.x - 8 + step * p.faceX, y + 22); g.stroke();
  g.beginPath(); g.moveTo(p.x + 7, y + 10); g.lineTo(p.x + 8 - step * p.faceX, y + 22); g.stroke();
  g.fillStyle = '#14181f';
  g.beginPath(); g.ellipse(p.x - 8 + step * p.faceX, y + 24, 6, 3.4, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(p.x + 8 - step * p.faceX, y + 24, 6, 3.4, 0, 0, Math.PI * 2); g.fill();

  // Shorts + shirt with sash and trim.
  g.fillStyle = team.shorts;
  g.beginPath(); g.ellipse(p.x, y + 8, 16.5, 10.5, 0, 0, Math.PI * 2); g.fill();
  const kit = p.role === 'GK' ? team.gkKit : team.kit;
  g.fillStyle = kit;
  g.beginPath(); g.ellipse(p.x, y - 5, 19, 16.5, 0, 0, Math.PI * 2); g.fill();
  g.save();
  g.beginPath(); g.ellipse(p.x, y - 5, 19, 16.5, 0, 0, Math.PI * 2); g.clip();
  g.fillStyle = p.role === 'GK' ? 'rgba(0,0,0,0.22)' : team.kitDark;
  g.beginPath(); g.ellipse(p.x, y + 3, 19, 8, 0, 0, Math.PI); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.save(); g.translate(p.x, y - 5); g.rotate(-0.6); g.fillRect(-24, -3, 48, 6); g.restore();
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2.4;
  g.beginPath(); g.ellipse(p.x, y - 5, 19, 16.5, 0, 0, Math.PI * 2); g.stroke();

  // Arms: raised when celebrating or diving, swinging when running.
  g.strokeStyle = kit; g.lineWidth = 7;
  if (celebrate) {
    g.beginPath(); g.moveTo(p.x - 14, y - 8); g.lineTo(p.x - 25, y - 31); g.stroke();
    g.beginPath(); g.moveTo(p.x + 14, y - 8); g.lineTo(p.x + 25, y - 31); g.stroke();
  } else if (p.diveT > 0) {
    g.beginPath(); g.moveTo(p.x - 14, y - 8); g.lineTo(p.x - 32, y - 8 + p.diveDir * 20); g.stroke();
    g.beginPath(); g.moveTo(p.x + 14, y - 8); g.lineTo(p.x + 32, y - 8 + p.diveDir * 20); g.stroke();
  } else {
    const swing = moving ? Math.sin(p.runPhase) * 8 : 0;
    g.beginPath(); g.moveTo(p.x - 16, y - 8); g.lineTo(p.x - 22, y + 8 + swing); g.stroke();
    g.beginPath(); g.moveTo(p.x + 16, y - 8); g.lineTo(p.x + 22, y + 8 - swing); g.stroke();
  }
  // Gloves for keepers.
  if (p.role === 'GK') {
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(p.x - 23, y + 8, 5.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(p.x + 23, y + 8, 5.5, 0, Math.PI * 2); g.fill();
  }

  // Head.
  g.fillStyle = '#f2c49b';
  g.beginPath(); g.arc(p.x, y - 22, 10.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = p.num % 3 === 0 ? '#3a2a1c' : p.num % 3 === 1 ? '#17130f' : '#6b4a2a';
  g.beginPath(); g.arc(p.x, y - 25, 10.5, Math.PI, Math.PI * 2); g.fill();

  // Number, big enough to read on a contact sheet.
  g.fillStyle = '#ffffff';
  g.font = '900 16px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 3.5; g.strokeStyle = 'rgba(10,16,32,0.55)';
  g.strokeText(String(p.num), p.x, y - 5);
  g.fillText(String(p.num), p.x, y - 5);

  // Name tag under every player; the carrier's tag carries his form rating.
  const isCarrier = state.ball.owner === p;
  g.font = '800 12px system-ui, sans-serif';
  const label = isCarrier ? `${p.name.toUpperCase()} ★${p.form.toFixed(1)}` : p.name.toUpperCase();
  const w = g.measureText(label).width + 12;
  g.fillStyle = isCarrier ? 'rgba(7,13,29,0.88)' : 'rgba(7,13,29,0.55)';
  g.beginPath(); g.roundRect(p.x - w / 2, p.y + 27, w, 17, 6); g.fill();
  if (isCarrier) { g.strokeStyle = '#ffd23f'; g.lineWidth = 1.8; g.stroke(); }
  g.fillStyle = '#fff';
  g.fillText(label, p.x, p.y + 36);

  // Active-player ring + marker.
  if (p === state.active && state.phase === 'play') {
    g.strokeStyle = '#ffd23f'; g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(p.x, p.y + 18, 27, 10, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffd23f';
    g.beginPath();
    g.moveTo(p.x - 9, y - 50); g.lineTo(p.x + 9, y - 50); g.lineTo(p.x, y - 39);
    g.closePath(); g.fill();
  }
}

function drawBall(g, state) {
  const b = state.ball;
  const speed = Math.hypot(b.vx, b.vy);
  // Glowing trail, thicker the faster it travels.
  b.trail.forEach((t, i) => {
    const f = i / Math.max(1, b.trail.length);
    g.fillStyle = `rgba(255,240,180,${0.04 + f * 0.22})`;
    g.beginPath(); g.arc(t.x, t.y - t.z * 0.55, BALL_R * (0.45 + f * 0.65), 0, Math.PI * 2); g.fill();
  });
  // Shadow stays on the grass while the ball rises.
  g.fillStyle = 'rgba(0,0,0,0.34)';
  g.beginPath(); g.ellipse(b.x + 4 + b.z * 0.18, b.y + 10, BALL_R * (1 - Math.min(0.4, b.z / 220)), 5, 0, 0, Math.PI * 2); g.fill();
  const by = b.y - b.z * 0.55;
  const r = BALL_R * (1 + Math.min(0.5, b.z / 150));
  if (speed > 420 || b.z > 26) { // strike glow
    const glow = g.createRadialGradient(b.x, by, r * 0.4, b.x, by, r * 2.4);
    glow.addColorStop(0, 'rgba(255,230,150,0.55)');
    glow.addColorStop(1, 'rgba(255,230,150,0)');
    g.fillStyle = glow;
    g.beginPath(); g.arc(b.x, by, r * 2.4, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(b.x, by, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(20,30,50,0.4)'; g.lineWidth = 1.8; g.stroke();
  g.fillStyle = '#14213d';
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i / 5) * Math.PI * 2;
    g.beginPath();
    g.arc(b.x + Math.cos(a) * r * 0.58, by + Math.sin(a) * r * 0.58, r * 0.25, 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath(); g.arc(b.x, by, r * 0.31, 0, Math.PI * 2); g.fill();
}

/** Tactical overlays: pass lane, shot aim arrow, pressing markers. */
function drawOverlays(g, state, time) {
  const owner = state.ball.owner;
  if (state.phase !== 'play' || !owner) return;

  // Pressing opponents closing on the carrier get a red chevron + ring.
  for (const p of state.players) {
    if (p.team === owner.team || p.role === 'GK') continue;
    const d = Math.hypot(p.x - owner.x, p.y - owner.y);
    if (d > 155) continue;
    const pulse = 1 + Math.sin(time * 7 + p.num) * 0.12;
    g.strokeStyle = 'rgba(255,89,100,0.85)'; g.lineWidth = 2.6;
    g.setLineDash([6, 5]);
    g.beginPath(); g.ellipse(p.x, p.y + 18, 27 * pulse, 10 * pulse, 0, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#ff5964';
    g.font = '900 17px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('!', p.x, p.y - 52);
  }

  if (owner.team !== 0) return;
  // Best pass lane: dashed line to the most forward open teammate.
  let best = null, bestScore = -1e9;
  for (const p of state.players) {
    if (p.team !== 0 || p === owner || p.role === 'GK') continue;
    const score = (p.x - owner.x) - Math.abs(p.y - owner.y) * 0.4;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  if (best && state.charge === null) {
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3;
    g.setLineDash([9, 8]);
    g.beginPath(); g.moveTo(owner.x, owner.y); g.lineTo(best.x, best.y); g.stroke();
    g.setLineDash([]);
    g.strokeStyle = '#2ee66b'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(best.x, best.y + 18, 26, 10, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#2ee66b';
    g.font = '900 13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('PASS', best.x, best.y - 46);
  }

  // Shot aim arrow while charging: length and colour follow the power.
  if (state.charge !== null) {
    const b = state.ball;
    const len = 100 + state.charge * 230;
    const tx = Math.max(PITCH.x - 6, Math.min(PITCH.x + PITCH.w + 6, b.x + owner.faceX * len));
    const ty = Math.max(PITCH.y + 6, Math.min(PITCH.y + PITCH.h - 6, b.y + owner.faceY * len));
    const grad = g.createLinearGradient(b.x, b.y, tx, ty);
    grad.addColorStop(0, '#2ee66b'); grad.addColorStop(0.65, '#ffd23f'); grad.addColorStop(1, '#ff5964');
    g.strokeStyle = grad; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(tx, ty); g.stroke();
    const ang = Math.atan2(ty - b.y, tx - b.x);
    g.fillStyle = '#ff5964';
    g.beginPath();
    g.moveTo(tx + Math.cos(ang) * 20, ty + Math.sin(ang) * 20);
    g.lineTo(tx + Math.cos(ang + 2.55) * 17, ty + Math.sin(ang + 2.55) * 17);
    g.lineTo(tx + Math.cos(ang - 2.55) * 17, ty + Math.sin(ang - 2.55) * 17);
    g.closePath(); g.fill();
    // Charge arc around the carrier.
    g.strokeStyle = grad; g.lineWidth = 6;
    g.beginPath();
    g.arc(owner.x, owner.y - 4, 34, -Math.PI / 2, -Math.PI / 2 + state.charge * Math.PI * 2);
    g.stroke();
  }
}

function panel(g, x, y, w, h) {
  g.fillStyle = 'rgba(7,13,29,0.95)';
  g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill();
  g.strokeStyle = 'rgba(255,210,63,0.55)'; g.lineWidth = 2; g.stroke();
}

function drawHud(g, state) {
  // Scoreboard pill, top centre, with the momentum bar built in.
  const label = `${TEAMS[0].short}  ${state.score[0]} — ${state.score[1]}  ${TEAMS[1].short}`;
  g.font = '900 36px system-ui, sans-serif';
  const w = g.measureText(label).width + 216;
  const x = CENTER.x - w / 2, y = 54;
  panel(g, x, y, w, 72);
  g.fillStyle = TEAMS[0].kit; g.fillRect(x + 14, y + 9, 13, 30);
  g.fillStyle = TEAMS[1].kit; g.fillRect(x + w - 27, y + 9, 13, 30);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(label, CENTER.x - 36, y + 22);
  g.fillStyle = '#ffd23f';
  g.beginPath(); g.roundRect(x + w - 112, y + 5, 70, 36, 9); g.fill();
  g.fillStyle = '#14213d';
  g.font = '900 25px system-ui, sans-serif';
  g.fillText(clockText(state), x + w - 77, y + 24);
  // Momentum: red pressure pushes right, blue pushes left.
  const mx = x + 16, mw = w - 32, my = y + 57;
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(mx, my, mw, 9);
  const mid = mx + mw / 2;
  const mLen = (state.momentum / 100) * (mw / 2);
  g.fillStyle = state.momentum >= 0 ? TEAMS[0].kit : TEAMS[1].kit;
  g.fillRect(Math.min(mid, mid + mLen), my, Math.abs(mLen), 9);
  g.fillStyle = '#fff'; g.fillRect(mid - 1.5, my - 2, 3, 13);
  g.font = '800 10.5px system-ui, sans-serif';
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.textAlign = 'left'; g.fillText('MOMENTUM', mx, my - 9);
  g.textAlign = 'right';
  g.fillText(state.momentum >= 0 ? 'EMBER ON TOP' : 'HARBOR ON TOP', mx + mw, my - 9);

  // Live match stats, top left — every number counted from play.
  const st = state.stats;
  const possTotal = Math.max(0.001, st.possession[0] + st.possession[1]);
  const poss0 = Math.round((st.possession[0] / possTotal) * 100);
  const sx = 58, sy = 128, sw = 286;
  panel(g, sx, sy, sw, 122);
  g.textAlign = 'left';
  g.font = '900 15px system-ui, sans-serif';
  g.fillStyle = '#ffd23f';
  g.fillText('MATCH STATS', sx + 14, sy + 19);
  g.textAlign = 'right';
  g.fillStyle = '#fff';
  g.fillText(`${TEAMS[0].short} — ${TEAMS[1].short}`, sx + sw - 14, sy + 19);
  // Possession bar.
  g.textAlign = 'left';
  g.font = '800 13px system-ui, sans-serif';
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillText('POSSESSION', sx + 14, sy + 42);
  const pbx = sx + 112, pbw = sw - 126;
  g.fillStyle = TEAMS[1].kit; g.fillRect(pbx, sy + 34, pbw, 14);
  g.fillStyle = TEAMS[0].kit; g.fillRect(pbx, sy + 34, (pbw * poss0) / 100, 14);
  g.fillStyle = '#fff'; g.font = '900 12.5px system-ui, sans-serif';
  g.fillText(`${poss0}%`, pbx + 5, sy + 42);
  g.textAlign = 'right';
  g.fillText(`${100 - poss0}%`, pbx + pbw - 5, sy + 42);
  const rows = [
    ['SHOTS (ON TGT)', `${st.shots[0]} (${st.onTarget[0]})`, `${st.shots[1]} (${st.onTarget[1]})`],
    ['PASSES', String(st.passes[0]), String(st.passes[1])],
    ['TACKLES · SAVES', `${st.tackles[0]} · ${st.saves[0]}`, `${st.tackles[1]} · ${st.saves[1]}`],
  ];
  rows.forEach(([name, a, b], i) => {
    const ry = sy + 66 + i * 20;
    g.textAlign = 'left';
    g.font = '800 13px system-ui, sans-serif';
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.fillText(name, sx + 14, ry);
    g.font = '900 15px system-ui, sans-serif';
    g.fillStyle = '#ffb3ba'; g.textAlign = 'center';
    g.fillText(a, sx + sw - 108, ry);
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.fillText('—', sx + sw - 72, ry);
    g.fillStyle = '#a9c8ff';
    g.fillText(b, sx + sw - 38, ry);
  });

  // Stamina + shot power, bottom left. Power meter always on show.
  const active = state.active;
  if (active) {
    const bx = 70, by = H - 158;
    panel(g, bx - 14, by - 30, 300, 84);
    g.font = '900 14.5px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = '#fff';
    g.fillText(`STAMINA  ${active.name.toUpperCase()}`, bx, by - 15);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(bx, by - 4, 272, 14);
    const frac = active.stamina / STAMINA.max;
    g.fillStyle = frac < 0.22 ? '#ff5964' : '#2ee66b';
    g.fillRect(bx, by - 4, 272 * frac, 14);
    g.fillStyle = '#fff';
    g.fillText('SHOT POWER', bx, by + 28);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(bx + 118, by + 20, 154, 14);
    const charge = state.charge ?? 0;
    if (charge > 0) {
      const grad = g.createLinearGradient(bx + 118, 0, bx + 272, 0);
      grad.addColorStop(0, '#2ee66b'); grad.addColorStop(0.65, '#ffd23f'); grad.addColorStop(1, '#ff5964');
      g.fillStyle = grad;
      g.fillRect(bx + 118, by + 20, 154 * charge, 14);
    }
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5;
    g.strokeRect(bx + 118, by + 20, 154, 14);
  }

  // Commentary ticker, bottom right, fed by real match events.
  const cw = 452, cx = W - 40 - cw, cy = H - 100;
  panel(g, cx, cy, cw, 46);
  g.fillStyle = '#d7263d';
  g.beginPath(); g.roundRect(cx + 10, cy + 10, 52, 26, 7); g.fill();
  g.fillStyle = '#fff';
  g.font = '900 14px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('LIVE', cx + 36, cy + 24);
  g.textAlign = 'left';
  g.font = '800 16px system-ui, sans-serif';
  let text = `${clockText(state)}  ${state.commentary.text}`;
  while (g.measureText(text).width > cw - 82 && text.length > 8) text = text.slice(0, -2);
  g.fillText(text, cx + 72, cy + 24);

  // Controls hint under the ticker.
  g.font = '700 14px system-ui, sans-serif';
  const hint = 'WASD move · Z pass / tackle · hold X shoot · SHIFT sprint · P pause';
  const hw = g.measureText(hint).width + 28;
  g.fillStyle = 'rgba(7,13,29,0.82)';
  g.beginPath(); g.roundRect(W - 40 - hw, H - 46, hw, 30, 9); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.94)';
  g.textAlign = 'right';
  g.fillText(hint, W - 54, H - 30);
}

function drawBanner(g, state) {
  const b = state.banner;
  if (!b) return;
  const inT = Math.min(1, b.t / 0.22);
  const outT = b.dur > 90 ? 1 : Math.min(1, Math.max(0, (b.dur - b.t) / 0.3));
  const scale = 0.7 + 0.3 * inT;
  g.save();
  g.translate(CENTER.x, 306);
  g.scale(scale, scale);
  g.globalAlpha = Math.min(inT, outT);
  g.font = '900 96px system-ui, sans-serif';
  const bw = g.measureText(b.text).width;
  if (bw > 900) g.font = `900 ${Math.floor(96 * 900 / bw)}px system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 15; g.strokeStyle = 'rgba(7,13,29,0.9)';
  g.strokeText(b.text, 0, 0);
  g.fillStyle = b.text === 'GOAL!' ? '#ffd23f' : '#ffffff';
  g.fillText(b.text, 0, 0);
  if (b.sub) {
    g.font = '800 28px system-ui, sans-serif';
    g.lineWidth = 7;
    g.strokeText(b.sub, 0, 64);
    g.fillStyle = '#fff';
    g.fillText(b.sub, 0, 64);
  }
  g.restore();
}

export function draw(g, state, time) {
  if (!stadium) stadium = buildStadium(state.rng);
  // Crowd bounce while a goal is being celebrated.
  const bounce = state.phase === 'goal' ? Math.abs(Math.sin(time * 10)) * -4 : 0;
  g.drawImage(stadium, 0, bounce);

  drawOverlays(g, state, time);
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
