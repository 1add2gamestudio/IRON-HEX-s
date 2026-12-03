import type { HexTile, UnitEntity } from '../types/game';
import { getConnectedOwnerKeys, isFrontierBuildableTile, worldDistance } from './hexMath';

export interface AiDecisionParams {
  tiles: Map<string, HexTile>;
  units: UnitEntity[];
  aiGold: number;
  elapsedSec: number;
  stageId: number;
  enemyKeepKey: string;
  enemyKeepTile: HexTile | null;
}

export function getAdaptiveAiModifiers(consecutiveLosses: number): {
  cooldownMult: number;
  statMult: number;
} {
  if (consecutiveLosses >= 3) {
    return { cooldownMult: 1.25, statMult: 0.92 };
  }
  if (consecutiveLosses === 2) {
    return { cooldownMult: 1.12, statMult: 1.0 };
  }
  return { cooldownMult: 1.0, statMult: 1.0 };
}

export function chooseAiFlipTarget(params: AiDecisionParams): HexTile | null {
  const { tiles, units, aiGold, elapsedSec, stageId, enemyKeepKey, enemyKeepTile } = params;
  const connected = getConnectedOwnerKeys(enemyKeepKey, tiles, 'enemy');
  const candidates: Array<{ tile: HexTile; score: number }> = [];

  const keepThreatened =
    enemyKeepTile !== null &&
    units.some(
      (u) =>
        !u.dead &&
        u.owner === 'player' &&
        worldDistance(u.x, u.y, enemyKeepTile.x, enemyKeepTile.y) < 6.2
    );

  let aiMines = 0;
  let aiBarracks = 0;
  for (const tile of tiles.values()) {
    if (tile.building && tile.building.owner === 'enemy' && tile.building.hp > 0) {
      if (tile.building.kind === 'mine') aiMines++;
      else if (tile.building.kind === 'barracks') aiBarracks++;
    }
  }

  let aiLeftUnits = 0;
  let aiRightUnits = 0;
  let playerPushLeft = 0;
  let playerPushRight = 0;
  for (const u of units) {
    if (u.dead) continue;
    if (u.owner === 'enemy') {
      if (u.x < 0) aiLeftUnits++;
      else aiRightUnits++;
    } else if (u.y < 1.5) {
      if (u.x < 0) playerPushLeft++;
      else playerPushRight++;
    }
  }

  for (const tile of tiles.values()) {
    if (tile.cost > aiGold) continue;
    if (!isFrontierBuildableTile(tile, tiles, connected, 'enemy')) continue;

    // Avoid building fragile structures right on top of a hostile player squad
    const hostileRightOnTile = units.some(
      (u) => !u.dead && u.owner === 'player' && worldDistance(u.x, u.y, tile.x, tile.y) < 1.8
    );

    let score = 20;
    if (hostileRightOnTile) score -= 55;

    if (tile.fixedMine && aiMines < 2 && tile.r <= -4) {
      score += 135;
    } else if (tile.intent === 'mine') {
      const needEconomy = aiMines < (stageId >= 5 ? 3 : 2) && elapsedSec < 105;
      score += needEconomy ? 96 : 48;
      if (tile.cost >= 100) score += 14;
      // Strongly prefer safer backline mines over exposed midline mines
      score += Math.max(0, -tile.r - 2) * 8;
    } else if (tile.intent === 'tower') {
      score += keepThreatened ? 124 : 52;
      if (playerPushLeft > playerPushRight && tile.x < 0) score += 28;
      if (playerPushRight > playerPushLeft && tile.x >= 0) score += 28;
      if (tile.r <= -4) score += 14;
    } else if (tile.intent === 'barracks') {
      score += aiBarracks < 2 ? 96 : 70;
      if (tile.cost >= 250) score += 36;
      else if (tile.cost >= 100) score += 22;

      if (playerPushLeft > aiLeftUnits && tile.x < 0) score += 28;
      if (playerPushRight > aiRightUnits && tile.x >= 0) score += 28;
      if (stageId >= 4) {
        const isWeakLeft = aiLeftUnits < aiRightUnits && tile.x < 0;
        const isWeakRight = aiRightUnits < aiLeftUnits && tile.x >= 0;
        if (isWeakLeft || isWeakRight) score += 18;
      }
      // Prefer mid-backline barracks early (-6..-3), pushing forward as army establishes control
      if (elapsedSec < 35) {
        score += Math.max(0, -tile.r - 2) * 5;
      } else {
        score += Math.max(0, 7 - Math.abs(tile.r + 2)) * 3.5;
      }
    } else if (tile.intent === 'mystery') {
      score += aiGold >= 150 ? 22 : 4;
    }

    if (keepThreatened) {
      score += Math.max(0, -tile.r) * 4.5;
    }
    candidates.push({ tile, score });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].tile;
}
