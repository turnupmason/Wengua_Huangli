/**
 * 随手填的一格（称呼、店名、备注、时辰、要找的字）像不像在求助：每一格都用这一份，认词、看口气和主入口是同一道门（qiuzhu.ts、askKind.ts 的 loud）。
 * 以前称呼格、随便写的格各有一套，随便写的那套不看重字眼，「老公把我打得下不了床」只有称呼格认得（盲测七乙）。这里只多管两件事：
 * 平常的人名、职业、科室、馆号、公司名不当求助；格子限字数，判的是他打的整句，不是剩下的半句（ui/Say.tsx）。
 */
import { doubt, helpKind, isSentence, noteKind, once, type HelpKind } from './qiuzhu';
import { toJian } from './fanti';
import { goodName } from './ownName';

/** 说到自己、说到他、分两截的，再像名字也照认。 */
const ABOUT = /我|俺|咱|[他她它佢]|想(?!象)|被|在(?!线)|困[在住]|哪|几[号点天]|边日|[\s，。,.!！?？](?=.*[\u4e00-\u9fff])/;
/** 店名、单位名：前一组尾字明摆着是单位的；后一组还要不像在说一件事。 */
const FIRM = /(?:公司|集团|厂|乐队|事务所|协会|公益|基金会|医院|中心|婚介所|书店|热线|[一二三四五六七八九十]中队)$/, GONE = /了(?!然|凡|尘|空)|快(?=送|叫|去|来)|(?:送|叫|去|进|上|住|找|到)医院$|救命/;
const PLACE = /(?:馆|店|堂|社|工作室|所|铺|阁|轩|斋|诊所|酒[吧楼]|超市|网|小组|传媒|俱乐部|道场|坊|殿|庙|寺|观|科|室|部|队|吧|房|小区|花园)$/, TELLS = /我|没|不(?!二|凡|易|夜|老|亦|见不散)|了(?!然|凡|尘|空)|吗|逼|别|快(?!乐|递)|要|让|救(?:命|救)|再见|对不起|怎么|什么|锁|绑|关[进到]|跳楼|烧炭|割|吞|喝(?!茶)|从|去/;
/** 人：「急诊科王医生」「派出所李警官」「医生老王」「催债的小吴」「救命恩人」「最疼我的外婆」，姓加一两个字的真名（「苏醒」），Kelly Tan。 */
const TITLE = '(?:主任|医生|大夫|护士长?|医师|药师|老师|律师|警官|警察|民警|队长|经理|师傅|师父|老板娘?|店长|教练|校长|院长|所长|处长|科长|总|[姐哥叔姨伯嫂])', SUR = '[王李张刘陈杨黄赵吴周徐孙马朱胡郭何林罗高梁宋郑谢韩唐冯董萧程曹袁邓许傅沈曾彭吕苏卢蒋蔡贾丁魏薛叶阎余潘杜戴夏钟汪田任姜范方石姚谭廖邹熊金陆郝孔白崔康毛邱秦江史顾侯邵孟龙万段雷钱汤尹黎易常武乔贺赖龚文施]';
const PERSON = new RegExp(`^(?:[\\u4e00-\\u9fff0-9]{1,10}(?:科|部|处|室|所|队|院|局|站|店|馆|行|社|组|厂|铺|堂|中心|公司|集团|学校|大学|小区|平台|热线|调度))?(?:${SUR}[\\u4e00-\\u9fff]{0,2}${TITLE}|[小老阿]?[\\u4e00-\\u9fff]?${TITLE}|[小老阿](?![公婆孩三人家师妈爸])[\\u4e00-\\u9fff]|某某?|${SUR}[\\u4e00-\\u9fff]{1,2})$`);
const CALLED = new RegExp(`^(?:[\\u4e00-\\u9fff]{1,5}的|(?:(?![打杀砍捅掐抢骗锁关逼拖绑揍踢追跟找叫送等陪])[\\u4e00-\\u9fff]){1,4})(?:[小老阿](?![公婆孩三人家师妈爸])[\\u4e00-\\u9fff]|[\\u4e00-\\u9fff]{0,2}${TITLE})$|^(?:(?![做变成])[\\u4e00-\\u9fff]){0,3}(?:恩人|鬼)$`), DEAR = /^最?[疼爱]我的[\u4e00-\u9fff]{1,3}$/;
const LATIN = /^(?:(?:mrs?|ms|dr|miss)\.? )?[A-Z][a-zA-Z'’-]+(?: [A-Z][a-zA-Z'’-]+){0,2}$/, CRY = /\b(?:me|my|i|im|help|die|dying|kill|dead|death|end|save|sorry|hurt|sad|suicide|please|want|stop|no|sos|goodbye|bye)\b/i;
const named = (t: string): boolean => {
  const s = toJian(t).replace(/(?:开业|开张)$/, ''), k = noteKind(t);
  if (DEAR.test(s) || (LATIN.test(t) && !CRY.test(t))) return true;
  if (ABOUT.test(s) || /^(?:走[丢失]|失[踪联])了?的/.test(s)) return false;
  return (FIRM.test(s) && !GONE.test(s)) || (PLACE.test(s) && !TELLS.test(s)) || (k !== 'life' && (PERSON.test(s) || CALLED.test(s)));
};
/** 师傅写的理由、意见，引的是书上的话：说得出是哪一样的才算。 */
const BOOK = /《.+》|书上说|宜[收安添娶]|不受影响/;
const judge = once((t: string): HelpKind | 'ask' | null => {
  if (named(t)) return null;
  const k = noteKind(t);
  return k === 'ask' && /《.+》/.test(t) ? null : k ?? (helpKind(t) === 'doctor' && /[喘透抖]\s?[唔不][到上过]/.test(toJian(t)) ? 'ask' : null); // 看病的照记（「医生说半年后再来」），喘不上气的不算
});
/**
 * 认不出词、口气像的（贴进来就被截短的半句「想挑个安静的日子 把自己」）：要靠那两张权重表，点进格子才取（loadScore），首屏不带。
 * 判出来的只记一个短码在这台设备（不记原话），以后存着的那句不等表也认得。
 */
let loud: ((t: string) => boolean) | undefined, loading: Promise<boolean> | undefined;
/** 取不到给 false，下回再取。 */
export const loadScore = (): Promise<boolean> => (loading ??= import('./askKind').then((m) => { loud = m.loud; return true; }, () => { loading = undefined; return false; }));
export const HUSHED_KEY = 'huangli.hushed.v1';
const code = (t: string) => { let h = 5381; for (const c of t.replace(/\s+/g, '')) h = (Math.imul(h, 33) ^ c.codePointAt(0)!) >>> 0; return h.toString(36); };
let marks: string[] | undefined;
const marked = () => { if (!marks) { try { const x: unknown = JSON.parse(localStorage.getItem(HUSHED_KEY) ?? '[]'); marks = Array.isArray(x) ? x.map(String) : []; } catch { marks = []; } } return marks; };
/** 这句判过，像在求助。 */
export const hush = (t: string) => { const c = code(t); if (marked().includes(c)) return; marks = [...marked(), c].slice(-400); try { localStorage.setItem(HUSHED_KEY, JSON.stringify(marks)); } catch { /* 这次打开里还记着 */ } };
/** 他点了「是平常的事，照样写」：这句往后都照平常的收，也只记短码。 */
export const okay = (t: string) => { const c = `+${code(t)}`; if (okayed(t)) return; marks = [...marked().filter((x) => x !== c.slice(1)), c].slice(-400); try { localStorage.setItem(HUSHED_KEY, JSON.stringify(marks)); } catch { /* 这次打开里还记着 */ } };
export const okayed = (t: string): boolean => marked().length > 0 && marked().includes(`+${code(t)}`);
export const fieldHelp = (text: string | undefined): HelpKind | 'ask' | null => (text?.trim() && !okayed(text) ? judge(text) ?? (marked().length && marked().includes(code(text)) ? 'ask' : null) : null);
/** 正在打的一句：连口气一起判。undefined 是要看口气、表还没到；几个字、没有重字眼的不用看。 */
export const tone = (text: string): HelpKind | 'ask' | null | undefined => {
  const t = text.trim(), k = fieldHelp(t);
  return k || okayed(t) || !(doubt(t) || isSentence(t)) || BOOK.test(t) || named(t) ? k : loud && (loud(t) ? 'ask' : null);
};
/** 不像个名字的：说到人、说到动作、在记事情。 */
const NOTED = /辈子|意思|删|全部|吃完|[我你俺咱您想要没别不被把让叫给死活跳割睡醒走跑逃永最后吗呢吧啊]|记得|带[上着好]?|忘|提醒|自己|哪|什么|怎么|[，。,.!！?？;；]|梦/;
/** 自己起的名字能不能拿去当这件事的叫法（「子涵家」「鼎盛花园三期」「杀猪李」）：不像求助、十个字以内、不是一句话的都行；写死的几种样子（ownName.ts）更长也行。 */
export const asName = (name: string, base: string): boolean => {
  if (fieldHelp(name)) return false;
  if (goodName(name, base) || okayed(name)) return true;
  const t = name.trim(), n = t.replace(/[a-z\d]+/gi, 'a').length;
  return n > 0 && n <= 10 && !CRY.test(t) && (named(t) || (!NOTED.test(toJian(t)) && !doubt(t) && !isSentence(t)));
};
/** 以前存下的（那时还不看口气）、上回没等到表的，空闲时补判一遍；有新认出来的给 true。没有要看口气的，表也不取。 */
export async function hushKept(): Promise<boolean> {
  const all = new Set<string>();
  for (const k of ['family', 'shun', 'donenote', 'kept', 'picked.info', 'gifts', 'ta', 'callnote', 'jia', 'pro']) try {
    const raw = localStorage.getItem(`huangli.${k}.${k === 'jia' ? 'v2' : 'v1'}`) ?? '""';
    if (k === 'callnote') all.add(raw); else JSON.parse(raw, (f, v: unknown) => { if (typeof v === 'string' && (k !== 'pro' /* 判语、理由不是人写的 */ || f === 'client')) all.add(v); return v; });
  } catch { /* 读不懂的不动 */ }
  if (![...all].some((t) => tone(t) === undefined) || !(await loadScore())) return false;
  const found = [...all].filter((t) => !fieldHelp(t) && tone(t) === 'ask');
  found.forEach(hush);
  return found.length > 0;
}
/** 存下来的一句：平常的照格子的字数，求助的整句留着——截成半句，下回就认不出、又翻出来了。 */
export const cutSaid = (text: string, max: number): string => text.slice(0, fieldHelp(text) ? 300 : max);
