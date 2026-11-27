// The farmer: patrols his waypoints, watches with a vision cone, and when he spots the
// turkey he chases it, throws a carving knife when it is far, and searches the last place he
// saw it when it slips away. He corners the turkey by cutting toward where it is going, not
// where it is. Hiding spots break his line of sight; a dash at the right moment breaks it too.
import { FARMER, FIELD } from './config.js';

export const FARMER_PATROL = 'patrol';
export const FARMER_SUSPICIOUS = 'suspicious';
export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function segmentsBlock(x0, y0, x1, y1, blockers) {
  for (const b of blockers) {
    // Distance from the blocker's centre to the sight line, against its radius.
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len2 = dx * dx + dy * dy;
    let t = len2 === 0 ? 0 : ((b.x - x0) * dx + (b.y - y0) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = x0 + dx * t;
    const py = y0 + dy * t;
    if (Math.hypot(b.x - px, b.y - py) < b.r) return true;
  }
  return false;
}

export function createFarmer(waypoints) {
  let patrol = waypoints;
  const farmer = {
    x: waypoints[0].x,
    y: waypoints[0].y,
    radius: FARMER.radius,
    angle: 0,
    state: FARMER_PATROL,
    waypointIndex: 1,
    lastSeen: null,
    searchTime: 0,
    throwCooldown: 0,
    spotted: false,
    memory: 0,
  };

  function reset() {
    farmer.x = patrol[0].x;
    farmer.y = patrol[0].y;
    farmer.angle = 0;
    farmer.state = FARMER_PATROL;
    farmer.waypointIndex = 1;
    farmer.lastSeen = null;
    farmer.searchTime = 0;
    farmer.throwCooldown = 1.5;
    farmer.spotted = false;
    farmer.memory = 0;
  }

  /** True when the turkey is inside the vision cone with a clear line of sight. */
  function canSee(turkey, blockers) {
    if (turkey.hidden) return false;
    const dx = turkey.x - farmer.x;
    const dy = turkey.y - farmer.y;
    const dist = Math.hypot(dx, dy);
    if (dist > FARMER.visionRange) return false;
    const toTurkey = Math.atan2(dy, dx);
    if (Math.abs(angleDiff(toTurkey, farmer.angle)) > FARMER.visionHalfAngle && dist > 46) return false;
    return !segmentsBlock(farmer.x, farmer.y, turkey.x, turkey.y, blockers);
  }

  function moveToward(tx, ty, speed, dt, walls) {
    const dx = tx - farmer.x;
    const dy = ty - farmer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return true;
    farmer.angle = Math.atan2(dy, dx);
    farmer.x += (dx / dist) * speed * dt;
    farmer.y += (dy / dist) * speed * dt;
    for (const wall of walls) {
      const wx = farmer.x - wall.x;
      const wy = farmer.y - wall.y;
      const wd = Math.hypot(wx, wy);
      const min = wall.r + farmer.radius - 4;
      if (wd > 0 && wd < min) {
        farmer.x = wall.x + (wx / wd) * min;
        farmer.y = wall.y + (wy / wd) * min;
      }
    }
    farmer.x = Math.min(FIELD.width - farmer.radius, Math.max(farmer.radius, farmer.x));
    farmer.y = Math.min(FIELD.height - farmer.radius, Math.max(farmer.radius, farmer.y));
    return false;
  }

  /**
   * One step. Returns 'spotted' the moment the farmer first sees the turkey,
   * 'throw' when he hurls a carving knife, or null.
   */
  function step(dt, turkey, blockers, walls) {
    let event = null;
    const seen = canSee(turkey, blockers);
    if (seen) {
      farmer.lastSeen = { x: turkey.x, y: turkey.y };
      farmer.memory = 1.2;
      if (farmer.state !== FARMER_CHASE) {
        farmer.state = FARMER_CHASE;
        event = 'spotted';
      }
    } else if (farmer.memory > 0) {
      farmer.memory -= dt;
    }

    if (farmer.throwCooldown > 0) farmer.throwCooldown -= dt;

    if (farmer.state === FARMER_PATROL) {
      const target = patrol[farmer.waypointIndex];
      if (moveToward(target.x, target.y, FARMER.patrolSpeed, dt, walls)) {
        farmer.waypointIndex = (farmer.waypointIndex + 1) % patrol.length;
      }
    } else if (farmer.state === FARMER_CHASE) {
      // Corner: aim a little ahead of the turkey's motion.
      const lead = 0.35;
      const tx = turkey.x + Math.cos(turkey.angle) * (turkey.moving ? 60 : 0) * lead;
      const ty = turkey.y + Math.sin(turkey.angle) * (turkey.moving ? 60 : 0) * lead;
      moveToward(tx, ty, FARMER.chaseSpeed, dt, walls);
      const dist = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
      if (farmer.throwCooldown <= 0 && dist > 150 && dist < FARMER.visionRange) {
        farmer.throwCooldown = FARMER.throwCooldown;
        event = 'throw';
      }
      if (!seen && farmer.memory <= 0) {
        farmer.state = FARMER_SEARCH;
        farmer.searchTime = FARMER.searchTime;
      }
    } else if (farmer.state === FARMER_SUSPICIOUS) {
      if (farmer.lastSeen !== null && moveToward(farmer.lastSeen.x, farmer.lastSeen.y, FARMER.suspiciousSpeed, dt, walls)) {
        farmer.state = FARMER_SEARCH;
        farmer.searchTime = FARMER.searchTime;
      }
    } else if (farmer.state === FARMER_SEARCH) {
      farmer.searchTime -= dt;
      // Sweep around the last seen spot, looking.
      const cx = farmer.lastSeen ? farmer.lastSeen.x : FIELD.width / 2;
      const cy = farmer.lastSeen ? farmer.lastSeen.y : FIELD.height / 2;
      farmer.angle += dt * 1.6;
      const tx = cx + Math.cos(farmer.angle) * 70;
      const ty = cy + Math.sin(farmer.angle) * 70;
      moveToward(tx, ty, FARMER.suspiciousSpeed * 0.6, dt, walls);
      if (farmer.searchTime <= 0) {
        farmer.state = FARMER_PATROL;
      }
    }

    farmer.spotted = farmer.state === FARMER_CHASE;
    return event;
  }

  /** Point the patrol at a new stage's waypoints and restart the loop. */
  function setWaypoints(list) {
    patrol = list;
    farmer.waypointIndex = 1;
  }

  return { farmer, reset, step, canSee, setWaypoints };
}
