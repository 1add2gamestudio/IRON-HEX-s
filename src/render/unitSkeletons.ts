import { UNITS } from '../data/units';
import type { UnitEntity, UnitId } from '../types/game';
import { DIESEL_PALETTE } from './palette';

interface FactionPalette {
  armor: string;
  armorDark: string;
  armorLight: string;
  coat: string;
  coatDark: string;
  trim: string;
  visor: string;
  accent: string;
  ring: string;
}

const PLAYER_PALETTE: FactionPalette = {
  armor: '#4D7C57',
  armorDark: '#26422D',
  armorLight: '#7EBD88',
  coat: '#3A5A46',
  coatDark: '#1F3428',
  trim: '#D9A73B',
  visor: '#86EFAC',
  accent: '#FACC15',
  ring: 'rgba(110, 231, 130, 0.82)',
};

const ENEMY_PALETTE: FactionPalette = {
  armor: '#8E3724',
  armorDark: '#491910',
  armorLight: '#D96443',
  coat: '#56241B',
  coatDark: '#2B110D',
  trim: '#C98A3A',
  visor: '#FDBA74',
  accent: '#FB923C',
  ring: 'rgba(251, 122, 46, 0.86)',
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

/**
 * Heavy caterpillar-tracked siege tank (Ironclad Mortar):
 * Dual animated rolling treads + sloped iron chassis oriented along travel direction
 * + independently rotating heavy mortar turret aimed straight at target with recoil & muzzle flash!
 */
function drawTrackedTank(
  ctx: CanvasRenderingContext2D,
  u: UnitEntity,
  r: number,
  pal: FactionPalette
): void {
  const hullAng = u.hullAngle ?? (u.owner === 'player' ? -Math.PI / 2 : Math.PI / 2);
  const aimAng = u.aimAngle ?? hullAng;
  const vibration = u.isMoving ? Math.sin(u.walkPhase * 3.1) * 0.45 : 0;
  const recoil = u.attackAnim > 0 ? Math.sin(u.attackAnim * Math.PI) * r * 0.36 : 0;

  // 1. Hull & Rolling Caterpillar Treads (oriented along hullAng)
  ctx.save();
  ctx.translate(0, vibration);
  ctx.rotate(hullAng + Math.PI / 2); // Local -Y is forward

  const treadW = r * 0.42;
  const treadH = r * 1.65;
  const treadOffset = r * 0.68;

  // Dual steel tracks with animated rolling cleats
  const cleatPhase = ((u.walkPhase * 0.55) % 1 + 1) % 1;
  for (const side of [-1, 1]) {
    const tx = side * treadOffset - treadW / 2;
    const ty = -treadH / 2;
    ctx.fillStyle = '#1E252A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, tx, ty, treadW, treadH, r * 0.14);
    ctx.fill();
    ctx.stroke();

    // Rolling tread cleats
    ctx.strokeStyle = '#52606A';
    ctx.lineWidth = 1.3;
    const steps = 6;
    const spacing = treadH / steps;
    for (let i = 0; i < steps; i++) {
      const cy = ty + ((i + (1 - cleatPhase)) % steps) * spacing + 1;
      if (cy > ty + 1 && cy < ty + treadH - 1) {
        ctx.beginPath();
        ctx.moveTo(tx + 1.5, cy);
        ctx.lineTo(tx + treadW - 1.5, cy);
        ctx.stroke();
      }
    }
  }

  // Main sloped riveted hull body
  const hullW = r * 1.16;
  const hullH = r * 1.48;
  ctx.fillStyle = pal.armorDark;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  drawRoundedRect(ctx, -hullW / 2, -hullH / 2, hullW, hullH, r * 0.18);
  ctx.fill();
  ctx.stroke();

  // Inner armored top deck plate
  ctx.fillStyle = pal.armor;
  drawRoundedRect(ctx, -hullW * 0.39, -hullH * 0.42, hullW * 0.78, hullH * 0.84, r * 0.12);
  ctx.fill();

  // Rear twin diesel exhaust grates & glowing engine vent (always on +Y rear of hull)
  ctx.fillStyle = '#11161A';
  ctx.fillRect(-hullW * 0.34, hullH * 0.24, hullW * 0.68, hullH * 0.16);
  ctx.fillStyle = '#F97316';
  ctx.fillRect(-hullW * 0.26, hullH * 0.28, hullW * 0.18, hullH * 0.08);
  ctx.fillRect(hullW * 0.08, hullH * 0.28, hullW * 0.18, hullH * 0.08);

  // Front glacis brass headlight bar (on -Y front of hull)
  ctx.fillStyle = pal.trim;
  ctx.fillRect(-hullW * 0.32, -hullH * 0.46, hullW * 0.64, r * 0.12);

  ctx.restore();

  // 2. Independently Rotating Heavy Siege Mortar Turret (oriented along aimAng!)
  ctx.save();
  ctx.translate(0, -r * 0.14 + vibration);
  ctx.rotate(aimAng + Math.PI / 2); // Local -Y points straight toward target

  // Heavy recoil mortar barrel pointing -Y
  const barrelW = r * 0.34;
  const barrelLen = r * 1.15;
  ctx.fillStyle = '#293238';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  drawRoundedRect(ctx, -barrelW / 2, -barrelLen + recoil, barrelW, barrelLen * 0.92, r * 0.07);
  ctx.fill();
  ctx.stroke();

  // Burnished brass artillery barrel band & muzzle brake
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(-barrelW * 0.56, -barrelLen + recoil + r * 0.12, barrelW * 1.12, r * 0.16);
  ctx.fillStyle = '#12181C';
  ctx.strokeStyle = INK;
  ctx.fillRect(-barrelW * 0.65, -barrelLen + recoil - r * 0.06, barrelW * 1.3, r * 0.16);
  ctx.strokeRect(-barrelW * 0.65, -barrelLen + recoil - r * 0.06, barrelW * 1.3, r * 0.16);

  // Muzzle blast flash on fire!
  if (u.attackAnim > 0.55) {
    const flash = (u.attackAnim - 0.55) / 0.45;
    ctx.fillStyle = 'rgba(253, 224, 71, 0.92)';
    ctx.beginPath();
    ctx.arc(0, -barrelLen + recoil - r * 0.14, r * (0.38 + flash * 0.25), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(0, -barrelLen + recoil - r * 0.12, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Octagonal turret cupola
  const turR = r * 0.54;
  ctx.fillStyle = pal.armorLight;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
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

  // Commander hatch & brass rim
  ctx.fillStyle = pal.armorDark;
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, r * 0.05, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Heavy bipedal war-walker mechs (Aegis Automaton & Siege Dreadnought):
 * Articulated hydraulic stomping legs, towering pauldrons, smoking twin chimneys,
 * rear exhaust reactor (player view) vs glowing slit armored faceplate (enemy view),
 * and visceral melee smash / claw swing animation!
 */
function drawHeavyMech(
  ctx: CanvasRenderingContext2D,
  u: UnitEntity,
  r: number,
  pal: FactionPalette,
  isRearView: boolean
): void {
  const isDread = u.unitId === 'siege_dreadnought';
  const aimAng = u.aimAngle ?? (isRearView ? -Math.PI / 2 : Math.PI / 2);
  const aimCos = Math.cos(aimAng);
  const stride = u.isMoving ? Math.sin(u.walkPhase * 0.72) : 0;
  const stompBob = u.isMoving ? Math.abs(stride) * r * 0.1 : 0;
  const swayX = u.isMoving ? stride * r * 0.08 : 0;
  const atkCurve = u.attackAnim > 0 ? Math.sin(u.attackAnim * Math.PI) : 0;

  // 1. Articulated Heavy Hydraulic Legs
  const legSpread = r * 0.44;
  const leftLegY = r * 0.32 + stride * r * 0.28;
  const rightLegY = r * 0.32 - stride * r * 0.28;

  for (const [lx, ly] of [
    [-legSpread, leftLegY],
    [legSpread, rightLegY],
  ]) {
    ctx.fillStyle = '#242D33';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    drawRoundedRect(ctx, lx - r * 0.22, ly - r * 0.22, r * 0.44, r * 0.5, r * 0.1);
    ctx.fill();
    ctx.stroke();
    // Brass knee bolt
    ctx.fillStyle = pal.trim;
    ctx.fillRect(lx - r * 0.14, ly - r * 0.04, r * 0.28, r * 0.1);
  }

  // Torso group
  ctx.save();
  ctx.translate(swayX + aimCos * r * 0.08, -r * 0.24 - stompBob);

  // Directional smash thrust for arms
  const thrustY = (isRearView ? -1 : 1) * atkCurve * r * 0.45;
  const thrustX = aimCos * atkCurve * r * 0.32;

  // 2. Arms / Weapons behind torso when facing away (rear view) so weapons project FORWARD!
  const drawArms = () => {
    const armY = isRearView ? -r * 0.15 : r * 0.14;
    // Left arm: Tower Shield (Aegis) or Siege Power Claw (Dreadnought)
    ctx.save();
    ctx.translate(-r * 0.78 + thrustX * 0.5, armY + thrustY * 0.6);
    ctx.fillStyle = isDread ? '#333C44' : pal.armorLight;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    if (isDread) {
      // Colossal Siege Claw
      drawRoundedRect(ctx, -r * 0.24, -r * 0.34, r * 0.48, r * 0.68, r * 0.1);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      const clawDir = isRearView ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(-r * 0.18, clawDir * r * 0.32);
      ctx.lineTo(-r * 0.1, clawDir * r * 0.62);
      ctx.lineTo(0, clawDir * r * 0.32);
      ctx.lineTo(r * 0.1, clawDir * r * 0.62);
      ctx.lineTo(r * 0.18, clawDir * r * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Curved Aegis Bulwark Tower Shield
      drawRoundedRect(ctx, -r * 0.26, -r * 0.44, r * 0.52, r * 0.88, r * 0.16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-r * 0.08, -r * 0.34, r * 0.16, r * 0.68);
    }
    ctx.restore();

    // Right arm: Siege Hammer / Heavy Rotary Fist
    ctx.save();
    ctx.translate(r * 0.78 + thrustX, armY + thrustY);
    ctx.fillStyle = isDread ? '#EAB308' : '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, -r * 0.24, -r * 0.36, r * 0.48, r * 0.72, r * 0.1);
    ctx.fill();
    ctx.stroke();
    if (atkCurve > 0.35) {
      // Heavy kinetic impact shockwave arc
      ctx.strokeStyle = isDread ? '#FDE047' : '#C084FC';
      ctx.lineWidth = 2.6;
      const arcDir = isRearView ? -Math.PI / 2 : Math.PI / 2;
      ctx.beginPath();
      ctx.arc(0, (isRearView ? -1 : 1) * r * 0.3, r * 0.55, arcDir - 0.9, arcDir + 0.9);
      ctx.stroke();
    }
    ctx.restore();
  };

  if (isRearView) drawArms();

  // 3. Broad Hulking Armored Chassis & Pauldrons
  ctx.fillStyle = isDread ? (u.owner === 'player' ? '#5A6D47' : '#7C2D12') : pal.armor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  drawRoundedRect(ctx, -r * 0.78, -r * 0.54, r * 1.56, r * 1.02, r * 0.24);
  ctx.fill();
  ctx.stroke();

  // Top beveled brass trim & riveted shoulder pauldrons
  ctx.fillStyle = isDread ? '#D9A73B' : pal.trim;
  ctx.fillRect(-r * 0.72, -r * 0.5, r * 0.34, r * 0.22);
  ctx.fillRect(r * 0.38, -r * 0.5, r * 0.34, r * 0.22);

  // Twin rear boiler smokestacks
  for (const sx of [-r * 0.34, r * 0.34]) {
    ctx.fillStyle = '#1E252A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, isRearView ? r * 0.14 : -r * 0.44, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(sx, isRearView ? r * 0.14 : -r * 0.44, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isRearView) {
    // REAR VIEW: Glowing central furnace reactor core & heavy spine bolts!
    ctx.fillStyle = '#141B1F';
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, -r * 0.3, -r * 0.16, r * 0.6, r * 0.52, r * 0.12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isDread ? '#FACC15' : '#A855F7';
    ctx.beginPath();
    ctx.arc(0, r * 0.1, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    // Top of armored dome helmet peeking over shoulders
    ctx.fillStyle = pal.armorDark;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -r * 0.42, r * 0.28, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // FRONT VIEW: Iconic Dreadnought armored sarcophagus faceplate + glowing eye visor!
    ctx.fillStyle = '#151B1F';
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, -r * 0.34, -r * 0.28, r * 0.68, r * 0.56, r * 0.12);
    ctx.fill();
    ctx.stroke();
    // Glowing menace visor slit
    ctx.fillStyle = isDread ? '#FDE047' : pal.visor;
    ctx.fillRect(-r * 0.22, -r * 0.08, r * 0.44, r * 0.12);
    // Lower grille vents
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.2;
    for (let v = -1; v <= 1; v++) {
      ctx.beginPath();
      ctx.moveTo(v * r * 0.12, r * 0.08);
      ctx.lineTo(v * r * 0.12, r * 0.22);
      ctx.stroke();
    }
  }

  if (!isRearView) drawArms();
  ctx.restore();
}

/**
 * Articulated Top-Down 3/4 Infantry, Specialist, Ranged & Healer Units (9 distinct silhouettes):
 * - True Rear View (player advancing north: helmet back, backpack/tanks/cape, weapon aimed up)
 * - True Front View (enemy advancing south: gas mask/visor, chestplate, weapon aimed down)
 * - Real alternating leg stride + arm swing + distinct weapon recoil/swing/cast animation!
 */
function drawArticulatedInfantry(
  ctx: CanvasRenderingContext2D,
  u: UnitEntity,
  r: number,
  pal: FactionPalette,
  isRearView: boolean
): void {
  const uid: UnitId = u.unitId;
  const def = UNITS[uid];
  const aimAng = u.aimAngle ?? (isRearView ? -Math.PI / 2 : Math.PI / 2);
  const stride = u.isMoving ? Math.sin(u.walkPhase) : 0;
  const bob = u.isMoving ? Math.abs(stride) * r * 0.1 : 0;
  const atk = u.attackAnim > 0 ? Math.sin(u.attackAnim * Math.PI) : 0;

  // 1. Articulated Alternating Boots (strictly stepping forward/back in stride, never hopping!)
  const footSpread = r * 0.28;
  const leftFootY = r * 0.32 + stride * r * 0.32;
  const rightFootY = r * 0.32 - stride * r * 0.32;

  ctx.fillStyle = '#171E22';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(-footSpread, leftFootY, r * 0.2, r * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(footSpread, rightFootY, r * 0.2, r * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Body pivot
  ctx.save();
  ctx.translate(0, -r * 0.16 - bob);

  // Helper: Draw unit's signature weapon aimed accurately along `aimAng`!
  const drawWeapon = () => {
    ctx.save();
    ctx.rotate(aimAng + Math.PI / 2); // Local -Y points strictly along aimAng toward target!

    if (uid === 'trench_warden') {
      // Heavy riveted riot shield (left hand) + trench club swing (right hand)
      ctx.fillStyle = pal.armorLight;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, -r * 0.72, -r * 0.74 - atk * r * 0.22, r * 0.56, r * 0.92, r * 0.12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-r * 0.64, -r * 0.36 - atk * r * 0.22, r * 0.4, r * 0.16);

      // Right-hand spiked iron club
      ctx.save();
      ctx.translate(r * 0.46, -r * 0.16);
      ctx.rotate(-0.35 + atk * 1.15);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-r * 0.09, -r * 0.76, r * 0.18, r * 0.76);
      ctx.strokeRect(-r * 0.09, -r * 0.76, r * 0.18, r * 0.76);
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.arc(0, -r * 0.76, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (uid === 'piston_lancer') {
      // Long glowing pneumatic steam lance thrusting forward!
      const thrust = atk * r * 0.65;
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r * 0.38, -r * 1.55 - thrust);
      ctx.lineTo(r * 0.22, -r * 0.8 - thrust);
      ctx.lineTo(r * 0.54, -r * 0.8 - thrust);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Shaft
      ctx.fillStyle = '#475569';
      ctx.fillRect(r * 0.32, -r * 0.82 - thrust, r * 0.12, r * 1.18);
      ctx.strokeRect(r * 0.32, -r * 0.82 - thrust, r * 0.12, r * 1.18);
    } else if (uid === 'rivet_gunner') {
      // Long brass-trimmed rifle with recoil + muzzle flash
      const recoil = atk * r * 0.24;
      ctx.fillStyle = '#273138';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.fillRect(r * 0.22, -r * 1.15 + recoil, r * 0.16, r * 1.15);
      ctx.strokeRect(r * 0.22, -r * 1.15 + recoil, r * 0.16, r * 1.15);
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(r * 0.21, -r * 0.8 + recoil, r * 0.18, r * 0.14);
      if (u.attackAnim > 0.55) {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(r * 0.3, -r * 1.24 + recoil, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (uid === 'cinder_trooper') {
      // Heavy industrial brass flamethrower nozzle + flame burst
      const recoil = atk * r * 0.16;
      ctx.fillStyle = '#333C42';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.fillRect(r * 0.18, -r * 1.08 + recoil, r * 0.24, r * 1.0);
      ctx.strokeRect(r * 0.18, -r * 1.08 + recoil, r * 0.24, r * 1.0);
      ctx.fillStyle = '#F97316';
      ctx.fillRect(r * 0.14, -r * 1.16 + recoil, r * 0.32, r * 0.16);
      if (u.attackAnim > 0.35) {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.9)';
        ctx.beginPath();
        ctx.moveTo(r * 0.3, -r * 1.18);
        ctx.lineTo(r * 0.04, -r * 1.85);
        ctx.lineTo(r * 0.56, -r * 1.85);
        ctx.closePath();
        ctx.fill();
      }
    } else if (uid === 'voltaic_sniper') {
      // Extra-long twin-rail Tesla sniper rifle with glowing cyan arcs!
      const recoil = atk * r * 0.26;
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.fillRect(r * 0.18, -r * 1.48 + recoil, r * 0.22, r * 1.45);
      ctx.strokeRect(r * 0.18, -r * 1.48 + recoil, r * 0.22, r * 1.45);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(r * 0.24, -r * 1.42 + recoil, r * 0.1, r * 0.9);
      if (u.attackAnim > 0.45) {
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.arc(r * 0.29, -r * 1.56 + recoil, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (def.healsAllies) {
      // Healers: Glowing medical injector / steam wrench / alchemist mist-staff / solar crozier
      const staffColor =
        uid === 'ash_inquisitor'
          ? '#FACC15'
          : uid === 'sapper_engineer'
            ? '#2DD4BF'
            : '#34D399';
      const lift = atk * r * 0.25;
      ctx.fillStyle = '#785629';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.fillRect(r * 0.28, -r * 1.12 - lift, r * 0.13, r * 1.12);
      ctx.strokeRect(r * 0.28, -r * 1.12 - lift, r * 0.13, r * 1.12);

      // Glowing staff head
      ctx.fillStyle = staffColor;
      ctx.beginPath();
      ctx.arc(r * 0.34, -r * 1.18 - lift, r * (uid === 'ash_inquisitor' ? 0.28 : 0.22), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (atk > 0.2) {
        ctx.strokeStyle = staffColor;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(r * 0.34, -r * 1.18 - lift, r * (0.35 + atk * 0.32), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  // In rear view, draw weapon FIRST so it projects cleanly forward in front of shoulders!
  if (isRearView) drawWeapon();

  // Optional fluttering cape for Solar Hierophant / Voltaic Sniper / Alchemist Medic
  if (uid === 'ash_inquisitor' || uid === 'voltaic_sniper' || uid === 'field_chirurgeon') {
    const sway = Math.sin(u.walkPhase * 0.85) * r * 0.14;
    ctx.fillStyle =
      uid === 'ash_inquisitor'
        ? '#B91C1C'
        : uid === 'voltaic_sniper'
          ? '#1E3A5F'
          : '#115E59';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    if (isRearView) {
      // Cape drapes prominently down the back!
      ctx.beginPath();
      ctx.moveTo(-r * 0.46, -r * 0.18);
      ctx.lineTo(r * 0.46, -r * 0.18);
      ctx.lineTo(r * 0.56 + sway, r * 0.58);
      ctx.lineTo(-r * 0.56 + sway, r * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 2. Shoulders & Armored Coat Torso
  ctx.fillStyle = pal.coat;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  drawRoundedRect(ctx, -r * 0.58, -r * 0.34, r * 1.16, r * 0.72, r * 0.26);
  ctx.fill();
  ctx.stroke();

  // Shoulder armor pauldrons
  ctx.fillStyle = uid === 'ash_inquisitor' ? '#EAB308' : pal.armorLight;
  ctx.beginPath();
  ctx.ellipse(-r * 0.48, -r * 0.14, r * 0.22, r * 0.19, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(r * 0.48, -r * 0.14, r * 0.22, r * 0.19, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3. Rear View Equipment (Backpack / Fuel Tanks / Solar Halo) vs Front View Chestplate
  if (isRearView) {
    if (uid === 'cinder_trooper') {
      // Twin pressurized orange napalm tanks on back
      for (const tx of [-r * 0.18, r * 0.18]) {
        ctx.fillStyle = '#EA580C';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        drawRoundedRect(ctx, tx - r * 0.15, -r * 0.22, r * 0.3, r * 0.54, r * 0.1);
        ctx.fill();
        ctx.stroke();
      }
    } else if (uid === 'field_chirurgeon' || uid === 'sapper_engineer') {
      // Glowing emerald serum tanks or cyan steam boiler pack
      ctx.fillStyle = uid === 'sapper_engineer' ? '#14B8A6' : '#10B981';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, -r * 0.32, -r * 0.2, r * 0.64, r * 0.46, r * 0.12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#CCFBF1';
      ctx.fillRect(-r * 0.2, -r * 0.08, r * 0.4, r * 0.14);
    } else if (uid === 'voltaic_sniper') {
      // Tesla coil battery pack with blue glow
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = INK;
      drawRoundedRect(ctx, -r * 0.3, -r * 0.22, r * 0.6, r * 0.48, r * 0.1);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-r * 0.18, -r * 0.12, r * 0.36, r * 0.24);
    } else if (uid === 'piston_lancer') {
      // Twin steam thruster jets on back
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = INK;
      drawRoundedRect(ctx, -r * 0.34, -r * 0.2, r * 0.68, r * 0.44, r * 0.1);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(-r * 0.16, r * 0.16, r * 0.1, 0, Math.PI * 2);
      ctx.arc(r * 0.16, r * 0.16, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (uid === 'ash_inquisitor') {
      // Radiant golden sun-halo crest behind shoulders!
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, -r * 0.32, r * 0.56, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    } else {
      // Standard military steel rucksack / medical cross pack
      ctx.fillStyle = uid === 'scrap_hound' ? '#E2E8F0' : '#3A4348';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, -r * 0.32, -r * 0.18, r * 0.64, r * 0.46, r * 0.1);
      ctx.fill();
      ctx.stroke();
      if (uid === 'scrap_hound') {
        ctx.fillStyle = '#10B981';
        ctx.fillRect(-r * 0.05, -r * 0.08, r * 0.1, r * 0.26);
        ctx.fillRect(-r * 0.13, 0, r * 0.26, r * 0.1);
      } else {
        ctx.fillStyle = pal.trim;
        ctx.fillRect(-r * 0.22, -r * 0.08, r * 0.44, r * 0.1);
      }
    }
  } else {
    // FRONT VIEW: Chestplate armor, bandolier & faction insignia
    ctx.fillStyle = pal.armor;
    drawRoundedRect(ctx, -r * 0.34, -r * 0.16, r * 0.68, r * 0.44, r * 0.1);
    ctx.fill();
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-r * 0.32, r * 0.12, r * 0.64, r * 0.1);
  }

  // 4. Head / Helmet (Top-down 3/4)
  const headR = r * 0.36;
  const headY = -r * 0.34;
  ctx.fillStyle =
    uid === 'ash_inquisitor'
      ? '#EAB308'
      : uid === 'scrap_hound'
        ? '#E2E8F0'
        : pal.armorDark;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(0, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Helmet top specular ridge
  ctx.fillStyle = pal.armorLight;
  ctx.beginPath();
  ctx.ellipse(0, headY - headR * 0.22, headR * 0.62, headR * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isRearView) {
    // Back of helmet rim & neck guard
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, headY + r * 0.04, headR * 0.85, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else {
    // FRONT VIEW: Glowing gas-mask lenses / tactical visor facing downward toward player!
    ctx.fillStyle = '#0B1014';
    ctx.fillRect(-headR * 0.68, headY + headR * 0.04, headR * 1.36, headR * 0.46);
    ctx.fillStyle = pal.visor;
    ctx.beginPath();
    ctx.arc(-headR * 0.3, headY + headR * 0.26, headR * 0.22, 0, Math.PI * 2);
    ctx.arc(headR * 0.3, headY + headR * 0.26, headR * 0.22, 0, Math.PI * 2);
    ctx.fill();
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
  scale: number
): void {
  const def = UNITS[u.unitId];
  const isPlayer = u.owner === 'player';
  const pal = isPlayer ? PLAYER_PALETTE : ENEMY_PALETTE;
  const isRearView = u.facing < 0;

  const sizeMult =
    def.rarity === 'legendary' ? 1.48 : def.rarity === 'epic' ? 1.24 : def.rarity === 'rare' ? 1.12 : 1.04;
  const r = scale * 0.28 * sizeMult;

  ctx.save();
  ctx.translate(sx, sy);

  // Ground contact shadow + luminous faction tactical ring
  ctx.fillStyle = 'rgba(4, 8, 10, 0.62)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.46, r * 1.02, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.ring;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Speed-buff aura ring when boosted by Steam Artificer / Solar Hierophant
  if (u.speedBuffTimer > 0) {
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.86)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.46, r * 1.22, r * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Render tailored articulated unit chassis
  if (u.unitId === 'ironclad_mortar') {
    drawTrackedTank(ctx, u, r, pal);
  } else if (u.unitId === 'siege_dreadnought' || u.unitId === 'aegis_automaton') {
    drawHeavyMech(ctx, u, r, pal, isRearView);
  } else {
    drawArticulatedInfantry(ctx, u, r, pal, isRearView);
  }

  // Crisp hit flash feedback
  if (u.hitFlash > 0) {
    ctx.globalAlpha = u.hitFlash * 0.5;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -r * 0.16, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Crisp HP bar
  const hpPct = Math.max(0, u.hp / u.maxHp);
  if (hpPct < 0.98 || def.rarity === 'epic' || def.rarity === 'legendary') {
    const bw = r * 2.2;
    const by = -r * 1.48;
    ctx.fillStyle = INK;
    ctx.fillRect(-bw / 2 - 1.2, by - 1.2, bw + 2.4, 5.2);
    ctx.fillStyle = '#182228';
    ctx.fillRect(-bw / 2, by, bw, 3);
    ctx.fillStyle = isPlayer ? '#4ADE80' : '#FB7185';
    ctx.fillRect(-bw / 2, by, bw * hpPct, 3);
  }

  ctx.restore();
}
