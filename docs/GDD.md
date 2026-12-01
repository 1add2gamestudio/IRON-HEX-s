# Game Design Document (GDD v2.1) — IRON HEX (Style 06: Grimdark Dieselpunk Comic)

> **Status**: Pre-Production Alignment v2.1 (Title & Gacha Soft-Pity Locked — Waiting for Final Greenlight)  
> **Visual Style**: Style 06 — Grimdark Dieselpunk Comic (战锤式黑暗重工业蒸汽朋克 × 美漫粗墨线网点)  
> **World / Theme**: Ashen Foundry (灰烬熔炉 · 铁海孤城末日求生)  
> **Locked Title**: **IRON HEX** *(Verified no exact game/app collision on Apple App Store, Google Play, or Steam; optional store subtitle `IRON HEX: Ashen Foundry`)*  
> **Localization**: Bilingual EN / 简体中文 (`src/i18n/en.ts` + `src/i18n/zh.ts`). **Default `zh` during development** for easy review; switch default to `en` and remove `zh.ts` before global overseas launch.  
> **Platform**: Mobile Portrait H5 Web (9:16 vertical, 1-thumb play; Capacitor native-wrap ready)

---

## 1. Art Tone, Narrative Atmosphere & Title Positioning

### 1.1 Defining Style 06: Grimdark Dieselpunk Comic
- **Genre Descriptor**: *Grimdark Dieselpunk × Warhammer-Inspired Heavy Industry × Bold-Ink Western Comic* (黑暗柴油朋克 × 战锤重工业废土 × 美漫粗黑墨线与网点阴影).
- **Emotional Atmosphere**: Oppressive, somber, tragic heroism—fighting tooth and nail against overwhelming odds under ash-choked skies and toxic petrol seas. Every flipped tile sparks precious furnace heat; every squad marching out of a soot-stained foundry is a desperate, defiant counterattack to keep the last city alive.
- **Visual Contrast Rules (Readability First Despite Dark Mood)**:
  - Even in a grimdark setting, combat readability must remain razor-sharp on mobile screens:
  - **Toxic Petrol Sea (60%)**: Deep petrol-teal `#122B34` with sunken gears, drifting oil slicks, and dim steel haze.
  - **Player Territory (Emerald-Brass Signal)**: Oxidized Verdigris / Industrial Signal-Green `#4FA85A` framed in riveted brass (`#B88A3B`) — feels like emergency life-support lamps cutting through soot.
  - **Enemy Territory (Furnace Dominion)**: Scorched Furnace-Orange / Rust-Crimson `#D94E2A` with glowing slag veins.
  - **Unflipped Plates**: Riveted Cold Gunmetal `#39464E` with stencil markings & warning stripes.
  - **UI Chrome**: Heavy riveted steel & brass pressure-gauge HUD, bold black comic ink borders (`#090D0F`), hard offset drop shadows, slanted industrial hazard-yellow (`#FAD02C`) primary CTAs, crisp crimson alarm lights when Keep HP drops below 30%.

### 1.2 Original Story Setting — *Ashen Foundry* (灰烬熔炉)
After **The Great Dimming**, the world drowned beneath a cold, corrosive oil-sea. Humanity's last bastion clings to fractured hexagonal reactor-islands. Beneath every sealed iron floorplate lies either rusted emptiness or a vital relic of the Old Empire—a golden fuel foundry, a forgotten automaton barracks, or a heavy flak turret. Across the strait, the relentless **Furnace Dominion** marches to extinguish your central Core Reactor. With barely three minutes before thermal collapse, you must pry open iron hexes, ignite gold-fuel foundries, and march silent brass-armored soldiers across the breach to shatter the enemy Core before your own furnace dies.

### 1.3 Original Title Candidates
1. **IRON HEX** *(Recommended)* — Ultra-crisp, heavy, authoritative two-word title. Instantly evokes Warhammer/dieselpunk steel weight + hexagonal strategy; dominant App Store icon legibility.
2. **ASHEN HEX** — Leans deeper into the tragic, somber post-dimming atmosphere.
3. **HEXFORGE BLITZ** — Emphasizes foundry economy and 3-minute frantic tempo.

---

## 2. Core Gameplay Rules & Checkmate Victory System

### 2.1 Battlefield Layout
- **Portrait 9:16 Hex Island**: Axial coordinates (`q, r`), symmetric island of **37–45 hexes** (5–6 columns × 9–11 rows) floating over dark petrol water.
- **Initial Control**:
  - Bottom ~35%: Player (Signal-Green alloy plates) with 1 rear **Core Reactor (Main Base / 大本营)** + 1 adjacent **Fixed Gold Foundry** (50g).
  - Top ~35%: Enemy AI (Furnace-Orange plates) with mirror **Enemy Core Reactor** + 1 Fixed Gold Foundry.
  - Middle ~30%: Sealed riveted steel hexes containing 2–4 contested Gold Foundries, Elite/Heroic Armory hexes, Turret perches, and `?` Scrap-Blind hexes.

### 2.2 Victory & Defeat Rules (Updated: Chess-Style Checkmate!)
1. **Checkmate Victory — Destroy Enemy Core Reactor (Instant Win)**:
   - The moment the enemy **Core Reactor (大本营)** reaches `0 HP`, a dramatic 80ms hitstop + shockwave chain-reaction shatters all remaining enemy structures and awards **instant Victory**, regardless of how many outer barracks, turrets, or tiles the enemy still holds (just like capturing the King/General in chess).
   - Conversely, if your Core Reactor falls, it is an immediate Defeat.
   - *Design Balance Adjustment*: Because beheading the Keep ends the match instantly, Core Reactor base HP is raised to **`1,200 HP`** with **3 visual damage states** (Intact → 50% smoking & sparking → 25% flashing crimson siren) so surgical flank raids feel thrilling and earned rather than accidental.
2. **Timer Expiration — Territory Majority**:
   - When the match clock reaches `0:00` (Stage 1: `90s`, Stage 2: `120s`, Stage 3: `150s`, Stage 4+: `180s`) with both Reactors still standing, whichever side controls **more painted hexes** wins.
   - Tiebreakers: (1) Higher remaining Core Reactor HP % → (2) Higher unspent match gold.

### 2.3 Match Gold & Four-Tier Tile Flipping
- **In-Match Gold (Resets Every Match)**: Starts at `60g` (Stage 1: `75g`); Core Reactor passive yield `+4.5g/s`; **Final 60s Overclock Surge** boosts passive + Foundry output by **1.5×**.
- **Adjacency Rule**: Only sealed steel hexes directly bordering your green territory can be pried open.
- **Four-Tier Pricing & Drop Table**:

| Tier | Cost | Stencil Mark on Iron Plate | Reveal Outcome | Tactical Purpose |
| :--- | :---: | :--- | :--- | :--- |
| **Scrap `?`** | **25g** | Stenciled `?` Hazard | **70% Empty Rust** (+5g salvage + instant green tile claim), **14% Basic Barracks**, **8% Bonus Gold Foundry**, **5% Flak Turret**, **3% Fuel Cache (+65g)** | Cheap flank bridging & tense gamble |
| **Standard** | **50g** | Gear-Mine / Barracks / Turret | Map-typed node: **Gold Foundry** (100% on mine node), **Flak Turret** (100% on turret node), or **Standard Barracks** (70% Common / 25% Rare / 5% Epic) | Reliable opening mine & early lane presence |
| **Heavy** | **100g** | Silver Double-Chevron | **Heavy Barracks** (10% Common / **62% Rare** / **28% Epic**) or **Deep Foundry (+35% yield)** / **Heavy Autocannon Turret** | Mid-game frontline power spike |
| **Dreadnought** | **250g** | Brass Skull-Crown | **Dreadnought Foundry** (**55% Epic** / **45% Legendary**) or **Twin-Gear Mega Foundry (2× yield)** | Late-game siege push / checkmate closer |

### 2.4 Structures, Auto-March & Territory Painting
- **Core Reactor (大本营)**: `1,200 HP`, defense flak cannon (`16 dmg`, range `2.3 hex`, `1.1s` CD), passive `+4.5g/s`.
- **Gold Foundry (金矿炉)**: `260 HP`, yields **`+20g` every `4.0s`** (`+27g` Deep / `+38g` Mega).
- **Barracks (50 / 100 / 250)**: `280 / 360 / 480 HP`, auto-spawns selected squad every `5.5s–8.0s` with brass pressure-ring progress gauge.
- **Sentry Turret (防御炮塔)**: `400 HP`, rapid rivet/autocannon fire (`19 dmg`, range `2.4 hex`, `0.85s` CD). Crucial under Checkmate rules to guard flank approaches to your Core!
- **Auto-March & Tile Painting**: Units march along lane-biased shortest hex paths toward enemy buildings/Core, pausing to fight enemies in aggro range. Stepping onto an unoccupied enemy hex immediately repaints it Signal-Green with sparks and metallic clank; occupied enemy hexes repaint once the structure falls.

---

## 3. Expanded 12-Unit Roster, 4-Slot Squads & Archetypes

To support rich deck-building, tactical counterplay, and strong long-term collection/Crystal demand, the launch roster expands from 6 to **12 distinct Grimdark Dieselpunk units** across 4 rarities, with **4 Pre-Match Active Squad Slots** (unlocked progressively: 2 slots S1–2, 3 slots S3, 4 slots S5+).

### 3.1 Full 12-Unit Roster

| # | Unit Name | Rarity | Squad | HP | ATK / CD | Range | Speed | Role & Counter Trait |
| :-: | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :--- |
| 1 | **Trench Warden** (战壕重盾兵) | Common | 2 | 150 | 13 / 1.0s | Melee | Med | Frontline meatshield; **-25% ranged damage taken**. |
| 2 | **Rivet Gunner** (铆钉步枪手) | Common | 2 | 80 | 16 / 0.9s | 2.1 | Med | Reliable backline DPS; **+25% vs Light/Fast units**. |
| 3 | **Scrap Hound** (废铁猎犬机) | Common | 3 | 65 | 14 / 0.75s | Melee | Very Fast | Cheap swarm painter; rapidly dyes empty flank tiles. |
| 4 | **Cinder Trooper** (余烬喷火兵) | Rare | 2 | 125 | 20 Cone / 1.1s | 1.3 | Med | Short cone flame **melts swarm squads** (Scrap Hounds / Infantry). |
| 5 | **Piston Lancer** (活塞突击骑) | Rare | 2 | 120 | 24 / 0.85s | Melee | Fast | Pierces heavy shields (**+30% vs Armored**); strong flank threat. |
| 6 | **Sapper Engineer** (工兵爆破手) | Rare | 1 | 105 | 32 AoE / 1.4s | 1.6 | Med | Lobbed mine deals splash + **+40% vs Structures**. |
| 7 | **Aegis Automaton** (铁壁发条巨像) | Epic | 1 | 360 | 28 / 1.2s | Melee | Slow | Walking bunker; absorbs turret volleys to escort gunners. |
| 8 | **Voltaic Sniper** (电弧狙击手) | Epic | 1 | 95 | 46 / 1.7s | 3.0 | Med | Long-range rail shot **snipes Turrets & Enemy Backline** safely. |
| 9 | **Field Chirurgeon** (战地维修师) | Epic | 1 | 130 | Heal 24 / 1.3s | 1.8 | Med | Repairs nearby allied units & keeps them alive across prolonged brawls. |
| 10 | **Siege Dreadnought** (攻城无畏机甲) | Legendary | 1 | 540 | 58 / 1.5s | Melee | Slow | Iconic Warhammer-style walker; **ignores infantry, 2× dmg to Core & Turrets** (Checkmate closer). |
| 11 | **Ash Inquisitor** (灰烬审判官) | Legendary | 1 | 330 | 44 / 0.95s | 1.4 | Med-Fast | Chain-blade executioner; **heals 20% HP on kill & boosts nearby allies' speed**. |
| 12 | **Ironclad Mortar** (铁甲重迫击炮) | Legendary | 1 | 210 | 68 AoE / 2.2s | 3.4 | Slow | Fires whistling artillery shells over frontlines to **bombard enemy Mines & Keep**. |

### 3.2 Upgrade & Ascension Loop (Dual-Currency Synergy)
- **Leveling (Lv.1 → Lv.10)**: Requires **Coins (Soft Currency)** + **Unit Blueprints (Duplicates/Shards)** at milestone tiers (Lv.3, Lv.5, Lv.8) for `+10% HP / +9% ATK` per level.
- **Core Reactor Upgrade (Lv.1 → Lv.10)**: Pure Coins sink (`+8% Keep HP`, `+0.25g/s` passive income).

---

## 4. Rare/Epic/Legendary Unlock & Crystal Monetization Engine (Gacha + Pity + Direct Shop)

### 4.1 Answering "Direct Purchase vs. Gacha Chests?" — The Optimal Hybrid Model
Pure direct purchase lacks excitement and caps spender depth quickly; pure no-pity gacha alienates Western players. Therefore we adopt the proven **Hybrid Armory Requisition (Gacha with Transparent Pity) + Rotating Direct Buy** system:

1. **Primary Crystal Sink — Armory Requisition (军械库补给抽卡)**
   - **Pricing (No 10-Pull Discount)**:
     - **Single Drop**: `120 Crystals` (zero penalty for single pulls; players can pull whenever they hit 120).
     - **10× Drop**: **`1,200 Crystals`** (same per-pull price; offers rapid 10-pod cinematic drop).
     - **Cross-Pull Pity**: Single pulls and 10× drops share the exact same pity counters.
   - **Public Base Drop Rates (Pulls 1–37, Early Surprise Enabled)**:
     - Common Unit / Blueprints: `55.5%`
     - Rare Unit / Blueprints: `31.0%`
     - Epic Unit / Blueprints: `12.0%`
     - **Legendary Unit**: **`1.5%` on EVERY pull from Pull 1** (`~42.8%` cumulative chance to hit an early surprise Legendary before Soft Pity starts!).
   - **Transparent Soft Pity + Hard Pity Counters (App Store Compliant Odds Modal)**:
     - **10-Pull Epic+ Pity**: Guaranteed Epic or higher within every 10 pulls (counter resets on Epic/Legendary).
     - **Soft Pity Ramp (Pulls 38–49)**: Starting at Pull 38 without a Legendary, each subsequent pull adds **`+8.0%`** to Legendary rate (`9.5%` at 38 → `17.5%` at 39 → `25.5%` at 40 → `33.5%` at 41 → ... → `97.5%` at 49), so most pity cycles trigger organically around pulls 38–44 rather than mechanically hitting 50.
     - **50-Pull Hard Legendary Pity**: Pull 50 guarantees **`100%` Legendary** if Pull 49 missed.
     - **Consolidated Effective Legendary Rate**: `~3.08%` (average `~32.5` pulls per Legendary).
     - **Unowned First Guarantee**: Until all 3 Legendaries are unlocked, every Legendary drop is guaranteed to be an **unowned** unit. Pity resets to `0` immediately upon any Legendary drop.
   - **Duplicate Protection**: Pulling an owned unit awards **10 / 20 / 40 Blueprints** (used to break unit level caps) + bonus Coins, so every pull builds power.
   - **Dramatic Opening Ceremony**: Dropping brass supply pod slams into the screen with screen shake, steam hiss, comic spark burst, and color-coded furnace glow (Green Common / Blue Rare / Purple Epic / Blazing Gold Legendary).

2. **Secondary Crystal Sink — Black Market Direct Buy (确定性直购通道)**
   - Rotating daily slot in the Shop lets players who dislike RNG directly buy **1 featured Epic (`600 Crystals`)** or **1 featured Legendary Blueprint Bundle (`1,800 Crystals`)** or **Starter Legendary Guarantee Pack (`$4.99` simulated)**.

3. **F2P vs. Spender Pacing Balance (Strong Motivation Without Paywalling)**
   - **F2P Crystal Grind**: Achievements, 7-Day Check-In, Rank Milestones, and Weekly Tasks yield ~`350–450 Crystals/week` (~1 ten-pull every 2.5 weeks). F2P players can clear all 20 stages using smart strategy + upgraded Common/Rare/free Epic units.
   - **Paid Acceleration**: Monthly Pass (`$4.99`), Crown Level Fund (`$6.99`, `900 Crystals` total), Starter Pack (`$1.99`), and Crystal Tiers (`$0.99`–`$19.99`) let paying players trigger 10-pulls and unlock iconic Legendary walkers (Siege Dreadnought / Ash Inquisitor / Ironclad Mortar) immediately—creating strong, clean monetization pull.

---

## 5. Micro-Innovations, AI Logic & 20-Stage Difficulty Curve

### 5.1 Three Core Micro-Innovations
1. **Hidden Gold-Mine Pity & Early Bias (Invisible in UI)**: Matches 1–3 weight player contested/mystery mine odds strongly (`85%→72%`), smoothly converging to `50%` fair parity by Stage 15+, while keeping ~20% chance AI snipes an early mine for suspense. Hard pity: 3 consecutive empty `?` flips guarantee a non-empty 4th `?` tile.
2. **Adaptive Loss-Streak Safety Net**: At **2 consecutive losses**, AI flip cooldown relaxes `+12%` and pre-match tray offers a voluntary **Rewarded Video (+60 Starting Gold Fuel Crate)**. At **3+ losses**, AI relaxes `+25%` and enemy stats ease `-8%`. Zero defeat-screen paywall popups.
3. **Guided Tactical Onboarding**: Match 1 guarantees victory while teaching *"Foundry First → Left Barracks → Right Flank → Smash Enemy Core"* in 4 crisp one-sentence steps.

### 5.2 Campaign Progression & Four Industrial Island Maps
- **Stages 1–6 (Rustwater Crossing)**: Standard symmetric hex platform; introduces Mines, Barracks, Turrets, `?` tiles, 100g/250g tiers, and Checkmate Core rush.
- **Stages 7–11 (Twin Gantry Strait)**: Two narrow bridge lanes over petrol water; emphasizes Flak Turrets and Split-Lane Pincer.
- **Stages 12–16 (Slag Atoll)**: Rich 3-hex central foundry cluster ringed by `?` plates; high-stakes mid-map Gold Rush.
- **Stages 17–20 (Dreadnought Citadel)**: Fortified multi-turret approaches with high-value `250g` flank plates; tests 4-slot counter decks and Checkmate defense.

---

## 6. Visual Quality Floor, Animation & Mobile Experience

- **Unified Grimdark Comic Craft**: All units, Keeps, turrets, foundries, HP bars, comic damage pops (`-46!`, `+20g`, `CRIT!`), and buttons use bold `#090D0F` ink outlines, subtle halftone shading, and riveted metal/brass styling. Zero emojis, zero generic browser controls, zero mixed art styles.
- **Unit & Combat Feedback**:
  - Walk (heavy mechanical stomp / march bob), Attack (muzzle flash / flame jet / hammer swing / whistling mortar arc), Hit (white comic flash + spark burst), Death (black smoke puff + flying brass cogs).
  - Core Reactor Checkmate Destruction: 80ms hitstop + screen shake + cascading industrial explosion across enemy hexes.
- **Mobile Safe Areas & Performance**: `viewport-fit=cover`, `env(safe-area-inset-top/bottom)` clearance, `>=85%` open battle canvas, `>=44px` tap targets, offscreen-cached terrain + pooled Canvas 2D entities for locked 60fps with 80+ units.
- **Audio & Haptics**: Unified `src/platform/audio.ts` (first-touch unlock, mechanical clanks, steam hiss, coin clink, gunfire/mortar booms, somber industrial synth/cello-brass BGM, independent SFX/BGM sliders) & `src/platform/haptics.ts` (`navigator.vibrate` with silent iOS Safari skip, 5 strength tiers, native-wrap swappable).

---

## 7. Retention Systems, Store & Simulated Ad Hooks

- **6 Mandatory Retention Pillars + Lucky Wheel**:
  1. Starter Gift + 6 Guided Newbie Tasks (includes early 3 free Armory Supply Keys so every player experiences the thrill of pulling a Rare/Epic unit in session 1!).
  2. 7-Day Rolling Check-In (never resets; Day 7 grants `150 Crystals + 1 Armory Supply Key`).
  3. Daily Free Supply Chest (4h timer; voluntary Rewarded Ad instant-open).
  4. Multi-Tier Achievements (Crystals + Coins + Claim All + Red Dots).
  5. 12-Unit Codex / Compendium (visual silhouettes, collection progress bar `X/12`, milestone Crystal payouts).
  6. Account Level & 5 Military Ranks (*Scrapper → Iron Guard → Brass Captain → Foundry Lord → Ash Sovereign*) with milestone rewards.
  7. Salvage Lucky Wheel (1 free daily spin + 1 extra spin via Rewarded Ad).
- **Simulated Ads & Shop (`src/services/monetization.ts`)**:
  - Voluntary Rewarded Video hooks: Chest speed-up, `2×` post-match Coins, extra Wheel spin, 2-loss Starting Gold Crate.
  - Interstitial hook: Natural win/loss transition only (skipped on Stages 1–2 and permanently disabled after simulated **Remove All Ads** purchase; Remove Ads also linked in Settings).
  - Full Shop clearly marked **Simulated Purchase / 模拟购买**: Starter Pack (`$1.99`), Remove Ads (`$4.99`), Monthly Pass (`$4.99`), Level Fund (`$6.99`), 4 Crystal Tiers (`$0.99–$19.99`), plus **Armory Gacha Banner** and **Daily Direct-Buy Slot**.

---

## 8. Modular Architecture & Unit Test Plan

```text
src/
  types/          # Shared TypeScript interfaces (hex, unit, gacha, battle, save)
  data/           # Pure balance tables (units.ts [12 units], stages.ts [20 stages], gacha.ts, rewards.ts, shop.ts)
  i18n/           # zh.ts (dev default, removable before launch) + en.ts (release default) + index.ts
  core/           # 100% HEADLESS pure TypeScript rules (ZERO React/DOM/Canvas imports)
    hexMath.ts    # Axial grid math, neighbors, lane-biased A* pathfinding
    economy.ts    # Passive gold, foundry ticks, 4-tier flips, hidden mine pity
    combat.ts     # Counters, AoE/healing/siege logic, tile painting, Checkmate Keep win check
    ai.ts         # Utility-scored AI + loss-streak adaptation
    battleEngine.ts # Fixed-timestep simulation runner
    gacha.ts      # Weighted Armory drops, 10-pull Epic pity, 50-pull unowned Legendary pity, Blueprint conversion
    metaRules.ts  # Upgrades, XP/Rank, check-in, quests, achievements, chests
  render/         # Style 06 Grimdark Dieselpunk Comic Canvas 2D engine
  platform/       # audio.ts & haptics.ts (native-wrap ready facades)
  services/       # storage.ts (localStorage) & monetization.ts (simulated Ads & Store)
  components/     # Lobby, StageMap, SquadPicker, ArmoryGacha, BattleHUD, Shop, Retention, Settings
  core/__tests__/ # Vitest suite: hexMath, economy, combat+Checkmate, gacha+pity, metaRules
```
