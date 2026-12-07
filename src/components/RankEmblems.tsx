import { useId } from 'react';
import { getUnitRankLabel } from '../data/units';
import type { Rarity, UnitRank } from '../types/game';

interface UnitRankCrestProps {
  rarity: Rarity;
  rank: UnitRank;
  /** Rendered width in px (aspect ratio is 76:54) */
  size?: number;
  className?: string;
}

interface CrestPalette {
  starTop: string;
  starMid: string;
  starBot: string;
  starInnerHighlight: string;
  wingLight: string;
  wingMid: string;
  wingDark: string;
  laurelLight: string;
  laurelDark: string;
  outerStroke: string;
  textTop: string;
  textBot: string;
  textStroke: string;
  glowColor: string;
}

const CREST_PALETTES: Record<Rarity, CrestPalette> = {
  common: {
    starTop: '#F8FAFC',
    starMid: '#CBD5E1',
    starBot: '#64748B',
    starInnerHighlight: '#FFFFFF',
    wingLight: '#E2E8F0',
    wingMid: '#94A3B8',
    wingDark: '#475569',
    laurelLight: '#64748B',
    laurelDark: '#1E293B',
    outerStroke: '#0F172A',
    textTop: '#FFFFFF',
    textBot: '#E2E8F0',
    textStroke: '#1E293B',
    glowColor: 'rgba(226, 232, 240, 0.55)',
  },
  rare: {
    starTop: '#E0F7FF',
    starMid: '#38BDF8',
    starBot: '#0284C7',
    starInnerHighlight: '#F0F9FF',
    wingLight: '#BAE6FD',
    wingMid: '#0EA5E9',
    wingDark: '#0369A1',
    laurelLight: '#0284C7',
    laurelDark: '#082F49',
    outerStroke: '#082032',
    textTop: '#FFFFFF',
    textBot: '#E0F2FE',
    textStroke: '#0A3152',
    glowColor: 'rgba(56, 189, 248, 0.65)',
  },
  epic: {
    starTop: '#FAF5FF',
    starMid: '#C084FC',
    starBot: '#7E22CE',
    starInnerHighlight: '#FDF4FF',
    wingLight: '#E9D5FF',
    wingMid: '#A855F7',
    wingDark: '#6B21A8',
    laurelLight: '#9333EA',
    laurelDark: '#3B0764',
    outerStroke: '#24053D',
    textTop: '#FFFFFF',
    textBot: '#F3E8FF',
    textStroke: '#3B0764',
    glowColor: 'rgba(192, 132, 252, 0.72)',
  },
  legendary: {
    starTop: '#FFF9B0',
    starMid: '#FCD31D',
    starBot: '#D97706',
    starInnerHighlight: '#FFFBEB',
    wingLight: '#FDE047',
    wingMid: '#F59E0B',
    wingDark: '#B45309',
    laurelLight: '#D97706',
    laurelDark: '#7C2D12',
    outerStroke: '#542004',
    textTop: '#FFFFFF',
    textBot: '#FEF3C7',
    textStroke: '#6B2B06',
    glowColor: 'rgba(250, 204, 21, 0.85)',
  },
};

/**
 * Winged 5-pointed star unit rank emblem matching the chunky gilded S / SS / SSS crest style,
 * extended cohesively across C/C+/C++, B/B+/B++, A/A+/A++, and S/SS/SSS.
 */
export function UnitRankCrestSvg({
  rarity,
  rank,
  size = 34,
  className = '',
}: UnitRankCrestProps) {
  const uid = useId().replace(/:/g, '');
  const pal = CREST_PALETTES[rarity];
  const label = getUnitRankLabel(rarity, rank);
  const height = Math.round((size * 54) / 76);

  // Wing spread scales gently with rarity and promotion rank (0 -> 1 -> 2)
  const tierPower =
    (rarity === 'legendary' ? 2 : rarity === 'epic' ? 1.5 : rarity === 'rare' ? 1 : 0.6) +
    rank * 0.65;
  const hasTripleWing = rank >= 2 || (rarity === 'legendary' && rank >= 1);
  const hasRadiantAura = rank === 2;

  // Typography metrics tailored so 1-char (S), 2-char (SS / A+), and 3-char (SSS / A++) sit boldly across the star
  const charCount = label.length;
  const fontSize = charCount === 1 ? 30 : charCount === 2 ? 25.5 : 21;
  const letterSpacing = charCount === 1 ? '0' : charCount === 2 ? '-1.6px' : '-2.2px';
  const textY = charCount === 1 ? 37.5 : charCount === 2 ? 36.2 : 34.8;
  const textStrokeWidth = charCount === 3 ? 5.2 : 5.8;

  const starGradId = `crestStar_${uid}`;
  const wingGradId = `crestWing_${uid}`;
  const laurelGradId = `crestLaurel_${uid}`;
  const textGradId = `crestText_${uid}`;

  // Subtle horizontal wing reach based on tierPower
  const topWingOut = Math.min(3.5, Math.max(0, (tierPower - 1) * 1.4));

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 76 54"
      className={`shrink-0 overflow-visible select-none ${className}`}
      style={{
        filter: hasRadiantAura
          ? `drop-shadow(0 0 4px ${pal.glowColor}) drop-shadow(0 1.8px 1.6px rgba(0,0,0,0.9))`
          : 'drop-shadow(0 1.8px 1.5px rgba(0,0,0,0.9))',
      }}
      aria-label={label}
    >
      <defs>
        <linearGradient id={starGradId} x1="25%" y1="6%" x2="72%" y2="96%">
          <stop offset="0%" stopColor={pal.starTop} />
          <stop offset="48%" stopColor={pal.starMid} />
          <stop offset="100%" stopColor={pal.starBot} />
        </linearGradient>
        <linearGradient id={wingGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={pal.wingLight} />
          <stop offset="56%" stopColor={pal.wingMid} />
          <stop offset="100%" stopColor={pal.wingDark} />
        </linearGradient>
        <linearGradient id={laurelGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={pal.laurelLight} />
          <stop offset="100%" stopColor={pal.laurelDark} />
        </linearGradient>
        <linearGradient id={textGradId} x1="0%" y1="12%" x2="0%" y2="92%">
          <stop offset="0%" stopColor={pal.textTop} />
          <stop offset="100%" stopColor={pal.textBot} />
        </linearGradient>
      </defs>

      {/* LAYER 1: Lower Curved Bronze/Accent Laurel Feathers flanking bottom star points */}
      <g stroke={pal.outerStroke} strokeWidth="2.1" strokeLinejoin="round">
        <path
          d="M27,45.5 C21,49.5 14.5,46.5 12.2,40.5 C16.8,41.6 21.8,41.2 26.2,39.5 Z"
          fill={`url(#${laurelGradId})`}
        />
        <path
          d="M49,45.5 C55,49.5 61.5,46.5 63.8,40.5 C59.2,41.6 54.2,41.2 49.8,39.5 Z"
          fill={`url(#${laurelGradId})`}
        />
        {/* Extra inner bronze petal for rank 1+ */}
        {rank >= 1 && (
          <>
            <path
              d="M35.5,45.2 C31.5,49.2 26.8,49.8 23.5,46.8 C27.8,45.6 31.2,44.2 34.4,42.5 Z"
              fill={`url(#${laurelGradId})`}
            />
            <path
              d="M40.5,45.2 C44.5,49.2 49.2,49.8 52.5,46.8 C48.2,45.6 44.8,44.2 41.6,42.5 Z"
              fill={`url(#${laurelGradId})`}
            />
          </>
        )}
      </g>

      {/* LAYER 2: Symmetrical Stepped Flared Wing Blades (matches reference S/SS/SSS silhouette) */}
      <g stroke={pal.outerStroke} strokeWidth="2.2" strokeLinejoin="round">
        {/* Left Upper Stepped Wing Blade */}
        <path
          d={`M29,16.5 L${5.5 - topWingOut},12.2 L${9.5 - topWingOut * 0.6},22.5 L25,24.8 Z`}
          fill={`url(#${wingGradId})`}
        />
        {/* Right Upper Stepped Wing Blade */}
        <path
          d={`M47,16.5 L${70.5 + topWingOut},12.2 L${66.5 + topWingOut * 0.6},22.5 L51,24.8 Z`}
          fill={`url(#${wingGradId})`}
        />

        {/* Shoulder Rivet / Wing Notch Accents (visible just beside upper star arms in reference) */}
        <path
          d="M21.5,14.8 L24.5,12.2 L27.5,17.2 L23.2,18.2 Z"
          fill={pal.wingMid}
          strokeWidth="1.6"
        />
        <path
          d="M54.5,14.8 L51.5,12.2 L48.5,17.2 L52.8,18.2 Z"
          fill={pal.wingMid}
          strokeWidth="1.6"
        />

        {/* Left & Right Mid-Lower Wing Blades */}
        <path
          d={`M25,26.8 L${9.5 - topWingOut * 0.5},27.2 L${13.5 - topWingOut * 0.3},36.2 L26.5,34.8 Z`}
          fill={`url(#${wingGradId})`}
        />
        <path
          d={`M51,26.8 L${66.5 + topWingOut * 0.5},27.2 L${62.5 + topWingOut * 0.3},36.2 L49.5,34.8 Z`}
          fill={`url(#${wingGradId})`}
        />

        {/* Optional Third Lower Swept Pinion Feather for Higher Ranks (SS / SSS / A++ / B++ / C++) */}
        {hasTripleWing && (
          <>
            <path
              d="M24.2,34.4 L13.8,36.8 L17.6,43.2 L27.2,40.4 Z"
              fill={pal.wingDark}
              strokeWidth="1.9"
            />
            <path
              d="M51.8,34.4 L62.2,36.8 L58.4,43.2 L48.8,40.4 Z"
              fill={pal.wingDark}
              strokeWidth="1.9"
            />
          </>
        )}
      </g>

      {/* LAYER 3: Sculpted Chunky 5-Pointed Star Centerpiece */}
      <g>
        <path
          d="M38,3.2 L45.3,16.8 L60.6,19.1 L49.6,30.1 L52.2,45.6 L38,38.4 L23.8,45.6 L26.4,30.1 L15.4,19.1 L30.7,16.8 Z"
          fill={`url(#${starGradId})`}
          stroke={pal.outerStroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Inner Faceted Bevel Highlight for crisp glossy-metal depth */}
        <path
          d="M38,7.4 L43.4,18.2 L55.2,20 L46.6,28.5 L48.6,40.4 L38,34.8 L27.4,40.4 L29.4,28.5 L20.8,20 L32.6,18.2 Z"
          fill="none"
          stroke={pal.starInnerHighlight}
          strokeOpacity="0.62"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Upper Specular Glint on top star spike */}
        <polygon
          points="38,5.8 41.2,14.5 38,16.2 34.8,14.5"
          fill={pal.starInnerHighlight}
          opacity="0.52"
        />
      </g>

      {/* LAYER 4: Bold Italicized Cream-White Rank Typography with Thick Warm Contour */}
      <g transform="skewX(-10) translate(5.2, 0)">
        {/* Hard lower drop bevel for 3D embossed letter weight */}
        <text
          x="38"
          y={textY + 1.8}
          textAnchor="middle"
          fontFamily="'DIN Condensed', 'Arial Narrow', 'Roboto Condensed', 'Impact', 'Arial Black', sans-serif"
          fontWeight="900"
          fontSize={fontSize}
          letterSpacing={letterSpacing}
          fill={pal.outerStroke}
          stroke={pal.outerStroke}
          strokeWidth={textStrokeWidth}
          strokeLinejoin="round"
          paintOrder="stroke fill"
        >
          {label}
        </text>
        {/* Crisp foreground letter with warm dark contour */}
        <text
          x="38"
          y={textY}
          textAnchor="middle"
          fontFamily="'DIN Condensed', 'Arial Narrow', 'Roboto Condensed', 'Impact', 'Arial Black', sans-serif"
          fontWeight="900"
          fontSize={fontSize}
          letterSpacing={letterSpacing}
          fill={`url(#${textGradId})`}
          stroke={pal.textStroke}
          strokeWidth={textStrokeWidth}
          strokeLinejoin="round"
          paintOrder="stroke fill"
        >
          {label}
        </text>
      </g>
    </svg>
  );
}

interface RankMedalProps {
  rankIndex: number;
  size?: number;
  locked?: boolean;
  className?: string;
}

/**
 * Prestige-grade forged dieselpunk military rank medals across all 5 ranks:
 * 0: Scrapper (Riveted Steel Hex Plate & Cog)
 * 1: Iron Guard (Crossed Bayonets + Cobalt Faceted Heater Shield)
 * 2: Brass Captain (Splayed Mechanical Brass Wings + Crimson Ribbon + Officer Star)
 * 3: Foundry Lord (Crossed War-Axes + Royal Amethyst Eagle Wings + Gear Crown + Plasma Core)
 * 4: Ash Sovereign (Supreme Triple-Tiered Molten Gold Wings + Sunburst Crown + Halberds + Crimson Tassel Ribbon + Solar Reactor)
 */
export function RankMedalSvg({
  rankIndex,
  size = 44,
  locked = false,
  className = '',
}: RankMedalProps) {
  const uid = useId().replace(/:/g, '');
  const tier = Math.min(4, Math.max(0, Math.floor(rankIndex)));

  const gRim = `rmRim_${uid}`;
  const gFace = `rmFace_${uid}`;
  const gFaceDark = `rmFaceD_${uid}`;
  const gWing = `rmWing_${uid}`;
  const gSteel = `rmSteel_${uid}`;
  const gCore = `rmCore_${uid}`;
  const gRibbon = `rmRib_${uid}`;

  const tierShadow =
    locked
      ? 'drop-shadow(0 2px 2px rgba(0,0,0,0.85))'
      : tier === 4
        ? 'drop-shadow(0 0 6px rgba(250, 204, 21, 0.72)) drop-shadow(0 2.5px 3px rgba(0,0,0,0.92))'
        : tier === 3
          ? 'drop-shadow(0 0 5px rgba(192, 132, 252, 0.6)) drop-shadow(0 2.5px 3px rgba(0,0,0,0.92))'
          : tier === 2
            ? 'drop-shadow(0 0 4px rgba(245, 158, 11, 0.48)) drop-shadow(0 2px 2.5px rgba(0,0,0,0.9))'
            : 'drop-shadow(0 2px 2.5px rgba(0,0,0,0.9))';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      className={`shrink-0 overflow-visible select-none ${
        locked ? 'opacity-55 grayscale-[0.65]' : ''
      } ${className}`}
      style={{ filter: tierShadow }}
      aria-hidden="true"
    >
      <defs>
        {/* Shared Forged Steel Blade Gradient */}
        <linearGradient id={gSteel} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="48%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>

        {/* Crimson War Ribbon Gradient */}
        <linearGradient id={gRibbon} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#DC2626" />
          <stop offset="60%" stopColor="#991B1B" />
          <stop offset="100%" stopColor="#450A0A" />
        </linearGradient>

        {tier === 0 && (
          <>
            <linearGradient id={gRim} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#CBD5E1" />
              <stop offset="50%" stopColor="#64748B" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
            <linearGradient id={gFace} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
            <radialGradient id={gCore} cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="55%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#334155" />
            </radialGradient>
          </>
        )}

        {tier === 1 && (
          <>
            <linearGradient id={gRim} x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="45%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id={gFace} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1E4A7A" />
              <stop offset="100%" stopColor="#0B223C" />
            </linearGradient>
            <linearGradient id={gFaceDark} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#133357" />
              <stop offset="100%" stopColor="#071526" />
            </linearGradient>
            <radialGradient id={gCore} cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0284C7" />
            </radialGradient>
          </>
        )}

        {tier === 2 && (
          <>
            <linearGradient id={gRim} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#EAB308" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
            <linearGradient id={gWing} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>
            <linearGradient id={gFace} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3E2A14" />
              <stop offset="100%" stopColor="#17110A" />
            </linearGradient>
            <radialGradient id={gCore} cx="42%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="45%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#B45309" />
            </radialGradient>
          </>
        )}

        {tier === 3 && (
          <>
            <linearGradient id={gRim} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F3E8FF" />
              <stop offset="40%" stopColor="#C084FC" />
              <stop offset="100%" stopColor="#6B21A8" />
            </linearGradient>
            <linearGradient id={gWing} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="42%" stopColor="#C084FC" />
              <stop offset="100%" stopColor="#581C87" />
            </linearGradient>
            <linearGradient id={gFace} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#351654" />
              <stop offset="100%" stopColor="#120720" />
            </linearGradient>
            <radialGradient id={gCore} cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="40%" stopColor="#E879F9" />
              <stop offset="78%" stopColor="#9333EA" />
              <stop offset="100%" stopColor="#3B0764" />
            </radialGradient>
          </>
        )}

        {tier === 4 && (
          <>
            <linearGradient id={gRim} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="35%" stopColor="#FACC15" />
              <stop offset="75%" stopColor="#EA580C" />
              <stop offset="100%" stopColor="#7C2D12" />
            </linearGradient>
            <linearGradient id={gWing} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF9C4" />
              <stop offset="38%" stopColor="#FACC15" />
              <stop offset="76%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#7C2D12" />
            </linearGradient>
            <linearGradient id={gFace} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#6B140C" />
              <stop offset="55%" stopColor="#3B0B08" />
              <stop offset="100%" stopColor="#180404" />
            </linearGradient>
            <radialGradient id={gCore} cx="50%" cy="46%" r="56%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="32%" stopColor="#FEF08A" />
              <stop offset="68%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#991B1B" />
            </radialGradient>
          </>
        )}
      </defs>

      {/* ==================== RANK 0: SCRAPPER (Salvaged Iron Gear & Hex Plate) ==================== */}
      {tier === 0 && (
        <g stroke="#080B0E" strokeLinejoin="round">
          {/* Outer Heavy Industrial Gear Teeth Backing */}
          <path
            d="M42,8 L54,8 L56,16 L65,19 L72,14 L80,22 L75,29 L78,38 L86,40 L86,52 L78,54 L75,63 L80,70 L72,78 L65,73 L56,76 L54,84 L42,84 L40,76 L31,73 L24,78 L16,70 L21,63 L18,54 L10,52 L10,40 L18,38 L21,29 L16,22 L24,14 L31,19 L40,16 Z"
            fill="#334155"
            strokeWidth="2.8"
          />
          {/* Beveled Forged Hex Shield */}
          <polygon
            points="48,14 76,29 76,63 48,82 20,63 20,29"
            fill={`url(#${gRim})`}
            strokeWidth="3"
          />
          <polygon
            points="48,20 70,32 70,60 48,75 26,60 26,32"
            fill={`url(#${gFace})`}
            strokeWidth="2.2"
          />
          {/* Diagonal Metal Brushed Sheen */}
          <polygon
            points="48,20 70,32 70,44 26,56 26,32"
            fill="#FFFFFF"
            opacity="0.06"
            stroke="none"
          />
          {/* Single Heavy Steel Chevron */}
          <path
            d="M32,45 L48,57 L64,45 L64,53 L48,65 L32,53 Z"
            fill={`url(#${gRim})`}
            strokeWidth="2.2"
          />
          {/* Center Riveted Cog Hub */}
          <circle cx="48" cy="36" r="9.5" fill={`url(#${gCore})`} strokeWidth="2.2" />
          <circle cx="48" cy="36" r="3.8" fill="#1E293B" strokeWidth="1.6" />
          {/* 4 Corner Rivets */}
          <circle cx="31" cy="35" r="2.2" fill="#CBD5E1" strokeWidth="1.2" />
          <circle cx="65" cy="35" r="2.2" fill="#CBD5E1" strokeWidth="1.2" />
          <circle cx="31" cy="57" r="2.2" fill="#94A3B8" strokeWidth="1.2" />
          <circle cx="65" cy="57" r="2.2" fill="#94A3B8" strokeWidth="1.2" />
        </g>
      )}

      {/* ==================== RANK 1: IRON GUARD (Crossed Bayonets & Cobalt Heater Shield) ==================== */}
      {tier === 1 && (
        <g stroke="#070B10" strokeLinejoin="round">
          {/* Crossed Twin Steel Bayonets Behind Shield */}
          <g strokeWidth="2.4">
            <polygon points="12,12 22,14 80,72 72,80 14,22" fill={`url(#${gSteel})`} />
            <polygon points="84,12 74,14 16,72 24,80 82,22" fill={`url(#${gSteel})`} />
            {/* Crossguards */}
            <rect x="65" y="67" width="16" height="5" rx="1.5" transform="rotate(-45 73 69.5)" fill="#38BDF8" strokeWidth="2" />
            <rect x="15" y="67" width="16" height="5" rx="1.5" transform="rotate(45 23 69.5)" fill="#38BDF8" strokeWidth="2" />
          </g>

          {/* Angular Iron Shoulder Wingplates */}
          <polygon points="8,30 22,26 22,48 11,42" fill={`url(#${gRim})`} strokeWidth="2.4" />
          <polygon points="88,30 74,26 74,48 85,42" fill={`url(#${gRim})`} strokeWidth="2.4" />

          {/* Faceted Knightly Heater Shield */}
          <path
            d="M48,10 L76,20 L74,54 C72,68 61,79 48,87 C35,79 24,68 22,54 L20,20 Z"
            fill={`url(#${gRim})`}
            strokeWidth="3"
          />
          {/* Left & Right 3D Split Enamel Facets */}
          <path
            d="M48,16 L70,24 L68.5,52.5 C67,64 58,73.5 48,80 L48,16 Z"
            fill={`url(#${gFaceDark})`}
            strokeWidth="1.8"
          />
          <path
            d="M48,16 L26,24 L27.5,52.5 C29,64 38,73.5 48,80 L48,16 Z"
            fill={`url(#${gFace})`}
            strokeWidth="1.8"
          />

          {/* Top Diamond Boss Gem */}
          <polygon points="48,22 57,33 48,44 39,33" fill={`url(#${gCore})`} strokeWidth="2.2" />
          <polygon points="48,26 53,33 48,40 43,33" fill="#E0F2FE" opacity="0.7" stroke="none" />

          {/* Twin Glowing Ice-Cyan Chevrons */}
          <path
            d="M32,48 L48,59 L64,48 L64,55 L48,66 L32,55 Z"
            fill="#E0F2FE"
            strokeWidth="2.1"
          />
          <path
            d="M35,60 L48,69 L61,60 L61,66 L48,75 L35,66 Z"
            fill="#38BDF8"
            strokeWidth="2"
          />
        </g>
      )}

      {/* ==================== RANK 2: BRASS CAPTAIN (Mechanical Eagle Wings & War Ribbon) ==================== */}
      {tier === 2 && (
        <g stroke="#090704" strokeLinejoin="round">
          {/* Lower Crimson & Gold Notched War Ribbon */}
          <path d="M29,68 L48,74 L48,91 L36,85 L26,91 Z" fill={`url(#${gRibbon})`} strokeWidth="2.4" />
          <path d="M67,68 L48,74 L48,91 L60,85 L70,91 Z" fill={`url(#${gRibbon})`} strokeWidth="2.4" />
          <line x1="33" y1="71" x2="31" y2="87" stroke="#FDE047" strokeWidth="1.8" />
          <line x1="63" y1="71" x2="65" y2="87" stroke="#FDE047" strokeWidth="1.8" />

          {/* Splayed Mechanical Burnished-Brass Double Wings */}
          <g strokeWidth="2.3">
            {/* Left Wings */}
            <path d="M26,30 L4,18 L8,31 L24,38 Z" fill={`url(#${gWing})`} />
            <path d="M24,39 L7,34 L12,45 L25,47 Z" fill={`url(#${gWing})`} />
            <path d="M25,48 L13,48 L19,57 L29,55 Z" fill="#B45309" />
            {/* Right Wings */}
            <path d="M70,30 L92,18 L88,31 L72,38 Z" fill={`url(#${gWing})`} />
            <path d="M72,39 L89,34 L84,45 L71,47 Z" fill={`url(#${gWing})`} />
            <path d="M71,48 L83,48 L77,57 L67,55 Z" fill="#B45309" />
          </g>

          {/* Forged Brass Octagonal Crest Shield */}
          <polygon
            points="35,14 61,14 74,28 74,56 48,78 22,56 22,28"
            fill={`url(#${gRim})`}
            strokeWidth="3"
          />
          <polygon
            points="37.5,20 58.5,20 68,30.5 68,53.5 48,71 28,53.5 28,30.5"
            fill={`url(#${gFace})`}
            strokeWidth="2.1"
          />

          {/* Officer Apex Star */}
          <polygon
            points="48,19 51.2,26.8 59.6,27.5 53.2,32.8 55.2,41 48,36.6 40.8,41 42.8,32.8 36.4,27.5 44.8,26.8"
            fill={`url(#${gCore})`}
            strokeWidth="2"
          />

          {/* Triple Brass Commander Chevrons */}
          <path d="M33,44 L48,53 L63,44 L63,49.5 L48,58.5 L33,49.5 Z" fill="#FEF08A" strokeWidth="1.8" />
          <path d="M35,53 L48,61 L61,53 L61,58 L48,66 L35,58 Z" fill="#F59E0B" strokeWidth="1.8" />
          <circle cx="48" cy="11" r="4.5" fill={`url(#${gCore})`} strokeWidth="2" />
        </g>
      )}

      {/* ==================== RANK 3: FOUNDRY LORD (War-Axes, Amethyst Wings, Gear Crown & Plasma Core) ==================== */}
      {tier === 3 && (
        <g stroke="#0B0414" strokeLinejoin="round">
          {/* Crossed Industrial War-Axes */}
          <g strokeWidth="2.4">
            <line x1="17" y1="81" x2="77" y2="19" stroke="#CBD5E1" strokeWidth="4.6" strokeLinecap="round" />
            <line x1="79" y1="81" x2="19" y2="19" stroke="#CBD5E1" strokeWidth="4.6" strokeLinecap="round" />
            <path d="M72,11 C82,14 86,23 82,31 L71,24 Z" fill={`url(#${gSteel})`} />
            <path d="M24,11 C14,14 10,23 14,31 L25,24 Z" fill={`url(#${gSteel})`} />
          </g>

          {/* Sweeping Royal Amethyst-Gold Eagle Wings */}
          <g strokeWidth="2.2">
            {/* Left */}
            <path d="M27,31 L3,16 L8,30 L25,39 Z" fill={`url(#${gWing})`} />
            <path d="M24,40 L5,34 L11,47 L25,49 Z" fill={`url(#${gWing})`} />
            <path d="M25,50 L11,51 L18,62 L30,58 Z" fill="#7E22CE" />
            {/* Right */}
            <path d="M69,31 L93,16 L88,30 L71,39 Z" fill={`url(#${gWing})`} />
            <path d="M72,40 L91,34 L85,47 L71,49 Z" fill={`url(#${gWing})`} />
            <path d="M71,50 L85,51 L78,62 L66,58 Z" fill="#7E22CE" />
          </g>

          {/* Gilded Laurel Branches cupping lower shield */}
          <path
            d="M23,64 C26,76 36,84 48,88 C60,84 70,76 73,64"
            fill="none"
            stroke="#FDE047"
            strokeWidth="4.2"
            strokeLinecap="round"
          />

          {/* Forged Twin-Spike Crown at Apex */}
          <path
            d="M32,19 L36,7 L43,14 L48,5 L53,14 L60,7 L64,19 Z"
            fill="#FACC15"
            strokeWidth="2.3"
          />

          {/* Sculpted Obsidian & Amethyst Crest Shield */}
          <path
            d="M48,16 L73,25 L71,58 C69,70 59,79 48,86 C37,79 27,70 25,58 L23,25 Z"
            fill={`url(#${gRim})`}
            strokeWidth="3"
          />
          <path
            d="M48,22 L67,29 L65.5,56.5 C64,66 56.5,73.5 48,79 C39.5,73.5 32,66 30.5,56.5 L29,29 Z"
            fill={`url(#${gFace})`}
            strokeWidth="2.1"
          />

          {/* Machined Brass Ring + Radiant Amethyst Plasma Core */}
          <circle cx="48" cy="45" r="14.5" fill="#FACC15" strokeWidth="2.2" />
          <circle cx="48" cy="45" r="10.8" fill={`url(#${gCore})`} strokeWidth="1.8" />
          {/* 4-Point Star Gleam inside Plasma Core */}
          <path
            d="M48,34 L50.6,42.4 L59,45 L50.6,47.6 L48,56 L45.4,47.6 L37,45 L45.4,42.4 Z"
            fill="#FFFFFF"
            stroke="none"
          />

          {/* Lower Royal Chevrons */}
          <path d="M35,61 L48,70 L61,61 L61,66.5 L48,75.5 L35,66.5 Z" fill="#FDE047" strokeWidth="1.8" />
        </g>
      )}

      {/* ==================== RANK 4: ASH SOVEREIGN (Supreme Molten-Gold Grand Medallion) ==================== */}
      {tier === 4 && (
        <g stroke="#140502" strokeLinejoin="round">
          {/* Radiant Sovereign Outer Halo Ring */}
          <circle
            cx="48"
            cy="47"
            r="38"
            fill="none"
            stroke="#FDE047"
            strokeOpacity="0.48"
            strokeWidth="2.2"
            strokeDasharray="6 4"
          />

          {/* Twin-Tail Imperial Crimson Velvet War Ribbon with Gold Trim */}
          <path d="M27,68 L48,75 L48,94 L35,87 L23,94 Z" fill={`url(#${gRibbon})`} strokeWidth="2.4" />
          <path d="M69,68 L48,75 L48,94 L61,87 L73,94 Z" fill={`url(#${gRibbon})`} strokeWidth="2.4" />
          <path d="M31,72 L28,89 M65,72 L68,89" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />

          {/* Crossed Dreadnought Halberds */}
          <g strokeWidth="2.2">
            <line x1="15" y1="80" x2="81" y2="14" stroke="#FDE68A" strokeWidth="3.6" strokeLinecap="round" />
            <line x1="81" y1="80" x2="15" y2="14" stroke="#FDE68A" strokeWidth="3.6" strokeLinecap="round" />
            <polygon points="84,11 73,13 82,23" fill={`url(#${gSteel})`} />
            <polygon points="12,11 23,13 14,23" fill={`url(#${gSteel})`} />
          </g>

          {/* Triple-Tiered Blazing Molten-Gold Eagle Wings */}
          <g strokeWidth="2.2">
            {/* Left Triple Wings */}
            <path d="M28,28 L2,12 L7,28 L25,36 Z" fill={`url(#${gWing})`} />
            <path d="M25,37 L3,31 L9,45 L25,47 Z" fill={`url(#${gWing})`} />
            <path d="M25,48 L8,49 L15,61 L28,57 Z" fill={`url(#${gWing})`} />
            <path d="M27,57 L16,63 L23,71 L33,65 Z" fill="#B45309" />
            {/* Right Triple Wings */}
            <path d="M68,28 L94,12 L89,28 L71,36 Z" fill={`url(#${gWing})`} />
            <path d="M71,37 L93,31 L87,45 L71,47 Z" fill={`url(#${gWing})`} />
            <path d="M71,48 L88,49 L81,61 L68,57 Z" fill={`url(#${gWing})`} />
            <path d="M69,57 L80,63 L73,71 L63,65 Z" fill="#B45309" />
          </g>

          {/* Sovereign Sunburst Iron-Gold Crown */}
          <path
            d="M30,20 L33,6 L41,14 L48,2 L55,14 L63,6 L66,20 Z"
            fill={`url(#${gRim})`}
            strokeWidth="2.4"
          />
          <circle cx="48" cy="11.5" r="2.8" fill="#EF4444" stroke="#140502" strokeWidth="1.4" />

          {/* Grand Sovereign Octagonal Medallion Shield */}
          <polygon
            points="34,18 62,18 75,32 73,60 48,82 23,60 21,32"
            fill={`url(#${gRim})`}
            strokeWidth="3"
          />
          <polygon
            points="36.5,24 59.5,24 69,34.5 67.5,57.5 48,75 28.5,57.5 27,34.5"
            fill={`url(#${gFace})`}
            strokeWidth="2.2"
          />

          {/* Inner Golden Frame Accents */}
          <path
            d="M36.5,24 L48,30 L59.5,24 M27,34.5 L34,46 L28.5,57.5 M69,34.5 L62,46 L67.5,57.5"
            fill="none"
            stroke="#FDE047"
            strokeOpacity="0.65"
            strokeWidth="1.4"
          />

          {/* Blazing Solar Diamond Reactor Heart */}
          <polygon
            points="48,28 62,45 48,62 34,45"
            fill="#FACC15"
            strokeWidth="2.2"
          />
          <polygon
            points="48,32.5 57.5,45 48,57.5 38.5,45"
            fill={`url(#${gCore})`}
            strokeWidth="1.6"
          />
          {/* White-Hot Sovereign Star Spark */}
          <path
            d="M48,34 L50.8,42.2 L59,45 L50.8,47.8 L48,56 L45.2,47.8 L37,45 L45.2,42.2 Z"
            fill="#FFFFFF"
            stroke="none"
          />

          {/* Lower Sovereign Gold Chevron */}
          <path
            d="M34,60 L48,70 L62,60 L62,65.5 L48,75.5 L34,65.5 Z"
            fill="#FEF08A"
            strokeWidth="1.9"
          />
        </g>
      )}
    </svg>
  );
}
