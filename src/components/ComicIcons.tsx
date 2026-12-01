import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import { getUnitRankLabel, MAX_UNIT_RANK, UNITS } from '../data/units';
import { RARITY_COLORS } from '../render/palette';
import { spriteAtlas } from '../render/spriteAtlas';
import type { OwnedUnitProgress, Rarity, UnitId, UnitRank } from '../types/game';
import { UnitXpGauge } from './UnitXpGauge';

const RANK_STAMP_STYLE: Record<
  Rarity,
  { bg: string; border: string; text: string; maxGlow: string }
> = {
  common: {
    bg: 'linear-gradient(180deg, #475569 0%, #1E293B 100%)',
    border: '#CBD5E1',
    text: '#F8FAFC',
    maxGlow: '0 0 8px rgba(226, 232, 240, 0.65)',
  },
  rare: {
    bg: 'linear-gradient(180deg, #0284C7 0%, #0C4A6E 100%)',
    border: '#7DD3FC',
    text: '#E0F2FE',
    maxGlow: '0 0 9px rgba(56, 189, 248, 0.78)',
  },
  epic: {
    bg: 'linear-gradient(180deg, #9333EA 0%, #4C1D95 100%)',
    border: '#E9D5FF',
    text: '#FAF5FF',
    maxGlow: '0 0 10px rgba(192, 132, 252, 0.82)',
  },
  legendary: {
    bg: 'linear-gradient(180deg, #F59E0B 0%, #92400E 100%)',
    border: '#FEF08A',
    text: '#FFFBEB',
    maxGlow: '0 0 12px rgba(250, 204, 21, 0.92)',
  },
};

export function CoinIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.85)]`} aria-hidden="true">
      <defs>
        <radialGradient id="ironCoinGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFF4A3" />
          <stop offset="55%" stopColor="#E5A928" />
          <stop offset="100%" stopColor="#7C4B08" />
        </radialGradient>
      </defs>
      <circle cx="14" cy="14" r="12" fill="url(#ironCoinGrad)" stroke="#080B0D" strokeWidth="2.4" />
      <circle cx="14" cy="14" r="8.2" fill="none" stroke="#6E4106" strokeWidth="1.5" />
      <polygon points="14,7.5 18.5,11 17,18 11,18 9.5,11" fill="#8C530A" stroke="#3D2103" strokeWidth="1.1" />
      <circle cx="12.2" cy="13" r="1.1" fill="#FFE88A" />
      <circle cx="15.8" cy="13" r="1.1" fill="#FFE88A" />
    </svg>
  );
}

export function CrystalIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 drop-shadow-[0_1.5px_2px_rgba(6,182,212,0.55)]`} aria-hidden="true">
      <polygon
        points="14,2 23,9.5 19,25.5 9,25.5 5,9.5"
        fill="#0891B2"
        stroke="#080B0D"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon points="14,2 21,9.5 14,14 7,9.5" fill="#67E8F9" />
      <polygon points="14,14 21,9.5 18,24 14,24" fill="#0E7490" />
      <polygon points="14,3.5 17,9 14,12.5 11,9" fill="#ECFEFF" opacity="0.7" />
    </svg>
  );
}

export function KeyIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0`} aria-hidden="true">
      <circle cx="9.5" cy="14" r="6" fill="#EAB308" stroke="#080B0D" strokeWidth="2.2" />
      <circle cx="9.5" cy="14" r="2.2" fill="#141B1F" />
      <path d="M15.5 14h9.5v3.5h-3v-1.5h-2.5v2h-4z" fill="#EAB308" stroke="#080B0D" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function CoreIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0`} aria-hidden="true">
      <polygon points="14,2 25,8 25,20 14,26 3,20 3,8" fill="#3A474F" stroke="#080B0D" strokeWidth="2.3" />
      <circle cx="14" cy="14" r="5.5" fill="#F97316" stroke="#080B0D" strokeWidth="1.8" />
      <circle cx="14" cy="14" r="2.4" fill="#FEF08A" />
    </svg>
  );
}

/* Sculpted Metallic Warhammer Emblems (Zero Lucide Wireframes in Lobby/Header/HUD!) */
export function LobbyEmblemIcon({
  kind,
  className = 'w-5 h-5',
}: {
  kind: 'checkin' | 'tasks' | 'chest' | 'wheel' | 'achievements' | 'milestones' | 'settings' | 'map' | 'pause';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={`${className} shrink-0 drop-shadow-[0_2px_1px_rgba(0,0,0,0.9)]`}
      aria-hidden="true"
    >
      {kind === 'checkin' && (
        <g stroke="#070A0C" strokeWidth="2.1" strokeLinejoin="round">
          <rect x="5" y="7" width="22" height="20" rx="2.5" fill="#C79642" />
          <rect x="5" y="7" width="22" height="6.5" rx="2" fill="#7D4A10" />
          <rect x="9.5" y="4" width="3" height="6" rx="1" fill="#E2E8F0" />
          <rect x="19.5" y="4" width="3" height="6" rx="1" fill="#E2E8F0" />
          <path d="M11 19l3.5 3.5L21.5 16" fill="none" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {kind === 'tasks' && (
        <g stroke="#070A0C" strokeWidth="2" strokeLinejoin="round">
          <path d="M7 5h18v21l-9-4-9 4z" fill="#D4A34A" />
          <path d="M11 10h10M11 14.5h10M11 18.5h6" stroke="#2D1906" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="23" cy="23" r="5" fill="#B91C1C" />
          <circle cx="23" cy="23" r="2" fill="#FDE047" stroke="none" />
        </g>
      )}
      {kind === 'chest' && (
        <g stroke="#070A0C" strokeWidth="2.1" strokeLinejoin="round">
          <rect x="4" y="11" width="24" height="15" rx="2" fill="#8C5318" />
          <path d="M4 11l3-5h18l3 5z" fill="#D9A13B" />
          <rect x="4" y="15" width="24" height="3.5" fill="#526068" />
          <rect x="13" y="13.5" width="6" height="7" rx="1" fill="#FDE047" />
        </g>
      )}
      {kind === 'wheel' && (
        <g stroke="#070A0C" strokeWidth="2">
          <circle cx="16" cy="16" r="11.5" fill="#C79642" />
          <circle cx="16" cy="16" r="7.8" fill="#2A343B" />
          <path d="M16 5v22M5 16h22M8.2 8.2l15.6 15.6M23.8 8.2L8.2 23.8" stroke="#EAB308" strokeWidth="2.2" />
          <circle cx="16" cy="16" r="3.6" fill="#F97316" />
          <polygon points="16,2 19,7.5 13,7.5" fill="#FEF08A" />
        </g>
      )}
      {kind === 'achievements' && (
        <g stroke="#070A0C" strokeWidth="2" strokeLinejoin="round">
          <path d="M9 6h14v7.5c0 4.5-3.2 7.5-7 7.5s-7-3-7-7.5z" fill="#E5B24C" />
          <path d="M9 8H5c0 4 1.5 6.5 4 6.5M23 8h4c0 4-1.5 6.5-4 6.5" fill="none" stroke="#C79642" strokeWidth="2.6" />
          <rect x="13.5" y="20.5" width="5" height="4" fill="#9A6B22" />
          <rect x="9" y="24" width="14" height="3.5" rx="1" fill="#526068" />
        </g>
      )}
      {kind === 'milestones' && (
        <g stroke="#070A0C" strokeWidth="2" strokeLinejoin="round">
          <polygon points="16,3 27,8.5 27,18.5 16,28.5 5,18.5 5,8.5" fill="#5A6870" />
          <polygon points="16,6.5 23.5,10.5 23.5,17.5 16,24.5 8.5,17.5 8.5,10.5" fill="#C79642" />
          <polygon points="16,10 18.2,14.2 22.8,14.8 19.4,17.8 20.2,22 16,19.8 11.8,22 12.6,17.8 9.2,14.8 13.8,14.2" fill="#FFF4B0" strokeWidth="1.4" />
        </g>
      )}
      {kind === 'settings' && (
        <g stroke="#070A0C" strokeWidth="2" strokeLinejoin="round">
          <path
            d="M14 4h4l1 3.2 2.8 1.2 3-1.6 2.8 2.8-1.6 3 1.2 2.8 3.2 1v4l-3.2 1-1.2 2.8 1.6 3-2.8 2.8-3-1.6-2.8 1.2-1 3.2h-4l-1-3.2-2.8-1.2-3 1.6-2.8-2.8 1.6-3-1.2-2.8L3.6 18v-4l3.2-1 1.2-2.8-1.6-3 2.8-2.8 3 1.6 2.8-1.2z"
            fill="#C79642"
          />
          <circle cx="16" cy="16" r="4.8" fill="#1C2429" />
        </g>
      )}
      {kind === 'map' && (
        <g stroke="#070A0C" strokeWidth="2" strokeLinejoin="round">
          <polygon points="4,8 12,5 20,8 28,5 28,24 20,27 12,24 4,27" fill="#C79642" />
          <line x1="12" y1="5" x2="12" y2="24" stroke="#5E3A0B" strokeWidth="1.8" />
          <line x1="20" y1="8" x2="20" y2="27" stroke="#5E3A0B" strokeWidth="1.8" />
          <circle cx="16" cy="16" r="3" fill="#EF4444" />
        </g>
      )}
      {kind === 'pause' && (
        <g stroke="#070A0C" strokeWidth="2" strokeLinejoin="round">
          <rect x="8.5" y="6.5" width="5.5" height="19" rx="1.2" fill="#F2C864" />
          <rect x="18" y="6.5" width="5.5" height="19" rx="1.2" fill="#F2C864" />
        </g>
      )}
    </svg>
  );
}

/* Stylized Minimalist Vector Bottom-Dock Icons (Selected: Battle B, Squad B, Supply B, Shop A) */
export function NavMetalIcon({
  kind,
  active,
}: {
  kind: 'battle' | 'squad' | 'armory' | 'shop';
  active?: boolean;
}) {
  const ink = active ? '#140902' : '#070A0C';
  const steelLight = active ? '#F8FAFC' : '#E2E8F0';
  const steelMid = active ? '#CBD5E1' : '#94A3B8';
  const steelDark = active ? '#64748B' : '#475569';
  const goldLight = active ? '#FEF08A' : '#FDE047';
  const goldMid = active ? '#D97706' : '#F5B82E';
  const goldDark = active ? '#78350F' : '#9A6314';
  const woodGrip = active ? '#451A03' : '#5C3A16';

  return (
    <svg
      viewBox="0 0 36 36"
      className={`w-[25px] h-[25px] shrink-0 ${
        active
          ? 'drop-shadow-[0_1px_0_rgba(255,244,186,0.75)]'
          : 'drop-shadow-[0_2px_1.5px_rgba(0,0,0,0.92)]'
      }`}
      aria-hidden="true"
    >
      {/* Battle B: Crossed wide broadswords mounted over an angular heater shield */}
      {kind === 'battle' && (
        <g stroke={ink} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
          {/* Heater Shield Backing */}
          <path
            d="M18 5.2 L28.2 9.4 L27.3 19.6 C26.8 24.4 22.8 28.4 18 30.8 C13.2 28.4 9.2 24.4 8.7 19.6 L7.8 9.4 Z"
            fill={steelMid}
          />
          <path
            d="M18 8.2 L25 11.2 L24.3 19.2 C23.9 22.8 21.1 25.8 18 27.6 C14.9 25.8 12.1 22.8 11.7 19.2 L11 11.2 Z"
            fill={goldMid}
            strokeWidth="1.3"
          />

          {/* Sword 1 (Top-Left to Bottom-Right) */}
          <polygon points="5.8,5.8 11.8,6.8 25.2,20.2 20.4,25 7,11.6" fill={steelLight} />
          <line x1="8.6" y1="8.6" x2="21.5" y2="21.5" stroke={steelDark} strokeWidth="1.2" />
          {/* Hilt & Crossguard 1 */}
          <path d="M18.4,26.6 L26.8,18.2 L28.8,20.2 L20.4,28.6 Z" fill={goldLight} />
          <path d="M23.2,25.6 L25.6,23.2 L30.2,27.8 L27.8,30.2 Z" fill={woodGrip} />
          <rect
            x="27.2"
            y="27.2"
            width="4.2"
            height="4.2"
            rx="1"
            transform="rotate(45 29.3 29.3)"
            fill={goldMid}
          />

          {/* Sword 2 (Top-Right to Bottom-Left, foreground) */}
          <polygon points="30.2,5.8 24.2,6.8 10.8,20.2 15.6,25 29,11.6" fill={steelLight} />
          <polygon points="30.2,5.8 29,11.6 15.6,25 13.2,22.6" fill={steelMid} stroke="none" />
          <line x1="27.4" y1="8.6" x2="14.5" y2="21.5" stroke={steelDark} strokeWidth="1.2" />
          {/* Re-stroke blade edge cleanly */}
          <polygon points="30.2,5.8 24.2,6.8 10.8,20.2 15.6,25 29,11.6" fill="none" />
          {/* Hilt & Crossguard 2 */}
          <path d="M17.6,26.6 L9.2,18.2 L7.2,20.2 L15.6,28.6 Z" fill={goldLight} />
          <path d="M12.8,25.6 L10.4,23.2 L5.8,27.8 L8.2,30.2 Z" fill={woodGrip} />
          <rect
            x="4.6"
            y="27.2"
            width="4.2"
            height="4.2"
            rx="1"
            transform="rotate(45 6.7 29.3)"
            fill={goldMid}
          />
        </g>
      )}

      {/* Squad B: Three-trooper tactical iron squad with crested center commander */}
      {kind === 'squad' && (
        <g stroke={ink} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
          {/* Left Trooper Helmet & Pauldron */}
          <path d="M6.2,19.2 C5.6,14.5 8.2,11.8 11.4,12.2 L12.4,18.8 Z" fill={steelMid} />
          <path d="M7.2,13.6 C8.4,12.2 10.2,12 11.6,12.4" fill="none" stroke={goldLight} strokeWidth="1.6" />
          <path d="M4.2,27.5 C4.8,22.2 8.2,19.6 12.2,20.4 L12.2,28.8 Z" fill={steelLight} />

          {/* Right Trooper Helmet & Pauldron */}
          <path d="M29.8,19.2 C30.4,14.5 27.8,11.8 24.6,12.2 L23.6,18.8 Z" fill={steelMid} />
          <path d="M28.8,13.6 C27.6,12.2 25.8,12 24.4,12.4" fill="none" stroke={goldLight} strokeWidth="1.6" />
          <path d="M31.8,27.5 C31.2,22.2 27.8,19.6 23.8,20.4 L23.8,28.8 Z" fill={steelLight} />

          {/* Center Commander Chest Armor */}
          <path d="M10.4,27.2 L12.4,21.5 L18,24.4 L23.6,21.5 L25.6,27.2 L18,31.4 Z" fill={goldMid} />
          <path d="M12.4,21.5 L18,24.4 L23.6,21.5 L23.6,24.2 L18,27.2 L12.4,24.2 Z" fill={goldLight} strokeWidth="1.2" />

          {/* Center Commander Plume Crest */}
          <polygon points="15.8,4.6 20.2,4.6 19.2,10.2 16.8,10.2" fill={goldLight} />

          {/* Center Commander Helmet Dome */}
          <path d="M11.6,16.5 C11.6,10.8 14.4,8.6 18,8.6 C21.6,8.6 24.4,10.8 24.4,16.5 L23.4,22.4 L18,24.6 L12.6,22.4 Z" fill={steelLight} />

          {/* Iconic Golden T-Visor Faceplate */}
          <path
            d="M11.8,14.8 L18,12.2 L24.2,14.8 L23.6,21.8 L20.2,23.2 L19.6,17.8 L22,16.8 L18,15.6 L14,16.8 L16.4,17.8 L15.8,23.2 L12.4,21.8 Z"
            fill={goldMid}
          />
          {/* Dark Visor Slit */}
          <path d="M14.2,16.6 L18,15.5 L21.8,16.6 L19.4,17.9 L19.4,22.6 L16.6,22.6 L16.6,17.9 Z" fill="#0A0E12" stroke="none" />
        </g>
      )}

      {/* Armory B: Cracked riveted iron supply chest with bright golden star gleam */}
      {kind === 'armory' && (
        <g stroke={ink} strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round">
          {/* Open Curved Iron Chest Lid (Tilted) */}
          <g transform="rotate(-11 8 16)">
            <path d="M6,15.5 C6,9.5 9.2,7.5 14,7.5 L26.5,7.5 C29.5,7.5 30.8,10.2 30.8,14.8 L6,15.5 Z" fill={steelLight} />
            <path d="M6,15.5 C6,10.5 8.8,8.2 12.6,8.2 L12.6,15.4 Z" fill={steelMid} />
            <path d="M15.2,7.6 L15.2,15.2 M25.2,7.6 L25.2,14.9" stroke={ink} strokeWidth="1.6" />
          </g>

          {/* Dark Glowing Opening Gap */}
          <polygon points="6.5,16 30.5,13.4 30.5,18.2 6.5,18.2" fill="#090D11" stroke="none" />

          {/* Lower Riveted Iron Chest Body */}
          <rect x="6.5" y="17.8" width="23.5" height="12.4" rx="1.6" fill={steelLight} />
          <rect x="6.5" y="17.8" width="8.5" height="12.4" rx="1.2" fill={steelMid} />
          {/* Steel Corner Straps */}
          <line x1="15" y1="18" x2="15" y2="30" stroke={ink} strokeWidth="1.7" />
          <line x1="25.5" y1="18" x2="25.5" y2="30" stroke={ink} strokeWidth="1.4" />
          {/* Rivet Dots */}
          <circle cx="9.2" cy="21" r="0.9" fill={ink} stroke="none" />
          <circle cx="9.2" cy="27" r="0.9" fill={ink} stroke="none" />
          <circle cx="27.8" cy="21" r="0.9" fill={ink} stroke="none" />
          <circle cx="27.8" cy="27" r="0.9" fill={ink} stroke="none" />

          {/* Crisp Golden 4-Point Star Burst from Seam */}
          <path
            d="M25.4,9.6 L27,15.4 L32.6,17 L27,18.6 L25.4,24.4 L23.8,18.6 L18.2,17 L23.8,15.4 Z"
            fill={goldLight}
            stroke={ink}
            strokeWidth="1.6"
          />
        </g>
      )}

      {/* Shop A: Striped awning quartermaster storefront with coin crest sign */}
      {kind === 'shop' && (
        <g stroke={ink} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
          {/* Top Signboard & Coin Crest */}
          <path d="M8.5,12.5 L8.5,8.2 L13.8,8.2 C14.5,5.2 21.5,5.2 22.2,8.2 L27.5,8.2 L27.5,12.5 Z" fill={steelLight} />
          <circle cx="18" cy="8.8" r="2.7" fill={goldLight} strokeWidth="1.4" />

          {/* Storefront Body & Side Pillars */}
          <rect x="7.8" y="17.6" width="20.4" height="12.6" fill={steelLight} />
          <rect x="7.8" y="17.6" width="3" height="12.6" fill={goldMid} strokeWidth="1.3" />
          <rect x="25.2" y="17.6" width="3" height="12.6" fill={goldMid} strokeWidth="1.3" />
          {/* Dark Counter Window + Brass Counter Ledge */}
          <rect x="11.5" y="18.2" width="13" height="6.8" fill="#10181F" strokeWidth="1.4" />
          <rect x="10.8" y="24.6" width="14.4" height="2.2" rx="0.6" fill={goldLight} strokeWidth="1.3" />
          {/* Base Trim */}
          <rect x="7.4" y="28.4" width="21.2" height="2.2" fill={goldDark} strokeWidth="1.4" />

          {/* Scalloped 5-Stripe Awning Canopy */}
          <polygon points="7.5,12.2 28.5,12.2 31.4,17.8 4.6,17.8" fill={steelLight} />
          {/* Gold Stripes (1st, 3rd, 5th) */}
          <polygon points="7.5,12.2 11.8,12.2 10.1,17.8 4.6,17.8" fill={goldMid} />
          <polygon points="15.9,12.2 20.1,12.2 20.8,17.8 15.2,17.8" fill={goldMid} />
          <polygon points="24.2,12.2 28.5,12.2 31.4,17.8 25.9,17.8" fill={goldMid} />
          {/* Scalloped Bottom Valance Edge */}
          <path
            d="M4.6,17.8 Q7.3,20.6 10.1,17.8 Q12.6,20.6 15.2,17.8 Q18,20.6 20.8,17.8 Q23.4,20.6 25.9,17.8 Q28.7,20.6 31.4,17.8"
            fill="none"
            stroke={ink}
            strokeWidth="1.8"
          />
        </g>
      )}
    </svg>
  );
}

export function AnalogGaugeDial({ valuePct = 65 }: { valuePct?: number }) {
  const angle = -125 + Math.min(100, Math.max(0, valuePct)) * 2.5;
  return (
    <svg viewBox="0 0 40 40" className="w-10 h-10 shrink-0 drop-shadow-[0_2px_2px_rgba(0,0,0,0.88)]" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#8C6426" stroke="#080B0D" strokeWidth="2.4" />
      <circle cx="20" cy="20" r="14.5" fill="#182328" stroke="#E0B65E" strokeWidth="1.5" />
      <path d="M9 24 A11 11 0 0 1 20 9" fill="none" stroke="#4ADE80" strokeWidth="3" />
      <path d="M20 9 A11 11 0 0 1 31 24" fill="none" stroke="#F97316" strokeWidth="3" />
      <g transform={`rotate(${angle} 20 20)`}>
        <line x1="20" y1="21" x2="20" y2="9" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <circle cx="20" cy="20" r="3" fill="#E0B65E" stroke="#080B0D" strokeWidth="1.2" />
    </svg>
  );
}

export function UnitBadgeSvg({
  unitId,
  size = 56,
  locked = false,
  xpGauge,
  rank,
  disableAnimation = false,
}: {
  unitId: UnitId;
  size?: number;
  locked?: boolean;
  xpGauge?: OwnedUnitProgress;
  rank?: UnitRank;
  disableAnimation?: boolean;
}) {
  const [portraitUrl, setPortraitUrl] = useState<string | null>(() =>
    spriteAtlas.getPortraitUrl(unitId)
  );

  useEffect(() => {
    setPortraitUrl(spriteAtlas.getPortraitUrl(unitId));
    return spriteAtlas.subscribeUiSkins(() => {
      setPortraitUrl(spriteAtlas.getPortraitUrl(unitId));
    });
  }, [unitId]);

  const def = UNITS[unitId];
  const rCol = RARITY_COLORS[def.rarity];
  const compact = size < 36;
  const isHighRarity = def.rarity === 'epic' || def.rarity === 'legendary';
  const isRare = def.rarity === 'rare';
  const effectiveRank: UnitRank | undefined = locked
    ? undefined
    : rank !== undefined
      ? rank
      : xpGauge?.unlocked
        ? xpGauge.rank
        : undefined;
  const rankLabel =
    effectiveRank !== undefined ? getUnitRankLabel(def.rarity, effectiveRank) : null;
  const rankStyle = RANK_STAMP_STYLE[def.rarity];
  const isMaxRank = effectiveRank !== undefined && effectiveRank >= MAX_UNIT_RANK;

  const coreHaloShadow =
    def.rarity === 'legendary'
      ? locked
        ? 'rgba(250, 204, 21, 0.26)'
        : 'rgba(250, 204, 21, 0.54)'
      : def.rarity === 'epic'
        ? locked
          ? 'rgba(192, 132, 252, 0.24)'
          : 'rgba(192, 132, 252, 0.5)'
        : def.rarity === 'rare' && !locked
          ? 'rgba(56, 189, 248, 0.36)'
          : 'transparent';

  const coreBackplate =
    def.rarity === 'legendary'
      ? 'radial-gradient(circle at 50% 56%, rgba(253, 224, 71, 0.42) 0%, rgba(234, 88, 12, 0.28) 42%, #13110C 84%)'
      : def.rarity === 'epic'
        ? 'radial-gradient(circle at 50% 56%, rgba(216, 180, 254, 0.38) 0%, rgba(126, 34, 206, 0.28) 44%, #130E1A 84%)'
        : def.rarity === 'rare' && !locked
          ? 'radial-gradient(circle at 50% 56%, rgba(125, 211, 252, 0.28) 0%, rgba(14, 116, 144, 0.22) 45%, #0D171F 84%)'
          : 'radial-gradient(circle at 50% 45%, #232C32 0%, #0B1014 88%)';

  const coreColor =
    def.rarity === 'legendary'
      ? 'rgba(250, 204, 21, 0.72)'
      : def.rarity === 'epic'
        ? 'rgba(192, 132, 252, 0.68)'
        : 'rgba(56, 189, 248, 0.46)';

  return (
    <div
      className="relative shrink-0 flex flex-col items-center select-none"
      style={{ width: size }}
    >
      <div className="relative" style={{ width: size, height: size }}>
      {/* Exterior Glowing Core Pulse Aura bleeding softly behind high-rarity iron housings */}
      {!compact && isHighRarity && !disableAnimation && (
        <div
          aria-hidden="true"
          className={`unit-core-pulse pointer-events-none absolute -inset-[5px] rounded-[11px] blur-[6px] z-0 ${
            locked ? 'opacity-50' : ''
          }`}
          style={{
            background:
              def.rarity === 'legendary'
                ? 'radial-gradient(circle, rgba(250, 204, 21, 0.6) 0%, rgba(249, 115, 22, 0.32) 55%, transparent 78%)'
                : 'radial-gradient(circle, rgba(192, 132, 252, 0.56) 0%, rgba(147, 51, 234, 0.3) 55%, transparent 78%)',
          }}
        />
      )}

      {/* Main Forged Iron Frame Housing with Multi-Layer Depth-Map Box-Shadow Separation */}
      <div
        style={
          {
            width: size,
            height: size,
            borderColor: locked
              ? isHighRarity
                ? rCol.border
                : '#3B464E'
              : rCol.border,
            background: coreBackplate,
            '--unit-core-halo': coreHaloShadow,
          } as CSSProperties
        }
        className={`relative z-[1] rounded-[7px] border-[2.5px] overflow-hidden isolate ${
          compact ? 'shadow-[0_2px_0_#05080A]' : 'p-[3px] unit-icon-depth-shell'
        }`}
      >
        {/* Layer 1: Recessed Glowing Reactor Core Channel (visible around the inset portrait) */}
        {!compact && (isHighRarity || (isRare && !locked)) && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-[-18%] z-0 ${
              isHighRarity && !disableAnimation ? 'unit-core-pulse' : ''
            } ${locked ? 'opacity-55' : ''}`}
            style={{
              background:
                def.rarity === 'legendary'
                  ? 'radial-gradient(circle at 50% 52%, rgba(254, 240, 138, 0.9) 0%, rgba(245, 158, 11, 0.55) 45%, rgba(180, 83, 9, 0.25) 75%)'
                  : def.rarity === 'epic'
                    ? 'radial-gradient(circle at 50% 52%, rgba(233, 213, 255, 0.85) 0%, rgba(168, 85, 247, 0.52) 45%, rgba(88, 28, 135, 0.25) 75%)'
                    : 'radial-gradient(circle at 50% 54%, rgba(125, 211, 252, 0.62) 0%, rgba(14, 165, 233, 0.34) 48%, rgba(12, 74, 110, 0.2) 78%)',
            }}
          />
        )}

        {/* Layer 2: Deep Recessed Iron Cavity Shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            boxShadow: compact
              ? 'inset 0 0 4px rgba(0,0,0,0.75)'
              : 'inset 0 5px 9px rgba(0,0,0,0.88), inset 0 -5px 8px rgba(0,0,0,0.9)',
          }}
        />

        {/* Layer 3: Elevated Depth-Mapped Unit Portrait Medallion casting directional shadow */}
        <div
          className={`relative z-[2] w-full h-full overflow-hidden ${
            compact ? '' : 'rounded-[3.5px] unit-icon-depth'
          }`}
        >
          {portraitUrl ? (
            <img
              src={portraitUrl}
              alt={unitId}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover object-top ${
                locked ? 'grayscale brightness-[0.34] contrast-125' : ''
              }`}
            />
          ) : (
            <div
              className="w-full h-full"
              style={{
                background: `radial-gradient(circle at 40% 35%, ${rCol.bg}, #0B1014)`,
              }}
            />
          )}

          {/* Sculpted inner vignette + bottom core-bounce rim on portrait medallion */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                !compact && isHighRarity
                  ? def.rarity === 'legendary'
                    ? 'radial-gradient(circle at 50% 106%, rgba(254, 240, 138, 0.44) 0%, rgba(249, 115, 22, 0.16) 36%, transparent 64%)'
                    : 'radial-gradient(circle at 50% 106%, rgba(233, 213, 255, 0.4) 0%, rgba(147, 51, 234, 0.16) 36%, transparent 64%)'
                  : undefined,
              boxShadow: compact
                ? 'inset 0 0 4px rgba(0,0,0,0.72)'
                : 'inset 0 0 9px rgba(0,0,0,0.76), inset 0 1px 0 rgba(255,248,228,0.34)',
            }}
          />
        </div>

        {/* Layer 4: Outer Iron Bezel Lip Highlight & Corner Rivets */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[3] pointer-events-none"
          style={{
            boxShadow: compact
              ? 'inset 0 1px 0 rgba(255,255,255,0.22)'
              : 'inset 0 1.5px 0 rgba(255,248,228,0.3), inset 0 -1.5px 0 rgba(5,8,10,0.9)',
          }}
        />

        {!compact && (
          <>
            <span className="pointer-events-none z-[4] absolute top-[2px] left-[2px] w-[4px] h-[4px] rounded-full bg-[#DCE4EC] border border-[#070A0C]" />
            <span className="pointer-events-none z-[4] absolute top-[2px] right-[2px] w-[4px] h-[4px] rounded-full bg-[#DCE4EC] border border-[#070A0C]" />
            <span className="pointer-events-none z-[4] absolute bottom-[2px] left-[2px] w-[4px] h-[4px] rounded-full bg-[#94A3B8] border border-[#070A0C]" />
            <span className="pointer-events-none z-[4] absolute bottom-[2px] right-[2px] w-[4px] h-[4px] rounded-full bg-[#94A3B8] border border-[#070A0C]" />
          </>
        )}

        {/* High-Rarity Glowing Core Emitter Bar embedded at Base of Iron Bezel */}
        {!compact && isHighRarity && (
          <span
            aria-hidden="true"
            className={`${disableAnimation ? '' : 'unit-core-pulse '}pointer-events-none z-[4] absolute bottom-[1.5px] left-1/2 -translate-x-1/2 w-[18px] h-[3px] rounded-full`}
            style={{
              background:
                def.rarity === 'legendary'
                  ? 'linear-gradient(90deg, transparent, #FEF08A, #F59E0B, #FEF08A, transparent)'
                  : 'linear-gradient(90deg, transparent, #F3E8FF, #C084FC, #F3E8FF, transparent)',
              boxShadow: `0 0 8px ${coreColor}`,
            }}
          />
        )}

        {/* Locked forged brass padlock emblem */}
        {locked && (
          <div className="absolute inset-0 z-[5] flex items-center justify-center bg-black/35">
            <svg
              viewBox="0 0 24 24"
              className="w-[42%] h-[42%] drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]"
              aria-hidden="true"
            >
              <path
                d="M8 11V8a4 4 0 0 1 8 0v3"
                fill="none"
                stroke="#D9A84E"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <rect
                x="5"
                y="10.5"
                width="14"
                height="10"
                rx="2"
                fill="#8C5A16"
                stroke="#070A0C"
                strokeWidth="1.8"
              />
              <circle cx="12" cy="15.5" r="1.6" fill="#FFE694" />
            </svg>
          </div>
        )}
      </div>

      {/* Top-Right Forged Rank Stamp (C/C+/C++ ... S/SS/SSS) */}
      {!compact && rankLabel && (
        <span
          className="pointer-events-none absolute -top-[5px] -right-[5px] z-[8] px-[4px] py-[1.5px] rounded-[4px] font-display font-black leading-none tracking-tight select-none"
          style={{
            fontSize: size <= 48 ? '9px' : '10px',
            background: rankStyle.bg,
            color: rankStyle.text,
            border: isMaxRank
              ? `1.5px solid #FEF08A`
              : `1.5px solid ${rankStyle.border}`,
            boxShadow: `${
              isMaxRank ? `${rankStyle.maxGlow}, ` : ''
            }0 2px 0 #05080A, 0 3px 6px rgba(0,0,0,0.85)`,
            textShadow: '0 1px 1.5px rgba(0,0,0,0.92)',
          }}
        >
          {rankLabel}
        </span>
      )}
      </div>

      {/* Physical Recessed XP Gauge Overlay docked below Unit Portrait */}
      {!compact && xpGauge && (
        <UnitXpGauge
          rarity={def.rarity}
          progress={xpGauge}
          locked={locked}
          compact={size <= 46}
        />
      )}
    </div>
  );
}

