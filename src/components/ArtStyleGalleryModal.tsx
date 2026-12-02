import { ChevronLeft, ChevronRight, Eye, X } from 'lucide-react';
import { useState } from 'react';
import style01Url from '../assets/images/art_style_01_fantasy_1796097315207.jpg';
import style02Url from '../assets/images/art_style_02_lowpoly_1796097319180.jpg';
import style03Url from '../assets/images/art_style_03_inkwash_1796097320687.jpg';
import style04Url from '../assets/images/art_style_04_cyberpunk_1796097323276.jpg';
import style05Url from '../assets/images/art_style_05_ghibli_1796097324765.jpg';
import style06Url from '../assets/images/art_style_06_dieselpunk_1796097325367.jpg';
import { audioEngine } from '../platform/audio';
import { hapticsEngine } from '../platform/haptics';
import type { Locale } from '../types/game';

interface ArtStyleEntry {
  id: string;
  code: string;
  image: string;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  tagZh: string;
  tagEn: string;
  isCurrent?: boolean;
}

const ART_STYLES: ArtStyleEntry[] = [
  {
    id: 'style_01',
    code: '01',
    image: style01Url,
    nameZh: '欧美卡通奇幻',
    nameEn: 'Cartoon Fantasy',
    descZh: '明快饱和手绘质感，碧海绿岛、蓝红阵营辨识度极高，休闲商业化亲和力强。',
    descEn: 'Vibrant painterly fantasy over sunlit turquoise seas with ultra-clear team readability.',
    tagZh: '明快奇幻',
    tagEn: 'Vibrant',
  },
  {
    id: 'style_02',
    code: '02',
    image: style02Url,
    nameZh: '低多边形微缩沙盘',
    nameEn: 'Low-Poly Diorama',
    descZh: '3D 几何积木微缩模型风格，马卡龙撞色与柔和光影，极简轻盈、清爽耐看。',
    descEn: 'Tactile 3D low-poly miniature island with pastel contrast and crisp architectural lighting.',
    tagZh: '几何低模',
    tagEn: 'Low-Poly',
  },
  {
    id: 'style_03',
    code: '03',
    image: style03Url,
    nameZh: '新国风青绿水墨',
    nameEn: 'Ink-Wash Shanshui',
    descZh: '青绿山水云海浮岛 × 铜木机关甲胄，金箔描边与宣纸墨韵，极具东方差异化。',
    descEn: 'Mineral blue-green ink archipelago floating above misty rivers with clockwork automata.',
    tagZh: '国风山水',
    tagEn: 'Ink-Wash',
  },
  {
    id: 'style_04',
    code: '04',
    image: style04Url,
    nameZh: '赛博霓虹机甲',
    nameEn: 'Cyberpunk Neon',
    descZh: '暗黑金属蜂巢电路海 + 青红霓虹激光交火，科幻机甲冲击力与未来战术感拉满。',
    descEn: 'High-contrast obsidian hex grid with electric cyan & crimson mech laser combat.',
    tagZh: '科幻霓虹',
    tagEn: 'Sci-Fi',
  },
  {
    id: 'style_05',
    code: '05',
    image: style05Url,
    nameZh: '手绘水彩天空岛',
    nameEn: 'Sky Watercolor',
    descZh: '暖色水彩手绘云端浮空岛，风车、草地与琥珀晶矿，童话冒险与治愈氛围十足。',
    descEn: 'Warm hand-painted gouache floating sky-island drifting above golden cumulus clouds.',
    tagZh: '暖色绘本',
    tagEn: 'Storybook',
  },
  {
    id: 'style_06',
    code: '06',
    image: style06Url,
    nameZh: '黑暗柴油朋克美漫',
    nameEn: 'Grimdark Dieselpunk',
    descZh: '战锤重工业废土 × 粗黑美漫墨线与铁海熔炉，冷硬厚重、末日求生史诗感。',
    descEn: 'Warhammer-inspired heavy steel dieselpunk with bold comic ink outlines & petrol seas.',
    tagZh: '当前采用',
    tagEn: 'Current',
    isCurrent: true,
  },
];

interface ArtStyleGalleryModalProps {
  locale: Locale;
  onClose: () => void;
}

export function ArtStyleGalleryModal({ locale, onClose }: ArtStyleGalleryModalProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const isZh = locale === 'zh';
  const activeStyle = selectedIdx !== null ? ART_STYLES[selectedIdx] : null;

  const stepSelection = (dir: -1 | 1) => {
    if (selectedIdx === null) return;
    audioEngine.play('click');
    hapticsEngine.trigger('light');
    setSelectedIdx((selectedIdx + dir + ART_STYLES.length) % ART_STYLES.length);
  };

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-40 bg-black/84 flex items-center justify-center p-3 safe-pt safe-pb"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="comic-panel-brass rounded-2xl w-full max-w-[405px] max-h-[82vh] flex flex-col overflow-hidden"
      >
        {/* Balanced 3-Column Header with Top-Right Close Button */}
        <div className="px-3 py-2.5 border-b border-white/10 grid grid-cols-[2rem_1fr_2rem] items-center gap-2">
          <span aria-hidden="true" className="w-8 h-8" />
          <div className="text-center min-w-0">
            <h2 className="font-display text-lg font-black tracking-wide text-[#FFE59B] comic-text-stroke truncate">
              {isZh ? '6 种美术风格方案' : '6 Art Style Concepts'}
            </h2>
            <p className="text-[10px] text-slate-300 leading-tight truncate">
              {isZh ? '点击任意方案可全屏放大对比' : 'Tap any concept to inspect fullscreen'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              audioEngine.play('click');
              onClose();
            }}
            aria-label="Close"
            className="comic-btn-steel w-8 h-8 flex items-center justify-center justify-self-end shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Column Visual Showcase Grid */}
        <div className="p-3 overflow-y-auto grid grid-cols-2 gap-2.5">
          {ART_STYLES.map((style, idx) => (
            <button
              key={style.id}
              type="button"
              onClick={() => {
                audioEngine.play('click');
                hapticsEngine.trigger('light');
                setSelectedIdx(idx);
              }}
              className={`group game-gauge p-1.5 flex flex-col text-left cursor-pointer transition-transform duration-100 hover:brightness-110 active:scale-[0.98] ${
                style.isCurrent ? 'ring-1 ring-amber-400/80' : ''
              }`}
            >
              <div className="relative w-full aspect-[3/4] overflow-hidden rounded-[3px] border border-white/15 bg-[#0A1015]">
                <img
                  src={style.image}
                  alt={isZh ? style.nameZh : style.nameEn}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/80 border border-amber-300/60 font-mono text-[10px] font-black text-amber-200">
                  #{style.code}
                </span>
                <span
                  className={`absolute top-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-black border ${
                    style.isCurrent
                      ? 'bg-emerald-700/90 border-emerald-300 text-emerald-100'
                      : 'bg-slate-900/80 border-white/20 text-slate-200'
                  }`}
                >
                  {isZh ? style.tagZh : style.tagEn}
                </span>
                <span className="absolute bottom-1 right-1 w-5 h-5 rounded bg-black/75 border border-white/25 flex items-center justify-center text-amber-200">
                  <Eye className="w-3 h-3" />
                </span>
              </div>

              <div className="pt-1.5 px-0.5 space-y-0.5">
                <div className="text-[11.5px] font-extrabold text-[#FFE59B] comic-text-stroke leading-tight truncate">
                  {style.code}. {isZh ? style.nameZh : style.nameEn}
                </div>
                <p className="text-[9.5px] text-slate-300 leading-snug line-clamp-2">
                  {isZh ? style.descZh : style.descEn}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Fullscreen Lightbox Inspection with Prev/Next Switcher */}
      {activeStyle && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setSelectedIdx(null);
          }}
          className="fixed inset-0 z-50 bg-black/94 flex items-center justify-center p-3 safe-pt safe-pb"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="comic-panel-brass rounded-2xl w-full max-w-[395px] p-3 space-y-2.5 animate-pod-slam"
          >
            <div className="grid grid-cols-[2rem_1fr_2rem] items-center gap-2">
              <span className="font-mono text-xs font-black text-amber-300">
                #{activeStyle.code}
              </span>
              <div className="text-center min-w-0">
                <div className="font-display text-lg font-black text-[#FFE59B] comic-text-stroke truncate leading-tight">
                  {isZh ? activeStyle.nameZh : activeStyle.nameEn}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioEngine.play('click');
                  setSelectedIdx(null);
                }}
                aria-label="Close Preview"
                className="comic-btn-steel w-8 h-8 flex items-center justify-center justify-self-end shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative game-gauge p-[4px]">
              <img
                src={activeStyle.image}
                alt={isZh ? activeStyle.nameZh : activeStyle.nameEn}
                referrerPolicy="no-referrer"
                className="w-full max-h-[62vh] object-contain rounded-[2px] bg-[#070B0E] select-none"
              />
              <button
                type="button"
                onClick={() => stepSelection(-1)}
                aria-label="Previous Style"
                className="comic-btn-steel !absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => stepSelection(1)}
                aria-label="Next Style"
                className="comic-btn-steel !absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <p className="text-[11.5px] text-slate-200 leading-relaxed text-center px-1">
              {isZh ? activeStyle.descZh : activeStyle.descEn}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
