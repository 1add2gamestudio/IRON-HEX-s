import { Check, Lock, X } from 'lucide-react';
import { formatStageCode, STAGES } from '../data/stages';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { SaveData } from '../types/game';
import { CrystalIcon } from './ComicIcons';

interface StageMapModalProps {
  save: SaveData;
  copy: GameCopy;
  onSelectStage: (stageId: number) => void;
  onClose: () => void;
}

export function StageMapModal({ save, copy, onSelectStage, onClose }: StageMapModalProps) {
  return (
    <div className="absolute inset-0 z-40 bg-black/80 flex items-center justify-center p-3 safe-pt safe-pb">
      <div className="comic-panel-brass rounded-2xl w-full max-w-[390px] max-h-[82vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold text-amber-300 tracking-wide">
            {copy.lobby.selectStage} (1-1 ~ 4-5)
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="comic-btn-steel w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          {[0, 1, 2, 3].map((zoneIdx) => {
            const zoneStages = STAGES.filter((s) => s.zoneIndex === zoneIdx);
            return (
              <div key={zoneIdx} className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-200">{copy.zones[zoneIdx]}</span>
                  <span className="text-slate-400">{copy.topologies[zoneStages[0].topology]}</span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {zoneStages.map((s) => {
                    const unlocked = s.id <= save.highestClearedStage + 1;
                    const cleared = s.id <= save.highestClearedStage;
                    const selected = s.id === save.selectedStage;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          audioEngine.play('click');
                          hapticsEngine.trigger('selection');
                          onSelectStage(s.id);
                          onClose();
                        }}
                        className={`relative py-2.5 rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 tabular-nums cursor-pointer ${
                          selected
                            ? 'bg-amber-400 text-[#090D0F] border-[#090D0F] font-extrabold'
                            : cleared
                              ? 'bg-[#1D3226] text-emerald-200 border-emerald-500/60'
                              : unlocked
                                ? 'bg-[#1D262B] text-white border-amber-400/50'
                                : 'bg-[#11171A] text-slate-600 border-white/5 cursor-not-allowed'
                        }`}
                      >
                        <span className="font-display text-sm font-bold leading-none">
                          {formatStageCode(s)}
                        </span>
                        {cleared ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : !unlocked ? (
                          <Lock className="w-3 h-3" />
                        ) : (
                          <span className="flex items-center text-[9px] text-cyan-300">
                            <CrystalIcon className="w-2.5 h-2.5 mr-0.5" />
                            {s.firstClearCrystals}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
