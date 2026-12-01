import { UNITS } from '../data/units';
import type { FloatingText, Particle, Projectile, UnitEntity, UnitId } from '../types/game';
import { worldToScreen, type CameraTransform } from './hexRenderer';
import { DIESEL_PALETTE } from './palette';
import { spriteAtlas, type SpriteKey } from './spriteAtlas';

const UNIT_SPRITE_MAP: Record<UnitId, SpriteKey> = {
  trench_warden: 'unit_shield',
  rivet_gunner: 'unit_trooper',
  scrap_hound: 'unit_hound',
  cinder_trooper: 'unit_flamer',
  piston_lancer: 'unit_lancer',
  sapper_engineer: 'unit_sapper',
  aegis_automaton: 'unit_aegis',
  voltaic_sniper: 'unit_tesla',
  field_chirurgeon: 'unit_medic',
  siege_dreadnought: 'unit_dread',
  ash_inquisitor: 'unit_inquisitor',
  ironclad_mortar: 'unit_tank',
};

export function drawUnit(
  ctx: CanvasRenderingContext2D,
  u: UnitEntity,
  cam: CameraTransform
): void {
  const { sx, sy } = worldToScreen(u.x, u.y, cam);
  const def = UNITS[u.unitId];
  const s = cam.scale;
  const isPlayer = u.owner === 'player';

  const sizeMult =
    def.rarity === 'legendary' ? 1.52 : def.rarity === 'epic' ? 1.28 : 1.12;
  const r = s * 0.26 * sizeMult;

  const isTrackedTank = u.unitId === 'ironclad_mortar';
  const isHeavyWalker = u.unitId === 'siege_dreadnought' || u.unitId === 'aegis_automaton';

  // Tracked tanks roll smoothly with subtle diesel engine vibration (zero rabbit hopping!)
  const hop = isTrackedTank
    ? Math.sin(u.walkPhase * 2.4) * 0.55
    : isHeavyWalker
      ? Math.abs(Math.sin(u.walkPhase * 0.55)) * r * 0.08
      : Math.abs(Math.sin(u.walkPhase)) * r * 0.16;
  const swayX = isHeavyWalker ? Math.sin(u.walkPhase * 0.55) * 1.2 : 0;
  const lunge = u.attackAnim > 0 ? Math.sin(u.attackAnim * Math.PI) * r * (isTrackedTank ? 0.2 : 0.42) * u.facing : 0;

  ctx.save();
  ctx.translate(sx + swayX, sy - hop + lunge);

  // Ground contact shadow + luminous faction tactical ring beneath boots/treads
  ctx.fillStyle = 'rgba(4, 8, 10, 0.64)';
  ctx.beginPath();
  ctx.ellipse(-swayX * 0.5, hop + r * 0.56, r * 1.04, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isPlayer ? 'rgba(110, 231, 130, 0.78)' : 'rgba(251, 122, 46, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Subtle cyan/gold speed-buff outer ring when boosted by Steam Artificer or Solar Hierophant
  if (u.speedBuffTimer > 0) {
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.82)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(-swayX * 0.5, hop + r * 0.56, r * 1.24, r * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const spriteKey = UNIT_SPRITE_MAP[u.unitId];
  const sprite = spriteAtlas.get(spriteKey, !isPlayer);

  if (sprite) {
    const drawSize =
      spriteKey === 'unit_dread' || spriteKey === 'unit_inquisitor'
        ? s * 1.38
        : spriteKey === 'unit_aegis' || spriteKey === 'unit_tank'
          ? s * 1.22
          : spriteKey === 'unit_lancer' || spriteKey === 'unit_sapper'
            ? s * 1.12
            : spriteKey === 'unit_hound'
              ? s * 1.04
              : s * 0.94 * Math.min(1.22, sizeMult);

    const aspect = sprite.width / Math.max(1, sprite.height);
    const dw = aspect >= 1 ? drawSize : drawSize * aspect;
    const dh = aspect >= 1 ? drawSize / aspect : drawSize;

    if (!isPlayer) {
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, -dw / 2, -dh * 0.74, dw, dh);
      ctx.scale(-1, 1);
    } else {
      ctx.drawImage(sprite, -dw / 2, -dh * 0.74, dw, dh);
    }

    if (u.hitFlash > 0) {
      ctx.globalAlpha = u.hitFlash * 0.55;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, -r * 0.42, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  } else {
    ctx.fillStyle = isPlayer ? '#53B965' : '#E55A32';
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -r * 0.2, r * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Unit HP bar
  const hpPct = Math.max(0, u.hp / u.maxHp);
  if (hpPct < 0.98 || def.rarity === 'epic' || def.rarity === 'legendary') {
    const bw = r * 2.25;
    const by = -r * 2.15;
    ctx.fillStyle = DIESEL_PALETTE.ink;
    ctx.fillRect(-bw / 2 - 1.2, by - 1.2, bw + 2.4, 5.2);
    ctx.fillStyle = '#182228';
    ctx.fillRect(-bw / 2, by, bw, 3);
    ctx.fillStyle = isPlayer ? '#4ADE80' : '#FB7185';
    ctx.fillRect(-bw / 2, by, bw * hpPct, 3);
  }

  ctx.restore();
}

export function drawProjectile(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  cam: CameraTransform
): void {
  const { sx, sy } = worldToScreen(p.x, p.y, cam);
  const tailT = Math.max(0, p.progress - 0.24);
  const tailYWorld =
    p.startY +
    (p.targetY - p.startY) * tailT -
    (p.kind === 'shell' ? Math.sin(tailT * Math.PI) * 1.4 : 0);
  const { sx: sx0, sy: sy0 } = worldToScreen(
    p.startX + (p.targetX - p.startX) * tailT,
    tailYWorld,
    cam
  );
  const ang = Math.atan2(sy - sy0, sx - sx0);

  ctx.save();
  if (p.kind === 'arc') {
    // Voltaic Sniper: Multi-segment high-voltage Tesla railgun lightning bolt
    const { sx: origX, sy: origY } = worldToScreen(p.startX, p.startY, cam);
    const dx = sx - origX;
    const dy = sy - origY;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const segs = 4;
    const seed = Math.floor(p.progress * 24) + p.startX * 13;

    const pts: Array<{ x: number; y: number }> = [{ x: origX, y: origY }];
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const jitter = Math.sin(seed * 3.7 + i * 7.1) * 5.2;
      pts.push({ x: origX + dx * f + nx * jitter, y: origY + dy * f + ny * jitter });
    }
    pts.push({ x: sx, y: sy });

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.6;
    ctx.stroke();

    ctx.strokeStyle = '#F0F9FF';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Crackling plasma tip star
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(sx, sy, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'shell') {
    // Ironclad Mortar: Heavy arcing cast-iron artillery bomb with brass warhead band, tail fins & smoke trail
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo((sx0 + sx) * 0.5, (sy0 + sy) * 0.5);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    // Parabolic artillery bomb silhouette oriented along flight tangent
    ctx.translate(sx, sy);
    ctx.rotate(ang);

    // Stabilizer tail fins
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, -5.2);
    ctx.lineTo(-5, -2.5);
    ctx.lineTo(-5, 2.5);
    ctx.lineTo(-11, 5.2);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy cast-iron warhead casing
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.2, 5.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Burnished brass artillery nose band
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(1.2, -4.1, 3.2, 8.2);

    // Glowing incendiary tail spark
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-10.5, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'flame') {
    // Cinder Trooper / Solar Hierophant: Roaring layered napalm teardrop jet + trailing embers
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(234, 88, 12, 0.45)';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo((sx0 + sx) * 0.35, (sy0 + sy) * 0.35);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    ctx.translate(sx, sy);
    ctx.rotate(ang);

    // Outer fiery teardrop
    ctx.fillStyle = '#EA580C';
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.quadraticCurveTo(2, -7.2, -8, -3.4);
    ctx.quadraticCurveTo(-12, 0, -8, 3.4);
    ctx.quadraticCurveTo(2, 7.2, 9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright orange mid-flame
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.ellipse(1.2, 0, 5.4, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // White-hot core
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(3.0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'heal') {
    // Luminous medical serum / steam repair / sacred solar-flame healing beam
    const isHoly = p.damage === 2;
    const isCyan = p.damage === 1;
    const outerColor = isHoly
      ? 'rgba(250, 204, 21, 0.82)'
      : isCyan
        ? 'rgba(45, 212, 191, 0.85)'
        : 'rgba(52, 211, 153, 0.85)';
    const coreColor = isHoly ? '#FEF9C3' : '#ECFDF5';

    ctx.lineCap = 'round';
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = isHoly ? 6.4 : 4.8;
    ctx.beginPath();
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    ctx.fillStyle = coreColor;
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, isHoly ? 5.6 : 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'cannon') {
    // Twin-barrel Defensive Turret: Parallel heavy flak tracer pair with steel slugs & bright wake
    const dx = sx - sx0;
    const dy = sy - sy0;
    const len = Math.hypot(dx, dy) || 1;
    const tailLen = Math.min(len, 24);
    const nx = (-dy / len) * 2.8;
    const ny = (dx / len) * 2.8;
    const tx = sx - (dx / len) * tailLen;
    const ty = sy - (dy / len) * tailLen;
    const tracerColor = p.owner === 'player' ? '#FACC15' : '#FB923C';

    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const ox = nx * side;
      const oy = ny * side;

      ctx.strokeStyle = DIESEL_PALETTE.ink;
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.moveTo(tx + ox, ty + oy);
      ctx.lineTo(sx + ox, sy + oy);
      ctx.stroke();

      ctx.strokeStyle = tracerColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(tx + ox, ty + oy);
      ctx.lineTo(sx + ox, sy + oy);
      ctx.stroke();

      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(sx + ox, sy + oy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Rivet Gunner / Keep Defense: High-velocity tapered brass-steel armor-piercing rivet bolt
    ctx.lineCap = 'round';
    ctx.strokeStyle =
      p.owner === 'player' ? 'rgba(250, 204, 21, 0.55)' : 'rgba(251, 146, 60, 0.55)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    ctx.translate(sx, sy);
    ctx.rotate(ang);

    // Tapered metallic armor-piercing slug
    ctx.fillStyle = p.owner === 'player' ? '#FDE047' : '#FDBA74';
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(7.5, 0);
    ctx.lineTo(-3.5, -3.2);
    ctx.lineTo(-6.5, 0);
    ctx.lineTo(-3.5, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(2.5, 0, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawParticlesAndFloats(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  floats: FloatingText[],
  cam: CameraTransform
): void {
  if (particles.length > 0) {
    ctx.save();
    ctx.lineWidth = 1.4;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const { sx, sy } = worldToScreen(p.x, p.y, cam);
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      const rad = Math.max(2.4, p.size * cam.scale);
      if (p.kind === 'ring') {
        const expand = 1 + (1 - alpha) * 4.8;
        const ringR = Math.max(8, rad * expand);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 4.0 * alpha);
        ctx.beginPath();
        ctx.ellipse(sx, sy, ringR, ringR * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(sx, sy - rad * 1.3);
        ctx.lineTo(sx + rad * 0.75, sy);
        ctx.lineTo(sx, sy + rad * 1.3);
        ctx.lineTo(sx - rad * 0.75, sy);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  if (floats.length > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let lastFontSize = -1;
    for (let i = 0; i < floats.length; i++) {
      const f = floats[i];
      const { sx, sy } = worldToScreen(f.x, f.y, cam);
      const alpha = Math.max(0, Math.min(1, (f.life / f.maxLife) * 1.45));
      const fontSize = Math.round(14.5 * f.scale);
      if (fontSize !== lastFontSize) {
        ctx.font = `900 ${fontSize}px "Barlow Condensed", sans-serif`;
        lastFontSize = fontSize;
      }
      ctx.globalAlpha = alpha;
      // Fast 2-pass dark ink drop offset instead of expensive Skia strokeText
      ctx.fillStyle = DIESEL_PALETTE.ink;
      ctx.fillText(f.text, sx + 1.5, sy + 1.6);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, sx, sy);
    }
    ctx.restore();
  }
}
