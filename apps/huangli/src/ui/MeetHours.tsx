/** 搜「表白」「约会」这类（第十轮复测 p05-5）：直接给今天和最近的周末几点合适；时辰就是今日页那一套，按「我家」去掉冲自己的。 */
import { nowClock } from '../domain/almanacShared';
import { zhiRange } from '../domain/hourSay';
import { jieTag } from '../domain/hourLabels';
import { fetchZiliao } from '../services/api';
import { useJia } from '../services/jia';
import { useRemote, WEEK, weekday } from './common';
import { hoursFor } from './TodayView';
import { tidy } from './tidy';

/** 见面多在上午 9 点到晚上 9 点 */
const MEET = '巳午未申酉戌';
const LV = ['大吉', '吉', '次吉'];
export function meetDays(today: string): string[] {
  const at = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  return [0, 1, 2, 3, 4, 5, 6, 7].map(at).filter((d, i) => !i || weekday(d) % 6 === 0).slice(0, 3);
}
export default function MeetHours() {
  const [jia] = useJia();
  const { day, h } = nowClock();
  const days = meetDays(day);
  const r = useRemote(`meet:${days.join()}`, () => Promise.all(days.map((d) => fetchZiliao(d))));
  if (!r.data) return r.error ? null : <p className="alm-why-note" role="status">正在看这几天几点合适…</p>;
  return (
    <div className="pick-meet">
      {days.map((d, i) => {
        const left = hoursFor(r.data![i].hours, jia).hours.filter((x) => MEET.includes(x.zhi) && !jieTag(x) && (d !== day || 2 * '子丑寅卯辰巳午未申酉戌亥'.indexOf(x.zhi) + 1 > h));
        const lv = LV.find((v) => left.some((x) => x.verdict === v));
        const pick = left.filter((x) => x.verdict === lv).slice(0, 2);
        return <p key={d}>{tidy(`${d === day ? '今天' : `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`}（周${WEEK[weekday(d)]}）：${lv ? `${pick.map((x) => zhiRange(x.zhi)).join('、')}合适（${lv}）` : left.length ? '白天到晚上 9 点没有特别好的时辰，挑两人方便的就行' : '合适的钟点已经过了'}`)}</p>;
      })}
    </div>
  );
}
