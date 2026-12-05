import { BUILDING_STATS, UNITS } from '../data/units';
import type { HexTile, UnitId } from '../types/game';
import { worldToScreen, type CameraTransform } from './hexRenderer';
import { DIESEL_PALETTE } from './palette';
import { spriteAtlas, type SpriteKey } from './spriteAtlas';

function getBarracksSpriteKey(unitId?: UnitId): SpriteKey {
  const unitClass = unitId ? UNITS[unitId]?.unitClass : 'melee';
  if (unitClass === 'ranged') return 'barracks_gun';
  if (unitClass === 'healer') return 'barracks_support';
  return 'barracks_heavy';
}

export function drawBuilding(
  ctx: CanvasRenderingContext2D,
  tile: HexTile,
  cam: CameraTransform,
  time: number
): void {
  const b = tile.building;
  if (!b || b.hp <= 0) return;

  const { sx, sy } = worldToScreen(tile.x, tile.y, cam);
  const s = cam.scale;
  const isPlayer = b.owner === 'player';
  const factionColor = isPlayer ? '#69D476' : '#F46A3C';

  ctx.save();
  ctx.translate(sx, sy - s * 0.03);
  if (b.hitFlash > 0) ctx.scale(1.06, 0.94);

  // Grounded AO shadow + bolted iron foundation pad (flat-alpha ellipses for 60fps)
  const baseRx = b.kind === 'keep' ? s * 0.88 : s * 0.64;
  const baseRy = b.kind === 'keep' ? s * 0.4 : s * 0.31;
  ctx.fillStyle = 'rgba(4, 8, 10, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.18, baseRx * 1.12, baseRy * 1.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(3, 6, 8, 0.62)';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.16, baseRx * 0.86, baseRy * 0.84, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle welded steel collar ring matching faction
  ctx.strokeStyle = isPlayer ? 'rgba(134, 239, 172, 0.34)' : 'rgba(251, 146, 60, 0.38)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, s * 0.16, baseRx * 0.82, baseRy * 0.78, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (b.kind === 'tower') {
    const defaultAngle = isPlayer ? -Math.PI / 2 : Math.PI / 2;
    drawRotatingTurret(ctx, s, isPlayer, b.aimAngle ?? defaultAngle, b.recoil ?? 0, b.hitFlash);
  } else {
    const spriteKey: SpriteKey =
      b.kind === 'keep'
        ? isPlayer
          ? 'keep_player'
          : 'keep_enemy'
        : b.kind === 'mine'
          ? 'foundry'
          : getBarracksSpriteKey(b.unitId);

    const sprite = spriteAtlas.get(spriteKey, !isPlayer);
    if (sprite) {
      const drawSize =
        b.kind === 'keep'
          ? s * 2.28
          : b.kind === 'mine'
            ? s * 1.56
            : spriteKey === 'barracks_heavy'
              ? s * 1.58
              : s * 1.5;
      const aspect = sprite.width / Math.max(1, sprite.height);
      const dw = aspect >= 1 ? drawSize : drawSize * aspect;
      const dh = aspect >= 1 ? drawSize / aspect : drawSize;
      const yOffset = b.kind === 'keep' ? -dh * 0.63 : -dh * 0.59;

      // Vivid molten-gold crucible cauldron glow for Gold Foundry; warm furnace glow for Core Reactor; emerald beacon for Healer Sanctuary
      if (b.kind === 'mine') {
        const pulse = 0.5 + 0.5 * Math.sin(time * 5.4 + tile.q);
        // Wide molten-gold floor spill
        ctx.fillStyle = `rgba(250, 204, 21, ${(0.24 + pulse * 0.14).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, s * 0.04, s * 0.88, s * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        // Hot golden furnace core halo behind Foundry
        ctx.fillStyle = `rgba(254, 240, 138, ${(0.22 + pulse * 0.14).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, -s * 0.18, s * 0.62, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'keep') {
        const pulse = 0.14 + 0.06 * Math.sin(time * 4.5 + tile.q);
        ctx.fillStyle = `rgba(255, 168, 52, ${pulse})`;
        ctx.beginPath();
        ctx.arc(0, -s * 0.12, s * 0.72, 0, Math.PI * 2);
        ctx.fill();
      } else if (spriteKey === 'barracks_support') {
        const pulse = 0.16 + 0.07 * Math.sin(time * 4.2 + tile.r);
        ctx.fillStyle = `rgba(52, 211, 153, ${pulse})`;
        ctx.beginPath();
        ctx.arc(0, -s * 0.52, s * 0.56, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.drawImage(sprite, -dw / 2, yOffset, dw, dh);

      if (b.hitFlash > 0) {
        ctx.globalAlpha = b.hitFlash * 0.45;
        ctx.fillStyle = '#FFF5D6';
        ctx.beginPath();
        ctx.arc(0, -s * 0.3, s * 0.54, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (b.kind === 'keep') {
        drawChimneySmoke(ctx, s, time, isPlayer, b.hp / b.maxHp);
      } else if (b.kind === 'mine') {
        drawFoundryMoltenOverlay(ctx, s, time, b.timer / Math.max(0.01, b.interval), tile.q);
        if (b.tier >= 100) {
          drawTierPips(ctx, s, b.tier >= 250 ? 3 : 2);
        }
      } else if (b.kind === 'barracks') {
        drawBarracksUnitMedallion(
          ctx,
          0,
          -s * 0.9,
          s * 0.39,
          b.unitId,
          b.timer / Math.max(0.01, b.interval),
          factionColor
        );
        if (b.tier >= 100) {
          drawTierPips(ctx, s, b.tier >= 250 ? 3 : 2);
        }
      }
    } else {
      ctx.fillStyle = factionColor;
      ctx.strokeStyle = DIESEL_PALETTE.ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.64, 5);
      ctx.fill();
      ctx.stroke();
    }
  }

  const hpPct = Math.max(0, b.hp / b.maxHp);
  if (b.kind === 'keep' || hpPct < 0.99) {
    drawArmoredHpBar(ctx, s, b.kind, isPlayer, hpPct);
  }

  ctx.restore();
}

function drawRotatingTurret(
  ctx: CanvasRenderingContext2D,
  s: number,
  isPlayer: boolean,
  aimAngle: number,
  recoil: number,
  hitFlash: number
): void {
  const baseSprite = spriteAtlas.get('turret_base', !isPlayer);
  const headSprite = spriteAtlas.get('turret_head', !isPlayer);
  const factionColor = isPlayer ? '#69D476' : '#F46A3C';

  if (!baseSprite || !headSprite) {
    ctx.fillStyle = factionColor;
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -s * 0.16, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  // 1. Fixed circular armored bunker pedestal welded to the hex deck
  const baseSize = s * 1.42;
  const baseAspect = baseSprite.width / Math.max(1, baseSprite.height);
  const bw = baseAspect >= 1 ? baseSize : baseSize * baseAspect;
  const bh = baseAspect >= 1 ? baseSize / baseAspect : baseSize;
  const baseYOffset = -bh * 0.62;
  ctx.drawImage(baseSprite, -bw / 2, baseYOffset, bw, bh);

  // 2. Rotating 360° twin-barrel autocannon head seated in the toothed gear ring
  const pivotY = baseYOffset + bh * 0.25;
  const headSize = s * 1.36;
  const headAspect = headSprite.width / Math.max(1, headSprite.height);
  const hw = headAspect >= 1 ? headSize : headSize * headAspect;
  const hh = headAspect >= 1 ? headSize / headAspect : headSize;

  ctx.save();
  ctx.translate(0, pivotY);
  // Match the hex board's 0.87 vertical perspective so barrels align cleanly with targets at all 360° angles
  ctx.scale(1, 0.87);
  ctx.rotate(aimAngle + Math.PI / 2);

  // Subtle recessed contact shadow inside the rotary gear ring
  ctx.fillStyle = 'rgba(4, 7, 10, 0.52)';
  ctx.beginPath();
  ctx.arc(0, 0, hw * 0.37, 0, Math.PI * 2);
  ctx.fill();

  // Mechanical barrel kickback along the turret's firing axis
  const kick = recoil * s * 0.14;
  ctx.translate(0, kick);

  // Turret head sprite points strictly UP (12 o'clock) with cupola rotation hub at ~66.5% height
  ctx.drawImage(headSprite, -hw / 2, -hh * 0.665, hw, hh);

  // Twin-barrel muzzle flash burst on shot impact (layered flat fills for zero GC)
  if (recoil > 0.35) {
    const flashAlpha = Math.min(1, (recoil - 0.35) / 0.65);
    const muzzleOffsets = [-hw * 0.165, hw * 0.165];
    const muzzleY = -hh * 0.68;
    const outerR = s * (0.14 + flashAlpha * 0.1);
    for (const mx of muzzleOffsets) {
      ctx.fillStyle = `rgba(251, 146, 60, ${flashAlpha * 0.55})`;
      ctx.beginPath();
      ctx.arc(mx, muzzleY, outerR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(254, 249, 195, ${flashAlpha})`;
      ctx.beginPath();
      ctx.arc(mx, muzzleY, outerR * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  if (hitFlash > 0) {
    ctx.globalAlpha = hitFlash * 0.45;
    ctx.fillStyle = '#FFF5D6';
    ctx.beginPath();
    ctx.arc(0, -s * 0.28, s * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawChimneySmoke(
  ctx: CanvasRenderingContext2D,
  s: number,
  time: number,
  isPlayer: boolean,
  hpPct: number
): void {
  const puffs = hpPct < 0.5 ? 4 : 2;
  for (let k = 0; k < puffs; k++) {
    const p = (time * 0.75 + k / puffs) % 1;
    const ox = (isPlayer ? -0.1 : 0.08) * s + Math.sin(time * 2.4 + k) * 5 + p * 8;
    const oy = -s * 1.16 - p * s * 0.58;
    ctx.fillStyle = hpPct < 0.4 ? `rgba(225, 85, 32, ${(1 - p) * 0.46})` : `rgba(18, 24, 28, ${(1 - p) * 0.58})`;
    ctx.beginPath();
    ctx.arc(ox, oy, s * (0.11 + p * 0.19), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBarracksUnitMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  unitId: UnitId | undefined,
  progress: number,
  factionColor: string
): void {
  const circlePortrait = unitId ? spriteAtlas.getCirclePortraitCanvas(unitId) : null;
  if (!circlePortrait || !unitId) {
    drawProgressBadge(ctx, cx, cy, r * 0.72, progress, factionColor);
    return;
  }

  const def = UNITS[unitId];
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const spawnPop = clampedProgress < 0.08 ? 1 + (0.08 - clampedProgress) * 1.6 : 1;
  const drawR = (r + 1.4) * spawnPop;

  // Rarity halo glow behind rare / epic / legendary barracks medallions
  if (def.rarity !== 'common') {
    const haloColor =
      def.rarity === 'legendary'
        ? 'rgba(250, 204, 21, 0.42)'
        : def.rarity === 'epic'
          ? 'rgba(192, 132, 252, 0.38)'
          : 'rgba(56, 189, 248, 0.3)';
    ctx.fillStyle = haloColor;
    ctx.beginPath();
    ctx.arc(cx, cy, drawR * 1.24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drop shadow for crisp separation from roof
  ctx.fillStyle = 'rgba(4, 7, 10, 0.7)';
  ctx.beginPath();
  ctx.arc(cx, cy + 2.2, drawR + 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Single pre-baked 96px circular portrait + rarity bezel blit (ZERO ctx.clip()!)
  ctx.drawImage(circlePortrait, cx - drawR, cy - drawR, drawR * 2, drawR * 2);

  // Outer recessed dark track for spawn timer
  const trackR = (r + 2.2) * spawnPop;
  ctx.strokeStyle = 'rgba(8, 12, 16, 0.92)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(cx, cy, trackR, 0, Math.PI * 2);
  ctx.stroke();

  // Live clockwise spawn progress arc in faction color
  ctx.strokeStyle = factionColor;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, trackR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clampedProgress);
  ctx.stroke();

  // Crisp mini unit-class badge at bottom-right (Melee = shield, Ranged = crosshair, Healer = cross)
  const badgeR = Math.max(5.2, r * 0.34);
  const bx = cx + drawR * 0.72;
  const by = cy + drawR * 0.68;
  ctx.fillStyle =
    def.unitClass === 'healer'
      ? '#065F46'
      : def.unitClass === 'ranged'
        ? '#0C4A6E'
        : '#7F1D1D';
  ctx.strokeStyle = DIESEL_PALETTE.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#FEF9C3';
  ctx.fillStyle = '#FEF9C3';
  ctx.lineWidth = 1.4;
  if (def.unitClass === 'healer') {
    const arm = badgeR * 0.52;
    ctx.beginPath();
    ctx.moveTo(bx - arm, by);
    ctx.lineTo(bx + arm, by);
    ctx.moveTo(bx, by - arm);
    ctx.lineTo(bx, by + arm);
    ctx.stroke();
  } else if (def.unitClass === 'ranged') {
    const cr = badgeR * 0.45;
    ctx.beginPath();
    ctx.arc(bx, by, cr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx, by, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const sh = badgeR * 0.52;
    ctx.beginPath();
    ctx.moveTo(bx, by - sh);
    ctx.lineTo(bx + sh * 0.85, by - sh * 0.45);
    ctx.lineTo(bx + sh * 0.65, by + sh * 0.4);
    ctx.lineTo(bx, by + sh);
    ctx.lineTo(bx - sh * 0.65, by + sh * 0.4);
    ctx.lineTo(bx - sh * 0.85, by - sh * 0.45);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFoundryMoltenOverlay(
  ctx: CanvasRenderingContext2D,
  s: number,
  time: number,
  progress: number,
  seed: number
): void {
  const clamped = Math.max(0, Math.min(1, progress));
  const payoutPop = clamped < 0.12 ? 1 + (0.12 - clamped) * 1.4 : 1;

  // Rising molten-gold furnace embers around the foundry crucible
  for (let i = 0; i < 3; i++) {
    const ph = (time * 1.15 + i * 0.33 + seed * 0.17) % 1;
    const ex = Math.sin(time * 3.1 + i * 2.4 + seed) * s * 0.28;
    const ey = -s * 0.26 - ph * s * 0.56;
    ctx.fillStyle = `rgba(254, 240, 138, ${((1 - ph) * 0.85).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(1.5, s * (0.055 * (1 - ph * 0.4))), 0, Math.PI * 2);
    ctx.fill();
  }

  // Prominent floating burnished-gold Coin Crest & live yield timer ring right above the Foundry
  const cx = 0;
  const cy = -s * 0.86;
  const r = s * 0.31 * payoutPop;

  // Warm radiant aura behind coin medallion
  ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.38, 0, Math.PI * 2);
  ctx.fill();

  // Drop shadow
  ctx.fillStyle = 'rgba(4, 7, 10, 0.72)';
  ctx.beginPath();
  ctx.arc(cx, cy + 2, r + 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Outer recessed dark timer track
  ctx.strokeStyle = 'rgba(10, 14, 18, 0.94)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 1.8, 0, Math.PI * 2);
  ctx.stroke();

  // Live clockwise molten-gold payout ring
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 1.8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamped);
  ctx.stroke();

  // Burnished gold coin disc
  const coinGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  coinGrad.addColorStop(0, '#FEF9C3');
  coinGrad.addColorStop(0.45, '#FACC15');
  coinGrad.addColorStop(1, '#B45309');
  ctx.fillStyle = coinGrad;
  ctx.strokeStyle = DIESEL_PALETTE.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner embossed gold ingot diamond mark
  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.46);
  ctx.lineTo(cx + r * 0.38, cy);
  ctx.lineTo(cx, cy + r * 0.46);
  ctx.lineTo(cx - r * 0.38, cy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawProgressBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  progress: number,
  color: string
): void {
  ctx.fillStyle = 'rgba(8, 12, 14, 0.88)';
  ctx.strokeStyle = DIESEL_PALETTE.brass;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.68, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, progress));
  ctx.stroke();
}

function drawTierPips(ctx: CanvasRenderingContext2D, s: number, stars: number): void {
  ctx.fillStyle = '#FAD02C';
  ctx.strokeStyle = DIESEL_PALETTE.ink;
  ctx.lineWidth = 1.4;
  for (let i = 0; i < stars; i++) {
    const px = (i - (stars - 1) / 2) * s * 0.22;
    ctx.beginPath();
    ctx.arc(px, s * 0.25, s * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawArmoredHpBar(
  ctx: CanvasRenderingContext2D,
  s: number,
  kind: 'keep' | 'mine' | 'barracks' | 'tower',
  isPlayer: boolean,
  hpPct: number
): void {
  const isKeep = kind === 'keep';
  const bw = isKeep ? s * 1.48 : s * 0.98;
  const bh = isKeep ? 7.5 : 5;
  const by = isKeep ? -s * 1.48 : kind === 'barracks' ? -s * 1.46 : kind === 'mine' ? -s * 1.38 : -s * 0.98;

  ctx.fillStyle = DIESEL_PALETTE.ink;
  ctx.fillRect(-bw / 2 - 2, by - 2, bw + 4, bh + 4);

  ctx.fillStyle = '#151E24';
  ctx.fillRect(-bw / 2, by, bw, bh);

  const fillW = bw * hpPct;
  ctx.fillStyle = isPlayer ? '#22C55E' : '#DC2626';
  ctx.fillRect(-bw / 2, by, fillW, bh);
  ctx.fillStyle = isPlayer ? '#86EFAC' : '#FDBA74';
  ctx.fillRect(-bw / 2, by, fillW, Math.max(1.5, bh * 0.42));

  if (isKeep) {
    ctx.strokeStyle = 'rgba(7, 10, 12, 0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const x = -bw / 2 + (bw * i) / 4;
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.lineTo(x, by + bh);
      ctx.stroke();
    }
  }
}

export function drawTurretRangeRing(
  ctx: CanvasRenderingContext2D,
  tile: HexTile,
  cam: CameraTransform,
  time: number,
  emphasized: boolean
): void {
  const b = tile.building;
  if (!b || b.kind !== 'tower' || b.hp <= 0) return;
  const { sx, sy } = worldToScreen(tile.x, tile.y, cam);
  const rx = BUILDING_STATS.towerRange * cam.scale;
  const ry = rx * 0.87;
  const isPlayer = b.owner === 'player';

  ctx.save();
  if (emphasized) {
    ctx.fillStyle = isPlayer ? 'rgba(56, 189, 248, 0.08)' : 'rgba(251, 146, 60, 0.08)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.setLineDash([7, 5]);
  ctx.lineDashOffset = -time * 16;
  ctx.strokeStyle = isPlayer
    ? emphasized
      ? 'rgba(125, 211, 252, 0.78)'
      : 'rgba(125, 211, 252, 0.24)'
    : emphasized
      ? 'rgba(253, 186, 116, 0.72)'
      : 'rgba(251, 146, 60, 0.16)';
  ctx.lineWidth = emphasized ? 2.1 : 1.2;
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
