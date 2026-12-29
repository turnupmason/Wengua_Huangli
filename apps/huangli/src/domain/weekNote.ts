/**
 * 周日晚上说一句下周（D-0043 第四节）：自己定的、家里的、节日在前，再说哪几天吉利。都没有就不响。
 * days：每天一句（server/digest.ts），j 是「吉利的一天」，同今日页。
 */
import { isDay } from './countdown';
import { plus, weekOf } from './familyDays';
import type { DigestDay } from './digest';
import type { Notice } from './remind';
import { HUSH } from './secret';

export const WEEK_AT = '19:00';
export function weekNotes(from: string, own: { name: string; date: string }[], days: DigestDay[]): Notice[] {
  const out: Notice[] = [];
  const end = days[days.length - 1]?.d ?? '';
  const first = plus(from, (7 - new Date(`${from}T00:00:00Z`).getUTCDay()) % 7);
  for (let sun = first; plus(sun, 7) <= end; sun = plus(sun, 7)) {
    const inWeek = (d: string) => d > sun && d <= plus(sun, 7);
    const mine = own.filter((x) => inWeek(x.date)).sort((a, b) => (a.date < b.date ? -1 : 1));
    const good = days.filter((x) => x.j && inWeek(x.d) && !mine.some((v) => v.date === x.d && /忌日|七$|百日$/.test(v.name)) /* 做七那天不叫人办事 */).map((x) => weekOf(x.d));
    const say = [
      mine.length ? `${mine.slice(0, 3).map((x, i) => `${mine[i - 1]?.date === x.date ? (isDay(x.name) ? '也' : '还要') : weekOf(x.date)}${x.name === HUSH ? '有件' : isDay(x.name) ? '是' : ''}${x.name}`.replace('还要有件', '还有件')).join('，')}${mine.length > 3 ? `，还有 ${mine.length - 3} 件` : ''}。` : '',
      good.length === 1 && mine.slice(0, 3).some((x) => weekOf(x.date) === good[0]) ? `${good[0]}也吉利。` /* 「周五续租。周五吉利，要办事先挑这天」 */ : good.length ? `${good.join('、')}${good.length > 1 ? '都' : ''}吉利，要办事先挑这几天。`.replace('这几天', good.length > 1 ? '这几天' : '这天') : '',
    ].join('');
    if (say) out.push({ at: `${sun}T${WEEK_AT}`, title: '下周怎么安排', body: say, hash: '#/zhou' });
  }
  return out;
}
