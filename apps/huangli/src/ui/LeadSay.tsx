/**
 * 某一天的那句话（services/talk.ts talkOn，D-0044）：今日页首句、「明天」那行、选日子没选事的大日历、宿曜页都由它挑，所以同一天说的是同一句。
 * 不画东西，挑好了交给 onSay。单独一个文件按需加载：四格的句子不进首屏。
 */
import { useEffect } from 'react';
import { nowClock, type AlmanacLeafData, type EventId } from '../domain/almanacShared';
import type { Talk } from '../domain/talk';
import { dueOn, type Home } from '../domain/homeSay';
import { avoidLeft } from '../domain/drive';
import { homeNow, mineDay, tipEvent } from '../services/digest';
import { farDay, soonOk, withFar, withSoon } from '../services/homeLine';
import { meBirth, useJia, zhuFor, type Jia } from '../services/jia';
import { useDrive } from '../services/drive';
import { farOn, keepTalk, sharedTip, talkOn, tripsOf } from '../services/talk';
import { useOften, useRemote } from './common';

/** birth 这位从 from 起 n 天的四格；「今天对你」（ForMe.tsx）用同一份，只取一次。 */
export const useDays = (birth: string | undefined, from: string, n: number, jia: Jia) => {
  const key = birth && birth <= from ? `forme:${birth}:${from}:${n}:${JSON.stringify(jia)}` : null;
  const r = useRemote(key, () => import('../services/forMe') /* 带着农历库，没填生日的用不到 */.then((m) => m.forMeDays(birth!, from, n, jia)).then((days) => ({ key, days })));
  return { days: r.data?.key === key ? r.data?.days : undefined, failed: !!key && !!r.error };
};

/** 理发的钟点只跟着理发说：和别的事写在一句的（「今天理发、请客吃饭不错」），不让人以为请客也只能那几点（盲审五 w03m-8）。 */
export const cutSay = (say: string, hr: string) => say.replace(/[^；。]*理发[^；。]*/, (s) => `${s}，${/、/.test(s) ? '理发' : ''}挑 ${hr}`);

/** leaf 是没按我家算的那份（和提醒同一份料），tiers 按我家合看过的（common.tsx mineTiers）。home：家里的情况，不传按现在的。gone：今天好钟点过了的几件，不当宜的说（N36-A）。 */
export function LeadSay({ leaf, tiers: tiers0, gone, home, onSay }: { leaf: AlmanacLeafData; tiers: AlmanacLeafData['tiers']; gone?: EventId[]; home?: Home; onSay: (t: Talk) => void }) {
  const [jia] = useJia(), today = nowClock().day, d = leaf.date, birth = meBirth(jia);
  // 当天那件小事按他算宜不宜：宜栏、常看里没有的另问一声，和提醒同一份（N11g-7）
  const small = tipEvent(leaf), ask = small && zhuFor(jia) && tiers0?.[small] === leaf.tiers?.[small] ? small : undefined, o = useOften(d, ask ? [ask] : [], 1), mine = ask && o.tierOn(ask)?.tier;
  const tiers = tiers0 && { ...tiers0, ...(mine ? { [ask]: mine } : {}), ...Object.fromEntries((gone ?? []).map((e) => [e, '平'])) } as typeof tiers0;
  const soon = useRemote(soonOk(today) ? null : `soon:${today}:${JSON.stringify(jia)}`, () => withSoon(today).then(() => true));
  // 翻到一个多月以后的那天：那天是不是家里的忌日、做七，先算好再说第一句（g29）
  const farKey = d > today && !soon.loading && farDay(d) ? `far:${d}:${JSON.stringify(jia)}` : null, farR = useRemote(farKey, () => withFar(d).then(() => true));
  // 今天、明天和「今天对你」同一次取 8 天；翻到别的日子也取 8 天，四件全缓的才说得出小事放哪天
  const gap = (Date.parse(d) - Date.parse(today)) / 864e5, near = gap >= 0 && gap <= 1, n = near ? 16 : 35;
  const { days, failed } = useDays(birth, near ? today : d, 8, jia);
  const car = useDrive(), tk = gap >= 0 && gap < n && farOn(today)(d) ? `trip:${today}:${n}:${car.wd ?? ''}` : null, trip = useRemote(tk, () => tripsOf(today, n));
  const f = days?.find((x) => x.date === d), wait = (!!birth && birth <= d && !f && !failed) || (!!tk && !trip.data && !trip.error) || (o.loading && !mine /* 手机上存着的先用 */) || soon.loading || (!!farKey && !farR.data && !farR.error);
  const x0 = mineDay(leaf, tiers, farKey ? homeNow(today) /* 另算的那份刚到，外面传进来的还是旧的 */ : home ?? homeNow(today)), st = sharedTip(d, x0.b), x = st && !birth && !x0.own && !x0.p.k ? { ...x0, p: { ...x0.p, t: st.t, s: st.s } } : x0 /* 朋友发来的那天，先看到他说的那一句（38d-3） */, t = talkOn(x, f, days, wait, trip.data ?? undefined, d === today && nowClock().h >= 17 && !!dueOn(homeNow(today), new Date(Date.parse(`${today}T00:00:00Z`) + 864e5).toISOString().slice(0, 10)) /* 晚上先说明天那件事了，下面今天这句也不拿「冲」吓人（r08-N3；原来 21 点以后会说） */);
  // 说今天宜理发的，几点去也在这一句里（r22e-4、r22f-5：看到就去剪了，钟点写在两屏以下）
  const hk = d === today && x.yi.some((v) => /理发/.test(v)) ? `cutclock:${d}:${nowClock().h}:${JSON.stringify(jia)}` /* 带上几点：那几点过了换下一段 */ : null, hq = useRemote(hk, () => import('../services/goodDays').then((m) => m.clockAt('titou', d)));
  // 几点去问到了整句一起出：头一句出现以后不再改口（r32h-5）
  const cut = !!hk && !!t && /理发/.test(t.say), hr = hq.data, held = cut && hq.loading, key = JSON.stringify([t, hr, held]);
  useEffect(() => { if (t && !held) { keepTalk(t, x, f); const say = cut && hr ? cutSay(t.say, hr) : t.say; onSay({ ...t, ...(cut && hr ? { cut: hr } : {}), say: d === today ? avoidLeft(say, nowClock().h) : say }); } }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
