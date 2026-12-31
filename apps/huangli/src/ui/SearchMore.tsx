/** 搜索答的那句下面另接的一小块，按需加载：今天是不是这一天（和首页同一份当天的黄历，r25h-5）；把这几天加到日历。 */
import { nowClock, showLabel, type AlmanacCellData, type AlmanacLeafData } from '../domain/almanacShared';
import { shareBase } from '../domain/calendarShare';
import type { EventSearch } from '../domain/eventSearch';
import { goodHours } from '../domain/goodHours';
import { zhiRange } from '../domain/hourSay';
import { bigBad } from '../domain/laoJi';
import { explainPengzu, explainWangxiang } from '../domain/leafExplain';
import { exampleOf, leafSummary, leafTags, starPlain } from '../domain/plain';
import { md } from '../domain/searchDays';
import { fetchLeaf, fetchMonth, fetchZiliao } from '../services/api';
import { hoursFor } from '../services/hours';
import { clashOf } from '../services/talk';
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
/** 问哪天是黄道日的：把那几天的黄道日列出来，大事也能挑的另说；和月历上那个点同一份 */
export function daoSay(days: string[], say: string, cells: AlmanacCellData[]): string {
  const xs = days.flatMap((d) => cells.find((c) => c.date === d) ?? []).filter((c) => c.huangdao) /* 月历头尾带着邻月的几天，一天只取一格 */, ok = xs.filter((c) => !c.soft && !c.baishi), one = days.length === 1;
  if (one) return `${say}（${md(days[0]).replace('（', '，')}${!xs.length ? '不是黄道日' : ok.length ? '是黄道日，大事也能挑' : '是黄道日，但能办的事不多，大事另挑'}。`;
  if (!xs.length) return `${say}没有黄道日了。`;
  const ms = [...new Set(xs.map((c) => c.date.slice(0, 7)))], all = xs.length < 5 ? xs.map((c) => md(c.date)).join('、') : ms.map((m) => `${Number(m.slice(5))}月${xs.filter((c) => c.date.startsWith(m)).map((c) => Number(c.date.slice(8))).join('、')}日`).join('；');
  return `${say}的黄道日：${all}。${ok.length === xs.length ? '大事也能挑。' : ok.length ? `大事也能挑的有 ${ok.length} 天${ok.length > 6 ? '，先列 6 天' : ''}，别的几天能办的事不多。\n${ok.slice(0, 6).map((c) => md(c.date)).join('、')}` : '不过这几天能办的事不多，大事另挑。'}`;
}
/** 不用挑日子的事，他说了哪天、哪几天：答那天顺不顺、几点好；没说的（near）答今天，再给最近顺的几天。宜忌照那天的撕页，不另判。 */
function DaysSay({ days, say = '', hour, cut, near, pick, dao, avoid = '', what, eat }: { eat?: true; avoid?: string; what?: true; days: string[]; say?: string; hour?: true; cut?: true; near?: true; pick?: true; dao?: true }) {
  const [jia] = useJia(), k = `asked:${days.join()}:${say}:${[hour, cut, near, pick, dao, avoid, what, eat]}:${JSON.stringify(jia)}`, r = useRemote(k, async () => {
    if (dao) return daoSay(days, say, (await Promise.all([...new Set(days.map((d) => d.slice(0, 7)))].map(fetchMonth))).flat());
    const { day, h } = nowClock(), one = near || days.length === 1;
    const [leaves, hs] = await Promise.all([Promise.all(days.map((d) => fetchLeaf(d))), hour && one ? fetchZiliao(days[0]).then((z) => z.hours) : null]); // 冲家里人的钟点不荐，和今日那一行同一份
    const clash = clashOf(jia, day), Z = '子丑寅卯辰巳午未申酉戌亥', own = (gz: string) => !!clash({ c: gz[0] + Z[(Z.indexOf(gz[1]) + 6) % 12], g: gz }); // 冲你的那天不当顺的荐（盲审六 x50m-4）
    const xs = leaves.map((f, i) => ({ d: days[i], bad: bigBad(f.ji), out: f.ji.some((j) => /出行/.test(j)), good: !(avoid && f.ganzhi.endsWith(avoid)) && !own(f.ganzhi) && leafTags(f)[0].good === true /* 点进去那天写着「能办的事不多」的，不叫人挑（盲审三 t27m-4） */ }));
    const g = hs ? goodHours(hs, new Set(hoursFor(hs, jia).off.map((o) => o.zhi)), days[0] === day ? h : undefined).good.map((x) => zhiRange(x.zhi)) : [];
    const list = (ys: typeof xs) => ys.slice(0, 4).map((x) => md(x.d)).join('、'), good = xs.filter((x) => x.good), bad = xs.filter((x) => x.bad);
    if (one) {
      const x = xs[0], d = md(x.d), next = near ? good.filter((y) => y !== x && !y.out /* 送外卖、修车荐的那天，点进去别写着忌出行（盲审六 x25f-6） */).slice(0, 3) : [];
      return `${near ? `今天（${d.replace(/（.*/, '')}）` : say.replace(/^\d{4}年/, '').replace(/[号日]?$/, '日') === d.replace(/（.*/, '') ? `${/^\d{4}年/.exec(say)?.[0] ?? ''}${d}：` : `${say}是${d}：`}${x.bad ? `老黄历说这天${!near && /大事小事都另挑/.test(leafSummary(leaves[0].huangHei, leaves[0].yi, leaves[0].ji, '这天', leaves[0].tiers).text) ? '大事小事都另挑日子，上班、平常出门照常，日子定了的照办' /* 和今日页、选日子那天一个说法（盲审七 y27f-8） */ : `大事不宜，${near ? '这种小事照办' : '小事照办，日子定了的也照办' /* 接亲、出海也走这一行，不说成小事；前后那天多半也不宜，不叫人错开（盲审五 w52f-1） */}`}。` : eat && leaves[0].yi.includes('宴客开席') ? '宜宴客，约人吃饭不错。' /* 和今日页那天的宜一个说法（盲审七 y04m-9） */ : x.good ? '是黄道日，顺，照办就好。' : '平平常常，照办就好。'}${hour ? (g.length ? `钟点挑 ${g.join('、')}。` : days[0] === day ? '今天好的钟点已经过了，照你方便。' : '钟点照你方便。') : ''}${next.length ? `往后想图个顺，最近的是${list(next)}。` : ''}`;
    }
    if (what && days.length < 4) return `${xs.map((x, i) => `${md(x.d)}${x.bad ? '老黄历说大事不宜' : ((ys) => (ys.length ? `宜${ys.join('、')}` : '平平常常'))(exampleOf(leaves[i].yi).map(showLabel))}。`).join('\n')}\n要办哪件，搜那一件看得准。`; // 光搜「周末」（盲审六 x57m-1）
    const lead = `${say}${cut ? '，先看头两周' : ''}：`, but = bad.length ? `${list(bad)}${bad.length > 4 ? '这几天' : ''}老黄历说大事不宜，小事照办` : '';
    if (pick && xs.length < 5) return `你问的${xs.map((x) => `${md(x.d)}${x.bad ? '老黄历说大事不宜' : x.good ? '是黄道日，顺' : '平平常常'}`).join('；')}。${good.length ? `就挑${md(good[0].d)}。` : '哪天方便哪天去。'}`;
    if (good.length) return `${lead}想图个顺，挑${list(good)}。${but && `\n${but}。`}`; // 好的、要错开的各一段（盲审五 w32m-2）
    return `${lead}${bad.length === xs.length ? '老黄历说这几天大事都不宜，平常小事照办，不急的往后放一放' : but ? `没有特别顺的。${but}，别的日子平平常常` : '没有特别顺的，哪天都平平常常，照办就好'}。`;
  });
  return r.dataKey === k && r.data ? <>{r.data.split('\n').map((l, n, all) => /^(?:\d+月\d+日（周.）、?)+$/.test(l) /* 光是几个日子的：一天一颗（盲审六 x32m-11） */ ? <p key={l} className="alm-hit is-many">{days.filter((d) => l.includes(md(d))).map((d) => <a key={d} href={`#/today?d=${d}`}>{md(d).replace('（', ' ').replace('）', '')}</a>)}</p> : <p key={l} className="alm-why-note" role="status" style={{ marginTop: n ? 0 : undefined, marginBottom: what && n < all.length - 2 ? 0 : undefined /* 那几天是一组，挨着 */ }}>{l.split(/(\d+月\d+日（周.）[、。，；：]?)/).map((t, i) => { const d = i % 2 ? days.find((x) => md(x) === t.replace(/[、。，；：]$/, '')) : ''; return d ? <span key={i} className="alm-nw"><a href={`#/today?d=${d}`}>{md(d).slice(0, -1)}<span className="say-end">）</span></a>{/[、。，；：]$/.exec(t)?.[0]}</span> : tidy(t); }) /* 说到的日子点得过去（v02m-9）；顿号跟着日期，不掉到行首 */}</p>)}</> : null;
}
export default function SearchMore({ at = '', cal, days, say: when, hour, cut, near, pick, dao, avoid, what, eat }: NonNullable<EventSearch['extra']>) {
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
      {days && <DaysSay days={days} say={when} hour={hour} cut={cut} near={near} pick={pick} dao={dao} avoid={avoid} what={what} eat={eat} />}
      {say && <p className="alm-why-note">{tidy(say)}</p>}
      {cal && <div className="pick-meet"><CalendarButton label={cal.label} name={cal.title} days={() => cal.dates.map((d) => ({ title: cal.title, date: d, note: cal.note, url: `${shareBase()}#/today?d=${d}` }))} /></div>}
    </>
  );
}
