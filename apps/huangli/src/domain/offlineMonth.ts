/**
 * 第六轮 M-16：断网取不到月历时，本机先把农历日子与节气画出来（不要服务器的部分）；黄道、诸事不宜、节日简称等要服务器，断网时不画。
 * 格子排法同 server/almanac.ts monthCells：周一开头，前后补齐整周。
 */
import { Solar } from 'lunar-javascript';
import type { AlmanacCellData } from './almanacShared';

const pad = (n: number) => String(n).padStart(2, '0');
export function localMonthCells(month: string): AlmanacCellData[] {
  const [y, m] = month.split('-').map(Number);
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const rows = Math.ceil((lead + days) / 7);
  return Array.from({ length: rows * 7 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1, 1 + i - lead));
    const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    const l = Solar.fromYmd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()).getLunar();
    const jq = l.getJieQi();
    const first = l.getDay() === 1;
    return { date, sub: jq || (first ? `${l.getMonthInChinese()}月` : l.getDayInChinese()), subKind: jq ? 'jq' : first ? 'month' : '', huangdao: false, baishi: false };
  });
}
