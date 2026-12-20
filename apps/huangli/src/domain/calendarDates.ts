import type { AlmanacCellData } from './almanacShared';

// 公历日期不需要下载农历计算库。网络中断、翻月时先让正确的日期可以点按。
const pad = (n: number) => String(n).padStart(2, '0');
export function calendarDates(month: string): AlmanacCellData[] {
  const [y, m] = month.split('-').map(Number);
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const rows = Math.ceil((lead + days) / 7);
  return Array.from({ length: rows * 7 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1, 1 + i - lead));
    const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    return { date, sub: '', subKind: '', huangdao: false, baishi: false };
  });
}
