import { UNITS } from '../data/units';
import type { BattleOutcome, BuildingState, HexTile, UnitEntity } from '../types/game';

export function computeUnitDamageById(
  attackerUnitId: UnitEntity['unitId'],
  baseAtk: number,
  defender: UnitEntity
): number {
  const atkDef = UNITS[attackerUnitId];
  const defDef = UNITS[defender.unitId];
  let dmg = baseAtk;

  if (atkDef.counterTag && atkDef.counterTag === defDef.armor && atkDef.counterMult) {
    dmg *= atkDef.counterMult;
  }
  if (atkDef.range > 1.2 && defDef.rangedResist) {
    dmg *= 1 - defDef.rangedResist;
  }
  return Math.max(1, Math.round(dmg));
}

export function computeUnitDamage(
  attacker: UnitEntity,
  defender: UnitEntity
): number {
  return computeUnitDamageById(attacker.unitId, attacker.atk, defender);
}

export function computeBuildingDamage(
  attacker: UnitEntity,
  building: BuildingState
): number {
  const atkDef = UNITS[attacker.unitId];
  let dmg = attacker.atk;
  if (atkDef.buildingDmgMult) {
    dmg *= atkDef.buildingDmgMult;
  }
  if (building.kind === 'keep' && atkDef.targetsBuildingsOnly) {
    dmg *= 1.1;
  }
  return Math.max(1, Math.round(dmg));
}

export function tryPaintTileOnEntry(
  unit: UnitEntity,
  tile: HexTile
): boolean {
  if (tile.owner === unit.owner) return false;
  // Built/revealed tiles with a surviving structure cannot be painted until the structure is destroyed
  if (tile.building && tile.building.hp > 0) return false;

  tile.owner = unit.owner;
  tile.paintAnim = 0;
  return true;
}

export function countTerritories(tiles: Map<string, HexTile>): {
  player: number;
  enemy: number;
  total: number;
} {
  let player = 0;
  let enemy = 0;
  for (const tile of tiles.values()) {
    if (tile.owner === 'player') player++;
    else if (tile.owner === 'enemy') enemy++;
  }
  return { player, enemy, total: tiles.size };
}

/**
 * Checkmate Victory Rule (GDD v2.1):
 * - Destroying Enemy Core Reactor (Keep) = Immediate Victory (like Chess Checkmate)
 * - Losing Player Core Reactor = Immediate Defeat
 * - On Timer 0:00, majority painted tiles wins (tiebreak: Keep HP % -> Gold)
 */
export function evaluateBattleOutcome(params: {
  playerKeep: BuildingState | null;
  enemyKeep: BuildingState | null;
  timeRemaining: number;
  playerTiles: number;
  enemyTiles: number;
  playerGold: number;
  aiGold: number;
}): BattleOutcome {
  if (!params.enemyKeep || params.enemyKeep.hp <= 0) {
    return 'victory_checkmate';
  }
  if (!params.playerKeep || params.playerKeep.hp <= 0) {
    return 'defeat_checkmate';
  }
  if (params.timeRemaining <= 0) {
    if (params.playerTiles > params.enemyTiles) return 'victory_territory';
    if (params.enemyTiles > params.playerTiles) return 'defeat_territory';

    const pPct = params.playerKeep.hp / Math.max(1, params.playerKeep.maxHp);
    const ePct = params.enemyKeep.hp / Math.max(1, params.enemyKeep.maxHp);
    if (pPct > ePct) return 'victory_territory';
    if (ePct > pPct) return 'defeat_territory';
    return params.playerGold >= params.aiGold ? 'victory_territory' : 'defeat_territory';
  }
  return 'ongoing';
}
