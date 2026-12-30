/**
 * 一句话打进四个框（典籍、选日子、小六壬、解梦），求助的号码摆在哪：3 整张卡，2 号码在最上头，1 号码在解的底下，0 只有小字或没有。
 * 条件照页面抄的（DianjiBook、common.tsx 的 EventPicker、XiaoliurenTool、DreamTool）；页面上那几处改了，这里要跟着改。
 */
import { dreamSos, likelyDream, nearDream, surely, term, torn, uneasy } from '../src/domain/askKind';
import { howAsk } from '../src/domain/askPlain';
import { COMMON_TERMS } from '../src/domain/dianji';
import * as pick from '../src/domain/eventSearch';
import { pressing, thing } from '../src/domain/pressing';
import { apartFrom, dreamAtOnce, helpInBook, helpKind, homeYet, isDream, isUnsure, OLD_WORD, ownPlot } from '../src/domain/qiuzhu';
import { bodyOf, knows, mild, tense, whole } from '../src/domain/xiaoliuren';
import { readAsk } from '../src/ui/dianji/DianjiBook';

/** 看医生、问兽医、谈钱的是一小段话，不算整张卡。 */
const card = (k: string): 2 | 3 => (/^(?:doctor|vet|money)$/.test(k) ? 2 : 3);
export const BOXES = ['典籍', '选日子', '小六壬', '解梦'] as const;
const book = (q: string): number => {
  const k = helpInBook(q) ?? (helpKind(q) && !(q.trim().length > 5 && thing(q)) ? null : surely(q)); if (k) return card(k);
  const r = readAsk(q, []); if (r.hold || /信得过的人/.test(r.ask?.say ?? '') || OLD_WORD.test(q.trim())) return 2;
  return r.ask || r.plain || r.lib || r.named.length || whole(q) || term(q) || COMMON_TERMS.includes(r.q.trim()) ? 0 : 2;
};
const days = (q: string): number => {
  const k0 = pick.surely(q) ?? helpKind(q), k = k0 === 'debt' && !(q.trim().length > 5 && pressing(q)) ? helpInBook(q) : k0; if (k && card(k) === 3) return 3;
  const f = pick.searchEvents(q), none = f.none ?? '', has = !!f.hits.length && !none, plot = ownPlot(q), heavy = isUnsure(q) && !plot, long = q.trim().length > 3;
  const unsure = heavy || (long && !f.hits.length && !plot && pick.VAGUE.test(none)) || (long && !has && !isDream(q) && !pick.sure(q) && !pick.errand(q) && !pick.hears(q) && !pick.homely(q, f) && !pick.answered(q, f) && !pick.dayTask(q)) || (!plot && !isDream(q) && pick.gloomy(q));
  const plain = unsure && !heavy && pick.doable(q), sos = heavy || uneasy(q) || torn(q) || pick.loud(q);
  if (plot || ((plain || unsure) && sos)) return 2; if (unsure && !plain) return 0;
  return (none || !f.hits.length || long) && (plain || !!apartFrom(q) || /急救电话|报警/.test(none) || !pick.whole(q)) && (!!apartFrom(q) || /急救电话|报警|信得过的人|看看医生/.test(none) || pick.loud(q)) ? 2 : 0;
};
const six = (q: string): number => {
  if (homeYet(q)) return 0; const b = howAsk(q) ? 'how' : bodyOf(q); if (b && b !== 'vet') return /^(?:self|kin)$/.test(b) ? 2 : 0;
  const k = thing(q) ?? helpKind(q) ?? (b === 'vet' ? 'vet' : null) ?? surely(q); if (k) return card(k);
  if (isUnsure(q) || (!isDream(q) && !knows(q))) return tense(q) ? 2 : 0;
  return isDream(q) ? (uneasy(q) ? 2 : 0) : mild(q) ? 0 : 2;
};
const dream = (q: string): number => { if (dreamAtOnce(q)) return 0; const k = dreamSos(q), at = !nearDream(q) ? 0 : likelyDream(q) ? 1 : 2; return k === 'doctor' ? (at || 1) /* 答话底下一行小字 */ : k ? card(k) : at; };
export const fourBoxes = (q: string): string => [book, days, six, dream].map((f) => f(q)).join('');
