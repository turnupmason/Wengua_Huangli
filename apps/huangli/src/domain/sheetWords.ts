/** 日课单「发给客人」写好的那段话（N39）：还没办的几天都说，哪天几点办哪件（盲审三 t08m-1：安床漏了没说）；日子都过了只说单子在这里。items 照单子上排好的先后；钟点照单子上的写，认不出的不写。 */
import { dateLabel } from './calendarShare';
import { weekday } from './forMe';
import { sheetTitle, type Commission, type FinalVersion } from './pro';

export function sheetWords(type: Commission['type'], v: Pick<FinalVersion, 'client' | 'items'>, today: string): string {
  const who = v.client.trim() && `${v.client.trim()}：`, ds = [...new Set(v.items.map((x) => x.date).filter((x) => x >= today))].sort(), d = ds[0];
  if (!d) return `${who}${sheetTitle(type, v.items.map((x) => x.itemId))}发过来了，日子和时辰都在单子上。`;
  const n = Math.round((Date.parse(d) - Date.parse(today)) / 864e5), mon = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const day = mon + n < 14 ? `${n ? weekday(d, today) : '今天'}（${Number(d.slice(5, 7))}月${Number(d.slice(8))}日）` : dateLabel(d); // 下周日以后的只写日期
  const at = (hour: string) => hour.replace(/^.*?（([\d:–]+(?: 点)?)，([^，）]+).*$|^.*$/, (_, h, t) => (h ? `${t} ${h}` : ''));
  const name = (x: (typeof v.items)[number]) => x.label.replace(/（.*?）/g, '').replace(/^嫁娶$/, '迎亲');
  // 同一天里有的写了钟点、有的没写：没写的放括号里说，不然读成跟前一件同一个时辰（盲审四 v20m-1）
  const more = (x: (typeof v.items)[number]) => `${name(x)}同一天${/^(manyue|bairi)$/.test(x.itemId) ? '' : x.hour ? '，时辰看单子' : '，时辰另定'}`;
  const does = (on: string) => { const xs = v.items.filter((x) => x.date === on), timed = xs.filter((x) => at(x.hour)), rest = xs.filter((x) => !at(x.hour)); return timed.map((x) => at(x.hour) + name(x)).join('、') + (timed.length && rest.length ? `（${rest.map(more).join('；')}）` : rest.map(name).join('、')); };
  // 时辰有一件没定的，不说「时辰都在单子上」
  return `${who}${day}${does(d)}${ds.slice(1).map((x) => `，${dateLabel(x)}${does(x)}`).join('')}，${v.items.every((x) => x.hour) ? '日子和时辰' : '日子'}都在单子上${n ? '，东西提前备好' : ''}。`;
}
