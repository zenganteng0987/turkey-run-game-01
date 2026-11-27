// The player turkey: steering, click-to-move, a short dash (flap), and hiding. The turkey
// is hidden when it stands inside a haystack's cover circle (farmyard) or behind a kitchen
// counter's shadow — then the farmer's vision cone cannot spot it.
import { FIELD, TURKEY } from './config.js';

export function createTurkey(x, y) {
  const turkey = {
    x, y,
    radius: TURKEY.radius,
    angle: 0,
    moving: false,
    dashTime: 0,
    dashCooldown: 0,
    invulnerable: 0,
    hidden: false,
    target: null,
    distance: 0,
  };

  function reset(x0, y0) {
    turkey.x = x0;
    turkey.y = y0;
    turkey.angle = 0;
    turkey.moving = false;
    turkey.dashTime = 0;
    turkey.dashCooldown = 0;
    turkey.invulnerable = 0;
    turkey.hidden = false;
    turkey.target = null;
    turkey.distance = 0;
  }

  function clampToField() {
    turkey.x = Math.min(FIELD.width - turkey.radius, Math.max(turkey.radius, turkey.x));
    turkey.y = Math.min(FIELD.height - turkey.radius, Math.max(turkey.radius, turkey.y));
  }

  /** Move for one step. `steer` is the keyboard vector; `walls` are circles that block. */
  function move(dt, steer, walls, slow) {
    let vx = 0;
    let vy = 0;
    if (steer.x !== 0 || steer.y !== 0) {
      vx = steer.x;
      vy = steer.y;
      turkey.target = null;
    } else if (turkey.target !== null) {
      const dx = turkey.target.x - turkey.x;
      const dy = turkey.target.y - turkey.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 8) {
        turkey.target = null;
      } else {
        vx = dx / dist;
        vy = dy / dist;
      }
    }
    const speed = (turkey.dashTime > 0 ? TURKEY.dashSpeed : TURKEY.walkSpeed) * slow;
    if (vx !== 0 || vy !== 0) {
      turkey.moving = true;
      turkey.angle = Math.atan2(vy, vx);
      const nx = turkey.x + vx * speed * dt;
      const ny = turkey.y + vy * speed * dt;
      turkey.distance += Math.hypot(nx - turkey.x, ny - turkey.y);
      turkey.x = nx;
      turkey.y = ny;
    } else {
      turkey.moving = false;
    }
    // Walls push the turkey out of their circles.
    for (const wall of walls) {
      const dx = turkey.x - wall.x;
      const dy = turkey.y - wall.y;
      const dist = Math.hypot(dx, dy);
      const min = wall.r + turkey.radius - 4;
      if (dist > 0 && dist < min) {
        turkey.x = wall.x + (dx / dist) * min;
        turkey.y = wall.y + (dy / dist) * min;
      }
    }
    clampToField();
    if (turkey.dashTime > 0) turkey.dashTime -= dt;
    if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
  }

  function dash() {
    if (turkey.dashCooldown <= 0 && turkey.dashTime <= 0) {
      turkey.dashTime = TURKEY.dashTime;
      turkey.dashCooldown = TURKEY.dashCooldown;
      return true;
    }
    return false;
  }

  return { turkey, reset, move, dash };
}
