// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Two stages: 0 = the farmyard (open, haystacks to hide behind), 1 = the kitchen (tight,
// ovens glow hot, carving knives wait on the counters).

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const TURKEY = {
  radius: 20,
  walkSpeed: 235,
  dashSpeed: 430,
  dashTime: 0.22,
  dashCooldown: 1.1,
  invulnerable: 2.0,
};

export const FARMER = {
  radius: 24,
  patrolSpeed: 118,
  suspiciousSpeed: 165,
  chaseSpeed: 252,
  searchTime: 4.5,
  visionRange: 330,
  visionHalfAngle: 0.65,
  catchRadius: 34,
  throwCooldown: 2.6,
  knifeSpeed: 420,
};

export const LIVES = 3;

/** Corn per stage; collecting them all unlocks the exit gate. */
export const CORN_PER_STAGE = 5;
export const CORN_POINTS = 10;
export const DISTANCE_POINTS_PER_METER = 1;

export const OVEN = { damageCooldown: 1.0, slowFactor: 0.55 };

export const KNIFE = { radius: 9, life: 2.2 };

export const STAGES = [
  {
    name: 'The Farmyard',
    subtitle: 'Dodge the farmer. Grab the corn. Reach the gate.',
    ground: '#c9a35c',
    groundDark: '#b28c46',
    wall: '#8a5a2b',
    accent: '#7fae4c',
  },
  {
    name: 'The Kitchen',
    subtitle: 'The oven is hot. The knives are out. Get to the back door!',
    ground: '#d8c49a',
    groundDark: '#c4ac7d',
    wall: '#6e4a2f',
    accent: '#b3402e',
  },
];

export const PALETTE = {
  backdrop: '#241a10',
  sky: '#f2b25c',
  turkeyBody: '#8a5230',
  turkeyDark: '#6e3f22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f2e'],
  turkeyHead: '#e8e2d4',
  wattle: '#e5534b',
  beak: '#f2a93b',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3d5a80',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9a441',
  hay: '#e0b64f',
  hayDark: '#c69a35',
  fence: '#7a4a26',
  corn: '#f2c94c',
  cornHusk: '#5d8a3c',
  gate: '#3d7a3a',
  oven: '#3a3a40',
  ovenGlow: '#ff7a2e',
  knifeBlade: '#d7dce3',
  knifeHandle: '#5a3a22',
  vision: 'rgba(255, 214, 90, 0.20)',
  visionAlert: 'rgba(255, 80, 50, 0.28)',
  panel: 'rgba(30, 20, 10, 0.88)',
  panelEdge: '#e8a33c',
  text: '#fdf6e3',
  muted: '#d8c49a',
  danger: '#ff5a3c',
  good: '#8fd14f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
