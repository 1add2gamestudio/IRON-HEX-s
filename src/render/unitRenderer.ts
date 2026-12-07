import type { FloatingText, Particle, Projectile, UnitEntity } from '../types/game';
import { worldToScreen, type CameraTransform } from './hexRenderer';
import { DIESEL_PALETTE } from './palette';
import { drawArticulatedUnit } from './unitSkeletons';

export function drawUnit(
  ctx: CanvasRenderingContext2D,
  u: UnitEntity,
  cam: CameraTransform,
  time = 0
): void {
  const { sx, sy } = worldToScreen(u.x, u.y, cam);
  drawArticulatedUnit(ctx, u, sx, sy, cam.scale, time);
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
        ctx.font = `900 ${fontSize}px "DIN Condensed", "Arial Narrow", "Roboto Condensed", sans-serif`;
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
