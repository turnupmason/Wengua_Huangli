/**
 * 「进对哪件事」全排（创始人 2026-12-28 起的死办法）：词典里每个单说认得的词，套进四十来种平常句式，
 * 给的东西要和单说那个词一样（同一件事；单说直接答的，句子里也直接答），时间也都要按得上。
 */
import { ALIAS, EVENT_TERMS, VAGUE, plainWords, searchEvents, type EventSearch } from '../../src/domain/eventSearch';
import { EVENT_LIST, HIDDEN_EVENTS, showLabel } from '../../src/domain/almanacShared';
import { askMiss, scan } from '../../src/domain/askSpan';
import { pauses } from '../../src/domain/plainTalk';
import { toFanFor } from '../../src/domain/fanti';

export const T = '2026-12-28', now = new Date(`${T}T12:00:00`);
export const TPL = ['哪天X好', 'X哪天好', '下周六X行不行', '我想X，看看哪天合适', 'X挑个日子', '3月5号能X吗', '我们家打算下个月X，哪天吉利', '明年3月X', '避开周一X', 'X要看日子吗', '帮我看看什么时候X', '周末X可以吗', '老公说下周X，这周行吗', '急着X，最近哪天', '想在年前X',
  // 家里人
  '我妈说要X，看哪天好', '和老公一起X，周末行吗', '替朋友问问，哪天X', '家里老人想X，下个月哪天合适',
  // 时间放前、中、后
  'X 下周三', 'X，下个月', '元旦以后X', '三月份我想X，哪天好', '年后X来得及吗',
  // 口语尾巴
  'X呀，哪天好呢', '下周X哈，看看哪天', '那X呢，明天', '后天X成不成',
  // 查日子的写法
  'X的日子', 'X吉日', '明天宜不宜X', '今天能不能X', '打算X', '准备X了', 'X什么时候合适', '给X挑天', '适合X的日子', 'X选哪天', '最近X哪天比较好', 'X要挑日子吗',
  // 两件一起、繁体、少一个字
  '先X再请客，下个月哪天好', 'X，顺便理发，周六', '請問下個月哪天X比較好', '啥时X', '几号X', 'X行不'];
const TWO = /再请客|顺便理发/, fan = toFanFor('tw' as never);
export const put = (t: string, w: string) => (/[請個]/.test(t) ? t.replace('X', fan(w)) : t.replace('X', w));
/** 给的是什么：哪件事；没有事的分直接答了一句的、说没有的 */
export const gave = (r: EventSearch) => `${r.maybe ? '?' : ''}${r.hits[0]?.id ?? (!r.none || VAGUE.test(r.none) ? '无' : `答：${r.none.replace(/「[^」]*」|^这件事(?=是|老书)/g /* 整句太长不引的，写「这件事」 */, '').slice(0, 9)}`)}`;
/** 词：别名、事项词、每件事自己的名字、白话说明里头一句拆开的 */
export function words(): Map<string, string> {
  const out = new Map<string, string>(), add = (w: string) => { if (/^[\u4e00-\u9fff]{2,8}$/.test(w) && !/哪|几|什么|吗|日子|怎么/.test(w)) out.set(w, ''); };
  for (const a of ALIAS) a.words.forEach(add);
  for (const ws of Object.values(EVENT_TERMS)) ws!.forEach(add);
  for (const e of EVENT_LIST) if (!HIDDEN_EVENTS.includes(e.id)) { add(e.label); add(showLabel(e.label)); }
  for (const e of EVENT_LIST) if (!HIDDEN_EVENTS.includes(e.id)) plainWords(e.id).forEach(add);
  for (const w of out.keys()) { const g = gave(searchEvents(w, now)); if (g[0] === '?' || g === '无') out.delete(w); else out.set(w, g); }
  return out;
}
const own = (w: string) => scan(pauses(w)).length > 0 || !!askMiss(w, T); // 单说就按不上的（「盖房前把地基整平」），进了句子还是按不上
/** 对的给空；不对的说给了什么 */
export function wrong(t: string, w: string, want: string): string {
  if (/周[六一]?X/.test(t) && /^[一二三四五六日天百]/.test(w)) return ''; // 「下周二婚」「周一百天」：连着写人也分不清，不算
  if (own(w) && /今天能|先X|X，顺|明年3月/.test(t)) return ''; // 「今天能不能高考」「先冬至再请客，下个月」「明年3月四六级」：词自己有日子，句子又给了另一个，本身就对不上，不算
  if (/3月X/.test(t) && /^[四七]/.test(w)) return ''; // 「3月四六级」「3月七七」：连着写像 3 月 4 号、7 号
  if (w === '换手机') return ''; // 单说是问定好的日子怎么带走，带着日子说是去买手机，两样都要有
  if (w === '不在了' && /说下周X/.test(t)) return ''; // 「下周不在了」读成「下周不行」，没人这样问
  if (want === 'qiuyi' && /能不能/.test(t)) { const r = searchEvents(put(t, w), now); if (r.none === '医院排哪天就哪天，不用等日子。' && r.hits[0]?.id === 'qiuyi') return ''; } // 问今天能不能去的，先答照医院的来，后面还是「看病」
  const q = put(t, w), r = searchEvents(q, now), m = own(w) ? '' : askMiss(q, T) /* 词里自己带着日子的（冬至、七夕、高考），和句子里那天对不上，说按不上是对的 */, got = gave(r), ok = got === want || (TWO.test(t) && (want[0] === '答' || [...r.hits, ...(r.also ?? [])].slice(0, 3).some((h) => h.id === want)) && !r.maybe);
  return ok && !m ? '' : `${ok ? '' : got}${m && `缺「${m}」`}`;
}
