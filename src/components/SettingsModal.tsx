import { useState } from 'react';
import { X } from 'lucide-react';
import { FEATURES } from '../config/features';
import type { GameCopy } from '../i18n/en';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { Locale, SaveData } from '../types/game';

interface SettingsModalProps {
  save: SaveData;
  copy: GameCopy;
  onUpdateLocale: (locale: Locale) => void;
  onUpdateSettings: (patch: Partial<SaveData['settings']>) => void;
  onReplayTutorial: () => void;
  onBuyRemoveAds: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  save,
  copy,
  onUpdateLocale,
  onUpdateSettings,
  onReplayTutorial,
  onBuyRemoveAds,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4 safe-pt safe-pb">
      <div className="comic-panel-brass rounded-2xl w-full max-w-[360px] max-h-[84vh] overflow-y-auto p-4 space-y-3.5">
        <div className="flex items-center justify-between pb-2 border-b border-white/10">
          <h2 className="font-display text-xl font-extrabold text-amber-300">
            {copy.settings.title}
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

        {/* Language Switcher */}
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-200">{copy.settings.language}</span>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0D1418] border border-white/10">
            {(['zh', 'en'] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  onUpdateLocale(loc);
                }}
                className={`px-3 py-1 rounded font-bold cursor-pointer ${
                  save.locale === loc ? 'bg-amber-400 text-[#090D0F]' : 'text-slate-400'
                }`}
              >
                {loc === 'zh' ? '简体中文' : 'English'}
              </button>
            ))}
          </div>
        </div>

        {/* Audio & Haptics Controls */}
        <div className="space-y-3 text-xs pt-2 border-t border-white/10">
          <label className="block space-y-1">
            <div className="flex justify-between text-slate-300">
              <span>{copy.settings.sfxVolume}</span>
              <span className="font-mono tabular-nums">{Math.round(save.settings.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={save.settings.sfxVolume}
              onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-slate-300">
              <span>{copy.settings.bgmVolume}</span>
              <span className="font-mono tabular-nums">{Math.round(save.settings.bgmVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={save.settings.bgmVolume}
              onChange={(e) => onUpdateSettings({ bgmVolume: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </label>

          <div className="flex items-center justify-between pt-1">
            <span className="text-slate-200">{copy.settings.muteAll}</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ muted: !save.settings.muted })}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                save.settings.muted ? 'bg-rose-600 text-white' : 'comic-btn-steel'
              }`}
            >
              {save.settings.muted ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-200">{copy.settings.haptics}</span>
            <button
              type="button"
              onClick={() => {
                const nextEnabled = !save.settings.hapticsEnabled;
                onUpdateSettings({ hapticsEnabled: nextEnabled });
                if (nextEnabled) {
                  hapticsEngine.setEnabled(true);
                  hapticsEngine.trigger('medium');
                }
              }}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                save.settings.hapticsEnabled ? 'bg-emerald-600 text-white' : 'comic-btn-steel'
              }`}
            >
              {save.settings.hapticsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Replay Tutorial, Optional Remove Ads & Reset Progress */}
        <div className="space-y-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              onReplayTutorial();
              onClose();
            }}
            className="comic-btn-steel w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            {copy.settings.replayTutorial}
          </button>

          {FEATURES.ENABLE_IAP && FEATURES.ENABLE_ADS && (
            <button
              type="button"
              disabled={save.noAdsPurchased}
              onClick={onBuyRemoveAds}
              className={`w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                save.noAdsPurchased
                  ? 'comic-btn-stamped cursor-default'
                  : 'comic-btn-hazard'
              }`}
            >
              <span className="relative z-10">
                {save.noAdsPurchased ? copy.settings.removeAdsOwned : copy.settings.removeAds}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              if (!confirmReset) {
                setConfirmReset(true);
                return;
              }
              onResetProgress();
              onClose();
            }}
            className={`w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              confirmReset
                ? 'bg-rose-700 hover:bg-rose-600 text-white border-2 border-rose-300 shadow-[0_3px_0_#05080a]'
                : 'comic-btn-steel text-rose-300'
            }`}
          >
            {confirmReset ? copy.settings.resetProgressConfirm : copy.settings.resetProgress}
          </button>
        </div>
      </div>
    </div>
  );
}
