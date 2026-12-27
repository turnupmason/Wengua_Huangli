/**
 * 搜的那句里说了哪几天的（「下周去旅游」「明年五一前后结婚」）：先答那几天行不行，再看下面这个月（301 句新测第 21 条）。
 * 逐日的等级本来就免费（点哪天都看得到），这里替他把那几天点一遍；两周以上的只说从哪个月看起，不逐日列。
 */
import { inSpan, type Span } from '../domain/askSpan';
import { fixedDay, folkGo, goAnyway } from '../domain/calendarShare';
import { canUse } from '../domain/almanacShared';
import { addDays, md, nextTerm } from '../domain/searchDays';
import { fetchLeaf, fetchOften, fetchWhy, type OftenItem } from '../services/api';
import { useRemote } from './common';
import { tidy } from './tidy';

const RANK = ['上吉', '次吉', '平', '凶', '大凶'];
const MOST = 16, CHUNK = 8; // often 一次最多八天

/** 婚事只问一天、还没选生肖的：先说那天平常说来办不办得喜事（今日页那天的宜忌栏，不另出等级），合不合两个人再请选生肖。 */
export function WedSay({ date, tip, cert }: { date: string; tip?: string; cert?: boolean }) {
  const f = useRemote(`wed:${date}`, () => fetchLeaf(date)).data;
  const say = tip || cert ? '' : !f ? '' : f.ji.includes('诸事不宜') ? '平常说来，这天诸事不宜，办喜事最好另挑。' : f.ji.includes('嫁娶') ? '平常说来，这天的忌栏里列着嫁娶。' : f.yi.includes('订婚定亲') ? '平常说来，这天宜办喜事，宜栏里列着订婚。' : '平常说来，这天的忌栏里没有嫁娶，宜栏里也没有订婚。';
  return <p className="alm-teaser is-flat" role="status">{tidy(`你问的${md(date)}：${tip ? `${tip}。` : ''}${say}先选好新人的生肖，只知道一方也行，就告诉你这天合不合你们俩。`)}</p>;
}
export function SpanSay({ span, item, loadKey, doL, zang, ok, none, out, rest, first, tip, avoid, warn, name, go }: { span: Span; item: OftenItem; loadKey: string; doL: string; zang?: boolean; /** 只列工作日的（领证） */ ok: (d: string) => boolean; /** 一天都不剩时怎么说（他自己要避开的） */ none?: string; /** 那一段里一天能办的都没有：外面离得最近的一天（往后一年都没有给 null）；说了这句，下面的日子都不在里头 */ out?: { date: string; tier: string } | null; /** 翻到那一段后面的月份了 */ rest?: boolean; /** 下面卡上头一行推的那天：一样好的先说它，两处同一天 */ first?: string; /** 只问一天的，先说这一句（调休那天领证） */ tip?: string; avoid: (d: string) => boolean; warn: (d: { date: string; tier: string; wg?: string[] }) => string[]; /** 他选的叫法（面试、开庭） */ name: string; go: (d: string) => void }) {
  const n = Math.round((Date.parse(span.to) - Date.parse(span.from)) / 864e5) + 1, few = !!span.days && span.days.length > 1 && span.days.length <= 6 /* 点名问了几天的，逐天答 */, near = few || n <= MOST;
  const r = useRemote(near ? `span:${span.from}:${n}:${few ? span.days : ''}:${loadKey}` : null, async () => (await Promise.all(few && n > MOST ? span.days!.map((d) => fetchOften(d, 1, [item])) : Array.from({ length: Math.ceil(n / CHUNK) }, (_, i) => fetchOften(addDays(span.from, i * CHUNK), Math.min(CHUNK, n - i * CHUNK), [item])))).flatMap((x) => x.days));
  // 只问一天的，看看是不是照习俗定的日子（清明扫墓、腊月廿三祭灶）：先说照办，不说「不适合」
  const fix = useRemote(n === 1 ? `spanfix:${span.from}:${loadKey}` : null, async () => fixedDay((await fetchWhy(span.from, item))?.cautions ?? [])).data;
  const short = (d: string) => `${d.slice(0, 4) === span.from.slice(0, 4) ? '' : `${d.slice(0, 4)}年`}${md(d).replace(/（.*/, '')}`, y = `${span.from.slice(0, 4)}年`, listed = !span.days || span.days.length > 4 ? '' : `（${span.days.map(short).join('、')}）`;
  const outSay = out === undefined ? null : <>{out ? <>{tidy(`${n === 1 ? '' : near ? '下面的日子都不在里头，' : ''}离得最近能办的是`)}<button type="button" className="dj-inline" onClick={() => go(out.date)}>{tidy(`${short(out.date).includes('年') ? short(out.date).slice(0, 5) : ''}${md(out.date)}，${out.tier}`)}<span className="go" aria-hidden="true"> ›</span></button>{tidy('。')}</> : tidy('往后一年也没有。')}</>;
  if (!near && out !== undefined) return <p className="alm-teaser is-flat" role="status">{tidy(`你说的${span.say}${span.days ? listed : `（${short(span.from)}到${short(span.to)}）`}${rest ? '，这个月往后' : ''}没有能${doL}的日子，下面的日子都不在里头。`)}{outSay}</p>;
  if (!near && span.days) return <p className="alm-teaser is-flat" role="status">{tidy(`你说的${span.say}，先看${Number(span.from.slice(5, 7))}月，后面的往后翻月。`)}</p>;
  if (!near && item.e === 'kaoshi' && span.from.slice(0, 7) === span.to.slice(0, 7)) return <p className="alm-teaser is-flat" role="status">{tidy(`你说的${span.say}：月历翻到那个月了，定了哪天就填在上面。`)}</p>;
  if (!near) return span.from.slice(0, 7) === span.to.slice(0, 7) ? null /* 就是一个月，下面那张卡答的就是它 */ : <p className="alm-teaser is-flat" role="status">{tidy(`你说的${span.say}是 ${y}${short(span.from)}到${short(span.to)}，先看${Number(span.from.slice(5, 7))}月，后面的往后翻月。`)}</p>;
  if (!r.data || (n === 1 && fix === undefined)) return r.error ? null : <p className="alm-teaser is-flat is-waiting" role="status">{tidy(`正在看${span.say}…`)}</p>;
  const days = r.data.filter((d) => inSpan(span, d.date) && ok(d.date)).map((d) => ({ date: d.date, ...d.tiers[0], wg: d.tiers[0].wg?.split('、'), tier: d.tiers[0].none ? (canUse(item.e, { date: d.date, level: 'ok', zonghe: { tier: '平' }, cautions: ['没有能用的时辰'] } as never) && !/凶/.test(d.tiers[0].tier) ? '平' : '凶') : d.tiers[0].tier as string, bare: !!d.tiers[0].none && !/凶/.test(d.tiers[0].tier) }));
  const one = n === 1, when = one ? `${short(span.from) === span.say.replace('号', '日') ? '' : `${span.say}，`}${md(span.from)}` : span.days ? `${span.say}${listed}` : `${span.say}（${short(span.from)}–${short(span.to)}）`;
  if (!days.length) return <p className="alm-teaser is-flat" role="status">{tidy(`你问的${when}：${none ?? (one && tip ? tip : `不是上班日，办不了${doL}`)}，看下面的日子。`)}</p>;
  // 下面那张卡头一行荐的那天在里头，就先说它：两处说同一天（第十轮盲测 T26、T30）
  const best = days.find((d) => d.date === first) ?? [...days].sort((a, b) => RANK.indexOf(a.tier) - RANK.indexOf(b.tier) || Number(b.date === first) - Number(a.date === first) || Number(avoid(a.date)) - Number(avoid(b.date)) || a.date.localeCompare(b.date))[0];
  const top = days.filter((d) => /吉/.test(d.tier)).length, flat = days.filter((d) => d.tier === '平').length, bad = !top && !flat, worst = days.filter((d) => d.tier === '大凶');
  const w = warn(best), qm = nextTerm(span.from, '清明');
  const notes = [...w, !zang && qm === best.date && '这天是清明，民间少办喜事', !bad && best.only && !w.some((x) => /点能用/.test(x)) && best.only].filter(Boolean).join('，');
  const goes = item.e === 'kaoshi'; // 日子多半由对方定的（面试）
  const bestSay = top && best.tier === '平' ? `最近能${doL}的是` : '先看';
  const go1 = goAnyway(item.e, best.tier, name);
  const say = one ? (fix ? `你问的${when}：${folkGo(item.e, fix.slice(3))}，不用另挑。想另外择日的，看下面的日子。` : go1 ? `你问的${when}：${go1.startsWith(best.tier) ? '' : `${best.tier}，`}${go1}${notes ? `；${notes}` : ''}。` : bad ? `你问的${when}：${best.bare ? '白天没有能用的钟点' : best.tier}，不适合${doL}。能换的，看下面的日子；换不了的，点那天看几点好。` : `你问的${when}：${best.tier}，${top ? `可以${doL}` : `不好不坏，能${doL}`}${notes ? `；${notes}` : ''}。`)
    : item.e === 'saomu' && qm <= span.to && bad ? `你问的${when}：清明当天（${short(qm)}）照习俗扫墓就好。想错开的，这几天都不算好，看下面的日子。` : `${item.e === 'saomu' && qm <= span.to ? `清明当天（${short(qm)}）照习俗扫墓就好。想错开的，` : ''}${top ? `你问的${when}有 ${top} 天好日子，${bestSay}` : flat ? `你问的${when}没有好日子，不好不坏能办的有 ${flat} 天，先看` : goes ? `你问的${when}没有特别好的日子，定了哪天都照常去。${worst.length && worst.length < days.length ? `能挑的，避开${worst.map((d) => md(d.date).replace(/（.*/, '')).join('、')}。` : ''}` : `你问的${when}没有适合${doL}的日子。${worst.length && worst.length < days.length ? `${item.e === 'chuxing' ? '行程定了的照常走，能挑的' : '非这几天不可的，'}避开大凶的${worst.map((d) => md(d.date).replace(/（.*/, '')).join('、')}。` : ''}`}`;
  return (
    <p className={`alm-teaser${top ? '' : ' is-flat'}`} role="status">
      {tidy(one && tip ? say.replace('：', `：${tip}。这天`) : few ? `你问的${span.days!.map((x) => ((d) => `${md(x)}${d ? (d.bare ? '平，白天没有好钟点' : d.tier) : none ? '在你要避开的里头' : '不是上班日'}`)(days.find((d) => d.date === x))).join('、')}。${bad ? goes ? '定了哪天都照常去。' : `都不适合${doL}。` : bestSay}` : say)}{!one && !bad && <> <button type="button" className="dj-inline" onClick={() => go(best.date)}>{tidy(`${md(best.date)}，${best.tier}`)}<span className="go" aria-hidden="true"> ›</span></button>{notes && tidy(`；${notes}`)}。</>}{bad && !fix && outSay}
    </p>
  );
}
