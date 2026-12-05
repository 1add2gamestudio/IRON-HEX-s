export function stripOuterWhiteCorners(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const frame = ctx.getImageData(0, 0, w, h);
  const d = frame.data;
  const visited = new Uint8Array(w * h);
  const queue: number[] = [];

  const tryPush = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    const p = idx * 4;
    if (d[p] > 215 && d[p + 1] > 215 && d[p + 2] > 215) {
      visited[idx] = 1;
      queue.push(idx);
    }
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    d[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = Math.floor(idx / w);
    tryPush(x + 1, y);
    tryPush(x - 1, y);
    tryPush(x, y + 1);
    tryPush(x, y - 1);
  }

  ctx.putImageData(frame, 0, 0);
}

export function stripMagentaPixels(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const magentaExcess = Math.min(r, b) - g;

    if (magentaExcess > 70 && r > 118 && b > 118) {
      data[i + 3] = 0;
    } else if (magentaExcess > 24 && r > 86 && b > 86) {
      const fade = Math.max(0, 1 - (magentaExcess - 24) / 46);
      data[i + 3] = Math.round(data[i + 3] * fade);
      const neutral = Math.min(r, b, g + 14);
      data[i] = Math.min(r, neutral + 12);
      data[i + 2] = Math.min(b, neutral + 12);
    }
  }
}

export function cropAlphaBounds(raw: HTMLCanvasElement, pad = 3): HTMLCanvasElement {
  const ctx = raw.getContext('2d');
  if (!ctx) return raw;
  const w = raw.width;
  const h = raw.height;
  const data = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 26) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return raw;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(w - sx, maxX - minX + pad * 2);
  const sh = Math.min(h - sy, maxY - minY + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = sw;
  cropped.height = sh;
  cropped.getContext('2d')?.drawImage(raw, sx, sy, sw, sh, 0, 0, sw, sh);
  return cropped;
}

export function chromaKeyAndCrop(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  targetSize: number
): HTMLCanvasElement {
  const aspect = sw / Math.max(1, sh);
  const w = aspect >= 1 ? targetSize : Math.max(1, Math.round(targetSize * aspect));
  const h = aspect >= 1 ? Math.max(1, Math.round(targetSize / aspect)) : targetSize;

  const raw = document.createElement('canvas');
  raw.width = w;
  raw.height = h;
  const rctx = raw.getContext('2d');
  if (!rctx) return raw;

  rctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  const frame = rctx.getImageData(0, 0, w, h);
  stripMagentaPixels(frame.data);
  rctx.putImageData(frame, 0, 0);
  return cropAlphaBounds(raw, 4);
}

export function chromaKeyRect(img: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  const raw = document.createElement('canvas');
  raw.width = w;
  raw.height = h;
  const rctx = raw.getContext('2d');
  if (!rctx) return raw;

  rctx.drawImage(img, 0, 0, w, h);
  const frame = rctx.getImageData(0, 0, w, h);
  stripMagentaPixels(frame.data);
  rctx.putImageData(frame, 0, 0);
  return cropAlphaBounds(raw, 2);
}

export function slicePortraitQuadCanvas(
  img: HTMLImageElement,
  col: 0 | 1,
  row: 0 | 1,
  outSize = 180
): HTMLCanvasElement {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const halfW = iw * 0.5;
  const halfH = ih * 0.5;
  // Slight 1.4% inset cleanly trims the thin center divider seam between quadrants
  const insetX = iw * 0.014;
  const insetY = ih * 0.014;

  const sx = col === 0 ? insetX * 0.3 : halfW + insetX;
  const sy = row === 0 ? insetY * 0.3 : halfH + insetY;
  const sw = halfW - insetX * 1.3;
  const sh = halfH - insetY * 1.3;

  const canvas = document.createElement('canvas');
  canvas.width = outSize;
  canvas.height = outSize;
  const ctx = canvas.getContext('2d');
  ctx?.drawImage(img, sx, sy, sw, sh, 0, 0, outSize, outSize);
  return canvas;
}

export function tintEnemySprite(source: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = source.width;
  out.height = source.height;
  const ctx = out.getContext('2d');
  if (!ctx) return source;

  ctx.drawImage(source, 0, 0);
  const frame = ctx.getImageData(0, 0, out.width, out.height);
  const d = frame.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 20) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    if (g > b + 4 && r < 228) {
      d[i] = Math.min(255, Math.round(r * 1.28 + g * 0.26));
      d[i + 1] = Math.round(g * 0.62);
      d[i + 2] = Math.round(b * 0.58);
    }
  }
  ctx.putImageData(frame, 0, 0);
  return out;
}

/**
 * Extracts a crisp transparent cutout from an illustration on a flat #FFFFFF background:
 * 1) Edge-seeded BFS flood-fill strips all outer white background pixels.
 * 2) Removes enclosed pure-white background pockets (>= 18px) between arms/legs/chains while keeping small specular glints.
 * 3) Softly de-halos 1px anti-aliased white fringes touching transparency so characters pop cleanly over dark neon ribbons.
 */
export function extractWhiteBgCutout(img: HTMLImageElement, targetSize = 512): HTMLCanvasElement {
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const w = aspect >= 1 ? targetSize : Math.max(1, Math.round(targetSize * aspect));
  const h = aspect >= 1 ? Math.max(1, Math.round(targetSize / aspect)) : targetSize;

  const raw = document.createElement('canvas');
  raw.width = w;
  raw.height = h;
  const ctx = raw.getContext('2d');
  if (!ctx) return raw;

  ctx.drawImage(img, 0, 0, w, h);
  const frame = ctx.getImageData(0, 0, w, h);
  const d = frame.data;
  const total = w * h;
  const removed = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isOuterWhite = (idx: number): boolean => {
    const p = idx * 4;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return minC > 226 && maxC - minC < 26;
  };

  const enqueueOuter = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (removed[idx]) return;
    if (isOuterWhite(idx)) {
      removed[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueueOuter(x, 0);
    enqueueOuter(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueueOuter(0, y);
    enqueueOuter(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    d[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    enqueueOuter(x + 1, y);
    enqueueOuter(x - 1, y);
    enqueueOuter(x, y + 1);
    enqueueOuter(x, y - 1);
  }

  // Pass 2: strip enclosed pure-white background gaps (between limbs/chains/pistons)
  const pocketVisited = new Uint8Array(total);
  const isPureWhitePocket = (idx: number): boolean => {
    if (removed[idx]) return false;
    const p = idx * 4;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return minC > 243 && maxC - minC < 12;
  };

  for (let i = 0; i < total; i++) {
    if (pocketVisited[i] || !isPureWhitePocket(i)) continue;
    const comp: number[] = [i];
    pocketVisited[i] = 1;
    let cHead = 0;
    while (cHead < comp.length) {
      const cur = comp[cHead++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const neighbors = [
        cx + 1 < w ? cur + 1 : -1,
        cx - 1 >= 0 ? cur - 1 : -1,
        cy + 1 < h ? cur + w : -1,
        cy - 1 >= 0 ? cur - w : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && !pocketVisited[n] && isPureWhitePocket(n)) {
          pocketVisited[n] = 1;
          comp.push(n);
        }
      }
    }
    if (comp.length >= 18) {
      for (const idx of comp) {
        removed[idx] = 1;
        d[idx * 4 + 3] = 0;
      }
    }
  }

  // Pass 3: 1px white-fringe anti-alias cleanup along transparent boundaries
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (removed[idx]) continue;
      if (
        removed[idx - 1] ||
        removed[idx + 1] ||
        removed[idx - w] ||
        removed[idx + w]
      ) {
        const p = idx * 4;
        const r = d[p];
        const g = d[p + 1];
        const b = d[p + 2];
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        const sat = maxC - minC;
        if (minC > 180 && sat < 34) {
          const t = Math.max(0, Math.min(1, (242 - minC) / 62));
          d[p + 3] = Math.round(d[p + 3] * t);
          d[p] = Math.round(r * 0.72);
          d[p + 1] = Math.round(g * 0.72);
          d[p + 2] = Math.round(b * 0.72);
        }
      }
    }
  }

  ctx.putImageData(frame, 0, 0);
  return cropAlphaBounds(raw, 4);
}

