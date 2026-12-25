/**
 * 「我家九宫格」从「我家」取什么：大门朝向、家里人的出生年、办婚事的新娘属什么。
 * 推算页、每月换月那天的提醒、手机日历用的是同一份，说的话都出自 domain/wojia.ts。
 */
import { SHAN_RING } from '../domain/almanacShared';
import { shareBase } from '../domain/calendarShare';
import type { IcsDay } from '../domain/ics';
import type { Notice } from '../domain/remind';
import { changes, jieMonthOf, stepMonth, wojia, type Home, type Who } from '../domain/wojia';
import { fangOf } from '../domain/compass';
import { mainZhi, wenchang } from '../domain/wenchang';
import { gzFor, jiaNames, loadStore, meBirth, type Jia } from './jia';

/** 填过朝向、住人的地方：家、另外的地方。店铺没有床和书桌，不列。 */
export const homesOf = (j: Jia): { name: string; shan: string }[] => [{ name: '家', shan: j.shan ?? '' }, ...(j.places ?? []).filter((p) => !p.shop).map(({ name, shan }) => ({ name, shan }))].filter((p) => p.shan);

/** 要在图上标书桌的人：大人，和满三岁的孩子（再小的还用不上书桌，和「文昌位与考试」同一条线）。 */
export function familyOf(j: Jia, today: string): Who[] {
  const small = `${Number(today.slice(0, 4)) - 3}${today.slice(4)}`;
  const [a, b] = jiaNames(j);
  const grown: [string, string | undefined][] = j.single ? [[a, j.birth || j.nvBirth]] : [[a, j.birth], [b, j.nvBirth]];
  return [
    ...grown.flatMap(([name, d]) => (d && d <= today ? [{ name, gz: gzFor(j, d)! }] : [])),
    ...(j.kids ?? []).flatMap((k) => (k.birth && k.birth <= small ? [{ name: k.name?.trim() || '宝宝', gz: gzFor(j, k.birth)!, kid: true }] : [])),
  ];
}
export const homeOf = (j: Jia, shan: string, today: string): Home => ({ shan, people: familyOf(j, today), ...(j.engaged && j.nvBirth ? { bride: gzFor(j, j.nvBirth)![1] } : {}) });

/** 他的书桌放哪边（按出生年，和「文昌位与考试」同一算法）；没填生日的不说。 */
export function deskFang(today: string): string {
  const s = loadStore(), j = s.sets[s.cur] ?? {}, b = meBirth(j), gz = b && gzFor(j, b);
  return gz ? fangOf('子丑寅卯辰巳午未申酉戌亥'.indexOf(mainZhi(wenchang(gz, today)).zhi) * 30) : '';
}

/** 「我家」没填朝向的，用推算里上次点的那个（toolKit.tsx keepShan 记的）。 */
function lastPicked(): string {
  try { const s = localStorage.getItem('huangli.lastShan') ?? ''; return SHAN_RING.includes(s) ? s : ''; } catch { return ''; }
}

const TITLE = '家里哪边好，这个月换了';
/** 每个月换月那天上午 10 点说一声哪边变了：排往后三个月，每次打开 App 重排（services/remind.ts）。 */
export function wojiaNotes(today: string): (Notice & { rank: 2 })[] {
  const s = loadStore(), j = s.sets[s.cur] ?? {}, shan = homesOf(j)[0]?.shan || lastPicked();
  if (!shan) return [];
  const home = homeOf(j, shan, today), m0 = jieMonthOf(today);
  // 从上个月排起：换月当天早上打开过 App 的，10 点那条照样响
  const ws = [-1, 0, 1, 2, 3].map((k) => wojia(home, stepMonth(m0, k)));
  return ws.slice(1).flatMap((w, i) => (w.a >= today ? [{ rank: 2 as const, at: `${w.a}T10:00`, title: TITLE, body: changes(ws[i], w).join(''), hash: '#/tuisuan/wojia' }] : []));
}
/** 网页放进手机日历：往后一年十二次换月。full：不是会员的只写下个月变什么，再往后的到那天点开看。 */
export function wojiaDays(home: Home, today: string, full: boolean): IcsDay[] {
  const m0 = jieMonthOf(today), url = `${shareBase()}#/tuisuan/wojia`;
  return Array.from({ length: 12 }, (_, i) => {
    const [a, b] = [stepMonth(m0, i), stepMonth(m0, i + 1)];
    return { title: TITLE, date: b.a, morning: true, url, note: full || !i ? changes(wojia(home, a), wojia(home, b)).join('') : '点开看这个月换到哪边。' };
  });
}
