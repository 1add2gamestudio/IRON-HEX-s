import type { Locale } from '../types/game';
import { en, type GameCopy } from './en';
import { zh } from './zh';

// Switch to 'en' and remove the zh import/file before global English-only launch.
export const DEFAULT_LOCALE: Locale = 'zh';

const DICTIONARIES: Record<Locale, GameCopy> = {
  zh,
  en,
};

export function getGameCopy(locale: Locale): GameCopy {
  return DICTIONARIES[locale] ?? en;
}
