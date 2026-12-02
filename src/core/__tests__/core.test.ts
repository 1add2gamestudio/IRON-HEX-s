import assert from 'node:assert/strict';
import test from 'node:test';
import { getAdaptiveAiModifiers } from '../ai';
import { BattleEngine } from '../battleEngine';
import { createSquadEntities } from '../battleQueries';
import {
  computeBuildingDamage,
  computeUnitDamage,
  evaluateBattleOutcome,
  tryPaintTileOnEntry,
} from '../combat';
import { getMineYield, resolveTileFlip } from '../economy';
import { executeArmoryRequisition, getNextLegendaryRate } from '../gacha';
import { buildIslandMap, findNextHexOnPath, isAdjacentToOwner } from '../hexMath';
import {
  applyRewardGrant,
  canPromoteUnit,
  claimCheckIn,
  normalizeActiveDeck,
  promoteUnit,
  settleBattleResult,
  toggleDeckUnit,
  upgradeKeep,
  upgradeUnit,
} from '../metaRules';
import { LEVEL_MILESTONES, RANKS } from '../../data/rewards';
import { formatStageCode, getStageDef, STAGES } from '../../data/stages';
import {
  BUILDING_STATS,
  getUnitRankLabel,
  getUnitScaledStats,
  MAX_UNIT_LEVEL,
} from '../../data/units';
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

  // Siege Dreadnought (2x building + 1.1x keep bonus) vs Core Reactor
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
  assert.equal(computeBuildingDamage(dread, keep), 110);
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
  assert.equal(getMineYield(50, false), 20);
  assert.equal(getMineYield(50, true), 30);
  assert.equal(getMineYield(100, false), 32);
  assert.equal(getMineYield(250, false), 52);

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

test('Gacha rules: base frame drops, duplicate copies stored for manual Squad promotion, and overflow refund', () => {
  assert.equal(getNextLegendaryRate(0, false), 0.018);
  assert.equal(getNextLegendaryRate(16, false), 0.018);
  assert.ok(Math.abs(getNextLegendaryRate(17, false) - 0.098) < 1e-6);
  assert.ok(Math.abs(getNextLegendaryRate(18, false) - 0.178) < 1e-6);
  assert.equal(getNextLegendaryRate(29, false), 1.0);

  assert.equal(getNextLegendaryRate(0, true), 0.035);
  assert.equal(getNextLegendaryRate(9, true), 0.035);
  assert.equal(getNextLegendaryRate(10, true), 0.195);
  assert.equal(getNextLegendaryRate(18, true), 0.195);
  assert.equal(getNextLegendaryRate(29, true), 1.0);

  // Verify 10-pull hard pity unlocks an unowned Legendary at base rank 0 (S)
  const save = createDefaultSave();
  assert.equal(save.crystals, 240);
  save.crystals = 1200;
  save.gacha.legendaryPity = 20;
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

  // Verify duplicate pull stores copy instead of auto-promoting, then manual promoteUnit advances rank
  const dupSave = createDefaultSave();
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

test('Meta progression: Rank 5/10/15/20 milestones (2/4/6/10 pulls), Reactor Lv.1-10 (1-10 pulls), +1 trophy per win', () => {
  assert.deepEqual(
    RANKS.slice(1).map((r) => [r.trophiesRequired, r.reward.crystals]),
    [
      [5, 240],
      [10, 480],
      [15, 720],
      [20, 1200],
    ]
  );
  assert.equal(LEVEL_MILESTONES.length, 10);
  for (let lv = 1; lv <= 10; lv++) {
    assert.equal(LEVEL_MILESTONES[lv - 1].level, lv);
    assert.equal(LEVEL_MILESTONES[lv - 1].reward.crystals, lv * 120);
  }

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


