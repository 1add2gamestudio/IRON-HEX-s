import { ArrowRight, X } from 'lucide-react';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { SaveData } from '../types/game';

export type MetaGuideStepId = 'battle' | 'upgrade' | 'gacha' | 'tasks';

export function getActiveMetaGuideStep(save: SaveData): MetaGuideStepId | null {
  if (save.metaGuideSkipped) return null;
  if (save.totalMatches < 1) return 'battle';
  if (save.totalUpgrades < 1) return 'upgrade';
  if (save.gacha.totalPulls < 1) return 'gacha';
  if (!save.starterGiftClaimed && save.claimedTasks.length === 0) return 'tasks';
  return null;
}

export function getMetaGuideTargetTab(
  step: MetaGuideStepId | null
): 'battle' | 'squad' | 'armory' | null {
  if (step === 'battle') return 'battle';
  if (step === 'upgrade') return 'squad';
  if (step === 'gacha') return 'armory';
  return null;
}

interface MetaGuideBannerProps {
  step: MetaGuideStepId;
  activeTab: 'battle' | 'squad' | 'armory' | 'shop';
  copy: GameCopy;
  onAction: (step: MetaGuideStepId) => void;
  onSkip: () => void;
}

export function MetaGuideBanner({
  step,
  activeTab,
  copy,
  onAction,
  onSkip,
}: MetaGuideBannerProps) {
  const info = copy.metaGuide.steps[step];
  const alreadyOnTargetTab =
    (step === 'upgrade' && activeTab === 'squad') ||
    (step === 'gacha' && activeTab === 'armory');

  return (
    <div className="pointer-events-auto absolute inset-x-2.5 bottom-[74px] z-25 animate-pod-slam">
      <div className="comic-panel-brass px-3 py-2.5 flex items-center justify-between gap-2.5">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-amber-300">
            <span>{copy.metaGuide.badge}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#FFE59B]">{info.title}</span>
          </div>
          <p className="text-[11.5px] font-semibold text-slate-100 leading-snug">
            {info.desc}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!alreadyOnTargetTab && (
            <button
              type="button"
              onClick={() => {
                audioEngine.play('click');
                hapticsEngine.trigger('light');
                onAction(step);
              }}
              className="comic-btn-hazard px-2.5 py-1.5 text-[11px] font-black whitespace-nowrap flex items-center gap-1 cursor-pointer"
            >
              <span>{info.cta}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              onSkip();
            }}
            aria-label={copy.metaGuide.skip}
            title={copy.metaGuide.skip}
            className="comic-btn-steel w-7 h-7 flex items-center justify-center cursor-pointer text-slate-300"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
