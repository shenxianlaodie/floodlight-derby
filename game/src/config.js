// Floodlight Derby — every number the match is tuned by, in one place.
// The whole pitch fits on one 1280x720 screen: crowd stands frame it, the
// scoreboard sits on top, and both goals are always in view.

export const W = 1280;
export const H = 720;

// Pitch rectangle (the white boundary line), goals centred on each short side.
export const PITCH = { x: 96, y: 118, w: 1088, h: 512 };
export const GOAL = { mouth: 128, depth: 34 }; // mouth height, net depth behind the line
export const CENTER = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

export const MATCH_SECONDS = 120; // a two-minute match: kick-off to full time
export const STEP = 1 / 60;

export const TEAMS = [
  {
    id: 'red', name: 'EMBER UTD', short: 'EMB', dir: 1, // attacks the right-hand goal
    kit: '#d7263d', kitDark: '#9e1428', shorts: '#ffffff', socks: '#d7263d',
    gkKit: '#ffd23f', crowd: ['#e8455a', '#c91835', '#f4f1de', '#ffb3ba'],
  },
  {
    id: 'blue', name: 'HARBOR CITY', short: 'HAR', dir: -1, // attacks the left-hand goal
    kit: '#1d5fd6', kitDark: '#123f8f', shorts: '#0b1e3a', socks: '#1d5fd6',
    gkKit: '#2ee66b', crowd: ['#4d8dff', '#1d5fd6', '#f4f1de', '#a9c8ff'],
  },
];

// 7-a-side shape, as fractions of the pitch for the team defending the left
// goal (dir +1); the other side mirrors x. role drives the AI's home spot.
export const FORMATION = [
  { role: 'GK', fx: 0.035, fy: 0.50, name: 'Rook', num: 1 },
  { role: 'DEF', fx: 0.20, fy: 0.26, name: 'Bram', num: 4 },
  { role: 'DEF', fx: 0.20, fy: 0.74, name: 'Sol', num: 5 },
  { role: 'MID', fx: 0.38, fy: 0.50, name: 'Ivo', num: 8 },
  { role: 'MID', fx: 0.46, fy: 0.20, name: 'Pell', num: 7 },
  { role: 'FWD', fx: 0.58, fy: 0.38, name: 'Marlowe', num: 9 },
  { role: 'FWD', fx: 0.58, fy: 0.64, name: 'Tamsin', num: 11 },
];
export const BLUE_NAMES = ['Vance', 'Odo', 'Kestrel', 'Miro', 'Hale', 'Dario', 'Fenwick'];

export const PLAYER_R = 19;
export const BALL_R = 12;
export const SPEED = { walk: 215, sprint: 305, ai: 198, aiSprint: 272, gk: 240, dive: 520 };
export const BALL = { friction: 300, passSpeed: 470, shotMin: 430, shotMax: 830, controlR: 31 };
export const STAMINA = { max: 100, drain: 30, regen: 17, tiredAt: 22 };
