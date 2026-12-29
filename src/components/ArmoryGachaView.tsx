import { Info, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FEATURES, MONETIZATION_ENABLED } from '../config/features';
import { REWARDED_CRYSTALS } from '../services/adService';
import { getNextEpicRate, getNextLegendaryRate } from '../core/gacha';
import { GACHA_CONFIG } from '../data/shop';
import { getUnitRankLabel } from '../data/units';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import { RARITY_COLORS } from '../render/palette';
import type { GachaPullResult, SaveData } from '../types/game';
import { CoinIcon, CrystalIcon, UnitBadgeSvg } from './ComicIcons';
import { GachaSpotlightModal } from './GachaSpotlightModal';
import { UnitRankCrestSvg } from './RankEmblems';
import { TactileUnitCard } from './TactileUnitCard';

interface ArmoryGachaViewProps {
  save: SaveData;
  copy: GameCopy;
  onPull: (count: 1 | 10) => GachaPullResult[] | null;
  onGoShop: () => void;
  onWatchAdForCrystals?: () => void;
  onOverlayChange?: (open: boolean) => void;
}

export function ArmoryGachaView({
  save,
  copy,
  onPull,
  onGoShop,
  onWatchAdForCrystals,
  onOverlayChange,
}: ArmoryGachaViewProps) {
  const [results, setResults] = useState<GachaPullResult[] | null>(null);
  const [spotlightQueue, setSpotlightQueue] = useState<GachaPullResult[] | null>(null);
  const [showOdds, setShowOdds] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const hasResultOverlay = Boolean(results || spotlightQueue);
  const hasAnyOverlay = hasResultOverlay || showOdds;

  useEffect(() => {
    onOverlayChange?.(hasAnyOverlay);
  }, [hasAnyOverlay, onOverlayChange]);

  useEffect(() => {
    return () => {
      onOverlayChange?.(false);
    };
  }, [onOverlayChange]);

  const isFirstTutorialPull =
    save.gacha.totalPulls === 0 && save.gacha.legendaryPity + 1 < GACHA_CONFIG.hardPityPull;
  const nextEpicRate = isFirstTutorialPull ? 0.15 : getNextEpicRate(save.gacha.epicPity);
  const nextLegRate = isFirstTutorialPull ? 0 : getNextLegendaryRate(save.gacha.legendaryPity);
  const isLegSoftPity = !isFirstTutorialPull && save.gacha.legendaryPity + 1 >= GACHA_CONFIG.softPityStartPull;
  const isEpicSoftPity = !isFirstTutorialPull && save.gacha.epicPity + 1 >= GACHA_CONFIG.epicSoftPityStartPull;
  const epicLeft = Math.max(1, GACHA_CONFIG.epicPityMax - save.gacha.epicPity);
  const legLeft = Math.max(1, GACHA_CONFIG.hardPityPull - save.gacha.legendaryPity);

  const triggerPull = (count: 1 | 10) => {
    if (hasResultOverlay) return;
    setNotice(null);
    const pulled = onPull(count);
    if (!pulled) {
      audioEngine.play('hit');
      hapticsEngine.trigger('error');
      setNotice(copy.armory.notEnoughCrystals);
      return;
    }

    // Queue all Epic & Legendary drops for full-screen spotlight (Epic first, Legendary saves the biggest climax for last!)
    const spotlights = pulled
      .filter((r) => r.rarity === 'epic' || r.rarity === 'legendary')
      .sort((a, b) => (a.rarity === 'legendary' ? 1 : 0) - (b.rarity === 'legendary' ? 1 : 0));

    setResults(pulled);
    if (spotlights.length > 0) {
      setSpotlightQueue(spotlights);
    } else {
      audioEngine.play('pod_slam');
      hapticsEngine.trigger('heavy');
    }
  };

  return (
    <div className="h-full overflow-y-auto px-3 pb-[calc(92px+var(--safe-bottom))] pt-2 space-y-3.5 flex flex-col">
      <div aria-hidden="true" className="flex-1 min-h-1 shrink-0" />
      {/* Banner Hero Card */}
      <div className="comic-panel-brass rounded-2xl p-4 space-y-3 halftone-bg relative overflow-hidden">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#FAD02C] tracking-wide">
              {copy.armory.title}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">{copy.armory.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              setShowOdds(true);
            }}
            className="comic-btn-steel px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-amber-300" />
            {copy.armory.oddsBtn}
          </button>
        </div>

        {/* Featured 3 Legendary War Machines Showcase */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          {(['siege_dreadnought', 'ash_inquisitor', 'ironclad_mortar'] as const).map((uid) => {
            const prog = save.units[uid];
            const owned = prog.unlocked;
            return (
              <TactileUnitCard
                key={uid}
                rarity="legendary"
                variant="iron"
                className="p-2"
              >
                <div className="w-full flex flex-col items-center text-center gap-1.5">
                  <UnitBadgeSvg
                    unitId={uid}
                    size={64}
                    rank={owned ? prog.rank : 0}
                  />
                  <span className="text-[10px] font-bold text-amber-200 leading-tight comic-text-stroke">
                    {copy.units[uid].name}
                  </span>
                  <span className="text-[9px] font-mono text-amber-300/85">
                    {owned ? `✓ ${getUnitRankLabel('legendary', prog.rank)}` : copy.rarity.legendary}
                  </span>
                </div>
              </TactileUnitCard>
            );
          })}
        </div>

        {/* Transparent Pity Counters */}
        <div className="bg-[#0E1519]/90 border border-white/10 rounded-xl p-3 space-y-1.5 text-xs tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-slate-300">{copy.armory.pityEpic}</span>
            <span className="font-mono font-bold text-purple-300">
              {save.gacha.epicPity}/{GACHA_CONFIG.epicPityMax} ({epicLeft}) ·{' '}
              {(nextEpicRate * 100).toFixed(1)}%
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-300">{copy.armory.pityLegend}</span>
            <span className="font-mono font-bold text-amber-300">
              {save.gacha.legendaryPity}/{GACHA_CONFIG.hardPityPull} ({legLeft}) ·{' '}
              {(nextLegRate * 100).toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-2 rounded-sm bg-[#090D0F] overflow-hidden">
            <div
              className={`h-full transition-all ${isLegSoftPity ? 'bg-amber-400' : 'bg-cyan-400'}`}
              style={{ width: `${Math.min(100, (save.gacha.legendaryPity / GACHA_CONFIG.hardPityPull) * 100)}%` }}
            />
          </div>
          {isLegSoftPity ? (
            <div className="text-[11px] font-bold text-amber-300 pt-0.5">
              {copy.armory.softPityActive}
            </div>
          ) : isEpicSoftPity ? (
            <div className="text-[11px] font-bold text-purple-300 pt-0.5">
              {copy.armory.epicSoftPityActive}
            </div>
          ) : (
            <div className="text-[11px] font-semibold text-slate-400 pt-0.5">
              {copy.armory.firstGoldBoostActive}
            </div>
          )}
        </div>
      </div>

      {/* Pull Action Buttons (No 10-Pull Discount: 120 / 1200) */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={hasResultOverlay}
          data-guide-target="armory-single-pull"
          onClick={() => triggerPull(1)}
          className="comic-btn-steel py-3.5 px-3 rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
        >
          <span className="font-display text-lg font-extrabold text-white tracking-wide">
            {copy.armory.singlePull}
          </span>
          <span className="flex items-center gap-1 text-xs font-mono font-bold text-amber-300 tabular-nums">
            <CrystalIcon className="w-4 h-4" /> {GACHA_CONFIG.singleCostCrystals}
          </span>
        </button>

        <button
          type="button"
          disabled={hasResultOverlay}
          onClick={() => triggerPull(10)}
          className="comic-btn-hazard py-3.5 px-4 rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
        >
          <span className="font-display text-lg font-extrabold tracking-wide">
            {copy.armory.tenPull}
          </span>
          <span className="flex items-center gap-1 text-xs font-mono font-bold tabular-nums">
            <CrystalIcon className="w-4 h-4" /> {GACHA_CONFIG.tenPullCostCrystals}
          </span>
        </button>
      </div>


      {MONETIZATION_ENABLED && onWatchAdForCrystals && (
        <button
          type="button"
          disabled={hasResultOverlay}
          onClick={onWatchAdForCrystals}
          className="comic-btn-hazard w-full py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <CrystalIcon className="w-4 h-4" />
          <span className="text-sm font-extrabold">
            {copy.monetization.freeCrystalsBtn.replace('{n}', String(REWARDED_CRYSTALS))}
          </span>
        </button>
      )}

      {notice && (
        <div className="comic-panel rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
          <span className="text-rose-300">{notice}</span>
          {FEATURES.ENABLE_IAP && (
            <button
              type="button"
              onClick={onGoShop}
              className="comic-btn-hazard px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer"
            >
              {copy.nav.shop}
            </button>
          )}
        </div>
      )}

      {/* Official Odds Modal */}
      {showOdds && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 safe-pt safe-pb">
          <div className="comic-panel-brass rounded-2xl w-full max-w-[360px] p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <h3 className="font-display text-lg font-extrabold text-amber-300">
                {copy.armory.oddsTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowOdds(false)}
                aria-label="Close"
                className="comic-btn-steel w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-slate-200 leading-relaxed">
              {copy.armory.oddsLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Full-Screen Cinematic Spotlight for Epic (Purple) & Legendary (Gold) Drops */}
      {spotlightQueue && spotlightQueue.length > 0 && (
        <GachaSpotlightModal
          drops={spotlightQueue}
          copy={copy}
          onFinish={() => setSpotlightQueue(null)}
        />
      )}

      {/* Drop Pod Summary Modal (appears after any Epic/Legendary spotlights conclude) */}
      {results && !spotlightQueue && (
        <div className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-4 safe-pt safe-pb">
          <div className="comic-panel-brass rounded-2xl w-full max-w-[375px] max-h-[calc(100%-16px)] flex flex-col overflow-hidden animate-pod-slam">
            <div className="px-4 py-3 border-b border-white/10 text-center">
              <h3 className="font-display text-2xl font-extrabold text-[#FAD02C] tracking-wider">
                {copy.armory.title}
              </h3>
            </div>

            <div className="p-3.5 grid grid-cols-2 gap-2.5 overflow-y-auto">
              {results.map((r, i) => {
                const rCol = RARITY_COLORS[r.rarity];
                return (
                  <TactileUnitCard
                    key={`${r.unitId}_${i}`}
                    rarity={r.rarity}
                    variant="iron"
                    className="p-2.5"
                  >
                    <div className="relative w-full flex flex-col items-center text-center gap-1">
                      {r.isDuplicate && (
                        <span className="absolute -top-1 -right-1 z-20 px-1.5 py-0.5 rounded-[3px] bg-[#0B141A]/95 border border-amber-300/70 text-[9px] font-black text-amber-200 tracking-wide">
                          {copy.armory.ownedDuplicate}
                        </span>
                      )}
                      <UnitBadgeSvg unitId={r.unitId} size={60} rank={0} />
                      <div className="text-xs font-bold text-white leading-tight comic-text-stroke">
                        {copy.units[r.unitId].name}
                      </div>
                      <div
                        className="text-[10px] font-bold flex items-center justify-center gap-1"
                        style={{ color: rCol.text }}
                      >
                        <span>{copy.rarity[r.rarity]}</span>
                        <UnitRankCrestSvg rarity={r.rarity} rank={0} size={22} />
                      </div>
                      {r.isNew ? (
                        <span className="text-[10px] font-extrabold text-amber-300">
                          {copy.armory.newUnit}
                        </span>
                      ) : r.storedCopy ? (
                        <span className="text-[9.5px] font-extrabold text-emerald-300 leading-tight">
                          {copy.armory.copyStored}
                        </span>
                      ) : (
                        <span className="text-[10px] font-extrabold text-cyan-300">
                          {copy.armory.overflowRefund}
                        </span>
                      )}
                      <div className="flex items-center justify-center gap-2 text-[10px] font-mono tabular-nums">
                        <span className="flex items-center gap-0.5 text-amber-300">
                          <CoinIcon className="w-3 h-3" />+{r.bonusCoins}
                        </span>
                        {r.refundCrystals > 0 && (
                          <span className="flex items-center gap-0.5 text-cyan-300">
                            <CrystalIcon className="w-3 h-3" />+{r.refundCrystals}
                          </span>
                        )}
                      </div>
                    </div>
                  </TactileUnitCard>
                );
              })}
            </div>

            <div className="p-3.5 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  setResults(null);
                }}
                className="comic-btn-hazard w-full px-4 py-3 rounded-xl font-display font-extrabold text-lg cursor-pointer"
              >
                {copy.armory.closeResult}
              </button>
            </div>
          </div>
        </div>
      )}
      <div aria-hidden="true" className="flex-1 min-h-1 shrink-0" />
    </div>
  );
}
