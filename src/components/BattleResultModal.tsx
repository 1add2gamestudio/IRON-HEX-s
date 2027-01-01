import { useState } from 'react';
import { ArrowDown, ShieldAlert, Trophy } from 'lucide-react';
import { FEATURES } from '../config/features';
import { resolveBattleCgTier } from '../core/battleCg';
import { CG_IMAGES } from '../data/cgGallery';
import { GACHA_CONFIG } from '../data/shop';
import { formatStageCode } from '../data/stages';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { BattleCgTier, BattleSnapshot, StageDef } from '../types/game';
import { doubleRewardRemainingToday } from '../services/adService';
import { CoinIcon, CrystalIcon } from './ComicIcons';

export interface BattleSettlement {
  won: boolean;
  coinsEarned: number;
  crystalsEarned: number;
  xpEarned: number;
  trophiesDelta: number;
  unlockedNewCg: BattleCgTier | null;
}

interface BattleResultModalProps {
  stage: StageDef;
  snap: BattleSnapshot;
  result: BattleSettlement;
  copy: GameCopy;
  currentCrystals?: number;
  doubled: boolean;
  lockToLobbyGuide?: boolean;
  onDoubleReward: (onSettled: () => void) => void;
  onRetryWithAdGold: (onSettled: () => void) => void;
  onExit: (action: 'lobby' | 'next' | 'retry') => void;
}

export function BattleResultModal({
  stage,
  snap,
  result,
  copy,
  currentCrystals,
  doubled,
  lockToLobbyGuide = false,
  onDoubleReward,
  onRetryWithAdGold,
  onExit,
}: BattleResultModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [adPending, setAdPending] = useState(false);

  const cg = resolveBattleCgTier(snap);
  const cgImageUrl = CG_IMAGES[cg.tier];
  const isCheckmate =
    snap.outcome === 'victory_checkmate' || snap.outcome === 'defeat_checkmate';
  const hasNextStage = cg.isVictory && stage.id < 20;

  const headline =
    snap.outcome === 'victory_checkmate'
      ? copy.battle.victoryCheckmate
      : snap.outcome === 'victory_territory'
        ? copy.battle.victoryTerritory
        : snap.outcome === 'defeat_checkmate'
          ? copy.battle.defeatCheckmate
          : copy.battle.defeatTerritory;

  const damageVerdict = cg.isVictory
    ? cg.isCheckmate && cg.isUnscathed
      ? copy.battle.cgVerdictFlawlessCheckmate
      : cg.isCheckmate
        ? `${copy.battle.cgVerdictCheckmate} (-${cg.lossPct}%)`
        : `${copy.battle.cgVerdictPlayerTerritory} ${cg.playerTerritoryPct}%`
    : cg.isCheckmate && cg.isUnscathed
      ? copy.battle.cgVerdictEnemyFlawlessCheckmate
      : cg.isCheckmate
        ? `${copy.battle.cgVerdictEnemyCheckmate} (-${cg.lossPct}%)`
        : `${copy.battle.cgVerdictEnemyTerritory} ${cg.enemyTerritoryPct}%`;

  const defeatTip = cg.isVictory
    ? null
    : snap.minesBuilt < 2
      ? copy.battle.defeatTips.mines
      : snap.tilesFlipped < 6
        ? copy.battle.defeatTips.frontline
        : snap.outcome === 'defeat_checkmate'
          ? copy.battle.defeatTips.core
          : copy.battle.defeatTips.upgrade;

  const triggerExit = (action: 'lobby' | 'next' | 'retry') => {
    if (adPending) return;
    audioEngine.play('click');
    hapticsEngine.trigger('light');
    onExit(action);
  };

  return (
    <div className="absolute inset-0 z-40 bg-black/84 backdrop-blur-[2px] flex items-center justify-center p-3.5 safe-pt safe-pb">
      <div className="comic-panel-brass w-full max-w-[366px] max-h-[calc(100%-16px)] overflow-y-auto p-4 space-y-3 text-center animate-pod-slam">
        {/* Outcome Title Plaque */}
        <div className="space-y-0.5">
          <div className="text-[10.5px] font-mono font-bold text-amber-200/90 tracking-wide">
            {copy.lobby.stagePrefix} {formatStageCode(stage)} · {copy.battle.cgLabels[cg.tier]}
          </div>
          <h2
            className={`font-display text-[26px] font-black tracking-wide leading-tight comic-text-stroke ${
              cg.isVictory ? 'text-[#FAD02C]' : 'text-rose-400'
            }`}
          >
            {headline}
          </h2>
          <p className="text-[11px] text-slate-300 leading-snug">
            {isCheckmate ? copy.battle.checkmateNote : copy.battle.territoryNote}
          </p>
        </div>

        {/* Framed 16:9 Victory / Defeat CG Showcase */}
        <div className="game-gauge p-[4px]">
          <div className="relative w-full aspect-video overflow-hidden rounded-[2px] bg-[#0A1015]">
            {!imgFailed ? (
              <img
                src={cgImageUrl}
                alt={copy.battle.cgLabels[cg.tier]}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover select-none"
              />
            ) : (
              <div
                className={`w-full h-full flex flex-col items-center justify-center gap-1.5 ${
                  cg.isVictory
                    ? 'bg-gradient-to-br from-amber-950 via-[#15221b] to-[#0a1014]'
                    : 'bg-gradient-to-br from-rose-950 via-[#1c1418] to-[#090d11]'
                }`}
              >
                {cg.isVictory ? (
                  <Trophy className="w-8 h-8 text-amber-300" />
                ) : (
                  <ShieldAlert className="w-8 h-8 text-rose-400" />
                )}
                <span className="text-xs font-bold text-slate-200">
                  {copy.battle.cgLabels[cg.tier]}
                </span>
              </div>
            )}

            {/* Measured bottom contrast scrim for damage verdict */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-2.5 pt-5 pb-1.5 flex items-center justify-between gap-2 text-[10.5px] font-bold tabular-nums">
              <span className={cg.isVictory ? 'text-emerald-300 comic-text-stroke' : 'text-rose-300 comic-text-stroke'}>
                {damageVerdict}
              </span>
              <span className="font-mono text-[10px] text-amber-200/90 comic-text-stroke">
                {cg.isVictory
                  ? `${copy.battle.you}${copy.battle.keepHp} ${snap.playerKeepHp}/${snap.playerKeepMaxHp}`
                  : `${copy.battle.enemy}${copy.battle.keepHp} ${snap.enemyKeepHp}/${snap.enemyKeepMaxHp}`}
              </span>
            </div>
          </div>
        </div>

        {defeatTip && (
          <div className="bg-[#1C1418]/95 border border-rose-400/50 rounded-lg px-3 py-2 text-[11px] font-semibold text-amber-200 leading-snug text-left">
            {defeatTip}
          </div>
        )}

        {result.unlockedNewCg && (
          <div className="text-[11px] font-extrabold text-[#FFE59B] comic-text-stroke tracking-wide">
            ★ {copy.retention.cgNewBadge}
          </div>
        )}

        {/* Recessed Tactical Stats & Rewards Tray */}
        <div className="game-gauge px-3 py-2.5 space-y-2 text-xs tabular-nums">
          <div className="flex items-center justify-between text-[11px] text-slate-300">
            <span>
              {copy.battle.you}: <strong className="text-emerald-300">{snap.playerTileCount}</strong>
            </span>
            <span className="text-slate-500">·</span>
            <span>
              {copy.battle.enemy}: <strong className="text-orange-300">{snap.enemyTileCount}</strong>
            </span>
            <span className="text-slate-500">·</span>
            <span className={result.trophiesDelta >= 0 ? 'text-amber-300 font-bold' : 'text-rose-300 font-bold'}>
              {result.trophiesDelta >= 0 ? `+${result.trophiesDelta}` : result.trophiesDelta} 🏆
            </span>
          </div>

          <div className="flex items-center justify-center gap-4 pt-1.5 border-t border-white/10">
            <span className="flex items-center gap-1 font-extrabold text-amber-300 text-sm">
              <CoinIcon className="w-4 h-4" />+{doubled ? result.coinsEarned * 2 : result.coinsEarned}
            </span>
            {result.crystalsEarned > 0 && (
              <span className="flex items-center gap-1 font-extrabold text-cyan-300 text-sm">
                <CrystalIcon className="w-4 h-4" />+{doubled ? result.crystalsEarned * 2 : result.crystalsEarned}
              </span>
            )}
            <span className="font-mono font-bold text-emerald-300 text-xs">
              +{result.xpEarned} XP
            </span>
          </div>

          {currentCrystals !== undefined && (
            <div className="pt-1.5 border-t border-white/10 text-[11px] font-bold">
              {currentCrystals >= GACHA_CONFIG.singleCostCrystals ? (
                <span className="text-[#FAD02C]">★ {copy.battle.nextPullReady}</span>
              ) : (
                <span className="text-cyan-200/90">
                  {copy.battle.nextPullAwayPrefix}{' '}
                  <strong className="font-mono text-amber-300">
                    {GACHA_CONFIG.singleCostCrystals - currentCrystals}
                  </strong>{' '}
                  {copy.battle.nextPullAwaySuffix}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Optional Voluntary 2x Rewards Ad Button (once per battle) */}
        {FEATURES.ENABLE_ADS &&
          !lockToLobbyGuide &&
          !doubled &&
          (result.coinsEarned > 0 || result.crystalsEarned > 0) &&
          doubleRewardRemainingToday() <= 0 && (
            <div className="comic-btn-locked w-full py-2.5 text-xs font-extrabold text-slate-300 text-center">
              {copy.monetization.doubleRewardDailyCap}
            </div>
          )}
        {FEATURES.ENABLE_ADS &&
          !lockToLobbyGuide &&
          !doubled &&
          (result.coinsEarned > 0 || result.crystalsEarned > 0) &&
          doubleRewardRemainingToday() > 0 && (
          <button
            type="button"
            disabled={adPending}
            onClick={() => {
              audioEngine.play('click');
              setAdPending(true);
              onDoubleReward(() => setAdPending(false));
            }}
            className="comic-btn-steel w-full py-2.5 text-xs font-extrabold text-amber-200 cursor-pointer"
          >
            {copy.battle.doubleRewardAd} (+{result.coinsEarned}
            {result.crystalsEarned > 0 ? ` / +${result.crystalsEarned} ◆` : ''})
          </button>
        )}

        {/* Defeat: watch ad to retry same stage with +60 starting gold */}
        {FEATURES.ENABLE_ADS && !lockToLobbyGuide && !cg.isVictory && (
          <button
            type="button"
            disabled={adPending}
            onClick={() => {
              audioEngine.play('click');
              setAdPending(true);
              onRetryWithAdGold(() => setAdPending(false));
            }}
            className="comic-btn-steel w-full py-2.5 text-xs font-extrabold text-amber-200 cursor-pointer disabled:opacity-60"
          >
            {copy.battle.retryWithAdGold}
          </button>
        )}

        {/* Action Controls: Forced Lobby Guide Handoff after Stage 1 OR Normal Post-Battle Choices */}
        {lockToLobbyGuide ? (
          <div className="space-y-2.5 pt-1">
            <div className="bg-[#1B252B]/95 border border-[#FACC15]/80 iron-chamfer-sm px-3 py-2 text-[12px] font-extrabold text-[#FFF9DB] leading-snug">
              {copy.battle.guideReturnLobbyHint}
            </div>
            <div className="relative pt-6">
              <div className="pointer-events-none absolute -top-0.5 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center animate-bounce">
                <span className="px-2.5 py-0.5 bg-[#FACC15] border-2 border-[#090D0F] text-[#140E04] font-display font-black text-[10.5px] tracking-wider uppercase whitespace-nowrap shadow-[0_3px_10px_rgba(250,204,21,0.7)]">
                  {copy.battle.tutorialTapHere}
                </span>
                <ArrowDown className="w-4 h-4 text-[#FEF08A] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] -mt-0.5" />
              </div>
              <button
                type="button"
                onClick={() => triggerExit('lobby')}
                className="comic-btn-hazard w-full px-4 py-3.5 font-display font-black text-base tracking-wider cursor-pointer ring-2 ring-[#FEF08A] shadow-[0_0_24px_rgba(250,204,21,0.65)]"
              >
                {copy.battle.guideReturnLobbyBtn}
              </button>
            </div>
          </div>
        ) : hasNextStage ? (
          <div className="space-y-2 pt-0.5">
            <button
              type="button"
              onClick={() => triggerExit('next')}
              className="comic-btn-hazard w-full px-4 py-3 font-display font-black text-base tracking-wider cursor-pointer"
            >
              {copy.battle.claimReward} · {copy.battle.nextStage}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => triggerExit('lobby')}
                className="comic-btn-steel py-2.5 font-extrabold text-xs cursor-pointer"
              >
                {copy.battle.backLobby}
              </button>
              <button
                type="button"
                onClick={() => triggerExit('retry')}
                className="comic-btn-steel py-2.5 font-extrabold text-xs cursor-pointer"
              >
                {copy.battle.replayStage}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => triggerExit('lobby')}
              className="comic-btn-steel py-3 font-extrabold text-xs cursor-pointer"
            >
              {result.won ? copy.battle.claimReward : copy.battle.backLobby}
            </button>
            <button
              type="button"
              onClick={() => triggerExit('retry')}
              className="comic-btn-hazard px-4 py-3 font-extrabold text-xs cursor-pointer"
            >
              {result.won ? copy.battle.replayStage : copy.battle.retry}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
