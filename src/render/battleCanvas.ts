import type { BattleEngine } from '../core/battleEngine';
import { findNearestTileKey } from '../core/hexMath';
import { hapticsEngine } from '../platform/haptics';
import type { GroundStyleId, HexTile } from '../types/game';
import {
  bakeSeaBackdrop,
  drawBattleAtmosphereOverlay,
  drawLightSeaGlints,
  drawStaticIslandCoastline,
} from './atmosphereRenderer';
import { drawBuilding, drawTurretRangeRing } from './buildingRenderer';
import {
  drawBakedUnrevealedEmblem,
  drawHexTileBase,
  drawHexTileDynamic,
  drawTutorialPointer,
  screenToWorld,
  type CameraTransform,
} from './hexRenderer';
import { spriteAtlas } from './spriteAtlas';
import { drawParticlesAndFloats, drawProjectile, drawUnit } from './unitRenderer';

function getGoldBracket(gold: number): number {
  if (gold >= 250) return 4;
  if (gold >= 100) return 3;
  if (gold >= 50) return 2;
  if (gold >= 25) return 1;
  return 0;
}

const MAX_BOARD_TEX_DIM = 2560;
const BAKE_PAD_WORLD = 2.1;

export class BattleCanvasController {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly engine: BattleEngine;
  private readonly sortedTiles: HexTile[];

  private backdropCanvas: HTMLCanvasElement;
  private backdropCtx: CanvasRenderingContext2D;
  private backdropHasTexture = false;

  // World-space offscreen board layer (coastline + all 98–118 hexes + unrevealed emblems)
  // Blitted at 60fps with ZERO rebake while panning or zooming!
  private boardCanvas: HTMLCanvasElement;
  private boardCtx: CanvasRenderingContext2D;
  private boardOriginWx = 0;
  private boardOriginWy = 0;
  private boardWorldW = 16;
  private boardWorldH = 26;
  private worldMinX = -8;
  private worldMaxX = 8;
  private worldMinY = -12;
  private worldMaxY = 12;

  private sceneDirty = true;
  private boardTextureReady = false;
  private lastTileStateHash = -1;
  private lastFlippableSig = '';
  private lastGoldBracket = -1;
  private lastBoardVersion = -1;
  private lastTutKey: string | null = '__init__';
  private flippableSet = new Set<string>();
  private flippableTiles: HexTile[] = [];
  private frontierMineTiles: HexTile[] = [];
  private groundStyle: GroundStyleId = 'v4';

  private boardBakeScale = 64;

  private viewW = 360;
  private viewH = 640;
  private dpr = 1;
  private dprCap = 2.5;
  private slowFrameStreak = 0;

  // Interactive camera (world-space focus + zoom + smooth inertia panning)
  private camFocusX = 0;
  private camFocusY = 4.2;
  private camScale = 34;
  private minScale = 14;
  private maxScale = 44;
  private tacticalScale = 34;
  private overviewMode = false;
  private velX = 0;
  private velY = 0;
  private cam: CameraTransform = { centerX: 200, centerY: 360, scale: 34 };

  // Pointer drag & tap disambiguation
  private activePointers = new Map<number, { x: number; y: number }>();
  private dragPointerId: number | null = null;
  private downX = 0;
  private downY = 0;
  private lastDragX = 0;
  private lastDragY = 0;
  private dragged = false;
  private pinchStartDist = 0;
  private pinchStartScale = 34;
  private tutorialPanOverrideKey: string | null = null;

  // Turret range inspection on tap
  private inspectedTurretKey: string | null = null;
  private inspectedTurretUntil = 0;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private paused = false;
  private outcomeSettled = false;
  private onSnapshot: () => void;
  private onOverviewChange?: (overview: boolean) => void;
  private onTutorialNudge?: () => void;
  private tapHereLabel: string;
  private tutorialNudgeUntil = 0;
  private snapshotAccum = 0;

  constructor(
    canvas: HTMLCanvasElement,
    engine: BattleEngine,
    onSnapshot: () => void,
    onOverviewChange?: (overview: boolean) => void,
    tapHereLabel = 'TAP HERE',
    onTutorialNudge?: () => void,
    groundStyle: GroundStyleId = 'v4'
  ) {
    spriteAtlas.init();
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas 2D unavailable');
    this.ctx = context;
    this.engine = engine;
    this.onSnapshot = onSnapshot;
    this.onOverviewChange = onOverviewChange;
    this.tapHereLabel = tapHereLabel;
    this.onTutorialNudge = onTutorialNudge;
    this.groundStyle = groundStyle;

    // Hex tile positions are immutable — sort once for painter's order!
    this.sortedTiles = [...this.engine.tiles.values()].sort((a, b) => a.y - b.y);
    this.computeWorldBounds();

    this.backdropCanvas = document.createElement('canvas');
    this.backdropCtx = this.backdropCanvas.getContext('2d', { alpha: false })!;
    this.boardCanvas = document.createElement('canvas');
    this.boardCtx = this.boardCanvas.getContext('2d')!;
    this.initBoardCanvas();

    this.resize();
    this.focusPlayerFrontline();

    this.canvas.style.touchAction = 'none';
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerCancel);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    window.addEventListener('resize', this.resize);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public isOverviewMode(): boolean {
    return this.overviewMode;
  }

  private setOverviewModeState(next: boolean): void {
    if (this.overviewMode !== next) {
      this.overviewMode = next;
      this.onOverviewChange?.(next);
    }
  }

  public setTapHereLabel(label: string): void {
    this.tapHereLabel = label;
  }

  public setGroundStyle(style: GroundStyleId): void {
    if (this.groundStyle !== style) {
      this.groundStyle = style;
      this.sceneDirty = true;
    }
  }

  public toggleOverviewMode(): boolean {
    if (this.engine.isTutorialLocked()) {
      this.triggerTutorialNudge();
      return false;
    }
    const next = !this.overviewMode;
    this.setOverviewModeState(next);
    this.velX = 0;
    this.velY = 0;
    if (next) {
      this.camScale = this.minScale;
      this.camFocusX = (this.worldMinX + this.worldMaxX) * 0.5;
      this.camFocusY = (this.worldMinY + this.worldMaxY) * 0.5;
      this.updateCameraTransform();
    } else {
      this.focusPlayerFrontline();
    }
    return this.overviewMode;
  }

  private triggerTutorialNudge(): void {
    this.tutorialNudgeUntil = performance.now() / 1000 + 0.55;
    hapticsEngine.trigger('light');
    this.onTutorialNudge?.();
  }

  public focusPlayerFrontline(): void {
    const pKeep = this.engine.tiles.get(this.engine.playerKeepKey);
    this.setOverviewModeState(false);
    this.camScale = this.tacticalScale;
    this.camFocusX = pKeep ? pKeep.x : 0;
    this.camFocusY = pKeep ? pKeep.y - 4.2 : 4.2;
    this.velX = 0;
    this.velY = 0;
    this.clampCamera();
    this.updateCameraTransform();
  }

  private computeWorldBounds(): void {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < this.sortedTiles.length; i++) {
      const tile = this.sortedTiles[i];
      if (tile.x < minX) minX = tile.x;
      if (tile.x > maxX) maxX = tile.x;
      if (tile.y < minY) minY = tile.y;
      if (tile.y > maxY) maxY = tile.y;
    }
    this.worldMinX = minX;
    this.worldMaxX = maxX;
    this.worldMinY = minY;
    this.worldMaxY = maxY;

    this.boardOriginWx = minX - BAKE_PAD_WORLD;
    this.boardOriginWy = minY - BAKE_PAD_WORLD;
    this.boardWorldW = maxX - minX + BAKE_PAD_WORLD * 2;
    this.boardWorldH = maxY - minY + BAKE_PAD_WORLD * 2.4;
  }

  private initBoardCanvas(): void {
    const deviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const targetScale = Math.round(44 * Math.min(2.2, Math.max(1.4, deviceDpr)));
    const maxScaleW = Math.floor(MAX_BOARD_TEX_DIM / Math.max(1, this.boardWorldW));
    const maxScaleH = Math.floor(MAX_BOARD_TEX_DIM / Math.max(1, this.boardWorldH * 0.87));
    this.boardBakeScale = Math.max(48, Math.min(targetScale, maxScaleW, maxScaleH));

    this.boardCanvas.width = Math.ceil(this.boardWorldW * this.boardBakeScale);
    this.boardCanvas.height = Math.ceil(this.boardWorldH * this.boardBakeScale * 0.87);
    this.boardCtx.imageSmoothingEnabled = true;
    this.boardCtx.imageSmoothingQuality = 'high';
  }

  private computeFitScale(w: number, h: number): number {
    const worldW = Math.max(8, this.worldMaxX - this.worldMinX + 2.4);
    const worldH = Math.max(12, (this.worldMaxY - this.worldMinY) * 0.87 + 3.0);
    const topSafe = Math.min(96, h * 0.13);
    const bottomSafe = Math.min(148, h * 0.2);
    const usableW = w * 0.94;
    const usableH = Math.max(220, h - topSafe - bottomSafe);
    return Math.max(11.5, Math.min(usableW / worldW, usableH / worldH));
  }

  private clampCamera(): void {
    const topSafe = Math.min(96, this.viewH * 0.13);
    const bottomSafe = Math.min(148, this.viewH * 0.2);
    const usableW = this.viewW * 0.92;
    const usableH = Math.max(180, this.viewH - topSafe - bottomSafe);

    const halfVisWx = usableW / (2 * this.camScale);
    const halfVisWy = usableH / (2 * this.camScale * 0.87);

    const midX = (this.worldMinX + this.worldMaxX) * 0.5;
    const midY = (this.worldMinY + this.worldMaxY) * 0.5;

    const minFx = this.worldMinX - 3.0 + halfVisWx;
    const maxFx = this.worldMaxX + 3.0 - halfVisWx;
    if (minFx > maxFx) {
      this.camFocusX = midX;
    } else {
      this.camFocusX = Math.max(minFx, Math.min(maxFx, this.camFocusX));
    }

    const minFy = this.worldMinY - 4.5 + halfVisWy;
    const maxFy = this.worldMaxY + 4.0 - halfVisWy;
    if (minFy > maxFy) {
      this.camFocusY = midY;
    } else {
      this.camFocusY = Math.max(minFy, Math.min(maxFy, this.camFocusY));
    }
  }

  private updateCameraTransform(): void {
    const topSafe = Math.min(96, this.viewH * 0.13);
    const bottomSafe = Math.min(148, this.viewH * 0.2);
    const usableH = Math.max(200, this.viewH - topSafe - bottomSafe);
    const screenMidY = topSafe + usableH * 0.5;
    this.cam = {
      centerX: this.viewW * 0.5 - this.camFocusX * this.camScale,
      centerY: screenMidY - this.camFocusY * this.camScale * 0.87,
      scale: this.camScale,
    };
  }

  public start(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const frameMs = now - this.lastTimestamp;
      const rawDt = Math.min(0.05, Math.max(0, frameMs / 1000));
      this.lastTimestamp = now;

      // Gentle adaptive DPR protection (never drop below crisp 1.5x retina floor!)
      if (!this.paused && this.dpr > 1.52) {
        if (frameMs > 30 && frameMs < 150) {
          this.slowFrameStreak++;
          if (this.slowFrameStreak >= 30) {
            this.dprCap = Math.max(1.5, Number((this.dprCap - 0.5).toFixed(1)));
            this.slowFrameStreak = 0;
            this.resize();
          }
        } else if (frameMs < 20) {
          this.slowFrameStreak = Math.max(0, this.slowFrameStreak - 1);
        }
      }

      // Smooth camera inertia decay
      if (this.dragPointerId === null && (Math.abs(this.velX) > 0.02 || Math.abs(this.velY) > 0.02)) {
        this.camFocusX -= (this.velX * rawDt) / this.camScale;
        this.camFocusY -= (this.velY * rawDt) / (this.camScale * 0.87);
        this.velX *= 0.86;
        this.velY *= 0.86;
        this.clampCamera();
        this.updateCameraTransform();
      }

      // Strict auto-focus & tactical zoom lock on tutorial target tile while Stage 1 guide step is active
      if (this.engine.isTutorialLocked() && this.engine.tutorial.targetTileKey && this.tutorialPanOverrideKey !== this.engine.tutorial.targetTileKey && this.dragPointerId === null) {
        const tutTile = this.engine.tiles.get(this.engine.tutorial.targetTileKey);
        if (tutTile) {
          this.setOverviewModeState(false);
          this.velX = 0;
          this.velY = 0;
          const lerp = Math.min(1, rawDt * 6.5);
          this.camScale += (this.tacticalScale - this.camScale) * lerp;
          this.camFocusX += (tutTile.x - this.camFocusX) * lerp;
          this.camFocusY += (tutTile.y - 0.7 - this.camFocusY) * lerp;
          this.clampCamera();
          this.updateCameraTransform();
        }
      }

      if (!this.paused) {
        this.engine.step(rawDt);
        if (this.engine.outcome !== 'ongoing') {
          if (!this.outcomeSettled) {
            this.outcomeSettled = true;
            this.paused = true;
            this.snapshotAccum = 0;
            this.onSnapshot();
          }
        } else {
          this.snapshotAccum += rawDt;
          if (this.snapshotAccum >= 0.2) {
            this.snapshotAccum = 0;
            this.onSnapshot();
          }
        }
      }
      this.render(now / 1000);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerCancel);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('resize', this.resize);
  }

  private resize = (): void => {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));

    this.viewW = w;
    this.viewH = h;
    this.dpr = dpr;

    const pixelW = Math.floor(w * dpr);
    const pixelH = Math.floor(h * dpr);

    this.canvas.width = pixelW;
    this.canvas.height = pixelH;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';

    this.backdropCanvas.width = pixelW;
    this.backdropCanvas.height = pixelH;
    this.backdropCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.minScale = this.computeFitScale(w, h);
    this.tacticalScale = Math.max(this.minScale * 1.48, Math.min(36, w * 0.088));
    this.maxScale = Math.max(42, this.tacticalScale * 1.35);
    if (this.overviewMode) {
      this.camScale = this.minScale;
    } else if (this.camScale < this.minScale || this.camScale > this.maxScale) {
      this.camScale = this.tacticalScale;
    }

    this.clampCamera();
    this.updateCameraTransform();
    this.backdropHasTexture = bakeSeaBackdrop(
      this.backdropCtx,
      w,
      h,
      this.engine.stage.topology
    );
  };

  private computeTileStateHash(): number {
    let hash = 17;
    for (let i = 0; i < this.sortedTiles.length; i++) {
      const t = this.sortedTiles[i];
      const ownerCode = t.owner === 'player' ? 1 : 2;
      const revCode = t.revealed ? 4 : 0;
      const code = ownerCode | revCode | (t.cost << 3);
      hash = ((hash * 31) ^ code) | 0;
    }
    return hash;
  }

  private refreshFlippableCache(): boolean {
    const goldBracket = getGoldBracket(this.engine.playerGold);
    const tutKey = this.engine.tutorial.active ? this.engine.tutorial.targetTileKey : null;
    if (
      goldBracket === this.lastGoldBracket &&
      this.engine.boardVersion === this.lastBoardVersion &&
      tutKey === this.lastTutKey
    ) {
      return false;
    }
    this.lastGoldBracket = goldBracket;
    this.lastBoardVersion = this.engine.boardVersion;
    this.lastTutKey = tutKey;

    this.flippableSet.clear();
    this.flippableTiles.length = 0;
    this.frontierMineTiles.length = 0;
    let sig = '';
    for (let i = 0; i < this.sortedTiles.length; i++) {
      const tile = this.sortedTiles[i];
      if (!tile.revealed) {
        const canFlip = this.engine.canPlayerFlip(tile.key);
        if (canFlip) {
          this.flippableSet.add(tile.key);
          this.flippableTiles.push(tile);
          sig += tile.key + ';';
        }
        if (
          tile.owner === 'player' &&
          tile.intent === 'mine' &&
          this.engine.isPlayerTileFrontier(tile.key)
        ) {
          this.frontierMineTiles.push(tile);
          sig += 'M' + tile.key + ';';
        }
      }
    }
    if (sig !== this.lastFlippableSig) {
      this.lastFlippableSig = sig;
      return true;
    }
    return false;
  }

  private areHexTexturesReady(): boolean {
    const m = spriteAtlas.getTexture('metal');
    const p = spriteAtlas.getTexture('hex_player');
    const e = spriteAtlas.getTexture('hex_enemy');
    return Boolean(
      m && m.complete && m.naturalWidth > 0 &&
      p && p.complete && p.naturalWidth > 0 &&
      e && e.complete && e.naturalWidth > 0
    );
  }

  private rebakeWorldBoard(): void {
    const bctx = this.boardCtx;
    const topo = this.engine.stage.topology;
    bctx.clearRect(0, 0, this.boardCanvas.width, this.boardCanvas.height);

    const bakeCam: CameraTransform = {
      centerX: -this.boardOriginWx * this.boardBakeScale,
      centerY: -this.boardOriginWy * this.boardBakeScale * 0.87,
      scale: this.boardBakeScale,
    };

    drawStaticIslandCoastline(bctx, this.sortedTiles, bakeCam, topo);
    for (let i = 0; i < this.sortedTiles.length; i++) {
      const tile = this.sortedTiles[i];
      const isFrontierPlayer =
        !tile.revealed &&
        tile.owner === 'player' &&
        this.engine.isPlayerTileFrontier(tile.key);
      drawHexTileBase(bctx, tile, bakeCam, false, topo, isFrontierPlayer, this.groundStyle);
      if (isFrontierPlayer) {
        drawBakedUnrevealedEmblem(
          bctx,
          tile,
          bakeCam,
          this.flippableSet.has(tile.key),
          true
        );
      }
    }
    this.sceneDirty = false;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.paused || this.engine.outcome !== 'ongoing') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic or non-capturable pointer events
    }
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.activePointers.size === 1) {
      this.dragPointerId = e.pointerId;
      this.downX = e.clientX;
      this.downY = e.clientY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.dragged = false;
      this.velX = 0;
      this.velY = 0;
    } else if (this.activePointers.size === 2) {
      const pts = [...this.activePointers.values()];
      this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      this.pinchStartScale = this.camScale;
      this.dragged = true;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.activePointers.has(e.pointerId)) return;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.activePointers.size === 2) {
      const pts = [...this.activePointers.values()];
      const curDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const ratio = curDist / Math.max(1, this.pinchStartDist);
      this.camScale = Math.max(this.minScale, Math.min(this.maxScale, this.pinchStartScale * ratio));
      this.setOverviewModeState(this.camScale <= this.minScale + 0.5);
      this.clampCamera();
      this.updateCameraTransform();
      return;
    }

    if (e.pointerId !== this.dragPointerId) return;
    const totalDx = e.clientX - this.downX;
    const totalDy = e.clientY - this.downY;
    if (!this.dragged && totalDx * totalDx + totalDy * totalDy > 49) {
      this.dragged = true;
    }
    if (this.dragged) {
      if (this.engine.isTutorialLocked()) {
        this.tutorialPanOverrideKey = this.engine.tutorial.targetTileKey;
      }
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.camFocusX -= dx / this.camScale;
      this.camFocusY -= dy / (this.camScale * 0.87);
      this.velX = dx * 28;
      this.velY = dy * 28;
      this.clampCamera();
      this.updateCameraTransform();
    }
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
  };

  private releasePointer(e: PointerEvent): void {
    this.activePointers.delete(e.pointerId);
    if (this.canvas.hasPointerCapture(e.pointerId)) {
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    }
    if (this.activePointers.size === 1) {
      const [remId, remPos] = this.activePointers.entries().next().value as [
        number,
        { x: number; y: number },
      ];
      this.dragPointerId = remId;
      this.lastDragX = remPos.x;
      this.lastDragY = remPos.y;
      this.dragged = true;
      this.velX = 0;
      this.velY = 0;
    } else if (e.pointerId === this.dragPointerId || this.activePointers.size === 0) {
      this.dragPointerId = null;
    }
  }

  private handlePointerCancel = (e: PointerEvent): void => {
    this.dragged = true;
    this.releasePointer(e);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const wasTap = !this.dragged && e.pointerId === this.dragPointerId;
    this.releasePointer(e);

    if (wasTap && !this.paused && this.engine.outcome === 'ongoing') {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const { wx, wy } = screenToWorld(sx, sy, this.cam);

      // Hard spotlight lock during guided tutorial steps: ONLY the highlighted target hex responds!
      if (this.engine.isTutorialLocked()) {
        const tutKey = this.engine.tutorial.targetTileKey!;
        const targetTile = this.engine.tiles.get(tutKey);
        if (targetTile && Math.hypot(wx - targetTile.x, wy - targetTile.y) <= 1.28) {
          if (this.engine.flipTileByPlayer(tutKey)) {
            this.sceneDirty = true;
            this.tutorialNudgeUntil = 0;
            this.onSnapshot();
          }
        } else {
          this.triggerTutorialNudge();
        }
        return;
      }

      const key = findNearestTileKey(wx, wy, this.engine.tiles, 1.05);
      if (key) {
        if (this.engine.flipTileByPlayer(key)) {
          this.sceneDirty = true;
          const flippedTile = this.engine.tiles.get(key);
          if (flippedTile?.building?.kind === 'tower') {
            this.inspectedTurretKey = key;
            this.inspectedTurretUntil = performance.now() / 1000 + 4.0;
          }
          this.onSnapshot();
        } else {
          // Tapping an existing turret toggles/highlights its full firing killzone ring
          const tapped = this.engine.tiles.get(key);
          if (tapped?.building?.kind === 'tower') {
            hapticsEngine.trigger('selection');
            if (this.inspectedTurretKey === key) {
              this.inspectedTurretKey = null;
            } else {
              this.inspectedTurretKey = key;
              this.inspectedTurretUntil = performance.now() / 1000 + 4.5;
            }
          } else {
            this.inspectedTurretKey = null;
          }
        }
      }
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    if (this.paused || this.engine.outcome !== 'ongoing') return;
    if (this.engine.isTutorialLocked()) return;
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.91;
    this.camScale = Math.max(this.minScale, Math.min(this.maxScale, this.camScale * zoomFactor));
    this.setOverviewModeState(this.camScale <= this.minScale + 0.5);
    this.clampCamera();
    this.updateCameraTransform();
  };

  private render(time: number): void {
    const w = this.viewW;
    const h = this.viewH;
    const ctx = this.ctx;
    const topo = this.engine.stage.topology;

    if (!this.backdropHasTexture) {
      const seaImg = spriteAtlas.getTexture('sea_storm');
      if (seaImg && seaImg.complete && seaImg.naturalWidth > 0) {
        this.backdropHasTexture = bakeSeaBackdrop(this.backdropCtx, w, h, topo);
      }
    }

    if (!this.boardTextureReady && this.areHexTexturesReady()) {
      this.boardTextureReady = true;
      this.sceneDirty = true;
    }

    const stateHash = this.computeTileStateHash();
    if (stateHash !== this.lastTileStateHash) {
      this.lastTileStateHash = stateHash;
      this.lastBoardVersion = -1;
      this.sceneDirty = true;
    }

    if (this.refreshFlippableCache()) {
      this.sceneDirty = true;
    }

    if (this.sceneDirty) {
      this.rebakeWorldBoard();
    }

    // 1. Pre-baked zone-specific sea/magma/drydock backdrop + animated glints
    ctx.drawImage(this.backdropCanvas, 0, 0, w, h);
    drawLightSeaGlints(ctx, w, h, time, topo);

    const shaking = this.engine.shakeIntensity > 0.1;
    if (shaking) {
      ctx.save();
      const mag = this.engine.shakeIntensity;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 2. SINGLE transformed blit of the entire 98–118 hex world board (60fps zero-rebake pan/zoom!)
    const destX = this.cam.centerX + this.boardOriginWx * this.cam.scale;
    const destY = this.cam.centerY + this.boardOriginWy * this.cam.scale * 0.87;
    const destW = this.boardWorldW * this.cam.scale;
    const destH = this.boardWorldH * this.cam.scale * 0.87;
    ctx.drawImage(this.boardCanvas, destX, destY, destW, destH);

    // 3. Dynamic tile overlays ONLY for active flip/paint animations + flippable targets + frontier Gold Mines
    const tutKey = this.engine.tutorial.active ? this.engine.tutorial.targetTileKey : null;
    for (let i = 0; i < this.sortedTiles.length; i++) {
      const tile = this.sortedTiles[i];
      if (tile.flipAnim < 1) {
        drawHexTileBase(ctx, tile, this.cam, true, topo, false, this.groundStyle);
      }
      if (tile.paintAnim < 1) {
        drawHexTileDynamic(ctx, tile, this.cam, time, false, false, false);
      }
    }
    for (let i = 0; i < this.flippableTiles.length; i++) {
      const tile = this.flippableTiles[i];
      const isMine = tile.intent === 'mine';
      drawHexTileDynamic(ctx, tile, this.cam, time, true, tutKey === tile.key, isMine);
    }
    for (let i = 0; i < this.frontierMineTiles.length; i++) {
      const tile = this.frontierMineTiles[i];
      if (!this.flippableSet.has(tile.key) && (!tutKey || tutKey === tile.key)) {
        drawHexTileDynamic(ctx, tile, this.cam, time, false, tutKey === tile.key, true);
      }
    }

    // 4. Turret tactical firing range rings (subtle on player turrets, bright when inspected)
    if (this.inspectedTurretKey && time > this.inspectedTurretUntil) {
      this.inspectedTurretKey = null;
    }
    for (let i = 0; i < this.sortedTiles.length; i++) {
      const tile = this.sortedTiles[i];
      if (tile.building?.kind === 'tower' && tile.building.hp > 0) {
        const emphasized = tile.key === this.inspectedTurretKey;
        if (emphasized || tile.building.owner === 'player') {
          drawTurretRangeRing(ctx, tile, this.cam, time, emphasized);
        }
      }
    }

    // 5. Buildings
    for (let i = 0; i < this.sortedTiles.length; i++) {
      const tile = this.sortedTiles[i];
      if (tile.building) {
        drawBuilding(ctx, tile, this.cam, time);
      }
    }

    // 6. Units sorted back-to-front
    const units = this.engine.units;
    if (units.length > 1) {
      units.sort((a, b) => a.y - b.y);
    }
    for (let i = 0; i < units.length; i++) {
      drawUnit(ctx, units[i], this.cam, time);
    }

    // 7. Projectiles
    const projectiles = this.engine.projectiles;
    for (let i = 0; i < projectiles.length; i++) {
      drawProjectile(ctx, projectiles[i], this.cam);
    }

    // 8. Particles & Floating Numbers
    drawParticlesAndFloats(ctx, this.engine.particles, this.engine.floatingTexts, this.cam);

    if (shaking) {
      ctx.restore();
    }
    drawBattleAtmosphereOverlay(ctx, w, h, time, topo);

    // Draw forced-focus tutorial spotlight ABOVE atmosphere overlay so ONLY the target hex pops brightly
    if (tutKey) {
      const targetTile = this.engine.tiles.get(tutKey);
      if (targetTile) {
        const nudgeRemaining = Math.max(0, (this.tutorialNudgeUntil - time) / 0.55);
        drawTutorialPointer(
          ctx,
          targetTile,
          this.cam,
          time,
          w,
          h,
          this.tapHereLabel,
          nudgeRemaining
        );
      }
    }
  }
}
