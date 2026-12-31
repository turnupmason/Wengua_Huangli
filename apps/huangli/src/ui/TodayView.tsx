/**
 * 今日黄历：打开就看到所选日期（默认今天）的公历、农历、干支、宜忌、冲煞，以及时间基准与依据入口（免费）。
 */
import { cutAfter } from '../domain/cutAfter';
import { cutDid, doneOnce, doneWord, memoEve } from '../domain/after';
import { EVE_LATE, eveLate } from '../domain/callHome';
import { bothClocks, farZone } from '../domain/placeClock';
import { bigLooks, calledAs, comingDates, dayHere, daysTo, following, graveless, lastEvent, lastMonth, markFollow, usePicked } from '../services/picked';
import { hoursFor } from '../services/hours';
import { eventState, fuDue, healing, heldDates, isOver, openDates, readAsk, TURN, useLine, useOpen } from '../services/homeLine';
import { readRemind } from '../services/remindStore';
import { openRounds } from '../services/rounds';
import { dayTip } from '../domain/dayTip';
import { mdOf, xiangSay, yearOf } from '../domain/familyDays';
import { cardBase } from '../domain/pickCard';
import { caiFang, dayGz } from '../domain/ganzhi';
import { onDay, type DigestDay } from '../domain/digest';
import { HUSH, isSecret } from '../domain/secret';
import { avoidRow, clockOf } from '../domain/drive';
import { roadSay, worstOr } from '../domain/eventSay';
import { driveDay, everyDrive, goAt, trips, useDrive } from '../services/drive';
import { AHEAD, errandOf } from '../domain/errand';
import { dueOn, folkLow, isJot, isMemo, LITTLE, nightHome, noJob, notMyZao, type Home } from '../domain/homeSay';
import { isEve, nearBest, nearSay, shortDay, yearEnd, type Near, type NearDay } from '../domain/nearBest';
import { CALENDAR_ONLY } from '../domain/flags';
import { digest, hitsZhi, homeNow, noLittle } from '../services/digest';
import { hasNativeBridge } from '../services/platform';
import { anyKept, wasWiped } from '../services/stays';
import { swipe, tear } from './swipe';
import { Nw, Zw, tidy, tidyUser, sqMarks, sqPiece, squeeze, tuck, withGo } from './tidy';
import { sayLite } from '../domain/say';
import { backIntoView, focusBox, scrollBehavior } from './motion';
import { land } from './stay';
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { workOffset, nianOff, nowClock, chosenZone, eventWhere, cityName, EVENT_LIST, showLabel, tierWord, zhuKey, MAX_DAY, MIN_DAY, TIME_BASIS, overseas, ruleOf, sameTimeNote, tzDiffSay, ymd, type AlmanacLeafData, type AlmanacZiliao, type EventId } from '../domain/almanacShared';
import { RANGE_TEXT as RANGE, errText, fetchBasis, fetchLeaf, fetchLeafZhu, peekZiliao, fetchOften, fetchZiliao, peekHoliday, peekTerms, prefetchDays, whereCn } from '../services/api';
import { bestHours, farAvoid, farHour, farRowSay, isDayHour, jieClock, jieTag, runLabel } from '../domain/hourSay';
import { FLAT, goAnyway, shareBase } from '../domain/calendarShare';
import { shareHref } from '../domain/shareLink';
import { currentLang } from '../domain/lang';
import { westOf, festOpen, festPic, hoursShort, jieAfterLabel, utcLabel } from '../domain/todayShare';
import { clockSet, EVE_ONLY, flatGo, goneToday, hourPlan } from '../domain/decisive';
import { explainChongSha, explainPengzu, explainWangxiang, gzYearOf, pengzuZhi } from '../domain/leafExplain';
import { bigBad, folkLead, isSang, laoJi, noTravel, starPlain, jiesuRest, taishenSay } from '../domain/plain';
import { mournYear, readFamily, useFamily } from '../services/family';
import { shenPlain } from '../domain/shenPlain';
import { AskBack, forMeRoom, KidLine, PregCheck, ShenLine, useAsk, useShen } from './TodayExtras';
import { AlmanacLeaf, Books, JieLines } from './AlmanacLeaf';
import { FoldEnd, folkYear, yinFolk, jielingOf, qingNear, SMALL_IDS, jieDayTail, useJiaojie, spouseChong, late, lazyRetry, retryAll, EventZoneNote, TzDiffNote, WEEK, useLeaf, useMyLeaf, useNetOnce, oftenItems, useOften, leafIds, useRemote, useRounds, useYiTier } from './common';
import { HourClock, HourList } from './HourViews';
import type { Aim } from './Compass';
import { canCompass, CompassGo } from './CompassGo';
import { ShareButtons } from './ShareButtons';
import { nextOf } from '../domain/shareDelivery';
import { afterFirstView, firstViewReady, fastEntryTransfer, ownStuff } from '../services/startup';
import { holidayDefault } from '../services/holidayRegion';
import { useNow } from '../services/now';
import { goDay, goodHours, holdBiz, hourGone, hourLead, jieAfterSpan, leftSay, nightHours, nightMore, pickWhy, runs, spanSay, todayHoursPick, zhisIn, type GoodHours } from '../domain/goodHours';
import type { ZiliaoHour } from '../domain/almanacShared';
import { taishenOnly } from '../domain/plain';
import { taishenTop as taishenTopOf } from '../domain/taishen';
import { askSide, bornKids, DRAFT_KEY, expecting, meBirth, manyueDay, setWho, unborn, useJia, zhuFor, type Jia } from '../services/jia';
import { KID_SPAN } from '../domain/rank';
import { FOR_WHO, forName, KID_EVENTS, factKey, keepSaid, kidStart, pickDefaults, saidOf } from '../services/pickArgs';
import type { Talk } from '../domain/talk';
import { nianOf } from '../domain/nian';
import { busyDays, certAhead, moveFrom, WHICH_DAY, workDays, workText } from '../services/ahead';

const cnDay = (date: string, noYear = false) => {
  const [y, m, d] = date.split('-').map(Number);
  return [`${noYear ? '' : `${y}年`}${m}月${d}日`, `周${WEEK[new Date(y, m - 1, d).getDay()]}` /* 复审 g1-10：全站一律「周几」 */] as const;
};
const ASK_DAY = 'huangli.askday.v1';
// 有自己东西才出来的几块：画完再取（shell.tsx late）
const today2 = () => import('./todayLate');
const aheadLate: typeof import('../services/ahead').aheadDay = (...a) => today2().then((m) => m.aheadDay(...a));
const EventPicker = lazyRetry(() => today2().then((m) => m.EventPicker), '全部事项');
const PickedDays = late(() => import('./PickedDays').then((m) => m.PickedDays));
const AskFest = late(() => import('./PickedDays').then((m) => m.AskFest));
const SetSwitch = late(() => import('./JiaCard').then((m) => m.SetSwitch));
/** 底下两块（老讲究、分享）：要往下翻才看得见，画完再取；先占着高，页脚不跳。 */
const LoreLate = late(() => import('./todayDown').then((m) => m.TodayLore), <section className="today-ziliao" aria-hidden="true" style={{ minHeight: 640 }} />);
const ShareLate = late(() => import('./todayDown').then((m) => m.TodayShare), <section className="today-ziliao" aria-hidden="true" style={{ minHeight: 150 }} />);
const Heard = late(() => import('./Say').then((m) => m.Heard));
const JiaCard = lazyRetry(() => import('./JiaCard').then((m) => m.JiaCard), '我家');
const ForMeChunk = lazyRetry(() => import('./ForMe').then((m) => m.ForMe), '今天对你');
const LeadChunk = lazyRetry(() => import('./LeadSay').then((m) => m.LeadSay), '明天怎么样');
const TaChunk = lazyRetry(() => import('./TaLine').then((m) => m.TaLine), '今天和 TA');
const TearChunk = lazyRetry(() => import('./Tear').then((m) => m.TearGo), '放到桌面');
const GoChunk = lazyRetry(() => import('./WeekGo').then((m) => m.WeekGo), '这一周怎么安排');
const NianChunk = lazyRetry(() => import('./WeekGo').then((m) => m.GuonianGo), '过年安排');
const WroteChunk = lazyRetry(() => import('./ShunCard').then((m) => m.WroteThat), '那天写的');
const ShunChunk = lazyRetry(() => import('./ShunCard').then((m) => m.ShunCard), '今天顺不顺');
const CallChunk = lazyRetry(() => import('./CallGo').then((m) => m.CallGo), '家里的日子');
const AsksChunk = lazyRetry(() => import('./CommonAsk').then((m) => m.default), '常问的');
const ForMeAheadChunk = lazyRetry(() => import('./ForMe').then((m) => m.ForMeAhead), '今天对你');

/** 今天、明天、昨天（第四轮 H-23）。 */
export const relDay = (date: string, today: string) => ({ [today]: '今天', [addDays(today, 1)]: '明天', [addDays(today, -1)]: '昨天' })[date] ?? '';
const cnDate = (date: string) => cnDay(date).join(' ');
/**
 * 快捷事项（第五轮 Q-15、H-07：年轻人常看的出行、理发、考试排前头；H-13：面试当天看「考试面试」，入职另一颗；H-25：加白事直达）。
 */
// fix16 A01：宝宝满月在常看一排写「满月」（第一颗就是它，后面跟等级），常看 4 件＋满月在 iPhone 17 宽排两行
// fix16 A25（x3）：常看的出行叫「出远门」（出行管的是出远门，随手看的人以为每天出门都凶）；A01：签约交易叫「签约」（D-0022 第 35 点原话），常看一排少折一行
const QUICK: [EventId, string][] = [['chuxing', '出远门'], ['titou', '理发'], ['kaoshi', '考试' /* 第十轮 p01-9：「考试面试」加等级放不下一格，等级掉到下一行 */], ['jiaqu', '结婚'], ['banjia', '搬家'], ['kaiye', '开业'], ['zhuangxiu', '装修'], ['shangren', '入职'], ['manyue', '满月'], ['anzang', '出殡安葬'], ['saomu', '上坟'], ['zaizhong', '种地'], ['qiyue', '签约'], ['qiuyi', '看病'], ['muyu', '洗头'], ['yanke', '约饭'], ['dinghun', '订婚']];
/** 常看的几件（D-0022 第 35 点，H-41）：默认出行、理发、签约，看过搬家的再加搬家，可换（最多 5 件），存本机。 */
const OFTEN_KEY = 'huangli.often';
const OFTEN_DEFAULT: EventId[] = ['chuxing', 'titou', 'qiyue'];
const OFTEN_MAX = 5;
/** 自动挂的「宝宝满月」在「编辑」里去掉了：记下是哪个孩子（生日），换了孩子再挂。 */
const NOKID_KEY = 'huangli.often.nokid';
const IDS = new Set(EVENT_LIST.map((e) => e.id));
function readOften(): EventId[] | null {
  try {
    const v = JSON.parse(localStorage.getItem(OFTEN_KEY) ?? 'null');
    if (Array.isArray(v)) return v.filter((x): x is EventId => IDS.has(x)).slice(0, OFTEN_MAX);
  } catch {
    /* 读不到用默认 */
  }
  return null;
}
/**
 * D-0037 Q12①（创始人 2026-12-19，v1、v6）：没改过常看的，按「我家」身份默认——学生（本人或家里的孩子 12～18 岁，或自己点过考试）放考试面试，
 * 勾了店铺（公司）的加开业。改过（存了）的照存的。
 */
export function oftenDefault(jia: Jia, today: string): EventId[] {
  const age = (b?: string) => (b && /^\d{4}-\d{2}-\d{2}$/.test(b) ? Number(today.slice(0, 4)) - Number(b.slice(0, 4)) - (today.slice(5) < b.slice(5) ? 1 : 0) : -1);
  const student = (jia.single && age(jia.birth) >= 12 && age(jia.birth) <= 18) || (jia.kids ?? []).some((k) => age(k.birth) >= 12 && age(k.birth) <= 18) || lastEvent() === 'kaoshi' || comingDates('').some((x) => x.event === 'kaoshi'); // 过了 18 岁的，自己点过考试才放（N11-新3）
  const all = comingDates(''), at = lastEvent();
  // 「签约」那格换成他自己的事（r14-8）：接着看的、定好的头一件；领了证、订了婚的接着是婚礼。白事、不想让人看见的不放；看过、定过签约的不换
  // 瞒着的那件（按记下的真名认）、只领证的，连带着也不摆出来写成「结婚」「入职」（r15h-2、r24h-4）
  const hid = (e: EventId) => e === 'shangren' || certAhead(e) || all.some((x) => x.event === e && isSecret(x.name, x.event));
  const own = [at, ...openDates(today).map((x) => x.event)].map((e) => (e === 'dinghun' ? 'jiaqu' as const : e)).find((e) => e && !hid(e) && !doneLong(e, today) /* 办完半个月的让给下一件（r14-8） */ && !['chuxing', 'titou', 'banjia', 'zhuangxiu', 'kaiye'].includes(e) && !isSang(labelOf(e)) && !isSecret(nameOf(e), e));
  const base: EventId[] = student ? ['chuxing', 'titou', 'kaoshi'] : [...OFTEN_DEFAULT.slice(0, 2), own && !all.some((x) => x.event === 'qiyue') ? own : 'qiyue'];
  // 搬家：看过、定过搬家或装修的才放（N07-7：一直没这事的，三十天都挂着「搬家 凶」）
  const move = /banjia|zhuangxiu/.test(at ?? '') || all.some((x) => x.event === 'banjia' || x.event === 'zhuangxiu');
  return [...base, ...(move ? ['banjia' as const] : []), ...((jia.places ?? []).some((p) => p.shop) ? ['kaiye' as const] : [])].filter((id) => !doneLong(id, today));
}
/** 办完满两周的退出「常看」（N02f-6：上牌办完三个星期，还占一格「办过了」）；理发到时候又要剪的留着。自己挑进来的不拿走，照常标等级。 */
const doneLong = (id: EventId, today: string) => { const x = eventState(id, today), ago = x.last ? daysTo(today, x.last) : 0; return !x.next && !x.nurse && id !== 'titou' && (doneOnce(x.name ?? '', false, id) ? ago >= 1 /* 一回就完的，办完就收，不再回来（r15h-2） */ : x.rest && ago >= 14); };
const labelOf = (id: EventId) => EVENT_LIST.find((e) => e.id === id)?.label ?? id;
/** 规则组 1.27.0 的 oftenMark：按 leaf.tiers（通用、不按我家）标宜平忌；今日首行用下面 useOften（按我家、为谁办，和选日子同一个判定），两者在一致性测试里互相对照。 */
/** 日常小事：诸事不宜、月忌、杨公忌只管大事（总评「小事、日常出门可以」），书上没单独列忌就不标忌（创始人 2026-12-09）。 */
const DAILY = new Set<EventId>(['titou', 'muyu', 'kaoshi', 'qiuyi', 'caiyi', 'xiezhen', 'jisi', 'saomu', 'qifu', 'chuaner', 'diaoyu', 'zaihua', 'duanru', 'zuolan', 'titai']);
/** 这件事这天在通用宜忌里是宜、忌还是平（书上没列）；诸事不宜、月忌、杨公忌的日子，日常小事以外没列的也算忌。同一判定的新名字（宝宝满月→宴客）看原来那一件。 */
export function oftenMark(id: EventId, f: Pick<AlmanacLeafData, 'yi' | 'ji' | 'tiers'>): '宜' | '忌' | '平' {
  // 1.27.0（D-0023 第 1 点）：和选日子同一个等级（服务器 leaf.tiers）：上吉、次吉标宜，凶、大凶标忌，平标平
  const t = f.tiers?.[id];
  if (t) return t === '上吉' || t === '次吉' ? '宜' : t === '平' ? '平' : '忌';
  const r = ruleOf(id);
  const l = labelOf(r);
  return f.yi.includes(l) ? '宜' : f.ji.includes(l) || (!DAILY.has(r) && (f.ji.includes('诸事不宜') || !!laoJi(f.ji))) ? '忌' : '平';
}
/** 上回替别人看的，格子下写明按谁算（37c-2）。 */
const forTip = (ids: EventId[], jia: Jia, today: string) => { const by = new Map<string, string[]>(); for (const id of ids) { const n = forName(id, jia, today); if (n) by.set(n, [...(by.get(n) ?? []), short(id)]); } return [...by].map(([n, xs]) => `${xs.join('、')}是按${n}算的`).join('，'); };
const nameOf = (id: EventId) => showLabel(labelOf(id));
/** 页面上的叫法：没有短名的用显示名（第十轮复测 p10-N3：「接着看求医就诊的日子」）。 */
const short = (id: EventId) => (id === 'kaoshi' && saidOf(id)) /* 查的是面试，就写面试（r22f-7） */ || (QUICK.find(([e]) => e === id)?.[1] ?? nameOf(id));
const GOOD = new Set(['上吉', '次吉']);
const KID_IDS = [...KID_EVENTS] as EventId[];
/** 「编辑」面板先摆出年轻人常加的几件（第六轮 H-25）；丧葬、农事不放在这里，下面分组里有（第十轮复测 p01-N4、p01-2）。 */
const OFTEN_ADD: EventId[] = ['shangren', 'qiyue', 'qiuyi', 'muyu', 'yanke', 'dinghun', 'kaoshi', 'chuxing', 'titou', 'banjia', 'jiaqu', 'kaiye', 'zhuangxiu', 'manyue'];
/**
 * 第十轮起放在日期卡里「好时辰」下面（p11-13、p39-4 等：一开就是四个红「大凶」，比日期还靠前），各机型、各字号同一位置，标题在格子上方。
 * 第一行（第六轮 D-0023 第 18 点，H-01、H-11、H-12、H-15）：常看的几件，标「选日子」里那件事这天的等级，灰底小字（不用大红「忌」）。
 * 第七轮 J7：这一排只放常看的（带等级）、宝宝满月（家里有满月前后的宝宝，也带等级）、「编辑」和「全部 ›」；其它快捷事项不再跟在后面
 * （手机上多出「结婚 开业 装修 入职」挤掉首屏宜栏第一行；刚去掉的又冒出来；标题「后面是等级」对不上）。要办别的事点「全部 ›」。
 */
/** 「7–11 点」过了一半的只写剩下的「9–11 点」，和选日子、过年安排同一段（盲审六 x40f-3）。 */
export const leftSpan = (s: string, h: number) => s.replace(/^\d+/, (a) => `${Math.max(+a, h - (h % 2 ? 0 : 1))}`);
function TopRow({ date, onPick, onMore, ids, setIds, member }: { member: boolean; date: string; onPick: (e: EventId, date?: string) => void; onMore: () => void; ids: EventId[]; setIds: (v: EventId[]) => void }) {
  const [edit, setEdit] = useState(false);
  // 加、去掉之后在底部「完成」旁说一声（翻在列表下面时顶上那排看不见；满 5 件也在这里说）
  const [msg, setMsg] = useState('');
  const heroRef = useRef<HTMLElement>(null);
  // 2026-12-14：面板有七百来像素高，往下翻着加事项时顶上的「完成」看不见；底下另放一颗跟着屏幕走的「完成」，收起后翻回这一排
  const done = () => { setEdit(false); setMsg(''); backIntoView(heroRef.current); };
  const [jia] = useJia();
  const today = nowClock().day;
  // fix16 A02、A03：宝宝满月和选日子满月酒同一个孩子（pickDefaults）、同一段日子——满月起 KID_SPAN 天内标等级；看的这天还没满月标「未满月」
  // （选日子写「还没满月…这天不办」，不标次吉、大凶）；过了这段不再自动挂；自动挂的也能在「编辑」里去掉；常看已满 5 件不再多挂一颗（A01）
  const kid = pickDefaults('manyue', jia, today).kid;
  const myDay = kid && !unborn(jia, kid, today) ? manyueDay(kid.birth) : '';
  // 百日宴、断奶、学坐也一样：没到日子的写从哪天起，不标等级（盲审 t13m：生下第 21 天写「百日宴 次吉」）；还没生的不写日子
  const since = new Map(KID_IDS.map((id) => [id, kidStart(id, jia, today)] as const));
  const early = (id: EventId) => { const s = since.get(id); return !!s && (s.est || (s.from >= today && date < s.from)); };
  const [noKid, setNoKid] = useState(() => { try { return localStorage.getItem(NOKID_KEY); } catch { return null; } });
  // 第九轮 D8（w5-B2、y4-B1）：满月那段过了，百日前后（第 100 天前两周到后 30 天）这一格换成「百日宴」；百日当天说一句
  const bDay = myDay ? addDays(kid!.birth, 99) : '';
  const kidId: EventId = myDay && date > addDays(myDay, KID_SPAN) ? 'bairi' : 'manyue';
  const kidEnd = kidId === 'bairi' ? addDays(bDay, KID_SPAN) : addDays(myDay, KID_SPAN);
  const kidChip = !!myDay && !doneLong(kidId, today) /* 满月酒办完了的不再挂「满月 凶」 */ && noKid !== kid!.birth && !ids.includes(kidId) && ids.length < OFTEN_MAX && date <= kidEnd && (kidId === 'manyue' || date >= addDays(bDay, -14));
  const shown = kidChip ? [kidId, ...ids] : ids;
  const { tierOn, failed, loading } = useOften(date, kidChip ? [...ids, kidId] : ids);
  // 第十轮 p28-1、p39-4、p24-9：这天不宜（或白天没有能用时辰）的，往后七天里头一个好日子（选日子同一个结论，和下面「最近的好日子」同一算法）
  const off = (id: EventId) => { const t = tierOn(id); return !!t && !early(id) && (/凶/.test(t.tier) || (!!t.none && id !== 'chuxing')); }; // 出远门没好钟点的，照方便的钟点走：标书上的等级，和选日子那张卡同一个说法（32i-2）
  // D-0042 第二节第 1、2 条（r16-7、r02-1）：定了的写定的那天，刚办完的不推；一件事到哪一步只问 eventState
  usePicked();
  const st = new Map(shown.map((id) => [id, eventState(id, today)] as const));
  // 定在对他家算凶的日子：格子不用绿，下面照实说一句，和「我的」同一处取（D-0042 第二节第 1 条）
  const nexts = shown.flatMap((id) => { const d = st.get(id)!.next; return d ? [`${id}|${d}`] : []; });
  const badDay = useRemote(nexts.length ? `badnext:${nexts}|${JSON.stringify(jia)}` : null, () => import('../services/pickedCheck').then((m) => m.badLines())).data;
  const badNext = nexts.filter((k) => badDay?.has(k)), redNext = useRemote(nexts.length ? `rednext:${nexts}|${JSON.stringify(jia)}` : null, () => import('../services/pickedCheck').then((m) => m.redKeys(nexts))).data ?? [];
  const sad = !!homeNow(today).qi?.(date), noCut = (id: EventId) => id === 'titou' && sad && !st.get(id)!.next; // 做七没完，哪儿都不推理发（N26-2）
  const settled = (id: EventId) => { const x = st.get(id)!; return x.next === date || x.nurse || noCut(id) || ((id === kidId && !!x.next && x.next > date) /* 满月酒、百日定了就这一回，翻到哪天都写定的那天（v18m-4） */ || (date === today && (!!x.next || (x.rest && !doneLong(id, today) && id !== 'chuxing' /* 去过一趟，今天好不好走照说（N18-L） */)))); };
  // 四件都不好：不摆一排红牌，每件给一个最近的好日子（七天内没有吉的，给最近的「平」，照实写平）
  // 第十轮复测 p15-N1、p23-N2：还没满月的那格不算；p28-N1、p21-N5：等级取到一天就按这一套排，不先画一排「大凶」再换掉
  // 清明、做七、忌日上坟祭拜，初一十五上香：日子是定的，写「照习俗办」，不标凶（盲审三 t11m-1：同页又写着扫墓祭祖、几点上坟）
  const dayLeaf = useLeaf(date).data, folk = (id: EventId) => /^(saomu|jisi|qifu|shezhai|libei|gaizang)$/.test(id) && off(id) && (!!qingNear(id, date) || (/^(saomu|jisi)$/.test(id) && homeNow(today).days.some((x) => x.sang && x.date === date)) || (dayLeaf?.date === date && !!jielingOf(id, null, dayLeaf)));
  const live = shown.filter((id) => !early(id) && !settled(id) && !folk(id));
  const allOff = live.length > 0 && live.every(off);
  const soon = useSoon(date < today ? today : date /* 翻看过去的日子，也从今天往后找 */, allOff ? live.filter((id) => !DATED[id]) : []);
  const goodDay = soon.at, eveIds = (soon.eve?.ids ?? []).filter((id) => (soon.at(id)?.d ?? '') > soon.eve!.d);
  // 次序固定（r02-4：天天按好坏重排，找不着「理发」）：宝宝的、定了的、上次点的、隔够了该再办的在前，其余照他排的
  const at = lastEvent();
  const rank = (id: EventId) => (kidChip && id === kidId ? 0 : st.get(id)!.next ? 1 : id === at && !st.get(id)!.rest ? 2 : st.get(id)!.due ? 3 : 4);
  // 定了哪天的考试、看病，上面倒数已说，不挂在「今天都不合适」底下（N01-7、L02-I）
  const row = shown.filter((id) => !(allOff && DATED[id] && (st.get(id)!.next || (id !== 'yanke' && st.get(id)!.last) /* 考过了、手术做完了，隔两个月不再写「考研 照常考」 */))).sort((a, b) => rank(a) - rank(b));
  // 第十一轮 r01-12：「今天都不合适」下面不夹一格「照常考」——日子定了的单独一行
  const dated = allOff && row.some((id) => !DATED[id] && !settled(id)) ? row.filter((id) => (DATED[id] && !settled(id)) || st.get(id)!.next === date) : [];
  const grid = row.filter((id) => !dated.includes(id));
  // 书上是平、次吉，只是白天没有时辰的：照选日子那页的结论说，不说「不合适」（L01-C）
  const noHour = allOff ? live.filter((id) => !DATED[id] && !/凶/.test(tierOn(id)!.tier)) : [];
  const onlyHour = noHour.length > 0 && live.every((id) => !!DATED[id] || noHour.includes(id));
  // 撕页写着「这天冲你，大事另挑」的，那几格写「冲你」，不标「上吉」；底下说一声（r24i-2、r24j-3）
  const clash = live.filter((id) => !LITTLE.has(id) && id !== 'kaoshi' && id !== 'qiuyi' && !allOff && !off(id) && !!tierOn(id) && dayGz(date)[1] === hitsZhi(id, today));
  const shownT = new Set(grid.map((id) => (clash.includes(id) || early(id) || settled(id) || folk(id) || id === 'kaoshi' ? '' : allOff && !DATED[id] ? goodDay(id)?.t : tierWord(tierOn(id)?.tier ?? '', id))));
  const dropKid = () => { setNoKid(kid!.birth); try { localStorage.setItem(NOKID_KEY, kid!.birth); } catch { /* 私密窗口：只在本页生效 */ } };
  const save = (v: EventId[]) => {
    setIds(v);
    try {
      localStorage.setItem(OFTEN_KEY, JSON.stringify(v));
    } catch {
      /* 私密窗口等：只在本页生效 */
    }
  };
  // 第六轮 H-46：满 5 件再加，说一声
  // 列表里已在常看的标出来，再点一下就是去掉
  const drop = (e: EventId) => { if (kidChip && e === kidId) dropKid(); else save(ids.filter((x) => x !== e)); setMsg(`已去掉：${short(e)}（${shown.length - 1}/${OFTEN_MAX}）`); };
  const add = (e: EventId) => {
    if (shown.includes(e)) return drop(e);
    if (ids.length >= OFTEN_MAX) return setMsg(`最多 ${OFTEN_MAX} 件，先点上面的「×」去掉一件再加`);
    save([...ids, e]);
    setMsg(`已加：${short(e)}（${ids.length + 1}/${OFTEN_MAX}）`);
  };
  const day = date === nowClock().day ? '今天' : '这天'; // 和顶上日期、时辰标题同一个「今天」（选了北京时间按北京）
  // 第六轮 H-27：考试、看病这天不好，紧跟一句「日子定了照常去」
  // 第二次回归 U-2：常看的几件、宝宝满月和「编辑」都不收，放不下就折到第二行（CSS 允许折行）；第七轮 J7 起后面不再跟其它快捷事项，不用再量行收按钮
  const now = nowClock(), past = (id: EventId, t: { tier: string; till?: number }) => date === now.day && GOOD.has(t.tier) && goneToday(id, t, now.h); // 今天的好钟点过了，照实写（N36-A）
  const noneIds = live.filter((id) => tierOn(id)?.none && id !== 'chuxing');
  const fixedBad = live.filter((id) => row.includes(id) && !dated.includes(id) && (id === 'kaoshi' || id === 'qiuyi') && /凶/.test(tierOn(id)?.tier ?? ''));
  // 第七轮 J14：夫妻家理发、看病、考试没选「为谁办」标的是通用等级；这天冲到夫妻一位的，说一句点进去选人
  const leafR = useLeaf(date);
  const leaf = leafR.data;
  const anyone = ids.filter((id) => FOR_WHO.has(id) && pickDefaults(id, jia, today).unpicked);
  const sc = anyone.length && leaf?.date === date ? spouseChong(jia, leaf, today) : '';
  // fix16 A26：这天的黄历本身没取到（断网），正文已说「网络断了」，这里不再说第二遍
  const leafFailed = !!leafR.error && leaf?.date !== date;
  const jiaojieOf = useJiaojie(!!leaf?.jieqi && !peekTerms(date));
  const jieTail = leaf?.date === date && leaf.jieqi ? jieDayTail(jiaojieOf(date), date) : ''; // 第八轮二 today#13：交节落在白天的补一句
  const noPair = (id: EventId) => !oftenItems(jia, today, [id]).length;
  const chip = (id: EventId) => {
    const t = early(id) ? undefined : tierOn(id);
    if (settled(id)) {
      const { next, name, rest, nurse, last } = st.get(id)!;
      const did = nurse ? '先养着' : noCut(id) ? '先不理' : id === 'titou' && last && daysTo(date, last) >= 14 ? (/[染烫]/.test(name ?? '') ? '快该打理了' : '快该剪了') /* 手机刚说该理发了，这里还写刚剪过（r01d-1） */ : doneWord(name ?? '', id);
      const n = name && name.length < 5 && !isSecret(name, id) ? name : id === 'kaoshi' && /面试/.test(name ?? '') ? '面试' : short(id);
      return <button key={id} type="button" className="is-often" onClick={() => onPick(id, next ?? date)} aria-description={next ? `${nameOf(id)}：定了${cnDay(next)[0].slice(5)}，点开看那天` : `${nameOf(id)}：${did}，点开看看`}>{n}<b className={rest || (noCut(id) && !next) || badNext.includes(`${id}|${next}`) || redNext.includes(`${id}|${next}`) ? '' : 'is-yi'}>{next === date ? (id === 'kaoshi' && day === '今天' && nowClock().h >= 18 ? (/面试/.test(name ?? '') ? '面过了' : '考过了') /* N07d-2 */ : `就是${day}`) : next ? <>定 {daysTo(next, date) > 300 && yearOf(next, date) /* 隔得远才带年份、另起一行：「2027年3月6日」一块塞不进格子 */}<span className="alm-nw">{shortDay(next, near)}</span></> : did}</b></button>;
    }
    if (folk(id)) return <button key={id} type="button" className="is-often" onClick={() => onPick(id, date)} aria-description={`${nameOf(id)}：${day}照习俗办，点开看看`}>{short(id)}<b>照习俗办</b></button>;
    // 日子定死的考试、看病不劝改天（第十轮复测 p01-N2）
    if (allOff && DATED[id]) return <button key={id} type="button" className="is-often" onClick={() => onPick(id, date)} aria-description={`${nameOf(id)}：${day}按这件事合看是${t!.tier}，日子定了的${DATED[id]}，点开看${day}`}>{short(id)}<b>{DATED[id]}</b></button>;
    if (clash.includes(id)) return <button key={id} type="button" className="is-often" onClick={() => onPick(id, date)} aria-description={`${nameOf(id)}：${day}冲你，另挑日子，点开看哪天合适`}>{short(id)}<b>冲你</b></button>;
    const gd = allOff && !early(id) ? goodDay(id) : undefined;
    if (allOff && !early(id)) return (
      <button key={id} type="button" className="is-often" onClick={() => onPick(id, gd?.d)} aria-description={`${nameOf(id)}：${day}按这件事合看是${tierWord(t!.tier, id)}${t!.none ? '，没有能用的时辰' : ''}，${gd ? `最近${GOOD.has(gd.t) ? '的好日子' : '可考虑的'}是${cnDay(gd.d)[0].slice(5)}（${gd.t}），点开看那天` : gd === null ? '半年内没有合适的，点开看看' : '正在找最近的好日子'}`}>
        {short(id)}<b className={gd && GOOD.has(gd.t) ? 'is-yi' : ''}>{gd ? <><span className="alm-nw">{Date.parse(gd.d) - Date.parse(date) > 180 * 864e5 && gd.d.slice(0, 4) !== date.slice(0, 4) ? `${gd.d.slice(0, 4)}年` : '' /* 翻回去看旧日子的，不写年会当成已经过去的那个 1 月 */}{shortDay(gd.d, near)}</span> <span className="alm-nw">{gd.t}</span></> : gd === null ? '半年内没有' : failed || soon.failed ? '看别天' : '…'}</b>
      </button>
    );
    return (
      <button key={id} type="button" className="is-often" onClick={() => onPick(id, date)} aria-description={`${nameOf(id)}${early(id) ? ((s) => (s.est ? '：宝宝还没出生' : `：还没${s.mark === '满月' ? '' : '到'}${s.mark}（${s.mark}是${cnDay(s.from)[0].slice(5)}）`))(since.get(id)!) : t ? `：${day}按这件事合看是${tierWord(t.tier, id)}${t.none ? (id === 'chuxing' ? '，照常走' : '，没有能用的时辰') : ''}` : ''}，${noPair(id) ? '填两人的生肖就按你们算，点开挑日子' : '点开看为什么、这个月哪天合适'}`}>
        {/* 第九轮 D1（ios17-1）：白天没有能用时辰的不单标「平」「次吉」（下面一句又说没时辰，读着打架），标「无时辰」 */}
        {short(id)}{early(id) ? <b>{since.get(id)!.est ? '看日子' : Date.parse(since.get(id)!.from) - Date.parse(date) > 90 * 864e5 ? `${since.get(id)!.mark}后` : `${shortDay(since.get(id)!.from, since.get(id)!.from.slice(0, 7) === date.slice(0, 7) ? near : '')}起` /* 那天才满月，不是说那天就合适（v18m-4） */}</b> /* 第十轮复测 p15-N1：写哪天满月，不写「未满月」 */ : !t ? <b>{noPair(id) || !loading ? '看日子' : '…'}</b> /* 没有等级的不空着：结婚没填两人属相算不了、断网取不到 */ : (t.none && id !== 'kaoshi' && id !== 'chuxing' && !/凶/.test(t.tier) ? <b data-tier="平">另挑</b> /* 第十轮 p28-5：「无时辰」像没加载出来 */ : <b data-tier={/凶/.test(t.tier) && (id === 'kaoshi' || (id === 'yanke' && off(id))) ? '平' /* 写着「照常约」就不标红（盲审三 t01f-3） */ : t.tier} className={GOOD.has(t.tier) && !past(id, t) ? 'is-yi' : ''}>{past(id, t) ? <><span className="alm-nw">{t.tier}</span> <span className="alm-nw">钟点过了</span></> : id === 'titou' && GOOD.has(t.tier) && t.only?.match(/\d+–\d+ 点/g)?.length === 1 ? <><span className="alm-nw">{t.tier}</span> <span className="alm-nw">{tidy(leftSpan(/\d+–\d+ 点/.exec(t.only)![0], date === now.day ? now.h : 0))}</span></> : tidy(id === 'kaoshi' ? '照常考' /* 考试的日子是定的，不写凶（N11-新3） */ : id === 'yanke' && off(id) ? '照常约' /* 平常见面吃饭不用挑，摆酒席才挑（L03-3：「约饭 大凶」和「和人 顺」打架） */ : tierWord(t.tier, id)) /* r02-5：理发、洗澡这类小事不写「凶」 */}</b>)}
      </button>
    );
  };
  // 一排里有一个写了月份的，都写：不让人猜「8日」是哪个月（App 实拍 43）
  const near = live.concat(shown.filter((id) => settled(id))).some((id) => { const d = settled(id) ? st.get(id)!.next : allOff && !DATED[id] ? goodDay(id)?.d : undefined; return !!d && d.slice(0, 7) !== date.slice(0, 7); }) ? '' : date;
  return (
    <section ref={heroRef} className={`today-hero${allOff ? ' is-off' : ''}`} onKeyDown={(e) => { if (edit && e.key === 'Escape') done(); }} aria-label={`${day}常看的几件与按事挑日子`}>
      {/* 第十轮 p31-8、p27-8、p08-15、p36-10：标题在格子上方，「编辑」「查别的事」在同一行右边 */}
      <div className="today-often-head">
        <p><b>{((t) => (/，(节后)?最近的一天$/.test(t) ? <>{tidy(t.slice(0, t.indexOf('，') + 1))}<span className="alm-nw">{t.slice(t.indexOf('，') + 1)}</span></> : tidy(t)))(allOff && today === date && dueOn(homeNow(date), date) ? '最近的一天' /* 定好的事就在今天，不说「都不合适」（C1） */ : onlyHour ? (jieTail || (leaf?.date === date && leaf.jieqi) ? '最近的一天' /* 上面刚说「照原来的时间就行」，这里不叫人改天（r14-7） */ : '白天没好时辰，改挑这几天') /* 「最近的一天」接不上前半句（N37-8、r14-7） */ : allOff && (grid.some(settled) || dated.some((id) => st.get(id)!.next === date)) ? '常看的几件' /* 定了、办完的也在里面，不说「还没定的」（N02f-6） */ /* 定了今天的那格在一排里，不说「都不合适」（N31-12） */ : allOff && grid.some(folk) ? `${day}常看` /* 头一格是「祭祀拜神 照习俗办」，不说「都不合适」（盲审七 y54f-11） */ : allOff && row.some((id) => DATED[id]) ? '最近的一天' /* 有「照常考、照常去」的，不说「都不合适」 */ : allOff ? `${day}都不合适，${eveIds.length > 0 && live.every((id) => DATED[id] || (goodDay(id)?.d ?? '') > soon.eve!.d) ? '节后' : ''}最近的一天` /* 下面写着除夕也合适的，不说后面那天「最近」（盲审六 x31m-4） */ /* 第十一轮 r21-13：写的是最近的一天，不一定是最好的一天 */ : `${day}常看`)}</b></p>
        <button type="button" className="today-often-edit" aria-label={edit ? '完成编辑' : '编辑常看事项'} aria-expanded={edit} onClick={() => (edit ? done() : setEdit(true))}>{edit ? '完成' : '编辑'}</button>
        {/* 第十轮 p01-8、p13-12：「全部 ›」点了是去选一件事，照实写；首屏就有入口 */}
        <button type="button" className="more" aria-label="查别的事，选一件看哪天合适" onClick={onMore}>查别的事<span className="go" aria-hidden="true"> ›</span></button>
      </div>
      <div className="today-quick" aria-busy={loading}>
        <div data-n={grid.length}>
          {/* 第六轮回归 H-26：家里有满月前后的宝宝，「宝宝满月」放在这一排最前（常看的前面），不用横滑；第七轮 J7：也带等级 */}
          {grid.map(chip)}
        </div>
        {dated.length > 0 && <div data-n={dated.length}>{dated.map(chip)}</div>}
      </div>
      {badNext.map((k) => { const [e, d] = k.split('|') as [EventId, string]; return <p key={k} className="today-often-tip">{tidyUser(`${((n) => (n.endsWith(short(e)) || /^退租/.test(n) ? n : short(e)))(calledAs(e, d)) /* 两套房的写出是哪套；退租不叫签约（盲审四 v06f-2） */}定在${cnDay(d)[0].slice(5)}，${badDay!.get(k)!.replace(/^[这那]天/, '')}。` /* 「这天」像在说正看的这天（盲审 s01） */)}<a className="dj-inline" href={`#/pick?e=${e}&m=${d.slice(0, 7)}&huan=${d}`}>{withGo('换一天')}</a></p>; })}
      {((t) => t && <p className="today-often-tip">{tidyUser(`${t}。`)}</p>)(forTip(row.filter((id) => FOR_WHO.has(id) || id === 'chuxing') /* 只说上面摆着的那几格（盲审四 v13m-8） */, jia, today))}
      {((d, ids) => d && ids.length > 0 && <p className="today-often-tip">{tidy(`${d === addDays(today, 1) ? '明天' : cnDay(d)[0].slice(5)}除夕，${[ids.includes('chuxing') && (eveLate(d) ? `出门也合适；${EVE_LATE}` : '赶着回家的，出门也合适'), ...(nianOff() ? [ids.includes('titou') && '理发也合适，店多半早关', ids.includes('qiyue') && '签约也合适，对方多半放假了，先问一声'] : [((xs) => xs.length > 0 && `${xs.join('、')}也合适`)([...(ids.includes('titou') ? ['理发'] : []), ...(ids.includes('qiyue') ? ['签约'] : [])])]) /* 格子里写着「17日 平」，除夕是上吉（32i-3、32j-6） */].filter(Boolean).join('；')}。`) /* 和选日子、过年安排同一天（r09-A1、r27c-3、32i-3） */}</p>)(soon.eve?.d, eveIds)}
      {noHour.length > 0 && !onlyHour && <p className="today-often-tip">{tidy(`${noHour.map(short).join('、')}${day}不算差，只是白天没有好时辰。`)}</p>}
      {/* 第十一轮 r06-10、r12-7：格子里的「平」「次吉」算好算坏，说一句 */}
      {(shownT.has('平') || shownT.has('次吉')) && <p className="today-often-tip">{tidy(`${[shownT.has('平') && '「平」是不好不坏，可以考虑', shownT.has('次吉') && '「次吉」是可以办，比上吉差一点'].filter(Boolean).join('；')}。`)}</p>}
      {clash.length > 0 && <p className="today-often-tip">{tidy(`${day}冲你，${clash.map(short).join('、')}另挑日子。`)}</p>}
      {/* 第十轮 p28-10：大凶是什么意思；格子里真写着才说（L03-10） */}
      {shownT.has('大凶') && <p className="today-often-tip">{tidy('「大凶」是说几部古书合起来看，不建议挑这天办，不是会出事。')}</p>}
      {/* 第七轮 C1：海外按当地钟点的等级和北京不同的，说一句并就近给「改按北京时间」 */}
      {/* 第九轮 D9（x17-B3）：几件说法相同的并成一句（原来同一句连说三遍，一行放不下） */}
      {(() => { const xs = live.filter((id) => id !== 'kaoshi') /* 定了、办完的和写「照常考」的格子不写等级，也不提两边钟点（32h-6） */.map((id) => [id, tierOn(id)] as const).filter(([, t]) => t?.tzDiff && t.tzDiff.bj !== t.tier); const by = new Map<string, string[]>(); for (const [id, t] of xs) { const k = tzDiffSay(t!.tier, t!.tzDiff); by.set(k, [...(by.get(k) ?? []), short(id)]); } return xs.length ? <TzDiffNote events={xs.map(([id]) => id)} text={[...by].map(([k, n]) => `${n.join('、')}：${k}`).join('；')} /> : null; })()}
      {((xs) => <EventZoneNote events={xs} names={xs.map(short).join('、')} />)(ids.filter((id) => eventWhere(id) === 'cn'))}
      {/* 第六轮回归 C-11：看病听医院安排，不说挑时辰 */}
      {/* 第七轮 J2：凶日不说「日子定了就照常去」 */}
      {/* fix15 T6（k22）：断网又没存过这天的等级，不让几件事光秃秃地摆着 */}
      {/* 第八轮 D1（k22、w10、x1、x3）：这天的黄历也没取到时，撕页已说网络断了，这里仍说一句短的，不让常看光秃秃 */}
      {failed && <p className="today-often-tip">{tidy(leafFailed ? `${day}的等级连上网再显示。` : ["网络断了，", day, "的等级连上网后显示。"])}</p>}
      {/* fix16 A01b：一行说完（原「…点进去选人（理发现在标的是通用等级）」折两行，挤掉首屏宜栏） */}
      {/* 交节当天这几件白天都没有能用的时辰（下一行说），就不再说点进去另算（w8 1/5 首屏多一行） */}
      {/* 第九轮 D2（k1-T1、k4-T4、z5-T4、z7-T4）：冲谁总评下面已说，这里只说怎么看，不再说第二遍「冲某某」；写明点哪件、选谁 */}
      {sc && anyone.some((id) => !noneIds.includes(id)) && ((w, xs) => <p className="today-often-tip">{tidy(`${xs.length > 1 ? '上面' : `「${short(xs[0])}」`}按一般人算；${w}去办的，点进去选${w}。`) /* 第十轮复测 z7-N5：「是通用等级」看不懂，收成一句 */}</p>)(/^冲(.+?)（/.exec(sc)?.[1] ?? '', anyone.filter((id) => !noneIds.includes(id)))}
      {/* fix16 A21（x1）：交节当天这件事白天没有能用的时辰，屏上也说（原来只在读屏的标签里），和总评同一句 */}
      {/* 第九轮 D1（ios17-1）：点名是哪几件，不说「这几件」 */}
      {/* 标「凶」的不再跟一句没时辰（等级已说不宜），只说标「无时辰」的那几件 */}
      {/* 第九轮 iOS 终版：理发、洗澡、看病、考试没时辰的总评已点名（连交节那半句），这里只补总评没说的几件，说「也」，两处列的事不再对不上 */}
      {!allOff && ((xs) => ((rest) => rest.length > 0 && <p className="today-often-tip">{tidy([rest.map(short).join('、'), day, `没有合适的时辰${xs.length > rest.length ? '' : jieTail.replace('这几件', rest.length > 1 ? '这几件' : '它')}：定了的照办，没定的另挑一天。` /* 「也」没来由；和「为什么」里「定了的照办」同一句（盲审七 y30m-13、y60f-1） */])}</p>)(xs.filter((id) => !SMALL_IDS.includes(id))))(noneIds.filter((id) => !/凶/.test(tierOn(id)?.tier ?? '')))}
      {fixedBad.some((id) => id === 'qiuyi' || member || !allOff) && <p className="today-often-tip">{tidy([[fixedBad.includes('kaoshi') && (member || !allOff) && `考试的日子是定的，照常去考${member && !tierOn('kaoshi')?.none ? '，点它挑时辰' : '' /* 第十轮复测 p01-N2：时辰会员才看得到，免费不这么说 */}` /* 第十轮：少两个字，「大」字号收成一行；D-0037 Q7 B：先说照常去，等级在上面的格子里；第九轮 iOS 终版：收成一行，首屏「忌」回到底栏上方 */, fixedBad.includes('qiuyi') && '看病听医院安排，不必择时'].filter(Boolean).join('；'), "。"])}</p>}
      {edit && (
        <div className="today-often-pick">
          {/* 第七轮 J1：不说「古书说宜」——月忌本身不管这几件，但别的书这天另说不宜的，等级照样标出来 */}
          {/* 第八轮 D10（w3、z5）：只留怎么用；月忌管不管小事，月忌那天的总评已说 */}
          <small>{tidy(["点「×」去掉，点「+」加进来，最多 ", OFTEN_MAX, " 件。"])}</small>
          <p>{tidy(row.map((id) => <button key={id} type="button" onClick={() => drop(id)} aria-label={`${short(id)}，去掉` /* 开头就是屏上的字，喊「出远门」对得上（盲审五 w20m-5） */}>{short(id)} ×</button>))}</p>
          <p>{tidy(OFTEN_ADD.filter((e) => !shown.includes(e)).map((e) => <button key={e} type="button" onClick={() => add(e)}>+ {short(e)}</button>))}</p>
          <EventPicker value={null} marked={shown} onPick={add} search />
          <div className="today-often-bar">
            <p role="status">{tidy(msg)}</p>
            <button type="button" className="today-often-done" onClick={done}>完成</button>
          </div>
        </div>
      )}
    </section>
  );
}
/** 下一个周末：看的是周六就到周日，其余到下一个周六（第五轮 H-09：看周末要连点几下）。 */
export const weekendOf = (date: string) => {
  const wd = new Date(`${date}T12:00:00`).getDay();
  return addDays(date, wd === 6 ? 1 : (6 - wd + 7) % 7 || 7);
};
/** 此刻是哪个时辰（23 点起算子时），给时辰盘标「现在」。 */
export const zhiAt = (hour: number) => '子丑寅卯辰巳午未申酉戌亥'[Math.floor((hour + 1) / 2) % 12];
export { nowClock } from '../domain/almanacShared';
const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n));
};

/**
 * 首屏好时辰一行（第四轮 H-04；第六轮 H-01、H-41：一行写完，和分享同一组时辰；H-23：没有大吉退到吉、次吉；
 * H-19：交节当天白天的时辰都在交节前，写明按上个月、不推荐，不让整行消失）。点了到十二时辰。
 */
export function pastRecommendations(pick: { zhi: string }[], hour: number) {
  // 第八轮 D2（x12）：这一天的子时是前一天 23–1 点，过了 1 点就算已过（23 点起的是下一天的子时）
  return pick.filter(({ zhi }) => '子丑寅卯辰巳午未申酉戌亥'.indexOf(zhi) * 2 + 1 <= hour);
}

/** 好时辰一句：括号段、逗号后的短句、「13–15点」这类钟点各自不拆（不出现「出｜远门」「（辰｜巳未时）」「13–｜15点」），其余照常折行。 */
// 钟点连同前后的字整段不拆（「好时辰：22:10 交小寒」「22:10 至 23:00 可用」）：否则在半角空格处折行，第一行只剩「好时辰：22:10」。
// 用不断行的 span，不把空格换成 NBSP（复制、读屏的文字不变）
const TIME_RUN = /((?:好时辰：)?\d{1,2}:\d{2}(?: 至 \d{1,2}:\d{2})?(?: [^\s，；。（]+)?[，；。]?)/;
// 「22:10 至 23:00 可用」整段不拆在超大字号、320 宽时正好占满一行，把后面的「›」挤到下一行（2026-12-14 自查）：可以在「至」后面换行
const keepParen = (t: string) => t.split(TIME_RUN).flatMap((seg, k) => (k % 2 ? seg.replace(/ 至 /g, ' 至\n').split('\n').flatMap((x, i) => [...(i ? [' '] : []), <span key={`t${k}-${i}`} className="alm-nw">{squeeze(x)}</span>]) : keepParen0(seg, k)));
const keepParen0 = (t: string, k: number) => t.split(/(\d+–\d+(?: ?点)?)/).flatMap((x) => cutAfter(x, '，；')).flatMap((x) => x.split(/(?=（)/)).filter(Boolean).map((p, i, a) => {
  const lead = (j: number) => a[j]?.[0] === '（' && j > 0 && !/[，；、：。\s]$/.test(a[j - 1]);
  const l = lead(i) && <span key="l" className="pq-l">（</span>, body = l ? p.slice(1) : p; // 括号折到行首时顶到左边线（同 tidy 的做法：前面补半格，括号收左半）
  const pad = lead(i + 1) && <span key="p" className="zw zh" />; // 补的半格跟在前一块里面：前一块不拆行又差不多占满一行时（320 宽超大字），半格单放会掉到下一行行首，括号就不顶边了
  // 长的一块（「平常办事挑辰时、巳时、未时」13 个字）原样放，会折成「未｜时」：时辰名连后面的顿号各自不拆
  const long = (s: string) => s.split(/([子丑寅卯辰巳午未申酉戌亥]{1,4}时[、，；]?)/).map((t, j) => (j % 2 ? <span key={j} className="alm-nw">{t}</span> : <Fragment key={j}>{squeeze(t)}</Fragment>));
  return <Fragment key={`${k}-${i}`}>{p.length <= 12 && p[0] === '：' ? <>：<span className="alm-nw">{squeeze(p.slice(1))}{pad}</span></> /* 冒号不能折到行首，整块不拆就伸出右边（320 宽超大字） */ : p.length <= 12 ? <span className="alm-nw">{l}{squeeze(body)}{pad}</span> : tuck([l, ...long(body), pad])}</Fragment>;
});
// 允许在时段之间换行，但不拆开「13–15」或「寅时」，也不改复制、朗读的文字。
function hourText(text: string) {
  // D-0037 追加：时辰在前「申酉时（15–19 点，下午到傍晚）」，时辰名、钟点、时段词各自不拆，括号里逗号、分号后可以折行
  const sm = sqMarks(text); let at = 0; // 标点按整句算位置：括号前面是哪个字、要不要收，分开一段段看不出来
  return text.split(/(\d{1,2}–\d{1,2}(?: ?点)?|\d{1,2}:\d{2}|[子丑寅卯辰巳午未申酉戌亥]{1,4}时|(?:半夜|凌晨|清早|早上|上午|中午|下午|傍晚|晚上|夜里)(?:到(?:半夜|凌晨|清早|早上|上午|中午|下午|傍晚|晚上|夜里))?)/)
    // 第九轮 D9（k19-B2、k22-B2、m5-B1、n1-B1）：括号里「；」后可以折行（「5–13 点（卯辰巳午时；午时冲你）」整块不折，特大字号伸出卡片 7–17px）
    .map((part, i) => { const p = at; at += part.length; return i % 2 ? cutAfter(part, '；').map((x, k) => <span key={`${i}-${k}`} className="alm-nw">{x}</span>) : <Fragment key={i}>{sqPiece(part, p, sm)}</Fragment>; });
}

/** 今日资料「喜神X，财神Y，贵神…」取出两个方位；和这天的煞方同一方的（第十轮 p27-2）只管出门头几步。 */
export function fangOf(z: AlmanacZiliao, sha = ''): { xi: string; cai: string; clash: string } | null {
  const m = /喜神(\S+?)，财神(\S+?)，/.exec(z.sections.find((s) => s.id === 'fangwei')?.now ?? '');
  if (!m) return null;
  const s = `正${sha.replace(/方$/, '')}`;
  return { xi: m[1], cai: m[2], clash: m[1] === s || m[2] === s ? s : '' };
}
/** 罗盘上标哪几方：财神，和出门头几步朝的那边（喜神；喜神方不宜就是财神）。首屏那行、老讲究里的方位用同一份。 */
const fangAims = (z: AlmanacZiliao): Aim[] | undefined => {
  const fw = fangOf(z), step = z.sections.find((s) => s.id === 'fangwei')?.step;
  return fw ? [{ mark: '财', name: '财神', at: fw.cai, done: '面朝这边坐' }, ...(step && step.to !== fw.cai ? [{ mark: '喜', name: step.by, at: step.to, done: '先朝这边走几步' }] : [])] : undefined;
};
/** 「今天的老讲究」里的一行（方位、胎神）：打开，停在那里。 */
const toFang = () => toLore('lore-fang');
const toLore = (id: string) => {
  const row = document.getElementById(id) as HTMLDetailsElement | null;
  if (!row) return;
  row.open = true;
  row.scrollIntoView?.({ behavior: scrollBehavior(), block: 'start' });
  row.querySelector('summary')?.focus({ preventScroll: true });
};
/** 滑到「今天哪个时辰好」，焦点一起过去，读屏接着往下念（盲审五 w20m-2）。 */
const toHoursTop = () => { const h = document.getElementById('today-hours-h'); h?.focus({ preventScroll: true }); h?.scrollIntoView?.({ behavior: scrollBehavior() }); };
/** 「其余几件事」下面一行（第十轮 p04-2）：手机上点了开罗盘，电脑上到方位那行（D-0047 第 150 条）。 */
function FangLine({ z }: { z: AlmanacZiliao }) {
  const fw = fangOf(z), xi = z.sections.find((s) => s.id === 'fangwei')?.step?.by === '喜神'; // 那天书上说不宜往喜神方的，外面不标，免得和里面打架（盲审 s01、s24）
  return fw && <CompassGo title="罗盘" aims={fangAims(z)} from={toFang} className="leaf-fang"><span><span className="alm-nw">财神{fw.cai}<FangMark to={fw.cai} />{xi && '，'}</span>{xi && <><Zw /><span className="alm-nw">喜神{fw.xi}<FangMark to={fw.xi} /></span></>}</span>{canCompass() && <small>罗盘</small> /* 头一天看不出点了是罗盘（p04i-2） */}<span className="go" aria-hidden="true">›</span></CompassGo>;
}
/** 小方向图：上北下南，箭头指过去（第十轮复测 p04-3、p04-N2：「正东」在哪边想半天）。 */
function FangMark({ to }: { to: string }) {
  const i = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'].indexOf(to.replace(/^正|方$/g, ''));
  return i < 0 ? null : <svg className="fang-mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path className="is-n" d="M12 2v4" /><path className="is-to" d="M12 4.5l4 7h-2.6v7h-2.8v-7H8z" transform={`rotate(${i * 45} 12 12)`} /></svg>;
}
/** 会员：这天宜搬家（开业、结婚）的，按那件事推荐的钟点（和选日子点开那件事同一处算）。第十轮复测 v5-N6：「我家好时辰：辰时大吉」，搬家页不推荐辰时。 */
function useBigHours(date: string, member: boolean, yiTier: ReturnType<typeof useYiTier>, h?: number): { name: string; id: EventId; zhis?: string[]; gone?: boolean; /** 免费的，这里不给钟点：点去那件事看 */ free?: true } | null {
  const [jia] = useJia();
  const id = (['banjia', 'kaiye'] as EventId[]).find((e) => /吉/.test(yiTier(labelOf(e))?.tier ?? ''));
  const a = id ? pickDefaults(id, jia, nowClock().day, date) : null;
  const key = id && member ? `bighours:${date}:${id}:${zhuKey(a!.zhu)}` : null;
  const r = useRemote(key, () => fetchBasis(date, id!, a!.couple, a!.zhu));
  if (!id) return null;
  const hs = r.dataKey === key ? r.data?.hours : undefined;
  if (!hs) return { name: short(id), id, ...(member ? {} : { free: true as const }) };
  const { ban, win } = hourPlan(id, r.data!.judged?.cautions, hs);
  const b = bestHours(hs, ban, win);
  const all = [...b.hours].map((x) => x.zhi).sort((x, y) => ZHI.indexOf(x) - ZHI.indexOf(y));
  if (all.length && all.every((zhi) => EVE_ONLY(win, { zhi }))) return { name: short(id), id }; // 白天没有、只剩傍晚夜里的不叫人挑（N24-2），同 hourUse
  const zhis = all.filter((z) => !hourGone(z, h)); // 晚上看今天，不再叫人挑中午的
  return { name: short(id), id, zhis, gone: !zhis.length && !!all.length };
}
/** 首屏那一行后面半句。 */
const bigSay = (big: ReturnType<typeof useBigHours>) => (!big ? '' : big.zhis?.length ? `；${big.name}挑${big.zhis.join('')}时` : big.gone ? `；${big.name}的好时辰已过` : big.zhis ? `；${big.name}没有合适的时辰` : `；${big.name}的钟点另看`);
/** 今天定好要办的那件事，它自己的钟点（r02-L：理发挑 13–15 点，这一行却叫人另挑）；过了、没有的不给。 */
function useOwnHour(date: string, clock: ReturnType<typeof nowClock>): string | null {
  usePicked();
  const [jia] = useJia();
  const xs = openDates(date).filter((v) => (v.date === date || dayHere(v, clock.day) === date) /* 单按国内时间定的，纽约前一晚就是那天 */ && (v.event || v.sheet));
  const r = useRemote(xs.length ? `ownhour:${xs.some((x) => x.date === clock.day) ? clock.h : ''}:${xs.map((x) => `${x.key}${x.hour ?? ''}${eventWhere(x.event!) ?? ''}|${factKey(x.event, jia)}`).join()}` : null, async () => {
    const { hourAll, hourLeft, sheetHour } = await import('../services/homePlan');
    const out: string[] = []; // 几张单子同一天的都写，不只说头一家（第七轮 y07m-M2）
    for (const x of xs) { if (out.length && !x.key.startsWith('pro:')) continue; const there = dayHere(x, clock.day) !== x.date ? ((n) => (n === clock.day ? (farZone(x.event, x.date) ? '国内今天' : '当地今天' /* 整页按北京、出门照手机所在地的 */) : ''))(dayHere(x, clock.day)) : ''; if (x.hour) { out.push(`${there}${isSecret(x.name, x.event) ? HUSH : x.name}定在${x.hour.trim()}`); continue; } /* 日课单上自己定的（盲审三 t07m-8） */ if (!x.event) { out.push(`${there}${await sheetHour(x)}`); continue; } /* 单子上时辰另定的（盲审五 w29m-1） */ const say = (await hourAll(x)) || (x.date === clock.day ? await hourLeft(x) : ''); if (say && (!say.startsWith('今天的好时辰已经过了') || say.includes('还能用的是') /* 傍晚还剩一段能用，直说（盲审三 t06f-4） */) /* 日子定在今天，多半办完了，不叫人晚上再去 */) out.push(`${there}${isSecret(x.name, x.event) ? HUSH : x.name}${say}`); }
    return out.map((s, i) => (i ? s.replace(/^时辰还没定，(?=.)/, '') : s)).join('；');
  });
  if (r.loading && r.data === undefined) return null; // 还没问到：先空着，不说「方便的时间办就行」又改口（盲审六 x06f-3）
  const got = r.data ?? '';
  const ends = [...got.replace(/，避开[^；]*/, '').matchAll(/–(\d+)(?= ?点|、)/g)].map((m) => Number(m[1]));
  return got.endsWith('时辰还没定') || got.includes('，这边') || (!ends.length && got.includes('定在')) /* 单子上手填的 9:30 */ /* 两边的钟点都写着，过没过 hourSay 已经看了 */ || (ends.length && (date !== clock.day || Math.max(...ends) > clock.h)) ? got : '';
}
/**
 * 首屏那一行：平常办事挑几点。挑哪几个全在 goodHours.ts，这里只写成一句；没有推荐的就是不用挑（D-0042 第二节第 4 条）。
 * 过年四天、坐月子不叫人挑钟点，和提醒、小组件一样（talk.ts）。
 */
function TopHours({ z, date, clock, go, big, pre = '', cut = '' }: { /** 首句写了理发挑几点：这一行的钟点是别的事的，说清楚（r12j-1、r17j-2：两句两个钟点，不知道信哪个）；null 首句还没好 */ cut?: string | null; /** 晚上先给明天的：句首写「明天」 */ pre?: string; big: ReturnType<typeof useBigHours>; z: AlmanacZiliao; date: string; clock: ReturnType<typeof nowClock>; go: (d: string) => void }) {
  const [jia] = useJia();
  const leaf = useLeaf(date).data;
  const word = usePickWord(date, clock.day);
  const day = relDay(date, clock.day) || '这天';
  const own = useOwnHour(date, clock);
  const home = homeNow(date);
  const quiet = home.yue?.(date) || (leaf?.date === date && !!nianOf({ n: leaf.festival, l: leaf.lunarLabel }));
  const due = ((x) => (isJot(x) ? undefined : x))(dueOn(home, date)); // 随手记的，好钟点照说
  const g = goodHours(z.hours, new Set(hoursFor(z.hours, jia).off.map((o) => o.zhi)), date === clock.day ? clock.h : undefined), { good, level, past, jh, jie } = g;
  const hours = quiet || due ? '' : jh ? `${jh.zhi}时（${jieAfterSpan(jh)}，交节以后）` : good.length ? hoursShort(good, level) : '';
  // 忌日、做七：几点上香，和提醒、「我的」、选日子同一个钟点（N26f-1）
  const memo = !own && due && isMemo(due) ? `sang:${date}` : null;
  const xr = useRemote(memo, () => import('../services/homePlan').then((m) => m.sangHours([date])).then((h) => h[date] ?? '')), xiang = xr.data;
  // 除夕：和过年安排、时辰盘同一句（r27e-4）
  const mourn = mournYear(date); // 家里头一年：只说拜祖先几点，不说贴春联（D-0047 第 92 条）
  const eveKey = quiet && !home.yue?.(date) && leaf?.date === date && leaf.festival === '除夕' && good.length ? `eve:${date}|${g.h}${mourn ? '|m' : ''}` : null;
  const eveAt = useRemote(eveKey, () => import('../domain/season').then((m) => m.seasonHour(((s) => (mourn ? m.inMourning(s) : s))(m.seasons(date).find((s) => s.name === '除夕')!), g.h))).data;
  // 傍晚五点以后还没到交节那一刻：只说今晚几点交节（10-L、r14-7、19-I）；白天那句是创始人定的，不动
  const at = jie?.at.split(':').map(Number) ?? [];
  const jieNext = !!jie?.at.startsWith('次日') && date === clock.day && clock.h >= 17; // 北京以东：当地过了零点才交（N33-1）
  const jieEve = !!jie && date === clock.day && clock.h >= 17 && clock.h * 60 + new Date().getMinutes() < at[0] * 60 + at[1];
  const still = date === clock.day && past.length > 0;
  const cz = zhisIn(cut ?? ''), not = cz.length > 0 && !good.some((h) => cz.includes(h.zhi)); // 理发的钟点不在这几个里
  // 当天有定好的那件：说它的钟点，没有钟点的照约好的来，不推别的时辰（C1、N20-8）；忌日、做七不挑钟点
  const said = own || (due ? (isMemo(due) ? `${graveless(date)(xiangSay(xiang ?? ''))}${((h) => (h ? `（冲${h.who}，不介意就去）` : ''))(xiang && hoursFor(z.hours, jia).off.find((o) => zhisIn(xiang).includes(o.zhi)))}` /* 下面盘上那格写着「冲丈夫」，两处对上（盲审七 y38f-2） */ : due.event === 'chuxing' && !goAt(due.on ?? date) ? `${day}几点出门？记一下` : due.event === 'chuxing' ? `${day}照定好的 ${clockOf(goAt(due.on ?? date)!)}走` /* 前面说了哪几点能用，这里不说「方便的时间」（盲审四 v19m-8） */ : due.guest && ((gs) => gs.some((x) => !x.hour) && gs.some((x) => x.hour))(home.days.filter((x) => x.guest && x.date === date)) ? `${day}的时辰，单子上还没选齐` : due.guest && !due.hour ? `${day}的时辰，单子上还没选` /* 盲审六 x53m-12 */ : (!due.event && (!due.sheet || !!due.hour)) || clockSet(due.event ?? due.sheet!, due.name) ? `${day}照定好的时间来` : `${day}方便的时间办就行` /* 只定了日子、没定过钟点（盲审三 t06f-4） */) : hours ? `${not ? (word === '平常办事挑' ? '别的事挑' : '别的事要办就挑') : word}${hours}${still ? nightMore(g, z.hours, new Set(hoursFor(z.hours, jia).off.map((o) => o.zhi))) : ''}`
    : quiet ? (eveAt || `${day}照常过，要办事的点开看几点`) : not ? `理发挑 ${spanSay(cz)}，平常事不用挑` : jieNext ? `明天凌晨 ${jie!.at.slice(3)} 才到${jie!.name}，今天不用挑钟点` : jieEve ? `今晚 ${jie.at} 才到${jie.name}，今天不用挑钟点` /* 「交小寒」年轻人看不懂（10-L、r14-7）：说成「才到小寒」，后半句直说不用挑 */ : still ? leftSay(g) : date === clock.day && clock.h >= 17 && z.hours.some(jieClock) ? '今天的好钟点过了，平常事照常' /* 晚上不再讲早上交节的事（r12-N6） */ : jieHoursSay(z.hours, day)) + (own || quiet || due ? '' : bigSay(big));
  // 半夜还醒着的（上夜班）：好钟点全是白天的，也说眼前到清早这几个钟头，23 点起看的是明天那张盘（N10-3）；和 23 点响的那条同一份。先说明天的、再说夜里的（D-0042 第二节第 4 条），眼前这个时辰就好的才放前面；白天的只写钟点：一行写得下，不把宜忌挤出首屏
  const awake = (date === clock.day ? clock.h < 5 : !!pre && clock.h === 23) && !own && !quiet && !due && !jie ? nightHours(z.hours, new Set(hoursFor(z.hours, jia).off.map((o) => o.zhi)), clock.h, true) : '', light = `${date === clock.day ? '天亮后' : '明天'}${good.length ? `挑 ${spanSay(good.map((x) => x.zhi))}` : '不用挑钟点'}`, line = awake ? (clock.h === 23 && !awake.startsWith('这会儿') ? `${light}；${awake}` : `${awake}；${light}`) : said.startsWith(pre) || own?.startsWith('国内') /* 国内已经是那天了，不再说「明天」（盲审三 t18m-1） */ ? said : `${pre}${said}`;
  // 要拜财神的，方位放在头一屏（p04-2）
  // 夜里这张卡说的是明天：两天的都写出来，点进去是今天的（p04h-1：照着明天的方位坐了今晚的牌）
  const cai = !readRemind().gods?.includes('财神') ? '' : !pre ? `财神在${caiFang(date)}` : ((a, b) => (a === b ? `财神今晚、明天都在${a}` : `今晚财神${a}，明天${b}`))(caiFang(clock.day), caiFang(date));
  // 今天的好钟点过了：这一行就去看明天，不另放一颗钮（L01h-P4、r10h-13：旁边那颗高一截、还往里缩）
  const next = date === clock.day && date < MAX_DAY && !own && !due && !quiet && /好钟点过了/.test(said);
  const askGo = !!due && due.event === 'chuxing' && !own && !goAt(date); // 出门、返程没填几点走的：问一声（r08h-5）
  const went = due?.event === 'chuxing' && date === clock.day ? goAt(due.on ?? date) : undefined, over = !!due && !isMemo(due) && !own && (isOver(due) || (!!went && nowClock(undefined, 'chuxing').h > Number(went.slice(0, 2)))) /* 已经走了 */; // 首句已经说「辛苦了」，不再叫他照时间来（r06h-5、p04h-5）
  if (over && !cai) return null;
  if (word === null || cut === null || own === null || (memo && xiang == null && !xr.error) /* 上香几点还没算到，不先说「照家里平常的时间」（盲审五 w54m-11） */) return <p className="leaf-hours-space" aria-hidden="true" />; // 四格还没到：先空着，不说完又改口（14h-4）
  return <p className="leaf-hours">{!over && <button type="button" className={next ? 'is-next' : undefined} onClick={() => (askGo ? (location.hash = `#/pick?e=chuxing&m=${date.slice(0, 7)}&d=${date}`) : pre ? go(date) : next ? go(addDays(date, 1)) : toHoursTop())}>{((s) => { const t = due?.event === 'chuxing' ? /你 (\d+ 点半?)走，(.+)$/.exec(s) : null; return t ? <>{keepParen(`${day} ${t[1]}出门。`)}<br />{keepParen(t[2])}</> : keepParen(s); })(noJob(home, ((zone) => (!zone || !/\d/.test(line) || /时间 \d/.test(line) /* 定好的那件自己写着是哪里的 */ ? line : /（(?=\d)/.test(line) ? line.replace(/（(?=\d)/, `（${zone} `) : `${line}（${zone}）`))(due?.event === 'chuxing' && chosenZone() ? '当地时间' /* 出门的钟点照你所在地（盲审五 w18m-4） */ : chosenZone() ? `${cityName(chosenZone()!)}时间` : overseas() ? '当地时间' : '') /* 2026-12-21：时区放进时刻括号里（「未戌时（当地时间 13–15、19–21 点，大吉）」），不再两个括号并排 */))}<span className="go">{next && '看明天'}<span aria-hidden="true"> ›</span></span></button>}
    {cai && <CompassGo title="罗盘" aims={!pre ? fangAims(z) : caiFang(clock.day) === caiFang(date) ? [{ mark: '财', name: '财神', at: caiFang(date), done: '面朝这边坐' }] /* 夜里只说财神：两天的喜神常不在一边 */ : [{ mark: '今', name: '今晚财神', at: caiFang(clock.day), done: '面朝这边坐' }, { mark: '明', name: '明天财神', at: caiFang(date), done: '明天面朝这边坐' }]} from={toFang}>{tidy(cai)}<span className="go" aria-hidden="true"> ›</span></CompassGo>}
  </p>;
}
/** 记过以后这一行也留着，写最近的是哪一个：从这里进去记的，回来还找得到（盲审五 w02m-5）。 */
function HomeRow({ today }: { today: string }) {
  const xs = useFamily(), key = xs.length ? `homerow:${today}:${JSON.stringify(xs)}` : null;
  const x = useRemote(key, () => Promise.all([import('../services/homePlan'), import('../services/homeLine')]).then(([m, l]) => { const hs = m.homeDays(readFamily(), today).filter((h) => !h.god), same = hs.filter((h) => h.date === hs[0].date); return hs[0] ? { date: hs[0].date, title: same.length === 2 ? l.twoNames(same.map((h) => h.title)) : hs[0].title } : null; })).data;
  return <a href={!key ? '#/wode?home=1' : x ? `#/wode?d=${x.date}` : '#/wode'}><b>家里的日子</b>{withGo(!key ? '生日、忌日，到时说一声' : x ? `${x.title}${relDay(x.date, today) ? `就是${relDay(x.date, today)}` : `还有 ${daysTo(x.date, today)} 天`}` : '看记下的')}</a>;
}
/** 今天起七天内的，四格和下面几行用同一份 8 天的料（ForMe.tsx 同一条）。 */
const inWeek = (date: string, today: string) => { const n = daysTo(date, today); return n >= 0 && n <= 7; };
/** 钟点前面那半句（goodHours.ts hourLead）；四格那一份还没到的给 null。 */
function usePickWord(date: string, today: string) {
  const [jia] = useJia(), leaf = useLeaf(date).data, trip = useTrip(date) !== undefined, road = everyDrive(useDrive());
  const me = meBirth(jia), week = inWeek(date, today), from = week ? today : date, n = week ? 8 : 1, key = me && me <= from ? `forme:${me}:${from}:${n}:${JSON.stringify(jia)}` : null;
  const got = useRemote(key, () => import('../services/forMe').then((m) => m.forMeDays(me!, from, n, jia)).then((days) => ({ key, days })));
  if (trip || road) return '平常办事挑'; // 紧挨着「避开 11–13 点」，写「要办事就挑」像是说开车（N12g-3、r03h-2）
  if (key && got.data?.key !== key && !got.error) return null;
  return hourLead(holdBiz(key ? got.data?.days.find((x) => x.date === date)?.items.find((x) => x.kind === 'shi')?.word : undefined, leaf?.date === date && bigBad(leaf.ji)));
}
/**
 * 白天没有推荐的时辰那一句。平常日子（好的几个都要避开跑长途）：照常过（D-0042 第二节第 4 条）。
 * 交节当天是创始人定的原句（D-0035 F20「首屏照 A」），不改；后面补一句该怎么办（N12-5）。走查里有人看不懂括号那半句（r14-7、r01e-5、N34h-P2），要改先问创始人。
 */
export function jieHoursSay(hours: ZiliaoHour[], day = '今天'): string {
  const m = hours.map(jieClock).find(Boolean);
  if (!m) return `${day}照常过，上班、出门不用挑时辰`;
  return `${day}白天没有推荐的时辰（${m.at.startsWith('次日') || Number(m.at.split(':')[0]) >= 17 ? `${m.at} 才交${m.name}` : `${m.at} 交${m.name}，之前的按上个月算`}），照原来的时间就行`;
}
export { hoursFor } from '../services/hours';
/**
 * 这天宜不宜出远门（今日页「出远门」一行、首屏好时辰、分享同一个判断）：
 * 第五轮 H-28：诸事不宜（月破、月忌、杨公忌）的日子也说不宜出远门；第六轮回归 A-04：和常看的「出行」同一个来源（选日子的结论），合看是凶的也说不宜；
 * fix15 T4：有常看「出行」的等级就只跟它走，等级还没取到（断网、慢网）才按书上的忌退一步说。
 */
/** 这天要出远门的（常跑车的出车日、定了出远门的）几点走，没填是空的；不出远门给 undefined。 */
const useTrip = (date: string): string | undefined => {
  usePicked();
  const x = useDrive();
  return driveDay(date, x) || trips().some((t) => t.date === date) ? goAt(date, x) ?? '' : undefined;
};
function useNoFar(date: string) {
  const leaf = useLeaf(date).data;
  const far = useOften(date, ['chuxing'], 1).tierOn('chuxing');
  const noFar = leaf?.date === date && (far ? /凶/.test(far.tier) : noTravel(leaf.ji));
  return { leaf, far, noFar };
}
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
/** 「回今天」的箭头朝今天那边（盲审七 y30m-10：今天在前面，箭头却朝右）。 */
const back1 = <span className="go" aria-hidden="true">{'‹\u00a0'}</span>, fwd1 = <span className="go" aria-hidden="true"> ›</span>;
/** 「申时（15–17 点，下午，已过）」「卯辰巳午未时（5–15 点，清早到下午）」：和首屏好时辰一行同一写法（D-0037 追加：时辰在前、带时段词，hourSay runLabel）。 */
export const clockSay = (zhis: string[], past: Set<string> = new Set(), tag: (zhi: string) => string = () => '') =>
  runs(zhis, (a, b) => past.has(a) === past.has(b)).map((r) => runLabel(r, `${r.length === 1 ? (tag(r[0]) ? `，${tag(r[0])}` : '') : r.filter(tag).map((x) => `；${x}时${tag(x)}`).join('')}${past.has(r[0]) ? '，已过' : ''}`));

/** onDate：翻日记进浏览器历史，按返回键能退回前一天（AI 用户 u5）。bad：地址里不能查的日期。 */
/** onPick 带上正在看的那天（第五轮 H-26：翻到明天再点「理发」，跳去的是今天）。 */
export function TodayView({ date: initial, onDate, onPick, preparePick, leaveJia = (to) => location.replace(to), member = false, free = false, bad }: { leaveJia?: (to: string) => void; preparePick?: (moduleOnly?: boolean) => void; date: string; onDate: (d: string) => void; onPick: (e: EventId, date?: string) => void; member?: boolean; free?: boolean; bad?: string }) {
  // 倒数、提醒、这一页同一个「今天」：办事地选了北京的，照北京那天；here 是手机上的日期（盲审 s18）
  const here = ymd(new Date()), today = nowClock().day;
  // 晚上从「明天……」那条点进来的（每晚响的、日历里前一晚响的）：不等 9 点，就给明天对你，底下接「今天过得顺不顺」（N11 要什么）
  const [evening] = useState(() => { const q = new URLSearchParams(location.hash.split('?')[1]), c = nowClock(); return c.h >= 18 && (q.has('eve') || (q.get('from') === 'cal' && q.has('me') && !q.has('why') && initial === addDays(c.day, 1))); });
  const [date, setDate] = useState(evening ? nowClock().day : initial);
  useEffect(() => { if (evening && /[?&]d=/.test(location.hash) && !/[?&]from=cal/.test(location.hash) /* 日历带来的那句留着：标签页重开、返回还看得到 */) history.replaceState(history.state, '', `#/today${/me=1/.test(location.hash) ? '?me=1' : ''}`); }, [evening]);
  const [direction, setDirection] = useState<'next' | 'prev'>();
  // 跨日时把两个「今天」分清楚。
  const clock = nowClock();
  const differentDay = clock.day !== here;
  const shared = new URLSearchParams(location.hash.split('?')[1]);
  const off = shared.get('off');
  const showZone = shared.get('d') === date && off && /^-?\d{1,3}$/.test(off) && Math.abs(Number(off)) <= 840;
  const relative = differentDay && date === clock.day ? cityName(chosenZone()!) + '今天' : differentDay && date === here ? '当地今天' : relDay(date, today);
  // 第八轮 D12（z4）：换一套「我家」（办事地从北京换回当地，或反过来）时，原来看的是「办事地今天」的，跟着回到新口径的今天，不留在北京那天标「明天」
  const dayRef = useRef(clock.day);
  useEffect(() => {
    const was = dayRef.current;
    dayRef.current = clock.day;
    // 看着的那天是当时的今天，或者在后台过去了：换到今天。地址也写今天，不写死是哪天（隔天浏览器重新载入，不会停在旧日子上）
    if (was !== clock.day && (date === was || (date > was && date < clock.day))) { setDate(clock.day); history.replaceState(history.state, '', '#/today'); }
  }, [clock.day]); // eslint-disable-line react-hooks/exhaustive-deps
  useNow('minute');
  const [region] = useState(holidayDefault);
  // 2026-12-14：「2026-02-30」这种格式对、在范围里却没有的日子，不说「可以查 1901…」
  const noSuch = !!bad && /^\d{4}-\d{2}-\d{2}$/.test(bad) && bad >= '1901-02-19' && bad <= '2099-12-31';
  const [note, setNote] = useState(bad ? (noSuch ? `没有「${bad}」这一天，已回到今天。` : `「${/^\d{4}-\d{2}-\d{2}$/.test(bad) ? `${bad.slice(0, 4)}年${mdOf(bad)}` : bad}」查不到，已回到今天。${RANGE}`) : ((w) => (/^(正|[二三四五六七八九十冬腊]|十[一二])?月?的?下一个\S\S日$/.test(w) ? `书里的干支日，点过来的是${w}。` : /^今天就是\S\S日$/.test(w) ? `书里的干支日，${w}。` : ''))(new URLSearchParams(location.hash.split('?')[1]).get('gz') ?? '') /* 从典籍点干支来的，说清为什么是这天（r26d-3） */);
  // fix16 A19（x11）：在这页填了、改了「我家」（或切了一套），常看的等级、最近的好日子会变，说一声是按谁重算的
  const [jiaNow] = useJia();
  const jk = JSON.stringify(jiaNow);
  const jk0 = useRef(jk);
  useEffect(() => {
    if (jk === jk0.current) return;
    jk0.current = jk;
    const z = zhuFor(jiaNow);
    setNote(z && !z.gz && !z.nv ? (z.shan ? '大门朝向记下了：搬家、动土这些日子照朝向挑。' : '') /* 没填生年的，不说「按出生年重算」 */ : z ? `已按${setWho(jiaNow)}的出生年重算：常看的等级、冲不冲、最近的好日子都换成按${setWho(jiaNow)}算的。` : '');
  }, [jk]); // eslint-disable-line react-hooks/exhaustive-deps
  const [odd, setOdd] = useState(''); // 日期格里打的不是日期：像求助的，给电话
  const go = (d: string) => {
    // 手输的日期超出范围：不跳过去（AI 用户 u5：跳过去显示「连不上」，像服务器坏了）
    const day = /^\d{4}-\d{2}-\d{2}$/.test(d);
    setOdd(day ? '' : d);
    if (!day || d < MIN_DAY || d > MAX_DAY) return setNote(`${/^[\d\s年月日./-]+$/.test(d) ? `「${d}」查不到` : '没认出来是哪天'}。${RANGE}`);
    // 第五轮 M-14（w9）：WebKit 的日期框是文本框，能输 2 月 30 日；没有这一天就不跳
    const [y, m, dd] = d.split('-').map(Number);
    if (new Date(y, m - 1, dd).getDate() !== dd) return setNote('没有这一天，请重选。');
    setNote('');
    if (d !== date) {
      setDirection(d > date ? 'next' : 'prev');
      tear(document.querySelector<HTMLElement>('.today-main > article.leaf'), d > date ? 1 : -1);
    }
    setDate(d);
    onDate(d);
  };
  // 第十轮复测 p39-N1、p05-N2、p08-N2：在页面下半截点「明天」换了日子，回到日期卡顶上，焦点也跟过去
  const top = useRef<HTMLHeadingElement>(null);
  const goTop = (d: string) => { go(d); requestAnimationFrame(() => { top.current?.focus({ preventScroll: true }); window.scrollTo?.({ top: 0, behavior: 'instant' }); }); };
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '本机时区';
  // 没填「我家」时，总评下面「填生日」点了在这里展开（第五轮 H-14：今日页没有填生日的入口）
  // 第九轮 D7（w8-B1）：填到一半点了「改按北京时间」（整页重载），表单接着开着、草稿接回来
  const [jiaOpen, setJiaOpen] = useState(() => { try { const d = sessionStorage.getItem(DRAFT_KEY); return !!d && !d.includes('"at":"pick"') /* 选日子那边填到一半的，回那边接着填 */; } catch { return false; } });
  // 提醒页「去填」点过来的。上面几块陆续取回来会把表单推出屏外（第十一轮 r37-3），没动手以前跟着滚回来
  useEffect(() => { if (/[?&]jia=1\b/.test(location.hash)) land(() => openJia(/[?&]yun=1\b/.test(location.hash) ? 'pregnant' : undefined /* 来填预产期的，停在那一格（盲审五 w56m-6） */, 'instant')); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // 常看的几件：顶上一排和「最近的好日子」用同一份，编辑后两处一起变
  const [saved, setOften] = useState(readOften);
  const dflt = useMemo(() => oftenDefault(jiaNow, today), [jiaNow, today]);
  const often = saved ?? dflt;
  const openJia = (focus?: 'pregnant', behavior = scrollBehavior()) => { // 进页就停在这张卡的：内容一变要再停一次，慢慢滚会一直重来，直接到
    setJiaOpen(true);
    requestAnimationFrame(() => {
      const d = document.querySelector<HTMLDetailsElement>('.today-jia details.alm-jia');
      if (d) d.open = true;
      // 第十轮 p14-3：从「家有孕妇」那句点进来，把收着的几层都打开，直接停在那个勾上
      const box = focus && d?.querySelector<HTMLInputElement>('input[name=pregnant]');
      if (box) {
        for (let p = box.closest('details'); p; p = p.parentElement?.closest('details') ?? null) p.open = true;
        setTimeout(() => { box.focus({ preventScroll: true }); box.closest('label')?.scrollIntoView?.({ block: 'center', behavior: 'instant' }); }, 60); // 跨好几屏，直接到，不慢慢滚
        return;
      }
      const el = d ?? document.querySelector('.today-jia');
      el?.scrollIntoView?.({ behavior, block: 'start' });
      const blank = el?.querySelector<HTMLInputElement>('.alm-jia-birth .zh-in.is-empty input');
      focusBox(blank); // 光标放进头一格空的（N25g-2）
      if (!blank || document.activeElement !== blank) document.querySelector<HTMLElement>('.today-jia')?.focus({ preventScroll: true }); // 没有空格要填的也跟到这张卡，读屏不留在上面那个按钮（盲审五 w20m-2）
    });
  };
  // fix16 F-08：保存后回到「今天冲不冲你」那一句，看得到结果（原来停在表单处，那一句在屏幕上方看不见）
  // 从别的页点「填上生日」来的（back=），存完回那一页（N20-A）
  const [jiaBack] = useState(() => ((b) => (b && /^#\/(?!today)/.test(b) ? b : ''))(shared.get('jia') && shared.get('back')));
  const savedJia = () => jiaBack ? (leaveJia(jiaBack), window.dispatchEvent(new CustomEvent('huangli:said', { detail: '存好了' }))) : setTimeout(() => {
    const el = document.querySelector('.leaf-chong-top'), y = el ? el.getBoundingClientRect().top + scrollY : 0;
    if (!el) window.dispatchEvent(new CustomEvent('huangli:said', { detail: '存好了' })); // 只填了朝向、没填生日的，没有那一句：说一声，也回到最上面，不留在页底
    window.scrollTo({ top: y < innerHeight * 0.7 ? 0 : y - innerHeight / 2, behavior: scrollBehavior() }); // 一屏看得到的回到最上面，日期那行不半截压在顶栏下
  }, 60);
  const zr = useRemote<AlmanacZiliao>(`ziliao:${date}`, () => fetchZiliao(date), () => peekZiliao(date));
  const z = zr.data?.date === date ? zr.data : null;
  // 第一次打开偶尔没取到：两秒半后自己再试一次，还不行才说连不上（L02-E）
  const [firstErr, setFirstErr] = useState<{ date: string; e: unknown } | null>(null);
  const offlineNow = navigator.onLine === false;
  useEffect(() => {
    if (!zr.error || offlineNow || firstErr?.date === date) return;
    setFirstErr({ date, e: zr.error });
    const t = setTimeout(zr.retry, 2500);
    return () => clearTimeout(t);
  }, [zr.error, date]); // eslint-disable-line react-hooks/exhaustive-deps
  const zErr = offlineNow || (firstErr?.date === date && firstErr.e !== zr.error) ? zr.error : null;
  const [jia] = useJia();
  // 第六轮 H-28：勾了「家有孕妇」，胎神放到首屏冲不冲那一行
  const ts = z?.sections.find((s) => s.id === 'taishen');
  const taishenTop = expecting(jia, date) && ts ? ((t) => (t ? `${t.top}。` : taishenOnly(ts.now)))(taishenSay(ts.now, '')) : undefined; // 第八轮 R4-2：过了预产期不再按孕妇
  // 第六轮 D-0023 第 19 点（A-23）：宜栏里选日子能查的事，这天按这件事合看的等级（和选日子同一个结论）
  const leafNow = useLeaf(date).data;
  // 朋友点开晚了，首句换成了别的：把发的人看到的那句跟在后面（N13f-6）
  const sent = useRemote<string>(showZone && date === clock.day && clock.h >= 18 /* 白天点开，首句本来就是同一句 */ && leafNow?.date === date ? `sent:${date}|${shared.get('tp') ?? ''}` : null, () => import('../services/talk').then((m) => m.shareSay(leafNow!, leafNow!.tiers))).data;
  const fest = showZone && leafNow?.date === date && !nianOf({ n: leafNow.festival, l: leafNow.lunarLabel }) /* 除夕到初三首句本来就是这一句，不说两遍 */ ? festOpen(leafNow) : ''; // 过节发出去的头一句说节日，点开的人先看到同一句（38h-1）
  // 官网快照可能在第一次绘制前就已就绪。若等普通 effect 才保存，立即刷新或断网
  // 会丢失已显示的日签和时辰。仅提交当前日期已有的结果，沿用一次请求和分区缓存。
  useLayoutEffect(() => {
    if (leafNow?.date === date) void fetchLeaf(date).catch(() => {});
    if (z) void fetchZiliao(date).catch(() => {});
  }, [date, leafNow, z]);
  // 第二次回归新发现 6：宜栏旁的等级与选日子详情页撕页同一份（common.tsx useYiTier）
  const yiTier = useYiTier(date, onPick);
  // 先显示当前日期。节假日推算、前后翻页和离线预取不和当前日签、时辰争带宽。
  const ready = leafNow?.date === date && !!z;
  useEffect(() => { if (!ready) return; const id = requestAnimationFrame(() => setTimeout(firstViewReady)); return () => cancelAnimationFrame(id); }, [ready]); // 画出来以后
  // 读完当日日签才准备选日历。切页、断网、省流量和后台标签都不抢下载。
  useEffect(() => {
    if (!ready || !preparePick) return;
    // 今日页可能在后台加载完成。回到前台或重新联网时，再按当前网络决定是否准备选日历。
    let timer: number | undefined;
    let started = false;
    const warm = () => {
      window.clearTimeout(timer);
      if (started || document.hidden || navigator.onLine === false) return;
      const net = (navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } }).connection;
      if (net?.saveData) return;
      if (!/^(slow-)?2g$/.test(net?.effectiveType ?? '')) {
        started = true;
        preparePick();
        return;
      }
      // 网络等级有时滞后。只在本次入口实际下载很快、页面已稳定时补取模块，绝不预取日期。
      if (!fastEntryTransfer()) return;
      timer = window.setTimeout(() => {
        if (document.hidden || document.fonts?.status === 'loading' || !fastEntryTransfer()) return;
        started = true;
        preparePick(true);
      }, 650);
    };
    warm();
    document.addEventListener('visibilitychange', warm);
    window.addEventListener('online', warm);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', warm);
      window.removeEventListener('online', warm);
    };
  }, [ready, preparePick, date]);
  const holidayText = region ? peekHoliday(date, region) : undefined;
  const holMod = useRemote(region && holidayText === undefined && (ready || !!zr.error) ? 'holidays' : null, () => import('../domain/holidays')).data;
  const hol = holMod && region ? holMod.holidayOf(date, region) : null;
  useEffect(() => {
    if (!ready) return;
    const dates = [...new Set([addDays(date, -1), addDays(date, 1), ...[1, 2, 3, 4, 5, 6].map((n) => addDays(today, n))])];
    // 前后一天连按这位算的等级也备着，翻过去不先列通用的再变
    return prefetchDays(dates.filter((d) => d !== date && d >= MIN_DAY && d <= MAX_DAY), (leaf) => {
      const z = Math.abs(daysTo(leaf.date, date)) === 1 && zhuFor(jia);
      return z && Promise.all([fetchOften(leaf.date, 1, oftenItems(jia, today, leafIds(leaf), leaf.date)), member && fetchLeafZhu(leaf.date, z)]);
    });
  }, [date, today, ready, jia, member]);
  // 第十一轮 r29-5：翻到别天，网页标题跟着换（App 换页时先写「今日黄历」，等它写完）
  useEffect(() => {
    const t = setTimeout(() => { document.title = `${date === today ? '今日' : cnDay(date, date.slice(0, 4) === today.slice(0, 4))[0]}黄历 - 问卦•黄历`; });
    return () => clearTimeout(t);
  }, [date, today]);
  const [later, setLater] = useState(false);
  useEffect(() => afterFirstView(() => setLater(true)), []);
  // 这几块在日签下面，填过生日、傍晚以后才上头一屏：头回来的人等日签画出来再取，不和它抢网、抢机器
  const [mineAny] = useState(ownStuff), near = later || mineAny;
  const fm = ForMeChunk.useChunk(near, !mineAny), Fm = fm.Component, Fa = ForMeAheadChunk.useChunk(near, !mineAny).Component, Ta = TaChunk.useChunk(near, !mineAny).Component, TearGo = TearChunk.useChunk(later && hasNativeBridge(), true).Component, Shun = ShunChunk.useChunk(near || clock.h >= 17, !mineAny && clock.h < 17).Component, Wrote = WroteChunk.useChunk(near, !mineAny).Component, Go = GoChunk.useChunk(near, !mineAny).Component, Nian = NianChunk.useChunk(near, !mineAny).Component, Ls = LeadChunk.useChunk().Component, Call = CallChunk.useChunk(near, !mineAny).Component;
  // 第一句要等他这 8 天的四格：和撕页同时去取，不等撕页到了才问（同一次请求，LeadSay、ForMe 接着用）
  const mine8 = meBirth(jia) ? (date === today || date === addDays(today, 1) ? today : date) : '';
  // 看完今天，顺手把后面 16 天也备好：明早点开、往后翻，第一句都不用等
  useEffect(() => { for (const d of mine8 ? [mine8, ...(later && date === today ? [addDays(today, 1), addDays(today, 9)] : [])] : []) void import('../services/forMe').then((m) => m.forMeTiers(d, 8, jia)).catch(() => {}); }, [mine8, jia, later, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const [talk, setTalk] = useState<Talk>(), LsBad = LeadChunk.useChunk().error;
  const cut = talk?.d === date ? talk.cut ?? '' : date === today && !LsBad && leafNow?.date === date && leafNow.yi.some((v) => /理发/.test(v)) ? null : '';
  const line = useLine(today);
  // 晚上 9 点以后先给明天（D-0042 第二节第 4 条，L02-1：睡前看的是明天）；今天的在下面照旧，子时、换日的算法不动
  const tm = addDays(today, 1);
  // 明天有定好的事、要出车的，8 点起就先给明天（N12-I：顶上那行已经说「明天出车」，下面还在讲今天；清早就走的人 8 点多看完就睡）。别人照旧 9 点
  const tmDue = !!dueOn(homeNow(today), tm) || line.some((x) => x.date === tm && x.key.startsWith('drive|'));
  const eve = date === today && date === clock.day && (clock.h >= 21 || (clock.h >= 20 && tmDue) || (evening && clock.h >= 18)) && tm <= MAX_DAY && !/[?&]off=/.test(location.hash) /* 朋友发来的，先看发的那天（N17f-6） */;
  const ztr = useRemote<AlmanacZiliao>(eve ? `ziliao:${tm}` : null, () => fetchZiliao(tm), () => peekZiliao(tm)), zt = ztr.data;
  const [tmLeaf, setTmTalk, tmSay] = useTomorrow(today, date === today && (eve || later), region ? peekHoliday(tm, region)?.split('，')[0] : undefined, eve);
  const [back, setBack] = useState(false);
  // 夜里点「看今天的」：标题、四格、好时辰一起换成今天（r31h-4）
  const nowSay = talk?.d === today ? (talk.own ? talk.say.replace(/。$/, '') : `今天${cnDay(today)[1]}${talk.t.includes('：') ? '，' : '：'}${talk.t}`) : '今天';
  // 点了「填生日」就地只问生日（L01-4）；填完留在原处，不挪到上面去。没点过是 undefined
  // 从手机日历点进来、又什么都没存着的：多半是 Safari 清掉了，填生日那张直接开着，头一句是「拿回来」（r12h）
  const [lost] = useState(() => !hasNativeBridge() && /[?&]from=cal/.test(location.hash) && !/[?&](me|ta)\b/.test(location.hash) /* 那两样上面另有一张（CalMine） */ && !anyKept()), [wiped] = useState(wasWiped);
  const [askMe, setAskMe] = useState<boolean | undefined>(() => (lost && !/[?&]sx=/.test(location.hash) /* 日历里带着属相的，先照属相说，不急着摊开生日表 */) || undefined);
  const born = !!meBirth(jia) || askSide(jia) /* 生日填了、没说是哪一位的，原处先问一句（ForMe.tsx AskSide） */;
  const meHere = askMe || (born && !eve);
  // 明天的事最上面那张已说，撕页里不再说第二遍（明天考试的除外）
  const home = ((h) => (eve ? nightHome(h, today) : h))(homeNow(today));
  // 「昨天搬家，顺利吗？」和「昨天问的那一课准不准」一天只问一句：先问事情，另一句明天再问
  const picOf = useRef<(look?: number) => Promise<File | null>>(undefined);
  // 节日那天点桌面「撕历」上的日子（huangli://share）：打开就是那张节日图；晚上翻到明天了，停在分享那块
  useEffect(() => {
    if (!zr.data || !leafNow || !/[?&]pic=1/.test(location.hash)) return;
    history.replaceState(history.state, '', '#/today');
    const b = document.querySelector<HTMLButtonElement>('#fest-pic button');
    if (b) b.click(); else document.getElementById('today-share')?.scrollIntoView();
  });
  const asking = line.some((x) => x.ask);
  useAsk('picked', asking);
  const [askDay] = useState(() => { try { return localStorage.getItem(ASK_DAY); } catch { return null; } });
  useEffect(() => { if (asking) try { localStorage.setItem(ASK_DAY, today); } catch { /* 存不了：答完可能再问一句 */ } }, [asking, today]);
  // 做七没完、忌日当天和第二天：不问过得顺不顺、准不准（N26-5）
  const sad = !!home.sad?.(today) || !!home.sad?.(addDays(today, -1));
  const lineNear = line.some((x) => daysTo(x.date, today) <= 1);
  const askBack = !CALENDAR_ONLY /* App 首版没有小六壬：存到账号、从文件拿回来的旧占问也不在今日页回访 */ && !sad && date === today && !asking && askDay !== today;
  const oftenRow = <TopRow date={date} onPick={onPick} onMore={() => { location.hash = date === clock.day ? '#/pick' : `#/pick?d=${date}`; }} ids={often} setIds={setOften} member={member} />;
  const big = useBigHours(date, member, yiTier, date === clock.day ? clock.h : undefined);
  // 2026-12-20 走查：桌面右栏比左栏长一大截，资料折叠与「日期、时辰怎么算」移到左栏撕页下，两栏大致齐
  const [wideMq] = useState(() => typeof matchMedia === 'function' ? matchMedia('(min-width: 1000px)') : null);
  const [wide, setWide] = useState(wideMq?.matches ?? false);
  useEffect(() => {
    if (!wideMq?.addEventListener) return;
    const update = () => setWide(wideMq.matches);
    wideMq.addEventListener('change', update);
    return () => wideMq.removeEventListener('change', update);
  }, [wideMq]);
  // 过了 23 点就是明天的子时：时辰盘整张换明天的
  const late = eve && clock.h === 23 && zt?.date === tm;
  // 次序（1.33）：日子牌、自己的事、哪个时辰好、老讲究、分享。桌面（≥1000px）两栏：前两张在左，后三张在右
  return (
    <div className="today-page" data-direction={direction}>
      <h1 className="sr" ref={top} tabIndex={-1}>{cnDate(date)} 黄历</h1>
      {/* 今天那句先挑好、记下，明天的才不和它同一格 */}
      {tmLeaf && talk?.d === today && Ls && <Ls leaf={{ ...tmLeaf, tiers: tmLeaf.all }} tiers={tmLeaf.tiers} gone={tmLeaf.gone} onSay={setTmTalk} />}
      <p className="sr" role="status">{direction && [relative, cnDate(date)].filter(Boolean).join('，')}</p>
      {/* 第十一轮 r40-10：日卡左右滑换天，和选日子的日签同一个手势；表单、时辰盘上不换 */}
      <div className="today-main" {...swipe((step, el) => { if (!el.closest('.leaf')) return; const nav = document.querySelector('.today-nav')?.getBoundingClientRect(); go(addDays(date, step)); if (nav && nav.bottom < 90) window.scrollTo({ top: 0, behavior: 'instant' }); /* 滑到宜忌那段再翻，屏上没有日期，不知道看的哪天（盲审七 y46f-3） */ }, (el) => el.closest<HTMLElement>('article.leaf'))}>
        {showZone && <p className="today-note" role="status">{tidy(["朋友分享给你", cnDay(date)[0].slice(5), fest ? `的黄历。${fest}` /* 节日那句自己带冒号，不连着两个 */ : sent && /宜/.test(sent) ? `的黄历：${sent}` : "的黄历。", Number(off) !== workOffset(date) && /* 第十轮 p38-8：同一时区不写时区 */ <>{`分享的人那边${utcLabel(Number(off))}，时辰按那边排；这里按你这边（${utcLabel(workOffset(date))}）重排，结果可能不同。`}<button type="button" className="dj-inline" onClick={() => document.querySelector<HTMLButtonElement>('.app-aa')?.click()}>改办事地时区<span className="go" aria-hidden="true"> ›</span></button></>])}</p>}
        <div className="today-nav">
          <button type="button" className="today-step" onClick={() => go(addDays(date, -1))} disabled={date <= MIN_DAY} aria-label="前一天">‹</button>
          {/* 日期用中文显示；点开是系统日期选择（各浏览器的日期框格式不一，不直接露出） */}
          {/* 字放大时日期、星期折成两行，不截字（第三轮 L-01） */}
          <label className="today-date" onClick={(e) => (e.currentTarget.querySelector('input') as (HTMLInputElement & { showPicker?: () => void }) | null)?.showPicker?.()}>
            {/* 翻到明天写「明天」（第四轮 H-23）；今年的日子不写年份，「今天」按钮不把一行挤成两行（L-21） */}
            <span aria-hidden="true">{[differentDay && date === clock.day ? cityName(chosenZone()!) /* 「北京 12月24日 周四」一行放得下；右边写着「回伦敦今天」（r08h-P4） */ : relative, ...cnDay(date, date.slice(0, 4) === today.slice(0, 4))].filter(Boolean).map((t, i, xs) => (i === xs.length - 1 ? <span key={t} style={{ whiteSpace: 'nowrap' }}>{t}<i className="today-caret" />{/* 第十一轮 r36-5：看得出能点开换日子；和星期连着，不单独掉一行（r14-N） */}</span> : <Fragment key={t}>{t[4] === '年' && <small className="today-y">{t.slice(0, 5)}</small> /* 别的年份：年小字在上，几号周几照旧一行，下面不跟着跳（r24h-P5） */}<span>{t[4] === '年' ? t.slice(5) : t}</span></Fragment>))}</span>
            {/* 第六轮 H-37：手输 2100-01-01 这类越界日期，浏览器把值判为无效（不触发或给空），也要提示 */}
            <input type="date" aria-label={`${[differentDay && date === clock.day ? cityName(chosenZone()!) : relative, ...cnDay(date, date.slice(0, 4) === today.slice(0, 4))].filter(Boolean).join(' ')}，选择日期` /* 开头就是屏上的字（盲审五 w20m-6） */} value={date} min={MIN_DAY} max={MAX_DAY} onChange={(e) => (e.target.value ? go(e.target.value) : e.target.validity.badInput || e.target.validity.rangeOverflow || e.target.validity.rangeUnderflow ? setNote(RANGE) : undefined)} onBlur={(e) => { if (e.target.validity.rangeOverflow || e.target.validity.rangeUnderflow || e.target.validity.badInput) setNote(RANGE); }} />
          </label>
          <button type="button" className="today-step" onClick={() => go(addDays(date, 1))} disabled={date >= MAX_DAY} aria-label="后一天">›</button>
          {/* 第五轮 H-09：一下翻到周末；窄屏大字时和「今天」一起放到下一行，「›」不掉行（L-14） */}
          <span className="today-jump">
            {/* 第六轮 H-02：只写「周六」看着像在说今天星期几，写成动作 */}
            {/* 右边只放一颗：今天是「看周六」，翻到别的日子换成「今天」。日期排得下一行，箭头也不跟着挪，能一直点（2026-12-23） */}
            {date === today && weekendOf(date) <= MAX_DAY && <button type="button" onClick={() => go(weekendOf(date))}>看{new Date(`${date}T12:00:00`).getDay() === 6 ? '周日' : '周六'}<span className="go" aria-hidden="true"> ›</span></button>}
            {differentDay && date !== clock.day && <button type="button" className="today-back" onClick={() => go(clock.day)}>{date > clock.day && back1}回{cityName(chosenZone()!)}今天{date < clock.day && fwd1}</button>}
            {date !== here && <button type="button" className="today-back" onClick={() => { go(here); top.current?.focus({ preventScroll: true }); /* 这颗按钮跟着就没了 */ }}>{date > here && back1}{differentDay ? `回${((c) => (/[A-Za-z]/.test(c) ? '当地' : c))(cityName(tz))}今天` /* 原来连日子一起写，占了大半行，日期挤成三行（r08h-P4） */ : '回今天'}{date < here && fwd1}</button>}
          </span>
        </div>
        {/* 第四轮 O-17：过了半夜 0 点日子已换，下夜班的人容易看错「明天」 */}
        {/* 第六轮 H-05、H-07：缩成一行小字，不说「你说的明天」 */}
        {/* fix16 A07：半夜刚打开也说得通（x12、x15：「已过半夜 0 点」像系统出了事）；补回「明天」指哪天（k19：下夜班的人最要这半句） */}
        {date === today && clock.h < 5 /* 设置里选了北京时间的，照选的那边算（盲审七 y18m-7） */ && <p className="today-night">{tidy(`已过半夜：今天是${cnDay(date)[0].slice(5)}，明天是${cnDay(addDays(date, 1))[0].slice(5)}。` /* 第九轮 D8（k16-U1）：一整句交给 tidy，数字前后不夹空格 */)}</p>}
        <Heard text={odd} />
        {note && <p className="today-note" role="status">{tidy(note)}{note.startsWith('书里的干支日') && window.history.length > 1 && <button type="button" className="dj-inline" onClick={() => window.history.back()}><span className="go" aria-hidden="true">‹</span> 回书里</button>}</p>}
        {wiped && !lost && !anyKept() && date === today && <p className="today-note" role="status">{tidy('以前存的，Safari 清掉了。放进过手机日历的，点那条进来还认得。')}<a href="#/cunfen">{withGo('别的怎么拿回来')}</a></p>}
        {Wrote && date < today && <Wrote day={date} />}
        <PickedDays today={today} off={date !== today} onPick={onPick} />
        {/* 第十一轮 r39-2：昨天问的准不准。倒数那行占着时挪到宜忌下面 */}
        {/* 离得远的倒数让一让，到期要问的那句留在首屏（r22f-1：它是回来看的头一个理由）；今天、明天就有事的还挪下面 */}
        {!CALENDAR_ONLY && !lineNear && askBack && <AskBack today={today} />}
        {/* 总评下面就是好时辰，睡前看一眼就够（第四轮 H-04） */}
        {eve && (
          <section className="leaf today-tm" aria-label={back ? '今天' : '明天'}>
            <button type="button" onClick={() => (back ? (top.current?.focus({ preventScroll: true }), document.querySelector('.today-main > article.leaf')?.scrollIntoView({ behavior: scrollBehavior() })) : goTop(tm))}><span>{(back ? nowSay : tmSay) ? withGo(back ? nowSay : tmSay) : <span className="sr">明天</span>}</span></button>
            <RoundSay date={back ? today : tm} today={today} />
            {born && !meHere && !Fm && <div className="leaf-foryou" style={{ minHeight: '7.4rem' }} />}
            {born && !meHere && Fm && <Fm date={back ? today : tm} member={member} onDay={goTop} said={back ? (talk?.d === today ? talk.say : '') : tmSay} flip={{ say: back ? '看明天的' : '看今天的', go: () => setBack(!back) }} />}
            {back && z ? <TopHours cut={cut} z={z} date={date} clock={clock} go={goTop} big={big} /> : zt?.date === tm ? <TopHours pre="明天" z={zt} date={tm} clock={clock} go={goTop} big={null} /> : ztr.loading && <p className="leaf-hours-space" aria-hidden="true" />}
            {Shun ? <Shun page={date} /> : !sad && <div style={{ minHeight: 64 }} />}
          </section>
        )}
        <AlmanacLeaf date={date} member={member} free={free} brief home={home} onTalk={setTalk} onAsk={born || askMe ? undefined : () => setAskMe(true)} askDay={eve ? '明天' : undefined} yiTier={yiTier} hol={holidayText ?? (hol && holMod && region ? holMod.holidayLine(hol, region) : undefined)} onJia={askMe && !born ? undefined /* 填生日的表开着，上面那句先收起 */ : () => openJia()} underDate={leafNow?.date === date && <>{!eve && <RoundSay date={date} today={today} />}{taishenTop && <p className="leaf-extra leaf-tai">{((k) => <>{tidy(taishenTop.slice(0, k + 1))}<button type="button" className="dj-inline" onClick={() => toLore('lore-tai')}>{withGo(taishenTop.slice(k + 1).replace(/。$/, ''))}</button></>)(taishenTop.lastIndexOf('，')) /* 「别搬重物」像全天都别搬，又点不动（盲审七 y56f-13） */}</p> /* 怀着孩子的，头一句是胎神在哪（D-0042 第二节第 3 条） */}<ShenLine date={date} lunarLabel={leafNow.lunarLabel} eve={date === today && !eve} /><KidLine date={date} day={date === clock.day ? '今天' : '这天'} />{date === today && !eve && !sad && festPic(leafNow) && <p className="leaf-extra" id="fest-pic"><ShareButtons quick={`今天的${festPic(leafNow)}图`} disabled={!zr.data} image={async () => picOf.current?.(2 /* 先出节日那张 */) ?? null} text={() => ''} /></p>}{date === today && <CareLine today={today} onPick={onPick} />}</>} after={<>
          {/* 第十轮复测 p01-3、p08-10：一打开就想看自己的那句，放在冲不冲那行正下面 */}
          {/* 今天对你（K 组）：标准字号四格 126 高，没到先占着，不往下推（fix11/T-首页版面.md 第 5 块） */}
          {!born && !askMe && date === today && Fm && <Fm date={date} /> /* 没填生日、刚办完一件的：问要不要每天说一声（N03f-1） */}
          {meHere && (Fm ? <Fm date={eve ? tm : date} member={member} ask={askMe} lost={lost} said={eve ? tmSay : talk?.d === date ? talk.say : ''} onClose={() => { setAskMe(undefined); if (eve) setTimeout(() => land(() => document.querySelector('.today-tm .leaf-foryou, .today-tm')?.scrollIntoView?.({ block: 'center' })), 60); /* 夜里填完，说的是明天那张卡（L02-I）；四格要算一会儿，到了再对一回（06j-4） */ }} onDay={goTop} /> : <div className="leaf-extra leaf-foryou" style={{ boxSizing: 'border-box', minHeight: forMeRoom(today, date === today) }}>{fm.error /* 这一块没取到：说一声、能重试，不留一块空白 */}</div>)}
          {date === tm && !eve && !/[?&]off=/.test(location.hash) /* 朋友发来的明天，不问今天（38i-6） */ && Shun && nowClock().h >= 17 && !sad && <Shun page={date} /> /* 晚上那条提醒点进来就是明天：答完明天怎样，也能在这儿记今天顺不顺（r26h） */}
          {eve ? null : z && !wide /* 复审 g1-11：电脑上右栏就是时辰表，撕页里不再列一遍好时辰 */ ? <TopHours cut={cut} z={z} date={date} clock={clock} go={goTop} big={big} /> : zr.loading && <p className="leaf-hours-space" aria-hidden="true" />}
        </>} below={(wide || !readRemind().gods?.includes('财神') /* 拜财神的，好时辰下面已有一行 */) && !home.days.some((x) => x.sang && x.date === date) /* 办丧事、做七那天不写财神喜神（盲审 s10） */ && (z ? <FangLine z={z} /> : zr.loading && <div style={{ gridColumn: '1 / -1', minHeight: 45 }} />)} />
        {/* 1.33：一张卡只讲一件事。牌讲这天，这一张讲他自己的事：常看、明天、往后几天、过年、约人、顺不顺；翻到别的日子只有常看 */}
        <section className="leaf today-own" aria-label={date === today ? '我的事' : '这天的事'} /* 里面那排自己叫「常看的几件」，读屏不听两遍 */>
          {oftenRow}
          <NextGood date={date} onPick={onPick} ids={often} own={!!saved} />
          {!CALENDAR_ONLY && lineNear && askBack && <AskBack today={today} />}
          {date === today && <>
            <Ahead today={today} say={tmSay} up={eve} onDay={goTop} onPick={onPick}>{born ? Fa && <Fa member={member} onDay={goTop} up={eve} /> : (Go ? <Go today={today} /> : <p aria-hidden="true" /* 先占一行，晚一步出来不把下面往下推（盲审六 x30f-17） */ />)}</Ahead>
            {Nian && <Nian today={today} />}
            {Ta && <Ta />}
            <nav className="go-rows" aria-label="提醒">{((row) => (Call && overseas() ? <Call today={today}>{row}</Call> /* 在国外、记过家里人的，换成下次给谁打电话 */ : row))(<HomeRow today={today} />)}{!born && <a href="#/tixing?to=day"><b>每天说一句</b>{withGo('早上说今天，晚上说明天')}</a> /* 没填生日的第 1 天也找得到（N09-4） */}</nav>
            {Shun && !eve /* 夜里跟着上面明天那张 */ && <Shun page={date} />}
            {TearGo && <TearGo />}
          </>}
        </section>
        {/* 第四轮 B-38：今日页也能切按哪一套「我家」看；D-0022 第 28 点（H-18）：免费版也能切（今日本来免费） */}
        {/* 第七轮 J8：点了「改我家 ›」展开的我家卡里自带切换条，这里不再放第二条 */}
        {!jiaOpen && <SetSwitch />}
        {/* 公众假期（第四轮 H-09）放到撕页日子上面（第五轮 H-31）；地区和选日子「日历标假日」同一设置 */}
      </div>
      {/* 放在两栏外面：电脑、平板上在右栏最上面（r10-today.css），不挤在左半边（盲审五 w44m-L5、盲审六 x44m-3） */}
      {jiaOpen && <div className={jiaBack ? 'today-jia is-back' : 'today-jia'} role="region" aria-label="我家" tabIndex={-1}><JiaCard lite onSaved={savedJia} />{!(jiaBack && hasNativeBridge()) /* 左上角有「返回」，不再摆一颗「不填了，回去」（盲审六 x23f-10） */ && <FoldEnd label={jiaBack ? '不填了，回去' : meBirth(jia) ? '收起' /* 填好存下了，不写「不填了」（盲审六 x47m-9） */ : '不填了，收起'} onClose={() => { if (jiaBack) leaveJia(jiaBack); setJiaOpen(false); try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* 不记 */ } }} />}</div>}
      <div className="today-side">
        <TodayHours cut={late ? '' : cut ?? ''} late={late} date={late ? tm : date} z={late ? zt! : z} error={zErr} go={go} clock={clock} big={late ? null : big} />
        <LoreLate date={date} z={z} home={home} tz={tz} onJia={() => openJia('pregnant')} />
        <ShareLate date={date} zr={zr} next={eve ? ztr : undefined} pic={picOf} />
      </div>
    </div>
  );
}

/** 每一项先用白话说明是什么、怎么看（创始人 2026-12-06：「要解释，人都看不懂」）。 */
const EXPLAIN: Record<string, string> = {
  zibai: '一白、二黑……九紫九颗星，按年、月、日轮流当值。一白、六白、八白、九紫是吉星，二黑、五黄最凶。',
  qinxing: '二十八宿各配一种动物，如「星日马」「虚日鼠」，每天轮一个值日，各有宜忌。',
  huangdao: '一天十二个时辰，每个两小时，各有一位神当值：青龙、明堂、金匮、天德、玉堂、司命为「黄道」吉时，其余为「黑道」。办事挑「大吉」「吉」的时辰。',
  tianmen: '古书说「贵人登天门」的时辰凶神都会躲开，是选时辰的头一件事；同时又犯五不遇这类忌的，就只是一般。白天、夜里各看一位贵人，所以可能有两个时辰。',
  wubuyu: '「五不遇」是不顺的时辰，办事、出门尽量避开。',
  jielu: '「截路空亡」只忌走陆路出门，办事易受阻；坐船、修造、安葬不忌。',
  fangwei: '喜神、财神、贵神每天在不同方向。喜神管喜事，迎亲、出门时常先朝喜神的方向走第一步、车头朝这边，那天不宜往喜神方的换财神方；财神管钱财，求财、开张时坐下来面朝财神的方向；贵神主贵人相助，求人办事、见上司时可朝这边，在哪一方看下面的依据。都是旧俗讨个好意头。',
  zhuyue: '明代朱权的逐日吉凶表：「天和、地和、人和」最好，「天宁、地宁、人宁」次之，遇「建、破、天罡、河魁、受死」宜避开。',
  taishen: '胎神是旧说护着胎儿的神，每天、每月待在家里不同的地方。家有孕妇，先别在那儿动土、钉钉子、搬重物、修整，别处照常。',
  jinfu: '《玉匣记》金符经的九颗星（妖星、惑星、禾刀、煞贡、直星、卜木、角己、人专、立早）按日轮值，三颗吉星、六颗凶星，主要管修造、嫁娶、开店、上任。和上面的紫白九星不是一回事。',
  wangxiang: '', // 通读 A38：上面那句已说旺相是什么、怎么看
  suiming: '古人给年份起的雅称，天干、地支各配一名，旧时题字落款常用。',
  dimu: '旧时通书都附的一首诗，每年一首，说这一年庄稼、蚕桑、雨水、牲畜的好坏。诗里的地名都是古称；「天虫」就是蚕。',
  nayin: '六十甲子两两一组，各配一个五行名，如甲子、乙丑叫「海中金」。旧时用来看年、月、日各属什么五行，和人的生年纳音对照，看相生还是相克。',
  shensha: '通书（粤港叫通胜）上每天那一排「吉神宜趋」「凶神宜忌」：当天值日的吉神、凶神的名字。',
  yunqi: '出自《黄帝内经》，按年份干支推这一年的气候：大运看全年偏哪种气，「司天」管上半年，「在泉」管下半年；全年再分六段。',
};
const SHORT: Record<string, string> = { nayin: '纳音', shensha: '吉神、凶神', jinfu: '金符九星', wangxiang: '旺相', zibai: '紫白九星', qinxing: '值日星宿', huangdao: '吉时', tianmen: '贵人时辰', wubuyu: '不顺的时辰', jielu: '出门忌的时辰', fangwei: '方位', zhuyue: '臞（qú）仙吉凶日', taishen: '胎神', suiming: '古年名', dimu: '年景诗（地母经）', yunqi: '气候（五运六气）' };
const HOUR_HELP = [
  '大吉、吉的时辰最好；次吉可用；平是没什么讲究；凶、大凶避开。',
  '标「注意」的几条，只对走陆路出门或嫁娶、上任、修造算，办别的事不用管。',
];

/** 点开看的一行：行头、一句短的，点开看全的。时辰、老讲究里都是这一种。 */
const Row = ({ id, head, say, open, children }: { id?: string; open?: boolean; head: string; say?: ReactNode; children: ReactNode }) => (
  <details className="zl-item" id={id} open={open}>
    <summary><b>{tidy(head)}</b>{typeof say === 'string' ? tidy(say) : say}</summary>
    <div className="zl-body">{children}</div>
  </details>
);
/**
 * 一个资料项：点开看说明，术语表、出处再收进「看依据」（第二轮试用 n1、u1：五运六气术语看不懂）。
 * say：行头后面那句短的，不给就用资料那句；lead：点开头一段。flat：已在别的「看依据」里，不再套一层。地母经的诗是正文，不收。
 */
function ZlItem({ s, flat, say, lead, tail, id }: { s: AlmanacZiliao['sections'][number]; flat?: boolean; say?: ReactNode; lead?: ReactNode; tail?: ReactNode; id?: string }) {
  const basis = (
    <>
      <dl>
        {s.rows.map(([k, v]) => (
          <div key={k}>
            <dt>{tidy(sayLite(k)) /* 第八轮 T11：tidy 不处理 6 字以下的短词，「农历十一月」先过 say 改叫冬月 */}</dt>
            <dd>{s.id === 'dimu' ? cutAfter(v, '。').map((line) => <span key={line} className="zl-line">{tidy(line)}</span>) : tidy(v)}</dd>
          </div>
        ))}
      </dl>
      {s.note && <p className="zl-note">{tidy(s.note)}</p>}
      {s.src && <p className="zl-src"><Books t={`出处：${s.src}`} /></p>}
    </>
  );
  return (
    <Row id={id} head={SHORT[s.id] ?? s.title} say={say ?? s.now.replace(/^([^。]*)。$/, '$1') /* 行头后面是短语，一句话的不带句号 */}>
      {lead && <p>{tidy(lead)}</p>}
      {EXPLAIN[s.id] && <p className="zl-explain">{tidy(EXPLAIN[s.id])}</p>}
      {flat || s.id === 'dimu' ? basis : (
        <details className="zl-hmore">
          <summary>看依据</summary>
          {basis}
        </details>
      )}
      {tail}
    </Row>
  );
}

/**
 * 古籍里的今天（ZHENGLI 11.5 T1，免费）：时辰小表与一句话结论（哪个时辰最好、可以、避开）。
 * 「最好」只列白天 7–21 点，夜里的另起一行（第二轮试用 n2、n4）。方位、胎神、分享另放（第三轮 n4：放在时辰卡里归类不对）。
 */
const SAME_TIME: Record<string, string> = { 'Asia/Taipei': '台湾', 'Asia/Hong_Kong': '香港', 'Asia/Macau': '澳门' };
/** late：过了 23 点，整张换成明天的，「现在」那格是明天的子时（N10-1）。 */
function TodayHours({ date, z, error, go, clock, big, late = false, cut = '' }: { /** 首句写的理发钟点，盘上、下面那几行都照它（r12j-1） */ cut?: string; late?: boolean; big: ReturnType<typeof useBigHours>; date: string; z: AlmanacZiliao | null; error: unknown; go: (day: string) => void; clock: ReturnType<typeof nowClock> }) {
  const netShow = useNetOnce(error, 4); // 第六轮 M-07：断网时黄历那一行已说过
  // 看今天时标出现在的时辰（第三轮 H-08）；fix16 B3-16（x7）：海外选了「按办事地（北京时间）」的，按北京的日子和钟点标
  const isToday = date === clock.day;
  const localDay = ymd(new Date());
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  const differentDay = clock.day !== localDay;
  const zone = chosenZone();
  const now = isToday || late ? zhiAt(clock.h) : undefined;
  // 冲主事的人的时辰不推荐，在「避开」里写明冲谁（和选日子「避开申时：和你的生肖相冲」同一个判断）
  const [jia] = useJia();
  const off = z ? hoursFor(z.hours, jia).off : [];
  const offZhi = new Set(off.map((o) => o.zhi));
  // 整个在交节前的（跨交节的那一个后段能用，goodHours 的 jh）：按上个月、不推荐，也不在「避开」里按好坏分（D-0021 第 6 点）
  const due = dueOn(homeNow(date), date);
  // 考试、看病当天，盘上红底「大凶」先跳进眼里，照去的话后读到（N07-A）：先收着，想看再点
  const [clockOn, setClockOn] = useState(false), calm = !clockOn && !!due?.event && (isToday || due.event !== 'chuxing') /* 考试、手术提前几天去看，也别一片红（r06-31-2、盲审四 v10f-4）；出远门的几点走还能挑，盘照开（17B-D） */ && goAnyway(due.event, '', due.name);
  const preJie = z?.hours.filter((h) => jieTag(h) === '交节前，按上月').map((h) => h.zhi) ?? [];
  const word = usePickWord(date, clock.day), drive = useDrive();
  const at = useTrip(date), goZhi = at ? ZHI[Math.floor((Number(at.slice(0, 2)) + 1) / 2) % 12] : undefined;
  const offNow = off.filter((o) => !preJie.includes(o.zhi) && o.zhi !== goZhi);
  // 挑哪几个、避开哪几个：和首屏、提醒、小组件、分享同一处（goodHours.ts）
  const g: GoodHours<ZiliaoHour> = goodHours(z?.hours ?? [], offZhi, isToday ? clock.h : undefined);
  const best = g.good.map((h) => h.zhi), cz = zhisIn(cut), other = cz.length > 0 && !best.some((x) => cz.includes(x));
  /** 盘上标「长途避」的：一整天的，过了的也标。 */
  const farZhi = new Set(farAvoid(z?.hours ?? [], offZhi));
  const showHours = (list: string[], end = '' /* 后面还接着说的，标点跟着末一段，不在「）」后面空一截（盲审六 x31m-20） */) => clockSay(list).map((x, i, a) => <span key={x} style={{ display: 'inline-block' }}>{hourText(x + (i < a.length - 1 ? '、' : end))}</span>); // 一个时辰连它的钟点一起挪行，比一行还长才在里头折
  const hrs = (re: RegExp) => z?.hours.filter((h) => re.test(h.verdict) && !jieTag(h) && !offZhi.has(h.zhi)).map((h) => h.zhi) ?? [];
  const ok = hrs(/吉/).filter((x) => !best.includes(x) && !(isToday && hourGone(x, clock.h)));
  const away = (xs: string[]) => { const b = xs.filter((x) => farZhi.has(x)); const rank = ['次吉', '吉', '大吉'], lv = (x: string) => rank.indexOf(z?.hours.find((h) => h.zhi === x)?.verdict ?? ''), same = xs === ok ? b.filter((x) => lv(x) >= rank.indexOf(g.level)) : [], top = same.length ? rank[Math.max(...same.map(lv))] : ''; /* 一样是大吉却没列在最好里，说清为什么（r27b-D2、r27d-3） */ return b.length ? `；跑长途避开${b.map((x) => `${x}时`).join('、')}${same.length ? `，${same.length < b.length ? `${same.map((x) => `${x}时`).join('、')}` : ''}平常办事${top === g.level ? '也' : ''}好` : ''}` /* 盲审 s06：原来「是大吉，只是先列不用避的」读不懂 */ : ''; };
  const bad = hrs(/凶/);
  // 第四轮 A-25：这天忌出行时，「出远门」那行先说不宜
  const { leaf, far, noFar } = useNoFar(date);
  const own = useOwnHour(date, clock); // 定在这天的那件用几点：盘是平常办事的，先说清楚（盲审三 t06f-3）
  const pingSay = far && far.tier === '平' && leaf?.date === date && noTravel(leaf.ji) ? `「平」，${flatGo(true).replace(`${FLAT}，`, '')}。` : '';
  const wgSay = far?.wg ? `；这天逢${far.wg}${far.wg.includes('归忌') ? '，回家、回程的另挑一天（归忌：老说法里不宜回家的日子）' : ''}` : '';
  const gone = leftSay(g);
  // 盘上几种格子各是什么：只说这张盘里有的（App 实拍 84）
  const live = z ? z.hours.slice(isToday ? Math.max(0, z.hours.findIndex((h) => h.zhi === now)) : 0) : [], keys = [live.some((h) => /吉/.test(h.verdict)) && (['吉', '次吉'].every((v) => live.some((h) => h.verdict === v)) ? '「大吉」「吉」最好，「次吉」也行' /* 不靠颜色说，分不清红绿的也看得懂（盲审六 x45m-2） */ : '带「吉」字的好'), live.some((h) => /凶/.test(h.verdict)) && '带「凶」字的避开', offNow.some((o) => live.some((h) => h.zhi === o.zhi)) && '标着「冲」的不挑', live.some((h) => preJie.includes(h.zhi)) && '虚线框的不挑' /* 盘上有什么才说什么（盲审 s01） */, !!z && live.length < z.hours.length && '字淡的过了'].filter(Boolean).map((x) => `${x}，`).join('').replace(/，$/, '。');
  const okRow = ok.length > 0 && <div><dt>也可以</dt><dd>{((s) => tidy([showHours(ok, s.slice(0, 1)), s.slice(1)]))(away(ok))}</dd></div>;
  const tripSay = useRemote(at ? `go:${date}|${at}|${JSON.stringify(jia)}` : null, () => import('../services/homePlan').then((m) => m.tripHour(date, at!))).data;
  // 定了还没填几点走的：挑几点也说，和定日卡同一个（32k-3）
  const pickSay = useRemote(at === '' || (at === undefined && noFar) ? `gopick:${date}|${JSON.stringify(jia)}` : null, () => import('../services/homePlan').then((m) => m.hourAll({ event: 'chuxing', name: '出远门', date }))).data, pickNo = (pickSay ?? '').match(/，避开 [^；]*|；这个时辰冲[^；]*/g)?.join('') ?? '', pickAt = /^钟点挑.时（((?:\S+时间 )?\d+–\d+ 点)/.exec(pickSay ?? '')?.[1];
  const farSay = () => {
    if (!z) return '';
    // 常跑车的、今天定了出远门的：和首句、「今天对你」同一个说法，不再劝别走（F1）
    // 要出车的：和首句同一份避开哪几段，后面接他那个钟点（盲审七 y25m-1）
    if (everyDrive(drive) || driveDay(date, drive)) return `${avoidRow(goDay(z.hours, off).out, isToday ? clock.h : undefined)}${tripSay ? `${tripSay.replace('，市内照常', '')}。` : ''}`;
    if (at !== undefined) return tripSay ? `${tripSay}。` : `定了的${pickAt ? `照常走，挑 ${pickAt}${pickNo}` /* 和定日卡同一段（盲审七 y06m-3） */ : roadSay(worstOr(g.w, g.out))}。`;
    // 交节以后能用的那个时辰本身要避开出门的、夜里的，不拿来当「非走不可」的出路（N12-5：叫人 22:10 上路）
    const later = g.after && !farHour(g.after) && isDayHour(g.after.zhi) ? `${jieAfterLabel(g.after)}能用` : '';
    const avoid = farRowSay(g.v, isToday && live.every((h) => /凶/.test(h.verdict)), g.w);
    if (noFar) return `${isToday ? '今天' : '这天'}${far?.wg === '归忌' ? `不宜出远门回家：${wgSay.slice(3)}；出差、旅行的关系不大，平常出门照常。` /* 和选日子那天同一个说法（盲审七 y59f-4） */ : `不宜出远门（出差、旅行、回老家）${wgSay.replace('这天', '')}；平常出门照常。`}${preJie.length ? (later ? `行程定了的照常走，${later}。` : '') /* fix16 A12b（k21）：交节前的时辰不推荐 */ : `行程定了的照常走，${((xs) => (xs.length ? ((k) => (k && xs.length > 1 && xs.includes(k) ? `挑 ${spanSay([k])}，${spanSay(xs.filter((x) => x !== k))}也行。` : `挑 ${spanSay(xs)}。`))(/^钟点挑(.)时/.exec(pickSay ?? '')?.[1]) /* 头一个和选日子、推算推的是同一个（盲审七 y02f-5） */ : ''))(z.hours.filter((h) => isDayHour(h.zhi) && /吉/.test(h.verdict) && !farHour(h) && !offZhi.has(h.zhi) && !(isToday && hourGone(h.zhi, clock.h))).map((h) => h.zhi)) /* 先说能走的，不用自己做减法（盲审六 x31m-5） */}${avoid}${g.v ? '盘上的好坏说的是平常办事，和走远路分开看。' : ''}`}`;
    if (far?.none) return `${/凶/.test(far.tier) ? '' : `${roadSay(worstOr(g.w, g.out))}。` /* 首屏说的是照常走，盘下不另说一套（r03g-4）；盘上贴着「长途避」的照样说避开（32j-1） */}${wgSay ? `${wgSay.slice(1)}。` : ''}`; // fix15 T7（n2）
    return `${pingSay}${wgSay ? `${wgSay.slice(1)}。` : ''}${avoid.replace(/。$/, '；平常出门不用避。') /* 「现在」那格写着可出门，这里也说到 */}`;
  };
  return (
    <section className="today-ziliao today-hours" aria-labelledby="today-hours-h">
      <h2 id="today-hours-h" tabIndex={-1}>{differentDay && isToday ? cityName(chosenZone()!) + '今天' : isToday ? '今天' : late ? '明天' : '这天'}哪个时辰好</h2>
      {own && <p className="alm-why-note" role="note">{tidyUser(`${own}。下面说的是平常办事，和这件分开看。`)}</p>}
      {late && <p className="zl-local">{tidy(`23 点起算明天的子时，下面是明天（${cnDay(date)[0].slice(5)}）的。`)}</p>}
      {/* 第八轮 F49（创始人选 B）：港澳台注一句和北京同一时间 */}
      {!zone && !overseas() && SAME_TIME[tz] && <p className="zl-local">{tidy(`${SAME_TIME[tz]}和北京同一时间，时辰照这里的钟点。`)}</p>}
      {!zone && overseas() && (
        <p className="zl-local">{tidy([cnDay(date, true)[0], "，按", cityName(Intl.DateTimeFormat().resolvedOptions().timeZone || '当地'), "时间" /* 第八轮 D12（n4、m5）：创始人 2026-12-17「比北京晚多少小时不需要」，不写时差 */])}</p>
      )}
      {zone && (isToday || date !== localDay) && (
        <p className="zl-local">
          {/* 第八轮 D12（x7）：「北京时间 · 12月19日 · 和北京同一时间（设备所在地为12月18日）」读不通 → 「按北京时间排（你那边还是12月18日）」 */}
          {cnDay(date, true)[0]}，按{cityName(zone)}时间
          {isToday && differentDay && <span style={{ display: 'inline-block' }}>（你那边还是{cnDay(localDay, true)[0]}）</span>}
        </p>
      )}
      {differentDay && date === localDay && (
        <p className="zl-local">
          {cityName(chosenZone()!)}今天是{cnDay(clock.day, true)[0]}，这里排的是{cnDay(date, true)[0]}。
          <button type="button" className="zl-where" onClick={() => go(clock.day)}>看{cityName(chosenZone()!)}今天<span className="go" aria-hidden="true"> ›</span></button>
        </p>
      )}
      {!z && (error && netShow ? <p className="alm-state is-error" role="alert">{tidy(errText(error, '时辰'))}{!/超出/.test(errText(error, '')) && <button type="button" onClick={retryAll}>重试</button>}</p> : <p className="zl-lead">{tidy(error ? '连上网后自动显示。' : '正在排这一天的时辰…')}</p>)}
      {z && calm && <p className="zl-lead">{tidy(isOver(due!) ? '这会儿不用看时辰。' /* 考完了，不再说「照定好的时间去」（r06h-5） */ : `${isSecret(due!.name, due!.event) ? '' : due!.name}照定好的时间去，不用看时辰。`)}<button type="button" className="dj-inline" onClick={() => setClockOn(true)}>看时辰盘<span className="go" aria-hidden="true"> ›</span></button></p>}
      {z && !calm && (
        <>
          {/* 「凶」只是说办事别挑这个时辰（第四轮 H-22：字眼吓人）；第五轮 C-15、C-28：说清是通用时辰 */}
          <HourClock key={date} cut={cz} tap go={goZhi} hours={z.hours} far={farZhi} now={now} chong={new Map(off.map((o) => [o.zhi, o.who]))} caption={<small>{tidy(keys)}<Nw>点一格看原因。</Nw>{g.jie && preJie.length ? tidy(`${g.jie.at.startsWith('次日') ? `${isToday ? '明天' : '次日'}${g.jie.at.slice(2)}` : `${isToday ? '今天' : '这天'} ${g.jie.at}`} 交${g.jie.name}，那以前的时辰按上个月排，格里写「不算」，点开看好坏。`) : ''}</small>} />
          <dl className="zl-sum">
            {best.length > 0 ? <div className="is-ji"><dt>最好</dt><dd>{tidy([other ? '别的事挑' : word ?? '', showHours(best), g.level === '大吉' ? '' : `，${best.length > 1 ? '都是' : '是'}「${g.level}」`])}{((w) => w && <small>{tidy(`${w}。`)}</small>)(pickWhy(g, z.hours, offZhi, isToday ? clock.h : undefined))}{/* 要避开的只在「出远门」那行说一遍（32j-9） */}</dd></div>
              : !g.jh && <div><dt>平常办事</dt><dd>{gone ? tidy(`${gone}。`) : g.jie && preJie.length ? tidy('钟点不用挑，照原来的时间。') : '不用挑时辰，照常过。'}</dd></div>}
            {g.after && <div className="is-ji"><dt>交节以后</dt><dd>{tidy(jieAfterLabel(g.after).replace('，交节以后', ''), 6)}</dd></div>}
            {cz.length > 0 && <div><dt>理发</dt><dd>{tidy(['挑', showHours(cz), ...cz.flatMap((x) => ((w) => (w && w !== '你' ? [`，冲${w}，你能用`] : []))(off.find((o) => o.zhi === x)?.who))])}</dd></div>}
            {big?.zhis && <div><dt>{big.name}</dt><dd>{big.zhis.length ? tidy(farZone(big.id, date) || eventWhere(big.id) === 'local' ? `挑${bothClocks(clockSay(big.zhis).join('、'), big.id, date)}` /* 盘是这边的钟点，搬家单按国内时间定的写明两边（盲审 s19） */ : ['挑', showHours(big.zhis)]) : big.gone ? '今天的好时辰已过。' : '这天没有合适的时辰。'}</dd></div>}
            {big?.free && <div><dt>{big.name}</dt><dd><button type="button" className="dj-inline" onClick={() => { location.hash = `#/pick?e=${big.id}&m=${date.slice(0, 7)}&d=${date}`; }}>{withGo(`点开${big.name}看几点`)}</button></dd></div> /* 首屏说「搬家的钟点另看」，点下来得有个去处（盲审六 x06f-5） */}
            {/* 「走陆路」看不懂（第四轮 H-24）：坐车、开车、坐高铁都算 */}
            {/* 第五轮 H-44：出远门指出差、旅行、回老家，和平常出门分开说（H-45「最好」里有要避开的，见总评下好时辰一行，C-02） */}
            {z && <div><dt>出远门</dt><dd>{cutAfter(farSay(), '。').map((s) => <span key={s} style={{ display: 'block' }}>{tidy(s.split(/(行程定了的照常走|[子丑寅卯辰巳午未申酉戌亥]{2,4}时)/) /* 第十轮 p27-7、复审 g1-22：「寅卯时」「行程定了的照常走」不拆成两行 */.map((x, k) => (k % 2 ? <span key={k} className="alm-nw">{x}</span> : x)))}</span>) /* 宜不宜走、挑几点、避几点，一句一行（盲审七 y31m-3） */}</dd></div>}
          </dl>
          {isToday && clock.h >= 19 && date < MAX_DAY && <p className="zl-local">{tidy('时辰盘从今晚 23 点起算明天的子时。') /* 小六壬几点换日只在它自己那页说：App 首版里没有它（r06h-4） */}</p>/* 第十轮复测 p39-N2：晚上 9 点看子时写着「已过」，以为说的是今晚 */}
          {/* 第十轮 p02-5：盘上十二格已标好坏，字里只留「最好」的，其余收起，免得一样的钟点念两遍 */}
          {(bad.length > 0 || offNow.length > 0 || okRow) && (
            <Row head={okRow ? '也可以的、要避开的' : '要避开的时辰'}>
              <dl className="zl-sum">
                {okRow}
                {(bad.length > 0 || offNow.length > 0) && <div className="is-xiong"><dt>避开</dt><dd>{tidy([hourText(clockSay([...bad, ...offNow.map((o) => o.zhi)]).join('、')), ...(offNow.length ? ['。其中', ...offNow.flatMap((o, k) => [k ? '，' : '', <span key={o.zhi} className="alm-nw">{`${o.zhi}时冲${o.who}`}</span>]), '。'] : []), ...((c) => (c.length ? [`${offNow.length ? '' : '。'}理发不用避${c.join('、')}时。`] : []))(cz.filter((x) => bad.includes(x) || offNow.some((o) => o.zhi === x)))])}{/* 复审 g1-33：冲家里人的不塞进括号、不用分号，另起半句，「未时冲丈夫」整块不拆 */}</dd></div>}
              </dl>
            </Row>
          )}
          <Row head="这个盘怎么看"><p className="zl-note">{((h) => (!h ? '' : offZhi.has(h.zhi) ? squeeze(`${h.zhi}时每天都冲属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'[(ZHI.indexOf(h.zhi) + 6) % 12]}的，${noJob(homeNow(date), '上班、出门')}照常，只是别拿来签字、搬家。`) /* 夜班天天碰上的，说句宽心话（N10-2） */ : due && !isMemo(due) && /凶/.test(h.verdict) ? squeeze(`现在是${h.zhi}时（${h.verdict}）：定好的照定好的时间来，不用避。`) : /凶/.test(h.verdict) ? tidy(`现在是${h.zhi}时（${h.verdict}）：只是说办大事别挑这个时辰，${noJob(homeNow(date), '上班、出门')}这些平常事照常。`) : ''))(z.hours.find((h) => h.zhi === now && !preJie.includes(h.zhi)))}{offNow.some((o) => o.zhi !== now) ? `冲${[...new Set(offNow.flatMap((o) => o.who.split('、')))].join('、')}的已标出${bornKids(jia, date).some((k) => k.birth) ? '，孩子的没标' : ''}。` /* 盘上只看主事的人（复审 g1-9、盲审四 v13m-1） */ : ''}{tidy('平常办事看这个盘；搬家、结婚、开业、理发另有钟点，')}<span className="alm-nw">点那件事看。</span></p></Row>
          <Row head="每个时辰为什么" say="好在哪、不好在哪">
            <HourList at={date} hours={z.hours} cut={cz} chong={new Map(off.map((o) => [o.zhi, o.who]))} rec={((xs, left) => new Set(left.length ? left : xs))(...((xs) => [xs, xs.filter((x) => !(isToday && hourGone(x, clock.h)))] as const)(todayHoursPick(hoursFor(z.hours, jia).hours).pick.map((h) => h.zhi))) /* 过了的不替他展开（盲审七 y31m-30） */} />
            <details className="zl-hmore zl-why-basis">
              <summary>看依据</summary>
              <ul className="zl-explain">{HOUR_HELP.map((t) => <li key={t}>{tidy(t)}</li>)}</ul>
              {/* 协纪表、月将、阳贵阴贵这些推法再折一层，先只露白话（第三轮 C-15，n1） */}
              <p className="zl-src"><Books t="各时辰的出处：黄黑道据《协纪辨方书》卷七；各时宜忌据《选择》卷四「择时断例」；逐时神煞据《选择》卷三「天运星煞直时傍图」；时建、时破、八禄等吉凶据《协纪辨方书》卷七。" /></p>
              {z.sections.filter((x) => ['tianmen', 'wubuyu'].includes(x.id)).map((x) => <ZlItem key={x.id} s={x} />)}
              {/* 第十一轮：截路只是其中一条，写明整份名单看上面，不让人以为只避这两个时辰 */}
              {z.sections.filter((x) => x.id === 'jielu').map((x) => <ZlItem key={x.id} s={{ ...x, now: x.now.replace(/^走陆路出门避开(.*?)。$/, '$1是「截路空亡」，只管走陆路出远门') }} />)}
            </details>
            <FoldEnd />
          </Row>
        </>
      )}
    </section>
  );
}

/** 刚办完的那格写什么（别的写「办过了」）。 */
/** 日子多半是别人定的事：坏日子也不劝改天（第十轮复测 p01-N2；D-0037 Q7：考试照常去考，看病听医院安排）。 */
const DATED: Partial<Record<EventId, string>> = { kaoshi: '照常考', qiuyi: '照常去', yanke: '照常约' };
/**
 * 往后头一个能办的日子：八天一段，先看有没有吉的，再看「平」；都没有就接着看下一段，找到为止，最多半年
 * （第十一轮 r04-4、r16-3：只找三周，写「近期没有」，点进去却是 1 月 15 日次吉，差一天结论就反）。
 * at：undefined 还在取，null 半年内没有。from：从第几天看起。week：只看这八天，不往后找。
 */
const aheadKey = (today: string, from: string, e: EventId, jia: Jia) => `ahead:${today}:${from}:${e}:${certAhead(e)}:${JSON.stringify(jia)}${e === 'chuxing' ? `:${busyDays(today)}:${nowClock().h >= 20}` : ''}`;
export function useSoon(date: string, ids: EventId[], from = 1, week = false): { at: (id: EventId) => Near | null | undefined; failed: boolean; /** 没推的那个除夕，出远门、理发、签约也是好日子的 */ eve?: { d: string; ids: EventId[] } } {
  const [jia] = useJia();
  const now = nowClock(), today = now.day;
  const a = useOften(date, ids);
  // 除夕到初三不推；宝宝的事满月以前不推
  const kidFrom = new Map(KID_IDS.map((id) => [id, kidStart(id, jia, today)?.from ?? ''] as const));
  const can = (id: EventId, xs: NearDay[], hit = hitsZhi(id, today) /* 冲「你」那天不推签约、出远门（N24f-2） */) => xs.filter((x) => !(hit && dayGz(x.d)[1] === hit) && !(LITTLE.has(id) && noLittle(today, x.d, id)) && !yearEnd(id === 'chuxing' ? '' : id /* 除夕到初三只有清早能走，和选日子那张卡同一天（N18-B） */, x.d) && !(x.d < (kidFrom.get(id) ?? '')) && !((id === 'banjia' || id === 'anchuang') && x.d < moveFrom(today, id)));
  const days = (id: EventId): NearDay[] => can(id, a.ok!.days.map((d, k) => { const t = a.tierOn(id, k); return { d: d.date, ...t, ...(d.date === now.day && (now.h >= 20 || goneToday(id, t ?? {}, now.h)) ? { none: true } : {}) /* 过了钟点不说今天，和 goodDays 同一条（N03-1） */ }; }).slice(from));
  const eveOk = (id: EventId, d: string, t?: { tier: string; none?: unknown }) => (id === 'chuxing' || id === 'titou' || id === 'qiyue') && isEve(d) && !!t && /吉/.test(t.tier) && !t.none && dayGz(d)[1] !== hitsZhi(id, today) && !(LITTLE.has(id) && noLittle(today, d, id));
  const shyOf = (id: EventId) => cardBase(id, date).avoid; // 逢杨公忌这类的不先推，和选日子那张卡同一条
  const lack = a.ok ? ids.filter((id) => a.tierOn(id) && !nearBest(days(id))) : [];
  const key = lack.length && !week ? `soon:${date}:${JSON.stringify(oftenItems(jia, today, lack))}` : null;
  const far = useRemote<{ key: string; at: Partial<Record<EventId, Near>>; eve?: { d: string; ids: EventId[] } }>(key, async () => {
    const at: Partial<Record<EventId, Near>> = {};
    let eve: { d: string; ids: EventId[] } | undefined;
    const seen = new Map(lack.map((id) => [id, days(id)]));
    for (let n = 8; n < 184 && addDays(date, n) <= MAX_DAY; n += 8) {
      const left = oftenItems(jia, today, lack.filter((id) => !at[id]));
      if (!left.length) break;
      const r = await fetchOften(addDays(date, n), 8, left);
      for (const d of r.days) { const ok = left.flatMap(({ e }, i) => (eveOk(e, d.date, d.tiers[i]) ? [e] : [])); if (ok.length) eve ??= { d: d.date, ids: ok }; }
      left.forEach(({ e }, i) => { const xs = seen.get(e)!; xs.push(...can(e, r.days.map((d) => ({ d: d.date, ...d.tiers[i] })))); const g = nearBest(xs, shyOf(e)); if (g) at[e] = g; });
    }
    return { key: key!, at, eve };
  });
  // 搬家和「接着看」、选日子那张卡同一天：同一份预告（services/ahead.ts），取不到才用上面找的
  // 看明天、后天那页也照这一处，不然隔一晚「最近的一天」就换了（L02f-1）
  const mv = date >= today && ids.includes('banjia'), start = [moveFrom(today), date].sort()[1];
  const card = useRemote(mv ? aheadKey(today, start, 'banjia', jia) : null, () => aheadLate(today, 'banjia', jia, start));
  // 签约要对方上班的，也照那张卡：原来小格写周六、卡上写周一（34d-1）
  const qy = date >= today && ids.includes('qiyue');
  const deal = useRemote(qy ? aheadKey(today, date, 'qiyue', jia) : null, () => aheadLate(today, 'qiyue', jia, date));
  // 装修让开放假和冲家里人的，也照那张卡（N24g-4：首页写 1月1日，点进去最近 1月14日）
  const zx = date >= today && ids.includes('zhuangxiu');
  const reno = useRemote(zx ? aheadKey(today, date, 'zhuangxiu', jia) : null, () => aheadLate(today, 'zhuangxiu', jia, date));
  // 出远门跳过已经定了面试、签约的那天，能走的取最早，也照那张卡（32k-1：小格 5日、下面 23日、点进去又一天）
  const cx = date >= today && ids.includes('chuxing');
  const trip = useRemote(cx ? aheadKey(today, date, 'chuxing', jia) : null, () => aheadLate(today, 'chuxing', jia, date).then((x) => (x?.best?.after ? { d: x.best.d, t: x.best.t } /* 除夕那天下面另有一句 */ : x)));
  const cardOf = (id: EventId) => (id === 'chuxing' && cx ? trip : id === 'banjia' && mv ? card : id === 'qiyue' && qy ? deal : id === 'zhuangxiu' && zx ? reno : undefined);
  return { at: (id) => { const c = cardOf(id); return c?.data && (id === 'banjia' || !yearEnd(id, c.data.d)) /* 这个月只剩除夕的，不推除夕签合同 */ ? c.data : c?.loading && !c.data ? undefined : !a.ok ? undefined : nearBest(days(id), shyOf(id)) ?? (far.data?.key === key ? far.data!.at[id] ?? null : undefined); }, failed: !!far.error, eve: ((k) => { // 除夕就在这八天里的（32i-3：二月四日只说十四日，第二天就是上吉）
    const near = k === undefined || k < from ? [] : ids.filter((id) => eveOk(id, a.ok!.days[k].date, a.tierOn(id, k)));
    return near.length ? { d: a.ok!.days[k!].date, ids: near } : far.data?.key === key ? far.data!.eve : undefined;
  })(a.ok?.days.findIndex((d) => isEve(d.date))) };
}
/**
 * 「明天周五（圣诞节）：适合剪指甲」：和提醒、小组件同一句（services/digest.ts 那一份，照家里的情况改写）。填了我家的，等级按我家。
 * hol：明天这里放什么假，先说它（r02-7）。没取到的四秒后给「明天周五」。
 */
function useTomorrow(today: string, on: boolean, hol?: string, eve = false) {
  const tm = addDays(today, 1);
  const f = useMyLeaf(on && tm <= MAX_DAY ? tm : null);
  const shen = useShen(f?.lunarLabel ?? '');
  const [jia] = useJia(), tai = expecting(jia, tm) ? taishenTopOf(tm) : '';
  const [talk, setTalk] = useState<Talk>(), [slow, setSlow] = useState(navigator.onLine === false);
  useEffect(() => { if (!on) return; const t = setTimeout(() => setSlow(true), 4000); return () => clearTimeout(t); }, [on]);
  const head = `明天${cnDay(tm)[1]}`;
  const x = talk?.d === tm ? talk : undefined;
  if (!f || !x) return [f, setTalk, slow ? `${head}${((w) => w && `，${w}`)(hol || westOf(tm) || (f && (f.festival || f.jieqi || dayTip(f)?.t)) || '')}` /* 还没算好，也不只剩「明天 周六」半截（盲审五 w19m-6） */ : ''] as const; // 没算好先空着，不先出半句再补全（r32h）；四秒还没到的先写周几
  // 家里的事说整句，别的用小组件明天那行大字
  // 晚上说明天：换成今晚能动手备的（「车票、证件、充电器今晚装好」）；考试的撕页里已经说了（L01i-4）
  const due = dueOn(homeNow(today), tm), e = due?.event && due.event !== 'kaoshi' && !due.guest ? errandOf(due.name, due.event, due.sang) : undefined, tonight = (v: string) => (e && eve ? v.replace(e.day, e.eve) : v);
  const own = !!x.own, t = tonight(onDay(own ? ((v) => (eve ? v : memoEve(v, true) /* 白天首句说过了 */))((homeNow(today).days.some((v) => v.date === today) ? x.say : x.say.replace(/^今天有件你记下的事，/, '') /* 顶上那行刚说「明天有件你记下的事」（10i-2） */).replace(/^(按估的日子，)?今天是?|。$/g, '$1')) : x.t, '明天')).replace(/^后天(?!是|有|定)([^，。：]{2,8})，/, '$1前一天，') /* 「明天周五：后天搬家」要想一下从哪天数（盲审六 x06f-11） */;
  // 放假、节日、初一十五、神诞先写（p20-N3）；初一十五前一天要备拜神（L04-B）：九点前上面那行（ShenLine）说，九点后它不出，由这里说
  const bai = /(初一|十五)$/.exec(f.lunarLabel)?.[1];
  // 有节日的只留节日，神诞不和它并排（N04-11）；和后面那件小事分成两句（N03-15）
  const fest = [own ? '' : hol || westOf(tm) || (tm.endsWith('-01-01') ? '元旦' : '') /* 碰上腊八也写（盲审六 x29m-3） */ /* 头七不挂在圣诞节后头（N26f-5） */, f.festival || f.jieqi, bai].filter((n, i, a): n is string => !!n && !t.startsWith(n) && !a.slice(0, i).some((m) => !!m && (m.startsWith(n) || n.startsWith(m))) /* 「端午节，端午」（盲审三 t29m） */).slice(0, 2);
  const notes = fest.length || own || !shen[0] || t.startsWith(shen[0]) ? fest : [shen[0]];
  return [f, setTalk, `${head}${notes.length ? `，${notes.join('，')}${bai && !own && eve ? '，' : '。'}` : t.includes('：') ? '，' /* 两个冒号叠着念不顺（N07-J） */ : '：'}${bai && !own && eve ? `${notes.includes(bai) ? '' : bai}拜神、上香、吃斋的先备好；` : ''}${t}${tai && !t.includes('胎神') ? `。${tai}` : '' /* 晚上才有空看的，想知道明天哪儿别动（r40-新3） */}`] as const;
}
/** 不是生病去的：打疫苗、体检、产检、洗牙，办完不叫人养着（N22-3）。 */
const WELL = /疫苗|接种|针|体检|产检|检查|复查|洗牙|配镜|验光/;
/** 真去看病的一天一句，最多三天；理发洗头要不要先放着另看 homeLine.ts healing。 */
const CARE3 = ['这两天好好养着。', '药按时吃，别急着忙。', '好些了没？没见好就再去问问。']; // 首页不写看病、手术（N23g-1）
/** 看病、手术、丧事办完，说一句就收，不接着催下一回（D-0042 第二节第 2 条，r10-5）。手术的说半个月，约了复查的也留着（10-J）。 */
export function afterCare(today: string): string {
  const sang = EVENT_LIST.filter((e) => isSang(e.label) && !AHEAD.includes(e.id)).map((e) => eventState(e.id, today)).some((s) => s.last && s.rest && daysTo(today, s.last) <= 7);
  if (sang) return '这几天辛苦了，好好歇一歇。';
  const n = healing(today);
  if (n && /术$/.test(n)) return `这阵子${/眼|近视|视力|白内障/.test(n) ? '眼睛别进水' : '伤口别沾水'}，哪天能洗头问医院。`;
  const last = eventState('qiuyi', today).last;
  return last && !comingDates('').some((x) => x.event === 'qiuyi' && x.date === last && WELL.test(x.name)) ? CARE3[Math.max(0, daysTo(today, last) - 1)] ?? '' : '';
}
/** 办完这几天，首屏说一句；看病的接一个「约了下回，记一下」（r10-C；写成一句话，不和别的问话挤）。 */
function CareLine({ today, onPick }: { today: string; onPick: (e: EventId, date?: string) => void }) {
  usePicked();
  const care = afterCare(today), op = care ? undefined : fuDue(today); // 术后复查还没约的留一行（10g-B），哪几天留和手机提醒同一处判断；首页不写是什么事
  return <>{op && <p className="leaf-extra"><a href={`#/wode?fu=${op.date}`}>{withGo('你记下的事，后面还有一样要记')}</a></p>}{care && <p className="leaf-extra">{tidy(care)}{!/^这几天/.test(care) && !eventState('qiuyi', today).next && <button type="button" className="dj-inline" onClick={() => { keepSaid('qiuyi', '', '复查'); onPick('qiuyi', ''); }}>约了下回，记一下<span className="go" aria-hidden="true"> ›</span></button>}</p>}<AskFest today={today} /></>;
}
const RoundLine = lazyRetry(() => import('./Nexts').then((m) => m.RoundDay), '下回哪天', <></>);
/** 常做的事（钓鱼、约饭）下回正好是这天的，首句底下接着说（39j-1）；没有这样的事，连那块代码都不取。 */
const RoundSay = ({ date, today }: { date: string; today: string }) => { usePicked(); const [on] = useState(() => openRounds(today).length > 0); return on && date >= today && daysTo(date, today) < 2 ? <RoundLine key={date} date={date} today={today} className="leaf-extra" /> : null; };
/** 隔够了该再办的（理发三周多）：「上次 12月27日剪的，这周六（1月23日）合适」。 */
const DUE_SAY: Partial<Record<EventId, string>> = { titou: '剪的' };
/**
 * 明天怎么样、接着上次看（第十轮 p39-1）。say 是 useTomorrow 那一句；up：晚上 9 点以后明天那块已在最上面，这里不再说。
 */
function Ahead({ today, say, up, onDay, onPick, children }: { today: string; say: string; up: boolean; onDay: (d: string) => void; onPick: (e: EventId, date?: string) => void; /** 往后几天，排在明天下面 */ children?: ReactNode }) {
  useOpen(today); // 定了日子、点了「换好了」都跟着重画
  const [jia] = useJia();
  const [go, setGo] = useState(false);
  useEffect(() => afterFirstView(() => setGo(true)), []);
  const last = following(today);
  const st = last && eventState(last, today);
  // 常做的事上回办完没定下回的，留一行，点开就能定（39i-1）
  const open = openRounds(today), rounds = useRounds(today, go);
  const all = heldDates(today), held = all.filter((x) => !x.now /* 正问着的，最上面那行在说 */), cert = (x: { event: EventId; name: string }) => (x.event === 'jiaqu' && x.name === '领证' ? '领证' : x.event);
  // 今天农历几号（和下面那行同一份）：过年前后不推开业；腊月十五以后这一格让给过年安排（N02-6）
  const moons = useRemote(go ? `moon:${today}` : null, digest).data;
  const lunar = moons?.find((x: DigestDay) => x.d === today)?.l;
  const nian = !!lunar && (/^正月(初|十[一二三四五]$)/.test(lunar) || /^腊月(十[五六七八九]|二十|廿|三十)/.test(lunar));
  // 定了的、刚办完的不接着推（r02-1、L03-4、r16-7）
  const on = last && lunar && !nian && !(last === 'kaiye' && /^[正腊]月/.test(lunar)) && last !== 'jisi' /* 初一、十五拜神不用挑日子（N05-9） */ && last !== 'jizao' /* 送灶的日子是定的，不推别的天（r18-30-1） */ && !(last === 'anchuang' && eventState('jiaqu', today).next) /* 婚礼的安床从婚礼那张卡挑（N04-5） */ && !st!.next && !st!.rest && !st!.due && !openDates(today).some((x) => x.sheet === last) /* 日课单上定了的，不再推别的天（盲审六 x07m-4） */ && !open.some((x) => x.event === last) && !isSang(labelOf(last)) && !all.some((x) => cert(x) === (certAhead(last) ? '领证' : last)) ? last : undefined;
  // 挑过没定的大事一直留着（14g-C），放着那天的上面已经有一行；领证、婚礼各算各的
  const look = held.length > 1 ? undefined : bigLooks(today).find(([k]) => k !== (on && (certAhead(on) ? '领证' : on)) && !all.some((x) => cert(x) === k) && !(k === 'jiaqu' && readAsk().nowed === 'x')
    && !comingDates('').some((x) => cert({ event: (x.event ?? x.sheet)!, name: x.name }) === k && (x.date >= today || daysTo(today, x.date) < 90)));
  useEffect(() => { if (on) markFollow(on, today); }, [on, today]);
  const due = (Object.keys(DUE_SAY) as EventId[]).find((e) => eventState(e, today).due);
  // 看过「我家九宫格」的：这个月头朝哪睡、坐着朝哪（r17i）；换月那天在最上面说（PickedDays.tsx 的 useTurn），点过「换好了」才回到这里
  const turned = readAsk()[TURN] === today;
  const jia9 = useRemote(go && localStorage.getItem('huangli.wojia') ? `wojia:${today}:${turned}:${JSON.stringify(jia)}` : null, () => import('../services/wojia').then((m) => (!turned && m.turnLine(today) ? '' : m.monthLine(today)))).data;
  const tm = addDays(today, 1);
  // 第十一轮 r13-5、r23-2：宝宝的事从满月（百日）那天起找，不推一个不能办的日子
  const kid = on && KID_EVENTS.has(on) ? kidStart(on, jia, today) : undefined;
  // 刚开工装修的，搬家从两个月后找起，不推一个还没装完的日子（N24-7）
  const zx = on === 'banjia' || on === 'anchuang' ? moveFrom(today, on) : '';
  const start = kid ? [kid.from, today].sort()[1] : zx > today ? zx : today;
  // 推哪天和点进去那张卡同一份预告（services/ahead.ts，P 组 r14-2）
  const s = useRemote(go && on && !kid?.late /* 过了预产期没生的，不推哪天 */ ? aheadKey(today, start, on, jia) : null, () => aheadLate(today, on!, jia, start)).data;
  const hid = !!on && isSecret(labelOf(on), on), name = on && (hid ? '上次那件' /* 求子、看病不写在首页上（N23g-1） */ : certAhead(on) ? '领证' : short(on));
  // 大事翻到哪个月就接着看哪个月（N25f-5：看的是十月的婚期，它推八天后结婚）；搜拜太岁带到二月的，不推立春前的（r24i-6）
  const mth = on && ['jiaqu', 'dinghun', 'banjia', 'kaiye', 'zhuangxiu', 'qifu'].includes(on) && lastMonth() > today.slice(0, 7) ? lastMonth() : '';
  const d = useSoon(today, go && due ? [due] : [], 0).at(due!);
  // 第十一轮 r05-2：下一个初一、十五是哪天（和提醒、小组件同一份）
  const moon = moons?.find((x: DigestDay) => x.d >= tm && /(初一|十五)$/.test(x.l));
  const dayOf = (x: string) => (x === today ? '今天' : `${yearOf(x, today)}${cnDay(x)[0].slice(5)}（${cnDay(x)[1]}）`);
  // 头上那几个字加粗，和「明天对你」那几行对得上（2026-12-23）
  const To = ({ onClick, children }: { onClick: () => void; children: string }) => { const b = /^(明天(?=.)|下个初一十五：|(?:接着看|下回)[^：]{1,12}：|[^：]{1,12}先放着：|先放着的那件：)/.exec(children)?.[0] ?? ''; return <button type="button" onClick={onClick}>{b && <b>{b.replace(/：$/, '') /* 加粗的行头后面空半格就分开了，不再带冒号（和「明天对你」「往后几天」一样） */}</b>}{b.endsWith('：') && <span className="sr">：</span> /* 读屏、复制照旧有这个停顿 */}{((s, i = s.indexOf('，') + 1) => (i && i < 6 ? <><Nw>{s.slice(0, i)}</Nw>{withGo(s.slice(i))}</> /* 「腊月初一，」太短不过断词，窄屏会拆开 */ : withGo(s)))(children.slice(b.length))}</button>; };
  return (
    <div className="leaf-ahead go-rows">
      {!up && To({ onClick: () => onDay(tm), children: say || '明天' })}
      {jia9 && <button type="button" onClick={() => { location.hash = '#/tuisuan/wojia'; }}><b>这个月家里</b><span className="sr">：</span>{withGo(jia9.replace('头朝', '头\u2060朝') /* 大字时不拆在「头」后面 */)}</button>}
      {children}
      {due && d && To({ onClick: () => onPick(due, d.d), children: `上次 ${cnDay(eventState(due, today).last!)[0].slice(5)}${due === 'titou' ? cutDid(eventState(due, today).name) /* r25f-3、r01f-3 */ : DUE_SAY[due]}，${dayOf(d.d)}合适` })}
      {rounds?.filter((x) => !(x.event === 'titou' && due) && !(x.event !== 'titou' && !x.hid && x.date === (up ? tm : today)) /* 上面首句底下已经说了 */ && !all.some((v) => v.event === x.event)).slice(0, 2).map((x) => <Fragment key={x.event}>{To({ onClick: () => { location.hash = x.hash; }, children: `下回${x.hid ? '那件事' : x.name}：${x.date === today ? x.say.replace(/^.*?）/, '今天') : x.say}` })}</Fragment>)}
      {moon && moon.d !== tm /* 明天就是的，「明天」那行已说 */ && To({ onClick: () => onDay(moon.d), children: `下个初一十五：${moon.l}，${cnDay(moon.d, true).join('（')}）` })}
      {held.slice(0, 2).map((x) => <Fragment key={x.hash}>{To({ onClick: () => { location.hash = x.hash; }, children: `${isSecret(x.name, x.event) ? '先放着的那件' : `${x.name}先放着`}：${dayOf(x.date)}` })}</Fragment>)}
      {look && To({ onClick: () => { location.hash = `#/pick?e=${look[0] === '领证' ? 'jiaqu' : look[0]}&m=${look[1]}${look[0] === '领证' ? '&lz=1' : look[0] === 'jiaqu' ? '&lz=0' : ''}`; }, children: `接着看${look[0] === '领证' ? '领证' : look[0] === 'jiaqu' ? '婚礼' : short(look[0] as EventId)}：${yearOf(`${look[1]}-01`, today)}${Number(look[1].slice(5))}月` })}
      {on && mth ? To({ onClick: () => { location.hash = `#/pick?e=${on}&m=${mth}`; }, children: `接着看${name}：${yearOf(`${mth}-01`, today)}${Number(mth.slice(5))}月` }) : on && To({ onClick: () => onPick(on, s?.d), children: (on === 'kaoshi' && name === '面试' ? '哪天面试？记下来' : hid && WHICH_DAY[on] ? '上次看的那件，哪天去？记下来' : WHICH_DAY[on]) ?? (s ? `接着看${name}${zx && start > today ? `，按装修${workText(workDays())}算` : ''}：${s.best ? nearSay(s, dayOf) : `${nearSay(s, dayOf)}${isEve(s.d) ? '，' : ''}${s.t}`}${s.over ? `；${dayOf(s.over.d)}${s.over.t}，逢老讲究` : ''}` : `接着看${name}的日子`) })}
    </div>
  );
}

/**
 * 最近的好日子：只说他自己要办的（r14-8：没搬家的人天天看见「搬家」）——自己挑进常看的，婚礼快到了的接安床；定了的、刚办完的不说。上次点的那件，上面「接着看」已说，不再另挑一天（N24g-4）。
 */
function NextGood({ date, onPick, ids, own }: { date: string; onPick: (e: EventId, date?: string) => void; ids: EventId[]; /** 常看是他自己挑的 */ own: boolean }) {
  usePicked();
  const today = nowClock().day;
  const jq = eventState('jiaqu', today);
  const wed = jq.name === '领证' && (!!jq.next || jq.rest) && readAsk().nowed !== 'x' /* 说了不办婚礼（r15-N7） */;
  const mine = [...new Set<EventId>([...(wed || jq.name === '领证' ? [] /* 这里只看七天，办婚礼来不及（p13d-4） */ : jq.next && daysTo(jq.next, today) <= 30 ? ['anchuang'] as EventId[] /* 婚礼定了、快到了才说安床（r14-F、N04-5） */ : []), ...(own ? ids.filter((id) => id !== following(today)) : [])])].filter((id) => { const x = eventState(id, today); return !KID_EVENTS.has(id) /* 宝宝的事从满月起找，只在「接着看」说（L05-B） */ && ((wed && id === 'jiaqu') || (!x.next && !x.rest && !(id === 'titou' && homeNow(today).sad?.(date)))); });
  const { ok, tierOn } = useOften(date, mine), soon = useSoon(date, mine, 1, true);
  if (!ok) return null;
  // 第十轮：几件都不宜的日子，常看那一排已直接写最近的好日子，不再说第二遍
  if (mine.every((id) => ids.includes(id) && (/凶/.test(tierOn(id)?.tier ?? '') || !!tierOn(id)?.none))) return null;
  const next = mine.flatMap((id) => {
    const t0 = tierOn(id);
    if (!t0 || GOOD.has(t0.tier)) return [];
    const x = soon.at(id), d = !x ? '' : GOOD.has(x.t) ? x.d : x.best && GOOD.has(x.best.t) ? x.best.d : '';
    return d && d <= addDays(date, 7) ? [{ id, d }] : [];
  });
  if (!next.length) return null;
  return (
    <div className="go-rows">
      {next.map(({ id, d }) => <button key={id} type="button" onClick={() => onPick(id, d)}><b>{short(id)}</b>最近的好日子是 {withGo(`${cnDay(d, true).join('（')}）`) /* 折行折在日子前面 */}</button>)}
    </div>
  );
}

/**
 * 今天的老讲究（1.33）：冲煞、彭祖百忌、方位、胎神、纳音、节候，再到吉神凶神、各书的老说法、今年、怎么算。一行一件，先给一句短的，点开看全的。
 * 节日、节气当天「节俗」排第一行（第三轮 H-05）；胎神不勾「家有孕妇」也有一行（D-0023 第 10 点 H-10），勾了另放到首屏。
 */
export function TodayLore({ date, z, home, tz, onJia }: { date: string; z: AlmanacZiliao | null; home: Home; tz: string; onJia: () => void }) {
  const isToday = date === nowClock().day, day = isToday ? '今天' : '这天';
  const [asksOpen, setAsksOpen] = useState(false);
  const [jia] = useJia();
  const leaf = useLeaf(date).data, f = leaf?.date === date ? leaf : null;
  const by = (id: string) => z?.sections.find((s) => s.id === id);
  const items = (ids: string[]) => ids.map(by).filter(Boolean).map((s) => <ZlItem key={s!.id} s={s!} />);
  // 从首屏财神那行、选日子搜「财位」点过来的：方位那行打开，停在那里（第十轮回归 p04）
  const ready = !!z;
  useEffect(() => {
    const at = () => {
      if (!ready || !/[?&]to=fang/.test(location.hash)) return;
      land(toFang);
      history.replaceState(history.state, '', '#/today');
    };
    at();
    window.addEventListener('hashchange', at);
    return () => window.removeEventListener('hashchange', at);
  }, [ready]);
  // 节俗：首句已说过的不再说（2026-12-17）；家里头一年有白事的，过年从简
  const mourn = mournYear(date), js = by('jiesu'), folk = js && !notMyZao(home, f?.lunarLabel ?? '') ? jiesuRest(js.rows, f ? [f.festival ?? '', f.jieqi ?? ''] : [], mourn) : '';
  const kai = js && f && /开市|开张|迎财神/.test(js.now) && (f.ji.includes('诸事不宜') || laoJi(f.ji)) ? `今年这天${laoJi(f.ji) ? `逢${laoJi(f.ji)}` : '大事多半不宜'}，开市讲究的另挑日子（看「选日子」里的开业开张）。` : '';
  const low = f && folkLow(home, f.lunarLabel) ? folkLead(f.lunarLabel) : '', jiesu = [folk && (mourn ? folk : js!.now), folk && !/^圣诞节|过年从简/.test(folk) && '这是通行的说法，各地不一。' /* D-0047 第 152 条 */, kai, low].filter(Boolean).join('');
  const fang = by('fangwei'), step = fang?.step, fw = z && fangOf(z, f?.sha ?? '');
  const taishen = by('taishen'), preg = expecting(jia, date), ts = taishen && taishenSay(taishen.now, day);
  const both = (t: { day: string; month: string }) => `${t.day.replace('，别处照常', '')}。${t.month}，别处照常。`; // 这个月在哪也说，不然「别处照常」是错的（盲审六 x49f-1）
  const nayin = by('nayin'), shen = by('shensha');
  // 撕页下的金符九星、旺相收到「其他老说法」（第三轮 H-01、A-04），数据取撕页（已在本机缓存）
  // 晚上 8 点以后明天的财神方也写
  const now = nowClock(), md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
  const next = date === now.day && now.h >= 20 && date < MAX_DAY ? addDays(date, 1) : '', nextCai = next && caiFang(next);
  // 第五轮 H-02：凶星先说白话「办这几件大事不吉，只作参考」，「一年内家人有灾」这类原话收进「看依据」
  const st = f?.star ? starPlain(f.star) : null, soft = st && st.good === false ? st.text.match(/^古书说(.+?)碰上它/)?.[1] : '';
  const jinfu = st && { id: 'jinfu', title: '金符九星', now: soft ? `${st.name}值日，古书说办大事不吉。` /* 通读 A34：几件事列在看依据里，不说两遍 */ : `${st.name}值日${st.text ? `：${st.text}` : ''}。`, rows: [['这天', f!.star], ...(soft ? [['古书说', `${st.text}。`]] : [])] as [string, string][], src: '《玉匣记》金符经九星值日' };
  const wang = f?.wangxiang && { id: 'wangxiang', title: '旺相', now: explainWangxiang(f.wangxiang) || f.wangxiang, rows: [['这天', f.wangxiang]] as [string, string][], src: '' };
  const zhu = by('zhuyue');
  const eclipse = f?.eclipse && !/看不见）$/.test(f.eclipse) ? `，${f.eclipse.replace(/（.*$/, '')}` : '';
  return (
    <section className="today-ziliao today-lore" aria-labelledby="today-lore-h">
      <h2 id="today-lore-h">{day}的老讲究</h2>
      {jiesu && ((say) => <Row id="lore-jiesu" head="节俗" say={say}><p>{tidy((jiesu.startsWith(say) && jiesu.slice(say.length + 1)) || jiesu) /* 行头说过的半句，点开不再说一遍（过年从简） */}</p></Row>)((folk || jiesu).split(/[，；。]/)[0])}
      {f && <Row head="冲煞" say={`冲${f.chong}，煞${f.sha}`}><p>{explainChongSha(f.chong, f.chongGanzhi, f.sha, gzYearOf(date, f.yearGanzhi), f.ganzhi).split(/(?=为什么：|不吉的方位)/).map((s, i) => <Fragment key={i}>{i > 0 && <br />}{tidy(s)}</Fragment>) /* 九行一整段，分三句起行（盲审六 x31m-9） */}</p></Row>}
      {/* 第六轮 H-35：先说白话，吓人的原句点开才有 */}
      {f && ((xs) => <Row head="彭祖百忌" say={`${xs[0]}${yinFolk(f) /* 同选日子页（AlmanacLeaf） */}`}><p>{tidy(`口诀原话：${f.pengzu}${pengzuZhi(f.ganzhi) ? `；${pengzuZhi(f.ganzhi)}` : ''}。${xs.slice(1).join('。')}`)}</p></Row>)(explainPengzu(f.ganzhi).split('。'))}
      {fang && <ZlItem id="lore-fang" s={fang} say={fw ? `求财朝哪坐，出门${step ? '先朝哪走' : '不挑方向'}` /* 财神、喜神在哪一方，日子牌上那行已写，这里不再抄一遍（000-4） */ : undefined}
        lead={fw && <>{next && `今天 ${md(date)}：`}求财的事，坐下时面朝{fw.cai}（财神）{step ? '；' : '。'}{step && `见人、办喜事，出门先朝${step.to}走几步（${step.by}${step.by === '财神' ? `；喜神在${fw.xi}，${day}书上另说不宜往那边走，所以改朝财神` : ''}）。`}{!step && `出门不用挑方向：${fw.xi === fw.cai ? '喜神也在这边' : `财神这边、喜神那边（${fw.xi}）`}，${day}书上都说不宜往。` /* 标题问了就答，不空着（盲审五 w24m-3） */}{/* 第十一轮 r27-3：喜神方那天书上说不宜往的换财神方，两边都不宜就不指哪边，和「出行看日子」同一份 */}{fw.clash && [fw.cai, step?.to].includes(fw.clash) ? `${fw.clash}${day}也是煞方，只管出门头几步，不用整天往那边去。` : ''}{next && `明天 ${md(next)}财神${nextCai === fw.cai ? '还在' : '换到'}${nextCai}。` /* 晚上头一屏说的是明天，两天都写，不会点进来是另一个方向（p04h-1） */}</> /* 第十轮 p04-3、p27-2：写明是面朝哪边；和煞方同一方的说清只管头几步 */}
        tail={fw && <CompassGo title="罗盘" aims={fangAims(z!)}>打开罗盘找方向</CompassGo>} />}
      {/* 胎神占方（D-0019 第 13 条）：只作提醒，不影响宜忌。第十轮 p14-5：先说家里能不能动，旧物说明没有就不用管；医学那句同官网 */}
      {taishen && <ZlItem id="lore-tai" s={taishen} say={preg && ts ? '今天、这个月要避什么' /* 在哪，日子牌头一句说过了 */ : `${ts ? /胎神(在[^：，]+)/.exec(ts.day)?.[1] ?? '' : taishenOnly(taishen.now).replace(/。$/, '')}${preg ? '' : '（家有孕妇才看）'}`} lead={preg ? (ts ? `${both(ts)}${ts.old}没有医学依据，孕期身体上的事听医生的。` : taishenOnly(taishen.now)) : ts ? both(ts) : taishenOnly(taishen.now)} tail={<p><PregCheck onJia={onJia} /></p>} />}
      {nayin && <ZlItem id="lore-nayin" s={nayin} say={/纳音「(.+?)」/.exec(nayin.now)?.[1]} lead={nayin.now} flat />}
      {f?.wu && <Row open={overseas() || undefined /* 在国外的，哪天做冬、交节是当地几点直接摊开（O-01、O-04） */} head={f.wu.k ? `古书里的${f.wu.k}` /* 过节、交节气那天和前两天换成古书里的一句 */ : '节候'} say={f.wu.k ? <><Nw>{/《[^》]+》/.exec(f.wu.say)?.[0] ?? ''}</Nw>{tidy(eclipse)}</> : `${f.wu.say.split('：')[0]}${eclipse}`}><p>{tidy(f.wu.say)}{f.wu.k && <><a className="dj-inline" href={`#/dianji/jie?k=${encodeURIComponent(f.wu.k)}`}>{withGo('看几部书的原话')}</a><br /></>}{tidy(`${f.wu.k ? '' : '五天一候，三候是一个节气。'}${folkYear(f)}`)}</p><JieLines f={f} short /></Row>}
      {f?.wu?.hou && <Row head="节候" say={f.wu.hou.split('：')[0]}><p>{tidy(`${f.wu.hou}五天一候，三候是一个节气。`)}</p></Row> /* 换成古书那句的几天，第几候照样看得到（盲审六 x49f-6） */}
      {/* 第五轮 H-43：名单里劫煞、月德合这类有白话的，在说明里逐个说一句 */}
      {shen && (() => {
        const gl = shen.rows.flatMap(([, v]) => v.split('、')).map((n) => [n, shenPlain(n)]).filter(([, g]) => g).map(([n, g]) => `${n}：${g}`);
        // 没有凶神、撕页却说大事不宜的，补一句是逢了什么（r10-12）
        const lj = f && /没有凶神/.test(shen.now) ? laoJi(f.ji) || (f.ji.includes('诸事不宜') ? '大事多半不宜的日子' : '') : '';
        return <ZlItem s={shen} tail={gl.length > 0 && <ul className="zl-explain">{gl.map((g) => <li key={g}>{tidy(g)}</li>)}</ul> /* 一个名字一行，找得到（盲审六 x31m-9） */} say={shen.now.replace(/^(值日的|这天)|。$/g, '')} lead={lj && `大事仍不宜，是因为逢${lj}。`} flat />;
      })()}
      {z && <Row head="各书的老说法" say="九星、星宿、旺相">
        {/* 各书各说，和上面的宜忌、黄黑道常不一致（第三轮 A-03）；原话吓人的先打招呼（第四轮 H-07） */}
        <p className="zl-explain">{tidy('几部古书各说各的，好坏常不一致；原话口气重，不是说这天会出事。')}</p>
        {((s) => s && <ZlItem s={s} say={s.rows.map(([k, v]) => `${k[0]}${v.slice(0, 2)}`).join('、')} lead={s.now} />)(by('zibai')) /* 翻通书的先看几白入中（盲审七 y49m-10） */}
        {jinfu && <ZlItem s={jinfu} />}
        {items(['qinxing', 'baoyi'])}
        {wang && <ZlItem s={wang} say="这天的天干强不强" lead={wang.now} /> /* 行头只留一行（盲审七 y31m-31） */}
        {/* 第六轮 H-42：「凶，宜回避」先说是老说法 */}
        {zhu && <ZlItem s={{ ...zhu, now: zhu.now.replace(/，?凶，宜回避/, '，老说法算凶、宜回避') }} />}
        <FoldEnd />
      </Row>}
      {z && <Row head={isToday ? '今年' : '这一年'} say="年景诗、气候、古年名"><p className="zl-explain">{tidy(`老书的说法，原话口气重，不是说${isToday ? '今年' : '那一年'}会这样。`)}</p>{items(['dimu', 'yunqi', 'suiming'])}<p><a className="dj-inline" href="#/tuisuan/nianjing">{withGo('春牛、几龙治水')}</a></p></Row>}
      <details className="zl-item" onToggle={(e) => { if (e.currentTarget.open) setAsksOpen(true); }}>
        <summary><b>常问的</b>{tidy('冲了怎么办、几部书听谁的')}</summary>
        {asksOpen && <AsksChunk />}
      </details>
      <Row head="日期、时辰怎么算">
        <ul className="zl-explain">
          <li>{tidy(`${chosenZone() ? `今天是哪天，按你选的${cityName(chosenZone()!)}时间算` /* 选了办事地的不按手机（盲审 s18） */ : TIME_BASIS.civilDate.replace(/。$/, '')}（你的设备按${((c) => (/[A-Za-z]/.test(c) ? '当地' : c))(cityName(tz))}时间）。` /* 第二十轮 L9：不出英文时区代码 */)}</li>
          <li>{tidy(whereCn() ? '农历日期、节气、交节时刻和时辰都按北京时间算。' : chosenZone() ? `农历、节气按北京日期，时辰和交节按${cityName(chosenZone()!)}时间。出生时刻仍按出生地填写。` : TIME_BASIS.lunar.replace(/出生时刻照出生地.*$/, ''))}</li>
          <li>{tidy(TIME_BASIS.monthBuild)}</li>
          <li>{tidy(TIME_BASIS.lunarDayRules)}</li>
          <li>{tidy(TIME_BASIS.supported)}</li>
          <li>{tidy('干支、农历、节气是历法；宜忌、冲煞是传统择日的说法。')}</li>
        </ul>
      </Row>
    </section>
  );
}

/**
 * 分享这一天（第二轮试用 n1、n2：今日卡最适合发给家人）：竖图（日期、农历、总评、宜、忌、好时辰、品牌网址），或复制文字。
 * 宜忌用通用的（第三轮 H-04②：转给亲戚看到的一样；按你家另算的那一行不进分享）。好时辰与页面「最好」同一挑法（share.ts todayHoursLine）。
 * 按钮叫「分享图片」「复制文字」（第三轮 E-07）；放在撕页下面，不放时辰卡里（n4）。
 */
/** 今天挑的是第几句（「换一句」）：图、文字、上下两个按钮发出去的是同一句。 */
const saidAt = new Map<string, number>();
/** next：晚上 9 点以后没人发「今天」了，一律发明天的，旁边留一颗「发今天的」（N11f-6、N25g-1）；朋友发来的那天照发那天。 */
export function TodayShare({ date: today, zr, next, pic }: { /** 首页「今天的圣诞图 ›」点的也是这张 */ pic: { current?: (look?: number) => Promise<File | null> }; date: string; zr: Pick<ReturnType<typeof useRemote<AlmanacZiliao>>, 'data' | 'loading'>; next?: Pick<ReturnType<typeof useRemote<AlmanacZiliao>>, 'data' | 'loading'> }) {
  const [stay, setStay] = useState(false), late = !!next && !stay, date = late ? addDays(today, 1) : today, src = late ? next : zr, z = src.data?.date === date ? src.data : null;
  // 分享的宜忌用通用的，和页面上一样，转给亲戚看到的一样（第三轮 H-04②）；胎神只在勾了「家有孕妇」时带（D-0021 第 23 点）
  const [jia] = useJia();
  const sec = (id: string) => (id === 'taishen' && !expecting(jia, date) ? undefined : z?.sections.find((s) => s.id === id)?.now);
  // 方位（喜神、财神）也带上（第四轮 E-33）；按钮与选日子同一套（第四轮 E-25、E-27）
  // 第五轮 E-39：节俗、交节时刻；E-22：复制文字带这一天的链接（图上仍印品牌网址）
  // 第七轮 J10、J9：宜、总评按页面上同一份等级（宜栏旁「按这件事合看：凶」的不进分享的「宜」）；好时辰和首屏同一组（J6 去掉冲主事人的）
  // 发出去是给别人看的，一律照大家的算，不带自己家的生日（30 天验收 N13f-1）；只说自己的另有「今天对我」那张
  // 只看那一天，不看现在几点：好钟点过了、晚上了，发的还是那天的宜忌，中午发和晚上发一字不差（N25g-1）
  // ts：哪几件小事白天没有能用的时辰、出行逢不逢归忌（fix15 T5），照大家的算
  const args = async () => { const [f, ts] = await Promise.all([fetchLeaf(date), fetchOften(date, 1, [...SMALL_IDS, 'chuxing' as const].map((e) => ({ e }))).then((r) => r.days[0]?.tiers ?? [], () => [])]), says = await import('../services/talk').then((m) => m.shareSays(f, f.tiers), () => [{ say: '', tp: '' }]), { say, tp } = says[(saidAt.get(date) ?? 0) % says.length]; const jj = (await import('../domain/jiaojie').catch(() => null))?.jiaojieOf(date, true) ?? '', two = f.festival === '除夕' ? await import('../services/abroad').then((m) => m.eveShare(date), () => '') : '', hol = await import('../domain/holidayTables').then((m) => m.publishedHoliday(date, holidayDefault() || 'cn')?.name ?? '', () => ''); return { more: says.length > 1 && say, data: [f, z?.hours, sec('taishen'), false, z?.sections.find((s) => s.id === 'fangwei')?.step?.by === '喜神' ? sec('fangwei') : sec('fangwei')?.replace(/^喜神[^，]+，/, '') /* 和卡面一样，不宜往的不写 */, { night: SMALL_IDS.filter((_, i) => ts[i]?.none), say, ...(two ? { two } : {}), ...(/^(国庆[节日]|劳动节)$/.test(hol) ? { hol } : {}), okTail: f.jieqi && jj && overseas(Date.parse(`${date}T12:00:00Z`)) && !chosenZone() ? '（按当地钟点，交节以后的时辰能用）' : '' /* 第九轮回归 k22-R5：同页面总评 */, wg: ts[SMALL_IDS.length]?.wg, jiesu: ((js) => (js ? jiesuRest(js.rows, [f.festival ?? '', f.jieqi ?? '']) : undefined))(z?.sections.find((x) => x.id === 'jiesu')), /* 2026-12-17：总评已说的节俗分享里不再说第二遍 */ jiaojie: sameTimeNote(jj) || undefined, /* 第八轮二 F49：港澳台注同一时间 */ url: typeof location === 'undefined' ? undefined : shareHref(shareBase(), 'today', date, new URLSearchParams({ off: String(workOffset(date)), ...(tp ? { tp } : {}) }), currentLang() === 'fan') }] as const }; };
  const leaf = useLeaf(date).data;
  const image = async (look?: number): Promise<File | null> => {
    const [{ todayImageContent, todayImageFile }, { data, more }] = await Promise.all([import('../domain/shareImage'), args()]);
    const c = todayImageContent(...data);
    // 家里这天有忌日、做七的，过节也不换红
    const sang = c.fest && (await import('../services/homePlan')).homeAll(date, jia).some((h) => h.sang && h.date === date);
    const file = await todayImageFile({ ...c, fest: c.fest && !sang }, look);
    if (file && more && !festOpen(data[0]) && c.summary.startsWith(more) /* 过节的开头说节日，不换；中元那句正好一样，也不摆一颗点了没反应的（盲审七 y48f-5） */) nextOf.set(file, { say: '换一句', go: () => (saidAt.set(date, (saidAt.get(date) ?? 0) + 1), image()) });
    return file;
  };
  useEffect(() => { pic.current = image; });
  const meDay = late ? '明天' : date === nowClock().day ? '今天' : '这天';
  const meImage = async () => {
    const [{ forMeCardOn }, { toolCardFile }, { shareBase }] = await Promise.all([import('../services/forMe'), import('./dianji/toolShare'), import('../domain/calendarShare')]);
    const card = await forMeCardOn(date);
    return card ? toolCardFile({ ...card, qr: { url: `${shareBase()}#/today`, caption: '扫码看对你怎样' } }) : null;
  };
  const notReady = src.loading || leaf?.date !== date;
  const say = `${meBirth(jia) ? '照大家的算，不带你家的生日。' : ''}${overseas() || chosenZone() ? '对方打开链接，时辰按对方当地的钟点重排。' : '' /* 2026-12-16 小白通读：时差这句只对海外、选了办事地的人有用 */}`;
  return <section className="today-ziliao" id="today-share" aria-labelledby="today-share-h">
    <h2 id="today-share-h">{late ? '分享明天的黄历' : date === nowClock().day ? '分享今天的黄历' : <>分享<span className="alm-nw">{cnDay(date)[0].slice(5)}</span>的黄历</> /* 复审 g1-16 */}</h2>
    {(say || next) && <p className="zl-lead">{tidy(say)}{next && <button type="button" className="dj-inline" onClick={() => setStay(!stay)}>{withGo(stay ? '发明天的' : '发今天的')}</button>}</p>}
    <ShareButtons key={date} disabled={notReady} image={image} text={async () => (await today2()).todayShareText(...(await args()).data)} />
    {/* 填了生日的，另有一张只说自己的（N11-6） */}
    {!!meBirth(jia) && meBirth(jia)! <= date && <div className="today-share"><ShareButtons key={`me${date}`} quick={`发「${meDay}对我」的图`} image={meImage} /></div>}
  </section>;
}
