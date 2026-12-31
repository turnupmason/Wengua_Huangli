/**
 * 今日页首句后面说大事的那半句（第十一轮 r01-9、r39-1）：和 leafSummary 同一份等级、同一份宜栏，只是短；为什么不宜，点「为什么」看整句。
 * 前面那句（今天能做什么、拿哪一格打头）不在这里：和提醒、小组件同取 services/talk.ts talkOn（D-0044）。
 * 给空：这天有平常人会办的宜，或那句里已经说到大事怎样、按他算也没有哪件能办。
 */
import { EVENT_LIST, nowClock, showLabel, type AlmanacLeafData, type EventId } from './almanacShared';
import { memoAhead } from './after';
import { bigLeft, commonYi, nice, onDay } from './digest';
import { homeSay, homeYi, type Home } from './homeSay';
import type { Talk } from './talk';
import { yearEnd } from './nearBest';
import { bigBad, bigOk, BIG_IDS, laoJi, LEAF_EVENT, smallOff, type SmallOpt } from './plain';

/** yi：页面上的宜栏（按我家合看过的）；say：前面那句。 */
export function bigLine(f: Pick<AlmanacLeafData, 'date' | 'ji'>, yi: string[], tiers: AlmanacLeafData['tiers'], say: string, o: Pick<SmallOpt, 'night'> & { home?: Home; h?: number; /** 今天宜理发、只有清早能用的：「只有 7–9 点能用」，过了不传 */ cut?: string; /** 标签那行写着「逢月忌」 */ told?: boolean } = {}): string {
  const { home } = o;
  // 家里有事的那天（忌日、定好的那件、前一天）只说那件事（C1）
  if (!tiers || home?.yue?.(f.date) || homeSay(home, f.date)) return '';
  const wang = laoJi(f.ji), common = commonYi(homeYi(home, f.date, yi.map(showLabel)));
  const bad = !!wang || f.ji.includes('诸事不宜') || (!yi.length && bigBad(f.ji));
  // 理发每天都有人问，宜的事打头的那天也带一句；手上另有定好的事的不念叨（N16-17、r02-Q、L01-EE）
  // 除夕到初三店都关着，不提（和推最近的一天同一条）；一件事都没问过的，「改天」只在周六说（N13g-4）；能理的那天前面那句没提，这里提一声：前几天才说过「这天可以」（N11g-12）
  const care = !home?.noHair && !say.includes('理发') && !yearEnd('titou', f.date), rare = !!home?.hairRare && new Date(`${f.date}T00:00:00Z`).getUTCDay() !== 6;
  const free = !home?.done?.('理发', f.date) && !home?.sad?.(f.date) && !home?.days.some((x) => x.date >= f.date && x.event !== 'titou');
  const no = smallOff(tiers, { night: o.night }).includes('理发'), ok1 = (o.h ?? 0) < 18 && /吉/.test(tiers.titou ?? '');
  const hair = ((s) => s && `${home?.hairFor?.(f.date) ?? ''}${s}`)(!care || !free ? '' : no ? (rare ? '' : '理发改天') : o.cut ? `理发${o.cut}` : ok1 ? '理发可以' : '');
  const left = bigLeft({ yi: common, bad, ok: (o.h ?? 0) >= 20 ? [] : nice(homeYi(home, f.date, bigOk(tiers))) }), ok = left ?? []; // 说到什么范围和通知同一处定（digest.ts）。只举首句认的那几样，安床、买房不举（L01-3）。 晚上 8 点起不算今天，和选日子一样（r27d-2） // 怀着孩子的不举安床、搬家，签过、搬过的不再劝（16-I），和提醒一样
  if (/大事|另挑|换一天|往后放/.test(say) || !left) return [/大事/.test(say) && !/冲/.test(say) && ok.length ? `不过${ok.slice(0, 2).join('、')}还能办` /* 那句叫他大事往后放，按他算又有能办的，一起说清（N11g-1） */ : '', hair].filter(Boolean).map((x) => `${x}。`).join('');
  const flat = BIG_IDS.some((id) => tiers[id] && !/凶/.test(tiers[id]!));
  const mark = wang || f.ji.find((x) => !LEAF_EVENT.has(x) && x !== '诸事不宜')?.replace(/日$|（.*?）$/g, '').replace('月破', '破日');
  // 先说能办的，再说别的大事另挑（r31j-2：推给他签合同的那天，首页只看见「大事另挑」）。前面那句长的，写短些：不多占一行，宜忌留在首屏；上面标签写过逢什么的，也不再说
  const long = say.length > 22, why = bad && mark && !o.told ? `（逢${mark}）` : '';
  if (ok.length) return `${[...ok.slice(0, 2), ...(hair === '理发可以' ? ['理发'] : [])].join('、')}可以，别的大事另挑${why}${hair && hair !== '理发可以' ? `；${hair}` : ''}。`;
  // 宜栏里还列着签约，只是他签过了、或今天晚了：不说成一件都不行
  const big = bigOk(tiers).length ? `大事多半另挑日子${why}` : bad && !flat ? `大事另挑日子${why}` : `大事${long ? '' : '最好'}另挑日子${why}`;
  // 考试、看病的日子多半是定的，照常去；洗澡是每天的事：都不在这一句里说改天（D-0042 第三条）；刚剪过的不用说（N14-7），做七的不提。那句里已说了大事的，理发看忌栏（A3）
  return `${big}${hair && `；${hair}`}。`;
}

/** 今日页首句整句：t 是当天那句话，后面接大事那半句。fest：节俗一句页面上已经另起一行了，这里不重说。day：「今天」「明天」「这天」；h：看的是今天，此刻几点。 */
export function leadLine(t: Pick<Talk, 'say' | 'mute'>, f: Pick<AlmanacLeafData, 'date' | 'ji'>, yi: string[], tiers: AlmanacLeafData['tiers'], day: string, o: Pick<SmallOpt, 'night'> & { home?: Home; fest?: string; h?: number; /** 好钟点已经过了的几件：不再说「还能办」「可以」（N34g-3） */ gone?: EventId[]; cut?: string; told?: boolean } = {}): string {
  // 过了钟点不再叫他带东西、别忘了去：homeSay.ts 当场换成晚上那句
  const said = onDay(o.fest && t.say.startsWith(o.fest) ? t.say.slice(o.fest.length) : t.say, day), say = day !== '明天' && f.date > nowClock().day ? memoAhead(said) : said;
  // 翻到家里人生日那天：顶上那行从今天倒数，不一定轮到他，这里说一声（盲审三 t19m-L2）
  const birth = (o.home?.born ?? []).filter((x) => x.date === f.date).map((x, i, a) => (i < a.length - 1 && a.every((v) => v.name.endsWith('的农历生日')) ? x.name.replace(/的农历生日$/, '') : x.name)).join('、') /* 同一天两个人过生日，都写上（盲审六 x13m-1） */, own = /^[你我]的/.test(birth) && !o.home?.sad?.(f.date) ? `吃饭聚会照常${/凶/.test(tiers?.yanke ?? '') ? '，摆酒席另挑一天' : ''}` : '' /* 自己生日，头一件想知道的是怎么过（盲审六 x01f-2） */;
  const born = [day === '这天' && birth && `${day}是${birth}`, own && (day === '这天' ? own : `生日${own}`)].filter(Boolean).join('，');
  const late = bigLine(f, yi.filter((l) => !o.gone?.some((e) => EVENT_LIST.some((x) => x.id === e && x.label === l))) /* 钟点过了的不算今天还宜，和通知一样 */, tiers && o.gone?.length ? { ...tiers, ...Object.fromEntries(o.gone.map((e) => [e, '平' as const])) } : tiers, say, o);
  // 只是钟点过了，日子还是那个日子：白天不说「大事另挑」的，晚上也不说（盲审四 v29m-3）
  const big = /^大事/.test(late) && !/大事/.test(bigLine(f, yi, tiers, say, { ...o, h: 0 })) ? late.replace(/^大事[^；。]*/, `${day}办大事的好钟点过了`) : late;
  return (born ? `${born}。` : '') + (t.mute ? say /* 除夕到初三只说过年的事，和通知一样（D-0044） */ : `${say}${big}`);
}
