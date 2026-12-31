/** 日课单「发给客人」写好的那段话（N39）：还没办的几天都说，哪天几点办哪件（盲审三 t08m-1：安床漏了没说）；日子都过了只说单子在这里。items 照单子上排好的先后；钟点照单子上的写，认不出的不写。 */
import { dateLabel } from './calendarShare';
import { sheetTitle, type Commission, type FinalVersion } from './pro';

type Said = Pick<FinalVersion, 'client' | 'items'>;
const bare = (x: Said['items'][number]) => x.label.replace(/（.*?）/g, '').replace(/^嫁娶$/, '迎亲');
/** 再定稿的比前一版改了什么：收过上一张的人知道哪天作废（第七轮 y07m-L2）。没改日子时辰的给空。 */
function changed(now: Said, was?: Said): string {
  const md = (d: string, by: string) => dateLabel(d).replace(/（.*$/, '').slice(d.slice(0, 4) === by.slice(0, 4) ? 5 : 0);
  const xs = now.items.flatMap((x) => { const o = was?.items.find((i) => i.itemId === x.itemId); return !o ? [] : o.date !== x.date ? [`${bare(x)}从${md(o.date, x.date)}改到${md(x.date, o.date)}`] : o.hour !== x.hour && x.hour ? [`${bare(x)}换了时辰`] : []; });
  return xs.length ? `改过了，${xs.join('，')}，以这张为准。` : '';
}

/** shop：自家开店的写上是哪家（第七轮 y07m-M1：两家店两段话一个样）；was：前一版。 */
export function sheetWords(type: Commission['type'], v: Said, today: string, { shop = '', was }: { shop?: string; was?: Said } = {}): string {
  const who = `${v.client.trim() && `${v.client.trim()}：`}${v.client.includes(shop) ? '' : shop}${changed(v, was)}`, ds = [...new Set(v.items.map((x) => x.date).filter((x) => x >= today))].sort(), d = ds[0];
  if (!d) return `${who}${sheetTitle(type, v.items.map((x) => x.itemId))}发过来了，日子和时辰都在单子上。`;
  const n = Math.round((Date.parse(d) - Date.parse(today)) / 864e5);
  // 不写「下周一」：这句会被再转发，过几天就错了（盲审六 x07m-17）；同一年的只在头一个写年份
  const day = (x: string, i: number) => dateLabel(x).slice(i && ds[i - 1].slice(0, 4) === x.slice(0, 4) ? 5 : 0);
  const at = (hour: string) => hour.replace(/^.*?（([\d:–]+(?: 点)?)，([^，）]+).*$|^.*$/, (_, h, t) => (h ? `${t} ${h}` : ''));
  // 同一天里有的写了钟点、有的没写：没写的放括号里说，不然读成跟前一件同一个时辰（盲审四 v20m-1）
  const more = (x: (typeof v.items)[number]) => `${bare(x)}同一天${/^(manyue|bairi)$/.test(x.itemId) ? '' : x.hour ? '，时辰看单子' : '，时辰另定'}`;
  const does = (on: string) => { const xs = v.items.filter((x) => x.date === on), timed = xs.filter((x) => at(x.hour)), rest = xs.filter((x) => !at(x.hour)); return timed.map((x) => at(x.hour) + bare(x)).join('、') + (timed.length && rest.length ? `（${rest.map(more).join('；')}）` : rest.map(bare).join('、')); };
  // 时辰有一件没定的，不说「时辰都在单子上」
  return `${who}${ds.map((x, i) => `${day(x, i)}${does(x)}`).join('，')}，${v.items.every((x) => x.hour) ? '日子和时辰' : '日子'}都在单子上${n ? '，东西提前备好' : ''}。`;
}
