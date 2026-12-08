import type { BattleCgTier, BattleSnapshot } from '../types/game';

export interface ResolvedBattleCg {
  tier: BattleCgTier;
  isVictory: boolean;
  isCheckmate: boolean;
  lossPct: number;
  isUnscathed: boolean;
  playerTerritoryPct: number;
  enemyTerritoryPct: number;
}

/**
 * Resolves Victory/Defeat CG tier cleanly from outcome & Keep integrity:
 * - Victory CG III: Enemy Core shattered while Player Core is unscathed (100% HP)
 * - Victory CG II: Enemy Core shattered after Player Core took damage
 * - Victory CG I: Both Cores intact, won by Territory when timer expires
 * - Defeat CG III: Player Core shattered while Enemy Core is unscathed (100% HP)
 * - Defeat CG II: Player Core shattered after Enemy Core took damage
 * - Defeat CG I: Both Cores intact, lost by Territory when timer expires
 */
export function resolveBattleCgTier(snap: BattleSnapshot): ResolvedBattleCg {
  const isVictory =
    snap.outcome === 'victory_checkmate' || snap.outcome === 'victory_territory';
  const total = Math.max(1, snap.playerTileCount + snap.enemyTileCount);
  const playerTerritoryPct = Math.round((snap.playerTileCount / total) * 100);
  const enemyTerritoryPct = 100 - playerTerritoryPct;

  if (isVictory) {
    const isCheckmate = snap.outcome === 'victory_checkmate';
    const rawLossPct =
      snap.playerKeepMaxHp > 0
        ? Math.max(0, ((snap.playerKeepMaxHp - snap.playerKeepHp) / snap.playerKeepMaxHp) * 100)
        : 0;
    const isUnscathed = !snap.playerKeepEverDamaged && snap.playerKeepHp >= snap.playerKeepMaxHp;
    const lossPct = isUnscathed ? 0 : Math.max(1, Math.min(100, Math.round(rawLossPct)));

    const tier: BattleCgTier = isCheckmate
      ? isUnscathed
        ? 'victory_3'
        : 'victory_2'
      : 'victory_1';

    return {
      tier,
      isVictory: true,
      isCheckmate,
      lossPct,
      isUnscathed,
      playerTerritoryPct,
      enemyTerritoryPct,
    };
  }

  const isCheckmate = snap.outcome === 'defeat_checkmate';
  const rawEnemyLossPct =
    snap.enemyKeepMaxHp > 0
      ? Math.max(0, ((snap.enemyKeepMaxHp - snap.enemyKeepHp) / snap.enemyKeepMaxHp) * 100)
      : 0;
  const enemyUnscathed = !snap.enemyKeepEverDamaged && snap.enemyKeepHp >= snap.enemyKeepMaxHp;
  const lossPct = enemyUnscathed ? 0 : Math.max(1, Math.min(100, Math.round(rawEnemyLossPct)));

  const tier: BattleCgTier = isCheckmate
    ? enemyUnscathed
      ? 'defeat_3'
      : 'defeat_2'
    : 'defeat_1';

  return {
    tier,
    isVictory: false,
    isCheckmate,
    lossPct,
    isUnscathed: enemyUnscathed,
    playerTerritoryPct,
    enemyTerritoryPct,
  };
}
