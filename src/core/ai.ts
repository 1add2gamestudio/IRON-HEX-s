import type { HexTile, UnitEntity } from '../types/game';
import { isAdjacentToOwner, worldDistance } from './hexMath';

export interface AiDecisionParams {
  tiles: Map<string, HexTile>;
  units: UnitEntity[];
  aiGold: number;
  elapsedSec: number;
  stageId: number;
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
  const { tiles, units, aiGold, elapsedSec, stageId, enemyKeepTile } = params;
  const candidates: Array<{ tile: HexTile; score: number }> = [];

  const keepThreatened =
    enemyKeepTile !== null &&
    units.some(
      (u) =>
        !u.dead &&
        u.owner === 'player' &&
        worldDistance(u.x, u.y, enemyKeepTile.x, enemyKeepTile.y) < 5.6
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
      // Player troops pushing into northern/mid battlefield
      if (u.x < 0) playerPushLeft++;
      else playerPushRight++;
    }
  }

  for (const tile of tiles.values()) {
    if (tile.revealed || tile.cost > aiGold) continue;
    if (!isAdjacentToOwner(tile, tiles, 'enemy')) continue;

    let score = 20;

    if (tile.fixedMine && aiMines < 2) {
      score += 130;
    } else if (tile.intent === 'mine') {
      const needEconomy = aiMines < (stageId >= 5 ? 3 : 2) && elapsedSec < 95;
      score += needEconomy ? 96 : 52;
      if (tile.cost >= 100) score += 16;
    } else if (tile.intent === 'tower') {
      score += keepThreatened ? 118 : 50;
      if (playerPushLeft > playerPushRight && tile.x < 0) score += 26;
      if (playerPushRight > playerPushLeft && tile.x >= 0) score += 26;
    } else if (tile.intent === 'barracks') {
      score += aiBarracks < 2 ? 92 : 68;
      if (tile.cost >= 250) score += 34;
      else if (tile.cost >= 100) score += 22;

      // Reinforce threatened or weaker flank
      if (playerPushLeft > aiLeftUnits && tile.x < 0) score += 28;
      if (playerPushRight > aiRightUnits && tile.x >= 0) score += 28;
      if (stageId >= 4) {
        const isWeakLeft = aiLeftUnits < aiRightUnits && tile.x < 0;
        const isWeakRight = aiRightUnits < aiLeftUnits && tile.x >= 0;
        if (isWeakLeft || isWeakRight) score += 18;
      }
    } else if (tile.intent === 'mystery') {
      score += aiGold >= 140 ? 28 : 6;
    }

    // Push forward toward contested midline while protecting Keep when threatened
    if (keepThreatened) {
      score += Math.max(0, -tile.r) * 3;
    } else {
      score += Math.max(0, 8 - Math.abs(tile.r)) * 2.6;
    }
    candidates.push({ tile, score });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].tile;
}
