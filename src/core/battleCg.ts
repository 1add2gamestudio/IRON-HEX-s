import type { BattleCgTier, BattleSnapshot } from '../types/game';

export interface ResolvedBattleCg {
  tier: BattleCgTier;
  isVictory: boolean;
  lossPct: number;
  isUnscathed: boolean;
}

/**
 * Resolves Victory/Defeat CG tier from battle keep HP snapshot:
 * - Victory CG III: player keep completely unscathed (never damaged & 100% HP)
 * - Victory CG II: player keep lost 1%–40% (or took damage & later healed/evolved back)
 * - Victory CG I: player keep lost > 40%
 * - Defeat CG III: enemy keep unscathed (0% lost — harshest defeat)
 * - Defeat CG II: enemy keep lost 1%–40% (moderate defeat)
 * - Defeat CG I: enemy keep lost > 40% (closest defeat)
 */
export function resolveBattleCgTier(snap: BattleSnapshot): ResolvedBattleCg {
  const isVictory =
    snap.outcome === 'victory_checkmate' || snap.outcome === 'victory_territory';

  if (isVictory) {
    const rawLossPct =
      snap.playerKeepMaxHp > 0
        ? Math.max(0, ((snap.playerKeepMaxHp - snap.playerKeepHp) / snap.playerKeepMaxHp) * 100)
        : 0;
    const isFlawless = !snap.playerKeepEverDamaged && snap.playerKeepHp >= snap.playerKeepMaxHp;

    if (isFlawless) {
      return { tier: 'victory_3', isVictory: true, lossPct: 0, isUnscathed: true };
    }
    if (rawLossPct > 40) {
      return {
        tier: 'victory_1',
        isVictory: true,
        lossPct: Math.min(100, Math.round(rawLossPct)),
        isUnscathed: false,
      };
    }
    return {
      tier: 'victory_2',
      isVictory: true,
      lossPct: Math.max(1, Math.min(40, Math.round(rawLossPct))),
      isUnscathed: false,
    };
  }

  const rawEnemyLossPct =
    snap.enemyKeepMaxHp > 0
      ? Math.max(0, ((snap.enemyKeepMaxHp - snap.enemyKeepHp) / snap.enemyKeepMaxHp) * 100)
      : 0;
  const enemyUnscathed = !snap.enemyKeepEverDamaged && snap.enemyKeepHp >= snap.enemyKeepMaxHp;

  if (enemyUnscathed) {
    return { tier: 'defeat_3', isVictory: false, lossPct: 0, isUnscathed: true };
  }
  if (rawEnemyLossPct > 40) {
    return {
      tier: 'defeat_1',
      isVictory: false,
      lossPct: Math.min(100, Math.round(rawEnemyLossPct)),
      isUnscathed: false,
    };
  }
  return {
    tier: 'defeat_2',
    isVictory: false,
    lossPct: Math.max(1, Math.min(40, Math.round(rawEnemyLossPct))),
    isUnscathed: false,
  };
}
