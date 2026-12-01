import { Eye, Info, Lock, Trophy, X } from 'lucide-react';
import { useState } from 'react';
import { CG_IMAGES } from '../data/cgGallery';
import { ACHIEVEMENTS, LEVEL_MILESTONES, RANKS } from '../data/rewards';
import { GACHA_CONFIG } from '../data/shop';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { BattleCgTier, SaveData } from '../types/game';
import { CoinIcon, CoreIcon, CrystalIcon, LobbyEmblemIcon } from './ComicIcons';
import { ForgedActionBtn, RewardInline } from './RetentionTabs';

const RANK_PALETTES = [
  { rim: '#94A3B8', fill: '#334155', core: '#CBD5E1', accent: '#64748B', chevrons: 1 },
  { rim: '#38BDF8', fill: '#1E3A5F', core: '#BAE6FD', accent: '#0284C7', chevrons: 2 },
  { rim: '#FBBF24', fill: '#5C3A0E', core: '#FEF08A', accent: '#D97706', chevrons: 3 },
  { rim: '#C084FC', fill: '#3B175E', core: '#F3E8FF', accent: '#9333EA', chevrons: 3 },
  { rim: '#F59E0B', fill: '#641E0A', core: '#FFF7B2', accent: '#EF4444', chevrons: 4 },
] as const;

function RankMedalSvg({
  rankIndex,
  size = 40,
  locked = false,
}: {
  rankIndex: number;
  size?: number;
  locked?: boolean;
}) {
  const pal = RANK_PALETTES[Math.min(RANK_PALETTES.length - 1, Math.max(0, rankIndex))];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={locked ? 'opacity-60 grayscale-[0.55]' : ''}
      aria-hidden="true"
    >
      {/* Forged Hex Shield */}
      <polygon
        points="32,4 56,16 56,42 32,60 8,42 8,16"
        fill={pal.fill}
        stroke="#090D0F"
        strokeWidth="3.5"
      />
      <polygon
        points="32,8 52,18 52,40 32,55 12,40 12,18"
        fill="none"
        stroke={pal.rim}
        strokeWidth="2.4"
      />
      {/* Side Industrial Wings for Captain+ */}
      {rankIndex >= 2 && (
        <>
          <polygon points="4,20 12,24 12,35 4,31" fill={pal.rim} stroke="#090D0F" strokeWidth="2" />
          <polygon points="60,20 52,24 52,35 60,31" fill={pal.rim} stroke="#090D0F" strokeWidth="2" />
        </>
      )}
      {/* Crown Star for Foundry Lord & Ash Sovereign */}
      {rankIndex >= 3 && (
        <polygon
          points="32,12 34.8,18.2 41.5,18.8 36.4,23.2 38,29.8 32,26.3 26,29.8 27.6,23.2 22.5,18.8 29.2,18.2"
          fill={pal.core}
          stroke="#090D0F"
          strokeWidth="1.8"
        />
      )}
      {/* Chevrons */}
      {Array.from({ length: pal.chevrons }).map((_, idx) => {
        const y = rankIndex >= 3 ? 35 + idx * 6.5 : 22 + idx * 8.5;
        return (
          <path
            key={idx}
            d={`M19 ${y} L32 ${y + 7} L45 ${y}`}
            fill="none"
            stroke={idx === 0 ? pal.core : pal.rim}
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
      {/* Rivet Bolts */}
      <circle cx="16" cy="20" r="1.8" fill={pal.core} />
      <circle cx="48" cy="20" r="1.8" fill={pal.core} />
      <circle cx="32" cy="51" r="2" fill={pal.core} />
    </svg>
  );
}

export function AchievementsAndMilestonesPanel({
  mode,
  save,
  copy,
  curRank,
  onClaimAchievement,
  onClaimAllAchievements,
  onClaimRank,
  onClaimLevel,
}: {
  mode: 'achievements' | 'milestones';
  save: SaveData;
  copy: GameCopy;
  curRank: number;
  onClaimAchievement: (id: string) => void;
  onClaimAllAchievements: () => void;
  onClaimRank: (rankIdx: number) => void;
  onClaimLevel: (lv: number) => void;
}) {
  const [viewingCg, setViewingCg] = useState<BattleCgTier | null>(null);
  const [inspectRankIdx, setInspectRankIdx] = useState<number | null>(null);

  if (mode === 'achievements') {
    const cgAchievements = ACHIEVEMENTS.filter((a) => Boolean(a.cgTier));
    const combatAchievements = ACHIEVEMENTS.filter((a) => !a.cgTier);
    const unlockedCgCount = (save.unlockedCgs ?? []).length;
    const hasReadyAchievements = ACHIEVEMENTS.some(
      (a) => a.getValue(save) >= a.target && !save.claimedAchievements.includes(a.id)
    );

    return (
      <div className="space-y-3">
        {/* Heavy Forged Header Plaque */}
        <div className="comic-panel-brass px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="game-gauge w-9 h-9 flex items-center justify-center shrink-0">
              <LobbyEmblemIcon kind="achievements" className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-base font-extrabold text-[#FFE59B] comic-text-stroke tracking-wide truncate leading-tight">
                {copy.lobby.achievements}
              </div>
              <div className="text-[10.5px] font-mono font-bold text-slate-200 tabular-nums">
                {copy.retention.cgGalleryTitle} · {unlockedCgCount}/6
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={!hasReadyAchievements}
            onClick={() => {
              audioEngine.play('coin');
              onClaimAllAchievements();
            }}
            className={`px-3 py-1.5 text-[11px] font-black tracking-wide whitespace-nowrap shrink-0 ${
              hasReadyAchievements
                ? 'comic-btn-steel text-amber-200 cursor-pointer'
                : 'comic-btn-locked cursor-not-allowed'
            }`}
          >
            <span className="relative z-10">{copy.retention.claimAll}</span>
          </button>
        </div>

        {/* 6 War Chronicle CG Unlock Achievements (Tap unlocked thumbnail to admire fullscreen!) */}
        <div className="space-y-2">
          {cgAchievements.map((a) => {
            const cgTier = a.cgTier!;
            const unlocked = a.getValue(save) >= a.target;
            const claimed = save.claimedAchievements.includes(a.id);
            const ready = unlocked && !claimed;

            return (
              <div key={a.id} className="game-gauge px-2.5 py-2 flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (!unlocked) return;
                    audioEngine.play('click');
                    hapticsEngine.trigger('light');
                    setViewingCg(cgTier);
                  }}
                  aria-label={
                    unlocked
                      ? `${copy.retention.cgViewBtn}: ${copy.battle.cgLabels[cgTier]}`
                      : copy.retention.cgLockedTag
                  }
                  className={`relative w-[84px] h-[48px] shrink-0 overflow-hidden rounded-[3px] border border-white/15 bg-[#0A1015] ${
                    unlocked ? 'cursor-pointer group hover:border-amber-300/80' : 'cursor-default'
                  }`}
                >
                  {unlocked ? (
                    <>
                      <img
                        src={CG_IMAGES[cgTier]}
                        alt={copy.battle.cgLabels[cgTier]}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-150 group-hover:scale-105"
                      />
                      <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-sm bg-black/75 border border-amber-300/60 flex items-center justify-center text-amber-200">
                        <Eye className="w-2.5 h-2.5" />
                      </span>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-0.5 bg-gradient-to-br from-[#141c22] to-[#080c0f] text-slate-500">
                      <Lock className="w-3.5 h-3.5" />
                      <span className="text-[8.5px] font-bold">{copy.retention.cgLockedTag}</span>
                    </div>
                  )}
                </button>

                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="text-[11.5px] font-bold text-white truncate">
                    {copy.retention.achievements[a.id]}
                  </div>
                  <div className="text-[10px] text-slate-300 leading-tight line-clamp-2">
                    {copy.retention.cgConditions[cgTier]}
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <RewardInline reward={a.reward} />
                    {unlocked && (
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.play('click');
                          setViewingCg(cgTier);
                        }}
                        className="text-[10px] font-bold text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
                      >
                        {copy.retention.cgViewBtn}
                      </button>
                    )}
                  </div>
                </div>

                <ForgedActionBtn
                  ready={ready}
                  claimed={claimed}
                  labelReady={copy.retention.claim}
                  labelClaimed={copy.retention.done}
                  labelLocked={copy.retention.cgLockedTag}
                  onClick={() => {
                    audioEngine.play('victory');
                    hapticsEngine.trigger('success');
                    onClaimAchievement(a.id);
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Combat Milestone Achievements */}
        <div className="space-y-2 pt-1">
          {combatAchievements.map((a) => {
            const val = Math.min(a.target, a.getValue(save));
            const claimed = save.claimedAchievements.includes(a.id);
            const ready = val >= a.target && !claimed;
            const pct = Math.round((val / a.target) * 100);

            return (
              <div key={a.id} className="game-gauge px-3 py-2 flex items-center justify-between gap-2.5">
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-1.5 text-xs">
                    <span className="font-semibold text-white truncate">
                      {copy.retention.achievements[a.id]}
                    </span>
                    <span className="font-mono text-[10.5px] font-bold text-amber-300 tabular-nums shrink-0">
                      {val}/{a.target}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-sm bg-[#080C0E] border border-white/10 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        claimed ? 'bg-emerald-400' : ready ? 'bg-amber-400' : 'bg-cyan-400/80'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <RewardInline reward={a.reward} />
                </div>
                <ForgedActionBtn
                  ready={ready}
                  claimed={claimed}
                  labelReady={copy.retention.claim}
                  labelClaimed={copy.retention.done}
                  onClick={() => {
                    audioEngine.play('coin');
                    hapticsEngine.trigger('medium');
                    onClaimAchievement(a.id);
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Fullscreen CG Appreciation Lightbox */}
        {viewingCg && (
          <div
            onClick={() => setViewingCg(null)}
            className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-3.5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="comic-panel-brass w-full max-w-[395px] p-3.5 space-y-3 animate-pod-slam"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-display text-lg font-black text-[#FFE59B] comic-text-stroke truncate leading-tight">
                    {copy.battle.cgLabels[viewingCg]}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                    {copy.retention.cgConditions[viewingCg]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.play('click');
                    setViewingCg(null);
                  }}
                  aria-label="Close CG Viewer"
                  className="comic-btn-steel w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="game-gauge p-[4px]">
                <img
                  src={CG_IMAGES[viewingCg]}
                  alt={copy.battle.cgLabels[viewingCg]}
                  referrerPolicy="no-referrer"
                  className="w-full aspect-video object-cover rounded-[2px] select-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const inspectedRank = inspectRankIdx !== null ? RANKS[inspectRankIdx] : null;

  return (
    <div className="space-y-4">
      {/* SECTION 1: Military Rank Milestones (5 / 10 / 15 / 20 Victories = 2 / 4 / 6 / 10 Pulls) */}
      <div className="space-y-2">
        <div className="comic-panel-brass px-3.5 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => {
                audioEngine.play('click');
                setInspectRankIdx(curRank);
              }}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
            >
              <div className="game-gauge w-11 h-11 flex items-center justify-center shrink-0 group-hover:brightness-115">
                <RankMedalSvg rankIndex={curRank} size={36} />
              </div>
              <div className="min-w-0">
                <div className="font-display text-base font-extrabold text-[#FFE59B] comic-text-stroke leading-tight tracking-wide">
                  {copy.retention.rankTrack}
                </div>
                <div className="text-[11px] font-mono font-bold text-slate-200 tabular-nums flex items-center gap-1.5">
                  <span className="text-amber-300">{copy.ranks[curRank]}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-200">
                    <Trophy className="w-3 h-3 text-amber-300" />
                    {save.trophies} / 20
                  </span>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.play('click');
                setInspectRankIdx(curRank);
              }}
              className="text-[10px] font-bold text-amber-200/90 hover:text-amber-100 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" />
              {copy.retention.rankTapHint}
            </button>
          </div>

          {/* Explicit Acquisition Guide */}
          <div className="rounded bg-[#0A1115]/90 border border-amber-400/25 px-2.5 py-1.5 text-[10.5px] text-amber-100/95 leading-snug">
            {copy.retention.rankGuide}
          </div>
        </div>

        {/* 4 Rank Milestone Rows (5 / 10 / 15 / 20 Trophies) */}
        {RANKS.filter((r) => r.index > 0).map((r) => {
          const claimed = save.claimedRankMilestones.includes(r.index);
          const unlocked = save.trophies >= r.trophiesRequired;
          const ready = unlocked && !claimed;
          const curVal = Math.min(save.trophies, r.trophiesRequired);
          const pct = Math.round((curVal / r.trophiesRequired) * 100);
          const pulls = Math.round((r.reward.crystals ?? 0) / GACHA_CONFIG.singleCostCrystals);

          return (
            <div key={r.index} className="game-gauge px-2.5 py-2 flex items-center gap-2.5">
              {/* Clickable Military Rank Insignia Badge */}
              <button
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  hapticsEngine.trigger('light');
                  setInspectRankIdx(r.index);
                }}
                aria-label={`${copy.retention.rankDetailTitle}: ${copy.ranks[r.index]}`}
                className="relative w-11 h-11 rounded bg-[#0B1318] border border-amber-400/30 flex items-center justify-center shrink-0 cursor-pointer hover:border-amber-300 transition-colors"
              >
                <RankMedalSvg rankIndex={r.index} size={36} locked={!unlocked} />
              </button>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.play('click');
                      setInspectRankIdx(r.index);
                    }}
                    className="text-xs font-extrabold text-white hover:text-amber-200 truncate text-left cursor-pointer"
                  >
                    {copy.ranks[r.index]}
                  </button>
                  <span className="font-mono text-[10.5px] font-bold text-amber-300 tabular-nums shrink-0">
                    {curVal}/{r.trophiesRequired} 🏆
                  </span>
                </div>

                {/* Explicit Unlock Condition */}
                <div className="text-[10px] text-slate-300 leading-tight">
                  {copy.retention.rankConditionPrefix} {r.trophiesRequired}{' '}
                  {copy.retention.rankConditionSuffix}
                </div>

                {/* Recessed Progress Bar */}
                <div className="w-full h-1.5 rounded-sm bg-[#080C0E] border border-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      claimed ? 'bg-emerald-400' : ready ? 'bg-amber-400' : 'bg-cyan-400/80'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Reward Inline + Pull Equivalent */}
                <div className="flex items-center gap-2.5 flex-wrap text-[10.5px] font-mono font-bold tabular-nums">
                  {r.reward.crystals ? (
                    <span className="flex items-center gap-0.5 text-cyan-300">
                      <CrystalIcon className="w-3 h-3" />+{r.reward.crystals}
                      <span className="text-amber-200/90 font-sans font-bold">
                        ({pulls} {copy.retention.pullsUnit})
                      </span>
                    </span>
                  ) : null}
                  {r.reward.coins ? (
                    <span className="flex items-center gap-0.5 text-amber-300">
                      <CoinIcon className="w-3 h-3" />+{r.reward.coins}
                    </span>
                  ) : null}
                </div>
              </div>

              <ForgedActionBtn
                ready={ready}
                claimed={claimed}
                labelReady={copy.retention.claim}
                labelClaimed={copy.retention.done}
                onClick={() => {
                  audioEngine.play('victory');
                  hapticsEngine.trigger('success');
                  onClaimRank(r.index);
                }}
              />
            </div>
          );
        })}
      </div>

      {/* SECTION 2: Commander Level / Core Reactor Lv.1-10 Milestones (1 to 10 Pulls of Crystals) */}
      <div className="space-y-2">
        <div className="comic-panel-brass px-3.5 py-2.5 space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="game-gauge w-10 h-10 flex items-center justify-center shrink-0">
              <CoreIcon className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-base font-extrabold text-emerald-300 comic-text-stroke leading-tight tracking-wide">
                {copy.retention.levelTrack}
              </div>
              <div className="text-[11px] font-mono font-bold text-slate-200 tabular-nums">
                {copy.lobby.keepLv}
                {save.keepLevel} / 10
              </div>
            </div>
          </div>

          {/* Explicit Acquisition Guide */}
          <div className="rounded bg-[#0A1115]/90 border border-emerald-400/25 px-2.5 py-1.5 text-[10.5px] text-emerald-100/95 leading-snug">
            {copy.retention.reactorGuide}
          </div>
        </div>

        {/* 10 Core Reactor Level Rows */}
        {LEVEL_MILESTONES.map((m) => {
          const claimed = save.claimedLevelMilestones.includes(m.level);
          const ready = save.keepLevel >= m.level && !claimed;
          const curLv = Math.min(save.keepLevel, m.level);
          const pct = Math.round((curLv / m.level) * 100);
          const pulls = Math.round((m.reward.crystals ?? 0) / GACHA_CONFIG.singleCostCrystals);

          return (
            <div key={m.level} className="game-gauge px-3 py-2 flex items-center justify-between gap-2.5">
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-1.5 text-xs">
                  <span className="font-bold text-white">
                    {copy.retention.reactorCondition}{' '}
                    <span className="font-mono text-emerald-300">Lv.{m.level}</span>
                  </span>
                  <span className="font-mono text-[10.5px] font-bold text-emerald-300 tabular-nums shrink-0">
                    Lv.{curLv}/{m.level}
                  </span>
                </div>

                <div className="w-full h-1.5 rounded-sm bg-[#080C0E] border border-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      claimed ? 'bg-emerald-400' : ready ? 'bg-amber-400' : 'bg-cyan-400/75'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center gap-2.5 flex-wrap text-[10.5px] font-mono font-bold tabular-nums">
                  {m.reward.crystals ? (
                    <span className="flex items-center gap-0.5 text-cyan-300">
                      <CrystalIcon className="w-3 h-3" />+{m.reward.crystals}
                      <span className="text-amber-200/90 font-sans font-bold">
                        ({pulls} {copy.retention.pullsUnit})
                      </span>
                    </span>
                  ) : null}
                  {m.reward.coins ? (
                    <span className="flex items-center gap-0.5 text-amber-300">
                      <CoinIcon className="w-3 h-3" />+{m.reward.coins}
                    </span>
                  ) : null}
                </div>
              </div>

              <ForgedActionBtn
                ready={ready}
                claimed={claimed}
                labelReady={copy.retention.claim}
                labelClaimed={copy.retention.done}
                onClick={() => {
                  audioEngine.play('coin');
                  hapticsEngine.trigger('medium');
                  onClaimLevel(m.level);
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Clickable Military Rank Insignia Detail Card Modal (军衔徽章详情卡) */}
      {inspectedRank && (
        <div
          onClick={() => setInspectRankIdx(null)}
          className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="comic-panel-brass w-full max-w-[340px] p-4 space-y-3 animate-pod-slam text-center"
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
              <span className="font-display text-base font-extrabold text-[#FFE59B] tracking-wide">
                {copy.retention.rankDetailTitle}
              </span>
              <button
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  setInspectRankIdx(null);
                }}
                aria-label="Close"
                className="comic-btn-steel w-8 h-8 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-2 pt-1">
              <div className="game-gauge w-24 h-24 flex items-center justify-center">
                <RankMedalSvg
                  rankIndex={inspectedRank.index}
                  size={78}
                  locked={save.trophies < inspectedRank.trophiesRequired}
                />
              </div>
              <div className="space-y-0.5">
                <div className="font-display text-2xl font-black text-[#FAD02C] comic-text-stroke">
                  {copy.ranks[inspectedRank.index]}
                </div>
                <div className="text-[10.5px] font-mono font-bold text-emerald-300">
                  {inspectedRank.index === curRank
                    ? copy.retention.rankCurrentTag
                    : save.trophies >= inspectedRank.trophiesRequired
                      ? copy.retention.rankUnlockedTag
                      : copy.retention.rankLockedTag}
                </div>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed px-2">
                {copy.retention.rankMottos[inspectedRank.index]}
              </p>
            </div>

            <div className="game-gauge p-3 space-y-2 text-left text-xs">
              <div className="flex items-center justify-between font-bold">
                <span className="text-slate-300">
                  {inspectedRank.trophiesRequired === 0
                    ? copy.retention.rankUnlockedTag
                    : `${copy.retention.rankConditionPrefix} ${inspectedRank.trophiesRequired} ${copy.retention.rankConditionSuffix}`}
                </span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {Math.min(save.trophies, inspectedRank.trophiesRequired)}/
                  {inspectedRank.trophiesRequired} 🏆
                </span>
              </div>
              <div className="w-full h-2 rounded-sm bg-[#080C0E] border border-white/10 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{
                    width:
                      inspectedRank.trophiesRequired === 0
                        ? '100%'
                        : `${Math.min(
                            100,
                            Math.round((save.trophies / inspectedRank.trophiesRequired) * 100)
                          )}%`,
                  }}
                />
              </div>
              {inspectedRank.index > 0 && (
                <div className="pt-1 border-t border-white/10 flex items-center justify-between font-mono font-bold tabular-nums">
                  <span className="text-cyan-300 flex items-center gap-1">
                    <CrystalIcon className="w-3.5 h-3.5" />+{inspectedRank.reward.crystals} (
                    {Math.round(
                      (inspectedRank.reward.crystals ?? 0) / GACHA_CONFIG.singleCostCrystals
                    )}{' '}
                    {copy.retention.pullsUnit})
                  </span>
                  <span className="text-amber-300 flex items-center gap-1">
                    <CoinIcon className="w-3.5 h-3.5" />+{inspectedRank.reward.coins}
                  </span>
                </div>
              )}
            </div>

            {/* Quick Rank Switcher Dots */}
            <div className="flex items-center justify-center gap-2 pt-1">
              {RANKS.map((rk) => (
                <button
                  key={rk.index}
                  type="button"
                  onClick={() => {
                    audioEngine.play('click');
                    setInspectRankIdx(rk.index);
                  }}
                  className={`p-1 rounded border cursor-pointer transition-all ${
                    rk.index === inspectedRank.index
                      ? 'border-amber-300 bg-amber-400/20 scale-110'
                      : 'border-white/10 bg-[#0B1216] opacity-70 hover:opacity-100'
                  }`}
                >
                  <RankMedalSvg
                    rankIndex={rk.index}
                    size={26}
                    locked={save.trophies < rk.trophiesRequired}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

