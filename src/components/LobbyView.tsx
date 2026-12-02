import { Palette } from 'lucide-react';
import { useEffect, useState } from 'react';
import lobbyArtUrl from '../assets/images/iron_lobby_bg_1795766703468.jpg';
import { getCurrentRankIndex, getRedDotCounts } from '../core/metaRules';
import { formatStageCode, getStageDef } from '../data/stages';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import { spriteAtlas, type UiSkinUrls } from '../render/spriteAtlas';
import type { SaveData } from '../types/game';
import { ArtStyleGalleryModal } from './ArtStyleGalleryModal';
import { LobbyEmblemIcon } from './ComicIcons';
import { RankMedalSvg } from './RankEmblems';
import type { RetentionTab } from './RetentionModal';

interface LobbyViewProps {
  save: SaveData;
  copy: GameCopy;
  onOpenStageMap: () => void;
  onOpenPreMatch: () => void;
  onOpenRetention: (tab: RetentionTab) => void;
}

export function LobbyView({
  save,
  copy,
  onOpenStageMap,
  onOpenPreMatch,
  onOpenRetention,
}: LobbyViewProps) {
  const [skins, setSkins] = useState<UiSkinUrls>(() => spriteAtlas.getUiSkins());
  const [showArtStyles, setShowArtStyles] = useState(false);

  useEffect(() => {
    setSkins(spriteAtlas.getUiSkins());
    return spriteAtlas.subscribeUiSkins(() => {
      setSkins(spriteAtlas.getUiSkins());
    });
  }, []);

  const stage = getStageDef(save.selectedStage);
  const rankIdx = getCurrentRankIndex(save.trophies);
  const dots = getRedDotCounts(save);

  const leftShortcuts: Array<{
    tab: RetentionTab;
    label: string;
    hasDot: boolean;
  }> = [
    { tab: 'achievements', label: copy.lobby.achievements, hasDot: dots.achievements > 0 },
    { tab: 'milestones', label: copy.lobby.milestones, hasDot: dots.milestones > 0 },
  ];

  const rightShortcuts: Array<{
    tab: RetentionTab;
    label: string;
    hasDot: boolean;
  }> = [
    { tab: 'checkin', label: copy.lobby.checkIn, hasDot: dots.checkIn },
    { tab: 'tasks', label: copy.lobby.tasks, hasDot: dots.tasks > 0 },
    { tab: 'chest', label: copy.lobby.chest, hasDot: dots.chest },
    { tab: 'wheel', label: copy.lobby.wheel, hasDot: dots.wheel },
  ];

  return (
    <div className="relative h-full w-full flex flex-col justify-between overflow-hidden">
      {/* Full-Bleed Warhammer Citadel & Dreadnought Hero Art (anchor bottom so top spires crop first on short phones, keeping tank/mech/soldiers unobstructed!) */}
      <img
        src={lobbyArtUrl}
        alt="IRON HEX Citadel"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-bottom pointer-events-none select-none"
      />
      {/* Light vignette scrim keeping the Dreadnought, Tank & Soldiers crisp and vivid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,9,12,0.52) 0%, rgba(6,9,12,0.04) 22%, rgba(6,9,12,0.02) 74%, rgba(6,9,12,0.72) 91%, rgba(6,9,12,0.92) 100%)',
        }}
      />

      {/* Top-Center Real Hand-Painted Forged Iron & Twin-Gear Title Crest Plaque */}
      <div className="relative z-10 px-3 pt-1 flex justify-center pointer-events-none">
        <div className="relative w-[244px] h-[106px] flex flex-col items-center justify-center iron-plate-shadow">
          {skins.titlePlaque ? (
            <img
              src={skins.titlePlaque}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            />
          ) : (
            <div className="absolute inset-x-4 inset-y-2 comic-panel-brass" />
          )}

          {/* Embossed Logo inside the dark octagonal gunmetal shield */}
          <div className="relative z-10 flex flex-col items-center -mt-2.5">
            <h1 className="font-display text-[28px] font-black tracking-[0.09em] iron-title-text leading-none">
              {copy.title}
            </h1>
            <span className="mt-0.5 text-[9.5px] font-extrabold tracking-[0.14em] text-[#E6CFA0] comic-text-stroke">
              {copy.subtitle}
            </span>
          </div>

          {/* Engraved Rank & Record across the riveted lower iron ribbon */}
          <div className="relative z-10 mt-2.5 text-[9.5px] font-mono font-extrabold text-[#F5E7C6] comic-text-stroke tracking-wide whitespace-nowrap">
            {copy.lobby.keepLv}
            {save.keepLevel} · {copy.ranks[rankIdx]} ({save.trophies}🏆)
          </div>
        </div>
      </div>

      {/* Left-Edge Balanced Column (Art Styles + Achievements + Military Ranks — 3 badges, zero scroll needed) */}
      <div className="absolute left-2 top-[110px] z-20 flex flex-col gap-1.5 max-h-[calc(100%-225px)] overflow-y-auto">
        <button
          type="button"
          onClick={() => {
            audioEngine.play('click');
            hapticsEngine.trigger('light');
            setShowArtStyles(true);
          }}
          className="lobby-shortcut-badge w-[48px] h-[48px] flex flex-col items-center justify-center shrink-0 cursor-pointer"
        >
          <div className="relative z-10 flex flex-col items-center justify-center">
            <Palette className="w-[19px] h-[19px] text-[#FFE59B] drop-shadow-[0_2px_1px_rgba(0,0,0,0.9)]" />
            <span className="mt-0.5 text-[8.5px] font-black text-[#F6ECD6] comic-text-stroke leading-none whitespace-nowrap">
              {save.locale === 'zh' ? '美术风格' : 'Styles'}
            </span>
          </div>
        </button>

        {leftShortcuts.map((item) => (
          <button
            key={item.tab}
            type="button"
            onClick={() => {
              audioEngine.play('click');
              hapticsEngine.trigger('light');
              onOpenRetention(item.tab);
            }}
            className="lobby-shortcut-badge relative w-[48px] h-[48px] flex flex-col items-center justify-center shrink-0 cursor-pointer"
          >
            <div className="relative z-10 flex flex-col items-center justify-center">
              {item.tab === 'milestones' ? (
                <RankMedalSvg rankIndex={rankIdx} size={23} />
              ) : (
                <LobbyEmblemIcon kind={item.tab} className="w-[20px] h-[20px]" />
              )}
              <span className="mt-0.5 text-[8.5px] font-black text-[#F6ECD6] comic-text-stroke leading-none whitespace-nowrap">
                {item.label}
              </span>
            </div>
            {item.hasDot && (
              <span className="absolute top-0.5 right-0.5 z-20 w-2.5 h-2.5 rounded-full bg-rose-600 border-[1.5px] border-[#070A0C] shadow-[0_0_8px_#F43F5E]" />
            )}
          </button>
        ))}
      </div>

      {/* Right-Edge Balanced Column (7-Day Sign + Newbie + Supply Chest + Wheel — 4 badges, fits cleanly on short phones) */}
      <div className="absolute right-2 top-[110px] z-20 flex flex-col gap-1.5 max-h-[calc(100%-225px)] overflow-y-auto">
        {rightShortcuts.map((item) => (
          <button
            key={item.tab}
            type="button"
            onClick={() => {
              audioEngine.play('click');
              hapticsEngine.trigger('light');
              onOpenRetention(item.tab);
            }}
            className="lobby-shortcut-badge relative w-[48px] h-[48px] flex flex-col items-center justify-center shrink-0 cursor-pointer"
          >
            <div className="relative z-10 flex flex-col items-center justify-center">
              <LobbyEmblemIcon kind={item.tab} className="w-[20px] h-[20px]" />
              <span className="mt-0.5 text-[8.5px] font-black text-[#F6ECD6] comic-text-stroke leading-none whitespace-nowrap">
                {item.label}
              </span>
            </div>
            {item.hasDot && (
              <span className="absolute top-0.5 right-0.5 z-20 w-2.5 h-2.5 rounded-full bg-rose-600 border-[1.5px] border-[#070A0C] shadow-[0_0_8px_#F43F5E]" />
            )}
          </button>
        ))}
      </div>

      {/* Bottom Focal Anchor: Compact Stage Selector Plate + Sleeker Forged DEPLOY Slab */}
      <div className="relative z-10 px-4 pb-[68px] flex flex-col items-center gap-1">
        {/* Compact Riveted Stage Selector Strip */}
        <button
          type="button"
          onClick={() => {
            audioEngine.play('click');
            hapticsEngine.trigger('light');
            onOpenStageMap();
          }}
          className="comic-panel-brass px-3 py-1 flex items-center gap-2 cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all"
        >
          <LobbyEmblemIcon kind="map" className="w-3.5 h-3.5" />
          <span className="text-[11px] font-extrabold text-[#FFE59B] comic-text-stroke whitespace-nowrap">
            {formatStageCode(stage)} · {copy.zones[stage.zoneIndex]}
          </span>
          <span className="text-[9.5px] font-mono font-bold text-slate-300 whitespace-nowrap">
            {stage.matchSeconds}s
          </span>
          <span className="text-[9.5px] font-extrabold text-[#FDE047] underline underline-offset-2 whitespace-nowrap">
            {copy.lobby.selectStage}
          </span>
        </button>

        {/* Heroic Real Hand-Painted Double-Beveled Cast-Iron & Molten-Brass DEPLOY Button */}
        <button
          type="button"
          onClick={() => {
            audioEngine.unlock();
            audioEngine.play('flip');
            hapticsEngine.trigger('medium');
            onOpenPreMatch();
          }}
          className="group relative w-[244px] h-[78px] flex flex-col items-center justify-center cursor-pointer iron-plate-shadow transition-transform duration-100 hover:brightness-110 active:translate-y-1 active:brightness-95"
        >
          {skins.deployPlate ? (
            <img
              src={skins.deployPlate}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            />
          ) : (
            <div className="absolute inset-2 comic-btn-hazard" />
          )}

          <span className="relative z-10 font-display font-black text-[28px] tracking-[0.14em] leading-none uppercase text-[#1A0D03] drop-shadow-[0_1.5px_0_rgba(255,235,170,0.85)]">
            {copy.lobby.deployBtn}
          </span>
          <span className="relative z-10 mt-0.5 text-[9.5px] font-extrabold tracking-wide text-[#2E1605] drop-shadow-[0_1px_0_rgba(255,232,160,0.65)]">
            {copy.topologies[stage.topology]} · {save.totalWins}W / {save.totalMatches}M
          </span>
        </button>
      </div>

      {showArtStyles && (
        <ArtStyleGalleryModal
          locale={save.locale}
          onClose={() => setShowArtStyles(false)}
        />
      )}
    </div>
  );
}
