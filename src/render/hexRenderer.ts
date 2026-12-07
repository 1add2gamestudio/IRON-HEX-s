import type { GroundStyleId, HexTile, MapTopology, TileIntent } from '../types/game';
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

/** Deterministic 0..1 tile hash so craters, hatches, chevrons, and grime stay locked to each hex. */
function tileNoise(q: number, r: number, salt: number): number {
  const n = Math.sin(q * 127.1 + r * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function getCliffColors(
  groundStyle: GroundStyleId,
  isPlayer: boolean,
  revealed: boolean
): { litSide: string; darkSide: string } {
  if (groundStyle === 'v2') {
    return isPlayer
      ? { litSide: revealed ? '#4B5B3A' : '#38462C', darkSide: revealed ? '#252E1E' : '#1B2216' }
      : { litSide: revealed ? '#7A3E28' : '#5E2E1D', darkSide: revealed ? '#3E1C12' : '#2C140C' };
  }
  if (groundStyle === 'v3') {
    return isPlayer
      ? { litSide: '#334642', darkSide: '#182422' }
      : { litSide: '#4C332D', darkSide: '#241715' };
  }
  if (groundStyle === 'v4') {
    return isPlayer
      ? { litSide: revealed ? '#5C6F59' : '#455444', darkSide: revealed ? '#2C382B' : '#202920' }
      : { litSide: revealed ? '#8D523E' : '#6A3D2E', darkSide: revealed ? '#47251B' : '#331A13' };
  }
  if (groundStyle === 'v5') {
    return isPlayer
      ? { litSide: revealed ? '#39695B' : '#294E44', darkSide: revealed ? '#1A342E' : '#122420' }
      : { litSide: revealed ? '#8B3926' : '#662A1C', darkSide: revealed ? '#451A10' : '#30120B' };
  }
  if (groundStyle === 'v6') {
    return isPlayer
      ? { litSide: '#26382E', darkSide: '#111A15' }
      : { litSide: '#3E201C', darkSide: '#1C0D0B' };
  }
  // v1: Forged Rivet Armor Deck
  return isPlayer
    ? {
        litSide: revealed ? '#4D784B' : '#365637',
        darkSide: revealed ? '#233D25' : '#1A2D1C',
      }
    : {
        litSide: revealed ? '#9B4223' : '#73301A',
        darkSide: revealed ? '#541E0E' : '#3C150B',
      };
}

/**
 * Renders style-specific dieselpunk ground material inside the already-clipped hex path.
 */
function drawGroundStyleSurface(
  ctx: CanvasRenderingContext2D,
  tile: HexTile,
  rx: number,
  ry: number,
  groundStyle: GroundStyleId
): void {
  const isPlayer = tile.owner === 'player';
  const rev = tile.revealed;
  const n1 = tileNoise(tile.q, tile.r, 1);
  const n2 = tileNoise(tile.q, tile.r, 2);
  const n3 = tileNoise(tile.q, tile.r, 3);

  const texKey: TextureKey = isPlayer ? 'hex_player' : 'hex_enemy';
  const pattern = getScaledPattern(ctx, texKey, rev ? 0.18 : 0.21);

  const drawTexturedBase = (alpha = 1) => {
    if (!pattern) return false;
    const ox = (tile.q * 47 + tile.r * 29) % 120;
    const oy = (tile.r * 53 - tile.q * 19) % 120;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(ox, oy);
    ctx.fillStyle = pattern;
    ctx.fillRect(-rx - ox - 4, -ry - oy - 4, rx * 2 + 8, ry * 2 + 8);
    ctx.restore();
    return true;
  };

  if (groundStyle === 'v1') {
    // V1 · Forged Rivet Armor Deck: clean heavy bolted cast-iron slabs with bold bevel sheen & oil patina
    ctx.fillStyle = isPlayer
      ? rev
        ? '#4F7E4E'
        : '#375939'
      : rev
        ? '#A64626'
        : '#78321C';
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
    drawTexturedBase(0.62);

    const grad = ctx.createLinearGradient(-rx, -ry, rx, ry);
    if (isPlayer) {
      grad.addColorStop(0, rev ? 'rgba(182, 240, 160, 0.30)' : 'rgba(130, 198, 132, 0.22)');
      grad.addColorStop(0.52, 'rgba(32, 70, 38, 0.14)');
      grad.addColorStop(1, rev ? 'rgba(10, 26, 14, 0.40)' : 'rgba(6, 18, 10, 0.56)');
    } else {
      grad.addColorStop(0, rev ? 'rgba(255, 188, 120, 0.28)' : 'rgba(228, 124, 82, 0.20)');
      grad.addColorStop(0.52, 'rgba(140, 42, 18, 0.16)');
      grad.addColorStop(1, rev ? 'rgba(38, 10, 5, 0.42)' : 'rgba(26, 7, 4, 0.58)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    // Subtle hand-inked steel plate seam & weathered oil blotch on select tiles
    if (n1 > 0.48) {
      ctx.strokeStyle = 'rgba(7, 11, 13, 0.38)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      const seamX = (n2 - 0.5) * rx * 0.5;
      ctx.moveTo(seamX, -ry * 0.85);
      ctx.lineTo(seamX, ry * 0.85);
      ctx.stroke();
    }
    if (n3 > 0.62) {
      ctx.fillStyle = 'rgba(12, 10, 8, 0.22)';
      ctx.beginPath();
      ctx.ellipse((n1 - 0.5) * rx * 0.6, (n2 - 0.5) * ry * 0.5, rx * 0.28, ry * 0.2, n3 * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp upper-left metallic bevel highlight + lower-right recessed bevel
    ctx.strokeStyle = isPlayer ? 'rgba(208, 250, 194, 0.42)' : 'rgba(255, 206, 152, 0.38)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rx * 0.86 * HEX_UNIT_VERTS[3].x, ry * 0.86 * HEX_UNIT_VERTS[3].y);
    ctx.lineTo(rx * 0.86 * HEX_UNIT_VERTS[4].x, ry * 0.86 * HEX_UNIT_VERTS[4].y);
    ctx.lineTo(rx * 0.86 * HEX_UNIT_VERTS[5].x, ry * 0.86 * HEX_UNIT_VERTS[5].y);
    ctx.stroke();

    drawHexCornerRivets(ctx, rx * 0.74, ry * 0.74, true);
  } else if (groundStyle === 'v2') {
    // V2 · Trench Earth & Iron Curbs: churned mud/ash earth, shell craters & ribbed duckboards inside thick cast-iron curbs
    ctx.fillStyle = isPlayer
      ? rev
        ? '#596842'
        : '#414C32'
      : rev
        ? '#7D422C'
        : '#5B3021';
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
    drawTexturedBase(0.32);

    // Uneven earthy mud/moss patches
    ctx.fillStyle = isPlayer ? 'rgba(116, 146, 68, 0.34)' : 'rgba(176, 84, 44, 0.32)';
    ctx.beginPath();
    ctx.ellipse((n1 - 0.5) * rx * 0.55, (n2 - 0.5) * ry * 0.5, rx * 0.52, ry * 0.38, n3 * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(20, 18, 15, 0.32)';
    ctx.beginPath();
    ctx.ellipse((0.5 - n2) * rx * 0.5, (n3 - 0.5) * ry * 0.45, rx * 0.36, ry * 0.25, n1 * 3, 0, Math.PI * 2);
    ctx.fill();

    // Deterministic trench props: shell crater OR sunken steel duckboard grate
    if (n1 > 0.7) {
      const cx = (n2 - 0.5) * rx * 0.36;
      const cy = (n3 - 0.5) * ry * 0.3;
      const cr = rx * 0.28;
      ctx.fillStyle = 'rgba(12, 13, 14, 0.62)';
      ctx.strokeStyle = 'rgba(8, 10, 12, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cr, cr * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = isPlayer ? 'rgba(160, 178, 118, 0.35)' : 'rgba(218, 132, 92, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, cr * 0.85, 0.2, Math.PI * 0.9);
      ctx.stroke();
    } else if (n1 < 0.32) {
      // Sunken iron trench duckboard slats
      ctx.save();
      ctx.translate((n2 - 0.5) * rx * 0.22, (n3 - 0.5) * ry * 0.2);
      ctx.rotate((n3 - 0.5) * 0.7);
      const dw = rx * 0.52;
      const dh = ry * 0.34;
      ctx.fillStyle = '#252C2E';
      ctx.strokeStyle = DIESEL_PALETTE.ink;
      ctx.lineWidth = 1.3;
      ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
      ctx.strokeRect(-dw / 2, -dh / 2, dw, dh);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
      ctx.lineWidth = 1.1;
      for (let x = -dw * 0.32; x <= dw * 0.33; x += dw * 0.21) {
        ctx.beginPath();
        ctx.moveTo(x, -dh * 0.42);
        ctx.lineTo(x, dh * 0.42);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Scattered mud pebbles & earth ink stipple
    ctx.fillStyle = 'rgba(10, 12, 12, 0.5)';
    for (let k = 0; k < 4; k++) {
      const px = (tileNoise(tile.q, tile.r, 10 + k) - 0.5) * rx * 1.15;
      const py = (tileNoise(tile.q, tile.r, 20 + k) - 0.5) * ry * 1.05;
      ctx.beginPath();
      ctx.arc(px, py, 1.3 + (k % 2) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Thick riveted iron outer curb framing the mud patch
    traceHexPath(ctx, 0, 0, rx * 0.92, ry * 0.92);
    ctx.strokeStyle = '#2C3538';
    ctx.lineWidth = Math.max(3.6, rx * 0.13);
    ctx.stroke();
    traceHexPath(ctx, 0, 0, rx * 0.82, ry * 0.82);
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawHexCornerRivets(ctx, rx * 0.84, ry * 0.84, false);
  } else if (groundStyle === 'v3') {
    // V3 · Foundry Grate & Slag Seams: dark gunmetal frame with glowing recessed furnace/coolant grate core
    ctx.fillStyle = isPlayer
      ? rev
        ? '#2B403A'
        : '#1E2E2B'
      : rev
        ? '#452822'
        : '#301C18';
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
    drawTexturedBase(0.28);

    // Recessed subterranean chamber inside inner hex
    traceHexPath(ctx, 0, 0, rx * 0.68, ry * 0.68);
    const glowGrad = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx * 0.72);
    if (isPlayer) {
      glowGrad.addColorStop(0, rev ? 'rgba(52, 211, 153, 0.62)' : 'rgba(34, 197, 94, 0.36)');
      glowGrad.addColorStop(0.55, rev ? 'rgba(16, 118, 92, 0.42)' : 'rgba(12, 74, 62, 0.28)');
      glowGrad.addColorStop(1, 'rgba(8, 16, 18, 0.92)');
    } else {
      glowGrad.addColorStop(0, rev ? 'rgba(249, 115, 22, 0.64)' : 'rgba(220, 68, 36, 0.38)');
      glowGrad.addColorStop(0.55, rev ? 'rgba(154, 42, 18, 0.45)' : 'rgba(105, 26, 14, 0.3)');
      glowGrad.addColorStop(1, 'rgba(14, 10, 10, 0.92)');
    }
    ctx.fillStyle = glowGrad;
    ctx.fill();

    // Industrial perforated iron grate bars stretched across the glowing recess
    ctx.save();
    traceHexPath(ctx, 0, 0, rx * 0.66, ry * 0.66);
    ctx.clip();
    ctx.strokeStyle = '#182026';
    ctx.lineWidth = Math.max(2.0, rx * 0.065);
    const step = rx * 0.24;
    ctx.beginPath();
    for (let x = -rx * 0.7; x <= rx * 0.7; x += step) {
      ctx.moveTo(x, -ry * 0.7);
      ctx.lineTo(x, ry * 0.7);
    }
    for (let y = -ry * 0.7; y <= ry * 0.7; y += step * 0.92) {
      ctx.moveTo(-rx * 0.7, y);
      ctx.lineTo(rx * 0.7, y);
    }
    ctx.stroke();
    // Thin specular top edge on horizontal grate bars
    ctx.strokeStyle = 'rgba(180, 198, 210, 0.22)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let y = -ry * 0.7; y <= ry * 0.7; y += step * 0.92) {
      ctx.moveTo(-rx * 0.7, y - 1);
      ctx.lineTo(rx * 0.7, y - 1);
    }
    ctx.stroke();
    ctx.restore();

    // Heavy inner gunmetal bezel around grate cutout
    traceHexPath(ctx, 0, 0, rx * 0.68, ry * 0.68);
    ctx.strokeStyle = DIESEL_PALETTE.ink;
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Faint glowing faction seam along outer walkway
    traceHexPath(ctx, 0, 0, rx * 0.91, ry * 0.91);
    ctx.strokeStyle = isPlayer
      ? rev
        ? 'rgba(74, 222, 128, 0.56)'
        : 'rgba(52, 211, 153, 0.32)'
      : rev
        ? 'rgba(251, 146, 60, 0.58)'
        : 'rgba(239, 68, 68, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    drawHexCornerRivets(ctx, rx * 0.8, ry * 0.8, true);
  } else if (groundStyle === 'v4') {
    // V4 · Bastion Concrete & Steel Trim: clean brutalist bunker concrete hex blocks with stencil chevrons & crisp cracks
    ctx.fillStyle = isPlayer
      ? rev
        ? '#677D5E'
        : '#4E6049'
      : rev
        ? '#A65D43'
        : '#7C4532';
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
    drawTexturedBase(0.24);

    const concreteGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
    concreteGrad.addColorStop(0, 'rgba(255, 248, 232, 0.16)');
    concreteGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.04)');
    concreteGrad.addColorStop(1, 'rgba(10, 14, 16, 0.34)');
    ctx.fillStyle = concreteGrad;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    // Subtle faded military double-chevron stencil on select tactical corridor tiles
    if ((Math.abs(tile.q) <= 1 || n1 > 0.66) && Math.abs(tile.r) >= 2 && Math.abs(tile.r) <= 6) {
      const dir = isPlayer ? -1 : 1;
      ctx.save();
      ctx.strokeStyle = isPlayer ? 'rgba(26, 42, 26, 0.34)' : 'rgba(64, 18, 12, 0.34)';
      ctx.lineWidth = Math.max(2.4, rx * 0.085);
      ctx.lineCap = 'square';
      for (const oy of [-ry * 0.12, ry * 0.16]) {
        ctx.beginPath();
        ctx.moveTo(-rx * 0.24, oy - dir * ry * 0.12);
        ctx.lineTo(0, oy + dir * ry * 0.12);
        ctx.lineTo(rx * 0.24, oy - dir * ry * 0.12);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Crisp hand-inked hairline concrete stress crack on some tiles
    if (n2 > 0.56) {
      ctx.strokeStyle = 'rgba(12, 16, 18, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.55, (n1 - 0.5) * ry * 0.5);
      ctx.lineTo(-rx * 0.12, (n3 - 0.5) * ry * 0.3);
      ctx.lineTo(rx * 0.32, (n2 - 0.5) * ry * 0.55);
      ctx.stroke();
    }

    // Heavy cast-iron hex trim band framing the concrete slab
    traceHexPath(ctx, 0, 0, rx * 0.91, ry * 0.91);
    ctx.strokeStyle = '#263034';
    ctx.lineWidth = Math.max(3.0, rx * 0.1);
    ctx.stroke();
    drawHexCornerRivets(ctx, rx * 0.8, ry * 0.8, false);
  } else if (groundStyle === 'v5') {
    // V5 · Tidal Ironclad Battleship Deck: wet naval steel plating, diagonal sea-spray sheen, brass drain rings & welded hatches
    ctx.fillStyle = isPlayer
      ? rev
        ? '#3E7767'
        : '#2B564C'
      : rev
        ? '#A1412A'
        : '#742E1E';
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
    drawTexturedBase(0.5);

    // Slick wet sea-spray diagonal reflection across hull deck
    const sheen = ctx.createLinearGradient(-rx, -ry * 0.8, rx * 0.8, ry);
    sheen.addColorStop(0, isPlayer ? 'rgba(167, 243, 208, 0.32)' : 'rgba(254, 215, 170, 0.26)');
    sheen.addColorStop(0.38, 'rgba(255, 255, 255, 0.04)');
    sheen.addColorStop(0.62, 'rgba(10, 26, 30, 0.22)');
    sheen.addColorStop(1, 'rgba(5, 16, 20, 0.48)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    // Welded hull deck plank seams
    ctx.strokeStyle = 'rgba(8, 16, 20, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.34, -ry);
    ctx.lineTo(-rx * 0.34, ry);
    ctx.moveTo(rx * 0.34, -ry);
    ctx.lineTo(rx * 0.34, ry);
    ctx.stroke();

    // Deterministic brass naval deck drain ring OR flush bolted hatch
    if (n1 > 0.72) {
      const dx = (n2 - 0.5) * rx * 0.42;
      const dy = (n3 - 0.5) * ry * 0.36;
      ctx.fillStyle = '#0D171C';
      ctx.strokeStyle = '#C9963B';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(dx, dy, rx * 0.14, ry * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (n1 < 0.24) {
      const hw = rx * 0.36;
      const hh = ry * 0.28;
      ctx.fillStyle = 'rgba(15, 26, 30, 0.32)';
      ctx.strokeStyle = 'rgba(10, 14, 16, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-hw / 2, -hh / 2, hw, hh);
      ctx.strokeRect(-hw / 2, -hh / 2, hw, hh);
    }

    // Salt-spray white patina along upper edge
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rx * 0.85 * HEX_UNIT_VERTS[4].x, ry * 0.85 * HEX_UNIT_VERTS[4].y);
    ctx.lineTo(rx * 0.85 * HEX_UNIT_VERTS[5].x, ry * 0.85 * HEX_UNIT_VERTS[5].y);
    ctx.stroke();
    drawHexCornerRivets(ctx, rx * 0.76, ry * 0.76, true);
  } else {
    // V6 · Darkest-Noir Heavy Ink Plate: ultra-dark gunmetal slabs, dramatic comic cross-hatching & razor-sharp double neon-trim borders
    ctx.fillStyle = isPlayer
      ? rev
        ? '#263D31'
        : '#192821'
      : rev
        ? '#451E1B'
        : '#2C1311';
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
    drawTexturedBase(0.22);

    // Stark angled comic shadow wedge in lower-right half
    ctx.fillStyle = 'rgba(4, 7, 10, 0.42)';
    ctx.beginPath();
    ctx.moveTo(-rx * 0.2, ry);
    ctx.lineTo(rx, -ry * 0.35);
    ctx.lineTo(rx, ry);
    ctx.closePath();
    ctx.fill();

    // Heavy hand-drawn black ink cross-hatching strokes
    ctx.strokeStyle = 'rgba(4, 7, 10, 0.56)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let d = -rx * 0.2; d <= rx * 1.1; d += rx * 0.22) {
      ctx.moveTo(d, ry * 0.85);
      ctx.lineTo(d + rx * 0.32, ry * 0.1);
    }
    ctx.stroke();

    // Iconic V6 double concentric painted inner hex trim lines (lime-brass green vs dried-blood rust-red)
    traceHexPath(ctx, 0, 0, rx * 0.84, ry * 0.84);
    ctx.strokeStyle = isPlayer
      ? rev
        ? '#84CC16'
        : '#4D7C3F'
      : rev
        ? '#EF4444'
        : '#993424';
    ctx.lineWidth = rev ? 2.1 : 1.5;
    ctx.stroke();

    traceHexPath(ctx, 0, 0, rx * 0.74, ry * 0.74);
    ctx.strokeStyle = 'rgba(6, 9, 12, 0.82)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

/**
 * Renders the static architectural deck of a single hex tile (cliffs, selected ground style V1–V6,
 * bevel, rivets, frontier gold mine veins, ink border). Baked into an offscreen board layer.
 */
export function drawHexTileBase(
  ctx: CanvasRenderingContext2D,
  tile: HexTile,
  cam: CameraTransform,
  withBounce = false,
  _topology: MapTopology = 'rustwater',
  showIntentHint = false,
  groundStyle: GroundStyleId = 'v4'
): void {
  const { sx, sy } = worldToScreen(tile.x, tile.y, cam);
  const rx = cam.scale * 0.985;
  const ry = cam.scale * 0.865;
  const depth = cam.scale * 0.42;
  const bounce = withBounce && tile.flipAnim < 1 ? Math.sin(tile.flipAnim * Math.PI) * 0.16 : 0;

  ctx.save();
  ctx.translate(sx, sy);
  if (bounce !== 0) ctx.scale(1, 1 + bounce);

  const isPlayer = tile.owner === 'player';
  const { litSide, darkSide } = getCliffColors(groundStyle, isPlayer, tile.revealed);

  const v0 = { x: rx * HEX_UNIT_VERTS[0].x, y: ry * HEX_UNIT_VERTS[0].y };
  const v1 = { x: rx * HEX_UNIT_VERTS[1].x, y: ry * HEX_UNIT_VERTS[1].y };
  const v2 = { x: rx * HEX_UNIT_VERTS[2].x, y: ry * HEX_UNIT_VERTS[2].y };
  const v3 = { x: rx * HEX_UNIT_VERTS[3].x, y: ry * HEX_UNIT_VERTS[3].y };
  drawCliffWall(ctx, v0, v1, depth, darkSide);
  drawCliffWall(ctx, v2, v3, depth, litSide);
  drawCliffWall(ctx, v1, v2, depth, litSide);

  // Armor plate top clipped to hex silhouette
  ctx.save();
  traceHexPath(ctx, 0, 0, rx, ry);
  ctx.clip();

  drawGroundStyleSurface(ctx, tile, rx, ry, groundStyle);

  // Subtle diagonal blueprint hatch on unsealed tiles (skip on V3 grate & V6 noir so their craft stays crisp)
  if (!tile.revealed && groundStyle !== 'v3' && groundStyle !== 'v6') {
    ctx.strokeStyle = isPlayer ? 'rgba(187, 247, 208, 0.08)' : 'rgba(254, 202, 202, 0.07)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let d = -rx * 1.4; d <= rx * 1.4; d += rx * 0.44) {
      ctx.moveTo(d - ry * 0.6, -ry);
      ctx.lineTo(d + ry * 0.6, ry);
    }
    ctx.stroke();
  }

  // FRONTIER GOLD MINE EXTRA HIGH-VISIBILITY FLOOR TREATMENT (strictly frontier-only per showIntentHint!)
  const isFrontierGoldMine = !tile.revealed && showIntentHint && tile.intent === 'mine';
  if (isFrontierGoldMine) {
    // Rich warm molten-gold ambient floor wash so Gold Mine hexes immediately pop off green/red turf
    const goldFloor = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx * 0.96);
    goldFloor.addColorStop(0, 'rgba(254, 240, 138, 0.44)');
    goldFloor.addColorStop(0.55, 'rgba(250, 204, 21, 0.28)');
    goldFloor.addColorStop(1, 'rgba(180, 83, 9, 0.34)');
    ctx.fillStyle = goldFloor;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    // Glowing molten-gold ore veins cracking radially across the hex floor
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = Math.max(1.8, rx * 0.055);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-rx * 0.82, -ry * 0.26);
    ctx.lineTo(-rx * 0.36, -ry * 0.08);
    ctx.lineTo(0, -ry * 0.16);
    ctx.lineTo(rx * 0.44, ry * 0.12);
    ctx.lineTo(rx * 0.84, ry * 0.28);
    ctx.moveTo(-rx * 0.48, ry * 0.64);
    ctx.lineTo(-rx * 0.14, ry * 0.22);
    ctx.lineTo(rx * 0.34, -ry * 0.56);
    ctx.stroke();

    // Warm golden outer vein bloom
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = Math.max(4.0, rx * 0.12);
    ctx.stroke();
  }

  // Raised inner steel bevel rim — intent-coded ONLY on adjacent frontier tiles so unscouted tiles stay strategic unknowns
  traceHexPath(ctx, 0, 0, rx * 0.88, ry * 0.88);
  if (tile.revealed) {
    ctx.strokeStyle =
      groundStyle === 'v6'
        ? isPlayer
          ? 'rgba(132, 204, 22, 0.42)'
          : 'rgba(239, 68, 68, 0.42)'
        : isPlayer
          ? 'rgba(196, 248, 178, 0.46)'
          : 'rgba(255, 192, 120, 0.46)';
    ctx.lineWidth = 1.7;
  } else if (!showIntentHint) {
    ctx.strokeStyle = isPlayer ? 'rgba(134, 239, 172, 0.24)' : 'rgba(252, 165, 165, 0.22)';
    ctx.lineWidth = 1.25;
  } else if (tile.intent === 'mine') {
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 3.0;
  } else if (tile.intent === 'tower') {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 1.7;
  } else if (tile.intent === 'barracks' && tile.cost >= 100) {
    ctx.strokeStyle =
      tile.cost >= 250 ? 'rgba(253, 224, 71, 0.78)' : 'rgba(110, 231, 183, 0.58)';
    ctx.lineWidth = tile.cost >= 250 ? 1.8 : 1.5;
  } else if (tile.intent === 'mystery') {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
    ctx.lineWidth = 1.2;
  } else {
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.38)';
    ctx.lineWidth = 1.3;
  }
  ctx.stroke();

  ctx.restore();

  // Bold hand-inked outer hex silhouette
  traceHexPath(ctx, 0, 0, rx, ry);
  ctx.strokeStyle = DIESEL_PALETTE.ink;
  ctx.lineWidth = groundStyle === 'v6' ? 2.8 : 2.4;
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
 * - Pulsing brass target border (only for currently flippable tiles OR frontier Gold Mines)
 */
export function drawHexTileDynamic(
  ctx: CanvasRenderingContext2D,
  tile: HexTile,
  cam: CameraTransform,
  time: number,
  canFlip: boolean,
  isTutorialTarget: boolean,
  isFrontierGoldMine = false
): void {
  const needsShockwave = tile.paintAnim < 1;
  const needsPulseBorder = !tile.revealed && (canFlip || isFrontierGoldMine);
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
    const pulse = 0.5 + 0.5 * Math.sin(time * (isFrontierGoldMine ? 6.2 : 5.2) + tile.q);
    if (isFrontierGoldMine) {
      // Unmistakable warm golden ore shimmer on frontier Gold Mine tiles (even while saving gold!)
      traceHexPath(ctx, sx, sy, rx * 0.93, ry * 0.93);
      ctx.strokeStyle = canFlip
        ? `rgba(254, 240, 138, ${0.78 + pulse * 0.22})`
        : `rgba(250, 204, 21, ${0.46 + pulse * 0.38})`;
      ctx.lineWidth = isTutorialTarget ? 4.0 : canFlip ? 3.2 : 2.4;
      ctx.stroke();

      // Twinkling gold ore star glints on top-left & bottom-right corners
      const glintAlpha = 0.35 + pulse * 0.65;
      ctx.fillStyle = `rgba(254, 249, 195, ${glintAlpha.toFixed(3)})`;
      const gSize = cam.scale * (0.08 + pulse * 0.06);
      for (const [gx, gy] of [
        [sx - rx * 0.44, sy - ry * 0.34],
        [sx + rx * 0.46, sy + ry * 0.24],
      ]) {
        ctx.beginPath();
        ctx.moveTo(gx, gy - gSize);
        ctx.lineTo(gx + gSize * 0.36, gy - gSize * 0.36);
        ctx.lineTo(gx + gSize, gy);
        ctx.lineTo(gx + gSize * 0.36, gy + gSize * 0.36);
        ctx.lineTo(gx, gy + gSize);
        ctx.lineTo(gx - gSize * 0.36, gy + gSize * 0.36);
        ctx.lineTo(gx - gSize, gy);
        ctx.lineTo(gx - gSize * 0.36, gy - gSize * 0.36);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      traceHexPath(ctx, sx, sy, rx * 0.92, ry * 0.92);
      ctx.strokeStyle = isTutorialTarget
        ? `rgba(254, 240, 138, ${0.75 + pulse * 0.25})`
        : `rgba(250, 208, 44, ${0.42 + pulse * 0.5})`;
      ctx.lineWidth = isTutorialTarget ? 3.5 : 2.3;
      ctx.stroke();
    }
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

function drawHexCornerRivets(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  withHighlight = false
): void {
  for (let i = 0; i < 6; i++) {
    const vx = rx * HEX_UNIT_VERTS[i].x;
    const vy = ry * HEX_UNIT_VERTS[i].y;
    ctx.fillStyle = '#090D10';
    ctx.beginPath();
    ctx.arc(vx, vy, 1.8, 0, Math.PI * 2);
    ctx.fill();
    if (withHighlight) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.36)';
      ctx.beginPath();
      ctx.arc(vx - 0.45, vy - 0.45, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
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

    ctx.font = `900 ${Math.round(scale * 0.5)}px "DIN Condensed", "Arial Narrow", "Roboto Condensed", sans-serif`;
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
  const plateW = scale * (isMine ? 1.24 : 1.06);
  const plateH = scale * (isMine ? 1.08 : 0.94);

  if (isMine) {
    // Rich warm burnished-gold halo & plate so Gold Mines jump out unmistakably
    ctx.fillStyle = canFlip ? 'rgba(250, 204, 21, 0.34)' : 'rgba(245, 158, 11, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 0, plateW * 0.66, plateH * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = canFlip
      ? 'rgba(72, 42, 4, 0.96)'
      : isEnemyTile
        ? 'rgba(54, 26, 8, 0.82)'
        : 'rgba(58, 34, 4, 0.94)';
    ctx.strokeStyle = canFlip ? '#FEF08A' : isFrontierPlayer ? '#FDE047' : '#F59E0B';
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

  ctx.lineWidth = isMine ? (canFlip ? 2.8 : 2.3) : canFlip ? 2.1 : isFrontierPlayer ? 1.6 : 1.2;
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

  const iconFg = isMine ? '#FEF9C3' : isTower ? '#E0F2FE' : canFlip ? '#FFF7CC' : '#E2E8F0';
  const iconAccent = isMine
    ? '#FACC15'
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
    -scale * (isMine ? 0.17 : 0.16),
    scale * (isMine ? 0.36 : 0.27),
    iconFg,
    iconAccent
  );

  // Price stamp right underneath emblem
  const label = isMine ? `${tile.cost}g` : String(tile.cost);
  ctx.font = `900 ${Math.round(scale * (isMine ? 0.39 : 0.36))}px "DIN Condensed", "Arial Narrow", "Roboto Condensed", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = DIESEL_PALETTE.ink;
  ctx.strokeText(label, 0, scale * (isMine ? 0.28 : 0.25));
  ctx.fillStyle = isMine
    ? '#FEF08A'
    : canFlip
      ? '#FDE047'
      : isTower
        ? '#BAE6FD'
        : isEnemyTile
          ? '#FCA5A5'
          : '#CBD5E1';
  ctx.fillText(label, 0, scale * (isMine ? 0.28 : 0.25));

  // Tier pips for high-tier 100g / 250g Barracks & Gold Mines so elite tiers read instantly
  if ((tile.intent === 'barracks' || tile.intent === 'mine') && tile.cost >= 100) {
    const pips = tile.cost >= 250 ? 3 : 2;
    ctx.fillStyle = canFlip || isMine ? '#FDE047' : '#CBD5E1';
    for (let i = 0; i < pips; i++) {
      const px = (i - (pips - 1) / 2) * (scale * 0.18);
      ctx.beginPath();
      ctx.arc(px, -scale * (isMine ? 0.51 : 0.46), Math.max(1.9, scale * 0.064), 0, Math.PI * 2);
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

  // 1. Balanced spotlight scrim (44% resting -> 58% on nudge) so the battlefield stays readable while strictly locked
  ctx.fillStyle = `rgba(4, 10, 14, ${(0.44 + nudgeBoost * 0.14).toFixed(3)})`;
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
  ctx.font = `900 ${fontSize}px "DIN Condensed", "Arial Narrow", "Roboto Condensed", "PingFang SC", sans-serif`;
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
