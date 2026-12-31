export type Locale = 'zh' | 'en';

export type AudioTheme = 'foundry';

export type GroundStyleId = 'v1' | 'v2' | 'v3' | 'v4' | 'v5' | 'v6';

export type Faction = 'player' | 'enemy' | 'neutral';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type TileCost = 25 | 50 | 100 | 250;

export type TileIntent = 'mystery' | 'mine' | 'barracks' | 'tower';

export type BuildingKind = 'keep' | 'mine' | 'barracks' | 'tower';

export type MapTopology =
  | 'rustwater'
  | 'twin_gantry'
  | 'slag_atoll'
  | 'dreadnought_citadel';

export type UnitId =
  | 'trench_warden'
  | 'rivet_gunner'
  | 'scrap_hound'
  | 'cinder_trooper'
  | 'piston_lancer'
  | 'sapper_engineer'
  | 'aegis_automaton'
  | 'voltaic_sniper'
  | 'field_chirurgeon'
  | 'siege_dreadnought'
  | 'ash_inquisitor'
  | 'ironclad_mortar';

export type ArmorTag = 'heavy' | 'light' | 'siege';

export type UnitClass = 'melee' | 'ranged' | 'healer';

export interface UnitDef {
  id: UnitId;
  rarity: Rarity;
  unitClass: UnitClass;
  squadSize: number;
  baseHp: number;
  baseAtk: number;
  attackCooldown: number;
  range: number; // in hex units
  speed: number; // hexes per second
  armor: ArmorTag;
  splashRadius?: number;
  buildingDmgMult?: number;
  counterTag?: ArmorTag;
  counterMult?: number;
  rangedResist?: number;
  healsAllies?: boolean;
  healSplashRadius?: number;
  healSpeedBuffSec?: number;
  holyHeal?: boolean;
  targetsBuildingsOnly?: boolean;
  healOnKillPct?: number;
  accentColor: string;
}

export interface BuildingState {
  id: string;
  kind: BuildingKind;
  owner: 'player' | 'enemy';
  hp: number;
  maxHp: number;
  tier: TileCost | 0;
  unitId?: UnitId;
  timer: number;
  interval: number;
  hitFlash: number;
  aimAngle?: number;
  recoil?: number;
}

export interface HexTile {
  key: string;
  q: number;
  r: number;
  x: number; // normalized world x
  y: number; // normalized world y
  owner: Faction;
  revealed: boolean;
  cost: TileCost;
  intent: TileIntent;
  fixedMine?: boolean;
  building: BuildingState | null;
  flipAnim: number; // 0..1
  paintAnim: number; // 0..1
}

export interface UnitEntity {
  id: string;
  unitId: UnitId;
  owner: 'player' | 'enemy';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  cooldown: number;
  attackAnim: number;
  hitFlash: number;
  walkPhase: number;
  facing: number; // -1 up (rear view), 1 down (front view)
  aimAngle?: number; // world radians of weapon/turret aim
  hullAngle?: number; // world radians of vehicle chassis / march direction
  isMoving?: boolean;
  laneBias: number; // -1 left, 0 center, 1 right
  dead: boolean;
  speedBuffTimer: number;
  attackCooldownMult?: number;
  goalX?: number;
  goalY?: number;
  goalTimer?: number;
  waypointX?: number;
  waypointY?: number;
  waypointTileKey?: string;
}

export interface Projectile {
  id: string;
  owner: 'player' | 'enemy';
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
  damage: number;
  kind: 'rivet' | 'flame' | 'shell' | 'arc' | 'heal' | 'cannon';
  splashRadius: number;
  buildingDmgMult: number;
  targetUnitId?: string;
  targetTileKey?: string;
  sourceUnitId?: UnitId;
  sourceEntityId?: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'smoke' | 'spark' | 'cog' | 'ring';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export type BattleOutcome = 'ongoing' | 'victory_checkmate' | 'victory_territory' | 'defeat_checkmate' | 'defeat_territory';

export type BattleCgTier =
  | 'victory_3'
  | 'victory_2'
  | 'victory_1'
  | 'defeat_1'
  | 'defeat_2'
  | 'defeat_3';

export interface TutorialStepState {
  active: boolean;
  stepIndex: number; // 0: mine, 1: left barracks, 2: right barracks, 3: free push
  targetTileKey: string | null;
}

export interface EliteRevealEvent {
  seq: number;
  unitId: UnitId;
  rarity: 'epic' | 'legendary';
  tier: TileCost;
}

export interface BattleSnapshot {
  stageId: number;
  timeRemaining: number;
  matchDuration: number;
  isOverclock: boolean;
  playerGold: number;
  playerIncomePerSec: number;
  aiGold: number;
  playerTileCount: number;
  enemyTileCount: number;
  totalTiles: number;
  playerKeepHp: number;
  playerKeepMaxHp: number;
  playerKeepEverDamaged: boolean;
  playerKeepDamageTaken: number;
  enemyKeepHp: number;
  enemyKeepMaxHp: number;
  enemyKeepEverDamaged: boolean;
  enemyKeepDamageTaken: number;
  outcome: BattleOutcome;
  tilesFlipped: number;
  minesBuilt: number;
  buildingsDestroyed: number;
  tutorial: TutorialStepState;
  lastBanner: string | null;
  eliteReveal: EliteRevealEvent | null;
}

export interface StageDef {
  id: number;
  zoneIndex: number; // 0..3
  topology: MapTopology;
  matchSeconds: number;
  aiGoldPerSec: number;
  aiFlipCooldownSec: number;
  enemyStatMult: number;
  playerMineBias: number; // 0.50..0.85 hidden
  enemyDeck: UnitId[];
  rewardCoins: number;
  rewardXp: number;
  firstClearCrystals: number;
}

export type UnitRank = 0 | 1 | 2;

export interface OwnedUnitProgress {
  unlocked: boolean;
  level: number;
  rank: UnitRank;
  copies?: number;
}

export interface GachaState {
  epicPity: number; // 0..9
  legendaryPity: number; // 0..29
  totalPulls: number;
  legendariesPulled: number;
}

export interface GachaPullResult {
  unitId: UnitId;
  rarity: Rarity;
  isNew: boolean;
  isDuplicate: boolean;
  storedCopy: boolean;
  rankedUpTo: UnitRank | null;
  isOverflow: boolean;
  bonusCoins: number;
  refundCrystals: number;
  triggeredSoftPity: boolean;
  triggeredHardPity: boolean;
}

export interface SaveData {
  version: number;
  locale: Locale;
  coins: number;
  crystals: number;
  xp: number;
  level: number;
  trophies: number;
  keepLevel: number;
  highestClearedStage: number;
  selectedStage: number;
  consecutiveLosses: number;
  totalMatches: number;
  totalWins: number;
  totalCheckmates: number;
  totalTilesFlipped: number;
  totalMinesBuilt: number;
  totalUpgrades: number;
  tutorialCompleted: boolean;
  tutorialSkipped: boolean;
  metaGuideSkipped: boolean;
  unlockedCgs: BattleCgTier[];
  activeDeck: UnitId[];
  units: Record<UnitId, OwnedUnitProgress>;
  gacha: GachaState;
  starterGiftClaimed: boolean;
  claimedTasks: string[];
  claimedAchievements: string[];
  claimedCodexMilestones: number[];
  claimedLevelMilestones: number[];
  claimedRankMilestones: number[];
  checkInDay: number; // 0..7
  lastCheckInDate: string | null;
  dailyChestReadyAt: number; // legacy, unused
  dailyChestDate: string | null;
  dailyChestAdDate: string | null;
  dailyWheelDate: string | null;
  dailyWheelAdUsedDate: string | null;
  purchasedStarterPack: boolean;
  noAdsPurchased: boolean;
  monthlyPassExpiresAt: number;
  lastMonthlyClaimDate: string | null;
  levelFundPurchased: boolean;
  claimedLevelFundLevels: number[];
  dailyShopSeedDate: string | null;
  dailyShopPurchasedIds: string[];
  settings: {
    sfxVolume: number;
    bgmVolume: number;
    muted: boolean;
    hapticsEnabled: boolean;
    audioTheme: AudioTheme;
    groundStyle: GroundStyleId;
  };
}

export type RewardGrant = {
  coins?: number;
  crystals?: number;
  unitId?: UnitId;
};
