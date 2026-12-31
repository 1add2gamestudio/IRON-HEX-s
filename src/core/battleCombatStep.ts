import { BUILDING_STATS, UNITS } from '../data/units';
import type { HapticStrength } from '../platform/haptics';
import type { HexTile, Particle, Projectile, UnitEntity, UnitId } from '../types/game';
import {
  createSquadEntities,
  findInjuredAlly,
  findMarchGoal,
  findNearestEnemyBuilding,
  findNearestEnemyBuildingFromPos,
  findNearestEnemyUnit,
} from './battleQueries';
import {
  computeBuildingDamage,
  computeUnitDamage,
  computeUnitDamageById,
  tryPaintTileOnEntry,
} from './combat';
import { getMineYield } from './economy';
import { findNearestTileKey, findNextHexOnPath } from './hexMath';

const MAX_UNITS_PER_OWNER = 16;
/** Global march/chase speed multiplier (playtest: units felt too slow crossing the board). */
const UNIT_SPEED_MULT = 1.5;
/** Sight/aggro radius: engage nearest foe inside this, chase directly; beyond it, march on. */
const UNIT_AGGRO_RADIUS = 2.6;
const MAX_PROJECTILES = 72;

const RARITY_SPAWN_PRIORITY: Record<'common' | 'rare' | 'epic' | 'legendary', number> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

let spawnRoundRobinCursor = 0;

export interface BattleSimContext {
  tiles: Map<string, HexTile>;
  playerBuildings: HexTile[];
  enemyBuildings: HexTile[];
  units: UnitEntity[];
  projectiles: Projectile[];
  playerKeepKey: string;
  enemyKeepKey: string;
  unitLevels: Record<UnitId, number>;
  unitRanks: Record<UnitId, number>;
  enemyUnitLevel: number;
  enemyStatMult: number;
  rng: () => number;
  nextId: (prefix: string) => string;
  addGold: (owner: 'player' | 'enemy', amount: number) => void;
  addFloat: (x: number, y: number, text: string, color: string, scale?: number) => void;
  burst: (x: number, y: number, color: string, count: number, kind: Particle['kind']) => void;
  onSfx: (kind: 'flip' | 'coin' | 'spawn' | 'hit' | 'boom' | 'victory' | 'defeat' | 'epic_reveal') => void;
  onHaptic: (strength: HapticStrength) => void;
  onKeepDamaged: (owner: 'player' | 'enemy', dmg: number) => void;
  onBuildingDestroyed: (wasKeep: boolean, owner: 'player' | 'enemy') => void;
  onTilePainted?: () => void;
}

/**
 * When an army hits MAX_UNITS_PER_OWNER, reclaim the lowest-priority, most-rear
 * friendly unit(s) so higher-tier or newly ready barracks NEVER stall permanently
 * with a full green ring.
 */
function reclaimUnitSlotsForSpawn(
  ctx: BattleSimContext,
  owner: 'player' | 'enemy',
  neededSlots: number,
  incomingPriority: number
): number {
  const candidates: Array<{ unit: UnitEntity; priority: number; score: number }> = [];
  for (let i = 0; i < ctx.units.length; i++) {
    const u = ctx.units[i];
    if (u.dead || u.owner !== owner) continue;
    const prio = RARITY_SPAWN_PRIORITY[UNITS[u.unitId].rarity];
    if (prio > incomingPriority) continue;
    // Prefer reclaiming strictly lower rarity first, then lower HP%, then further rear units
    const hpRatio = u.hp / Math.max(1, u.maxHp);
    const rearFactor = owner === 'player' ? u.y : -u.y; // larger = further back toward own Keep
    const score = prio * 1000 + hpRatio * 120 - rearFactor * 4;
    candidates.push({ unit: u, priority: prio, score });
  }
  if (candidates.length === 0) return 0;
  candidates.sort((a, b) => a.score - b.score);

  let freed = 0;
  for (let i = 0; i < candidates.length && freed < neededSlots; i++) {
    candidates[i].unit.dead = true;
    freed++;
  }
  return freed;
}

export function stepBuildings(ctx: BattleSimContext, dt: number, isOverclock: boolean): void {
  let playerUnitCount = 0;
  let enemyUnitCount = 0;
  for (let i = 0; i < ctx.units.length; i++) {
    const u = ctx.units[i];
    if (u.dead) continue;
    if (u.owner === 'player') playerUnitCount++;
    else enemyUnitCount++;
  }

  const processList = (list: HexTile[], opposingBuildings: HexTile[]) => {
    const readyBarracks: Array<{ tile: HexTile; priority: number; tier: number; idx: number }> = [];

    for (let i = 0; i < list.length; i++) {
      const tile = list[i];
      const b = tile.building;
      if (!b || b.hp <= 0) continue;

      b.timer += dt;
      if (b.kind === 'mine' && b.timer >= b.interval) {
        b.timer -= b.interval;
        const yieldGold = getMineYield(b.tier, isOverclock);
        ctx.addGold(b.owner, yieldGold);
        if (b.owner === 'player') {
          ctx.addFloat(tile.x, tile.y - 0.52, `+${yieldGold}g`, '#FEF08A', 1.24);
          ctx.burst(tile.x, tile.y - 0.22, '#FACC15', 5, 'spark');
          ctx.onSfx('coin');
        }
      } else if (b.kind === 'barracks' && b.timer >= b.interval && b.unitId) {
        const prio = RARITY_SPAWN_PRIORITY[UNITS[b.unitId].rarity];
        readyBarracks.push({ tile, priority: prio, tier: b.tier, idx: i });
      } else if (b.kind === 'tower') {
        const targetUnit = findNearestEnemyUnit(ctx.units, tile.x, tile.y, b.owner, BUILDING_STATS.towerRange);
        const targetTile = targetUnit
          ? null
          : findNearestEnemyBuildingFromPos(opposingBuildings, tile.x, tile.y, b.owner, BUILDING_STATS.towerRange);
        const tx = targetUnit ? targetUnit.x : targetTile?.x;
        const ty = targetUnit ? targetUnit.y : targetTile?.y;

        const defaultAngle = b.owner === 'player' ? -Math.PI / 2 : Math.PI / 2;
        const desiredAngle = tx !== undefined && ty !== undefined ? Math.atan2(ty - tile.y, tx - tile.x) : defaultAngle;
        const curAngle = b.aimAngle ?? defaultAngle;
        let diff = desiredAngle - curAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = (tx !== undefined ? 10.5 : 2.6) * dt;
        b.aimAngle = Math.abs(diff) <= maxTurn ? desiredAngle : curAngle + Math.sign(diff) * maxTurn;

        if (b.timer >= b.interval && tx !== undefined && ty !== undefined) {
          b.timer = 0;
          const fireAngle = Math.atan2(ty - tile.y, tx - tile.x);
          b.aimAngle = fireAngle;
          b.recoil = 1;
          const dmg = Math.round(BUILDING_STATS.towerAtk * (b.owner === 'enemy' ? ctx.enemyStatMult : 1));
          const muzzleX = tile.x + Math.cos(fireAngle) * 0.44;
          const muzzleY = tile.y - 0.18 + Math.sin(fireAngle) * 0.44;
          const shotDist = Math.sqrt((tx - muzzleX) * (tx - muzzleX) + (ty - muzzleY) * (ty - muzzleY));
          if (ctx.projectiles.length < MAX_PROJECTILES) {
            ctx.projectiles.push({
              id: ctx.nextId('p'),
              owner: b.owner,
              x: muzzleX,
              y: muzzleY,
              startX: muzzleX,
              startY: muzzleY,
              targetX: tx,
              targetY: ty,
              progress: 0,
              duration: Math.min(0.42, 0.16 + shotDist * 0.038),
              damage: dmg,
              kind: 'cannon',
              splashRadius: BUILDING_STATS.towerSplashRadius,
              buildingDmgMult: 0.85,
              targetUnitId: targetUnit?.id,
              targetTileKey: targetTile?.key,
            });
          } else if (targetUnit) {
            damageUnit(ctx, targetUnit, dmg);
          } else if (targetTile) {
            damageBuilding(ctx, targetTile, Math.round(dmg * 0.85));
          }
        }
      } else if (b.kind === 'keep' && b.timer >= b.interval) {
        const target = findNearestEnemyUnit(ctx.units, tile.x, tile.y, b.owner, BUILDING_STATS.keepRange);
        if (target) {
          b.timer = 0;
          const dmg = Math.round(BUILDING_STATS.keepAtk * (b.owner === 'enemy' ? ctx.enemyStatMult : 1));
          if (ctx.projectiles.length < MAX_PROJECTILES) {
            ctx.projectiles.push({
              id: ctx.nextId('p'),
              owner: b.owner,
              x: tile.x,
              y: tile.y - 0.25,
              startX: tile.x,
              startY: tile.y - 0.25,
              targetX: target.x,
              targetY: target.y,
              progress: 0,
              duration: 0.22,
              damage: dmg,
              kind: 'rivet',
              splashRadius: 0,
              buildingDmgMult: 1,
              targetUnitId: target.id,
            });
          } else {
            damageUnit(ctx, target, dmg);
          }
        }
      }
    }

    if (readyBarracks.length > 0) {
      const listLen = Math.max(1, list.length);
      const rrOffset = spawnRoundRobinCursor % listLen;
      readyBarracks.sort((a, b) => {
        if (b.priority !== a.priority) return b.priority - a.priority;
        if (b.tier !== a.tier) return b.tier - a.tier;
        const ra = (a.idx - rrOffset + listLen) % listLen;
        const rb = (b.idx - rrOffset + listLen) % listLen;
        return ra - rb;
      });

      for (let r = 0; r < readyBarracks.length; r++) {
        const entry = readyBarracks[r];
        const tile = entry.tile;
        const b = tile.building;
        if (!b || !b.unitId || b.hp <= 0) continue;

        const isPlayer = b.owner === 'player';
        const squadSize = UNITS[b.unitId].squadSize;
        let curCount = isPlayer ? playerUnitCount : enemyUnitCount;

        if (curCount + squadSize > MAX_UNITS_PER_OWNER) {
          const needed = curCount + squadSize - MAX_UNITS_PER_OWNER;
          const freed = reclaimUnitSlotsForSpawn(ctx, b.owner, needed, entry.priority);
          if (freed > 0) {
            if (isPlayer) playerUnitCount -= freed;
            else enemyUnitCount -= freed;
            curCount -= freed;
          }
          if (curCount >= MAX_UNITS_PER_OWNER) {
            // Only pauses if the entire cap is filled exclusively by strictly higher-rarity units
            b.timer = b.interval;
            continue;
          }
        }

        b.timer = Math.max(0, b.timer - b.interval);
        if (b.timer >= b.interval) b.timer = 0;

        const spawned = createSquadEntities({
          tile,
          owner: b.owner,
          unitId: b.unitId,
          unitLevel: isPlayer ? ctx.unitLevels[b.unitId] ?? 1 : ctx.enemyUnitLevel,
          unitRank: isPlayer ? ctx.unitRanks[b.unitId] ?? 0 : 0,
          barracksTier: b.tier,
          enemyStatMult: ctx.enemyStatMult,
          nextId: () => ctx.nextId('u'),
          rng: ctx.rng,
        });
        for (let s = 0; s < spawned.length; s++) {
          ctx.units.push(spawned[s]);
        }
        if (isPlayer) {
          playerUnitCount += spawned.length;
          const rarity = UNITS[b.unitId].rarity;
          if (rarity === 'epic' || rarity === 'legendary') {
            const isLeg = rarity === 'legendary';
            ctx.burst(tile.x, tile.y, isLeg ? '#FACC15' : '#C084FC', 1, 'ring');
            ctx.burst(tile.x, tile.y, isLeg ? '#FEF08A' : '#E9D5FF', isLeg ? 6 : 4, 'spark');
          }
          ctx.onSfx('spawn');
        } else {
          enemyUnitCount += spawned.length;
        }
        spawnRoundRobinCursor = (spawnRoundRobinCursor + 1) % 100000;
      }
    }
  };

  processList(ctx.playerBuildings, ctx.enemyBuildings);
  processList(ctx.enemyBuildings, ctx.playerBuildings);
}

function steerAngle(current: number, target: number, maxStep: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= maxStep ? target : current + Math.sign(diff) * maxStep;
}

export function stepUnits(ctx: BattleSimContext, dt: number): void {
  const units = ctx.units;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.dead) continue;
    const def = UNITS[u.unitId];
    const defaultAngle = u.owner === 'player' ? -Math.PI / 2 : Math.PI / 2;
    if (u.aimAngle === undefined) u.aimAngle = defaultAngle;
    if (u.hullAngle === undefined) u.hullAngle = defaultAngle;
    if (u.cooldown > 0) u.cooldown = Math.max(0, u.cooldown - dt);
    if (u.attackAnim > 0) u.attackAnim = Math.max(0, u.attackAnim - dt * 3.6);
    if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt * 6);
    if (u.speedBuffTimer > 0) u.speedBuffTimer = Math.max(0, u.speedBuffTimer - dt);

    if (def.healsAllies) {
      const ally = findInjuredAlly(units, u, def.range);
      if (ally) {
        u.isMoving = false;
        const healAng = Math.atan2(ally.y - u.y, ally.x - u.x);
        u.aimAngle = steerAngle(u.aimAngle, healAng, 12 * dt);
        if (u.cooldown <= 0) {
          u.cooldown = def.attackCooldown * (u.attackCooldownMult ?? 1);
          u.attackAnim = 1;
          const healColor = def.holyHeal ? '#FDE047' : def.healSpeedBuffSec ? '#2DD4BF' : '#34D399';
          if (ctx.projectiles.length < MAX_PROJECTILES) {
            ctx.projectiles.push({
              id: ctx.nextId('p'),
              owner: u.owner,
              x: u.x,
              y: u.y - 0.16,
              startX: u.x,
              startY: u.y - 0.16,
              targetX: ally.x,
              targetY: ally.y - 0.1,
              progress: 0,
              duration: 0.22,
              damage: def.holyHeal ? 2 : def.healSpeedBuffSec ? 1 : 0,
              kind: 'heal',
              splashRadius: def.healSplashRadius ?? 0,
              buildingDmgMult: 0,
            });
          }

          if (def.healSplashRadius && def.healSplashRadius > 0) {
            const splashR2 = def.healSplashRadius * def.healSplashRadius;
            ctx.burst(ally.x, ally.y, healColor, 1, 'ring');
            ctx.burst(ally.x, ally.y, healColor, 3, 'spark');
            for (let j = 0; j < units.length; j++) {
              const cand = units[j];
              if (cand.dead || cand.owner !== u.owner || cand.hp >= cand.maxHp) continue;
              const dx = cand.x - ally.x;
              const dy = cand.y - ally.y;
              if (dx * dx + dy * dy <= splashR2) {
                cand.hp = Math.min(cand.maxHp, cand.hp + u.atk);
                if (def.healSpeedBuffSec) {
                  cand.speedBuffTimer = Math.max(cand.speedBuffTimer, def.healSpeedBuffSec);
                }
                ctx.addFloat(cand.x, cand.y - 0.3, `+${u.atk}`, healColor, def.holyHeal ? 0.92 : 0.8);
              }
            }
          } else {
            ally.hp = Math.min(ally.maxHp, ally.hp + u.atk);
            if (def.healSpeedBuffSec) {
              ally.speedBuffTimer = Math.max(ally.speedBuffTimer, def.healSpeedBuffSec);
            }
            ctx.burst(ally.x, ally.y, healColor, 2, 'spark');
            ctx.addFloat(ally.x, ally.y - 0.3, `+${u.atk}`, healColor, 0.8);
          }
        }
        continue;
      }
    }

    const opposingBuildings = u.owner === 'player' ? ctx.enemyBuildings : ctx.playerBuildings;
    const attackRange = def.range + 0.12;
    const enemyUnit = def.targetsBuildingsOnly
      ? null
      : findNearestEnemyUnit(units, u.x, u.y, u.owner, Math.max(attackRange, UNIT_AGGRO_RADIUS));

    if (enemyUnit && Math.hypot(enemyUnit.x - u.x, enemyUnit.y - u.y) > attackRange) {
      // Chase the acquired foe directly (not via hex waypoints) until in range.
      const dx = enemyUnit.x - u.x;
      const dy = enemyUnit.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      const spd = def.speed * UNIT_SPEED_MULT * (u.speedBuffTimer > 0 ? 1.25 : 1);
      const step = Math.min(spd * dt, dist - def.range * 0.8);
      if (step > 0) {
        const nx = u.x + (dx / dist) * step;
        const ny = u.y + (dy / dist) * step;
        if (findNearestTileKey(nx, ny, ctx.tiles, 0.96)) {
          u.x = nx;
          u.y = ny;
        }
      }
      u.isMoving = true;
      const chaseAng = Math.atan2(dy, dx);
      u.hullAngle = steerAngle(u.hullAngle, chaseAng, 8.5 * dt);
      u.aimAngle = steerAngle(u.aimAngle, chaseAng, 9.5 * dt);
      u.walkPhase += dt * (6.2 + spd * 5.8);
      u.facing = u.owner === 'player'
        ? Math.sin(u.hullAngle) <= 0.28 ? -1 : 1
        : Math.sin(u.hullAngle) >= -0.28 ? 1 : -1;
      continue;
    }

    if (enemyUnit) {
      u.isMoving = false;
      const targetAng = Math.atan2(enemyUnit.y - u.y, enemyUnit.x - u.x);
      u.aimAngle = steerAngle(u.aimAngle, targetAng, 12 * dt);
      u.facing = u.owner === 'player'
        ? Math.sin(u.aimAngle) <= 0.35 ? -1 : 1
        : Math.sin(u.aimAngle) >= -0.35 ? 1 : -1;
      if (u.cooldown <= 0) performUnitAttack(ctx, u, enemyUnit, null);
      continue;
    }

    const enemyBldgTile = findNearestEnemyBuilding(opposingBuildings, u, def.range + 0.52);
    if (enemyBldgTile) {
      u.isMoving = false;
      const targetAng = Math.atan2(enemyBldgTile.y - u.y, enemyBldgTile.x - u.x);
      u.aimAngle = steerAngle(u.aimAngle, targetAng, 12 * dt);
      u.facing = u.owner === 'player'
        ? Math.sin(u.aimAngle) <= 0.35 ? -1 : 1
        : Math.sin(u.aimAngle) >= -0.35 ? 1 : -1;
      if (u.cooldown <= 0) performUnitAttack(ctx, u, null, enemyBldgTile);
      continue;
    }

    advanceUnitAndPaint(ctx, u, opposingBuildings, dt);
  }
}

function advanceUnitAndPaint(
  ctx: BattleSimContext,
  u: UnitEntity,
  opposingBuildings: readonly HexTile[],
  dt: number
): void {
  const def = UNITS[u.unitId];
  const curTileKey = findNearestTileKey(u.x, u.y, ctx.tiles, 1.45);
  u.goalTimer = (u.goalTimer ?? 0) - dt;

  const reachedWaypoint =
    u.waypointX !== undefined &&
    u.waypointY !== undefined &&
    (u.waypointX - u.x) * (u.waypointX - u.x) + (u.waypointY - u.y) * (u.waypointY - u.y) <= 0.14;

  if (u.goalTimer <= 0 || u.waypointX === undefined || u.waypointY === undefined || reachedWaypoint) {
    const goal = findMarchGoal(
      opposingBuildings,
      ctx.tiles,
      u,
      ctx.playerKeepKey,
      ctx.enemyKeepKey,
      ctx.units
    );
    if (!goal) return;
    u.goalX = goal.x;
    u.goalY = goal.y;
    u.goalTimer = 0.28;

    if (curTileKey) {
      const nextHex = findNextHexOnPath(curTileKey, goal.tileKey, ctx.tiles, u.laneBias);
      if (nextHex) {
        // Keep tiny deterministic spread strictly inside the hex inradius so units stay on land
        const spreadAngle = (u.id.charCodeAt(u.id.length - 1) % 6) * (Math.PI / 3);
        const spreadR = nextHex.key === goal.tileKey ? 0.12 : 0.24;
        u.waypointTileKey = nextHex.key;
        u.waypointX = nextHex.x + Math.cos(spreadAngle) * spreadR;
        u.waypointY = nextHex.y + Math.sin(spreadAngle) * spreadR;
      } else {
        const curHex = ctx.tiles.get(curTileKey);
        if (curHex) {
          u.waypointTileKey = curHex.key;
          u.waypointX = curHex.x;
          u.waypointY = curHex.y;
        }
      }
    } else {
      u.waypointX = goal.x;
      u.waypointY = goal.y;
    }
  }

  const tx = u.waypointX ?? u.goalX;
  const ty = u.waypointY ?? u.goalY;
  if (tx === undefined || ty === undefined) return;

  const dx = tx - u.x;
  const dy = ty - u.y;
  const distSq = dx * dx + dy * dy;
  if (distSq > 0.0025) {
    const dist = Math.sqrt(distSq);
    const spd = def.speed * UNIT_SPEED_MULT * (u.speedBuffTimer > 0 ? 1.25 : 1);
    const nx = u.x + (dx / dist) * spd * dt;
    const ny = u.y + (dy / dist) * spd * dt;

    // Strict land guard: never allow stepping onto open water
    const nextLandKey = findNearestTileKey(nx, ny, ctx.tiles, 0.96);
    if (nextLandKey) {
      u.x = nx;
      u.y = ny;
    } else if (curTileKey) {
      const safeHex = ctx.tiles.get(curTileKey);
      if (safeHex) {
        const sdx = safeHex.x - u.x;
        const sdy = safeHex.y - u.y;
        const sDist = Math.hypot(sdx, sdy) || 1;
        u.x += (sdx / sDist) * spd * dt;
        u.y += (sdy / sDist) * spd * dt;
        u.goalTimer = 0;
      }
    }
    u.isMoving = true;
    const moveAng = Math.atan2(dy, dx);
    const curHull = u.hullAngle ?? (u.owner === 'player' ? -Math.PI / 2 : Math.PI / 2);
    const curAim = u.aimAngle ?? curHull;
    u.hullAngle = steerAngle(curHull, moveAng, 8.5 * dt);
    u.aimAngle = steerAngle(curAim, moveAng, 9.5 * dt);
    u.walkPhase += dt * (6.2 + spd * 5.8);
    // Keep player units consistently in rear view when advancing north, enemy units in front view advancing south
    u.facing =
      u.owner === 'player'
        ? Math.sin(u.hullAngle) <= 0.28 ? -1 : 1
        : Math.sin(u.hullAngle) >= -0.28 ? 1 : -1;
  } else {
    u.isMoving = false;
    u.goalTimer = 0;
  }

  const tileKey = findNearestTileKey(u.x, u.y, ctx.tiles, 0.92);
  if (tileKey) {
    const stepped = ctx.tiles.get(tileKey)!;
    if (tryPaintTileOnEntry(u, stepped)) {
      ctx.onTilePainted?.();
      if (u.owner === 'player') {
        ctx.burst(stepped.x, stepped.y, '#4FA85A', 4, 'spark');
      }
    }
  }
}

function performUnitAttack(
  ctx: BattleSimContext,
  u: UnitEntity,
  targetUnit: UnitEntity | null,
  targetTile: HexTile | null
): void {
  const def = UNITS[u.unitId];
  u.cooldown = def.attackCooldown * (u.attackCooldownMult ?? 1);
  u.attackAnim = 1;

  if (def.range > 1.2) {
    const tx = targetUnit ? targetUnit.x : targetTile!.x;
    const ty = targetUnit ? targetUnit.y : targetTile!.y;
    const kind =
      u.unitId === 'ironclad_mortar'
        ? 'shell'
        : u.unitId === 'cinder_trooper' || u.unitId === 'ash_inquisitor'
          ? 'flame'
          : u.unitId === 'voltaic_sniper'
            ? 'arc'
            : 'rivet';
    if (ctx.projectiles.length < MAX_PROJECTILES) {
      ctx.projectiles.push({
        id: ctx.nextId('p'),
        owner: u.owner,
        x: u.x,
        y: u.y - 0.15,
        startX: u.x,
        startY: u.y - 0.15,
        targetX: tx,
        targetY: ty,
        progress: 0,
        duration: kind === 'shell' ? 0.45 : 0.2,
        damage: u.atk,
        kind,
        splashRadius: def.splashRadius ?? 0,
        buildingDmgMult: def.buildingDmgMult ?? 1,
        targetUnitId: targetUnit?.id,
        targetTileKey: targetTile?.key,
        sourceUnitId: u.unitId,
        sourceEntityId: u.id,
      });
      return;
    }
  }

  if (targetUnit) {
    damageUnit(ctx, targetUnit, computeUnitDamage(u, targetUnit), u);
  } else if (targetTile?.building) {
    damageBuilding(ctx, targetTile, computeBuildingDamage(u, targetTile.building));
  }
}

export function stepProjectiles(ctx: BattleSimContext, dt: number): void {
  for (let i = ctx.projectiles.length - 1; i >= 0; i--) {
    const p = ctx.projectiles[i];
    p.progress += dt / p.duration;
    const t = Math.min(1, p.progress);
    p.x = p.startX + (p.targetX - p.startX) * t;
    p.y =
      p.startY +
      (p.targetY - p.startY) * t -
      (p.kind === 'shell' ? Math.sin(t * Math.PI) * 1.4 : 0);

    if (p.progress >= 1) {
      resolveProjectileHit(ctx, p);
      ctx.projectiles.splice(i, 1);
    }
  }
}

function resolveProjectileHit(ctx: BattleSimContext, p: Projectile): void {
  if (p.kind === 'heal') return;
  const killer = p.sourceEntityId
    ? ctx.units.find((cand) => cand.id === p.sourceEntityId && !cand.dead)
    : undefined;
  const calcUnitDmg = (target: UnitEntity): number =>
    p.sourceUnitId ? computeUnitDamageById(p.sourceUnitId, p.damage, target) : p.damage;

  if (p.splashRadius > 0) {
    const isFlame = p.kind === 'flame';
    const splashR2 = p.splashRadius * p.splashRadius;
    ctx.burst(p.targetX, p.targetY, isFlame ? '#FB923C' : '#FACC15', 1, 'ring');
    ctx.burst(p.targetX, p.targetY, isFlame ? '#F97316' : '#E2E8F0', isFlame ? 4 : 5, 'smoke');
    ctx.burst(p.targetX, p.targetY, isFlame ? '#FEF08A' : '#FB923C', 3, 'spark');
    for (let i = 0; i < ctx.units.length; i++) {
      const u = ctx.units[i];
      if (u.dead || u.owner === p.owner) continue;
      const dx = u.x - p.targetX;
      const dy = u.y - p.targetY;
      if (dx * dx + dy * dy <= splashR2) {
        damageUnit(ctx, u, calcUnitDmg(u), killer);
      }
    }
    if (p.targetTileKey) {
      const tile = ctx.tiles.get(p.targetTileKey);
      if (tile?.building && tile.building.owner !== p.owner) {
        damageBuilding(ctx, tile, Math.round(p.damage * p.buildingDmgMult));
      }
    }
    return;
  }

  if (p.kind === 'arc') {
    ctx.burst(p.targetX, p.targetY, '#38BDF8', 3, 'spark');
  } else if (p.kind === 'cannon') {
    ctx.burst(p.targetX, p.targetY, '#FACC15', 3, 'spark');
    ctx.burst(p.targetX, p.targetY, '#64748B', 1, 'smoke');
  } else if (p.kind === 'rivet') {
    ctx.burst(p.targetX, p.targetY, '#FDE68A', 2, 'spark');
  }

  if (p.targetUnitId) {
    for (let i = 0; i < ctx.units.length; i++) {
      const u = ctx.units[i];
      if (u.id === p.targetUnitId && !u.dead) {
        damageUnit(ctx, u, calcUnitDmg(u), killer);
        break;
      }
    }
  } else if (p.targetTileKey) {
    const tile = ctx.tiles.get(p.targetTileKey);
    if (tile?.building && tile.building.owner !== p.owner) {
      damageBuilding(ctx, tile, Math.round(p.damage * p.buildingDmgMult));
    }
  }
}

function damageUnit(ctx: BattleSimContext, target: UnitEntity, dmg: number, killer?: UnitEntity): void {
  target.hp -= dmg;
  target.hitFlash = 1;
  if (dmg >= 28 || target.hp <= 0) {
    ctx.addFloat(target.x, target.y - 0.35, `-${dmg}`, '#FCA5A5', dmg >= 40 ? 1.0 : 0.8);
  }
  if (target.hp > 0 || target.dead) return;

  target.dead = true;
  ctx.burst(target.x, target.y, '#94A3B8', 4, 'smoke');
  ctx.burst(target.x, target.y, '#D4AF5A', 2, 'cog');
  if (!killer) return;

  const kDef = UNITS[killer.unitId];
  if (kDef.healOnKillPct) {
    killer.hp = Math.min(killer.maxHp, killer.hp + Math.round(killer.maxHp * kDef.healOnKillPct));
    const buffR2 = 1.8 * 1.8;
    for (let i = 0; i < ctx.units.length; i++) {
      const ally = ctx.units[i];
      if (ally.dead || ally.owner !== killer.owner) continue;
      const dx = ally.x - killer.x;
      const dy = ally.y - killer.y;
      if (dx * dx + dy * dy < buffR2) {
        ally.speedBuffTimer = 2.5;
      }
    }
  }
}

function damageBuilding(ctx: BattleSimContext, tile: HexTile, dmg: number): void {
  const b = tile.building;
  if (!b || b.hp <= 0 || dmg <= 0) return;
  b.hp -= dmg;
  b.hitFlash = 1;
  if (b.kind === 'keep') {
    ctx.onKeepDamaged(b.owner, dmg);
  }
  ctx.addFloat(tile.x, tile.y - 0.45, `-${dmg}`, '#FDBA74', b.kind === 'keep' ? 1.05 : 0.85);
  ctx.onSfx('hit');

  if (b.hp <= 0) {
    b.hp = 0;
    const wasKeep = b.kind === 'keep';
    ctx.burst(tile.x, tile.y, '#F97316', wasKeep ? 20 : 10, 'smoke');
    ctx.burst(tile.x, tile.y, '#FAD02C', wasKeep ? 12 : 6, 'cog');
    if (!wasKeep) {
      if (b.owner === 'enemy') {
        ctx.addGold('player', 12);
        ctx.burst(tile.x, tile.y, '#FACC15', 1, 'ring');
        ctx.addFloat(tile.x, tile.y - 0.65, '+12g BREACH!', '#FDE047', 1.15);
      }
      tile.building = null;
      // Destroyed plots immediately revert to unsealed buildable sites so connected territory can rebuild infinitely
      tile.revealed = false;
      if (tile.intent === 'mystery') {
        tile.intent = 'barracks';
        tile.cost = 50;
      }
    }
    ctx.onBuildingDestroyed(wasKeep, b.owner);
  }
}
