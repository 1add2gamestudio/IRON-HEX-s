import { LocateFixed, Map as MapIcon, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BattleEngine } from '../core/battleEngine';
import { formatStageCode } from '../data/stages';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import { BattleCanvasController } from '../render/battleCanvas';
import { spriteAtlas, type UiSkinUrls } from '../render/spriteAtlas';
import type { BattleSnapshot, EliteRevealEvent, SaveData, StageDef } from '../types/game';
import { BattleBottomHud } from './BattleBottomHud';
import { BattleEliteCutIn } from './BattleEliteCutIn';
import { BattleResultModal, type BattleSettlement } from './BattleResultModal';
import { LobbyEmblemIcon } from './ComicIcons';
import { getActiveMetaGuideStep } from './MetaGuideBanner';

interface BattleScreenProps {
  stage: StageDef;
  save: SaveData;
  copy: GameCopy;
  bonusGold: number;
  enableTutorial: boolean;
  onTutorialDone: () => void;
  onBattleFinished: (snap: BattleSnapshot) => BattleSettlement;
  onDoubleRewardAd: (bonus: { coins: number; crystals: number }, onComplete: () => void, onSettled: () => void) => void;
  onRetryWithAdGold: (onSettled: () => void) => void;
  onExit: (action: 'lobby' | 'next' | 'retry') => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export function BattleScreen({
  stage,
  save,
  copy,
  bonusGold,
  enableTutorial,
  onTutorialDone,
  onBattleFinished,
  onDoubleRewardAd,
  onRetryWithAdGold,
  onExit,
}: BattleScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BattleEngine | null>(null);
  const controllerRef = useRef<BattleCanvasController | null>(null);
  const settledRef = useRef(false);
  const onBattleFinishedRef = useRef(onBattleFinished);
  const onTutorialDoneRef = useRef(onTutorialDone);
  onBattleFinishedRef.current = onBattleFinished;
  onTutorialDoneRef.current = onTutorialDone;

  const [paused, setPaused] = useState(false);
  const [overviewMode, setOverviewMode] = useState(false);
  const [uiSkins, setUiSkins] = useState<UiSkinUrls>(() => spriteAtlas.getUiSkins());
  const [snap, setSnap] = useState<BattleSnapshot | null>(null);
  const [result, setResult] = useState<BattleSettlement | null>(null);
  const [doubled, setDoubled] = useState(false);
  const [tutorialNudged, setTutorialNudged] = useState(false);
  const [activeCutIn, setActiveCutIn] = useState<EliteRevealEvent | null>(null);
  const nudgeTimerRef = useRef<number | null>(null);
  const cutInTimerRef = useRef<number | null>(null);
  const lastCutInSeqRef = useRef(0);

  const stageCode = formatStageCode(stage);

  useEffect(() => spriteAtlas.subscribeUiSkins(() => setUiSkins(spriteAtlas.getUiSkins())), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    settledRef.current = false;
    lastCutInSeqRef.current = 0;
    setActiveCutIn(null);
    setOverviewMode(false);

    const engine = new BattleEngine({
      stage,
      save,
      bonusStartingGold: bonusGold,
      enableTutorial,
      events: {
        onSfx: (k) => audioEngine.play(k),
        onHaptic: (h) => hapticsEngine.trigger(h),
        onTutorialComplete: () => onTutorialDoneRef.current(),
      },
    });
    engineRef.current = engine;
    setSnap(engine.getSnapshot());

    const controller = new BattleCanvasController(
      canvas,
      engine,
      () => {
        const nextSnap = engine.getSnapshot();
        setSnap(nextSnap);
        if (nextSnap.outcome !== 'ongoing' && !settledRef.current) {
          settledRef.current = true;
          if (cutInTimerRef.current !== null) {
            window.clearTimeout(cutInTimerRef.current);
            cutInTimerRef.current = null;
          }
          setActiveCutIn(null);
          controller.setPaused(true);
          setPaused(true);
          const settled = onBattleFinishedRef.current(nextSnap);
          setResult(settled);
        }
      },
      (isOv) => setOverviewMode(isOv),
      copy.battle.tutorialTapHere,
      () => {
        setTutorialNudged(true);
        if (nudgeTimerRef.current !== null) window.clearTimeout(nudgeTimerRef.current);
        nudgeTimerRef.current = window.setTimeout(() => setTutorialNudged(false), 450);
      },
      save.settings.groundStyle ?? 'v4'
    );
    controllerRef.current = controller;
    controller.start();

    return () => {
      if (nudgeTimerRef.current !== null) window.clearTimeout(nudgeTimerRef.current);
      if (cutInTimerRef.current !== null) window.clearTimeout(cutInTimerRef.current);
      audioEngine.setPausedDuck(false);
      audioEngine.setScene('lobby');
      controller.destroy();
    };
  }, [stage.id, bonusGold, enableTutorial]);

  useEffect(() => {
    const rev = snap?.eliteReveal;
    if (!rev || rev.seq === lastCutInSeqRef.current) return;
    lastCutInSeqRef.current = rev.seq;
    setActiveCutIn(rev);
    if (cutInTimerRef.current !== null) window.clearTimeout(cutInTimerRef.current);
    const durationMs = rev.rarity === 'legendary' ? 1980 : 1680;
    cutInTimerRef.current = window.setTimeout(() => {
      cutInTimerRef.current = null;
      setActiveCutIn(null);
    }, durationMs);
  }, [snap?.eliteReveal?.seq]);

  useEffect(() => {
    controllerRef.current?.setTapHereLabel(copy.battle.tutorialTapHere);
  }, [copy.battle.tutorialTapHere]);

  useEffect(() => {
    controllerRef.current?.setGroundStyle(save.settings.groundStyle ?? 'v4');
  }, [save.settings.groundStyle]);

  useEffect(() => {
    controllerRef.current?.setPaused(paused);
    audioEngine.setPausedDuck(paused && snap?.outcome === 'ongoing');
  }, [paused, snap?.outcome]);

  useEffect(() => {
    if (!snap || snap.outcome !== 'ongoing') {
      audioEngine.setScene('lobby');
      audioEngine.setPausedDuck(false);
    } else if (snap.isOverclock) {
      audioEngine.setScene('overclock');
    } else {
      audioEngine.setScene('battle');
    }
  }, [snap?.isOverclock, snap?.outcome]);

  useEffect(() => {
    return () => {
      audioEngine.setPausedDuck(false);
      audioEngine.setScene('lobby');
    };
  }, []);

  const playerPct = snap
    ? Math.round((snap.playerTileCount / Math.max(1, snap.playerTileCount + snap.enemyTileCount)) * 100)
    : 50;
  const enemyPct = 100 - playerPct;
  const isTutorialLocked = Boolean(
    snap?.tutorial.active && snap.tutorial.targetTileKey && snap.outcome === 'ongoing'
  );
  const canAutoPauseRef = useRef(false);
  canAutoPauseRef.current = snap?.outcome === 'ongoing' && !isTutorialLocked;

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden && canAutoPauseRef.current) {
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0D2129]">
      {/* Isolated 60fps Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full cursor-pointer" />

      {/* Perfectly Symmetric 3-Column Forged Cast-Iron Top Battle Rail (Dead-Center Brass War Clock) */}
      {snap && (
        <div className="battle-hud-fast pointer-events-none absolute top-0 inset-x-0 z-10 space-y-1">
          <div
            className={`relative iron-bar-rail border-b-[3px] border-[#B5883B] px-2 safe-pt-battle pb-1.5 grid grid-cols-[44px_1fr_44px] items-center gap-1.5 transition-opacity duration-200 ${
              isTutorialLocked ? 'pointer-events-none opacity-60' : 'pointer-events-auto'
            }`}
          >
            {/* Left 44px Control: Overview / Focus Camera Toggle (Balances Right Pause Button) */}
            <button
              type="button"
              disabled={isTutorialLocked}
              onClick={() => {
                if (isTutorialLocked) return;
                audioEngine.play('click');
                hapticsEngine.trigger('selection');
                const next = controllerRef.current?.toggleOverviewMode() ?? false;
                setOverviewMode(next);
              }}
              aria-label={overviewMode ? copy.battle.focusBtn : copy.battle.overviewBtn}
              className="relative w-11 h-11 flex flex-col items-center justify-center shrink-0 cursor-pointer iron-plate-shadow-sm transition-transform duration-100 hover:brightness-115 active:translate-y-0.5 disabled:cursor-default"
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
              <div className="relative z-10 flex flex-col items-center justify-center leading-none">
                {overviewMode ? (
                  <LocateFixed className="w-4 h-4 text-[#FFE59B]" />
                ) : (
                  <MapIcon className="w-4 h-4 text-[#FFE59B]" />
                )}
                <span className="text-[8.5px] font-black text-[#F6ECD6] comic-text-stroke mt-0.5 whitespace-nowrap">
                  {overviewMode ? copy.battle.focusBtn : copy.battle.overviewBtn}
                </span>
              </div>
            </button>

            {/* Center Symmetric Territory Gauge Flanking Dead-Center Brass War Clock */}
            <div className="min-w-0 space-y-1">
              <div className="relative grid grid-cols-[1fr_62px_1fr] items-center gap-1">
                {/* Left: Player Green Territory Bar with Clear Label */}
                <div className="relative h-[18px] game-gauge p-[2px] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-b from-[#86EFAC] via-[#459850] to-[#1E4F26] transition-[width] duration-150"
                    style={{ width: `${playerPct}%` }}
                  />
                  <div className="absolute inset-0 px-1.5 flex items-center justify-between text-[9px] font-extrabold leading-none tabular-nums pointer-events-none">
                    <span className="text-[#ECFDF5] comic-text-stroke truncate">
                      {copy.battle.territoryYou}
                    </span>
                    <span className="font-mono text-[#DCFCE7] comic-text-stroke shrink-0">
                      {playerPct}%
                    </span>
                  </div>
                </div>

                {/* Dead-Center Protruding Burnished-Brass War Clock Dial (top strictly clears Dynamic Island) */}
                <div
                  className={`relative z-10 w-[60px] h-[60px] mt-0 mx-auto rounded-full flex flex-col items-center justify-center shrink-0 iron-clock-dial ${
                    snap.isOverclock ? 'brightness-125' : ''
                  }`}
                >
                  <span
                    className={`font-display font-black text-[17px] leading-none tabular-nums ${
                      snap.isOverclock ? 'text-[#1D0F04]' : 'text-[#FFF4C2] comic-text-stroke'
                    }`}
                  >
                    {formatClock(snap.timeRemaining)}
                  </span>
                  <span
                    className={`text-[9.5px] font-mono font-extrabold mt-0.5 leading-none tabular-nums ${
                      snap.isOverclock ? 'text-[#3B1904]' : 'text-[#F5D68E]'
                    }`}
                  >
                    {stageCode}
                  </span>
                </div>

                {/* Right: Enemy Red Territory Bar with Clear Label (Mirrored) */}
                <div className="relative h-[18px] game-gauge p-[2px] overflow-hidden flex justify-end">
                  <div
                    className="h-full bg-gradient-to-b from-[#FDBA74] via-[#D94E2A] to-[#741E0C] transition-[width] duration-150"
                    style={{ width: `${enemyPct}%` }}
                  />
                  <div className="absolute inset-0 px-1.5 flex items-center justify-between text-[9px] font-extrabold leading-none tabular-nums pointer-events-none">
                    <span className="font-mono text-[#FFEDD5] comic-text-stroke shrink-0">
                      {enemyPct}%
                    </span>
                    <span className="text-[#FFF7ED] comic-text-stroke truncate">
                      {copy.battle.territoryEnemy}
                    </span>
                  </div>
                </div>
              </div>

              {/* Lower Telemetry Row: Core HP left/right + Stage Zone Label dead-center */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center text-[9.5px] font-mono font-bold tabular-nums px-0.5 gap-1">
                <span className="text-[#86EFAC] comic-text-stroke truncate">
                  {copy.battle.keepHp} {snap.playerKeepHp}
                </span>
                <span className="text-[#FFE59B] comic-text-stroke font-sans font-extrabold text-[9.5px] tracking-wide whitespace-nowrap">
                  {copy.zones[stage.zoneIndex]}
                </span>
                <span className="text-[#FDBA74] comic-text-stroke text-right truncate">
                  {copy.battle.keepHp} {snap.enemyKeepHp}
                </span>
              </div>
            </div>

            {/* Right 44px Control: Pause Button */}
            <button
              type="button"
              disabled={snap.outcome !== 'ongoing' || isTutorialLocked}
              onClick={() => {
                if (snap.outcome !== 'ongoing' || isTutorialLocked) return;
                audioEngine.play('click');
                hapticsEngine.trigger('light');
                setPaused(true);
              }}
              aria-label="Pause"
              className="relative w-11 h-11 flex items-center justify-center shrink-0 cursor-pointer iron-plate-shadow-sm transition-transform duration-100 hover:brightness-115 active:translate-y-0.5 disabled:opacity-60 disabled:cursor-default"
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
              <LobbyEmblemIcon kind="pause" className="relative z-10 w-5 h-5" />
            </button>
          </div>

          {snap.lastBanner === 'overclock' && (
            <div className="mx-auto w-fit max-w-[92%] px-4 py-1.5 iron-chamfer-sm comic-btn-hazard font-display font-extrabold text-xs tracking-wider text-center">
              {copy.battle.overclock}
            </div>
          )}

          {snap.lastBanner === 'garrison_player' && (
            <div className="mx-auto w-fit px-3.5 py-1 iron-chamfer-sm bg-emerald-600/95 border-2 border-[#090D0F] text-[#ECFDF5] font-display font-extrabold text-xs tracking-wider shadow-lg">
              {copy.battle.garrisonPlayer}
            </div>
          )}

          {snap.lastBanner === 'garrison_enemy' && (
            <div className="mx-auto w-fit px-3.5 py-1 iron-chamfer-sm bg-rose-700/95 border-2 border-[#090D0F] text-[#FFF1F2] font-display font-extrabold text-xs tracking-wider shadow-lg">
              {copy.battle.garrisonEnemy}
            </div>
          )}

          {snap.lastBanner === 'breach_streak' && (
            <div className="mx-auto w-fit px-3.5 py-1 iron-chamfer-sm bg-amber-600/95 border-2 border-[#090D0F] text-[#FEF9C3] font-display font-extrabold text-xs tracking-wider shadow-lg">
              {copy.battle.breachStreak}
            </div>
          )}

          {!snap.tutorial.active &&
            snap.timeRemaining > stage.matchSeconds - 7 &&
            snap.outcome === 'ongoing' && (
              <div className="mx-auto w-fit max-w-[340px] bg-[#0B1318]/80 border border-[#B5883B]/50 rounded px-2.5 py-1 text-[10.5px] font-semibold text-amber-200/95 text-center">
                {stage.id === 2 ? copy.battle.stage2Hint : copy.battle.dragHint}
              </div>
            )}

          {/* Stage 1 Prominent Forced-Focus Tutorial Order Card */}
          {snap.tutorial.active && snap.outcome === 'ongoing' && (
            <div
              className={`pointer-events-auto relative z-30 mx-2.5 mt-2 bg-[#141D22]/96 border-2 border-[#FACC15] iron-chamfer-sm px-3.5 py-2.5 shadow-[0_0_28px_rgba(250,204,21,0.42)] transition-transform duration-150 ${
                tutorialNudged ? 'scale-[1.03] brightness-125' : 'scale-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-[#FACC15] text-[#140E04] font-display font-black text-[11px] tracking-wider uppercase leading-none">
                    {snap.tutorial.stepIndex < 3
                      ? `${copy.battle.tutorialStepTag} ${snap.tutorial.stepIndex + 1}/3`
                      : copy.battle.tutorialReadyTag}
                  </span>
                  {snap.tutorial.stepIndex < 3 && (
                    <div className="flex items-center gap-1" aria-hidden="true">
                      {[0, 1, 2].map((idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 w-5 transition-colors ${
                            idx <= snap.tutorial.stepIndex ? 'bg-[#FACC15]' : 'bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.play('click');
                    engineRef.current?.skipTutorial();
                    onTutorialDone();
                    setSnap(engineRef.current?.getSnapshot() ?? null);
                  }}
                  className="comic-btn-steel iron-chamfer-sm px-2.5 py-1 text-[11px] font-bold shrink-0 cursor-pointer"
                >
                  {copy.battle.skipGuide}
                </button>
              </div>
              <p className="text-[13.5px] font-extrabold text-[#FFF9DB] leading-snug">
                {copy.battle.tutorialSteps[Math.min(snap.tutorial.stepIndex, 3)]}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Bottom Battle HUD: Gently dimmed & locked during mandatory tutorial steps while keeping Gold readable */}
      {snap && (
        <div
          className={`transition-opacity duration-200 ${
            isTutorialLocked ? 'opacity-55 pointer-events-none' : ''
          }`}
        >
          <BattleBottomHud snap={snap} save={save} copy={copy} />
        </div>
      )}

      {/* Pause Modal */}
      {paused && snap?.outcome === 'ongoing' && (
        <div className="absolute inset-0 z-30 bg-black/75 flex items-center justify-center p-5 safe-pt safe-pb">
          <div className="comic-panel-brass rounded-2xl w-full max-w-[300px] p-5 space-y-4 text-center">
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono font-bold text-amber-200/90 tracking-wide">
                {stageCode} · {copy.zones[stage.zoneIndex]}
              </div>
              <h2 className="font-display text-2xl font-extrabold tracking-wider text-amber-300">
                {copy.battle.pauseTitle}
              </h2>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  setPaused(false);
                }}
                className="comic-btn-hazard w-full px-4 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                {copy.battle.resume}
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  onExit('retry');
                }}
                className="comic-btn-steel w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {copy.battle.restart}
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  onExit('lobby');
                }}
                className="w-full py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
              >
                {copy.battle.retreat}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-blocking Purple (LUCKY!) / Gold (SUPER LUCKY!) Unlock Portrait Cut-In */}
      {activeCutIn && snap?.outcome === 'ongoing' && (
        <BattleEliteCutIn reveal={activeCutIn} copy={copy} />
      )}

      {/* Victory / Defeat Result Modal with Tiered CG Showcase */}
      {result && snap && snap.outcome !== 'ongoing' && (
        <BattleResultModal
          stage={stage}
          snap={snap}
          result={result}
          copy={copy}
          currentCrystals={save.crystals}
          doubled={doubled}
          lockToLobbyGuide={stage.id === 1 && getActiveMetaGuideStep(save) !== null}
          onDoubleReward={(onSettled) => {
            onDoubleRewardAd(
              { coins: result.coinsEarned, crystals: result.crystalsEarned },
              () => setDoubled(true),
              onSettled
            );
          }}
          onRetryWithAdGold={onRetryWithAdGold}
          onExit={onExit}
        />
      )}
    </div>
  );
}
