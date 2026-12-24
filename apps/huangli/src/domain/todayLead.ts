/**
 * 今日页首句后面说大事的那半句（第十一轮 r01-9、r39-1）：和 leafSummary 同一份等级、同一份宜栏，只是短；为什么不宜，点「为什么」看整句。
 * 前面那句（今天能做什么、拿哪一格打头）不在这里：和提醒、小组件同取 services/talk.ts talkOn（D-0044）。
 * 给空：这天有平常人会办的宜，或那句里已经说到大事怎样。
 */
import { showLabel, type AlmanacLeafData } from './almanacShared';
import { commonYi, onDay } from './digest';
import { homeSay, homeYi, type Home } from './homeSay';
import type { Talk } from './talk';
import { yearEnd } from './nearBest';
import { bigBad, bigOk, BIG_IDS, laoJi, LEAF_EVENT, smallOff, type SmallOpt } from './plain';

/** yi：页面上的宜栏（按我家合看过的）；say：前面那句。 */
export function bigLine(f: Pick<AlmanacLeafData, 'date' | 'ji'>, yi: string[], tiers: AlmanacLeafData['tiers'], say: string, o: Pick<SmallOpt, 'night'> & { home?: Home; h?: number } = {}): string {
  const { home } = o;
  // 家里有事的那天（忌日、定好的那件、前一天）只说那件事（C1）
  if (!tiers || home?.yue?.(f.date) || homeSay(home, f.date)) return '';
  const wang = laoJi(f.ji), common = commonYi(homeYi(home, f.date, yi.map(showLabel)));
  const bad = !!wang || f.ji.includes('诸事不宜') || (!yi.length && bigBad(f.ji));
  // 理发每天都有人问，宜的事打头的那天也带一句；手上另有定好的事的不念叨（N16-17、r02-Q、L01-EE）
  // 除夕到初三店都关着，不提（和推最近的一天同一条）；一件事都没问过的只在周末说（N13g-4）；前几天说过「这天可以」的，到了那天提一声（N11g-12）
  const care = !home?.noHair && !say.includes('理发') && !yearEnd('titou', f.date) && (!home?.hairRare || new Date(`${f.date}T00:00:00Z`).getUTCDay() % 6 === 0 || !!home?.hairOn?.(f.date));
  const free = !home?.done?.('理发', f.date) && !home?.sad?.(f.date) && !home?.days.some((x) => x.date >= f.date && x.event !== 'titou');
  const off = care && free && smallOff(tiers, { night: o.night }).includes('理发'), on = care && free && !off && (o.h ?? 0) < 18 && !!home?.hairOn?.(f.date) && /吉/.test(tiers.titou ?? '');
  const hair = off ? '理发改天' : on ? '理发可以' : '';
  if (/大事|另挑|换一天|往后放/.test(say) || (!bad && common.length)) return hair && `${hair}。`;
  const ok = (o.h ?? 0) >= 20 ? [] : homeYi(home, f.date, bigOk(tiers)); // 晚上 8 点起不算今天，和选日子一样（r27d-2） // 怀着孩子的不举安床、搬家，和提醒一样
  const flat = BIG_IDS.some((id) => tiers[id] && !/凶/.test(tiers[id]!));
  const mark = wang || f.ji.find((x) => !LEAF_EVENT.has(x) && x !== '诸事不宜')?.replace(/日$|（.*?）$/g, '').replace('月破', '破日');
  const why = bad && mark ? `（逢${mark}）` : '';
  const big = ok.length ? `大事多半不宜${why}，不过${ok.slice(0, 2).join('、')}还能办` : bad && !flat ? `大事别专门挑${why}` : `大事最好另挑日子${why}`;
  // 考试、看病的日子多半是定的，照常去；洗澡是每天的事：都不在这一句里说改天（D-0042 第三条）；刚剪过的不用说（N14-7），做七的不提。那句里已说了大事的，理发看忌栏（A3）
  return `${big}${hair && `；${hair}`}。`;
}

/** 今日页首句整句：t 是当天那句话，后面接大事那半句。fest：节俗一句页面上已经另起一行了，这里不重说。day：「今天」「明天」「这天」；h：看的是今天，此刻几点。 */
export function leadLine(t: Pick<Talk, 'say'>, f: Pick<AlmanacLeafData, 'date' | 'ji'>, yi: string[], tiers: AlmanacLeafData['tiers'], day: string, o: Pick<SmallOpt, 'night'> & { home?: Home; fest?: string; h?: number } = {}): string {
  // 晚上八点以后不再叫他「别忘了去」（N16-8）「证件带好」（L01-U）
  const say = onDay(o.fest && t.say.startsWith(o.fest) ? t.say.slice(o.fest.length) : t.say, day).replace(/，别忘了去/, (x) => ((o.h ?? 0) < (/理发|染发|烫发|做头发/.test(t.say) ? 18 : 20) /* 理发多半下班前就剪了（r02-P、N16-8） */ ? x : t.say.includes('理发') ? '，剪了吗？' : /染发|烫发|做头发/.test(t.say) ? '，做了吗？' : '，办了吗？')).replace(/，(证件带好，沉住气|要带的再看一眼，慢慢来)/, (x) => ((o.h ?? 0) < (/考|面试/.test(t.say) ? 18 : 20) /* 上面已经在问「考过了」（r06-N6） */ ? x : '，辛苦了')).replace('？。', '？');
  return `${say}${bigLine(f, yi, tiers, say, o)}`;
}
