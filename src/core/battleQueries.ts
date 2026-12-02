import { BUILDING_STATS, getUnitScaledStats, UNITS } from '../data/units';
import type { HexTile, Particle, UnitEntity, UnitId } from '../types/game';
import { findNearestTileKey } from './hexMath';

export function findNearestEnemyUnit(
  units: UnitEntity[],
  x: number,
  y: number,
  owner: 'player' | 'enemy',
  maxDist: number
): UnitEntity | null {
  let best: UnitEntity | null = null;
  let bestD2 = maxDist * maxDist;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.dead || u.owner === owner) continue;
    const dx = u.x - x;
    const dy = u.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = u;
    }
  }
  return best;
}

export function findInjuredAlly(
  units: UnitEntity[],
  healer: UnitEntity,
  maxDist: number
): UnitEntity | null {
  let best: UnitEntity | null = null;
  let lowestPct = 0.96;
  const maxD2 = maxDist * maxDist;
  const hx = healer.x;
  const hy = healer.y;
  const owner = healer.owner;
  const hid = healer.id;
  for (let i = 0; i < units.length; i++) {
    const ally = units[i];
    if (ally.dead || ally.owner !== owner || ally.id === hid) continue;
    const dx = ally.x - hx;
    const dy = ally.y - hy;
    if (dx * dx + dy * dy > maxD2) continue;
    const pct = ally.hp / ally.maxHp;
    if (pct < lowestPct) {
      lowestPct = pct;
      best = ally;
    }
  }
  return best;
}

export function findNearestEnemyBuilding(
  enemyBuildings: readonly HexTile[],
  u: UnitEntity,
  maxDist: number
): HexTile | null {
  return findNearestEnemyBuildingFromPos(enemyBuildings, u.x, u.y, u.owner, maxDist);
}

export function findNearestEnemyBuildingFromPos(
  enemyBuildings: readonly HexTile[],
  x: number,
  y: number,
  owner: 'player' | 'enemy',
  maxDist: number
): HexTile | null {
  let best: HexTile | null = null;
  let bestD2 = maxDist * maxDist;
  for (let i = 0; i < enemyBuildings.length; i++) {
    const tile = enemyBuildings[i];
    if (!tile.building || tile.building.hp <= 0 || tile.building.owner === owner) continue;
    const dx = tile.x - x;
    const dy = tile.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = tile;
    }
  }
  return best;
}

export function findMarchGoal(
  enemyBuildings: readonly HexTile[],
  tiles: Map<string, HexTile>,
  u: UnitEntity,
  playerKeepKey: string,
  enemyKeepKey: string,
  allUnits?: readonly UnitEntity[]
): { tileKey: string; x: number; y: number } | null {
  const def = UNITS[u.unitId];

  // Combat units actively intercept nearby opposing troops so armies clash head-on!
  if (allUnits && !def.targetsBuildingsOnly && !def.healsAllies) {
    let bestEnemy: UnitEntity | null = null;
    let bestD2 = 4.6 * 4.6;
    for (let i = 0; i < allUnits.length; i++) {
      const e = allUnits[i];
      if (e.dead || e.owner === u.owner) continue;
      const dx = e.x - u.x;
      const dy = e.y - u.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestEnemy = e;
      }
    }
    if (bestEnemy) {
      const enemyKey = findNearestTileKey(bestEnemy.x, bestEnemy.y, tiles, 1.35);
      if (enemyKey) {
        const enemyTile = tiles.get(enemyKey)!;
        return { tileKey: enemyTile.key, x: enemyTile.x, y: enemyTile.y };
      }
    }
  }

  let bestTile: HexTile | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < enemyBuildings.length; i++) {
    const tile = enemyBuildings[i];
    if (!tile.building || tile.building.hp <= 0 || tile.building.owner === u.owner) continue;
    const dx = tile.x - u.x;
    const dy = tile.y - u.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const lanePenalty =
      u.laneBias !== 0 && Math.sign(tile.x) !== u.laneBias && tile.building.kind !== 'keep' ? 2.4 : 0;
    const score = d + lanePenalty;
    if (score < bestScore) {
      bestScore = score;
      bestTile = tile;
    }
  }
  if (bestTile) return { tileKey: bestTile.key, x: bestTile.x, y: bestTile.y };
  const fallback = tiles.get(u.owner === 'player' ? enemyKeepKey : playerKeepKey);
  return fallback ? { tileKey: fallback.key, x: fallback.x, y: fallback.y } : null;
}

export function createSquadEntities(params: {
  tile: HexTile;
  owner: 'player' | 'enemy';
  unitId: UnitId;
  unitLevel: number;
  unitRank?: number;
  barracksTier?: number;
  enemyStatMult: number;
  nextId: () => string;
  rng: () => number;
}): UnitEntity[] {
  const {
    tile,
    owner,
    unitId,
    unitLevel,
    unitRank = 0,
    barracksTier = 50,
    enemyStatMult,
    nextId,
    rng,
  } = params;
  const def = UNITS[unitId];
  const scaled = getUnitScaledStats(
    unitId,
    unitLevel,
    owner === 'player' ? unitRank : 0
  );
  const tierMult = BUILDING_STATS.barracksStatMult[barracksTier] ?? 1.0;
  const mult = (owner === 'enemy' ? enemyStatMult : 1) * tierMult;
  const laneBias = tile.x < -0.5 ? -1 : tile.x > 0.5 ? 1 : 0;

  const list: UnitEntity[] = [];
  for (let i = 0; i < def.squadSize; i++) {
    const spread = (i - (def.squadSize - 1) / 2) * 0.28;
    list.push({
      id: nextId(),
      unitId,
      owner,
      x: tile.x + spread,
      y: tile.y + (owner === 'player' ? -0.18 : 0.18),
      hp: Math.round(scaled.hp * mult),
      maxHp: Math.round(scaled.hp * mult),
      atk: Math.round(scaled.atk * mult),
      cooldown: 0.2,
      attackAnim: 0,
      hitFlash: 0,
      walkPhase: rng() * Math.PI * 2,
      facing: owner === 'player' ? -1 : 1,
      aimAngle: owner === 'player' ? -Math.PI / 2 : Math.PI / 2,
      hullAngle: owner === 'player' ? -Math.PI / 2 : Math.PI / 2,
      isMoving: false,
      laneBias,
      dead: false,
      speedBuffTimer: 0,
      attackCooldownMult: owner === 'player' ? scaled.cooldownMult : 1,
      goalTimer: 0,
    });
  }
  return list;
}

const MAX_PARTICLES = 72;

export function appendBurstParticles(
  particles: Particle[],
  x: number,
  y: number,
  color: string,
  count: number,
  kind: Particle['kind'],
  rng: () => number
): void {
  const room = MAX_PARTICLES - particles.length;
  if (room <= 0) return;
  const spawnCount = Math.min(count, room);
  for (let i = 0; i < spawnCount; i++) {
    const ang = rng() * Math.PI * 2;
    const spd = 0.6 + rng() * 1.9;
    particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 0.35,
      size: kind === 'smoke' ? 0.18 + rng() * 0.16 : 0.09 + rng() * 0.07,
      color,
      life: 0.35 + rng() * 0.25,
      maxLife: 0.6,
      kind,
    });
  }
}
