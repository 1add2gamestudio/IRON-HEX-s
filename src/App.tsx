import { useEffect, useRef, useState } from 'react';
import appIconUrl from './assets/images/app_icon_dreadnought_1796178124808.jpg';
import { ArmoryGachaView } from './components/ArmoryGachaView';
import { BattleScreen } from './components/BattleScreen';
import { CoinIcon, CrystalIcon, LobbyEmblemIcon, NavMetalIcon } from './components/ComicIcons';
import { LobbyView } from './components/LobbyView';
import {
  getActiveMetaGuideStep,
  getMetaGuideTargetTab,
  MetaGuideBanner,
  type MetaGuideStepId,
} from './components/MetaGuideBanner';
import { SimulatedAdOverlay } from './components/MonetizationModal';
import { PreMatchModal } from './components/PreMatchModal';
import { RetentionModal, type RetentionTab } from './components/RetentionModal';
import { type RewardPopupData, RewardPopupModal } from './components/RewardPopupModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopView } from './components/ShopView';
import { SquadCodexView } from './components/SquadCodexView';
import { StageMapModal } from './components/StageMapModal';
import { FEATURES } from './config/features';
import { canCheckInToday, getRedDotCounts } from './core/metaRules';
import { getStageDef } from './data/stages';
import { useGameActions } from './hooks/useGameActions';
import { getGameCopy } from './i18n';
import { audioEngine } from './platform/audio';
import { hapticsEngine } from './platform/haptics';
import { spriteAtlas, type UiSkinUrls } from './render/spriteAtlas';
import {
  doubleRewardRemainingToday,
  REWARDED_CRYSTALS,
  recordDoubleRewardClaim,
  recordRewardedCrystalsClaim,
  rewardedCrystalsRemainingToday,
} from './services/adService';
import { isNativeAdsAvailable, showNativeRewarded } from './services/adsBridge';
import { loadSave, persistSave } from './services/storage';
import type { SaveData } from './types/game';

type MainTab = 'battle' | 'squad' | 'armory' | 'shop';

interface ActiveBattleSession {
  id: number;
  stageId: number;
  bonusGold: number;
  enableTutorial: boolean;
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [tab, setTab] = useState<MainTab>('battle');
  const [activeBattle, setActiveBattle] = useState<ActiveBattleSession | null>(null);
  const [battleSeq, setBattleSeq] = useState(0);
  const [bonusStartGold, setBonusStartGold] = useState(0);

  const [showStageMap, setShowStageMap] = useState(false);
  const [showPreMatch, setShowPreMatch] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [retentionTab, setRetentionTab] = useState<RetentionTab | null>(() =>
    save.totalMatches > 0 && canCheckInToday(save) ? 'checkin' : null
  );
  const [rewardPopup, setRewardPopup] = useState<RewardPopupData | null>(null);
  const [armoryOverlayOpen, setArmoryOverlayOpen] = useState(false);
  const [pendingAd, setPendingAd] = useState<(() => void) | null>(null);
  const [adBusy, setAdBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);

  const [uiSkins, setUiSkins] = useState<UiSkinUrls>(() => spriteAtlas.getUiSkins());

  const inBattle = activeBattle !== null;
  const copy = getGameCopy(save.locale);
  const dots = getRedDotCounts(save);
  const activeStage = getStageDef(save.selectedStage);
  const battleStage = activeBattle ? getStageDef(activeBattle.stageId) : activeStage;
  const guideStep = getActiveMetaGuideStep(save);
  const guidedNavTab = getMetaGuideTargetTab(guideStep);
  const showMetaGuide =
    !inBattle &&
    Boolean(guideStep) &&
    !retentionTab &&
    !showPreMatch &&
    !showStageMap &&
    !showSettings &&
    !armoryOverlayOpen &&
    !rewardPopup &&
    !pendingAd;

  const handleMetaGuideAction = (step: MetaGuideStepId) => {
    if (step === 'upgrade') setTab('squad');
    else if (step === 'gacha') setTab('armory');
    else if (step === 'battle') {
      if (tab !== 'battle') setTab('battle');
      else setShowPreMatch(true);
    } else if (step === 'tasks') {
      setRetentionTab('tasks');
    }
  };

  useEffect(() => {
    const favicon = document.getElementById('app-favicon') as HTMLLinkElement | null;
    if (favicon) favicon.href = appIconUrl;
    const touchIcon = document.getElementById('app-touch-icon') as HTMLLinkElement | null;
    if (touchIcon) touchIcon.href = appIconUrl;
    spriteAtlas.init();
    setUiSkins(spriteAtlas.getUiSkins());
    return spriteAtlas.subscribeUiSkins(() => {
      setUiSkins(spriteAtlas.getUiSkins());
    });
  }, []);

  useEffect(() => {
    persistSave(save);
    audioEngine.applySettings(save.settings);
    hapticsEngine.setEnabled(save.settings.hapticsEnabled);
  }, [save]);

  useEffect(() => {
    const wakeAudio = () => {
      audioEngine.unlock();
    };
    window.addEventListener('pointerdown', wakeAudio, { passive: true });
    window.addEventListener('touchstart', wakeAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', wakeAudio);
      window.removeEventListener('touchstart', wakeAudio);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const flashToast = (msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast(null);
    }, 2200);
  };

  // Rewarded ad: grant ONLY when the SDK reports the reward earned.
  // Web/dev fallback keeps the simulated overlay so flows stay testable.
  const runSimulatedAd = (onGrant: () => void, onFail?: () => void) => {
    if (!FEATURES.ENABLE_ADS || adBusy) { onFail?.(); return; }
    if (!isNativeAdsAvailable()) {
      setPendingAd(() => () => {
        setPendingAd(null);
        onGrant();
      });
      return;
    }
    setAdBusy(true);
    flashToast(copy.monetization.adLoading);
    void showNativeRewarded().then(({ rewarded }) => {
      setAdBusy(false);
      if (rewarded) onGrant();
      else { flashToast(copy.monetization.adUnavailable); onFail?.(); }
    });
  };

  const actions = useGameActions({
    save,
    setSave,
    activeStage: battleStage,
    copy,
    runSimulatedAd,
    flashToast,
    onShowRewardPopup: setRewardPopup,
  });

  const watchAdForCrystals = () => {
    if (rewardedCrystalsRemainingToday() <= 0) {
      flashToast(copy.monetization.freeCrystalsDailyCap);
      return;
    }
    runSimulatedAd(() => {
      recordRewardedCrystalsClaim();
      actions.updateSave((s) => ({ ...s, crystals: s.crystals + REWARDED_CRYSTALS }));
    });
  };

  const startBattleSession = (stageId: number, bonusGold: number, enableTutorial: boolean) => {
    const nextSeq = battleSeq + 1;
    setBattleSeq(nextSeq);
    setActiveBattle({
      id: nextSeq,
      stageId,
      bonusGold,
      enableTutorial,
    });
  };

  const handleExitBattle = (action: 'lobby' | 'next' | 'retry') => {
    const currentStageId = activeBattle?.stageId ?? activeStage.id;
    const finishExit = () => {
      setBonusStartGold(0);
      if (action === 'lobby') {
        setActiveBattle(null);
      } else if (action === 'next') {
        const nextStageId = Math.min(20, currentStageId + 1);
        actions.updateSave((s) => ({ ...s, selectedStage: nextStageId }));
        startBattleSession(nextStageId, 0, false);
      } else {
        startBattleSession(currentStageId, 0, false);
      }
    };
    finishExit();
  };

  const shouldRunTutorial = !save.tutorialCompleted && !save.tutorialSkipped && activeStage.id === 1;

  return (
    <div className="w-full h-[100dvh] bg-[#06090C] flex items-center justify-center overflow-hidden">
      <div
        ref={shellRef}
        className="relative w-full h-full max-w-[430px] sm:h-[min(100dvh,860px)] sm:rounded-[24px] sm:border-[3px] sm:border-[#3A474E] sm:shadow-[0_24px_80px_rgba(0,0,0,0.88)] bg-[#0C1216] overflow-hidden flex flex-col"
      >
        {activeBattle ? (
          <BattleScreen
            key={activeBattle.id}
            stage={battleStage}
            save={save}
            copy={copy}
            bonusGold={activeBattle.bonusGold}
            enableTutorial={activeBattle.enableTutorial}
            onTutorialDone={() =>
              actions.updateSave((s) => ({ ...s, tutorialCompleted: true, tutorialSkipped: true }))
            }
            onBattleFinished={actions.settleBattle}
            onDoubleRewardAd={(bonus, onComplete, onSettled) => {
              if (doubleRewardRemainingToday() <= 0) {
                flashToast(copy.monetization.doubleRewardDailyCap);
                onSettled();
                return;
              }
              runSimulatedAd(() => {
                recordDoubleRewardClaim();
                actions.updateSave((s) => ({
                  ...s,
                  coins: s.coins + bonus.coins,
                  crystals: s.crystals + bonus.crystals,
                }));
                onComplete();
                onSettled();
              }, onSettled);
            }}
            onRetryWithAdGold={(onSettled) => {
              const stageId = activeBattle?.stageId ?? activeStage.id;
              runSimulatedAd(() => {
                setBonusStartGold(0);
                startBattleSession(stageId, 60, false);
                onSettled();
              }, onSettled);
            }}
            onExit={handleExitBattle}
          />
        ) : (
          <>
            {/* Forged Cast-Iron Top Resource Bar with Bolted Brass Trim */}
            <header className="relative z-30 px-2.5 safe-pt pb-2 iron-bar-rail border-b-[3px] border-[#9C7532] flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0 tabular-nums">
                <div className="game-gauge px-2.5 py-1 flex items-center gap-1.5 text-xs font-extrabold text-[#FFE588]">
                  <CoinIcon className="w-4 h-4" />
                  <span className="comic-text-stroke">{save.coins}</span>
                </div>
                <div className="game-gauge px-2.5 py-1 flex items-center gap-1.5 text-xs font-extrabold text-[#67E8F9]">
                  <CrystalIcon className="w-4 h-4" />
                  <span className="comic-text-stroke">{save.crystals}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.play('click');
                    hapticsEngine.trigger('light');
                    setShowSettings(true);
                  }}
                  aria-label="Settings"
                  className="relative w-9 h-9 flex items-center justify-center cursor-pointer iron-plate-shadow-sm transition-transform duration-100 hover:brightness-115 active:translate-y-0.5"
                >
                  {uiSkins.badgeSquare ? (
                    <img
                      src={uiSkins.badgeSquare}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                    />
                  ) : (
                    <div className="absolute inset-0.5 comic-btn-steel" />
                  )}
                  <LobbyEmblemIcon kind="settings" className="relative z-10 w-[18px] h-[18px]" />
                </button>
              </div>
            </header>

            <main className="relative flex-1 min-h-0 overflow-hidden">
              {tab === 'battle' && (
                <LobbyView
                  save={save}
                  copy={copy}
                  onOpenStageMap={() => setShowStageMap(true)}
                  onOpenPreMatch={() => setShowPreMatch(true)}
                  onOpenRetention={(rt) => setRetentionTab(rt)}
                />
              )}
              {tab === 'squad' && (
                <SquadCodexView
                  save={save}
                  copy={copy}
                  onUpgradeUnit={actions.upgradeUnit}
                  onPromoteUnit={actions.promoteUnit}
                  onUpgradeKeep={actions.upgradeKeep}
                  onClaimCodex={actions.claimCodex}
                  onGoArmory={() => setTab('armory')}
                />
              )}
              {tab === 'armory' && (
                <ArmoryGachaView
                  save={save}
                  copy={copy}
                  onPull={actions.pullArmory}
                  onGoShop={() => setTab('shop')}
                  onWatchAdForCrystals={watchAdForCrystals}
                  onOverlayChange={setArmoryOverlayOpen}
                />
              )}
              {tab === 'shop' && (
                <ShopView
                  save={save}
                  copy={copy}
                  onSimulateBuy={actions.simulatePurchase}
                  onBuyBlackMarket={actions.buyBlackMarket}
                  onExchangeCoins={actions.exchangeCoins}
                  onClaimMonthlyDaily={actions.claimMonthlyDaily}
                  onClaimLevelFund={actions.claimLevelFund}
                  onWatchAdForCrystals={watchAdForCrystals}
                />
              )}
            </main>

            {/* Real Hand-Painted 3D Cast-Iron & Molten-Brass 4-Tab Command Dock */}
            <nav className="absolute bottom-0 inset-x-0 z-30 iron-bar-rail border-t-[3px] border-[#B5883B] px-1.5 pt-1.5 safe-pb grid grid-cols-4 gap-1">
              {(
                [
                  { id: 'battle', label: copy.nav.battle, dot: false },
                  { id: 'squad', label: copy.nav.squad, dot: dots.codex > 0 || dots.promotable > 0 },
                  { id: 'armory', label: copy.nav.armory, dot: false },
                  { id: 'shop', label: copy.nav.shop, dot: dots.shop },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                const isGuidedTarget = showMetaGuide && guidedNavTab === item.id && !active;
                const plateSrc = active ? uiSkins.navActive : uiSkins.navIdle;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-guide-target={`nav-${item.id}`}
                    onClick={() => {
                      audioEngine.play('click');
                      hapticsEngine.trigger('selection');
                      setTab(item.id);
                    }}
                    className={`relative h-[58px] flex flex-col items-center justify-center gap-0.5 cursor-pointer iron-plate-shadow-sm transition-transform duration-100 hover:brightness-110 active:translate-y-0.5 ${
                      active ? '-translate-y-1' : ''
                    } ${isGuidedTarget ? 'ring-2 ring-amber-300 rounded-md brightness-115' : ''}`}
                  >
                    {plateSrc ? (
                      <img
                        src={plateSrc}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
                      />
                    ) : (
                      <div className={`absolute inset-0.5 ${active ? 'comic-btn-hazard' : 'comic-btn-steel'}`} />
                    )}

                    <div className="relative z-10 flex flex-col items-center justify-center gap-0.5">
                      <NavMetalIcon kind={item.id} active={active} />
                      <span
                        className={`text-[10px] font-black tracking-wide leading-none whitespace-nowrap ${
                          active
                            ? 'text-[#1D0D03] drop-shadow-[0_1px_0_rgba(255,238,175,0.85)]'
                            : 'text-[#ECE2CE] comic-text-stroke'
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    {item.dot && (
                      <span className="absolute top-0.5 right-1 z-20 w-2.5 h-2.5 rounded-full bg-rose-600 border border-[#070A0C] shadow-[0_0_6px_#F43F5E]" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Forced-Focus Lobby & Meta Onboarding Spotlight Overlay (z-40 locks Header + Main + Nav outside target) */}
            {showMetaGuide && guideStep && (
              <MetaGuideBanner
                step={guideStep}
                activeTab={tab}
                copy={copy}
                containerRef={shellRef}
                onAction={handleMetaGuideAction}
                onSkip={() => actions.updateSave((s) => ({ ...s, metaGuideSkipped: true }))}
              />
            )}
          </>
        )}

        {showStageMap && (
          <StageMapModal
            save={save}
            copy={copy}
            onSelectStage={(id) => actions.updateSave((s) => ({ ...s, selectedStage: id }))}
            onClose={() => setShowStageMap(false)}
          />
        )}

        {showPreMatch && (
          <PreMatchModal
            stage={activeStage}
            save={save}
            copy={copy}
            crateLoaded={bonusStartGold > 0}
            onToggleUnit={actions.toggleDeck}
            onRequestCrateAd={() => runSimulatedAd(() => setBonusStartGold(60))}
            onLaunch={() => {
              setShowPreMatch(false);
              startBattleSession(activeStage.id, bonusStartGold, shouldRunTutorial);
            }}
            onClose={() => setShowPreMatch(false)}
          />
        )}

        {retentionTab && (
          <RetentionModal
            initialTab={retentionTab}
            save={save}
            copy={copy}
            onClaimStarterGift={actions.claimStarterGift}
            onClaimCheckIn={actions.claimCheckIn}
            onClaimTask={actions.claimTask}
            onClaimAllTasks={actions.claimAllTasks}
            onOpenChest={actions.openChest}
            onOpenChestAd={actions.openChestAd}
            onSpinWheel={actions.spinWheel}
            onClaimAchievement={actions.claimAchievement}
            onClaimAllAchievements={actions.claimAllAchievements}
            onClaimRank={actions.claimRank}
            onClaimLevel={actions.claimLevel}
            onClose={() => setRetentionTab(null)}
          />
        )}

        {showSettings && (
          <SettingsModal
            save={save}
            copy={copy}
            onUpdateLocale={(locale) => actions.updateSave((s) => ({ ...s, locale }))}
            onUpdateSettings={(patch) =>
              actions.updateSave((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
            }
            onReplayTutorial={() => {
              actions.updateSave((s) => ({ ...s, selectedStage: 1 }));
              startBattleSession(1, 0, true);
            }}
            onBuyRemoveAds={() => actions.simulatePurchase('prod_no_ads')}
            onClose={() => setShowSettings(false)}
          />
        )}

        <RewardPopupModal
          popup={rewardPopup}
          copy={copy}
          onClose={() => setRewardPopup(null)}
        />

        {pendingAd && <SimulatedAdOverlay copy={copy} onComplete={pendingAd} />}

        {toast && (
          <div className="absolute safe-toast-top inset-x-4 z-50 comic-panel-brass px-3.5 py-2.5 text-center text-xs font-bold text-amber-200 animate-pod-slam pointer-events-none">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
