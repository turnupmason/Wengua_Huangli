/** 搜索答的那句下面另接的一小块，按需加载：今天是不是这一天（和首页同一份当天的黄历，r25h-5）；把这几天放进手机日历。 */
import { nowClock, type AlmanacLeafData } from '../domain/almanacShared';
import { shareBase } from '../domain/calendarShare';
import type { EventSearch } from '../domain/eventSearch';
import { explainPengzu, explainWangxiang } from '../domain/leafExplain';
import { starPlain } from '../domain/plain';
import { fetchLeaf, fetchZiliao } from '../services/api';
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
export default function SearchMore({ at = '', cal }: NonNullable<EventSearch['extra']>) {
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
      {say && <p className="alm-why-note">{tidy(say)}</p>}
      {cal && <div className="pick-meet"><CalendarButton label={cal.label} name={cal.title} days={() => cal.dates.map((d) => ({ title: cal.title, date: d, note: cal.note, url: `${shareBase()}#/today?d=${d}` }))} /></div>}
    </>
  );
}
