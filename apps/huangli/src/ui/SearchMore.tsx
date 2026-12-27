/** 搜索答的那句下面另接的一小块，按需加载：今天是不是这一天（和首页同一份当天的黄历，r25h-5）；把这几天放进手机日历。 */
import { nowClock, type AlmanacLeafData } from '../domain/almanacShared';
import { shareBase } from '../domain/calendarShare';
import type { EventSearch } from '../domain/eventSearch';
import { goodHours } from '../domain/goodHours';
import { zhiRange } from '../domain/hourSay';
import { bigBad } from '../domain/laoJi';
import { explainPengzu, explainWangxiang } from '../domain/leafExplain';
import { starPlain } from '../domain/plain';
import { md } from '../domain/searchDays';
import { fetchLeaf, fetchZiliao } from '../services/api';
import { hoursFor } from '../services/hours';
import { useJia } from '../services/jia';
import { CalendarButton } from './AddToCalendar';
import { useRemote } from './common';
import { tidy } from './tidy';

/** 撕页上就有的；w 是要对的那一个（「破」「黑道」），没有就只说今天是什么 */
const LEAF: Record<string, (f: AlmanacLeafData, w: string) => string> = {
  dao: (f, w) => (f.huangHei === w ? `就是${w}日` : `不是${w}日${/道$/.test(f.huangHei) ? `，是${f.huangHei}日` : ''}`),
  jianchu: (f, w) => (!w ? `是${f.jianchu}日` : f.jianchu === w ? `就是${w}日` : `不是${w}日，是${f.jianchu}日`),
  chong: (f) => `冲${f.chong}、煞${f.sha}`,
  pengzu: (f) => `是${f.ganzhi}日：${explainPengzu(f.ganzhi).split('。')[0]}`,
  gz: (f) => `是${f.yearGanzhi}年${f.monthGanzhi}月${f.ganzhi}日`,
  xiu: (f, w) => (f.xiu === w ? `就轮到${w}` : `轮到的是${f.xiu}`),
  star: (f) => `轮到的是${starPlain(f.star).name}`,
  zibai: (f) => (f.zibai ? `轮到的是${f.zibai.slice(0, 2)}，${/白|紫/.test(f.zibai.slice(0, 2)) ? '吉星' : '凶星'}` : ''),
  wang: (f) => (f.wangxiang ? `${f.wangxiang}。${explainWangxiang(f.wangxiang).replace(/。$/, '')}` : ''),
  wu: (f) => (f.wu ? `${f.wu.n ? `是${f.wu.n}，` : '是'}${f.wu.say.replace(/。$/, '')}` : ''),
  ji: (f, w) => (f.ji.includes(w) ? '就是' : '不是'),
};
/** 不用挑日子的事，他说了哪天、哪几天：答那天顺不顺；问几点的给好时辰。宜忌照那天的撕页，不另判。 */
function DaysSay({ days, say = '', hour, cut }: { days: string[]; say?: string; hour?: true; cut?: true }) {
  const [jia] = useJia(), k = `asked:${days.join()}:${hour ? JSON.stringify(jia) : ''}`, r = useRemote(k, async () => {
    const xs = (await Promise.all(days.map((d) => fetchLeaf(d)))).map((f, i) => ({ d: days[i], bad: bigBad(f.ji), good: /黄道|可用/.test(f.huangHei) && !bigBad(f.ji) })), { day, h } = nowClock();
    const hs = hour && days.length === 1 ? (await fetchZiliao(days[0])).hours : []; // 冲家里人的钟点不荐，和今日那一行同一份
    const g = hs.length ? goodHours(hs, new Set(hoursFor(hs, jia).off.map((o) => o.zhi)), days[0] === day ? h : undefined).good.map((x) => zhiRange(x.zhi)) : [];
    const list = (ys: typeof xs) => ys.map((x) => `${Number(x.d.slice(5, 7))}月${Number(x.d.slice(8))}日（周${'日一二三四五六'[new Date(`${x.d}T12:00:00Z`).getUTCDay()]}）`).join('、'), good = xs.filter((x) => x.good), bad = xs.filter((x) => x.bad);
    if (xs.length === 1) return `${say}是${md(days[0])}：${xs[0].bad ? '老黄历说这天大事不宜，这种小事照办；想图个顺，前后错开一天。' : xs[0].good ? '是黄道日，顺，照办就好。' : '平平常常，照办就好。'}${hour ? (g.length ? `钟点挑 ${g.join('、')}。` : '好钟点已经过了，照你方便。') : ''}`;
    return `${say}${cut ? '，先看头两周' : ''}：${good.length ? `想图个顺，挑${list(good.slice(0, 4))}` : '没有特别顺的，哪天都平常'}${bad.length && bad.length < xs.length ? `；${list(bad.slice(0, 4))}老黄历说大事不宜，能错开就错开` : ''}。`;
  });
  return r.dataKey === k && r.data ? <p className="alm-why-note" role="status">{tidy(r.data)}</p> : null;
}
export default function SearchMore({ at = '', cal, days, say: when, hour, cut }: NonNullable<EventSearch['extra']>) {
  const day = nowClock().day, [key, want = ''] = at.split(':'), leaf = LEAF[key], d0 = `${Number(day.slice(5, 7))}月${Number(day.slice(8))}日`;
  const k = at ? `term:${at}:${day}` : null, r = useRemote(k, async () => {
    if (leaf) { const t = leaf(await fetchLeaf(day), want); return t && `今天（${d0}）${t}。`; }
    const secs = (await fetchZiliao(day)).sections;
    if (key === 'shen') {
      const all = (secs.find((s) => s.id === 'shensha')?.rows ?? []).flatMap(([, v]) => v.split('、')), has = want.split(' ').filter((n) => all.includes(n));
      return all.length ? `今天（${d0}）${has.length ? `有${has.join('、')}` : '没有'}。` : '';
    }
    const t = secs.find((s) => s.id === key)?.now ?? '';
    return t && `${/yunqi|suiming/.test(key) ? '今年' : `今天（${d0}）`}${/^这天/.test(t) ? t.slice(2) : `：${t}`}`;
  }), say = r.dataKey === k ? r.data : ''; // 换了词，不留着上一个词的那句
  return (
    <>
      {days && <DaysSay days={days} say={when} hour={hour} cut={cut} />}
      {say && <p className="alm-why-note">{tidy(say)}</p>}
      {cal && <div className="pick-meet"><CalendarButton label={cal.label} name={cal.title} days={() => cal.dates.map((d) => ({ title: cal.title, date: d, note: cal.note, url: `${shareBase()}#/today?d=${d}` }))} /></div>}
    </>
  );
}
