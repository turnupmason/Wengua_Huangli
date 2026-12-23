/** 「今天对你」（src/domain/forMe.ts）要的黄历等级：和今日页常看、选日子同一个接口、同一个判定（免费，生日不上传）。首页、分享图、小组件都从这里取。 */
import type { EventId } from '../domain/almanacShared';
import { FOR_ME_EVENTS, allSlow, forMe, forMeCard, forMeLine, shortSay, slowSay, type ForMe, type Now, type Tiers } from '../domain/forMe';
import type { MineNote } from '../domain/remind';
import { nowClock } from '../domain/almanacShared';
import { fetchOften } from './api';
import { homeNow } from './digest';
import { leadBirth, loadStore, type Jia } from './jia';
import { pickDefaultsFor } from './pickArgs';

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const curJia = (): Jia => { const s = loadStore(); return s.sets[s.cur] ?? {}; };

/** 从 from 起 n 天黄历那几件事的等级（按我家算）；接口一次 8 天。白天没有能用的时辰的不算吉日，和常看一样。 */
export async function forMeTiers(from: string, n: number, jia: Jia = curJia()): Promise<{ date: string; tiers: Tiers }[]> {
  const at = pickDefaultsFor(jia, nowClock().day);
  const items = FOR_ME_EVENTS.map((e) => { const a = at(e); return { e, couple: a.couple, zhu: a.zhu }; });
  const parts = await Promise.all(Array.from({ length: Math.ceil(n / 8) }, (_, i) => fetchOften(plus(from, i * 8), Math.min(8, n - i * 8), items)));
  return parts.flatMap((p) => p.days.map((d) => ({ date: d.date, tiers: Object.fromEntries(d.tiers.map((t, i) => [FOR_ME_EVENTS[i], t.none && /吉/.test(t.tier) ? '平' : t.tier])) as Partial<Record<EventId, string>> })));
}
/** birth 这位从 from 起 n 天，每天四件；那半句照家里的情况换（怀孕、没满月、要开店，和每天一句同一份）。 */
export async function forMeDays(birth: string, from: string, n: number, jia?: Jia): Promise<ForMe[]> {
  const today = nowClock().day;
  const h = homeNow(from < today ? from : today); // 补记昨天的（规律页），那天定的事也算
  const lead = leadBirth(curJia());
  const now = (d: string): Now => ({ preg: h.preg?.(d), yue: h.yue?.(d), open: !!h.open && d < h.open, shop: !!h.shop && d >= h.shop, wed: h.wed, mourn: h.mourn?.(d), alt: birth !== lead, fix: h.days.find((x) => x.date === d) });
  return (await forMeTiers(from, n, jia)).map((x) => forMe(birth, x.date, x.tiers, now(x.date))).filter((x): x is ForMe => !!x);
}
/** 主事那位某天的图上内容；没填生日给空。怀孕、要开店这些不带进图里，发出去别人看得见。 */
export async function forMeCardOn(date: string, day: string) {
  const jia = curJia(), birth = leadBirth(jia), t = birth ? (await forMeTiers(date, 1, jia))[0] : undefined;
  const f = t && forMe(birth!, date, t.tiers);
  return f && forMeCard(f, day);
}
/** 每天那条提醒里说的（N08-3）：出门那格在前，两种说法、照常过这类没话说的不放。 */
export const mineNote = (f: ForMe): MineNote => ({
  items: allSlow(f) ? [{ head: '不用赶', say: slowSay(f), slow: true }]
    : [...f.items].sort((a, b) => Number(b.kind === 'men') - Number(a.kind === 'men')).filter((x) => !/^两/.test(x.say)).map((x) => ({ head: `${x.name}${x.word}`, say: shortSay(x.say), slow: x.word === '缓一缓' })),
  slow: f.items.filter((x) => x.word === '缓一缓').length > 1,
});
/** 往后 n 天的；没填生日、断网给 undefined。 */
export async function mineNotes(from: string, n: number, jia: Jia = curJia()): Promise<Record<string, MineNote> | undefined> {
  const birth = leadBirth(jia);
  return birth && n ? forMeDays(birth, from, n, jia).then((xs) => Object.fromEntries(xs.map((f) => [f.date, mineNote(f)])), () => undefined) : undefined;
}
/** 主事那位某天的一句话（「今天平常见面、办事顺：约老朋友，今天正好。」）；没填生日给空串。 */
export async function forMeLineOn(date: string, day = '今天'): Promise<string> {
  const jia = curJia(), birth = leadBirth(jia);
  const f = birth ? (await forMeDays(birth, date, 1, jia))[0] : undefined;
  return f ? forMeLine(f, day) : '';
}
