import { useEffect, useRef, useState } from 'react';
import { Music, Vibrate, Volume2, X } from 'lucide-react';
import type { GameCopy } from '../i18n/en';
import { audioEngine, type AudioScene, type SoundEffect } from '../platform/audio';
import { hapticsEngine, type HapticStrength } from '../platform/haptics';
import type { AudioTheme, Locale, SaveData } from '../types/game';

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

const AUDIO_THEME_LIST: readonly AudioTheme[] = ['foundry', 'jazz', 'synth'];
const PREVIEW_SCENES: readonly AudioScene[] = ['lobby', 'battle', 'overclock'];
const PREVIEW_SFX: readonly Extract<SoundEffect, 'flip' | 'coin' | 'boom' | 'legendary' | 'victory'>[] = [
  'flip',
  'coin',
  'boom',
  'legendary',
  'victory',
];
const PREVIEW_HAPTICS: readonly Extract<HapticStrength, 'selection' | 'heavy' | 'warning' | 'celebration'>[] = [
  'selection',
  'heavy',
  'warning',
  'celebration',
];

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
  const [previewScene, setPreviewScene] = useState<AudioScene>(() => audioEngine.getScene());
  const launchingBattleRef = useRef(false);

  useEffect(() => {
    return () => {
      if (!launchingBattleRef.current) {
        audioEngine.setScene('lobby');
      }
    };
  }, []);

  const handleSelectTheme = (themeId: AudioTheme) => {
    audioEngine.unlock();
    audioEngine.applySettings({ ...save.settings, audioTheme: themeId });
    onUpdateSettings({ audioTheme: themeId });
    hapticsEngine.trigger('selection');
    audioEngine.play('flip');
  };

  const handlePreviewScene = (scene: AudioScene) => {
    audioEngine.unlock();
    audioEngine.setScene(scene);
    setPreviewScene(scene);
    hapticsEngine.trigger('selection');
  };

  const handlePreviewSfx = (sfx: SoundEffect) => {
    audioEngine.unlock();
    const hapticMap: Partial<Record<SoundEffect, HapticStrength>> = {
      boom: 'heavy',
      legendary: 'celebration',
      victory: 'success',
      flip: 'medium',
      coin: 'light',
    };
    hapticsEngine.trigger(hapticMap[sfx] ?? 'light');
    audioEngine.play(sfx);
  };

  const handleTestHaptic = (tier: Extract<HapticStrength, 'selection' | 'heavy' | 'warning' | 'celebration'>) => {
    if (!save.settings.hapticsEnabled) return;
    audioEngine.unlock();
    hapticsEngine.trigger(tier);
    if (tier === 'selection') audioEngine.play('click');
    else if (tier === 'heavy') audioEngine.play('boom');
    else if (tier === 'warning') audioEngine.play('hit');
    else audioEngine.play('legendary');
  };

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

        {/* 3-Pack Music & SFX Theme Selector + Live Audition */}
        <div className="space-y-2 pt-2 border-t border-white/10">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <Music className="w-3.5 h-3.5" />
            <span>{copy.settings.audioThemeLabel}</span>
          </div>

          <div className="space-y-1.5">
            {AUDIO_THEME_LIST.map((themeId) => {
              const active = save.settings.audioTheme === themeId;
              const info = copy.settings.audioThemes[themeId];
              return (
                <button
                  key={themeId}
                  type="button"
                  onClick={() => handleSelectTheme(themeId)}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? 'comic-btn-hazard'
                      : 'game-gauge hover:brightness-115 text-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-extrabold leading-tight ${
                        active ? 'text-[#1A0C03]' : 'text-[#FFE59B]'
                      }`}
                    >
                      {info.name}
                    </div>
                    <div
                      className={`text-[10px] leading-snug mt-0.5 truncate ${
                        active ? 'text-[#3A1E08] font-semibold' : 'text-slate-300'
                      }`}
                    >
                      {info.desc}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] font-black px-1.5 py-0.5 rounded ${
                      active
                        ? 'bg-[#1A0C03]/20 text-[#1A0C03]'
                        : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {active ? '✓' : '♪'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Live BGM Scene & SFX Audition Bar */}
          <div className="game-gauge px-2.5 py-2 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-300 shrink-0">
                {copy.settings.previewSceneLabel}
              </span>
              <div className="grid grid-cols-3 gap-1 flex-1 max-w-[196px]">
                {PREVIEW_SCENES.map((sc) => {
                  const selected = previewScene === sc;
                  return (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => handlePreviewScene(sc)}
                      className={`py-1 px-1.5 rounded text-[10px] font-extrabold cursor-pointer transition-colors ${
                        selected
                          ? 'bg-amber-400 text-[#090D0F]'
                          : 'bg-[#0C1318] text-slate-300 border border-white/10 hover:border-amber-300/50'
                      }`}
                    >
                      {copy.settings.previewScenes[sc]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-bold text-slate-300 shrink-0 flex items-center gap-1">
                <Volume2 className="w-3 h-3 text-amber-300" />
                {copy.settings.previewSfxLabel}
              </span>
              <div className="flex items-center gap-1 flex-wrap justify-end">
                {PREVIEW_SFX.map((sfx) => (
                  <button
                    key={sfx}
                    type="button"
                    onClick={() => handlePreviewSfx(sfx)}
                    className="px-2 py-1 rounded text-[10px] font-bold bg-[#0C1318] text-amber-200 border border-amber-400/30 hover:bg-amber-400/15 active:translate-y-0.5 cursor-pointer"
                  >
                    {copy.settings.previewSfx[sfx]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Audio Sliders */}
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

          <div className="space-y-2">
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

            <div
              className={`game-gauge px-2.5 py-2 flex items-center justify-between gap-1.5 transition-opacity ${
                save.settings.hapticsEnabled ? 'opacity-100' : 'opacity-45'
              }`}
            >
              <span className="text-[10px] font-bold text-slate-300 shrink-0 flex items-center gap-1">
                <Vibrate className="w-3 h-3 text-emerald-300" />
                {copy.settings.previewHapticsLabel}
              </span>
              <div className="flex items-center gap-1 flex-wrap justify-end">
                {PREVIEW_HAPTICS.map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    disabled={!save.settings.hapticsEnabled}
                    onClick={() => handleTestHaptic(tier)}
                    className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                      save.settings.hapticsEnabled
                        ? 'bg-[#0C1318] text-emerald-200 border-emerald-400/35 hover:bg-emerald-400/15 active:translate-y-0.5 cursor-pointer'
                        : 'bg-[#0C1318] text-slate-500 border-white/10 cursor-not-allowed'
                    }`}
                  >
                    {copy.settings.previewHaptics[tier]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Replay Tutorial, Permanent Remove Ads & Reset Progress */}
        <div className="space-y-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              launchingBattleRef.current = true;
              onReplayTutorial();
              onClose();
            }}
            className="comic-btn-steel w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            {copy.settings.replayTutorial}
          </button>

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
