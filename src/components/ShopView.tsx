import { FEATURES, MONETIZATION_ENABLED } from '../config/features';
import { REWARDED_CRYSTALS } from '../services/adService';
import { getDailyBlackMarketOffers, todayStamp } from '../core/metaRules';
import { COIN_EXCHANGE_OFFERS, GACHA_CONFIG, LEVEL_FUND_REWARDS, SHOP_PRODUCTS } from '../data/shop';
import { getUnitRankLabel, MAX_UNIT_RANK, UNITS } from '../data/units';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { SaveData } from '../types/game';
import { CoinIcon, CrystalIcon, UnitBadgeSvg } from './ComicIcons';

interface ShopViewProps {
  save: SaveData;
  copy: GameCopy;
  onSimulateBuy: (productId: string) => void;
  onBuyBlackMarket: (offerId: string) => void;
  onExchangeCoins: (offerId: string) => void;
  onClaimMonthlyDaily: () => void;
  onClaimLevelFund: (level: number) => void;
  onWatchAdForCrystals?: () => void;
}

export function ShopView({
  save,
  copy,
  onSimulateBuy,
  onBuyBlackMarket,
  onExchangeCoins,
  onClaimMonthlyDaily,
  onClaimLevelFund,
  onWatchAdForCrystals,
}: ShopViewProps) {
  const now = Date.now();
  const today = todayStamp(now);
  const monthlyActive = save.monthlyPassExpiresAt > now;
  const canClaimMonthly = monthlyActive && save.lastMonthlyClaimDate !== today;
  const dailyOffers = getDailyBlackMarketOffers(now);

  return (
    <div className="h-full overflow-y-auto px-3 pb-[calc(92px+var(--safe-bottom))] pt-2 space-y-4 flex flex-col">
      <div aria-hidden="true" className="flex-1 min-h-1 shrink-0" />
      <div className="comic-panel rounded-xl px-3 py-2 text-[11px] text-amber-200/95">
        {FEATURES.ENABLE_IAP ? copy.shop.simNotice : copy.shop.freeLaunchNotice}
      </div>


      {MONETIZATION_ENABLED && onWatchAdForCrystals && (
        <button
          type="button"
          onClick={onWatchAdForCrystals}
          className="comic-btn-hazard w-full py-3 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
        >
          <CrystalIcon className="w-5 h-5" />
          <span className="font-display text-base font-extrabold">
            {copy.monetization.freeCrystalsBtn.replace('{n}', String(REWARDED_CRYSTALS))}
          </span>
        </button>
      )}

      {/* Daily Black Market Direct-Buy (Epic / Legendary Crystal Sink) */}
      <div className="space-y-2">
        <h3 className="font-display text-lg font-extrabold text-amber-300 tracking-wide px-1">
          {copy.shop.dailyBlackMarket}
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          {dailyOffers.map((offer) => {
            const bought =
              save.dailyShopSeedDate === today && save.dailyShopPurchasedIds.includes(offer.id);
            const canAfford = save.crystals >= offer.costCrystals && !bought;
            const prog = save.units[offer.unitId];
            const unitDef = UNITS[offer.unitId];
            const totalPotentialRank = prog.rank + (prog.copies ?? 0);
            return (
              <div
                key={offer.id}
                className="comic-panel-brass rounded-xl p-3 flex flex-col items-center text-center gap-1.5"
              >
                <UnitBadgeSvg
                  unitId={offer.unitId}
                  size={48}
                  rank={0}
                />
                <div className="text-xs font-bold text-white leading-tight">
                  {copy.units[offer.unitId].name}
                </div>
                <div className="text-[10px] font-mono text-slate-300 tabular-nums">
                  {!prog.unlocked ? (
                    <span className="text-amber-300 font-bold">
                      {copy.armory.newUnit} ({getUnitRankLabel(unitDef.rarity, 0)})
                    </span>
                  ) : totalPotentialRank < MAX_UNIT_RANK ? (
                    <span className="text-emerald-300 font-bold">
                      {copy.armory.ownedDuplicate} · {copy.armory.rankUpLabel}
                    </span>
                  ) : (
                    <span className="text-cyan-300">
                      {copy.armory.overflowRefund} +{GACHA_CONFIG.overflowCoins[unitDef.rarity]}g/+
                      {GACHA_CONFIG.overflowCrystals[unitDef.rarity]}c
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    audioEngine.play('coin');
                    hapticsEngine.trigger('medium');
                    onBuyBlackMarket(offer.id);
                  }}
                  className={`w-full px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 tabular-nums cursor-pointer ${
                    bought
                      ? 'bg-emerald-950/60 text-emerald-300 cursor-default'
                      : canAfford
                        ? 'comic-btn-hazard'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {bought ? (
                    copy.shop.owned
                  ) : (
                    <>
                      <CrystalIcon className="w-3.5 h-3.5" />
                      {offer.costCrystals}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {FEATURES.ENABLE_IAP && (
        <>
          {/* Special Bundles & Passes (Simulated Purchases) */}
          <div className="space-y-2.5">
            {SHOP_PRODUCTS.filter((p) => p.kind !== 'crystals').map((prod) => {
              const text = copy.shop.products[prod.id];
              const owned =
                (prod.kind === 'starter' && save.purchasedStarterPack) ||
                (prod.kind === 'no_ads' && save.noAdsPurchased) ||
                (prod.kind === 'level_fund' && save.levelFundPurchased);

              return (
                <div key={prod.id} className="comic-panel-brass rounded-xl p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{text.name}</span>
                        <span className="text-[10px] font-mono text-amber-300">{copy.shop.simBadge}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{text.desc}</p>
                    </div>

                    <button
                      type="button"
                      disabled={owned}
                      onClick={() => {
                        audioEngine.play('victory');
                        hapticsEngine.trigger('success');
                        onSimulateBuy(prod.id);
                      }}
                      className={`px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer ${
                        owned
                          ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 cursor-default'
                          : 'comic-btn-hazard'
                      }`}
                    >
                      {owned ? copy.shop.owned : prod.priceUsd}
                    </button>
                  </div>

                  {prod.kind === 'monthly' && monthlyActive && (
                    <button
                      type="button"
                      disabled={!canClaimMonthly}
                      onClick={() => {
                        audioEngine.play('coin');
                        onClaimMonthlyDaily();
                      }}
                      className={`w-full px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        canClaimMonthly ? 'comic-btn-hazard' : 'bg-slate-800 text-slate-400 cursor-default'
                      }`}
                    >
                      {canClaimMonthly ? copy.shop.claimDailyMonthly : copy.shop.monthlyActive}
                    </button>
                  )}

                  {prod.kind === 'level_fund' && save.levelFundPurchased && (
                    <div className="grid grid-cols-5 gap-1.5 pt-1">
                      {LEVEL_FUND_REWARDS.map((f) => {
                        const claimed = save.claimedLevelFundLevels.includes(f.level);
                        const ready = save.keepLevel >= f.level && !claimed;
                        return (
                          <button
                            key={f.level}
                            type="button"
                            disabled={!ready}
                            onClick={() => {
                              audioEngine.play('coin');
                              onClaimLevelFund(f.level);
                            }}
                            className={`py-1 rounded text-[10px] font-bold tabular-nums cursor-pointer ${
                              ready
                                ? 'bg-amber-400 text-[#090D0F]'
                                : claimed
                                  ? 'bg-emerald-950/60 text-emerald-300'
                                  : 'bg-[#0E1519] text-slate-500'
                            }`}
                          >
                            Lv.{f.level} {claimed ? '✓' : `+${f.crystals}`}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Crystal Recharge Tiers */}
          <div className="grid grid-cols-2 gap-2.5">
            {SHOP_PRODUCTS.filter((p) => p.kind === 'crystals').map((prod) => {
              const text = copy.shop.products[prod.id];
              return (
                <div key={prod.id} className="comic-panel rounded-xl p-3 flex flex-col justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CrystalIcon className="w-6 h-6" />
                    <div>
                      <div className="text-xs font-bold text-white">{text.name}</div>
                      <div className="text-[11px] font-mono text-cyan-300 tabular-nums">
                        +{prod.reward.crystals}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.play('coin');
                      hapticsEngine.trigger('medium');
                      onSimulateBuy(prod.id);
                    }}
                    className="comic-btn-hazard w-full px-3.5 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap cursor-pointer"
                  >
                    {prod.priceUsd} · {copy.shop.simBadge}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Crystal -> Coin Exchange */}
      <div className="space-y-2">
        <h3 className="font-display text-base font-extrabold text-slate-200 px-1">
          {copy.shop.coinExchange}
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          {COIN_EXCHANGE_OFFERS.map((ex) => {
            const can = save.crystals >= ex.crystals;
            return (
              <button
                key={ex.id}
                type="button"
                disabled={!can}
                onClick={() => {
                  audioEngine.play('coin');
                  onExchangeCoins(ex.id);
                }}
                className={`comic-panel rounded-xl p-2.5 flex items-center justify-between text-xs font-bold tabular-nums cursor-pointer ${
                  can ? 'hover:border-amber-400' : 'opacity-50 cursor-not-allowed'
                }`}
              >
                <span className="flex items-center gap-1 text-amber-300">
                  <CoinIcon className="w-4 h-4" />+{ex.coins}
                </span>
                <span className="flex items-center gap-1 text-cyan-300">
                  <CrystalIcon className="w-3.5 h-3.5" />
                  {ex.crystals}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div aria-hidden="true" className="flex-1 min-h-1 shrink-0" />
    </div>
  );
}
