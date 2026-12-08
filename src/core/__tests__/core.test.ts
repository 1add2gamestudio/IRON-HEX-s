import assert from 'node:assert/strict';
import test from 'node:test';
import { getAdaptiveAiModifiers } from '../ai';
import { BattleEngine } from '../battleEngine';
import { resolveBattleCgTier } from '../battleCg';
import { createSquadEntities, findMarchGoal } from '../battleQueries';
import {
  computeBuildingDamage,
  computeUnitDamage,
  evaluateBattleOutcome,
  tryPaintTileOnEntry,
} from '../combat';
import { getMineYield, resolveTileFlip } from '../economy';
import { executeArmoryRequisition, getNextEpicRate, getNextLegendaryRate } from '../gacha';
import { buildIslandMap, findNextHexOnPath, getConnectedOwnerKeys, isAdjacentToOwner } from '../hexMath';
import {
  applyRewardGrant,
  canPromoteUnit,
  claimCheckIn,
  getRedDotCounts,
  normalizeActiveDeck,
  promoteUnit,
  settleBattleResult,
  spinLuckyWheel,
  toggleDeckUnit,
  upgradeKeep,
  upgradeUnit,
} from '../metaRules';
import { FEATURES } from '../../config/features';
import { monetizationService } from '../../services/monetization';
import { LEVEL_MILESTONES, RANKS } from '../../data/rewards';
import { formatStageCode, getStageDef, STAGES } from '../../data/stages';
import {
  BUILDING_STATS,
  getUnitRankLabel,
  getUnitScaledStats,
  MAX_UNIT_LEVEL,
  UNIT_UPGRADE_COINS,
  UNITS,
} from '../../data/units';
import { GACHA_CONFIG } from '../../data/shop';
import { en } from '../../i18n/en';
import { zh } from '../../i18n/zh';
import { createDefaultSave } from '../../services/storage';
import type { BuildingState, UnitEntity, UnitId } from '../../types/game';

test('Checkmate rule: destroying enemy Core Reactor grants immediate victory regardless of tiles', () => {
  const playerKeep: BuildingState = {
    id: 'kp',
    kind: 'keep',
    owner: 'player',
    hp: 900,
    maxHp: 1200,
    tier: 0,
    timer: 0,
    interval: 1.1,
    hitFlash: 0,
  };
  const deadEnemyKeep: BuildingState = {
    ...playerKeep,
    id: 'ke',
    owner: 'enemy',
    hp: 0,
  };

  const outcome = evaluateBattleOutcome({
    playerKeep,
    enemyKeep: deadEnemyKeep,
    timeRemaining: 95,
    playerTiles: 6,
    enemyTiles: 24,
    playerGold: 10,
    aiGold: 400,
  });
  assert.equal(outcome, 'victory_checkmate');
});

test('Timer expiry: majority painted tiles decides winner when both Cores survive', () => {
  const keep: BuildingState = {
    id: 'k',
    kind: 'keep',
    owner: 'player',
    hp: 800,
    maxHp: 1200,
    tier: 0,
    timer: 0,
    interval: 1.1,
    hitFlash: 0,
  };
  const win = evaluateBattleOutcome({
    playerKeep: keep,
    enemyKeep: { ...keep, owner: 'enemy' },
    timeRemaining: 0,
    playerTiles: 21,
    enemyTiles: 16,
    playerGold: 0,
    aiGold: 100,
  });
  assert.equal(win, 'victory_territory');
});

test('Combat counters, ranged resist, and siege building bonus math', () => {
  const mkUnit = (unitId: UnitEntity['unitId'], owner: 'player' | 'enemy', atk: number): UnitEntity => ({
    id: 'u1',
    unitId,
    owner,
    x: 0,
    y: 0,
    hp: 150,
    maxHp: 150,
    atk,
    cooldown: 0,
    attackAnim: 0,
    hitFlash: 0,
    walkPhase: 0,
    facing: -1,
    laneBias: 0,
    dead: false,
    speedBuffTimer: 0,
    attackCooldownMult: 1,
  });

  // Piston Lancer (+30% vs heavy) vs Trench Warden (heavy)
  const lancer = mkUnit('piston_lancer', 'player', 20);
  const warden = mkUnit('trench_warden', 'enemy', 13);
  assert.equal(computeUnitDamage(lancer, warden), 26);

  // Rivet Gunner (ranged) vs Trench Warden (-25% ranged resist)
  const gunner = mkUnit('rivet_gunner', 'enemy', 20);
  assert.equal(computeUnitDamage(gunner, warden), 15);

  // Siege Dreadnought (2.2x building + 1.1x keep bonus) vs Core Reactor
  const dread = mkUnit('siege_dreadnought', 'player', 50);
  const keep: BuildingState = {
    id: 'ke',
    kind: 'keep',
    owner: 'enemy',
    hp: 1200,
    maxHp: 1200,
    tier: 0,
    timer: 0,
    interval: 1.1,
    hitFlash: 0,
  };
  assert.equal(computeBuildingDamage(dread, keep), 121);
});

test('Territory painting dyes empty enemy hexes but respects surviving buildings', () => {
  const map = buildIslandMap('rustwater', 1, 1, 1);
  const enemyTile = [...map.tiles.values()].find((t) => t.owner === 'enemy' && !t.building)!;
  const enemyKeepTile = map.tiles.get(map.enemyKeepKey)!;
  const playerUnit: UnitEntity = {
    id: 'u',
    unitId: 'scrap_hound',
    owner: 'player',
    x: 0,
    y: 0,
    hp: 68,
    maxHp: 68,
    atk: 14,
    cooldown: 0,
    attackAnim: 0,
    hitFlash: 0,
    walkPhase: 0,
    facing: -1,
    laneBias: 0,
    dead: false,
    speedBuffTimer: 0,
    attackCooldownMult: 1,
  };

  assert.equal(tryPaintTileOnEntry(playerUnit, enemyKeepTile), false);
  assert.equal(enemyKeepTile.owner, 'enemy');

  assert.equal(tryPaintTileOnEntry(playerUnit, enemyTile), true);
  assert.equal(enemyTile.owner, 'player');
});

test('Economy & 4-Rarity-Slot Squad: drop rates (65/28/7 · 10/55/30/5 · 45/55), downward fallback, elite boost (1.15/1.35)', () => {
  const map = buildIslandMap('rustwater', 2, 1, 1);
  const mysteryTile = [...map.tiles.values()].find((t) => t.intent === 'mystery')!;
  const res = resolveTileFlip(mysteryTile, {
    owner: 'player',
    deck: ['trench_warden'],
    playerMineBias: 0.75,
    consecutiveEmptyMystery: 3,
    enemyStatMult: 1,
    nextBuildingId: () => 'b_test',
    rng: () => 0.1,
  });
  assert.notEqual(res.outcome, 'empty');
  assert.equal(getMineYield(50, false), 11);
  assert.equal(getMineYield(50, true), 17);
  assert.equal(getMineYield(100, false), 19);
  assert.equal(getMineYield(250, false), 34);

  // 4-Rarity-Slot Squad rules: default save has 1 Common unit; swapping same rarity replaces it;
  // unlocking a new rarity auto-equips it into that rarity's slot.
  const baseSave = createDefaultSave();
  assert.deepEqual(baseSave.activeDeck, ['trench_warden']);
  const swappedCommon = toggleDeckUnit(baseSave, 'rivet_gunner');
  assert.deepEqual(swappedCommon.activeDeck, ['rivet_gunner']);
  const withRare = applyRewardGrant(swappedCommon, { unitId: 'cinder_trooper' });
  assert.deepEqual(withRare.activeDeck, ['rivet_gunner', 'cinder_trooper']);
  const normalizedLegacy = normalizeActiveDeck(
    ['trench_warden', 'rivet_gunner', 'cinder_trooper'],
    withRare.units
  );
  assert.deepEqual(normalizedLegacy, ['trench_warden', 'cinder_trooper']);

  // Verify exact barracks tier roll thresholds on a full 4-rarity deck
  const fullDeck: UnitId[] = [
    'trench_warden',
    'piston_lancer',
    'aegis_automaton',
    'siege_dreadnought',
  ];
  const baseBarracks = [...map.tiles.values()].find((t) => t.intent === 'barracks')!;
  const rollBarracks = (cost: 50 | 100 | 250, roll: number, deck: UnitId[] = fullDeck) =>
    resolveTileFlip(
      { ...baseBarracks, cost, revealed: false, building: null },
      {
        owner: 'player',
        deck,
        playerMineBias: 0.75,
        consecutiveEmptyMystery: 0,
        enemyStatMult: 1,
        nextBuildingId: () => 'b_roll',
        rng: () => roll,
      }
    );

  // 50g: 65% common / 28% rare / 7% epic
  assert.equal(rollBarracks(50, 0.05).unitId, 'aegis_automaton');
  assert.equal(rollBarracks(50, 0.2).unitId, 'piston_lancer');
  assert.equal(rollBarracks(50, 0.5).unitId, 'trench_warden');

  // 100g: 10% common / 55% rare / 30% epic / 5% legendary
  assert.equal(rollBarracks(100, 0.02).unitId, 'siege_dreadnought');
  assert.equal(rollBarracks(100, 0.2).unitId, 'aegis_automaton');
  assert.equal(rollBarracks(100, 0.6).unitId, 'piston_lancer');
  assert.equal(rollBarracks(100, 0.95).unitId, 'trench_warden');

  // 250g: 45% epic / 55% legendary
  assert.equal(rollBarracks(250, 0.5).unitId, 'siege_dreadnought');
  assert.equal(rollBarracks(250, 0.6).unitId, 'aegis_automaton');

  // Strictly downward fallback + fallbackBoosted flag when higher rarities are unowned
  const earlyDeck: UnitId[] = ['trench_warden', 'cinder_trooper'];
  const fallback250 = rollBarracks(250, 0.1, earlyDeck);
  assert.equal(fallback250.unitId, 'cinder_trooper');
  assert.equal(fallback250.fallbackBoosted, true);

  const commonOnlyFallback = rollBarracks(100, 0.02, ['trench_warden']);
  assert.equal(commonOnlyFallback.unitId, 'trench_warden');
  assert.equal(commonOnlyFallback.fallbackBoosted, true);

  // Barracks elite stat multipliers: 50g=1.0, 100g=1.15, 250g=1.35
  assert.equal(BUILDING_STATS.barracksStatMult[50], 1.0);
  assert.equal(BUILDING_STATS.barracksStatMult[100], 1.15);
  assert.equal(BUILDING_STATS.barracksStatMult[250], 1.35);

  const sq50 = createSquadEntities({
    tile: baseBarracks,
    owner: 'player',
    unitId: 'trench_warden',
    unitLevel: 1,
    barracksTier: 50,
    enemyStatMult: 1,
    nextId: () => 'u50',
    rng: () => 0.5,
  })[0];
  const sq100 = createSquadEntities({
    tile: baseBarracks,
    owner: 'player',
    unitId: 'trench_warden',
    unitLevel: 1,
    barracksTier: 100,
    enemyStatMult: 1,
    nextId: () => 'u100',
    rng: () => 0.5,
  })[0];
  const sq250 = createSquadEntities({
    tile: baseBarracks,
    owner: 'player',
    unitId: 'trench_warden',
    unitLevel: 1,
    barracksTier: 250,
    enemyStatMult: 1,
    nextId: () => 'u250',
    rng: () => 0.5,
  })[0];
  assert.equal(sq100.maxHp, Math.round(sq50.maxHp * 1.15));
  assert.equal(sq250.maxHp, Math.round(sq50.maxHp * 1.35));
});

test('Gacha rules: 25-pull Epic pity, 50-pull Legendary hard pity, duplicate copies stored for manual promotion, and overflow refund', () => {
  assert.equal(getNextLegendaryRate(0), 0.008);
  assert.equal(getNextLegendaryRate(34), 0.008);
  assert.ok(Math.abs(getNextLegendaryRate(35) - 0.073) < 1e-6);
  assert.ok(Math.abs(getNextLegendaryRate(36) - 0.138) < 1e-6);
  assert.equal(getNextLegendaryRate(49), 1.0);

  assert.equal(getNextEpicRate(0), 0.042);
  assert.equal(getNextEpicRate(16), 0.042);
  assert.ok(Math.abs(getNextEpicRate(17) - 0.142) < 1e-6);
  assert.equal(getNextEpicRate(24), 1.0);

  // Verify 50-pull hard pity unlocks an unowned Legendary at base rank 0 (S)
  const save = createDefaultSave();
  assert.equal(save.crystals, 120);
  save.crystals = 1200;
  save.gacha.legendaryPity = 40;
  const pullRes = executeArmoryRequisition(save, 10, () => 0.999);
  assert.ok(pullRes !== null);
  assert.equal(pullRes.nextSave.coins > save.coins, true);
  const legendDrops = pullRes.results.filter((r) => r.rarity === 'legendary');
  assert.equal(legendDrops.length, 1);
  assert.equal(legendDrops[0].isNew, true);
  assert.equal(legendDrops[0].triggeredHardPity, true);

  assert.equal(getUnitRankLabel('common', 0), 'C');
  assert.equal(getUnitRankLabel('common', 1), 'C+');
  assert.equal(getUnitRankLabel('common', 2), 'C++');
  assert.equal(getUnitRankLabel('legendary', 0), 'S');
  assert.equal(getUnitRankLabel('legendary', 1), 'SS');
  assert.equal(getUnitRankLabel('legendary', 2), 'SSS');

  // Verify tutorial first pull (totalPulls === 0) strictly guarantees Rare (85%) or Epic (15%), never Common or Legendary
  for (const sample of [0, 0.001, 0.149, 0.15, 0.5, 0.999]) {
    const tutSave = createDefaultSave();
    const tutPull = executeArmoryRequisition(tutSave, 1, () => sample);
    assert.ok(tutPull !== null);
    const r = tutPull.results[0];
    assert.equal(r.rarity === 'rare' || r.rarity === 'epic', true, `Unexpected first-pull rarity ${r.rarity} for roll=${sample}`);
    assert.equal(r.rarity, sample < 0.15 ? 'epic' : 'rare');
    assert.equal(r.isNew, true);
    assert.equal(tutPull.nextSave.gacha.totalPulls, 1);
  }

  // Verify duplicate pull stores copy instead of auto-promoting, then manual promoteUnit advances rank
  const dupSave = createDefaultSave();
  dupSave.gacha.totalPulls = 1;
  dupSave.crystals = 240;
  dupSave.units.scrap_hound.unlocked = true;
  dupSave.units.scrap_hound.rank = 0;
  dupSave.units.scrap_hound.copies = 0;
  const firstDup = executeArmoryRequisition(dupSave, 1, () => 0.999);
  assert.ok(firstDup !== null);
  const pulledId = firstDup.results[0].unitId;
  assert.equal(firstDup.results[0].isDuplicate, true);
  assert.equal(firstDup.results[0].storedCopy, true);
  assert.equal(firstDup.results[0].rankedUpTo, null);
  assert.equal(firstDup.nextSave.units[pulledId].rank, 0);
  assert.equal(firstDup.nextSave.units[pulledId].copies, 1);
  assert.equal(canPromoteUnit(firstDup.nextSave, pulledId), true);

  const promoted = promoteUnit(firstDup.nextSave, pulledId);
  assert.ok(promoted !== null);
  assert.equal(promoted.units[pulledId].rank, 1);
  assert.equal(promoted.units[pulledId].copies, 0);

  // Verify overflow refund when already at max rank (rank 2)
  const overflowSave = createDefaultSave();
  overflowSave.gacha.totalPulls = 1;
  overflowSave.crystals = 120;
  overflowSave.units.trench_warden.rank = 2;
  overflowSave.units.rivet_gunner.rank = 2;
  overflowSave.units.scrap_hound.unlocked = true;
  overflowSave.units.scrap_hound.rank = 2;
  const dupPull = executeArmoryRequisition(overflowSave, 1, () => 0.999);
  assert.ok(dupPull !== null);
  assert.equal(dupPull.results[0].isOverflow, true);
  assert.equal(dupPull.results[0].refundCrystals, 15);
  assert.equal(dupPull.nextSave.crystals, 15);

  const maxRankStats = getUnitScaledStats('trench_warden', 1, 2);
  const baseStats = getUnitScaledStats('trench_warden', 1, 0);
  assert.ok(maxRankStats.hp > baseStats.hp);
  assert.equal(maxRankStats.cooldownMult, 0.88);
});

test('Campaign layout (1-1..4-5), large 90+ hex topologies, land-only pathfinding, and varied mine positions', () => {
  assert.equal(STAGES.length, 20);
  assert.equal(formatStageCode(1), '1-1');
  assert.equal(formatStageCode(6), '2-1');
  assert.equal(formatStageCode(20), '4-5');

  for (let z = 0; z < 4; z++) {
    assert.equal(STAGES.filter((s) => s.zoneIndex === z).length, 5);
  }
  for (const topo of ['rustwater', 'twin_gantry', 'slag_atoll', 'dreadnought_citadel'] as const) {
    const map = buildIslandMap(topo, 1, 1, 1);
    assert.ok(map.tiles.size >= 90, `Expected ${topo} to have >= 90 tiles, got ${map.tiles.size}`);
  }

  // Twin Gantry Strait has water gap at center (0, 0), and A* path strictly stays on land hexes
  const strait = buildIslandMap('twin_gantry', 6, 1, 1);
  assert.equal(strait.tiles.has('0,0'), false);
  let cursor = strait.playerKeepKey;
  for (let step = 0; step < 30 && cursor !== strait.enemyKeepKey; step++) {
    const nextTile = findNextHexOnPath(cursor, strait.enemyKeepKey, strait.tiles, 1);
    assert.ok(nextTile && strait.tiles.has(nextTile.key), `Step ${step} left land: ${nextTile?.key}`);
    cursor = nextTile!.key;
  }
  assert.equal(cursor, strait.enemyKeepKey);

  // Straight-axis check on Rustwater: neither player (up) nor enemy (down) should drift to far right/left corner
  const rust = buildIslandMap('rustwater', 1, 1, 1);
  let pCur = rust.playerKeepKey;
  for (let step = 0; step < 25 && pCur !== rust.enemyKeepKey; step++) {
    const nextTile = findNextHexOnPath(pCur, rust.enemyKeepKey, rust.tiles, 0)!;
    assert.ok(Math.abs(nextTile.x) <= 1.8, `Player path drifted off center axis: x=${nextTile.x}`);
    pCur = nextTile.key;
  }
  assert.equal(pCur, rust.enemyKeepKey);

  let eCur = rust.enemyKeepKey;
  for (let step = 0; step < 25 && eCur !== rust.playerKeepKey; step++) {
    const nextTile = findNextHexOnPath(eCur, rust.playerKeepKey, rust.tiles, 0)!;
    assert.ok(Math.abs(nextTile.x) <= 1.8, `Enemy path drifted off center axis: x=${nextTile.x}`);
    eCur = nextTile.key;
  }
  assert.equal(eCur, rust.playerKeepKey);

  // Per-stage mine placement varies across stages in the same zone
  const m1 = [...buildIslandMap('rustwater', 1, 1, 1).tiles.values()]
    .filter((t) => t.intent === 'mine')
    .map((t) => t.key)
    .sort()
    .join('|');
  const m2 = [...buildIslandMap('rustwater', 2, 1, 1).tiles.values()]
    .filter((t) => t.intent === 'mine')
    .map((t) => t.key)
    .sort()
    .join('|');
  assert.notEqual(m1, m2);
});

test('Meta progression: tightened crystal rewards, 3-tier jump upgrade costs, and +1 trophy per win', () => {
  assert.deepEqual(
    RANKS.slice(1).map((r) => [r.trophiesRequired, r.reward.crystals]),
    [
      [5, 120],
      [10, 240],
      [15, 360],
      [20, 600],
    ]
  );
  assert.equal(LEVEL_MILESTONES.length, 10);
  for (let lv = 1; lv <= 10; lv++) {
    assert.equal(LEVEL_MILESTONES[lv - 1].level, lv);
    assert.ok((LEVEL_MILESTONES[lv - 1].reward.crystals ?? 0) >= 60);
  }
  // 3-tier inflection jump check (#4): Lv1-3 cheap, Lv4-6 jump > 2x Lv3, Lv7-9 heavy jump > 2x Lv6
  assert.ok(UNIT_UPGRADE_COINS[4] >= UNIT_UPGRADE_COINS[3] * 2.1);
  assert.ok(UNIT_UPGRADE_COINS[7] >= UNIT_UPGRADE_COINS[6] * 2.0);

  const save = createDefaultSave();
  save.coins = 50000;
  let cur = save;
  for (let lv = 1; lv < MAX_UNIT_LEVEL; lv++) {
    const next = upgradeUnit(cur, 'trench_warden');
    assert.ok(next !== null);
    cur = next;
  }
  assert.equal(cur.units.trench_warden.level, MAX_UNIT_LEVEL);
  assert.equal(upgradeUnit(cur, 'trench_warden'), null);

  const afterKeep = upgradeKeep(cur);
  assert.ok(afterKeep !== null);
  assert.equal(afterKeep.keepLevel, 2);

  const afterCheckIn = claimCheckIn(afterKeep, Date.UTC(2026, 10, 26));
  assert.ok(afterCheckIn !== null);
  assert.equal(afterCheckIn.checkInDay, 1);
  assert.equal(claimCheckIn(afterCheckIn, Date.UTC(2026, 10, 26)), null);

  assert.equal(getAdaptiveAiModifiers(2).cooldownMult, 1.12);
  assert.equal(getAdaptiveAiModifiers(3).cooldownMult, 1.25);

  const engine = new BattleEngine({
    stage: getStageDef(1),
    save: afterKeep,
    enableTutorial: true,
  });
  const mineKey = engine.tutorial.targetTileKey!;
  assert.equal(isAdjacentToOwner(engine.tiles.get(mineKey)!, engine.tiles, 'player'), true);
  assert.equal(engine.flipTileByPlayer(mineKey), true);
  assert.equal(engine.tutorial.stepIndex, 1);

  const winSettled = settleBattleResult(afterKeep, getStageDef(1), {
    ...engine.getSnapshot(),
    outcome: 'victory_checkmate',
  });
  assert.equal(winSettled.won, true);
  assert.equal(winSettled.trophiesDelta, 1);
  assert.equal(winSettled.nextSave.trophies, afterKeep.trophies + 1);
  assert.equal(winSettled.nextSave.highestClearedStage, 1);

  const lossSettled = settleBattleResult(winSettled.nextSave, getStageDef(1), {
    ...engine.getSnapshot(),
    outcome: 'defeat_territory',
  });
  assert.equal(lossSettled.won, false);
  assert.equal(lossSettled.trophiesDelta, 0);
  assert.equal(lossSettled.nextSave.trophies, winSettled.nextSave.trophies);
});

test('Ranged projectiles apply rangedResist and counterTag multipliers on impact', () => {
  const save = createDefaultSave();
  const engine = new BattleEngine({
    stage: getStageDef(1),
    save,
    enableTutorial: false,
  });

  engine.units.length = 0;
  engine.projectiles.length = 0;

  const gunner: UnitEntity = {
    id: 'gun_1',
    unitId: 'rivet_gunner',
    owner: 'player',
    x: 0,
    y: 1.5,
    hp: 100,
    maxHp: 100,
    atk: 40,
    cooldown: 0,
    attackAnim: 0,
    hitFlash: 0,
    walkPhase: 0,
    facing: -1,
    laneBias: 0,
    dead: false,
    speedBuffTimer: 0,
    attackCooldownMult: 1,
  };

  // Enemy Trench Warden has 25% rangedResist -> 40 * 0.75 = 30 damage (50 -> 20 HP)
  const warden: UnitEntity = {
    id: 'war_1',
    unitId: 'trench_warden',
    owner: 'enemy',
    x: 0,
    y: 0,
    hp: 50,
    maxHp: 180,
    atk: 10,
    cooldown: 5,
    attackAnim: 0,
    hitFlash: 0,
    walkPhase: 0,
    facing: 1,
    laneBias: 0,
    dead: false,
    speedBuffTimer: 0,
    attackCooldownMult: 1,
  };

  engine.units.push(gunner, warden);

  for (let i = 0; i < 40; i++) {
    engine.step(0.025);
    if (warden.hp < 50) break;
  }
  assert.equal(
    warden.hp,
    20,
    'Ranged projectile should apply Trench Warden 25% rangedResist (40 -> 30 dmg)'
  );

  // Now swap to a light-armored enemy: Rivet Gunner has +25% vs light -> 40 * 1.25 = 50 damage (80 -> 30 HP)
  engine.units.length = 0;
  engine.projectiles.length = 0;
  gunner.cooldown = 0;
  const lightTarget: UnitEntity = {
    ...warden,
    id: 'hound_1',
    unitId: 'scrap_hound',
    hp: 80,
    maxHp: 100,
    dead: false,
  };
  engine.units.push(gunner, lightTarget);

  for (let i = 0; i < 40; i++) {
    engine.step(0.025);
    if (lightTarget.hp < 80) break;
  }
  assert.equal(
    lightTarget.hp,
    30,
    'Ranged projectile should apply Rivet Gunner +25% counter bonus vs light armor (40 -> 50 dmg)'
  );
});

test('Phase 1 #8: Barracks at unit cap reclaims lower-rarity rear unit instead of stalling forever', () => {
  const save = createDefaultSave();
  save.units.siege_dreadnought.unlocked = true;
  const engine = new BattleEngine({
    stage: getStageDef(1),
    save,
    enableTutorial: false,
  });

  engine.units.length = 0;
  // Fill all 16 player unit slots with common units
  const playerKeep = engine.tiles.get(engine.playerKeepKey)!;
  for (let i = 0; i < 16; i++) {
    engine.units.push({
      id: `common_${i}`,
      unitId: 'trench_warden',
      owner: 'player',
      x: playerKeep.x,
      y: playerKeep.y - (i % 5) * 0.4,
      hp: 150,
      maxHp: 150,
      atk: 20,
      cooldown: 1,
      attackAnim: 0,
      hitFlash: 0,
      walkPhase: 0,
      facing: -1,
      laneBias: 0,
      dead: false,
      speedBuffTimer: 0,
      attackCooldownMult: 1,
    });
  }

  // Place a ready 250g Legendary barracks
  const tile = [...engine.tiles.values()].find((t) => t.owner === 'player' && !t.building)!;
  tile.revealed = true;
  tile.building = {
    id: 'b_leg_test',
    kind: 'barracks',
    owner: 'player',
    hp: 300,
    maxHp: 300,
    tier: 250,
    unitId: 'siege_dreadnought',
    timer: 15.95,
    interval: 16.0,
    hitFlash: 0,
  };

  engine.step(0.1);

  const spawnedLeg = engine.units.filter((u) => !u.dead && u.unitId === 'siege_dreadnought');
  assert.equal(spawnedLeg.length, 1, 'Legendary barracks must spawn even at 16-unit cap');
  assert.ok(
    tile.building !== null && tile.building.timer < tile.building.interval,
    'Barracks timer must reset after spawning instead of staying stuck at full circle'
  );
  const alivePlayer = engine.units.filter((u) => !u.dead && u.owner === 'player');
  assert.ok(alivePlayer.length <= 16, 'Player unit count stays within 16 cap after reclamation');
});

test('Phase 1 #12: Smart targeting intercepts left-lane Keep invaders and Healers escort allies', () => {
  const save = createDefaultSave();
  const engine = new BattleEngine({
    stage: getStageDef(1),
    save,
    enableTutorial: false,
  });

  const playerKeep = engine.tiles.get(engine.playerKeepKey)!;
  // Find a left-flank tile close to playerKeep
  const leftInvadeTile = [...engine.tiles.values()]
    .filter((t) => t.x < playerKeep.x - 1.5 && Math.hypot(t.x - playerKeep.x, t.y - playerKeep.y) < 5.5)
    .sort((a, b) => a.x - b.x)[0]!;

  const defender: UnitEntity = {
    id: 'p_def',
    unitId: 'trench_warden',
    owner: 'player',
    x: playerKeep.x + 1.2,
    y: playerKeep.y - 1.5,
    hp: 150,
    maxHp: 150,
    atk: 20,
    cooldown: 0,
    attackAnim: 0,
    hitFlash: 0,
    walkPhase: 0,
    facing: -1,
    laneBias: 1, // Even with right-lane bias, must pivot to defend Keep against left invader
    dead: false,
    speedBuffTimer: 0,
    attackCooldownMult: 1,
  };

  const invader: UnitEntity = {
    id: 'e_inv',
    unitId: 'piston_lancer',
    owner: 'enemy',
    x: leftInvadeTile.x,
    y: leftInvadeTile.y,
    hp: 120,
    maxHp: 120,
    atk: 20,
    cooldown: 0,
    attackAnim: 0,
    hitFlash: 0,
    walkPhase: 0,
    facing: 1,
    laneBias: -1,
    dead: false,
    speedBuffTimer: 0,
    attackCooldownMult: 1,
  };

  const opposingBuildings = [...engine.tiles.values()].filter((t) => t.building?.owner === 'enemy');
  const goal = findMarchGoal(
    opposingBuildings,
    engine.tiles,
    defender,
    engine.playerKeepKey,
    engine.enemyKeepKey,
    [defender, invader]
  );
  assert.ok(goal !== null);
  assert.equal(
    goal.tileKey,
    leftInvadeTile.key,
    'Defender must pivot to intercept enemy invading left flank near Keep'
  );

  // Healer follow AI: follows injured frontline ally instead of charging enemy Keep solo
  const injuredAlly: UnitEntity = {
    ...defender,
    id: 'p_injured',
    x: leftInvadeTile.x,
    y: leftInvadeTile.y,
    hp: 60,
    maxHp: 150,
  };
  const medic: UnitEntity = {
    ...defender,
    id: 'p_medic',
    unitId: 'scrap_hound',
    x: playerKeep.x,
    y: playerKeep.y,
  };
  const healerGoal = findMarchGoal(
    opposingBuildings,
    engine.tiles,
    medic,
    engine.playerKeepKey,
    engine.enemyKeepKey,
    [medic, injuredAlly]
  );
  assert.ok(healerGoal !== null);
  assert.equal(
    healerGoal.tileKey,
    leftInvadeTile.key,
    'Healer should move to follow/heal injured ally instead of marching solo to Enemy Keep'
  );
});

test('Phase 2 #15: Strict Red/Green 50/50 split, building-adjacent frontier chain expansion & infinite rebuild', () => {
  const save = createDefaultSave();
  const engine = new BattleEngine({
    stage: getStageDef(2),
    save,
    enableTutorial: false,
  });

  // 1. Zero neutral tiles — every tile is strictly Red (enemy) or Green (player), roughly 50/50
  let greenCount = 0;
  let redCount = 0;
  for (const t of engine.tiles.values()) {
    assert.ok(t.owner === 'player' || t.owner === 'enemy', `Tile ${t.key} must not be neutral`);
    if (t.owner === 'player') greenCount++;
    else redCount++;
  }
  assert.ok(Math.abs(greenCount - redCount) <= 10, `Expected balanced 50/50 split, got ${greenCount} green vs ${redCount} red`);

  // 2. Building-adjacent frontier rule:
  //    - Distant green tiles NOT adjacent to Keep/buildings are blocked even with abundant gold
  //    - Only green tiles adjacent to the Keep terrace (or a built structure) can be flipped
  engine.playerGold = 1000;
  const distantGreen = [...engine.tiles.values()].find(
    (t) =>
      !t.revealed &&
      t.owner === 'player' &&
      t.r <= 4 &&
      engine.isPlayerTileConnected(t.key) &&
      !isAdjacentToOwner(t, engine.tiles, 'player')
  )!;
  assert.ok(distantGreen, 'Map should contain distant green tiles behind the frontline');
  assert.equal(
    engine.canPlayerFlip(distantGreen.key),
    false,
    'Distant green tile NOT adjacent to any revealed structure must NOT be buildable yet'
  );

  // Pick a non-mystery frontier tile (row 6) directly adjacent to Keep terrace, and a row 5 neighbor only touching it
  const frontierGreen = [...engine.tiles.values()].find(
    (t) => !t.revealed && t.owner === 'player' && t.r === 6 && t.intent !== 'mystery' && engine.isPlayerTileFrontier(t.key)
  )!;
  assert.ok(frontierGreen, 'Should find a buildable frontier tile on row 6');
  assert.equal(engine.canPlayerFlip(frontierGreen.key), true);

  const chainedNeighbor = [...engine.tiles.values()].find(
    (t) =>
      !t.revealed &&
      t.owner === 'player' &&
      t.r === 5 &&
      !engine.isPlayerTileFrontier(t.key) &&
      Math.abs(t.q - frontierGreen.q) + Math.abs(t.r - frontierGreen.r) + Math.abs((t.q + t.r) - (frontierGreen.q + frontierGreen.r)) === 2
  )!;
  assert.ok(chainedNeighbor, 'Should find a row-5 green tile adjacent to frontierGreen');
  assert.equal(engine.canPlayerFlip(chainedNeighbor.key), false, 'Row-5 tile locked before building row-6 link');

  const redTile = [...engine.tiles.values()].find((t) => !t.revealed && t.owner === 'enemy')!;
  assert.equal(engine.canPlayerFlip(redTile.key), false);

  // Create an isolated Green island deep inside enemy territory (disconnected from player Keep)
  const enemyKeepNeighbor = [...engine.tiles.values()].find(
    (t) => !t.revealed && t.owner === 'enemy' && t.r <= -6 && t.key !== engine.enemyKeepKey
  )!;
  enemyKeepNeighbor.owner = 'player';
  engine.boardVersion++;
  assert.equal(
    getConnectedOwnerKeys(engine.playerKeepKey, engine.tiles, 'player').has(enemyKeepNeighbor.key),
    false,
    'Isolated green pocket behind enemy lines must NOT be Keep-connected'
  );
  assert.equal(engine.canPlayerFlip(enemyKeepNeighbor.key), false);

  // 3. Build on frontierGreen -> immediately unlocks chainedNeighbor!
  assert.equal(engine.flipTileByPlayer(frontierGreen.key), true);
  assert.equal(frontierGreen.revealed, true);
  assert.ok(frontierGreen.building !== null);
  assert.equal(
    engine.canPlayerFlip(chainedNeighbor.key),
    true,
    'Building on frontierGreen must unlock its adjacent row-5 green tile'
  );

  // 4. Destroy frontierGreen's building -> reverts to unsealed rebuildable tile AND snaps frontier back!
  frontierGreen.building!.hp = 1;
  engine.units.push({
    id: 'e_demo',
    unitId: 'trench_warden',
    owner: 'enemy',
    x: frontierGreen.x,
    y: frontierGreen.y,
    hp: 300,
    maxHp: 300,
    atk: 50,
    cooldown: 0,
    attackAnim: 0,
    hitFlash: 0,
    walkPhase: 0,
    facing: 1,
    laneBias: 0,
    dead: false,
    speedBuffTimer: 0,
    attackCooldownMult: 1,
  });
  engine.step(0.05);
  assert.equal(frontierGreen.building, null, 'Destroyed building should clear');
  assert.equal(frontierGreen.revealed, false, 'Destroyed building tile should revert to unsealed rebuildable plot');

  // Re-assert green ownership on destroyed plot: rebuildable immediately, while row-5 tile locks again!
  frontierGreen.owner = 'player';
  engine.boardVersion++;
  engine.playerGold = 1000;
  assert.equal(engine.canPlayerFlip(frontierGreen.key), true, 'Destroyed frontier plot must be infinitely rebuildable');
  assert.equal(engine.canPlayerFlip(chainedNeighbor.key), false, 'Losing forward link snaps frontier back');

  // 5. Verify all 20 stages place their starter mine directly adjacent to the Keep terrace on both sides
  for (const st of STAGES) {
    const m = buildIslandMap(st.topology, st.id, 1, 1);
    const pMine = m.tiles.get(m.playerMineKey)!;
    assert.equal(
      isAdjacentToOwner(pMine, m.tiles, 'player'),
      true,
      `Stage ${st.id} starter mine (${pMine.key}) must be adjacent to player Keep terrace`
    );
  }
});

test('Phase 2 #9/#11/#3: Melee > Ranged stats, dramatic White<Blue<Purple<Gold ladder, and Keep Garrison comeback', () => {
  // Within every rarity tier, Melee has higher HP and higher base ATK than Ranged
  assert.ok(UNITS.trench_warden.baseHp > UNITS.rivet_gunner.baseHp);
  assert.ok(UNITS.trench_warden.baseAtk > UNITS.rivet_gunner.baseAtk);
  assert.ok(UNITS.piston_lancer.baseHp > UNITS.cinder_trooper.baseHp);
  assert.ok(UNITS.piston_lancer.baseAtk > UNITS.cinder_trooper.baseAtk);
  assert.ok(UNITS.aegis_automaton.baseHp > UNITS.voltaic_sniper.baseHp);
  assert.ok(UNITS.aegis_automaton.baseAtk > UNITS.voltaic_sniper.baseAtk);
  assert.ok(UNITS.siege_dreadnought.baseHp > UNITS.ironclad_mortar.baseHp);
  assert.ok(UNITS.siege_dreadnought.baseAtk > UNITS.ironclad_mortar.baseAtk);

  // Dramatic rarity power ladder: Gold Melee has > 2.5x HP and > 2x ATK of White Melee
  assert.ok(UNITS.siege_dreadnought.baseHp >= UNITS.trench_warden.baseHp * 2.5);
  assert.ok(UNITS.siege_dreadnought.baseAtk >= UNITS.trench_warden.baseAtk * 2.2);

  // Squad sizes: ALL White & Blue units are 2-unit squads; ALL Epic & Legendary units are 1-unit elites
  for (const def of Object.values(UNITS)) {
    const expectedSize = def.rarity === 'common' || def.rarity === 'rare' ? 2 : 1;
    assert.equal(
      def.squadSize,
      expectedSize,
      `Unit ${def.id} (${def.rarity}) should have squadSize ${expectedSize}`
    );
  }

  // Keep Last-Stand Garrison triggers at <= 50% Keep HP with defenders + emergency gold
  const save = createDefaultSave();
  const engine = new BattleEngine({
    stage: getStageDef(2),
    save,
    enableTutorial: false,
  });
  engine.units.length = 0;
  const pKeepTile = engine.tiles.get(engine.playerKeepKey)!;
  const pKeep = pKeepTile.building!;
  pKeep.hp = Math.round(pKeep.maxHp * 0.51);
  const goldBefore = engine.playerGold;

  engine.units.push({
    id: 'e_siege',
    unitId: 'siege_dreadnought',
    owner: 'enemy',
    x: pKeepTile.x,
    y: pKeepTile.y - 0.5,
    hp: 500,
    maxHp: 500,
    atk: 80,
    cooldown: 0,
    attackAnim: 0,
    hitFlash: 0,
    walkPhase: 0,
    facing: 1,
    laneBias: 0,
    dead: false,
    speedBuffTimer: 0,
    attackCooldownMult: 1,
  });
  engine.step(0.05);

  const garrisonUnits = engine.units.filter((u) => !u.dead && u.owner === 'player');
  assert.ok(garrisonUnits.length > 0, 'Dropping below 50% Keep HP must deploy Keep Garrison defenders');
  assert.ok(engine.playerGold >= goldBefore + 30, 'Keep Garrison must grant emergency defense gold');
});

test('Phase 3 #16: Unlock-only Epic/Legendary Cut-In (no spawn spam), permanent blank 25g mystery, & raid bounty streak', () => {
  const save = createDefaultSave();
  save.units.siege_dreadnought.unlocked = true;
  save.activeDeck = ['trench_warden', 'siege_dreadnought'];

  const sfxLog: string[] = [];
  const engine = new BattleEngine({
    stage: getStageDef(3),
    save,
    enableTutorial: false,
    rng: () => 0.01, // Always rolls empty on mystery and highest rarity on barracks
    events: {
      onSfx: (k) => sfxLog.push(k),
    },
  });
  engine.units.length = 0;
  engine.playerGold = 1000;

  // 1. Flipping a Legendary Barracks fires eliteReveal cut-in + legendary SFX + shockwave ring ONCE on unlock
  const frontierBarracks = [...engine.tiles.values()].find(
    (t) =>
      !t.revealed &&
      t.owner === 'player' &&
      t.intent === 'barracks' &&
      engine.isPlayerTileFrontier(t.key)
  )!;
  frontierBarracks.cost = 250;
  assert.equal(engine.flipTileByPlayer(frontierBarracks.key), true);
  const snapAfterUnlock = engine.getSnapshot();
  assert.equal(snapAfterUnlock.eliteReveal?.rarity, 'legendary', 'Unlocking a Gold barracks must emit legendary eliteReveal');
  assert.equal(snapAfterUnlock.eliteReveal?.unitId, 'siege_dreadnought');
  assert.ok(sfxLog.includes('legendary'), 'Unlocking a Legendary barracks must fire legendary audio stinger');
  assert.ok(
    engine.particles.some((p) => p.kind === 'ring'),
    'Unlocking a Legendary barracks must emit an expanding shockwave ring particle'
  );

  // Subsequent unit spawns from that barracks do NOT spam top banner or increment eliteReveal seq
  const seqAfterUnlock = snapAfterUnlock.eliteReveal!.seq;
  frontierBarracks.building!.timer = 99;
  engine.step(0.05);
  const snapAfterSpawn = engine.getSnapshot();
  assert.equal(snapAfterSpawn.eliteReveal?.seq, seqAfterUnlock, 'Spawning units must NOT re-trigger unlock Cut-In');
  assert.equal(snapAfterSpawn.lastBanner, null, 'Spawning units must NOT spam elite/legendary deploy text banners');

  // 2. Flipping a 25g mystery tile that rolls empty stays permanently revealed & blank (never resets to 50g barracks)
  const frontierMystery = [...engine.tiles.values()].find(
    (t) =>
      !t.revealed &&
      t.owner === 'player' &&
      t.intent === 'mystery' &&
      engine.isPlayerTileFrontier(t.key)
  );
  const blankTarget =
    frontierMystery ??
    [...engine.tiles.values()].find(
      (t) => !t.revealed && t.owner === 'player' && engine.isPlayerTileFrontier(t.key)
    )!;
  blankTarget.intent = 'mystery';
  blankTarget.cost = 25;
  assert.equal(engine.flipTileByPlayer(blankTarget.key), true);
  assert.equal(blankTarget.building, null, 'Empty 25g mystery flip has no building');
  assert.equal(blankTarget.revealed, true, 'Empty 25g mystery flip must stay permanently revealed & blank');
  assert.equal(engine.canPlayerFlip(blankTarget.key), false, 'Cleared blank 25g tile must NOT be flippable again');

  // 2. Destroy 2 enemy non-Keep buildings -> +15g raid bounty each + breach_streak banner on 2nd demolition
  engine.units.length = 0;
  const enemyPlots = [...engine.tiles.values()]
    .filter((t) => t.owner === 'enemy' && !t.building && t.key !== engine.enemyKeepKey)
    .slice(0, 2);
  for (let i = 0; i < enemyPlots.length; i++) {
    const plot = enemyPlots[i];
    plot.revealed = true;
    plot.building = {
      id: `b_enemy_${i}`,
      kind: 'mine',
      owner: 'enemy',
      hp: 10,
      maxHp: 200,
      timer: 0,
      interval: 5,
      tier: 50,
      hitFlash: 0,
    };
    engine.units.push({
      id: `p_raider_${i}`,
      unitId: 'trench_warden',
      owner: 'player',
      x: plot.x,
      y: plot.y,
      hp: 300,
      maxHp: 300,
      atk: 50,
      cooldown: 0,
      attackAnim: 0,
      hitFlash: 0,
      walkPhase: 0,
      facing: -1,
      laneBias: 0,
      dead: false,
      speedBuffTimer: 0,
      attackCooldownMult: 1,
    });
  }
  const goldBeforeRaid = engine.playerGold;
  engine.step(0.05);
  assert.equal(engine.buildingsDestroyed, 2, 'Both enemy buildings should be demolished');
  assert.ok(engine.playerGold >= goldBeforeRaid + 24, 'Each demolished enemy building must award +12g raid bounty');
  assert.equal(
    engine.getSnapshot().lastBanner,
    'breach_streak',
    'Demolishing 2 enemy buildings must trigger the breach_streak tactical banner'
  );
});

test('Release polish: scarce 2-3 gold mines per side across all 20 stages and free-launch monetization switches', () => {
  // 1. Every single stage (1..20) across all 4 topologies strictly has 2 to 3 mines per side (symmetric)
  for (const st of STAGES) {
    const map = buildIslandMap(st.topology, st.id, 1, 1);
    const playerMines = [...map.tiles.values()].filter((t) => t.owner === 'player' && t.intent === 'mine');
    const enemyMines = [...map.tiles.values()].filter((t) => t.owner === 'enemy' && t.intent === 'mine');
    assert.ok(
      playerMines.length >= 2 && playerMines.length <= 3,
      `Stage ${st.id} (${st.topology}) expected 2-3 player mines, got ${playerMines.length}`
    );
    assert.ok(
      enemyMines.length >= 2 && enemyMines.length <= 3,
      `Stage ${st.id} (${st.topology}) expected 2-3 enemy mines, got ${enemyMines.length}`
    );
    assert.equal(
      playerMines.length,
      enemyMines.length,
      `Stage ${st.id} (${st.topology}) player & enemy mine counts must stay symmetric`
    );
  }

  // Stage 1 tutorial barracks remain 50g barracks
  const stage1 = buildIslandMap('rustwater', 1, 1, 1);
  assert.equal(stage1.tiles.get(stage1.leftBarracksKey)?.intent, 'barracks');
  assert.equal(stage1.tiles.get(stage1.rightBarracksKey)?.intent, 'barracks');

  // 2. Global free-launch switches block paid IAP and ad placements cleanly
  assert.equal(FEATURES.ENABLE_IAP, false);
  assert.equal(FEATURES.ENABLE_ADS, false);

  const save = createDefaultSave();
  save.totalMatches = 4;
  assert.equal(monetizationService.applySimulatedPurchase(save, 'starter_foundry_pack'), null);
  assert.equal(monetizationService.shouldShowInterstitial(save, 5), false);
  assert.equal(getRedDotCounts(save).shop, false);

  // Lucky wheel: daily free spin works, ad extra spin is blocked
  const now = Date.UTC(2026, 11, 1);
  assert.equal(spinLuckyWheel(save, true, () => 0.2, now), null);
  const freeSpin = spinLuckyWheel(save, false, () => 0.2, now);
  assert.ok(freeSpin !== null, 'Daily free wheel spin must still work when ENABLE_ADS is false');
});

test('Tutorial lock: strictly blocks off-target tiles, freezes clock during steps 0-2, and auto-dismisses completion banner', () => {
  const save = createDefaultSave();
  const engine = new BattleEngine({
    stage: getStageDef(1),
    save,
    enableTutorial: true,
  });

  // Step 0: locked on starter mine; other frontier tiles are rejected and clock stays frozen
  assert.equal(engine.isTutorialLocked(), true);
  const mineKey = engine.tutorial.targetTileKey!;
  const otherFrontier = [...engine.tiles.values()].find(
    (t) =>
      t.key !== mineKey &&
      !t.revealed &&
      t.owner === 'player' &&
      engine.isPlayerTileFrontier(t.key)
  )!;
  assert.ok(otherFrontier, 'Should find another player frontier tile to test rejection');
  assert.equal(engine.canPlayerFlip(otherFrontier.key), false);
  assert.equal(engine.flipTileByPlayer(otherFrontier.key), false);

  const clockBefore = engine.timeRemaining;
  for (let i = 0; i < 20; i++) engine.step(0.05);
  assert.equal(engine.timeRemaining, clockBefore, 'Match clock must stay paused during guided steps');

  // Complete Steps 0 -> 1 -> 2
  assert.equal(engine.flipTileByPlayer(mineKey), true);
  assert.equal(engine.tutorial.stepIndex, 1);
  assert.equal(engine.isTutorialLocked(), true);

  const leftKey = engine.tutorial.targetTileKey!;
  assert.equal(engine.flipTileByPlayer(leftKey), true);
  assert.equal(engine.tutorial.stepIndex, 2);
  assert.equal(engine.isTutorialLocked(), true);

  const rightKey = engine.tutorial.targetTileKey!;
  assert.equal(engine.flipTileByPlayer(rightKey), true);
  assert.equal(engine.tutorial.stepIndex, 3);
  assert.equal(engine.isTutorialLocked(), false, 'Completing step 2 must unlock full free play');

  // Clock resumes immediately and step 3 completion banner auto-dismisses after 5 seconds
  for (let i = 0; i < 110; i++) engine.step(0.05);
  assert.ok(engine.timeRemaining < clockBefore, 'Match clock must resume once guided steps finish');
  assert.equal(engine.tutorial.active, false, 'Step 3 completion banner should auto-dismiss after 5s');
});

test('20-stage numerical balance: enemy rarity parity, fair Keep HP & AI economy, winnable S1/S10/S20, and synced odds copy', () => {
  // 1. Every stage enemyDeck includes at least 1 Common (prevents 50g barracks from bypassing rarity tiers)
  //    and respects the player's 4-Rarity-Slot cap (max 1 Epic, max 1 Legendary).
  for (const st of STAGES) {
    const rarities = st.enemyDeck.map((id) => UNITS[id].rarity);
    assert.ok(
      rarities.includes('common'),
      `Stage ${st.id} enemyDeck must include a common unit to keep 50g barracks fair`
    );
    assert.ok(
      rarities.filter((r) => r === 'epic').length <= 1,
      `Stage ${st.id} enemyDeck must not stack multiple Epic units`
    );
    assert.ok(
      rarities.filter((r) => r === 'legendary').length <= 1,
      `Stage ${st.id} enemyDeck must not stack multiple Legendary units`
    );
    // Effective AI passive income (aiGoldPerSec * 0.72) stays within fair bounds of maxed player Keep (2.96 g/s)
    assert.ok(
      st.aiGoldPerSec * 0.72 <= 3.0,
      `Stage ${st.id} effective AI income ${(st.aiGoldPerSec * 0.72).toFixed(2)} g/s exceeds fair cap`
    );
  }

  // 2. Stage 20 Enemy Keep HP stays checkmatable relative to Lv.10 player Keep (3,354 HP)
  const s20 = getStageDef(20);
  const s20Map = buildIslandMap(s20.topology, s20.id, 10, s20.enemyStatMult);
  const s20EnemyKeepHp = s20Map.tiles.get(s20Map.enemyKeepKey)!.building!.maxHp;
  assert.ok(
    s20EnemyKeepHp <= 4500,
    `Stage 20 Enemy Keep HP (${s20EnemyKeepHp}) is too high for fair checkmate`
  );

  // 3. Deterministic headless battle clearances for Stage 1 (Lv1 starter), Stage 10 (Lv5 F2P), and Stage 20 (Lv10 maxed)
  const runDeterministicMatch = (
    stageId: number,
    keepLv: number,
    unitLv: number,
    rank: 0 | 1 | 2,
    deck: UnitId[],
    seed: number
  ) => {
    let s = seed >>> 0;
    const rng = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 0x100000000;
    };
    const save = createDefaultSave();
    save.keepLevel = keepLv;
    save.activeDeck = [...deck];
    for (const id of deck) {
      save.units[id].unlocked = true;
      save.units[id].level = unitLv;
      save.units[id].rank = rank;
    }
    const stage = getStageDef(stageId);
    const eng = new BattleEngine({ stage, save, enableTutorial: false, rng });
    let elapsed = 0;
    let cd = 0;
    while (eng.outcome === 'ongoing' && elapsed < stage.matchSeconds + 5) {
      eng.step(0.05);
      elapsed += 0.05;
      cd -= 0.05;
      if (cd <= 0) {
        cd = 0.6;
        const frontier = [...eng.tiles.values()].filter(
          (t) => !t.revealed && t.owner === 'player' && eng.isPlayerTileFrontier(t.key)
        );
        const scored = frontier
          .map((t) => {
            let score = 60 + (8 - t.r) * 2;
            if (t.intent === 'mine') score = 200 - t.cost * 0.2;
            else if (t.intent === 'barracks') {
              score = 100 + (8 - t.r) * 4;
              if (deck.length >= 3 && t.cost === 100) score += 25;
              if (deck.length >= 4 && t.cost === 250 && elapsed > 45) score += 35;
            } else if (t.intent === 'tower') score = 85 + (8 - t.r) * 3;
            return { t, score };
          })
          .sort((a, b) => b.score - a.score);
        if (scored[0]) {
          if (eng.canPlayerFlip(scored[0].t.key)) {
            eng.flipTileByPlayer(scored[0].t.key);
          } else if (scored[0].t.intent !== 'mine') {
            const aff = scored.find((x) => eng.canPlayerFlip(x.t.key));
            if (aff && (aff.t.cost <= 50 || eng.playerGold >= aff.t.cost)) {
              eng.flipTileByPlayer(aff.t.key);
            }
          }
        }
      }
    }
    return eng.outcome;
  };

  assert.ok(
    runDeterministicMatch(1, 1, 1, 0, ['trench_warden'], 118).startsWith('victory'),
    'Stage 1 must be winnable with Lv.1 starter squad'
  );
  assert.ok(
    runDeterministicMatch(
      10,
      5,
      5,
      0,
      ['trench_warden', 'cinder_trooper', 'aegis_automaton'],
      271
    ).startsWith('victory'),
    'Stage 10 must be winnable with Lv.5 F2P squad'
  );
  assert.ok(
    runDeterministicMatch(
      20,
      10,
      10,
      2,
      ['trench_warden', 'cinder_trooper', 'aegis_automaton', 'siege_dreadnought'],
      721
    ).startsWith('victory'),
    'Stage 20 must be winnable with Lv.10 maxed squad'
  );

  // 4. Official gacha odds copy in both ZH and EN matches GACHA_CONFIG.pullBaseCoins
  const expectedCoinsStr = `${GACHA_CONFIG.pullBaseCoins.common}/${GACHA_CONFIG.pullBaseCoins.rare}/${GACHA_CONFIG.pullBaseCoins.epic}/${GACHA_CONFIG.pullBaseCoins.legendary}`;
  assert.ok(
    zh.armory.oddsLines.some((line) => line.includes(expectedCoinsStr)),
    `ZH oddsLines must display exact bonus coins (${expectedCoinsStr})`
  );
  assert.ok(
    en.armory.oddsLines.some((line) => line.includes(expectedCoinsStr)),
    `EN oddsLines must display exact bonus coins (${expectedCoinsStr})`
  );
});

test('CG tier rules: unscathed Checkmate (V3/D3), damaged Checkmate (V2/D2), and Time-up Territory (V1/D1)', () => {
  const baseSnap = new BattleEngine({
    stage: getStageDef(1),
    save: createDefaultSave(),
    enableTutorial: false,
  }).getSnapshot();

  // Victory III: unscathed Player Core shatters Enemy Core
  const v3 = resolveBattleCgTier({
    ...baseSnap,
    outcome: 'victory_checkmate',
    playerKeepHp: 1200,
    playerKeepMaxHp: 1200,
    playerKeepEverDamaged: false,
    enemyKeepHp: 0,
    playerTileCount: 38,
    enemyTileCount: 62,
  });
  assert.equal(v3.tier, 'victory_3');
  assert.equal(v3.isUnscathed, true);

  // Victory II: damaged Player Core shatters Enemy Core (any territory %)
  const v2 = resolveBattleCgTier({
    ...baseSnap,
    outcome: 'victory_checkmate',
    playerKeepHp: 900,
    playerKeepMaxHp: 1200,
    playerKeepEverDamaged: true,
    enemyKeepHp: 0,
    playerTileCount: 45,
    enemyTileCount: 55,
  });
  assert.equal(v2.tier, 'victory_2');
  assert.equal(v2.isUnscathed, false);
  assert.equal(v2.lossPct, 25);

  // Victory I: timer expired, won on territory (even if unscathed or 80% tiles)
  const v1 = resolveBattleCgTier({
    ...baseSnap,
    outcome: 'victory_territory',
    playerKeepHp: 1200,
    playerKeepMaxHp: 1200,
    playerKeepEverDamaged: false,
    enemyKeepHp: 1200,
    playerTileCount: 80,
    enemyTileCount: 20,
  });
  assert.equal(v1.tier, 'victory_1');
  assert.equal(v1.playerTerritoryPct, 80);

  // Defeat III: unscathed Enemy Core shatters Player Core
  const d3 = resolveBattleCgTier({
    ...baseSnap,
    outcome: 'defeat_checkmate',
    playerKeepHp: 0,
    enemyKeepHp: 1200,
    enemyKeepMaxHp: 1200,
    enemyKeepEverDamaged: false,
    playerTileCount: 60,
    enemyTileCount: 40,
  });
  assert.equal(d3.tier, 'defeat_3');
  assert.equal(d3.isUnscathed, true);

  // Defeat II: damaged Enemy Core shatters Player Core
  const d2 = resolveBattleCgTier({
    ...baseSnap,
    outcome: 'defeat_checkmate',
    playerKeepHp: 0,
    enemyKeepHp: 400,
    enemyKeepMaxHp: 1200,
    enemyKeepEverDamaged: true,
    playerTileCount: 62,
    enemyTileCount: 38,
  });
  assert.equal(d2.tier, 'defeat_2');
  assert.equal(d2.isUnscathed, false);
  assert.equal(d2.lossPct, 67);

  // Defeat I: timer expired, lost on territory
  const d1 = resolveBattleCgTier({
    ...baseSnap,
    outcome: 'defeat_territory',
    playerTileCount: 25,
    enemyTileCount: 75,
  });
  assert.equal(d1.tier, 'defeat_1');
  assert.equal(d1.enemyTerritoryPct, 75);
});
