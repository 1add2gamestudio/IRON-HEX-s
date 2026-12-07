import { BUILDING_STATS, getKeepStats, UNITS } from '../data/units';
import type { HapticStrength } from '../platform/haptics';
import type {
  BattleOutcome,
  BattleSnapshot,
  EliteRevealEvent,
  FloatingText,
  HexTile,
  Particle,
  Projectile,
  Rarity,
  SaveData,
  StageDef,
  TutorialStepState,
  UnitEntity,
  UnitId,
} from '../types/game';
import { chooseAiFlipTarget, getAdaptiveAiModifiers } from './ai';
import {
  type BattleSimContext,
  stepBuildings,
  stepProjectiles,
  stepUnits,
} from './battleCombatStep';
import { appendBurstParticles, createSquadEntities } from './battleQueries';
import { countTerritories, evaluateBattleOutcome } from './combat';
import { getMineYield, resolveTileFlip } from './economy';
import { buildIslandMap, getConnectedOwnerKeys, isFrontierBuildableTile } from './hexMath';

const GARRISON_RARITY_PRIORITY: Record<Rarity, number> = {
  legendary: 4,
  epic: 3,
  rare: 2,
  common: 1,
};

export interface BattleEvents {
  onSfx?: (
    kind: 'flip' | 'coin' | 'spawn' | 'hit' | 'boom' | 'victory' | 'defeat' | 'epic_reveal' | 'legendary'
  ) => void;
  onHaptic?: (strength: HapticStrength) => void;
  onTutorialComplete?: () => void;
}

export interface BattleInitOptions {
  stage: StageDef;
  save: SaveData;
  bonusStartingGold?: number;
  enableTutorial?: boolean;
  events?: BattleEvents;
  rng?: () => number;
}

export class BattleEngine {
  public readonly stage: StageDef;
  public readonly tiles: Map<string, HexTile>;
  public readonly units: UnitEntity[] = [];
  public readonly projectiles: Projectile[] = [];
  public readonly particles: Particle[] = [];
  public readonly floatingTexts: FloatingText[] = [];

  public playerKeepKey: string;
  public enemyKeepKey: string;
  public playerGold: number;
  public aiGold: number;
  public timeRemaining: number;
  public elapsedSec = 0;
  public outcome: BattleOutcome = 'ongoing';
  public hitstopTimer = 0;
  public shakeIntensity = 0;

  public tilesFlipped = 0;
  public minesBuilt = 0;
  public buildingsDestroyed = 0;
  public playerKeepEverDamaged = false;
  public playerKeepDamageTaken = 0;
  public enemyKeepEverDamaged = false;
  public enemyKeepDamageTaken = 0;
  public tutorial: TutorialStepState;

  public boardVersion = 0;

  private readonly playerDeck: UnitId[];
  private readonly unitLevels: Record<UnitId, number>;
  private readonly unitRanks: Record<UnitId, number>;
  private readonly playerPassiveIncome: number;
  private readonly enemyUnitLevel: number;
  private readonly enemyStatMult: number;
  private readonly aiFlipCooldown: number;
  private readonly rng: () => number;
  private readonly events: BattleEvents;

  private readonly tutMineKey: string;
  private readonly tutLeftKey: string;
  private readonly tutRightKey: string;
  private tutorialPostTimer = 0;

  private aiTimer = 1.1;
  private consecutiveEmptyMystery = 0;
  private idCounter = 1;
  private lastBanner: string | null = null;
  private bannerTimer = 0;
  private overclockTriggered = false;
  private keepWarn50Triggered = false;
  private keepWarn25Triggered = false;
  private playerGarrison50Triggered = false;
  private playerGarrison25Triggered = false;
  private enemyGarrison50Triggered = false;
  private enemyGarrison25Triggered = false;
  private lastKeepHitHapticSec = -10;
  private eliteRevealSeq = 0;
  private lastEliteReveal: EliteRevealEvent | null = null;
  private cachedConnVersion = -1;
  private playerConnectedKeys = new Set<string>();
  private enemyConnectedKeys = new Set<string>();
  private readonly playerBuildings: HexTile[] = [];
  private readonly enemyBuildings: HexTile[] = [];
  private readonly simCtx: BattleSimContext;

  constructor(opts: BattleInitOptions) {
    this.stage = opts.stage;
    this.rng = opts.rng ?? Math.random;
    this.events = opts.events ?? {};

    const adaptive = getAdaptiveAiModifiers(opts.save.consecutiveLosses);
    this.enemyStatMult = Number((opts.stage.enemyStatMult * adaptive.statMult).toFixed(3));
    this.enemyUnitLevel = Math.min(10, 1 + Math.floor(opts.stage.id / 2.2));
    this.aiFlipCooldown = opts.stage.aiFlipCooldownSec * adaptive.cooldownMult;

    const map = buildIslandMap(
      opts.stage.topology,
      opts.stage.id,
      opts.save.keepLevel,
      this.enemyStatMult
    );
    this.tiles = map.tiles;
    this.playerKeepKey = map.playerKeepKey;
    this.enemyKeepKey = map.enemyKeepKey;
    this.tutMineKey = map.playerMineKey;
    this.tutLeftKey = map.leftBarracksKey;
    this.tutRightKey = map.rightBarracksKey;

    this.playerDeck =
      opts.save.activeDeck.length > 0 ? [...opts.save.activeDeck] : ['trench_warden'];
    this.unitLevels = Object.fromEntries(
      Object.entries(opts.save.units).map(([id, prog]) => [id, prog.level])
    ) as Record<UnitId, number>;
    this.unitRanks = Object.fromEntries(
      Object.entries(opts.save.units).map(([id, prog]) => [id, prog.rank ?? 0])
    ) as Record<UnitId, number>;

    this.playerPassiveIncome = getKeepStats(opts.save.keepLevel).passiveIncome;
    this.playerGold = (opts.stage.id === 1 ? 70 : 50) + (opts.bonusStartingGold ?? 0);
    this.aiGold = opts.stage.id <= 2 ? 45 : opts.stage.id <= 5 ? 35 : 30;
    this.aiTimer = opts.stage.id === 1 ? 2.6 : 1.6;
    this.timeRemaining = opts.stage.matchSeconds;

    const runTut = Boolean(opts.enableTutorial && opts.stage.id === 1);
    this.tutorial = {
      active: runTut,
      stepIndex: 0,
      targetTileKey: runTut ? this.tutMineKey : null,
    };

    this.simCtx = this.createSimContext();
    this.ensureConnectedSets();
    this.seedEnemyStartingOutposts();
  }

  private ensureConnectedSets(): void {
    if (this.cachedConnVersion === this.boardVersion) return;
    this.playerConnectedKeys = getConnectedOwnerKeys(this.playerKeepKey, this.tiles, 'player');
    this.enemyConnectedKeys = getConnectedOwnerKeys(this.enemyKeepKey, this.tiles, 'enemy');
    this.cachedConnVersion = this.boardVersion;
  }

  public isPlayerTileConnected(tileKey: string): boolean {
    this.ensureConnectedSets();
    return this.playerConnectedKeys.has(tileKey);
  }

  public isPlayerTileFrontier(tileKey: string): boolean {
    this.ensureConnectedSets();
    return isFrontierBuildableTile(
      this.tiles.get(tileKey),
      this.tiles,
      this.playerConnectedKeys,
      'player'
    );
  }

  private seedEnemyStartingOutposts(): void {
    this.ensureConnectedSets();
    // Stage 3+: Enemy starts with an operational Mine on its frontier; Stage 6+: also an operational Barracks!
    if (this.stage.id >= 3) {
      const starterMine = [...this.tiles.values()].find(
        (t) =>
          t.r < 0 &&
          t.fixedMine &&
          isFrontierBuildableTile(t, this.tiles, this.enemyConnectedKeys, 'enemy')
      );
      if (starterMine) {
        this.executeFlip(starterMine, 'enemy');
        starterMine.flipAnim = 1;
      }
    }
    if (this.stage.id >= 6) {
      this.ensureConnectedSets();
      const starterBarracks = [...this.tiles.values()].find(
        (t) =>
          t.r <= -6 &&
          t.intent === 'barracks' &&
          isFrontierBuildableTile(t, this.tiles, this.enemyConnectedKeys, 'enemy')
      );
      if (starterBarracks) {
        this.executeFlip(starterBarracks, 'enemy');
        starterBarracks.flipAnim = 1;
      }
    }
  }

  public skipTutorial(): void {
    this.tutorial = { active: false, stepIndex: 4, targetTileKey: null };
    this.tutorialPostTimer = 0;
  }

  public isTutorialLocked(): boolean {
    return this.tutorial.active && this.tutorial.targetTileKey !== null;
  }

  public canPlayerFlip(tileKey: string): boolean {
    if (this.outcome !== 'ongoing') return false;
    const tile = this.tiles.get(tileKey);
    if (!tile || tile.revealed || tile.owner !== 'player') return false;
    if (this.tutorial.active && this.tutorial.targetTileKey && tileKey !== this.tutorial.targetTileKey) {
      return false;
    }
    if (this.playerGold < tile.cost) return false;
    return this.isPlayerTileFrontier(tileKey);
  }

  public flipTileByPlayer(tileKey: string): boolean {
    if (!this.canPlayerFlip(tileKey)) {
      if (this.outcome === 'ongoing') {
        const tile = this.tiles.get(tileKey);
        const matchesTutorial =
          !this.tutorial.active ||
          !this.tutorial.targetTileKey ||
          tileKey === this.tutorial.targetTileKey;
        if (
          tile &&
          !tile.revealed &&
          tile.owner === 'player' &&
          matchesTutorial &&
          this.playerGold < tile.cost &&
          this.isPlayerTileFrontier(tileKey)
        ) {
          this.events.onHaptic?.('error');
          this.events.onSfx?.('hit');
        }
      }
      return false;
    }
    const tile = this.tiles.get(tileKey)!;
    this.playerGold -= tile.cost;
    this.tilesFlipped++;
    this.executeFlip(tile, 'player');
    this.advanceTutorialAfterFlip(tileKey);
    return true;
  }

  private advanceTutorialAfterFlip(tileKey: string): void {
    if (!this.tutorial.active) return;
    if (this.tutorial.stepIndex === 0 && tileKey === this.tutMineKey) {
      this.playerGold = Math.max(this.playerGold, 55);
      this.tutorial = { active: true, stepIndex: 1, targetTileKey: this.tutLeftKey };
    } else if (this.tutorial.stepIndex === 1 && tileKey === this.tutLeftKey) {
      this.playerGold = Math.max(this.playerGold, 55);
      this.tutorial = { active: true, stepIndex: 2, targetTileKey: this.tutRightKey };
    } else if (this.tutorial.stepIndex === 2 && tileKey === this.tutRightKey) {
      this.tutorial = { active: true, stepIndex: 3, targetTileKey: null };
      this.tutorialPostTimer = 5.0;
      this.events.onTutorialComplete?.();
    } else if (this.tutorial.stepIndex === 3) {
      this.tutorial = { active: false, stepIndex: 4, targetTileKey: null };
      this.tutorialPostTimer = 0;
    }
  }

  private executeFlip(tile: HexTile, owner: 'player' | 'enemy'): void {
    tile.owner = owner;
    tile.flipAnim = 0;

    const deck = owner === 'player' ? this.playerDeck : this.stage.enemyDeck;
    const res = resolveTileFlip(tile, {
      owner,
      deck,
      playerMineBias: this.stage.playerMineBias,
      consecutiveEmptyMystery: this.consecutiveEmptyMystery,
      enemyStatMult: this.enemyStatMult,
      nextBuildingId: () => `b_${this.idCounter++}`,
      rng: this.rng,
    });

    tile.building = res.building;
    // Every flipped tile stays permanently revealed (25g blank/cache tiles remain open flat territory and never reset)
    tile.revealed = true;
    this.boardVersion++;

    if (owner === 'player') {
      if (res.outcome === 'empty' || res.outcome === 'cache') {
        this.consecutiveEmptyMystery = res.outcome === 'empty' ? this.consecutiveEmptyMystery + 1 : 0;
      }
      if (res.outcome === 'mine') this.minesBuilt++;
      this.playerGold += res.goldRefund;

      const unlockedRarity =
        res.outcome === 'barracks' && res.unitId ? UNITS[res.unitId].rarity : null;
      const isEliteUnlock =
        unlockedRarity === 'epic' || unlockedRarity === 'legendary';

      if (isEliteUnlock && res.unitId) {
        const isLeg = unlockedRarity === 'legendary';
        this.eliteRevealSeq++;
        this.lastEliteReveal = {
          seq: this.eliteRevealSeq,
          unitId: res.unitId,
          rarity: unlockedRarity,
          tier: tile.cost,
        };
        this.shakeIntensity = Math.max(this.shakeIntensity, isLeg ? 6.5 : 3.8);
        this.events.onSfx?.(isLeg ? 'legendary' : 'epic_reveal');
        this.events.onHaptic?.(isLeg ? 'celebration' : 'success');
        appendBurstParticles(
          this.particles,
          tile.x,
          tile.y,
          isLeg ? '#FACC15' : '#C084FC',
          1,
          'ring',
          this.rng
        );
        appendBurstParticles(
          this.particles,
          tile.x,
          tile.y,
          isLeg ? '#FEF08A' : '#E9D5FF',
          isLeg ? 16 : 12,
          'spark',
          this.rng
        );
      } else {
        this.events.onSfx?.(res.outcome === 'mine' || res.outcome === 'cache' ? 'coin' : 'flip');
        const flipHaptic: HapticStrength =
          res.outcome === 'cache'
            ? 'success'
            : res.outcome === 'empty'
              ? 'light'
              : tile.cost >= 250 || res.outcome === 'tower'
                ? 'heavy'
                : 'medium';
        this.events.onHaptic?.(flipHaptic);
      }
      this.spawnFlipPop(tile, res.outcome, res.fallbackBoosted);
    } else {
      this.aiGold += res.goldRefund;
    }

    appendBurstParticles(this.particles, tile.x, tile.y, owner === 'player' ? '#69C974' : '#F97316', 10, 'spark', this.rng);
  }

  private triggerKeepGarrison(owner: 'player' | 'enemy', waves: 1 | 2): void {
    const keepTile = this.tiles.get(owner === 'player' ? this.playerKeepKey : this.enemyKeepKey);
    if (!keepTile) return;

    const deck = owner === 'player' ? this.playerDeck : this.stage.enemyDeck;
    const sorted = [...deck].sort(
      (a, b) => GARRISON_RARITY_PRIORITY[UNITS[b].rarity] - GARRISON_RARITY_PRIORITY[UNITS[a].rarity]
    );
    const chosenUnit = sorted[0] ?? 'trench_warden';
    const level = owner === 'player' ? (this.unitLevels[chosenUnit] ?? 1) : this.enemyUnitLevel;
    const rank = owner === 'player' ? (this.unitRanks[chosenUnit] ?? 0) : 0;

    for (let w = 0; w < waves; w++) {
      const spawned = createSquadEntities({
        tile: keepTile,
        owner,
        unitId: chosenUnit,
        unitLevel: level,
        unitRank: rank,
        barracksTier: 100,
        enemyStatMult: this.enemyStatMult,
        nextId: () => `u_${this.idCounter++}`,
        rng: this.rng,
      });
      for (const u of spawned) {
        u.x += w === 0 ? -0.35 : 0.35;
        u.y += owner === 'player' ? -0.45 : 0.45;
      }
      this.units.push(...spawned);
    }

    if (owner === 'player') {
      const bonusGold = waves === 2 ? 45 : 30;
      this.playerGold += bonusGold;
      this.addFloat(keepTile.x, keepTile.y - 0.85, `GARRISON +${bonusGold}g!`, '#86EFAC', 1.25);
      this.lastBanner = 'garrison_player';
      this.bannerTimer = 2.8;
    } else {
      this.aiGold += 25;
      this.addFloat(keepTile.x, keepTile.y + 0.85, 'ENEMY GARRISON!', '#FCA5A5', 1.2);
      this.lastBanner = 'garrison_enemy';
      this.bannerTimer = 2.6;
    }

    appendBurstParticles(
      this.particles,
      keepTile.x,
      keepTile.y,
      owner === 'player' ? '#4ADE80' : '#F97316',
      16,
      'spark',
      this.rng
    );
    this.events.onSfx?.('spawn');
  }

  private spawnFlipPop(tile: HexTile, outcome: string, fallbackBoosted?: boolean): void {
    if (outcome === 'barracks' && tile.cost >= 100) {
      const bonusPct = Math.round(((BUILDING_STATS.barracksStatMult[tile.cost] ?? 1) - 1) * 100);
      if (fallbackBoosted && bonusPct > 0) {
        this.addFloat(tile.x, tile.y - 0.35, `ELITE +${bonusPct}%!`, '#FDE047', 1.25);
        return;
      }
      if (bonusPct > 0) {
        this.addFloat(
          tile.x,
          tile.y - 0.35,
          `BARRACKS +${bonusPct}%`,
          tile.cost >= 250 ? '#FDE047' : '#86EFAC',
          1.15
        );
        return;
      }
    }
    const labelMap: Record<string, { text: string; color: string }> = {
      mine: { text: '+MINE', color: '#FAD02C' },
      barracks: { text: 'BARRACKS', color: '#86EFAC' },
      tower: { text: 'TURRET', color: '#93C5FD' },
      empty: { text: '+5g', color: '#CBD5E1' },
      cache: { text: '+50g!', color: '#FDE047' },
    };
    const pop = labelMap[outcome] ?? { text: 'OPEN', color: '#FFFFFF' };
    this.addFloat(tile.x, tile.y - 0.35, pop.text, pop.color, 1.05);
  }

  public step(rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    this.updateVisualTimers(dt);

    if (this.outcome !== 'ongoing') return;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.tutorial.active && this.tutorial.stepIndex === 3 && this.tutorialPostTimer > 0) {
      this.tutorialPostTimer = Math.max(0, this.tutorialPostTimer - dt);
      if (this.tutorialPostTimer <= 0) {
        this.tutorial = { active: false, stepIndex: 4, targetTileKey: null };
      }
    }

    // Freeze battle countdown & enemy pressure while waiting on mandatory guided steps (0–2)
    if (this.isTutorialLocked()) {
      return;
    }

    this.elapsedSec += dt;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    const isOverclock = this.timeRemaining <= 60 && this.stage.matchSeconds >= 120;
    if (isOverclock && !this.overclockTriggered) {
      this.overclockTriggered = true;
      this.lastBanner = 'overclock';
      this.bannerTimer = 3.2;
      this.events.onSfx?.('coin');
      this.events.onHaptic?.('warning');
    }

    // Anti-snowball Underdog Economy Catch-Up: losing territory side gets up to +40% (player) / +25% (enemy) passive income boost
    const counts = countTerritories(this.tiles);
    const playerDeficit = Math.max(0, counts.enemy - counts.player);
    const enemyDeficit = Math.max(0, counts.player - counts.enemy);
    const playerCatchup = 1 + Math.min(0.4, (playerDeficit / 14) * 0.4);
    const enemyCatchup = 1 + Math.min(0.25, (enemyDeficit / 14) * 0.25);

    const mult = isOverclock ? 1.5 : 1.0;
    this.playerGold += this.playerPassiveIncome * mult * playerCatchup * dt;
    this.aiGold += this.stage.aiGoldPerSec * 0.72 * mult * enemyCatchup * dt;

    this.updateAi(dt, isOverclock);
    this.refreshBuildingLists();
    stepBuildings(this.simCtx, dt, isOverclock);
    stepUnits(this.simCtx, dt);
    stepProjectiles(this.simCtx, dt);
    this.cleanupDeadUnits();
    this.checkOutcome();
  }

  private refreshBuildingLists(): void {
    this.playerBuildings.length = 0;
    this.enemyBuildings.length = 0;
    for (const tile of this.tiles.values()) {
      const b = tile.building;
      if (!b || b.hp <= 0) continue;
      if (b.owner === 'player') this.playerBuildings.push(tile);
      else this.enemyBuildings.push(tile);
    }
  }

  private createSimContext(): BattleSimContext {
    return {
      tiles: this.tiles,
      playerBuildings: this.playerBuildings,
      enemyBuildings: this.enemyBuildings,
      units: this.units,
      projectiles: this.projectiles,
      playerKeepKey: this.playerKeepKey,
      enemyKeepKey: this.enemyKeepKey,
      unitLevels: this.unitLevels,
      unitRanks: this.unitRanks,
      enemyUnitLevel: this.enemyUnitLevel,
      enemyStatMult: this.enemyStatMult,
      rng: this.rng,
      nextId: (prefix) => `${prefix}_${this.idCounter++}`,
      addGold: (owner, amount) => {
        if (owner === 'player') this.playerGold += amount;
        else this.aiGold += amount;
      },
      addFloat: (x, y, text, color, scale) => this.addFloat(x, y, text, color, scale),
      burst: (x, y, color, count, kind) =>
        appendBurstParticles(this.particles, x, y, color, count, kind, this.rng),
      onSfx: (kind) => this.events.onSfx?.(kind),
      onHaptic: (strength) => this.events.onHaptic?.(strength),
      onTilePainted: () => {
        this.boardVersion++;
      },
      onKeepDamaged: (owner, dmg) => {
        if (dmg <= 0) return;
        if (owner === 'player') {
          this.playerKeepEverDamaged = true;
          this.playerKeepDamageTaken += dmg;
          const pKeep = this.tiles.get(this.playerKeepKey)?.building;
          if (pKeep && pKeep.maxHp > 0 && pKeep.hp > 0) {
            const hpRatio = pKeep.hp / pKeep.maxHp;
            if (hpRatio <= 0.25 && !this.keepWarn25Triggered) {
              this.keepWarn25Triggered = true;
              this.lastKeepHitHapticSec = this.elapsedSec;
              this.events.onHaptic?.('warning');
              if (!this.playerGarrison25Triggered) {
                this.playerGarrison25Triggered = true;
                this.triggerKeepGarrison('player', 2);
              }
            } else if (hpRatio <= 0.5 && !this.keepWarn50Triggered) {
              this.keepWarn50Triggered = true;
              this.lastKeepHitHapticSec = this.elapsedSec;
              this.events.onHaptic?.('warning');
              if (!this.playerGarrison50Triggered) {
                this.playerGarrison50Triggered = true;
                this.triggerKeepGarrison('player', 1);
              }
            } else if (this.elapsedSec - this.lastKeepHitHapticSec >= 0.6) {
              this.lastKeepHitHapticSec = this.elapsedSec;
              this.events.onHaptic?.('light');
            }
          }
        } else {
          this.enemyKeepEverDamaged = true;
          this.enemyKeepDamageTaken += dmg;
          const eKeep = this.tiles.get(this.enemyKeepKey)?.building;
          if (eKeep && eKeep.maxHp > 0 && eKeep.hp > 0) {
            const hpRatio = eKeep.hp / eKeep.maxHp;
            if (hpRatio <= 0.25 && this.stage.id >= 3 && !this.enemyGarrison25Triggered) {
              this.enemyGarrison25Triggered = true;
              this.triggerKeepGarrison('enemy', 1);
            } else if (hpRatio <= 0.5 && this.stage.id >= 2 && !this.enemyGarrison50Triggered) {
              this.enemyGarrison50Triggered = true;
              this.triggerKeepGarrison('enemy', 1);
            }
          }
        }
      },
      onBuildingDestroyed: (wasKeep, owner) => {
        if (owner === 'enemy') {
          this.buildingsDestroyed++;
          if (!wasKeep && this.buildingsDestroyed >= 2 && this.buildingsDestroyed % 2 === 0) {
            this.lastBanner = 'breach_streak';
            this.bannerTimer = 2.4;
          }
        }
        this.boardVersion++;
        this.shakeIntensity = wasKeep ? 9 : 4;
        this.hitstopTimer = wasKeep ? 0.08 : 0.035;
        this.events.onSfx?.('boom');
        this.events.onHaptic?.(wasKeep ? 'heavy' : owner === 'enemy' ? 'medium' : 'warning');
      },
    };
  }

  private updateVisualTimers(dt: number): void {
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 18);
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.lastBanner = null;
    }
    for (const tile of this.tiles.values()) {
      if (tile.flipAnim < 1) tile.flipAnim = Math.min(1, tile.flipAnim + dt * 4.5);
      if (tile.paintAnim < 1) tile.paintAnim = Math.min(1, tile.paintAnim + dt * 4);
      if (tile.building) {
        if (tile.building.hitFlash > 0) {
          tile.building.hitFlash = Math.max(0, tile.building.hitFlash - dt * 6);
        }
        if (tile.building.recoil && tile.building.recoil > 0) {
          tile.building.recoil = Math.max(0, tile.building.recoil - dt * 6.5);
        }
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.y -= dt * 0.85;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private updateAi(dt: number, isOverclock: boolean): void {
    if (this.isTutorialLocked()) return;
    this.aiTimer -= dt;
    if (this.aiTimer > 0) return;

    const target = chooseAiFlipTarget({
      tiles: this.tiles,
      units: this.units,
      aiGold: this.aiGold,
      elapsedSec: this.elapsedSec,
      stageId: this.stage.id,
      enemyKeepKey: this.enemyKeepKey,
      enemyKeepTile: this.tiles.get(this.enemyKeepKey) ?? null,
    });
    if (target) {
      this.aiGold -= target.cost;
      this.executeFlip(target, 'enemy');
      this.aiTimer = this.aiFlipCooldown / (isOverclock ? 1.35 : 1);
    } else {
      this.aiTimer = 0.7;
    }
  }

  private checkOutcome(): void {
    const pKeep = this.tiles.get(this.playerKeepKey)?.building ?? null;
    const eKeep = this.tiles.get(this.enemyKeepKey)?.building ?? null;
    const counts = countTerritories(this.tiles);
    const next = evaluateBattleOutcome({
      playerKeep: pKeep,
      enemyKeep: eKeep,
      timeRemaining: this.timeRemaining,
      playerTiles: counts.player,
      enemyTiles: counts.enemy,
      playerGold: this.playerGold,
      aiGold: this.aiGold,
    });
    if (next !== 'ongoing') {
      this.outcome = next;
      const won = next === 'victory_checkmate' || next === 'victory_territory';
      this.events.onSfx?.(won ? 'victory' : 'defeat');
      const endHaptic: HapticStrength =
        next === 'victory_checkmate' || (won && !this.playerKeepEverDamaged)
          ? 'celebration'
          : won
            ? 'success'
            : 'error';
      this.events.onHaptic?.(endHaptic);
    }
  }

  private cleanupDeadUnits(): void {
    for (let i = this.units.length - 1; i >= 0; i--) {
      if (this.units[i].dead) this.units.splice(i, 1);
    }
  }

  private addFloat(x: number, y: number, text: string, color: string, scale = 1): void {
    if (this.floatingTexts.length >= 18) {
      this.floatingTexts.shift();
    }
    this.floatingTexts.push({ x, y, text, color, life: 0.8, maxLife: 0.8, scale });
  }

  public getSnapshot(): BattleSnapshot {
    const counts = countTerritories(this.tiles);
    const pKeep = this.tiles.get(this.playerKeepKey)?.building;
    const eKeep = this.tiles.get(this.enemyKeepKey)?.building;
    const isOverclock = this.timeRemaining <= 60 && this.stage.matchSeconds >= 120;
    const mult = isOverclock ? 1.5 : 1;

    let mineIncome = 0;
    for (const tile of this.tiles.values()) {
      if (tile.building?.kind === 'mine' && tile.building.owner === 'player' && tile.building.hp > 0) {
        mineIncome += getMineYield(tile.building.tier, isOverclock) / tile.building.interval;
      }
    }

    return {
      stageId: this.stage.id,
      timeRemaining: this.timeRemaining,
      matchDuration: this.stage.matchSeconds,
      isOverclock,
      playerGold: Math.floor(this.playerGold),
      playerIncomePerSec: Number((this.playerPassiveIncome * mult + mineIncome).toFixed(1)),
      aiGold: Math.floor(this.aiGold),
      playerTileCount: counts.player,
      enemyTileCount: counts.enemy,
      totalTiles: counts.total,
      playerKeepHp: Math.max(0, pKeep?.hp ?? 0),
      playerKeepMaxHp: pKeep?.maxHp ?? 1200,
      playerKeepEverDamaged:
        this.playerKeepEverDamaged || (pKeep ? pKeep.hp < pKeep.maxHp : true),
      playerKeepDamageTaken: Math.round(this.playerKeepDamageTaken),
      enemyKeepHp: Math.max(0, eKeep?.hp ?? 0),
      enemyKeepMaxHp: eKeep?.maxHp ?? 1200,
      enemyKeepEverDamaged:
        this.enemyKeepEverDamaged || (eKeep ? eKeep.hp < eKeep.maxHp : true),
      enemyKeepDamageTaken: Math.round(this.enemyKeepDamageTaken),
      outcome: this.outcome,
      tilesFlipped: this.tilesFlipped,
      minesBuilt: this.minesBuilt,
      buildingsDestroyed: this.buildingsDestroyed,
      tutorial: { ...this.tutorial },
      lastBanner: this.lastBanner,
      eliteReveal: this.lastEliteReveal,
    };
  }
}
