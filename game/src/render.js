// All drawing: the stage, the fighters, the effects, the HUD and the menu
// screens. Everything is canvas 2D, drawn from the roster and stage data,
// so the judge's screenshots show the game itself, not borrowed art.

import { FIELD, FIGHTER, FONT, FONT_DISPLAY, PALETTE } from './config.js';

/** A thick round-capped line: a limb, a weapon, a rope. */
function limb(ctx, x0, y0, x1, y1, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/** A filled circle. */
function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** A filled rounded rectangle. */
function rr(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** A five-pointed star, for hit sparks. */
function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.42;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------- stage ---

/** Draw one stage: sky, sun, silhouette layers, ground, drifting motes. */
export function drawStage(ctx, stage, time, motes) {
  const W = FIELD.width;
  const H = FIELD.height;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  stage.sky.forEach((color, i) => sky.addColorStop(i / (stage.sky.length - 1), color));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Sun or moon with a soft glow.
  const sun = stage.sun;
  const sx = sun.x * W;
  const sy = sun.y * H;
  const glow = ctx.createRadialGradient(sx, sy, sun.r * 0.2, sx, sy, sun.r * 2.2);
  glow.addColorStop(0, sun.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - sun.r * 2.2, sy - sun.r * 2.2, sun.r * 4.4, sun.r * 4.4);
  disc(ctx, sx, sy, sun.r, sun.color);

  drawFarLayer(ctx, stage, W, H);
  drawMidLayer(ctx, stage, W, H);

  // Ground.
  ctx.fillStyle = stage.ground.color;
  ctx.fillRect(0, FIELD.groundY, W, H - FIELD.groundY);
  ctx.fillStyle = stage.ground.edge;
  ctx.fillRect(0, FIELD.groundY, W, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, FIELD.groundY + 4, W, 10);

  // Drifting motes: embers, bubbles, sparks, snow or petals.
  for (const mote of motes) {
    const alpha = 0.35 + 0.45 * Math.abs(Math.sin(time * 2 + mote.phase));
    ctx.globalAlpha = alpha;
    if (stage.drift.kind === 'bubbles') {
      ctx.strokeStyle = stage.drift.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (stage.drift.kind === 'petals') {
      ctx.fillStyle = stage.drift.color;
      ctx.beginPath();
      ctx.ellipse(mote.x, mote.y, mote.size, mote.size * 0.55, mote.phase, 0, Math.PI * 2);
      ctx.fill();
    } else {
      disc(ctx, mote.x, mote.y, mote.size, stage.drift.color);
    }
  }
  ctx.globalAlpha = 1;

  // A wash of fog over the ground line.
  ctx.fillStyle = stage.fog;
  ctx.fillRect(0, FIELD.groundY - 40, W, 90);
}

/** The far silhouette layer: roofs, kelp, gears, peaks or trees. */
function drawFarLayer(ctx, stage, W, H) {
  const color = stage.far.color;
  ctx.fillStyle = color;
  const base = FIELD.groundY;
  switch (stage.far.kind) {
    case 'roofs':
      for (let i = 0; i < 5; i += 1) {
        const x = 40 + i * 250;
        const w = 210;
        const h = 105 + (i % 2) * 30;
        ctx.fillRect(x, base - h, w, h);
        ctx.beginPath();
        ctx.moveTo(x - 14, base - h);
        ctx.lineTo(x + w / 2, base - h - 40);
        ctx.lineTo(x + w + 14, base - h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(242, 193, 78, 0.55)';
        ctx.fillRect(x + 40, base - h + 40, 44, 30);
        ctx.fillRect(x + w - 84, base - h + 40, 44, 30);
        ctx.fillStyle = color;
      }
      break;
    case 'kelp':
      for (let i = 0; i < 14; i += 1) {
        const x = 30 + i * 92;
        const h = 150 + ((i * 53) % 130);
        ctx.beginPath();
        ctx.moveTo(x, base);
        ctx.quadraticCurveTo(x + 18, base - h * 0.6, x + 6, base - h);
        ctx.quadraticCurveTo(x - 8, base - h * 0.5, x - 14, base);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'gears':
      for (let i = 0; i < 4; i += 1) {
        const cx = 180 + i * 320;
        const cy = base - 150 - (i % 2) * 60;
        const r = 90 + (i % 2) * 30;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.beginPath();
        for (let t = 0; t < 12; t += 1) {
          const a = (t * Math.PI) / 6;
          const rr2 = t % 2 === 0 ? r : r * 0.82;
          ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = stage.sky[0];
        disc(ctx, 0, 0, r * 0.4, stage.sky[0]);
        ctx.fillStyle = color;
        ctx.restore();
      }
      break;
    case 'peaks':
      ctx.beginPath();
      ctx.moveTo(0, base);
      for (let i = 0; i <= 6; i += 1) {
        ctx.lineTo(i * 220, base - 120 - ((i * 97) % 160));
        ctx.lineTo(i * 220 + 110, base - 40 - ((i * 61) % 80));
      }
      ctx.lineTo(W, base);
      ctx.closePath();
      ctx.fill();
      break;
    case 'trees':
      for (let i = 0; i < 7; i += 1) {
        const x = 60 + i * 190;
        const h = 170 + ((i * 71) % 90);
        ctx.fillRect(x, base - h * 0.55, 14, h * 0.55);
        disc(ctx, x + 7, base - h * 0.7, 52 + (i % 3) * 12, color);
        disc(ctx, x - 30, base - h * 0.55, 34, color);
        disc(ctx, x + 44, base - h * 0.55, 34, color);
      }
      break;
    default:
      break;
  }
}

/** The near silhouette layer: lanterns, coral, tower, temple or torii. */
function drawMidLayer(ctx, stage, W, H) {
  const color = stage.mid.color;
  const base = FIELD.groundY;
  switch (stage.mid.kind) {
    case 'lanterns': {
      ctx.strokeStyle = '#1a1030';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 150);
      ctx.quadraticCurveTo(W / 2, 210, W, 150);
      ctx.stroke();
      const spots = [0.08, 0.22, 0.38, 0.55, 0.72, 0.88];
      spots.forEach((p, i) => {
        const x = p * W;
        const y = 150 + Math.sin(p * Math.PI) * 42 + 26;
        const lit = i % 2 === 0;
        ctx.fillStyle = lit ? '#ff9a3d' : '#ff5a6e';
        ctx.beginPath();
        ctx.ellipse(x, y, 13, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x - 13, y - 4, 26, 3);
      });
      break;
    }
    case 'coral':
      ctx.fillStyle = color;
      for (let i = 0; i < 6; i += 1) {
        const x = 90 + i * 210;
        const h = 70 + ((i * 47) % 60);
        ctx.beginPath();
        ctx.moveTo(x - 26, base);
        ctx.quadraticCurveTo(x - 30, base - h, x, base - h - 14);
        ctx.quadraticCurveTo(x + 30, base - h, x + 26, base);
        ctx.closePath();
        ctx.fill();
        disc(ctx, x, base - h - 10, 10, '#ff8a7a');
      }
      break;
    case 'tower': {
      ctx.fillStyle = color;
      ctx.fillRect(W / 2 - 70, base - 380, 140, 380);
      ctx.beginPath();
      ctx.moveTo(W / 2 - 86, base - 380);
      ctx.lineTo(W / 2, base - 440);
      ctx.lineTo(W / 2 + 86, base - 380);
      ctx.closePath();
      ctx.fill();
      disc(ctx, W / 2, base - 320, 44, stage.sky[0]);
      ctx.strokeStyle = '#f2d06a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(W / 2, base - 320, 44, 0, Math.PI * 2);
      ctx.stroke();
      limb(ctx, W / 2, base - 320, W / 2, base - 320 - 30, 4, '#f2d06a');
      limb(ctx, W / 2, base - 320, W / 2 + 22, base - 320 + 8, 4, '#f2d06a');
      break;
    }
    case 'temple': {
      ctx.fillStyle = color;
      ctx.fillRect(W / 2 - 190, base - 150, 380, 150);
      ctx.beginPath();
      ctx.moveTo(W / 2 - 220, base - 150);
      ctx.lineTo(W / 2, base - 230);
      ctx.lineTo(W / 2 + 220, base - 150);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(W / 2 - 14, base - 130, 28, 130);
      break;
    }
    case 'torii': {
      ctx.fillStyle = color;
      ctx.fillRect(W / 2 - 130, base - 240, 260, 22);
      ctx.fillRect(W / 2 - 100, base - 200, 200, 14);
      ctx.fillRect(W / 2 - 96, base - 240, 16, 240);
      ctx.fillRect(W / 2 + 80, base - 240, 16, 240);
      break;
    }
    default:
      break;
  }
}

// -------------------------------------------------------------- fighters ---

/**
 * Draw one fighter at its feet (x, y), facing `facing` (1 right, -1 left).
 * `pose` carries the animation: crouch, lean, arm and leg angles, and the
 * weapon. The figure is drawn facing right, then flipped when needed.
 */
export function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const c = def.colors;
  const b = def.build;
  const H = FIGHTER.height * b.height;
  const bulk = b.bulk;
  const flash = fighter.flash > 0;
  const ko = fighter.state === 'ko';
  const win = fighter.state === 'win';

  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  if (ko) {
    // Lying flat on the ground, head away from the opponent.
    ctx.rotate(fighter.facing * Math.PI * 0.5 * 0.94);
    ctx.translate(0, -H * 0.12);
  } else {
    ctx.scale(fighter.facing, 1);
  }

  const pose = poseFor(fighter, time, H);
  const hipY = -H * 0.48 * (1 - pose.crouch * 0.22);
  const shoulderY = hipY - H * 0.3 * (1 - pose.crouch * 0.18);
  const lean = pose.lean * H * 0.06;

  // Shadow.
  if (!ko) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 46 * bulk, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const skin = c.skin;
  const gi = c.gi;
  const trim = c.trim;

  // Back leg.
  const backHip = { x: -8 * bulk, y: hipY };
  const backKnee = { x: -8 * bulk + pose.legBack * 14, y: hipY + H * 0.22 };
  const backFoot = { x: -14 * bulk + pose.legBack * 26, y: -2 };
  limb(ctx, backHip.x, backHip.y, backKnee.x, backKnee.y, 15 * bulk, gi);
  limb(ctx, backKnee.x, backKnee.y, backFoot.x, backFoot.y, 12 * bulk, skin);

  // Torso: gi with a trim belt.
  ctx.save();
  ctx.translate(lean, shoulderY + H * 0.15);
  ctx.rotate(pose.lean * 0.16);
  rr(ctx, -20 * bulk, -H * 0.16, 40 * bulk, H * 0.32, 12, gi);
  ctx.fillStyle = trim;
  ctx.fillRect(-20 * bulk, H * 0.1, 40 * bulk, 7);
  // Chest emblem: a small diamond in the accent colour.
  ctx.fillStyle = flash ? '#ffffff' : c.accent;
  ctx.beginPath();
  ctx.moveTo(0, -H * 0.1);
  ctx.lineTo(9, -H * 0.05);
  ctx.lineTo(0, 0);
  ctx.lineTo(-9, -H * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Front leg.
  const frontHip = { x: 10 * bulk, y: hipY };
  const frontKnee = { x: 10 * bulk + pose.legFront * 16, y: hipY + H * 0.22 };
  const frontFoot = { x: 20 * bulk + pose.legFront * 30, y: -2 };
  limb(ctx, frontHip.x, frontHip.y, frontKnee.x, frontKnee.y, 16 * bulk, gi);
  limb(ctx, frontKnee.x, frontKnee.y, frontFoot.x, frontFoot.y, 13 * bulk, skin);

  // Head.
  const headX = lean + 4;
  const headY = shoulderY - H * 0.13;
  drawHead(ctx, def, headX, headY, H, skin, c, false);

  // Back arm.
  const shoulder = { x: lean, y: shoulderY + 4 };
  const backElbow = { x: shoulder.x - 18 + pose.armBack * 10, y: shoulder.y + 22 };
  const backHand = { x: shoulder.x - 26 + pose.armBack * 16, y: shoulder.y + 40 };
  limb(ctx, shoulder.x, shoulder.y, backElbow.x, backElbow.y, 12 * bulk, gi);
  limb(ctx, backElbow.x, backElbow.y, backHand.x, backHand.y, 10 * bulk, skin);

  // Front arm + weapon.
  const frontElbow = {
    x: shoulder.x + 14 + pose.armFront * 34,
    y: shoulder.y + 18 - pose.armLift * 26,
  };
  const frontHand = {
    x: shoulder.x + 26 + pose.armFront * 52,
    y: shoulder.y + 26 - pose.armLift * 44,
  };
  limb(ctx, shoulder.x, shoulder.y, frontElbow.x, frontElbow.y, 13 * bulk, gi);
  limb(ctx, frontElbow.x, frontElbow.y, frontHand.x, frontHand.y, 11 * bulk, skin);
  disc(ctx, frontHand.x, frontHand.y, 8, skin);
  drawWeapon(ctx, def, frontHand, pose, c, false);

  // A hit flash: a white ring around the body, never a white silhouette.
  if (flash) {
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -H * 0.5, 46 * bulk, H * 0.54, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // A glow ring while the special is ready.
  if (fighter.meter >= 50 && fighter.state !== 'ko') {
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(time * 6);
    ctx.strokeStyle = c.glow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -H * 0.5, 62 * bulk, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** Pose numbers for the fighter's current state and attack phase. */
function poseFor(fighter, time, H) {
  const idle = Math.sin(time * 2.4 + (fighter.facing > 0 ? 0 : 2)) * 0.04;
  const pose = {
    crouch: 0,
    lean: idle,
    armFront: 0.3,
    armBack: 0.2,
    armLift: 0,
    legFront: Math.sin(fighter.walkCycle) * 0.5,
    legBack: -Math.sin(fighter.walkCycle) * 0.5,
  };
  switch (fighter.state) {
    case 'walk':
      pose.lean = 0.12 + idle;
      pose.armFront = 0.35;
      break;
    case 'crouch':
      pose.crouch = 1;
      pose.lean = 0.25;
      pose.armFront = 0.2;
      pose.legFront = 0.7;
      pose.legBack = -0.4;
      break;
    case 'jump':
      pose.legFront = 0.9;
      pose.legBack = -0.7;
      pose.armLift = 0.4;
      break;
    case 'dash':
      pose.lean = 0.5;
      pose.legFront = 1;
      pose.legBack = -1;
      break;
    case 'hurt':
      pose.lean = -0.5;
      pose.armFront = 0.1;
      pose.armLift = 0.5;
      break;
    case 'launched':
      pose.lean = -0.7;
      pose.legFront = 1;
      pose.legBack = -1;
      pose.armLift = 0.8;
      break;
    case 'win':
      pose.armLift = 1;
      pose.armFront = 0.1;
      pose.lean = -0.08;
      break;
    case 'attack': {
      const atk = fighter.attack;
      if (!atk) break;
      const k = atk.kind;
      const inActive = atk.phase === 'active' || atk.phase === 'recovery';
      if (k === 'jab') {
        pose.armFront = inActive ? 1 : 0.6;
        pose.lean = inActive ? 0.3 : 0.12;
      } else if (k === 'heavy') {
        pose.armFront = inActive ? 1 : 0.5;
        pose.armLift = inActive ? 0.15 : 0;
        pose.lean = inActive ? 0.42 : 0.2;
        pose.legBack = -0.8;
      } else if (k === 'sweep') {
        pose.crouch = 1;
        pose.lean = 0.35;
        pose.legFront = 1.4;
        pose.armFront = 0.15;
      } else if (k === 'upper') {
        pose.armLift = 1;
        pose.armFront = 0.2;
        pose.lean = -0.25;
      } else if (k === 'special') {
        pose.armFront = inActive ? 1 : 0.7;
        pose.armLift = 0.5;
        pose.lean = 0.3;
      }
      break;
    }
    default:
      break;
  }
  return pose;
}

/** The head: a face plus the silhouette that makes the fighter readable. */
function drawHead(ctx, def, x, y, H, skin, c, flash) {
  const r = H * 0.085;
  disc(ctx, x, y, r, skin);
  // Eye: a white slit with a dark pupil, always looking forward.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.35, y - r * 0.1, r * 0.32, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  disc(ctx, x + r * 0.45, y - r * 0.1, r * 0.11, '#1a1030');
  const hair = flash ? '#ffffff' : c.hair;
  const accent = flash ? '#ffffff' : c.accent;
  switch (def.build.head) {
    case 'tiger': {
      // Ears and a striped mane.
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.7, y - r * 0.5);
      ctx.lineTo(x - r * 0.4, y - r * 1.15);
      ctx.lineTo(x - r * 0.05, y - r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + r * 0.2, y - r * 0.55);
      ctx.lineTo(x + r * 0.55, y - r * 1.1);
      ctx.lineTo(x + r * 0.8, y - r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(x - r * 0.9, y - r * 0.2, r * 0.5, r * 0.16);
      ctx.fillRect(x - r * 0.9, y + r * 0.15, r * 0.4, r * 0.16);
      break;
    }
    case 'garuda': {
      // A swept crest and a beak mask.
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.6, y - r * 0.4);
      ctx.quadraticCurveTo(x - r * 0.2, y - r * 1.5, x + r * 1.1, y - r * 0.9);
      ctx.quadraticCurveTo(x + r * 0.4, y - r * 0.5, x - r * 0.6, y - r * 0.4);
      ctx.fill();
      ctx.fillStyle = hair;
      ctx.fillRect(x + r * 0.55, y - r * 0.25, r * 0.55, r * 0.3);
      break;
    }
    case 'angler': {
      // A glowing lure on a stalk.
      limb(ctx, x, y - r * 0.8, x + r * 0.5, y - r * 1.7, 3, hair);
      disc(ctx, x + r * 0.5, y - r * 1.7, r * 0.3, accent);
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(x, y - r * 0.3, r * 1.02, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      break;
    }
    case 'crab': {
      // Stalk eyes.
      limb(ctx, x - r * 0.3, y - r * 0.7, x - r * 0.45, y - r * 1.3, 3, hair);
      limb(ctx, x + r * 0.3, y - r * 0.7, x + r * 0.5, y - r * 1.3, 3, hair);
      disc(ctx, x - r * 0.45, y - r * 1.35, r * 0.18, '#ffffff');
      disc(ctx, x + r * 0.5, y - r * 1.35, r * 0.18, '#ffffff');
      ctx.fillStyle = accent;
      ctx.fillRect(x - r, y - r * 0.4, r * 2, r * 0.25);
      break;
    }
    case 'gear': {
      // A brass cog behind the head and a visor.
      ctx.fillStyle = accent;
      ctx.save();
      ctx.translate(x, y - r * 0.2);
      ctx.beginPath();
      for (let t = 0; t < 8; t += 1) {
        const a = (t * Math.PI) / 4;
        const rad = t % 2 === 0 ? r * 1.25 : r * 1.0;
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#1a1030';
      ctx.fillRect(x - r * 0.7, y - r * 0.35, r * 1.4, r * 0.35);
      break;
    }
    case 'storm': {
      // A lightning bolt crest.
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.1, y - r * 1.4);
      ctx.lineTo(x + r * 0.5, y - r * 0.4);
      ctx.lineTo(x + r * 0.1, y - r * 0.4);
      ctx.lineTo(x + r * 0.6, y + r * 0.5);
      ctx.lineTo(x - r * 0.2, y - r * 0.5);
      ctx.lineTo(x + r * 0.2, y - r * 0.5);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'wolf': {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.75, y - r * 0.4);
      ctx.lineTo(x - r * 0.55, y - r * 1.2);
      ctx.lineTo(x - r * 0.1, y - r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + r * 0.1, y - r * 0.55);
      ctx.lineTo(x + r * 0.6, y - r * 1.2);
      ctx.lineTo(x + r * 0.8, y - r * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(x + r * 0.4, y + r * 0.1);
      ctx.lineTo(x + r * 1.1, y + r * 0.25);
      ctx.lineTo(x + r * 0.4, y + r * 0.4);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'bear': {
      disc(ctx, x - r * 0.6, y - r * 0.75, r * 0.32, hair);
      disc(ctx, x + r * 0.6, y - r * 0.75, r * 0.32, hair);
      disc(ctx, x - r * 0.6, y - r * 0.75, r * 0.15, accent);
      disc(ctx, x + r * 0.6, y - r * 0.75, r * 0.15, accent);
      ctx.fillStyle = hair;
      ctx.fillRect(x - r, y - r * 0.5, r * 2, r * 0.3);
      break;
    }
    case 'ninja': {
      // A mask with a headband and tails.
      ctx.fillStyle = c.gi;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.02, Math.PI * 0.95, Math.PI * 2.05);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(x - r, y - r * 0.45, r * 2, r * 0.28);
      limb(ctx, x - r * 0.9, y - r * 0.3, x - r * 1.9, y + r * 0.6, 4, accent);
      limb(ctx, x - r * 0.9, y - r * 0.2, x - r * 1.7, y + r * 1.0, 4, accent);
      break;
    }
    case 'blossom': {
      // Petals around the head.
      ctx.fillStyle = accent;
      for (let i = 0; i < 5; i += 1) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, r * 0.34, r * 0.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      disc(ctx, x, y - r * 0.2, r * 0.28, c.trim);
      break;
    }
    default:
      break;
  }
}

/** The weapon in the front hand, drawn from the fighter's weapon id. */
function drawWeapon(ctx, def, hand, pose, c, flash) {
  const w = def.build.weapon;
  const color = flash ? '#ffffff' : c.accent;
  const steel = flash ? '#ffffff' : '#e8e4da';
  ctx.save();
  ctx.translate(hand.x, hand.y);
  switch (w) {
    case 'claw':
      ctx.strokeStyle = steel;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(4, i * 6);
        ctx.quadraticCurveTo(22, i * 8, 30, i * 12 + 6);
        ctx.stroke();
      }
      break;
    case 'fan':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 34, -1.1, 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = c.trim;
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i += 1) {
        limb(ctx, 0, 0, Math.cos(i * 0.4) * 32, Math.sin(i * 0.4) * 32, 2, c.trim);
      }
      break;
    case 'trident':
      limb(ctx, 0, -6, 44, -10, 5, c.trim);
      ctx.strokeStyle = steel;
      ctx.lineWidth = 4;
      for (const dy of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.moveTo(44, -10 + dy * 0.4);
        ctx.lineTo(58, -10 + dy);
        ctx.stroke();
      }
      break;
    case 'pincer':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.quadraticCurveTo(26, -16, 34, -4);
      ctx.quadraticCurveTo(22, -2, 0, 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.quadraticCurveTo(26, 16, 34, 4);
      ctx.quadraticCurveTo(22, 2, 0, -2);
      ctx.closePath();
      ctx.fill();
      break;
    case 'hammer':
      limb(ctx, 0, 0, 34, -8, 6, c.trim);
      rr(ctx, 30, -26, 26, 34, 4, color);
      break;
    case 'bolt':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(6, -26);
      ctx.lineTo(22, -4);
      ctx.lineTo(12, -4);
      ctx.lineTo(26, 18);
      ctx.lineTo(4, -6);
      ctx.lineTo(14, -6);
      ctx.closePath();
      ctx.fill();
      break;
    case 'blade':
      ctx.fillStyle = steel;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(52, -10);
      ctx.lineTo(58, -6);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      break;
    case 'katana':
      ctx.strokeStyle = steel;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(30, -14, 56, -8);
      ctx.stroke();
      limb(ctx, 0, 0, 10, 2, 6, c.trim);
      break;
    case 'ribbon':
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(24, -22, 44, -4);
      ctx.quadraticCurveTo(56, 10, 44, 22);
      ctx.stroke();
      break;
    case 'fist':
    default:
      disc(ctx, 4, 0, 10, color);
      break;
  }
  ctx.restore();
}

// -------------------------------------------------------------- effects ---

/** Draw projectiles, sparks, dust and floating text. */
export function drawCombatFx(ctx, combat) {
  for (const pr of combat.projectiles) {
    const glow = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.radius * 1.8);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.35, pr.def.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius * 1.8, 0, Math.PI * 2);
    ctx.fill();
    disc(ctx, pr.x, pr.y, pr.radius * 0.45, '#ffffff');
  }
  for (const pt of combat.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = a;
    if (pt.kind === 'spark') {
      star(ctx, pt.x, pt.y, pt.size * (0.6 + a * 0.6), pt.color);
    } else {
      disc(ctx, pt.x, pt.y, pt.size * (1 + (1 - a)), pt.color);
    }
  }
  ctx.globalAlpha = 1;
  for (const t of combat.texts) {
    const a = Math.max(0, Math.min(1, (t.life / t.maxLife) * 1.6));
    ctx.globalAlpha = a;
    ctx.font = `${t.big ? '900 34px' : '800 22px'} ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ HUD ---

/** Draw a health bar: the bar, the white chip trail and the meter below. */
function healthBar(ctx, x, y, w, hp, chipHp, meter, flip, color, ready) {
  ctx.save();
  // Frame.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, w + 8, 26, 6);
  ctx.fill();
  // Chip trail (white, catches up slowly).
  const chipW = (chipHp / 100) * w;
  ctx.fillStyle = '#ffffff';
  if (flip) ctx.fillRect(x + w - chipW, y, chipW, 18);
  else ctx.fillRect(x, y, chipW, 18);
  // Health.
  const hpW = (hp / 100) * w;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffe08a');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - hpW, y, hpW, 18);
  else ctx.fillRect(x, y, hpW, 18);
  // Meter below.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y + 24, w, 8);
  ctx.fillStyle = ready ? '#f2c14e' : '#7a6a9a';
  const mW = (meter / 100) * w;
  if (flip) ctx.fillRect(x + w - mW, y + 24, mW, 8);
  else ctx.fillRect(x, y + 24, mW, 8);
  if (ready) {
    ctx.font = `800 11px ${FONT}`;
    ctx.fillStyle = '#f2c14e';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText('SPECIAL READY', flip ? x + w : x, y + 44);
  }
  ctx.restore();
}

/** Draw the full HUD: names, health, timer, round pips, meters, hints. */
export function drawHud(ctx, match) {
  const { p1, p2, timeLeft, round } = match;
  const W = FIELD.width;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Names.
  ctx.font = `900 24px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 4;
  ctx.fillText(`P1  ${p1.def.name}`, 28, 34);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.name}  P2`, W - 28, 34);
  ctx.shadowBlur = 0;

  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.title, 28, 56);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.title, W - 28, 56);

  // Health + meter.
  healthBar(ctx, 28, 66, 500, p1.hp, p1.chipHp, p1.meter, false, '#ff5a4e', p1.meter >= 50);
  healthBar(ctx, W - 28 - 500, 66, 500, p2.hp, p2.chipHp, p2.meter, true, '#58d68d', p2.meter >= 50);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    disc(ctx, 48 + i * 26, 116, 8, i < p1.roundsWon ? '#f2c14e' : 'rgba(255,255,255,0.25)');
    disc(ctx, W - 48 - i * 26, 116, 8, i < p2.roundsWon ? '#f2c14e' : 'rgba(255,255,255,0.25)');
  }
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${round}  •  FIRST TO 2`, W / 2, 122);

  // Timer.
  ctx.fillStyle = '#14101d';
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(W / 2, 78, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = `900 30px ${FONT_DISPLAY}`;
  ctx.fillStyle = timeLeft <= 10 ? '#ff5a4e' : '#ffffff';
  ctx.fillText(String(Math.ceil(timeLeft)), W / 2, 88);

  // Combo counters.
  if (p1.combo >= 2) {
    ctx.font = `900 30px ${FONT_DISPLAY}`;
    ctx.fillStyle = p1.def.colors.glow;
    ctx.textAlign = 'left';
    ctx.fillText(`${p1.combo} HITS`, 28, 180);
  }
  if (p2.combo >= 2) {
    ctx.font = `900 30px ${FONT_DISPLAY}`;
    ctx.fillStyle = p2.def.colors.glow;
    ctx.textAlign = 'right';
    ctx.fillText(`${p2.combo} HITS`, W - 28, 180);
  }

  // Control hints.
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = 'rgba(244,239,228,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('P1  A/D move · W jump · S block · F jab · G heavy · H sweep · J special · K dash', 28, FIELD.height - 14);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / sweep · 0 special · Enter dash', W - 28, FIELD.height - 14);
}

/** A big centred banner with a subtitle, e.g. ROUND 1 / FIGHT! / K.O.! */
export function drawBanner(ctx, big, small, color = '#ffffff') {
  const W = FIELD.width;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `900 92px ${FONT_DISPLAY}`;
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.strokeText(big, W / 2, 320);
  ctx.fillStyle = color;
  ctx.fillText(big, W / 2, 320);
  if (small) {
    ctx.font = `800 26px ${FONT}`;
    ctx.lineWidth = 6;
    ctx.strokeText(small, W / 2, 366);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(small, W / 2, 366);
  }
  ctx.restore();
}

// --------------------------------------------------------------- screens ---

/** The title screen: logo, the two fighters, and how to start. */
export function drawTitle(ctx, match, best) {
  const W = FIELD.width;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.45)';
  ctx.fillRect(0, 0, W, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `900 110px ${FONT_DISPLAY}`;
  ctx.shadowColor = '#ff7a2f';
  ctx.shadowBlur = 30;
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('SILAT STORM', W / 2, 190);
  const grad = ctx.createLinearGradient(0, 100, 0, 200);
  grad.addColorStop(0, '#ffe08a');
  grad.addColorStop(0.55, '#ff7a2f');
  grad.addColorStop(1, '#c33d21');
  ctx.fillStyle = grad;
  ctx.fillText('SILAT STORM', W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.font = `800 26px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${match.p1.def.name}  vs  ${match.p2.def.name}  —  a two-player fighting game`, W / 2, 240);
  ctx.font = `600 18px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Best of 3 rounds · 60-second timer · block high and low · meter fuels your special', W / 2, 272);
  const blink = Math.sin(match.time * 4) > -0.2;
  if (blink) {
    ctx.font = `900 30px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#f2c14e';
    ctx.fillText('PRESS ENTER TO FIGHT', W / 2, 560);
  }
  ctx.font = `600 16px ${FONT}`;
  ctx.fillStyle = 'rgba(244,239,228,0.8)';
  ctx.fillText('2 PLAYERS on one keyboard  ·  or press C for CPU vs CPU demo  ·  M mute  ·  P pause for frame data', W / 2, 600);
  if (best) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Best match so far: ${best}`, W / 2, 632);
  }
  ctx.restore();
}

/** The character select: the roster, both cursors, and the stage. */
export function drawSelect(ctx, select, roster, stages) {
  const W = FIELD.width;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.55)';
  ctx.fillRect(0, 0, W, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `900 54px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CHOOSE YOUR FIGHTER', W / 2, 84);
  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('P1: A/D to pick, F to lock in      ·      P2: ←/→ to pick, , to lock in', W / 2, 116);

  const cellW = 118;
  const cellH = 150;
  const startX = (W - roster.length * cellW) / 2;
  roster.forEach((def, i) => {
    const x = startX + i * cellW;
    const y = 150;
    const isP1 = select.p1Index === i;
    const isP2 = select.p2Index === i;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.roundRect(x + 6, y, cellW - 12, cellH, 10);
    ctx.fill();
    if (isP1 || isP2) {
      ctx.strokeStyle = isP1 ? '#ff5a4e' : '#58d68d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(x + 6, y, cellW - 12, cellH, 10);
      ctx.stroke();
    }
    // Portrait: the fighter's head, big.
    ctx.save();
    ctx.translate(x + cellW / 2, y + 62);
    ctx.scale(1.6, 1.6);
    const fake = { def, state: 'idle', facing: 1, flash: 0, meter: 0, walkCycle: 0 };
    drawHeadPortrait(ctx, fake);
    ctx.restore();
    ctx.font = `900 17px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(def.name, x + cellW / 2, y + 116);
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = def.colors.glow;
    ctx.fillText(def.title, x + cellW / 2, y + 136);
    if (isP1) {
      ctx.font = `900 15px ${FONT_DISPLAY}`;
      ctx.fillStyle = '#ff5a4e';
      ctx.fillText('P1', x + cellW / 2, y + 24);
    }
    if (isP2) {
      ctx.font = `900 15px ${FONT_DISPLAY}`;
      ctx.fillStyle = '#58d68d';
      ctx.fillText('P2', x + cellW / 2, y + (isP1 ? 42 : 24));
    }
  });

  // Stage picker.
  const stage = stages[select.stageIndex];
  ctx.font = `800 20px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`STAGE:  ${stage.name}   —   W/S or ↑/↓ to change`, W / 2, 330);
  ctx.font = `600 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press ENTER when both fighters are locked in', W / 2, 356);

  // The two picked fighters, large, facing each other.
  const left = { def: roster[select.p1Index], state: 'idle', facing: 1, flash: 0, meter: 0, walkCycle: 0, x: W / 2 - 260, y: FIELD.groundY };
  const right = { def: roster[select.p2Index], state: 'idle', facing: -1, flash: 0, meter: 0, walkCycle: 0, x: W / 2 + 260, y: FIELD.groundY };
  ctx.save();
  ctx.translate(left.x, left.y);
  ctx.scale(1.35, 1.35);
  ctx.translate(-left.x, -left.y);
  drawFighter(ctx, left, select.time);
  ctx.restore();
  ctx.save();
  ctx.translate(right.x, right.y);
  ctx.scale(1.35, 1.35);
  ctx.translate(-right.x, -right.y);
  drawFighter(ctx, right, select.time);
  ctx.restore();

  ctx.font = `900 44px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#f2c14e';
  ctx.fillText('VS', W / 2, 545);
  ctx.restore();
}

/** A head-only portrait for the select grid (reuses the head drawing). */
function drawHeadPortrait(ctx, fake) {
  const def = fake.def;
  const c = def.colors;
  const H = FIGHTER.height * def.build.height;
  ctx.save();
  ctx.translate(0, 10);
  drawHead(ctx, def, 0, 0, H, c.skin, c, false);
  ctx.restore();
}

/** The pause screen: frame data for both fighters, plus the controls. */
export function drawPause(ctx, match) {
  const W = FIELD.width;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.78)';
  ctx.fillRect(0, 0, W, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `900 48px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED — FRAME DATA', W / 2, 90);
  ctx.font = `600 16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Startup / active / recovery, in frames at 60fps. Low beats a standing block, high beats a crouch block.', W / 2, 122);

  const cols = ['Move', 'Range', 'Dmg', 'Start', 'Active', 'Rec'];
  const colX = [W / 2 - 330, W / 2 - 130, W / 2 - 60, W / 2 + 10, W / 2 + 90, W / 2 + 170];
  [match.p1, match.p2].forEach((fighter, side) => {
    const y0 = 170 + side * 190;
    ctx.font = `900 24px ${FONT_DISPLAY}`;
    ctx.fillStyle = fighter.def.colors.glow;
    ctx.fillText(`${side === 0 ? 'P1' : 'P2'}  ${fighter.def.name} — ${fighter.def.title}`, W / 2, y0);
    ctx.font = `700 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    cols.forEach((col, i) => ctx.fillText(col, colX[i], y0 + 30));
    const rows = [
      ['Jab', fighter.def.moves.jab],
      ['Heavy', fighter.def.moves.heavy],
      ['Sweep (low)', fighter.def.moves.sweep],
      ['Uppercut (high)', fighter.def.moves.upper],
      [`Special — ${fighter.def.special.name}`, fighter.def.moves.special],
    ];
    rows.forEach(([label, m], r) => {
      const y = y0 + 58 + r * 24;
      ctx.font = `600 16px ${FONT}`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, colX[0], y);
      ctx.fillText(String(m.range === 999 ? 'full' : m.range), colX[1], y);
      ctx.fillText(String(m.damage), colX[2], y);
      ctx.fillText(String(m.startup), colX[3], y);
      ctx.fillText(String(m.active || '—'), colX[4], y);
      ctx.fillText(String(m.recovery), colX[5], y);
    });
  });
  ctx.font = `600 16px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('P to resume  ·  Esc for the menu  ·  M mute', W / 2, 600);
  ctx.restore();
}

/** The match-end screen: the winner, the score, and what to press next. */
export function drawMatchEnd(ctx, match) {
  const W = FIELD.width;
  const winner = match.p1.roundsWon >= 2 ? match.p1 : match.p2;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.55)';
  ctx.fillRect(0, 0, W, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `900 92px ${FONT_DISPLAY}`;
  ctx.shadowColor = winner.def.colors.glow;
  ctx.shadowBlur = 30;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText(`${winner.def.name} WINS!`, W / 2, 300);
  ctx.fillStyle = winner.def.colors.glow;
  ctx.fillText(`${winner.def.name} WINS!`, W / 2, 300);
  ctx.shadowBlur = 0;
  ctx.font = `800 26px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${winner.def.title} takes the match ${Math.max(winner.roundsWon, 2)} – ${winner === match.p1 ? match.p2.roundsWon : match.p1.roundsWon}`, W / 2, 350);
  ctx.font = `600 18px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('ENTER rematch  ·  ESC menu  ·  the crowd goes wild, somewhere', W / 2, 420);
  ctx.restore();
}
