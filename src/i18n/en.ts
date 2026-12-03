import type { AudioTheme, MapTopology, Rarity, UnitClass, UnitId } from '../types/game';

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
    eliteDeploy: string;
    legendaryDeploy: string;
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
    doubleCoinsAd: string;
    doubledTag: string;
    nextStage: string;
    retry: string;
    backLobby: string;
    skipGuide: string;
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
    playerKeepFlawless: string;
    playerKeepLost: string;
    enemyKeepFull: string;
    enemyKeepLost: string;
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
    chestCountdown: string;
    speedUpAd: string;
    speedUpCrystals: string;
    openChest: string;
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
    audioThemeLabel: string;
    audioThemes: Record<AudioTheme, { name: string; desc: string }>;
    previewSceneLabel: string;
    previewScenes: { lobby: string; battle: string; overclock: string };
    previewSfxLabel: string;
    previewSfx: { flip: string; coin: string; boom: string; legendary: string; victory: string };
    sfxVolume: string;
    bgmVolume: string;
    muteAll: string;
    haptics: string;
    previewHapticsLabel: string;
    previewHaptics: { selection: string; heavy: string; warning: string; celebration: string };
    replayTutorial: string;
    removeAds: string;
    removeAdsOwned: string;
    resetProgress: string;
    resetProgressConfirm: string;
    resetProgressDone: string;
    close: string;
  };
  monetization: {
    adTitle: string;
    adCountdown: string;
    adComplete: string;
    purchaseTitle: string;
    purchaseDone: string;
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
    rustwater: 'Symmetric Island',
    twin_gantry: 'Twin Bridges',
    slag_atoll: 'Central Mine Atoll',
    dreadnought_citadel: 'Fortified Citadel',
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
    checkIn: '7-Day Sign',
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
    watchAdCrate: 'Watch Ad (+60g)',
    crateReady: '+60g Crate Loaded',
    startBattle: 'LAUNCH ASSAULT',
    cancel: 'Back',
    stageRewards: 'Rewards',
    firstClearBonus: '1st Clear',
    tapToSwapHint: 'Tap any unlocked unit below to equip in its rarity slot',
  },
  battle: {
    you: 'YOU',
    enemy: 'DOMINION',
    overclock: '1.5x OVERCLOCK SURGE',
    garrisonPlayer: 'CORE GARRISON DEPLOYED · EMERGENCY GOLD!',
    garrisonEnemy: 'ENEMY CORE RALLIES GARRISON!',
    eliteDeploy: '★ EPIC ACE DEPLOYED!',
    legendaryDeploy: '★ LEGENDARY TITAN DEPLOYED!',
    breachStreak: 'SIEGE BREACH · +12g RAID BOUNTY!',
    nextPullReady: 'Crystals ready for an Armory Requisition!',
    nextPullAwayPrefix: 'Only',
    nextPullAwaySuffix: 'Crystals away from next Armory Drop',
    tapToFlip: 'Build on glowing green hexes adjacent to your structures',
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
    doubleCoinsAd: '2x Coins (Ad)',
    doubledTag: '2x Claimed',
    nextStage: 'Next Stage',
    retry: 'Try Again',
    backLobby: 'Citadel',
    skipGuide: 'Skip',
    tutorialSteps: [
      'Tap the glowing tile beside your Core to ignite your first Gold Foundry.',
      'Flip the left 50g tile to raise a Barracks — troops march automatically.',
      'Open a second Barracks on the right flank to split enemy defenders.',
      'Push forward and destroy the Enemy Core Reactor to win instantly!',
    ],
    stage2Hint: 'Tip: Sentry Turrets guard your Core; 25g "?" plates are risky blind boxes.',
    popMine: 'FOUNDRY!',
    popEmpty: 'RUST +5g',
    popCache: 'CACHE +50g!',
    popBarracks: 'BARRACKS!',
    popTower: 'TURRET!',
    replayStage: 'Replay',
    territoryYou: 'Your Land',
    territoryEnemy: 'Enemy Land',
    overviewBtn: 'Map',
    focusBtn: 'Focus',
    dragHint: 'Drag map to pan · Tap turret for range',
    playerKeepFlawless: 'Your Citadel Unscathed (0% Lost)',
    playerKeepLost: 'Your Citadel Damage',
    enemyKeepFull: 'Enemy Citadel Unscathed (0% Lost)',
    enemyKeepLost: 'Enemy Citadel Damage',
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
      'No 10-pull discount: 1x = 120 Crystals, 10x = 1,200 Crystals (shared pity).',
      'Base Drop Rates: 58.0% Common (White), 37.0% Rare (Blue), 4.2% Epic (Purple), 0.8% Legendary (Gold).',
      '25-Pull Epic+ Pity: Soft pity ramps +10%/pull from Pull 18; guaranteed Epic+ at Pull 25.',
      '50-Pull Legendary Pity: Soft pity ramps +6.5%/pull from Pull 36; 100% guaranteed unowned Legendary at Pull 50 (until all 3 unlocked).',
      'Base Frames & Manual Promotion: Duplicates are stored as +1 Rank Card to manually promote in Squad (C→C++ / B→B++ / A→A++ / S→SSS) for +18% / +40% stats & +12% ATK SPD.',
      'Bonus Coins & Overflow Refund: Every pull grants bonus Coins (60/120/250/500). Overflow copies beyond Max Rank convert into high Coins + Crystal refunds.',
    ],
    newUnit: 'NEW UNIT',
    ownedDuplicate: 'OWNED',
    copyStored: '+1 Card · Promote in Squad',
    rankUpLabel: '+1 Rank Card',
    overflowRefund: 'MAX REFUND',
    pullBonusCoins: 'Bonus',
    closeResult: 'Confirm',
    notEnoughCrystals: 'Not enough Crystals — visit Shop or earn from Feats.',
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
        cta: 'Deploy Now',
      },
      upgrade: {
        title: '2/4 · Upgrade Your Force',
        desc: 'Open Squad and spend your battle Gold to upgrade a unit or Core Reactor.',
        cta: 'Go to Squad',
      },
      gacha: {
        title: '3/4 · First Armory Drop',
        desc: 'Open Armory and use your Crystals to recruit a war machine.',
        cta: 'Go to Armory',
      },
      tasks: {
        title: '4/4 · Claim Starter Bounty',
        desc: 'Open Newbie Tasks to claim your Starter Gift & mission rewards!',
        cta: 'Claim Rewards',
      },
    },
  },
  shop: {
    title: 'Quartermaster Shop',
    simNotice: 'Preview Mode: All purchases are simulated locally at no charge.',
    simBadge: 'Simulated Purchase',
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
        desc: 'Permanently disables all interstitial ads + 180 Crystals',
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
    chestReady: 'Supply Chest Ready!',
    chestCountdown: 'Opens in',
    speedUpAd: 'Instant Open (Ad)',
    speedUpCrystals: 'Open Now',
    openChest: 'Open Chest',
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
      victory_3: 'Win with your Citadel completely unscathed (0% damage taken)',
      victory_2: 'Win with 1%–40% Citadel HP lost (or healed after damage)',
      victory_1: 'Win after losing more than 40% Citadel HP',
      defeat_1: 'Lose after dealing more than 40% damage to Enemy Citadel',
      defeat_2: 'Lose after dealing 1%–40% damage to Enemy Citadel',
      defeat_3: 'Lose while Enemy Citadel remains unscathed (0% lost)',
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
      ach_cg_victory_3: 'CG · Victory III (Flawless Citadel)',
      ach_cg_victory_2: 'CG · Victory II (Battle-Tested Win)',
      ach_cg_victory_1: 'CG · Victory I (Pyrrhic Triumph)',
      ach_cg_defeat_1: 'CG · Defeat I (Narrow Retreat)',
      ach_cg_defeat_2: 'CG · Defeat II (Heavy Setback)',
      ach_cg_defeat_3: 'CG · Defeat III (Crushing Rout)',
    },
  },
  settings: {
    title: 'Command Settings',
    language: 'Language',
    audioThemeLabel: 'Music & SFX Pack',
    audioThemes: {
      foundry: {
        name: 'Iron Foundry Anthem',
        desc: 'War horns · Symphonic strings · Tragic march',
      },
      jazz: {
        name: 'Abyssal Ironclad',
        desc: 'Sonar pulse · Brooding brass · Naval stealth',
      },
      synth: {
        name: 'Ashen War Drums',
        desc: 'Dark analog bass · Heavy drums · Tactical tension',
      },
    },
    previewSceneLabel: 'BGM Audition',
    previewScenes: { lobby: 'Lobby', battle: 'Battle', overclock: 'Overclock' },
    previewSfxLabel: 'SFX Audition',
    previewSfx: { flip: 'Flip', coin: 'Coin', boom: 'Blast', legendary: 'Gold', victory: 'Win' },
    sfxVolume: 'SFX Volume',
    bgmVolume: 'Music Volume',
    muteAll: 'Mute Audio',
    haptics: 'Haptic Feedback',
    previewHapticsLabel: 'Haptic Test',
    previewHaptics: { selection: 'Tick', heavy: 'Heavy', warning: 'Alert', celebration: 'Jackpot' },
    replayTutorial: 'Replay Stage 1 Guide',
    removeAds: 'Remove All Ads ($4.99 Sim)',
    removeAdsOwned: 'Ad-Free Active',
    resetProgress: 'Reset Save (Fresh Lv.1 Account)',
    resetProgressConfirm: 'Tap Again to Confirm Reset',
    resetProgressDone: 'Account reset to Lv.1!',
    close: 'Close',
  },
  monetization: {
    adTitle: 'Simulated Rewarded Video',
    adCountdown: 'Reward unlocks in',
    adComplete: 'Reward Granted!',
    purchaseTitle: 'Simulated Purchase Complete',
    purchaseDone: 'Items added to your local Citadel.',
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
