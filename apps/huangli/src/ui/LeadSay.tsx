/**
 * 某一天的那句话（services/talk.ts talkOn，D-0044）：今日页首句、「明天」那行、选日子没选事的大日历、宿曜页都由它挑，所以同一天说的是同一句。
 * 不画东西，挑好了交给 onSay。单独一个文件按需加载：四格的句子不进首屏。
 */
import { useEffect } from 'react';
import { nowClock, type AlmanacLeafData, type EventId } from '../domain/almanacShared';
import type { Talk } from '../domain/talk';
import type { Home } from '../domain/homeSay';
import { homeNow, mineDay } from '../services/digest';
import { forMeDays } from '../services/forMe';
import { meBirth, useJia, type Jia } from '../services/jia';
import { useDrive } from '../services/drive';
import { farDriver, keepTalk, talkOn, tripsOf } from '../services/talk';
import { useRemote } from './common';

/** birth 这位从 from 起 n 天的四格；「今天对你」（ForMe.tsx）用同一份，只取一次。 */
export const useDays = (birth: string | undefined, from: string, n: number, jia: Jia) => {
  const key = birth && birth <= from ? `forme:${birth}:${from}:${n}:${JSON.stringify(jia)}` : null;
  const r = useRemote(key, () => forMeDays(birth!, from, n, jia).then((days) => ({ key, days })));
  return { days: r.data?.key === key ? r.data?.days : undefined, failed: !!key && !!r.error };
};

/** leaf 是没按我家算的那份（和提醒同一份料），tiers 按我家合看过的（common.tsx mineTiers）。home：家里的情况，不传按现在的。gone：今天好钟点过了的几件，不当宜的说（N36-A）。 */
export function LeadSay({ leaf, tiers: tiers0, gone, home, onSay }: { leaf: AlmanacLeafData; tiers: AlmanacLeafData['tiers']; gone?: EventId[]; home?: Home; onSay: (t: Talk) => void }) {
  const [jia] = useJia(), tiers = tiers0 && gone?.length ? { ...tiers0, ...Object.fromEntries(gone.map((e) => [e, '平'])) } as typeof tiers0 : tiers0;
  const today = nowClock().day, d = leaf.date, birth = meBirth(jia);
  // 今天、明天和「今天对你」同一次取 8 天
  const near = Date.parse(d) - Date.parse(today) <= 864e5 && d >= today;
  const { days, failed } = useDays(birth, near ? today : d, near ? 8 : 1, jia);
  const car = useDrive(), tk = farDriver(today) && near ? `trip:${today}:${car.wd ?? ''}` : null, trip = useRemote(tk, () => tripsOf(today));
  const f = days?.find((x) => x.date === d), wait = (!!birth && birth <= d && !f && !failed) || (!!tk && !trip.data && !trip.error);
  const t = talkOn(mineDay(leaf, tiers, home ?? homeNow(today)), f, days, wait, trip.data ?? undefined), key = JSON.stringify(t);
  useEffect(() => { if (t) { keepTalk(t); onSay(t); } }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
