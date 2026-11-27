// The stage's dangers and goals: corn cobs to collect, the glowing oven that burns, the
// carving knives the farmer throws, and the exit gate that opens once every corn is eaten.
import { CORN_PER_STAGE, FARMER, KNIFE, OVEN } from './config.js';

export function createHazards(random) {
  const corn = [];
  const knives = [];
  const ovens = [];
  let gate = null;
  let gateOpen = false;
  let ovenCooldown = 0;

  function reset(stage, layout) {
    corn.length = 0;
    knives.length = 0;
    ovens.length = 0;
    gate = layout.gate;
    gateOpen = false;
    ovenCooldown = 0;
    for (const oven of layout.ovens) ovens.push({ x: oven.x, y: oven.y, w: oven.w, h: oven.h });
    for (let i = 0; i < CORN_PER_STAGE; i += 1) {
      const spot = layout.cornSpots[i % layout.cornSpots.length];
      corn.push({
        x: spot.x + (random() - 0.5) * 36,
        y: spot.y + (random() - 0.5) * 36,
        taken: false,
        bob: random() * Math.PI * 2,
      });
    }
  }

  function throwKnife(fromX, fromY, angle) {
    knives.push({
      x: fromX,
      y: fromY,
      vx: Math.cos(angle) * FARMER.knifeSpeed,
      vy: Math.sin(angle) * FARMER.knifeSpeed,
      angle,
      life: KNIFE.life,
      radius: KNIFE.radius,
    });
  }

  function cornLeft() {
    let n = 0;
    for (const cob of corn) if (!cob.taken) n += 1;
    return n;
  }

  /**
   * One step. Returns 'corn' when a cob is eaten, 'oven' when the oven burns the turkey,
   * 'knife' when a thrown knife hits, 'gate' when the turkey reaches the open gate.
   */
  function step(dt, turkey, walls) {
    let event = null;
    if (ovenCooldown > 0) ovenCooldown -= dt;
    for (const cob of corn) {
      cob.bob += dt * 3;
      if (!cob.taken && Math.hypot(cob.x - turkey.x, cob.y - turkey.y) < turkey.radius + 16) {
        cob.taken = true;
        event = 'corn';
      }
    }
    if (cornLeft() === 0 && !gateOpen) {
      gateOpen = true;
      event = 'gate-open';
    }
    for (let i = knives.length - 1; i >= 0; i -= 1) {
      const knife = knives[i];
      knife.x += knife.vx * dt;
      knife.y += knife.vy * dt;
      knife.life -= dt;
      if (knife.life <= 0 || knife.x < 0 || knife.x > 1280 || knife.y < 0 || knife.y > 720) {
        knives.splice(i, 1);
        continue;
      }
      if (turkey.invulnerable <= 0 && Math.hypot(knife.x - turkey.x, knife.y - turkey.y) < turkey.radius + knife.radius) {
        knives.splice(i, 1);
        event = 'knife';
      }
    }
    if (ovenCooldown <= 0 && turkey.invulnerable <= 0) {
      for (const oven of ovens) {
        const inside =
          turkey.x > oven.x - turkey.radius * 0.5 &&
          turkey.x < oven.x + oven.w + turkey.radius * 0.5 &&
          turkey.y > oven.y - turkey.radius * 0.5 &&
          turkey.y < oven.y + oven.h + turkey.radius * 0.5;
        if (inside) {
          ovenCooldown = OVEN.damageCooldown;
          event = 'oven';
          break;
        }
      }
    }
    if (gateOpen && gate !== null && Math.hypot(gate.x - turkey.x, gate.y - turkey.y) < 46) {
      event = 'gate';
    }
    return event;
  }

  return { corn, knives, ovens, reset, throwKnife, cornLeft, step, openGate() { gateOpen = true; }, get gate() { return gate; }, get gateOpen() { return gateOpen; } };
}
