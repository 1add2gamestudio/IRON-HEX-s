import type { HexTile, MapTopology } from '../types/game';
import { traceHexPath, worldToScreen, type CameraTransform } from './hexRenderer';
import { spriteAtlas } from './spriteAtlas';

/**
 * Bakes zone-distinct sea / strait / volcanic-caldera / arctic-drydock backdrop ONCE
 * into an offscreen canvas (rebuilt only on resize or texture load) for locked 60 FPS.
 */
export function bakeSeaBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  topology: MapTopology = 'rustwater'
): boolean {
  const seaImg = spriteAtlas.getTexture('sea_storm');
  const hasTexture = Boolean(seaImg && seaImg.complete && seaImg.naturalWidth > 0);

  if (hasTexture && seaImg) {
    const imgAspect = seaImg.naturalWidth / seaImg.naturalHeight;
    const viewAspect = width / Math.max(1, height);

    let dw = width;
    let dh = height;
    if (viewAspect > imgAspect) {
      dh = width / imgAspect;
    } else {
      dw = height * imgAspect;
    }
    const dx = (width - dw) / 2;
    const dy = (height - dh) / 2;

    ctx.drawImage(seaImg, dx, dy, dw, dh);
  }

  // Distinct per-zone atmospheric color grading & environmental storytelling
  if (topology === 'slag_atoll') {
    // Zone 3: Volcanic Obsidian Caldera & Molten Magma Sea
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      width * 0.06,
      width * 0.5,
      height * 0.5,
      height * 0.72
    );
    grad.addColorStop(0, hasTexture ? 'rgba(180, 48, 12, 0.78)' : '#7C1D0C');
    grad.addColorStop(0.32, hasTexture ? 'rgba(64, 18, 10, 0.84)' : '#351009');
    grad.addColorStop(0.7, hasTexture ? 'rgba(22, 10, 11, 0.9)' : '#16090A');
    grad.addColorStop(1, hasTexture ? 'rgba(10, 5, 6, 0.94)' : '#0A0506');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Glowing magma fissure veins radiating across the caldera floor
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 112, 28, 0.24)';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.moveTo(width * 0.5 + Math.cos(a) * 18, height * 0.5 + Math.sin(a) * 18);
      ctx.quadraticCurveTo(
        width * 0.5 + Math.cos(a + 0.22) * width * 0.32,
        height * 0.5 + Math.sin(a + 0.22) * height * 0.26,
        width * 0.5 + Math.cos(a - 0.1) * width * 0.72,
        height * 0.5 + Math.sin(a - 0.1) * height * 0.58
      );
      ctx.stroke();
    }
    ctx.restore();
  } else if (topology === 'twin_gantry') {
    // Zone 2: Abyssal Deep-Blue Naval Strait
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, hasTexture ? 'rgba(7, 25, 48, 0.62)' : '#071B34');
    grad.addColorStop(0.5, hasTexture ? 'rgba(12, 54, 86, 0.44)' : '#0E3A5C');
    grad.addColorStop(1, hasTexture ? 'rgba(5, 18, 36, 0.68)' : '#051326');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle vertical strait current ribbons down the center channel
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.12)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      const x = width * 0.5 + i * 26;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x - 14, height * 0.33, x + 14, height * 0.66, x, height);
      ctx.stroke();
    }
    ctx.restore();
  } else if (topology === 'dreadnought_citadel') {
    // Zone 4: Storm-Forged Arctic Battleship Drydock & Searchlights
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      width * 0.08,
      width * 0.5,
      height * 0.5,
      height * 0.75
    );
    grad.addColorStop(0, hasTexture ? 'rgba(28, 36, 58, 0.62)' : '#1C263D');
    grad.addColorStop(0.55, hasTexture ? 'rgba(15, 22, 36, 0.76)' : '#101828');
    grad.addColorStop(1, hasTexture ? 'rgba(6, 9, 16, 0.88)' : '#060910');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle battleship drydock tactical grid & twin angled searchlight cones
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    const step = 36;
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const beamL = ctx.createLinearGradient(0, height * 0.1, width * 0.65, height * 0.75);
    beamL.addColorStop(0, 'rgba(186, 230, 253, 0.14)');
    beamL.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = beamL;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.08);
    ctx.lineTo(width * 0.75, height * 0.58);
    ctx.lineTo(width * 0.42, height * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    // Zone 1: Rustwater Crossing (Stormy Petrol-Teal Sea + Submerged Iron Gears)
    if (hasTexture) {
      const shade = ctx.createLinearGradient(0, 0, 0, height);
      shade.addColorStop(0, 'rgba(6, 15, 20, 0.44)');
      shade.addColorStop(0.5, 'rgba(7, 22, 28, 0.24)');
      shade.addColorStop(1, 'rgba(5, 13, 18, 0.5)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, width, height);
    } else {
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        width * 0.08,
        width * 0.5,
        height * 0.52,
        height * 0.72
      );
      grad.addColorStop(0, '#1B4B58');
      grad.addColorStop(0.55, '#11333E');
      grad.addColorStop(1, '#07171E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    drawSubmergedGear(ctx, width * 0.14, height * 0.84, 52, 10, 0.35);
    drawSubmergedGear(ctx, width * 0.85, height * 0.82, 46, 8, -0.45);
    drawSubmergedGear(ctx, width * 0.12, height * 0.19, 36, 8, 0.2);
    drawSubmergedGear(ctx, width * 0.88, height * 0.22, 32, 8, -0.3);
  }

  // Pre-baked outer vignette
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    width * 0.36,
    width * 0.5,
    height * 0.5,
    height * 0.68
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4, 9, 13, 0.48)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  return hasTexture;
}

function drawSubmergedGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  teeth: number,
  rot: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = 'rgba(5, 16, 22, 0.42)';
  ctx.strokeStyle = 'rgba(124, 184, 192, 0.16)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.76;
    const a = (i * Math.PI) / teeth;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Baked into the offscreen world board canvas alongside the static hex decks.
 * Zone-themed shoreline: sea-foam (rustwater), naval surf (twin_gantry),
 * glowing molten lava crust (slag_atoll), icy steel drydock wake (dreadnought_citadel).
 */
export function drawStaticIslandCoastline(
  ctx: CanvasRenderingContext2D,
  tiles: Iterable<HexTile>,
  cam: CameraTransform,
  topology: MapTopology = 'rustwater'
): void {
  const rx = cam.scale * 0.99;
  const ry = cam.scale * 0.86;
  const depth = cam.scale * 0.44;

  const outerRim =
    topology === 'slag_atoll'
      ? 'rgba(255, 102, 24, 0.28)'
      : topology === 'dreadnought_citadel'
        ? 'rgba(148, 197, 255, 0.18)'
        : topology === 'twin_gantry'
          ? 'rgba(125, 211, 252, 0.22)'
          : 'rgba(170, 232, 236, 0.17)';

  const innerRim =
    topology === 'slag_atoll'
      ? 'rgba(254, 196, 64, 0.36)'
      : topology === 'dreadnought_citadel'
        ? 'rgba(203, 213, 225, 0.24)'
        : 'rgba(224, 248, 250, 0.25)';

  ctx.save();
  ctx.fillStyle = outerRim;
  for (const tile of tiles) {
    const { sx, sy } = worldToScreen(tile.x, tile.y, cam);
    traceHexPath(ctx, sx, sy + depth + 6, rx * 1.24, ry * 1.22);
    ctx.fill();
  }

  ctx.fillStyle = innerRim;
  for (const tile of tiles) {
    const { sx, sy } = worldToScreen(tile.x, tile.y, cam);
    traceHexPath(ctx, sx, sy + depth + 4, rx * 1.13, ry * 1.12);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(3, 9, 13, 0.86)';
  for (const tile of tiles) {
    const { sx, sy } = worldToScreen(tile.x, tile.y, cam);
    traceHexPath(ctx, sx, sy + depth + 5, rx * 1.05, ry * 1.05);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Ultra-lightweight per-frame animated wave glints / magma ripples.
 */
export function drawLightSeaGlints(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  topology: MapTopology = 'rustwater'
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle =
    topology === 'slag_atoll'
      ? 'rgba(255, 148, 56, 0.22)'
      : topology === 'dreadnought_citadel'
        ? 'rgba(148, 197, 255, 0.15)'
        : 'rgba(186, 236, 236, 0.16)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const baseY = ((i + 0.5) / 6) * height;
    const shift = Math.sin(time * 1.05 + i * 2.1) * 18;
    const x = ((i * 137 + 41) % Math.max(80, width - 40)) + 20 + shift;
    const len = 18 + (i % 3) * 8;
    ctx.moveTo(x - len, baseY);
    ctx.quadraticCurveTo(x, baseY - 4, x + len, baseY);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawBattleAtmosphereOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  topology: MapTopology = 'rustwater'
): void {
  ctx.save();
  const count = topology === 'slag_atoll' ? 14 : 10;
  for (let i = 0; i < count; i++) {
    const seed = i * 53.7;
    const progress = (time * (0.055 + (i % 4) * 0.016) + seed) % 1;
    const ex = ((seed * 29) % width) + Math.sin(time * 1.3 + i) * 12;
    const ey = height * (1 - progress);
    const alpha = Math.sin(progress * Math.PI) * (topology === 'slag_atoll' ? 0.68 : 0.5);
    if (topology === 'dreadnought_citadel') {
      ctx.fillStyle =
        i % 3 === 0 ? `rgba(125, 211, 252, ${alpha})` : `rgba(250, 204, 21, ${alpha * 0.85})`;
    } else if (topology === 'twin_gantry') {
      ctx.fillStyle =
        i % 2 === 0 ? `rgba(186, 230, 253, ${alpha * 0.75})` : `rgba(255, 214, 72, ${alpha * 0.7})`;
    } else {
      ctx.fillStyle =
        i % 3 === 0 ? `rgba(255, 214, 72, ${alpha})` : `rgba(255, 118, 42, ${alpha})`;
    }
    ctx.beginPath();
    ctx.arc(ex, ey, i % 4 === 0 ? 2.2 : 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
