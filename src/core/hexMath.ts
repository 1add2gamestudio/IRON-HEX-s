import type { HexTile, MapTopology, TileCost, TileIntent } from '../types/game';
import { BUILDING_STATS, getKeepStats } from '../data/units';

export const SQRT3 = Math.sqrt(3);

export const HEX_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

export function axialToWorld(q: number, r: number): { x: number; y: number } {
  return {
    x: SQRT3 * (q + r / 2),
    y: 1.5 * r,
  };
}

export function hexDistance(aq: number, ar: number, bq: number, br: number): number {
  const dq = aq - bq;
  const dr = ar - br;
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
}

export function worldDistance(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

export function getNeighborKeys(q: number, r: number): string[] {
  return HEX_DIRS.map(([dq, dr]) => hexKey(q + dq, r + dr));
}

export function isAdjacentToOwner(
  tile: HexTile,
  tiles: Map<string, HexTile>,
  owner: 'player' | 'enemy'
): boolean {
  const tq = tile.q;
  const tr = tile.r;
  for (let i = 0; i < 6; i++) {
    const dir = HEX_DIRS[i];
    const neighbor = tiles.get(`${tq + dir[0]},${tr + dir[1]}`);
    if (neighbor && neighbor.owner === owner && neighbor.revealed) {
      return true;
    }
  }
  return false;
}

/**
 * BFS flood-fill from an owner's Keep across contiguous tiles of the same owner color.
 * Any unsealed (or destroyed/empty) tile inside this connected component can be built
 * or infinitely rebuilt by that owner ("只要跟主体连起来就能无限重复建房").
 */
export function getConnectedOwnerKeys(
  keepKey: string,
  tiles: Map<string, HexTile>,
  owner: 'player' | 'enemy'
): Set<string> {
  const visited = new Set<string>();
  const root = tiles.get(keepKey);
  if (!root || root.owner !== owner) return visited;

  visited.add(keepKey);
  const queue: HexTile[] = [root];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (let i = 0; i < 6; i++) {
      const dir = HEX_DIRS[i];
      const nbKey = `${cur.q + dir[0]},${cur.r + dir[1]}`;
      if (visited.has(nbKey)) continue;
      const nb = tiles.get(nbKey);
      if (nb && nb.owner === owner) {
        visited.add(nbKey);
        queue.push(nb);
      }
    }
  }
  return visited;
}

export function isConnectedToKeep(
  tileKey: string,
  keepKey: string,
  tiles: Map<string, HexTile>,
  owner: 'player' | 'enemy'
): boolean {
  const tile = tiles.get(tileKey);
  if (!tile || tile.owner !== owner) return false;
  return getConnectedOwnerKeys(keepKey, tiles, owner).has(tileKey);
}

/**
 * Frontier chain-expansion rule: an unsealed tile is buildable ONLY if it belongs to the owner,
 * is connected to the owner's Keep through contiguous same-color territory, AND is directly
 * adjacent (1 hex) to the owner's Keep terrace or an already-built intact structure (revealed tile).
 */
export function isFrontierBuildableTile(
  tile: HexTile | undefined,
  tiles: Map<string, HexTile>,
  connectedKeys: ReadonlySet<string>,
  owner: 'player' | 'enemy'
): boolean {
  if (!tile || tile.revealed || tile.owner !== owner) return false;
  if (!connectedKeys.has(tile.key)) return false;
  return isAdjacentToOwner(tile, tiles, owner);
}

interface RowSpec {
  r: number;
  cols: number[]; // offset column index (col = q + floor(r/2))
}

/**
 * Grand 17-row hex battlefields (96–122 tiles each) with 4 unmistakable silhouettes:
 * - Zone 1 (rustwater):           ~105 tiles, river-delta diamond island with twin side tide-inlets
 * - Zone 2 (twin_gantry):         ~98 tiles, twin fortified causeway bridges flanking a huge central strait
 * - Zone 3 (slag_atoll):          ~106 tiles, volcanic ring atoll circling an impassable central molten caldera
 * - Zone 4 (dreadnought_citadel): ~118 tiles, triple-lane armored battleship deck with twin drydock moats
 *
 * Player Keep at (r = 8, col = 0), Enemy Keep at (r = -8, col = 0).
 */
function getTopologyRows(topology: MapTopology): RowSpec[] {
  if (topology === 'twin_gantry') {
    // 98 tiles: Two wide armored suspension bridges flanking a deep central water strait
    return [
      { r: -8, cols: [-1, 0, 1] },
      { r: -7, cols: [-2, -1, 0, 1] },
      { r: -6, cols: [-3, -2, -1, 0, 1, 2, 3] },
      { r: -5, cols: [-4, -3, -2, -1, 0, 1, 2, 3] },
      { r: -4, cols: [-4, -3, -2, 2, 3, 4] },
      { r: -3, cols: [-4, -3, -2, 1, 2, 3] },
      { r: -2, cols: [-3, -2, 2, 3] },
      { r: -1, cols: [-4, -3, -2, 1, 2, 3] },
      { r: 0, cols: [-3, -2, 2, 3] },
      { r: 1, cols: [-4, -3, -2, 1, 2, 3] },
      { r: 2, cols: [-3, -2, 2, 3] },
      { r: 3, cols: [-4, -3, -2, 1, 2, 3] },
      { r: 4, cols: [-4, -3, -2, 2, 3, 4] },
      { r: 5, cols: [-4, -3, -2, -1, 0, 1, 2, 3] },
      { r: 6, cols: [-3, -2, -1, 0, 1, 2, 3] },
      { r: 7, cols: [-2, -1, 0, 1] },
      { r: 8, cols: [-1, 0, 1] },
    ];
  }

  if (topology === 'slag_atoll') {
    // 106 tiles: Volcanic ring atoll surrounding a glowing sunken molten caldera lagoon
    return [
      { r: -8, cols: [-1, 0, 1] },
      { r: -7, cols: [-2, -1, 0, 1] },
      { r: -6, cols: [-2, -1, 0, 1, 2] },
      { r: -5, cols: [-3, -2, -1, 0, 1, 2] },
      { r: -4, cols: [-3, -2, -1, 0, 1, 2, 3] },
      { r: -3, cols: [-4, -3, -2, -1, 0, 1, 2, 3] },
      { r: -2, cols: [-4, -3, -2, 2, 3, 4] },
      { r: -1, cols: [-5, -4, -3, -2, 1, 2, 3, 4] },
      { r: 0, cols: [-4, -3, -2, 2, 3, 4] },
      { r: 1, cols: [-5, -4, -3, -2, 1, 2, 3, 4] },
      { r: 2, cols: [-4, -3, -2, 2, 3, 4] },
      { r: 3, cols: [-4, -3, -2, -1, 0, 1, 2, 3] },
      { r: 4, cols: [-3, -2, -1, 0, 1, 2, 3] },
      { r: 5, cols: [-3, -2, -1, 0, 1, 2] },
      { r: 6, cols: [-2, -1, 0, 1, 2] },
      { r: 7, cols: [-2, -1, 0, 1] },
      { r: 8, cols: [-1, 0, 1] },
    ];
  }

  if (topology === 'dreadnought_citadel') {
    // 118 tiles: Triple-lane armored dreadnought hull with twin parallel drydock water trenches
    return [
      { r: -8, cols: [-1, 0, 1] },
      { r: -7, cols: [-2, -1, 0, 1] },
      { r: -6, cols: [-3, -2, -1, 0, 1, 2, 3] },
      { r: -5, cols: [-4, -3, -2, -1, 0, 1, 2, 3] },
      { r: -4, cols: [-4, -3, -2, -1, 0, 1, 2, 3, 4] },
      { r: -3, cols: [-4, -3, -1, 0, 2, 3] },
      { r: -2, cols: [-4, -3, -1, 0, 1, 3, 4] },
      { r: -1, cols: [-5, -4, -1, 0, 3, 4] },
      { r: 0, cols: [-4, -3, -2, -1, 0, 1, 2, 3, 4] },
      { r: 1, cols: [-5, -4, -1, 0, 3, 4] },
      { r: 2, cols: [-4, -3, -1, 0, 1, 3, 4] },
      { r: 3, cols: [-4, -3, -1, 0, 2, 3] },
      { r: 4, cols: [-4, -3, -2, -1, 0, 1, 2, 3, 4] },
      { r: 5, cols: [-4, -3, -2, -1, 0, 1, 2, 3] },
      { r: 6, cols: [-3, -2, -1, 0, 1, 2, 3] },
      { r: 7, cols: [-2, -1, 0, 1] },
      { r: 8, cols: [-1, 0, 1] },
    ];
  }

  // rustwater (105 tiles: sweeping river-delta diamond archipelago with pinched tide-inlets at r = ±4)
  return [
    { r: -8, cols: [-1, 0, 1] },
    { r: -7, cols: [-2, -1, 0, 1] },
    { r: -6, cols: [-2, -1, 0, 1, 2] },
    { r: -5, cols: [-3, -2, -1, 0, 1, 2] },
    { r: -4, cols: [-2, -1, 0, 1, 2] },
    { r: -3, cols: [-4, -3, -2, -1, 0, 1, 2, 3] },
    { r: -2, cols: [-4, -3, -2, -1, 0, 1, 2, 3, 4] },
    { r: -1, cols: [-4, -3, -2, -1, 0, 1, 2, 3] },
    { r: 0, cols: [-4, -3, -2, -1, 0, 1, 2, 3, 4] },
    { r: 1, cols: [-4, -3, -2, -1, 0, 1, 2, 3] },
    { r: 2, cols: [-4, -3, -2, -1, 0, 1, 2, 3, 4] },
    { r: 3, cols: [-4, -3, -2, -1, 0, 1, 2, 3] },
    { r: 4, cols: [-2, -1, 0, 1, 2] },
    { r: 5, cols: [-3, -2, -1, 0, 1, 2] },
    { r: 6, cols: [-2, -1, 0, 1, 2] },
    { r: 7, cols: [-2, -1, 0, 1] },
    { r: 8, cols: [-1, 0, 1] },
  ];
}

function getStarterMineSpec(stageId: number): { rAbs: number; col: number } {
  if (stageId === 1) {
    // Stage 1-1 tutorial fixed mine right beside player's Keep terrace
    return { rAbs: 7, col: -2 };
  }
  const variant = (stageId - 1) % 5;
  if (variant === 1) return { rAbs: 7, col: 1 }; // Right flank starter mine (adjacent to Keep terrace)
  if (variant === 2) return { rAbs: 6, col: 0 }; // Forward central starter mine (adjacent to Keep terrace)
  if (variant === 3) return { rAbs: 6, col: -1 }; // Forward west starter mine (adjacent to Keep terrace)
  if (variant === 4) return { rAbs: 6, col: 1 }; // Forward east starter mine (adjacent to Keep terrace)
  return { rAbs: 7, col: -2 };
}

function assignCostAndIntent(
  r: number,
  col: number,
  topology: MapTopology,
  stageId: number
): { cost: TileCost; intent: TileIntent; fixedMine?: boolean } {
  const absR = Math.abs(r);
  const absC = Math.abs(col);
  const variant = (stageId - 1) % 5;
  const starterMine = getStarterMineSpec(stageId);

  // Mine #1 (Guaranteed Starter 50g Mine right beside each Keep terrace; rotates by stage)
  if (absR === starterMine.rAbs && col === starterMine.col) {
    return { cost: 50, intent: 'mine', fixedMine: true };
  }

  // Mine #2 (Scarce Mid-Flank Rich 100g Mine — strictly ONE per half-map on alternating wings,
  // forcing players to chain-route either West or East to claim their second economy node!)
  if (absR === 3) {
    const flankMineCol = variant % 2 === 0 ? -3 : 2;
    if (col === flankMineCol) {
      return { cost: 100, intent: 'mine' };
    }
  }

  // Mine #3 (Contested Midline Apex Mine — ONLY on Slag Atoll or variants 2 & 4 -> strictly 2–3 mines per side!)
  if (
    r === 0 &&
    absC === 3 &&
    (topology === 'slag_atoll' || variant === 2 || variant === 4)
  ) {
    return { cost: stageId >= 11 ? 250 : 100, intent: 'mine' };
  }

  // Row ±7: inner Keep guard wings (50g defensive Turret on opposite wing of starter mine, Barracks on other)
  if (absR === 7) {
    if (col === -2) return { cost: 50, intent: variant === 1 ? 'tower' : 'barracks' };
    if (col === 1) return { cost: 50, intent: variant === 0 ? 'tower' : 'barracks' };
    return { cost: 50, intent: 'barracks' };
  }

  // Row ±6: immediate staging ring (left/right 50g Barracks + central Keep Gatehouse Turret + outer flank Mystery)
  if (absR === 6) {
    if (col === -1 || col === 1) return { cost: 50, intent: 'barracks' };
    if (col === 0) return { cost: 50, intent: stageId >= 2 ? 'tower' : 'barracks' };
    if (absC === 2) {
      return col < 0 ? { cost: 25, intent: 'mystery' } : { cost: 50, intent: 'barracks' };
    }
    return { cost: 25, intent: 'mystery' };
  }

  // Row ±5: secondary advance corridor (chokepoint Turret center-right, 50g/100g Barracks wings, outer Mystery)
  if (absR === 5) {
    if (col <= -3 || col >= 2) return { cost: 25, intent: 'mystery' };
    if (col === 0) return { cost: 50, intent: 'tower' };
    if (col === -2 || col === 1) return { cost: stageId >= 3 ? 100 : 50, intent: 'barracks' };
    return { cost: 50, intent: 'barracks' };
  }

  // Row ±4: chokepoint & bridgehead fortifications (clear Turret bunkers guarding narrows + Barracks lanes)
  if (absR === 4) {
    if (absC >= 4) return { cost: 25, intent: 'mystery' };
    if (topology === 'twin_gantry') {
      if (absC === 2) return { cost: 50, intent: 'tower' };
      return { cost: 100, intent: 'barracks' };
    }
    if (col === 0) return { cost: 50, intent: 'tower' };
    if (absC === 3) return { cost: 50, intent: 'tower' };
    if (absC === 1) return { cost: stageId >= 3 ? 100 : 50, intent: 'barracks' };
    return { cost: 100, intent: 'barracks' };
  }

  // Row ±3: mid-battlefield tactical wing (non-mine slots form clear Elite Barracks + central Bunker Turret)
  if (absR === 3) {
    if (col <= -4 || col >= 3) return { cost: 25, intent: 'mystery' };
    if (col === -1) return { cost: 50, intent: 'tower' };
    if (col === -3 || col === 2 || col === -2 || col === 1) {
      return { cost: 100, intent: 'barracks' };
    }
    return { cost: 50, intent: 'barracks' };
  }

  // Row ±2: forward push belt (flank Bastion Turrets at ±2, Elite 100g Barracks on assault lanes)
  if (absR === 2) {
    if (absC >= 4) return { cost: 25, intent: 'mystery' };
    if (absC === 2) return { cost: 50, intent: 'tower' };
    if (col === 0) return { cost: stageId >= 4 ? 100 : 50, intent: 'barracks' };
    return { cost: 100, intent: 'barracks' };
  }

  // Row ±1: high-value contested frontline pads (250g Titan Barracks on wings, Turret anchor on center)
  if (absR === 1) {
    if (col <= -4 || col >= 4) return { cost: 25, intent: 'mystery' };
    if (col === 0) return { cost: 50, intent: 'tower' };
    if (col === -3 || col === 2) {
      return { cost: stageId >= 4 ? 250 : 100, intent: 'barracks' };
    }
    return { cost: 100, intent: 'barracks' };
  }

  // Midline row 0: grand contested apex objectives (250g Titan Barracks apex + Strait Watchtowers)
  if (r === 0) {
    if (col === 0) {
      return { cost: stageId >= 4 ? 250 : 100, intent: 'barracks' };
    }
    if (absC === 1) {
      return { cost: 100, intent: 'barracks' };
    }
    if (absC === 2) {
      if (topology === 'twin_gantry' || topology === 'slag_atoll') {
        return { cost: stageId >= 4 ? 250 : 100, intent: 'barracks' };
      }
      return { cost: 50, intent: 'tower' };
    }
    if (absC === 3) {
      return {
        cost: topology === 'dreadnought_citadel' || stageId >= 6 ? 250 : 100,
        intent: 'barracks',
      };
    }
    return { cost: 25, intent: 'mystery' };
  }

  return { cost: 50, intent: 'barracks' };
}

export function buildIslandMap(
  topology: MapTopology,
  stageId: number,
  playerKeepLevel: number,
  enemyStatMult: number
): {
  tiles: Map<string, HexTile>;
  playerKeepKey: string;
  enemyKeepKey: string;
  playerMineKey: string;
  leftBarracksKey: string;
  rightBarracksKey: string;
} {
  const tiles = new Map<string, HexTile>();
  const rows = getTopologyRows(topology);
  const keepStats = getKeepStats(playerKeepLevel);
  const stageBaseKeepHp = 1950 + stageId * 185;
  const enemyKeepHp = Math.round(
    Math.max(keepStats.maxHp * 0.92, stageBaseKeepHp) * Math.max(0.84, enemyStatMult)
  );
  const starterMine = getStarterMineSpec(stageId);

  let playerKeepKey = '';
  let enemyKeepKey = '';
  let playerMineKey = '';
  let leftBarracksKey = '';
  let rightBarracksKey = '';

  for (const row of rows) {
    const r = row.r;
    for (const col of row.cols) {
      const q = col - Math.floor(r / 2);
      const key = hexKey(q, r);
      const { x, y } = axialToWorld(q, r);
      const spec = assignCostAndIntent(r, col, topology, stageId);

      // Strict Red/Green 50/50 half-board ownership (zero neutral grey tiles)
      const owner: 'player' | 'enemy' =
        r > 0 ? 'player' : r < 0 ? 'enemy' : col >= 0 ? 'player' : 'enemy';
      let revealed = false;

      // Symmetric 5-tile open staging terrace around each Keep
      if (r === 8 || (r === 7 && (col === -1 || col === 0))) {
        revealed = true;
      } else if (r === -8 || (r === -7 && (col === -1 || col === 0))) {
        revealed = true;
      }

      const tile: HexTile = {
        key,
        q,
        r,
        x,
        y,
        owner,
        revealed,
        cost: spec.cost,
        intent: spec.intent,
        fixedMine: spec.fixedMine,
        building: null,
        flipAnim: 1,
        paintAnim: 1,
      };

      if (r === 8 && col === 0) {
        playerKeepKey = key;
        tile.building = {
          id: 'keep_player',
          kind: 'keep',
          owner: 'player',
          hp: keepStats.maxHp,
          maxHp: keepStats.maxHp,
          tier: 0,
          timer: 0,
          interval: BUILDING_STATS.keepCooldown,
          hitFlash: 0,
        };
      } else if (r === -8 && col === 0) {
        enemyKeepKey = key;
        tile.building = {
          id: 'keep_enemy',
          kind: 'keep',
          owner: 'enemy',
          hp: enemyKeepHp,
          maxHp: enemyKeepHp,
          tier: 0,
          timer: 0,
          interval: BUILDING_STATS.keepCooldown,
          hitFlash: 0,
        };
      }

      if (r === starterMine.rAbs && col === starterMine.col) playerMineKey = key;
      if (r === 6 && col === -1) leftBarracksKey = key;
      if (r === 6 && col === 1) rightBarracksKey = key;

      tiles.set(key, tile);
    }
  }

  return {
    tiles,
    playerKeepKey,
    enemyKeepKey,
    playerMineKey,
    leftBarracksKey,
    rightBarracksKey,
  };
}

export function findNearestTileKey(
  x: number,
  y: number,
  tiles: Map<string, HexTile>,
  maxRadius = 1.05
): string | null {
  // O(1) inverse pointy-top axial conversion + cube rounding
  const fr = y / 1.5;
  const fq = x / SQRT3 - fr * 0.5;
  const fs = -fq - fr;

  let rq = Math.round(fq);
  let rr = Math.round(fr);
  const rs = Math.round(fs);

  const qDiff = Math.abs(rq - fq);
  const rDiff = Math.abs(rr - fr);
  const sDiff = Math.abs(rs - fs);

  if (qDiff > rDiff && qDiff > sDiff) {
    rq = -rr - rs;
  } else if (rDiff > sDiff) {
    rr = -rq - rs;
  }

  const maxR2 = maxRadius * maxRadius;
  let bestKey: string | null = null;
  let bestD2 = maxR2;

  const center = tiles.get(`${rq},${rr}`);
  if (center) {
    const dx = center.x - x;
    const dy = center.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestKey = center.key;
      if (d2 <= 0.72) return bestKey;
    }
  }

  for (let i = 0; i < 6; i++) {
    const dir = HEX_DIRS[i];
    const nb = tiles.get(`${rq + dir[0]},${rr + dir[1]}`);
    if (!nb) continue;
    const dx = nb.x - x;
    const dy = nb.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestKey = nb.key;
    }
  }

  return bestKey;
}

/**
 * Land-only hex-grid shortest-path next-hop finder (A* with straight-line tie-breaking).
 * 1. Strictly follows connected land hexes (never crosses water straits, caldera, or moats).
 * 2. Eliminates unweighted BFS diagonal drift (where NE/SW always beat NW/SE):
 *    equal-length hex paths prefer staying close to the straight line from start to goal,
 *    gently offset by laneBias so left/center/right squads advance cleanly along their own lanes!
 */
export function findNextHexOnPath(
  startKey: string,
  goalKey: string,
  tiles: Map<string, HexTile>,
  laneBias = 0
): HexTile | null {
  if (startKey === goalKey) return tiles.get(goalKey) ?? null;
  const start = tiles.get(startKey);
  const goal = tiles.get(goalKey);
  if (!start || !goal) return goal ?? null;

  const lineDx = goal.x - start.x;
  const lineDy = goal.y - start.y;
  const lineLen = Math.hypot(lineDx, lineDy) || 1;
  // Gentle desired lateral offset in world units so flank squads stay on their bridge/flank
  const desiredShiftX = laneBias * 0.65;

  const gScore = new Map<string, number>([[startKey, 0]]);
  const fScore = new Map<string, number>([
    [startKey, hexDistance(start.q, start.r, goal.q, goal.r)],
  ]);
  const parent = new Map<string, string>();
  const closed = new Set<string>();
  const open: HexTile[] = [start];
  let found = false;

  while (open.length > 0) {
    // Pick lowest fScore node from open set (tiny map ~100 nodes => linear scan is ultra-fast)
    let bestIdx = 0;
    let bestF = fScore.get(open[0].key) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(open[i].key) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }

    const cur = open[bestIdx];
    open[bestIdx] = open[open.length - 1];
    open.pop();

    if (cur.key === goalKey) {
      found = true;
      break;
    }
    if (closed.has(cur.key)) continue;
    closed.add(cur.key);

    const curG = gScore.get(cur.key) ?? Infinity;

    for (let i = 0; i < 6; i++) {
      const dir = HEX_DIRS[i];
      const nbKey = `${cur.q + dir[0]},${cur.r + dir[1]}`;
      if (closed.has(nbKey)) continue;
      const nb = tiles.get(nbKey);
      if (!nb) continue;

      // Base step cost = 1.0 hex.
      // Tiny cross-track tie-breaker (< 0.015 per step) keeps paths straight along the axis
      // without ever overriding a genuine shorter land path around water!
      const relX = nb.x - (start.x + desiredShiftX * 0.5);
      const relY = nb.y - start.y;
      const crossTrack = Math.abs(relX * lineDy - relY * lineDx) / lineLen;
      const lateralBias =
        laneBias !== 0 && Math.sign(nb.x) !== laneBias ? 0.004 : 0;
      const tentativeG = curG + 1 + crossTrack * 0.0025 + lateralBias;

      if (tentativeG < (gScore.get(nbKey) ?? Infinity)) {
        parent.set(nbKey, cur.key);
        gScore.set(nbKey, tentativeG);
        const h = hexDistance(nb.q, nb.r, goal.q, goal.r);
        fScore.set(nbKey, tentativeG + h);
        open.push(nb);
      }
    }
  }

  if (!found) return null;

  // Backtrack from goalKey to the immediate neighbor of startKey
  let stepKey = goalKey;
  let prev = parent.get(stepKey);
  while (prev && prev !== startKey) {
    stepKey = prev;
    prev = parent.get(stepKey);
  }
  return tiles.get(stepKey) ?? null;
}
