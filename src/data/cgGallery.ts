import cgDefeat1Url from '../assets/images/cg_defeat_1_1796011717602.jpg';
import cgDefeat2Url from '../assets/images/cg_defeat_2_1796011718163.jpg';
import cgDefeat3Url from '../assets/images/cg_defeat_3_1796011719552.jpg';
import cgVictory1Url from '../assets/images/cg_victory_1_1796011715714.jpg';
import cgVictory2Url from '../assets/images/cg_victory_2_1796011713404.jpg';
import cgVictory3Url from '../assets/images/cg_victory_3_1796011713572.jpg';
import type { BattleCgTier } from '../types/game';

export const CG_IMAGES: Record<BattleCgTier, string> = {
  victory_3: cgVictory3Url,
  victory_2: cgVictory2Url,
  victory_1: cgVictory1Url,
  defeat_1: cgDefeat1Url,
  defeat_2: cgDefeat2Url,
  defeat_3: cgDefeat3Url,
};

export const ALL_CG_TIERS: BattleCgTier[] = [
  'victory_3',
  'victory_2',
  'victory_1',
  'defeat_1',
  'defeat_2',
  'defeat_3',
];
