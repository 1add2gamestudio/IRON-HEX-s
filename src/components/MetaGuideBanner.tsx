import { ArrowDown, ArrowRight, ArrowUp, X } from 'lucide-react';
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { GACHA_CONFIG } from '../data/shop';
import { KEEP_UPGRADE_COINS, MAX_KEEP_LEVEL } from '../data/units';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { SaveData } from '../types/game';

export type MetaGuideStepId = 'battle' | 'upgrade' | 'gacha' | 'tasks';

const STEP_INDEX: Record<MetaGuideStepId, number> = {
  battle: 0,
  upgrade: 1,
  gacha: 2,
  tasks: 3,
};

export function getActiveMetaGuideStep(save: SaveData): MetaGuideStepId | null {
  if (save.metaGuideSkipped) return null;
  if (save.totalMatches < 1) return 'battle';
  const keepCost = save.keepLevel < MAX_KEEP_LEVEL ? KEEP_UPGRADE_COINS[save.keepLevel] : null;
  if (save.totalUpgrades < 1 && keepCost !== null && save.coins >= keepCost) return 'upgrade';
  if (save.gacha.totalPulls < 1 && save.crystals >= GACHA_CONFIG.singleCostCrystals) return 'gacha';
  if (!save.starterGiftClaimed && save.claimedTasks.length === 0) return 'tasks';
  return null;
}

export function getMetaGuideTargetTab(
  step: MetaGuideStepId | null
): 'battle' | 'squad' | 'armory' | null {
  if (step === 'battle' || step === 'tasks') return 'battle';
  if (step === 'upgrade') return 'squad';
  if (step === 'gacha') return 'armory';
  return null;
}

function getGuideTargetSelectorKey(
  step: MetaGuideStepId,
  activeTab: 'battle' | 'squad' | 'armory' | 'shop'
): string {
  if (step === 'battle') {
    return activeTab === 'battle' ? 'lobby-deploy' : 'nav-battle';
  }
  if (step === 'upgrade') {
    return activeTab === 'squad' ? 'squad-keep-upgrade' : 'nav-squad';
  }
  if (step === 'gacha') {
    return activeTab === 'armory' ? 'armory-single-pull' : 'nav-armory';
  }
  return activeTab === 'battle' ? 'lobby-tasks' : 'nav-battle';
}

interface CutoutRect {
  top: number;
  left: number;
  width: number;
  height: number;
  shellW: number;
  shellH: number;
}

interface MetaGuideBannerProps {
  step: MetaGuideStepId;
  activeTab: 'battle' | 'squad' | 'armory' | 'shop';
  copy: GameCopy;
  containerRef: RefObject<HTMLDivElement | null>;
  onAction: (step: MetaGuideStepId) => void;
  onSkip: () => void;
}

export function MetaGuideBanner({
  step,
  activeTab,
  copy,
  containerRef,
  onAction,
  onSkip,
}: MetaGuideBannerProps) {
  const info = copy.metaGuide.steps[step];
  const targetKey = getGuideTargetSelectorKey(step, activeTab);
  const stepIdx = STEP_INDEX[step];
  const alreadyOnTargetTab =
    (step === 'upgrade' && activeTab === 'squad') ||
    (step === 'gacha' && activeTab === 'armory');

  const [cutout, setCutout] = useState<CutoutRect | null>(null);
  const [nudged, setNudged] = useState(false);
  const nudgeTimerRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const shell = containerRef.current;
    const initialEl = shell?.querySelector(`[data-guide-target="${targetKey}"]`) as HTMLElement | null;
    if (initialEl && (targetKey === 'squad-keep-upgrade' || targetKey === 'armory-single-pull')) {
      initialEl.scrollIntoView({ block: 'center', behavior: 'auto' });
    }

    const measure = () => {
      const container = containerRef.current;
      if (!container) return;
      const shellRect = container.getBoundingClientRect();
      const el = container.querySelector(`[data-guide-target="${targetKey}"]`) as HTMLElement | null;
      if (!el) {
        setCutout(null);
        return;
      }
      const r = el.getBoundingClientRect();
      const pad = 7;
      const left = Math.max(0, r.left - shellRect.left - pad);
      const top = Math.max(0, r.top - shellRect.top - pad);
      const width = Math.min(shellRect.width - left, r.width + pad * 2);
      const height = Math.min(shellRect.height - top, r.height + pad * 2);
      setCutout({
        top,
        left,
        width,
        height,
        shellW: shellRect.width,
        shellH: shellRect.height,
      });
    };

    measure();
    const raf1 = requestAnimationFrame(measure);
    const raf2 = requestAnimationFrame(() => requestAnimationFrame(measure));
    const timer = window.setTimeout(measure, 120);

    const ro = typeof ResizeObserver !== 'undefined' && shell ? new ResizeObserver(measure) : null;
    if (ro && shell) ro.observe(shell);
    window.addEventListener('resize', measure);
    shell?.addEventListener('scroll', measure, true);

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
      ro?.disconnect();
      window.removeEventListener('resize', measure);
      shell?.removeEventListener('scroll', measure, true);
    };
  }, [containerRef, targetKey, activeTab, step]);

  useEffect(() => {
    return () => {
      if (nudgeTimerRef.current !== null) window.clearTimeout(nudgeTimerRef.current);
    };
  }, []);

  const triggerBlockedNudge = () => {
    hapticsEngine.trigger('light');
    setNudged(true);
    if (nudgeTimerRef.current !== null) window.clearTimeout(nudgeTimerRef.current);
    nudgeTimerRef.current = window.setTimeout(() => setNudged(false), 480);
  };

  const cutoutBottom = cutout ? cutout.top + cutout.height : 0;
  const cutoutRight = cutout ? cutout.left + cutout.width : 0;
  const targetCenterY = cutout ? cutout.top + cutout.height / 2 : 0;
  const placeCardAbove = cutout ? targetCenterY > cutout.shellH * 0.52 : false;

  // Position the prominent Commander Guide Card safely away from the highlighted button
  const cardStyle = cutout
    ? placeCardAbove
      ? { bottom: Math.min(cutout.shellH - 130, cutout.shellH - cutout.top + 66) }
      : { top: Math.min(cutout.shellH - 170, cutoutBottom + 66) }
    : { top: 96 };

  // Keep the floating "TAP HERE" badge centered over/under the cutout and clamped inside the shell width
  const pointerCenterX = cutout
    ? Math.max(58, Math.min(cutout.shellW - 58, cutout.left + cutout.width / 2))
    : 0;

  return (
    <div className="absolute inset-0 z-40 pointer-events-none select-none">
      {/* 4 Physical Blocking Scrim Rectangles: EVERY pixel outside the highlighted button is strictly locked! */}
      {cutout ? (
        <>
          <div
            onClick={triggerBlockedNudge}
            className={`absolute top-0 left-0 right-0 pointer-events-auto transition-colors duration-150 ${
              nudged ? 'bg-[#02060A]/60' : 'bg-[#02060A]/46'
            }`}
            style={{ height: cutout.top }}
          />
          <div
            onClick={triggerBlockedNudge}
            className={`absolute left-0 right-0 bottom-0 pointer-events-auto transition-colors duration-150 ${
              nudged ? 'bg-[#02060A]/60' : 'bg-[#02060A]/46'
            }`}
            style={{ top: cutoutBottom }}
          />
          <div
            onClick={triggerBlockedNudge}
            className={`absolute left-0 pointer-events-auto transition-colors duration-150 ${
              nudged ? 'bg-[#02060A]/60' : 'bg-[#02060A]/46'
            }`}
            style={{ top: cutout.top, width: cutout.left, height: cutout.height }}
          />
          <div
            onClick={triggerBlockedNudge}
            className={`absolute right-0 pointer-events-auto transition-colors duration-150 ${
              nudged ? 'bg-[#02060A]/60' : 'bg-[#02060A]/46'
            }`}
            style={{ top: cutout.top, left: cutoutRight, height: cutout.height }}
          />

          {/* Luminous Golden Spotlight Frame strictly hugging the ONLY clickable target */}
          <div
            aria-hidden="true"
            className={`absolute pointer-events-none rounded-xl border-[3px] transition-transform duration-150 ${
              nudged
                ? 'border-white scale-[1.06] shadow-[0_0_36px_rgba(254,240,138,1)]'
                : 'border-[#FDE047] shadow-[0_0_26px_rgba(250,204,21,0.85)] animate-pulse'
            }`}
            style={{
              top: cutout.top,
              left: cutout.left,
              width: cutout.width,
              height: cutout.height,
            }}
          />

          {/* Bold Bouncing Golden Arrow + Stenciled "TAP HERE / 点击这里" Callout pointing right at the target */}
          <div
            aria-hidden="true"
            className="absolute pointer-events-none flex flex-col items-center -translate-x-1/2 animate-bounce"
            style={
              placeCardAbove
                ? { left: pointerCenterX, top: Math.max(8, cutout.top - 48) }
                : { left: pointerCenterX, top: Math.min(cutout.shellH - 52, cutoutBottom + 8) }
            }
          >
            {placeCardAbove ? (
              <>
                <span className="px-2.5 py-0.5 bg-[#FACC15] border-2 border-[#090D0F] text-[#140C02] font-display font-black text-xs tracking-wider shadow-[0_3px_0_#090D0F] whitespace-nowrap">
                  {copy.battle.tutorialTapHere}
                </span>
                <ArrowDown className="w-6 h-6 text-[#FDE047] drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] stroke-[3]" />
              </>
            ) : (
              <>
                <ArrowUp className="w-6 h-6 text-[#FDE047] drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] stroke-[3]" />
                <span className="px-2.5 py-0.5 bg-[#FACC15] border-2 border-[#090D0F] text-[#140C02] font-display font-black text-xs tracking-wider shadow-[0_3px_0_#090D0F] whitespace-nowrap">
                  {copy.battle.tutorialTapHere}
                </span>
              </>
            )}
          </div>
        </>
      ) : (
        <div
          onClick={triggerBlockedNudge}
          className="absolute inset-0 bg-[#02060A]/46 pointer-events-auto"
        />
      )}

      {/* High-Contrast Commander Guide Card (positioned safely away from the target cutout) */}
      <div
        className={`pointer-events-auto absolute inset-x-3 z-50 transition-transform duration-150 ${
          nudged ? 'scale-[1.03] brightness-125' : 'scale-100'
        }`}
        style={cardStyle}
      >
        <div className="bg-[#141E24]/98 border-2 border-[#FACC15] iron-chamfer-sm p-3 shadow-[0_0_32px_rgba(250,204,21,0.4)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 bg-[#FACC15] text-[#140D03] font-display font-black text-[11px] tracking-wider uppercase leading-none shrink-0">
                {copy.metaGuide.badge} · {stepIdx + 1}/4
              </span>
              <div className="flex items-center gap-1" aria-hidden="true">
                {[0, 1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 w-4 transition-colors ${
                      idx <= stepIdx ? 'bg-[#FACC15]' : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                audioEngine.play('click');
                onSkip();
              }}
              className="comic-btn-steel px-2 py-0.5 text-[10.5px] font-bold flex items-center gap-0.5 shrink-0 cursor-pointer text-slate-300"
            >
              <span>{copy.metaGuide.skip}</span>
              <X className="w-3 h-3" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="text-xs font-extrabold text-[#FFE588] leading-tight">
                {info.title}
              </div>
              <p className="text-[12.5px] font-bold text-[#FFF9DB] leading-snug">
                {info.desc}
              </p>
            </div>

            {!alreadyOnTargetTab && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  hapticsEngine.trigger('medium');
                  onAction(step);
                }}
                className="comic-btn-hazard px-4 py-2 text-[11px] font-black whitespace-nowrap flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <span>{info.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
