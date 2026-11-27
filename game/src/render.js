// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Everything is drawn on the canvas —
// the turkey, the farmer and his vision cone, the farmyard and the kitchen, the corn, the
// oven's glow and the gate — in one coherent autumn palette. Text that holds a number is
// rebuilt only when the number changes, so a frame allocates nothing.
import { FARMER, FIELD, FONT, LIVES, PALETTE, STAGES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines. */
const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const cornLabel = cachedLabel('CORN ');
  const distLabel = cachedLabel('DIST ');
  const finalLabel = cachedLabel('SCORE ');
  const bestLabel = cachedLabel('BEST ');
  let time = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function roundRect(x, y, w, h, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
    context.fill();
  }

  /** The turkey from above: tail fan behind, brown body, head and beak facing its angle. */
  function drawTurkey(turkey) {
    const { x, y, angle } = turkey;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    if (turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 10) % 2 === 0) context.globalAlpha = 0.35;
    // Tail fan, fanned behind the body.
    for (let i = 0; i < 5; i += 1) {
      const spread = (i - 2) * 0.42;
      context.fillStyle = PALETTE.turkeyTail[i % PALETTE.turkeyTail.length];
      context.save();
      context.rotate(Math.PI + spread);
      context.beginPath();
      context.ellipse(-26, 0, 22, 9, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(-4, 3, 13, 9, 0, 0, Math.PI * 2);
    context.fill();
    // Head, beak and wattle.
    circle(20, 0, 9, PALETTE.turkeyHead);
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(28, -4);
    context.lineTo(37, 0);
    context.lineTo(28, 4);
    context.closePath();
    context.fill();
    circle(24, 7, 3.5, PALETTE.wattle);
    context.fillStyle = '#241a10';
    circle(22, -3, 1.8, '#241a10');
    context.restore();
  }

  /** The farmer from above: overalls, shirt, head and a wide straw hat, facing his angle. */
  function drawFarmer(farmer) {
    const { x, y, angle } = farmer;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    circle(0, 0, 22, PALETTE.farmerOveralls);
    context.fillStyle = PALETTE.farmerShirt;
    context.beginPath();
    context.arc(0, 0, 22, -Math.PI * 0.45, Math.PI * 0.45);
    context.fill();
    circle(0, 0, 15, PALETTE.farmerShirt);
    circle(14, 0, 10, PALETTE.farmerSkin);
    // Straw hat.
    circle(12, 0, 15, PALETTE.farmerHat);
    circle(12, 0, 8, '#c68f2e');
    // Pitchfork in hand when chasing.
    if (farmer.state === 'chase') {
      context.strokeStyle = '#8a6a3a';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(10, 18);
      context.lineTo(34, 26);
      context.stroke();
      context.strokeStyle = '#d7dce3';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(34, 22);
      context.lineTo(42, 24);
      context.moveTo(34, 26);
      context.lineTo(42, 28);
      context.moveTo(34, 30);
      context.lineTo(42, 32);
      context.stroke();
    }
    context.restore();
  }

  /** The farmer's vision cone: pale yellow while patrolling, red while chasing. */
  function drawVision(farmer) {
    const color = farmer.state === 'chase' ? PALETTE.visionAlert : PALETTE.vision;
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(farmer.x, farmer.y);
    context.arc(farmer.x, farmer.y, FARMER.visionRange, farmer.angle - FARMER.visionHalfAngle, farmer.angle + FARMER.visionHalfAngle);
    context.closePath();
    context.fill();
  }

  function drawCorn(cob) {
    if (cob.taken) return;
    const bob = Math.sin(cob.bob) * 2;
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.ellipse(cob.x - 8, cob.y + bob, 7, 12, -0.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.corn;
    context.beginPath();
    context.ellipse(cob.x, cob.y + bob, 9, 14, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d9a441';
    for (let i = -1; i <= 1; i += 1) {
      context.fillRect(cob.x - 1 + i * 4, cob.y - 10 + bob, 2, 20);
    }
  }

  function drawKnife(knife) {
    context.save();
    context.translate(knife.x, knife.y);
    context.rotate(knife.angle);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-14, -3, 8, 6);
    context.fillStyle = PALETTE.knifeBlade;
    context.beginPath();
    context.moveTo(-6, -4);
    context.lineTo(12, 0);
    context.lineTo(-6, 4);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawHaystack(spot) {
    circle(spot.x, spot.y, spot.r, PALETTE.hay);
    circle(spot.x - 10, spot.y - 8, spot.r * 0.62, PALETTE.hayDark);
    context.strokeStyle = '#a87f24';
    context.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const a = -0.9 + i * 0.45;
      context.beginPath();
      context.moveTo(spot.x + Math.cos(a) * spot.r * 0.3, spot.y + Math.sin(a) * spot.r * 0.3);
      context.lineTo(spot.x + Math.cos(a) * (spot.r - 6), spot.y + Math.sin(a) * (spot.r - 6));
      context.stroke();
    }
  }

  function drawCounter(wall) {
    roundRect(wall.x - wall.r, wall.y - wall.r * 0.7, wall.r * 2, wall.r * 1.4, 10, '#8a6a4a');
    roundRect(wall.x - wall.r + 4, wall.y - wall.r * 0.7 + 4, wall.r * 2 - 8, wall.r * 1.4 - 8, 8, '#a9805a');
    context.fillStyle = '#6e4a2f';
    context.fillRect(wall.x - wall.r + 10, wall.y - 4, wall.r * 2 - 20, 8);
  }

  function drawOven(oven, glow) {
    roundRect(oven.x, oven.y, oven.w, oven.h, 8, PALETTE.oven);
    const pulse = 0.55 + Math.sin(time * 5 + oven.x) * 0.25;
    context.globalAlpha = pulse * glow;
    context.fillStyle = PALETTE.ovenGlow;
    context.fillRect(oven.x + 12, oven.y + 14, oven.w - 24, oven.h - 50);
    context.globalAlpha = 1;
    context.fillStyle = '#c9ced6';
    context.fillRect(oven.x + 12, oven.y + oven.h - 28, oven.w - 24, 4);
    // Heat shimmer marks.
    context.fillStyle = 'rgba(255, 122, 46, 0.8)';
    context.font = `bold 22px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('HOT!', oven.x + oven.w / 2, oven.y + oven.h + 24);
  }

  function drawGate(gate, open, stage) {
    const x = gate.x;
    const y = gate.y;
    if (stage === 0) {
      // Farm gate on the right edge: wooden posts and a green exit arrow when open.
      context.fillStyle = '#5a3a22';
      context.fillRect(x - 14, y - 46, 10, 92);
      context.fillRect(x - 14, y - 46, 30, 10);
      context.fillRect(x - 14, y + 36, 30, 10);
      if (open) {
        context.fillStyle = PALETTE.gate;
        context.beginPath();
        context.moveTo(x - 40, y - 18);
        context.lineTo(x - 8, y);
        context.lineTo(x - 40, y + 18);
        context.closePath();
        context.fill();
        text('EXIT', x - 52, y - 30, 20, PALETTE.gate, 'center');
      } else {
        context.strokeStyle = '#d7dce3';
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(x - 12, y - 40);
        context.lineTo(x + 12, y + 40);
        context.moveTo(x + 12, y - 40);
        context.lineTo(x - 12, y + 40);
        context.stroke();
        text('LOCKED', x - 52, y - 30, 18, '#e8e2d4', 'center');
      }
    } else {
      // The kitchen's back door: drawn just below the HUD bar, a green door when open.
      roundRect(x - 52, y + 30, 104, 34, 6, open ? PALETTE.gate : '#6e4a2f');
      context.fillStyle = '#fdf6e3';
      context.fillRect(x - 6, y + 42, 12, 12);
      text(open ? 'ESCAPE!' : 'LOCKED', x - 120, y + 52, 20, open ? PALETTE.gate : '#e8e2d4', 'right');
    }
  }

  function drawGround(state) {
    const stage = STAGES[state.stage];
    context.fillStyle = stage.ground;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Patches of darker ground for texture.
    context.fillStyle = stage.groundDark;
    if (state.stage === 0) {
      for (let i = 0; i < 14; i += 1) {
        const px = ((i * 173) % 1200) + 40;
        const py = ((i * 211) % 640) + 40;
        context.beginPath();
        context.ellipse(px, py, 46 + (i % 3) * 14, 20 + (i % 2) * 8, 0, 0, Math.PI * 2);
        context.fill();
      }
      // Dirt path from the start to the gate.
      context.fillStyle = '#a8834f';
      context.fillRect(40, 330, 1160, 60);
      // Fence border.
      context.fillStyle = PALETTE.fence;
      context.fillRect(0, 0, FIELD.width, 14);
      context.fillRect(0, FIELD.height - 14, FIELD.width, 14);
      context.fillRect(0, 0, 14, FIELD.height);
      // Barn in the corner.
      roundRect(1050, 500, 190, 150, 6, '#a8442e');
      context.fillStyle = '#7e2f1e';
      context.beginPath();
      context.moveTo(1050, 500);
      context.lineTo(1145, 440);
      context.lineTo(1240, 500);
      context.closePath();
      context.fill();
      text('BARN', 1145, 580, 26, '#fdf6e3', 'center');
    } else {
      // Kitchen checker tiles.
      for (let ty = 0; ty < 9; ty += 1) {
        for (let tx = 0; tx < 16; tx += 1) {
          if ((tx + ty) % 2 === 0) {
            context.fillStyle = '#e3d3ab';
            context.fillRect(tx * 80, ty * 80, 80, 80);
          }
        }
      }
      // Rug in the middle.
      roundRect(480, 260, 320, 200, 12, '#a8442e');
      roundRect(496, 276, 288, 168, 8, '#c65a3a');
    }
  }

  function drawField(state, world) {
    drawGround(state);
    const lay = world.layout();
    for (const oven of world.hazards.ovens) drawOven(oven, 1);
    drawGate(world.hazards.gate, world.hazards.gateOpen, state.stage);
    for (const cob of world.hazards.corn) drawCorn(cob);
    drawVision(world.farmer);
    for (const knife of world.hazards.knives) drawKnife(knife);
    drawFarmer(world.farmer);
    drawTurkey(world.turkey);
    // Furniture last, so a turkey tucked into a haystack or behind the table is
    // half-covered by it — that is what hiding looks like.
    if (state.stage === 0) {
      for (const spot of lay.hideSpots) drawHaystack(spot);
    } else {
      for (const wall of lay.walls) drawCounter(wall);
    }
    // Hidden hint: a dashed ring around the turkey while it is tucked away.
    if (world.turkey.hidden) {
      context.strokeStyle = 'rgba(253, 246, 227, 0.9)';
      context.lineWidth = 2;
      context.setLineDash([6, 5]);
      context.beginPath();
      context.arc(world.turkey.x, world.turkey.y, world.turkey.radius + 8, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
    }
    // Click-to-move marker.
    if (world.turkey.target !== null) {
      context.strokeStyle = 'rgba(253, 246, 227, 0.85)';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(world.turkey.target.x, world.turkey.target.y, 10, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(world.turkey.target.x - 5, world.turkey.target.y);
      context.lineTo(world.turkey.target.x + 5, world.turkey.target.y);
      context.moveTo(world.turkey.target.x, world.turkey.target.y - 5);
      context.lineTo(world.turkey.target.x, world.turkey.target.y + 5);
      context.stroke();
    }
  }

  function drawHud(state, world) {
    context.fillStyle = 'rgba(30, 20, 10, 0.55)';
    context.fillRect(0, 0, FIELD.width, 52);
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 20, 12, 26, PALETTE.text, 'left');
    text(cornLabel(state.cornEaten) + ' / 5', 230, 12, 26, PALETTE.text, 'left');
    text(distLabel(Math.floor(world.turkey.distance / 50)) + ' m', 400, 12, 26, PALETTE.text, 'left');
    text(STAGES[state.stage].name, FIELD.width / 2 + 60, 14, 20, PALETTE.text, 'center');
    // Lives as hearts.
    for (let life = 0; life < LIVES; life += 1) {
      const hx = FIELD.width - 30 - life * 34;
      context.fillStyle = life < state.lives ? PALETTE.wattle : 'rgba(253, 246, 227, 0.25)';
      context.beginPath();
      context.arc(hx - 6, 22, 8, 0, Math.PI * 2);
      context.arc(hx + 6, 22, 8, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(hx - 13, 24);
      context.lineTo(hx, 38);
      context.lineTo(hx + 13, 24);
      context.closePath();
      context.fill();
    }
    // Dash cooldown pip.
    const dashReady = world.turkey.dashCooldown <= 0;
    context.fillStyle = dashReady ? PALETTE.good : 'rgba(253, 246, 227, 0.35)';
    context.fillRect(FIELD.width - 190, 18, 52, 14);
    text('DASH', FIELD.width - 186, 34, 12, PALETTE.text, 'left');
    // SPOTTED! alarm.
    if (world.farmer.state === 'chase' && Math.floor(time * 4) % 2 === 0) {
      text('SPOTTED!', FIELD.width / 2, 66, 30, PALETTE.danger, 'center');
    }
    // Stage banner.
    if (state.banner > 0) {
      context.globalAlpha = Math.min(1, state.banner);
      text(STAGES[state.stage].name, FIELD.width / 2, 120, 44, PALETTE.text, 'center');
      text(STAGES[state.stage].subtitle, FIELD.width / 2, 168, 22, PALETTE.muted, 'center');
      context.globalAlpha = 1;
    }
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, accent || PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming. You are the dinner.',
    'Sneak past the farmer, eat the corn, reach the gate.',
    'Hide in the haystacks — his eyes cannot follow you there.',
    'WASD / arrows to walk · click to walk there · Shift to flap-dash',
    'P pauses · M mutes · the oven burns and his knives fly',
    '',
  ];
  const PAUSED_LINES = ['The farmer is waiting for you.'];
  const OVER_LINES = ['', '', ''];
  const ESCAPED_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, world, screen, best) {
    time += 1 / 60;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state, world);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best);
      drawPanel('TURKEY RUN', TITLE_LINES, 'Press Space or click to start', PALETTE.corn);
      return;
    }
    drawHud(state, world);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to carry on', PALETTE.text);
    } else if (screen === SCREEN_OVER) {
      if (state.escaped) {
        ESCAPED_LINES[0] = finalLabel(state.score);
        ESCAPED_LINES[1] = `Distance ${Math.floor(world.turkey.distance / 50)} m · Corn ${state.cornEaten}`;
        ESCAPED_LINES[2] = bestLabel(best);
        drawPanel('ESCAPED!', ESCAPED_LINES, 'Press Space or click to run again', PALETTE.good);
      } else {
        OVER_LINES[0] = finalLabel(state.score);
        OVER_LINES[1] = `Distance ${Math.floor(world.turkey.distance / 50)} m · Corn ${state.cornEaten}`;
        OVER_LINES[2] = bestLabel(best);
        drawPanel('CAUGHT FOR DINNER', OVER_LINES, 'Press Space or click to run again', PALETTE.danger);
      }
    }
  }

  /** Convert a pointer position in canvas CSS pixels to field coordinates. */
  function toField(px, py) {
    const ratio = window.devicePixelRatio || 1;
    return { x: (px * ratio - view.x) / view.scale, y: (py * ratio - view.y) / view.scale };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
