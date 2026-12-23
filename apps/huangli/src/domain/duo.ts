/**
 * 今天和 TA（D-0043 第七节）：两人各自「今天对你」里和人、出门两件的词合成一句，不另造说法，不打分，不说谁克谁。
 */
import { dayNo } from './dayTip';
import type { ForMe, Kind } from './forMe';

const wday = (d: string) => `周${'日一二三四五六'[new Date(`${d}T00:00:00Z`).getUTCDay()]}`;
const word = (f: ForMe, k: Kind) => f.items.find((x) => x.kind === k)!.word;
const slow = (f: ForMe) => word(f, 'ren') === '缓一缓';
/** ta：怎么叫 TA。me：自己写「你」。day：今天、明天。 */
export function duoSay(me: ForMe, ta: ForMe, name: string, day = '今天'): string {
  const a = word(me, 'ren'), b = word(ta, 'ren');
  // 五句轮着说，隔七天、十四天都不是同一句（N09-5）
  const say = (xs: string[]) => xs[dayNo(me.date) % xs.length];
  if (slow(me) && slow(ta)) return say([`${day}都慢半拍，各忙各的，要紧话隔天说`, `${day}都不爱应酬，报个平安就好`, `${day}各过各的也自在，想聊的先记着`, `见面不急在${day}，往后挪一挪`, `${day}话少一点，早点各自休息`]);
  // 只说日子，不替 TA 说心里怎么想（N31-5）
  if (slow(ta)) return say([`${day}对${name}不算顺，发个消息就好，要紧话隔天说`, `${day}不急着约${name}，问候一句就够了`, `${day}先不约${name}，回得慢别催`, `${day}和${name}少说两句，电话改成留言`, `${day}不拉${name}出门，送份点心就好`]);
  if (slow(me)) return say([`你${day}先歇歇，${name}约你也不用赶，要紧话隔天说`, `你${day}不爱应酬，跟${name}说一声改天`, `${day}先顾好自己，${name}那边回个消息就好`, `你${day}话少，提前告诉${name}别多想`, `${day}不见面也行，和${name}通个电话就好`]);
  const go = word(me, 'men'), to = word(ta, 'men');
  const where = go === '缓一缓' || to === '缓一缓' ? '，就近见' : go === '顺' && to === '顺' ? '，走远点也行' : '';
  if (me.chong || ta.chong) return `${day}照平常来往${where}`; // 冲着哪一位的，不劝约（N31-5）
  // 合适的日子也五句轮着（r04-31-1）
  if (a === '顺' && b === '顺') return `${say([`两人${day}都合适见面`, `${day}和${name}吃顿饭正好`, `想见${name}，${day}就合适`, `${day}约${name}出来坐坐正好`, `${day}和${name}见一面，挺好`])}${where}`;
  if (a === '顺' || b === '顺') return `${say([`${day}合适约${name}见个面`, `${day}可以约${name}喝点东西`, `要约${name}，${day}可以`, `${day}和${name}碰个头，合适`, `${day}找${name}聊聊，可以`])}${where}`;
  return `${say([`${day}照平常来往`, `${day}和${name}照常，发个消息也好`, `${day}和${name}照平常过`, `${day}和${name}想见就见，不用挑`, `${day}和${name}照常来往`])}${where}`;
}
/** 约 TA 合适的日子，全列：两人都不缓、至少一人顺；best 两人都顺。只看那一天，哪天打开都一样；首页、这一周、提醒都从这里取（N17-A）。 */
export const duoDays = (me: ForMe[], ta: ForMe[]): { d: string; best: boolean }[] => me.flatMap((m, i) => {
  const t = ta[i];
  if (t?.date !== m.date || slow(m) || slow(t) || m.chong || t.chong) return [];
  const n = Number(word(m, 'ren') === '顺') + Number(word(t, 'ren') === '顺');
  return n ? [{ d: m.date, best: n === 2 }] : [];
});
/** 「往后几天约，明天也行，周五更好」：合适的都列上，晚上再说「明天合适约」就不是另一个答案（漏一天，和「这一周」、提醒就对不上：r01-30-1、r04-30-2）。xs 从明天起；没有给空。 */
export function duoAhead(xs: { d: string; best: boolean }[], day: (d: string) => string): string {
  const best = xs.filter((x) => x.best).map((x) => day(x.d)), ok = xs.filter((x) => !x.best).map((x) => day(x.d));
  if (!best.length || !ok.length) { const all = [...best, ...ok]; return !all.length ? '' : all.length === 1 ? `往后几天约，挑${all[0]}` : `往后几天约，${all.length > 5 ? '多半' : all.join('、')}都行`; }
  return `往后几天约，${ok.length > 3 ? '多半都行' : `${ok.join('、')}${ok.length > 1 ? '都' : '也'}行`}，${best.length > 4 ? '多半天天都合适' : `${best.join('、')}更好`}`;
}
/**
 * 前一晚说一声「明天合适约小雅」：一周（周一起）最多两回，两人都顺的优先，两回隔开一天以上；只有一天合适的那周，周日晚上先说一声挑哪天。都不合适的那周不说（N17-5）。
 * d 是响的那天晚上。title 单独看得懂（和别的并成一条时只剩它）。
 */
export function duoNotes(me: ForMe[], ta: ForMe[], name: string): { d: string; title: string; body: string }[] {
  const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const weeks = new Map<string, { d: string; both: boolean; say: string }[]>();
  me.forEach((m, i) => {
    const t = ta[i], mon = shift(m.date, -((new Date(`${m.date}T00:00:00Z`).getUTCDay() + 6) % 7));
    if (!i || t?.date !== m.date || !duoDays([m], [t]).length) return; // 头一天的前一晚已经过了
    weeks.set(mon, [...(weeks.get(mon) ?? []), { d: m.date, both: word(m, 'ren') === word(t, 'ren'), say: duoSay(m, t, name, '明天') }]);
  });
  return [...weeks].flatMap(([mon, xs]) => {
    const [a, ...rest] = [...xs].sort((x, y) => Number(y.both) - Number(x.both) || (x.d < y.d ? -1 : 1));
    const b = rest.find((x) => Math.abs(dayNo(x.d) - dayNo(a.d)) > 1);
    // 明天也行、后面几天有更好的，照首页那句说全（N17-A）
    const better = (x: { d: string; both: boolean }) => { const n = x.both ? undefined : [...weeks.values()].flat().find((y) => y.both && y.d > x.d && dayNo(y.d) - dayNo(x.d) < 7); return n ? `不急的，${wday(n.d)}更好。` : ''; };
    const eve = [a, ...(b ? [b] : [])].map((x) => ({ d: shift(x.d, -1), title: x.both ? `明天你和${name}都合适见面` : `明天合适约${name}见个面`, body: `${/，(.+)$/.exec(x.say)?.[1] ?? '想约的，今晚说一声'}。${better(x)}` }));
    const sun = shift(mon, -1);
    return b || a.d <= shift(mon, 1) || sun < me[0].date ? eve : [{ d: sun, title: `下周约${name}，挑${wday(a.d)}`, body: '别的日子发个消息就好。' }, ...eve];
  }).sort((x, y) => (x.d < y.d ? -1 : 1));
}
