// The game's rules and state, with no drawing and no browser in it: the two stages (the
// farmyard, then the kitchen), the turkey, the farmer, the hazards, score, lives, distance
// and stage changes. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react (and play sounds) without the world knowing about screens.
import { CORN_POINTS, FARMER, LIVES, OVEN, STAGES, TURKEY } from './config.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';
import { createHazards } from './hazards.js';

export const EVENT_CORN = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;
export const EVENT_SPOTTED = 32;
export const EVENT_GATE_OPEN = 64;

// Each stage's furniture: circles the turkey and farmer bump into, circles that hide the
// turkey and block the farmer's sight, corn spots, the farmer's patrol loop and the gate.
const LAYOUTS = [
  {
    start: { x: 90, y: 360 },
    gate: { x: 1228, y: 360 },
    waypoints: [
      // The loop cuts through the middle of the yard, so the open ground is watched too.
      { x: 220, y: 120 }, { x: 1060, y: 120 }, { x: 640, y: 360 }, { x: 1000, y: 600 }, { x: 220, y: 600 },
    ],
    walls: [
      { x: 1120, y: 560, r: 64 },
    ],
    hideSpots: [
      { x: 300, y: 180, r: 56 }, { x: 980, y: 200, r: 56 }, { x: 640, y: 520, r: 56 },
      { x: 180, y: 540, r: 52 },
    ],
    cornSpots: [
      { x: 200, y: 300 }, { x: 640, y: 150 }, { x: 1080, y: 360 }, { x: 420, y: 620 }, { x: 900, y: 620 },
    ],
    ovens: [],
  },
  {
    start: { x: 90, y: 660 },
    gate: { x: 640, y: 26 },
    waypoints: [
      { x: 220, y: 300 }, { x: 620, y: 200 }, { x: 1100, y: 300 }, { x: 640, y: 600 },
    ],
    walls: [
      { x: 300, y: 140, r: 42 }, { x: 700, y: 120, r: 42 }, { x: 1000, y: 160, r: 42 },
      { x: 250, y: 580, r: 42 }, { x: 950, y: 580, r: 42 }, { x: 640, y: 360, r: 84 },
    ],
    hideSpots: [
      // Wider than the wall's push-out (wall radius + turkey radius - 4), so hugging
      // the table or a counter really hides the turkey.
      { x: 640, y: 360, r: 110 }, { x: 250, y: 580, r: 68 }, { x: 950, y: 580, r: 68 },
    ],
    cornSpots: [
      { x: 180, y: 220 }, { x: 640, y: 250 }, { x: 1080, y: 430 }, { x: 420, y: 500 }, { x: 880, y: 180 },
    ],
    ovens: [
      { x: 1176, y: 60, w: 96, h: 150 },
      { x: 8, y: 470, w: 96, h: 150 },
    ],
  },
];

export function createWorld(random) {
  const turkeyApi = createTurkey(LAYOUTS[0].start.x, LAYOUTS[0].start.y);
  const farmerApi = createFarmer(LAYOUTS[0].waypoints);
  const hazardsApi = createHazards(random);
  const state = {
    stage: 0,
    score: 0,
    lives: LIVES,
    cornEaten: 0,
    elapsed: 0,
    banner: 0,
    over: false,
    escaped: false,
    caught: false,
  };

  function layout() {
    return LAYOUTS[state.stage];
  }

  function reset() {
    state.stage = 0;
    state.score = 0;
    state.lives = LIVES;
    state.cornEaten = 0;
    state.elapsed = 0;
    state.banner = 0;
    state.over = false;
    state.escaped = false;
    state.caught = false;
    loadStage(0);
  }

  function loadStage(index) {
    state.stage = index;
    state.banner = 2.6;
    const lay = LAYOUTS[index];
    turkeyApi.reset(lay.start.x, lay.start.y);
    turkeyApi.turkey.invulnerable = TURKEY.invulnerable;
    farmerApi.setWaypoints(lay.waypoints);
    farmerApi.reset();
    hazardsApi.reset(index, lay);
  }

  function loseLife() {
    state.lives -= 1;
    if (state.lives <= 0) {
      state.over = true;
      state.caught = true;
      return EVENT_OVER;
    }
    const lay = layout();
    turkeyApi.reset(lay.start.x, lay.start.y);
    turkeyApi.turkey.invulnerable = TURKEY.invulnerable;
    farmerApi.setWaypoints(lay.waypoints);
    farmerApi.reset();
    return EVENT_HIT;
  }

  /** One fixed step. `steer` is the keyboard vector; `dash` asks for a flap. */
  function step(dt, steer, dash) {
    let events = 0;
    state.elapsed += dt;
    if (state.banner > 0) state.banner -= dt;
    const lay = layout();
    const turkey = turkeyApi.turkey;

    // Hiding: inside a haystack's cover (or under the kitchen table) the farmer cannot see.
    turkey.hidden = false;
    for (const spot of lay.hideSpots) {
      if (Math.hypot(spot.x - turkey.x, spot.y - turkey.y) < spot.r) {
        turkey.hidden = true;
        break;
      }
    }
    // The oven's heat slows the turkey while it stands in it.
    let slow = 1;
    for (const oven of hazardsApi.ovens) {
      if (turkey.x > oven.x && turkey.x < oven.x + oven.w && turkey.y > oven.y && turkey.y < oven.y + oven.h) {
        slow = OVEN.slowFactor;
        break;
      }
    }
    if (dash) turkeyApi.dash();
    turkeyApi.move(dt, steer, lay.walls, slow);

    const blockers = lay.walls.concat(lay.hideSpots);
    const farmerEvent = farmerApi.step(dt, turkey, blockers, lay.walls);
    if (farmerEvent === 'spotted') events |= EVENT_SPOTTED;
    if (farmerEvent === 'throw') {
      const angle = Math.atan2(turkey.y - farmerApi.farmer.y, turkey.x - farmerApi.farmer.x);
      hazardsApi.throwKnife(farmerApi.farmer.x, farmerApi.farmer.y, angle);
    }

    const hazardEvent = hazardsApi.step(dt, turkey, lay.walls);
    if (hazardEvent === 'corn') {
      state.cornEaten += 1;
      state.score += CORN_POINTS;
      events |= EVENT_CORN;
    } else if (hazardEvent === 'gate-open') {
      events |= EVENT_GATE_OPEN;
    } else if (hazardEvent === 'knife' || hazardEvent === 'oven') {
      events |= loseLife();
    } else if (hazardEvent === 'gate') {
      if (state.stage === 0) {
        loadStage(1);
        events |= EVENT_STAGE;
      } else {
        state.over = true;
        state.escaped = true;
        events |= EVENT_ESCAPED;
      }
    }

    // The farmer catches the turkey by touch.
    if (!state.over && turkey.invulnerable <= 0) {
      const farmer = farmerApi.farmer;
      if (Math.hypot(farmer.x - turkey.x, farmer.y - turkey.y) < FARMER.catchRadius) {
        events |= loseLife();
      }
    }

    // Score grows with the distance run: 1 point a metre (50 pixels).
    state.score = state.cornEaten * CORN_POINTS + Math.floor(turkey.distance / 50);
    return events;
  }

  /** The title screen's backdrop: the farmer patrols while nothing can be seen or hurt. */
  function stepAmbient(dt) {
    const lay = layout();
    const farAway = { x: -1000, y: -1000, hidden: true, angle: 0, moving: false, radius: 20, invulnerable: 0 };
    farmerApi.step(dt, farAway, lay.walls.concat(lay.hideSpots), lay.walls);
  }

  reset();
  return {
    state,
    turkey: turkeyApi.turkey,
    farmer: farmerApi.farmer,
    hazards: hazardsApi,
    layout,
    stageName: () => STAGES[state.stage].name,
    loadStage,
    stepAmbient,
    reset,
    step,
  };
}
