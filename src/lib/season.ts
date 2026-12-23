import { vnDay } from './services/stars';
import type { Settings } from './settings';

/** Mùng Một Tết theo lịch Việt Nam */
const TET = ['2027-02-06', '2028-01-26', '2029-02-13', '2030-02-02', '2031-01-23'];

export type Season = 'noel' | 'tet' | null;
export function seasonNow(choice: Settings['season'], now = new Date()): Season {
  if (choice === 'tat') return null;
  if (choice !== 'tu-dong') return choice;
  const day = vnDay(now);
  if (day.slice(5) >= '12-10' && day.slice(5) <= '12-31') return 'noel';
  return TET.some(t => { const gap = (Date.parse(t) - Date.parse(day)) / 86400_000; return gap <= 16 && gap >= -9; }) ? 'tet' : null;
}
