// The screenshot scenes behind ?shot=title|play|kitchen|end. Each one stages a fixed,
// readable moment of the real game — the same world, the same renderer, the turkey, the
// farmer and the hazards placed where a real run would put them — and paints it twice, then
// sets window.__shotReady for a screenshot.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Place the farmer where he watches, facing the turkey. */
function placeFarmer(world, x, y, angle, state) {
  world.farmer.x = x;
  world.farmer.y = y;
  world.farmer.angle = angle;
  world.farmer.state = state;
}

/** Eat the first `n` corn cobs so the HUD shows progress. */
function eatCorn(world, n) {
  let eaten = 0;
  for (const cob of world.hazards.corn) {
    if (eaten >= n) break;
    cob.taken = true;
    eaten += 1;
  }
  world.state.cornEaten = eaten;
  world.state.score = eaten * 10 + Math.floor(world.turkey.distance / 50);
}

/**
 * Set `world` to the named scene (title, play, kitchen or end; any other name is title) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Mid-chase in the farmyard: the farmer has spotted the turkey and is closing in,
    // a knife already in the air, two corn eaten, the gate still locked.
    world.turkey.x = 520;
    world.turkey.y = 330;
    world.turkey.angle = 0.4;
    world.turkey.distance = 16000;
    placeFarmer(world, 700, 210, Math.atan2(330 - 210, 520 - 700), 'chase');
    world.hazards.throwKnife(690, 230, Math.atan2(330 - 230, 520 - 690));
    eatCorn(world, 2);
    world.state.banner = 0;
    return { screen: SCREEN_PLAY, best: 120 };
  }
  if (name === 'kitchen') {
    // The kitchen stage: the turkey sneaks under the table while the farmer patrols past
    // the glowing oven, three corn eaten, the back door in sight.
    world.loadStage(1);
    world.turkey.x = 600;
    world.turkey.y = 420;
    world.turkey.angle = -1.2;
    world.turkey.distance = 41000;
    world.turkey.hidden = true;
    placeFarmer(world, 820, 300, Math.atan2(420 - 300, 600 - 820), 'patrol');
    eatCorn(world, 3);
    world.state.banner = 0;
    return { screen: SCREEN_PLAY, best: 120 };
  }
  if (name === 'end') {
    // Escaped: the back door reached, the run over, the score in.
    world.loadStage(1);
    world.turkey.x = 560;
    world.turkey.y = 150;
    world.turkey.angle = -1.2;
    world.turkey.distance = 10000;
    placeFarmer(world, 1080, 420, Math.atan2(130 - 420, 640 - 1080), 'search');
    eatCorn(world, 5);
    world.hazards.openGate();
    world.state.escaped = true;
    world.state.over = true;
    world.state.banner = 0;
    return { screen: SCREEN_OVER, best: 250 };
  }
  // Title: the farmyard at rest, the turkey by a haystack, the farmer on patrol —
  // both placed clear of the title panel so the scene reads at a glance.
  world.turkey.x = 220;
  world.turkey.y = 600;
  world.turkey.angle = 0.5;
  placeFarmer(world, 1060, 140, Math.atan2(600 - 140, 220 - 1060), 'patrol');
  world.state.banner = 0;
  return { screen: SCREEN_TITLE, best: 120 };
}
