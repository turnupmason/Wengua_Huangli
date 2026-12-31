/**
 * 搜的那句里说了哪几天的（「下周去旅游」「明年五一前后结婚」）：先答那几天行不行，再看下面这个月（301 句新测第 21 条）。
 * 逐日的等级本来就免费（点哪天都看得到），这里替他把那几天点一遍；两周以上的只说从哪个月看起，不逐日列。
 */
import { useEffect } from 'react';
import { inSpan, type Span } from '../domain/askSpan';
import { fixedDay, folkGo, goAnyway } from '../domain/calendarShare';
import { LITTLE } from '../domain/homeSay';
import { canUse } from '../domain/almanacShared';
import { orderMine } from '../domain/decisive';
import { folkLead } from '../domain/fewDays';
import { dayOnly } from '../domain/rank';
import { addDays, md, nextTerm } from '../domain/searchDays';
import { fetchLeaf, fetchOften, fetchWhy, type OftenItem } from '../services/api';
import { useRemote } from './common';
import { tidy, withGo } from './tidy';

const RANK = ['上吉', '次吉', '平', '凶', '大凶'];
const MOST = 16, CHUNK = 8; // often 一次最多八天

/** 婚事点名问了哪几天、还没选生肖的：先说每天平常说来办不办得喜事（今日页那天的宜忌栏，不另出等级），合不合两个人再请选生肖。 */
export function WedSay({ dates, tip, cert }: { dates: string[]; tip: (d: string) => string | undefined; cert?: boolean }) {
  const fs = useRemote(`wed:${dates}`, () => Promise.all(dates.map((d) => fetchLeaf(d)))).data, one = dates.length === 1;
  const say = (d: string, f?: { yi: string[]; ji: string[] }) => tip(d) || (cert || !f ? '' : f.ji.includes('诸事不宜') ? '诸事不宜' : f.ji.includes('嫁娶') ? '忌嫁娶' : f.yi.includes('订婚定亲') ? '宜办喜事' : '不好不坏');
  const s = say(dates[0], fs?.[0]), full = !s ? '' : tip(dates[0]) ? `${s}。` : s === '宜办喜事' ? '平常说来，这天宜办喜事。' : s === '不好不坏' ? '平常说来，这天办喜事不好不坏，老黄历没说宜，也没说忌。' : `平常说来，这天${s}，办喜事最好另挑。`;
  return <p className="alm-teaser is-flat" role="status">{tidy(one ? `你问的${md(dates[0])}：${full}先选好新人的生肖，只知道一方也行，就告诉你这天合不合你们俩。` : `你问的${dates.map((d, i) => `${md(d)}${say(d, fs?.[i])}`).join('、')}。先选好新人的生肖，只知道一方也行，就告诉你哪天合你们俩。`)}</p>;
}
/** 领证还没选生肖的：先给往后头一个平常说来宜办喜事的上班日，填了再细挑（盲审六 x34m-6）。看的是和 WedSay 同一栏宜忌，不另出等级。 */
export const wedOk = (f: { yi: string[]; ji: string[] }) => f.yi.includes('订婚定亲') && !f.ji.includes('嫁娶') && !f.ji.includes('诸事不宜');
/** 从 from 起一段一段找，七周里没有就给空。 */
export async function wedNear(from: string, ok: (d: string) => boolean): Promise<string> {
  for (let i = 0; i < 7; i++) for (const d of (await fetchOften(addDays(from, i * CHUNK), CHUNK, [{ e: 'dinghun' }])).days) if (/吉/.test(d.tiers[0].tier) && ok(d.date) && wedOk(await fetchLeaf(d.date))) return d.date;
  return '';
}
export function WedNear({ from, ok, area, go }: { from: string; /** 登记处上班的日子 */ ok: (d: string) => boolean; /** 按哪里的假日 */ area: string; go: (d: string) => void }) {
  const r = useRemote(`wednear:${from}:${area}`, () => wedNear(from, ok));
  if (r.error || r.data === '') return null;
  return <p className="alm-teaser is-flat" role="status">{r.data ? <>{tidy('不分生肖看，最近宜办喜事的上班日是')}<button type="button" className="dj-inline" onClick={() => go(r.data!)}>{withGo(md(r.data))}</button><span className="pick-sum-line">{tidy('填了生肖再替你们细挑。')}</span></> : tidy('正在找最近的好日子…')}</p>;
}
export function SpanSay({ span, item, loadKey, doL, zang, ok, none, clash, out, rest, first, turn, tip, avoid, warn, name, cert, go }: { /** 只去领证：老书说的是办婚礼，图好记的照常去（盲审五 w52f-2、3） */ cert?: boolean; span: Span; item: OftenItem; loadKey: string; doL: string; zang?: boolean; /** 这几天里最好的那天：在别的月份的翻过去，没有卡的月历也停在那天 */ turn?: (d: string) => void; /** 只列工作日的（领证） */ ok: (d: string) => boolean; /** 一天都不剩时怎么说（他自己要避开的） */ none?: string; /** 他说了属什么（「属猴」） */ clash?: string; /** 那一段里一天能办的都没有：外面离得最近的一天（往后一年都没有给 null）；说了这句，下面的日子都不在里头 */ out?: { date: string; tier: string } | null; /** 翻到那一段后面的月份了 */ rest?: boolean; /** 下面卡上头一行推的那天：一样好的先说它，两处同一天 */ first?: string; /** 只问一天的，先说这一句（调休那天领证） */ tip?: string; avoid: (d: string) => boolean; warn: (d: { date: string; tier: string; wg?: string[] }) => string[]; /** 他选的叫法（面试、开庭） */ name: string; go: (d: string) => void }) {
  const n = Math.round((Date.parse(span.to) - Date.parse(span.from)) / 864e5) + 1, few = !!span.days && span.days.length > 1 && span.days.length <= 6 /* 点名问了几天的，逐天答 */, near = few || n <= MOST;
  const r = useRemote(near ? `span:${span.from}:${n}:${few ? span.days : ''}:${loadKey}` : null, async () => (await Promise.all(few && n > MOST ? span.days!.map((d) => fetchOften(d, 1, [item])) : Array.from({ length: Math.ceil(n / CHUNK) }, (_, i) => fetchOften(addDays(span.from, i * CHUNK), Math.min(CHUNK, n - i * CHUNK), [item])))).flatMap((x) => x.days));
  // 只问一天的，看看是不是照习俗定的日子（清明扫墓、腊月廿三祭灶）：先说照办，不说「不适合」
  const fix = useRemote(n === 1 ? `spanfix:${span.from}:${loadKey}` : null, async () => fixedDay((await fetchWhy(span.from, item))?.cautions ?? [])).data;
  // 点名问了几天、里头有清明初一这类照习俗去的：和「我只有这几天能办」一个说法（盲审七 y11m-1）
  const folkR = useRemote(few && /^(saomu|libei|gaizang|jisi|qifu|shezhai)$/.test(item.e) ? `spanfolk:${span.days}:${loadKey}` : null, async () => folkLead(item.e, orderMine((await Promise.all(span.days!.map((d) => fetchWhy(d, item)))).flatMap((x) => (x ? [x] : []))), (d) => md(d))), folk = folkR.data;
  const short = (d: string) => `${d.slice(0, 4) === span.from.slice(0, 4) ? '' : `${d.slice(0, 4)}年`}${md(d).replace(/（.*/, '')}`, y = `${span.from.slice(0, 4)}年`, listed = !span.days || span.days.length > 4 ? '' : `（${span.days.map(short).join('、')}）`;
  const outSay = out === undefined ? null : <>{out ? <>{tidy(`${n === 1 ? (item.e === 'qiuyi' ? '日子能自己挑的，' : '') : near ? '下面的日子都不在里头，' : ''}离得最近能办的是`)}<button type="button" className="dj-inline" onClick={() => go(out.date)}>{tidy(`${short(out.date).includes('年') ? short(out.date).slice(0, 5) : ''}${md(out.date)}，${out.tier}`)}<span className="go" aria-hidden="true"> ›</span></button>{/* 按钮末尾不再跟句号：折行时会单独占一行（盲审五 w18m-6） */}</> : tidy('往后一年也没有。')}</>;
  if (!near && out !== undefined) return <p className="alm-teaser is-flat" role="status">{tidy(`你说的${span.say}${span.days ? listed : `（${short(span.from)}到${short(span.to)}）`}${rest ? '，这个月往后' : ''}没有能${doL}的日子，下面的日子都不在里头。`)}{outSay}</p>;
  const look = rest ? '。' /* 已经翻到后面的月份：先看哪个月，紧跟着那句说，不说两样话 */ : `，先看${Number(span.from.slice(5, 7))}月，后面的往后翻月。`;
  if (!near && span.days) return rest ? null : <p className="alm-teaser is-flat" role="status">{tidy(`你说的${span.say}${look}`)}</p>;
  if (!near && item.e === 'kaoshi' && span.from.slice(0, 7) === span.to.slice(0, 7)) return <p className="alm-teaser is-flat" role="status">{tidy(`你说的${span.say}：月历翻到那个月了，定了哪天就填在上面。`)}</p>;
  if (!near) return span.from.slice(0, 7) === span.to.slice(0, 7) ? null /* 就是一个月，下面那张卡答的就是它 */ : <p className="alm-teaser is-flat" role="status">{tidy(`你说的${span.say}是 ${y}${short(span.from)}到${short(span.to)}${look}`)}</p>;
  // 「周四周五哪天好」跨两个月的：最好那天在下个月，月历和卡跟着翻过去，不停在大凶的那天
  const got = r.data ? r.data.filter((d) => inSpan(span, d.date) && ok(d.date) && !/凶/.test(d.tiers[0].tier) && !d.tiers[0].none).sort((a, b) => RANK.indexOf(a.tiers[0].tier) - RANK.indexOf(b.tiers[0].tier) || Number(b.date === first) - Number(a.date === first) || a.date.localeCompare(b.date))[0]?.date : undefined;
  useEffect(() => { if (got && n > 1) turn?.(got); }, [got]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!r.data || (n === 1 && fix === undefined) || folkR.loading) return r.error ? null : <p className="alm-teaser is-flat is-waiting" role="status">{tidy(`正在看${span.say}…`)}</p>;
  const days = r.data.filter((d) => inSpan(span, d.date) && ok(d.date)).map((d) => ({ date: d.date, ...d.tiers[0], wg: d.tiers[0].wg?.split('、'), tier: d.tiers[0].none ? (canUse(item.e, { date: d.date, level: 'ok', zonghe: { tier: '平' }, cautions: ['没有能用的时辰'] } as never) && !/凶/.test(d.tiers[0].tier) ? '平' : '凶') : d.tiers[0].tier as string, bare: !!d.tiers[0].none && !/凶/.test(d.tiers[0].tier) }));
  const same = span.say.replace(/号/g, '日').replace(/^20\d\d年(?=\d)/, '') === (n === 1 ? short(span.from) : `${short(span.from)}到${short(span.to)}`), one = n === 1, when = one ? `${same ? /^20\d\d年/.exec(span.say) ?? '' : `${span.say}，`}${md(span.from)}` : span.days ? `${span.say}${listed}` : same ? span.say : `${span.say}（${short(span.from)}–${short(span.to)}）`;
  // 说了属相、问的那天正冲他：等级和冲一句说完，小事照常（盲审 s27「属猴的今天能理发吗」）
  const own = one && clash && !days.length ? r.data.find((d) => d.date === span.from)?.tiers[0].tier : undefined;
  if (own) return <p className="alm-teaser is-flat" role="status">{tidy(`你问的${when}：${own}，${/凶/.test(own) ? '又' : '只是'}冲${clash}。${/凶/.test(own) || !(LITTLE.has(item.e as never) || item.e === 'chuxing') ? '' : `平常${doL}没关系，`}想避开的，看下面的日子。`)}</p>;
  if (!days.length) return <p className="alm-teaser is-flat" role="status">{tidy(`你问的${when}：${none ?? (one && tip ? tip : `不是上班日，办不了${doL}`)}，看下面的日子。`)}</p>;
  // 下面那张卡头一行荐的那天在里头，就先说它：两处说同一天（第十轮盲测 T26、T30）
  const least = Math.min(...days.map((d) => RANK.indexOf(d.tier)));
  const best = days.find((d) => d.date === first && (RANK.indexOf(d.tier) === least || (!few && !/凶/.test(d.tier)) /* 点名几天挑一个的，只说最好的那天；凶日不荐（第十二次盲测 P068） */)) ?? [...days].sort((a, b) => RANK.indexOf(a.tier) - RANK.indexOf(b.tier) || Number(b.date === first) - Number(a.date === first) || Number(avoid(a.date)) - Number(avoid(b.date)) || a.date.localeCompare(b.date))[0];
  const gone = !one && out !== undefined; // 卡上说这几天一天能办的都没有（钟点过了、白天没有好钟点、冲他），这里照它说
  const top = gone ? 0 : days.filter((d) => /吉/.test(d.tier)).length, flat = gone ? 0 : days.filter((d) => d.tier === '平').length, bad = !top && !flat, worst = days.filter((d) => d.tier === '大凶');
  const w = warn(best), qm = nextTerm(span.from, '清明'), qg = /^(saomu|libei|gaizang)$/.test(item.e) && qm <= span.to ? `清明当天（${short(qm)}）${folkGo(item.e, '')}。${item.e === 'gaizang' ? '要迁坟的' : '想错开的'}，` : '';
  const notes = [...w, !zang && qm === best.date && '这天是清明，民间少办喜事', !bad && best.only && !w.some((x) => /点能用/.test(x)) && dayOnly(best.only)].filter(Boolean).join('，');
  const goes = item.e === 'kaoshi'; // 日子多半由对方定的（面试）
  const bestSay = few ? (days.length > 1 && days.every((d) => d.tier === best.tier) ? (days.length < span.days!.length ? '能挑的都差不多，先看' : '都差不多，先看') : '挑一个的话，选') : top && best.tier === '平' ? `最近能${doL}的是` : '先看';
  if (!one && !few && flat && !top && (!notes || /^正逢[^，]+$/.test(notes) /* 卡上也写着 */) && best.date === first && !qg) return null; // 下面那张卡头一行就是「照你说的，这几天没有好日子」加这一天，不说两遍（盲审六 x32m-13）
  if (folk) return <p className="alm-teaser is-flat" role="status">{tidy(`你问的${span.days!.map((x) => md(x).replace(/（.*/, '')).join('、')}：${folk}`)}</p>;
  const go1 = goAnyway(item.e, best.tier, name);
  const say = one ? (fix && item.e === 'kaiye' ? `你问的${when}：老店年后开门，照习俗开工就好。新店头一次开张，这天${best.tier}${/吉/.test(best.tier) ? '' : '，看下面的日子'}。` /* 两种人两句话，挨着说（盲审六 x32m-5） */ : fix ? `你问的${when}：${folkGo(item.e, fix.slice(3))}，不用另挑。想另外择日的，看下面的日子。` : go1 ? `你问的${when}：${go1.startsWith(best.tier) || item.e === 'qiuyi' /* 要做手术的人，头一个字不给他看「凶」（盲审 s27） */ ? '' : `${best.tier}，`}${go1}${notes ? `；${notes}` : ''}。` : best.bare && !bad ? `你问的${when}：平，但白天没有合适的时辰。约好了的照常办，没约的看下面的日子。` /* 和月历上「没吉时」、下面荐的日子一个说法（盲审五 w27m-4） */ : bad && cert ? `你问的${when}：老书按办婚礼看${best.bare ? '白天没有好钟点' : `是${best.tier}`}；只去登记、图好记的，上班时间照常去。想讲究的，看下面的日子。` : bad ? `你问的${when}：${best.bare ? '白天没有能用的钟点' : best.tier}，不适合${doL}。能换的，看下面的日子；换不了的，点那天看几点好。` : `你问的${when}：${best.tier}，${top ? `可以${doL}` : `不好不坏，能${doL}`}${notes ? `；${notes}` : ''}。`)
    : qg && bad ? `你问的${when}：${qg}这几天都不算好，看下面的日子。` : `${qg}${top ? `你问的${when}有 ${top} 天好日子，${bestSay}` : flat ? `你问的${when}没有好日子，不好不坏能办的有 ${flat} 天，先看` : goes ? `你问的${when}没有特别好的日子，定了哪天都照常去。${worst.length && worst.length < days.length ? `能挑的，避开${worst.map((d) => md(d.date).replace(/（.*/, '')).join('、')}。` : ''}` : `你问的${when}没有适合${doL}的日子。${worst.length && worst.length < days.length ? `${item.e === 'chuxing' ? '行程定了的照常走，能挑的' : '非这几天不可的，'}避开大凶的${worst.map((d) => md(d.date).replace(/（.*/, '')).join('、')}。` : ''}`}`;
  return (
    <p className={`alm-teaser${top ? '' : ' is-flat'}`} role="status">
      {tidy(one && tip ? say.replace('：', `：${tip}。这天`) : few ? `你问的${span.days!.map((x) => ((d) => `${md(x)}${d ? (d.bare ? '平，白天没有好钟点' : d.tier) : none ? '在你要避开的里头' : '不是上班日'}`)(days.find((d) => d.date === x))).join('、')}。${bad ? goes ? '定了哪天都照常去。' : `都不适合${doL}。` : bestSay}` : say)}{!one && !bad && <> <button type="button" className="dj-inline" onClick={() => go(best.date)}>{tidy(`${md(best.date)}，${best.tier}`)}<span className="go" aria-hidden="true"> ›</span></button>{notes && <><br />{tidy(`${notes}。`)}</>}</>}{bad && !fix && outSay}
    </p>
  );
}
