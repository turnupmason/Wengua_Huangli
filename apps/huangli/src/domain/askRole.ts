/**
 * 一句里有几个日子的，先分清各是什么身份，再去算哪几天（第十二次外人盲测）：
 * 要问的（可以有好几个）、要避开的（spanParts.ts 拆）、当参照的（婚礼是 4 月 10 号、二月底生）、错开几天的（提前两天、前一天）、已经过去的（12 月 25 号走的）。
 * 这里只管认身份、把写法变体换成一种写法；算日子在 askSpan.ts。
 */
import { nextLunar, SHEN as SHENS } from './lunarNext';
import { addDays, lunarMD, nextLeap, nextLunarDay } from './searchDays';
import { n } from './spanParts';

const C = '[一二三四五六七八九十]', DAY = '(?:3[01]|[12]\\d|0?[1-9]|三十一?|二?十[一二三四五六七八九]?|[一二三四五六七八九])';
const MON = `(?:(?:农历|阴历|旧历)?(?:\\d{1,2}|正|冬|腊|${C}{1,2})月|(?:这个?|本|下下个?|下个?)月)`, LD = `(?:初${C}|廿[一二三四五六七八九]?)`;
const DATE = `(?:${MON}(?:${LD}|${DAY}[日号]?)|${LD}|${DAY}[日号]|(?:这个?|本|下个?)?(?:周|星期|礼拜)[一二三四五六日天]|今天|明天|后天|大后天|元旦|除夕|年三十|情人节)`;
const OR = '(?:还是|或者?|要不|抑或|定系?)';
/** 离过年不到两个半月，或者正在过正月 */
const nearYear = (today: string): boolean => { const d = nextLunarDay(new Date(`${today}T12:00:00`), 1, 1), l = lunarMD(today); return l?.[0] === 1 || (Date.parse(d) - Date.parse(today)) / 864e5 < 75; };
/** 一个「几号」；JOIN 是列日子时中间的字 */
const NO = '(?:3[01]|[12]\\d|0?[1-9]|三十一?|廿[一二三四五六七八九]?|二?十[一二三四五六七八九]?|[一二三四五六七八九])', JOIN = '(?:、|/|和|跟|或者?|还是|要不)', LAST = '(?![线楼院店门馆房桌])', num = (x: string) => n(x.replace('廿', '二十'));
/** 神佛的生日，哪天照提醒里那张表（lunarNext.ts）；前头紧挨着日子的（「六月廿四关公生日」）照他说的那天 */
const SHEN: [RegExp, string][] = [
  ['药师(?:佛|如来|琉璃光如来)', '药师佛'], ['普贤(?:菩萨)?', '普贤菩萨'], ['文殊(?:菩萨)?', '文殊菩萨'], ['准提(?:菩萨|佛母)?', '准提菩萨'], ['大势至(?:菩萨)?', '大势至菩萨'], ['燃灯(?:古)?佛', '燃灯佛'], ['定光佛', '定光佛'], ['达摩(?:祖师)?', '达摩祖师'], ['太上老君|道德天尊', '太上老君'], ['吕洞宾|吕祖|吕纯阳', '吕祖'], ['王母(?:娘娘)?|西王母', '王母娘娘'], ['斗[母姆姥](?:元君)?', '斗母元君'], ['玄天上帝|真武(?:大帝)?|北帝', '玄天上帝'],
  ['妈祖|天后(?:娘娘)?|天妃(?:娘娘)?|天上圣母', '天妃娘娘（妈祖）'], ['观世?音(?:菩萨|娘娘|妈)?', '观音菩萨'], ['关公|关帝爷?|关老爷|关二爷|关圣帝君?', '关圣帝君'], ['玉皇(?:大帝|上帝)?|玉帝|天公', '玉皇上帝'], ['土地[公神爷]?|福德正神', '土地公'], ['文昌(?:帝君)?', '文昌帝君'],
  ['弥勒(?:佛|菩萨)?', '弥勒佛'], ['阿弥陀佛', '阿弥陀佛'], ['地藏(?:王菩萨|菩萨|王)?', '地藏王菩萨'], ['佛祖|佛陀|释迦(?:牟尼)?佛?|如来佛?|佛(?=诞|的?生日)', '释迦佛'], ['药王', '药王'], ['灶[君王]爷?|灶神', '灶君'], ['孔子|孔圣人', '孔子'], ['财神爷?', '财神'],
].map(([a, b]) => [new RegExp(`(^|[^初十廿一二三四五六七八九两几半是活\\d号日])((?:${a})的?(?:生日|圣诞|寿诞|诞辰?))(?:那[天日]|当[天日])?`), b]);
/** 提醒里没列的几位，日子照《玉匣记》诸神诞辰（shendanData.ts，测试逐个核对） */
export const MORE_SHEN: Record<string, [number, number]> = { 药师佛: [9, 30], 普贤菩萨: [2, 21], 文殊菩萨: [4, 4], 准提菩萨: [3, 16], 大势至菩萨: [7, 13], 燃灯佛: [8, 22], 定光佛: [1, 6], 达摩祖师: [10, 5], 太上老君: [2, 15], 吕祖: [4, 14], 王母娘娘: [7, 18], 斗母元君: [9, 9], 玄天上帝: [3, 3] };
/** 话里说的是哪位神的生日：叫法、公历、农历 */
export function shenAsk(s: string, today: string): { say: string; date: string; lunar: string; rest: string; /** 同一位更早到的另一个日子 */ also?: { what: string; date: string; lunar: string } } | null {
  for (const [re, name] of SHEN) { const m = re.exec(s); if (m) return { say: m[2]!, rest: s.replace(m[0], m[1]!), ...nextShen(name, today) }; }
  return null;
}
const nextShen = (name: string, today: string) => {
  const ds = SHENS.find(([n]) => n === name)?.[1] ?? [MORE_SHEN[name]!] as [number, number, string?][], d = ds.find((x) => !x[2]) ?? ds[0]!, at = nextLunar(d[0], d[1], today);
  const also = ds.filter((x) => x !== d && x[2]).map((x) => ({ what: x[2]!, ...nextLunar(x[0], x[1], today) })).find((x) => x.date < at.date);
  return { ...at, ...(also && { also }) };
}; // 只有一天的（释迦佛）那天也写了名字
/** 几号、期限、节前的写法变体（第十三次盲测乙）：连着写的「十五十六号」、只有末一个带「号」的「30还是31号」、一个「号」都没有的「18还是20」、「还有十来天到期」「年关」「年内」。 */
export function shapes(s0: string, today: string): string {
  // 「三月二八号」「三月二八」是二十八号；挨着的两个数（二三号）是二号、三号
  const two = (x: string, h: string, a: string, b: string) => { const i = '〇一二三'.indexOf(a), j = '〇一二三四五六七八九'.indexOf(b === '零' ? '〇' : b); return j === i + 1 || i * 10 + j > 31 ? (j > i ? `${h}${a}号、${b}号` : x) : `${h}${a === '一' ? '' : a}十${j ? b : ''}号`; };
  let s = s0.replace(/(^|[^周期拜初廿十\d〇零一二三四五六七八九])([一二三])([〇零一二三四五六七八九])[号日](?![元子线楼])/g, two).replace(/(月)([一二三])([〇零一二三四五六七八九])(?![〇零一二三四五六七八九十月日号天个点周])/g, two);
  s = s.replace(/十一(?=(?:到|至|-|~)(?:十[二三四五六七八九]|[二三]?十[一二三四五六七八九]?|\d\d)[号日])/, '十一号').replace(/十一月?(到|至|和|跟|、|或者?|还是|-|~)?(?=十二月)/, (_, j?: string) => `十一月${j ?? '到'}`).replace(/([二三])是([一二三四五六七八九]?)(?=[号日])/g, '$1十$2');
  for (const [r, name] of SHEN) if (name !== '财神' /* 民间多说正月初五，办事的不替他换成书上那天 */ && r.test(s)) { const d = nextShen(name, today).lunar; if (!s.includes(d)) s = s.replace(r, `$1农历${d}`); }
  s = s.replace(/年关(?![几门店铺一二三四五六七八九十\d])(?:(?:之|以)?前|跟前|头上|底下)?/g, '年前').replace(/(^|[^\d一二两三四五六七八九十半几今明后])年(?:之|以)?内/g, '$1今年').replace(/今年(?:之|以)?内/g, '今年');
  // 「0214 还是 0314」「2-14 搬家」：四位数、短横写的也是几月几号；尾号、几点、多少钱的不算
  if (!/尾号|尾数|车牌|密码|编号|型号|航班|车次|[上中下]午|晚上|早上|房号/.test(s)) s = s.replace(/(^|[^\da-z第号牌码点:：.月-])(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?![\da-z:：.%-]|[年元块米斤克分平万个楼层室房路班次人天点折度号])/gi, (_, h: string, a: string, b: string) => `${h}${+a}月${+b}日`)
    .replace(/(^|[^\da-z第号牌码点:：.月初-])(1[0-2]|0?[1-9])-(3[01]|[12]\d|0?[1-9])(?![\da-z:：.%-]|[日号年元块米斤克分平万个楼层室房路班次人天点折度月岁周哪])/gi, (_, h: string, a: string, b: string) => `${h}${+a}月${+b}日`);
  // 「二月14号还是三月14号」：月用中文、日用数字的，和都用数字的一样；两个日子都写了年份的，年份写全
  s = s.replace(/(国庆|五一|劳动节|春节|过年|元旦)节?(?:长假|假期|放假)?的?最后一天/g, (_, f: string) => (/国庆/.test(f) ? '10月7日' : /五一|劳/.test(f) ? '5月5日' : /元旦/.test(f) ? '1月3日' : '正月初七')).replace(/([日号])(?:就|要)?(?:到期|截止)(?=，)/, '$1前');
  // 「15或16搬家」：两头都像几号、后头紧跟着要办的事
  s = s.replace(new RegExp(`(^|，)(\\d{1,2})(或者?|还是)(\\d{1,2})(?=[搬走去办结领签开提装请剪理动安订])`), (x, h: string, a: string, j: string, b: string) => (+a > 0 && +b > +a && +b < 32 ? `${h}${a}号${j}${b}号` : x));
  // 「上半月开业还是下半月开业 三月」：月份只说了一次，两头都是那个月的
  const half = /(?:上|下)半月|[上中下]旬|月[初中底末]/g, mm = s.match(/(?:(?:这个?|本|下下?个?)月|(?:\d{1,2}|正|冬|腊|[一二三四五六七八九十]{1,2})月)(?!\d|[初中底末上下廿一二三四五六七八九十])/g);
  if (/还是|或|要么/.test(s) && mm?.length === 1 && s.match(half)?.length === 2 && !new RegExp(`${mm[0]}(?:的|份)?(?:${half.source})`).test(s)) s = s.replace(mm[0]!, '').replace(half, (x) => `${mm[0]}${x.replace(/^月/, '')}`).replace(/^，|，$/g, '');
  s = s.replace(/月两(?=[日号])/g, '月二').replace(/([号日])搬(?=[，\d]|$)/g, '$1搬家').replace(/廿(?=[日号])/g, '二十').replace(/初(10|[1-9])(?![\d月])/g, (_, d: string) => `初${'一二三四五六七八九十'[+d - 1]}`).replace(/(^|\D)(2\d)年(?=\d{1,2}月)/g, '$120$2年');
  // 「明年十一二月」「10、11月」「今年底明年初」：连着的两个月
  const TWO = '十[一二]?|[一二三四五六七八九]|\\d{1,2}', pair = (x: string, h: string, a: string, b: string) => (n(b) - n(a) === 1 ? `${h}${n(a)}月到${n(b)}月` : x);
  s = s.replace(/(^|[^\d一二三四五六七八九十])十一二月/g, '$111月到12月').replace(new RegExp(`(^|[^\\d一二三四五六七八九十])(${TWO})月份?[、/和或，]?(${TWO})月(?![\\d一二三四五六七八九十初廿])`, 'g'), pair).replace(new RegExp(`(^|[^\\d一二三四五六七八九十])(${TWO})[、/和或](${TWO})月(?![\\d一二三四五六七八九十初廿])`, 'g'), pair).replace(/今?年[底末][、，和到或]?明年初/g, '今年12月21日到明年1月31日');
  // 「搬家公司说29、30、31便宜 挑一个」「12、15、18三天里选一天」：叫人在几个数里挑，报的就是几号
  if (/[挑选]一?[个天下]|[挑选]哪|哪[天个]/.test(s) && !/尾数|数字|号码|车牌|楼|层|价|预算|岁|桌|[万块元斤米]|月/.test(s)) s = s.replace(new RegExp(`(^|[^\\d.日号初廿、/和跟或者是一二三四五六七八九十])((?:\\d{1,2}|[二三]?十[一二三四五六七八九]?)(?:(?:${JOIN}|，)(?:\\d{1,2}|[二三]?十[一二三四五六七八九]?))+)(?:，?这?[两三四]天里?面?)?(?![\\d日号个点:：.])`), (x, h: string, a: string) => { const ds = a.split(new RegExp(`${JOIN}|，`)).map(n); return ds.every((d, i) => d > 0 && d < 32 && (!i || d > ds[i - 1]!)) ? `${h}${ds.map((d) => `${d}号`).join('、')}，` : x; });
  // 「这个月来不及了，下个月装修」：不成的那个月不算
  const NOT = '(?:这个?月|本月|下个?月|今年|明年)[^，。月年周号日哪]{0,3}?(?:没空|没时间|不行|来不及|赶不[上及]|排不开|太?忙|[^，月年]?不[了成])了?(?:的话)?';
  s = s.replace(new RegExp(`(^|，)${NOT}[，\\s]+(?=[^。]*(?:[月周号年]|星期|礼拜))`), '$1').replace(new RegExp(`((?:[月周号年]|星期|礼拜)[^。]*)[，\\s]${NOT}$`), '$1');
  // 「2月十一号到十三号」：月用数字、日用中文的，都写成数字
  s = s.replace(/(\d{1,2})月(?:[二三]?十[一二三四五六七八九]?|[一二三四五六七八九])[日号]?(?:到|至|-)(?:[二三]?十[一二三四五六七八九]?|[一二三四五六七八九])[日号]/g, (x) => x.replace(/[一二三四五六七八九十]+/g, (d) => String(num(d))));
  // 「三五天之内」照五天，「十来天后」照十天；「年初七到年十五」是正月；「周五还是下周一」前头那个是这周的
  s = s.replace(/三五天(?=(?:之|以)?内)/g, '五天').replace(/三五天(?=(?:之|以)?后)/g, '三天').replace(/十[来几多]天(?=(?:之|以)?后)/g, '十天').replace(new RegExp(`(^|[^今明去后前当来往每大\\d${C.slice(1, -1)}])年(?=(?:初[一二三四五六七八九十]|十五)(?!岁))`, 'g'), '$1正月').replace(/(^|[^下这本上每个])((?:周|星期|礼拜)[一二三四五六日天](?:还是|或者?|要么|、|和)下个?(?=(?:周|星期|礼拜)[一二三四五六日天]))/g, '$1这$2');
  // 期限：还有十来天到期、二十几天后就得腾房，说的是往后这些天以内；「十几天」照少的算，不推到期限外头
  s = s.replace(new RegExp('(?:还有|还剩下?|只?剩下?|只有|就剩|不到|再有|再过|最多|顶多)?(?:不到|大概|差不多|也就)?(半|\\d{1,3}|[一两二三四五六七八九十]{1,3})([来几多]?)个?([来多]?)(天|周|星期|礼拜|月)(来?)(?!(?:之|以)?内)(?:(?:之|以)?后|的?时间|左右)?([^，]{0,8}?(?:到期|过期|期满|截止|交房|退租|得搬|要搬|搬走|搬出去|得走|腾(?:出来|房|走)|清退))', 'g'), (x, k: string, a: string, _b: string, u: string, _c: string, z: string, at: number) => ((u === '月' && !/个|半/.test(x)) /* 「1月15号到期」 */ || (!/^(?:还|只|就|剩|不|再|最|顶)/.test(x) && !/[后左]/.test(x) && !/^，|^$/.test(s[at - 1] ?? '') && !/[租证同约房]$/.test(s.slice(0, at))) ? x : `${k === '半' ? (u === '月' ? '15天' : '3天') : a === '几' && !/十$/.test(k) ? '10天' : `${n(k) * (u === '天' ? 1 : u === '月' ? 30 : 7)}天`}内，${z}`));
  // 「下周三周四周五」：都是下周的
  s = s.replace(/((?:下下|下|这|本)个?)((?:周|星期|礼拜)[一二三四五六日天])((?:[、，和跟]?(?:周|星期|礼拜)[一二三四五六日天]){2,})/g, (_, p: string, a: string, m: string) => `${p}${a}${m.replace(/[、，和跟]?((?:周|星期|礼拜).)/g, `、${p}$1`)}`);
  s = s.replace(/(^|[^一二三四五六七八九十\d])([一二三四五六七])([二三四五六七八])([三四五六七八九])[日号](?!楼|线|院)/g, (x, h: string, a: string, b: string, c: string) => (n(b) - n(a) === 1 && n(c) - n(b) === 1 ? `${h}${a}号、${b}号、${c}号` : x));
  // 「十二三号」「二十七八号」「初五六」「廿七八」
  s = s.replace(/(^|[^一二三四五六七八九\d])([二三]?十|初|廿)?([一二三四五六七八])([二三四五六七八九])([日号]?)(?![\d一二三四五六七八九十个天点年岁月块万千百折层楼路口人桌]|的?房|电池|线)/g, (x, h: string, t: string | undefined, a: string, b: string, z: string) => (n(b) - n(a) !== 1 || (z ? /[初廿]/.test(t ?? '') : !/[初廿]/.test(t ?? '')) ? x : `${h}${t ?? ''}${a}${z}、${t ?? ''}${b}${z}`));
  // 「十五十六号」「17号18号」
  const T = '(?:[二三]?十[一二三四五六七八九]|[二三]十|廿[一二三四五六七八九]?|十)';
  s = s.replace(new RegExp(`(^|[^一二三四五六七八九十廿第])(${T})[日号]?(?=(${T})[日号]${LAST})`, 'g'), (x, h: string, a: string, b: string) => (num(b) > num(a) ? `${h}${a}号、` : x)).replace(/((?:[二三]?十[一二三四五六七八九]?|\d{1,2})[日号])(?=(?:[二三]?十[一二三四五六七八九]?|\d{1,2})[日号](?![线楼院店门馆房桌]))/g, '$1、');
  // 「30还是31号」「20和27号」「5 6号」：前头那个也是几号
  s = s.replace(new RegExp(`(^|[^\\d.一二三四五六七八九十廿第])(${NO}(?:${JOIN}${NO})*)(${JOIN})(${NO}[日号])${LAST}`, 'g'), (_, h: string, a: string, j: string, z: string) => `${h}${a.replace(new RegExp(NO, 'g'), '$&号')}${j}${z}`).replace(/(^|，|、|月)(\d{1,2})，(\d{1,2})[日号](?![线楼院店门馆房桌])/g, (x, h: string, a: string, b: string) => (Number(b) > Number(a) && Number(b) - Number(a) < 4 ? `${h}${a}号、${b}号` : x));
  // 「十四、十六、十九哪天提车」：后头紧跟着「哪天」的，也是几号；「20多号」就是二十几号
  s = s.replace(new RegExp(`(^|[^一二三四五六七八九十廿第月初])(${T})(${T})(?=哪[天日])`), (x, h: string, a: string, z: string) => (num(z) > num(a) ? `${h}${a}、${z}` : x)).replace(new RegExp(`(^|[^\\d.月日号初廿、/和跟或者是一二三四五六七八九十])((?:\\d{1,2}|[二三]?十[一二三四五六七八九]?)(?:(?:${JOIN}|，)(?:\\d{1,2}|[二三]?十[一二三四五六七八九]?))+)(?=，?(?:哪[天日]|几号))`, 'g'), (x, h: string, a: string) => (!a.includes('/') && a.split(new RegExp(`${JOIN}|，`)).every((d) => n(d) > 0 && n(d) < 32) ? h + a.replace(/\d{1,2}|[二三]?十[一二三四五六七八九]?/g, '$&号') : x)).replace(/(20|10|二?十)[多来](?=[日号])/g, (_, k: string) => ({ 20: '二十几', 10: '十几' } as Record<string, string>)[k] ?? `${k}几`);
  // 「下个月搬家，18还是20」：话里说了哪个月、哪个节的，光两三个数也是几号
  if (/月|过年|春节|国庆|五一|元旦|中秋|清明|端午/.test(s) && !/尾数|数字|号码|车牌|楼|层|价|预算|岁|桌|[万块]/.test(s)) s = s.replace(new RegExp(`(^|[^\\d.月日号初廿、/和跟或者是一二三四五六七八九十])((?:\\d{1,2}|[二三]?十[一二三四五六七八九]?)(?:${JOIN}(?:\\d{1,2}|[二三]?十[一二三四五六七八九]?))+)(?=$|，|[哪走出搬飞去选挑比好行回])`, 'g'), (x, h: string, a: string) => { const ds = a.split(new RegExp(JOIN)).map(n); return ds.every((d, i) => d > 0 && d < 32 && (!i || d > ds[i - 1])) ? `${h}${a.replace(/\d{1,2}|[二三]?十[一二三四五六七八九]?/g, '$&号')}` : x; });
  return s;
}
/** 说到过年的事 */
const FOLK = /过年|春节|年前|年后|回老?家|年货|开工|复工|开门|开市|开张|开年|返工|拜年|财神|走亲戚|对联|福字|灶|扫尘|扫房/;
/** 今年 m 月最后一天 */
const lastOf = (today: string, m: number): string => new Date(Date.UTC(Number(today.slice(0, 4)), m, 0)).toISOString().slice(0, 10);
/** 「4月31号」「2月29号」（不逢闰年）：没有这一天，说这个月有几天；有这一天的给空 */
export function noSuchDay(s: string, today: string): string {
  const m = /^(\d{1,2}|[一二三四五六七八九十]{1,2})月(\d{1,2}|[一二三四五六七八九十]{2,3})[日号]?$/.exec(s), mo = m ? n(m[1]!) : 0; if (/^(?:1[3-9]|[2-9]\d)月/.test(s)) return '一年只有 12 个月'; if (!m || mo < 1 || mo > 12) return '';
  const y = Number(today.slice(0, 4)) + Number(mo < Number(today.slice(5, 7))), len = Number(lastOf(`${y}`, mo).slice(8));
  return n(m[2]!) > len ? `${y} 年 ${mo} 月只有 ${len} 天` : '';
}
/** 「闰五月十五」：往后头一个闰五月里的那天，换成公历 */
const leapDay = (s: string, today: string): string => s.replace(/(?:农历|阴历|旧历)?闰([二三四五六七八九十]|十一)月(初[一二三四五六七八九十]|廿[一二三四五六七八九]?|三十|[一二]?十[一二三四五六七八九]?)/, (x, m: string, d: string) => {
  for (let l = nextLeap(today); l; l = nextLeap(addDays(l[2], 40))) if (l[1] === n(m)) { const at = addDays(l[2], n(d.replace('初', '').replace(/^廿/, '二十')) - 1); if (at >= today) return `${at.slice(0, 4)}年${+at.slice(5, 7)}月${+at.slice(8)}日`; }
  return x;
});
/** 同一个日子的几种写法换成一种：「1月14、15、18」「廿八走还是廿九走」「初七定初八」「初几」「二月十几」；话里说到过年的，廿八是腊月廿八、初七是正月初七。 */
export function tidyDates(s0: string, today: string): string {
  // 年底说「11月到12月」，说的是明年；「闰五月十五」查历书是哪天
  s0 = leapDay(shapes(s0, today), today).replace(/(^|[^年\d一二三四五六七八九十])(\d{1,2}|[一二三四五六七八九]|十[一二]?)(月份?)?(到|至|和|跟|、|或者?|还是|-|~)(\d{1,2}|[一二三四五六七八九]|十[一二]?)(月份?)(?![\d初一二三四五六七八九十])/, (x, h: string, a: string, u: string | undefined, j: string, b: string, v: string) => (n(a) < n(b) && n(b) <= 12 && lastOf(today, n(b)) < addDays(today, 10) && lastOf(today, n(b)) >= today ? `${h}明年${a}${u ?? '月'}${j}明年${b}${v}` : x));
  let s = s0.replace(/((?:之|以)?后|过完年|过了年|过完)的?那个(?=周末|(?:周|星期|礼拜)[一二三四五六日天末])/, '$1第一个').replace(/(\d{1,2}|[两一二三四五六七八九十]{1,3})天[之以]?后(?=[^，]{0,4}(?:面试|考试|笔试|开庭|答辩|入职|报到|上岗))/, (_, k: string) => ((d) => `${+d.slice(5, 7)}月${+d.slice(8)}日`)(addDays(today, n(k)))) /* 别人定好的日子，说的就是那一天 */.replace(new RegExp(`((?:\\d{1,2}|${C}{1,2})月)(${DAY})[日号]?((?:(?:、|，|/|和|跟|${OR})+${DAY}[日号]?)+)(?![\\d月点:：.个天岁折万元%块楼层路栋单人次张件]|${C}(?![个天]))`, 'g'), (x, m: string, a: string, more: string) => {
    const ds = [a, ...more.match(new RegExp(`${DAY}(?=[日号]?(?:、|，|/|和|跟|${OR}|$))`, 'g'))!];
    return ds.length < 2 ? x : `${m}${a}日${more.replace(new RegExp(`(${DAY})[日号]?(?=、|，|/|和|跟|${OR}|$)`, 'g'), '$1日').replace(/[，/、]+/g, '、')}`;
  });
  s = s.replace(new RegExp(`(${DATE})([^，\\d初廿${C.slice(1, -1)}]{1,4}?)，?(${OR})，?(${DATE})\\2`, 'g'), '$1$3$4$2').replace(new RegExp(`(${DATE})(?:定系?|抑或)(?=${DATE})`, 'g'), '$1还是');
  s = s.replace(/破五(?!行)/g, '正月初五').replace(/(^|，)人日(?!子)/g, '$1正月初七').replace(/(^|[^每都只到逢])((?:周|星期|礼拜))([一二三四五六日天])(?:到|至|-)(?:周|星期|礼拜)?([一二三四五六日天])(?=[^，]{0,3}哪)/g, (x, h: string, w: string, a: string, b: string) => { const D = '一二三四五六日', i = D.indexOf(a.replace('天', '日')), j = D.indexOf(b.replace('天', '日')); return j > i && j - i < 4 ? `${h}${[...D.slice(i, j + 1)].map((d) => w + d).join('、')}` : x; });
  // 「年后二十天内开工」：从大年初二数起
  s = s.replace(new RegExp(`(?:过[完了]年|(?:过|春|新)?[年节][之以]?后)的?(\\d{1,2}|[两一二三四五六七八九十]{1,3})天(?:之|以)?内`), (x, k: string) => (/今年|明年/.test(s) ? x : ((a) => ((b) => `${+a.slice(5, 7)}月${+a.slice(8)}日到${+b.slice(5, 7)}月${+b.slice(8)}日`)(addDays(a, n(k) - 1)))(addDays(nextLunarDay(new Date(`${today}T12:00:00`), 1, 1), 1))));
  // 「避开下个月」「下个月没空」：换成几月，后面才认得出是要避开的
  s = s.replace(/((?:避开|躲开|错开|除了|别在?|不要在?|不想在?)的?)?(下下个?|下个?|这个?|本)月(?=(没空|没时间|不行(?!吗)|不方便|排不开|来不及)?)/g, (x, a: string | undefined, r: string, b: string | undefined) => (a || b ? `${a ?? ''}${(Number(today.slice(5, 7)) - 1 + (/下下/.test(r) ? 2 : /下/.test(r) ? 1 : 0)) % 12 + 1}月` : x));
  // 「初八返工，买哪天的票」：赶在那天前头走；「周五二十九号」：又是周五又是 29 号的那天
  if (/哪[天日]|几号|什么时候/.test(s) && /票|车|走|飞|出发|动身/.test(s)) s = s.replace(/((?:正月|大?年)?初)([三四五六七八九十])(?:就|要|得|才|正式)*(?:返工|上班|复工|开工|报到|上课|开学)，?/, (_, _a: string, d: string) => `正月初一到初${'一二三四五六七八九十'[n(d) - 2]}，`).replace(new RegExp(`((?:(?:\\d{1,2}|${C}{1,2}|这个?|下个?)月)?${NO}[日号])(?:就|要|得|才|正式)*(?:返工|上班|复工|开工|报到|上课|开学)(?=，)`), '$1前');
  s = s.replace(new RegExp(`(?:(?:这个?|本|下下?个?)?(?:周|星期|礼拜)([一二三四五六日天])[，的]?(${NO})[日号](?!到|至|~|-|、|和|或|还)|(${NO})[日号][，是]?(?:周|星期|礼拜)([一二三四五六日天]))${LAST}`, 'g'), (x, w1: string | undefined, d1: string, d2: string, w2: string, i: number) => {
    if (/[月\d一二三四五六七八九十到至~、和或-]/.test(s[i - 1] ?? '')) return x;
    const w = Math.min(6, '一二三四五六日天'.indexOf(w1 ?? w2)), d = num(d1 ?? d2), at = Array.from({ length: 62 }, (_, k) => addDays(today, k)).find((t) => Number(t.slice(8)) === d && (new Date(`${t}T00:00:00Z`).getUTCDay() + 6) % 7 === w);
    return at ? `${+at.slice(5, 7)}月${d}日` : `${d}号`; // 对不上的照几号给（askSpan.ts read 说周几没对上）
  });
  if (/[农阴旧]历(?:初|[二三]?十|廿)/.test(s)) s = s.replace(/[农阴旧]历(初[一二三四五六七八九十]|[二三]?十[一二三四五六七八九]?|廿[一二三四五六七八九]?)(?![月个天年或还和跟、到至一二三四五六七八九])/g, (x, d: string) => { const m = lunarMD(nextLunarDay(new Date(`${today}T12:00:00`), 0, n(d.replace('初', '').replace(/^廿/, '二十'))))?.[0]; return m ? `农历${'正二三四五六七八九十冬腊'[m - 1]}月${d}` : x; }); // 「初十五去上香」
  if (/廿/.test(s)) s = s.replace(new RegExp(`(^|[^月年初正到至和跟或、是~\\d${C.slice(1, -1)}-])廿([一二三四五六七八九])(?![中次号日月]|[到至~-])`, 'g'), (x, a: string, d: string, i: number) => { const l = lunarMD(nextLunarDay(new Date(`${today}T12:00:00`), 0, 20 + n(d)))?.[0]; return !l || nearYear(today) && FOLK.test(s) || /[正冬腊月]/.test(s.slice(0, i)) ? x : `${a}农历${'正二三四五六七八九十冬腊'[l - 1]}月廿${d}`; }); // 光说「廿二搬家」：往后头一个廿二
  const near = nearYear(today), old = (i: number) => /农历|阴历|旧历/.test(s.slice(0, i));
  s = s.replace(new RegExp(`(${MON})?(大?年|正月|过年)?初几(?![号日])`, 'g'), (_, m?: string, y?: string) => (m ? `${m}初一到初十` : y || near ? '正月初一到初十' : `农历${lunarMD(nextLunarDay(new Date(`${today}T12:00:00`), 0, 1))?.[0] ?? 1}月初一到初十`));
  s = s.replace(new RegExp(`(农历|阴历|旧历)?(\\d{1,2}|正|冬|腊|${C}{1,2})月(十|二十|廿)几(?![天个])[号日]?`, 'g'), (_, l: string | undefined, m: string, t: string, i: number) => { const [a, b] = t === '十' ? ['十一', '十九'] : ['二十一', '二十九']; return l || /[正冬腊]/.test(m) || t === '廿' || old(i) ? `农历${m}月${a}到${b}` : `${m}月${a}日到${b}日`; });
  s = s.replace(/([正冬腊]月)里?(?![上中下]旬|[\d初底末十廿一二三])([^\d月]*?)[，\s]*([上中下]旬)(?=$|[，\s。])/, '$1$3$2').replace(/(^|[，\s])([上中下]旬)([^\d月旬]*?)[，\s]*([正冬腊]月)里?(?=$|[，\s。])/, '$1$4$2$3'); // 「腊月里杀年猪，下旬」：两截拼起来
  // 「腊月底」「农历二月下旬」：农历月也分三旬，不是一整个月
  s = s.replace(new RegExp(`((?:农历|阴历|旧历)(?:正|冬|腊|${C}{1,2})月|[正冬腊]月)的?(上旬|中旬|下旬|初(?!${C})|底|末)(?!(?:之|以)?[前后]|[前后])`, 'g'), (_, m: string, x: string) => {
    const k = '正二三四五六七八九十冬腊'.indexOf(m.replace(/.历|月/g, '').replace(/^一$/, '正').replace('十一', '冬').replace('十二', '腊')) + 1, first = nextLunarDay(new Date(`${today}T12:00:00`), k, 1);
    return `${m}${/[上初]/.test(x) ? '初一到初十' : x === '中旬' ? '十一到二十' : `廿一到${lunarMD(addDays(first, 29))?.[0] === k ? '三十' : '廿九'}`}`;
  });
  if (near && !/[正腊]月/.test(s) && FOLK.test(s)) s = s.replace(new RegExp(`(^|[^月年初正到至~\\d${C.slice(1, -1)}-])(初${C}|廿[一二三四五六七八九]?)(?![中次恋步始号日]|十五)`, 'g'), (x, a: string, d: string, i: number) => (/(?:不要|不想|不选|不挑|避开|避过|躲开|错开|除了|别)[在选挑]?$/.test(s.slice(0, i) + a) ? x /* 「开张不要初一」：每个月初一都避，不只正月（盲审七 y27f-10） */ : `${a}${d[0] === '廿' ? '腊月' : '正月'}${d}`));
  return s;
}
/** 没说哪天、可事情自己就定了日子的：年夜饭是除夕，拜年在正月，「天暖和了」是春天。 */
export const impliedDates = (s: string): string => (/哪[天日几]|几[号时]|(?:什么|啥)时候|日子|合适|再/.test(s) ? s.replace(/年夜饭|团年饭/, '除夕，$&').replace(/拜(?:个|大)?年(?!底|级)/, '正月初一到初十，$&').replace(/天气?(?:变|转|回|都)*(?:暖和?|热)(?:起来)?了?(?:的时候|以后|之后|再)*/, '春天，') : s);

/** 日子前后说的是另一件定好了的事：问的那件得赶在它前头 */
const DUE = '婚期|婚礼|婚宴|喜事|正日子|大喜|预产期|手术|考试|开业|开张|开市|开庭|开学|入职|到期|出国|出分|交房|验收';
const DUE_L = new RegExp(`(?:${DUE})(?:的?日子|那天|时间)?(?:是|在|定了|定的?|就是|说|大概|左右)*$`), DUE_R = new RegExp(`^(?:号|日|左右|前后|那天|就|才|要|会|是|正式|我们?|的)*(?:${DUE}|生(?![日肖意病活])|预产|办婚礼|结婚|办喜事|办酒|搬走)`);
/** 问法去掉以后没剩下别的事的（「帮忙挑个日子」），问的就是那件本身 */
const ASKING = /哪[天日几]?|几[号时]|(?:什么|啥)时候|何时|日子|帮忙?|我们?|你|请|麻烦|看看?|[挑选拣找定办][个一]?|合适|适合|比较|最?好|行|吉利|[吗呢啊呀吧的得了个下想要就]/g;
const ASK = /哪[天日几]|几[号时]|(?:什么|啥)时候|何时|(?:挑|选|看|找|定)(?:一?个)?好?日子|提前|事先/;
/** 「一月九号住院，哪天能手术」「3月2号交房，哪天装修」：前头那件已经定了，后头这件得等它办了才轮到，从那天起往后看 */
const FIRST = /住院|入院|出院|拿到?(?:新房)?钥匙|拿房|收房|到货|领[证了]|出殡|下葬|安葬|火化|回(?:国|来|到?家)|放(?:寒|暑)?假|毕业(?!旅|照|典|晚|酒)|竣工|完工|[装拆修]完|过户|签(?:完)?(?:合同|约)|退伍|满月|交房|货到|到手|下来|拿到|拆线|发(?:工资|年终奖|奖金)|考完|办完|做完/;
export function fromRef(s: string, i: number, j: number): boolean {
  const a = s.lastIndexOf('，', i - 1) + 1, z = s.indexOf('，', j) < 0 ? s.length : s.indexOf('，', j), own = s.slice(a, i) + s.slice(j, z), rest = `${s.slice(0, a)}，${s.slice(z)}`;
  if (!/[^，的号日]/.test(own)) { const y = s.indexOf('，', z + 1), n = z < s.length ? s.slice(z + 1, y < 0 ? s.length : y) : ''; if (n && !ASK.test(n) && FIRST.test(n)) return fromRef(`${s.slice(0, z)}${s.slice(z + 1)}`, i, j); } // 「一月十八号 交房 哪天动工」：日子自己占一截
  const near = `${s.slice(a, i).slice(-7)}|${s.slice(j, z).slice(0, 7)}`; // 那件事紧挨着日子说的才算
  if (ASK.test(own) || /(?:之|以)?前|先|启程|动身|出发|机票/.test(rest) || !FIRST.test(near)) return false;
  return ASK.test(rest) && rest.split('，').some((c) => c.replace(ASKING, '').length > (ASK.test(c) || /想|打算|准备/.test(c) ? 0 : 1) && !FIRST.test(c));
}
/** 这个日子是不是只拿来当参照：它那半句说的是另一件定好的事，问哪天的是别的半句。 */
export function dueRef(s: string, i: number, j: number): boolean {
  const a = s.lastIndexOf('，', i - 1) + 1, z = s.indexOf('，', j) < 0 ? s.length : s.indexOf('，', j), L = s.slice(a, i), R = s.slice(j, z), left = L || (a ? s.slice(s.lastIndexOf('，', a - 2) + 1, a - 1) : '');
  if (fromRef(s, i, j)) return false;
  const byL = DUE_L.test(left);
  if (ASK.test(L + R) || !(byL || DUE_R.test(R)) || (/开学/.test(L + R) && /报名|报到/.test(s)) /* 开学报名就在那几天 */) return false;
  return `${s.slice(0, L || !byL ? a : Math.max(0, a - left.length - 1))}，${s.slice(z)}`.split('，').some((c) => ASK.test(c) && c.replace(ASKING, '').length > 0);
}
/** 已经过去的事说的日子：「12月25号走的」「上个月8号生的」 */
export const BORN = /^(?:那天|就|才|刚|已经)*(?:出生|(?:剖|顺产?)?生)(?=，|$|的|了)/;
export const GONE = /^(?:那天|就|才|刚|已经)*(?:(?:走|没|不在)(?:了|的)|去世|过世|离世|逝世|病逝|往生|仙逝)|^(?:那天|就|才|刚|已经)*(?:出生|(?:剖|顺产?)?生)(?:的|了)(?!日)/;
/** 错开几天：「提前两天」「前一天」「晚三天」。说月的左右放宽一天。 */
export function shiftOf(s: string): { i: number; j: number; from: number; to: number; say: string; /** 说的是周末 */ end?: true } | null {
  const m = /(提前|提早|早|往前(?:挪|推|调|移|赶)?|前|(?:推迟|推后|延后|延期|顺延|往后(?:挪|推迟?|调|移|拖|顺?延))了?|晚|往后|延)个?(几|半|\d{1,2}|[一二两三四五六七八九十]{1,2})(天|个?(?:周末|(?:周|星期|礼拜)[末日天](?!气|数)|周|星期|礼拜)|个?月)(?!后|内|里)|头一天|后一[天日]|第二天|隔天|转天/.exec(s);
  if (!m) return null;
  const at = { i: m.index, j: m.index + m[0].length, say: m[0] };
  if (!m[1]) return { ...at, ...(/头/.test(m[0]) ? { from: -1, to: -1 } : { from: 1, to: 1 }) };
  if (m[1] === '前' && !/^[一1]$/.test(m[2])) return null; // 「春节前三天」是一段，spanParts.ts 算
  const sign = /前|早/.test(m[1]) ? -1 : 1, CN = '零一二三四五六七八九十', k = m[2] === '半' ? 0.5 : /\d/.test(m[2]) ? Number(m[2]) : CN.indexOf(m[2].replace('两', '二'));
  if (m[2] === '几') return m[3] === '天' ? { ...at, from: sign < 0 ? -5 : 2, to: sign < 0 ? -2 : 5 } : null;
  if (k <= 0) return null;
  if (m[3] === '天' && k % 1) return null;
  const mon = /月/.test(m[3]), end = /[末日天]/.test(m[3].slice(1)), d = Math.round(k * (mon ? 30 : m[3] === '天' ? 1 : 7)) * sign;
  return { ...at, from: d - +mon, to: d + +mon, ...(end ? { end: true as const } : {}) };
}
