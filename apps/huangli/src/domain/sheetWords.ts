/** 日课单「发给客人」写好的那段话（N39）：说最近还没办的那天，几点办哪件；日子都过了只说单子在这里。items 照单子上排好的先后；钟点照单子上的写，认不出的不写。 */
import { dateLabel } from './calendarShare';
import { weekday } from './forMe';
import { MAIN_ITEM } from './proBase';
import { sheetTitle, type Commission, type FinalVersion } from './pro';

export function sheetWords(type: Commission['type'], v: Pick<FinalVersion, 'client' | 'items'>, today: string): string {
  const who = v.client.trim() && `${v.client.trim()}：`, d = v.items.map((x) => x.date).filter((x) => x >= today).sort()[0];
  if (!d) return `${who}${sheetTitle(type, v.items.map((x) => x.itemId))}发过来了，日子和时辰都在单子上。`;
  const n = Math.round((Date.parse(d) - Date.parse(today)) / 864e5), mon = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const day = mon + n < 14 ? `${n ? weekday(d, today) : '今天'}（${Number(d.slice(5, 7))}月${Number(d.slice(8))}日）` : dateLabel(d); // 下周日以后的只写日期
  const at = (hour: string) => hour.replace(/^.*?（([\d:–]+(?: 点)?)，([^，）]+).*$|^.*$/, (_, h, t) => (h ? `${t} ${h}` : ''));
  const say = (x: (typeof v.items)[number]) => `${at(x.hour)}${x.label.replace(/（.*?）/g, '').replace(/^嫁娶$/, '迎亲')}`, does = v.items.filter((x) => x.date === d).map(say);
  // 最要紧那件（婚期、开业、入宅……）不是最近一天的，也说出来，带钟点；时辰有一件没定的，不说「时辰都在单子上」
  const wed = v.items.find((x) => x.itemId === MAIN_ITEM[type] && x.date > d);
  return `${who}${day}${does.join('、')}${wed ? `，${dateLabel(wed.date)}${say(wed)}` : ''}，${v.items.every((x) => x.hour) ? '日子和时辰' : '日子'}都在单子上${n ? '，东西提前备好' : ''}。`;
}
