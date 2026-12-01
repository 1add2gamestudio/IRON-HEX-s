export const DIESEL_PALETTE = {
  ink: '#080C0E',
  inkSoft: '#162025',
  seaTop: '#081820',
  seaMid: '#12313D',
  seaBottom: '#07141A',
  seaWave: 'rgba(130, 198, 206, 0.14)',
  seaFoam: 'rgba(166, 226, 224, 0.24)',
  seaGear: 'rgba(5, 14, 19, 0.56)',
  seaGearRim: 'rgba(72, 126, 138, 0.14)',

  // Player oxidized signal-green alloy
  playerTopLight: '#68C471',
  playerTop: '#4A9E55',
  playerTopDark: '#357840',
  playerSideLit: '#326F3D',
  playerSideDark: '#1E4627',
  playerGlow: '#86EFAC',

  // Enemy furnace-slag scorched steel
  enemyTopLight: '#E86A3D',
  enemyTop: '#C94B26',
  enemyTopDark: '#8F2D15',
  enemySideLit: '#8E2D15',
  enemySideDark: '#55190C',
  enemyGlow: '#FDBA74',

  // Sealed bolted steel plates
  fogTopLight: '#5C6C75',
  fogTop: '#435159',
  fogTopDark: '#2C373E',
  fogTopHoverLight: '#758272',
  fogTopHover: '#58665E',
  fogSideLit: '#2E3940',
  fogSideDark: '#1A2227',

  brassLight: '#F3D27A',
  brass: '#C9963B',
  brassDark: '#7C5314',
  hazard: '#FAD02C',
  parchment: '#F4F1DE',
  ember: '#FF7A2F',
};

export const RARITY_COLORS: Record<
  'common' | 'rare' | 'epic' | 'legendary',
  { bg: string; border: string; text: string }
> = {
  common: { bg: '#1F2A30', border: '#64748B', text: '#CBD5E1' },
  rare: { bg: '#132838', border: '#38BDF8', text: '#7DD3FC' },
  epic: { bg: '#2B1B3B', border: '#C084FC', text: '#E9D5FF' },
  legendary: { bg: '#38290C', border: '#FAD02C', text: '#FDE047' },
};
