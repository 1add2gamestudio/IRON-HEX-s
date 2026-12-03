import type { HexTile, MapTopology, TileIntent } from '../types/game';
import { DIESEL_PALETTE } from './palette';
import { spriteAtlas, type TextureKey } from './spriteAtlas';

export interface CameraTransform {
  centerX: number;
  centerY: number;
  scale: number;
}

const patternCache = new Map<TextureKey, CanvasPattern>();
const HEX_UNIT_VERTS: ReadonlyArray<{ x: number; y: number }> = Array.from({ length: 6 }, (_, i) => {
  const ang = (Math.PI / 180) * (60 * i - 30);
  return { x: Math.cos(ang), y: Math.sin(ang) };
});

export function worldToScreen(wx: number, wy: number, cam: CameraTransform): { sx: number; sy: number } {
  return {
    sx: cam.centerX + wx * cam.scale,
    sy: cam.centerY + wy * cam.scale * 0.87,
  };
}

export function screenToWorld(sx: number, sy: number, cam: CameraTransform): { wx: number; wy: number } {
  return {
    wx: (sx - cam.centerX) / cam.scale,
    wy: (sy - cam.centerY) / (cam.scale * 0.87),
  };
}

export function traceHexPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const px = cx + rx * HEX_UNIT_VERTS[i].x;
    const py = cy + ry * HEX_UNIT_VERTS[i].y;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function getScaledPattern(ctx: CanvasRenderingContext2D, key: TextureKey, scale: number): CanvasPattern | null {
  let pat = patternCache.get(key);
  if (!pat) {
    const img = spriteAtlas.getTexture(key);
    if (!img || !img.complete || img.naturalWidth === 0) return null;
    const created = ctx.createPattern(img, 'repeat');
    if (!created) return null;
    patternCache.set(key, created);
    pat = created;
  }
  if (typeof DOMMatrix !== 'undefined' && pat.setTransform) {
    pat.setTransform(new DOMMatrix().scale(scale, scale));
  }
  return pat;
}

/**
 * Renders the static architectural deck of a single hex tile (cliffs, armor plate texture,
 * bevel, rivets, ink border). Baked into an offscreen board layer and only re-rendered on
 * state changes or during an active flip-bounce animation.
 */
export function drawHexTileBase(
  ctx: CanvasRenderingContext2D,
  tile: HexTile,
  cam: CameraTransform,
  withBounce = false,
  _topology: MapTopology = 'rustwater'
): void {
  const { sx, sy } = worldToScreen(tile.x, tile.y, cam);
  const rx = cam.scale * 0.985;
  const ry = cam.scale * 0.865;
  const depth = cam.scale * 0.42;
  const bounce = withBounce && tile.flipAnim < 1 ? Math.sin(tile.flipAnim * Math.PI) * 0.16 : 0;

  ctx.save();
  ctx.translate(sx, sy);
  if (bounce !== 0) ctx.scale(1, 1 + bounce);

  // Strict Red (enemy) / Green (player) 2-color battlefield:
  // Unsealed tiles carry deeper muted faction steel so building icons & prices read clearly;
  // Built/revealed tiles glow with vivid fortified faction plating.
  const isPlayer = tile.owner === 'player';
  const litSide = isPlayer
    ? tile.revealed
      ? '#4B7048'
      : '#345235'
    : tile.revealed
      ? '#943E22'
      : '#6E2E1A';
  const darkSide = isPlayer
    ? tile.revealed
      ? '#243C25'
      : '#1A2D1C'
    : tile.revealed
      ? '#521D0E'
      : '#3B150B';

  const v0 = { x: rx * HEX_UNIT_VERTS[0].x, y: ry * HEX_UNIT_VERTS[0].y };
  const v1 = { x: rx * HEX_UNIT_VERTS[1].x, y: ry * HEX_UNIT_VERTS[1].y };
  const v2 = { x: rx * HEX_UNIT_VERTS[2].x, y: ry * HEX_UNIT_VERTS[2].y };
  const v3 = { x: rx * HEX_UNIT_VERTS[3].x, y: ry * HEX_UNIT_VERTS[3].y };
  drawCliffWall(ctx, v0, v1, depth, darkSide);
  drawCliffWall(ctx, v2, v3, depth, litSide);
  drawCliffWall(ctx, v1, v2, depth, litSide);

  // Armor plate top clipped with painted faction metal texture
  ctx.save();
  traceHexPath(ctx, 0, 0, rx, ry);
  ctx.clip();

  const texKey: TextureKey = isPlayer ? 'hex_player' : 'hex_enemy';
  const texScale = tile.revealed ? 0.19 : 0.22;
  const pattern = getScaledPattern(ctx, texKey, texScale);

  if (pattern) {
    const ox = (tile.q * 47 + tile.r * 29) % 120;
    const oy = (tile.r * 53 - tile.q * 19) % 120;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.fillStyle = pattern;
    ctx.fillRect(-rx - ox - 4, -ry - oy - 4, rx * 2 + 8, ry * 2 + 8);
    ctx.restore();

    const wash = ctx.createLinearGradient(-rx, -ry, rx, ry);
    if (isPlayer) {
      if (tile.revealed) {
        wash.addColorStop(0, 'rgba(176, 236, 152, 0.22)');
        wash.addColorStop(0.55, 'rgba(56, 114, 58, 0.14)');
        wash.addColorStop(1, 'rgba(12, 28, 16, 0.32)');
      } else {
        wash.addColorStop(0, 'rgba(116, 186, 118, 0.18)');
        wash.addColorStop(0.55, 'rgba(28, 62, 34, 0.34)');
        wash.addColorStop(1, 'rgba(8, 22, 13, 0.56)');
      }
    } else if (tile.revealed) {
      wash.addColorStop(0, 'rgba(255, 178, 104, 0.22)');
      wash.addColorStop(0.55, 'rgba(178, 56, 24, 0.18)');
      wash.addColorStop(1, 'rgba(42, 10, 6, 0.34)');
    } else {
      wash.addColorStop(0, 'rgba(220, 114, 72, 0.16)');
      wash.addColorStop(0.55, 'rgba(118, 34, 18, 0.36)');
      wash.addColorStop(1, 'rgba(32, 9, 6, 0.58)');
    }
    ctx.fillStyle = wash;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
  } else {
    ctx.fillStyle = isPlayer
      ? tile.revealed
        ? '#587A52'
        : '#3E5E3D'
      : tile.revealed
        ? '#A64622'
        : '#7D341C';
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
  }

  // Subtle diagonal blueprint hatch on unsealed tiles so players instantly tell unbuilt vs built territory
  if (!tile.revealed) {
    ctx.strokeStyle = isPlayer ? 'rgba(187, 247, 208, 0.09)' : 'rgba(254, 202, 202, 0.08)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let d = -rx * 1.4; d <= rx * 1.4; d += rx * 0.42) {
      ctx.moveTo(d - ry * 0.6, -ry);
      ctx.lineTo(d + ry * 0.6, ry);
    }
    ctx.stroke();
  }

  // Raised inner steel bevel rim — intent-coded on unrevealed sites so Mine / Turret / Barracks lanes read at a glance
  traceHexPath(ctx, 0, 0, rx * 0.88, ry * 0.88);
  if (tile.revealed) {
    ctx.strokeStyle = isPlayer ? 'rgba(196, 248, 178, 0.48)' : 'rgba(255, 192, 120, 0.48)';
    ctx.lineWidth = 1.8;
  } else if (tile.intent === 'mine') {
    // Scarce gold veins gleam with burnished amber rim across the map so players can plot routes to them
    ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
    ctx.fill();
    ctx.strokeStyle = isPlayer ? 'rgba(250, 204, 21, 0.82)' : 'rgba(251, 191, 36, 0.56)';
    ctx.lineWidth = 2.0;
  } else if (tile.intent === 'tower') {
    // Chokepoint sentry bunkers carry crisp steel-cyan fortification bevel
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.fill();
    ctx.strokeStyle = isPlayer ? 'rgba(56, 189, 248, 0.68)' : 'rgba(125, 211, 252, 0.36)';
    ctx.lineWidth = 1.7;
  } else if (tile.intent === 'barracks' && tile.cost >= 100) {
    // Elite 100g / 250g assault barracks highlight with bold tactical trim
    ctx.strokeStyle =
      tile.cost >= 250
        ? isPlayer
          ? 'rgba(253, 224, 71, 0.72)'
          : 'rgba(251, 146, 60, 0.48)'
        : isPlayer
          ? 'rgba(110, 231, 183, 0.54)'
          : 'rgba(252, 165, 165, 0.34)';
    ctx.lineWidth = tile.cost >= 250 ? 1.8 : 1.5;
  } else if (tile.intent === 'mystery') {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.2;
  } else {
    ctx.strokeStyle = isPlayer ? 'rgba(134, 239, 172, 0.34)' : 'rgba(252, 165, 165, 0.26)';
    ctx.lineWidth = 1.3;
  }
  ctx.stroke();

  // Corner iron bolts
  drawHexCornerRivets(ctx, rx * 0.74, ry * 0.74);

  ctx.restore();

  // Bold hand-inked outer hex silhouette
  traceHexPath(ctx, 0, 0, rx, ry);
  ctx.strokeStyle = DIESEL_PALETTE.ink;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.restore();
}

/**
 * Bakes the unrevealed '?' medallion OR priced building emblem (Barracks / Turret / Gold Mine) + Gold cost
 * directly into the offscreen scene canvas so 45–55 static tiles cost ZERO draw calls at 60fps.
 */
export function drawBakedUnrevealedEmblem(
  ctx: CanvasRenderingContext2D,
  tile: HexTile,
  cam: CameraTransform,
  canFlip: boolean,
  isFrontierPlayer = false
): void {
  if (tile.revealed) return;
  const { sx, sy } = worldToScreen(tile.x, tile.y, cam);
  ctx.save();
  ctx.translate(sx, sy);
  drawUnrevealedEmblem(ctx, tile, cam.scale, canFlip, isFrontierPlayer);
  ctx.restore();
}

/**
 * Ultra-lightweight per-frame dynamic overlay for a hex tile:
 * - Capture shockwave ring (only while paintAnim < 1)
 * - Pulsing brass target border (only for the 2–6 currently flippable tiles)
 */
export function drawHexTileDynamic(
  ctx: CanvasRenderingContext2D,
  tile: HexTile,
  cam: CameraTransform,
  time: number,
  canFlip: boolean,
  isTutorialTarget: boolean
): void {
  const needsShockwave = tile.paintAnim < 1;
  const needsPulseBorder = !tile.revealed && canFlip;
  if (!needsShockwave && !needsPulseBorder) return;

  const { sx, sy } = worldToScreen(tile.x, tile.y, cam);
  const rx = cam.scale * 0.985;
  const ry = cam.scale * 0.865;

  if (needsShockwave) {
    const scaleF = 0.35 + tile.paintAnim * 0.65;
    traceHexPath(ctx, sx, sy, rx * scaleF, ry * scaleF);
    ctx.strokeStyle = `rgba(250, 208, 44, ${(1 - tile.paintAnim) * 0.95})`;
    ctx.lineWidth = 3.2;
    ctx.stroke();
  }

  if (needsPulseBorder) {
    const pulse = 0.52 + 0.48 * Math.sin(time * 5.2 + tile.q);
    traceHexPath(ctx, sx, sy, rx * 0.92, ry * 0.92);
    ctx.strokeStyle = isTutorialTarget
      ? `rgba(254, 240, 138, ${0.75 + pulse * 0.25})`
      : `rgba(250, 208, 44, ${0.42 + pulse * 0.5})`;
    ctx.lineWidth = isTutorialTarget ? 3.5 : 2.3;
    ctx.stroke();
  }
}

function drawCliffWall(
  ctx: CanvasRenderingContext2D,
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  depth: number,
  color: string
): void {
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p2.x, p2.y + depth);
  ctx.lineTo(p1.x, p1.y + depth);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  const midX = (p1.x + p2.x) * 0.5;
  const midY = (p1.y + p2.y) * 0.5;
  ctx.strokeStyle = 'rgba(6, 10, 12, 0.52)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(midX, midY + 1);
  ctx.lineTo(midX, midY + depth - 1);
  ctx.moveTo(p1.x, p1.y + depth * 0.55);
  ctx.lineTo(p2.x, p2.y + depth * 0.55);
  ctx.stroke();

  ctx.strokeStyle = DIESEL_PALETTE.ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p2.x, p2.y + depth);
  ctx.lineTo(p1.x, p1.y + depth);
  ctx.closePath();
  ctx.stroke();
}

function drawHexCornerRivets(ctx: CanvasRenderingContext2D, rx: number, ry: number): void {
  ctx.fillStyle = '#090D10';
  for (let i = 0; i < 6; i++) {
    const vx = rx * HEX_UNIT_VERTS[i].x;
    const vy = ry * HEX_UNIT_VERTS[i].y;
    ctx.beginPath();
    ctx.arc(vx, vy, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBuildingIntentGlyph(
  ctx: CanvasRenderingContext2D,
  intent: Exclude<TileIntent, 'mystery'>,
  cy: number,
  r: number,
  fgColor: string,
  accentColor: string
): void {
  ctx.save();
  ctx.translate(0, cy);
  ctx.strokeStyle = DIESEL_PALETTE.ink;
  ctx.fillStyle = fgColor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (intent === 'barracks') {
    // Selected C1: Armored Spartan/Soldier Helmet with Twin Crossed Spears
    // 1. Crossed Spear Shafts
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.88, r * 0.78);
    ctx.lineTo(r * 0.68, -r * 0.56);
    ctx.moveTo(r * 0.88, r * 0.78);
    ctx.lineTo(-r * 0.68, -r * 0.56);
    ctx.stroke();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 2. Twin Diamond Spearheads (top-left & top-right)
    const drawSpearTip = (dir: -1 | 1) => {
      ctx.save();
      ctx.translate(dir * r * 0.72, -r * 0.6);
      ctx.rotate(dir * 0.72);
      ctx.fillStyle = fgColor;
      ctx.strokeStyle = DIESEL_PALETTE.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.lineTo(r * 0.22, 0.05 * r);
      ctx.lineTo(0, r * 0.22);
      ctx.lineTo(-r * 0.22, 0.05 * r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawSpearTip(-1);
    drawSpearTip(1);

    // 3. Top Helmet Crest Plume
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, -r * 0.62);
    ctx.lineTo(-r * 0.22, -r * 0.96);
    ctx.lineTo(0, -r * 1.08);
    ctx.lineTo(r * 0.22, -r * 0.96);
    ctx.lineTo(r * 0.16, -r * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Sculpted Helmet Dome & Cheek Guards
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, -r * 0.12);
    ctx.arc(0, -r * 0.14, r * 0.56, Math.PI, 0, false);
    ctx.lineTo(r * 0.52, r * 0.58);
    ctx.lineTo(r * 0.2, r * 0.74);
    ctx.lineTo(r * 0.14, r * 0.26);
    ctx.lineTo(0, r * 0.16);
    ctx.lineTo(-r * 0.14, r * 0.26);
    ctx.lineTo(-r * 0.2, r * 0.74);
    ctx.lineTo(-r * 0.52, r * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 5. Crisp Dark T-Visor Cutout
    ctx.fillStyle = DIESEL_PALETTE.ink;
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.12);
    ctx.lineTo(0, -r * 0.22);
    ctx.lineTo(r * 0.34, -r * 0.12);
    ctx.lineTo(r * 0.3, r * 0.08);
    ctx.lineTo(r * 0.1, r * 0.08);
    ctx.lineTo(r * 0.1, r * 0.56);
    ctx.lineTo(-r * 0.1, r * 0.56);
    ctx.lineTo(-r * 0.1, r * 0.08);
    ctx.lineTo(-r * 0.3, r * 0.08);
    ctx.closePath();
    ctx.fill();
  } else if (intent === 'tower') {
    // Selected A2: Angled Twin-Barrel Armored Gun Turret Dome
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 1.6;

    // 1. Twin Parallel Angled Cannon Barrels pointing up-right
    const drawBarrel = (ox: number, oy: number) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(-0.68);
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.rect(0, -r * 0.13, r * 0.88, r * 0.26);
      ctx.fill();
      ctx.stroke();
      // Muzzle brake cap
      ctx.fillStyle = fgColor;
      ctx.beginPath();
      ctx.rect(r * 0.72, -r * 0.17, r * 0.24, r * 0.34);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawBarrel(-r * 0.04, -r * 0.28);
    drawBarrel(r * 0.14, -r * 0.06);

    // 2. Rounded Armored Gun Cupola Dome
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(-r * 0.16, r * 0.34, r * 0.62, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright front armor highlight wedge
    ctx.fillStyle = fgColor;
    ctx.beginPath();
    ctx.arc(-r * 0.16, r * 0.34, r * 0.62, -Math.PI * 0.34, 0, false);
    ctx.lineTo(-r * 0.02, r * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Flat Heavy Base Plinth
    ctx.fillStyle = fgColor;
    ctx.beginPath();
    ctx.roundRect(-r * 0.9, r * 0.26, r * 1.62, r * 0.3, r * 0.1);
    ctx.fill();
    ctx.stroke();
  } else {
    // Selected Gold Mine A: Faceted gold ore boulder cluster with embedded steel miner's pickaxe
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 1.6;

    // 1. Main Faceted Gold Ore Mound
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(-r * 0.88, r * 0.54);
    ctx.lineTo(-r * 0.68, -r * 0.28);
    ctx.lineTo(-r * 0.14, -r * 0.58);
    ctx.lineTo(r * 0.56, -r * 0.22);
    ctx.lineTo(r * 0.84, r * 0.52);
    ctx.lineTo(r * 0.12, r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright upper-left golden facet highlight
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(-r * 0.64, -r * 0.24);
    ctx.lineTo(-r * 0.14, -r * 0.52);
    ctx.lineTo(r * 0.16, -r * 0.02);
    ctx.lineTo(-r * 0.2, r * 0.18);
    ctx.lineTo(-r * 0.74, r * 0.36);
    ctx.closePath();
    ctx.fill();

    // Warm deep-amber shadow facet on right
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.moveTo(r * 0.12, r * 0.68);
    ctx.lineTo(r * 0.16, -r * 0.02);
    ctx.lineTo(r * 0.54, -r * 0.18);
    ctx.lineTo(r * 0.8, r * 0.48);
    ctx.closePath();
    ctx.fill();

    // Re-stroke outer boulder silhouette cleanly
    ctx.beginPath();
    ctx.moveTo(-r * 0.88, r * 0.54);
    ctx.lineTo(-r * 0.68, -r * 0.28);
    ctx.lineTo(-r * 0.14, -r * 0.58);
    ctx.lineTo(r * 0.56, -r * 0.22);
    ctx.lineTo(r * 0.84, r * 0.52);
    ctx.lineTo(r * 0.12, r * 0.72);
    ctx.closePath();
    ctx.stroke();

    // 2. Chunky Gold Nuggets studded on & beside boulder
    const drawNugget = (nx: number, ny: number, nr: number) => {
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(nx - nr, ny + nr * 0.2);
      ctx.lineTo(nx - nr * 0.35, ny - nr * 0.85);
      ctx.lineTo(nx + nr * 0.75, ny - nr * 0.45);
      ctx.lineTo(nx + nr, ny + nr * 0.45);
      ctx.lineTo(nx + nr * 0.1, ny + nr * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawNugget(-r * 0.5, -r * 0.36, r * 0.22);
    drawNugget(r * 0.56, r * 0.58, r * 0.24);
    drawNugget(-r * 0.66, r * 0.58, r * 0.2);

    // 3. Embedded Wooden Pickaxe Handle + Curved Steel Pick Head (angled top-right)
    ctx.save();
    ctx.translate(r * 0.26, -r * 0.42);
    ctx.rotate(0.58);

    // Handle embedded into ore
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.roundRect(-r * 0.11, -r * 0.44, r * 0.22, r * 0.92, r * 0.06);
    ctx.fill();
    ctx.stroke();

    // Curved Steel Pickaxe Blade
    ctx.fillStyle = fgColor;
    ctx.beginPath();
    ctx.moveTo(-r * 0.74, -r * 0.02);
    ctx.quadraticCurveTo(0, -r * 0.54, r * 0.74, -r * 0.02);
    ctx.quadraticCurveTo(0, -r * 0.22, -r * 0.74, -r * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Iron Collar Socket
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(-r * 0.18, -r * 0.42, r * 0.36, r * 0.24, r * 0.05);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();
}

function drawUnrevealedEmblem(
  ctx: CanvasRenderingContext2D,
  tile: HexTile,
  scale: number,
  canFlip: boolean,
  isFrontierPlayer: boolean
): void {
  const isMystery = tile.intent === 'mystery';
  const isEnemyTile = tile.owner === 'enemy';

  if (isEnemyTile) {
    ctx.globalAlpha = tile.intent === 'mine' ? 0.62 : 0.5;
  } else if (!isFrontierPlayer) {
    // Locked deeper hexes stay dimmed, while scarce Gold Mines stay slightly brighter so players can plot routes toward them
    ctx.globalAlpha = tile.intent === 'mine' ? 0.56 : 0.42;
  } else if (!canFlip) {
    // Active frontier ring tile (adjacent to a player building, waiting for enough gold)
    ctx.globalAlpha = 0.96;
  }

  if (isMystery) {
    const r = scale * 0.38;
    ctx.fillStyle = 'rgba(6, 10, 13, 0.58)';
    ctx.beginPath();
    ctx.arc(0, 2.2, r + 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = canFlip
      ? '#0EA5E9'
      : isEnemyTile
        ? '#4C1D1B'
        : isFrontierPlayer
          ? '#1D5B72'
          : '#162C36';
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = canFlip
      ? 'rgba(186, 230, 253, 0.85)'
      : isFrontierPlayer
        ? 'rgba(134, 239, 172, 0.65)'
        : 'rgba(148, 200, 220, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = `900 ${Math.round(scale * 0.5)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.strokeText('?', 0, 1);
    ctx.fillStyle = canFlip ? '#F0FDFA' : isFrontierPlayer ? '#E0F2FE' : '#94A3B8';
    ctx.fillText('?', 0, 1);
    return;
  }

  // Distinct color-coded & shape-coded site emblems:
  // - Mine: warm burnished gold ore crest (high-value scarce economy beacon)
  // - Tower: chamfered octagonal steel-cyan bunker plate (chokepoint defense)
  // - Barracks: armored faction war-plate (with gold corner pips on 100g/250g elite tiers)
  const isMine = tile.intent === 'mine';
  const isTower = tile.intent === 'tower';
  const plateW = scale * (isMine ? 1.12 : 1.06);
  const plateH = scale * (isMine ? 0.98 : 0.94);

  if (isMine) {
    ctx.fillStyle = canFlip
      ? 'rgba(56, 36, 4, 0.92)'
      : isEnemyTile
        ? 'rgba(54, 26, 8, 0.78)'
        : 'rgba(42, 28, 6, 0.86)';
    ctx.strokeStyle = canFlip ? '#FDE047' : isFrontierPlayer ? '#FACC15' : '#D97706';
  } else if (isTower) {
    ctx.fillStyle = canFlip
      ? 'rgba(8, 36, 56, 0.9)'
      : isEnemyTile
        ? 'rgba(34, 16, 20, 0.72)'
        : 'rgba(10, 28, 44, 0.84)';
    ctx.strokeStyle = canFlip
      ? '#38BDF8'
      : isEnemyTile
        ? 'rgba(248, 113, 113, 0.48)'
        : isFrontierPlayer
          ? '#7DD3FC'
          : 'rgba(56, 189, 248, 0.55)';
  } else {
    ctx.fillStyle = canFlip
      ? 'rgba(20, 34, 14, 0.9)'
      : isEnemyTile
        ? 'rgba(38, 12, 10, 0.68)'
        : isFrontierPlayer
          ? 'rgba(12, 32, 20, 0.84)'
          : 'rgba(12, 20, 16, 0.64)';
    ctx.strokeStyle = canFlip
      ? tile.cost >= 100
        ? '#FACC15'
        : '#4ADE80'
      : isEnemyTile
        ? 'rgba(248, 113, 113, 0.42)'
        : isFrontierPlayer
          ? tile.cost >= 100
            ? 'rgba(250, 204, 21, 0.82)'
            : 'rgba(134, 239, 172, 0.82)'
          : tile.cost >= 250
            ? 'rgba(250, 204, 21, 0.48)'
            : 'rgba(148, 163, 184, 0.34)';
  }

  ctx.lineWidth = canFlip ? 2.1 : isMine ? 1.8 : isFrontierPlayer ? 1.6 : 1.2;
  ctx.beginPath();
  if (isTower) {
    // Chamfered bunker octagon silhouette for Sentry Turret sites
    const hw = plateW / 2;
    const hh = plateH / 2;
    const ch = scale * 0.22;
    ctx.moveTo(-hw + ch, -hh);
    ctx.lineTo(hw - ch, -hh);
    ctx.lineTo(hw, -hh + ch);
    ctx.lineTo(hw, hh - ch);
    ctx.lineTo(hw - ch, hh);
    ctx.lineTo(-hw + ch, hh);
    ctx.lineTo(-hw, hh - ch);
    ctx.lineTo(-hw, -hh + ch);
    ctx.closePath();
  } else {
    ctx.roundRect(-plateW / 2, -plateH / 2, plateW, plateH, scale * (isMine ? 0.26 : 0.16));
  }
  ctx.fill();
  ctx.stroke();

  const iconFg = isMine ? '#FEF08A' : isTower ? '#E0F2FE' : canFlip ? '#FFF7CC' : '#E2E8F0';
  const iconAccent = isMine
    ? canFlip
      ? '#FDE047'
      : '#F59E0B'
    : isTower
      ? canFlip
        ? '#38BDF8'
        : '#60A5FA'
      : canFlip
        ? '#4ADE80'
        : isEnemyTile
          ? '#F87171'
          : '#86EFAC';

  const glyphIntent = isMine ? 'mine' : isTower ? 'tower' : 'barracks';
  drawBuildingIntentGlyph(
    ctx,
    glyphIntent,
    -scale * 0.16,
    scale * (isMine ? 0.3 : 0.27),
    iconFg,
    iconAccent
  );

  // Price stamp right underneath emblem
  const label = String(tile.cost);
  ctx.font = `900 ${Math.round(scale * 0.36)}px "Barlow Condensed", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.0;
  ctx.strokeStyle = DIESEL_PALETTE.ink;
  ctx.strokeText(label, 0, scale * 0.25);
  ctx.fillStyle = canFlip
    ? '#FDE047'
    : isMine
      ? '#FCD34D'
      : isTower
        ? '#BAE6FD'
        : isEnemyTile
          ? '#FCA5A5'
          : '#CBD5E1';
  ctx.fillText(label, 0, scale * 0.25);

  // Tier pips for high-tier 100g / 250g Barracks & Gold Mines so elite tiers read instantly
  if ((tile.intent === 'barracks' || tile.intent === 'mine') && tile.cost >= 100) {
    const pips = tile.cost >= 250 ? 3 : 2;
    ctx.fillStyle = canFlip || isMine ? '#FDE047' : '#CBD5E1';
    for (let i = 0; i < pips; i++) {
      const px = (i - (pips - 1) / 2) * (scale * 0.18);
      ctx.beginPath();
      ctx.arc(px, -scale * 0.46, Math.max(1.9, scale * 0.064), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawTutorialPointer(
  ctx: CanvasRenderingContext2D,
  tile: HexTile,
  cam: CameraTransform,
  time: number,
  viewW = 430,
  viewH = 860,
  tapLabel = 'TAP HERE',
  nudgeFlash = 0
): void {
  const { sx, sy } = worldToScreen(tile.x, tile.y, cam);
  const pulse = 0.5 + 0.5 * Math.sin(time * 6.5);
  const nudgeBoost = Math.max(0, Math.min(1, nudgeFlash));
  const rx = cam.scale * 1.14;
  const ry = cam.scale * 1.02;

  ctx.save();

  // 1. Deep modal spotlight scrim (78%–86% dark) with a crisp hexagonal cutout tightly framing ONLY the target hex
  ctx.fillStyle = `rgba(2, 6, 10, ${(0.78 + nudgeBoost * 0.08).toFixed(3)})`;
  ctx.beginPath();
  ctx.rect(-60, -60, viewW + 120, viewH + 120);
  // Trace counter-clockwise hex aperture for clean even-odd cutout
  for (let i = HEX_UNIT_VERTS.length - 1; i >= 0; i--) {
    const vx = sx + rx * HEX_UNIT_VERTS[i].x;
    const vy = sy + ry * HEX_UNIT_VERTS[i].y;
    if (i === HEX_UNIT_VERTS.length - 1) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fill('evenodd');

  // 2. Warm golden spotlight halo right around the cutout so eyes snap straight to the target hex
  const halo = ctx.createRadialGradient(sx, sy, cam.scale * 0.72, sx, sy, cam.scale * 2.55);
  halo.addColorStop(0, `rgba(250, 204, 21, ${(0.24 + pulse * 0.14 + nudgeBoost * 0.2).toFixed(3)})`);
  halo.addColorStop(0.55, `rgba(250, 204, 21, ${(0.1 + nudgeBoost * 0.12).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sx, sy, cam.scale * 2.55, 0, Math.PI * 2);
  ctx.fill();

  // 3. Vivid pulsing golden hexagonal lock-on frame around the exact target tile
  const frameScale = 1.04 + pulse * 0.06 + nudgeBoost * 0.12;
  traceHexPath(ctx, sx, sy, cam.scale * frameScale, cam.scale * 0.89 * frameScale);
  ctx.strokeStyle = nudgeBoost > 0.1 ? '#FFFFFF' : '#FDE047';
  ctx.lineWidth = 4.2 + pulse * 1.4 + nudgeBoost * 2.5;
  ctx.stroke();

  traceHexPath(ctx, sx, sy, cam.scale * (frameScale + 0.08), cam.scale * 0.89 * (frameScale + 0.08));
  ctx.strokeStyle = `rgba(250, 204, 21, ${(0.55 + pulse * 0.35).toFixed(3)})`;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // 4. Three expanding concentric golden radar ripples
  for (let k = 0; k < 3; k++) {
    const phase = (time * 1.45 + k / 3) % 1;
    const ringR = cam.scale * (0.98 + phase * 1.35);
    ctx.strokeStyle = `rgba(254, 240, 138, ${((1 - phase) * (0.85 + nudgeBoost * 0.15)).toFixed(3)})`;
    ctx.lineWidth = (3.4 + nudgeBoost * 1.5) * (1 - phase * 0.55);
    ctx.beginPath();
    ctx.ellipse(sx, sy, ringR, ringR * 0.87, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 5. Crisp pulsing tap-point ripple right on the tile center
  const tapPhase = (time * 2.2) % 1;
  ctx.strokeStyle = `rgba(255, 255, 255, ${((1 - tapPhase) * 0.88).toFixed(3)})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(sx, sy, cam.scale * (0.14 + tapPhase * 0.42), 0, Math.PI * 2);
  ctx.stroke();

  // 6. Bold bouncing golden chevron arrow + stenciled "点击这里 / TAP HERE" callout tag right above the hex
  const bob = Math.sin(time * 8.2) * 8 - nudgeBoost * 9;
  const arrowY = sy - cam.scale * 1.18 + bob;
  const arrowScale = 1 + nudgeBoost * 0.18;

  ctx.save();
  ctx.translate(sx, arrowY);
  ctx.scale(arrowScale, arrowScale);

  // Drop shadow behind arrow
  ctx.fillStyle = 'rgba(2, 6, 10, 0.78)';
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.lineTo(-20, -2);
  ctx.lineTo(-8, -2);
  ctx.lineTo(-8, -26);
  ctx.lineTo(8, -26);
  ctx.lineTo(8, -2);
  ctx.lineTo(20, -2);
  ctx.closePath();
  ctx.fill();

  // Vivid golden arrow with bold dieselpunk ink outline
  const arrowGrad = ctx.createLinearGradient(0, -26, 0, 22);
  arrowGrad.addColorStop(0, '#FEF08A');
  arrowGrad.addColorStop(0.55, '#FACC15');
  arrowGrad.addColorStop(1, '#EA580C');
  ctx.fillStyle = arrowGrad;
  ctx.strokeStyle = DIESEL_PALETTE.ink;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.lineTo(-17, -4);
  ctx.lineTo(-6.5, -4);
  ctx.lineTo(-6.5, -24);
  ctx.lineTo(6.5, -24);
  ctx.lineTo(6.5, -4);
  ctx.lineTo(17, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // High-contrast stenciled chamfered callout badge above the arrow
  const fontSize = Math.max(13, Math.round(cam.scale * 0.42));
  ctx.font = `900 ${fontSize}px "Barlow Condensed", "PingFang SC", sans-serif`;
  const textW = ctx.measureText(tapLabel).width;
  const tagW = Math.max(82, textW + 24);
  const tagH = Math.max(26, fontSize + 12);
  const tagY = -28 - tagH;
  const ch = 6;

  ctx.fillStyle = '#090D0F';
  ctx.beginPath();
  ctx.moveTo(-tagW / 2 + ch, tagY + 3);
  ctx.lineTo(tagW / 2 - ch, tagY + 3);
  ctx.lineTo(tagW / 2, tagY + ch + 3);
  ctx.lineTo(tagW / 2, tagY + tagH - ch + 3);
  ctx.lineTo(tagW / 2 - ch, tagY + tagH + 3);
  ctx.lineTo(-tagW / 2 + ch, tagY + tagH + 3);
  ctx.lineTo(-tagW / 2, tagY + tagH - ch + 3);
  ctx.lineTo(-tagW / 2, tagY + ch + 3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = nudgeBoost > 0.15 ? '#FEF08A' : '#FACC15';
  ctx.strokeStyle = DIESEL_PALETTE.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-tagW / 2 + ch, tagY);
  ctx.lineTo(tagW / 2 - ch, tagY);
  ctx.lineTo(tagW / 2, tagY + ch);
  ctx.lineTo(tagW / 2, tagY + tagH - ch);
  ctx.lineTo(tagW / 2 - ch, tagY + tagH);
  ctx.lineTo(-tagW / 2 + ch, tagY + tagH);
  ctx.lineTo(-tagW / 2, tagY + tagH - ch);
  ctx.lineTo(-tagW / 2, tagY + ch);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#120C04';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tapLabel, 0, tagY + tagH * 0.52);

  ctx.restore();
  ctx.restore();
}
