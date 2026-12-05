import { UNITS } from '../data/units';
import type { Rarity, UnitEntity, UnitId } from '../types/game';
import { DIESEL_PALETTE } from './palette';

interface FactionPalette {
  armor: string;
  armorDark: string;
  armorLight: string;
  armorSpec: string;
  coat: string;
  coatDark: string;
  trim: string;
  visor: string;
  accent: string;
  ring: string;
}

const PLAYER_PALETTE: FactionPalette = {
  armor: '#4D7C57',
  armorDark: '#233D29',
  armorLight: '#7EBD88',
  armorSpec: '#B7E7BE',
  coat: '#355440',
  coatDark: '#1C3024',
  trim: '#E0B243',
  visor: '#86EFAC',
  accent: '#FACC15',
  ring: 'rgba(110, 231, 130, 0.85)',
};

const ENEMY_PALETTE: FactionPalette = {
  armor: '#913825',
  armorDark: '#47180F',
  armorLight: '#DC6745',
  armorSpec: '#F6A58A',
  coat: '#56241B',
  coatDark: '#2A100C',
  trim: '#D1913E',
  visor: '#FDBA74',
  accent: '#FB923C',
  ring: 'rgba(251, 122, 46, 0.88)',
};

const INK = DIESEL_PALETTE.ink;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rad: number
): void {
  const r = Math.min(rad, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawRivetDot(ctx: CanvasRenderingContext2D, x: number, y: number, rad: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fill();
}

function drawStarBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  rot = 0
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / points;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * Rarity Prestige Ground Aura:
 * Makes White < Blue < Purple (Epic) < Gold (Legendary) unmistakable at a glance!
 */
function drawRarityAura(
  ctx: CanvasRenderingContext2D,
  rarity: Rarity,
  r: number,
  pal: FactionPalette,
  time: number
): void {
  const baseY = r * 0.46;

  // Ground contact shadow + faction tactical ring
  ctx.fillStyle = 'rgba(3, 6, 9, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, baseY, r * 1.08, r * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.ring;
  ctx.lineWidth = rarity === 'legendary' ? 2.6 : 2.1;
  ctx.stroke();

  if (rarity === 'rare') {
    // Cobalt precision brackets around base
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, baseY, r * 1.18, r * 0.57, 0, -0.42, 0.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, baseY, r * 1.18, r * 0.57, 0, Math.PI - 0.42, Math.PI + 0.42);
    ctx.stroke();
  } else if (rarity === 'epic') {
    // Pulsing double amethyst aura + 4 rotating arcane-steel ticks
    const pulse = 0.72 + Math.sin(time * 4.2) * 0.24;
    ctx.fillStyle = `rgba(168, 85, 247, ${0.18 * pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, baseY, r * 1.34, r * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(216, 180, 254, ${0.82 * pulse})`;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, baseY, r * 1.24, r * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();

    const rot = time * 1.35;
    ctx.fillStyle = '#E9D5FF';
    for (let i = 0; i < 4; i++) {
      const a = rot + (i * Math.PI) / 2;
      const px = Math.cos(a) * r * 1.24;
      const py = baseY + Math.sin(a) * r * 0.6;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.4, r * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (rarity === 'legendary') {
    // Molten-gold radiant hero halo + rotating 6-point solar ticks + orbiting ember motes
    const pulse = 0.78 + Math.sin(time * 5.0) * 0.22;
    ctx.fillStyle = `rgba(250, 204, 21, ${0.22 * pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, baseY, r * 1.48, r * 0.74, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(253, 224, 71, ${0.95 * pulse})`;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(0, baseY, r * 1.32, r * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(249, 115, 22, 0.78)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, baseY, r * 1.46, r * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 3 orbiting golden sparks around base
    const orbit = time * 2.1;
    for (let i = 0; i < 3; i++) {
      const a = orbit + (i * Math.PI * 2) / 3;
      const px = Math.cos(a) * r * 1.38;
      const py = baseY + Math.sin(a) * r * 0.68 - Math.abs(Math.sin(time * 3.2 + i)) * r * 0.12;
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.8, r * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Heavy caterpillar-tracked siege tank (Ironclad Mortar):
 * Riveted side skirts, dual animated rolling treads, brass bulldozer prow teeth,
 * twin glowing exhaust pipes, spoked cupola + rifled brass mortar barrel with star muzzle blast!
 */
function drawTrackedTank(
  ctx: CanvasRenderingContext2D,
  u: UnitEntity,
  r: number,
  pal: FactionPalette,
  time: number
): void {
  const hullAng = u.hullAngle ?? (u.owner === 'player' ? -Math.PI / 2 : Math.PI / 2);
  const aimAng = u.aimAngle ?? hullAng;
  const vibration = u.isMoving ? Math.sin(u.walkPhase * 3.1) * 0.45 : 0;
  const recoil = u.attackAnim > 0 ? Math.sin(u.attackAnim * Math.PI) * r * 0.4 : 0;

  // 1. Hull & Rolling Caterpillar Treads (oriented along hullAng)
  ctx.save();
  ctx.translate(0, vibration);
  ctx.rotate(hullAng + Math.PI / 2); // Local -Y is forward

  const treadW = r * 0.46;
  const treadH = r * 1.72;
  const treadOffset = r * 0.7;

  // Dual heavy steel tracks with animated rolling cleats & armored side skirts
  const cleatPhase = ((u.walkPhase * 0.55) % 1 + 1) % 1;
  for (const side of [-1, 1]) {
    const tx = side * treadOffset - treadW / 2;
    const ty = -treadH / 2;
    ctx.fillStyle = '#1A2025';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    drawRoundedRect(ctx, tx, ty, treadW, treadH, r * 0.14);
    ctx.fill();
    ctx.stroke();

    // Rolling tread cleats
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.4;
    const steps = 7;
    const spacing = treadH / steps;
    for (let i = 0; i < steps; i++) {
      const cy = ty + ((i + (1 - cleatPhase)) % steps) * spacing + 1;
      if (cy > ty + 1.5 && cy < ty + treadH - 1.5) {
        ctx.beginPath();
        ctx.moveTo(tx + 1.8, cy);
        ctx.lineTo(tx + treadW - 1.8, cy);
        ctx.stroke();
      }
    }

    // Armored skirt guard plate overlapping outer edge
    ctx.fillStyle = pal.armorDark;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    const skirtX = side < 0 ? tx - r * 0.04 : tx + treadW * 0.48;
    drawRoundedRect(ctx, skirtX, ty + r * 0.16, treadW * 0.56, treadH - r * 0.32, r * 0.08);
    ctx.fill();
    ctx.stroke();
    // Brass bolts on side skirts
    drawRivetDot(ctx, skirtX + treadW * 0.28, -r * 0.44, r * 0.045, pal.trim);
    drawRivetDot(ctx, skirtX + treadW * 0.28, 0, r * 0.045, pal.trim);
    drawRivetDot(ctx, skirtX + treadW * 0.28, r * 0.44, r * 0.045, pal.trim);
  }

  // Front brass siege ram teeth (-Y prow)
  ctx.fillStyle = '#D9A73B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  for (const px of [-r * 0.4, -r * 0.13, r * 0.13, r * 0.4]) {
    ctx.beginPath();
    ctx.moveTo(px - r * 0.09, -r * 0.72);
    ctx.lineTo(px, -r * 0.96);
    ctx.lineTo(px + r * 0.09, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Main sloped riveted hull body
  const hullW = r * 1.22;
  const hullH = r * 1.52;
  ctx.fillStyle = pal.armorDark;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  drawRoundedRect(ctx, -hullW / 2, -hullH / 2, hullW, hullH, r * 0.18);
  ctx.fill();
  ctx.stroke();

  // Inner armored top deck plate with upper bevel specular edge
  ctx.fillStyle = pal.armor;
  drawRoundedRect(ctx, -hullW * 0.41, -hullH * 0.42, hullW * 0.82, hullH * 0.84, r * 0.12);
  ctx.fill();
  ctx.fillStyle = pal.armorLight;
  ctx.fillRect(-hullW * 0.36, -hullH * 0.4, hullW * 0.72, r * 0.14);

  // Corner deck rivets
  for (const rx of [-hullW * 0.32, hullW * 0.32]) {
    for (const ry of [-hullH * 0.32, hullH * 0.12]) {
      drawRivetDot(ctx, rx, ry, r * 0.045, pal.trim);
    }
  }

  // Rear twin diesel exhaust grates & pulsing molten furnace glow (+Y rear of hull)
  ctx.fillStyle = '#0F1519';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.fillRect(-hullW * 0.36, hullH * 0.22, hullW * 0.72, hullH * 0.2);
  ctx.strokeRect(-hullW * 0.36, hullH * 0.22, hullW * 0.72, hullH * 0.2);
  const heatGlow = 0.7 + Math.sin(time * 8.5) * 0.3;
  ctx.fillStyle = `rgba(251, 146, 60, ${heatGlow})`;
  ctx.fillRect(-hullW * 0.28, hullH * 0.26, hullW * 0.2, hullH * 0.11);
  ctx.fillRect(hullW * 0.08, hullH * 0.26, hullW * 0.2, hullH * 0.11);
  // Twin vertical brass exhaust mufflers
  ctx.fillStyle = '#334155';
  ctx.fillRect(-hullW * 0.44, hullH * 0.18, r * 0.14, r * 0.34);
  ctx.strokeRect(-hullW * 0.44, hullH * 0.18, r * 0.14, r * 0.34);
  ctx.fillRect(hullW * 0.44 - r * 0.14, hullH * 0.18, r * 0.14, r * 0.34);
  ctx.strokeRect(hullW * 0.44 - r * 0.14, hullH * 0.18, r * 0.14, r * 0.34);

  // Front glacis brass headlight slits
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(-hullW * 0.32, -hullH * 0.48, r * 0.16, r * 0.09);
  ctx.fillRect(hullW * 0.32 - r * 0.16, -hullH * 0.48, r * 0.16, r * 0.09);

  ctx.restore();

  // 2. Independently Rotating Heavy Siege Mortar Turret (oriented along aimAng!)
  ctx.save();
  ctx.translate(0, -r * 0.14 + vibration);
  ctx.rotate(aimAng + Math.PI / 2); // Local -Y points straight toward target

  // Twin hydraulic recoil pistons flanking mortar barrel
  const barrelW = r * 0.38;
  const barrelLen = r * 1.24;
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.fillRect(-barrelW * 0.72, -barrelLen * 0.65 + recoil * 0.5, r * 0.1, barrelLen * 0.52);
  ctx.strokeRect(-barrelW * 0.72, -barrelLen * 0.65 + recoil * 0.5, r * 0.1, barrelLen * 0.52);
  ctx.fillRect(barrelW * 0.72 - r * 0.1, -barrelLen * 0.65 + recoil * 0.5, r * 0.1, barrelLen * 0.52);
  ctx.strokeRect(barrelW * 0.72 - r * 0.1, -barrelLen * 0.65 + recoil * 0.5, r * 0.1, barrelLen * 0.52);

  // Heavy rifled mortar barrel pointing -Y
  ctx.fillStyle = '#252E35';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  drawRoundedRect(ctx, -barrelW / 2, -barrelLen + recoil, barrelW, barrelLen * 0.94, r * 0.08);
  ctx.fill();
  ctx.stroke();
  // Specular barrel highlight strip
  ctx.fillStyle = '#64748B';
  ctx.fillRect(-barrelW * 0.22, -barrelLen + recoil + r * 0.14, barrelW * 0.2, barrelLen * 0.72);

  // Double burnished brass artillery barrel bands & fluted muzzle brake
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-barrelW * 0.58, -barrelLen + recoil + r * 0.16, barrelW * 1.16, r * 0.14);
  ctx.fillRect(-barrelW * 0.54, -barrelLen + recoil + r * 0.44, barrelW * 1.08, r * 0.1);
  ctx.fillStyle = '#11161A';
  ctx.strokeStyle = INK;
  ctx.fillRect(-barrelW * 0.68, -barrelLen + recoil - r * 0.08, barrelW * 1.36, r * 0.18);
  ctx.strokeRect(-barrelW * 0.68, -barrelLen + recoil - r * 0.08, barrelW * 1.36, r * 0.18);

  // Dramatic 6-point star muzzle blast flash on fire!
  if (u.attackAnim > 0.48) {
    const flash = (u.attackAnim - 0.48) / 0.52;
    ctx.fillStyle = 'rgba(251, 146, 60, 0.9)';
    drawStarBurst(ctx, 0, -barrelLen + recoil - r * 0.18, r * (0.58 + flash * 0.35), r * 0.24, 6, flash);
    ctx.fill();
    ctx.fillStyle = '#FEF9C3';
    drawStarBurst(ctx, 0, -barrelLen + recoil - r * 0.16, r * (0.34 + flash * 0.16), r * 0.14, 6, -flash);
    ctx.fill();
  }

  // Layered octagonal armored turret cupola with beveled top highlight
  const turR = r * 0.58;
  ctx.fillStyle = pal.armor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const px = Math.cos(a) * turR;
    const py = Math.sin(a) * turR;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner raised brass turret ring
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, r * 0.02, r * 0.38, 0, Math.PI * 2);
  ctx.stroke();

  // Commander cupola hatch & optic lens
  ctx.fillStyle = pal.armorDark;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, r * 0.06, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(-r * 0.12, -r * 0.26, r * 0.24, r * 0.1);

  ctx.restore();
}

/**
 * Heavy bipedal war-walker mechs (Aegis Automaton & Siege Dreadnought):
 * Multi-plate hydraulic legs, beveled boiler hull, shoulder spikes & banners,
 * animated smoking chimneys, glowing furnace/amethyst core, Gothic tower shield / 3-prong claw,
 * and sweeping kinetic hammer/maul shockwaves!
 */
function drawHeavyMech(
  ctx: CanvasRenderingContext2D,
  u: UnitEntity,
  r: number,
  pal: FactionPalette,
  isRearView: boolean,
  time: number
): void {
  const isDread = u.unitId === 'siege_dreadnought';
  const aimAng = u.aimAngle ?? (isRearView ? -Math.PI / 2 : Math.PI / 2);
  const aimCos = Math.cos(aimAng);
  const stride = u.isMoving ? Math.sin(u.walkPhase * 0.72) : 0;
  const stompBob = u.isMoving ? Math.abs(stride) * r * 0.11 : Math.sin(time * 2.8) * r * 0.03;
  const swayX = u.isMoving ? stride * r * 0.08 : 0;
  const atkCurve = u.attackAnim > 0 ? Math.sin(u.attackAnim * Math.PI) : 0;

  // 1. Articulated Heavy Hydraulic Legs with Shin Plates & Piston Claws
  const legSpread = r * 0.45;
  const leftLegY = r * 0.3 + stride * r * 0.3;
  const rightLegY = r * 0.3 - stride * r * 0.3;

  for (const [lx, ly] of [
    [-legSpread, leftLegY],
    [legSpread, rightLegY],
  ]) {
    // Upper hydraulic piston shaft
    ctx.fillStyle = '#475569';
    ctx.fillRect(lx - r * 0.1, ly - r * 0.46, r * 0.2, r * 0.28);
    // Heavy armored greave & clawed boot
    ctx.fillStyle = '#1E272E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    drawRoundedRect(ctx, lx - r * 0.24, ly - r * 0.24, r * 0.48, r * 0.54, r * 0.11);
    ctx.fill();
    ctx.stroke();
    // Greave front armor plate + metallic highlight
    ctx.fillStyle = pal.armorDark;
    drawRoundedRect(ctx, lx - r * 0.17, ly - r * 0.18, r * 0.34, r * 0.34, r * 0.07);
    ctx.fill();
    // Brass knee bolt
    ctx.fillStyle = isDread ? '#FACC15' : pal.trim;
    ctx.fillRect(lx - r * 0.16, ly - r * 0.06, r * 0.32, r * 0.1);
  }

  // Torso group
  ctx.save();
  ctx.translate(swayX + aimCos * r * 0.08, -r * 0.26 - stompBob);

  const thrustY = (isRearView ? -1 : 1) * atkCurve * r * 0.5;
  const thrustX = aimCos * atkCurve * r * 0.34;

  // 2. Arms & Signature Heavy War Weapons
  const drawArms = () => {
    const armY = isRearView ? -r * 0.16 : r * 0.14;
    // Left arm: Gothic Aegis Tower Shield OR Gilded 3-Prong Siege Power Claw
    ctx.save();
    ctx.translate(-r * 0.84 + thrustX * 0.5, armY + thrustY * 0.65);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    if (isDread) {
      // Colossal 3-Prong Hydraulic Siege Claw
      ctx.fillStyle = '#2B343C';
      drawRoundedRect(ctx, -r * 0.26, -r * 0.36, r * 0.52, r * 0.7, r * 0.11);
      ctx.fill();
      ctx.stroke();
      // Brass knuckle collar
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(-r * 0.24, -r * 0.08, r * 0.48, r * 0.18);
      // 3 razor gilded siege prongs
      const clawDir = isRearView ? -1 : 1;
      ctx.fillStyle = '#FACC15';
      for (const cx of [-r * 0.17, 0, r * 0.17]) {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.07, clawDir * r * 0.3);
        ctx.lineTo(cx, clawDir * r * (cx === 0 ? 0.72 : 0.62));
        ctx.lineTo(cx + r * 0.07, clawDir * r * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Curved Gothic-Diesel Aegis Bulwark Tower Shield with Amethyst Core & Brass Cross
      ctx.fillStyle = pal.armorDark;
      drawRoundedRect(ctx, -r * 0.3, -r * 0.52, r * 0.6, r * 1.04, r * 0.18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.armorLight;
      drawRoundedRect(ctx, -r * 0.22, -r * 0.42, r * 0.44, r * 0.84, r * 0.12);
      ctx.fill();
      // Brass cross trim
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-r * 0.06, -r * 0.42, r * 0.12, r * 0.84);
      ctx.fillRect(-r * 0.22, -r * 0.06, r * 0.44, r * 0.12);
      // Glowing violet shield emitter jewel
      ctx.fillStyle = '#D8B4FE';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Right arm: Gilded Double-Headed Siege Maul (Dread) OR Rotary Kinetic Hammer (Aegis)
    ctx.save();
    ctx.translate(r * 0.84 + thrustX, armY + thrustY);
    ctx.rotate((isRearView ? -1 : 1) * (-0.25 + atkCurve * 0.9));
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    // Armored forearm housing
    ctx.fillStyle = isDread ? '#3A3122' : '#2C3744';
    drawRoundedRect(ctx, -r * 0.22, -r * 0.32, r * 0.44, r * 0.64, r * 0.1);
    ctx.fill();
    ctx.stroke();
    // Hammer head protruding forward
    const headDir = isRearView ? -1 : 1;
    ctx.fillStyle = isDread ? '#FACC15' : '#A855F7';
    drawRoundedRect(ctx, -r * 0.34, headDir * r * 0.3 - r * 0.16, r * 0.68, r * 0.32, r * 0.08);
    ctx.fill();
    ctx.stroke();
    // Specular edge on hammer head
    ctx.fillStyle = isDread ? '#FEF9C3' : '#E9D5FF';
    ctx.fillRect(-r * 0.26, headDir * r * 0.3 - r * 0.08, r * 0.52, r * 0.09);

    if (atkCurve > 0.28) {
      // Sweeping kinetic impact crescent shockwave
      const arcDir = isRearView ? -Math.PI / 2 : Math.PI / 2;
      ctx.strokeStyle = isDread ? 'rgba(253, 224, 71, 0.92)' : 'rgba(216, 180, 254, 0.92)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, headDir * r * 0.34, r * (0.58 + atkCurve * 0.22), arcDir - 1.05, arcDir + 1.05);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, headDir * r * 0.34, r * (0.5 + atkCurve * 0.18), arcDir - 0.85, arcDir + 0.85);
      ctx.stroke();
    }
    ctx.restore();
  };

  if (isRearView) drawArms();

  // 3. Broad Hulking Armored Chassis & Multi-Layer Pauldrons
  ctx.fillStyle = isDread ? (u.owner === 'player' ? '#4F6A3F' : '#852D14') : pal.armor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, -r * 0.86, -r * 0.6, r * 1.72, r * 1.12, r * 0.24);
  ctx.fill();
  ctx.stroke();

  // Top armor bevel highlight strip
  ctx.fillStyle = pal.armorLight;
  drawRoundedRect(ctx, -r * 0.74, -r * 0.54, r * 1.48, r * 0.26, r * 0.12);
  ctx.fill();

  // Oversized riveted shoulder pauldrons with brass trim & studs
  for (const side of [-1, 1]) {
    const px = side * r * 0.66;
    ctx.fillStyle = isDread ? '#D9A73B' : pal.armorDark;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    drawRoundedRect(ctx, px - r * 0.31, -r * 0.64, r * 0.62, r * 0.58, r * 0.16);
    ctx.fill();
    ctx.stroke();
    // Faction stripe on pauldron
    ctx.fillStyle = isDread ? '#991B1B' : pal.trim;
    ctx.fillRect(px - r * 0.22, -r * 0.44, r * 0.44, r * 0.15);
    drawRivetDot(ctx, px - r * 0.16, -r * 0.54, r * 0.05, '#FEF08A');
    drawRivetDot(ctx, px + r * 0.16, -r * 0.54, r * 0.05, '#FEF08A');
  }

  // Twin rear boiler smokestacks with coal-ember glow & dark comic diesel exhaust plumes
  for (const sx of [-r * 0.38, r * 0.38]) {
    const sy = isRearView ? r * 0.12 : -r * 0.52;
    ctx.fillStyle = '#182026';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = isDread ? '#FACC15' : '#FB923C';
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
    // Layered comic diesel exhaust puffs drifting upward
    for (let p = 0; p < 2; p++) {
      const puffCycle = (time * 1.9 + p * 0.5 + (sx > 0 ? 0.22 : 0)) % 1;
      const puffX = sx + Math.sin(time * 2.8 + sx + p * 2.1) * r * (0.1 + puffCycle * 0.1);
      const puffY = sy - r * 0.12 - puffCycle * r * 0.68;
      const puffR = r * (0.11 + puffCycle * 0.16);
      const alpha = (1 - puffCycle) * 0.52;
      ctx.fillStyle = `rgba(30, 38, 46, ${alpha})`;
      ctx.strokeStyle = `rgba(9, 13, 15, ${alpha * 0.85})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(puffX, puffY, puffR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha * 0.45})`;
      ctx.beginPath();
      ctx.arc(puffX - puffR * 0.22, puffY - puffR * 0.2, puffR * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Dreadnought gilded war banner crest above chassis
  if (isDread) {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.98);
    ctx.lineTo(-r * 0.22, -r * 0.56);
    ctx.lineTo(r * 0.22, -r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (isRearView) {
    // REAR VIEW: Glowing central furnace reactor core & heavy spine armor!
    ctx.fillStyle = '#11181D';
    ctx.strokeStyle = isDread ? '#FACC15' : '#C084FC';
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, -r * 0.34, -r * 0.2, r * 0.68, r * 0.58, r * 0.14);
    ctx.fill();
    ctx.stroke();

    const corePulse = 0.88 + Math.sin(time * 6) * 0.14;
    ctx.fillStyle = isDread ? '#FACC15' : '#C084FC';
    ctx.beginPath();
    ctx.arc(0, r * 0.09, r * 0.2 * corePulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(0, r * 0.09, r * 0.09, 0, Math.PI * 2);
    ctx.fill();

    // Armored dome crown peeking over shoulders
    ctx.fillStyle = pal.armorDark;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -r * 0.44, r * 0.3, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // FRONT VIEW: Iconic Dreadnought armored sarcophagus faceplate + glowing eye visor + grille!
    ctx.fillStyle = '#141B20';
    ctx.strokeStyle = isDread ? '#FACC15' : pal.trim;
    ctx.lineWidth = 1.7;
    drawRoundedRect(ctx, -r * 0.38, -r * 0.32, r * 0.76, r * 0.64, r * 0.14);
    ctx.fill();
    ctx.stroke();

    // Glowing menacing visor slit with inner bright beam
    ctx.fillStyle = isDread ? '#FDE047' : '#C084FC';
    ctx.fillRect(-r * 0.26, -r * 0.11, r * 0.52, r * 0.14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-r * 0.18, -r * 0.07, r * 0.36, r * 0.05);

    // Lower furnace respirator grille vents
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.3;
    for (let v = -2; v <= 2; v++) {
      ctx.beginPath();
      ctx.moveTo(v * r * 0.1, r * 0.08);
      ctx.lineTo(v * r * 0.1, r * 0.25);
      ctx.stroke();
    }
  }

  if (!isRearView) drawArms();
  ctx.restore();
}

/**
 * High-Detail Articulated Infantry, Ranged & Healer Units (9 unmistakable dieselpunk figures):
 * Layered beveled armor/coats, sculpted gauntlets holding distinct weapons, bespoke headgear
 * (Prussian spike helm, Brodie goggles, medic cross helm, horned joust visor, pyro hood,
 * welder cog-pack, hooded Tesla sniper, plague-alchemist mask, Solar Hierophant sunburst halo),
 * melee slash arcs, heal pulses, and crisp rear/front perspective!
 */
function drawArticulatedInfantry(
  ctx: CanvasRenderingContext2D,
  u: UnitEntity,
  r: number,
  pal: FactionPalette,
  isRearView: boolean,
  time: number
): void {
  const uid: UnitId = u.unitId;
  const def = UNITS[uid];
  const aimAng = u.aimAngle ?? (isRearView ? -Math.PI / 2 : Math.PI / 2);
  const stride = u.isMoving ? Math.sin(u.walkPhase) : 0;
  const bob = u.isMoving ? Math.abs(stride) * r * 0.11 : Math.sin(time * 3.2) * r * 0.025;
  const atk = u.attackAnim > 0 ? Math.sin(u.attackAnim * Math.PI) : 0;

  // 1. Articulated Alternating Armored Boots with heavy steel toe-caps
  const footSpread = r * 0.33;
  const leftFootY = r * 0.34 + stride * r * 0.34;
  const rightFootY = r * 0.34 - stride * r * 0.34;

  for (const [fx, fy] of [
    [-footSpread, leftFootY],
    [footSpread, rightFootY],
  ]) {
    ctx.fillStyle = '#141B20';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.ellipse(fx, fy, r * 0.25, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Steel boot toe cap highlight
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.ellipse(fx, fy + (isRearView ? -r * 0.09 : r * 0.09), r * 0.14, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body pivot
  ctx.save();
  ctx.translate(0, -r * 0.17 - bob);

  // Helper: Draw unit's signature weapon + armored gauntlet grip aimed accurately along `aimAng`!
  const drawWeapon = () => {
    ctx.save();
    ctx.rotate(aimAng + Math.PI / 2); // Local -Y points strictly along aimAng toward target!

    if (uid === 'trench_warden') {
      // Heavy riveted iron tower shield (left hand) + flanged war mace (right hand)
      const shieldPush = atk * r * 0.24;
      ctx.fillStyle = pal.armorDark;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      drawRoundedRect(ctx, -r * 0.82, -r * 0.82 - shieldPush, r * 0.62, r * 1.0, r * 0.14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.armorLight;
      drawRoundedRect(ctx, -r * 0.74, -r * 0.74 - shieldPush, r * 0.46, r * 0.84, r * 0.1);
      ctx.fill();
      // Brass reinforcement cross & 4 rivets
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-r * 0.74, -r * 0.38 - shieldPush, r * 0.46, r * 0.14);
      ctx.fillRect(-r * 0.56, -r * 0.74 - shieldPush, r * 0.11, r * 0.84);
      drawRivetDot(ctx, -r * 0.66, -r * 0.64 - shieldPush, r * 0.04, '#FEF08A');
      drawRivetDot(ctx, -r * 0.36, -r * 0.64 - shieldPush, r * 0.04, '#FEF08A');

      // Right-hand armored gauntlet + flanged war mace
      ctx.save();
      ctx.translate(r * 0.48, -r * 0.16);
      ctx.rotate(-0.45 + atk * 1.35);
      // Gauntlet
      ctx.fillStyle = pal.armorDark;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Haft
      ctx.fillStyle = '#334155';
      ctx.fillRect(-r * 0.08, -r * 0.82, r * 0.16, r * 0.82);
      ctx.strokeRect(-r * 0.08, -r * 0.82, r * 0.16, r * 0.82);
      // Flanged spiked mace head
      ctx.fillStyle = pal.trim;
      drawStarBurst(ctx, 0, -r * 0.82, r * 0.24, r * 0.13, 6, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Melee cleave arc smear
      if (atk > 0.25) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.88)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(r * 0.15, -r * 0.32, r * 0.86, -Math.PI * 0.85, -Math.PI * 0.15);
        ctx.stroke();
      }
    } else if (uid === 'piston_lancer') {
      // Heavy pneumatic steam lance with glowing azure pressure coils & lance shock cone!
      const thrust = atk * r * 0.74;
      // Armored right gauntlet
      ctx.fillStyle = pal.armorDark;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(r * 0.38, -r * 0.1 - thrust * 0.45, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Lance shaft & brass handguard bell
      ctx.fillStyle = '#475569';
      ctx.fillRect(r * 0.31, -r * 0.86 - thrust, r * 0.14, r * 1.26);
      ctx.strokeRect(r * 0.31, -r * 0.86 - thrust, r * 0.14, r * 1.26);
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.moveTo(r * 0.18, -r * 0.32 - thrust);
      ctx.lineTo(r * 0.38, -r * 0.56 - thrust);
      ctx.lineTo(r * 0.58, -r * 0.32 - thrust);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Blazing steel-cyan lance spearhead
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(r * 0.38, -r * 1.66 - thrust);
      ctx.lineTo(r * 0.2, -r * 0.82 - thrust);
      ctx.lineTo(r * 0.56, -r * 0.82 - thrust);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Specular edge
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.moveTo(r * 0.38, -r * 1.56 - thrust);
      ctx.lineTo(r * 0.33, -r * 0.88 - thrust);
      ctx.lineTo(r * 0.41, -r * 0.88 - thrust);
      ctx.closePath();
      ctx.fill();

      if (atk > 0.25) {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.92)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(r * 0.12, -r * 1.1 - thrust);
        ctx.lineTo(r * 0.38, -r * 1.82 - thrust);
        ctx.lineTo(r * 0.64, -r * 1.1 - thrust);
        ctx.stroke();
      }
    } else if (uid === 'rivet_gunner') {
      // Heavy drum-magazine rivet carbine with brass cooling jacket + 4-point muzzle flash
      const recoil = atk * r * 0.26;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      // Supporting left & right gauntlets
      ctx.fillStyle = pal.armorDark;
      ctx.beginPath();
      ctx.arc(r * 0.18, -r * 0.58 + recoil, r * 0.13, 0, Math.PI * 2);
      ctx.arc(r * 0.34, -r * 0.14 + recoil, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Side drum magazine
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.arc(r * 0.15, -r * 0.44 + recoil, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Rifle receiver & barrel
      ctx.fillStyle = '#242E36';
      ctx.fillRect(r * 0.22, -r * 1.22 + recoil, r * 0.17, r * 1.2);
      ctx.strokeRect(r * 0.22, -r * 1.22 + recoil, r * 0.17, r * 1.2);
      // Brass perforated cooling shroud
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(r * 0.2, -r * 0.92 + recoil, r * 0.21, r * 0.26);
      ctx.strokeRect(r * 0.2, -r * 0.92 + recoil, r * 0.21, r * 0.26);
      if (u.attackAnim > 0.5) {
        ctx.fillStyle = '#FEF08A';
        drawStarBurst(ctx, r * 0.3, -r * 1.32 + recoil, r * 0.34, r * 0.12, 4, 0.4);
        ctx.fill();
      }
    } else if (uid === 'cinder_trooper') {
      // Twin-nozzle brass industrial flamethrower with pilot flame + roaring flame cone
      const recoil = atk * r * 0.16;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      // Fuel hose curving from pack to gun
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(r * 0.32, 0);
      ctx.quadraticCurveTo(r * 0.58, -r * 0.18, r * 0.38, -r * 0.42 + recoil);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      // Heavy gun body
      ctx.fillStyle = '#2C353C';
      drawRoundedRect(ctx, r * 0.16, -r * 1.12 + recoil, r * 0.28, r * 1.08, r * 0.07);
      ctx.fill();
      ctx.stroke();
      // Brass heat shield & twin nozzles
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(r * 0.14, -r * 1.22 + recoil, r * 0.32, r * 0.2);
      ctx.strokeRect(r * 0.14, -r * 1.22 + recoil, r * 0.32, r * 0.2);
      // Ever-lit pilot spark
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(r * 0.3, -r * 1.26 + recoil, r * (0.08 + Math.sin(time * 16) * 0.02), 0, Math.PI * 2);
      ctx.fill();

      if (u.attackAnim > 0.3) {
        ctx.fillStyle = 'rgba(234, 88, 12, 0.9)';
        ctx.beginPath();
        ctx.moveTo(r * 0.3, -r * 1.22);
        ctx.lineTo(-r * 0.02, -r * 1.98);
        ctx.lineTo(r * 0.62, -r * 1.98);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
        ctx.beginPath();
        ctx.moveTo(r * 0.3, -r * 1.24);
        ctx.lineTo(r * 0.14, -r * 1.72);
        ctx.lineTo(r * 0.46, -r * 1.72);
        ctx.closePath();
        ctx.fill();
      }
    } else if (uid === 'voltaic_sniper') {
      // Extra-long triple-coil Tesla railgun with crackling plasma rail & star discharge!
      const recoil = atk * r * 0.28;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      // Railgun twin steel rails
      ctx.fillStyle = '#1E293B';
      drawRoundedRect(ctx, r * 0.16, -r * 1.62 + recoil, r * 0.26, r * 1.58, r * 0.06);
      ctx.fill();
      ctx.stroke();
      // Glowing cyan magnetic acceleration core
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(r * 0.24, -r * 1.56 + recoil, r * 0.1, r * 1.08);
      // 3 copper capacitor coils along barrel
      ctx.fillStyle = '#E0B243';
      for (const cy of [-r * 0.72, -r * 1.04, -r * 1.36]) {
        ctx.fillRect(r * 0.12, cy + recoil, r * 0.34, r * 0.1);
      }
      if (u.attackAnim > 0.4) {
        ctx.fillStyle = '#38BDF8';
        drawStarBurst(ctx, r * 0.29, -r * 1.68 + recoil, r * 0.44, r * 0.16, 6, time * 8);
        ctx.fill();
        ctx.fillStyle = '#F0F9FF';
        ctx.beginPath();
        ctx.arc(r * 0.29, -r * 1.68 + recoil, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (def.healsAllies) {
      // Bespoke healer implements:
      // Frontline Medic = syringe rifle; Steam Artificer = arc wrench;
      // Alchemist Medic = emerald mist-censer staff; Solar Hierophant = blazing Sun-Crozier!
      const lift = atk * r * 0.28;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;

      if (uid === 'ash_inquisitor') {
        // Towering Gilded Solar Crozier Staff
        ctx.fillStyle = '#B45309';
        ctx.fillRect(r * 0.28, -r * 1.32 - lift, r * 0.14, r * 1.36);
        ctx.strokeRect(r * 0.28, -r * 1.32 - lift, r * 0.14, r * 1.36);
        // Blazing 8-point golden sun-crest head
        ctx.fillStyle = '#FACC15';
        drawStarBurst(ctx, r * 0.35, -r * 1.38 - lift, r * 0.38, r * 0.2, 8, time * 1.6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(r * 0.35, -r * 1.38 - lift, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      } else if (uid === 'sapper_engineer') {
        // Heavy Brass Steam-Arc Wrench
        ctx.fillStyle = '#64748B';
        ctx.fillRect(r * 0.27, -r * 1.12 - lift, r * 0.14, r * 1.08);
        ctx.strokeRect(r * 0.27, -r * 1.12 - lift, r * 0.14, r * 1.08);
        ctx.fillStyle = '#2DD4BF';
        ctx.beginPath();
        ctx.arc(r * 0.34, -r * 1.18 - lift, r * 0.26, 0.35 * Math.PI, 1.65 * Math.PI);
        ctx.lineTo(r * 0.34, -r * 1.18 - lift);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (uid === 'field_chirurgeon') {
        // Ornate Alchemist Emerald Censer Staff
        ctx.fillStyle = '#3F4E4F';
        ctx.fillRect(r * 0.28, -r * 1.24 - lift, r * 0.13, r * 1.24);
        ctx.strokeRect(r * 0.28, -r * 1.24 - lift, r * 0.13, r * 1.24);
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(r * 0.34, -r * 1.28 - lift, r * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#D1FAE5';
        ctx.beginPath();
        ctx.arc(r * 0.34, -r * 1.28 - lift, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Frontline Medic: Pneumatic Emerald Syringe Carbine
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(r * 0.24, -r * 1.08 - lift, r * 0.18, r * 1.02);
        ctx.strokeRect(r * 0.24, -r * 1.08 - lift, r * 0.18, r * 1.02);
        ctx.fillStyle = '#34D399';
        ctx.fillRect(r * 0.28, -r * 0.94 - lift, r * 0.1, r * 0.56);
        // Syringe needle tip
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(r * 0.31, -r * 1.26 - lift, r * 0.04, r * 0.2);
      }

      if (atk > 0.18) {
        const ringColor =
          uid === 'ash_inquisitor' ? '#FDE047' : uid === 'sapper_engineer' ? '#2DD4BF' : '#34D399';
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(r * 0.34, -r * 1.26 - lift, r * (0.34 + atk * 0.38), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  // In rear view, draw weapon FIRST so it projects cleanly forward in front of shoulders!
  if (isRearView) drawWeapon();

  // Flowing Storm-Cloak / Mantle for Epic & Legendary specialists
  if (uid === 'ash_inquisitor' || uid === 'voltaic_sniper' || uid === 'field_chirurgeon') {
    const sway = Math.sin(u.walkPhase * 0.85 + time * 2.2) * r * 0.15;
    ctx.fillStyle =
      uid === 'ash_inquisitor'
        ? '#991B1B'
        : uid === 'voltaic_sniper'
          ? '#1E3A5F'
          : '#115E59';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    if (isRearView) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, -r * 0.2);
      ctx.lineTo(r * 0.48, -r * 0.2);
      ctx.lineTo(r * 0.62 + sway, r * 0.64);
      ctx.lineTo(0 + sway * 0.7, r * 0.54);
      ctx.lineTo(-r * 0.62 + sway, r * 0.64);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gilded / glowing trim along cloak hem
      ctx.strokeStyle =
        uid === 'ash_inquisitor' ? '#FACC15' : uid === 'voltaic_sniper' ? '#38BDF8' : '#34D399';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55 + sway, r * 0.56);
      ctx.lineTo(0 + sway * 0.7, r * 0.47);
      ctx.lineTo(r * 0.55 + sway, r * 0.56);
      ctx.stroke();
    } else {
      // Subtle cloak flare visible behind shoulders in front view
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, -r * 0.16);
      ctx.lineTo(-r * 0.68 + sway * 0.5, r * 0.48);
      ctx.lineTo(r * 0.68 + sway * 0.5, r * 0.48);
      ctx.lineTo(r * 0.52, -r * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 2. Sculpted Broad Shoulders, Layered Armored Greatcoat Torso & Collar Gorget
  ctx.fillStyle = pal.coatDark;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.15;
  drawRoundedRect(ctx, -r * 0.65, -r * 0.38, r * 1.3, r * 0.8, r * 0.26);
  ctx.fill();
  ctx.stroke();

  // Inner torso coat highlight + brass collar gorget trim
  ctx.fillStyle = pal.coat;
  drawRoundedRect(ctx, -r * 0.54, -r * 0.32, r * 1.08, r * 0.64, r * 0.2);
  ctx.fill();
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -r * 0.22, r * 0.34, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();

  // Heavy sloped iron shoulder pauldrons with metallic bevel & brass studs
  for (const side of [-1, 1]) {
    ctx.fillStyle = uid === 'ash_inquisitor' ? '#EAB308' : pal.armor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.ellipse(side * r * 0.56, -r * 0.15, r * 0.29, r * 0.24, side * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = uid === 'ash_inquisitor' ? '#FEF08A' : pal.armorLight;
    ctx.beginPath();
    ctx.ellipse(side * r * 0.54, -r * 0.22, r * 0.17, r * 0.095, side * 0.28, 0, Math.PI * 2);
    ctx.fill();
    drawRivetDot(ctx, side * r * 0.61, -r * 0.1, r * 0.048, pal.trim);
  }

  // 3. Rear View Signature Equipment vs Front View Layered Chestplate & Bandolier
  if (isRearView) {
    if (uid === 'cinder_trooper') {
      // Twin ribbed orange napalm tanks with brass straps & pressure gauge
      for (const tx of [-r * 0.2, r * 0.2]) {
        ctx.fillStyle = '#EA580C';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        drawRoundedRect(ctx, tx - r * 0.16, -r * 0.24, r * 0.32, r * 0.58, r * 0.11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(tx - r * 0.16, -r * 0.04, r * 0.32, r * 0.09);
        ctx.fillRect(tx - r * 0.16, r * 0.14, r * 0.32, r * 0.09);
      }
    } else if (uid === 'sapper_engineer') {
      // Spinning brass gearwheel mounted on cyan steam boiler pack!
      ctx.fillStyle = '#0F766E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, -r * 0.34, -r * 0.2, r * 0.68, r * 0.48, r * 0.12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EAB308';
      drawStarBurst(ctx, 0, r * 0.04, r * 0.25, r * 0.16, 6, time * 3.2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2DD4BF';
      ctx.beginPath();
      ctx.arc(0, r * 0.04, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    } else if (uid === 'field_chirurgeon') {
      // Twin bubbling glass emerald serum vats in brass cage
      for (const tx of [-r * 0.18, r * 0.18]) {
        ctx.fillStyle = '#065F46';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        drawRoundedRect(ctx, tx - r * 0.14, -r * 0.22, r * 0.28, r * 0.52, r * 0.1);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#34D399';
        ctx.fillRect(tx - r * 0.09, -r * 0.12, r * 0.18, r * 0.34);
        ctx.fillStyle = '#D1FAE5';
        ctx.beginPath();
        ctx.arc(tx, r * 0.02 + Math.sin(time * 6 + tx) * r * 0.08, r * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (uid === 'voltaic_sniper') {
      // Twin-coil Tesla battery pack with pulsing cyan core
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, -r * 0.32, -r * 0.24, r * 0.64, r * 0.52, r * 0.1);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-r * 0.2, -r * 0.14, r * 0.14, r * 0.32);
      ctx.fillRect(r * 0.06, -r * 0.14, r * 0.14, r * 0.32);
    } else if (uid === 'piston_lancer') {
      // Twin angled steam thruster jets with animated cyan exhaust flames
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, -r * 0.36, -r * 0.22, r * 0.72, r * 0.46, r * 0.11);
      ctx.fill();
      ctx.stroke();
      const jetLen = u.isMoving ? r * (0.28 + Math.sin(time * 22) * 0.08) : r * 0.12;
      for (const jx of [-r * 0.18, r * 0.18]) {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(jx - r * 0.09, r * 0.22);
        ctx.lineTo(jx, r * 0.22 + jetLen);
        ctx.lineTo(jx + r * 0.09, r * 0.22);
        ctx.closePath();
        ctx.fill();
      }
    } else if (uid === 'ash_inquisitor') {
      // Gilded backplate & iconic rotating golden sunburst halo behind shoulders!
      ctx.fillStyle = '#D97706';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, -r * 0.28, -r * 0.16, r * 0.56, r * 0.44, r * 0.1);
      ctx.fill();
      ctx.stroke();
    } else if (uid === 'scrap_hound') {
      // Crisp white-enameled field medic satchel with bold emerald cross
      ctx.fillStyle = '#F1F5F9';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, -r * 0.34, -r * 0.2, r * 0.68, r * 0.48, r * 0.11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#10B981';
      ctx.fillRect(-r * 0.06, -r * 0.1, r * 0.12, r * 0.28);
      ctx.fillRect(-r * 0.14, -r * 0.02, r * 0.28, r * 0.12);
    } else {
      // Heavy military steel rucksack with brass buckles & rolled bedroll
      ctx.fillStyle = '#374147';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, -r * 0.34, -r * 0.2, r * 0.68, r * 0.48, r * 0.1);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-r * 0.24, -r * 0.1, r * 0.48, r * 0.09);
      ctx.fillRect(-r * 0.22, r * 0.06, r * 0.12, r * 0.14);
      ctx.fillRect(r * 0.1, r * 0.06, r * 0.12, r * 0.14);
    }
  } else {
    // FRONT VIEW: Layered chestplate armor, diagonal ammo bandolier & belt buckle
    ctx.fillStyle = uid === 'ash_inquisitor' ? '#D97706' : pal.armor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    drawRoundedRect(ctx, -r * 0.36, -r * 0.18, r * 0.72, r * 0.48, r * 0.12);
    ctx.fill();
    ctx.stroke();
    // Diagonal bandolier or faction insignia
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, -r * 0.16);
    ctx.lineTo(r * 0.32, r * 0.22);
    ctx.stroke();
    // Brass belt buckle
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-r * 0.1, r * 0.14, r * 0.2, r * 0.12);
  }

  // Solar Hierophant iconic radiant golden Sunburst Halo behind head (visible in BOTH front & rear view!)
  if (uid === 'ash_inquisitor') {
    ctx.save();
    ctx.translate(0, -r * 0.42);
    ctx.rotate(time * 0.55);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.14) * r * 0.56, Math.sin(a - 0.14) * r * 0.56);
      ctx.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
      ctx.lineTo(Math.cos(a + 0.14) * r * 0.56, Math.sin(a + 0.14) * r * 0.56);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Bespoke Head / Helmet Silhouette per Unit!
  const headR = r * 0.41;
  const headY = -r * 0.37;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;

  if (uid === 'voltaic_sniper' || uid === 'field_chirurgeon') {
    // Pointed Recon / Alchemist Hood
    ctx.fillStyle = uid === 'voltaic_sniper' ? '#1E3A5F' : '#115E59';
    ctx.beginPath();
    ctx.arc(0, headY, headR * 1.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pointed hood peak
    ctx.beginPath();
    ctx.moveTo(-headR * 0.72, headY - headR * 0.25);
    ctx.lineTo(0, headY - headR * 1.38);
    ctx.lineTo(headR * 0.72, headY - headR * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Base helmet dome
    ctx.fillStyle =
      uid === 'ash_inquisitor'
        ? '#EAB308'
        : uid === 'scrap_hound'
          ? '#F1F5F9'
          : uid === 'cinder_trooper'
            ? '#B45309'
            : pal.armorDark;
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular metallic ridge on helmet crown
    ctx.fillStyle = uid === 'ash_inquisitor' ? '#FEF08A' : uid === 'scrap_hound' ? '#FFFFFF' : pal.armorLight;
    ctx.beginPath();
    ctx.ellipse(0, headY - headR * 0.26, headR * 0.62, headR * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Unit-specific helmet crest / brim / spike / emblem!
    if (uid === 'trench_warden') {
      // Prussian brass helmet spike!
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-headR * 0.22, headY - headR * 0.75);
      ctx.lineTo(0, headY - headR * 1.48);
      ctx.lineTo(headR * 0.22, headY - headR * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (uid === 'rivet_gunner') {
      // Wide trench Brodie helmet brim
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, headY + headR * 0.14, headR * 1.18, headR * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (uid === 'piston_lancer') {
      // Twin swept jousting crest wings
      ctx.fillStyle = '#38BDF8';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * headR * 0.75, headY - headR * 0.1);
        ctx.lineTo(s * headR * 1.35, headY - headR * 0.85);
        ctx.lineTo(s * headR * 0.48, headY - headR * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (uid === 'scrap_hound') {
      // Bold emerald medical cross on top of white helmet
      ctx.fillStyle = '#10B981';
      ctx.fillRect(-headR * 0.14, headY - headR * 0.52, headR * 0.28, headR * 0.72);
      ctx.fillRect(-headR * 0.36, headY - headR * 0.3, headR * 0.72, headR * 0.28);
    } else if (uid === 'sapper_engineer') {
      // Glowing cyan flip-up welding goggles perched on brow
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-headR * 0.75, headY - headR * 0.38, headR * 1.5, headR * 0.36);
      ctx.fillStyle = '#2DD4BF';
      ctx.beginPath();
      ctx.arc(-headR * 0.32, headY - headR * 0.2, headR * 0.2, 0, Math.PI * 2);
      ctx.arc(headR * 0.32, headY - headR * 0.2, headR * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (isRearView) {
    // Rear helmet rim & neck-guard trim
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, headY + r * 0.05, headR * 0.86, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else {
    // FRONT VIEW: Expressive glowing goggles / tri-optic / respirator mask facing downward!
    ctx.fillStyle = '#090E12';
    ctx.fillRect(-headR * 0.72, headY + headR * 0.04, headR * 1.44, headR * 0.48);
    if (uid === 'voltaic_sniper') {
      // Tri-optic cyan tactical sniper lenses
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(-headR * 0.36, headY + headR * 0.28, headR * 0.16, 0, Math.PI * 2);
      ctx.arc(0, headY + headR * 0.22, headR * 0.19, 0, Math.PI * 2);
      ctx.arc(headR * 0.36, headY + headR * 0.28, headR * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const eyeCol =
        uid === 'ash_inquisitor'
          ? '#FEF08A'
          : uid === 'field_chirurgeon'
            ? '#34D399'
            : uid === 'cinder_trooper'
              ? '#FB923C'
              : pal.visor;
      ctx.fillStyle = eyeCol;
      ctx.beginPath();
      ctx.arc(-headR * 0.32, headY + headR * 0.27, headR * 0.22, 0, Math.PI * 2);
      ctx.arc(headR * 0.32, headY + headR * 0.27, headR * 0.22, 0, Math.PI * 2);
      ctx.fill();
      // White specular glint dot in lenses
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-headR * 0.36, headY + headR * 0.22, headR * 0.07, 0, Math.PI * 2);
      ctx.arc(headR * 0.28, headY + headR * 0.22, headR * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // In front view, draw weapon OVER torso so it visibly points downward toward player!
  if (!isRearView) drawWeapon();

  ctx.restore();
}

export function drawArticulatedUnit(
  ctx: CanvasRenderingContext2D,
  u: UnitEntity,
  sx: number,
  sy: number,
  scale: number,
  time = 0
): void {
  const def = UNITS[u.unitId];
  const isPlayer = u.owner === 'player';
  const pal = isPlayer ? PLAYER_PALETTE : ENEMY_PALETTE;
  const isRearView = u.facing < 0;

  const sizeMult =
    def.rarity === 'legendary'
      ? 1.58
      : def.rarity === 'epic'
        ? 1.38
        : def.rarity === 'rare'
          ? 1.2
          : 1.08;
  const r = scale * 0.45 * sizeMult;

  ctx.save();
  ctx.translate(sx, sy);

  // Rarity prestige ground aura + faction contact ring
  drawRarityAura(ctx, def.rarity, r, pal, time);

  // Speed-buff aura ring when boosted by Steam Artificer / Solar Hierophant
  if (u.speedBuffTimer > 0) {
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.46, r * 1.38, r * 0.66, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Render tailored high-detail articulated unit chassis
  if (u.unitId === 'ironclad_mortar') {
    drawTrackedTank(ctx, u, r, pal, time);
  } else if (u.unitId === 'siege_dreadnought' || u.unitId === 'aegis_automaton') {
    drawHeavyMech(ctx, u, r, pal, isRearView, time);
  } else {
    drawArticulatedInfantry(ctx, u, r, pal, isRearView, time);
  }

  // Crisp hit flash feedback
  if (u.hitFlash > 0) {
    ctx.globalAlpha = u.hitFlash * 0.48;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -r * 0.16, r * 0.86, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Crisp HP bar with Epic/Legendary prestige frame
  const hpPct = Math.max(0, u.hp / u.maxHp);
  if (hpPct < 0.98 || def.rarity === 'epic' || def.rarity === 'legendary') {
    const bw = r * 2.05;
    const bh = def.rarity === 'legendary' ? 4.8 : 3.8;
    const by = -r * 1.44;
    ctx.fillStyle =
      def.rarity === 'legendary' ? '#FACC15' : def.rarity === 'epic' ? '#C084FC' : INK;
    ctx.fillRect(-bw / 2 - 1.5, by - 1.5, bw + 3, bh + 3);
    ctx.fillStyle = '#121A20';
    ctx.fillRect(-bw / 2, by, bw, bh);
    ctx.fillStyle = isPlayer ? '#4ADE80' : '#FB7185';
    ctx.fillRect(-bw / 2, by, bw * hpPct, bh);
  }

  ctx.restore();
}
