/**
 * 搜的那句里说了哪几天的（「下周去旅游」「明年五一前后结婚」）：先答那几天行不行，再看下面这个月（301 句新测第 21 条）。
 * 逐日的等级本来就免费（点哪天都看得到），这里替他把那几天点一遍；两周以上的只说从哪个月看起，不逐日列。
 */
import type { Span } from '../domain/askSpan';
import { fixedDay, folkGo, goAnyway } from '../domain/calendarShare';
import { addDays, md, nextTerm } from '../domain/searchDays';
import { fetchOften, fetchWhy, type OftenItem } from '../services/api';
import { useRemote } from './common';
import { tidy } from './tidy';

const RANK = ['上吉', '次吉', '平', '凶', '大凶'];
const MOST = 16, CHUNK = 8; // often 一次最多八天

export function SpanSay({ span, item, loadKey, doL, zang, ok, none, tip, avoid, warn, name, go }: { span: Span; item: OftenItem; loadKey: string; doL: string; zang?: boolean; /** 只列工作日的（领证） */ ok: (d: string) => boolean; /** 一天都不剩时怎么说（他自己要避开的） */ none?: string; /** 只问一天的，先说这一句（调休那天领证） */ tip?: string; avoid: (d: string) => boolean; warn: (d: { date: string; tier: string; wg?: string[] }) => string[]; /** 他选的叫法（面试、开庭） */ name: string; go: (d: string) => void }) {
  const n = Math.round((Date.parse(span.to) - Date.parse(span.from)) / 864e5) + 1, near = n <= MOST;
  const r = useRemote(near ? `span:${span.from}:${n}:${loadKey}` : null, async () => (await Promise.all(Array.from({ length: Math.ceil(n / CHUNK) }, (_, i) => fetchOften(addDays(span.from, i * CHUNK), Math.min(CHUNK, n - i * CHUNK), [item])))).flatMap((x) => x.days));
  // 只问一天的，看看是不是照习俗定的日子（清明扫墓、腊月廿三祭灶）：先说照办，不说「不适合」
  const fix = useRemote(n === 1 ? `spanfix:${span.from}:${loadKey}` : null, async () => fixedDay((await fetchWhy(span.from, item))?.cautions ?? [])).data;
  const short = (d: string) => `${d.slice(0, 4) === span.from.slice(0, 4) ? '' : `${d.slice(0, 4)}年`}${md(d).replace(/（.*/, '')}`, y = `${span.from.slice(0, 4)}年`;
  if (!near) return span.from.slice(0, 7) === span.to.slice(0, 7) ? null /* 就是一个月，下面那张卡答的就是它 */ : <p className="alm-teaser is-flat" role="status">{tidy(`你说的${span.say}是 ${y}${short(span.from)}到${short(span.to)}，先看${Number(span.from.slice(5, 7))}月，后面的往后翻月。`)}</p>;
  if (!r.data || (n === 1 && fix === undefined)) return r.error ? null : <p className="alm-teaser is-waiting" role="status">{tidy(`正在看${span.say}…`)}</p>;
  const days = r.data.filter((d) => ok(d.date)).map((d) => ({ date: d.date, ...d.tiers[0], wg: d.tiers[0].wg?.split('、'), tier: d.tiers[0].none && /吉/.test(d.tiers[0].tier) ? '平' : d.tiers[0].tier as string }));
  const one = n === 1, when = one ? `${short(span.from) === span.say.replace('号', '日') ? '' : `${span.say}，`}${md(span.from)}` : `${span.say}（${short(span.from)}–${short(span.to)}）`;
  if (!days.length) return <p className="alm-teaser is-flat" role="status">{tidy(`你问的${when}：${none ?? (one && tip ? tip : `不是上班日，办不了${doL}`)}，看下面的日子。`)}</p>;
  const best = [...days].sort((a, b) => RANK.indexOf(a.tier) - RANK.indexOf(b.tier) || Number(avoid(a.date)) - Number(avoid(b.date)) || a.date.localeCompare(b.date))[0];
  const top = days.filter((d) => /吉/.test(d.tier)).length, flat = days.filter((d) => d.tier === '平').length, bad = !top && !flat, worst = days.filter((d) => d.tier === '大凶');
  const w = warn(best), qm = nextTerm(span.from, '清明');
  const notes = [...w, !zang && qm === best.date && '这天是清明，民间少办喜事', !bad && best.only && !w.some((x) => /点能用/.test(x)) && best.only].filter(Boolean).join('，');
  const go1 = goAnyway(item.e, best.tier, name);
  const say = one ? (fix ? `你问的${when}：${folkGo(item.e, fix.slice(3))}，不用另挑。想另外择日的，看下面的日子。` : go1 ? `你问的${when}：${best.tier}，${go1}${notes ? `；${notes}` : ''}。` : bad ? `你问的${when}：${best.tier}，不适合${doL}。能换的，看下面的日子；换不了的，点那天看几点好。` : `你问的${when}：${best.tier}，${top ? `可以${doL}` : `不好不坏，能${doL}`}${notes ? `；${notes}` : ''}。`)
    : item.e === 'saomu' && qm <= span.to && bad ? `你问的${when}：清明当天（${short(qm)}）照习俗扫墓就好。想错开的，这几天都不算好，看下面的日子。` : `${item.e === 'saomu' && qm <= span.to ? `清明当天（${short(qm)}）照习俗扫墓就好。想错开的，` : ''}${top ? `你问的${when}有 ${top} 天好日子，先看` : flat ? `你问的${when}没有好日子，不好不坏能办的有 ${flat} 天，先看` : `你问的${when}没有适合${doL}的日子。${worst.length && worst.length < days.length ? `${item.e === 'chuxing' ? '行程定了的照常走，能挑的' : '非这几天不可的，'}避开大凶的${worst.map((d) => md(d.date).replace(/（.*/, '')).join('、')}。` : ''}`}`;
  return (
    <p className={`alm-teaser${top ? '' : ' is-flat'}`} role="status">
      {tidy(one && tip ? say.replace('：', `：${tip}。这天`) : say)}{!one && !bad && <> <button type="button" className="dj-inline" onClick={() => go(best.date)}>{tidy(`${md(best.date)}，${best.tier}`)}<span className="go" aria-hidden="true"> ›</span></button>{notes && tidy(`；${notes}`)}。</>}
    </p>
  );
}
