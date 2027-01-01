import type { MapTopology, Rarity, UnitClass, UnitId } from '../types/game';

export interface GameCopy {
  title: string;
  subtitle: string;
  rarity: Record<Rarity, string>;
  unitClass: Record<UnitClass, string>;
  zones: string[];
  topologies: Record<MapTopology, string>;
  ranks: string[];
  nav: {
    battle: string;
    squad: string;
    armory: string;
    shop: string;
  };
  lobby: {
    stagePrefix: string;
    deployBtn: string;
    selectStage: string;
    checkIn: string;
    tasks: string;
    chest: string;
    wheel: string;
    achievements: string;
    milestones: string;
    starterGift: string;
    keepLv: string;
    slotsUnlocked: string;
    claimNow: string;
    claimed: string;
  };
  preMatch: {
    title: string;
    selectSquad: string;
    enemyIntel: string;
    supplyCrateTitle: string;
    supplyCrateDesc: string;
    watchAdCrate: string;
    crateReady: string;
    startBattle: string;
    cancel: string;
    stageRewards: string;
    firstClearBonus: string;
    tapToSwapHint: string;
  };
  battle: {
    you: string;
    enemy: string;
    overclock: string;
    garrisonPlayer: string;
    garrisonEnemy: string;
    breachStreak: string;
    nextPullReady: string;
    nextPullAwayPrefix: string;
    nextPullAwaySuffix: string;
    tapToFlip: string;
    keepHp: string;
    pauseTitle: string;
    resume: string;
    restart: string;
    retreat: string;
    victoryCheckmate: string;
    victoryTerritory: string;
    defeatCheckmate: string;
    defeatTerritory: string;
    checkmateNote: string;
    territoryNote: string;
    defeatTips: {
      mines: string;
      frontline: string;
      core: string;
      upgrade: string;
    };
    doubleRewardAd: string;
    claimReward: string;
    retryWithAdGold: string;
    doubledTag: string;
    nextStage: string;
    retry: string;
    backLobby: string;
    guideReturnLobbyHint: string;
    guideReturnLobbyBtn: string;
    skipGuide: string;
    tutorialTapHere: string;
    tutorialStepTag: string;
    tutorialReadyTag: string;
    tutorialSteps: string[];
    stage2Hint: string;
    popMine: string;
    popEmpty: string;
    popCache: string;
    popBarracks: string;
    popTower: string;
    replayStage: string;
    territoryYou: string;
    territoryEnemy: string;
    overviewBtn: string;
    focusBtn: string;
    dragHint: string;
    cgVerdictFlawlessCheckmate: string;
    cgVerdictCheckmate: string;
    cgVerdictPlayerTerritory: string;
    cgVerdictEnemyFlawlessCheckmate: string;
    cgVerdictEnemyCheckmate: string;
    cgVerdictEnemyTerritory: string;
    cgLabels: {
      victory_3: string;
      victory_2: string;
      victory_1: string;
      defeat_1: string;
      defeat_2: string;
      defeat_3: string;
    };
  };
  squad: {
    title: string;
    activeDeck: string;
    keepUpgrade: string;
    keepStats: string;
    codexTitle: string;
    codexProgress: string;
    upgrade: string;
    maxed: string;
    equip: string;
    equipped: string;
    locked: string;
    rankMaxTag: string;
    atkSpdBoost: string;
    getInArmory: string;
    promoteBtn: string;
    needCopy: string;
    copiesOwned: string;
    promotedToast: string;
    raritySlotsHint: string;
    swapBtn: string;
    swapInBriefingHint: string;
    codexClaim: string;
    codexClaimed: string;
    slotLockedHint: string;
    barracksOddsShort: string;
    hp: string;
    atk: string;
    heal: string;
    rng: string;
  };
  armory: {
    title: string;
    subtitle: string;
    singlePull: string;
    tenPull: string;
    pityEpic: string;
    pityLegend: string;
    softPityActive: string;
    epicSoftPityActive: string;
    firstGoldBoostActive: string;
    oddsBtn: string;
    oddsTitle: string;
    oddsLines: string[];
    newUnit: string;
    ownedDuplicate: string;
    copyStored: string;
    rankUpLabel: string;
    overflowRefund: string;
    pullBonusCoins: string;
    closeResult: string;
    notEnoughCrystals: string;
    spotlightEpicTitle: string;
    spotlightLegendTitle: string;
    spotlightNext: string;
    spotlightContinue: string;
    spotlightSkip: string;
  };
  metaGuide: {
    badge: string;
    skip: string;
    steps: {
      upgrade: { title: string; desc: string; cta: string };
      gacha: { title: string; desc: string; cta: string };
      battle: { title: string; desc: string; cta: string };
      tasks: { title: string; desc: string; cta: string };
    };
  };
  shop: {
    title: string;
    freeLaunchNotice: string;
    simNotice: string;
    simBadge: string;
    buy: string;
    owned: string;
    limitOne: string;
    dailyBlackMarket: string;
    coinExchange: string;
    monthlyActive: string;
    claimDailyMonthly: string;
    levelFundClaim: string;
    products: Record<string, { name: string; desc: string }>;
  };
  retention: {
    claimAll: string;
    claim: string;
    done: string;
    dayPrefix: string;
    checkInHint: string;
    chestReady: string;
    chestDone: string;
    openChestFree: string;
    openChestAd: string;
    wheelSpinFree: string;
    wheelSpinAd: string;
    wheelSpinning: string;
    wheelJackpot: string;
    wheelDone: string;
    rankTrack: string;
    rankGuide: string;
    rankConditionPrefix: string;
    rankConditionSuffix: string;
    rankDetailTitle: string;
    rankTapHint: string;
    rankCurrentTag: string;
    rankUnlockedTag: string;
    rankLockedTag: string;
    rankMottos: string[];
    levelTrack: string;
    reactorGuide: string;
    reactorCondition: string;
    pullsUnit: string;
    cgGalleryTitle: string;
    cgViewBtn: string;
    cgLockedTag: string;
    cgNewBadge: string;
    cgConditions: Record<string, string>;
    tasks: Record<string, string>;
    achievements: Record<string, string>;
  };
  settings: {
    title: string;
    language: string;
    sfxVolume: string;
    bgmVolume: string;
    muteAll: string;
    haptics: string;
    replayTutorial: string;
    removeAds: string;
    removeAdsOwned: string;
    close: string;
  };
  monetization: {
    adTitle: string;
    adCountdown: string;
    adComplete: string;
    purchaseTitle: string;
    purchaseDone: string;
    freeCrystalsBtn: string;
    freeCrystalsDailyCap: string;
    doubleRewardDailyCap: string;
    adLoading: string;
    adUnavailable: string;
  };
  rewardPopup: {
    title: string;
    claimBtn: string;
    itemsClaimedPrefix: string;
    itemsClaimedSuffix: string;
    sources: {
      checkin: string;
      starterGift: string;
      task: string;
      tasksAll: string;
      achievement: string;
      achievementsAll: string;
      chest: string;
      codex: string;
      rank: string;
      level: string;
      monthly: string;
      levelFund: string;
    };
  };
  units: Record<UnitId, { name: string; role: string }>;
}

export const en: GameCopy = {
  title: 'IRON HEX',
  subtitle: 'Ashen Foundry',
  rarity: {
    common: 'Common',
    rare: 'Rare',
    epic: 'Epic',
    legendary: 'Legendary',
  },
  unitClass: {
    melee: 'Melee',
    ranged: 'Ranged',
    healer: 'Healer',
  },
  zones: [
    'Rustwater Crossing',
    'Twin Gantry Strait',
    'Slag Atoll',
    'Dreadnought Citadel',
  ],
  topologies: {
    rustwater: 'Iron Island',
    twin_gantry: 'Twin Bridges',
    slag_atoll: 'Mine Atoll',
    dreadnought_citadel: 'Iron Citadel',
  },
  ranks: ['Scrapper', 'Iron Guard', 'Brass Captain', 'Foundry Lord', 'Ash Sovereign'],
  nav: {
    battle: 'Battle',
    squad: 'Squad',
    armory: 'Armory',
    shop: 'Shop',
  },
  lobby: {
    stagePrefix: 'Stage',
    deployBtn: 'DEPLOY',
    selectStage: 'Campaign Map',
    checkIn: 'Sign-In',
    tasks: 'Newbie',
    chest: 'Supply',
    wheel: 'Wheel',
    achievements: 'Feats',
    milestones: 'Ranks',
    starterGift: 'Starter Gift',
    keepLv: 'Core Lv.',
    slotsUnlocked: 'Slots',
    claimNow: 'Claim',
    claimed: 'Claimed',
  },
  preMatch: {
    title: 'Battle Briefing',
    selectSquad: 'Active Squad',
    enemyIntel: 'Enemy Forces',
    supplyCrateTitle: 'Emergency Fuel Crate',
    supplyCrateDesc: 'Start this battle with +60 extra Gold.',
    watchAdCrate: '+60g (Ad)',
    crateReady: '+60g Ready',
    startBattle: 'DEPLOY NOW',
    cancel: 'Back',
    stageRewards: 'Rewards',
    firstClearBonus: '1st Clear',
    tapToSwapHint: 'Tap any unlocked unit below to equip in its rarity slot',
  },
  battle: {
    you: 'YOU',
    enemy: 'DOMINION',
    overclock: '1.5x OVERCLOCK',
    garrisonPlayer: 'CORE GARRISON DEPLOYED · EMERGENCY GOLD!',
    garrisonEnemy: 'ENEMY CORE RALLIES GARRISON!',
    breachStreak: 'SIEGE BREACH · +12g RAID BOUNTY!',
    nextPullReady: 'Crystals ready for an Armory Requisition!',
    nextPullAwayPrefix: 'Only',
    nextPullAwaySuffix: 'Crystals away from next Armory Drop',
    tapToFlip: 'Tap green hex to build',
    keepHp: 'Core',
    pauseTitle: 'BATTLE PAUSED',
    resume: 'Resume',
    restart: 'Restart',
    retreat: 'Retreat',
    victoryCheckmate: 'CORE SHATTERED · VICTORY',
    victoryTerritory: 'TERRITORY VICTORY',
    defeatCheckmate: 'CORE LOST · DEFEAT',
    defeatTerritory: 'OUTNUMBERED · DEFEAT',
    checkmateNote: 'Enemy Core Reactor destroyed — instant Checkmate!',
    territoryNote: 'Timer expired — decided by painted hexes.',
    defeatTips: {
      mines: 'Tip: Flip your Gold Foundries first so steady gold bursts fuel early Barracks.',
      frontline: 'Tip: Chain frontier tiles forward and open 2+ Barracks early to hold territory.',
      core: 'Tip: Place Sentry Turrets beside your Core and upgrade Core Reactor HP in Squad.',
      upgrade: 'Tip: Upgrade Core & Squad units in Citadel, or smash the Enemy Core directly!',
    },
    doubleRewardAd: 'Watch Ad · 2x Rewards',
    claimReward: 'Claim Rewards',
    retryWithAdGold: 'Watch Ad · Retry with +60 Gold',
    doubledTag: '2x Claimed',
    nextStage: 'Next Stage',
    retry: 'Try Again',
    backLobby: 'Citadel',
    guideReturnLobbyHint: 'Return to Citadel now to upgrade your Core & continue Commander Guide!',
    guideReturnLobbyBtn: 'TO CITADEL',
    skipGuide: 'Skip',
    tutorialTapHere: 'TAP HERE',
    tutorialStepTag: 'GUIDE',
    tutorialReadyTag: 'FREE PLAY',
    tutorialSteps: [
      'Tap the glowing tile beside your Core to ignite your first Gold Foundry.',
      'Flip the left 50g tile to raise a Barracks — troops march automatically.',
      'Open a second Barracks on the right flank to split enemy defenders.',
      'Guide complete! Push forward and destroy the Enemy Core Reactor to win!',
    ],
    stage2Hint: 'Tip: Sentry Turrets guard your Core; 25g "?" plates are risky blind boxes.',
    popMine: 'FOUNDRY!',
    popEmpty: 'RUST +5g',
    popCache: 'CACHE +50g!',
    popBarracks: 'BARRACKS!',
    popTower: 'TURRET!',
    replayStage: 'Replay',
    territoryYou: 'YOU',
    territoryEnemy: 'ENEMY',
    overviewBtn: 'Map',
    focusBtn: 'Focus',
    dragHint: 'Drag map to pan · Tap turret for range',
    cgVerdictFlawlessCheckmate: 'Flawless Core Checkmate',
    cgVerdictCheckmate: 'Checkmate · Core HP',
    cgVerdictPlayerTerritory: 'Time Up · Your Hexes',
    cgVerdictEnemyFlawlessCheckmate: 'Enemy Flawless Checkmate',
    cgVerdictEnemyCheckmate: 'Core Lost · Enemy Core',
    cgVerdictEnemyTerritory: 'Time Up · Enemy Hexes',
    cgLabels: {
      victory_3: 'Victory CG III · Flawless Triumph',
      victory_2: 'Victory CG II · Hard-Fought Win',
      victory_1: 'Victory CG I · Pyrrhic Survival',
      defeat_1: 'Defeat CG I · Narrow Retreat',
      defeat_2: 'Defeat CG II · Heavy Setback',
      defeat_3: 'Defeat CG III · Crushing Rout',
    },
  },
  squad: {
    title: 'Squad & Codex',
    activeDeck: 'Battle Deck',
    keepUpgrade: 'Core Reactor Upgrade',
    keepStats: 'HP & Passive Gold/s',
    codexTitle: 'Iron Codex',
    codexProgress: 'Collected',
    upgrade: 'Upgrade',
    maxed: 'MAX',
    equip: 'Deploy',
    equipped: 'Active',
    locked: 'Locked',
    rankMaxTag: 'MAX RANK',
    atkSpdBoost: 'ATK SPD +12%',
    getInArmory: 'Supply',
    promoteBtn: 'Promote',
    needCopy: 'Need Copy',
    copiesOwned: 'Rank Cards',
    promotedToast: 'Rank Promoted!',
    raritySlotsHint: '1 active unit per rarity · Unowned tiers fall back downward with Barracks Elite Boost (+15% / +35%).',
    swapBtn: 'Swap In',
    swapInBriefingHint: 'Tap DEPLOY to swap active battle units in Battle Briefing.',
    codexClaim: 'Claim',
    codexClaimed: 'Done',
    slotLockedHint: 'Locked',
    barracksOddsShort: '50g: 65W/28B/7P · 100g: 10W/55B/30P/5G · 250g: 45P/55G',
    hp: 'HP',
    atk: 'ATK',
    heal: 'HEAL',
    rng: 'RNG',
  },
  armory: {
    title: 'Supply Requisition',
    subtitle: 'Drop C/B/A/S base frames — store duplicates to manually promote in Squad',
    singlePull: '1x Drop',
    tenPull: '10x Drop',
    pityEpic: 'Epic+ Pity (25)',
    pityLegend: 'Legendary Pity (50)',
    softPityActive: 'Gold Soft Pity Active (Pull 36+: +6.5%/pull)',
    epicSoftPityActive: 'Epic+ Soft Pity Active (Pull 18+: +10%/pull)',
    firstGoldBoostActive: '50-Pull Hard Pity · Unowned Legendary Guaranteed',
    oddsBtn: 'Drop Rates',
    oddsTitle: 'Official Requisition Rates',
    oddsLines: [
      'First Pull Guarantee: Your very first drop always yields an unowned Rare (85%) or Epic (15%) unit — never Common or Legendary.',
      'No 10-pull discount: 1x = 120 Crystals, 10x = 1,200 Crystals (shared pity).',
      'Base Drop Rates: 58.0% Common (White), 37.0% Rare (Blue), 4.2% Epic (Purple), 0.8% Legendary (Gold).',
      '25-Pull Epic+ Pity: Soft pity ramps +10%/pull from Pull 18; guaranteed Epic+ at Pull 25.',
      '50-Pull Legendary Pity: Soft pity ramps +6.5%/pull from Pull 36; 100% guaranteed unowned Legendary at Pull 50 (until all 3 unlocked).',
      'Base Frames & Manual Promotion: Duplicates are stored as +1 Rank Card to manually promote in Squad (C→C++ / B→B++ / A→A++ / S→SSS) for +18% / +40% stats & +12% ATK SPD.',
      'Bonus Coins & Overflow Refund: Every pull grants bonus Coins (60/120/280/600). Overflow copies beyond Max Rank convert into high Coins + Crystal refunds.',
    ],
    newUnit: 'NEW UNIT',
    ownedDuplicate: 'OWNED',
    copyStored: '+1 Card · Promote in Squad',
    rankUpLabel: '+1 Rank Card',
    overflowRefund: 'MAX REFUND',
    pullBonusCoins: 'Bonus',
    closeResult: 'Confirm',
    notEnoughCrystals: 'Not enough Crystals — earn more from campaigns, 7-day check-in, wheel & feats.',
    spotlightEpicTitle: 'EPIC REQUISITION',
    spotlightLegendTitle: 'LEGENDARY TITAN',
    spotlightNext: 'Next Reveal',
    spotlightContinue: 'View Drop Summary',
    spotlightSkip: 'Skip',
  },
  metaGuide: {
    badge: 'Commander Guide',
    skip: 'Skip',
    steps: {
      battle: {
        title: '1/4 · Launch First Assault',
        desc: 'Press DEPLOY below to fight your first siege and earn starter Gold!',
        cta: 'Deploy',
      },
      upgrade: {
        title: '2/4 · Upgrade Your Force',
        desc: 'Open Squad and spend your battle Gold to upgrade a unit or Core Reactor.',
        cta: 'Squad',
      },
      gacha: {
        title: '3/4 · First Armory Drop',
        desc: 'Open Armory and use your Crystals to recruit a war machine.',
        cta: 'Armory',
      },
      tasks: {
        title: '4/4 · Claim Starter Bounty',
        desc: 'Open Newbie Tasks to claim your Starter Gift & mission rewards!',
        cta: 'Claim',
      },
    },
  },
  shop: {
    title: 'Quartermaster Shop',
    freeLaunchNotice: 'Free Launch Edition: Earn Crystals & Coins freely from campaigns, check-ins, supply chests & feats.',
    simNotice: 'Free Launch Edition: Earn all Crystals and Coins directly through gameplay.',
    simBadge: 'Free',
    buy: 'Buy',
    owned: 'Owned',
    limitOne: 'Limit 1',
    dailyBlackMarket: 'Daily Black Market',
    coinExchange: 'Crystal to Coin Exchange',
    monthlyActive: 'Monthly Pass Active',
    claimDailyMonthly: 'Claim Daily +40',
    levelFundClaim: 'Claim Lv.',
    products: {
      prod_starter: {
        name: 'Ash Starter Bundle',
        desc: '800 Coins + 480 Crystals + Cinder Trooper',
      },
      prod_no_ads: {
        name: 'Remove All Ads (Permanent)',
        desc: 'Permanently disables all ads + 180 Crystals',
      },
      prod_monthly: {
        name: 'Foundry Monthly Pass',
        desc: '240 Crystals now + 40/day for 30 days + 15% Battle Coins',
      },
      prod_level_fund: {
        name: 'Reactor Level Fund',
        desc: '120 Crystals now + 900 Crystals across Lv.2–10 milestones',
      },
      prod_crystals_1: { name: 'Crystal Pouch', desc: '120 Crystals (1 Requisition)' },
      prod_crystals_2: { name: 'Crystal Crate', desc: '650 Crystals' },
      prod_crystals_3: { name: 'Crystal Vault', desc: '1,380 Crystals (10x + spare)' },
      prod_crystals_4: { name: 'Sovereign Core', desc: '2,880 Crystals' },
    },
  },
  retention: {
    claimAll: 'Claim All',
    claim: 'Claim',
    done: 'Claimed',
    dayPrefix: 'Day',
    checkInHint: 'Rolling 7-day supply — missed days never reset your streak.',
    chestReady: 'Free once + ad once, daily!',
    chestDone: 'Back Tomorrow',
    openChestFree: 'Open Free',
    openChestAd: 'Open (Ad)',
    wheelSpinFree: 'Free Spin',
    wheelSpinAd: 'Ad Spin',
    wheelSpinning: 'Spinning...',
    wheelJackpot: 'JACKPOT',
    wheelDone: 'Back Tomorrow',
    rankTrack: 'Military Rank Milestones',
    rankGuide: 'How to earn: Win any campaign battle for +1 Trophy. Defeats never deduct trophies.',
    rankConditionPrefix: 'Win',
    rankConditionSuffix: 'battles (Trophies)',
    rankDetailTitle: 'Rank Insignia Dossier',
    rankTapHint: 'Tap badge for details',
    rankCurrentTag: 'CURRENT',
    rankUnlockedTag: 'UNLOCKED',
    rankLockedTag: 'LOCKED',
    rankMottos: [
      'Every iron empire starts with salvaged hull plates and a single furnace.',
      'Proven across five victories—your barricades hold the rusted tide.',
      'Ten triumphs forged in brass. Your barracks dictate the frontline tempo.',
      'Fifteen conquered islands bow beneath your twin-foundry war machine.',
      'Twenty victories crowned in ash—supreme commander of the Iron Sea.',
    ],
    levelTrack: 'Commander Level · Core Reactor Track',
    reactorGuide: 'How to earn: Upgrade your Core Reactor in Squad using Coins (Lv.1–10) to claim 1–10 pulls of Crystals.',
    reactorCondition: 'Core Reactor reaches',
    pullsUnit: 'pulls',
    cgGalleryTitle: 'War Chronicle CG Feats',
    cgViewBtn: 'View CG',
    cgLockedTag: 'Locked',
    cgNewBadge: 'NEW CG UNLOCKED · Claim in Feats!',
    cgConditions: {
      victory_3: 'Shatter the Enemy Core while your Core stays at 100% HP',
      victory_2: 'Shatter the Enemy Core after your Core has taken damage',
      victory_1: 'Hold more hexes when time runs out (both Cores intact)',
      defeat_1: 'Hold fewer hexes when time runs out (both Cores intact)',
      defeat_2: 'Lose your Core after dealing damage to the Enemy Core',
      defeat_3: 'Lose your Core while the Enemy Core stays at 100% HP',
    },
    tasks: {
      task_win_1: 'Win your first battle',
      task_flip_12: 'Flip 12 hex plates in battle',
      task_upgrade_1: 'Upgrade any unit or Core once',
      task_pull_1: 'Complete 1 Armory Requisition',
      task_checkmate_2: 'Win 2 battles by Core Checkmate',
      task_stage_4: 'Clear Stage 4',
    },
    achievements: {
      ach_flips_50: 'Iron Pioneer: Flip 50 hexes',
      ach_mines_20: 'Fuel Baron: Ignite 20 Gold Foundries',
      ach_wins_10: 'Hardened Commander: Win 10 battles',
      ach_checkmate_5: 'Core Breaker: 5 Checkmate victories',
      ach_pulls_10: 'Quartermaster: 10 Armory pulls',
      ach_stage_10: 'Strait Conqueror: Clear Stage 10',
      ach_cg_victory_3: 'CG · Victory III (Flawless Checkmate)',
      ach_cg_victory_2: 'CG · Victory II (Battered Checkmate)',
      ach_cg_victory_1: 'CG · Victory I (Territory Win)',
      ach_cg_defeat_1: 'CG · Defeat I (Territory Loss)',
      ach_cg_defeat_2: 'CG · Defeat II (Hard-Fought Defeat)',
      ach_cg_defeat_3: 'CG · Defeat III (Crushing Rout)',
    },
  },
  settings: {
    title: 'Command Settings',
    language: 'Language',
    sfxVolume: 'SFX Volume',
    bgmVolume: 'Music Volume',
    muteAll: 'Mute Audio',
    haptics: 'Haptic Feedback',
    replayTutorial: 'Replay Stage 1 Guide',
    removeAds: 'Ad-Free Edition',
    removeAdsOwned: 'Ad-Free Active',
    close: 'Close',
  },
  monetization: {
    adTitle: 'Supply Drop Preparing',
    adCountdown: 'Ready in',
    adComplete: 'Supply Granted!',
    purchaseTitle: 'Supply Claimed',
    purchaseDone: 'Items added to your local Citadel.',
    freeCrystalsBtn: 'Watch ad · +{n} Crystals',
    freeCrystalsDailyCap: 'Daily free crystals claimed. Come back tomorrow!',
    doubleRewardDailyCap: 'Daily 2x rewards used up (5/5). Come back tomorrow!',
    adLoading: 'Loading ad…',
    adUnavailable: 'Ad unavailable right now. Try again later.',
  },
  rewardPopup: {
    title: 'REWARD CLAIMED',
    claimBtn: 'Awesome!',
    itemsClaimedPrefix: 'Collected',
    itemsClaimedSuffix: 'rewards in total',
    sources: {
      checkin: '7-Day Check-In',
      starterGift: 'Starter Gift',
      task: 'Newbie Mission',
      tasksAll: 'All Newbie Missions',
      achievement: 'Achievement Reward',
      achievementsAll: 'All Achievements',
      chest: 'Daily Supply Chest',
      codex: 'Iron Codex Milestone',
      rank: 'Military Rank Milestone',
      level: 'Core Reactor Milestone',
      monthly: 'Monthly Pass Daily',
      levelFund: 'Reactor Level Fund',
    },
  },
  units: {
    trench_warden: { name: 'Trench Warden', role: 'Melee · Heavy shield (-25% ranged dmg)' },
    rivet_gunner: { name: 'Rivet Gunner', role: 'Ranged · Steady rifle (+25% vs Light)' },
    scrap_hound: { name: 'Frontline Medic', role: 'Healer · 2-man squad fast single heal' },
    piston_lancer: { name: 'Piston Lancer', role: 'Melee · Steam lance (+30% vs Heavy)' },
    cinder_trooper: { name: 'Cinder Trooper', role: 'Ranged · Flame splash melts swarms' },
    sapper_engineer: { name: 'Steam Artificer', role: 'Healer · Repairs ally + speed boost' },
    aegis_automaton: { name: 'Aegis Automaton', role: 'Melee · Walking bunker (-25% ranged)' },
    voltaic_sniper: { name: 'Voltaic Sniper', role: 'Ranged · Long-range arc railgun' },
    field_chirurgeon: { name: 'Alchemist Medic', role: 'Healer · AoE emerald mist group heal' },
    siege_dreadnought: { name: 'Siege Dreadnought', role: 'Melee · Buildings only · 2x Core dmg' },
    ironclad_mortar: { name: 'Ironclad Mortar', role: 'Ranged · Heavy AoE siege artillery' },
    ash_inquisitor: { name: 'Solar Hierophant', role: 'Healer · Wide golden AoE heal + haste + fire' },
  },
};
