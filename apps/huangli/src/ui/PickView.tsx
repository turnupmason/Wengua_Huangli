/**
 * 按事选日（迁自 Wengua_Meihua@1549c7c apps/mobile/src/ui/AlmanacSheet.tsx 的 AlmanacPage，排版与配色沿用）。
 *
 * 与旧版的差别（2026-12-06）：
 * 1. 跨月详情错位：切月后选中新月第一个候选日；无候选时清空详情，可手动点日（domain/selection.ts）。
 * 2. 会员状态分四种（services/entitlement.ts）：查询中可以先选事项，确认会员后自动生效；不再一点就弹开通页。
 * 3. 选完事项，当前屏幕底部常驻「本月 N 个候选 · 看候选」条，点了跳到候选列表。
 * 4. 详情先说「这一天对你选的事如何」，展开再看建除、二十八宿、九星等；通用日评与专项判断分开写依据。
 * 5. 日历上吉凶兼用文字（上吉／次吉／平／✕；诸书合看的综合等级），不只靠颜色；可分享给家人。
 */
import { byCourt } from '../domain/errand';
import { guijiDays, lunarToSolar, termDay } from '../domain/lunarLite';
import { roadIn, roadSay } from '../domain/eventSay';
import { PickLeaf as AlmanacLeaf } from './PickLeaf';
import { swipe, tear } from './swipe';
import { endR, sayPage, setPageCut, setPageWho, squeeze, tidy, tidyUser, tidyWords, withGo } from './tidy';
import { syncPickHistory } from './pickHistory';
import { backIntoView, focusBox, noDouble, scrollBehavior, toBlank } from './motion';
import { zoned } from './shell';
import { land } from './stay';
import { holidayDefault } from '../services/holidayRegion';
import { Fragment, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { TIERS, guiyueDay, nianOff, jumpDay, tipKind, yearWide, workOffset, nowClock, chosenZone, cityName, EVENT_GROUPS, LATE_RE, NO_SHAN, chongWang, noHourDay, canUse, nearFirst, CHIKOU, shuBackOf, sujiDay, sujiNames, URGENT_SANG, SOON_SANG, bjLocal, MAX_DAY, MAX_MONTH, MIN_DAY, MIN_MONTH, ZODIAC, compareZonghe, isGood, tierWord, tierOf, tuiYiBu, type AlmanacBasisAnswer, type AlmanacCellData, tzDiffSay, type AlmanacJudgedData, type AlmanacZiliao, type Couple, type EventId, type Zhu, coupleKey, menXiang, zhuKey } from '../domain/almanacShared';
import { calStep, keepsSelection, selectionForMonth, shiftMonth, yearWindow } from '../domain/selection';
import { bookFront } from '../domain/bookIds';
import { chunCount, lunarYearOf } from '../domain/guaNian';
import { CHONG, dayGz } from '../domain/ganzhi';
import { bigAvoid, canMarryFrom, lunarMd, mdOf, shyDay, swapSay, yearOf } from '../domain/familyDays';
import { LITTLE } from '../domain/homeSay';
import { noLu } from '../domain/hourSay';
import { ZUOQI_LABELS, zuoqiCaution } from '../domain/zuoqiLabels';
import { dateLabel, shareBase, shareYear, slowSay, elseSay, stillGo, spouseWay, ELSE_FOLD, fixedDay, fixedOf, goAnyway, folkGo, folkElse, graveWait, tuneShan, niangName, noFlat, byClock, chongZhi, shaOf } from '../domain/calendarShare';
import { hourLabel, hourWindow } from '../domain/hourLabels';
import { dropTold, MONTH_OFF, withShu, FEN_ZUO, xingPoHai } from '../domain/plain';
import { ownDaySay } from '../domain/hunSay';
import { KID_SPAN, roadFlat, roadLate, type Prefer } from '../domain/rank';
import { parseCal } from '../domain/calLink';
import { endedHours, goneToday, monthSpan, NO_HOUR, noInlaw, qingDay } from '../domain/decisive';
import { AT_WINDOW, NEEDS_WORK, workAlt, workSay } from '../domain/altDay';
import { mildHun, xphLine, wgFreeLine, fenZuo, guijiSay, downWhy, hunPlain, noDownFix, minnanJi, plainXz, plainYxj, plainZonghe, taishenPlain, xzOwners, slowCure, suDup, heedFromCodes, amAvoid, amLocal, dayReason, hourPlan, hourUse, onlyNow, movedSay, nearGood, orderMine, qingSay, rowWhy, sujiSkip, whichDay, backWhy, oneBook, compareWith, leadWhy, dayTags, fewSay, hourAltDay, hourAltSay, kidOrder, lateHead, partnerPrefer, rankMonth, againstPrefer, avoidPrefer, booksAgainst, onlyBest, dayOnly, onlyHours, badNames, jiaMove, stackedNotes, littleWhy, sangOn, bedSpan, moveFrom, withPals, inShop, verdictOf, calDay, sujiLead, preferJump, cardBase, cardRows, withStar, cardTitle, cutBefore, laterDay, nearBetter, nhSay, offGhost, rowSay, swapDay, warnSay, bookNos, bookRows, bookTally, flatWhy, noShousi, glossTerms, fewCompare, fewDays, folkLead, folkName, lightest, sharedSpan, dueNear, pregnantOn, taishenDayHit, taishenHeed, taishenPrefer, youshenPreg, dodged, skipDays, orderOf, orderSay, loadOwn, loadRules, needOwn, useRules } from './pickRules';
import { MINE_MAX, Pins, BackBy, askedName, CalBirth, DoneAsk, DoneEarly, Dropped, FromCal, HoldPlan, openOf, SentTicks, KID_DAY, type Typed } from './pickedBits';
import { WhichDay } from './MyDays';
import type { Gone } from './Dropped';
import { cleanName, readFamily, zuoqiDay } from '../services/family';
import { cutText } from '../domain/cutText';
import type { GoodDay } from '../services/goodDays';
import { isEve, nextSpring, springSkip, yearEnd } from '../domain/nearBest';
import { CAR, cutDid, doneOnce, finWord, isOwnOne, linkName, OWN, palEv, STEP_NAME } from '../domain/after';
import { setWorkDays, WORK, workDays, workText, type BedSpan } from '../services/ahead';
import { leftDaysIn } from '../services/order';
import { readDrive } from '../services/drive';
import { hasNativeBridge, saidNoSave } from '../services/platform';
import { readRemind } from '../services/remindStore';
import { answerOf, askCut, calFrom, clearAnswer, eventState, healing, heldDates, holdTier, slowHold, fixDay, justCut, moreBack, putAsk, quietDays, readAsk, sangReady, setAnswer, useOpen } from '../services/homeLine';
import { badSay, calledAs, comingDates, folkPick, infos, ON_SHEET, readPicked, daysTo, inCal, keepWho, whoAt, markCal, markTold, noteRaw, placeAt, setLastMonth, sheetOld, toldAt, type Coming } from '../services/picked';
import { toldOf, toldSay } from '../domain/told';
import { birthGz } from '../domain/lichun';
import { keepSent, PAIR, sentOn } from '../domain/tickLink';
import { askHour, askMiss, askSpan, askWho, kidFull, noSuchDay, splitOff } from '../domain/askLate';
import { bits, inSpan, type Hours, type Off, type Span } from '../domain/spanBits';
import { sayDo } from '../domain/sayDo';
import { alsoSay, daysCut, FARM, overNote, rowCard, type CardOpts, type CardRow } from '../domain/pickCard';
import { dayName, leftSay } from '../domain/countdown';
import { fieldHelp } from '../domain/helpGate';
import { askWhere } from '../domain/placeClock';
import { LocalSay, PickSum } from './PickSum';
import { firstViewReady, ownStuff, readyOwn } from '../services/startup';
import { errText, fetchAm, fetchBasis, fetchEvent, fetchHour, fetchLeaf, fetchMonth, peekMonth, fetchOften, fetchTeaser, fetchYear, fetchZiliao, fetchWhy, verifyLink, type EventAnswer, type OftenAnswer, type Teaser, type TeaserDay, type YearAnswer } from '../services/api';
import { wasMember, type EntitlementState } from '../services/entitlement';
import type { Holiday, HolidayRegion } from '../domain/holidays';
import * as holidayTables from '../domain/holidayTables';
import { isOfficeDay } from '../domain/holidayTables';
import { joinLabel, trialSay } from '../domain/products';
import { useTold } from './toldJia';
import { PickJiaCard, jiaReady as jiaCardReady } from './PickJiaCard';
import { jiaReady } from '../services/jia';
import { chongFamily, PARTNER_EV, partnersHit, famWho, withAlias, partnerLabel, expecting, jiaDue, isSelfSet, familyGz, gzFor, gzOfYear, jiaNames, kidSince, leadBirth, loadStore, manyueDay, meBirth, needsHouse, newHomeOf, pickSet, placeAsks, shareFam, shopHour, tkdc, twinsOne, unborn, useJia, useJiaStore, usePlace, wifeLead, yearGz, zhuFor, zhuOf, type Jia } from '../services/jia';
import { HelpLine } from './HelpLine';
import { dayYear, TzDiffNote, ZonedSay, farOff, late, retryAll, DaySource, useLeaf, Opening, lazyRetry, AlmanacLock, chongSayEv, CHUXING_LEAD, EventPicker, type HeardSay, chongSay, partnerSay, spouseChong, FIXED_DAY, urgentRank, WEEK, eventLabel, jielingOf, qingNear, levelText, useJiaojie, useNetOnce, useRemote, useLeafTiers, weekday } from './common';
import { MINNAN_ONLY, YEAR_TAIL_RE } from '../domain/plain';
import { voteSay } from '../domain/booksSay';
import { calendarDates } from '../domain/calendarDates';
import { openAccount } from './AccountFrame';
import { COUPLE_EVENTS, ENGAGED_SELF, FEN_NO_EV, FOR_WHO, KID_EVENTS, LIVING_EV, WORK_FIRST, engagedOf, keepSaid, lastExam, kidsFor, pickArgs, readCouple, readFen, readLocal, readRest, readWang, readWhoOf, saidOf, tokenIdxOf } from '../services/pickArgs';
import { livingYears } from '../domain/livingYears';
import { COUPLE_WHO, dropSaid, say, type WhoWords } from '../domain/say';
import { DayDetail } from './dayDetailChunk';

// 第一眼没有、或在下面一屏的几块：画完再取（shell.tsx late）
const PickThis = late(() => import('./PickedDays').then((m) => m.PickThis), <div className="pick-this" aria-hidden="true" style={{ minHeight: 48 }} />);
const PickChanges = late(() => import('./PickedDays').then((m) => m.PickChanges));
const DriveAsk = late(() => import('./PickedDays').then((m) => m.DriveAsk));
const CalendarButton = late(() => import('./AddToCalendar').then((m) => m.CalendarButton), <span aria-hidden="true" style={{ display: 'block', minHeight: 44 }} />);
const AlsoEvents = late(() => import('./AlsoEvents').then((m) => m.AlsoEvents));
const Partners = late(() => import('./Partners').then((m) => m.Partners), <div aria-hidden="true" style={{ minHeight: 48 }} />);
const MyDays = late(() => import('./MyDays').then((m) => m.MyDays));
const RankCard = late(() => import('./rankChunk').then((m) => m.RankCard));
const CalendarBasis = late(() => import('./CalendarBasis').then((m) => m.CalendarBasis), <section className="alm-basis" aria-hidden="true" style={{ minHeight: 160 }} />);
const SpanSay = late(() => import('./SpanSay').then((m) => m.SpanSay));
const WedSay = late(() => import('./SpanSay').then((m) => m.WedSay));
const WedNear = late(() => import('./SpanSay').then((m) => m.WedNear));
const ManyueLines = late(() => import('./pickLate').then((m) => m.ManyueLinesBody));
const YearDownNote = late(() => import('./pickLate').then((m) => m.YearDownNoteBody));
const YearList = late(() => import('./pickLate').then((m) => m.YearListBody));
/** 分享链接打开的那张大卡：只有带着分享来的才取，取好了才画这一页（下面的 ready）。 */
export const SnapCard = lazyRetry(() => import('./SnapCard').then((m) => m.SnapCard), '分享来的日子');
// 三个折叠点开才看得见的里头：说明、婚嫁怎么挑、坟和过世的人（PickMore.tsx）
const AboutNotes = late(() => import('./PickMore').then((m) => m.AboutNotes));
const HunMore = late(() => import('./PickMore').then((m) => m.HunMore));
const ZangMore = late(() => import('./PickMore').then((m) => m.ZangMore));
const TaishenNote = late(() => import('./pickLate').then((m) => m.TaishenNoteBody));
const YearResults = lazyRetry(() => import('./YearResults').then(m => m.YearResults), '全年列表');
const ElseFold = lazyRetry(() => import('./leafPage').then((m) => m.ElseFold), '能挑哪天');
const OwnDays = lazyRetry(() => import('./OwnDays').then((m) => m.OwnDays), '挑哪天');
const YearImage = late(() => import('./YearImage').then((m) => m.YearImage), <p aria-hidden="true" style={{ minHeight: 48 }} />);
const QiDay = lazyRetry(() => import('./OwnDays').then((m) => m.QiDay), '这一天');
/** 这个人用得着的几块（我家、定好的那张卡）先取齐再画，免得一块块冒出来把月历往下推；最多等 60 毫秒。
 * 进来看的这件事已经定了日子的，这一页画的就是那张卡：卡里的内容没到就先不画（后到的几块到齐以后，最多再等 2 秒）。原来 60 毫秒一到就画，机器慢时卡先短后长，把下面整屏推走（量到 0.6）。 */
export const ready = () => { const e = hashParam('e'), mine = !!e && comingDates('').some((x) => x.event === e); const own = ownStuff() ? readyOwn() : undefined, all = Promise.all([jiaCardReady(), comingDates('').length ? import('./PickedDays').then((m) => m.pickedReady()) : 0, own]); return Promise.resolve(mine ? own : undefined).then(() => Promise.race([all, new Promise((done) => setTimeout(done, mine ? 2000 : 60))])).then(() => ((e && e !== 'all') || window.innerWidth > 680 /* 宽屏日签摆在旁边，第一眼就用到 */ ? Promise.all([loadRules(), needOwn() ? loadOwn() : 0, hashParam('v') === null ? 0 : SnapCard.preload()]) : undefined)); };
/** 1.34.0（D-0031）：纯说明（排法两说、只作资料）和本月每天都一样的话，页顶说一次，不逐日重复 */
export const monthSaid = (ds: AlmanacJudgedData[]): string[] => {
  const every = ds.length > 1 ? ds[0].cautions.filter((c) => !yearWide(c) && !LATE_RE.test(c) && ds.every((d) => d.cautions.includes(c))) : [];
  const s = ds.flatMap((d) => d.cautions.filter((c) => tipKind(c) === 'S'));
  // 第八轮 R11-4（z9）：同一个名目（「大殓吉时」）每天说法不同的，页顶会堆成二十几行；这类留给选中那天的详情说
  const head = (c: string) => c.split(/[：（]/)[0];
  const kinds = s.reduce((m, c) => m.set(head(c), (m.get(head(c)) ?? new Set<string>()).add(c)), new Map<string, Set<string>>());
  // 只填一方的提醒跟着当日结论展示，不再由整月相同说明复制到页顶。
  return [...new Set([...every, ...s.filter((c) => !/^这天/.test(c) /* 只说某一天的（「这天是寒食」）留在那天说，不提到页顶当整月都是（盲审三 t11m-3） */ && (kinds.get(head(c))?.size ?? 0) <= 3)])]
    .filter((c) => !/^只按新[郎娘].*一方算/.test(c));
};
/** 书上每个月都有话要先说的那些事（服务器给，tests/round35.test.tsx 逐月核对）。 */
export const BOOK_SAID = new Set('zhuangxiu dongtu caiyi shangliang xiuzao anzao anmen anzang chuling qiusi fenjia famu pingji jiama dingsang shuzhu kaigou xietu caihua ranbu zaochuan gemi niulan zhujuan baochu pochou shoumu shengji chuchong jisi chuhuo chaiwu muyu gaizang yangzi jiebai susong kezhang zuolan rulian chubin libei anling fuzang xiufang caishouyi'.split(' '));
const GuonianGo = late(() => import('./WeekGo').then((m) => m.GuonianGo), <p aria-hidden="true" style={{ minHeight: 48 }} />);
const TaishenDays = lazyRetry(() => import('./TaishenDays').then((m) => m.default), '胎神表');
export type Judged = AlmanacJudgedData;

export interface PickRoute {
  event: EventId | 'all';
  month: string;
  date: string | null;
  bride: string;
  groom: string;
  /** 按哪一处的大门朝向挑（店铺名；空是家）。进网址，分享出去对方也知道（第三轮 B-21） */
  place?: string;
  /** 为谁办（第四轮 E-16、B-15、B-23）：孩子的出生年干支；大人是 self（一个人）、丈夫、妻子。分享出去对方按同一个人算，刷新不丢 */
  who?: string;
  /** 婚嫁长辈已不在（第四轮 B-29）：进网址，刷新、分享不丢 */
  noWengGu?: boolean;
  noFumu?: boolean;
  weekend?: boolean;
  /** 前一件办完才轮到的（提车以后上牌），从哪天找起；换了事就不算 */
  after?: string;
  /** 带着叫法来的（上牌、过大礼、暖房）；还在挑这一件就留着，刷新、返回不变回「签约」 */
  name?: string;
  /** 从推算哪一页带着填的人、朝向来的（toldJia.tsx）；地址里只写哪一页，不写生日。 */
  told?: string;
  /** 从官网「领证」进来：按只是去领证列工作日，不写回网址（记在本机）。 */
  cert?: boolean;
  /** 仅用于返回选日历史，不写进分享地址。 */
  restoreFocus?: boolean;
  /** 返回、前进回到这一页：翻到哪儿由外壳照原样恢复，不再自动带到所选日（D-0047 第 75 条）。 */
  back?: boolean;
  /** 只在快速月历交给正式月历时接续，不改变当前选日和历史。 */
  bootFocus?: string;
}

/** 记在浏览器历史记录（history.state.pv）上的看法：按日期列表、全年列表从哪个月起（开着才有）、合伙人也避开、不急按最好的排、手点的日子。不进网址、不进分享。 */
interface PickViewState { e: string; d: string | null; list?: boolean; year?: string; pt?: boolean; sang?: boolean; ex?: string; /** 照哪个叫法进来的（「提车」）：看了别的事再返回还在（盲审七 y32f-6） */ said?: string; /** 正要换掉的是哪天：点去别的页再退回来，还是「换一天」（盲审三 t25f-5） */ huan?: string }

interface Cell extends AlmanacCellData {
  inMonth: boolean;
  day: number;
  weekend: boolean;
  weekday: number;
  judged: Judged | null;
}

export const TIERS5 = ['上吉', '次吉', '平', '凶', '大凶'];
export const CN_NUM = ['零', '一', '两', '三', '四', '五'];
export const animalOf = (zhi: string) => ZODIAC.find((z) => z.zhi === zhi)?.animal ?? '';
export { noteNoJuan, yxjNoWhy } from '../domain/booksSay'; // 第十一轮：免费预告和会员详情同一处算，挪到 domain/booksSay.ts
/** 「时辰不要选 X 时，否则……」（share.ts hourBanSay 同一认法）。 */
export const HOUR_BAN_RE = /时辰不要选\S时，否则(?:凑成|犯)「/;
/** 「宜满月酒」少了「办」字（第三轮 F-20）。 */
export const doLabel = (ev: EventId | 'all') => (ev === 'manyue' ? '办满月酒' : ev === 'bairi' ? '办百日宴' : ev === 'chuhuo' ? '安神位' : eventLabel(ev));
/** 第六轮 F-81：满月酒、剃胎头先问孩子的生日。 */
/** 问火化的：安葬页上先说清火化不用等（搜索页那句按回车就过去了）。 */
const CREMATE = /火化|火葬/;
/** 丧事「最近」在半年以后时的一句（好日子已过、整月没有两处同一句）。人已经安葬了，立碑、修坟能等，不说「丧事不能等、暂厝」（盲审三 t11m-4）。 */
const GRAVE_FOLK: Partial<Record<EventId | 'all', string>> = { saomu: '照习俗当天去就好，不用另挑。下面是另外择日的。', libei: '照习俗当天立就好，不用另挑。下面是另外择日的。', gaizang: '只修坟、添土的，照习俗当天办就好，不用另挑。要迁坟的看下面。' };
/** 这个月或下个月的清明（扫墓还有重阳、冬至）：三月翻到立碑，也要说四月五日那天就行，不叫人等到六月（盲审四 v11m-2）。 */
export const graveTerm = (event: EventId | 'all', month: string, today: string): [string, string] | undefined => {
  const from = month > today.slice(0, 7) ? `${month}-01` : today;
  const jie = (y: number, n: string) => (n === '重阳' ? lunarToSolar(y, 9, 9) : termDay(y, n)); // 重阳拜山和清明一样（盲审六 x16m-2）
  const at = (f: string) => (event === 'saomu' ? ['清明', '重阳', '冬至'] : ['清明']).map((n): [string, string] => [n, ((y) => (jie(y, n) >= f ? jie(y, n) : jie(y + 1, n)))(Number(f.slice(0, 4)))]);
  // 十来天后就是清明的，页面跳到五月、六月也说一声（盲审五 w54m-2）
  return at(from).find(([, d]) => month >= today.slice(0, 7) && d.slice(0, 7) <= shiftMonth(month, 1)) ?? (month > today.slice(0, 7) && month <= shiftMonth(today.slice(0, 7), 3) ? at(today).find(([, d]) => daysTo(d, today) <= 30) : undefined);
};
const zancuo = (when: string, ev: EventId | 'all', days: Judged[] = []) => !URGENT_SANG.has(ev as EventId) ? graveWait(ev) : `丧事不能久等：先请懂行的人看能不能${tuneShan(days)}；不行的，民间常见的做法是先火化寄存（暂厝），${when}再下葬，和家里人商量。`; // 第十轮 v10-N5：同日课单
/** 某天往后 n 天。 */
/** 第十一轮 r18-3：送灶君的日子是定的，先说哪两天，不先推「最好的一天」（原来 12 月就叫人提前一个月送）。 */
function JizaoLead({ today, go }: { today: string; go: (d: string) => void }) {
  const [ds, set] = useState<string[]>([]);
  useEffect(() => { let live = true; import('../domain/lunarNext').then((m) => { if (live) set([23, 24].map((d) => m.nextLunar(12, d, today).date)); }, () => {}); return () => { live = false; }; }, [today]);
  if (!ds.length) return null;
  const btn = (d: string) => <button key={d} type="button" className="dj-inline" onClick={() => go(d)}>{endR(md(d))}<span className="go" aria-hidden="true"> ›</span></button>;
  const mine = (readRemind() as { zao?: '23' | '24' }).zao; // 提醒里选过廿三还是廿四的，只给那一天
  if (mine) return <p className="alm-state">{tidy([`送灶君照习俗的日子办，不用另挑：你家是腊月廿${mine === '23' ? '三' : '四'}，`, btn(ds[mine === '23' ? 0 : 1]), '。别的日子祭灶，才看下面。'])}</p>;
  return <p className="alm-state">{tidy(['送灶君照习俗的日子办，不用另挑：北方腊月廿三，', btn(ds[0]), '；南方腊月廿四，', btn(ds[1]), '。别的日子祭灶，才看下面。'])}</p>;
}
/** 腊月里理发：春节前还有哪几天，和正月剪不剪（D-0042 r02-6）。月历上照这几天盖章，两处同一份（r02-5）。from：从哪天起列。 */
function useTitou(today: string, from: string, zhu: Zhu | undefined, on: boolean): { cny: string; days: GoodDay[] } | null {
  const cny = useRemote(on ? `cny:${today}` : null, () => import('../domain/lunarNext').then((m) => m.nextLunar(1, 1, today).date)).data;
  const n = cny && daysTo(cny, today) <= 30 ? daysTo(cny, from) : 0;
  const { h } = nowClock();
  const key = on && n > 0 ? `titou:${today}:${from}:${h}:${zhuKey(zhu)}` : null;
  const r = useRemote(key, async () => (await (await import('../services/goodDays') /* 带「今天对你」的字表，按需加载 */).goodDays(from, n, [{ e: 'titou', zhu }])).titou ?? []);
  return key && r.dataKey === key && r.data ? { cny: cny!, days: r.data } : null;
}
function TitouLead({ x, go }: { x: NonNullable<ReturnType<typeof useTitou>>; go: (d: string) => void }) {
  const ds = x.days;
  return (
    <div className="alm-state">
      <p>{tidy(ds.length ? `春节（${dayLabel(x.cny)}）前宜理发的还有：` : `春节（${dayLabel(x.cny)}）前没有特别宜理发的，哪天方便哪天剪。`)}</p>
      {ds.length > 0 && <div className="pick-sang">{ds.map((d) => <button key={d.date} type="button" className={weekday(d.date) % 6 === 0 && !d.sang ? 'is-weekend' : ''} onClick={() => go(d.date)}>{dayLabel(d.date)}<small>（周{WEEK[weekday(d.date)]}）{d.note.split('，').filter((t) => t === d.sang || /最近的|更好的|除夕|早关|先养着/.test(t)).map((t) => `，${t}`)}</small></button>)}</div>}
      <p>{tidy('正月剪不剪，各家习俗不同；家里讲究的，赶在年前剪。')}</p>
    </div>
  );
}
/** 第六轮 F-53：往亡、气往亡、归忌降了一等的，结论第一句就说（「逢归忌（……），已降一等；回老家、回程的另挑日子」）。 */
export { wgFirst } from '../domain/decisive';
const shiftDay = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
/** 时辰的钟点（子时 23–1 点）。 */
export const ZHI12 = '子丑寅卯辰巳午未申酉戌亥';

/** 预告和手选日期可能分处夏令时两侧，各自用当天的时差。 */
export function pickClock(date: string) {
  const zone = chosenZone();
  const offset = workOffset(date, zone);
  if (!zone && offset === 480) return '';
  if (zone === 'Asia/Shanghai') return '北京时间';
  const clock = zone ? `${cityName(zone)}时间` : '办事当地的钟点'; // 人在芝加哥，婚礼在广东：不写「芝加哥时间」，和发出去的同一句（r12d-1，workClock）
  // 第八轮（今日页 D12 同一说法）：不写「比北京晚 N 小时」；当地和北京不是同一天时说「（北京已是X月X日）」
  // 夏令时切换日凌晨与正午可能相差一小时。当天提示按此刻的办事地日期判断。
  const now = new Date();
  const bj = new Date(now.getTime() + 480 * 60000).toISOString().slice(0, 10);
  const here = nowClock(now).day;
  // 第八轮三 H3（m5、z4）：只在选的是当地今天时说，别的日子挂「北京已是」读着像在说那一天
  return `${clock}${here !== bj && date === here ? `（北京已是${Number(bj.slice(5, 7))}月${Number(bj.slice(8))}日）` : ''}`;
}

/** 免费预告全年那句的「最近在哪个月」（第五轮 D-14）：好日子与可以考虑的分开说。 */
const ym = (m: string) => `${Number(m.slice(0, 4))}年${Number(m.slice(5))}月`;
/** 同一句里前头写过年份、还是那一年的，只写月（盲审七 y11m-9）。 */
const ymIn = (m: string, from: string) => (m.slice(0, 4) === from.slice(0, 4) ? `${Number(m.slice(5))}月` : ym(m));
export const yearFirst = (y: { top: number; flat: number; first: string | null; firstTop?: string | null }) =>
  !y.first ? '' : y.firstTop === undefined ? `，最近的在${ym(y.first)}` : y.firstTop === y.first ? `，最近的好日子在${ym(y.first)}` : y.firstTop ? `，最近的好日子在${ym(y.firstTop)}；可以考虑的最近在${ym(y.first)}` : `，可以考虑的最近在${ym(y.first)}`;
/** 从某月起往后列几个月：最多 12 个，到 2099 年 12 月为止（2026-12-14 交互自查：2099 年 12 月写「起 12 个月」）。 */
export const monthsFrom = (start: string) => Math.max(1, Math.min(12, (Number(MAX_MONTH.slice(0, 4)) - Number(start.slice(0, 4))) * 12 + Number(MAX_MONTH.slice(5)) - Number(start.slice(5)) + 1));
const spanText = (start: string) => { const n = monthsFrom(start); return n === 12 ? `从${ym(start)}起 12 个月` : n === 1 ? `${ym(start)}（能查到的最后一个月）` : `从${ym(start)}起 ${n} 个月（能查到${ym(MAX_MONTH)}为止）`; };
const fromThis = (start: string) => { const n = monthsFrom(start); return n === 12 ? '从这个月起 12 个月里' : `从这个月起 ${n} 个月里（能查到${ym(MAX_MONTH)}为止）`; };
/** 折叠标题里的「点开看」：点开后换成「收起」（pick.css .fold-hint；字只在 CSS 里换，textContent 不变）。 */
// 走查 2026-12-20：「点开看黄黑道、建除……」整句点开后只剩「收起」，标题没了；「点开看」后面还有字的，点开后写「收起黄黑道、建除……」
// 审图 2026-12-21：点开后标题不再整句换成「收起」（一连几个「收起」看不出各收的是什么）；标题照留，箭头翻上表示能收。hint：「点开填」「展开全部」这类只在没开时有用的提示，点开后不显示
export const Shut = ({ t, hint }: { t: ReactNode; hint?: boolean }) => <span className={hint ? 'fold-hint is-hint' : 'fold-hint'}><span>{tidy(t)}</span></span>; // 第九轮 U2；复审：折叠标题不再写「点开看」，不分两段
/** 免费预告里俗忌的叫法（sujiNames 去掉括号说明）：大年初一、正月初三赤狗日、鬼月、辰日…… */
const freeSuji = (n: string) => n.replace('正月初一（春节）', '大年初一').replace('正月初三（赤狗日）', '正月初三赤狗日').replace('农历七月（鬼月）', '鬼月').replace(/（.*?）/g, '');
/** 同一等的几天，头一天排前面的那句。 */
const peerWhy = (list: Judged[], owners?: Record<string, string>) => (list.length > 1 && tierOf(list[1]) === tierOf(list[0]) ? leadWhy(list[0], list, undefined, undefined, owners).replace(/^另有 \d+ 天也是[^（]*（[^）]*），/, '').replace(/，同级排后，所以.*$/, '，排在后面').replace(/^\d+月\d+日(.*)，排在前面$/, '$1') : '');
/** 第十一轮 r14-7：闽台通书才有的忌（披麻日这类），说清是哪里的讲究，不让人以为处处都避。 */
/** 只有闽南、台湾的通书才避的，推荐那一句里不写名字（r14-G、N04-6）。 */
const localSj = (n?: string) => !!n && /闽台通书/.test(n);
const sujiFree = (n: string) => (localSj(n) ? `；这天书上叫「${freeSuji(n)}」，${MINNAN_ONLY}` : `；这天逢${freeSuji(n)}（民间俗忌，介意的另挑）`);
const dayLabel = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
export const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日（周${WEEK[weekday(d)]}）`;
/** 某天的日支（2026-12-16 是甲子日，六十日一轮；只算地支）。 */
const dayZhi = (d: string) => '子丑寅卯辰巳午未申酉戌亥'[(((Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse('2026-12-16T00:00:00Z')) / 864e5) % 12) + 12) % 12)];
export const isChong = (a: string, b: string) => !!a && !!b && ('子丑寅卯辰巳午未申酉戌亥'.indexOf(a) + 6) % 12 === '子丑寅卯辰巳午未申酉戌亥'.indexOf(b);
/** 交节当天能用的时辰只剩交节以后（或没有）那一句的开头；海外另注当地时间（第五轮 F-01、O-01）。 */
export const lateOf = (j: Pick<Judged, 'cautions' | 'date'>) => bjLocal(lateHead(j.cautions), j.date);
/** 台湾的连假：周末落在假期里的写「连假」，不写成那个节日本身（第五轮 F-26：12/26 周六写成行宪纪念日）。 */
const TW_DAY: [string, string][] = [['开国纪念日', '01-01'], ['和平纪念日', '02-28'], ['国庆日', '10-10'], ['光复', '10-25'], ['行宪纪念日', '12-25']];
/** 手机宽度（≤680，底部标签栏那一档）。 */
/** 开席不择时的事：不给钟点（D-0021 第 17 点）。 */
const KID_BANQUET = new Set<EventId | 'all'>(['yanke', 'manyue', 'bairi']);
/** 要对方上班才办得成、日子又多半自己能约的事：免费先给一个上班日（第十一轮 r09-5、r22-8、r30-3；等级先后不动，D-0024 第 24 条）。 */
/** 日子多半由别人定的事（第十轮 F2-3）：先问哪天；后一格是给钟点时的说法。 */
/** 看病、求子的人哪里都不盖「凶」章（D-0042、N23-4）。 */
const NO_XIONG = new Set<string>(['qiuyi', 'qiusi']);
/** 考试的日子改不了，月历上只标好的，不满屏盖凶章（r29-新6）。 */
const ONLY_GOOD = new Set<string>([...NO_XIONG, 'kaoshi']);
/** 见人谈的，不是坐下来考的：签证面签也算（盲审七 y06m-4） */
const MIAN = /面[试签谈]|签证/;
const FIXED_ASK: Partial<Record<EventId | 'all', [string, string]>> = { kaoshi: ['哪天考、面试？', '出门'], qiyue: ['哪天签？', '签约'], chuxing: ['哪天出发？', '出门'], qiuyi: ['哪天去看病？', '出门'] };
/** 只有「平」的日子可挑时，日子已经定了的接一句（r35-3）。 */
const flatGo = (ev: string) => (goAnyway(ev) ? `；${goAnyway(ev)}` : '');
const PHONE = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 680px)').matches;
const WIDE = typeof matchMedia === 'undefined' ? null : matchMedia('(min-width: 1000px)');
/** 电脑两栏：和 pick.css 的 1000px 同一条线。 */
const useWide = () => useSyncExternalStore((f) => { WIDE?.addEventListener?.('change', f); return () => WIDE?.removeEventListener?.('change', f); }, () => !!WIDE?.matches);
export const holText = (d: string, h: Holiday, tw: boolean) => {
  if (h.work) return '调休上班';
  const fix = tw ? TW_DAY.find(([k]) => h.name.includes(k)) : undefined;
  // 第六轮 R-07：马来西亚只在部分州放的写「部分州放假」
  if (/，部分州$/.test(h.name)) return `部分州放假（${h.name.replace(/，部分州$/, '')}）`;
  return fix && !h.name.includes('补假') && weekday(d) % 6 === 0 && d.slice(5) !== fix[1] ? `周末连假（${h.name}）` : `假日（${h.name}）`;
};
/** 整年降级的项目（与 server/almanac.ts 的 YEAR_DOWN 同）：婚凶年、太岁冲新人；房子朝向逢年克山家、阴府太岁。 */
/** 在自家院里、屋外动土的事：还要看方位；天黑了不好干。 */
const DIG = new Set<string>(['dongtu', 'xiuzao', 'chuanjing', 'zhuqiang', 'kaigou', 'kaitang', 'zhujuan', 'niulan', 'majiu', 'qinshe', 'zuoce', 'pingji']);
const NOT_DONE = '好，记下没办。';
const YEAR_DOWN = (w: string) => /^今年（.年）/.test(w) || /^房子坐向（\S+山）今年逢(年克|阴府)/.test(w);
const yearOfGz = (d: string) => Number(d.slice(0, 4)) - (d.slice(5, 7) === '01' ? 1 : 0);
export const notThisYear = (t: string, y: number) => (y ? t.replace(/今年(?=的?太岁|逢|犯|按|被|到|差|「|、(?:本|这个)月|是(?:新娘|新郎)[^。；]{0,8}婚凶年)/g, `${y}年`).replace(/今年（(.)年）/g, (_, z: string) => `${'子丑寅卯辰巳午未申酉戌亥'[(y - 4) % 12] === z ? y : y - 1}年（${z}年）` /* 二月立春前那几天还是上一年，按括号里那个字认 */) : t);
/** 太岁冲生肖的提醒（整年都在）。 */
export const TAISUI = (w: string) => /^太岁\S冲本命/.test(w);
/** 第九轮二遍回归 k14-RT3：页顶已单独说「今年太岁冲某某的生肖，整年多留意就好」的，「先看这几句」里同一个人的「今年（×年）太岁冲…留意即可」不再说一遍。 */
export const taisuiDup = (c: string, notes: string[]) => {
  const a = /^今年（.年）太岁冲(?:新郎|新娘)的生肖（属(.)/.exec(c)?.[1];
  return !!a && notes.some((n) => n.includes(`冲本命${'子丑寅卯辰巳午未申酉戌亥'['鼠牛虎兔龙蛇马羊猴鸡狗猪'.indexOf(a)]}`));
};
function writeLocal(k: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 存不了就算了 */
  }
}
export type HolOf = (date: string) => Holiday | null;
/** 丧葬类：日历上大凶也用灰色，不用红（第四轮 L-03，k23：满屏红叉压力大）。 */
export const SANG = new Set<string>(EVENT_GROUPS.filter((g) => g.label === '丧葬' || g.label === '修坟寿材').flatMap((g) => g.ids));
/** 签过的分享链接（链接＋新人＋我家 → 签名），本页打开期间复用。 */
export const SIGNED = new Map<string, Promise<string>>();
/** 链接里只有孩子的生肖时（D-0022 第 32 点）：取最近一个这个生肖的年（孩子多在 12 岁以内）。 */
const zodiacGz = (zhi: string) => { const y0 = new Date().getFullYear(); for (let y = y0; y > y0 - 12; y--) if (gzOfYear(y)[1] === zhi) return gzOfYear(y); return undefined; };
/** 地址去掉 join、plan（开通页关掉时 App 会改写这两个，不算换了页）后的样子：比一比是不是还停在这一页写的地址上。 */
const routeOf = (h: string) => { const [p0, q = ''] = h.split('?'); const u = new URLSearchParams(q); u.delete('join'); u.delete('plan'); return `${p0}?${u}`; };
// 依据和复制直接接入共享的日签请求，不等日期格画完再挂载。
// 日签正文由独立的分包按需补齐，不阻塞月历操作。
function FirstDetail({ date, event, onPick, children }: {
  date: string;
  event: EventId | 'all';
  onPick: (e: EventId, day: string) => void;
  children: (tiers: ReturnType<typeof useLeafTiers>) => ReactNode;
}) {
  const result = useLeaf(date);
  // 日签或「我家」等级迟到时只更新详情区。正在看的事项仍以页面结论为准。
  const tiers = useLeafTiers(result.data, date, onPick, event);
  return <DaySource.Provider value={{ date, result }}>{children(tiers)}</DaySource.Provider>;
}

// 地区栏在窄屏可横滑。恢复上次地区、切换地区或旋转屏幕后，不让勾选项藏在渐隐区。
// 只移动横向滚动条，避免 scrollIntoView 顺带把整页从月历拉到页底。
function revealHoliday(button: HTMLButtonElement | null) {
  const bar = button?.parentElement;
  if (!button || !bar) return;
  const adjust = (box: DOMRectReadOnly, active: DOMRectReadOnly) => {
    if (!button.isConnected || !box.width || !active.width) return;
    const left = active.left - box.left - 16;
    const right = active.right - box.right + 24;
    if (left < 0 || right > 0) bar.scrollLeft += left < 0 ? left : right;
  };
  // 让浏览器在完成布局后提供两块的位置。只在选中项或尺寸变化时看一次，
  // 用户主动横滑查看其他地区时，不把列表拉回选中项。
  let timer: number | undefined;
  const position = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
    position?.disconnect();
    const entry = entries[entries.length - 1];
    if (entry?.rootBounds) adjust(entry.rootBounds, entry.boundingClientRect);
  }, { root: bar });
  const disclosure = bar.closest('details');
  const schedule = () => {
    // 折叠时量不到宽度。部分浏览器展开时没有 ResizeObserver 回调，需主动定位已选地区。
    if (disclosure && !disclosure.open) return;
    if (position) {
      position.disconnect();
      position.observe(button);
    } else {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => adjust(bar.getBoundingClientRect(), button.getBoundingClientRect()), 150);
    }
  };
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
  observer?.observe(bar);
  observer?.observe(button);
  disclosure?.addEventListener('toggle', schedule);
  schedule();
  // 旋转屏幕时 WebKit 可能先按旧的滚动范围报告位置。等连续的 resize
  // 结束后再核对一次，不在首次打开时同步测量整个页面。
  const resized = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(schedule, 150);
  };
  window.addEventListener('resize', resized);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('resize', resized);
    disclosure?.removeEventListener('toggle', schedule);
    observer?.disconnect();
    position?.disconnect();
  };
}

/** 地址里的参数（分享快照、越界的月份）：只在打开页面时读一次。 */
const hashParam = (k: string) => (typeof location === 'undefined' ? null : new URLSearchParams(location.hash.split('?')[1] ?? '').get(k));

function readSnap(initial: PickRoute) {
  keepSent(location.hash); // 另一半发来的「勾好的几样」（r12i）
  const v = hashParam('v');
  const T = ['上吉', '次吉', '平', '凶', '大凶'];
  const v0 = hashParam('v0');
  // 好时辰：十二个时辰都收（第五轮 E-19：分享文字有「卯时」，落地页丢了），按钟点先后（E-35）
  // D-0022 第 33、34 点：s 是服务器的签名（打开时交回核对），h 是分享时的「要留意」一句
  // 第六轮 E-02：等级改成不存在的值（「大吉」）也照样出分享卡，走「分享内容未通过核对」，不整块消失
  // 第六轮 E-05：h 是「要留意」短码（gj.n1…），落地页照码写句子；旧链接的整句照旧显示
  const h = hashParam('h') ?? '';
  // fix16 B2-10（r2·x6）：v= 空值也出分享卡，走「分享内容未通过核对」，不整块消失
  return v !== null && hashParam('from') !== 'cal' /* 日历那条带的，见 calBack.told */ && initial.date && initial.event !== 'all' ? { yes: /(?:^|\.)Y(\d)(?:$|\.)/.exec(h)?.[1], hf: hashParam('hf') === '1', date: initial.date, event: initial.event, tier: T.includes(v) ? v : '', offset: hashParam('off'), born: hashParam('bd') === '1', fz: hashParam('fz') === '1', base: v0 && T.includes(v0) && v0 !== v ? v0 : '', hs: byClock([...(hashParam('hs') ?? '')].filter((z) => ZHI12.includes(z)).slice(0, 3).map((zhi) => ({ zhi }))).map((h) => h.zhi), heed: /^[\x20-\x7e]*$/.test(h) ? heedFromCodes(h, { bride: initial.bride, groom: initial.groom }, T.includes(v) ? v : '', !!v0 && T.includes(v0) && T.includes(v) && T.indexOf(v0) > T.indexOf(v) /* 第九轮回归 k1-B2：总的好了一些，不说「所以差一些」 */).join('；').replace('这一年有老讲究', `${shareYear(initial.date)}年有老讲究`) /* 第十一轮 r12-6：和分享文字同一句 */ : h.slice(0, 80), sig: hashParam('s') ?? '', q: location.hash.split('?')[1] ?? '', j: hashParam('j') ?? '' } : null;
}
export type SnapLink = NonNullable<ReturnType<typeof readSnap>>;
export function PickView({ entitlement, onRetryEntitlement, initial, onRoute }: { entitlement: EntitlementState; onRetryEntitlement: () => void; initial: PickRoute; onRoute: (r: PickRoute) => void }) {
  const { day: todayStr, h: hourNow } = nowClock();
  const [month, setMonth] = useState(initial.month);
  // 普通月历的默认日无须等事项或会员查询。第一帧直接选好，避免先渲染空状态再重排整月。
  const plainEntry = initial.event === 'all' && !initial.date;
  const [selected, setSelected] = useState<string | null>(() => plainEntry
    ? selectionForMonth(initial.month, { marking: false, candidates: [], today: todayStr })
    : initial.date);
  // 2026-12-14（交互自查）：PickView 每次换地址都重建；列表视图、全年、两个排序开关和「是不是手点的日子」记在这条浏览器历史记录上，返回、前进、刷新回到原样
  const [pv0] = useState((): PickViewState | null => { const v = typeof history === 'undefined' ? null : history.state?.pv; return v && typeof v === 'object' && v.e === initial.event && v.d === initial.date ? v : null; /* 记的是这条记录上这件事、这一天的才用 */ });
  const bootFocusPending = useRef(!!initial.bootFocus);
  const focusDay = useRef(initial.bootFocus ?? (initial.restoreFocus ? initial.date : ''));
  const keyboardDay = useRef(focusDay.current);
  const [listView, setListView] = useState(() => !!pv0?.list || localStorage.getItem('huangli.callist') === '1' /* 上次换成列表的，下回还是列表（盲审七 y20m-6） */);
  // 全年列表开着时从哪个月起列：开着翻月、点列表里别的月份，起点不跟着挪（原来整块收起、再开时从新的月份起列）
  const [yearFrom, setYearFrom] = useState<string | null>(() => (typeof pv0?.year === 'string' && /^\d{4}-\d{2}$/.test(pv0.year) && pv0.year >= MIN_MONTH && pv0.year <= MAX_MONTH ? pv0.year : null));
  const [autoPick, setAutoPick] = useState<null | 'month' | 'event'>(selected === null ? 'month' : null);
  /** 资料变化后的计算说明。 */
  const jumpWhy = useRef('');
  const [event, setEvent] = useState<EventId | 'all'>(initial.event);
  useRules(event !== 'all', entitlement === 'member');
  // 分享来的结论（第三轮 E-01）：打开分享链接先看到分享时的结论，免费、没登录也看得到
  const [gotLink] = useState(() => readSnap(initial));
  const [fixedLink] = useState(() => hashParam('fx') === '1' && hashParam('from') !== 'cal' && !!initial.date && initial.event !== 'all');
  // 对方已经定了的不走「分享给你的日子」那张大卡：和他手机上一样，一张「已定」（r12h-1）
  const snap = fixedLink ? null : gotLink;
  // 用户点选或链接指定的日期可用来比较不同事项。即使不在候选内，也保留日期和真实等级。
  const explicitDate = useRef(initial.date);
  // 2026-12-14（交互自查）：「手选」只算点过的日子和链接带来的那天；刷新、返回时按这条历史记录上记的，自动选中的不算
  // （原来一律写「已选」，只看周末时说「手选的…不在筛选结果内」）。shortcut: 从今日点进来的地址和别的链接分不出，仍算手选
  const tapped = useRef(snap || !pv0 || pv0.ex === initial.date ? initial.date : null);
  // 第六轮根因①（E-21、E-08）：打开分享链接后，日子、事项、新人没变就不改写地址——刷新、Safari 切回来重载都还看得到分享卡
  const [shared] = useState(() => (initial.date && initial.event !== 'all' ? hashParam('sh') : null)); // 免费发来的：先说是哪天、为什么等级可能不同（r38-1）
  const [snapLink] = useState(() => (snap || fixedLink ? location.hash : ''));
  const linkHash = useRef(snapLink);
  // fix14 K12：做七排期带来的这一次叫什么（头七……三周年），只认这一天、祭祀拜神
  const [zqFix0] = useState(() => { const z = hashParam('zq') ?? hashParam('n') /* 从手机日历点回来的（N26-8） */; return z && [...ZUOQI_LABELS, '忌日'].includes(z) && initial.date && initial.event === 'jisi' ? { date: initial.date, label: z } : null; });
  // 第九轮 X11（w6-B2）：不是从做七排期点进来的，按排期存下的过世日子认（头七到七七、百日），和排期同一说法
  const zqDeath = useMemo(zuoqiDay, []);
  // 从手机日历里那条点回来：这台设备上没有这一天（多半被清掉了），照定好的样子说，能再定一次（L01-B、N01-1）
  const [cal0] = useState(() => (hashParam('from') === 'cal' && initial.date && initial.event !== 'all' && !/^该理发了/.test(hashParam('n') ?? '') /* 只是提醒该剪了，没定过：照平常列那天和前后的好日子（r02-R、N16-12） */ ? { date: initial.date, event: initial.event, name: ((n) => (fieldHelp(n) ? '' : n))(cleanName(hashParam('n') ?? '')) } : null));
  const [jot] = useState(() => hashParam('jot') === '1'), [calBack] = useState(() => parseCal(location.hash)); // 地址马上会改写，进来时先记住
  const [toldDay] = useState(() => (hashParam('look') === '1' && initial.event === 'titou' ? initial.date : undefined) ?? undefined); // 从「该理发了：1月23日合适」点进来的，绿框也先给那天（r01h-2）
  const [cutDay] = useState(() => (hashParam('from') === 'cal' && initial.event === 'titou' ? initial.date : undefined) ?? undefined);
  const [cutAt] = useState(() => /^[\d–、 ]{3,16}点$/.exec(hashParam('at') ?? '')?.[0] ?? ''); // 日历那条写的几点
  useState(() => { if (hashParam('from') === 'cal' && initial.date) calFrom.add(`${initial.event}|${initial.date}`); if (cal0) markCal(cal0.event, cal0.date); }); // 从日历点回来的，日历里当然有，不再给「加到日历」（r02-M）
  // 分享卡收起后留一行，不再找不回（第四轮 E-19）
  const [snapOpen, setSnapOpen] = useState(true);
  const [wantJia, setWantJia] = useState(false);
  // 新人生肖记在本机：刷新、从底栏重进婚嫁都不丢（AI 用户 u3）
  const [saved] = useState(() => (initial.bride || initial.groom) && !calBack ? null : readCouple());
  const [jiaNow, saveJia] = useJia(), told = useTold(), jia = told?.jia ?? jiaNow; // 推算里填的人带过来的，这一页按他算；要存的只存 jiaNow
  // 「我家」选了「准备结婚」：婚嫁直接用两人的生肖（第四轮 B-03），不用再点一次
  // D-0021 第 23 点（F-44）：只填了一方生日的也带过去，只按一方算
  const engaged = engagedOf(jia);
  // 从本命页带过来的一个人：按他算，不套上次合婚的那一对，也不改那一对（盲审五 w28m-5）
  const toldOne = told && initial.event === 'jiaqu' && !engaged && !initial.bride && !initial.groom ? ((z, w) => (jia.single ? { groom: w ? '' : z?.gz?.[1] ?? '', bride: w ? z?.gz?.[1] ?? '' : '' } : { groom: z?.gz?.[1] ?? '', bride: z?.nv?.[1] ?? '' }))(zhuFor(jia), jia.sex === '女') : null;
  // 从手机日历点回来的，这里还存着就照存的，清掉了才用链接带来的两个属相（r12-N5）
  const linkTwo = calBack && (engaged || saved?.bride || saved?.groom) ? { bride: '', groom: '' } : initial;
  const [bride, setBride] = useState(told?.by ? initial.bride : toldOne ? toldOne.bride : linkTwo.bride || (linkTwo.groom ? '' : engaged ? engaged.bride : saved?.bride || ''));
  const [groom, setGroom] = useState(told?.by ? initial.groom : toldOne ? toldOne.groom : linkTwo.groom || (linkTwo.bride ? '' : engaged ? engaged.groom : saved?.groom || ''));
  // 1.23.0（F-06）：没有公婆在、女方没有父母在（勾了不因「妨翁姑」「妨父母」降等）；第四轮 B-29：网址里也带，刷新不丢
  // 第五轮 B-17：「我家」是准备结婚的，长辈已不在跟着「我家」走，两处同步
  const [noWengGu, setNoWengGu] = useState(!!(initial.noWengGu || (!told?.by && saved?.noWengGu) || (jia.engaged && jia.noWengGu)));
  const [noFumu, setNoFumu] = useState(!!(initial.noFumu || (!told?.by && saved?.noFumu) || (jia.engaged && jia.noFumu)));
  const eldersSeen = useRef([jia.noWengGu, jia.noFumu]);
  useEffect(() => {
    if (!jia.engaged) return;
    if (eldersSeen.current[0] !== jia.noWengGu) setNoWengGu(!!jia.noWengGu);
    if (eldersSeen.current[1] !== jia.noFumu) setNoFumu(!!jia.noFumu);
    eldersSeen.current = [jia.noWengGu, jia.noFumu];
  }, [jia.engaged, jia.noWengGu, jia.noFumu]);
  // 2026-12-14（交互自查）：长辈、坟的坐山那几个折叠，进页时有填过的就展开；之后只由人开合（原来绑在勾选上，取消勾选、选「不知道」时在手指下面收起）
  const [eldersOpen] = useState(noWengGu || noFumu);
  const setElders = (k: 'noWengGu' | 'noFumu', v: boolean) => {
    (k === 'noWengGu' ? setNoWengGu : setNoFumu)(v);
    if (jiaNow.engaged) saveJia({ ...jiaNow, [k]: v || undefined });
  };
  // 刚在「我家」存了「准备结婚」、还没选生肖：直接带入
  // 正按「我家」这一对算着的，后来又补了另一位，跟着换成两人（r11c-2：先存新郎再补新娘，仍按一个人算）
  const engSeen = useRef(engaged);
  useEffect(() => {
    const was = engSeen.current;
    engSeen.current = engaged;
    if (engaged && ((!bride && !groom) || (was && was.bride === bride && was.groom === groom))) (setBride(engaged.bride), setGroom(engaged.groom));
  }, [engaged?.bride, engaged?.groom]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => toldOne || told?.by /* 日课单里客人的，不写进自己记的 */ ? undefined : writeLocal('huangli.couple', bride || groom ? { bride, groom, ...(noWengGu ? { noWengGu } : {}), ...(noFumu ? { noFumu } : {}) } : null), [bride, groom, noWengGu, noFumu]);
  // 选定事项后收起列表，把空间留给日历。
  const [pickerOpen, setPickerOpen] = useState(initial.event === 'all');
  // 2026-12-14：事项列表很长，翻下去后顶上的「收起」看不见；底部另给一颗，收起后翻回「要办的事」那一行（同今日「常看 → 编辑」）
  const pickedRef = useRef<HTMLParagraphElement>(null);
  const closePicker = () => {
    setPickerOpen(false);
    pickedRef.current?.querySelector('button')?.focus({ preventScroll: true });
    backIntoView(pickedRef.current);
  };
  const member = entitlement === 'member';
  // 只知道一方的生肖也能挑（D-0021 第 23 点，F-44）：只按这一方算
  // 第五轮 C-03：新人就是「我家」里的两人（准备结婚，或点了「用我家的生日」）时，带上出生年，时辰按六十女、孤辰寡宿再筛，和出日课一样
  const [fromJia, setFromJia] = useState(false);
  const [store, updateStore] = useJiaStore();
  // 第五轮 B-02：换了一套「我家」（含打开别人的分享链接后点自己的那套），新人生肖换成这一套的，不留上一套或链接里的
  const setKey = `${store.cur}:${jia.name ?? ''}`;
  // 第六轮 E-08（y3）：按上一次的套名比，不用「第一次」标记——开发模式下副作用跑两遍，第二遍把链接里的生肖清掉了
  const lastSet = useRef(setKey);
  useEffect(() => {
    if (lastSet.current === setKey) return;
    lastSet.current = setKey;
    setBride(engaged?.bride ?? '');
    setGroom(engaged?.groom ?? '');
  }, [setKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // 另外的地方（店铺等）：选按哪一处的大门朝向挑（AI 用户 u5）；选过的记在本机（u5：刷新后回到「家」）
  // 按名称记选中的那一处，删改「我家」不会悄悄换成别的店（第三轮 N3、B-20）；同页坐向工具、我家摘要同步
  // 第四轮：按套、按事各记各的；搬家、装修默认名称带「新」的一处（B-01、B-06、B-48）
  const [placeWas, setPlace] = usePlace(jia, event);
  // 点开的是定好的那天（或来换掉它）：按定的时候那处房子算，不跟着上回选的变；自己又点了别处的照点的（盲审三 t05m-1）
  const [huan0] = useState(() => hashParam('huan')), [offPin, setOffPin] = useState<string | null>(null);
  const pinDay = selected ?? huan0, pinAt = !snap && event !== 'all' && pinDay && offPin !== `${event}|${pinDay}` && (!selected || tapped.current === selected) ? placeAt(event, pinDay, jia) : undefined;
  const placeSel = pinAt ?? placeWas;
  useEffect(() => { if (pinAt !== undefined && pinAt !== placeWas) setPlace(pinAt); }, [pinAt]); // eslint-disable-line react-hooks/exhaustive-deps
  // 网址里带了店铺（分享来的、书签）：我家里有这一处就按它挑；没有就说一声，按家挑（第三轮 B-21）；
  // 另一套里有这一处的，给一个「切到那一套」（第四轮 B-10）
  const [placeMissing, setPlaceMissing] = useState(() => (initial.place && !jia.places?.some((p) => p.name === initial.place) ? initial.place : null));
  const placeSet = placeMissing ? store.sets.findIndex((x) => x.places?.some((p) => p.name === placeMissing)) : -1;
  const placeDone = useRef(false);
  useEffect(() => {
    if (placeDone.current || !initial.place || !jia.places?.some((p) => p.name === initial.place)) return;
    placeDone.current = true;
    setPlaceMissing(null);
    setPlace(initial.place);
  }, [jia]); // eslint-disable-line react-hooks/exhaustive-deps
  const placeHit = jia.places?.find((p) => p.name === placeSel);
  const placeShan = placeHit?.shan;
  const placeZhu = zhuFor(placeShan ? { ...jia, shan: placeShan } : jia);
  const placeName = placeHit?.name;
  // 为谁办（1.23.0 B-05）：选了孩子，就只按孩子的出生年看冲合、排时辰（只发生年干支，不发生日）
  const [span, setSpan] = useState<Span | null>(null);
  /** 话里说了孩子哪天满月、满百天的：照那天倒推生日，不再问「宝宝哪天出生」；只在这一页用，不存。 */
  const [saidKid, setSaidKid] = useState<{ day: string; birth: string } | null>(null), jiaK = saidKid && KID_EVENTS.has(event) ? { ...jia, kids: [{ name: '', birth: saidKid.birth }] } : jia;
  const kids = kidsFor(jiaK, event, todayStr);
  // 为谁办：网址 w＝孩子的出生年干支，或 self（一个人）／丈夫／妻子（第四轮 E-16、B-15、B-23）；选过的也按套、按事记在本机
  // 链接里的孩子：我家里有同一年生的孩子就选他；没有就按链接里的出生年算
  // 第五轮 E-32：同一年生的第二个孩子在干支后带序号（丙午2），链接分得清是谁
  const tokenIdx = (t: string | null | undefined) => tokenIdxOf(t, jia, kids);
  // 第六轮 E-20（n2）：只带生肖时，序号按同生肖的孩子数（甲午、丙午都属马），不按同一年——不然两个属马的孩子分不清
  const kidTok = (i: number) => { const z = yearGz(kids[i]?.birth, kids[i]?.time)?.[1]; const n = kids.slice(0, i).filter((k) => yearGz(k.birth, k.time)?.[1] === z).length; return z && n ? `${z}${n + 1}` : z; };
  const tokenOf = (i: number): string | undefined => (i <= -10 ? `长${-9 - i}` : i >= 0 ? kidTok(i) : jia.single ? 'self' : (i === -1) === wifeLead(jia) ? '妻子' : '丈夫');
  const whoKey = `huangli.who:${jia.name ?? ''}:${event}`;
  // 第五轮 B-03：入学、应试、理发、求医记住上次为谁办（这件事没选过，就用上次在别的事里选的）
  const whoAny = `huangli.who:${jia.name ?? ''}:*`;
  const readWho = (ev: EventId | 'all') => readWhoOf(jia, ev);
  const [linkWho] = useState(() => initial.who ?? null);
  const [whoSel, setWhoSel] = useState<number | null>(() => tokenIdx(linkWho) ?? tokenIdx(readWho(initial.event)));
  const setWho = (i: number) => ((event !== 'all' && FOR_WHO.has(event) && keepWho(event, selected, whoIdx > -3 || whoIdx <= -10 ? tokenOf(whoIdx) : undefined, tokenOf(i))), (linkHash.current = ''), setWhoSel(i), writeLocal(whoKey, tokenOf(i) ?? null), i > -10 && FOR_WHO.has(event) && writeLocal(whoAny, tokenOf(i) ?? null));
  const lastWho = useRef(whoKey);
  useEffect(() => {
    if (lastWho.current === whoKey) return;
    lastWho.current = whoKey;
    setWhoSel(tokenIdx(readWho(event)));
  }, [whoKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // 点到定好的那天，照那天是给谁定的看（盲审七 y26f-4）
  useEffect(() => { const i = event !== 'all' && selected ? tokenIdx(whoAt(event, selected)) : null; if (i !== null) setWhoSel(i); }, [event, selected]); // eslint-disable-line react-hooks/exhaustive-deps
  const forWho0 = KID_EVENTS.has(event) || FOR_WHO.has(event);
  const linkGz0 = linkWho && /^[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]/.test(linkWho) && tokenIdx(linkWho) === null && whoSel === null && forWho0 ? (ZHI12.includes(linkWho[0]) ? zodiacGz(linkWho[0]) : linkWho.slice(0, 2)) : undefined;
  // 丧葬（第四轮 B-25、B-26）：坟的坐山、过世的人的生日（填了按过世的人看天克地冲，和日课单一样）；只存本机，只发干支与坐山
  const [fen, setFen] = useState(() => (told?.by ? told.fen ?? '' : readFen()));
  const [wangBirth, setWangBirth] = useState(() => (told?.by ? told.wang ?? '' : readWang()));
  const [birthMounted, setBirthMounted] = useState(!!wangBirth); // 填过的也收成一行，先看结论（D-0042 r19-7）
  // 第六轮 D-0023 第 1 点：按谁判和今日「常看的几件」共用一份（services/pickArgs.ts；含第六轮 B-05 没选为谁办先给通用结论、B-08 只按去办的那个人）
  const args = pickArgs({ event, jia: jiaK, today: todayStr, bride, groom, noWengGu, noFumu, fromJia, placeShan, whoSel, linkGz: linkGz0, fen, wangBirth });
  // 从日课单来的：照那边判的人和朝向；在这一页改了哪一样，就按改的算（盲审六 x39f-1）
  const argsKey = `${event}|${coupleKey(args.couple)}|${zhuKey(args.zhu)}`, [argsWas] = useState(argsKey), by = told?.by?.event === event && argsKey === argsWas ? told.by : null;
  const { ownCouple, forWho, linkGz, otherGz, adultNames, whoAsk, unpicked, elders, elder, whoIdx, kid, kidGz, zang, wangEv, wangGz, famZhu, adultZhu } = args;
  const couple = by ? by.couple : args.couple, zhu = by ? by.zhu && { ...by.zhu, who: args.zhu?.who, her: args.zhu?.her } : args.zhu;
  const kidName = kid ? kids.filter((k) => k.birth === kid.birth).map((k) => k.name || '孩子').join('、') /* 双胞胎一起办（r23c-2、r23-E） */ : linkGz ? `属${animalOf(linkGz[1])}的孩子` : '';
  /** 写进网址、分享链接的「为谁办」。 */
  const whoToken = linkGz ? linkWho! : whoAsk && !unpicked && !elder /* 长辈只记在本机，不进链接 */ ? tokenOf(whoIdx) : undefined;
  // 1.30.0（D-0026 第 6 条）：做寿材的上马杀日要实际岁数，只在手机上用「我家」存的生日算（选了另一位就按另一位）
  const livingBirth = LIVING_EV.has(event) && !unpicked ? elder ? elder.birth || undefined : (whoIdx === -2 ? (wifeLead(jia) ? jia.birth : jia.nvBirth) : leadBirth(jia)) : undefined;
  const owners0 = kidGz ? { [kidGz[0]]: kidName, [kidGz[1]]: kidName, 事主: kidName } : xzOwners(zhu, !!elder || jia.single || whoIdx === -2 || FOR_WHO.has(event) || !!wangGz);
  // 第六轮 B-15、C-05：婚嫁、订婚的六十女、埋儿杀按新娘出生年看，永远写新娘（「我家」那一对写上新娘的称呼），不跟以谁为主走
  // 第七轮 u3（fix15 T2）：婚嫁、订婚看的就是「我家」这一对时，两位就是主事的人——冲到他们已算进等级，不当「不主事的家人只提醒」；
  // 页面上一律叫「新郎」「新娘」（原来一处「冲新娘」一处「冲小林」）
  const leads: string[] = COUPLE_EVENTS.has(event) && ownCouple ? jiaNames(jia) : [];
  // 第九轮 K1（D-0024 第 23 条，同第八轮 T10）：「我家」那一对填了称呼的按名字叫，没填或手选生肖替别人看的叫新郎、新娘；同一页只用一种（tidy 的 pageWho 把女方、男方、新郎、新娘都换成这一种）
  const coupleWho: WhoWords = ((n) => (COUPLE_EVENTS.has(event) && ownCouple && jia.engaged && (n[0] !== '新郎' || n[1] !== '新娘') ? { 男: n[0], 女: n[1], named: true } : COUPLE_WHO))(jiaNames(jia));
  const leadRole = (v: string) => (leads.length && v === leads[0] && v !== leads[1] ? coupleWho.男 : leads.length && v === leads[1] && v !== leads[0] ? coupleWho.女 : v);
  const owners = COUPLE_EVENTS.has(event) ? { ...Object.fromEntries(Object.entries(owners0).map(([k, v]) => [k, leadRole(v)])), 女主人: coupleWho.女 /* fix15 T2：同一页不混着叫（第九轮 K1：填了称呼的是名字） */ } : owners0;
  /** 「和你家很合」里的「你家」：为孩子办写孩子（第四轮 F-82；第五轮 B-22：链接里的孩子也算）；一个人写「你」或称呼。 */
  // 第六轮回归 F-47、F-54：「为谁办」选了一位的写这一位；丧事写过世的人（填了）或主祭的人
  const jiaWord = elder ? elder.name : kidGz ? kidName : wangGz ? '过世的人' : jia.single ? jiaNames(jia)[0] : jia.engaged && ENGAGED_SELF.has(event) && !FOR_WHO.has(event) /* 第十一轮回归 h1：准备结婚的一对，一个人办的事只按本人算，称呼也按本人（同 pickArgs adultZhu 的 who[0]） */ ? zhuFor(jia)?.who?.[0] ?? jiaNames(jia)[0] : FOR_WHO.has(event) && whoAsk && !unpicked && adultNames.length ? (whoIdx === -2 ? adultNames[1] : adultNames[0]) : zang ? (zhu?.fen && !zhu.gz ? '坟的坐山' /* 没填主祭的人，变好变差都是坐山来的（第七轮 y09m-11） */ : '主祭的人') : famWho(jia);
  // 分享人的口吻（第五轮 E-02、E-03）：「你」「你家」换成「我」「我家」或这一套的名字
  const fam = shareFam(jia);
  // D-0022 第 32 点：分享里孩子只写「孩子」（带生肖，不带名字）
  // 第六轮 E-10：婚嫁、订婚一律写「新人」（不带「我家」套名、新娘称呼）；考试、理发这类只按一个人算的写那个人（一个人就是「我」），不写「我们俩」
  const coupleEv = COUPLE_EVENTS.has(event);
  const oneWho = elder ? elder.name : FOR_WHO.has(event) && !kidGz ? (jia.single ? fam /* 第二次回归 rH 新 4：一个人填了称呼写称呼，和分享里别处同一个叫法 */ : whoIdx === -2 ? adultNames[1] : adultNames[0]) : '';
  const shareOwners = Object.fromEntries(Object.entries(owners).map(([k, v]) => [k, kidGz ? '孩子' : coupleEv ? '新人' : v === '你' ? '我' : v === '你们俩' ? '我们俩' : v]));
  // 第六轮回归新发现 1、3：丧事的「和谁的配合」是过世的人或主祭的人，不是「我家」
  const shareWord = kidGz ? '孩子' : coupleEv ? '新人' : wangGz ? '过世的人' : zang ? '主祭的人' : jia.single ? fam : oneWho || fam;
  const needCouple = event === 'jiaqu' && !couple;
  /** 撕页上「去选生肖」：滚到上面头一个没选的框 */
  const toCouple = () => { const s = [...document.querySelectorAll<HTMLSelectElement>('.alm-couple select')].find((x) => !x.value); s?.scrollIntoView?.({ block: 'center', behavior: scrollBehavior() }); focusBox(s); };
  // 第八轮三 H5（z4）：婚嫁、订婚的免费预告说「和新人很合」，和会员详情「和新人的生肖六合」同一个说法（不说「你家」）
  const teaserWho = coupleEv ? '新人' : jiaWord;
  // 第八轮 X6-1（k8）：婚嫁、订婚在下面选的是别人家的新人（不是「我家」那一对）时，不拿「我家」的长辈说冲
  const foreignCouple = COUPLE_EVENTS.has(event) && !!couple && !ownCouple;
  // 会员按事选日：「我家」没填（生日；营造、搬家入宅、安床、安灶还有大门朝向，B-09）时提示「填了更准」。
  // 创始人 2026-12-07 定过必填；D-0021 第 21 点起可跳过：不挡日历，先按通用结论挑（不看你家）。
  // 第四轮 B-08：只为孩子办的，填孩子的生日就行；婚嫁选好双方生肖、丧葬填了过世的人，不另提示大人的生日
  const house = needsHouse(event);
  // D-0022 第 22 点（B-05）：丧事类只问过世的人的生年和坟的坐向，不提示填「我家」
  const needMode: false | true | 'birth' | 'kid' = !member || event === 'all' || zang ? false : KID_EVENTS.has(event) ? (kids.length ? false : 'kid') : kidGz || wangGz || (event === 'jiaqu' && couple) || jiaReady(placeShan ? { ...jia, shan: placeShan } : jia, house) ? false : house || 'birth';
  const needJia = !!needMode;
  // 第十轮 p19-N1：成服照礼办（过世后第三天），不标等级、不推日子；想另挑的点开才照吉日表排。同日课单 liChengfu
  const [liBook, setLiBook] = useState(false);
  const li = event === 'chengfu' && !liBook && !snap;
  const evOn = event !== 'all' && !li;
  const marking = evOn && !needCouple;
  const [y, m] = month.split('-').map(Number);
  const listRef = useRef<HTMLDivElement>(null);
  // 这里只在会员候选列表使用交节时刻，点开某一天时由日签独立加载。
  const jiaojieOf = useJiaojie(member && marking);
  const [holRegion, setHolRegion] = useState<HolidayRegion | ''>(holidayDefault);
  // 会员的全年候选可能越过已公布的年份。普通月历只在需要估算时才取计算库。
  const needFull = holRegion && (member || holidayTables.needsHolidayCalendar(y, m, holRegion));
  const fullHolidays = useRemote(needFull ? 'holidays' : null, () => import('../domain/holidays')).data;
  const holMod = holRegion ? fullHolidays ?? holidayTables : null;
  const hol: HolOf = (d) => holRegion ? (fullHolidays?.holidayOf ?? holidayTables.publishedHoliday)(d, holRegion) : null;
  /** 格子里写当地节日名的（第六轮 O-08）：大陆以外的地区、单日的节日（不写补假、翌日这类，也不写大陆连休）。 */
  const westHol = (h: Holiday | null) => !!h && !h.work && holRegion !== 'cn' && (/补假$/.test(h.name) /* 第九轮 DB（y2-A2）：补假日格子写「补假」，不只一个「休」配农历 */ || !/补假|翌日|第一个|假期/.test(h.name));
  // 断网后重试（第三轮 M-04）：网络回来自动再取一次，也可手点「重试」
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const on = () => setRetry((r) => r + 1);
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, []);


  // 月历（免费）与所选之事的吉凶（会员），都从服务器取。查询中或免费时不取会员内容。
  const monthKey = `month:${month}:${retry}`;
  const monthData = useRemote<AlmanacCellData[]>(monthKey, () => fetchMonth(month), () => peekMonth(month));
  // 只有填写了生日的做寿材需要按农历虚岁修正。修正模块到齐前不展示未修正的判语或分享。
  const needsAge = event === 'shoumu' && !!livingBirth;
  const ageRules = useRemote(needsAge ? 'shangma' : null, () => import('../domain/shangma'));
  const agePending = needsAge && !ageRules.data;
  const eventKey = marking && member && !agePending ? `${month}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}:${retry}` : null;
  const eventRaw = useRemote<EventAnswer>(eventKey, () => fetchEvent(month, event as EventId, couple, zhu));
  // 第二十轮 H1：做寿材逢上马杀日在这里统一封顶「凶」，下面的等级、排序、本月最好、候选、分享都用这一份
  const shangmaGz = livingBirth ? gzFor(jia, livingBirth) : undefined;
  const smFix = <T extends Judged>(ds: T[]) => (needsAge ? ageRules.data?.shangmaFix(ds, livingBirth, shangmaGz) ?? [] : ds);
  const evFixed = useMemo(() => (eventRaw.data ? { ...eventRaw.data, days: smFix(eventRaw.data.days) } : eventRaw.data), [eventRaw.data, event, livingBirth, shangmaGz, ageRules.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const eventData = { ...eventRaw, data: evFixed };
  // 宝宝的事：从这个孩子的满月日起往后挑（第三轮 B-25：满月之前的日子排成最好；第四轮 F-05：按「为谁办」选的那个孩子，全年列表、最近好日子也一样）
  // 第七轮 R6（m3）：理发剃头为还没满月的孩子办，同剃胎头从满月起排、满月前的日子灰掉（满月第一次剃头引到「剃胎头」）
  const manyueFrom = (event === 'titai' || event === 'manyue' || event === 'titou') && kid && manyueDay(kid.birth) >= todayStr ? manyueDay(kid.birth) : null;
  // 晚上 8 点以后今天不再当候选（第四轮 F-33：22:30 仍推今天）
  // 第五轮 O-05 原来海外也按北京晚 8 点切日；洛杉矶早上 6:30 就说「白天的时辰已过」（第十一轮）。替国内家人挑的，把办事地选成国内，todayStr、hourNow 就是北京的
  const late = hourNow >= 20 ? shiftDay(todayStr, 1) : todayStr;
  // 1.26.0（D-0022 第 13 点）：剃胎头满月那天逢丁，按《选择》「逢丁日……前后移一日」，前一天也能剃，不灰
  const dingShift = event === 'titai' && manyueFrom && dayGz(manyueFrom)[0] === '丁' ? shiftDay(manyueFrom, -1) : null;
  // 1.28.0（D-0024 第 5 点）：百日宴单独一个入口（判定同满月酒），从出生第 100 天起挑（同日课单 babyDays）
  // 断奶（周岁）、学坐和穿耳洞（半岁）同一个做法：太小的不推荐，不是日子好坏（盲审 t13m：第 26 天推断奶）
  const kidAt = kid ? kidSince(event, kid.birth) : undefined;
  const [kidSoon, setKidSoon] = useState(false); // 满半岁、要提早断的，点了从今天看起
  const bairiFrom = !manyueFrom && !kidSoon && kidAt && kidAt[1] !== '满月' && kidAt[0] >= todayStr ? kidAt[0] : null;
  /** 自己说了要提早几天办的（「提前两天行不行」）：从那天算起 */
  const kidEarly = saidKid && (event === 'manyue' || event === 'bairi') && span && span.from < saidKid.day ? span.from : null;
  const kidFrom = kidEarly ?? dingShift ?? manyueFrom ?? bairiFrom; // 从这天问起；逢丁挪的前一天本身不能办的，页面上不提它（dingOk，L05-F）
  /** 「满月」「百日」「周岁」「半岁」：从哪天起挑的那一天叫什么。 */
  const kidMark = kidSince(event, todayStr)?.[1] ?? '满月', notYet = `还没${kidMark === '满月' ? '' : '到'}${kidMark}`;
  const kidLate = !!kid && kid.birth <= todayStr && unborn(jiaK, kid, todayStr); // 过了预产期没生的，日子都是估的（盲审 t12m）
  // 第七轮 x19（fix14 K15）：满月酒、百日宴的日历上标出这个孩子的百日（出生第 100 天，同日课单 babyDays）
  const bairi = (event === 'manyue' || event === 'bairi') && kid ? shiftDay(kid.birth, 99) : null;
  // 点进来的那天定的是领证还是婚礼，按定的来（D-0042 ①）
  const [lz, setLz0] = useState(() => ((own) => (own.length === 1 ? own[0].name === '领证' : initial.cert ?? (own.length ? hashParam('n') === '领证' : readLocal<boolean>('huangli.lingzheng') === true)))(comingDates('').filter((x) => x.event === 'jiaqu' && x.date === (initial.date ?? hashParam('huan'))))); // 「换一天」点的是哪天的，就照那天定的是哪件（盲审七 y03m-2：点领证的「换一天」，开的是换婚礼）
  // 装修开工了的，搬家从两个月后列起，和首页同一处（N24-A）；能早搬的、前一件不用等的，点一下就看近的
  const [moveSoon, setMoveSoon] = useState(false);
  const [, setRenoN] = useState(0); // 改了工期重算一遍
  const reno = (event === 'banjia' || event === 'anchuang') && !moveSoon ? ((d) => (d > todayStr ? d : ''))(moveFrom(todayStr, event)) : '';
  // 第十一轮 r09-8：搜「买车」进来的，一路写「买车」
  // 「看看原因」点进来的：「这天书上怎么说」直接打开，停在差在哪那一段（N19-3）
  const [yearImg] = useState(() => hashParam('year') === '1'); // 按事页「存成一张长图」点进来的
  const [why1] = useState(() => hashParam('why') === '1');
  /** 打过字进来的，答案卡底下留一行求助（认词总会漏）；点事项进来的不出。 */
  const [typed, setTyped] = useState<string | null | false>(null);
  const [saidW, setSaidW] = useState(() => {
    if (event === 'all') return '';
    if (event === 'kaoshi' && calBack?.n) return /面试/.test(calBack.n) ? '面试' : ''; // 日历里点的是考试，抬头不跟着后来记的面试叫（06j-1）
    // 这两件跟着网址走（n=），存着的叫法只用一次：不然下回点「上任入职」又进了辞职
    const n = (hashParam('n') ?? '').replace(event === 'kaoshi' ? /^.+(考试|面试)$/ /* 日历里那条叫「高数考试」，页面上只分考试、面试 */ : /$^/, '$1'), w = OWN[n] === event || STEP_NAME[n] === event || !!linkName(n) || (event === 'kaiye' && n === '开工') || (event === 'kaoshi' && /^(考试|面试)$/.test(n)) || byCourt(event, n) /* 「后面还有面试的」点进来就是面试（N29d-1） */ ? n : (!snap && event !== 'jiaqu' /* 领证另记 */ && pv0?.said && keepSaid(event, '', pv0.said).said) || saidOf(event) || (event === 'kaoshi' && !snap ? lastExam() : '');
    if (OWN[w]) keepSaid(event);
    // 点回定好的哪一天，就照那天定的是哪件：定了订婚、又看过一眼过大礼的，点「订婚」进来不能成了过大礼（盲审五 w04f-2）
    const at = snap || hashParam('n') ? '' : [initial.date, hashParam('huan')].find((d) => d && readPicked()[event]?.includes(d)), was = at ? calledAs(event, at) : '';
    if (at && event === 'kaoshi') return MIAN.test(was) || /见工/.test(was) ? '面试' : ''; // 点开定好的哪天，就照那天是考试还是面试（盲审五 w55f-2）
    if (at && was !== w && (isOwnOne(was) || isOwnOne(w))) return keepSaid(event, '', isOwnOne(was) ? was : '').said;
    return w;
  });
  const [dian0] = useState(() => ((s) => (fieldHelp(s) ? '' : s))(cutText(cleanName(hashParam('dian') ?? ''), 10))), dian = event === initial.event && !openOf(event, false).some((x) => x.date === selected && !x.name.startsWith(dian0)) ? dian0 : ''; // 「我的」里替哪家店去挑的（34i-1）；停在别家店定的那天、店名改掉了的，照平常看
  const [hadCar] = useState(() => ((x) => !!x.on && !!x.wd)(readDrive()) /* 没选好哪几天的，那一行一直留在页顶（盲审六 x25f-10） */), driveUp = event === 'chuxing' && !snap && !hadCar && /车|货|长途|带团/.test(saidW);
  // 刚剪过头发：好日子从三周后列起（L02-2），上面先说一句哪天剪的。这回搜的是染、烫的不接：多半是替家里人看，年前那几天不能收走（r02f-5）；上回染的、烫的就是自己，照接（r01h-2：提醒叫 23 日去，点进来叫他明天）
  const cut = event === 'titou' && !kid && (!/[染烫]/.test(saidW) || /[染烫]/.test(eventState('titou', todayStr).name ?? '')) ? justCut(todayStr) : '';
  const cutQ = cut && askCut(todayStr);
  // 动过手术养着的半个月：理发、染发、洗头从养好那天列起，和首页「先养着」同一处算（r10h-1：首页叫先养着，点进来头一句今天上吉）
  const nurse = (event === 'titou' || event === 'muyu') && !kid && !snap ? healing(todayStr) : undefined;
  // 准备结婚、两人生日都填了、在内地登记的：没到法定年龄的日子去了也办不了，从够了那天列起，和合婚同一句（盲审五 w03m-1）
  const ageFrom = event === 'jiaqu' && lz && !snap && jia.engaged && jia.birth && jia.nvBirth && (!holRegion || holRegion === 'cn') ? ((d) => (d > todayStr ? d : ''))(canMarryFrom(jia.birth, jia.nvBirth)) : '';
  const restTo = nurse ? Array.from({ length: 16 }, (_, i) => shiftDay(todayStr, i)).find((d) => !healing(d))! : cut && !cutQ ? shiftDay(cut, 21) : ageFrom || reno;
  // 辞职、老店老厂年后开工：书上没有这一条，另有一张短单子，不进月历（ui/OwnDays.tsx）
  const own = !snap && OWN[saidW] === event ? saidW : '';
  // 还在养着就点了那天：先说清，按钮写成「问过医院了，就定这天」（r10h-1）
  /** 做七没完：今日那格写「先不理」，点进来先说为什么（盲审 s11） */
  const sadHair = useRemote(event === 'titou' || event === 'chuxing' ? `sad:${todayStr}` : null, () => import('../services/digest').then((m) => !!m.homeNow(todayStr).qi?.(todayStr))).data, sadGo = event === 'chuxing' && !!sadHair;
  const resting = !!nurse && !!selected && selected < restTo!;
  // 婚礼定了的，那个月看的是婚床：只给婚礼前一个月里的，冲新人的让开；翻到别的月份照常挑（N04-2～5）
  const bed0 = event === 'anchuang' && !snap ? bedSpan(jia, todayStr) : undefined;
  const bedYear = useRemote(event === 'anchuang' && !snap && !bed0 ? `bedyear:${todayStr}:${JSON.stringify(jia)}` : null, () => import('../services/wojia').then((m) => m.bedSoon(todayStr) ?? null)).data; // 快到挪床的好年份了，先说（r17i-6）
  const wedBedOf = (m: string) => (bed0 && m >= bed0.from.slice(0, 7) && m <= bed0.to.slice(0, 7) ? bed0 : undefined), wedBed = wedBedOf(month);
  // 有先后的一串事（34j-1）：开业定了的，签约、装修只给那以前的；签了约的，装修从签约以后给。点「都看」不限
  const order = event === 'all' || snap || moveSoon ? {} : orderOf(event, event === 'jiaqu' && lz ? '领证' : saidW, dian, todayStr), hiTo = order.hi?.to ?? '';
  const bedOf = (m: string): BedSpan | undefined => wedBedOf(m) ?? (hiTo && m <= hiTo.slice(0, 7) ? { wed: '', from: '', to: hiTo, hit: {} } : undefined), bed = bedOf(month);
  // 车还没提的，过户从提车第二天看起（r09c-1）
  const car = /^过户|^上牌|^头一次出远门/.test(saidW) ? comingDates(todayStr).find((x) => CAR.test(x.name))?.date : undefined;
  // 免费预告只答今天起的（不能一段段往后问）：提车以前的几天当「不算」的传过去，起算日不动（r09d-1）
  const growTo = event !== 'bairi' && bairiFrom ? bairiFrom : ''; // 半年、一年以后的，预告只答近处，同「接着办的那件」一样从那天数
  const from0Of = (m: string) => [late, growTo ? '' : kidFrom ?? '', restTo, bedOf(m)?.from ?? ''].sort().at(-1)!, from0 = from0Of(month);
  // 接着办的那件（网址 af=）从前一件的第二天起找（N02f-1）；翻回更早的月份是自己要看，照常
  const same = event === initial.event && (!initial.name || saidW === initial.name);
  const lo = order.lo && !(reno && order.lo.x.event === 'zhuangxiu') && (!hiTo || order.lo.from <= hiTo) ? order.lo.from : '';
  const after = moveSoon ? '' : [(same && initial.after) || '', car ? shiftDay(car, 1) : '', lo].filter((d) => !hiTo || d <= hiTo).sort().at(-1) ?? '';
  const startOf = (m: string) => growTo || (after > from0Of(m) && !(kidFrom && kidAt && after <= kidAt[0]) /* 前一件就是满月、百日那天，页上已写从那天起（盲审 t13m） */ && m >= after.slice(0, 7) ? after : !moveSoon && lo && !hiTo ? order.los!.map((x) => x.from).filter((d) => d > from0Of(m) && d.slice(0, 7) <= m).sort().at(-1) ?? '' : ''), start = startOf(month);
  const loAt = order.los?.find((x) => x.from === start);
  /** 点到了前一件以前、后一件以后：明说（盲审六 x51m-1：先下葬、后出殡）。 */
  const outOf = (d: string) => ((x, w) => (x ? `${inShop(x.name)}定在${mdOf(x.date)}，这天在它${w}` : ''))(...((lo && d < lo && !(event === 'jiaqu' && d === order.lo!.x.date) /* 领证、婚礼能放同一天 */ ? [order.lo!.x, '前面'] : hiTo && d > hiTo && !(event === 'jiaqu' && d === order.hi!.x.date) ? [order.hi!.x, '后面'] : [undefined, '']) as [Coming | undefined, string]));
  const from = start || from0;
  const titouLead = useTitou(todayStr, from, zhu, event === 'titou');
  const sangOk = useRemote(`sang:${event}:${todayStr}`, () => sangReady(todayStr).then(() => 1)).data; // 刚记的忌日、刚定的日子先算进来，再说推哪天（N37g-1）
  // 「换一天」要换掉的那天（事|日期）：不列、不数、不再推它
  const [awayAt, setAwayAt] = useState(() => `${initial.event}|${/^\d{4}-\d\d-\d\d$/.exec(hashParam('huan') ?? '')?.[0] ?? ''}`);
  const awayDay = awayAt.startsWith(`${event}|`) ? awayAt.slice(event.length + 1) : '';
  // 开业前只剩一天能装修的，照实说是哪天（34j-1）
  const toHi = order.hi ? `${month > todayStr.slice(0, 7) && month <= order.hi.x.date.slice(0, 7) ? `${Number(month.slice(5))}月1日到` /* 从看着的那个月找起，更早的没找，照实说（盲审七 y03m-3） */ : ''}${Number(order.hi.x.date.slice(5, 7))}月${Number(order.hi.x.date.slice(8))}日${inShop(order.hi.x.name)}以前` : ''; // 后一件定了的只给到那天，不说「12 个月里没有」（盲审三 t03m-7）
  const inFrom = [lo, late].sort()[1], inR = useRemote(hiTo && (event !== 'jiaqu' || !!couple) ? `between:${event}:${inFrom}:${hiTo}:${coupleKey(couple)}:${zhuKey(zhu)}:${awayDay}:${lz}` : null, () => leftDaysIn(inFrom, hiTo, { e: event as EventId, couple, zhu }, (d) => d !== awayDay && (!(WORK_FIRST.has(event) || (event === 'jiaqu' && lz)) || isOfficeDay(d, hol(d)))));
  const onlyDays = bed && inR.data && inR.data.length < 4 ? inR.data : [];
  /** 搜「回国、回老家」进来的：归忌说的就是远行回家，那几天不往上推，点到了头一句就说（盲审六 x18m-1）；等级不动。 */
  const backsOf = (m: string) => (event === 'chuxing' && /回(?:国|家|乡|老家|娘家|程)|返[乡程]/.test(saidW) ? guijiDays(`${m}-01`, 400, (d) => dayGz(d)[1]) : []);
  const backs = useMemo(() => backsOf(month), [event, saidW, month]);
  /** 看哪个月都是这一份：本页那张卡、存成图片的「全年一览」（盲审七 y34f-1：图没按新人的生肖算） */
  const skipOf = (m: string, bk = backsOf(m)) => {
    if (event === 'all') return undefined;
    const st = startOf(m), own = skipDays(event, `${m}-01`, jia, todayStr, (d) => !!hol(d) && !hol(d)!.work, wedBedOf(m))?.filter((d) => !onlyDays.includes(d)); // 只剩那一两天的，放假也照推
    return st ? [...Array.from({ length: 31 }, (_, i) => shiftDay(st, i - 31)).filter((d) => d >= `${m}-01`), ...(own ?? [])] : bk.length ? [...(own ?? []), ...bk] : own;
  };
  const skip = useMemo(() => skipOf(month, backs), [event, month, holMod, jia, JSON.stringify(bed?.hit), start, sangOk, onlyDays.join(), backs]);
  // 没选事的大日历首句和今日页同一句，自己慢半拍的那天也一样（03-A、N08-2）
  // 还没出生的日子不评等级（第四轮 F-37：出生前标「上吉」）
  const bornOn = KID_EVENTS.has(event) && kid && kid.birth > todayStr ? kid.birth : null;
  const manyueLater0 = (manyueFrom ?? bairiFrom) && (manyueFrom ?? bairiFrom)!.slice(0, 7) > month ? manyueFrom ?? bairiFrom : null;
  // 免费用户：本月有几天、最好那一天的日期与等级（第三轮 D-03），理由与时辰留给会员；按「我家」算，和会员同一套（第三轮 D-01）
  // 第七轮 C12：家有孕妇时安床按胎神排后（和会员最吉同一挑法），并带胎神那一句
  // 第八轮 R4-2：整月都过了预产期的不按孕妇；D-0036 第 7 条：预产期所在那个月按天判（预产期发给服务器，和会员 pregnantOn 一致）
  const pregOf = (m: string) => expecting(jia, `${m}-01`) && ['anchuang', 'anzao', 'banjia'].includes(event), preg = pregOf(month);
  const pDue = preg ? jiaDue(jia) : undefined;
  /** 预产期前三周到出月子：那天离预产期几天，卡上、更早的那句都写明（盲审五 w56m-2、4）。 */
  const near0 = jia.pregnant && ['anchuang', 'banjia', 'qiuyi'].includes(event) ? jiaDue(jia) : undefined;
  const dueSay = (d: string) => ((n) => (n >= -21 && n < 0 ? `离预产期只有 ${-n} 天` : n === 0 ? '正是预产期' : n > 0 && n <= 40 ? `预产期后 ${n} 天，多半在坐月子` : ''))(near0 ? daysTo(d, near0) : 99);
  const [previousMember] = useState(wasMember);
  // 第十轮：考试面试、签约、领证要对方上班
  const officeDay = (d: string): boolean => isOfficeDay(d, hol(d));
  // 第十轮 p13-1、p13-2：婚嫁页点「只是领证」（或从搜「领证」进来）只列工作日，不说接亲、拜堂
  useEffect(() => { if (initial.cert !== undefined || (event === 'jiaqu' && hashParam('huan'))) writeLocal('huangli.lingzheng', lz || null); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 首页「接着看」跟着这回开的是哪件
  const setLz = (v: boolean) => { setLz0(v); writeLocal('huangli.lingzheng', v || null); if (v) setWkOnly(false); /* 第十轮复测 p13-N3：和「只看周末」只能选一个 */ };
  const cert = event === 'jiaqu' && lz;
  const [wkOnly, setWkOnly] = useState(!!initial.weekend);
  /** 搜的那句里说了要让开哪几天的（「避开周末搬家」「正月以外」）：名单、预告、往后找都不算那几天。换一件事、点「都看」就收 */
  const [off, setOff] = useState<Off | null>(null);
  /** 搜的那句里说了哪几天的（「明年五一前后结婚」）：停到那一段，推哪天、默认停在哪天都只在里头找，卡上面先答那几天行不行（SpanSay）。换一件事就收。 */
  /** 几点那段才行（「下午能搬家的」）；按不上的那半句（「不下雨」），直说没按 */
  const [hours, setHours] = useState<Hours | null>(null), [miss, setMiss] = useState('');
  /** 照话里哪几个字进来的，还说了哪件（「剪头发跟提车想同一天办」） */
  const [heard, setHeard] = useState<(HeardSay & { q: string }) | null>(null);
  const noChun = event === 'jiaqu' && chunCount(lunarYearOf(`${month}-15`)) === 0;
  // 第十轮复测 p13-N1、p24-N1：免费预告、往后最近、全年天数都由服务器按同一条只数工作日
  /** 过户、上牌也要窗口开门才办得成：和领证一样只看上班日（原来「周四周五哪天上牌」荐到元旦）。 */
  const atWin = (cert && !wkOnly /* 领证也能只看周末：有的地方周末办（盲审三 t16m-2） */) || (event !== 'all' && /过户|上牌/.test(saidW)), certWd = atWin ? holRegion || 'x' : undefined;
  // 第十轮复测 p13-2：只是去领证的，页上就叫「领证」
  const mWord = (start || restTo).startsWith(month) ? `${dayLabel(start || restTo)}起` /* 前几天还轮不到，没算在「最好」里 */ : month === todayStr.slice(0, 7) ? '本月' : `${m}月`;
  const evL = cert ? '领证' : saidW || eventLabel(event);
  /** 他的叫法接在「适合、能」后面读得通：「去迪士尼」「做核磁」 */
  const saidDo = sayDo(event, saidW);
  /** 问的是手术：不推哪天，也不说「手术：上吉」，下面的结论只按看病说（盲审六 x60f-2） */
  const seeW = event === 'qiuyi' ? saidW || openOf(event, cert).find((x) => x.date === selected)?.name || '' : '';
  /** 产检是医院约的：不数好日子、不说哪天差在哪，老书的话点开才看（盲审七 y56f-9）。 */
  const yunGo = event === 'qiuyi' && !snap && (/产检|孕检|产科|唐筛|排畸|糖耐|胎心|保胎/.test(seeW) || expecting(jia, todayStr)), [yunOn, setYunOn] = useState(false), yunOff = yunGo && !yunOn;
  const op = yunGo || /手术|开刀|动刀/.test(seeW);
  const doL = cert ? '领证' : op ? doLabel(event) : saidDo || doLabel(event);
  const mian = event === 'kaoshi' && MIAN.test(openOf(event, cert).find((x) => x.date === selected)?.name ?? saidW);
  const openW = event === 'kaoshi' && openOf(event, cert).some((x) => x.date === selected) ? (mian ? '面试' : '考试') : saidW; // 停在定好的那天，照那天是考试还是面试认（盲审五 w55f-1）
  const ownSay = cert ? '' : saidW || openOf(event, cert).find((x) => x.date === selected)?.name || '', carSay = event === 'qiyue' && /提.*车|买车|新车/.test(ownSay);
  // 开庭这类日子是法院定的：和考试同一张卡，问是哪天，不挑、不评
  const courtW = [openOf(event, cert).find((x) => x.date === selected)?.name, saidW].find((n) => byCourt(event, n)) ?? '', ting = !!courtW, exam = event === 'kaoshi' || ting;
  const fixAsk: [string, string] | undefined = ting ? [`哪天${courtW}？`, '出门'] : event === 'qiuyi' && /手术|住院/.test(ownSay) ? [`哪天${/手术|住院/.exec(ownSay)![0]}？`, '出门'] /* 定的是手术，回头又问「看病」（盲审四 v10f-8） */ : FIXED_ASK[event];
  /** 二月二剃头是风俗，照书是凶也照剃，和典籍那边一个说法 */
  const dragonOn = (d: string) => (event === 'titou' ? ((x) => (x.m === 2 && x.d === 2 ? '二月二' : ''))(lunarMd(d)) : '');
  const [selfPick, setSelfPick] = useState(false);
  const goSay = (tier = '') => exam && selfPick ? '' /* 日子能自己挑的，不再说「日子是定的」（盲审二 s14f-2） */ : noFlat(goAnyway(event, tier, goName), event === 'chuxing' && selected ? bigAvoid(selected) : '');
  const mianW = /面[签谈]/.exec(saidW)?.[0] ?? (/签证/.test(saidW) ? '面签' : '面试');
  const goName = mian ? '面试' : ting ? courtW : event === 'kaoshi' ? saidW || openOf(event, cert).find((x) => x.date === selected)?.name : event === 'chuxing' && selected ? niangName(saidW, lunarMd(selected)) || undefined : (selected && dragonOn(selected)) || undefined;
  const previewMonth = marking && month >= (ageFrom || todayStr).slice(0, 7) /* 还没到登记年龄的月份不推哪天 */;
  const asMember = member || (previousMember && entitlement === 'checking'); // 只管版面和占位，内容仍等服务器确认
  const reservePreview = previewMonth && !previousMember && !exam;
  const offWo = WORK_FIRST.has(event) && (event !== 'kaoshi' || !!mian) /* 科目考试周末也能约；面试才要上班日（盲审六 x55f-Z3） */ ? holRegion || 'x' : undefined;
  // 他说的时间，这几样合成一份交给服务器，那边一处筛；翻到那一段以外的月份就不按那一段
  const spanOn = span && !exam && month >= span.from.slice(0, 7) && month <= span.to.slice(0, 7) ? span : null, hrOn = hours && !exam && !NO_HOUR.has(event as EventId) ? hours : null;
  const cutW = useMemo(() => ({ ...(off ? { off: bits(month, 1096, off.ok) } : {}), ...(spanOn ? { sp: bits(month, Math.min(1096, daysTo(spanOn.to, `${month}-01`) + 1), (d) => inSpan(spanOn, d)), ...(/(?:后|起|开始)$/.test(spanOn.say) ? { sa: '1' } : {}) } : {}), ...(hrOn ? { hr: `${hrOn.a}-${hrOn.b}` } : {}) }), [month, off, spanOn, hrOn]);
  const cutKey = off || spanOn || hrOn ? `:${off?.say ?? ''}:${spanOn ? spanOn.days ?? `${spanOn.from}${spanOn.to}` : ''}:${cutW.hr ?? ''}` : '';
  const palYears = jia.partners?.map((p) => p.year).join() ?? ''; // 合伙人改了，推哪天要重查
  const teaserKey = previewMonth && !agePending && (entitlement === 'free' || member) && (!exam || (selfPick && !ting)) /* 考试的日子是别人定的，不推哪天（D-0042 L01-6）；点了「能自己挑」的，和别的事一样标（盲审六 x55f-Z2） */ ? `${month}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}:${from}:${preg ? `p${pDue ?? ''}` : ''}:${certWd ?? ''}:${offWo ?? ''}${needsAge ? `:${livingBirth}` : ''}${backs.length ? ':gui' : ''}${bed ? `:${bed.to}${Object.keys(bed.hit)}` : ''}${awayDay && `:${awayDay}`}${onlyDays.length ? `:${onlyDays}` : ''}${PARTNER_EV.has(event) && palYears ? `:${palYears}` : ''}${cutKey}` : null;
  const skipP = useMemo(() => {
    if (event === 'all' || snap) return skip;
    const old = needsAge && ageRules.data ? Array.from({ length: 480 }, (_, i) => shiftDay(`${month}-01`, i)).filter((d) => ageRules.data!.shangmaAge(livingBirth!, d)) : []; // 按岁数不能做寿材的那几天，上面也不推（盲审六 x11m-1）
    return old.length ? [...(skip ?? []), ...old] : withPals(skip, event, `${month}-01`, jia, placeName);
  }, [skip, event, month, jia, placeName, snap, needsAge, livingBirth, ageRules.data]);
  const askTeaser = (when: 'now' | 'year', away = awayDay) => fetchTeaser(month, event as EventId, from0, couple, zhu, preg, pDue, when, certWd, offWo, skipP, bed?.to, away, cutW);
  /** 「全年一览」那张图每个月问的：新人、我家、合伙人、让开的几天，都和翻到那个月时一样；他说的「哪一段」不带，图上是全年 */
  const askMonth = (m: string) => { const st = startOf(m), p = pregOf(m), sk = withPals(skipOf(m), event as EventId, `${m}-01`, jia, placeName); return fetchTeaser(m, event as EventId, from0Of(m), couple, zhu, p, p ? jiaDue(jia) : undefined, 'month', certWd ?? (cardOpts.onlyWork ? offWo : undefined) /* 卡上只列上班日的，图上也是 */, undefined, sk, bedOf(m)?.to, awayDay, off ? { off: bits(m, 1096, off.ok) } : undefined).then((t0) => {
    const t = st ? cutBefore(t0, st) : t0, T = ['上吉', '次吉', '平'], top = cardRows(t, { ...cardOpts, month: m, skip: sk, marks: undefined }).map((c) => c.day).filter((d) => d.date.startsWith(m)).sort((a, b) => T.indexOf(a.tier) - T.indexOf(b.tier))[0];
    return top ? { ...t, lead: top } : t; // 那个月卡上头一个最好的
  }); };
  const yearWhose = `${couple ? `已按${[couple.groom && `新郎属${animalOf(couple.groom)}`, couple.bride && `新娘属${animalOf(couple.bride)}`].filter(Boolean).join('、')}算${couple.groom && couple.bride ? '' : `，${couple.groom ? '新娘' : '新郎'}的还没选`}` : event === 'dinghun' ? '还没按双方的生肖算' : zhu ? `已按${shareWord}的情况算` : '还没按家里人的生肖算'}${off ? `，${off.say}` : ''}`;
  // 头一个荐的逢杨公忌这类、下个月头几天就有一样好的：荐那天（和首页同一处）；说了钟点的不补，那几天的钟点还没查
  const addDodge = async (t: Teaser): Promise<Teaser> => event === 'all' || !rowCard(event) || month !== todayStr.slice(0, 7) || awayDay || hours ? t : { ...t, dodge: (await dodged(start ? cutBefore(t, start) : t, cardOpts, { e: event, couple, zhu }, (d) => (!off || off.ok(d)) && (!span || inSpan(span, d)))).dodge };
  const teaser = useRemote<Teaser>(teaserKey, async () => { const t = await askTeaser('now'); return needYear(t) ? t : addDodge(t); });
  // 第十一轮 p35-11：这个月先说；一天都没有时再去问往后 12 个月（原来一起算，手机上要等 5 到 11 秒）
  const teaserGot0 = teaser.dataKey === teaserKey ? teaser.data : null;
  const teaserGot = useMemo(() => (teaserGot0 && needsAge && ageRules.data ? cutBefore(teaserGot0, (d) => !ageRules.data!.shangmaAge(livingBirth!, d)) : teaserGot0), [teaserGot0, needsAge, livingBirth, ageRules.data]);
  const teaserNow = useMemo(() => (teaserGot && start ? cutBefore(teaserGot, start) : teaserGot), [teaserGot, start]);
  // 第十一轮 p16-N7、r03-3、r30-3：只有「平」的、周末没有的、最好那天不上班的，也往后找，直接说是哪天
  const isWkend = (d?: string) => !!d && weekday(d) % 6 === 0 && !hol(d)?.work; // 调休上班的不算周末（N02-12）
  // 看病列出的几天里有周末的，不另说「周末没有好日子」
  const wkListed = (t: Teaser) => event === 'qiuyi' && !!t.days?.some((d) => isWkend(d.date));
  const lackWk = (t: Teaser) => !!t.best && !wkListed(t) && !cert && !offWo && !SANG.has(event) && !t.weekend && !t.spring && !isWkend(t.best.date) && !isWkend(t.lead?.date) && !isWkend(t.near?.date);
  const lackOff = (t: Teaser) => !!offWo && !!t.best && !officeDay((t.lead ?? t.best).date) && !t.office;
  const needYear = (t: Teaser) => (!t.top || lackWk(t) || lackOff(t)) && !t.year;
  const yearAsk = teaserKey && teaserNow && needYear(teaserNow) ? `year:${teaserKey}` : null;
  const teaserYear = useRemote<Teaser>(yearAsk, async () => { const y = await askTeaser('year');
    // 换一天是从那天的月份往后找的：更早的月份里还能办的，一起说出来，不叫人以为只能拖到后年（盲审二 s25m-4）
    const y0 = awayDay && !bed && !cutKey && month > todayStr.slice(0, 7) ? (await fetchTeaser(todayStr.slice(0, 7), event as EventId, todayStr, couple, zhu, preg, pDue, 'year', certWd, offWo, skipP, undefined, awayDay).catch(() => null))?.year : undefined, was = y0?.near && y0.near.tier !== '平' && y0.near.date < month ? { date: y0.near.date, tier: y0.near.tier, sj: y0.near.sj ?? '', ...(y0.near.nh ? { nh: true as const } : {}) } : y0?.over;
    if (y.year && was && was.date < month) y.year = { ...y.year, over: was };
    return teaserNow ? { ...y, dodge: (await addDodge({ ...teaserNow, year: y.year })).dodge } : y; });
  // 月历到了，选了事项的还要等「哪天最好」那张卡说完、画出来：别的小块不和它抢网、抢机器
  const seen1 = (monthData.dataKey === monthKey || !!monthData.error) && (event === 'all' || ((!!teaser.data || !!teaser.error || (!teaserKey && entitlement !== 'checking')) && (!yearAsk || !!teaserYear.data || !!teaserYear.error)));
  useEffect(() => { if (!seen1) return; const id = requestAnimationFrame(() => setTimeout(firstViewReady)); return () => cancelAnimationFrame(id); }, [seen1]);
  const yearGot = yearAsk && teaserYear.dataKey === yearAsk ? teaserYear.data?.year : undefined;
  // 这个月一天都没有的，等往后那一份也到了一起出：不先写「没有」、一眨眼又翻到下个月（盲审五 w46m-4）
  const waitYear = !!yearAsk && !teaserNow!.top && !yearGot && !teaserYear.error && month === todayStr.slice(0, 7);
  const teaserData = useMemo(() => (waitYear ? undefined : teaserNow && yearGot ? ((t) => (start ? cutBefore(t, start) : t))({ ...teaserNow, year: yearGot, dodge: teaserYear.data?.dodge }) : teaserNow), [teaserNow, yearGot, start, waitYear]);
  // 这天在不在他说的时间里：会员那份名单、默认停在哪天，和卡上同一个认法。那一段里一天能办的都没有（out）就放开，卡上写明不在里头
  const out = !!teaserData && teaserData.out !== undefined, inHr = hrOn ? teaserData?.inHr : undefined, cutOn = !!off || (!!spanOn && !out) || !!inHr, cutTag = `${cutKey}${out}${inHr ?? ''}`;
  const cutOk = (d: string) => (!off || off.ok(d)) && (!spanOn || out || inSpan(spanOn, d)) && (!inHr || !d.startsWith(month) || inHr.includes(d));
  const uncut = () => { setOff(null); setSpan(null); setHours(null); setMiss(''); };
  // 「周末搬家」，这个周末没有能办的：往后也只列周末，不先荐一个周五（盲审七 y01f-7）；点了「都看」就不再收窄
  const wkSpan = useRef<Span | null>(null);
  useEffect(() => { if (!span || off || wkSpan.current === span || !/周末$/.test(span.say) || !teaserData?.out || weekday(teaserData.out.date) % 6 === 0) return; wkSpan.current = span; setOff({ ok: (d) => weekday(d) % 6 === 0, say: '只要周末', list: '下面只列周六、周日' }); }, [span, off, teaserData]);
  // 第十轮复测 p34-N2：「可以考虑的」比最近的好日子早的，那个月也给一个按钮
  const flatMonth = ((yr) => (yr?.near && yr.first && yr.first.slice(0, 7) !== month && yr.near.tier !== '平' && yr.first.slice(0, 7) < yr.near.date.slice(0, 7) ? yr.first.slice(0, 7) : ''))(teaserData?.year);
  // 第六轮 D-0023 第 1 点（H-38、A-04 k22）：免费从今日点进来，这天这件事的等级和今日「常看的」同一个结论（同一接口），免费也看得到等级（理由仍是会员内容）
  // 第十一轮 r06-1、r14-1（D-0039）：点哪一天都给这一个等级——原来点月历只给通用宜忌（绿条「吉利的一天」），刷新后同一天变「凶」；理由、几点办、整月标记仍是会员内容
  // 第十轮复测 p16-1、p16-N1：免费填好「我家」后，原来最好那天变成了什么也说；点那天看到的是按家里算的同一个等级
  const [freeWas, setFreeWas] = useState<{ date: string; tier: string; event: string } | null>(null);
  const fwKey = freeWas && freeWas.event === event && marking && entitlement === 'free' && zhu ? `fday:${freeWas.date}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const freeNow = useRemote<OftenAnswer>(fwKey, () => fetchOften(freeWas!.date, 1, [{ e: event as EventId, couple, zhu }]));
  const freeNowRow = freeNow.dataKey === fwKey ? freeNow.data?.days.find((d) => d.date === freeWas?.date)?.tiers[0] : undefined;
  const freeWorse = !!freeNowRow && !!freeWas && TIERS5.indexOf(freeNowRow.tier) > TIERS5.indexOf(freeWas.tier);
  // 第十一轮 r36-2（D-0039 第 6 条）：为什么变，免费说一句
  const fwhyKey = freeNowRow && freeWas && freeNowRow.tier !== freeWas.tier && !freeNowRow.none ? `why:${fwKey}` : null;
  const fwhy = useRemote<string>(fwhyKey, () => import('../services/pickedCheck').then((m) => m.whyOf(event as EventId, freeWas!.date, jia)));
  const whyMoved = fwhyKey && fwhy.dataKey === fwhyKey ? fwhy.data : '';
  const byMe = `按${elder ? `${elder.name}的` /* 谁看病按谁算（盲审七 y10f-5） */ : jia.single ? '你的' : COUPLE_EVENTS.has(event) && couple?.brideGz && couple.groomGz ? '两人的' : '家里人的'}出生年${zhu?.shan && needsHouse(event) ? '和大门朝向' : ''}算`;
  const freeMd = freeWas ? `${yearOf(freeWas.date, todayStr)}${md(freeWas.date)}` : '';
  const freeSay = !freeWas || !freeNowRow || yunGo || (kidFrom && freeWas.date < kidFrom) /* r23-9：还没满月的日子变没变不提 */ ? '' : freeNowRow.tier === freeWas.tier ? `${freeMd}${byMe}，还是「${freeWas.tier}」。` : `${freeMd}${byMe}，${movedSay(freeWas.tier, freeNowRow.tier, freeNowRow.none && freeWorse ? '白天没有能用的时辰' : whyMoved ?? '', event)}。`;
  // D-0022 第 33 点（E-11）：链接交服务器核对签名。改过的不显示结论，说「分享内容未通过核对」；旧的不带签名的照常打开，但不显示等级，只引导自己查
  const signedQ = calBack?.told || (gotLink?.sig && gotLink.tier ? gotLink.q : '');
  const snapVerify = useRemote<Awaited<ReturnType<typeof verifyLink>>>(signedQ ? `verify:${signedQ}` : null, () => verifyLink(signedQ));
  const snapState: 'old' | 'checking' | 'ok' | 'bad' | 'error' = gotLink && !gotLink.tier ? 'bad' : !gotLink?.sig ? 'old' : snapVerify.data?.ok === true ? 'ok' : snapVerify.data?.ok === false ? 'bad' : snapVerify.error ? 'error' : 'checking';
  const snapOk = snapState === 'ok';
  /** 对方那边算好、核过签名的。这台手机没有两位新人生日、没填「我家」的，整页都照他那边说（given，含当时点了「就定这天」记下的），不拿这边的粗看打架（r12h-1）。 */
  const onLink = !!initial.date && selected === initial.date && event === initial.event;
  const theirs = onLink && (calBack?.told ? snapVerify.data?.ok : snapOk) ? toldOf(signedQ) : null;
  const given = (COUPLE_EVENTS.has(event) ? couple?.brideGz && couple.groomGz : zhu?.gz || zhu?.nv || zhu?.shan) || !selected || event === 'all' ? null
    : theirs && (!COUPLE_EVENTS.has(event) || ((couple?.bride ?? '') === (initial.bride ?? '') && (couple?.groom ?? '') === (initial.groom ?? ''))) ? theirs : toldAt(event, selected);
  const fdKey = marking && entitlement === 'free' && selected && selected >= todayStr ? `fday:${selected}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  // 填了生日的多取一份不看生日的，两份等级不同就说为什么（r10-6、r16-9）；婚嫁按新人看，不比
  const freeDay = useRemote<OftenAnswer>(fdKey, () => fetchOften(selected!, 1, [{ e: event as EventId, couple, zhu }, ...(zhu && event !== 'jiaqu' ? [{ e: event as EventId, couple }] : [])]));
  const [freeDayRow, freeDayBase] = (freeDay.dataKey === fdKey && !given ? freeDay.data?.days.find((day) => day.date === selected)?.tiers : undefined) ?? [];
  const freeMoved = !!freeDayRow && !!freeDayBase && freeDayRow.tier !== freeDayBase.tier && !freeDayRow.none && !freeDayBase.none;
  const freeDayTier = freeDayRow?.tier;
  const previewTier = given?.tier ?? [teaserData?.best, teaserData?.lead, teaserData?.weekend, teaserData?.day].find((d) => d && d.date === selected)?.tier ?? freeDayTier;
  const freeDayWg = freeDayRow?.wg?.split('、');
  // D-0042 ①：这天已经定了，整页站在用户这边——只说已定、几点好、备什么；等级和理由收进「这天书上怎么说」，点了「换一天」才回到挑日子
  const whose = KID_DAY.has(event) && kid ? kidName : dian;
  const openDays = openOf(event, cert, useOpen(todayStr), openW, whose);
  const fixedOne = openDays.find((x) => x.date === selected);
  // 日课单定稿里定过同一件的，也先说一声（盲审 t13m：满月酒在单子上定了，这里像没定过）
  // 这里换了日子、单子上还是旧的，也说（盲审三 t07m-7）
  const proDays = event !== 'all' && !snap ? comingDates(todayStr).filter((x) => !x.guest && !x.event && x.hash.startsWith('#/pro') && (x.sheet === event /* 开业带着店名的也认得（盲审六 x07m-18） */ || x.name.replace(ON_SHEET, '') === dayName(event, evL)) && !openDays.some((y) => y.date === x.date)) : [], proDay = proDays[0]; // 几家店各有一张单子的都写（第七轮 y07m-M2）
  // 点了「已经办完了」：记下以后这天就不算「已定」了，接着问顺不顺利、给下一件（和首页、「我的」一样，16-2）
  const [fin, setFin] = useState<Coming | null>(null);
  const finHere = !!fin && fin.event === event && fin.date === selected;
  // 红框、提醒里点「换一天」来的（huan=哪天），直接列好日子（N32-4）；「还有下一场？」带的是 huan=1，那是再记一场，不换掉这一场
  const [swapping, setSwapping] = useState(() => { const h = hashParam('huan') || pv0?.huan; return (h && (openDays.find((x) => x.date === h) ?? ((h === '1' && /^(chuxing|kaoshi|qiuyi)$/.test(event)) || readPicked()[event as EventId]?.includes(h) /* 那天定的是另一件：不拿这一件顶上（盲审七 y03m-2） */ ? undefined : openDays[0]))?.date) || ''; });
  const fromCal = !!cal0 && cal0.event === event && cal0.date === selected && selected >= shiftDay(todayStr, -366) /* 考研、法考几个月才出分 */ && (selected < todayStr /* 后面又定了复试，考过的那天照旧是那天的卡，不拿去问「哪天面试」（06j-1） */ || !openDays.length) && !finHere && !openOf(event, cert, comingDates(''), openW, whose).some((x) => x.date === selected);
  const [lostCal] = useState(fromCal); // 点回来时手机上真没存着，才问生日要不要一起填回来（L01-II）
  /** 对方已经定了的那天：和他手机上那张「已定」卡一个样，不再荐别的日子（r12h-1）。 */
  const fromThem = fixedLink && onLink && selected! >= todayStr && !fixedOne && !finHere;
  const calm = ((!!fixedOne || finHere) && !!selected && selected >= todayStr && swapping !== selected && !snap && !li) || fromCal || fromThem;
  // 点了「换一天」：原来那天还定着，换成别的天才算换。页面换成挑日子的样子时先说清这一句，也给一条回去的路（第三十批：原来点了只见整屏换了样，不知道换没换）
  const swapOld = swapping && !calm ? openDays.find((x) => x.date === swapping) : undefined;
  // 定了的、一辈子没几次又刚办完的，不再推别的天；点了「换一天」「再挑一天」才推（N01-9、03-D、16-H）
  const [again, setAgain] = useState(() => (hashParam('huan') || pv0?.huan ? `${initial.event}|${initial.event === 'jiaqu' && lz}` : ''));
  const evKey = `${event}|${cert}`;
  const doneAll = event === 'all' || snap || li || again === evKey ? [] : openOf(event, cert, comingDates(''), openW, whose).filter((x) => (answerOf(x) ?? (x.date < todayStr ? 'seen' : 'moved')) !== 'moved');
  const lastDone = doneAll.length ? doneAll[doneAll.length - 1] : undefined;
  // 办过的那件：点回那一天的，或刚办完、没有别的定着的（L01-M、N01-17）。理发照旧从三周后列起（L02-2）
  const doneOne = doneAll.find((x) => x.date === selected) ?? (lastDone && !openDays.length && (doneOnce(lastDone.name, lastDone.sang, lastDone.event) ? daysTo(todayStr, lastDone.date) <= 366 : event !== 'titou' && daysTo(todayStr, lastDone.date) < quietDays(event as EventId)) ? lastDone : undefined);
  // 刚取消定日的那件：先接一句「不办了，还是换一天？」，不往外推好日子、不摆价钱（N32-22）。撤回了、换了事，就收掉
  const [dropped, setDropped] = useState<(Gone & { ev: string }) | null>(null);
  const goneHere = dropped && dropped.ev === evKey && !calm && !snap && !li && !openDays.some((x) => x.date === dropped.date) ? dropped : null;
  const typedName = useRef('') as Typed;
  const onDrop = snap || li ? undefined : (x: Gone) => { setToast(''); /* 「定好了」那条还挂着 */ setDropped({ ...x, ev: evKey }); setSwapping(''); setAgain(''); toTop('.pick-fixed', '.alm-picked'); };
  /** 先放着、还没定的（r14）：停在那天的，顶上先摆倒排的单子。 */
  const holdsHere = event === 'all' || snap || li || openDays.length ? [] : heldDates(todayStr).filter((x) => x.event === event && (x.name === '领证') === cert && daysTo(x.date, todayStr) > 7);
  const planHere = !calm && !doneOne ? holdsHere.find((x) => x.date === selected && slowHold(x.event, x.name) /* 要早早张罗的才排 */) : undefined;
  const quiet = calm || !!goneHere || (!snap && !li && again !== evKey && (!!openDays.length || !!doneOne));
  const pickAgain = () => { setAgain(evKey); setAutoPick('month'); };
  /** 换日子：原来那天让开，停到这个月最好的那天，按一下就换成。 */
  const leave = (d: string) => { setAwayAt(`${event}|${d}`); explicitDate.current = tapped.current = null; pickAgain(); };
  // 刚点进来、这件事定过或办过、停在今天或过去的：要做的在办完那张卡上（填成绩、下回哪天），那天的日签收起来（L01-R、N01-22、N29-2、N30-7）
  const landing = useRef(true);
  const settled = calm || goneHere?.date === selected || doneOne?.date === selected || (landing.current && quiet && !!selected && selected <= todayStr);
  /** 自己选上的那天（不是他点的），下面也不劝定、不给出路。 */
  const idle = quiet && !calm && (settled || tapped.current !== selected);
  // 考试、面试：没定以前先问哪天（页面最上面一张卡）；没点「能自己挑哪天的」，月历不盖印、不列好日子
  const plain = exam && !snap && !pickerOpen && !selfPick, askDay = exam && !snap && !pickerOpen && !calm && !fromCal && !doneOne;
  useEffect(() => { if (!askDay) setSelfPick(false); }, [askDay]);
  // 日历和事项分开返回。正在查或查询失败时，不拿通用宜忌代替这件事的结论。
  // 免费用户没有单日查询时，仍按原规则只用预告，预告未收录的日期只看通用宜忌。
  function eventLookup() {
    if (!marking) return;
    if (entitlement === 'checking') return 'pending' as const;
    if (entitlement === 'error') return onRetryEntitlement;
    const request = member ? eventData : fdKey ? freeDay : teaser;
    if (request.loading) return 'pending' as const;
    if (request.error || member || fdKey) return request.retry;
  }
  const eventReady = marking && member && eventData.dataKey === eventKey && !!eventData.data;
  const byDate = useMemo(() => new Map((eventReady ? eventData.data!.days : []).map((d) => [d.date, d])), [eventReady, eventData.data]);
  // 第六轮 M-16：断网取不到这个月，农历、节气先在本机画上
  const fetchedSame = (monthData.data?.[10]?.date ?? '').slice(0, 7) === month;
  // 跨月时先换成本机日历，避免快速回车仍触发上月的按钮。网络返回后沿用同一日期的节点。
  // 运营商连接挂起时也能先用公历选日期。迟到的响应只允许补全它自己的月份。
  const [slowMonth, setSlowMonth] = useState('');
  useEffect(() => {
    if (fetchedSame || monthData.error) return;
    const timer = window.setTimeout(() => setSlowMonth(monthKey), 1200);
    return () => window.clearTimeout(timer);
  }, [monthKey, fetchedSame, monthData.error]);
  // 首帧即用当月公历，网络只补内容。慢请求才启动本机农历计算，避免挤占首屏带宽。
  const needLunar = !fetchedSame && !!(monthData.data || monthData.error || initial.restoreFocus || slowMonth === monthKey);
  const localCalendar = useRemote(needLunar ? 'offlineMonth' : null, () => import('../domain/offlineMonth')).data;
  const currentCells = useMemo(() => fetchedSame && monthData.data ? monthData.data :
    localCalendar?.localMonthCells(month) ?? calendarDates(month), [fetchedSame, monthData.data, localCalendar, month]);
  // 同一个日期的星期、周末标记与读屏说明共用一次计算，查询状态变化不重建整月。
  const cells = useMemo<Cell[]>(() => currentCells.map((c) => {
    const wd = weekday(c.date);
    return { ...c, inMonth: c.date.slice(0, 7) === month, day: Number(c.date.slice(8)), weekday: wd,
      weekend: wd === 0 || wd === 6, judged: marking ? byDate.get(c.date) ?? null : null };
  }), [currentCells, month, marking, byDate]);
  // 月历与事项都出错时只放一个重试按钮。
  const gridNet = !fetchedSame && !!monthData.error;
  useLayoutEffect(() => {
    if (!focusDay.current) return;
    const day = document.querySelector<HTMLButtonElement>(`.alm-cell[data-date="${focusDay.current}"]`);
    // 模块迟到时，用户可能已经移到了页头或登录面板。
    if (day && (!bootFocusPending.current || document.activeElement === document.body)) day.focus();
    bootFocusPending.current = false;
    focusDay.current = '';
  }, [month]);
  // 切月和异步预告会推移日历。只在键盘或历史导航的焦点被遮挡时滚动。
  function revealKeyboardDay() {
    const day = document.activeElement;
    if (!keyboardDay.current || !(day instanceof HTMLButtonElement) || day.dataset.date !== keyboardDay.current) return;
    const rect = day.getBoundingClientRect();
    const top = document.querySelector('.app-head')?.getBoundingClientRect().bottom ?? 0;
    const bottom = document.querySelector('.app-tabbar')?.getBoundingClientRect().top || window.innerHeight;
    if (rect.top < top + 4 || rect.bottom > bottom - 4) {
      day.scrollIntoView?.({ block: 'center', behavior: 'instant' });
    }
  }
  useLayoutEffect(revealKeyboardDay, [initial, month, selected, fetchedSame, eventReady, teaserData]);
  // 断网时同一页只说一次（第六轮 M-07）：日历 0、择日 1、预告 2
  useNetOnce(evOn && entitlement === 'error' && Error(), -1); // 会员状态没取到的那句排在最上面，下面几处不再各说各的
  const calNet = useNetOnce(monthData.error && !fetchedSame ? monthData.error : null, 0);
  const evNet = useNetOnce(eventData.error, 1);
  const teaserNet = useNetOnce(teaser.error, 2);
  // 范围首月从 1901-02-19 才可选。Tab 入口不能落在禁用的一号。
  // 方向键只移动焦点，不改选日。Tab 从正在浏览的日期离开，不能又停在已选日。
  const [cursorDate, setCursorDate] = useState<string>();
  const tabDate = [cursorDate, selected, todayStr].find((d) => d && d >= MIN_DAY && d <= MAX_DAY && cells.some((c) => c.inMonth && c.date === d))
    ?? cells.find((c) => c.inMonth && c.date >= MIN_DAY && c.date <= MAX_DAY)?.date;
  // 综合评级（1.13.0 起）：上吉、次吉、平为候选，好的在前。已经过去的日子不当候选（AI 用户 n1、n3、n4、n5：12/7 推荐 12/1）。
  const ahead = useMemo(() => (eventReady ? eventData.data!.days.filter((d) => d.date >= from && d.date !== awayDay && (!bed || d.date <= bed.to) && !(d.date === todayStr && !cert && goneToday(event, d, hourNow))) : []), [eventReady, eventData.data, from, cert, hourNow, awayDay, bed?.to]);
  // 1.26.0（D-0022 第 12 点）：丧事不能等，候选按离今天最近排（等级照标）
  // fix16 D-24：不急的（如迁葬、修坟），可点「不急，按最好的排」，候选与最吉卡改按等级排（等级不变）
  const [sangBest, setSangBest] = useState(!!pv0?.sang);
  const urgent = URGENT_SANG.has(event as EventId) && !sangBest;
  // 1.27.0（D-0023 第 15 点）：满月酒、剃胎头从满月起最多看 30 天，好日子按离满月近排（kidOrder）；第 2 点：时段里没有能用时辰的不算好日子
  const kidDay = (d: string) => `${daysTo(d, todayStr) > 180 ? yearOf(d, todayStr) : ''}${dayLabel(d)}`; // 周岁在明年的写年份
  const growSay = GROW[event] && !snap && (bairiFrom || (KID_EVENTS.has(event) && !kid)) ? `${!kid ? '' : unborn(jiaK, kid, todayStr) ? (kidLate ? '' : `${kidName}还没出生。`) : ((n) => `${kidName}${n < 100 ? `才 ${n} 天` : notYet}。`)(daysTo(todayStr, kid.birth) + 1)}${GROW[event]}${bairiFrom ? `下面从${kidMark}（${kidDay(bairiFrom)}）列起。` : ''}` : '';
  const kidRank = !!kidFrom && (event === 'titai' || event === 'manyue' || event === 'bairi');
  const needKid = (event === 'titai' || event === 'manyue' || event === 'bairi') && !kidGz;
  const previewClock = !snap && !needKid && teaserData?.best && pickClock((teaserData.lead ?? teaserData.best).date);
  const detailClock = selected && event !== 'all' && pickClock(selected);
  // 第六轮 F-76：正月初四到初八落在本月才说「过年开市」（2027 年 1 月还不是正月）
  const kaishi = useRemote(event === 'kaiye' && /-0[123]$/.test(month) ? `kaishi:${month}` : null, () => import('../domain/lunarManyue').then((x) => x.hasKaishi(month))).data === true;
  // 1.27.0（D-0023 第 10 点）：家有孕妇，这个月胎神在床的，安床同一等级里排后、不当最吉
  // 1.28.0（D-0024 第 7、13 点）：日胎神正在床的那天安床同级排后；胎神在灶的月份安灶同安床
  const bedPrefer = (p?: Prefer): Prefer => ({ ...(p ?? { of: () => 1 }), jump: (d) => Math.max(wedBed!.hit[d.date] ? 2 : 0, preferJump(p, d)), loss: (d) => (wedBed!.hit[d.date] ? `这天冲${wedBed!.hit[d.date]}` : typeof p?.loss === 'function' ? p.loss(d) : '') });
  const taiPrefer = (event === 'anchuang' || event === 'anzao') && jia.pregnant ? ((p: Prefer) => (wedBed ? bedPrefer(p) : p))(taishenPrefer(event, jiaDue(jia))) : wedBed ? bedPrefer() : event === 'qiuyi' ? againstPrefer : undefined; // 第八轮 R4-2：过了预产期的日子不按孕妇排
  const partnerOf = (gz: string) => partnersHit(jia, palEv(event, saidW), placeName, `?${chongZhi(gz)}`, gz); // fix16 B1-01：带上日柱，正冲（天克地冲）和结论同一判法
  // D-0035 F10（B）：正冲合伙人的日子同级排后，有别的同级日子时不当本月最好（等级不变）；收尾接线组：用 rank.ts partnerPrefer，排后的理由点名是哪位合伙人
  // 第十一轮 D-0039（r20-1）：不论正冲还是冲生肖，同级里没冲到合伙人的都排前
  const ptWho = (d: { ganzhi: string }) => partnerOf(d.ganzhi).sort((a, b) => Number(b.zheng) - Number(a.zheng))[0];
  const office = !!offWo || (cert && !wkOnly);
  const pt = !taiPrefer && ahead.some(ptWho) ? { of: (d: Judged) => ((p) => (!p ? 2 : p.zheng ? 0 : 1))(ptWho(d)), loss: (d: Judged) => ((p) => (!p ? '' : partnerPrefer(p.name, p.gz, p.zheng).loss as string))(ptWho(d)) } : undefined;
  // 过年那几天让开，合伙人那层照留（开业两样都有）
  /** 让开的那天为什么让开（原来一律写「正逢过年」）。 */
  const skipWhy = (d: string) => (yearEnd('', d) ? '正逢过年' : backs.includes(d) ? '逢归忌，老说法不宜回家' : needsAge && ageRules.data?.shangmaAge(livingBirth!, d) ? '只是按岁数不宜做寿材' : LITTLE.has(event as EventId) || (event === 'chuxing' && /^那天你定了/.test(littleWhy(todayStr, d))) ? littleWhy(todayStr, d) : hol(d) && !hol(d)!.work ? '正逢放假' : event === 'jiaqu' ? '在订婚前头' : dueSay(d) || preg ? dueSay(d) || '赶上生产、坐月子' : ((w) => (w ? `这天冲${w}` : '先让开'))(familyGz(jia, todayStr).find(([, gz]) => gz[1] === CHONG(dayGz(d)[1]))?.[0] ?? partnerOf(dayGz(d)).map((p) => partnerLabel(p.name)).join('、')));
  const ptPrefer: Prefer | undefined = !taiPrefer && skip?.length ? { of: (d) => (pt?.of(d) ?? 1) + (skip.includes(d.date) ? 0 : 3), jump: (d) => Number(skip.includes(d.date)), loss: (d) => (skip.includes(d.date) ? skipWhy(d.date) : pt?.loss(d as Judged) ?? '') } : pt;
  // 第六轮 A-33（D-0023 第 2 点）：这件事的时段里没有能用的时辰的，不算「可以考虑」
  const prefer = avoidPrefer(ptPrefer ?? taiPrefer, rowCard(event) ? cardBase(event, todayStr).avoid : undefined);
  const flatTrip = event === 'chuxing' && !ahead.some((d) => /吉/.test(tierOf(d))); // 这个月出远门只有「平」的：照卡上的，先走得了的在前（32k-1）
  const allGood = kidRank ? kidOrder(ahead, kidFrom!) : ahead.filter((d) => isGood(d) && canUse(event, d)).sort(urgent || flatTrip ? (a, b) => (a.date < b.date ? -1 : 1) : ((by) => (a, b) => Number(noHourDay(a)) - Number(noHourDay(b)) || by(a, b))(compareWith(prefer)));
  /** 等级更高却排在后面的，为什么（盲审七 y04m-3、y31m-1）：过年、放假、冲家里人这类让开了。 */
  /** 两天理由一样时差在哪：照名单排先后真比出来的那一项说；名单上没有（没开会员）、比不出的给空。 */
  const twoDiff = (a?: string, b?: string) => { const xs = good.filter((d) => d.date === a || d.date === b); if (xs.length < 2 || xs[0].date !== a) return ''; const w = leadWhy(xs[0], xs, undefined, prefer, owners).replace(/^另有 \d+ 天也是[^（]*（[^）]*），/, '').replace(/，同级排后，所以(.*)$/, '，所以$1'); return w && `${w}。`; };
  const behindSay = (f: Judged, i: number, l: Judged[]) => (urgent || kidRank || flatTrip || !l.slice(0, i).some((x) => TIERS.indexOf(tierOf(x)) > TIERS.indexOf(tierOf(f))) ? '' : ((w) => (w && !/胎神/.test(w) ? `${w.replace(/（.*$|，同级.*$/g, '')}，往后排` : ''))(prefer && preferJump(prefer, f) ? (typeof prefer.loss === 'string' ? prefer.loss : prefer.loss(f)) : ''));
  // 只看周末（第四轮 F-31：本月列表也能筛，与全年列表同一个开关）
  const isFreeDay = (d: string) => { const h = hol(d); return h ? !h.work : weekday(d) === 0 || weekday(d) === 6; };
  // fix16 D-21c（x14）：合伙人也要一起出面的，可以只看不冲合伙人的日子（等级不变，只是筛）
  const [ptAvoid, setPtAvoid] = useState(!!pv0?.pt);
  const ptAsk = allGood.some((d) => partnerOf(d.ganzhi).length > 0);
  const wkWord = holRegion && holMod ? '周末和假日' : '周末';
  // D-0035 F48（A）：排班、轮休的人自己点选能办的日子（休息的那几天），可以只看这些天；只存在这台设备上
  const [restDays, setRestDays] = useState<string[]>(readRest);
  // 第十轮 p06-8、p16-4：不再是筛选，改成月历下面「我只有这几天能办」一块（MyDays），圈的日子一律列出来排先后，凶的也列
  const [mineOn, setMineOn] = useState(false);
  const [earlier, setEarlier] = useState(false); // 看过去的那几周（p02-N2）
  const [restFor, setRestFor] = useState(() => readLocal<string>('huangli.restFor') ?? '');
  const saveRest = (n: string[]) => { setRestDays(n); writeLocal('huangli.restDays', n.length ? n : null); setRestFor(evL); writeLocal('huangli.restFor', n.length ? evL : null); };
  const mine = restDays.filter((d) => d >= todayStr).sort().slice(0, MINE_MAX);
  // 第十一轮 r10-4：寒假三十几天不用一个个点，给头尾两天
  const addRange = (a: string, b: string) => { const l = [...mine]; for (let d = a < todayStr ? todayStr : a; d <= b && l.length < MINE_MAX; d = shiftDay(d, 1)) if (!l.includes(d)) l.push(d); saveRest(l.sort()); };
  const toggleRest = (d: string) => { if (mine.includes(d) || mine.length < MINE_MAX) saveRest(mine.includes(d) ? mine.filter((x) => x !== d) : [...mine, d].sort()); };
  const filtering = eventReady && (wkOnly || atWin || cutOn || (ptAsk && ptAvoid));
  const coupleBorn = !!(couple?.brideGz && couple.groomGz); // 两人的出生年都有（我家或合婚带来）
  const matches = (d: Judged) => (!wkOnly || isFreeDay(d.date)) && (!atWin || officeDay(d.date)) && cutOk(d.date) && !(ptAsk && ptAvoid && partnerOf(d.ganzhi).length);
  // 第九轮 X9（z13-A8）：本月已有上吉、次吉的，不在页顶挂「某天白天没有能用的时辰，不列」（点那天详情里有说）
  const noHours = ahead.filter(d => !canUse(event, d) && isGood(d) && matches(d)).filter(() => !ahead.some((x) => isGood(x) && !noHourDay(x) && tierOf(x) !== '平' && matches(x)));
  const good = filtering ? allGood.filter(matches) : allGood;
  const filteredEmpty = filtering && !good.length;
  const outside = filtering && selected && selected === tapped.current && !good.some(d => d.date === selected);
  const wkNote = ptAsk && ptAvoid && !good.length ? '没有同时符合两项筛选的日子' : good.length ? ((n) => (n ? `已隐去 ${n} 个工作日` : `这几天都是${wkWord}`))(allGood.filter((d) => !isFreeDay(d.date)).length) : `这个月没有落在${wkWord}的，取消可看全部`;
  // 本月的好日子都已过去：服务器不给「最近」（它只在整月没有好日子时才往后找），请人看下个月
  const goodPast = eventReady && !good.length && eventData.data!.days.some(isGood);
  // 宝宝的事：这个月整个在满月后 30 天以外（回归 F-98）
  const kidPast = kidRank && eventReady && !good.length && !manyueLater0 && month > shiftDay(kidFrom!, KID_SPAN).slice(0, 7);
  const ng0 = eventReady && !filtering && !good.length ? eventData.data!.nextGood : null;
  // 第二十轮 H1：服务器给的「最近」碰上上马杀日（它不知道岁数），改从全年里找
  const nextGood0 = ng0 && (!bed || ng0 <= bed.to) && !(event === 'shoumu' && livingBirth && ageRules.data?.shangmaAge(livingBirth, ng0)) ? ng0 : null;
  // 第六轮 F-38（第五轮 F-84 写已修没修）：本月好日子都过去了（或服务器没给最近的），会员也从全年里找最近的好日子，和免费版一样说出来
  // 第六轮 F-77：本月能办的都碰上俗忌（春节当天等），也直接给往后最近的好日子
  const allSuji = eventReady && !cert && good.length > 0 && good.every((d) => sujiDay(d.cautions));
  // 第二十轮 H1：服务器给的最近那天逢上马杀日，就从那个月起往后找 12 个月；L2：那天逢俗忌（鬼月等）时也从那个月起找有没有别的
  const smDrop = !!ng0 && !nextGood0;
  // D-0035 F50（A，第八轮第二轮 pick#12）：丧事「最近」每页同一算法——从这页往后 12 个月里算到「平」、俗忌和冲过世的人的排后，不用服务器只算吉日的那一天
  const nearFrom = ng0 && !zang ? ng0.slice(0, 7) : month;
  // 第二十轮 M3：做寿材、修生基整年不宜的年份，列表顶直接说（年份从立春算起；1、2 月还可能在上一年里）
  const livingWhy = ((ys) => (ys.length ? `按${jiaWord}的出生年，老书说${ys.join('、')}整年不宜${doL}（从立春算起）。只管这件事，和身体好坏没关系。` : '' /* 健在的人看：古书名目收进当天的「其他依据」（盲审五 w11m-2） */))(
    shangmaGz ? livingYears(event, shangmaGz, [y - 1, y, y + 1, y + 2].filter((n) => n >= y || month <= `${y}-02`)) : []);
  const okTier = (d: Judged) => isGood(d) && tierOf(d) !== '平';
  // 第十轮复测 p13-2：领证不管接亲的俗忌；这个月工作日里只有「平」的，也往后找最近的好工作日。p34-5：好日子都逢清明的，也找下一个
  const yearNearKey = eventReady && (!filtering || atWin || (cutOn && !inHr /* 往后哪天那段钟点能用，看卡上那份 */)) && ((!good.length && !manyueLater0) || allSuji || (cert && !good.some(okTier)) || (good.some((d) => okTier(d) && qingDay(d)) && !good.some((d) => okTier(d) && !qingDay(d)))) ? `near:${nearFrom}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const yearNear = useRemote<YearAnswer>(yearNearKey, async () => {
    let a = await fetchYear(nearFrom, event as EventId, couple, zhu);
    // 第十轮 v10-N3：丧事 12 个月里一天都没有的，再往后找两年，写出最早那天（和日课单一样）
    for (const k of [12, 24]) {
      const m = shiftMonth(nearFrom, k);
      if (!zang || m > MAX_MONTH || a.days.some((d) => isGood(d) && !noHourDay(d))) break;
      a = await fetchYear(m, event as EventId, couple, zhu);
    }
    return a;
  });
  const nearDays = yearNear.dataKey === yearNearKey && yearNear.data ? smFix(yearNear.data.days).filter((d) => d.date >= from && (!bed || d.date <= bed.to) && isGood(d) && canUse(event, d) && (!atWin || officeDay(d.date)) && cutOk(d.date)) : [];
  const ngRec = nextGood0 ? nearDays.find((d) => d.date === nextGood0) : undefined;
  // D-0037 Q1 B：喜事逢初一、赤狗、元宵、除夕的（zonghe.jump），往后不逢俗忌的「平」也可以顶上；挑法和免费预告同一处（decisive.ts nearGood）
  const nearOf = (d: Judged) => ({ tier: tierOf(d), sj: sujiSkip(d.cautions) || chongWang(d), jump: jumpDay(d) > 0 });
  const ngAlt = zang || cert ? undefined : ngRec ? (sujiSkip(ngRec.cautions) ? nearGood(nearDays, nearOf) : undefined) : nearGood(nearDays, nearOf);
  const zangNear = zang && !good.length && yearNear.dataKey === yearNearKey && yearNear.data ? URGENT_SANG.has(event as EventId) && nearDays[0] ? nearFirst(nearDays.filter((d) => d.date.slice(0, 7) === nearDays[0].date.slice(0, 7)), todayStr)[0] /* 和页头那张卡、翻到那个月时第一张同一天（盲审三 t09m-H3） */ : nearDays.find((d) => !sujiDay(d.cautions) && !chongWang(d)) ?? nearDays[0] ?? null : undefined;
  // 全年数据会改变「最近」的取法，特别是丧事还要从平日里找。
  // 结果未到或查询失败时，不能把月历给出的远期日、或空数组当成最终结论。
  const checkingNear = !!yearNearKey && !good.length && (zang || !nextGood0)
    && (yearNear.loading || !!yearNear.error || yearNear.dataKey !== yearNearKey);
  const nearStatus = checkingNear ? yearNear.error ? (
    <span role="alert">，后续日期查询失败。{!(teaser.error && !teaserData && teaserKey && teaserNet) /* 上面已有一颗，一起重试（盲审五 w46m-L11） */ && <button type="button" onClick={yearNear.retry}>重试</button>}</span>
  ) : <span role="status">，正在查后续日期…</span> : null;
  // 全年已查完、没有候选时保留暂厝提示，不再指向不存在的「那时」。
  const noNearBurial = !checkingNear && zangNear === null && shiftMonth(month, 5) < MAX_MONTH
    ? <span className="alm-teaser-sang">{zancuo('选好日子后', event, eventData.data?.days)}</span> : null;
  const nextGood = kidPast || checkingNear ? null : zangNear !== undefined ? zangNear?.date ?? null : good.length ? nextGood0 : (ngAlt?.date ?? nextGood0) ?? (nearDays.find((d) => tierOf(d) !== '平') ?? nearDays[0])?.date ?? null;
  // 装修完才搬的：那个月一天好的都没有，就直接停在最近的好日子那天，不先给他看一个「凶」（N24f-5）；自己翻过月、点过日子的不动
  const renoTo = useRef({ of: '', at: '' });
  /** 别的页点名看那个月来的（合婚「看这个月的日子」）：停在那个月，说清剩下的没有、下一个是哪天，不自己翻走（盲审六 x04f-4） */
  const [cameM] = useState(() => (hashParam('af') || hashParam('m') === todayStr.slice(0, 7) ? '' : hashParam('m') ?? ''));
  const renoGo = member ? (eventReady && !good.length ? nextGood : null) : !teaser.loading && teaserData && !teaserData.best ? teaserData.year?.near?.date ?? null : null;
  useEffect(() => {
    const hop = reno || start; // 提车以后才出远门的也一样，不停在提车以前那天（N02f-1）
    if (!hop || !renoGo || initial.date || explicitDate.current || month === cameM || month !== hop.slice(0, 7) || renoTo.current.of === hop) return;
    renoTo.current = { of: hop, at: renoGo.slice(0, 7) };
    setMonth(renoGo.slice(0, 7));
    setSelected(renoGo);
    setAutoPick(null);
  }, [reno, start, renoGo, month]); // eslint-disable-line react-hooks/exhaustive-deps
  const cameNext = month === cameM && !!(reno || start) && month === (reno || start).slice(0, 7) && !!renoGo && renoGo.slice(0, 7) > month ? renoGo : '';
  // 第三次回归 t2 新发现 4：最近那天只是「平」的不叫「好日子」
  // fix16 B1-16（k4）：最近那天不在今年（或不在看的这一年）就写年份
  // 第八轮 X3-1（k12）：今天是好日子、只因过了晚上 8 点（或北京那边过了）才不算的，说出来
  const todayLate = !!byDate.get(todayStr) && (late > todayStr || (!cert && goneToday(event, byDate.get(todayStr)!, hourNow))) && isGood(byDate.get(todayStr)!) && !noHourDay(byDate.get(todayStr)!) && month === todayStr.slice(0, 7);
  const nextYr = (d: string) => yearOf(d, todayStr);
  const nextWord = (zangNear ? tierOf(zangNear) === '平' : ngAlt ? tierOf(ngAlt) === '平' : nextGood0 ? eventData.data!.nextFlat : !nearDays.some((d) => tierOf(d) !== '平')) ? '最近能办的一天是' : zang ? '最近可用的一天是' : '最近的好日子是';
  // fix14 K2（x9）：往后找的那天和「最近能用」同一个认法，冲过世的人的也跳过
  // 第九轮 X9（k1-B1、v3-T1）：「最近的好日子」逢鬼月、除夕这类俗忌的，按钮上注明（详情里才说读者看不到）
  const ngTag = (d: string) => ((n) => (n ? `，${n.includes('鬼月') ? '农历七月鬼月' : sayPage(n.replace(/（.*?）/g, '')) /* 第十轮 y3-T3：新娘有名字的写名字 */}` : ''))(sujiNames((nearDays.find((x) => x.date === d) ?? byDate.get(d))?.cautions)[0]);
  const ngMd = (d: string) => md(d).replace(/）$/, `${ngTag(d)}）`);
  // 补做2（v3-T1）：最近的好日子在一个月以后、中间有能办的「平」的，也给出来（等级不变）
  const flatAlso = nextGood && !zang && nextWord === '最近的好日子是' && nextGood > shiftDay(from, 30) ? nearDays.find((d) => d.date < nextGood && tierOf(d) === '平' && !sujiDay(d.cautions) && !chongWang(d))?.date : undefined;
  // 补做2（v4-T2、v11-T3）：最近那天隔了整月以上，说清中间几个月都没有，不让人逐月点
  const gapTo = nextGood && !zang && nextGood.slice(0, 7) > shiftMonth(month, 1) ? shiftMonth(nextGood.slice(0, 7), -1) : '';
  const gapSay = gapTo ? `，到${Number(gapTo.slice(0, 4)) === y ? `${Number(gapTo.slice(5))}月` /* 和正在看的月份同一年：年份页头上有，后面按钮上也有，不写三遍 */ : ym(gapTo)}都没有好日子${event === 'jiaqu' ? '（婚嫁还要看新娘的行嫁月表，不利的月份降等，合适的日子少）' : ''}` : '';
  // 第九轮 iOS 终版（动土）：另起一行成句，不让「；」挂在按钮后的行首；括号里用逗号「（周三，平）」
  // 第十轮 p28-7：考试面试、签约最近那天落在周末的，另给一个工作日；p34-5：最近那天是清明的，另给下一天（介意的用）
  const ngDay = nextGood ? nearDays.find((d) => d.date === nextGood) : undefined;
  const qingAlt = (d: string) => [...good, ...nearDays].filter((x) => x.date > d && okTier(x) && !qingDay(x) && !sujiDay(x.cautions)).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  const ngOther = ngDay && office && !officeDay(ngDay.date) ? nearDays.find((d) => d.date > ngDay.date && officeDay(d.date) && okTier(d)) : qingDay(ngDay) ? qingAlt(ngDay!.date) : undefined;
  const otherBtn = ngOther ? <><br /><span className="alm-nw">{qingDay(ngDay) ? `${qingSay()}，介意的用`.replace('这天', ngMd(ngDay!.date).replace(/（.*$/, '')) : '要在工作日办的，最近是'}</span><button type="button" onClick={() => goDate(ngOther.date)}>{nextYr(ngOther.date)}{ngMd(ngOther.date)} ›</button></> : null;
  // p13-3：领证，这个月工作日里没有的，给最近的工作日
  const certNear = (atWin || cutOn) && !good.some(okTier) ? nearDays.find((d) => okTier(d) && d.date !== awayDay /* 正要换掉的那天，不当新的推（盲审七 y03m-12） */)?.date : undefined;
  const flatBtn = flatAlso ? <><br /><span className="alm-nw">可考虑的最近一天是</span><button type="button" onClick={() => goDate(flatAlso)}>{nextYr(flatAlso)}{ngMd(flatAlso).replace(/）$/, '，平）') /* 第九轮二遍回归 N-C：「（周五）（平）」合成一个括号 */} ›</button></> : null;
  const sujiAlt = allSuji && event !== 'rulian' && event !== 'chubin' /* 入殓、出殡不能等，不指到十几天以后（盲审二 s10m-3） */ ? nearDays.find((d) => d.date.slice(0, 7) > month && !sujiDay(d.cautions) && !chongWang(d) && tierOf(d) !== '平')?.date : undefined;
  const sujiMid = sujiAlt ? nearDays.filter((d) => d.date.slice(0, 7) > month && d.date < sujiAlt && tierOf(d) !== '平' && !chongWang(d)).slice(0, 3) : [];
  const flatMid = sujiAlt && zang ? nearDays.filter((d) => d.date.slice(0, 7) > month && d.date < sujiAlt && tierOf(d) === '平' && !sujiDay(d.cautions) && !chongWang(d)).slice(0, 2) : []; // 立碑三月页跳到六月，四月两天「平」没提（盲审四 v11m-2）
  // fix14 K2：写出这个月能办的几天各碰上哪一条俗忌（不再一律说「如春节、鬼月」）
  // 回归 rg2 z6-A1：开业正月初四到初八（过年开市）不在候选里的几天
  const kaishiOut = event === 'kaiye' && eventReady ? eventData.data!.days.filter((d) => d.date >= from && /^正月初[四五六七八]$/.test(d.lunarLabel ?? '') && !good.some((g) => g.date === d.date)) : [];
  const sujiSay = allSuji ? [...good.reduce((m, d) => (sujiNames(d.cautions).forEach((n) => m.set(n, [...(m.get(n) ?? []), d.date])), m), new Map<string, string[]>())].sort((a, b) => ([...a[1]].sort()[0] < [...b[1]].sort()[0] ? -1 : 1)).map(([n, ds]) => `${[...ds].sort().map((x) => `${Number(x.slice(5, 7))}月${Number(x.slice(8))}日`).join('、')}${/逢|^按/.test(n) ? '：' : '逢'}${sayPage(n)}`).join('；') : ''; /* 第八轮第二轮 share#7（T6.3）：「按闽台通书……」前不加「逢」 */ // fix16 B1-11：日子按先后；名目里已有「逢」的不再「逢…逢」
  // 「平」是诸书有分歧的日子，不算进好日子的天数，另说「可考虑」（AI 用户 u1：宜 3 天里有 1 天是平）
  const goodWord = zang ? '可用的日子' : '好日子'; // 第十轮 p19-6：丧事不说「好日子」
  const flat = good.filter((d) => tierOf(d) === '平').length;
  const top = good.length - flat;
  const rankShan = eventReady && !!eventData.data!.usesShan;
  // 第五轮 F-28：「另外几天为什么差一点」里的「和你家很合」写明是谁
  const rank = useMemo(() => rankMonth(filtering ? ahead.filter(matches) : ahead, rankShan, prefer, { owners, single: jia.single, jiaWord, byDate: urgent, today: todayStr, ...(zang ? { grave: [wangGz ? '过世的人的出生年' : zhu?.gz ? '主祭的人的出生年' : '', '坟的朝向'].filter(Boolean).join('、') } : {}), ...(kidRank ? { kidFrom: kidFrom! } : {}) }), [ahead, wkOnly, atWin, holRegion, holMod, ptAsk, ptAvoid, jia, placeName, rankShan, zhuKey(zhu), jiaWord, urgent, kidRank, kidFrom, !!taiPrefer, skip, cutTag]); // eslint-disable-line react-hooks/exhaustive-deps
  // 考试不推哪天；看病那天有书说忌的不叫「最好」（D-0042 L01-6、r10-3）
  const noTop = exam || (event === 'qiuyi' && !!rank.best[0] && booksAgainst(rank.best[0]) > 0);
  const bestDates = new Set(noTop ? [] : rank.best.map((d) => d.date));
  // fix14 K20（k12）：按远近排的（宝宝的事、丧事）第一天只叫「最近能用」；「最吉／本月最好」只给这一段里等级排第一的那天
  // 过年那几天里有一样好、更近的，没推它：不叫「离满月最近」（盲审四 v12m-1）
  const kidTag = rank.byDate && rank.best[0] && good.some((d) => yearEnd('', d.date) && tierOf(d) !== '平' && d.date >= (kidFrom ?? '') && d.date < rank.best[0].date) ? '过完年最近' : `离${kidMark}最近`;
  const tierBest = rank.byDate ? new Set(rankMonth(good, rankShan, prefer, { owners, single: jia.single, jiaWord }).best.map((d) => d.date)) : bestDates;
  // 满月逢丁：前一天本身能办才说「前一天也可以剃」；本身不宜的当还没满月，月历格子、点开的那天同一认法（L05-F）
  const dingTier = dingShift ? (member ? ((d) => d && tierOf(d))(byDate.get(dingShift)) : teaserData?.day?.date === dingShift ? teaserData.day.tier : undefined) : undefined;
  const dingOk = !!dingTier && !/凶/.test(dingTier);
  const kidShow = kidEarly ?? (dingTier && !dingOk ? manyueFrom : kidFrom);
  const selEarly = !!kidShow && !!selected && selected >= todayStr && selected < kidShow; // 第七轮 R5：同日历格子的 early
  const selJudged0 = selected && marking ? byDate.get(selected) ?? null : null;
  // fix14 K12（x9）：从做七排期点进来的头七……三周年，日子是定的：加一句「照常办」，和节令同一说法（等级照存）
  const zqDay = (d: string) => { if (!zqDeath || d < zqDeath) return null; const n = Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${zqDeath}T00:00:00Z`)) / 86400000) + 1; const label = n === 100 ? '百日' : n % 7 === 0 && n <= 49 ? ZUOQI_LABELS[n / 7 - 1] : ''; return label ? { date: d, label } : null; };
  const zqFix = zqFix0 ?? (event === 'jisi' && selJudged0 ? zqDay(selJudged0.date) : null);
  const selJudged = selJudged0 && zqFix && zqFix.date === selJudged0.date && event === 'jisi' ? { ...selJudged0, cautions: [zuoqiCaution(zqFix.label), ...selJudged0.cautions] } : selJudged0; // 第八轮 R11-5（z9）：碰上冬至这类节令的，头七那句也说
  // 分享来的结论打开时核对（第四轮 E-01、E-13）：会员按自己这里重算比一比；免费看这天黄历是不是破日、诸事不宜
  // 第七轮 J14：夫妻家没选「为谁办」时这天冲到夫妻一位，结论旁说一句
  const selLeaf = useRemote<{ date: string; chong: string; chongGanzhi: string; ganzhi: string }>((unpicked || event === 'chuxing') && selected ? `day:${selected}` : null, () => fetchLeaf(selected!)).data;
  const whoSc = unpicked && selLeaf?.date === selected ? spouseChong(jia, selLeaf, todayStr) : '';
  // 一家人出门：按一位算，同车的另几位冲不冲也说（r37-2：选了孩子，那天冲丈夫只在小字里）
  const trip = event === 'chuxing' && !unpicked && !jia.single && !!zhu && selLeaf?.date === selected ? chongFamily(jia, selLeaf!.chongGanzhi, todayStr, selLeaf!.ganzhi).filter((h) => h.gz !== zhu.gz).map((h) => h.name).join('、') : '';
  // 做寿材、修生基：老两口多是一起做，只按一位挑好的那天，说一句给另一位做怎样（盲审五 w11m-3）
  const twinName = LIVING_EV.has(event) && member && !snap && whoAsk && !!otherGz && !elder && !unpicked && !agePending && selected?.startsWith(month) && ((d) => !!d && isGood(d))(eventData.data?.days.find((d) => d.date === selected)) ? adultNames[whoIdx === -2 ? 0 : 1] : '';
  const twinBirth = whoIdx === -2 ? leadBirth(jia) : wifeLead(jia) ? jia.birth : jia.nvBirth;
  const twinZhu = twinName ? pickArgs({ event, jia: jiaK, today: todayStr, bride, groom, placeShan, whoSel: whoIdx === -2 ? -1 : -2 }).zhu : undefined;
  const twinKey = twinZhu ? `twin:${selected}:${event}:${zhuKey(twinZhu)}` : null, twinR = useRemote(twinKey, () => fetchWhy(selected!, { e: event as EventId, zhu: twinZhu }));
  const twinDay = twinKey && twinR.dataKey === twinKey && twinR.data ? (event === 'shoumu' ? ageRules.data?.shangmaFix([twinR.data], twinBirth, twinBirth && gzFor(jia, twinBirth))[0] : twinR.data) : undefined;
  const twinSay = twinDay ? `两位一起做的：${md(selected!)}给${twinName}做是「${tierOf(twinDay)}」，${isGood(twinDay) && !noHourDay(twinDay) ? '也能办' : `点「${twinName}」看哪天合适`}。` : '';
  const whoNote = whoSc && LIVING_EV.has(event) ? `这天${whoSc.replace(/；.*$/, '')}，给谁做的在上面选谁；下面是通用结论。` : whoSc ? `这天${whoSc}点上面选人；下面是通用结论。` : trip ? `这天冲${trip}（属${selLeaf!.chong}），一起去的，路上多歇、别赶夜路。` : '';
  // 第八轮第二轮 pick#19（X6-6、y4-B1）：套里的孩子还没出生（只填了预产期），能为孩子办的事（穿耳洞、理发等）页顶说一声
  // 第九轮 X8（x2-B4、x5-B4）：上任入职、看病、考试这类和刚出生的孩子无关的事不说
  const unbornSay = ((ks) => (['titou', 'chuaner'].includes(event) && ks.length ? `（${ks.map((k) => k.birth <= todayStr ? `${k.name || '宝宝'}还没出生` : `${k.name || '宝宝'}预计${Number(k.birth.slice(5, 7))}月${Number(k.birth.slice(8))}日出生，还没出生`).join('；')}）` : ''))((jia.kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && unborn(jia, k, todayStr)));
  /** 日历上面那句写出「本月首选」时（按远近排、只有平、看分享时不写）。 */
  const calBest = !snap && !rank.byDate && !!rank.best[0] && tierOf(rank.best[0]) !== '平';
  /** 本月候选只有一天，就是「最好」卡那一天（列表卡不再重复）。 */
  const soloCand = !URGENT_SANG.has(event as EventId) && !ptAsk && allGood.length === 1 && good.length === 1 && rank.best.some((b) => b.date === good[0].date); // 丧事按远近排、开业签约冲合伙人的，列表上另有开关，照列
  /** 「看候选 ↓」：列表卡省掉时跳到「最好」卡。 */
  const toCands = () => { const at = listRef.current ?? document.querySelector<HTMLElement>('.alm-rank'), h = at?.querySelector<HTMLElement>('h3'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } /* 读屏、键盘跟着过去（盲审六 x20m-1） */ at?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }); };
  const snapLeaf = useRemote<{ date: string; ji: string[]; jianchu: string; chong: string; chongGanzhi?: string; ganzhi?: string }>(snap ? `day:${snap.date}` : null, () => fetchLeaf(snap!.date)).data;
  const snapMine = snap && member && event === snap.event && eventReady ? byDate.get(snap.date) : undefined;
  // 第五轮 E-11：会员也先看破日、诸事不宜（谁家都不会是好日子），不说「以分享人为准」
  // fix16 B2-05b、e、f：「为什么（按你这里算）」一行已写出你这里的等级、同不同，下面不再各说一遍
  const mineShown = !!(snapMine && isGood(snapMine));
  // 日子是定的（照习俗的、考试看病这些）：分享卡第一句先说照办、几点好，不盖大印，等级和理由收进一行（D-0039、第三十三批 7.10）
  const snapFolk = snapVerify.data?.more?.fixed, snapSet = !!snap && !/吉/.test(snap.tier) && !!(snapFolk || goAnyway(snap.event));
  const slow = event === 'jiaqu' && !cert ? slowSay(`${month}-15`, couple) : ''; // 第十一轮 r11-7：免费、会员首屏都说，和合婚、日课单同一句
  const hunNote = eventReady ? eventData.data!.hunNote : undefined;
  // D-0029 第 2 点：「送亲的人避属…」整年一样，婚嫁页顶上说一次（详情里不逐日列）
  const songqin = eventReady && event === 'jiaqu' ? [...new Set(eventData.data!.days.flatMap((d) => d.cautions.filter(yearWide)))] : [];
  const shuoTop = eventReady ? monthSaid(eventData.data!.days) : [];
  const topSet = new Set(shuoTop);
  // 第八轮第二轮 pick#25②：婚凶年化解那句各天只差「值天德／月德」，页顶说一次（各天详情里照写这天值哪个）
  // 走查 2026-12-20：页顶还没选日子，不说「这天」；「（只说明）」是内部标记，不露
  const shuoShow = [...new Set(shuoTop.filter((c) => !(event === 'jiaqu' && c.startsWith('女命行嫁大利月出《玉匣记》')) /* 走查 2026-12-20：婚嫁页「大利月、闽台通书的大忌」折叠里已有这整段 */).map((c) => slowCure(c).replace(/，这天值(?:天德|月德)(?:、(?:天德|月德))?（只说明）$/, '，本月值天德、月德的日子就算').replace(/^这天是不将日：/, '不将日：').replace(/（只说明）$/, '')))];
  const usesShan = eventReady && !!eventData.data!.usesShan;

  // 翻月、点日进浏览器历史，按返回一步步退回（第三轮 F-15）：先把当前地址压一层，再由 onRoute 改写栈顶
  const [linkPending, setLinkPending] = useState(false);
  const pushNext = useRef(false);
  // 第八轮 X12（z7-B7）：这一页上次写的地址。地址被别处改了（在地址栏改成另一件事，hashchange 还没到）就不再写，免得旧事项盖掉新地址
  const ownHash = useRef(typeof location === 'undefined' ? '' : routeOf(location.hash));
  useEffect(() => {
    const push = pushNext.current;
    pushNext.current = false;
    if (typeof location !== 'undefined' && routeOf(location.hash) !== ownHash.current) return;
    if (own) return syncPickHistory(push /* 从搜索进来的，返回回到刚才搜的那一屏（盲审六 x17m-5） */, () => { history.replaceState(null, '', `#/pick?e=${event}&n=${encodeURIComponent(own)}`); ownHash.current = routeOf(location.hash); }, setLinkPending);
    // 第四轮 E-09：新人生肖只跟婚嫁走，店铺只跟看房子朝向的事走（B-06：开业、签约的时辰也按朝向排）；E-16、B-15：为谁办跟着走；B-29：长辈已不在
    const r: PickRoute = { event, month, date: selected, ...(wkOnly && event !== 'all' ? { weekend: true } : {}), bride: COUPLE_EVENTS.has(event) ? bride : '', groom: COUPLE_EVENTS.has(event) ? groom : '', ...(placeName && event !== 'all' && (house || usesShan || placeAsks(jia, event)) ? { place: placeName } : {}), ...(whoToken && forWho ? { who: whoToken } : {}), ...(event === 'jiaqu' && noWengGu ? { noWengGu } : {}), ...(event === 'jiaqu' && noFumu ? { noFumu } : {}), ...(same && initial.after ? { after: initial.after } : {}), ...(same && initial.name ? { name: initial.name } : {}), ...(told ? { told: initial.told } : {}) };
    // 第六轮根因①：还停在分享的那一天（事项、新人、长辈都没改）就保留原链接（v、s、h、b、g 都在），不改写
    const keep = !!linkHash.current && event === initial.event && selected === initial.date && r.bride === initial.bride && r.groom === initial.groom && !!r.noWengGu === !!initial.noWengGu && !!r.noFumu === !!initial.noFumu;
    const shared = keep ? linkHash.current : '';
    if (!keep) linkHash.current = '';
    return syncPickHistory(push, () => {
      if (routeOf(location.hash) !== ownHash.current) return;
      if (shared) history.replaceState(null, '', shared);
      else onRoute(r);
      ownHash.current = routeOf(location.hash);
      keepView(); // 新压的一条记录也带上看法
    }, setLinkPending);
  }, [event, month, selected, bride, groom, placeName, usesShan, whoToken, noWengGu, noFumu, wkOnly, own, told]); // eslint-disable-line react-hooks/exhaustive-deps
  const keepView = () => {
    const pv: PickViewState = { e: event, d: selected, ...(listView ? { list: true } : {}), ...(yearFrom ? { year: yearFrom } : {}), ...(ptAvoid ? { pt: true } : {}), ...(sangBest ? { sang: true } : {}), ...(tapped.current ? { ex: tapped.current } : {}), ...(saidW ? { said: saidW } : {}), ...(swapping ? { huan: swapping } : {}) };
    try { history.replaceState({ ...(history.state ?? {}), pv }, ''); } catch { /* Safari 限制写历史的频率：这次不记 */ }
  };
  useEffect(keepView, [listView, yearFrom, ptAvoid, sangBest, selected, event, swapping, saidW]); // eslint-disable-line react-hooks/exhaustive-deps
  const shanBlock = eventReady && zhu?.shan ? eventData.data!.shanBlock : undefined;
  // 整年降级（第三轮 F-10）：这个月的日子都带的那一条（年运克、太岁冲新人、婚凶年）在首屏讲清影响
  const yearOnes = (ds: Judged[]) => [...new Set(ds.flatMap((d) => [...(d.zonghe?.why ?? []), ...(d.zonghe?.xz?.minor ?? [])].filter(YEAR_DOWN)))];
  // 二月头几天还算上一年：分不成两段写的，只写立春以后这一年的，不并进「今年」（盲审六 x05m-4）
  const yearDown = !eventReady ? [] : ((ds, late) => (late.length && !directionYearPeriods(ds).length ? late : yearOnes(ds)))(eventData.data!.days, month.endsWith('-02') ? yearOnes(eventData.data!.days.filter((d) => d.date >= termDay(Number(month.slice(0, 4)), '立春'))) : []);
  // 2026-12-17：页顶已说「这一年整体降一等」的，卡片、列表里只用短称呼，不再整段重说「年克山家……这一条整年都在……」
  const yearCut = (t: string) => (yearDown.length ? t.replace(/房子坐的那一方（大门背后）今年被这一年的年份五行所克（老书叫「年克山家」）|房子坐的那一方今年被这一年的年份五行所克/g, '今年逢「年克山家」').replace(/：这一条整年都在，[^；。]*?都降一等(?:（[^）]*）)?/g, '（整年降一等，见上）') : t);
  // 第九轮 K1：同一页两位只用一种叫法（原来婚嫁页名字、新娘、女方三种混着）——婚嫁、订婚见 coupleWho；
  // 别的事（安床等）按「我家」称呼叫，不叫新娘、新郎、事主、女主人（v5、v7）。服务器、判定认的原句不动，只在显示时换（tidy 的 pageWho、分享的 who）
  // 第九轮 X10（m3-B5、x13-R4）：宝宝的事整页叫孩子爸爸、孩子妈妈（和分享 kidRole、日课单 BABY_KIN 同一说法）
  const kidPa = KID_EVENTS.has(event) && !jia.single && !jia.yet /* 没选自己是哪一方：不猜谁是妈妈（盲审五 w24m-2） */ ? jiaNames(jia).map((n, i) => [n, i ? '孩子妈妈' : '孩子爸爸'] as const).filter(([n]) => n.length >= 2 && n !== kidName && !n.startsWith('孩子')) : [];
  const kidCut = (t: string) => kidPa.reduce((x, [n, r]) => x.split(n).join(r), t);
  const pageWho: WhoWords | undefined = COUPLE_EVENTS.has(event) ? coupleWho : event === 'all' ? undefined : kidPa.length ? { 男: '孩子爸爸', 女: '孩子妈妈' } : (([a, b]) => ({ 男: a, 女: b }))(jiaNames(jia));
  // 第十轮 p11-10：看的是明年的月份，太岁、年克这些说的是那一年，不写「今年」（干支年从立春起，一月还算上一年）
  // 立春前那几天还算上一年：选了 2月1日 说的是马年，不写「2027年逢岁破」（盲审 s05）
  const lyOf = (d: string) => Number(d.slice(0, 4)) - (d.slice(5) < '02-04' ? 1 : 0), farDay = selected?.startsWith(month) ? lyOf(selected) : yearOfGz(month);
  const farYear = `${farDay}` !== todayStr.slice(0, 4) ? farDay : 0; // 元旦以后看当年的写「今年」，看立春前几天的写上一年（同 calendarShare.thatYear）
  setPageCut((t) => ((x) => (SANG.has(event) ? noLu(x) : x))(notThisYear(kidCut(yearDown.length ? yearCut(noShousi(t)) : noShousi(t)), farYear)), !!farYear); // 当天详情、最吉卡、时辰里也只说短称呼（页顶横幅讲一次）
  setPageWho(pageWho);
  useEffect(() => () => (setPageCut(null), setPageWho(undefined)), []);
  // 两条朝向规则在节气前后交替时，整月都降等，原因要按实际生效日期分开写。
  const directionPeriods = eventReady && !zang && !shanBlock?.length && yearDown.length > 1 && yearDown.every(w => w.startsWith('房子坐向'))
    ? directionYearPeriods(eventData.data!.days) : [];
  // fix16 B1-14（u2）：这个月跨立春，整年那一条只管立春前（或立春后）的几天，横幅说清到哪天为止
  const ydDays = eventReady ? eventData.data!.days.filter((d) => [...(d.zonghe?.why ?? []), ...(d.zonghe?.xz?.minor ?? [])].some(YEAR_DOWN)).map((d) => d.date) : [];
  const allD = eventReady ? eventData.data!.days.map((d) => d.date) : [];
  // 第十二轮回归 j2-1：乾亥酉丁四山的年克冬至起换用（12 月 21–22 日），同立春一样切段
  const ydCut = (month.endsWith('-02') || month.endsWith('-12')) && ydDays.length && ydDays.length < allD.length && (ydDays.join() === allD.slice(0, ydDays.length).join() || ydDays.join() === allD.slice(-ydDays.length).join()); // 立春总在 2 月 3–5 日
  const ydSpan = eventReady && ydCut ? { from: ydDays[0], to: ydDays[ydDays.length - 1], first: eventData.data!.days[0].date, last: eventData.data!.days[eventData.data!.days.length - 1].date } : undefined;
  // 第六轮 A-22：婚嫁顶上已写「这一年整体降一等（太岁冲新娘）」的，不再说一句「只提醒，不降等」
  const taisui = eventReady && !yearDown.some((w) => w.includes('太岁冲')) ? [...new Set(eventData.data!.days.flatMap((d) => (d.zonghe?.xz?.notes ?? []).filter(TAISUI)))] : [];
  // 第六轮 F-83：坟的坐山今年、下一年各犯的整年忌
  const yearNames = (ws: string[]) => [...new Set(ws.filter((v) => /^房子坐向（\S+山）今年逢/.test(v)).map((v) => (/今年逢(.+?)（/.exec(v)?.[1] ?? '').replace(/^坐三煞$/, '三煞')))].filter(Boolean);
  const zangThis = zang && eventReady ? yearNames(eventData.data!.days.flatMap((d) => [...(d.zonghe?.xz?.veto ?? []), ...(d.zonghe?.xz?.minor ?? [])])) : [];
  const zangNext = zang && eventReady && eventData.data!.nextYearDown ? { year: eventData.data!.nextYearDown.year, names: yearNames(eventData.data!.nextYearDown.why) } : null;
  // fix14 K18（x17、k8）：按立春分开说各年犯什么、后果是「不选」还是「降一等」，和顶上那段同一句
  const zangRuns0 = zang && eventReady ? zangYearRuns(eventData.data!.days) : [];
  const zangRuns = zangRuns0.some((r) => r.items.length) ? zangRuns0 : [];
  const zangYearWhy = zangThis.length ? `${fenZuo(fen)}${zangRunsSay(zangRuns)}${zangNext?.names.length ? `，${zangNext.year}年（立春起）又犯${zangNext.names.join('、')}` : ''}` : '';
  // 整月没有可办的日子（连「平」都没有）：给相对最不坏的一天（D-0019 第 10 条；等级不变）。婚礼不会三周内办，婚嫁不给（第三轮 F-12）
  // 第四轮 F-63、F-66：整年的忌只写名目（岁破、三煞、阴府太岁、年运克），不和当天犯的重复
  // 1.25.0（D-0021 第 5 点）、D-0022 第 12 点：葬事这个月一天都没有时，退一步按离今天最近排（下面「丧事不能等」）
  const tuiZang = eventReady && !filtering && zang && good.length === 0 ? tuiYiBu(ahead, true) : [];
  // fix16 D-23：「一定要这个月」和下面「丧事不能等」同一挑法——丧事按离今天最近、退一步可用的第一天，不另挑一天「最不坏」的
  const least = eventReady && !filtering && !good.length && (!goodPast || URGENT_SANG.has(event as EventId) /* D-0035 F17：成服这类丧事，好日子都过去了也给退一步 */ || zang /* 第八轮第二轮 pick#12（x20-B2）：安葬也给 */) && !manyueLater0 && event !== 'jiaqu' ? leastBad(tuiZang.length ? [tuiZang[0]] : ahead, { owners, single: jia.single, grave: zang, year: [...(shanBlock ?? []), ...(zang ? zangThis : []), ...yearDown.map((w) => /年克|阴府太岁/.exec(w)?.[0] ?? '')].map((x) => (x.startsWith('年克') ? '年克山家' : x)).filter(Boolean) }) : null;
  const leastKey = least && member ? `${least.d.date}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const leastBasis = useRemote<AlmanacBasisAnswer>(leastKey, () => fetchBasis(least!.d.date, event as EventId, couple, zhu));
  const leastHour = leastKey && leastBasis.dataKey === leastKey && leastBasis.data?.hours ? dayHour(leastBasis.data.hours) : undefined;
  // 第十轮：几天比一比、哪天去，都用同一天的判定和推荐时辰（hourPlan，和下面详情同一处）
  const certCut = (t: string) => (cert ? noInlaw(t.replace(/白天能用的时辰只有[^；。]*(；|$)/, '')) : t); // 领证不看接亲时辰，也不说公婆（r14-B）
  const basisAt = (d: string) => fetchBasis(d, event as EventId, couple, zhu);
  const judgeDays = async (ds: string[]) => (await Promise.all([...new Set(ds.map((d) => d.slice(0, 7)))].map((mm) => fetchEvent(mm, event as EventId, couple, zhu)))).flatMap((a) => a.days).filter((d) => ds.includes(d.date));
  const bestHourOf = (b: AlmanacBasisAnswer) => (!b.hours || KID_BANQUET.has(event) || cert ? { t: '', say: cert ? '领证不用挑时辰，窗口上班就能办' : '' }
    : ((h) => (mian ? { ...h, say: h.say.replace(/午考/g, '午面试') } : event === 'chuxing' ? { ...h, say: roadIn(h.say, b.judged?.date === selected ? road : undefined) } /* 出门避开几点，和下面那张同一句（盲审三 t22m-3） */ : h))(hourUse(event as EventId, b.judged, b.hours, couple, hourWindow(event, !!placeHit?.shop), endedHours(b.judged?.date ?? '', b.hours))));
  // 第十轮 p06-1、p28-7、p35-5、p07-2：日子由别人定的，给前后几天（没定的给往后 7 天）里相对好的一天；考试、签约先挑工作日
  const fixPick = fixAsk && member && selected && tapped.current === selected ? byDate.get(selected) ?? null : null;
  // 第十轮复测 p10-N1：前后三天跨月的，把邻月那几天也取来比；看病没定日子的不推哪天（听医院安排）
  const goEv = exam || event === 'qiuyi'; // 选中哪天就说哪天，不拿前后的日子来比（D-0042 L01-6、r10-2）
  const fixOn = !!fixAsk && !goEv && member && eventReady;
  const fixSpan = fixPick ? [shiftDay(fixPick.date, -3), shiftDay(fixPick.date, 3)] : month === from.slice(0, 7) ? [from, shiftDay(from, 6)] : [];
  const fixEdge = fixOn ? fixSpan.map((d) => (d < from ? from : d).slice(0, 7)).find((x) => x !== month && x <= MAX_MONTH) : undefined;
  const fixEdgeKey = fixEdge ? `edge:${fixEdge}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const edgeR = useRemote<EventAnswer>(fixEdgeKey, () => fetchEvent(fixEdge!, event as EventId, couple, zhu));
  const edgeDays = fixEdgeKey && edgeR.dataKey === fixEdgeKey ? edgeR.data?.days : undefined;
  const fixFound = goEv ? fixPick && { show: fixPick, kind: 'go' as const } : fixOn && fixSpan.length && (!fixEdgeKey || edgeDays) ? whichDay([...eventData.data!.days, ...(edgeDays ?? [])].filter((d) => d.date === fixPick?.date || !cardBase(event, from).avoid?.(d.date)) /* 不劝人换到逢杨公忌那天 */, fixPick, from) : null; // 签约逢周末假日照排（D-0024 第 24 条）
  // D-0039：坏消息的原因免费——免费点到不是上吉的，说一句差在哪（逐条依据、钟点仍是会员）
  const whyKey = !member && !given && entitlement === 'free' && selected && event !== 'all' && !(event === 'jiaqu' && !couple) && (freeMoved || (previewTier ? previewTier !== '上吉' && (!goSay() || /吉/.test(previewTier)) : fdKey && !goSay() /* 和等级一起去取：点月历和刷新，结论一出来就带着原因 */)) && !selEarly ? `why:${selected}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const whyR = useRemote(whyKey, () => fetchWhy(selected!, { e: event as EventId, couple, zhu }));
  const freeWhy0 = !yunGo && whyKey && whyR.dataKey === whyKey && whyR.data ? ((t: string) => (freeMoved ? sayPage(`${byMe}，${movedSay(freeDayBase!.tier, freeDayRow!.tier, t, event)}`) : sayPage(isGood(whyR.data!) ? /差在.*$/.exec(t)?.[0] ?? '' : t)))(dayReason(whyR.data, { single: jia.single, owners, jiaWord, grave: zang })) : '';
  // 朝向那一条整年都在：每天都说，用白话，不有的日子说有的不说（盲审七 y05f-5、7）
  const yearSame = !zang && whyR.data && whyR.dataKey === whyKey && yearOnes([whyR.data]).some((w) => w.includes('年克')) ? '房子这个朝向，老书说今年差一点，换哪天都一样' : '';
  const freeVote = freeWhy0 && whyR.data && !cert && event !== 'qiuyi' && !/部书|部说/.test(freeWhy0) ? voteSay(whyR.data) : ''; // 几部宜、几部忌免费也说（盲审七 y59f-6）
  const freeWhy = ((t: string) => (freeVote && t ? `${t}；${freeVote}` : t))(!yearSame || !freeWhy0 ? (cert ? noInlaw(freeWhy0) : freeWhy0) : /年份五行所克/.test(freeWhy0) ? freeWhy0.replace(/房子坐的那一方(?:（大门背后）)?(?:今年|\d{4}年)被这一年的年份五行所克(?:（老书叫「年克山家」）)?(?:：这一条整年都在，[^；。]*)?/, yearSame) : `${freeWhy0}；${yearSame}`);
  // D-0039：日子改不了的事（考试、已买票的出行），不宜的日子第一句照常去，接上最好的钟点；看病听医院安排，不挑
  /** 出远门避开几点：和时辰盘、定好那张卡同一句（32j-1）。 */
  const roadKey = event === 'chuxing' && selected && selected >= todayStr ? `road:${selected}:${JSON.stringify(jia)}` : null, roadR = useRemote(roadKey, () => import('../services/homePlan').then((m) => m.roadAt(selected!))), road = roadKey && roadR.dataKey === roadKey ? roadR.data ?? undefined : undefined;
  const goKey = goSay() && event !== 'qiuyi' && !ting /* 几点开庭是定的 */ && member && selJudged && !isGood(selJudged) && !fixedDay(selJudged.cautions) ? `go:${selJudged.date}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const goR = useRemote<AlmanacBasisAnswer>(goKey, () => basisAt(selJudged!.date));
  const goHour = goKey && event === 'chuxing' && !noHourDay(selJudged!) && lateHead(selJudged!.cautions) /* 交节当天：不说「几点上路都行」，和下面「只有几点以后」一致 */ ? `；讲究时辰的，${lateHead(selJudged!.cautions)}` : goKey && goR.dataKey === goKey && goR.data ? ((h) => (ELSE_FOLD.has(event) && /傍晚|夜|晚|凌晨/.test(h.t || h.say) /* 考试、报到不在夜里（N01-4） */ ? '' : event === 'shangren' ? `；几点到听公司的${/吉/.test(goR.data!.hours?.find((x) => x.zhi === '辰')?.verdict ?? '') ? '，想讨个好时辰，早上 7–9 点出门' : ''}` /* 不叫新人中午才去报到（盲审七 y55m-7） */ : h.t ? `，${FIXED_ASK[event]?.[1] ?? ''}挑${h.t}` : ((s) => s && `${/^((最要)?避开|几点上路)/.test(s) ? '，' : '；'}${s}`)(roadIn(h.say, road))))(bestHourOf(goR.data)) : '';
  // 第十轮 p36-3：有春节的月份，出行分年前、年后各说一天
  const cny = event === 'chuxing' && member && eventReady ? eventData.data!.days.find((d) => d.lunarLabel === '正月初一')?.date : undefined;
  const springDays = cny ? ([['年前', good.filter((d) => d.date < cny)], ['年后', good.filter((d) => d.date > cny)]] as [string, Judged[]][]).filter(([, l]) => l.length) : [];
  const springSay = springDays.length ? <p>{tidy(springDays.flatMap(([w, l], i) => [`${i ? '；' : ''}${w}最好的是`, <button key={w} type="button" className="dj-inline" onClick={() => showDay(l[0].date)}>{md(l[0].date).replace(/）$/, `，${tierOf(l[0])}）`)}</button>]).concat('。'))}</p> : undefined;
  // 第十轮 p14-1：选中的那天胎神在床（灶），给最近一个避开的能办的日子
  const pregSay = selJudged && event !== 'all' && expecting(jia, selJudged.date) ? taishenHeed(selJudged.lunarLabel, selJudged.ganzhi, event) : '';
  const pregAlt = ((h) => (selJudged && expecting(jia, selJudged.date) && h(selJudged) ? good.filter((d) => !h(d)).sort((a, b) => Math.abs(Date.parse(a.date) - Date.parse(selJudged.date)) - Math.abs(Date.parse(b.date) - Date.parse(selJudged.date)))[0]?.date : undefined))((d: Judged) => taishenHeed(d.lunarLabel, d.ganzhi, event));
  // 第十轮 p15-4：满月酒多半同一天剃胎头，两样都好的日子列一行
  const titaiKey = event === 'manyue' && member && eventReady && good.length ? `titai:${month}:${zhuKey(zhu)}` : null;
  const titaiR = useRemote<EventAnswer>(titaiKey, () => fetchEvent(month, 'titai', undefined, zhu));
  const bothDays = titaiR.dataKey === titaiKey && titaiR.data ? good.filter((d) => /吉/.test(tierOf(d))).flatMap((d) => ((t) => (t && /吉/.test(tierOf(t)) && !noHourDay(t) ? [{ date: d.date, also: tierOf(t) }] : []))(titaiR.data!.days.find((x) => x.date === d.date))).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const waitingMember = marking && entitlement === 'checking';
  // 有孩子满月在后面的月份，进来就翻到满月那个月（第四轮 F-37）；网址里指定了月份的不翻
  const jumped = useRef(!!hashParam('m')), turned = useRef(false), turnTo = useRef('');
  useLayoutEffect(() => {
    const to = manyueLater0 ?? (quiet && openDays[0] && openDays[0].date.slice(0, 7) !== month ? openDays[0].date : undefined) ?? ([restTo, lo].sort().at(-1)!.slice(0, 7) > month ? [restTo, lo].sort().at(-1)! : ''); // 刚剪过头发的，翻到三周以后那个月（r02-B）
    if ((jumped.current && !((restTo || lo) && !manyueLater0 && !pv0 && hashParam('m') === todayStr.slice(0, 7))) || turned.current || explicitDate.current || !to) return;
    turned.current = true;
    jumped.current = true;
    setMonth((turnTo.current = to.slice(0, 7)));
    setSelected(null);
    setAutoPick('month');
  }, [manyueLater0, restTo]); // eslint-disable-line react-hooks/exhaustive-deps

  const listFrom = start || restTo;
  // 切月（或换事项）后：等这个月的结果到了再选日，保证月历、列表、详情、分享指向同一天。
  const spanBest = useRef(''); // 他说的那几天里最好的一天（SpanSay 查到的）：考试、没填宝宝生日的没有卡，月历停在这天
  const mayHop = useRef(!initial.date && !hashParam('m') && initial.month === todayStr.slice(0, 7)), [hop, setHop] = useState<{ to: string; from: string; /** 隔到明年以后才有的，那一年差在哪 */ year?: string; farm?: true; /** 他问的那几天都不行：离得最近的一天，翻过来了照说 */ out?: { date: string; tier: string } | null; flat?: { date: string; tier: string }; /** 翻过来以前卡上头一行：翻过来了照旧排头一行，不换成别的天 */ row?: CardRow; of?: string; /** 翻走是因为房子今年整年不宜：说明跟着过来 */ down?: { items: string[]; sha: string[] } } | null>(null);
  const landed = useRef(''); // 一进来就停在定好的那天：卡片已在最上面，不用再滚
  useLayoutEffect(() => {
    if (!autoPick) return;
    if (turnTo.current && turnTo.current !== month) return; // 正要翻到定好的那个月，别先停在这个月的今天
    turnTo.current = '';
    // 定过、办过的：停在哪天本机就知道，不等会员资格和候选，第一眼就是定好的那张卡
    const own = quiet && !(selected && explicitDate.current === selected) ? [...openDays, ...(lastDone ? [lastDone] : [])].find((x) => x.date.startsWith(month))?.date : undefined;
    if (own) return void (jumpWhy.current = '', landed.current = own, setSelected(own), setAutoPick(null));
    // 有农时的事不在季节里的，先翻到季节里（他自己翻的、点名问哪天的不动）
    if (mayHop.current && !quiet && !snap && FARM[event] && !FARM[event]!.includes(Number(month.slice(5))) && !(span && span.from === span.to)) {
      const to = Array.from({ length: 11 }, (_, i) => shiftMonth(month, i + 1)).find((x) => FARM[event]!.includes(Number(x.slice(5))) && (!span || x <= span.to.slice(0, 7)));
      mayHop.current = false;
      if (to && to <= MAX_MONTH) return void (setHop({ to, from: month, farm: true }), setMonth(to), setSelected(null), setAutoPick('month'));
    }
    if (marking && member && !eventReady) return; // 候选未到
    if (marking && !member && entitlement === 'checking') return;
    if (agePending) return; // 做寿材等岁数那份到了再选，不先停在 1 日
    // 只在没有指定日期、预告可以公开具体日期时跟随本月预告。
    // 手点日期会取消 autoPick，较晚返回的预告不能覆盖用户选择。
    // 会员、免费、换事项、翻月都一样：上面那张卡头一行荐哪天，月历和详情就停在哪天（第十一次盲测：荐 1月23日上吉，月历停在今天写着凶）
    const followPreview = teaserKey && !snap && !needKid && !explicitDate.current && !(member && (wkOnly || (ptAsk && ptAvoid)));
    if (followPreview && !hopRow && (teaser.loading || (teaserYear.loading && (!teaserData?.top || !!cardOpts.office)) /* 要对方上班的，等往后那段也到了，和卡上头一行同一天（N24f-2：卡上周四，下面「就定这天」是周日） */)) return;
    if ((off || spanOn || hrOn) && teaserKey && teaser.loading) return; // 他说的那段里有没有能办的，等这一份
    // 要对方上班的，默认选中的就是上面大字推的那天（34d-1：大字写周一，月历、「就定这天」却是周六）
    const lead = awayDay ? cards[0]?.day.date : (teaserData?.lead ?? teaserData?.best)?.date, skipIt = !!lead && !!skip?.includes(lead); // 冲他的、放假的上面没推，这里也不默认停在那天、给「就定这天」（N24f-2）
    const topDay = (cards[0]?.day ?? soloRows[0] ?? bareRows[0])?.date, oneDay = span && span.from === span.to ? span.from : '';
    // 荐的那天在后面的月份：翻过去看（自己翻到这个月、问的就是这个月某一天的不动）
    if (event === 'qiuyi' && followPreview && mayHop.current && !quiet && topDay && flatMonth) { // 看病不跳过近处「平」的那个月（盲审六 x10f-1）
      mayHop.current = false;
      setHop({ to: flatMonth, from: month, of: hopOf });
      setMonth(flatMonth);
      setSelected(null);
      return void setAutoPick('month');
    }
    if (followPreview && mayHop.current && !quiet /* 只问「办了吗」、没荐日子的时候，不声不响翻走像点错了；点了「再挑一天」才翻（盲审七 y19f-2） */ && topDay && (topDay.slice(0, 7) > month || (spanOn && !!teaserData?.out && topDay < month)) && !oneDay && !(URGENT_SANG.has(event as EventId) && daysTo(topDay, todayStr) > 60) /* 丧事不能久等：不翻到一年后去，照这个月说 */) {
      const flat = teaserData!.best && !/凶/.test(teaserData!.best.tier) && !skip?.includes(teaserData!.best.date) ? teaserData!.best : ((w) => (w && w.date >= after ? w : undefined) /* 前一件还没办的那几天不推（盲审六 x05m-3） */)(teaserData?.year?.wait) /* 这个月一天都没有的，往后有「平」的也说（盲审 s05：两条路进来答得不一样） */;
      mayHop.current = false;
      setHop({ to: topDay.slice(0, 7), from: month, row: cards[0], of: hopOf, ...((ns) => (ns.length && !shanBlock?.length && topDay.slice(0, 4) > month.slice(0, 4) ? { year: `${yearOfGz(month)}年房子的朝向逢${ns.map((x) => `「${x}」`).join('')}，整年都差一些` /* 叫人等一年多，说清为什么（盲审六 x05m-7） */ } : {}))(yearNames(yearDown)), ...(shanBlock?.length ? { down: { items: yearDown, sha: shanBlock } } : {}), ...(spanOn && teaserData!.out ? { out: teaserData!.out } : flat ? { flat: { date: flat.date, tier: flat.tier } } : {}) });
      setMonth(topDay.slice(0, 7));
      setSelected(null);
      return void setAutoPick('month');
    }
    const previewDate = oneDay.startsWith(month) && oneDay && !quiet ? oneDay : followPreview ? topDay?.startsWith(month) ? topDay : (teaserData?.out?.date.startsWith(month) ? teaserData.out.date /* 他说的那几天里没有的，停在卡上头一行那天 */ : awayDay ? lead /* 换一天的，圈的就是卡上推的那天（31i-1：卡上 21 日、月历圈 9 日） */ : (cardOpts.office || skipIt || event === 'chuxing' /* 圈的是卡上头一天（32k-1） */) && nearTwo?.d.startsWith(month) ? nearTwo.d : skipIt ? null : lead) : null;
    const free = exam ? [] : [...rank.best, ...good].filter((d) => !skip?.includes(d.date) && d.date !== awayDay /* 正要换掉的那天不再停回去 */);
    const candidates = (offWo ? [...free.filter((d) => tierOf(d) === tierOf(free[0]) && officeDay(d.date)) /* 同一等级里先停在上班日，和免费那张卡同一天 */, ...free] : free).map((d) => d.date);
    const why = jumpWhy.current;
    jumpWhy.current = '';
    const keep = selected && keepsSelection(selected, month) && (
      explicitDate.current === selected ||
      (autoPick === 'event' && !followPreview && (!marking || !member || candidates.includes(selected) || (!filtering && !candidates.length)))
    );
    const next0 = keep ? selected : quiet ? selectionForMonth(month, { marking: false, candidates: [], today: todayStr }) : previewDate?.startsWith(month) ? previewDate
      : event === 'shangren' && month === todayStr.slice(0, 7) && !candidates.length && [0, 6].includes(weekday(todayStr)) ? shiftDay(todayStr, weekday(todayStr) === 6 ? 2 : 1) /* 周日不默认落在今天（r24-F） */
      : selectionForMonth(month, { marking: marking && (member || !!kidFrom || listFrom.startsWith(month)), candidates: candidates.length ? candidates : kidFrom ? [kidFrom] /* 没到满月的日子不当默认 */ : listFrom.startsWith(month) ? [listFrom] /* 从 23 日列起的，不停在 1 日（N24f-5） */ : [], today: todayStr });
    // 一天好的都没有，也停在他说的那几天里
    const sb = !keep && (exam || needKid) && span && !quiet && spanBest.current.startsWith(month) ? spanBest.current : '';
    const said1 = (d: string) => (exam && span ? inSpan(span, d) && officeDay(d) : cutOk(d));
    const next = sb || !keep && (cutOn || (exam && span)) && next0 && !said1(next0) ? Array.from({ length: 31 }, (_, i) => shiftDay(`${month}-01`, i)).find((d) => d.startsWith(month) && d >= todayStr && said1(d)) ?? next0 : next0;
    if (why) {
      const was = selected && byDate.get(selected);
      const caution = was && !isGood(was) ? (tuiZang.some((d) => d.date === was.date) ? '，只能算退一步的选择' : event === 'rulian' ? '，等不得的照办，挑好时辰' : '，请避开') : '';
      const nearest = urgent && rank.best[0] && rank.best[0].date !== selected ? `；可优先考虑${md(rank.best[0].date)}，见下面` : '';
      notify(was ? `${caution ? why.replace('重新挑好', '重新看过') : why}，${md(was.date)}是「${tierOf(was)}」${caution}${nearest}` : why);
    }
    setSelected(next);
    setAutoPick(null);
  }, [autoPick, marking, member, eventReady, month, entitlement, teaserKey, teaser.loading, teaserYear.loading, teaserData, needKid, snap]); // eslint-disable-line react-hooks/exhaustive-deps

  // 开启筛选或更改假日地区后，选中、详情、分享始终对应可见结果。空列表不留下可分享的工作日。
  useEffect(() => {
    if (!eventReady || autoPick || !filtering) return;
    if (selected && good.some((d) => d.date === selected)) return;
    if (outside || (span && span.from === span.to && span.from === selected) /* 问的就是这一天 */) return;
    const next = rank.best[0]?.date ?? good[0]?.date ?? null;
    if (next !== selected) {
      explicitDate.current = tapped.current = null;
      setSelected(next);
    }
  }, [eventReady, autoPick, filtering, wkOnly, atWin, cutTag, holRegion, holMod, ptAvoid, eventKey, selected, rank]);

  // 2026-12-14（交互自查）：点「只看周末」这类筛选，上面的列表跟着变长变短，按钮会跳出手指下面；点完把按钮留在屏幕上原来的位置
  // ms：翻月的资料晚到，上面那块还会再变一次高，多按住一会儿（连点 ‹ › 时按钮不跑）；自己一划就松开
  const anchor = useRef<{ el: Element; top: number; until: number } | null>(null);
  const hold = (el?: Element, ms = 0) => { if (el) anchor.current = { el, top: el.getBoundingClientRect().top, until: performance.now() + ms }; };
  useEffect(() => {
    const drop = () => { anchor.current = null; };
    for (const x of ['touchmove', 'wheel', 'keydown']) window.addEventListener(x, drop, { passive: true });
    return () => { for (const x of ['touchmove', 'wheel', 'keydown']) window.removeEventListener(x, drop); };
  }, []);
  useLayoutEffect(() => {
    const a = anchor.current;
    if (!a) return;
    const fix = () => { const d = anchor.current === a && a.el.isConnected ? a.el.getBoundingClientRect().top - a.top : 0; if (Math.abs(d) > 1) window.scrollBy({ top: d, behavior: 'instant' }); };
    fix();
    // 筛选后选中日可能在下一轮渲染里改：再对一次
    const r = requestAnimationFrame(() => { fix(); if (anchor.current === a && performance.now() > a.until) anchor.current = null; });
    return () => cancelAnimationFrame(r);
  });
  const changeWeekend = (on: boolean, el?: Element) => {
    hold(el);
    setWkOnly(on);
    if (!on && !selected) setAutoPick('month');
  };
  // 填好「我家」后重算默认推荐，保留主动指定的日期。
  const wasNeedJia = useRef(needJia);
  useEffect(() => {
    if (wasNeedJia.current && !needJia && event !== 'all') setAutoPick('month');
    wasNeedJia.current = needJia;
  }, [needJia]); // eslint-disable-line react-hooks/exhaustive-deps

  // 方向键跨月后按回车是一次选择，不把等待期间的自动推荐再压入历史。
  // 方向键跨月后，月历可能自动选中焦点日。第一次回车只确认日期，再按才进详情。
  const keyboardMonth = useRef(false);
  /** 不等前一件的，从今天起重新挑。 */
  const sooner = () => { setMoveSoon(true); if (month === todayStr.slice(0, 7)) { setSelected(null); setAutoPick('month'); } else goMonth(todayStr.slice(0, 7)); };
  const yearSet = useRef('');
  const goMonth = (want: string) => {
    // 年、月下拉可以拼出查不到的月份（1901 年 1 月、2099 年以后）：收到能查的头尾
    const target = want < MIN_MONTH ? MIN_MONTH : want > MAX_MONTH ? MAX_MONTH : want;
    if (target === month) return;
    tear(document.querySelector<HTMLElement>('.alm-grid:not(.as-list)'), target > month ? 1 : -1, true);
    if (!snap) setLastMonth(target, event !== 'all' && slowHold(event, '') ? (cert ? '领证' : event) : undefined);
    pushNext.current = true;
    keyboardMonth.current = !!focusDay.current;
    explicitDate.current = tapped.current = null;
    mayHop.current = false;
    renoTo.current = { ...renoTo.current, of: reno || start }; // 自己翻到这个月来的，查完了也停在这个月，不又跳回去（盲审七 y03m-11）
    setMonth(target);
    if (!keepsSelection(selected, target)) {
      setSelected(null);
      setAutoPick('month');
    }
  };
  const goDate = (date: string) => {
    if (member || event !== 'all' || !plainEntry) void DayDetail.preload();
    if (date !== selected && !keyboardMonth.current) pushNext.current = true;
    keyboardMonth.current = false;
    explicitDate.current = tapped.current = date;
    setTick((t) => t + 1); // 点的就是正选着的那天，也要重画
    setDropped(null); // 自己去点别的天了，就是在换日子
    setMonth(date.slice(0, 7));
    setSelected(date);
    setAutoPick(null);
  };
  // 点了事项、改了生肖、保存了「我家」：算好后在选事区下面写一句「已算好」（创始人 2026-12-07：人不知道到底点没点）。
  // 不再浮在日历上（第三轮 F-13：盖住日历上的日子）。
  const pending = useRef<string | null>(null);
  const [toast, setToast] = useState(''), [noDay, setNoDay] = useState<Coming | null>(null); // 点了「没办」的那件，撤得回
  const [noPick, setNoPick] = useState(false); // 刚搜过生产、剖腹产这类不挑日子的（r13-3）
  const [tick, setTick] = useState(0);
  // 第十轮 p16-1：填好「我家」后直接说哪天从什么变成什么、为什么
  const jiaBefore = useRef<{ month: string; event: string; days: Map<string, Judged> } | null>(null);
  const jiaDiff = () => {
    const was = jiaBefore.current;
    jiaBefore.current = null;
    if (!was || was.month !== month || was.event !== event || !eventReady) return null; // 存的时候还没排好，没得比：不说「没有变」（盲审四 v02m-6）
    const word = (d: Judged) => (isGood(d) && noHourDay(d) ? '「平」，白天没有能用的时辰' : `「${tierOf(d)}」`);
    const moved = eventData.data!.days.filter((d) => d.date >= (kidFrom ?? todayStr) && was.days.has(d.date) && word(was.days.get(d.date)!) !== word(d) && (isGood(d) || isGood(was.days.get(d.date)!)))
      .sort((a, b) => Number(isGood(b)) - Number(isGood(a)) || compareZonghe(was.days.get(a.date)!, was.days.get(b.date)!));
    const sel = moved.findIndex((d) => d.date === selected); // 第十一轮 r20-7：正看着的那天变了，先说它
    if (sel > 0) moved.unshift(...moved.splice(sel, 1));
    const say1 = (d: Judged) => tierOf(was.days.get(d.date)!) === tierOf(d) ? `${md(d.date).replace(/（.*$/, '')}还是「${tierOf(d)}」，但白天${noHourDay(d) ? '没有' : '有'}能用的时辰了` /* 不说「从平变成平」（盲审六 x03m-2） */ : ((w) => `${md(d.date).replace(/（.*$/, '')}从「${tierOf(was.days.get(d.date)!)}」变成${word(d)}${w ? `，因为${w.replace(/，[升降]了一等$/, '').replace('小有不利', '不利') /* 从上吉掉到凶还叫「小有」（盲审六 x03m-11） */}${event === 'jiaqu' && /三合|六合/.test(w) ? '（只按生肖时没算这一条）' : ''}` : ''}`)(noHourDay(d) && isGood(d) ? '' : moveWhy(d));
    return moved.length ? `${moved.slice(0, 2).map(say1).join('；')}${moved.length > 2 ? `；另有 ${moved.length - 2} 天好日子也变了` : ''}` : '';
  };
  // 不过几秒自己收：一收，下面整块往上跳一行，手正要点就点错。看别的日子去了才收；重新算完自己换到最好那天的不算
  const toastAt = useRef(0);
  useEffect(() => { if (performance.now() - toastAt.current > 1500) setToast(''); }, [selected, month]);
  const notify = (msg: string) => {
    pending.current = msg;
    setTick((t) => t + 1);
  };
  useEffect(() => {
    if (!pending.current) return;
    if (!marking || !member) {
      if (!waitingMember) pending.current = null;
      return;
    }
    if (!eventReady) return;
    toastAt.current = performance.now();
    // 夫妻家还没选「为谁办」的，存了「我家」也没按谁算，不说「已重新算好」（盲审五 w11m-5）
    setToast(unpicked && pending.current.includes('重新算好：相合') ? '「我家」存好了，在上面「为谁办」选一位，就按那位的出生年算' : pending.current.replace('相合的日子更好，相冲、不合的差一些，往下看', ((x) => (x === null ? '往下看' : x || (allGood.length ? '这个月能办的日子没有变' : '这个月照旧没有能办的，往后哪天好按新填的挑过了') /* 上面推的那天其实换了（盲审六 x11m-L1） */))(jiaDiff())));
    // 保存「我家」后焦点落到结果那一句（第四轮 L-24：焦点掉到 body）
    if (pending.current.includes('重新算好（相合')) requestAnimationFrame(() => document.querySelector<HTMLElement>('.alm-calnote')?.focus());
    pending.current = null;
  }, [tick, eventReady, eventKey, marking, member, waitingMember]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (id: EventId | 'all', q?: string, word?: string, from: HeardSay | null = null) => {
    setHeard(q && id === 'anzang' && CREMATE.test(q) ? { w: q, also: [], ...from, q } : q && from && (from.also.length || (from.w && q.trim() !== from.w)) ? { ...from, q } : null);
    const full = q && /^(?:manyue|bairi|titai)$/.test(id) ? kidFull(q, todayStr) : null, wkend = weekday(todayStr) % 6 ? '这个周末' : '下个周末';
    const lost = id !== 'all' && q ? askMiss(q, todayStr) : '', said0 = id !== 'all' && q ? askSpan(q, todayStr) ?? (noSuchDay(lost, todayStr) ? askSpan(q.replace(lost, lost.replace(/月.*$/, '月')), todayStr) : null) /* 「2月30日搬家」：先看2月（盲审六 x32m-6） */ ?? (id === 'kaoshi' && /面试|面谈/.test(q) && /约[^，。]{0,3}[哪几]|哪[天日][^，。]{0,4}(?:好|合适)|[选挑]/.test(q) ? { from: shiftDay(todayStr, 1), to: shiftDay(todayStr, 14), say: '往后两周' } : null) : null, cut = id !== 'all' && q ? splitOff(q, todayStr).off : null;
    const said = !said0 || (full && said0.from === full.day && said0.to === full.day && /[哪几]天|哪日|几[时号]|什么时候/.test(q!)) ? null /* 只说了哪天满月，问的是哪天办 */ : said0.say === '周末' ? { ...said0, say: wkend } : { ...said0, say: said0.say.replace(/^(?:宝宝|孩子|闺女|女儿|儿子)的?(?=\d)/, '') };
    setSaidKid(full);
    spanBest.current = '';
    setSpan(said);
    setOff(cut);
    setHours(id !== 'all' && q ? askHour(q) : null);
    setMiss(lost);
    if (cut) setWkOnly(false);
    if (id !== event || q) (mayHop.current = true), setHop(null);
    if (q) explicitDate.current = tapped.current = null; // 打字问的是新的一件事，不留在刚才点过的那天
    const s = keepSaid(id, q, word);
    setSaidW(s.said);
    if (id === 'jiaqu') setLz(s.cert); // 从搜「领证」进来的，按领证看
    if (said && id !== 'kaoshi' && !byCourt(id, s.said ?? '')) setAgain(`${id}|${id === 'jiaqu' && s.cert}`); // 说了哪天的：定过也先答他问的那天（盲审五 w52f-6）
    const two = q && COUPLE_EVENTS.has(id as EventId) ? askWho(q, todayStr) : null;
    if (two?.groom || two?.bride) { setFromJia(false); setGroom(two.groom ?? ''); setBride(two.bride ?? ''); } // 话里说了新人属什么的，不用再选
    pending.current = null;
    setToast('');
    // 2026-12-14（交互自查）：换事项和翻月、点日一样压一条历史，返回回到上一件事（原来只改写地址，一按返回就离开了选日子）
    if (id !== event) (pushNext.current = true), setYearFrom(null);
    if (id === 'all') {
      setWkOnly(false);
      setPtAvoid(false);
      setAutoPick('event');
    }
    if (id !== 'all') {
      // 从「只看黄历」第一次选事时，下次绘制才有「更换事项」按钮。
      requestAnimationFrame(() => pickedRef.current?.focus({ preventScroll: true })); // 停在标题上，不落在「更换事项」那颗上框一圈（盲审六 x32m-12）
    }
    setEvent(id);
    const at = id !== event && comingDates(todayStr).find((x) => x.event === id)?.date;
    // 停在他说的头一天那个月；说的是「尾数 6」、这个月剩下的几天里没有的，停到有的那个月
    if (said || cut) setMonth((Array.from({ length: 62 }, (_, i) => shiftDay(said?.from ?? todayStr, i)).find((d) => (!said || inSpan(said, d)) && (!cut || cut.ok(d))) ?? said?.from ?? todayStr).slice(0, 7)); else if (at) setMonth(at.slice(0, 7)); /* 换到已定过的那件，停在定的那天（N29-7） */ else if (id !== event && event !== 'all' && id !== 'all') setMonth(todayStr.slice(0, 7)); // 换了一件事，从最近的看起：不停在上一件的六月（盲审四 v13m-5）
    setPickerOpen(id === 'all');
    // 换事项时只更新默认推荐，保留主动指定的日期。
    if (id !== 'all') setAutoPick((a) => said || cut || !member && id !== event ? 'month' : a ?? 'event');
    if (said && said.from === said.to && (id === 'kaoshi' || byCourt(id, s.said ?? ''))) goDate(said.from); // 「这周四面试」：哪天已经说了，不再问一遍
  };
  // 改了新人生肖后重新比较。
  const setCouple = (g: string | undefined, b: string | undefined) => {
    setFromJia(false);
    if (g !== undefined) setGroom(g);
    if (b !== undefined) setBride(b);
    // 第六轮 E-22：从分享链接进来、还停在分享的那天，选了生肖仍停在这天（按选的生肖重看），不跳到别的日子
    setAutoPick(snap && selected === snap.date ? null : 'month');
    notify('已按新人生肖重新计算');
  };
  // 年份可到 1901–2099 任何一年（AI 用户 u5：只有 2023–2033），下拉只列前后 10 年和两头（第三轮 L-10：199 项读屏读太久）
  // 第五轮 B-06：只列连着的前后 10 年，不再跳到 1901、2099（选了头尾那年，下拉再往前后接着列）
  const years = yearWindow(y, Number(MIN_MONTH.slice(0, 4)), Number(MAX_MONTH.slice(0, 4))).filter((yy) => Math.abs(yy - y) <= 10);

  // 日历、候选列表或详情在屏幕上时收起底部条：它只是给滚开了的人指路，别压住日历和理由（AI 用户 u1、n1、n2、n5、u5；第三轮 F-13）
  const calRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);
  // 宽屏右栏自己滚：换了一天从头看起（盲审五 w44m-L3）。放在后面几处「滚到理由」前头，那几处照旧
  useEffect(() => { const s = sideRef.current; if (s?.scrollTop) s.scrollTop = 0; }, [selected]);
  // fix15 T10（k19、k7、k22）：从今日「常看的」点进来（带 d、不是分享链接）落在页顶，「这一天对理发来说」在五六屏以下；
  // 那一天的结论出来后滚到它（只滚一次，之后点日历不跳）
  /** at：连上面的事名一起露出来，不切掉半行 */
  const toTop = (sel: string, at = sel) => requestAnimationFrame(() => land(() => {
    const el = document.querySelector<HTMLElement>(sel);
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
    document.querySelector(at)?.scrollIntoView?.({ block: 'start' });
  }));
  const toFixed = () => toTop('.pick-fixed');
  /** 另一半发来的单子：停在单子那几句上，不用自己往下找（r12l-4）；单子是按需加载的，最多等两秒。 */
  const toSent = (n = 0): void => { if (!sentOn(event, selected!) || !PAIR.has(event) || n > 20) toFixed(); else if (document.querySelector('.next-sent')) toTop('.pick-fixed', '.next-sent'); else window.setTimeout(() => toSent(n + 1), 100); };
  const [look] = useState(() => hashParam('look') === '1'); // 「3月4日也是次吉，看这天」：直接带到那天（p13d-1）
  const jumpTo = useRef(initial.event !== 'all' && initial.date && !snap && !initial.restoreFocus && !initial.bootFocus && !initial.back && !zoned() /* 刚换了时区重开的：停回换的那一格 */ ? initial.date : '');
  // 月历和免费预告可能晚于当天的等级返回。等上方内容展开再定位，避免短屏上结论被推到底栏外。
  const panelsLoading = monthData.loading || teaser.loading;
  const onTop = useRef<string[]>([]); // 上面那张卡说的是哪几天
  useEffect(() => {
    if (fromThem && jumpTo.current === selected) return void (jumpTo.current = ''); // 朋友点开的：那张卡就在页顶，停在最上面，不把「染发已定」滚到顶栏底下（38i-1）
    if ((settled || planHere) && jumpTo.current === selected && !why1) return void (jumpTo.current = '', toSent()); // 已定、办过的那天，答案在最上面那张卡
    if (jumpTo.current && plain && askDay && !why1) return void (jumpTo.current = ''); // 考试带着日子进来的：答话在最上面「哪天考」那张卡里，不滑到底
    if (!jumpTo.current || !eventReady && member && marking) return;
    let n = 0;
    const t = window.setInterval(() => {
      const el = sideRef.current?.querySelector(why1 && member ? '.alm-basis' : '.leaf-sum');
      if (++n > 40 || selected !== jumpTo.current) return void (window.clearInterval(t), (jumpTo.current = ''));
      // 最多沿用原有的六秒等待时间，慢请求不阻止阅读已返回的日签。
      if ((panelsLoading && n < 40) || !el || /正在/.test(el.textContent ?? '')) return;
      window.clearInterval(t);
      jumpTo.current = '';
      if (why1) return land(() => el.scrollIntoView?.({ block: 'start', behavior: 'instant' }));
      if (landing.current && !look && (onTop.current.includes(selected) || (event !== 'all' && rowCard(event) && selected <= shiftDay(todayStr, 1)))) return; // 刚进页，上面那张卡说的就是这天，停在页顶（r02-I）；从首页点「出远门 凶」来的，要看的是最近哪天能走（N18-D）；自己点的照样带到那天
      land(() => {
        sideRef.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
        // 短屏或大字时，日签头部可能占满一屏。只补滚到专项等级，避免把通用日评看成所选事项的结论。
        sideRef.current?.querySelector('.leaf-sum > .alm-nw + .alm-nw' /* 「来说：」后面那格才是等级 */)?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
      });
    }, 150);
    return () => window.clearInterval(t);
  }, [selected, eventReady, member, marking, panelsLoading]); // eslint-disable-line react-hooks/exhaustive-deps
  // 从首页「月历」点进来的，直接停在月历上（N06-5：落到「要办什么事？」一大片格子）
  const [toCal] = useState(() => hashParam('to') === 'cal'); // 地址随后会被改写，进来时就记下
  useEffect(() => { if (toCal) land(() => {
    document.querySelector('.alm-calhead')?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
    if (document.activeElement === document.body || document.activeElement?.id === 'main') document.querySelector<HTMLElement>('.alm-cell[aria-pressed="true"]')?.focus({ preventScroll: true }); // 读屏也到月历上，不停在页首（盲审七 y20m-3）
  }); }, [toCal]);
  // 刚点了「就定这天」：下面那一大块收起来了，把定好的那张卡带到眼前
  const calmWas = useRef(calm ? selected : '');
  useEffect(() => { if (calm && calmWas.current !== selected && landed.current !== selected && !jumpTo.current && !document.querySelector('.pick-name input:focus') /* 正在改名字的不拉走（盲审七 y46f-2） */) toFixed(); if (calm) landed.current = ''; calmWas.current = calm ? selected : ''; }, [calm]); // eslint-disable-line react-hooks/exhaustive-deps
  /** 第十轮 p18-3：电脑上右栏自己滚动，点「查看依据」把右栏滚到等级和理由那一格。 */
  const sideToBasis = (panel: HTMLElement | null) => {
    const v = panel?.querySelector('.alm-verdict');
    if (panel && v && getComputedStyle(panel).overflowY === 'auto') panel.scrollTop += v.getBoundingClientRect().top - panel.getBoundingClientRect().top - 12;
  };
  /** 定好以后点「看这天」：打开「这天书上怎么说」，不跳回上面那张卡（38h-6）。 */
  const openBooks = () => {
    const b = document.querySelector<HTMLDetailsElement>('.pick-fixed-books');
    if (!b) return showDay(selected!);
    b.open = true;
    requestAnimationFrame(() => { b.querySelector('summary')?.focus({ preventScroll: true }); b.scrollIntoView?.({ block: 'start', behavior: scrollBehavior() }); });
  };
  const showDay = (date: string) => {
    landing.current = false;
    // 正选着的就是这天：地址不变，也记一步，不然返回直接退出整件事（盲审五 w25f-4）；退回来滚到原处见 App.tsx 的 popstate
    if (date === selected && !history.state?.look) try { history.replaceState({ ...(history.state ?? {}), y: Math.round(scrollY), looked: 1 }, ''); history.pushState({ ...history.state, looked: undefined, look: 1 }, '', location.href); } catch { /* Safari 限制写历史的频率：这次不记 */ }
    void AlmanacLeaf.preload();
    goDate(date);
    // 2026-12-14（交互自查）：点全年列表里别的月份的一天，等那个月算好、详情排好再滚过去（原来先滚，新月份的内容出来后详情被推下去一千多像素）
    if (!date.startsWith(month) || (marking && member && !eventReady)) {
      jumpTo.current = date;
      requestAnimationFrame(() => sideRef.current?.focus({ preventScroll: true }));
      return;
    }
    // 重复点同一天也要响应，不能只监听 selected 变化。
    if (settled && date === selected) return void toFixed();
    requestAnimationFrame(() => {
      const panel = sideRef.current;
      panel?.focus({ preventScroll: true });
      panel?.scrollIntoView?.({ block: 'start' });
      sideToBasis(panel);
    });
  };
  // 第十轮复测 p33-N1：点「每部书怎么说」，滚到书单本身，不停在日历牌顶上（那一块按需加载，等它出来）
  const toBooks = (n = 0) => { const el = sideRef.current?.querySelector('.alm-duizhao'); el?.querySelector('details')?.setAttribute('open', '') /* 就是来看书的，不叫人再点一次（盲审五 w50m-10） */; if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }))); else if (n < 40) setTimeout(() => toBooks(n + 1), 100); };
  // 官网「看1月23日每部书的原话」进来的（bk=1）：直接停在每部书怎么说那一块；网慢多等一会儿，等的时候自己先翻了就不动它
  const [bk] = useState(() => hashParam('bk') === '1' && !!initial.date);
  useEffect(() => {
    if (!bk) return;
    let n = 0;
    const stop = () => { clearInterval(t); ['wheel', 'touchmove', 'keydown'].forEach((k) => removeEventListener(k, stop)); };
    const t = setInterval(() => { if (sideRef.current?.querySelector('.alm-duizhao')) { stop(); toBooks(); } else if (++n > 120) stop(); }, 100);
    ['wheel', 'touchmove', 'keydown'].forEach((k) => addEventListener(k, stop, { passive: true }));
    return stop;
  }, [bk]); // eslint-disable-line react-hooks/exhaustive-deps
  // 第十轮 p08-1：从今日页点进来正落在不宜的那天，首屏只有「另挑日子」；当场接一天能点的（和页顶、预告说的是同一天）
  // 第十一轮（D-0038 第五节「坏日子给出路」）：丧事、宝宝的事、从分享打开的也给；丧事按先后排，叫「最近可用」
  const best0 = ((d) => (d && !guiyueDay(d.cautions) ? d : undefined))(event === 'all' ? rank.best[0] : [...rank.best, ...good].find((d) => !skip?.includes(d.date)) /* 上面那张卡说「家里那几天有事」没推的，「换到」也不推（盲审五 w26m-1） */);
  // 第十一轮：免费结论卡的几行。分享打开的、没填宝宝生日的、丧事、改不了日子的不用
  /** 只有「平」的那天怎么说；第十一轮 r19-2：没有一部说忌的不说「说法不一」。 */
  const flatSay = `${((w) => (w ? `书上都说可以，${w}` : '古书说法不一'))(flatWhy(teaserData?.best?.books, event as EventId, doL, zang, !!zhu?.shan)) /* 和下面「几部说宜、几部说忌」同一处数（r11f-2） */}${flatGo(event)}`;
  const cardOpts: CardOpts = { ...(event === 'all' ? {} : cardBase(event, from)), ...(member && good.length ? { marks: [...good].sort((a, b) => (a.date < b.date ? -1 : 1)).map((d) => ({ date: d.date, tier: tierOf(d), why: (shuBackOf(d)[0]?.startsWith('赤口日') ? '赤口日' : sujiNames(d.cautions)[0]?.replace(/（.*?）/g, '')) ?? '' })) } : {}), sang: (d) => !!sangOn(todayStr, d) /* 忌日那天不往上推（N37g-1） */, ...(skipP ? { skip: skipP, skipWhy: (d) => (yearEnd('', d) ? (d.startsWith(month) ? '' /* 过年那几天上面另有一句 */ : '正逢过年，先不推荐' /* 看的是别的月份，那一句不在屏上（盲审六 x07m-3） */) : event === 'zhuangxiu' && hol(d) && !hol(d)!.work ? `${hol(d)!.name}放假，先问师傅` : skipWhy(d)) } : {}), ...(awayDay ? { away: awayDay, awayBad: /凶/.test(infos()[`${event}|${awayDay}`]?.t || ((x) => (x ? tierOf(x) : ''))(byDate.get(awayDay)) /* 没记等级的，照月历上的（盲审六 x26m-11） */) } : {}), ...(cutOn ? { cut: (spanOn && !spanOn.days && !out && spanOn) || true } : {}), month, today: todayStr, ...(event === 'chuxing' && /迪士尼|乐园|玩|景点|动物园|海洋馆|露营|爬山|徒步|春游|秋游|滑雪|海边|自驾|旅|游/.test(saidW) ? { play: true } : {}), verb: event === 'banjia' ? '搬' : event === 'chuxing' ? '走' : '办', flatSay, h: hourNow, ...(event === 'titou' && (cutDay ?? toldDay) ? { first: cutDay ?? toldDay } : {}), ...(start ? { start } : {}), ...(nurse && event === 'muyu' ? { soonest: true } : {}), ...(restTo ? { since: restTo, ...(nurse ? { sinceSay: '这阵子先养着' } : reno ? { sinceSay: '这个月还在装修' } : {}) } : bed && month === bed.from.slice(0, 7) ? { since: bed.from } : {}), home: event === 'chuxing' && /老家|回家|过年|返乡|回乡/.test(saidW), ...(event === 'chuxing' && /回娘家|回外家/.test(saidW) ? { niang: true } : {}), ...(kidFrom ? { kidMark, kidDay: kidFrom } : {}), weekend: (d) => isWkend(d), todayFlat: selected === todayStr && freeDayTier === '平', ...(/过户|上牌/.test(saidW) ? { onlyWork: true } : {}) /* 车管所、房管局要上班日（r09c-1） */, ...(event !== 'all' && PARTNER_EV.has(event) && !snap ? { pals: true } : {}), ...(offWo ? { office: officeDay } : {}) };
  /** 已定那张卡的标题：隔了年的写年份，这一屏里就这一处写（r12-N7）；窄屏大字从年份后面断，不压着「定」字。 */
  const fixedHead = (name: string, d: string) => <h3 aria-level={2}><span className={name.length < 7 ? 'alm-nw' : undefined /* 「搬家已｜定」 */}>{tidyUser(`${name}已定`)}</span> <span style={{ display: 'inline-block', marginRight: '-.5em' }}>{[yearOf(d, todayStr), md(d)].map((x) => x && <span key={x} className="alm-nw">{x}</span>)}</span></h3> /* 一行放不下，整个日子换到下一行，年份不单留在上面；收口的括号右半格是空的，不占位 */;
  /** 后面跟着「还有几天」的，十个月以内不写年份。 */
  const nearMd = (d: string) => `${yearOf(d, todayStr)}${md(d)}`;
  const cardOn = event !== 'all' && event !== 'jizao' && (entitlement === 'free' || member) && !!teaserData && !snap && !needKid && !SANG.has(event) && (rowCard(event) || (event === 'kaoshi' && selfPick));
  const nearTwo = cardOn ? nearBetter(teaserData!, cardOpts) : undefined;
  const cards0 = cardOn ? cardRows(teaserData!, cardOpts) : [];
  /** 名单里标「12月最好」「最吉」的那天：名单的牌子和结论卡都从这里取。 */
  const isStar = (f: Judged) => tierBest.has(f.date) && !rank.byDate && !needKid && tierOf(f) !== '平' && !guiyueDay(f.cautions); /* 第十轮 z9-N8：按日子先后排的只标一天；第八轮 R8：鬼月的不标 */
  /** 只在他说的那几天里数的，写明是哪几天（第十一次盲测：只数了这个周末，写成「1月没有」） */
  const inWord = spanOn ? `${spanOn.say}里` : mWord;
  const farmSay = FARM[event] ? `多在${((xs) => (xs.length > 5 && xs.at(-1)! - xs[0] >= xs.length ? '春秋两季' : ` ${xs[0]}–${xs.at(-1)} 月`))(FARM[event]!)}` : '';
  const starWord = atWin ? '工作日里最好' : `${mWord}最好`;
  const stars = !cardOn || !member || awayDay || kidFrom || (filtering && !atWin && (!cutOn || wkOnly || (ptAsk && ptAvoid))) /* 只照他说的时间筛的，名单已守住，照样写 */ ? [] : eventReady ? good.filter(isStar).map((f) => ({ f, day: [teaserData!.best, ...cards0.map((c) => c.day)].find((d) => d?.date === f.date) ?? { date: f.date, tier: tierOf(f), late: onlyHours(f, event) || undefined }, why: /^(?!差在)([^；]+)/.exec(rowWhy(f, { cert, single: jia.single, owners }))?.[1] ?? '' })) : teaserData!.best && /吉/.test(teaserData!.best.tier) ? [{ f: undefined, day: teaserData!.best, why: marking && !eventData.error ? '比这个月别的日子都合适，好在哪正在看' /* 名单还在路上：先占着字数，到了不往下顶；后面会接「也是…」，自成一句（盲审六 x18m-13） */ : '' }] : [];
  const lead0 = !stars[0] ? undefined : eventReady ? byDate.get(cards0[0]?.day.date ?? '') : teaserData!.lead?.date === cards0[0]?.day.date ? teaserData!.lead?.books?.judged as Judged | undefined : undefined;
  const lag = lead0 && cards0[0].day.tier === stars[0].day.tier ? backWhy(lead0, owners, stars[0].f).replace(/^这天/, '') : '', saidCard = new Set<string>(), lagSay = glossTerms(lag, saidCard, 26); // 卡上从上往下，头一次出现的名目带白话
  const cards1 = withStar(cards0, stars.map((x) => ({ ...x, why: glossTerms(x.why, new Set(saidCard), 26) })), starWord, lagSay);
  /** 考试点了「能自己挑」、入职点的是卡上推的那天：不是别人定的，等级照写（盲审六 x55f-D1） */
  const myPick = event === 'kaoshi' ? selfPick : event === 'shangren' && !calm && !fromCal && !fixedOne && cards0.some((c) => c.day.date === selected);
  const hopOf = [event, zhuKey(zhu), coupleKey(couple), span?.from, span?.to, cert, PARTNER_EV.has(event) && palYears].join();
  // 翻过来以后又选了另一位的生肖、改了合伙人：那句「先看某月」和停的月份都是没选时算的，从起头那个月重挑；自己点过日子的只收掉那句（盲审三 t04f-1）
  if (hop?.of && hop.of !== hopOf) {
    setHop(null);
    if (hop.to === month && !explicitDate.current) (mayHop.current = true), setMonth(hop.from), setSelected(null), setAutoPick('month');
  }
  const hopRow = cardOn && hop?.to === month && hop.of === hopOf && hop.row?.day.date !== awayDay /* 正要换掉的那天，不再推回来（盲审六 x58f-3） */ ? hop.row : undefined;
  const cards = hopRow ? [((r) => (r?.star !== undefined ? r : hopRow))(cards1.find((c) => c.day.date === hopRow.day.date)), ...cards1.filter((c) => c.day.date !== hopRow.day.date)] : cards1;
  // 理发推到正月里的，写明是正月初几、讲究的改哪天（r02-N、N03-22、N16-9）
  // 推的头一天在年后：过年那四天跳过了，说一声（N32-9）
  const skipYear = event === 'all' || event === 'titou' || snap || SANG.has(event) ? undefined : ((d) => { const xs = d && d > todayStr && daysTo(d, todayStr) <= 62 ? springSkip(event, todayStr, daysTo(d, todayStr)) : []; return xs.length ? xs : undefined; })(cards[0]?.day.date ?? (member ? rank.best[0]?.date : undefined));
  // 「最近的好日子」在年后很远的：过年那几天里也有好日子，因为放假没推，说明白（盲审六 x55f-Z5：12月说最近是3月29日，2月页上 2月5日也是上吉）
  const nearRow = skipYear || event === 'all' || event === 'titou' || snap || SANG.has(event) ? undefined : cards.find((c) => /吉/.test(c.day.tier) && c.tags.some((t) => t.endsWith('最近的好日子')))?.day, hidIn = nearRow && nearRow.date > todayStr ? springSkip(event, todayStr, daysTo(nearRow.date, todayStr)) : [];
  const hidR = useRemote(hidIn.length ? `hid:${hidIn[0]}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null, () => fetchOften(hidIn[0], hidIn.length, [{ e: event as EventId, couple, zhu }]));
  const hidGood = hidIn.length ? (hidR.data?.days ?? []).filter((d) => d.date < nearRow!.date && !d.tiers[0]?.none && /吉/.test(d.tiers[0]?.tier ?? '')) : [];
  const zhengDay = event !== 'titou' || snap ? '' : (cards.length ? [...cards].sort((a, b) => Number(b.day.date === selected) - Number(a.day.date === selected)).map((c) => c.day.date) /* 收在「也行，为什么」里的几天也写，点着的那天先写（盲审五 w01f-3） */ : [(member && rank.best[0]?.date) || '']).find((d) => d && ((s) => d >= s && daysTo(d, s) < 30)(nextSpring(d, 30))) ?? '';
  const zheng = useRemote(zhengDay ? `zheng:${zhengDay}` : null, () => import('../services/goodDays').then((m) => m.zhengSay(zhengDay))).data ?? '';
  // 一家人一起走，列出来的几天各冲到谁（37c-3）
  const famHit = useRemote((event === 'chuxing' || event === 'yanke') && !snap && cards.length ? `famhit:${event}:${cards.map((c) => c.day.date).join()}:${JSON.stringify(jia)}` : null, () => import('../services/homePlan').then((h) => cards.slice(0, 3).map((c) => [c.day.date, event === 'yanke' ? h.hostChong(c.day.date, todayStr) : h.chongHome(c.day.date, todayStr)] as const).filter(([, n]) => n).map(([d, n]) => `${md(d).replace(/（.*$/, '')}冲${n}`).join('，'))).data ?? '';
  const dayHit = useRemote(event === 'chuxing' && !snap && selected && selected >= todayStr ? `dayhit:${selected}:${JSON.stringify(jia)}` : null, () => import('../services/homePlan').then((h) => h.chongHome(selected!, todayStr))).data ?? '';
  onTop.current = [...cards.slice(0, 2).map((c) => c.day.date), ...(titouLead?.days ?? []).map((d) => d.date), ...(member && rank.best[0] ? [rank.best[0].date] : [])];
  // 说有几天、列哪几天、月历盖哪几天，同一份（L03-K、r02-G）：没全列出来的月份，「平」也不盖，免得差一点的标着、更好的空着；没标的说清是会员的，不叫人去月历上找
  const named = new Set([...cards.map((c) => c.day), ...(titouLead?.days ?? [])].filter((d) => d.date.startsWith(month) && /吉/.test(d.tier)).map((d) => d.date));
  const allMarked = !cardOn || named.size >= teaserData!.top;
  // 免费的月历上盖了章的日子：格子和图例同一份（N16-2：图例指着没有的「上面预告」）
  // 说先给几天就圈几天（r05h-1：写「先给 2 天」圈了 3 天、图例又写 3 天）；没列全的月份只圈卡上那几天，跳过的过年几天不圈；逢杨公忌没推的，也是能办的，照圈——不然写着「能办的都标着」、更近的一天空着（2026-12-26 走查）
  const offMark = (d: string) => !named.has(d) && !!skipYear?.includes(d);
  const stamps = member || snap || needKid || calm ? [] : cardOn && !allMarked ? [...cards.map((c) => c.day), ...(titouLead?.days ?? [])].filter((d) => named.has(d.date)) : [...cards.map((c) => c.day), teaserData?.best, teaserData?.lead, teaserData?.passed, teaserData?.near, teaserData?.weekend, teaserData?.office, teaserData?.spring?.before, teaserData?.spring?.after, ...(allMarked ? teaserData?.days ?? [] : []), ...(titouLead?.days ?? [])].filter((d): d is TeaserDay => !!d && !offMark(d.date));
  const restSay0 = atWin ? '，没标的不\u2060宜，或那天不上班' : (start || restTo).startsWith(month) ? `，${dayLabel(start || restTo)}以前的不标` /* 前头那几天是还轮不到，不是不宜（盲审五 w04f-4） */ : bed?.to.startsWith(month) ? `，${dayLabel(bed.to)}以后的不标` : month !== todayStr.slice(0, 7) ? '，这个月没标的不\u2060宜，或白天没有好钟点' /* 「平」、只是没钟点的不说成不宜（盲审五 w39f-1） */ /* 露出来的下个月那几天不算（盲审三 t01f-1） */ : cells.some((c) => c.date > todayStr && c.date.startsWith(month)) ? '，明天到月底没标的不\u2060宜，或白天没有好钟点' /* 今天的另有一句：次吉、只是钟点过了的，不说成不宜 */ : ''; // 领证只标工作日，周日上吉也空着（盲审三 t04f-4）
  const restSay = restSay0 && swapOld?.date.startsWith(month) && !named.has(swapOld.date) ? `${restSay0}；原定的那天不另标` : restSay0; // 换一天时原定的「次吉」空着，不是不宜（盲审三 t04f-4）
  const inM = stamps.filter((d) => d.date.startsWith(month) && d.date >= todayStr), stamped = new Set(inM.map((d) => d.date)).size, stampTiers = new Set(inM.map((d) => d.tier as string));
  // 最好的那天在点的这天前面：给后面一样好的；最好的就是今天，后面差一点的也行
  const later0 = best0 && selected && best0.date < selected ? allGood.filter((d) => !skip?.includes(d.date)) : [], late0 = later0.filter((d) => d.date > selected! && tierOf(d) === tierOf(best0!)).sort((a, b) => Number(!!cardOpts.avoid?.(a.date)) - Number(!!cardOpts.avoid?.(b.date))) /* 逢杨公忌这类的放后面 */;
  const fit = (d: string) => (offWo || (cert && !wkOnly) ? officeDay(d) : isWkend(d)); // 一样好的先给周末（要对方上班的先上班日），和免费卡上那行一样
  const after0 = late0.find((d) => fit(d.date) && !sujiDay(d.cautions)) ?? late0[0] ?? (best0?.date === todayStr ? later0.find((d) => d.date !== todayStr && /吉/.test(tierOf(d))) : undefined);
  // 会员点到凶日，这个月没有好日子的，或者好日子都在点的这天前面、又缺周末（要对方上班的缺上班日）的：往后最近的好日子和免费结论卡同一处取，两种人「换到」的是同一天
  const off0 = !!rank.best[0] && !!best0 && event !== 'all' && !!skip?.includes(rank.best[0].date) && best0.date < (selected ?? ''); // 这个月最好的那天逢放假、家里有事不推，剩下的又在点的这天前面：和免费一样往后找，不叫人往回换
  const mLeadKey = member && !!selJudged && !isGood(selJudged) && !snap && !filtering && !kidFrom && !SANG.has(event) && rowCard(event) && (!best0 || off0 || tierOf(best0) === '平' || (best0.date < selected! && !after0 && !cert && !allGood.some((d) => /吉/.test(tierOf(d)) && (d.date === best0.date || !skip?.includes(d.date)) && fit(d.date)))) ? `lead:${month}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}:${from}:${preg ? `p${pDue ?? ''}` : ''}:${certWd ?? ''}:${offWo ?? ''}${awayDay && `:${awayDay}`}` : null;
  const mFlat = () => ahead.filter((d) => tierOf(d) === '平' && canUse(event, d)).map((d) => ({ date: d.date, tier: tierOf(d) })); // 这个月的「平」会员手上就有
  const mLead = useRemote<Teaser>(mLeadKey, async () => addDodge({ ...await fetchTeaser(month, event, from0, couple, zhu, preg, pDue, 'year', certWd, offWo /* 和免费同一份：签约不指到元旦 */, skipP, bed?.to, awayDay, cutW), days: mFlat() }));
  const mT = mLeadKey && mLead.dataKey === mLeadKey && mLead.data ? { ...mLead.data, days: mFlat() } : undefined, mRows = mT ? cardRows(mT, cardOpts) : [], mFirst = mRows[0]?.day;
  const mPast = !!best0 && !off0 && tierOf(best0) !== '平', mSoon = mT && !mPast && !off0 && /凶/.test(tierOf(selJudged!)) ? swapDay(mT, cardOpts, mFirst, selected!) : mFirst;
  const mNext = !mT ? undefined : mPast ? laterDay(mRows, { date: best0.date, tier: tierOf(best0) }, selected!, cardOpts)?.day : mFirst && mSoon === mFirst ? laterDay(mRows, mFirst, selected!, cardOpts)?.day ?? mFirst : mSoon;
  // 第十轮复测 p07-N4：翻到别的月份，写「2月最好的一天」，不写「本月」
  const spring = event === 'chuxing' && selected && !member && teaserData?.spring?.before && selected < teaserData.spring.before.date ? teaserData.spring.before : event === 'chuxing' && selected && cny && selected < cny ? springDays.find(([w]) => w === '年前')?.[1][0] : undefined; // 第十轮复测 p36-N2：点的是年前，指年前那天
  // 往后最近的好日子还在查：先不说换到哪天，免得先写本月的「平」、一眨眼又换成下个月的上吉
  const outWait = (cardOn && !!yearAsk && !yearGot && !teaserYear.error) || (!!mLeadKey && mLead.loading);
  const soonNext = selected && cards[0] && /凶/.test(previewTier ?? '') ? ((d) => (d === cards[0].day ? undefined : d))(swapDay(teaserData!, cardOpts, cards[0].day, selected)) : undefined;
  // 点的是周末、那天不好：先看同一个周末里的另一天（N19-2）
  const wkOther = isWkend(selected ?? undefined) && event !== 'all' && !SANG.has(event) && !cert && !snap && (event !== 'jiaqu' || !!couple) ? shiftDay(selected!, weekday(selected!) === 6 ? 1 : -1) : '';
  const mateKey = wkOther >= from && isWkend(wkOther) && !cardOpts.avoid?.(wkOther) && /凶/.test(member ? (selJudged ? tierOf(selJudged) : '') : previewTier ?? '') ? `mate:${wkOther}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const mateR = useRemote<OftenAnswer>(mateKey, () => fetchOften(wkOther, 1, [{ e: event as EventId, couple, zhu }]));
  const mate = mateKey && mateR.dataKey === mateKey ? ((t) => (t && /吉/.test(t.tier) && !t.none ? { date: wkOther, word: '同一个周末的好日子：', tier: t.tier } : undefined))(mateR.data?.days[0]?.tiers[0]) : undefined;
  const outDay1: { date: string; word: string; tier?: string; /** 正逢清明时，讲究的改哪天（没有给空） */ qm?: string } | null = event === 'all' || event === 'qiuyi' /* 选中哪天就说哪天，不拿别的日子来劝（r10-2） */ || (event === 'jiaqu' && !couple) || outWait ? null : mate ? mate : spring ? { date: spring.date, word: '年前最好的一天：', tier: 'zonghe' in spring ? tierOf(spring as Judged) : (spring as { tier: string }).tier } : member
    ? mNext ? { date: mNext.date, word: mNext.tier === '平' ? '最近能办的一天：' : mPast ? '后面的好日子：' : '最近的好日子：', tier: mNext.tier, qm: mNext.qm } : after0 ? { date: after0.date, word: '后面的好日子：', tier: tierOf(after0) } : best0 ? { date: best0.date, word: rank.byDate ? (zang ? '最近可用的一天：' : '最近能办的一天：') : calBest ? `${mWord}最好的一天：` : `${mWord}可以考虑的一天：`, tier: tierOf(best0), ...(qingDay(best0) ? { qm: qingAlt(best0.date)?.date ?? '' } : {}) }
      : cert && certNear ? { date: certNear, word: '最近的好日子：' }
      : nextGood ? { date: nextGood, word: `${nextWord.replace(/是$/, '')}：`, ...(ngDay ? { tier: tierOf(ngDay) } : {}), ...(qingDay(ngDay) ? { qm: ngOther?.date ?? '' } : {}) } : sujiAlt ? { date: sujiAlt, word: '最近的好日子：' } : rank.best[0] ? { date: rank.best[0].date, word: `${mWord}可以考虑的一天：`, tier: tierOf(rank.best[0]) } : null
    // 等不了的事点到凶日，换到它后面最近能办的那天（N02-4）
    : soonNext ? { date: soonNext.date, word: '最近能办的一天：', tier: soonNext.tier }
    : cards[0] ? ((c) => ({ date: c.day.date, word: `${c.day.tier === '平' ? `${mWord}可以考虑的一天` : c.tags.find((x) => x === `${mWord}最好的一天`) ?? c.tags[0]}：`, tier: c.day.tier, qm: c.day.qm }))(((cs) => laterDay(cs, cs[0].day, selected!, cardOpts) ?? cs[0])(offGhost(cards))) /* 点的是后面的日子：一样好的先给它后面的、这个月最好的（和会员同一天），也不叫人换到今天 */
    : teaserData?.best ? { date: teaserData.best.date, word: `${mWord}${zang ? '可用' : teaserData.best.tier === '平' ? '可以考虑' : '最好'}的一天：`, tier: teaserData.best.tier, qm: teaserData.best.qm }
      : teaserData?.year?.near ? ((n) => ({ date: n.date, word: n.tier === '平' ? '最近可以考虑的：' : zang ? '最近可用的一天：' : '最近的好日子：', tier: n.tier, qm: n.qm }))(teaserData.year.near)
      : teaserData?.year ? ((n) => (n ? { date: n.slice(0, 7), word: teaserData.year!.firstTop ? '最近的好日子在：' : '最近可以考虑的在：' } : null))(teaserData.year.firstTop || teaserData.year.first) /* 免费只指到月份，同预告 */ : null;
  // 上面挑的都是整月里最好、最早的那天，可能比旁边的好日子远得多：点的这天前后有更近、不比它差的，换成那天（盲审四 v25f-1）。丧事、他自己说了哪几天的不管
  const nearTo = outDay1?.tier && outDay1.date.length > 7 && outDay1 !== mate && selected && selected >= todayStr && !snap && !SANG.has(event) && !cutOn && !filtering && !exam && /凶|平/.test((member ? selJudged && tierOf(selJudged) : previewTier) ?? '') ? outDay1 as { date: string; word: string; tier: string } : null;
  const nearWk = !!nearTo && (isWkend(selected!) || event === 'yanke' || KID_BANQUET.has(event)) && isWkend(nearTo.date); // 点的是周末（请客摆酒的不论）、给的是周末：只拿更近的周末来换，不叫请客的改到周四（一样好的先给周末，round32-5）
  const nearKey = nearTo ? `closer:${selected}:${nearTo.date}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}:${placeName ?? ''}:${from}:${cert}` : null;
  const nearR = useRemote(nearKey, () => import('../services/ahead').then((m) => m.closer(selected!, nearTo!, { e: event as EventId, couple, zhu }, /最近|更好/.test(nearTo!.word), [from, kidFrom ?? '', start ?? ''].sort()[2], todayStr, jia, placeName, (d) => !!hol(d) && !hol(d)!.work, (d) => d !== awayDay && d > (soonNext && soonNext.date === nearTo!.date ? selected! : todayStr) /* 不叫人换到今天；等不了的事只往后换（N02-4） */ && (!nearWk || isWkend(d)) && !(hiTo && d > hiTo) && !bed?.hit[d] && !(bed && (d < bed.from || d > bed.to)) && (!cardOpts.avoid?.(d) || cardOpts.avoid(nearTo!.date)) && (!(offWo || cert) || officeDay(d) || !officeDay(nearTo!.date)))));
  const nearD = nearKey && nearR.dataKey === nearKey ? nearR.data : null;
  const outDay2: typeof outDay1 = nearKey && !nearD && nearR.loading ? null : nearD ? { date: nearD.date, word: nearD.tier === '平' ? '最近能办的一天：' : '最近的好日子：', tier: nearD.tier } : outDay1;
  const outDay0 = nearWk && outDay2 ? { ...outDay2, word: outDay2.word.replace('最近的好日子', '最近的周末好日子') } : outDay2;
  const pickedTier = member ? selJudged && tierOf(selJudged) : previewTier;
  // 迁坟先起骨、后下葬，多在同一天：两件各看各的，一件吉一件凶要说出来（盲审四 v11m-6）。填的坟向说的是其中一座，另一件不带
  const boneOf = event === 'gaizang' ? 'shigu' : event === 'shigu' ? 'gaizang' : null;
  const boneKey = boneOf && pickedTier && !/凶/.test(pickedTier) /* 这天本来就要另挑 */ && selected && selected >= todayStr && !snap ? `bone:${selected}:${boneOf}:${zhuKey(zhu)}` : null;
  const boneR = useRemote<OftenAnswer>(boneKey, () => fetchOften(selected!, 1, [{ e: boneOf as EventId, zhu: zhu && { ...zhu, fen: undefined } }]));
  // 推荐卡头一行也写：只看卡就定了的，不会等到月历底下才知道这天不宜起骨（盲审七 y34f-4）
  const boneDay = event === 'gaizang' && !snap ? cards[0]?.day ?? teaserData?.best : undefined, boneUp = boneDay && !/凶/.test(boneDay.tier) ? `bone:${boneDay.date}:shigu:${zhuKey(zhu)}` : null;
  const boneUpR = useRemote<OftenAnswer>(boneUp, () => fetchOften(boneDay!.date, 1, [{ e: 'shigu', zhu: zhu && { ...zhu, fen: undefined } }]));
  const boneBad = boneUp && boneUpR.dataKey === boneUp && /凶/.test(boneUpR.data?.days[0]?.tiers[0]?.tier ?? '') ? boneDay!.date : undefined;
  const boneTier = boneKey && boneR.dataKey === boneKey ? boneR.data?.days[0]?.tiers[0]?.tier : undefined;
  const boneSay = boneTier && `${boneOf === 'shigu' ? '迁坟要先起骨：' : '起了骨当天就改葬的：'}这天${boneOf === 'shigu' ? '拾骨' : '改葬'}是「${boneTier}」，${/凶/.test(boneTier) ? '另挑一天' : '也行，起骨在前、下葬在后，钟点错开'}。`;
  const pickedBad = !!pickedTier && !/吉/.test(pickedTier);
  useEffect(() => { if (planHere && !planHere.t && pickedTier) holdTier(planHere, pickedTier); }, [planHere?.date, planHere?.t, pickedTier]); // eslint-disable-line react-hooks/exhaustive-deps
  /** 先放着的那天，填了资料以后降了等（盲审七 y01f-3：顶上一个字没提，还在催他定）。 */
  const planDrop = !!planHere?.t && !!pickedTier && TIERS5.indexOf(pickedTier) > TIERS5.indexOf(planHere.t) && !folkPick({ event: event as EventId, name: planHere.name, date: planHere.date }) ? `放着的时候是${planHere.t}，照现在填的资料，这天算${pickedTier}` : '';
  const pickedLeaf = useRemote((pickedBad || /^(jisi|saomu|jizao|qifu|shezhai|libei|gaizang|kaiye|yanke)$/.test(event) /* 有照习俗定的日子的那几件 */) && !member && selected ? `day:${selected}` : null, () => fetchLeaf(selected!)).data;
  const folkJl = !!pickedTier && jielingOf(event, selJudged, pickedLeaf?.date === selected ? pickedLeaf : null) || (!!pickedTier && /凶/.test(pickedTier) && qingNear(event, selected));
  const pickedJl = pickedBad && folkJl;
  // 正月初四到初八开业：老店照习俗开，新店头一次开张另看，两句分开说（D-0042 L06-4）
  const kaishiSel = event === 'kaiye' && !!pickedJl;
  // 照习俗定的日子（年后开工、清明、小年、初一十五），头一句就带上几点：和定好以后那张卡、专页、分享同一个答案（server openAt）
  const folkAt = useRemote(folkJl && selected && selected >= todayStr && !NO_HOUR.has(event as EventId) ? `folkAt:${selected}:${event}:${zhuKey(zhu)}` : null, () => fetchHour(selected!, { e: event as EventId, couple, zhu }));
  const folkHour = folkJl && folkAt.data ? `，${folkAt.data.replace(/^钟点/, '')}` : undefined;
  // 点的是「平」、照常能办的，那天只是更好，不说它「最好」来压这天
  const outDay = event === 'rulian' && outDay0 && outDay0.date > shiftDay(todayStr, 3) ? null /* 遗体等不到那天（盲审四 v09m-5） */ : outDay0 && !member && previewTier === '平' && /吉/.test(outDay0.tier ?? '') ? { ...outDay0, word: '更好的一天：' } : outDay0 && kaishiSel ? { ...outDay0, word: `新店头一次开张，${outDay0.word}` } : outDay0;
  const outSay = outDay && outDay.date.length > 7 ? `${outDay.word.replace(/：$/, '')}是${nextYr(outDay.date)}${md(outDay.date)}${outDay.tier ? `，${outDay.tier}` : ''}${outDay.qm !== undefined ? `；${qingSay(outDay.qm, outDay.date.slice(0, 4))}` : ''}` : '';
  const badSel = member ? !!selJudged && !isGood(selJudged) && !(fixedOf(event, selJudged) || ting) : (/凶/.test(previewTier ?? '') && !goSay() /* D-0039：改不了的事不在第一屏推别的日子 */) || (!given && !!previewTier && !!outDay?.tier && outDay.tier !== previewTier && previewTier === '平') /* 免费点到「平」的，也指一下更好的那天 */;
  const wayOut = selEarly || !selected || !badSel ? null : ((d) => d && d.date !== selected && (
    <p className="leaf-wayout">{d.word}<button type="button" className="dj-inline" onClick={() => (d.date.length > 7 ? showDay(d.date) : goMonth(d.date))}>{endR(d.date.length > 7 ? `${nextYr(d.date)}${md(d.date)}` : ym(d.date))}<span className="go" aria-hidden="true"> ›</span></button>{d.qm !== undefined && <span className="wayout-note">{tidy(`${qingSay(d.qm, d.date.slice(0, 4))}。`)}</span>}</p>
  ))(outDay);
  // 第十轮复测 p14-1：「次吉，可以办」后面马上接「但胎神在床」，不用滚过冲煞、彭祖
  const pregLine = pregSay || (!member && selected ? [teaserData?.lead, teaserData?.best].find((d) => d && d.date === selected)?.ts ?? '' : '');
  // 第十一轮（D-0039）：「就定这天」放在这天的结论下面，不在页底。考试、出行这类日子多是别人定的、节令定死的，不宜的日子也能记下
  const fixSay = resting ? '问过医院了，就定这天' : '就定这天';
  const pickTier = (member && selJudged ? tierOf(selJudged) : previewTier) ?? '凶';
  // 月历下面那一句：点的这天，这件事怎么样
  // 考试还没说是哪天的，不拿今天当考试日去定、去放日历（N29-13）
  const unset = exam && !snap && !fixedOne && !(selected && tapped.current === selected);
  const pickRow = !unset && !(needKid && !snap && !openDays.some((x) => x.date === selected)) /* 还不知道宝宝哪天生的，先不叫人定（盲审七 y34f-12） */ && selected && selected >= todayStr && !selEarly && !li && event !== 'all' && !(event === 'jiaqu' && !couple) && !calm && !idle ? <PickThis typed={typedName} dian={whose} event={event} date={selected} label={evL} driveUp={driveUp} from={swapOld?.date} onDrop={onDrop} fixSay={fixSay} soft={/凶/.test(pickedTier || '') && !pickedJl} /> : null; // D-0042 ①：哪天都能定，凶日先说一句「日子改不了的」
  const badAnyway = !!pickRow && /凶/.test(pickedTier || '') && !pickedJl && !cert && !exam && event !== 'qiuyi' && !(selJudged && fixedDay(selJudged.cautions));
  const hourKey = badAnyway && !cert && !NO_HOUR.has(event as EventId) && !(event === 'jiaqu' && !couple) ? `hour:${selected}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const hourR = useRemote<string>(hourKey, () => fetchHour(selected!, { e: event as EventId, couple, zhu }));
  const hourOfDay = hourKey && hourR.dataKey === hourKey ? hourR.data ?? '' : '';
  // 接亲只有下午能用：北方上午接亲办不到，说怎么办，有别的好日子上午能用的就给那天（N04-7）
  const firstH = (t?: string) => Number(/(\d+)(?::\d\d)?–/.exec(t ?? '')?.[1] ?? NaN);
  const noAm = event === 'jiaqu' && !cert && !snap && !selEarly && /吉|平/.test(pickedTier ?? '') ? amLocal(event, evL, (member ? selJudged && onlyHours(selJudged, 'jiaqu') : freeDayRow?.only) || '') : '';
  const amBest = !noAm ? undefined : (member ? good.map((d) => ({ date: d.date, tier: tierOf(d) as string, late: onlyHours(d, 'jiaqu') })) : cards.map((c) => c.day)).find((d) => d.date !== selected && /吉/.test(d.tier) && !(firstH(d.late) >= 11));
  const amKey = amBest ? `hour:${amBest.date}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const amHour = useRemote<string>(amKey, () => fetchHour(amBest!.date, { e: event as EventId, couple, zhu }));
  const amOffKey = noAm && selected ? `am:${selected}:${coupleKey(couple)}:${zhuKey(zhu)}` : null, amR = useRemote<string>(amOffKey, () => fetchAm(selected!, { e: event as EventId, couple, zhu })), amBad = amOffKey && amR.dataKey === amOffKey ? amR.data ?? '' : ''; // 上午哪几段不合适，和定好以后那张卡同一句（盲审七 y03m-8）
  const amDay = amBest && amHour.dataKey === amKey && firstH(amHour.data ?? '') < 11 ? { date: amBest.date, tier: amBest.tier } : undefined;
  // 分享图上的备选一天（N04-8）
  // 免费页上写明的几点能用、清明、老店开门，发出去的图和文字也带上（r33-30-1、-2）；会员的在依据里
  const freeQing = member || !selected ? undefined : [teaserData?.best, teaserData?.lead, teaserData?.weekend, teaserData?.near, teaserData?.year?.near, teaserData?.year?.lead, ...cards.map((c) => c.day)].map((d) => d as { date: string; qm?: string } | undefined).find((d) => d?.date === selected && d.qm !== undefined)?.qm;
  const qingNote = freeQing === undefined || cert ? '' : qingSay(freeQing, selected!.slice(0, 4));
  /** 喜事点在农历七月的：候选里写了「逢鬼月」，当天那张卡、发出去的图和文字也写，同一句（盲审七 y17f-7）；定了的不再说。 */
  const ghostSay = /^(jiaqu|dinghun|anchuang|manyue|bairi|yanke|kaiye|banjia|jiebai|yangzi)$/.test(event) /* server/almanac.ts XISHI */ && selected && selected >= todayStr && !settled && /吉|平/.test(pickedTier ?? '') ? ((l) => (l.m === 7 ? `逢${l.d === 15 ? '中元节' : '鬼月'}，老辈人多避开，不讲究的照用` : ''))(lunarMd(selected)) : '';
  const shareNote0 = kaishiSel ? [`老店年后开门，${folkGo(event, pickedJl || '')}${folkHour ?? ''}`, '新店头一次开张的，另挑日子'] : member || !selected || /凶/.test(pickedTier ?? '') || cert /* 领证不接亲，钟点照民政局上班的来（盲审三 t04f-2） */ ? [] : [freeDayRow?.none && event !== 'chuxing' /* 出门照方便的钟点走 */ ? '这天白天没有能用的时辰' : '', freeDayRow?.only ? dayOnly(onlyBest(onlyNow(event, freeDayRow, freeDayRow.only), freeDayRow.best, selected!)) : '', qingNote].filter(Boolean);
  const shareNote = ghostSay && (!member || cert) /* 会员的婚嫁，「要留意」里有 */ ? [...shareNote0, ghostSay] : shareNote0;
  const shareAlt = event === 'jiaqu' && !cert && selected && !calm /* 定了就不带「备选」（N04h-3）；没定、先问家人的照旧 */ ? ((d) => (d ? `备选：${nextYr(d.date)}${md(d.date)}，${d.tier}` : ''))((member ? good.map((x) => ({ date: x.date, tier: tierOf(x) as string })) : cards.map((c) => c.day)).find((d) => d.date !== selected && /吉/.test(d.tier))) : '';
  const amSay = noAm ? `${((x) => (x ? `接亲${dayOnly(x.replace(/^接亲/, ''))}；` /* 盘上夜里另有好的，和名单里一样写「白天只有」（盲审三 t18m） */ : ''))((member ? selJudged && onlyHours(selJudged, 'jiaqu') : freeDayRow?.only) || '') /* 上面写着只有几点能用，这里不能只说上午随便定（盲审二 s23m-M2、s16m-5） */}${amBad ? amAvoid(noAm, amBad) : `${noAm}，避开冲新人的时辰`}${amDay ? '；要合时辰，换一天' : amBad === '全' ? '' : '就行'}` : '';
  const leafNext0 = pregLine && !selEarly ? <>
    <p className="pick-preg">{!badSel && '但'}{pregLine}（家有孕妇）{pregAlt ? <>，可以改<button type="button" className="dj-inline" onClick={() => showDay(pregAlt)}>{endR(md(pregAlt))}<span className="go" aria-hidden="true"> ›</span></button></> : '。'}</p>
    {wayOut}
  </> : wayOut;
  // 第十一轮 r19-5：坟的朝向、生日填好了就收起，把算好的结论带到眼前（原来资料卡一直摊开，以为没算出来）
  const shutZang = () => { const d = document.querySelector<HTMLDetailsElement>('.alm-zang-fen'); if (d) d.open = false; setTimeout(() => document.querySelector('.alm-teaser, .alm-cal')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }), 60); };
  const toBorn = () => { const d = document.querySelector<HTMLDetailsElement>('.alm-pick details.alm-jia'); if (d) (d.open = true), toBlank(() => document.querySelector('.alm-pick details.alm-jia')); };
  // 第十一轮 p13-N9、r14-3：领证看登记处上不上班；不宜的日子照样能去登记，免费也说
  /** 假日标的是香港、台湾、新加坡这些地方：那里没有民政局，周六日有的照办（盲审二 s16m-2） */
  const regAway = !!holRegion && holRegion !== 'cn';
  // 境外周末也可能办登记：工作日里要等很久的，把最近的周末好日子也说一声，办不办照实叫人先问（盲审三 t16m-1）
  const regWkKey = cert && atWin && regAway && couple && !snap ? `regwk:${todayStr}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const regWk0 = useRemote(regWkKey, () => fetchTeaser(todayStr.slice(0, 7), 'jiaqu', todayStr, couple, zhu, false, undefined, 'year').then((t) => t.year?.weekend ?? null));
  const regWk = regWk0.dataKey === regWkKey && regWk0.data && /吉/.test(regWk0.data.tier) ? regWk0.data : null;
  const certSay = cert && selected && !selEarly ? selected < ageFrom ? `你们从${dateLabel(ageFrom).replace(/（.*/, '')}起才够登记的年龄（男满 22、女满 20 周岁），这天去了办不了。` : (!officeDay(selected) ? regAway ? `${hol(selected) && !hol(selected)!.work ? '放假' : `周${WEEK[weekday(selected)]}`}，当地登记处办不办，先问清楚。` : `${hol(selected) && !hol(selected)!.work ? '放假' : `周${WEEK[weekday(selected)]}`}，民政局一般不上班，领证要挑上班的日子。` : /凶/.test(pickTier) && (selJudged || previewTier) ? '领证是登记手续，图好记、定好了的，照常去办。' : '') : '';
  /** 这天去了多半办不了登记：发出去的图和文字头一句就说，不盖「好日子」（盲审六 x48m-2） */
  const certOff = certSay && !/照常去办/.test(certSay) ? certSay.replace(/。$/, '') : '';
  // 第十一轮 r12-1：只有生肖的等级是粗看，定日子前先要一次出生年
  const rough = event === 'jiaqu' && !cert && !!couple && !coupleBorn && !given && !selEarly && pickRow;
  // 除夕到初三：月历上是好日子，却没拿它当「最近的」，点开说一句为什么（N32-9）
  const inYear = event !== 'all' && !!selected && selected >= todayStr && !SANG.has(event) && !!pickedTier && !/凶/.test(pickedTier) && yearEnd(event, selected) && ((d) => !!d && d > selected)(member ? rank.best[0]?.date : cards[0]?.day.date) ? `${((l) => (l.m === 1 ? `正月初${'一二三'[l.d - 1]}` : '除夕'))(lunarMd(selected))}在过年，多数人不挑这几天办${cards.some((c) => c.day.date === selected) ? '' : '，所以上面没拿它当最近的日子'}。家里不讲究的，照办就好。` : '';
  // 签约、过户、报到：上班时间没有好钟点的，挑的时候就说（r31h-3）
  const offKey = offWo && !exam && selected && selected >= todayStr && !snap && /平|吉/.test(pickedTier ?? '') ? `offhr:${selected}:${event}:${zhuKey(zhu)}` : null;
  const offR = useRemote(offKey, () => fetchHour(selected!, { e: event as EventId, couple, zhu })), offSay = offKey && offR.dataKey === offKey && offR.data?.startsWith('上班时间没有') ? offR.data : '';
  const leafNext = <>{DIG.has(event) && selected && selected >= todayStr && <p className="leaf-wayout">{tidy('动土还要看在房子哪一边：')}<a className="dj-inline" href="#/tuisuan/xiufang">{withGo('看哪一方能动')}</a></p> /* 日子说能办、方位说别动，要让人知道还有这一样（盲审七 y05f-3） */}{offSay && <p className="leaf-wayout">{tidy(`${offSay}。`)}</p>}{noPick && event === 'all' && <p className="leaf-wayout">{tidy('生孩子、备孕不看这个：听医生安排，这天的吉凶不用管。')}</p>}{certSay && <p className="leaf-wayout">{tidy(certSay)}</p>}{inYear && <p className="leaf-wayout">{tidy(inYear)}</p>}{ghostSay && <p className="leaf-wayout">{tidy(`${ghostSay}。`)}</p>}{leafNext0}{rough && <p className="leaf-wayout is-tight">{tidy('只按生肖粗看，等级和钟点都可能变。先填两人的出生年再定：')}<button type="button" className="dj-inline" onClick={toBorn}>去填<span className="go" aria-hidden="true"> ›</span></button></p>}{badAnyway && !resting && !(selected === todayStr && goneToday(event, {}, hourNow)) /* 今天已经晚了，不再说「就定这天」（N03-2） */ && <p className="leaf-wayout">{tidy(`日子改不了的，就定这天${hourOfDay && !goHour ? `，${zang ? hourOfDay.replace('钟点', '时辰') : hourOfDay}` : ''}。`)}</p>}{!askDay && pickRow /* 考试、面试的在最上面那张卡里 */}</>;
  /** 分享卡「回到分享的那天」：换回分享的事项和日子，算好后滚到那天的详情；新人、长辈没改的，地址也换回原链接。 */
  const backToSnap = () => {
    if (!snap) return;
    linkHash.current = snapLink;
    if (event !== snap.event) pick(snap.event);
    goDate(snap.date);
    landing.current = false;
    jumpTo.current = snap.date;
  };
  const [calSlot, setCalSlot] = useState<HTMLElement | null>(null); // 第十轮 F2-1：「加到日历」在月历旁的位置，内容由 DayDetail 给
  const [inView, setInView] = useState(true);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver((es) => {
      for (const e of es) seen.set(e.target, e.isIntersecting);
      setInView([...seen.values()].some(Boolean));
    });
    for (const el of [calRef.current, listRef.current, sideRef.current]) if (el) io.observe(el);
    return () => io.disconnect();
  }, [eventReady, good.length]);
  const showBar = marking && (eventReady || waitingMember) && !inView;
  // 第六轮 L-01、L-06：往下读时浮条让开、不盖正文，往上滑再出来（同手机浏览器的工具条）
  const [away, setAway] = useState(false);
  useEffect(() => {
    // 首次提交时读取 scrollY 会强制计算整页布局。返回页面使用保存的位置，
    // 新页面从顶部开始，之后仅在滚动事件里读取实际位置。
    let last = typeof history.state?.y === 'number' ? history.state.y : 0;
    const on = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setAway(y > last && y > 40);
      last = y;
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  // 最吉卡另加的「要留意」：冲家里另一位（第五轮 F-33）、出行的煞方（F-34）
  const nvZhi = !kidGz && !zang && !adultZhu?.one ? adultZhu?.nv?.[1] : undefined; // 一个人（女）nv 就是本人，不算另一位（D-0036 第 3 条：按 one 认，夫妻同年的仍是两位）
  // 1.26.0（D-0022 第 17 点）：候选上标出和新人、家里人相刑、相破、相害（只提醒；冲另说，婚嫁订婚的新人刑已不列候选、婚嫁害新人已降一等）
  // 第六轮 F-04（我家组同修）：一个人（女）时 gz、nv 是同一个人，去重
  const xphPeople: [string, string][] = zang ? [] : COUPLE_EVENTS.has(event) && couple ? ([['新娘', couple.bride], ['新郎', couple.groom]].filter(([, z]) => !!z) as [string, string][]) : [...new Map([zhu?.gz, zhu?.nv].filter((g): g is string => !!g).map((g): [string, [string, string]] => [`${owners[g[1]] ?? '家里人'}${g[1]}`, [owners[g[1]] ?? '家里人', g[1]]])).values()];
  // 第六轮 F-28：为孩子办的事（满月酒、剃胎头），冲到办酒的大人也在列表上标（只提醒，不降等，D-0023 第 5、15 点）
  const kidAdults: [string, string][] = kidGz && KID_EVENTS.has(event) ? [...new Set([famZhu?.gz?.[1], famZhu?.nv?.[1]].filter((z): z is string => !!z))].map((z) => [((n) => (n === '妻子' ? '孩子妈妈' : n === '丈夫' ? '孩子爸爸' : n))(xzOwners(famZhu, jia.single)[z] ?? '家里大人') /* 第八轮 X6-2（x13）：满月酒不叫「妻子」 */, z]) : [];
  // fix16 B1-01：冲到的不主事的大人（另一位、为孩子办时办酒的大人），带上是不是正冲（天克地冲，和今日、结论同一判法 tkdc）
  const minorHit = (dayGz: string) => [
    ...(nvZhi && isChong(dayGz[1], nvZhi) ? [{ name: owners[nvZhi] ?? '家里另一位', gz: adultZhu!.nv!, nv: true }] : []),
    ...kidAdults.filter(([, z]) => isChong(dayGz[1], z)).map(([w, z]) => ({ name: w, gz: [famZhu?.gz, famZhu?.nv].find((g) => g?.[1] === z) ?? '', nv: false })),
  ].map((h) => ({ ...h, zheng: !!h.gz && tkdc(dayGz, h.gz), gz: h.gz || undefined }));
  const xph = (d: Judged) => xingPoHai(d.ganzhi[1], xphPeople, event === 'jiaqu' ? ['刑', '害'] : event === 'dinghun' ? ['刑'] : [], d.zonghe?.xz?.good ?? []);
  // 第六轮 A-19、A-25：按「我家」升降一等的实际原因（禄日、贵人、三合、四煞、相冲……），日历读屏、列表同一句，不一律写「相合」
  const moveWhy = (d: Judged) => {
    const mv = jiaMove(d);
    const xz = d.zonghe?.xz;
    const x = !mv || !xz ? undefined : mv > 0 ? xz.good[0] : xz.veto[0] ?? xz.minor[0] ?? stackedNotes(d.zonghe)[0];
    if (!x) return mv ? `按${jiaWord}的情况${mv > 0 ? '升' : '降'}了一等` : '';
    const short = (r: string) => plainXz(r, jia.single, zang, owners).replace(/^这天/, '').replace(/（四煞日；[^）]*）/, '〔四煞〕').replace(/（[^）]*）/g, '').replace('〔四煞〕', '（四煞）').replace(/，古书说.*$/, '').replace(/，(古书说吉|最好|好|很合)$/, ''); // 后面要接「，升了一等」：同 upWhat，去掉「，好」免得读成「三合，好，升了一等」
    // fix16 B3-10（n1）：几条合起来只降一等的（羊刃、空亡），列表也都写出来，和详情「下面几条合起来只降一等」对上
    if (mv < 0 && !xz!.veto.length && xz!.minor.length > 1) return `${[...new Set(xz!.minor.map(short))].join('、')}，合起来降了一等`;
    const reason = short(x);
    const change = mv > 0 ? '升' : '降';
    return reason.endsWith(`${change}一等`) || reason.endsWith(`${change}了一等`) ? reason : `${reason}，${change}了一等`;
  };
  // 第六轮 B-14：开业、签约冲到店铺合伙人，列表、最吉卡、分享都提醒（只提醒，不降等）
  // fix16 B1-08（u5）：签约没选店铺（不知道是不是店里的约），不按合伙人提醒；开业照旧
  const GUIJI = (d: Judged) => d.cautions.some((c) => c.startsWith('归忌日'));
  // 第十轮复测 p18-N1、p18-8：要约人、办手续的事推荐到假日，次序不动（D-0024 第 24 条照排），接一句最近的上班日
  const hourPool = [...good, ...nearDays]; // 第十轮复测 p24-N2：好时辰都和新人不合的那天，直接说时辰介意的看哪天（次序不动）
  // 推荐框「要留意」里同一句也指到那天，和下面列表、详情一样
  const altIn = (t: string, d: string) => (event === 'jiaqu' ? t.replace(/也和新人[^）；]*），介意的另挑一天/, (s) => hourAltSay(s, hourAltDay({ date: d } as Judged, hourPool), md)) : t);
  const workLine = (d: Judged) => workSay(workAlt([...good, ...nearDays], d, event === 'all' ? null : event, hol), event);
  // 第十轮复测 p09-N1：排第一、行里又没有「好在」的，先说为什么排第一（和推荐框同一个理由）
  /** 名单一行里的行话头一次出现带白话；杨公忌、归忌、往亡这一行底下另有一句说清的，不说两遍。 */
  const glossRow = (t: string, f: Judged, said: Set<string>) => { const own = `${dayTags(f)}${f.zonghe?.why.some((w) => w.startsWith('杨公忌日，降一等')) ? '杨公忌' : ''}`; ['杨公忌', '归忌', '往亡', '气往亡'].filter((x) => own.includes(x)).forEach((x) => said.add(x)); const say = glossTerms(t, said); return zang ? say.replace('宜收账、栽种的吉神', '老书里的吉神') /* 丧事里不说收账（盲审六 x51m-12） */ : say; };
  const topWin = (d: Judged) => ((m) => (m && rank.best[0]?.date === d.date && !/^好在/.test(rowWhy(d, { single: jia.single, owners, grave: zang })) ? `排第一是因为${m[1]}${m[2] ?? ''}；` : ''))(/^另有 .+?），\d+月\d+日(.+?)，排在前面(；.+?)?(?:，所以排在后面)?$/ /* r31-1：同级里说不宜的书更少却排在后面的，也说 */.exec(rank.lead ?? ''));
  const rankHeed = (d: Judged) => [
    NEEDS_WORK.has(event as EventId) && hol(d.date) && !hol(d.date)!.work ? [`这天放假（${hol(d.date)!.name}）`, workLine(d)].filter(Boolean).join('，') : '',
    KID_BANQUET.has(event) && tierOf(d) === '平' && weekday(d.date) % 6 === 0 ? '亲友只有周末能来的，照办不妨' /* 第十轮复测 p40-6：和列表同一句 */ : '',
    qingDay(d) && !cert && qingAlt(d.date) ? `介意清明的，用${md(qingAlt(d.date).date)}` /* 「清明民间少办喜事」提醒里已有，这里只接哪天（p34-5） */ : '',
    partnerOf(d.ganzhi).length ? partnerSay(partnerOf(d.ganzhi), animalOf(chongZhi(d.ganzhi)), '这天').replace(/。$/, '') /* fix16 B1-01：和结论那句同一句（正冲照写） */ : '',
    // 第六轮 F-50：一次相冲只说一句
    // fix16 B1-01：和结论、详情同一句（chongSay）：正冲照写「正冲X（某年生）」，不主事只作提醒；不再叠「要去的可以另挑」（满月酒妈妈必到场，B1-02a）
    // 合并 B1-02：按事的办法（夫妻另一位、办酒的爸妈：spouseWay）接在 chongSay 一句后面
    // 合并冲突修：为孩子办的事，爸妈正冲只写事实，不说「不主事」（后面接「要到场，介意的可以另挑」）
    ...minorHit(d.ganzhi).map((h) => `${KID_EVENTS.has(event) ? chongSay([h], animalOf(chongZhi(d.ganzhi)), '这天', [], false, '', [h.name]) : chongSay([h], animalOf(chongZhi(d.ganzhi)), '这天', [h.name])}，不降等${((w) => (w ? `；${w}` : ''))(nvZhi && h.nv ? spouseWay(owners[nvZhi] ?? '他', event) : spouseWay(h.name, event)) /* 第九轮 S7：搬家、装修后半句为空 */}`),
    // fix16 B1-07（x15）：正冲不主事的长辈、孩子，详情结论说了「正冲阿爸…最要避开」，最吉卡也说（只说正冲；主事的人、夫妻另一位、办酒的爸妈上面已说）
    (() => { if (FOR_WHO.has(event) || zang || foreignCouple) return ''; const said = [...(zhuFor(jia)?.who ?? []), ...kidAdults.map(([w]) => w), ...(nvZhi ? [owners[nvZhi] ?? ''] : []), owners.事主 ?? '', owners.女主人 ?? '']; const zn = chongFamily(jia, `?${chongZhi(d.ganzhi)}`, todayStr, d.ganzhi).filter((h) => h.zheng && !said.includes(h.name) && h.name !== '你'); return zn.length ? chongSayEv(zn, animalOf(chongZhi(d.ganzhi)), '这天', zn.map((h) => h.name), event, zhuFor(jia)?.who) : ''; })(),
    event === 'chuxing' && shaOf(d.ganzhi) ? `这天煞${shaOf(d.ganzhi)}，往${shaOf(d.ganzhi)}边出行古书说不宜` : '',
    // fix15 T14（u3）：本月最好逢归忌（F-09 已定照排，D-0023 第 3 点），回老家的人第一眼要看到不逢归忌、能回程的那天
    event === 'chuxing' && GUIJI(d) && good.find((x) => x.date !== d.date && !GUIJI(x)) ? `要回老家、回程的，挑不逢归忌的：${(() => { const x = good.find((y) => y.date !== d.date && !GUIJI(y))!; return md(x.date).replace(/）$/, `，${tierOf(x)}）`); /* 第八轮 X8-1（z1）：两个括号合一 */ })()}` : '',
    // 第八轮第二轮 pick#7（R6-1、F08 B）：安床冲夫妻任一方（server zonghe.back）同级排后；同级只剩这天当首选时，卡上也说冲谁（和详情「当天留意即可」同一句）
    event === 'anchuang' && d.zonghe?.back?.includes('冲夫妻里另一位的生肖') && !minorHit(d.ganzhi).length ? ((hs) => (hs.length ? `${chongSay(hs, animalOf(chongZhi(d.ganzhi)), '这天', hs.map((h) => h.name))}；床是两个人睡的，介意的可以另挑` : ''))(chongFamily(jia, `?${chongZhi(d.ganzhi)}`, todayStr, d.ganzhi).filter((h) => ((zhuFor(jia)?.who ?? []) as string[]).includes(h.name))) : '',
    // 第六轮 A-12：列表标了相刑、相害的，最吉卡「要留意」也写
    // fix16 B1-05：刑破害一天只说一处——选中的那天在下面详情说，最吉卡不再说
    xph(d).length && d.date !== selected ? xphLine(xph(d)) : '',
    // 第七轮 C12（x5）：家有孕妇，安床、安灶、搬家的最吉卡和日课单同一句胎神提醒
    expecting(jia, d.date) ? taishenHeed(d.lunarLabel, d.ganzhi, event) : '', // 第八轮 R4-2：过了预产期不说
    // 第七轮 C1：海外按当地钟点的等级和北京不同的那天
    tzDiffSay(tierOf(d), d.tzDiff),
  ].filter(Boolean);
  // 第八轮 X3-3（u3）：「优先考虑」那天前面还有更近的日子没推的，点名是哪天、为什么（俗忌、冲过世的人）
  const urgentNear = {
    tag: urgentRank.tag,
    text: (d: Judged) => {
      const skip = good.filter((x) => x.date < d.date && x.date >= from).slice(0, 2);
      // 第九轮 X11（v10-B5，D-0035 F16）：入殓、出殡几天内逢俗忌（辰日等）照用的，卡上说一句
      const soonSuji = d.soon && sujiDay(d.cautions) && (Date.parse(d.date) - Date.parse(todayStr)) / 864e5 < d.soon ? `；这天逢${(sujiNames(d.cautions)[0] ?? '俗忌').replace(/（.*?）/g, '')}，但入殓、出殡不能等，${d.soon} 天内的照用` : '';
      if (!skip.length) return `${urgentRank.text(d)}${soonSuji}`;
      const why = (x: Judged) => (chongWang(x) ? '冲过世的人的生肖' : sujiNames(x.cautions)[0] ?? '民间俗忌');
      return `${farOff(d.date) ? '这段日子里最早能用的一天' : '离今天近、能用的一天'}（「${tierOf(d)}」）：${skip.map((x) => `${dayLabel(x.date)}更近${compareWith()(x, d) < 0 ? '也更好' : ''}，但逢${why(x)}`).join('；')}，先推这天`;
    },
  };
  // 第五轮 F-79：本月没有好日子时，一键打开下面的「全年可办」
  const openYear = () => { yearGo = Date.now(); setYearFrom((y) => y ?? (month > todayStr.slice(0, 7) ? month : todayStr.slice(0, 7))); goYear(); };
  const retryBtn = <button type="button" onClick={() => { setRetry((r) => r + 1); retryAll(); }}>重试</button>;
  // fix16 D-01：替亲友开的一套写「『姐姐家』大门朝北」「阿媽家」，不写「你家」
  const placeLabel = placeName ? `「${placeName}」` : jia.noHouse ? '' : jia.single ? (jia.alias ? `${jia.alias}家` : '我家') : famWho(jia);
  const placeAsk = placeAsks(jia, event);
  // fix14 K2（x20）：整月没日子是因为坐山犯月家三煞的（如坟坐卯山逢丑月），月份说明里说出来，不用翻到日课单才看到
  const shaRe = /^房子坐向（(\S+)山）本月逢月三煞（(\S)月三煞在(\S+)）/;
  const shaDays = eventReady && !good.length ? eventData.data!.days.filter((d) => d.date.slice(0, 7) === month && d.zonghe?.xz?.veto.some((v) => shaRe.test(v))) : [];
  const shaM = shaDays.length ? shaRe.exec(shaDays[0].zonghe!.xz!.veto.find((v) => shaRe.test(v))!) : null;
  // 第八轮 R9-1（k23）：月三煞只管那几天，整月都不行的，后半月为什么不行也说一句（点日子看原因）
  const shaAfter = shaDays.length && !good.length ? ahead.filter((d) => d.date > shaDays[shaDays.length - 1].date && d.date.slice(0, 7) === month) : [];
  const shaNames = badNames(shaAfter);
  const shaRest = shaAfter.length ? `；${md(shaAfter[0].date).replace(/（.*/, '')}以后的日子也各有不利（${shaNames.length ? `多是${shaNames.join('、')}；` : ''}点日子看原因）` /* 第九轮 X9（k13-B2）：不再漏主语、句尾逗号 */ : '';
  /** 只看到后一件（装修、婚礼）前一天的，那天以后还有好日子时不说「本月没有」：月历上盖着章（盲审三 t05m-4）。 */
  const untilSay = bed && eventReady && eventData.data!.days.some((d) => isGood(d) && d.date > bed.to) ? `${md(shiftDay(bed.to, 1)).replace(/（.*/, '')}以前` : '本月';
  const monthSha = shaM ? `；${zang ? fenZuo(shaM[1]) : `${placeLabel || '房子'}坐${shaM[1]}山`}，${md(shaDays[0].date).replace(/（.*/, '')}到${md(shaDays[shaDays.length - 1].date).replace(/（.*/, '')}是${shaM[2]}月，月家三煞在${shaM[3]}，正落在${zang ? '坟' : '房子'}背靠的这一方，这段不宜${doL}` : '';
  // 分享出去写明按谁、按哪一处算（第四轮 E-04）；不带自己起的处所名（E-30）：D-0022 第 32 点写「新房」「店铺」「另一处」
  const placeWord = placeHit ? (placeHit.shop ? '店铺' : placeHit === newHomeOf(jia) ? '新房' : '另一处') : '';
  // 第五轮 E-02：用这一套的名字（「我」「我家」「张哥家」）；E-29：丧事写过世的人、主祭的人和坟的坐山；E-34：开业写时辰按店门排
  // 第六轮回归 E-10：订婚和婚嫁一样，选了新人生肖就不再写「按我们俩的出生年算」（套名），上面已有「男方属X，女方属Y」
  const whoLine = event === 'all' || event === 'jiaqu' || (coupleEv && couple) ? undefined
    : kidGz ? `为孩子（属${animalOf(kidGz[1])}）办，按孩子的出生年算`
    : (zang || wangGz) && (wangGz || zhu?.gz || (fen && !FEN_NO_EV.has(event))) ? `按${[wangGz ? '过世的人的出生年' : zhu?.gz ? '主祭的人的出生年' : '', fen && !FEN_NO_EV.has(event) ? FEN_ZUO : ''].filter(Boolean).join('和')}算`
    : zhu?.gz ? `按${coupleEv ? '我家' : oneWho || fam}的出生年${zhu.shan && usesShan ? `和${placeWord || '房子'}的朝向` : ''}算${shopHour(event) && placeShan ? '；推荐时辰按店铺的大门朝向排' : ''}` : undefined; // 朝哪边不写：分享下面说了「不带生日和朝向」（盲审三 t07m-6）
  // 婚嫁生肖框用「我家」里的称呼（第四轮 B-47）：只在框里正是「准备结婚」那两位时
  // 第五轮 B-01：以新娘为主时 zhuFor 的 who 会换位，生肖框只看男女，用 jiaNames（男方在前）
  // 第九轮 K1：和这一页同一叫法——填了称呼的写名字（「阿杰的生肖」），没填的「新郎生肖」，不再写「男方」「女方」
  const [nanCall, nvCall] = [coupleWho.男, coupleWho.女];
  const coupleTag = (a: string) => (coupleWho.named ? `${a}的` : a);
  const couplePicker = (<>
            {/* 男方在左、女方在右，和「我家」摘要「新郎属狗，新娘属猪」同序（第四轮 B-51） */}
            <label>
              <span>{coupleTag(nanCall)}生肖</span>
              <select value={groom} onChange={(e) => setCouple(e.target.value, undefined)} aria-label="新郎生肖">
                <option value="">请选择</option>
                {ZODIAC.map((z) => <option key={z.zhi} value={z.zhi}>属{z.animal}</option>)}
              </select>
            </label>
            <label>
              <span>{coupleTag(nvCall)}生肖</span>
              <select value={bride} onChange={(e) => setCouple(undefined, e.target.value)} aria-label="新娘生肖">
                <option value="">请选择</option>
                {ZODIAC.map((z) => <option key={z.zhi} value={z.zhi}>属{z.animal}</option>)}
              </select>
            </label>
  </>);
  // 补做2（v4-U1、y1-A5）：婚嫁已用「我家」这一对的生肖，两个生肖框收进下面「怎么挑……」那一个折叠，首屏先见日历
  const coupleSame = (() => {
    if (!/^(jiaqu|dinghun)$/.test(event) || !jia.engaged) return '';
    const z = zhuOf(jia);
    const g = jia.single ? (jia.sex === '男' ? z?.gz : undefined) : z?.gz;
    const b = jia.single ? (jia.sex === '女' ? z?.gz : undefined) : z?.nv;
    return (g || b) && (g?.[1] ?? '') === groom && (b?.[1] ?? '') === bride ? `已用${store.sets.length > 1 && jia.name ? `我家「${jia.name}」` : '「我家」'}里${g && b ? '两人' : g ? '新郎' : '新娘'}的出生年月日，比只按生肖细，等级可能和只选生肖时不一样，以这里的为准；替别人看，在这里改生肖。` : '';
  })();
  // 满月在后面的月份：这个月没有能办的日子，直接说满月在哪天（第四轮 F-37）
  const manyueLater = manyueLater0;
  // 搬家转安床沿用周末筛选。没有选中日时让安床在当月重新推荐。
  const bedLink = event === 'banjia' && member && (
    <a className="dj-inline" href={`#/pick?e=anchuang&m=${month}${selected ? `&d=${selected}` : ''}${wkOnly ? '&wk=1' : ''}`}>看「安床」的日子</a>
  );

  // 只有列出两个月候选日的急事才需要长预告。没有日期清单时收回多余空间。
  // 拜太岁：年底和立春前说下一年（或今年）的
  const taisuiYear = Number(todayStr.slice(5, 7)) >= 10 ? Number(todayStr.slice(0, 4)) + 1 : todayStr.slice(5) < '02-04' ? Number(todayStr.slice(0, 4)) : 0;
  // 和这天的日签同一句：日子改不了的先说照常，等级另起一行（D-0039）；照习俗办的免费也认（按日签的农历）
  const pickedGo = pickedBad && !myPick ? goSay(pickedTier) : '';
  // 看的是今天、好钟点已经过了：说一声，换到最近的一天（D-0042 第八节 2）
  const todayGone = selected === todayStr && !cert && /吉|平/.test(pickedTier ?? '') && goneToday(event, (member ? selJudged : freeDayRow) ?? {}, hourNow);
  const ckDay = event === 'yanke' && selJudged && isGood(selJudged) && shuBackOf(selJudged)[0]?.startsWith('赤口日') ? CHIKOU : '';
  /** 冲着同去的家里人，就不写「放心出门」（37e-1）：会员那行、免费那张卡同一处。 */
  const hitSay = (s: string) => (dayHit ? s.replace(/，放心[^，。；]*/, `，只是冲${dayHit}`) : s);
  const pickedSay = !selected || selEarly || !pickedTier ? '' : resting ? '还在养着，能洗头了再说' : pickedJl ? `${kaishiSel ? '老店年后开门，' : ''}${folkGo(event, pickedJl)}${folkHour ?? ''}`
    : /凶/.test(pickedTier) && (event === 'manyue' || event === 'bairi') && (selected === kidFrom || selected === bairi) ? '这天不适合摆酒，家里自己过照常' /* r13-6 */
    : event === 'qiusi' && /凶/.test(pickedTier) ? '这天去庙里不算好' /* N23-4 */
    : pickedGo || `${tierWord(pickedTier, event)}${(selJudged ? isGood(selJudged) && noHourDay(selJudged) : freeDayRow?.none && !/凶/.test(pickedTier)) ? (event === 'chuxing' ? `，${roadSay(road)}` : '，但白天没有能用的时辰') : todayGone ? '，但今天的好钟点过了' : ckDay ? '，只是逢赤口日' : ''}${outOf(selected) ? `，但${outOf(selected)}` : backs.includes(selected) && !sadGo && !/凶/.test(pickedTier) ? '，但这天逢归忌，老说法不宜远行回家，能换就换' : ''}`;
  // 第十一轮：点到凶、大凶的，说一句原因，直接给「换到」哪天（和结论卡第一行、详情里那句同一天）；丧事、改不了日子的照原来
  const badNow = !!selected && !!pickedTier && /凶/.test(pickedTier) && !selEarly && !snap && !SANG.has(event) && rowCard(event) && !goSay() && (!pickedJl || kaishiSel);
  const gui = !sadGo && event === 'chuxing' && !!pickedGo && !goName && !backs.includes(selected!) /* 卡片里那句「逢归忌，能换就换」已经说了（盲审七 y10f-11） */ && (member ? !!selJudged?.cautions.some((c) => c.startsWith('归忌日')) : !!freeDayWg?.includes('归忌')) && '这天是归忌，老说法不宜回家'; // 搜「回老家」时说了「点到那天会告诉你」（r03g-2）
  const badWhy0 = !badNow ? [gui, !member && pickedGo && freeMoved && freeWhy].filter(Boolean).join('。') : member ? (selJudged ? sayPage(dayReason(selJudged, { single: jia.single, owners, jiaWord })) : '') : freeWhy;
  // 理发：黄历说可以、按生日不宜剪的那天，照说，换到上面推的那天
  const badWhy = cert ? noInlaw(badWhy0) : badWhy0;
  const nextDay = amDay ? amDay : !todayGone ? undefined : member ? ((d) => d && { date: d.date, tier: tierOf(d) as string })([...good].sort((a, b) => (a.date < b.date ? -1 : 1))[0]) : cards.map((c) => c.day).filter((d) => /吉/.test(d.tier) && d.date !== selected).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  const swap0 = nextDay ? nextDay : badNow && outDay && outDay.date.length > 7 && outDay.date !== selected ? outDay : null;
  const swap = swap0?.tier && /凶/.test(swap0.tier) ? null : swap0; // 凶日不叫人换过去（r22b-2：今天「平」，大按钮写「换到12月30日，凶」）
  // 自己定的那天算凶：照实说一句，给最近的好日子（原来只有「古书论日」说）；原因仍在「这天书上怎么说」
  const badFixed = calm && fixedOne && badNow && !cert ? badSay(pickedTier!) : '';
  // 说的就是点「换一天」头一张卡推的那天（r31j-3：卡上说 9 日，点进去头一个是 21 日）：同一处问、同一处挑，没取到先不说哪天
  const swapR = useRemote<Teaser>(badFixed && swap && teaserKey && rowCard(event) ? `swap:${teaserKey}:${selected}` : null, async () => { const t = await askTeaser('now', selected!); return needYear(t) ? { ...t, year: (await askTeaser('year', selected!)).year } : t; });
  const swapTo = swapR.data ? cardRows(swapR.data, { ...cardOpts, away: selected! })[0]?.day ?? swap : swapR.loading ? null : swap;
  // 对方只给几天、国庆这类假期里全是凶的：免费也说出先后和一句为什么（N30-2、N25-2）；会员另有逐项比较
  const seenBad = useRef<{ e: string; days: string[] }>({ e: '', days: [] });
  if (badNow && tapped.current === selected) seenBad.current = { e: event, days: [...new Set([...(seenBad.current.e === event ? seenBad.current.days : []), selected!])].slice(-8) };
  const seenGood = useRef(''); // 看过的里头有能用的，就不拿凶日比来比去（盲审三 t01f-10）
  if (selected && !badNow && pickedTier && tapped.current === selected && /吉/.test(pickedTier)) seenGood.current = event;
  const few = badNow && seenGood.current !== event && !calm && !(member && mine.length) ? fewDays(selected!, seenBad.current.e === event ? seenBad.current.days : [], hol, from, cert ? officeDay : undefined) : null;
  const fewKey = few ? `few:${few.days.join()}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const fewR = useRemote(fewKey, async () => {
    const item = { e: event as EventId, couple, zhu };
    await loadOwn(); // 排先后的在那一块里
    const [js, was] = await Promise.all([Promise.all(few!.days.map((d) => fetchWhy(d, item))), few!.long && shiftDay(few!.days[0], -24) > todayStr ? import('../services/goodDays').then((m) => m.goodDays(shiftDay(few!.days[0], -24), 24, [item])).then((x) => x[event as EventId]?.filter((d) => /吉/.test(d.tier)).pop()).catch(() => undefined) : undefined]);
    return { list: orderMine(js.filter((x): x is Judged => !!x)), was };
  });
  const fewLine = !few || fewR.dataKey !== fewKey || !fewR.data?.list.length ? '' : (({ list, was }) => {
    const best = lightest(list), why = (d: Judged) => dayYear(dayReason(d, { single: jia.single, owners, jiaWord }), d.date), first = list.find((x) => x.date === few.days[0]);
    if (event !== 'kaiye' && list.some((d) => folkName(event, d))) return folkLead(event, list); // 里头有初一十五这类照习俗去的日子，不说「都不算好」（盲审七 y11m-1）
    if (event === 'qiusi') return `${few.say}都不算特别合适，想挑的话，${md((best ?? list[0]).date)}好一点。`; // 备孕的不说「凶」「凶神」（N23f-3）
    if (best && swap && best.date !== swap.date && few.days.includes(swap.date) && tierOf(best) === swap.tier) return ''; // 下面那颗「换到」就在这几天里、一样好：不再另指一天
    return [fewCompare(few.say, list, few.days[0], selected!, peerWhy(best ? list.slice(list.indexOf(best)) : list, owners) /* 理由说的是推的那天，不是排头那天（盲审 s01：把 23 日「古书都说可以」安到 24 日头上） */, badWhy),
      best && best.date !== selected && !sharedSpan(list) && /讲究/.test(why(best)) && `${why(best)}。`,
      best && first && first !== best && first.date !== selected && tierOf(first) !== tierOf(best) && why(first) && `${md(first.date)}是${tierOf(first)}：${sayPage(why(first))}。`, // 头一天为什么没推，也说（N25f-1）
      was && `假期前最近的好日子是${md(was.date)}，${was.tier}。`].filter(Boolean).join('');
  })(fewR.data);
  const fixedDays = openDays.map((x) => x.date);
  /** 月历上画框的几天：给别的事圈的、已经定了一天的不画，免得分不出哪天是定的（盲审六 x45m-4、x33m-M1）。 */
  const ringed = marking && member && !fixedDays.length && (mineOn || restFor === evL) ? mine : [];
  const doneHere = openOf(event, cert, comingDates(''), openW, whose).some((x) => x.date === selected && (answerOf(x) ?? (x.date < todayStr ? 'seen' : 'moved')) !== 'moved');
  /** 已定的：等级、几部书怎么说收起来，想看再点开。 */
  const swapWait = askDay && swapOld?.date === selected; // 考试点了「换一天」、新的日子还没填
  const noSwap = swapOld && <button type="button" onClick={() => { goDate(swapOld.date); setSwapping(''); setAgain(''); setAwayAt(''); toFixed(); }}>不换了</button>;
  const pinSay = calm && !fromCal && !finHere && /^[定换加]好了，/.test(toast) ? toast : ''; // 盖了章的那张卡里说，不另起一条绿的
  const inBooks = (x: ReactNode) => (settled || plain ? <details className="alm-infoline pick-fixed-books" open={why1 || undefined}><summary><span>{member ? '这天书上怎么说' : '这天的黄历' /* 免费的点开没有逐部书（盲审三 t14f） */}</span></summary>{x}</details> : x);
  // 忌日那天进祭祀、扫墓页：日子是定的，底下那颗也不摆（和 PickThis 同一句话认，N26f-4）
  // 家里记了忌日的：认它的那一块先取好，点到哪天当场知道，不先画一遍普通页再换成专页（D-0047 第 89 条）
  const fixedOn = (event === 'jisi' || event === 'saomu') && !snap && readFamily().some((x) => x.kind === 'ji');
  const homeGot = useRemote(fixedOn ? 'homePlan' : null, () => import('../services/homePlan')), homePlan = homeGot.data;
  const fixedHome = useMemo(() => (fixedOn && selected && homePlan && /^这天是(.+)，日子是定的/.exec(homePlan.homeOn(event as EventId, selected, evL, false))?.[1]) || '', [fixedOn, selected, homePlan, event, evL]);
  // 地址带着那天进来、那一块还没到的那一下：先不画（画了普通页又换掉，「就定这天」闪一下）；取不到的照普通页画
  const fixedWait = fixedOn && !homePlan && !homeGot.error && !!selected && tapped.current === selected;
  // 专页那一块，会用到的先取好：点到那天一帧出全
  const qi = QiDay.useChunk(fixedOn || (event === 'jisi' && !!(zqDeath || zqFix0)));
  const canFix = !!pickRow && !snap && !!pickedTier && !doneHere && !fixedHome; // 和结论卡里那颗同一个条件
  // 头一次定直接记下；只定过一天的直接换过来（N32-4）；考两天、回程、复查这类会再加一天的，去下面那张卡上选
  const outDays = swapOld ? [swapOld.date] : fixedDays, swapHere = !!selected && !fixedDays.includes(selected) && (!!swapOld || (fixedDays.length === 1 && !/^(chuxing|kaoshi|qiuyi)$/.test(event)));
  const swapNow = swapHere; // fixThis 里要看是不是点了「再加这天」
  const [sealed, setSealed] = useState('');
  // 这天是照对方链接定下的：他那边的等级、钟点一起记住，往后两台手机一个说法（哪颗按钮定的都算）
  useEffect(() => { if (theirs && fixedOne && (!calBack || lostCal) /* 日历点回来、手机上还存着的，照自己存的 */ && toldAt(event as EventId, selected!)?.q !== theirs.q) markTold(event as EventId, selected!, theirs.q); }, [fixedOne?.key, theirs?.q]); // eslint-disable-line react-hooks/exhaustive-deps
  /** add：对方定好的那天，出行、考试这类也直接加上，不用再去下面选。 */
  const fixThis = (as = evL, add = false, too = false /* 不换，再加这天 */) => {
    noDouble();
    const swapHere = swapNow && !too, by = event !== 'all' && whoAsk && outDays[0] && whoAt(event, outDays[0]) ? tokenOf(whoIdx) : undefined;
    const called = typedName.current;
    const oldCal = swapHere && inCal(event as EventId, outDays[0]) ? '手机日历里旧的那条还会响，要自己删掉。' : ''; // r12-N1
    setSealed(selected!); // 刚定的那一下盖个「定」字
    if (add || too || !fixedDays.length || swapHere) return void (setAwayAt(''), fixDay(event as EventId, selected!, called || (swapOld ? undefined /* 照原来那天的叫法 */ : askedName(event as EventId, as) ?? (KID_DAY.has(event) && kid ? `${kidName}${mian ? '面试' : dayName(event as EventId, evL)}` : undefined)), swapHere ? outDays : undefined, swapHere ? openDays.find((x) => x.date === outDays[0])?.name : undefined) ? (by && keepWho(event as EventId, selected, undefined, by), called && noteRaw(event as EventId, selected!, typedName.raw), notify(`${swapHere ? '换' : '定'}好了${selected === todayStr ? '' : '，「今日」页会倒数'}。${swapHere ? oldCal : ''}`) /* 定的就是今天，没有可倒数的（盲审二 s22m-9） */, toFixed() /* 哪颗按钮定的都停在已定那张卡（12i-3：照对方链接定的滑到了月历） */) : saidNoSave() /* 按钮在月历底下，写在页顶看不到 */);
    const b = document.querySelector<HTMLElement>('.pick-this :is(a, button)');
    b?.scrollIntoView?.({ block: 'center', behavior: scrollBehavior() });
    b?.focus({ preventScroll: true });
  };
  // 从今日页「最近可挑」点进来的，问的多半是今天：也说一句今天怎么样
  const askToday = !!initial.date && initial.date > todayStr && selected === initial.date && event === initial.event && event !== 'all' && !snap && !initial.restoreFocus && !SANG.has(event) && !KID_EVENTS.has(event) && !fixAsk && !cert && !needCouple;
  // 理发页第一句先说今天这天怎样：好钟点过了，最近的好日子跳到几天后，今天不能没交代（N36-A）
  const cutToday = event === 'titou' && !snap && !cut && !nurse && !SANG.has(event);
  const todayKey = askToday || cutToday ? `today:${todayStr}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const todayR = useRemote<OftenAnswer>(todayKey, () => fetchOften(todayStr, 1, [{ e: event as EventId, couple, zhu }]));
  const todayT = todayKey && todayR.dataKey === todayKey ? todayR.data?.days[0]?.tiers[0] : undefined, todaySay = askToday ? todayT?.tier : undefined;
  const cutSay = !cutToday || !todayT || (cardOn && cards[0]?.day.date === todayStr) /* 卡上头一条就是今天（盲审七 y33f-20） */ || (off && span?.to === todayStr && !off.ok(todayStr)) /* 下面答他问的今天，一起说 */ ? '' : /凶/.test(todayT.tier) ? '今天不宜理发。' : `今天理发：${todayT.tier}${todayT.none ? '，但白天没有能用的时辰' : goneToday('titou', todayT, hourNow) ? `，但好钟点${((x) => (x ? `（${x}）` : ''))(/\d[\d–、 点]*点/.exec(todayT.only ?? '')?.[0])}过了` : todayT.only ? `，${dayOnly(onlyBest(todayT.only, todayT.best, todayStr))}` : ''}。`;
  const teaserFoot = !teaserData ? '' : /* 第六轮 E-12：「分享人是按他家的情况挑的」上面分享卡已说，这里不再说；E-16、E-19：链接里的孩子没有生日，不说「和会员看到的一样」 */
    kid ? (unborn(jiaK, kid, todayStr) ? '按预产期估的，生了要重新算。' : '' /* 上面「我家」那行写着按孩子的出生年看 */) : kidGz ? `下面按链接里孩子的生肖（${kidName}）算；这里不知道孩子的生日，${KID_EVENTS.has(event) ? `${kidMark}前的日子也算在内；` : ''}你自己家的孩子，在「我家」填了生日再看。` : KID_EVENTS.has(event) ? (needKid && !snap && teaserData.top + teaserData.flat > 0 ? '' /* fix16 D-17：上一句「宝宝哪天出生？」已说要在「我家」加孩子的生日 */ : '还没填孩子的生日：这件事按孩子的出生年看，在「我家」加一个孩子就能算。') : COUPLE_EVENTS.has(event) && couple ? `已按${couple.bride && couple.groom ? '双方' : couple.groom ? `男方属${animalOf(couple.groom)}` : `女方属${animalOf(couple.bride!)}`}的${coupleBorn ? `出生年算${ownCouple ? '' : '（八字合婚里填的，没存进「我家」）'}，比只按生肖细，等级可能不同` : '生肖算，只是粗看，填上两人的生日再定'}${couple.bride && couple.groom ? '' : `（${couple.groom ? '女方' : '男方'}生肖没选）`}。` : zang || wangGz /* 第七轮 R7（k23）：丧事看的是过世的人，不说「已按蔡小姐的出生年算」 */ ? (wangGz ? `已按过世的人的出生年${fen && !FEN_NO_EV.has(event) ? '、坟的坐山' : ''}算。` : `还没按过世的人的生日${fen || FEN_NO_EV.has(event) ? '' : '、坟的坐山'}算：填了，结果可能会变。`) : told && zhu ? '' /* 上面写了按推算里填的算 */ : zhu ? (needsHouse(event) ? `已按${placeLabel || '我家'}的情况算。` : !zhu.gz && !zhu.nv ? '没按生日算：在「我家」填上生日，再挑一次。' /* 只填了大门朝向的（盲审二 s20f-M2） */ : `已按${jia.single ? (zhu.who?.[0] ?? '你') : zhu.nv ? /* fix16 B2-08b（r6·y3）：写是哪两位，不写「你家大人」 */ (zhu.who?.join('、') ?? '我家大人') : zhu.who?.[0] ?? '你'}${!jia.single && zhu.gz && !zhu.nv && zhu.who?.[0] ? `（属${animalOf(zhu.gz[1])}）` : ''}的出生年算${FOR_WHO.has(event) && otherGz ? (LIVING_EV.has(event) ? (twinSay ? '' : '；两位一起做的，点上面另一位再看一遍') : '；要按另一位算，点上面「为谁办」') : shopHour(event) && placeName ? '' /* 选了店铺的，店铺没有能用时辰的日子最多算「平」，不能说只看人（第七轮 k10、x18） */ : '（这件事日子好坏只看人）'}。`) : event === 'dinghun' ? '' /* 上面选生肖那里说了（盲审七 y34f-18） */ : zang ? '还没按过世的人的生日、坟的坐山算：填了，结果可能会变。' : FOR_WHO.has(event) && whoAsk && unpicked ? LIVING_EV.has(event) || elders.length ? '还没按人算：在上面选是给谁备的，会避开和他出生年不合的年份、日子，结果可能会变。' : '还没按人算：在上面「为谁办」选是谁去办，会避开冲这个人生肖的日子，结果可能会变。' /* 回归新发现 7 */ : jia.kids?.length && !leadBirth(jia) ? `「我家」只填了孩子；${evL}这类大人的事，填上大人的生日才按我家算，结果可能会变。` : '不分生肖的结果，在「我家」填上生日可重算。';
  // 只按生肖推过一天，补了生日换了一天：说清楚上回那天怎么了（N25f-2）
  const rough1 = event === 'jiaqu' && !cert && !snap && couple?.bride && couple.groom && cards[0] ? `${month}|${cards[0].day.date}|${cards[0].day.tier}` : '', was1 = coupleBorn ? readAsk()['粗看'] ?? '' : '';
  useEffect(() => { if (rough1 && !coupleBorn && readAsk()['粗看'] !== rough1) putAsk('粗看', rough1); }, [rough1, coupleBorn]);
  // 和在这页填生日同一句（freeSay），说过一回就收起
  useEffect(() => { const [m0, date, tier] = was1.split('|'); if (rough1 && tier && m0 === month) { if (date !== cards[0].day.date) setFreeWas({ date, tier, event: 'jiaqu' }); putAsk('粗看', ''); } }, [rough1, was1]); // eslint-disable-line react-hooks/exhaustive-deps
  // 婚嫁、搬家多赶着长假办：国庆、五一一天都不能办的，答案下面就能挨个比（N25f-1、N25 要什么）；会员的跟在「本月没有」后面
  const goldR = /^(jiaqu|dinghun|banjia)$/.test(event) && !cert && !snap && !needCouple && /-(05|10)$/.test(month) && `${month}-01` >= from ? fewDays(`${month}-01`, [], hol, from) : null;
  const gold = goldR?.long && goldR.days.length > 4 && (member ? eventReady && !good.some((d) => goldR.days.includes(d.date)) : cardOn && ![...(teaserData!.days ?? []), ...cards.map((c) => c.day)].some((d) => goldR.days.includes(d.date))) ? goldR : null;
  const [goldOn, setGoldOn] = useState(false);
  const goldBtn = gold && <div className="pick-sum-foot"><button type="button" className="pick-sum-next pick-gold" aria-expanded={goldOn} onClick={() => setGoldOn(!goldOn)}><span>{withGo(`${gold.say}都不算好，挨个比`)}</span></button></div>;
  const goldItem = { e: event as EventId, couple, zhu };
  const goldList = gold && goldOn && <MyDays fixed={gold.say} days={gold.days} pick={showDay} loadKey={`gold:${event}:${coupleKey(couple)}:${zhuKey(zhu)}`} judge={(ds) => Promise.all(ds.map((d) => fetchWhy(d, goldItem))).then((x) => x.filter((j): j is Judged => !!j))} load={(d) => Promise.all([fetchWhy(d, goldItem), fetchHour(d, goldItem)]).then(([judged, say]) => ({ judged, say }) as unknown as AlmanacBasisAnswer)} hour={(b) => ({ t: '', say: (b as { say?: string }).say ?? '' })} opts={{ single: jia.single, owners, jiaWord }} doWhat={doL} retryText={(e) => errText(e, '择日')} share={{ opts: { single: jia.single, owners: shareOwners, jiaWord: shareWord }, url: `${shareBase()}#/pick?e=${event}&m=${month}` }} />;
  /** 预告点了名的那一天要一起说的：几点后才能用、和家里合不合、胎神、俗忌、清明、当地钟点、三娘煞、冲谁。 */
  const moreSay = (d: TeaserDay) => [
    !cert && d.late && `但${dayOnly(onlyBest(bjLocal(d.late, d.date), d.hour, d.date)).replace(/^\d/, ' $&')}` /* 第五轮 F-01：交节以后才能用的直说；整段里最好的一段连着说（N09f-5） */,
    // fix16 B2-08c：和我家很合升过一等的说出来；B3-11 归忌白话＋回程另挑（wgFreeLine）
    d.wg?.length && event !== 'qiuyi' ? (d.up ? wgFreeLine(d.wg, event).replace(/^这天逢/, `这天和${teaserWho}很合，但逢`).replace('，所以差一些', '，好坏相抵') : wgFreeLine(d.wg, event)) : d.up && (event === 'qiuyi' ? /* 有书说忌的不写「更好」（r10-3），只说为什么和没填时不一样（10-B） */ d.tier !== '平' && `按${teaserWho}的出生年算，这天和${teaserWho}很合，升了一等` : d.tier === '平' ? `这天和${teaserWho}很合，比别的「平」好一些` : `这天和${teaserWho}很合，所以更好`),
    d.ts && `家有孕妇：${d.ts}`,
    d.sj && !d.sn && d.qm === undefined && !cert && !(cardOn && localSj(d.sj)) && sujiFree(d.sj).slice(1) /* 回归 rg2 Q1、v10-B5：逢俗忌的免费也说一句 */,
    d.qm !== undefined && qingSay(d.qm, d.date.slice(0, 4)),
    tzDiffSay(d.tier, d.tzDiff) /* 第七轮 C1：海外按当地钟点的等级和北京不同的 */,
    d.sn && `这天是农历${d.sn}，闽南、台湾一带婚嫁讲究避「三娘煞」，只是民间讲究，介意的另挑一天` /* D-0025 第 22 点 */,
    d.chong && `这天冲${withShu(owners[d.chong] ?? '家里另一位', animalOf(d.chong))}${((w) => (w ? `，${w}` : ''))(spouseWay(owners[d.chong] ?? '他', event))}` /* F-33：冲家里另一位的写明 */,
  ].filter((x): x is string => !!x).join('；');
  /** 行里的小字只点个名，整句在「为什么」里。 */
  // 冲家里谁，哪张卡上都写（服务器只给最好那天带，N19-6）
  const hitOf = (d: TeaserDay) => d.chong ?? ((z) => (owners[z] ? z : ''))(CHONG(dayGz(d.date)[1]));
  // 首页那天会说「大事避开」的，挑的时候就写明（N27-1）；月忌书上另有放行的，不在这里说
  const avoidOf = (d: string) => (event === 'all' || LITTLE.has(event) || zang || exam || (goSay() && event !== 'chuxing') ? '' : shyDay(d));
  /** 这天冲到的合伙人：「合伙人小林（属猴）」（r20-30-2）。 */
  const pals = (d: string) => { const gz = dayGz(d); return partnerOf(gz).map((p) => `${partnerLabel(p.name)}（属${animalOf(p.gz[1])}）`).join('、'); };
  /** 一起搬的孩子冲到的：「孩子（属猴）」。 */
  const kidHit = (d: string) => { const z = dayGz(d)[1], ns = (jia.kids ?? []).filter((k) => k.birth <= todayStr && isChong(yearGz(k.birth, k.time)?.[1] ?? '', z)).map((k) => k.name || '孩子'); return ns.length ? withShu(ns.join('、'), animalOf(CHONG(z))) : ''; };
  const hunEv = event === 'jiaqu' || event === 'dinghun';
  /** 胎神那天正在床、灶：荐出来的也写一声，不等点进去才说（盲审六 x56m-13）。 */
  const taiAt = (d: string) => (/^an(chuang|zao)$/.test(event) && expecting(jia, d) && taishenDayHit(dayGz(d), event) ? `胎神在${event === 'anzao' ? '灶' : '床'}` : '');
  const warnOf = (d: TeaserDay) => [dueSay(d.date), !d.sj && d.qm === undefined && !NEEDS_WORK.has(event as EventId) && !yearEnd('', d.date) && hol(d.date) && !hol(d.date)!.work ? `正逢${hol(d.date)!.name.replace(/放假$/, '')}` /* 名单里写了、卡上没写（盲审六 x26m-7） */ : '', ...warnSay(d, { ev: event, cert, alt: d.nh && !snap && teaserGot?.hourOk && d.date === (teaserGot.lead ?? teaserGot.best)?.date ? `${md(teaserGot.hourOk.date).replace(/）$/, `，${teaserGot.hourOk.tier}）`)}` : undefined, up: d.up && event === 'qiuyi' && d.tier !== '平' ? `按${teaserWho}的出生年算，和${teaserWho}很合` : '', only: d.date === selected && !todayGone ? freeDayRow?.only : undefined, eve: isEve(d.date) && !d.sj && !cards.some((c) => c.day.date === d.date && c.tags.some((t) => t.includes('除夕'))) /* 不说两遍（37c-5） */, avoid: avoidOf(d.date), work: weekday(d.date) % 6 === 0 && !!hol(d.date)?.work, off: NEEDS_WORK.has(event as EventId) && hol(d.date) && !hol(d.date)!.work ? hol(d.date)!.name : '', bed: bed?.hit[d.date], own: hunEv && !cert ? ownDaySay(dayGz(d.date), couple, owners, event === 'dinghun') : '', pals: snap ? '' : pals(d.date), hit: palEv(event, saidW) === 'banjia' && !snap && !hitOf(d) && kidHit(d.date) ? kidHit(d.date) /* 搬家定之前就说冲孩子（盲审六 x04f-3） */ : unpicked ? familyGz(jia, todayStr).filter(([n, gz]) => adultNames.includes(n) && isChong(gz[1], dayGz(d.date)[1])).map(([n, gz]) => withShu(n, animalOf(gz[1]))).join('、') /* 没选人时头条也写冲谁（盲审五 w11m-5） */ : hitOf(d) && withShu([owners[hitOf(d)] ?? '家里另一位', ...(event === 'banjia' && !snap ? familyGz(jia, todayStr).filter(([n, gz]) => gz[1] === hitOf(d) && n !== owners[hitOf(d)]).map(([n]) => n) : []) /* 一家搬的，同一个属相的都点名（盲审五 w13m-D2） */].join('、'), animalOf(hitOf(d))), sj: d.sj && (cert ? /鬼月|中元/.test(d.sj) /* 领证也多有人避中元，头一行就说（盲审五 w17m-1） */ : !localSj(d.sj)) ? freeSuji(d.sj) : '' })].filter(Boolean);
  // 荐的就是今天、最好那段已经过了：说今天还剩的好时辰（第十一次盲测：上午十一点还荐 7–9 点）
  const leftKey = cards.some((c) => c.day.date === todayStr && !c.day.late && Number(/–(\d+)/.exec(c.day.hour ?? '')?.[1] ?? 24) <= hourNow) ? `left:${event}:${todayStr}:${hourNow}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const leftR = useRemote(leftKey, () => fetchHour(todayStr, { e: event as EventId, couple, zhu })), leftHour = leftR.dataKey === leftKey && /^挑/.test(leftR.data ?? '') ? leftR.data! : '';
  const hidSay = hidGood.filter((d) => !cards.some((c) => c.note?.includes(dayLabel(d.date)) && /正逢过年/.test(c.note))); // 卡上刚说过那天逢过年，不再说一遍（盲审七 y50f-10）
  const zhengUp = !!zheng && cardOn && cards.some((c) => c.day.date === zhengDay);
  const sumRow = (c: CardRow) => ({ date: c.day.date, pre: c.pre, day: nearMd(c.day.date), tier: c.day.tier, say: [...((t) => (t ? [`${t}，老讲究先别动${t.slice(-1)}`] : []))(taiAt(c.day.date)) /* 写在荐的那天头一句（盲审七 y56f-4） */, ((s) => (event === 'qiuyi' ? s.replace(/，(?:还有|离今天)\u00a0\d+ 天/, '') /* 看病不写还要等几天（盲审六 x10f-1） */ : DIG.has(event) ? s.replace(/(只有 (\d+–\d+ 点)[^；]*、(?:19|21)–\d+ 点能用，(?:19|21)–\d+ 点最好)(?=；|$)/, '$1；天黑不好动工的，白天用 $2') /* 打井、砌墙不叫人摸黑干（盲审七 y05f-2） */ : s))(rowSay(c, cardOpts, warnOf(c.day))), ...(c.day.date === boneBad ? ['只修坟的可以；迁坟要起骨的，起骨另挑一天'] : []), ...(leftHour && c.day.date === todayStr ? [`今天还剩的时辰${leftHour}`] : []), ...((x) => (x && !SANG.has(event) && event !== 'jisi' ? [`这天是${x}`] : []))(sangOn(todayStr, c.day.date)) /* 排在前头的那天正好是忌日、做七，写一声（N37g-1） */, ...((w) => (/^那天你定了/.test(w) && !fixedDays.includes(c.day.date) ? [w.replace('那天', '这天') + '，看赶不赶得开'] : []))(littleWhy(todayStr, c.day.date)) /* 不等换完了才说撞日子（盲审七 y05f-9） */, ...(!zhengUp ? [] : c.day.date === zhengDay ? [zheng.replace(/^正月/, `${nearMd(zhengDay)}是正月`) /* 前面可能刚说过另一天，写明是哪天（盲审六 x23f-3） */] : lunarMd(c.day.date).m === 1 ? ['这天也还在正月里'] : [] /* 旁边那天也没出正月，不能只说一天（盲审七 y33f-26） */) /* 写在那天自己下面，不在页顶没头没尾（盲审三 t25f-9） */, /* 别的几天放最后，免得前面那天的钟点写到它们头上（L06-F） */ ...((xs) => (!c.note && c.day.tier === '平' && c.day.date === teaserData?.best?.date && xs.length && teaserData!.days!.length < 5 ? [`${xs.map((x) => dayLabel(x.date)).join('、')}也可以考虑`] : []))((teaserData?.days ?? []).filter((x) => x.date !== c.day.date && !skip?.includes(x.date)))].join('；').replace(/^((?:(?!\d月\d).)*；)\d+(?:年\d+)?月\d+日（周.）(?=是正月)/, '$1这天') /* 前面没提过别的日子，同一天不报两遍 */ });
  // 第十一轮 r07-6：可以考虑的是哪几天（看病全列）
  const careFlat = event === 'qiuyi' && !snap && !!teaserData && !teaserData.top && teaserData.flat > 0;
  const toJia = toBorn; // 表在页面最上面：打开还要滚过去，不然像没反应（盲审四 v02m-3）
  /** 卡底下那句「按什么算的」：还没按生日算的，点了就去填。 */
  const foot0 = event === 'qiuyi' && !zhu ? '' : /^不分生肖|^没按生日算/.test(teaserFoot) ? <button type="button" className="dj-inline" onClick={toJia}>{withGo('没按生日算，填上再挑一次')}</button>
    : event === 'jiaqu' && !cert && !coupleBorn && couple?.bride && couple.groom ? <button type="button" className="dj-inline" onClick={toBorn}>{withGo('只按生肖粗看，填上两人生日再定')}</button> : teaserFoot;
  const footNode = !zhu && unbornSay && foot0 ? <>{foot0}<br />{tidyUser(unbornSay)}</> : foot0;
  const sangFar = !!teaserData?.best && !!SOON_SANG[event as EventId] && teaserData.best.date > shiftDay(todayStr, event === 'rulian' ? 1 : SOON_SANG[event as EventId]!), sangWord = !sangFar ? '先考虑这天' : event === 'rulian' ? '最近的吉日，赶得上再看' /* 刚说一两天内就办（盲审六 x51m-7） */ : '最近的吉日';
  /** 丧事、看病：也是这张卡，不用绿、不催；能用的几天直接列出来。 */
  const soloCard = !!teaserData?.best && !cardOn && event !== 'jizao' && !snap && !needKid;
  /** 丧事照列，不因为那天有别的事就跳过，只写一声；书上更好、因为钟点冲主祭的人没列的，说清楚。 */
  const sangTail = teaserData?.sang?.length ? [
    ...(sangFar ? [`等不到${dayLabel(teaserData.best!.date)}的，照殡仪馆和家里的安排办，在月历上点那天，看几点合适。`] : []),
    ...((x) => (x ? [`${dayLabel(x.date)}几部书合看是${x.tier}，${x.hit && zhu?.gz ? `但白天${x.late}，冲${wangGz ? '过世的人' : `主祭${owners[zhu.gz[1]] ? '' : '的人'}`}（${wangGz || !owners[zhu.gz[1]] ? '' : `${owners[zhu.gz[1]]}，`}属${animalOf(zhu.gz[1])}），没列${wangGz ? '' : '。换人主祭，那天照用'}` : '但按填的资料算，白天没有合适的钟点，没列'}。`] : []))(teaserData.noHr),
    ...comingDates(todayStr).filter((x) => x.event && x.event !== event && !x.sang && teaserData.sang!.includes(x.date)).map((x) => `${dayLabel(x.date)}你还定了${x.name}。`),
  ].map((t) => <small key={t}>{tidy(t)}</small>) : null;
  /** 上面那张卡说过有几天、哪天好了，月历上那一行不再说。 */
  // 这个月一天都没有的（丧葬、寿材）：也是一天一行，不写成一大段
  /** 翻月时先按上个月那张卡的高占住，月历不上下跳（盲审五 w46m-5） */
  const sumH = useRef(0);
  useEffect(() => { if (teaserData) sumH.current = document.querySelector<HTMLElement>('.alm-pick > .pick-sum')?.offsetHeight ?? 0; });
  const bareCard = !!teaserData && !teaserData.best && !cardOn && event !== 'jizao' && !snap && !needKid;
  // 三天里就有能用的，不再指到这个月剩下的凶日去（盲审三 t09m-H3）
  const soonNear = URGENT_SANG.has(event as EventId) && ((!!teaserData?.year?.near && teaserData.year.near.date <= shiftDay(todayStr, 3)) || (teaserData?.least?.date === todayStr && hourNow >= 17) /* 傍晚了，不指今天 */);
  // 因老讲究让开的更早几天，和「最近的好日子」放在一起说（盲审七 y11m-4）
  const nearOver = yearGot?.near && yearGot.over && yearGot.over.date < yearGot.near.date ? `${overNote([yearGot.over, ...(yearGot.over.more ?? [])], yearGot.near, todayStr)}。` : '';
  const bareRows = !bareCard || op ? [] : ([[teaserData!.year?.near, zang ? (!URGENT_SANG.has(event as EventId) && teaserData!.year?.wait || event === 'rulian' ? '最近的吉日' : '最近能用的一天') : teaserData!.year?.near?.tier === '平' ? '最近可以考虑的' : '最近的好日子'], [teaserData!.year?.near ? undefined : teaserData!.year?.next, '一年里没有，往后最早能办的一天'], [zang && !URGENT_SANG.has(event as EventId) ? teaserData!.year?.wait : undefined, '不好不坏，照常办也行', '等不及的：'] /* 上面写明年 1 月，月历下面写 5 月 6 日，像两个「最近」（盲审四 v11m-4） */, [event !== 'rulian' /* 入殓不等日子，不往凶日上指 */ && !soonNear && (zang || (yearGot && !yearGot.first)) ? teaserData!.least : undefined, `这个月里相对好一点的${teaserData!.least && /凶/.test(teaserData!.least.tier) && URGENT_SANG.has(event as EventId) ? `，仍是「${teaserData!.least.tier}」` : ''}`, URGENT_SANG.has(event as EventId) ? '等不了的：' : '这个月就要办：']] as const).flatMap(([day, tag, pre]) => (day ? [sumRow({ day, pre, tags: [tag], ...(nearOver && day === teaserData!.year?.near ? { note: nearOver.slice(0, -1) } : {}) })] : []));
  const onCard = cardOn || soloCard || bareCard || (!!spanOn && spanOn.from === spanOn.to && good.length > 0 /* 只问一天的，上面那句答了 */);
  const soloOut = soloCard ? (spanOn ? teaserData!.out : hop?.to === month ? hop.out : null) : null; // 他说的那几天里没有的，头一行给离得最近的，和上面那句同一天
  // 入殓、出殡一般几天内就办：最近的吉日隔得远，不叫人「先考虑这天」（盲审三 t10f-1、2）
  // 看病同一等的先给最近那天，不拿「也是周末」把人往后推（盲审五 w10f-4）
  // best 自己最近时就是它，不另挑后面的（盲审六 x10f-1：16 日、28 日都是上吉，叫人等到 28 日）；过年那几天医院只开急诊，不排头一个（x34m-2）
  const soloBest = soloCard ? ((d) => (d && d.date !== teaserData!.best!.date ? d : undefined) /* 同一天的用 best：理由只在它身上 */)(event === 'qiuyi' ? teaserData!.days?.find((d) => d.tier === teaserData!.best!.tier && d.date >= from && !skipP?.includes(d.date)) : undefined) || teaserData!.best! : null;
  const soloRows = !soloCard || careFlat || op ? [] : [...(soloOut && soloOut.date !== soloBest!.date ? [{ day: soloOut as TeaserDay, tags: ['离你说的最近'] }] : []), { day: soloBest!, tags: [URGENT_SANG.has(event as EventId) ? (teaserData!.best!.date === todayStr ? '就是今天' : teaserData!.best!.before?.length ? `避开${teaserData!.best!.before[0].why.replace(/（.*$/, '')}，${sangWord}` : sangFar ? sangWord : `离得最近，${sangWord}`) : teaserData!.best!.tier === '平' ? '相对好一点' : event === 'qiuyi' ? '这天可以去' /* 看病不写「最好」（D-0042 r10-3） */ : `${mWord}最好的一天`] }, ...(event === 'qiuyi' && soloBest!.date !== teaserData!.best!.date && isWkend(teaserData!.best!.date) && !isWkend(soloBest!.date) ? [{ day: teaserData!.best!, tags: ['想挑周末的，看这天'] }] : teaserData!.weekend && !isWkend(soloBest!.date) /* 头一行就是周末，不再叫人「想挑周末的」（盲审六 x60f-10） */ && event !== 'rulian' /* 入殓哪能等到周末（v09m-5） */ && teaserData!.weekend.date !== teaserData!.best!.date ? [{ day: teaserData!.weekend, tags: [teaserData!.days?.some((d) => isWkend(d.date) && d.date < teaserData!.weekend!.date) ? '想挑周末的，先看这天' /* 紧跟在上吉下面写「等级更好」，读着打架（t10f-5） */ /* 更早的周末也能办，列在下面（盲审二 s10m-8） */ : '最近能办的周末'] }] : [])].map(sumRow);
  // 不便办的几天（过年、冲他）前一句已除去，这里不再数（盲审四 v01f-3）
  const flatDays = (teaserData?.days ?? []).filter((d) => !cardOn || !skipP?.includes(d.date));
  const daysList = teaserData && !snap && !needKid && !op && ((l) => l.length > (!cardOn ? 1 : teaserData.top ? 0 : 4 /* 不到五天的，第二行小字已点名 */) && <span className="alm-teaser-sang"><span className="pick-sang is-days">{event !== 'qiuyi' && <b>{teaserData.top && l.every((d) => d.tier === '平') ? '能考虑的（平）' /* 和「有几天好日子」不是同一批（盲审三 t01f-8） */ : '能考虑的'}</b>}{l.map((d) => <button key={d.date} type="button" className={isWkend(d.date) ? 'is-weekend' : ''} aria-label={`${md(d.date)}，${d.tier}`} onClick={() => showDay(d.date)}>{Number(d.date.slice(8))}日<small>周{WEEK[weekday(d.date)]}{event === 'qiuyi' && !careFlat && ` ${d.tier}`}</small></button>)}</span></span>)((event === 'qiuyi' || cardOn || !teaserData.top) && !teaserData.sang?.length ? flatDays.filter((d) => !bed?.hit[d.date]) : []);
  // D-0038 第 2 条：免费说几部书怎么看的那一天（第一行那天），几部说宜、几部说忌照实写；逐部在这天的依据里
  const more2 = !!teaserData?.top && !!yearAsk && !yearGot && !teaserYear.error; // 周末、上班日的那天还在找：先不摆第二行，免得一秒后换成另一天、点错（盲审七 y46f-4）
  const seen = cardOn && more2 ? Math.max(1, cards.findIndex((c) => c.star !== undefined) + 1) /* 名单标「最好」的那天不会再换，先摆着，两处一齐出来 */ : cardOn && ((!teaserData!.top && !yearGot && yearAsk) /* 另一格在等往后的 */ || (awayDay && cards[1]?.day.tier === cards[0]?.day.tier) /* 换日子时一样好的只荐一天（r12d-2） */) ? 1 : cards.some((c, i) => i && c.star !== undefined && !cards0.slice(0, 2).some((x) => x.day.date === c.day.date)) ? 3 : 2;
  // 说有几天就列几天：理发顶上点了名、卡里没有的也列进「还有几天可挑」（N16-10）
  const left = cardOn && allMarked ? (titouLead?.days ?? []).filter((d) => named.has(d.date) && !cards.some((c) => c.day.date === d.date)).map((day) => ({ day, tags: ['也是好日子'] }) as CardRow) : [];
  const tNone = cert ? teaserData?.none?.replace(`${MONTH_OFF}；`, '') : teaserData?.none; // 只看领证的不说大利月（r14h-1）
  const none = tNone && !yunGo /* 产检是医院约的，不列哪里不利（盲审七 y56f-9） */ ? `${cards[0] && !cards[0].day.date.startsWith(month) ? `为什么${mWord}没有` : '为什么'}：${tNone}。` : '';
  const alsoIn = (ds: string[]) => alsoSay(ds, month, yearGot?.later, yearGot?.laterTop && teaserData?.best?.tier !== '上吉', yearGot?.laterDay);
  const cardT = cardOn && span && hop?.to === month && hop.out ? `${span.say}没有能${cardOpts.verb}的日子` /* 翻到离得最近的那个月了，标题说的还是他问的那几天（问二月，标题不写 6 月） */ : cardOn && teaserData!.top && cards[0] && !/吉/.test(cards[0].day.tier) ? `${teaserData!.out ? '离你说的' : ''}最近能${cardOpts.verb}的${teaserData!.out ? '一天' : '，更好的在后面'}` /* 标题说「有几天好日子」，头一行就得是好日子（第十二次盲测） */ : cardOn ? cardTitle(teaserData!, cardOpts, cert ? '领证' : saidW ? `适合${saidDo}` /* 「没有上幼儿园的好日子」拗口 */ : dayName(event as EventId, evL), cert && !wkOnly) + (teaserData!.top ? alsoIn(cards.slice(0, seen).map((c) => c.day.date)) : '') /* 底下列着别的月份的，说一声（盲审 s27「明天请客」、盲审三 t27m-10） */ : ''; // 下面两行就是最近的、更好的，标题不再念一遍日子
  /** 标题里「3月8日有更好的」说的那天。 */
  const laterOn = cardOn && yearGot?.laterDay && cardT.endsWith(`月${Number(yearGot.laterDay.slice(8))}日有更好的`) ? yearGot.laterDay : undefined;
  const cardSay = ((d) => (d ? `${bookTally(bookRows(d.books!.duizhao, d.books!.judged, event as EventId, doL), cert ? undefined /* 只领证：不点披麻、接亲这类嫁娶老讲究的名 */ : d.books!.judged)}。` : none || '点月历上的日子，就能看到那天的等级和怎么办。'))(cardOn && cards.length ? [teaserData!.lead, teaserData!.best].find((d) => d?.books && d.date === cards[0].day.date) : undefined);
  // 不在卡里的（看病、丧事、考试）：选了哪天就只说哪天，别的日子的话不拿来（r10-2）
  // 同一天的结论整页各说各的（2026-12-27）：上面那张卡给结论、一句为什么、几部书怎么说；月历下只留「哪天、几等、按钮」；候选列表那一行只留日期、等级、农历；下面大卡给细看的
  /** 几部说宜、几部说忌，上面那张卡已经说了的那天：依据里不再用同一句开头。 */
  const booksDay = (cardOn || soloCard) && !snap && !needKid ? [teaserData?.lead, teaserData?.best].find((d) => d?.books)?.date : undefined;
  /** 上面那张卡头两行列出来的日子。 */
  const upDays = new Set(op ? good.map((g) => g.date) : [...(cardOn ? cards.slice(0, seen).map((c) => c.day.date) : []), ...[...soloRows, ...bareRows].map((r) => r.date)].filter((d) => !SANG.has(event) /* 丧事每行都写全，同是寅日不一行有一行没有（盲审六 x51m-11） */ && !good.some((g) => g.date === d && tierOf(g) === '平'))); // 「平」的差在哪，列表里照写，不叫人回上面找（盲审六 x03m-8、x33m-M2）
  // tallied：卡上第二格已经写了几部宜几部忌，折着的只说是哪几部
  const tallied = cardOn && /部书/.test(cardSay) && cards.slice(0, seen).length < 2 && !!(teaserData!.top || yearGot || !yearAsk);
  const booksSay = () => ((d) => d && !snap && !needKid && (cardOn || !selected || d.date === selected) && ((rows) => <p className="alm-why-note pick-books-say">{tidy(((x) => x && `${md(d.date).replace(/（.*$/, '')}：${x}` /* 上面已数过、又没有书说忌的，不留一个空的「8月25日：」（盲审三 t04f-8） */)(`${tallied ? ((ys) => (ys.length ? `说可以的是${ys.map((r) => r.name).join('')}。` : '') /* 标题问的是几部书，点开就写是哪几部（盲审六 x34m-9） */)(rows.filter((r) => r.says === 'yes')) : `${bookTally(rows, cert ? undefined : d.books!.judged)}。`}${bookNos(rows) ? `${bookNos(rows)}。` : ''}`))}<button type="button" className="dj-inline" onClick={() => { showDay(d.date); toBooks(); }}><span>{withGo('每部书怎么说')}</span></button></p>)(bookRows(d.books!.duizhao, d.books!.judged, event as EventId, doL)))(((ds) => ds.find((d) => d.date === cards[0]?.day.date) ?? ds[0])([teaserData?.lead, teaserData?.best].flatMap((d) => (d?.books ? [d] : []))));
  /** 有几部书数的不是卡上头一天：先给头一天的去处，问的就是它（盲审七 y34f-8） */
  const askFirst = cardOn && !snap && !needKid && cards[0] && booksDay && booksDay !== cards[0].day.date ? <p><button type="button" className="dj-inline" onClick={() => showDay(cards[0].day.date)}>{withGo(`${md(cards[0].day.date).replace(/（.*$/, '')}为什么是「${cards[0].day.tier}」`)}</button></p> : null;
  const dayBooks = [teaserData?.lead, teaserData?.best].find((d) => d?.books && d.date === selected)?.books;
  const dayBtn = (d: string, say = `${nextYr(d)}${md(d)}`) => <button key={d} type="button" className="alm-teaser-day" onClick={() => showDay(d)}>{say}</button>;
  const noneIn = tNone && !snap && !needKid ? `（${tNone}）` : '';
  // 没有好日子时的按钮去哪个月：最近的好日子那个月；就在这个月的（只剩「平」）给下个月（第十一轮 p13-N7、r15-10：原来会给「看本月」）
  const yearMonths = yearGot?.months?.map((x) => <button key={x} type="button" className="dj-inline" onClick={() => goMonth(x)}>{ym(x)}<span className="go" aria-hidden="true"> ›</span></button>); // 哪几个月有，点了就翻过去（盲审六 x04f-7）
  // 婚床只挑婚礼前一个月里的：月底到了婚礼那个月，往回看头一个月，不带人翻到婚礼以后（盲审七 y03m-6）
  const nextTo = wedBed && month === wedBed.to.slice(0, 7) && wedBed.from.slice(0, 7) < month ? wedBed.from.slice(0, 7) : ((d) => (d && d.slice(0, 7) !== month ? d.slice(0, 7) : shiftMonth(month, 1)))(teaserData?.year?.near?.date ?? teaserData?.year?.firstTop ?? teaserData?.year?.first ?? teaserData?.year?.next?.date);
  // 跳过了哪个月，说一声那个月也没有（盲审七 y32f-13）
  const nextGap = nextTo > shiftMonth(month, 1) && (teaserData?.year?.firstTop ?? '') >= nextTo ? tidy(`${nextTo === shiftMonth(month, 2) ? `${Number(shiftMonth(month, 1).slice(5))}月` : '中间几个月'}也没有${goodWord}，`) : '';
  // 宝宝的事只在满月、百日前后办，隔太久的周末不提
  const nextWk = !!teaserNow && lackWk(teaserNow) && !snap && !yearGot?.before /* 快过年的出行，年前年后两天已经够了 */ ? ((d) => (d && (!KID_EVENTS.has(event) || d.date.slice(0, 7) <= shiftMonth(month, 1)) ? d : undefined))(yearGot?.weekend) : undefined;
  const previewKind = event !== 'all' && URGENT_SANG.has(event) && (!teaserData || teaserData.sang?.length)
    ? 'dates' : needKid && !snap ? 'child' : event !== 'all' && !exam && !rowCard(event) ? 'plain' : undefined;
  // 丧葬类在预告下方只有一行说明，按实际换行占位，确认免费后才可见、可操作。
  // 第十轮 p19-7：直接开丧事日课（家用），过世的日子、生日、坟的朝向、点选的出殡日带过去；有没定稿的就接着那一份
  const goSang = async () => {
    const p = await import('../domain/pro');
    const old = p.loadCommissions().find((c) => c.type === 'sangshi' && c.home && !c.finals.length);
    const c = { ...(old ?? { ...p.newCommission('sangshi', todayStr.slice(0, 7)), home: true, jiaAuto: 'pick' }) };
    if (zqDeath && !c.death) c.death = zqDeath;
    if (wangBirth && !c.wangBirth) Object.assign(c, { wangBirth, wangRole: '亡者' });
    if (fen && !c.fen?.shan) c.fen = { shan: fen, jian: p.SHAN_JIAN[fen] ? p.ZHENG_XIANG : '' };
    if (event === 'chubin' && selected && fixedDays.includes(selected) /* 只是点开看看的不算定了，也不换掉单子里定好的（盲审四 v09m-2） */) c.choices = { ...c.choices, chubin: { ...c.choices.chubin, date: selected } };
    if (p.saveCommission(c)) location.hash = `#/pro?c=${c.id}`;
    else saidNoSave();
  };
  const sangBtn = <button type="button" className="pick-share-go pick-sang-go" onClick={goSang}>{withGo('把后面几天也排好')}</button>;
  // 过世的日子（做七、丧事日课填过的）在这几天里，成服写出是哪天
  const third = zqDeath && zqDeath <= todayStr && shiftDay(zqDeath, 9) >= todayStr ? shiftDay(zqDeath, 2) : '';
  // D-0039 第 7 条：丧事不拿「开通」当答案，会员入口只在页尾留一行小字
  const sangNotice = SANG.has(event) && entitlement === 'free' && (
    <p className="alm-src pick-sang-foot">{tidy(['想看每天的依据和时辰，可以', <button key="j" type="button" className="dj-inline" onClick={() => openAccount('join')}>开通会员</button>, `。${trialSay(hasNativeBridge())}`])}</p>
  );

  // 这个月没有好日子的：最近哪天、这个月就要办哪天，结论卡都说了，月历上不再说一遍；整年、整月犯忌的原因卡里没有，照说
  const cardSaid = onCard && member && eventReady && !good.length && month >= todayStr.slice(0, 7) && !manyueLater && !kidPast && !monthSha && !shaRest && !(zang && zangYearWhy);
  // 第四轮 F-66 那句：有结论卡的收进卡里「为什么」，不在月历上再说一遍
  /** 折起来那行写里头真有的：没有几部书可看就不写「几部书怎么说」（盲审二 s06f-5） */
  const foldSay = (said: boolean) => (booksSay() ? undefined : none && !said ? '为什么' : yearGot ? (toHi ? '还有没有别的日子' : '往后一年怎么样') : '再看几句');
  /** 看病的卡头一句先说听医院的，有几天好日子写在旁边小字（盲审六 x10f-1）。 */
  const careTop = (t: string) => (event === 'qiuyi' ? { title: '医院排了哪天就哪天，别为日子拖', note: op ? '定了哪天，在月历上点那天记下。月历上标的，给不急的检查、复查看' : t } : { title: t });
  const leastSay = least && !plain && (
            <p className="alm-why-note alm-least">
              {FIXED_DAY.has(event) ? '日子还没定、能自己挑的：' : '实在要这个月办的话，'}{least.year ? squeeze(`${zang ? '这座坟' : placeLabel || '我家'}${sayPage('今年犯')}了整年的忌（${least.year}），这个月都不太好；`) : ''}{tuiZang.length ? '离今天最近、退一步可用的是' : event === 'qiusi' ? '相对好一点的是' : '凶得最轻的是'}
              <button type="button" data-lv={tierOf(least.d)} onClick={() => goDate(least.d.date)}>{md(least.d.date).replace(/）$/, `${event === 'qiusi' ? '' : `，${tierOf(least.d)}`}）`)}</button>
              {/* 第五轮 F-89：退一步的日子碰上春节、假日，写出来 */}
              {/^正月初[一二三四五六七]$/.test(least.d.lunarLabel) ? `（${least.d.lunarLabel}，${nianOff() ? '春节假期，工人多半放假' : '还在过年'}）` : hol(least.d.date) && !hol(least.d.date)!.work ? `（${hol(least.d.date)!.name}放假）` : ''}
              {leastHour ? `，时辰挑${hourLabel(leastHour)}` : ''}
              {/* 第六轮 F-05：日子定死的事凶神名不放第一屏（点日子看详情） */}
              {tidy(least.why && !FIXED_DAY.has(event) ? `；这天的不利：${least.why}。` : '。', 1)}
            </p>
  );
  const toolsOn = marking && !plain && (asMember && !eventReady && !eventData.error && !needCouple /* 还在查的先占好这一行，点不动 */ || member && eventReady && !filteredEmpty && (good.length > 0 || cardSaid));
  const wide = useWide();
  const layoutBtn = <button type="button" className="pick-layout" onClick={() => { setListView(!listView); try { if (listView) localStorage.removeItem('huangli.callist'); else localStorage.setItem('huangli.callist', '1'); } catch { /* 存不下就只管这一回 */ } }}>{listView ? '换回月历' : '换成列表'}</button>;
  const folded = event !== 'all' && !pickerOpen, twoCol = wide && folded;
  // 宜忌、账号和搜索结果先后到达时，复用不含个人判断的日期格。会员择日中
  // 的升降理由依赖家庭资料，逐次生成；点击统一由外层处理，始终使用最新选日状态。
  // 第十轮复测 p02-N2：本月已经过去的整周先收起，第一眼就是这一周（第十一轮 r31-2：电脑上也收）；没选事、还没填新人的月历也一样
  const foldTo = ((d) => (!earlier && month === todayStr.slice(0, 7) && !(selected && selected.startsWith(month) && selected < d) && d > `${month}-01` && (event !== 'all' || listView || shiftDay(d, 7).startsWith(month)) /* 只翻月历、又到了最后一周的：收起来只剩一行，摊开整月（盲审 s02、s22） */ ? d : ''))(listView ? todayStr /* 列表一天一行，过了的都先收起 */ : shiftDay(todayStr, -((weekday(todayStr) + 6) % 7)));
  /** 农历那一行；初一写成「腊月初一」（第十一轮 r05-3：只写「腊月」，找不到初一），格子窄，月历上只写「初一」。 */
  const mineKey = event === 'all' && !snap ? comingDates(todayStr).map((x) => x.date + x.name).join() : '';
  const myDays = useRemote(event === 'all' && !snap ? `own:${todayStr}:${mineKey}:${JSON.stringify(jia)}` : null, () => import('../services/homePlan').then((h) => h.ownDates(todayStr))).data?.filter((x) => x.date.startsWith(month) && x.date >= todayStr) /* 过了的都不列：生日没了、体检还在，像漏记（盲审四 v26m-L5） */;
  const ownOf = (d: string) => myDays?.filter((x) => x.date === d).map((x) => x.name).join('、');
  const subOf = (c: Cell) => (c.subKind === 'month' ? `${c.sub}初一` : c.sub);
  // 先放着、还没定的那天也圈出来（r14-I）
  const held = heldDates(todayStr).filter((x) => x.event === event && (x.name === '领证') === cert).map((x) => x.date);
  const kidGo = dingShift && !dingOk ? (member ? good : cards.map((c) => c.day)).map((d) => d.date).filter((d) => d >= manyueFrom!).sort()[0] /* 这个月里还没有的不指日子，去满月那个月看 */ : kidFrom;
  // 满月那天自己就不合适的，按钮不领人去那天，去卡上头一天（盲审七 y02f-6）
  const kidTop = kidGo && kidGo === kidFrom && cards[0] && /吉/.test(cards[0].day.tier) && cards.every((c) => c.day.date > kidFrom) ? cards[0].day : undefined;
  const daySaid = (c: Cell) => tidyUser(`${md(c.date)}：${ownOf(c.date) ? `${ownOf(c.date)}。` : ''}${c.baishi ? '大事另挑日子，平常的事照做' : c.huangdao ? (c.soft ? '黄道日，能办的事不多' : '黄道日，有几件事合适办' /* 出行、开业、搬家都凶的黄道日一年有四十来天，不说「多半合适」 */) : '平常日子'}。`);
  const renderDays = () => cells.filter((c) => c.date >= foldTo).map((c0) => {
    const c = plain ? { ...c0, judged: null } : c0;
    // 已经过去的日子淡显、不标吉凶（AI 用户 n4；第三轮 F-17：没选事、没填生肖时也淡显）
    // 还没出生的日子也不标吉凶（第四轮 F-37）
    // 满月酒、剃胎头：满月前的日子灰掉、标「还没满月」（D-0021 第 15 点，F-05）；格子里写「未满月」（第五轮 F-105：四个字在手机上挤成一串），读屏仍念「还没满月」
    const early = !!kidShow && c.date >= todayStr && c.date < kidShow;
    const dingDay = dingOk && c.date === dingShift;
    const past = c.date < todayStr || (!!bornOn && c.date < bornOn) || early || c.date < (quiet && !nurse && (!cut || cutQ) ? '' : start || restTo) /* 还轮不到的，页头没算，格子也不盖章；已经定了的只是翻着看，照标（页头那句「从哪天列起」这时不出，一整月空着没头没尾） */;
    const lv = c.judged && !past && !((ONLY_GOOD.has(event) || (calm && c.date === selected && !badNow) || (event === 'chuxing' && !!niangName(saidW, lunarMd(c.date)))) && !isGood(c.judged)) /* 看病、日子改不了的不盖凶章（D-0042）；自己挑的照标 */ ? tierOf(c.judged) : undefined;
    const h = hol(c.date); // 月头月尾借来的日子也标（第四轮 O-09：12 月页上 1 月 1 日没标「休」）
    // 第九轮 iOS 终版（出行、开业 1/5）：页顶说「白天没有能用的时辰，不列」的那天，格子不再套「可以考虑」的虚线框
    const noHr = !!c.judged && !past && isGood(c.judged) && !canUse(event, c.judged);
    const ok = !!c.judged && !past && isGood(c.judged) && !noHr;
    // fix14 K12 补（k23）：清明、冬至、初一十五这类按节令照常办的日子，不盖凶章、不画 ✕，印「节令」（等级照存，点开看另外择日的等级）
    const jie = !!lv && !ok && !past && !!c.judged && !!fixedDay(c.judged.cautions);
    // 第五轮 F-14：填了「我家」升、降了一等的，格子角上标 ↑↓
    const mv = lv && zhu ? jiaMove(c.judged!) : 0;
    // 免费：预告里点了名的几天都盖章（第十轮 p21-11；第十一轮：可以考虑的几天、上班日也盖）
    const stamp = marking && !plain && !lv && !early && c.inMonth ? stamps.find((d) => d.date === c.date) : undefined;
    const cls = [
      'alm-cell',
      c.inMonth ? '' : 'is-out',
      past ? 'is-past' : '',
      c.weekend ? 'is-weekend' : '',
      c.date === todayStr ? 'is-today' : '',
      c.date === selected ? 'is-sel' : '',
      ringed.includes(c.date) ? 'is-mine is-tick' : marking && fixedDays.includes(c.date) ? 'is-set' /* 定好的用菱形，和没选事的大日历同一个记号；粗框只留给正在看的（盲审七 y41f-1） */ : held.includes(c.date) ? 'is-mine is-held' : '', // 圈的打勾、先放着的虚线、正看的实线，三样分得开（盲审七 y33f-1）
      noHr || !c.inMonth /* 邻月的不盖章，也不留个空框 */ ? '' : (lv ?? stamp?.tier) === '上吉' ? 'lv-top' : stamp ? 'lv-yi' : ok ? 'lv-yi' : jie ? '' : lv === '大凶' ? 'lv-ji lv-dx' : lv ? 'lv-ji' : '',
    ].join(' ');
    return (
      <button key={c.date} data-date={c.date} type="button" className={cls} disabled={c.date > MAX_DAY || c.date < MIN_DAY} tabIndex={c.date === tabDate ? 0 : -1} aria-label={`${c.inMonth ? '' : `${Number(c.date.slice(5, 7))}月`}${c.day}日 周${WEEK[c.weekday]} ${subOf(c)}${c.date === todayStr ? ' 今天' : ''}${h ? (h.work ? ' 调休上班' : ' 放假') : '' /* 放进名字里，不靠补充说明（盲审六 x20m-8） */}${marking && fixedDays.includes(c.date) ? ' 已定' : ''}${ownOf(c.date) ? ` 你的日子：${ownOf(c.date)}` : ''}${early ? '' : noHr ? ' 平，白天没有能用的时辰' : jie ? ' 照习俗当天办' : lv ? ` ${lv}` : stamp ? ` ${stamp.tier}` : !marking && !past && (fetchedSame || localCalendar) ? (c.baishi ? ' 大事另挑' : c.huangdao ? (c.soft ? ' 黄道，但能办的事不多' : ' 黄道') : '') /* 小点只有颜色，念出来（盲审二 s20f-M4） */ : ''}`} aria-description={`${c.date.slice(0, 4)}年${lv ? (jie ? ` 节令，照习俗当天办（另外择日的：${lv}）` : mv ? `，这天${moveWhy(c.judged!)}` /* 不念成「2027年和你的出生年相冲」（盲审七 y20m-4） */ : '') : '' /* 名字里念过的日子、星期、等级、今天，不再念一遍 */}${h ? ` ${holMod!.holidayLine(h, holRegion as HolidayRegion)}` : ''}${early ? (event === 'bairi' ? ' 还没到百日' : ' 还没满月') : past ? ' 已过' : dingDay ? ' 满月逢丁，按古书前移一日' : c.date === bairi ? ` ${kidName}百日` : ''}${c.jq ? ` ${c.jq}` : ''}${held.includes(c.date) ? ' 先放着的' : ringed.includes(c.date) ? ' 你圈的，那天有空' : ''}`} aria-pressed={mineOn ? mine.includes(c.date) : c.date === selected} aria-current={c.date === todayStr ? 'date' : undefined} title={h ? (h.work ? '调休上班' : `${h.name}（放假）`) : undefined}>
        {(ownOf(c.date) || (marking && fixedDays.includes(c.date) && !ringed.includes(c.date))) && <i className={`alm-own${past ? ' is-past' : ''}`} aria-hidden="true" />}
        {/* 第六轮 R-07：只在部分州放的，「休」画虚框，图例写明 */}
        {h && <i className={`alm-hol${h.work ? ' is-work' : ''}${holMod?.partialHoliday(h) ? ' is-part' : ''}`} aria-hidden="true">{h.work ? '班' : '休'}</i>}
        {marking && mv !== 0 && <i className={`alm-mv ${mv > 0 ? 'is-up' : 'is-down'}`} aria-hidden="true">{mv > 0 ? '↑' : '↓'}</i>}
        <b>{c.day}</b>
        {listView && <span>周{WEEK[c.weekday]}</span>}
        {/* 第六轮 O-08：选了标哪里的假日，当地的节日（圣诞节等）没有中式节日、节气时也写进格子，和元旦一视同仁 */}
        <small data-three={early || dingDay || (!listView && c.subKind !== 'month' && c.sub.length > 2) || (!c.subKind && !!westHol(h) && holMod!.holidayShort(h!).length) || undefined} className={early ? 'is-early' : c.subKind ? `is-${c.subKind}` : westHol(h) ? 'is-fest' : c.sub === '十五' ? 'is-wang' /* 第十轮 p20-10：初一（写月名）、十五描粗，拜神上香的一眼找得到 */ : ''}>{tidy(marking && fixedDays.includes(c.date) ? '已定' : early ? `未${kidMark}` : dingDay ? '可先剃' /* 第十轮回归 g1：四个字比格子宽，和「未满月」一样三个字 */ : c.date === bairi ? '百日' : !c.subKind && westHol(h) ? holMod!.holidayShort(h!) : c.subKind === 'month' && !listView ? '初一' : `${subOf(c)}${listView && ownOf(c.date) ? `，${ownOf(c.date)}` : '' /* 一行一天，写得下是谁（盲审六 x13m） */}`)}</small>
        {listView && lv ? <em className="seal alm-row-lv" data-lv={jie || noHr ? '平' : lv}>{jie ? '节令' : noHr ? '没吉时' : lv}</em> : marking && lv && c.inMonth ? noHr ? <em className="seal is-nohr" data-lv="平" aria-hidden="true">没吉时</em> /* 第十轮 p16-3、p06-7：平但白天没有能用的时辰，单独记号，不空着像凶日 */ : ok ? <em className="seal" data-lv={lv}>{lv}</em> : jie ? <em className="seal is-jie" data-lv="平" aria-hidden="true">节令</em> : <em className="seal-x" aria-hidden="true">{lv}</em> /* 第十一轮 r02-6、r40-9：小红点、✕ 看不懂也看不清，直接写字 */ : !marking && !past && (fetchedSame || localCalendar) && <i className={c.baishi ? 'dot is-ji' : c.huangdao ? `dot is-yi${c.soft ? ' is-soft' : ''}` : 'dot'} />}
        {/* 设计复审 g1-A4：免费选了事，月历上一个记号都没有，预告里说的那天也找不到——给预告里的那天盖同样的印 */}
        {stamp && <em className="seal" data-lv={stamp.tier} aria-hidden="true">{stamp.tier}</em>}
      </button>
    );
  });
  const publicDays = useMemo(() => eventReady ? null : renderDays(), [
    eventReady, cells, listView, selected, tabDate, todayStr, event, marking, member,
    holMod, holRegion, localCalendar, fetchedSame, kidShow, bornOn, bairi, kidName, dingOk, badNow, myDays?.map((x) => x.date).join(),
    snap, needKid, teaserData, titouLead, allMarked, foldTo, calm, plain, held.join(),
  ]);
  // 放在所有 hook 之后：点进来才换成这两种页面的，hook 数不能变
  // 刷新（地址里的 zq 已收掉）、从月历点到做七那天的，也是这一页：日子是定的，不让人再「定」、不推别的日子（N26f-4）；没点过、默认停到的那天不算
  // 还没读出来、专页那块还没到的那一下：占位直接放在正文底下，留着整页的高，页脚不先顶上来再被推下去
  if (fixedWait && !pickerOpen) return <Opening name={evL} />;
  // 不进月历的几页（做七、忌日、辞职、年后开工）的抬头，和别的事一样：左边叫什么，右边「更换事项」
  const ownHead = (name: string) => <div className="alm-pick is-folded" style={{ gridArea: 'head' }}><p className="alm-picked"><span aria-hidden="true" /* 读屏念上面那个 h1，不念两遍 */><b>{tidyUser(name)}</b></span><button type="button" onClick={() => setPickerOpen(true)}>更换事项</button></p></div>;
  const zqHere = !selected || pickerOpen ? null : event === 'jisi' && zqFix0?.date === selected ? zqFix0 : tapped.current !== selected ? null : (event === 'jisi' ? zqDay(selected) : null) ?? (fixedHome ? { date: selected, label: fixedHome } : null) /* 家里记的忌日，祭祀、扫墓都一样 */;
  if (zqHere) return qi.Component ? (
    <div className="alm-page">
      <h1 className="sr">{zqHere.label}</h1>
      {ownHead(zqHere.label)}
      <qi.Component label={zqHere.label} date={zqHere.date} today={todayStr} />
    </div>
  ) : qi.error ?? <Opening name={zqHere.label} />;
  if (own && !pickerOpen) return (
    <div className="alm-page">
      <h1 className="sr">{own}</h1>
      {ownHead(own)}
      <Suspense fallback={<Opening name={own} />}><OwnDays name={own} today={todayStr} calDay={cal0?.date} span={span} off={off} miss={miss} /></Suspense>
    </div>
  );
  // 没满 18 岁的打开求子、拿没成年的人订婚结婚：和合婚一样拦下，不推日子（盲审七 y14f-3）
  const teen = (b?: string) => !!b && `${Number(b.slice(0, 4)) + 18}${b.slice(4)}` > todayStr;
  if (!snap && !li && !pickerOpen && (event === 'qiusi' ? teen(meBirth(jia)) : COUPLE_EVENTS.has(event) && jia.engaged && (teen(jia.birth) || teen(jia.nvBirth)))) return (
    <div className="alm-page">
      <h1 className="sr">{evL}</h1>
      {ownHead(evL)}
      <p className="alm-state">{tidy(`还没满 18 岁，${evL}等成年以后再看。心里有事、害怕的，告诉一个信得过的大人。`)}</p>
    </div>
  );
  if (agePending) return (
    <div className="alm-page">
      <h1 className="sr">选日子</h1>
      {ageRules.error ? <p className="alm-state is-error" role="alert">暂时无法核对做寿材的生年规则，请联网后重试。<button type="button" onClick={() => location.reload()}>重试</button>　<a href="#/pick">更换事项</a></p>
        : <p className="alm-state" role="status">正在核对做寿材的生年规则…</p>}
    </div>
  );
  // 考试、面试：没定以前先问哪天（页面最上面一张卡），能自己挑的点开了才像别的事一样盖印、列好日子
  const askLeft = ((n) => n < 0 ? '这天已经过了' : `${n > 1 ? `还有 ${n} 天` : n ? '就是明天' : '就是今天'}，照${ting ? '定好的时间' : '常'}去${mian || ting ? '' : '考'}`)(selected ? daysTo(selected, todayStr) : 0);
  const askWhich = fixAsk && !calm && !doneOne && (askDay || (member ? eventReady : entitlement === 'free' || (entitlement === 'checking' && !previousMember) /* 核对会员的那一下也先摆着，不等核完再把月历推下去 */)) && <WhichDay ask={ting ? fixAsk[0] : askDay ? (mian ? `哪天${mianW}？` : '哪天考？') : carSay ? '哪天提车？' : fixAsk[0]} act={carSay ? '提车' : fixAsk[1]} value={tapped.current && tapped.current === selected && !swapWait ? selected! : ''} min={todayStr} max={MAX_DAY} go={member && !askDay ? showDay : goDate /* 免费的答话就在框下面，不滑走 */} found={swapWait || (cardOn && fixFound?.kind === 'week') /* 还没填哪天的，卡上已给最近能办的，不另说一天 */ ? undefined : fixFound} picked={fixPick ?? undefined} loadKey={`${event}:${zhuKey(zhu)}`} load={basisAt} hour={event === 'qiuyi' || ting ? undefined : bestHourOf} extra={cardOn ? undefined /* 上面那张卡列着年前、年后各一天 */ : springSay} still={askDay ? askLeft : goSay()} free={askDay ? `${askLeft}。` /* 先答这一句，钟点到了再接上 */ : member || !(goSay() || previewTier) ? undefined : `${hitSay(goSay(previewTier)) || `${previewTier}${swap ? `，最近${swap.tier === '平' ? '能办的' : '的好日子'}是${nearMd(swap.date)}${swap.tier ? `，${swap.tier}` : ''}` : /凶/.test(previewTier!) ? '，能挪的另挑一天' : '，可以签'}`}。${fewLine}` /* 名单只认 goAnyway（D-0039）：签约直接写等级和另挑哪天 */} />;
  /** 问的正好是周末、放假那天去领证：先说民政局开不开 */
  const certTip = (d: string) => regAway && cert ? (officeDay(d) ? '' : '周末、假日办不办，先问当地登记处') : (!cert ? '' : hol(d)?.work ? '周末调休上班，民政局开不开，先打电话问一声' : officeDay(d) ? '' : '民政局多半不上班，先打电话问一声');
  /** 哪天好：结论卡，免费、会员同一张。 */
  const answer = <>
        {evOn && entitlement === 'checking' && !asMember && !quiet && !plain && !needCouple && !needKid && (
          <>
            <p className={reservePreview ? 'alm-teaser is-waiting' : 'pick-summary-space'} role="status">
              {tidy(["正在确认会员资格，好了就标出", evL, "的日子，不用重新选。"])}
            </p>
          </>
        )}
        {evOn && entitlement === 'error' && (
          <p className="alm-state is-error" role="alert">
            {/* 没开会员的看不懂「会员资格」（r08-N7）；日历也没取到的一起说、一起重试 */}{monthData.error && !fetchedSame ? '没连上网，哪天好还标不出来；农历、节气照画。' : '刚才没连上，先看免费的；开过会员的，点重试。'}<button type="button" onClick={() => { onRetryEntitlement(); setRetry((r) => r + 1); retryAll(); }}>重试</button>
          </p>
        )}
        {evOn && asMember && !member && !quiet && !plain && !needKid && !needCouple /* 还没选新人，没有哪天可看：摆了又撤，底下跳一截 */ && !pickerOpen && <p className="alm-teaser is-waiting" role="status">{tidy(`正在看${evL}哪天好…`)}</p>}
        {evOn && !quiet && (entitlement === 'free' || member) && (
          <>
            {!teaserData && teaserKey && !teaser.error && !(needKid && !snap) && <p className="alm-teaser is-waiting" role="status" style={{ minHeight: sumH.current || undefined }}>{tidy(["正在查 ", m, " 月", evL, "的日期…"])}</p>}
            {/* 第十一轮：一眼能挑的两三行。第一行是等级最高里最早的一天；「本月最好的一天」（会员页、按月页同一天）不是它的，紧跟着列 */}
            {event === 'kaiye' && !snap && !pickerOpen && ((a, b) => (span ? span.from <= b && span.to >= a : month === a.slice(0, 7) || month === b.slice(0, 7)) && b >= todayStr && <p className="alm-teaser is-flat">{tidy(`老店年后开门，照习俗开工就好：正月初四到初八（${dayLabel(a)}到${dayLabel(b)}），点那天看几点开门。下面是新店头一次开张的。`)}</p>)(...([4, 8].map((d) => lunarToSolar(Number((span?.from ?? month).slice(0, 4)), 1, d)) as [string, string])) /* 问「初几开工」的，头一句先答这个（盲审六 x17m-1） */}
            {(off || miss || (hours && !needCouple && (teaserData || !hrOn) /* 还没算出来，别只剩「都看」两个字 */ && !(out && span && span.from === span.to))) && !needKid && !pickerOpen && <p className="alm-teaser is-flat" role="status">{tidy([
              off ? `你说${off.say}：${needCouple && span && span.from === span.to && /^属/.test(off.say) ? `${md(span.from).replace(/（.*/, '')}${off.ok(span.from) ? '不冲' : '正冲'}${off.say.slice(1)}` : needCouple ? '先选好新人的生肖，就照这个挑' : off.list}。` : '',
              hours ? (!hrOn ? exam && /点/.test(hours.say) ? `${hours.say}是约好的，照那个时间去就行。` : `「${hours.say}」没按上：${exam ? '几点由不得自己挑' : '这件事只挑日子，钟点照你方便'}。` : !teaserData ? '' : inHr ? `下面的日子，${hours.say}都有能用的钟点。` : out ? (span && span.from === span.to ? '' /* 紧跟着就答他问的那天 */ : `下面的日子没按「${hours.say}」挑。`) : `${spanOn ? `${spanOn.say}里，` : ''}${hours.say}没有能用的钟点，下面是别的钟点能办的。`) : '',
              miss && noSuchDay(miss, todayStr) ? `${noSuchDay(miss, todayStr)}，没有「${miss}」这一天${span ? `，先看${span.say}的` : ''}。` : miss ? (/(?:提[前早]|往[前后]|推|延|[早晚前]).*(?:天|周末?|月|礼拜.?|星期.?)$/.test(miss) ? `「${miss}」要先知道正日子是几号：搜的那句里添上几月几号，就替你算。下面的日子没管这一条。` : /^[^\d月周号]{2,}[前后]$/.test(miss) ? `「${miss}」是几号${miss.slice(-1)}，这里不知道：搜的那句里写上几月几号${miss.slice(-1)}，就替你算。下面的日子没管这一条。` : `「${miss}」按不上，下面的日子没管这一条。`) : '',
            ].join(''))} {(off || hours) && !exam && <button type="button" className="dj-inline" onClick={() => { setOff(null); setHours(null); setMiss(''); setAutoPick('month'); }}>都看</button>}</p>}
            {!span && needCouple && cert && !pickerOpen && !calm && <WedNear from={month > todayStr.slice(0, 7) ? `${month}-01` : todayStr} ok={(d) => officeDay(d) && !yearEnd('jiaqu', d) /* 除夕到初三不先推，和填了生肖那份一样（盲审七 y17f-3） */} area={`${holRegion}${!!fullHolidays}`} go={showDay} />}
            {span && needCouple && !pickerOpen && (span.from === span.to || (span.days && span.days.length <= 6) ? <WedSay dates={span.days ?? [span.from]} tip={certTip} cert={cert} /> : <p className="alm-teaser is-flat" role="status">{tidy(((d) => `你问的${span.say}${span.days ? '' : `（${d(span.from)}到${d(span.to)}）`}：先选好新人的生肖，只知道一方也行，就告诉你哪天好。`)((d: string) => md(d).replace(/（.*/, '')))}</p>)}
            {span && !pickerOpen && ((d) => d && d < span.from && <p className="alm-teaser is-flat" role="status">{tidy(`「${span.say}」按正月${span.say}看；腊月${span.say}是`)}<button type="button" className="dj-inline" onClick={() => showDay(d)}>{withGo(md(d))}</button></p>)(/^初.$/.test(span.say) && askSpan(`正月${span.say}`, todayStr)?.from === span.from ? askSpan(`腊月${span.say}`, todayStr)?.from : undefined) /* 只说「初八」：离得更近的腊月那天也说一声（盲审 s27） */}
            {span && !hop?.farm && (!exam || (span.from !== span.to && !ting)) && !needCouple && !pickerOpen && <SpanSay span={span} cert={cert} item={{ e: event as EventId, couple, zhu }} loadKey={`${event}:${coupleKey(couple)}:${zhuKey(zhu)}`} doL={mian ? '面试' : doL} zang={zang} ok={(d) => (!(atWin || exam) || officeDay(d) || (exam && !ting && !!span.days && span.days.length < 7) /* 雅思报哪一场，多在周六：点了名的照答 */) && (!off || off.ok(d)) && (!inHr || !d.startsWith(month) || inHr.includes(d))} none={off && !cert && !exam ? '都在你要避开的那几天里' : undefined} clash={off && /^属/.test(off.say) ? off.say : undefined} out={spanOn ? teaserData?.out : hop?.to === month ? hop.out : undefined} rest={month > span.from.slice(0, 7) && !(hop?.to === month && hop.out)} first={spanOn && !out ? (cards[0]?.day ?? soloRows[0] ?? bareRows[0] ?? teaserData?.best)?.date : undefined} tip={certTip(span.from) || (saidKid && span.from !== saidKid.day ? `孩子${kidMark}是${md(saidKid.day)}，${span.from < saidKid.day ? '早' : '晚'}几天办也行` : undefined)} avoid={(d) => !!avoidOf(d) || !!skipP?.includes(d)} warn={(d) => [...warnOf(d), ...((event === 'qiyue' || event === 'maifang') && hol(d.date) && !hol(d.date)!.work ? [`${hol(d.date)!.name}放假，先问开不开门`] : [])]} name={(span.from === span.to && dragonOn(span.from)) || saidW} turn={(d) => { spanBest.current = d; if (d.startsWith(month)) return void ((exam || needKid) && !explicitDate.current && !autoPick && setSelected(d)); if (!mayHop.current || !span.days || spanOn && !/凶/.test(cards[0]?.day.tier ?? '凶')) return; mayHop.current = false; setMonth(d.slice(0, 7)); setSelected(null); setAutoPick('month'); }} go={showDay} />}
            {span && needKid && !pickerOpen && <p className="alm-teaser is-flat" role="status">{tidy(daysTo(span.to, span.from) < 16 ? '这是没按宝宝生日算的：填了生日，再看那时满没满日子、冲不冲孩子。' : ((d) => `你问的${span.say}${span.from === span.to ? (span.say.includes('月') ? '' : `（${d(span.from)}）`) : span.days ? '' : `（${d(span.from)}到${d(span.to)}）`}：先填宝宝哪天出生，就照这${span.from === span.to ? '天' : '几天'}看。`)((d: string) => md(d).replace(/（.*/, '')))}</p>}
            {FARM[event] && !quiet && !pickerOpen && (hop?.farm && hop.to === month ? <p className="alm-teaser is-flat" role="status">{tidy(`${evL}${farmSay}，先看${ym(month)}。`)}</p> : !FARM[event]!.includes(m) && <p className="alm-teaser is-flat" role="status">{tidy(`${evL}${farmSay}，这个月多半不是时候。`)}</p>)}
            {event === 'chuling' && !snap && <p className="alm-teaser is-flat" role="status">{tidy(`除灵多在出殡以后，有的地方等到满七、百日，照家里的规矩。${zqDeath && zqDeath <= todayStr && shiftDay(zqDeath, 48) > todayStr ? `排的七七是${md(shiftDay(zqDeath, 48))}。` : ''}`)}</p> /* 人刚走几天就荐「今天除灵」，先说一般什么时候办（盲审二 s10m-9） */}
            {sadHair && <p className="alm-teaser is-flat" role="status">{tidy(sadGo ? '回家奔丧的，接到消息就走，不用挑日子。' /* 不劝他「归忌，另挑一天」（盲审七 y51m-7） */ : '家里在办丧事，老习俗做七没完先不理发。一定要理的，再看下面的日子。')}</p>}
            {regWk && cardOn && !pickerOpen && !cards.some((c) => /吉/.test(c.day.tier) && c.day.date <= regWk.date) && <p className="alm-teaser is-flat" role="status">{tidy('周末最近的好日子：')}<button type="button" className="dj-inline" onClick={() => goDate(regWk.date)}>{withGo(`${nextYr(regWk.date)}${md(regWk.date)}，${regWk.tier}`)}</button>{tidy('，周末能不能办先问当地登记处。')}</p>}
            {hop?.to === month && !awayDay && !hop.farm && !hop.out && !needKid && !pickerOpen && <p className="alm-teaser is-flat" role="status">{tidy(kidShow && kidShow.slice(0, 7) > hop.from ? `宝宝${md(kidShow)}才${event === 'bairi' ? '满百日' : event === 'manyue' || event === 'titai' ? '满月' : '到日子'}，从${ym(kidShow.slice(0, 7))}看起${hop.to > kidShow.slice(0, 7) ? `；先看${ym(hop.to)}` : ''}。` /* 不写「都没有合适的」，日子没毛病（盲审五 w12m-5） */ : `${hidGood.some((d) => d.date >= hop.from && d.date < hop.to) ? '除了过年那几天，' /* 下面写着过年那天也好（盲审七 y50f-10） */ : ''}${ym(hop.from) /* 屏上已经翻到下个月，写「这个月」会看错（盲审三 t30f-1） */}${hop.to > shiftMonth(hop.from, 1) ? `到${ymIn(shiftMonth(hop.to, -1), hop.from)}${atWin ? '的工作日里' : ''}都` : hop.from === todayStr.slice(0, 7) ? `剩下的${atWin ? '工作日里' : '日子'}` : atWin ? '往后的工作日里' : '里' /* 「12月往后没有」读成往后都没有（盲审四 v24m-5） */}${event === 'qiuyi' || (teaserData && !teaserData.top && (!hop.flat || hop.flat.date === cards[0]?.day.date)) ? `${event === 'qiuyi' ? '老黄历上没有好的，要去照常去；能等的' /* 头一眼别以为这两天看不了病（盲审七 y26f-9） */ : '没有能办的'}，先看${ymIn(hop.to, hop.from)}` /* 那个月也没有好日子，不说「没有更合适的，先看」 */ : `${Number(/^更早的\D*(?:\d+年)?(\d+)月/.exec(cards[0]?.note ?? '')?.[1]) === Number(hop.from.slice(5)) /* 说的是翻走的那个月（盲审五 w16m-1：更早的其实在 1 月） */ ? '只有老讲究重一些的好日子' /* 下面就写着更早的上吉（盲审三 t24m-2） */ : `没有${hop.flat?.date.startsWith(hop.from) ? '更' : ''}合适的` /* 那个月一天能办的都没有，不说「更」（盲审七 y33f-19） */}，先看${ymIn(hop.to, hop.from)}`}${event === 'chuxing' ? '；近处出门、行程定了的，照常走' /* 盲审六 x02m-1 */ : cert ? '；等不及的照常去，领证是登记手续' /* 盲审六 x04f-8 */ : ''}。${hop.year ? `${hop.year}。` : ''}`)}{hop.flat && hop.flat.date !== cards[0]?.day.date /* 下面那张卡头一行就是它，不说两遍 */ && <>{tidy(event === 'qiuyi' ? '想早点的：' : '等不及的：')}<button type="button" className="dj-inline" onClick={() => showDay(hop.flat!.date) /* 直接落到那天的详情，不停在上面那张推别的天的卡（盲审三 t17m-2） */}>{tidy(`${md(hop.flat.date)}，${hop.flat.tier}`)}<span className="go" aria-hidden="true"> ›</span></button></>}</p>}
            {cardOn && (
              <PickSum shut={event === 'qiuyi'} note={toHi && hiTo.startsWith(month) && teaserData!.top ? `只数${toHi}的` /* 月历上标着 8 天，写「4 天」像数错（盲审六 x57m-2） */ : member ? '' : allMarked ? (cards.slice(0, seen).filter((c) => named.has(c.day.date)).length < teaserData!.top ? '月历上都标着' : '') : '' /* 先标几天、会员多什么，只在月历上头那一句说（F中7） */} title={cardT} good={teaserData!.top > 0 && /吉/.test(cards[0]?.day.tier ?? '') && !cardT.includes('没有') /* 标题说没有的，不给绿底 */} rows={cards.slice(0, seen).map(sumRow)} more={[...cards.slice(seen), ...left].map(sumRow)} go={showDay} say={more2 ? '另外的日子正在找…' : cardSay} foot={footNode} tail={goldBtn} none={none} fold={foldSay(cards.slice(0, seen).length < 2 && cardSay === none)}
                wait={teaserData!.top || yearGot || !yearAsk ? undefined : teaserYear.error ? <>往后的日子没查到。<button type="button" className="dj-inline" onClick={teaserYear.retry}>重试</button></> : tidy('正在往后找最近的好日子…')}
                next={!teaserData!.top && month < MAX_MONTH && !(yearGot && !yearGot.first && !yearGot.next) && <button type="button" className="pick-sum-next" onClick={() => goMonth(nextTo)}>{nextGap}看{nextTo === shiftMonth(month, 1) ? '下个月' : ym(nextTo)}<span className="go" aria-hidden="true"> ›</span></button> || !!laterOn && <button type="button" className="pick-sum-next" onClick={() => showDay(laterOn)}><span>{withGo(`看${md(laterOn).replace(/（.*$/, '')}（上吉）`)}</span></button> /* 标题说那天更好，点得到（盲审七 y34f-10、y33f-5） */} why={askFirst || booksSay() ? <>{askFirst}{booksSay()}</> : undefined}>
                {!teaserData!.top && flatDays.some((d) => d.date !== cards[0]?.day.date) /* 只有卡上那天的不再说「还有 1 天」（盲审七 y34f-9） */ && spanOn?.from !== (spanOn?.to ?? '') && <p>{tidy(`${inWord}共有 ${flatDays.length} 天可以考虑（平）${flatDays.length < 5 ? `：${flatDays.map((d) => mdOf(d.date)).join('、')}` : ''}。`)}</p>}
                {famHit && <p>{tidyUser(event === 'yanke' ? `给家里人办寿的：${famHit}，介意就挑别的日子。` : `一家人一起走的：${famHit}。冲到的那位当天稳着来，介意就挑别的日子。`)}</p>}
                {yearGot && !cutOn /* 只查了他问的那一天，数出来的「12 个月 0 天」是错的（盲审三 t06f-2） */ && !teaserData!.top && !KID_EVENTS.has(event) && !start && <p>{tidy(yearGot.top + yearGot.flat ? `${toHi || fromThis(month)}有好日子 ${yearGot.top} 天${yearGot.flat ? `，另有 ${yearGot.flat} 天可以考虑` : ''}。${yearGot.months ? (yearGot.top ? '好日子在：' : '都在：') : ''}` : `按几部古书合看，${toHi || fromThis(month)}没有宜${doL}的日子。${toHi ? '要往后挪的，点上面「先后不要紧的，都看」。' /* 不像没路了（盲审六 x05m-6） */ : ''}`)}{yearMonths}{toHi && !(yearGot.top + yearGot.flat) && month > todayStr.slice(0, 7) && <button type="button" className="dj-inline" onClick={() => goMonth(todayStr.slice(0, 7))}>{withGo('看更早的')}</button>}</p>}
                {flatMonth && <p>可以考虑的更早有，在<button type="button" className="dj-inline" onClick={() => goMonth(flatMonth)}>{ym(flatMonth)}<span className="go" aria-hidden="true"> ›</span></button></p>}
                {[...new Map([teaserData!.lead ?? teaserData!.year?.lead, teaserData!.best].flatMap((d) => (d ? [[d.date, d] as const] : []))).values()].map((d) => [d.date, moreSay(d).replace(/^但 ?/, '')] as const).filter(([d, x]) => x && !cards /* 收着的几行也在这一块里，点开都看得见（盲审七 y46f-14、y05f-8） */.some((c) => c.day.date === d && sumRow(c).say.includes(x)) /* 上面那一行说过了（盲审六 x45m-11） */).map(([d, x], i, l) => l.findIndex((q) => q[1] === x) === i && <p key={d}>{tidy(`${l.filter((q) => q[1] === x).map((q) => md(q[0])).join('、')}：${l.filter((q) => q[1] === x).length > 1 ? x.replace(/^这天和/, '都和') : x}。${l.filter((q) => q[1] === x).length > 1 ? twoDiff(teaserData!.best?.date, d) : ''}`)}</p> /* 两天一样的话并成一句，再说差在哪（盲审七 y40m-6） */)}
                {!cert && cards.filter((c) => localSj(c.day.sj)).map(({ day: d }) => <LocalSay key={d.date} day={dayLabel(d.date)} name={freeSuji(d.sj!)} />)}
                {teaserData!.best?.tsUp && <p>{tidy(`${md(teaserData!.best.tsUp.date)}是${teaserData!.best.tsUp.tier}，但当天胎神就在${event === 'anzao' ? '灶' : '床'}，家有孕妇的不先推。`)}</p>}
                {daysList}
                {leastSay}
                {previewClock && <p>{tidy(`日子和时辰都按${previewClock}算。`)}</p>}
              </PickSum>
            )}
            {teaserData && soloCard && (
              <PickSum shut={event === 'qiuyi'} fold={foldSay(false)} {...careTop(`${cutOn ? '照你说的，' : ''}${(cutOn && daysCut(month, cardOpts.cut)) /* 只数了那两天，不说成整个一月（盲审七 y32f-5） */ || (month === todayStr.slice(0, 7) ? '这个月往后' : `${m}月`)}${event === 'qiuyi' ? (teaserData.top ? `${doL}的好日子有 ${teaserData.top} 天${teaserData.flat ? `，另有 ${teaserData.flat} 天不好不坏` : ''}` : `老黄历上没有特别好的，不好不坏的有 ${teaserData.flat} 天${flatDays.length > 0 && flatDays.length <= 3 ? `：${flatDays.map((d) => md(d.date)).join('、')}${flatDays.length === 1 && hol(flatDays[0].date) && !hol(flatDays[0].date)!.work ? `，正逢${hol(flatDays[0].date)!.name.replace(/放假$/, '')}` : ''}` : ''}`) /* 「能去的有 9 天」像别的日子不能去（盲审四 v10f-6） */ : `能${doL}的有 ${teaserData.top + teaserData.flat} 天${((n) => (n && n < teaserData.top + teaserData.flat ? `，先列 ${n} 天` : ''))(soloRows.filter((r) => r.date.startsWith(month)).length)}${alsoIn(soloRows.map((r) => r.date)) /* 月历上只标得出这几天，说有 4 天像漏了（盲审 s11） */}`}`)} good={false} rows={soloRows} more={[]} go={showDay} say="" foot={footNode} tail={sangTail}
                list={teaserData.sang?.length && (event !== 'rulian' || teaserData.sang[1] <= shiftDay(todayStr, 7)) ? <div className="alm-teaser-sang">{/* 第十轮 z9-N1、p19-6：按月分行、做成小按钮，周末加标 */}{[...new Set(teaserData.sang.slice(0, 16).map((d) => d.slice(0, 7)))].map((mm) => <span key={mm} className="pick-sang"><b>{Number(mm.slice(5))}月</b>{teaserData.sang!.slice(0, 16).filter((d) => d.startsWith(mm)).map((d) => <button key={d} type="button" className={weekday(d) % 6 === 0 ? 'is-weekend' : ''} aria-label={md(d)} onClick={() => showDay(d)}>{Number(d.slice(8))}日<small>周{WEEK[weekday(d)]}</small></button>)}</span>)}</div> : daysList}
                next={!teaserData.top && !zang && month < MAX_MONTH && !(yearGot && !yearGot.first && !yearGot.next) && <button type="button" className="pick-sum-next" onClick={() => goMonth(nextTo)}>{nextGap}看{nextTo === shiftMonth(month, 1) ? '下个月' : ym(nextTo)}<span className="go" aria-hidden="true"> ›</span></button>}>
                {careFlat && !op && <p>{tidy(`这个月没有上吉或次吉的日子，能去的都是「平」：${flatSay}。`)}</p>}
                {none && <p>{tidy(none)}</p>}
                {teaserData.best!.before?.length ? <p>{tidy(`更早的日子不优先选，原因是${teaserData.best!.before.map((b) => `${md(b.date)}${/^冲/.test(b.why) ? '' : '逢'}${b.why}`).join('、')}。`)}</p> : null}
                {((x) => x && !soloRows.some((r) => r.date === teaserData.best!.date && r.say.includes(x.replace(/^但 ?/, ''))) /* 上面那行说过了 */ && <p>{tidy(`${md(teaserData.best!.date)}：${x.replace(/^但 ?/, '')}。`)}</p>)(moreSay(teaserData.best!.soon ? { ...teaserData.best!, sj: undefined } : teaserData.best!))}
                {teaserData.best!.soon && teaserData.best!.sj ? <p>{tidy(`${md(teaserData.best!.date)}逢${freeSuji(teaserData.best!.sj)}，但入殓、出殡不能等，${teaserData.best!.soon} 天内的照用。`)}</p> : null}
                {yearGot?.near && !/平/.test(yearGot.near.tier) && !teaserData.top && <p>{tidy(['最近的好日子是', dayBtn(yearGot.near.date), `，${yearGot.near.tier}。${nearOver}`])}</p>}
                {booksSay()}
                {previewClock && <p>{tidy(`日子和时辰都按${previewClock}算。`)}</p>}
              </PickSum>
            )}
            {bareCard && (
              <PickSum shut={event === 'qiuyi'} {...careTop(`${month === todayStr.slice(0, 7) ? '这个月往后' : `${m}月`}没有${event === 'rulian' ? '入殓的吉日' /* 上面刚说不用等日子，不写「没有能入殓的」（盲审四 v09m-5） */ : `${zang ? '能' : '宜'}${doL}的日子`}`)} good={false} rows={bareRows} more={[]} go={showDay} say={bareRows.length > 1 ? '' : none} foot={footNode} none={none} fold={foldSay(bareRows.length < 2)}
                wait={yearGot || !yearAsk ? undefined : teaserYear.error ? <>往后的日子没查到。<button type="button" className="dj-inline" onClick={teaserYear.retry}>重试</button></> : tidy('正在往后找最近的…')}
                next={month < MAX_MONTH && !(yearGot && !yearGot.first && !yearGot.next) && <button type="button" className="pick-sum-next" onClick={() => goMonth(nextTo)}>{nextGap}看{nextTo === shiftMonth(month, 1) ? '下个月' : ym(nextTo)}<span className="go" aria-hidden="true"> ›</span></button>}>
                {zang && teaserData!.least && event !== 'rulian' && !soonNear && <p>{tidy(URGENT_SANG.has(event) ? '日子不能等的，就按离得近的办。' : graveWait(event))}</p>}
                {yearGot && !cutOn && <p>{tidy(yearGot.top + yearGot.flat ? `${toHi || fromThis(month)}有${goodWord} ${yearGot.top} 天${yearGot.flat ? `，另有 ${yearGot.flat} 天可以考虑` : ''}。${yearGot.months ? (yearGot.top ? '好日子在：' : '都在：') : ''}` : `按几部古书合看，${toHi || fromThis(month)}没有宜${doL}的日子。${toHi ? '要往后挪的，点上面「先后不要紧的，都看」。' /* 不像没路了（盲审六 x05m-6） */ : ''}`)}{yearMonths}{toHi && !(yearGot.top + yearGot.flat) && month > todayStr.slice(0, 7) && <button type="button" className="dj-inline" onClick={() => goMonth(todayStr.slice(0, 7))}>{withGo('看更早的')}</button>}</p>}
                {flatMonth && <p>可以考虑的更早有，在<button type="button" className="dj-inline" onClick={() => goMonth(flatMonth)}>{ym(flatMonth)}<span className="go" aria-hidden="true"> ›</span></button></p>}
                {leastSay}
                {booksSay()}
              </PickSum>
            )}
            {teaserData && !cardOn && !soloCard && !bareCard && !(needKid && !snap) && event !== 'jizao' /* 日子是定的，上面已说廿三、廿四，不再推别的天（r18c-2） */ && (
              <p className={teaserData.top === 0 || zang ? 'alm-teaser is-flat' /* 第十轮 p32-3、z9-N2：没有好日子的、丧事的，不用绿框 */ : 'alm-teaser'} role="status">
                {teaserData.top + teaserData.flat > 0 ? (
                  <>
                    {y}年{m}月{month === todayStr.slice(0, 7) ? '余下的日子' : ''}，{doL}{atWin ? '，工作日里' : ''}有{teaserData.top > 0 && <>{goodWord} <b>{tidy(teaserData.top)}</b> 天</>}{teaserData.flat > 0 && `${teaserData.top ? '，另有 ' : ' '}${teaserData.flat} 天可考虑`}{teaserData.top && !snap && event !== 'qiuyi' && (teaserData.days?.length ?? 9) < 4 ? tidy(['（', ...teaserData.days!.flatMap((d, i) => [i ? '、' : '', dayBtn(d.date, dayLabel(d.date))]), '）']) : ''}。
                    {/* 第五轮 E-05、E-17：从分享链接进来，不在这里推另一天（和顶上分享的那天打架） */}
                    {/* 第六轮 F-81（D-0023 第 15 点）：满月酒、剃胎头没填孩子生日，不给通用的最好一天，先请填生日 */}
                  </>
                ) : teaserData.year && teaserData.year.top + teaserData.year.flat > 0 ? (
                  // 本月 0 天不劝退：说从这个月起 12 个月里有几天、最近的在哪个月（第三轮 D-02）
                  <>{y}年{m}月{month === todayStr.slice(0, 7) ? '余下的日子' /* 第八轮 X3-1（k12） */ : ''}没有{zang ? '能用来' : '宜'}{doL}的{zang ? '日子' : goodWord}{noneIn}{KID_BANQUET.has(event) && event !== 'yanke' || event === 'titai' ? '' /* 第十轮 p15-5：宝宝的事只在满月、百日前后办，不报全年天数 */ : <>；{fromThis(month)}有{goodWord} <b>{tidy(teaserData.year.top)}</b> 天{teaserData.year.flat > 0 && `，另有 ${teaserData.year.flat} 天可以考虑`}</>}{((n) => (n ? <>，{zang ? '最近可用的一天' : n.tier === '平' ? '最近可以考虑的' : '最近的好日子'}是<span className="alm-nw"><button type="button" className="alm-teaser-day" onClick={() => showDay(n.date)}>{nextYr(n.date)}{md(n.date)}</button>，{n.tier}</span>{n.late && `，但${bjLocal(n.late, n.date)}`}{n.qm !== undefined && tidy(`；${qingSay(n.qm, n.date.slice(0, 4))}`)}</> : zang ? yearFirst(teaserData.year!).replace('好日子', goodWord) : yearFirst(teaserData.year!)))(teaserData.year.near)}。{flatMonth && <>可以考虑的更早有，在{ym(flatMonth)}。</>}</>
                ) : yearAsk && !yearGot ? (
                  <>{y}年{m}月{month === todayStr.slice(0, 7) ? '余下的日子' : ''}没有{zang ? '能用来' : '宜'}{doL}的{zang ? '日子' : goodWord}{noneIn}。{teaserYear.error ? <>往后的日子没查到。<button type="button" onClick={teaserYear.retry}>重试</button></> : '正在往后找最近的…'}</>
                ) : (
                  // 第五轮 D-28：一天都没有时直说没有，不写「很少」
                  <>按几部古书合看，{toHi || fromThis(month)}没有宜{doL}的日子{noneIn}。{teaserData.year?.next && <>最早能办的一天要到<span className="alm-nw">{dayBtn(teaserData.year.next.date)}，{teaserData.year.next.tier}</span>。</>}</>
                )}
                {/* 第十一轮 D-0039 第 6、7 条：没有好日子的原因免费说一句，丧事另给相对最好的一天和能换的条件 */}
                {!snap && teaserData.least && (zang || (yearGot && !yearGot.first)) && <>{/凶/.test(teaserData.least.tier) ? '这个月都不宜，凶得最轻的是' : '这个月相对好一点的是'}<span className="alm-nw">{dayBtn(teaserData.least.date)}，{teaserData.least.tier}</span>{zang ? (URGENT_SANG.has(event) ? '；日子不能等的，就按离得近的办' : `；${graveWait(event).replace(/。$/, '')}`) : ''}。</>}
                {!snap && !careFlat && yearGot && !teaserData.top && ([['要上班日办的，最近的是', offWo && !teaserData.best && yearGot.near && !officeDay(yearGot.near.date) ? yearGot.office : undefined], ['最近的好日子是', teaserData.flat && yearGot.near?.tier !== '平' && yearGot.near?.date !== nextWk?.date ? yearGot.near : undefined]] as const).map(([w, d]) => d && <Fragment key={w}>{w}<span className="alm-nw">{dayBtn(d.date)}，{d.tier}</span>{d.late && `，但${bjLocal(d.late, d.date)}`}。{d === yearGot.near && nearOver}</Fragment>)}
                {daysList}
                {/* D-0022 第 30 点（D-21）：免费遇到 0 天，可以翻到下个月看那一句预告 */}
                {/* 第十轮 p11-8、p32-3：最近的好日子在哪个月就直接去哪个月，按钮单独一行 */}{teaserData.top === 0 && month < MAX_MONTH && !(yearGot && !yearGot.first && !yearGot.next) /* r19-7：往后都没有的，不放「看下个月」 */ && <>{flatMonth && flatMonth !== nextTo && <button type="button" className="pick-next" onClick={() => goMonth(flatMonth)}>看{ym(flatMonth)}<span className="go" aria-hidden="true"> ›</span></button>}<button type="button" className="pick-next" onClick={() => goMonth(nextTo)}>看{nextTo === shiftMonth(month, 1) ? '下个月' : ym(nextTo)}<span className="go" aria-hidden="true"> ›</span></button></>}
                {/* 第四轮 F-04：没填「我家」时说清还没按你家算；B-07：按哪一处算的写出来 */}
                {previewClock && <small>{tidy(`日子和时辰都按${previewClock}算。`)}</small>}
                <small>{tidy(teaserFoot)}</small>
              </p>
            )}
            {goldList}
            {freeSay && <p className={`alm-toast-inline${freeWorse ? ' is-worse' : ''}`} role="status">{tidy(freeSay)}{((p) => p && tidyUser(`那天冲${p}，上面先给不冲的。`))(freeWas && !snap && cards[0] && cards[0].day.date !== freeWas.date && freeNowRow?.tier === freeWas.tier ? pals(freeWas.date) : '')}</p> /* 第十一轮 p16-6：最要紧的变化紧跟结论框 */}
            {/* 第五轮 M-09（k22）：断网时预告取不到，说一声，不悄悄不见 */}
            {!teaserData && teaser.error && teaserKey && teaserNet && <p className="alm-wait">{tidy(/400 range/.test(String((teaser.error as Error)?.message)) ? '暂时查不到这个月的预告。请核对设备日期和办事地时区。' /* fix15 T26（w8）：不说「超出1901–2099」 */ : <>{errText(teaser.error, '这个月的好日子')}<button type="button" onClick={() => { teaser.retry(); if (yearNear.error) yearNear.retry(); }}>重试</button></>)}</p>}
          </>
        )}
  </>;
  /** 不急着看的：说明、合伙人、会员多看什么、过年安排，都在月历下面。 */
  const springList = titouLead && !snap && !quiet && !pickerOpen && <TitouLead x={titouLead} go={showDay} />;
  const extras = <div className={`alm-pick pick-extras${folded ? ' is-folded' : ''}`}>
        {cardOn && springList /* 上面那张卡已经给了先挑哪天，年前全部的列在月历下面，不在第一屏说两遍 */}
        {PARTNER_EV.has(event) && !snap && !doneOne /* 签完、开完业的不再问（r34h-4） */ && (jia.partners?.length || !/车|过户|上牌|租|三方|劳动|就业|offer/i.test(saidW)) /* 买车、过户、上牌、租房不问合伙人（r09-A5） */ && <Partners jia={jiaNow} save={saveJia} home={event !== 'kaiye' && event !== 'qiyue'} />}
        {event !== 'all' && !plain && <details className="alm-notes">
          <summary><span><span className="pick-about">{tidy(["关于「", evL, "」，"])}</span><span className="pick-about">{tidyWords('先看这几句', 4)}</span><span className="pick-about-s" aria-hidden="true">说明</span></span></summary>
          <AboutNotes {...{ event, saidW, placeAsk: !!placeAsk, member, kaishi, back: backs.length > 0, li, zqFix: !!zqFix, waiting: asMember && !eventReady && BOOK_SAID.has(event), shuo: shuoShow.filter((r) => !taisuiDup(r, taisui) && !/后人附会|各书排法不全一样/.test(r) /* 只讲书和书的差别，不是要注意什么（盲审六 x05m-13） */ /* 第十轮 p16-10：书上自己说靠不住的，不摆在「先看这几句」 */) }} />
        </details>}
            {/* D-0021 第 26 点（D-11）：丧葬类不放价格大卡，只放一行；其余锁卡写清会员多看到什么（D-12、D-17） */}
        {evOn && !quiet && entitlement === 'free' && !SANG.has(event) && !plain && (<>
              <details className="pick-benefits">
                <summary>{tidy(`会员多看什么：每天的理由、${exam ? '' /* 几点开考由不得自己挑（盲审六 x55f-Z1） */ : '十二个时辰、'}全年日子`)}</summary>
                <AlmanacLock title={kidGz || KID_EVENTS.has(event) ? '逐日比较' : `为${evL}选日子：开通会员还能看`} text={kidGz || KID_EVENTS.has(event)
                  ? `每日等级和古书依据；${kid ? '孩子与候选日的冲合' : linkGz ? '按链接里孩子的生肖看冲合' : '填好生日后看孩子与各日的冲合'}；推荐时辰。${!snap && !needKid && teaserData?.best && teaserData.best.tier !== '平' ? '本月首选和简评免费' : '每日宜忌、每一天的等级免费'}。`
                  : `每天为什么好、为什么不好；${exam ? '' : '这件事十二个时辰哪个好；'}全年能办的日子一次列完；只有几天能办的，圈出来排先后${zang || cert ? '' : '；再加一两件事，挑同一天都合适的'}。每日宜忌、每一天的等级免费看。` /* 「选日预告」别处没见过（盲审六 x39f-12、x21f-9）； 第十轮 p30-3：说会员真正多出来的 */} />
              </details>
              <button type="button" className="pick-join" onClick={() => openAccount('join')}>{joinLabel(evL)}</button>{/* 复审 g1-50：唯一的升级入口原是一行粗体小字，看不出能点——旁边放一颗描边按钮；展开后锁卡里有同一颗，这颗藏起 */}
            </>)}
        {((n) => n <= 47 && n >= -14)(daysTo(nextSpring(todayStr, 15), todayStr)) && !snap && !exam && !SANG.has(event) /* 办丧事、考试的页上不摆过年 */ && <Suspense fallback={null}><GuonianGo today={todayStr} /></Suspense>}
  </div>;
  // 手机上这两块在事名下面、月历上面；电脑上整块放进右栏，左边第一屏就是整个月历（34h-3、K1）
  const topPart = <>
        {fromThem && (
          <section className="pick-fixed" tabIndex={-1} aria-label="对方定好的日子">
            {fixedHead(dayName(event as EventId, evL), selected!)}
            <i className="pick-stamp" aria-hidden="true">定</i>
            <p>{((n) => (n > 1 ? <span className="pick-left">{'还有 '}<b>{n}</b>{' 天。'}</span> : tidy(`${leftSay('', n)}。`)))(daysTo(selected!, todayStr))}</p>
            <Suspense fallback={null}><SentTicks top name={dayName(event as EventId, evL)} event={event as EventId} date={selected!} /></Suspense>
            {theirs && [[toldSay({ ...theirs, hour: '' })], [toldSay({ ...theirs, tier: '', by: '' }, workOffset(selected!)), amLocal(event, evL, theirs.hour)]].map((xs, i) => xs.some(Boolean) && <p key={i}><b>{tidy(xs.filter(Boolean).map((x) => `${x}。`).join(''))}</b></p>) /* 等级、钟点各起一行：钟点那块不断开，接在后面右边空一大截（12i-P1） */}
            {snapState === 'bad' && <p role="alert">{tidy('这条链接里的等级、钟点没通过核对，先不写。请发给你的人再发一次完整的。')}</p>}
            {theirs && !given && pickedTier && pickedTier !== theirs.tier && <p>{tidy('你这里填的生日和对方的不一样，下面书上怎么说会有出入；定好的日子照旧。')}</p>}
            <p>{tidy(swapHere ? `发给你的人改定了这天。你这里记的还是${nearMd(fixedDays[0])}，点一下就换过来。` : PAIR.has(event) && sentOn(event, selected!) ? '发给你的人已经定了这天。点「就定这天」，单子就在下面，也替你倒数。' : '发给你的人已经定了这天。你也想记着的，点「就定这天」，这里也替你倒数。')}</p>
            <div className="pick-this"><button type="button" className="pick-main" onClick={() => { moreBack(); if (swapHere || !PAIR.has(event) || !sentOn(event, selected!)) return fixThis(evL, true); void import('./NextThing').then((m) => m.takeSent(dayName(event as EventId, evL), event as EventId, selected!)).catch(() => 0).then(() => fixThis(evL, true)); }}>{swapHere ? swapSay(selected!, todayStr) : '就定这天'}</button></div>
            <Suspense fallback={null}><SentTicks name={dayName(event as EventId, evL)} event={event as EventId} date={selected!} /></Suspense>
          </section>
        )}
        {calm && !fromCal && !fromThem && (
          <section className="pick-fixed" tabIndex={-1} aria-label="已定的日子">
            {finHere ? <Suspense fallback={null}><DoneEarly item={fin!} today={todayStr} close={() => setFin(null)} /></Suspense> : <>
            {fixedHead(fixedOne!.name, selected!)}
            <i className={`pick-stamp${sealed === selected ? ' is-new' : ''}`} aria-hidden="true">定</i>
            <p>{((n) => n > 1 && <span className="pick-left">{'还有 '}<b>{n}</b>{' 天。'}</span>)(daysTo(selected!, todayStr))}{tidy([daysTo(selected!, todayStr) > 1 ? '' : leftSay('', daysTo(selected!, todayStr)), cert ? `领证是登记手续，照常去${officeDay(selected!) ? '' : `。${hol(selected!) && !hol(selected!)!.work ? '这天放假' : `周${WEEK[weekday(selected!)]}`}，${regAway ? '当地登记处办不办，先问清' : '民政局多半不上班，先打电话问清'}`}` : pickedJl ? folkGo(event, pickedJl) : goSay(/吉/.test(pickedTier ?? '') ? pickedTier! : '') /* 定的那天是吉的照实说「上吉，放心出门」，不拿「行程定了的，照常走」安慰人（N02-10）；不好的照旧不提等级（D-0039） */, !cert && NEEDS_WORK.has(event as EventId) && hol(selected!) && !hol(selected!)!.work && (AT_WINDOW.has(event as EventId) ? '这天放假，先打电话问窗口开不开' : '这天放假，先问好对方上不上班')].filter(Boolean).map((x) => `${x}。`).join(''))}</p>
            {badFixed && <p>{tidy(`${badFixed}。`)}{swapTo && !/凶/.test(swapTo.tier ?? '') && <>{tidy(`改得了的，${swapTo.tier === '平' ? '可以换' : '好日子有'} `)}{[...(swap && swap.date < swapTo.date && swap.tier === swapTo.tier && swap.date.length > 7 ? [swap] : []) /* 定之前说的「最近的好日子」，定了不能没了（盲审六 x02m-2） */, swapTo].map((x, i) => <Fragment key={x.date}>{i > 0 && '、'}<a className="dj-inline" href={`#/pick?e=${event}&d=${x.date}`} onClick={(e) => { e.preventDefault(); setSwapping(selected!); leave(selected!); goDate(x.date); }}>{withGo(`${x.date.slice(0, 4) === selected!.slice(0, 4) ? '' : yearOf(x.date, todayStr)}${md(x.date)}`)}</a></Fragment>)}</>}</p>}
            {(event === 'manyue' || event === 'bairi') && kid && ((from) => from > selected! && <p>{tidy(`${kidName || '宝宝'}${md(from)}才${event === 'bairi' ? '满百日' : '满月'}，${event === 'bairi' ? '百日宴' : '酒'}早了 ${daysTo(from, selected!)} 天。家里不讲究的照办，讲究的点「换一天」。`)}</p>)(event === 'bairi' ? shiftDay(kid.birth, 99) : manyueDay(kid.birth)) /* 定了酒才填的真生日（盲审六 x18m-3） */}
            {pinSay && <p className="pick-said" role="status">{tidy(pinSay)}</p>}
            <ZonedSay event={event} />
            {!cert && selected! >= todayStr && askWhere(event) && <TzDiffNote text="钟点、提醒现在照你这边的算" events={[event]} />}
            {/* 几点、提醒、要备什么、换一天都在这里面，只说一遍（14-2） */}
            <PickThis typed={typedName} dian={whose} event={event as EventId} date={selected!} label={evL} driveUp={driveUp} swapTo={() => { setSwapping(selected!); if (exam) { setAgain(evKey); setAwayAt(`${event}|${selected}`); toTop('.pick-exam'); } else { leave(selected!); toTop('.pick-swapping', '.alm-picked'); } /* 卡片很长，「换一天」在一两屏以下；换了样以后回到说明那一句，不停在半中间 */ }} onDone={setFin} onDrop={onDrop} />
            </>}
          </section>
        )}
        {goneHere && !pickerOpen && <section className="pick-fixed" tabIndex={-1} aria-label="取消了的日子"><Suspense fallback={null}><Dropped key={goneHere.date} x={goneHere} today={todayStr} again={() => { leave(goneHere.date); setDropped(null); toTop('.alm-picked'); }} /></Suspense></section>}
        {event === 'chuxing' && !pickerOpen && (driveUp /* 已经定了一趟的，搜「出车」也要找得到（r03h-2） */ || (!calm && !pickRow)) && <DriveAsk /> /* 没选中哪天，也改得了每周哪几天出车（N12-B）；搜「出车」就是为这个来的，放在答案卡上面：大字号下排在会员那行后头就出了第一屏（N12f-8） */}
        {askDay && <section className="pick-exam" tabIndex={-1} aria-label={ting ? `哪天${courtW}` : mian ? `哪天${mianW}` : '哪天考'}>
          {/* 考试和面试分开叫：倒数、清单、日历上的名字都跟着变（N01-3） */}
          {swapOld ? <p className="alm-state pick-swapping" role="status"><span>{tidyUser(`${swapOld.name}现在定在${nearMd(swapOld.date)}。`)}</span>{noSwap}</p> : !ting && <div className="pick-sang" role="group" aria-label="考试还是面试">{(['考试', '面试'] as const).map((w) => <button key={w} type="button" aria-pressed={!!mian === (w === '面试')} onClick={() => setSaidW(keepSaid('kaoshi', '', w).said)}>{w}</button>)}</div>}
          {askWhich}
          {swapWait ? null : unset ? <p>{tidy(`${goSay() ? `${goSay()}。` : ''}填上就替你倒数，${hasNativeBridge() ? '前一晚说一声要带什么' : '加到日历，前一晚会响'}。`)}</p> : pickRow}
          {/* 能自己挑的，头一屏就给一天（32d-1） */}
          {!swapOld && (ting ? <small><button type="button" className="dj-inline" onClick={() => setSaidW(keepSaid(event).said)}>{withGo('自己挑哪天递材料、立案的，点这里')}</button></small> : <Suspense fallback={null}><ElseFold label={`${mian ? '面试' : '考试'}能自己挑哪天的，点这里`} say="" event="kaoshi" go={goDate} onToggle={setSelfPick} /></Suspense>)}
        </section>}
        {linkPending && !hasNativeBridge() && <p className="alm-state" role="status">{tidy('地址栏还没更新，请稍后再复制链接。')}</p>}
        {needKid && !snap && !pickerOpen && <p className="pick-kidask"><b>宝宝哪天出生？</b>{tidy(`填了才知道从哪天起能办；还没出生的填预产期。`)}<button type="button" onClick={() => document.querySelector<HTMLElement>('.alm-pick .alm-jia > summary')?.click()}>填宝宝的生日</button></p> /* 第十轮复测 p23-6：先问生日，不先给最好的一天 */}
        {swapOld && !pickerOpen && !askDay && <p className="alm-state pick-swapping" role="status" tabIndex={-1}><span>{tidyUser(`${swapOld.name}还定在${nearMd(swapOld.date)}。在下面另挑一天，点了「换成」才换。`)}</span>{noSwap}</p>}
  </>;
  const restPart = <>
        {/* 第五轮 A-21：换了一处就重选最好的一天（不停在「本月没有候选」）；C-23：切回「家」不说「不按朝向」 */}
        {/* 这件事的等级或推荐时辰看房子朝向时让人选按哪一处（第三轮 B-06、B-22；第四轮 B-06、B-07：开业、签约的时辰也按朝向排，免费也能选） */}
        {/* 第五轮 D-26：开业、签约的店铺朝向只管推荐时辰，免费看不到时辰，不放按钮 */}
        {placeAsk && !(shopHour(event) && !member) && (
          <p className="alm-place-pick">
            {/* 第七轮 k10、x18：选了店铺，时段里没有能用时辰的日子最多算「平」，不能说「只看人」 */}{shopHour(event) ? '推荐时辰按哪家店的大门排' /* 第九轮 X11（k9-T3）：括号太长，「最多算平」那半句挪到按钮下面一行 */ : NO_SHAN.has(event as EventId) ? '装修哪一处（不看大门朝向，挑出的日子一样，只用于标题和分享）' : /* 第六轮 F-16 */ '按哪一处的大门朝向挑'}：
            {[{ name: shopHour(event) ? '不按朝向' : jia.noHouse || !jia.shan /* 家没填朝向，不冒出个「家」（p16c-4） */ ? '不看房子' : '家', shan: '' }, ...jia.places!.filter((p) => !shopHour(event) || p.shop)].map((p, i) => (
              <button key={i} type="button" aria-pressed={i ? p.name === placeName : !placeHit} onClick={() => { linkHash.current = ''; setOffPin(`${event}|${pinDay}`); setPlace(i ? p.name : ''); const keep = !!selected?.startsWith(month) && !((event === 'banjia' || event === 'anchuang') && moveFrom(todayStr, event) > selected /* 那处还在装修，会跳到装完以后 */); if (event !== 'all' && !keep) setAutoPick('month'); /* fix16 B3-24（k10、k11）：同为谁办，已选了这个月某天的，换店铺、朝向后还停在那天 */ notify(`${i || !(shopHour(event) || jia.noHouse) ? `已按「${p.name}」重新${keep ? '算' : '挑'}好` : shopHour(event) ? '已改为不按朝向排时辰' : '已改为不看房子'}${keep && event !== 'all' ? '，还停在原来那天' /* 那个月可能一天都没有，不叫人往下找（盲审七 y04m-6） */ : '，往下看'}`); }}>{p.name}</button>
            ))}
            {/* 第五轮 B-11：名字不带「新」的（出租屋、二厂）不会默认，问一句 */}
            {event === 'banjia' && !placeHit && <small>{tidy(jia.shan ? "现在按家挑；要搬进的是另一处，就点它。" : "要搬进的是哪一处，点它。")}</small>}
            {shopHour(event) && <small>{tidy('选了店铺，这件事的时段里没有能用时辰的日子最多算「平」。')}</small>}
          </p>
        )}
        {/* 第六轮 L-12：手机上这件事的说明先折成一行，日历往上提（k13：说明能折起来）；桌面照旧展开 */}
        {/* 2026-12-16 小白通读：「这件事的说明（N 条）」并进这一个折叠，不再上下两行各说一遍（没有说明时 app.css 整块藏起） */}
        {near0 && !pickerOpen && !quiet && (event === 'qiuyi' || (event === 'anchuang' && daysTo(near0, todayStr) <= 40)) && <p className="alm-state" role="status">{tidy(event === 'qiuyi' ? '去生孩子、产检的，照医院约好的去，不用挑日子。下面是给不急的检查、复查看的。' : '婴儿床不用等好日子，宝宝出生前装好就行。想讲究的，在月历上挑预产期以前没标「凶」的日子。') /* 盲审五 w56m-3 */}</p>}
        {event === 'qiusi' && !pickerOpen && <p className="alm-src">{tidy('这是去庙里求子的日子，不是同房、移植的日子；那些听医生的。')}</p> /* 原来折在「先看这几句」里（盲审六 x56m-6） */}
        {event === 'qiuyi' && !pickerOpen && <p className="alm-src">{tidy('看病、手术、体检听医生的，急病马上去；这里只给不急、能自己定日子的参考。')}</p> /* 第五轮 F-95 常驻；第十一轮 r10-5：不收进折叠 */}
        {/* 第五轮 Q-26：订婚也按双方生肖算冲刑（D-0021），和婚嫁一样能直接选生肖 */}
        {COUPLE_EVENTS.has(event) && !(calm && (cert || fromThem)) && !swapOld && (
          <div className="alm-couple">
            {((picker) => (() => {
              // 「我家」已有生日：一键带出生肖（AI 用户 u2、u3：要再选一遍）；先问是不是自己结婚（第三轮 B-11：帮女儿挑会把父母当新人）
              const z = zhuOf(jia);
              const g = jia.single ? (jia.sex === '男' ? z?.gz : undefined) : z?.gz;
              const b = jia.single ? (jia.sex === '女' ? z?.gz : undefined) : z?.nv;
              // 第六轮 B-25：已婚的一套（表姐家、爸妈家）多半是替别人看婚期，不问「是你们俩自己结婚？」
              if ((!g && !b) || (!jia.single && !jia.engaged) || (jia.single && jia.birth && jia.birth > `${Number(todayStr.slice(0, 4)) - 18}${todayStr.slice(4)}`) /* 本人还没成年，不问「是你自己订婚？」（盲审六 x14f-2） */) return picker;
              const setName = store.sets.length > 1 && jia.name ? `我家「${jia.name}」` : '「我家」'; // fix16 B1-19：套名不夹在书名号里（「我家 · 我们俩」读着怪）
              // 第四轮 B-03、B-42：准备结婚的已直接带入；帮子女看（「我家」那一套是准备结婚）就说用哪一套里的新郎新娘
              // 准备结婚只填了一方生日的，也算已带入（D-0021 第 23 点）
              // 第五轮 B-10：带过来的只是生肖，不说「用了生日」
              // 补做2（v4-U1、y1-A5）：已用「我家」这一对的，两个生肖框收进一行折叠（替别人看才点开），日历往上提进首屏
              if ((g?.[1] ?? '') === groom && (b?.[1] ?? '') === bride && (jia.engaged || (g && b))) return jia.engaged ? (coupleSame ? null /* 收进下面的折叠 */ : <><p className="alm-src">{tidy(["已用", setName, "里", g && b ? '两人' : g ? '新郎' : '新娘', "的出生年月日，比只按生肖细，等级可能和只选生肖时不一样，以这里的为准；替别人看，在下面改生肖就行。" /* 第八轮 X2-8（x1） */])}</p>{picker}</>) : picker;
              return (<>
                <button type="button" className="alm-couple-fill" onClick={() => (setCouple(g?.[1], b?.[1]), setFromJia(true))}>
                  {tidy(`${jia.engaged ? `用${setName}里新郎新娘的生肖` : `是${jia.single ? '你自己' : '你们俩自己'}${event === 'dinghun' ? '订婚' : '结婚'}？点这里用「我家」的生肖`}${g ? `：男方属${animalOf(g[1])}` : ''}${b ? `${g ? '、' : '：'}女方属${animalOf(b[1])}` : ''}`)}
                </button>
                {picker}
              </>);
            })())(couplePicker)}
            {/* 先问两人的生肖，只是去领证的放后面（免 008） */}
            {event === 'jiaqu' && <p className="pick-cert"><button type="button" aria-pressed={lz} onClick={(e) => { hold(e.currentTarget); setLz(!lz); setAutoPick('month'); }}>{lz ? '✓ ' : ''}只是去领证</button>{lz && <small>{tidy(`${wkOnly ? `现在看的是${wkWord}，${regAway ? '办不办先问当地登记处' : '民政局多半不上班，去之前先打电话问'}` : regAway ? '只列周一到周五；周末办不办，先问当地登记处' : '只列工作日，去之前看一下当地民政局上不上班'}。领证是登记手续，古书没有专门说法，下面参考婚嫁；图好记的日子（如5月20日）照常去${holRegion && holRegion !== 'cn' ? '，碰上放假的先问登记处' : ''}。`)}</small>}</p>}
            {/* 第十轮 p11-2：六合、贵人这类要出生年才算得出（按生肖只看冲、刑），填了生日等级会变，先说清楚 */}
            {event === 'jiaqu' && !cert && (bride || groom) && !ownCouple && (couple?.groomGz && couple.brideGz) /* 从合婚带来两人出生年的 */ && <p className="pick-cert"><small>{tidy('已按八字合婚里填的两人出生年算（没存进「我家」），比只按生肖细，等级可能和只选生肖时不一样，以这里的为准。')}</small></p>}
            {event === 'jiaqu' && !cert && (bride || groom) && !(bride && groom) && !ownCouple && !(couple?.groomGz && couple.brideGz) && <p className="alm-why-note">{tidy('只按生肖是粗看；填上两人的出生年月日，还看六合、贵人和旬空，等级可能变。')}{!((z) => z?.gz && z.nv)(zhuOf(jia)) && <button type="button" className="dj-inline" onClick={toBorn}>到「我家」填生日</button>}</p>}

            {/* 第五轮 F-16：会员在每天的结论下面已写「只按新郎（属X）一方算」，顶上不再说一遍 */}
            {event === 'jiaqu' && !member && couple && !(couple.bride && couple.groom) && <p className="alm-why-note">{tidy(((x) => `只按一方算：${x}生肖还没选，和${x}冲的日子${couple.groom ? '、大利月' : ''}都没算进来。知道了再选上，会重挑一遍。`)(couple.groom ? '女方' : '男方'))}</p>}
            {event === 'dinghun' && ((say) => (coupleSame ? <details className="alm-infoline alm-hun-more"><summary><span>{tidyUser([groom, bride].flatMap((z, i) => (z ? [`${jiaNames(jia)[i]}属${animalOf(z)}`] : [])).join('，'))}{'\u3000'}改</span></summary><div className="alm-couple-edit"><p className="alm-src">{tidy(coupleSame)}</p><div className="alm-couple-pick">{couplePicker}</div></div>{say}</details> /* 填好的和婚嫁那页一样收起来，结论不压到半屏以下（r12k-P2） */ : say))(<p className="alm-src">{tidy(`选了生肖，相冲、相刑的日子会去掉；只知道一方也行。${zhu ? '不选就按「我家」看。' : ''}`)}</p>)}
            {event === 'jiaqu' && <>
            {/* 第五轮 F-12：页太长，说明折起来，日历往上提；怎么挑、大利月、合婚提示、长辈四块再收进一个折叠，首屏先见日历和结论 */}
            {/* 第十轮 p13-2：只是领证的，不列送亲、大利月这些 */}
            <details hidden={cert} className="alm-infoline alm-hun-more" open={eldersOpen || undefined}>
            <summary><span>{coupleSame ? '改生肖、' : ''}怎么挑、{songqin.length ? '送亲、' : ''}<span className="alm-nw">大利月、</span><span className="alm-nw">家里长辈</span></span></summary>
            <HunMore {...{ coupleSame, couplePicker, songqin, own: ownCouple ? leads : null, jia, todayStr, month, noChun, eldersOpen, noWengGu, noFumu, setElders: (k: 'noWengGu' | 'noFumu', v: boolean) => { setElders(k, v); setAutoPick('month'); notify('已重新计算'); }, hunNote }} />
            </details>
            </>}
          </div>
        )}
        {/* 第六轮 B-18：替别人那一套看过以后，个人小事页顶写清现在按哪一套 */}
        {/* 第七轮 N1（x7 y4）：切换钮在这句上面；当前就是自己那套不说 */}
        {told && (zhu || (told.by && couple)) && (told.by || (!zang && !coupleEv)) && <p className="alm-src" role="status">{tidyUser(`按你刚在「${told.from}」填的算${told.by && !zang ? ((xs) => xs.length ? `（${xs.join('、')}）` : '')([...(told.jia.kids ?? []).map((x) => [x.name || '宝宝', x.birth, x.time]), ...(coupleEv ? [] : [[told.jia.nanName, told.jia.birth, told.jia.time], [told.jia.nvName, told.jia.nvBirth, told.jia.nvTime]])].flatMap(([n, b, t]) => (b ? `${n ?? ''}属${animalOf(birthGz(b, t)![1])}` : []))) : ''}，没存进「我家」。`)}{!zang && !coupleEv && <button type="button" className="dj-inline" onClick={told.drop}>改按「我家」算</button>}</p>}
        {!told && store.sets.length > 1 && !isSelfSet(store, store.cur) && (FOR_WHO.has(event) || event === 'chuxing') && <p className="alm-src">{tidy(["现在按「", jia.name, "」这一套算；要换别的一套，在上面「按哪一套资料看」里切换。" /* 第八轮 D15-3（m5、w8）：第一套不一定是自己 */])}</p>}
        {/* 为谁办（1.23.0 B-05）：宝宝的事默认按孩子；入学、应试、理发、求医可选自己或孩子 */}
        {whoAsk && (KID_EVENTS.has(event) ? kids.length > 1 : true) && (
          <p className="alm-place-pick">
            {event === 'qiuyi' ? '谁看病：' : elders.length ? '给谁备的：' : '为谁办：'}
            {/* 第四轮 B-23：两个大人各一个按钮，写称呼 */}
            {[...(KID_EVENTS.has(event) ? [] : [{ i: -1, name: jia.single ? '自己' : adultNames[0] }, ...(otherGz ? [{ i: -2, name: adultNames[1] }] : []), ...elders.map((e, i) => ({ i: -10 - i, name: e.name }))]), ...(elders.length ? [] : kids).map((k, i) => ({ i, name: k.name || '孩子', born: k.birth <= todayStr, twin: kids.findIndex((v) => v.birth === k.birth) !== i, all: kids.filter((v) => v.birth === k.birth).map((v) => v.name || '孩子').join('、') })).filter((k) => !k.twin).map((k) => ({ ...k, name: k.all })).filter((k) => k.born || KID_EVENTS.has(event))].map((p) => (
              // 第五轮 B-28：停在原来那天按这个人重判，不跳到别的日子
              <button key={p.i} type="button" aria-pressed={p.i === whoIdx} onClick={() => { setWho(p.i); if (!selected?.startsWith(month)) setAutoPick('month'); notify(askDay ? `已按「${p.name}」算` : selected?.startsWith(month) ? `已按「${p.name}」重新算好，还停在原来那天` : `已按「${p.name}」重新挑好，往下看`); }}>{p.name}</button>
            ))}
            {/* 第五轮 B-03：没选过时说清先按谁算 */}
            {/* 第六轮 B-05：夫妻家没选时给通用结论（第七轮 J14：只有一个大人的直接按本人，不到这里） */}
            {twinSay && <small>{tidy(twinSay)}</small>}
            {unpicked && <small>{tidy(`${LIVING_EV.has(event) || elders.length ? `给谁做的就选谁${otherGz ? '；两位一起做的，各点一遍看看' : ''}` : '这件事看去办的那个人，在上面选是谁'}${askDay ? '' : '；没选时下面是通用结论，只把冲到你们的日子往后放'}。`)}</small>}
          </p>
        )}
        {kid && <p className="alm-src">{tidy(["按", kidName, "的出生年看冲合、排时辰", needsHouse(event) || event === 'qiuyi' ? '' : '；家里大人的生日可以不填', "。"])}</p>}
        {/* 第五轮 B-49：给早过了满月的孩子排满月酒、剃胎头，问一句 */}
        {(event === 'manyue' || event === 'titai') && kid && kid.birth < shiftDay(todayStr, -365) && <p className="alm-src">{tidy([kidName, "早过了满月；是给别的宝宝办的，在「我家」加一个孩子（填生日）就能按那个宝宝挑。"])}</p>}
        {/* 第六轮 E-35：亲戚打开安葬等分享链接，先看分享的结论和黄历，坐山、过世的人的生日收成一行 */}
        {zang && snap && !wantJia && <p className="alm-state" role="status">想按过世的人的生日、{FEN_ZUO}再看？<button type="button" onClick={() => setWantJia(true)}>填一下</button></p>}
        {/* 1.28.0（D-0024 第 6 点）：祭祀拜神（头七、做七）也可填过世的人的生日，填了按过世的人算 */}
        {event === 'chengfu' && !snap && <div className="pick-li" role="note">
          <p><b>{tidy(third ? `过世后第三天是${md(third)}，照礼办，不用挑日子。` : '过世后第三天，照礼办，不用挑日子。')}</b></p>
          <p>{tidy('过世那天算第一天。成服不用挑日子：《协纪辨方书》说入殓、成服「各有礼制，不问阴阳」。')}</p>
          {sangBtn}
          <button type="button" className="dj-inline" onClick={() => { setLiBook(!liBook); setAutoPick('event'); }}>{withGo(liBook ? '不另挑了，照礼办' : '想另挑一天，看吉日表怎么排')}</button>
        </div>}
        {event === 'rulian' && !snap && <div className="pick-li" role="note">
          <p><b>{tidy('入殓照殡仪馆和家里的安排办，不用等日子。')}</b></p>
          <p>{tidy('一般在过世后一两天内。《协纪辨方书》说入殓、成服「各有礼制，不问阴阳」。下面是通书的吉日，赶得上的再挑。')}</p>
        </div>}
        {planHere && <section className="pick-fixed" tabIndex={-1} aria-label="先放着的日子"><Suspense fallback={null}><HoldPlan bad={badNow || planDrop ? `${planDrop || badSay(pickedTier!)}${swapTo ? `，好日子有${swapTo.date.slice(0, 4) === selected!.slice(0, 4) ? '' : yearOf(swapTo.date, todayStr)}${dayLabel(swapTo.date)}` : ''}` : ''} holds={[planHere, ...holdsHere.filter((x) => x !== planHere)]} today={todayStr} fix={(x) => fixThis(x.name)} /></Suspense></section>}
        {fromCal && <section className="pick-fixed" tabIndex={-1} aria-label="日历里的日子"><Suspense fallback={null}><FromCal c={calBack!} told={theirs} wait={!!calBack!.told && !snapVerify.data && !snapVerify.error} born={toBorn} name={cal0!.name || dayName(event as EventId, evL)} event={event as EventId} date={selected!} today={todayStr} fix={() => { moreBack(); fixThis(cal0!.name || evL); markCal(event as EventId, selected!); }} /></Suspense></section>}
        {cutDay && cutDay >= todayStr && event === 'titou' && !openDays.length && !fromCal && !lostCal && <p className="alm-why-note" role="status">{tidy(`手机日历里放的是${nearMd(cutDay)}${cutAt && ` ${cutAt}`}。`)}{!jia.birth && !jia.nvBirth && tidy('这台设备上没存生日，下面按大家都能用的排。')}</p> /* 38d-5 */}
        {lostCal && !!cal0 && !fromCal && cal0.event === event && cal0.date === selected && <Suspense fallback={null}><CalBirth /></Suspense> /* 点了「再定一次」，生日那格留着（N07d-1） */}
        {/* 定过了又从头进来的：先说定的是哪天（03-D） */}
        {!!openDays.length && !snap && (!calm || (fromCal && !(exam && openDays.every((x) => /面试/.test(x.name))) /* 那张卡头里写了 */)) && !pickerOpen && !fixedOne && !(swapOld && (askDay || openDays.length === 1)) /* 上面那句已经说了还定着哪天（r31h-2） */ && (openDays.length > 1 ? <Pins lead="定好的" xs={openDays} />
          : <p className="alm-state" role="status">{tidyUser(`${openDays[0].name}已定 ${nearMd(openDays[0].date)}。`)}<button type="button" className="dj-inline" onClick={() => showDay(openDays[0].date)}>去看<span className="go" aria-hidden="true"> ›</span></button>{quiet && !exam && !fromCal /* 考试不列好日子，点了也没有下文；要换在那张卡里换 */ && <button type="button" className="dj-inline" onClick={pickAgain}>换一天</button>}</p>)}
        {event === 'chuxing' && !snap && !calm && !pickerOpen && <Suspense fallback={null}><BackBy today={todayStr} /></Suspense>}
        {doneOne && !finHere && !pickerOpen && <><section className="pick-fixed" tabIndex={-1} aria-label="办过的"><Suspense fallback={null}><DoneAsk key={doneOne.key} item={doneOne} today={todayStr} jot={jot && doneOne.date === cal0?.date} no={() => { toastAt.current = performance.now(); setNoDay(doneOne); setToast(NOT_DONE); }} /></Suspense></section>
          <p className="alm-state">{tidy(`${doneOnce(doneOne.name, doneOne.sang, doneOne.event)?.[2] ?? '还要再挑的'}，点`)}<button type="button" className="dj-inline" onClick={pickAgain}>再挑一天</button></p></>}
        {bedYear && month <= bedYear.from.slice(0, 7) && !quiet && !pickerOpen && <p className="alm-state">{tidyUser(bedYear.say)}</p>}
        {bed0 && !quiet && !pickerOpen && <p className="alm-state">{wedBed ? tidy(`婚礼定在${dayLabel(wedBed.wed)}，这里只给婚礼前一个月里的（${dayLabel(wedBed.from)}到${dayLabel(wedBed.to)}）${Object.keys(wedBed.hit).length ? '，冲新人属相、冲婚礼那天的先让开' : ''}。`) : <>{tidy(`婚礼定在${dayLabel(bed0.wed)}，婚床挑婚礼前那几天。`)}<button type="button" className="dj-inline" onClick={() => goMonth(shiftDay(bed0.wed, -7).slice(0, 7))}>{withGo('看婚礼前的')}</button></>}</p>}
        {nurse && !quiet && !pickerOpen && <p className="alm-state" role="status">{tidyUser(`${nurse}刚过，先养着，哪天能洗头问医院。下面是${dayLabel(restTo)}以后的好日子。`)}</p>}
        {cutQ && !snap && !quiet && !pickerOpen && <p className="alm-state" role="status">{tidyUser(`${dayLabel(cutQ)}定的${eventState('titou', todayStr).name}，${/[染烫]/.test(eventState('titou', todayStr).name ?? '') ? '做' : '剪'}了吗？`)}{(['seen', 'moved'] as const).map((k) => <button key={k} type="button" className="dj-inline" onClick={() => { setAnswer({ name: eventState('titou', todayStr).name!, date: cutQ }, k); }}>{(/[染烫]/.test(eventState('titou', todayStr).name ?? '') ? ['做了', '没做'] : ['剪了', '没剪'])[k === 'seen' ? 0 : 1]}</button>)}</p>}
        {cut && !cutQ && !snap && !quiet && !pickerOpen && <p className="alm-state">{tidy(`上次 ${dayLabel(cut)}${cutDid(eventState('titou', todayStr).name)}，隔三周再挑：下面是${dayLabel(restTo)}以后的好日子。`)}</p>}
        {reno && !snap && (!quiet || (!calm && !goneHere && month >= reno.slice(0, 7)) /* 已经定过一天、又换一处再挑的，跳到装完那个月要说为什么 */) && !pickerOpen && <p className="alm-state"><label className="reno-long">装修大约要<select aria-label="装修大约要多久" value={workDays()} onChange={(e) => { setWorkDays(Number(e.target.value)); goMonth([moveFrom(todayStr, event as EventId), todayStr].sort()[1].slice(0, 7)); setRenoN((n) => n + 1); }}>{WORK.map((n) => <option key={n} value={n}>{workText(n)}</option>)}</select></label>{tidy(`，从${dayLabel(reno)}列起${renoTo.current.of === reno && renoTo.current.at === month ? `，头一个好日子在${Number(month.slice(5))}月` : ''}。`)}<button type="button" className="dj-inline" onClick={sooner}>{event === 'banjia' ? '能早搬的' : '不等装完的'}，看近的<span className="go" aria-hidden="true"> ›</span></button></p>}
        {order.hi && !quiet && !pickerOpen && <p className="alm-state" role="status">{bed ? tidyUser(orderSay({ ...order, lo: lo ? order.lo : undefined }, inR.data)) : tidyUser(`${inShop(order.hi.x.name)}定在${dayLabel(order.hi.x.date)}，${cert ? '领证' : dayName(event as EventId, evL)}挑在${order.hi.to === order.hi.x.date ? '那天或' : ''}那以前。`)}{onlyDays.length > 0 && <span>{onlyDays.map((d, i) => <span key={d} className="alm-nw"><button type="button" className="dj-inline" onClick={() => showDay(d)}>{endR(md(d))}</button>{i < onlyDays.length - 1 ? '、' : '。'}</span>)}</span>}
          {bed ? inR.data?.length === 0 && <><a className="dj-inline" href={`#/pick?e=${order.hi.x.event}&m=${order.hi.x.date.slice(0, 7)}&huan=${order.hi.x.date}`}>{withGo(`改${inShop(order.hi.x.name)}的日子`)}</a>{' '}</> : <><button type="button" className="dj-inline" onClick={() => goMonth([lo, todayStr].sort()[1].slice(0, 7))}>{withGo('看那以前的')}</button>{' '}</>}
          <button type="button" className="dj-inline" onClick={() => { setMoveSoon(true); setSelected(null); setAutoPick('month'); } /* 留在这个月（盲审三 t03m-20） */}>{withGo('先后不要紧的，都看')}</button></p>}
        {ageFrom && !quiet && !pickerOpen && <p className="alm-state">{tidy(`内地登记结婚要男满 22、女满 20 周岁，你们从${dateLabel(ageFrom).replace(/（.*/, '')}起才够，日子从那天往后列；在别的地方登记，按当地规定。`)}</p>}
        {start && !growTo && !order.hi && !snap && !quiet && !pickerOpen && <p className="alm-state">{tidyUser(loAt ? orderSay({ lo: loAt }) : event === 'anchuang' ? `搬进去的前几天就能先安，从${dayLabel(start)}列起。` : `等前一件办完，从${dayLabel(start)}列起。`)}{cameNext && <>{tidy(`${m}月剩下的日子没有好日子，下一个是`)}<button type="button" className="dj-inline" onClick={() => showDay(cameNext)}>{withGo(md(cameNext))}</button></>}<button type="button" className="dj-inline" onClick={sooner}>能早办的，看近的<span className="go" aria-hidden="true"> ›</span></button></p> /* 原来不说：页头写 3月27日最好、宜的只有 1 天，月历上 9日却盖着上吉 */}
        {(cutSay || (cutToday && todayR.loading)) && !quiet && !pickerOpen && !((shared || fixedLink) && selected === initial.date) /* 朋友定的那天，不接一句「今天不宜」（38d-4） */ && <p className="alm-state">{cutSay ? tidy(cutSay) : '\u00a0' /* 先占一行 */}</p>}
        {!cardOn && springList}
        {/* 清明、冬至上坟不用挑日子：先说这一天，另外择日的放后面（盲审三 t11m-2：只看头一张卡，以为清明不能去） */}
        {GRAVE_FOLK[event] && !snap && !quiet && !pickerOpen && !span && ((t) => t && <p className="alm-state">{tidy(`${md(t[1])}是${t[0]}，${GRAVE_FOLK[event]}`)}{!t[1].startsWith(month) && <button type="button" className="dj-inline" onClick={() => showDay(t[1])}>{withGo('看那天')}</button>}</p>)(graveTerm(event, month, todayStr))}
        {/* 首页那格指的是下个月的好日子，这个月就要走的也给一句（N18-K） */}
        {event === 'chuxing' && !snap && !quiet && !pickerOpen && !span /* 他自己说了哪几天的，不提这个月 */ && month > todayStr.slice(0, 7) && Number(todayStr.slice(8)) < 28 && <p className="alm-state"><span><button type="button" className="dj-inline" onClick={() => goMonth(todayStr.slice(0, 7))}>{withGo(`${Number(todayStr.slice(5, 7))}月就要走的，看${Number(todayStr.slice(5, 7))}月哪天好些`)}</button></span></p>}
        {zheng && !zhengUp && !quiet && !pickerOpen /* 免费的也单独一行：夹在那一行里，读成 3月11日 挑 19–21 点（r02f-4） */ && <p className="alm-state">{tidy(`${md(zhengDay)}是${zheng}。`)}</p>}
        {event === 'jizao' && !snap && <JizaoLead today={todayStr} go={showDay} />}
        {event === 'shezhai' && !snap && !quiet && !pickerOpen && <p className="alm-state">{tidy('庙里定了日子的，照庙里的办，不用另挑。下面是自己另外择日的。')}</p> /* 盲审六 x54m-3 */}
        {answer}
        {typed !== null && event !== 'all' && !pickerOpen && <div style={{ margin: '-10px 0 -14px' }}><HelpLine key={String(typed)} from={typed || undefined} loud={typed !== false} bare={typed === false} /></div>}
        {proDay && !(calm && sheetOld(event as EventId, fixedOne?.name ?? '', todayStr)) /* 定好那张卡上说过了 */ && <p className="alm-state" role="status">{tidyUser(openDays.length ? `日课单上的${proDay.name.replace(ON_SHEET, '')}还是${nearMd(proDay.date)}，那天也会提醒。要一起改的，去单子上改。` : `${proDays.map((x) => `${x.name}已定 ${nearMd(x.date)}`).join('，')}，在日课单里。${zhu || couple ? '' : '单子按填的生日算，这里没填，吉凶会不一样。'}`)}<a className="dj-inline" href={proDays.length > 1 ? '#/pro' : proDay.hash}>{withGo('去看')}</a></p>}
        {kidLate && KID_EVENTS.has(event) && !quiet && !pickerOpen && <p className="alm-state" role="status">{tidyUser(`${kidName}还没出生，下面先按预产期 ${dayLabel(kid!.birth)}估。生了到「我的」点「已经生了」，日子会重新算，到时再定。`)}</p>}
        {growSay && !quiet && !pickerOpen && <p className="alm-state" role="status">{tidyUser(growSay)}{event === 'duanru' && bairiFrom && kid && kidSince('zuolan', kid.birth)![0] <= todayStr && <button type="button" className="dj-inline" onClick={() => { setKidSoon(true); sooner(); }}>{withGo('要提早断的，看近的')}</button>}</p>}
        {hidSay.length > 0 && !quiet && !pickerOpen && !(kidFrom && kidFrom > hidGood[0].date) && <p className="alm-state">{tidy(`${hidSay.map((d) => `${dayLabel(d.date)}${((l) => (l.m === 1 ? `（初${'一二三'[l.d - 1]}）` : '（除夕）'))(lunarMd(d.date))}`).join('、')}也是好日子，逢过年放假，上面没推；约得到人的照用。`)}</p>}
        {skipYear && skipYear.some((d) => d.startsWith(month)) /* 看 3 月不挂 2 月的话（盲审七 y57f-9） */ && !(kidFrom && kidFrom > skipYear[skipYear.length - 1]) /* 孩子的事本来就从年后算起，不提过年（盲审三 t12m） */ && !quiet && !pickerOpen && <p className="alm-state">{tidy(((nm, z) => `${nm(skipYear[0])}${z === skipYear[0] ? `（${dayLabel(z)}）` : `到${nm(z)}（${dayLabel(skipYear[0])}到${dayLabel(z)}）`}在过年，${kidFrom && cards.some((c) => skipYear.includes(c.day.date)) ? '多数人不挑这几天办，家里不讲究的照办就好' : event === 'qiuyi' ? '医院多半只开急诊，先看排班' : '先不推荐'}。`)((d: string) => ((l) => (l.m === 1 ? `初${'一二三'[l.d - 1]}` : '除夕'))(lunarMd(d)), skipYear[skipYear.length - 1]))}</p>}
        {/* 人还在、提前修坟立碑的走修生基，这两页只问过世的人（盲审五 w11m-8） */}
        {(event === 'libei' || event === 'gaizang') && !snap && <p className="alm-src">{tidy('人还健在、提前修坟立碑的，')}<button type="button" className="dj-inline" onClick={() => pick('shengji')}>{withGo('看「修生基」')}</button></p>}
        {!li && (zang || (wangEv && !snap)) && (!snap || wantJia) && (
          <div className="alm-zang">
            {/* 第六轮 F-12：坐山、过世的人的生日都是选填，默认折起来，先给结论；F-41（D-0023 第 7 点）：成服戴孝、除灵在家里办，不看坟的坐山 */}
            <details className="alm-zang-fen" onToggle={e => { if (e.currentTarget.open) setBirthMounted(true); }}>
            <summary><span>{[!FEN_NO_EV.has(event) && (fen ? `${fenZuo(fen)}${event === 'shigu' ? '，填的要是新坟，点开改成旧坟的' /* 修坟改葬那页填的是新坟，带过来说一声（盲审四 v11m-5） */ : ''}` : ''), wangBirth ? `已按过世的人的生日（${wangBirth.slice(0, 4)}年）算` /* 哪一年写出来，别是上一位的（盲审四 v09m-7） */ : '', wangBirth && !fen && zang && !FEN_NO_EV.has(event) ? '墓碑背靠哪边还没填，填了等级可能会变' : ''].filter(Boolean).join('；') || (!zang ? <>给过世的人做七、拜祭？知道过世的人的生日<Shut hint t="点开填（拜神、祭祖不用填）" /></> : FEN_NO_EV.has(event) ? <>知道过世的人的生日？<Shut hint t="点开填（不知道可以跳过）" /></> : <>知道墓碑背靠的方向、过世的人的生日？<Shut hint t="点开填（不知道可以跳过）" /></>)}</span></summary>
            <ZangMore {...{ event, zang, fen, wangBirth, open: birthMounted, setFen: (v: string) => { if (v && !fen && (wangBirth || snap)) shutZang(); setFen(v); writeLocal('huangli.fen', v || null); jumpWhy.current = v ? '已按坟背靠的方向重新挑好' : '不按坟的方向看了'; setAutoPick('event'); /* 第七轮 R11（k23）：同填过世的人，原来选的仍能用就留着 */ }, setWang: (v: string) => { if (v && !wangBirth) shutZang(); setWangBirth(v); writeLocal('huangli.wang', v || null); setAutoPick('event'); (v ? (jumpWhy.current = `已按过世的人的生日${fen && zang && !FEN_NO_EV.has(event) ? '和坟的朝向' : ''}重新挑好`) : notify(zang ? '已改回按主祭的人挑好' : '已改回按「我家」的生日看')); } }} />
            </details>
          </div>
        )}
        {!quiet && <>{/* 已定的不再推别的日子、不说差在哪（D-0042 ①） */}
        {/* 婚嫁：合婚的忌年忌月写在顶部（D-0019 第 6 条）；中性信息块、默认收起成一行（第三轮 F-27） */}
        {/* 合婚提示收进上面「怎么挑……」的折叠里（第五轮 F-12）；男命禁婚年等只管结婚当天（第四轮 F-67：挂在订婚、安床页顶上让人以为也不行） */}
        {slow && <p className="alm-src">{tidy(`${slow}。`)}</p>}
        {zang && zangRuns.length > 0 && <ZangYearNote runs={zangRuns} fen={fen} label={evL} />}
        {directionPeriods.length > 0 && zhu?.shan ? (
          <div className="alm-infoline alm-yeardown" role="note">
            <p>{tidy([<b>{tidy(["本月", evL, "降一等："])}</b>, placeLabel, "大门朝", menXiang(zhu.shan).dir, "，不同日期受影响的原因不同。"])}</p>
            {directionPeriods.map(t => <p key={t}>{tidy(t)}</p>)}
          </div>
        ) : !zang && yearDown.length > 0 && <YearDownNote items={yearDown} span={ydSpan} label={evL} single={jia.single} owners={owners} place={zang ? '' : placeLabel} shan={zang ? zhu?.fen : zhu?.shan} grave={zang} blocked={shanBlock?.length ? shanBlock : undefined} />}
        {hopRow && hop?.down && !shanBlock?.length && (lyOf(`${hop.to}-28`) > lyOf(`${hop.from}-01`) /* 翻过了立春：说的是上一年，不能安到这一年头上（盲审四 v05m-1） */ ? <p className="alm-infoline alm-yeardown" role="note">{tidy(`${lyOf(`${hop.to}-28`)}年立春（约2月4日）以前，房子坐的那一方（大门背后）逢${hop.down.sha.map((x) => `「${x}」`).join('')}，不宜${evL}，所以从那以后找起。立春以后不受这一条影响。`)}</p> : <YearDownNote items={hop.down.items} label={evL} single={jia.single} owners={owners} place={placeLabel} shan={zhu?.shan} grave={false} blocked={hop.down.sha} />)}
        {hopRow && hop?.down && !shanBlock?.length && <p className="alm-src">{tidy(`${hop.down.sha.map((x) => `「${x}」是${SHA_PLAIN[x] ?? '当年凶神占了这一方'}`).join('。')}。`)}</p>}
        {/* 第五轮 F-44：还没进入那一年，下一年整年降一等的先说 */}
        {!zang && !yearDown.length && !shanBlock?.length && eventReady && eventData.data!.nextYearDown && <YearDownNote items={eventData.data!.nextYearDown.why} next={eventData.data!.nextYearDown.year} label={evL} single={jia.single} owners={owners} place={zang ? '' : placeLabel} shan={zang ? zhu?.fen : zhu?.shan} grave={zang} />}
        {/* 第四轮 B-15、F-05：只列「为谁办」选的那个孩子，和日历用同一个孩子 */}
        {(event === 'titai' || event === 'manyue' || event === 'bairi') && <ManyueLines kids={kid ? [{ ...kid, name: kidName }] /* 双胞胎一起说 */ : twinsOne(jia.kids ?? [])} wait={(birth) => unborn(jia, { birth }, todayStr)} hint={member && !!linkGz} event={event} member={member} free={entitlement === 'free'} today={todayStr} up={cardOn} onPick={showDay} />}
        {/* 第十轮 F5 转：办丧事不止一天，出殡看完接着排后面几件 */}
        {event === 'chubin' && sangBtn}
        {/* 第十一轮 r24-4：犯太岁想拜太岁的，新一年从立春算起，在旧年里拜的是旧年的太岁 */}
        {event === 'qifu' && !snap && !pickerOpen && taisuiYear > 0 && month < `${taisuiYear}-02` && <p className="pick-both">{tidy(`想拜${taisuiYear}年太岁的，等立春（2月4日前后）过了再拜。`)}<button type="button" className="dj-inline" onClick={() => goMonth(`${taisuiYear}-02`)}>看{taisuiYear}年2月<span className="go" aria-hidden="true"> ›</span></button></p>}
        {event === 'qifu' && !snap && !pickerOpen && <p className="pick-both pick-chuyi">{tidy('初一、十五上香照常去，不用挑日子。')}<CalendarButton label="往后半年的初一、十五加到日历" name="初一十五" days={async () => (await import('../domain/lunarManyue')).chuyiShiwu(todayStr).map((d) => ({ ...d, url: `${shareBase()}#/today?d=${d.date}` }))} /></p> /* 第十轮 p20-3 前一晚提醒；复测 p20-N4：不藏在折叠里 */}
        {bothDays.length > 0 && !needKid && <p className="pick-both">{tidy('同一天剃胎头也行的：')}{bothDays.slice(0, 4).map((d) => <button key={d.date} type="button" className="dj-inline" onClick={() => showDay(d.date)}>{md(d.date).replace(/）$/, `，${d.also}）`)}</button>)}</p>}
        </>}
        {toast && !pinSay && <p className={`alm-toast-inline${/从「(上吉|次吉)」变成「(平|凶|大凶)」|从「平」变成「(凶|大凶)」/.test(/：?(\d+月\d+日从[^；]*)/.exec(toast)?.[1] ?? '') ? ' is-worse' : ''}`} role="status">{tidy(toast)}{toast === NOT_DONE && noDay && <button type="button" className="dj-inline" onClick={() => { clearAnswer(noDay); setToast(''); }}>撤回</button>}</p>}
  </>;
  return (
    <div className="alm-page" {...swipe((step, el) => {
        const day = selected && el.closest('.leaf') && shiftDay(selected, step);
        if (day && day >= MIN_DAY && day <= MAX_DAY) { tear(el.closest<HTMLElement>('.leaf'), step); goDate(day); }
        else if (el.closest('.alm-grid:not(.as-list)')) goMonth(shiftMonth(month, step));
      }, (el) => el.closest<HTMLElement>('.leaf, .alm-grid:not(.as-list)'))} data-folded={folded || undefined} data-sang={SANG.has(event) || undefined}>
      {/* 页面要有 h1（第四轮 L-39） */}
      <h1 className="sr">{event === 'all' ? '选日子' : ting ? fixAsk![0] : `${evL}哪天好`}</h1>
      <header className="alm-pagehead">
        <div>
          <h2>要办什么事？</h2>{/* 复审 g1-46：和今日页同一问法 */}
        </div>
      </header>

      <div data-preview={previewKind} className={`alm-pick${folded ? ' is-folded' : ''}`} onKeyDown={(e) => {
        if (pickerOpen && event !== 'all' && e.key === 'Escape' && !e.nativeEvent.isComposing) {
          e.preventDefault(); // type=search 在 Chromium 中默认会清掉尚未提交的搜索词
          closePicker();
        }
      }}>
        {!pickerOpen && <PickChanges event={event === 'all' ? undefined : event} hide={!!swapOld} /> /* D-0039 第 3 条；先看整月的也说（r36f-1） */}
      {/* 免费发出来的链接（r12-N2）：发的人已经定了的，先说这一句，不让人只看见「大事另挑日子」 */}
      {shared && !fixedLink && !snap && selected === initial.date && event === initial.event && <p className="alm-state" role="status" style={{ marginBottom: 14 }}>{tidy(`朋友发给你的日子：${nearMd(initial.date!)}，${dayName(event as EventId, evL)}。${shared === '2' ? '朋友那边按自己家算过，这里没算，等级会不一样。' : ''}`)}</p>}
      {fixedLink && onLink && selected! < todayStr && <p className="alm-state" role="status" style={{ marginBottom: 14 }}>{tidyUser(`发给你的人定的是这天：${nearMd(selected!)}，${dayName(event as EventId, evL)}。已经过了。`)}</p>}
      {snap && (
        <SnapCard {...{ snap, snapState, snapVerify, snapFolk, snapSet, snapLeaf, snapMine, mineShown, certOff: selected === snap.date ? certOff : '', isSnap: selected === snap.date && event === snap.event, open: snapOpen, initial, linkWho, askJia: needJia && !wantJia, member, todayStr, jia, zhu, owners, jiaWord }} setOpen={setSnapOpen} goDown={() => sideRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })} back={backToSnap} />
      )}
      {placeMissing && (
        <p className="alm-state" role="status">
          链接是按分享人那边一处房子的大门朝向挑的；{placeSet >= 0 ? `它在你的「${store.sets[placeSet].name}」那一套里，现在看的是「${jia.name ?? '我家'}」，结论可能和分享的不同。` : !store.sets.length ? '下面是通用结论（不按哪一处房子算），可能和分享的不同。' : `你的「我家」里没有这一处，下面${zhu?.shan ? '按我家的房子' : '不按哪一处房子'}算，结论可能和分享的不同。`}
          {placeSet >= 0 && <button type="button" onClick={() => updateStore((x) => pickSet(x, placeSet))}>切到「{store.sets[placeSet].name}」</button>}
        </p>
      )}
        {event !== 'all' && (
          <p className="alm-picked" ref={pickedRef} tabIndex={-1}>
            <span><i className="pick-ask">{pickerOpen ? '现在看的：' /* 上面正问「要办什么事？」，不叠两遍（盲审五 w32m-15） */ : '要办的事：'}</i><b>{!cert && saidW && !eventLabel(event).includes(saidW) /* 「面试（按考试面试）」是一句废话 */ ? <>{tidyUser(saidW)}{!ting && <small>{tidy(`按「${eventLabel(event)}」算`)}</small>}</> : tidy(evL)}</b></span>
            <button type="button" onClick={() => (pickerOpen ? closePicker() : setPickerOpen(true))} aria-expanded={pickerOpen}>{pickerOpen ? '收起' : '更换事项'}</button>
          </p>
        )}
        {heard && event !== 'all' && !pickerOpen && (heard.also.length > 0 || !eventLabel(event).includes(heard.w) || (event === 'anzang' && CREMATE.test(heard.q))) /* 「搬家」就是「搬家入宅」，右上有「更换事项」，不再占一行（盲审七 y32f-14） */ && <p className="alm-why-note">{heard.w && event === 'anzang' && CREMATE.test(heard.q) ? tidy('火化听殡仪馆排，不用等；下面是下葬的日子。') : heard.w && <>{tidyUser(`照${heard.w === '这句话' ? heard.w : `「${heard.w}」`}看的，不是这件，`)}<span className="nobr"><button type="button" className="dj-inline" onClick={() => setPickerOpen(true)}>点这里换</button>。</span></>}{heard.also.map((h) => <Fragment key={h.id}>{tidyUser(`你还说了${h.said ?? h.label}，`)}<button type="button" className="dj-inline" onClick={() => pick(h.id, h.q ?? heard.q, h.said, { w: '', also: [{ id: event as EventId, label: eventLabel(event), q: heard.q, ...(saidW ? { said: saidW } : {}) }] })}>{withGo(`看${h.said ?? h.label}的日子`)}</button></Fragment>)}</p>}
        {!twoCol && !(pickerOpen && event !== 'all') /* 换事项时搜索框紧跟在标题下面，已定的卡先收着（盲审二 s02f-5） */ && topPart}
        <p className="alm-label">
          <b>{tidy(["选一件要办的事", !asMember && <span className="alm-member-tag">会员</span>])}</b>
          {tidy(asMember ? '选一件，看哪天最好、几点办。' : '选一件，马上看哪天最好。' /* 会员多给什么，选了事以后再说 */)}
        </p>
        <EventPicker
          onNone={(t) => setNoPick(/听医生安排/.test(t))}
          collapsed={event !== 'all' && !pickerOpen}
          value={event}
          onPick={pick}
          onTyped={setTyped}
          radio
          search
          locked={!member}
          lead={event !== 'all' && <button type="button" role="radio" aria-checked={false} className="alm-lead" onClick={() => pick('all')}>不挑事，只看黄历</button>}
        />
        {pickerOpen && event !== 'all' && <button type="button" className="alm-pick-done" onClick={closePicker}>收起，还看「{evL}」</button>}
        {/* 第四轮 E-08：从分享链接进来，先看分享的那一天，不先摊开「我家」必填表单（长辈会以为要填自己的生日） */}
        {/* D-0022 第 22 点（B-05）：丧事类不摆「我家」表单，只问下面过世的人的生年和坟的坐向 */}
        {zang || (told?.by && (zhu || couple)) /* 从日课单来的按单子上的人算，不摆自己家的资料；上面写了按谁（盲审六 x39f） */ ? null : snap && needJia && !wantJia ? (
          <p className="alm-state" role="status">想按你自己家的情况再看一遍？<button type="button" onClick={() => setWantJia(true)}>填我家</button></p>
        ) : (
          <PickJiaCard born={coupleBorn && !ownCouple} saved={!!store.sets.length} deferForm need={plain || cardOn /* 卡片底下那句点了就能填 */ || (!teaserData && !!teaserKey && !teaser.error && !needKid && event !== 'all' && event !== 'jizao' && !SANG.has(event) && rowCard(event)) /* 卡片还在取：先不换样子，免得上下跳一次 */ ? undefined : needMode || (needKid ? 'kid' : undefined)} event={event} fold={event !== 'all' && !house} onSaved={() => { if (!member) ((was) => setFreeWas(was && event !== 'all' ? { date: was.date, tier: was.tier, event } : null))(cards[0]?.day ?? teaserData?.best /* 说第一行那天，不说这个月的「平」（r16-3） */); if (eventReady) jiaBefore.current = { month, event, days: new Map(eventData.data!.days.map((d) => [d.date, d])) }; const st = loadStore(); const now = withAlias(st, st.cur); /* fix16 D-09：宝宝的事还没填孩子，卡片和「宝宝哪天出生？」已说要填孩子生日，不再说第三遍；按哪一套算点名 */ if (needKid && now?.kids?.length) notify('已保存孩子的生日，下方按孩子的出生年挑日子。'); else if (!(KID_EVENTS.has(event) && !now?.kids?.length)) notify(`已按${now?.alias ?? (now?.name && st.sets.length > 1 ? `「${now.name}」` /* 第九轮 X11（y4-T1）：几套时点名这一套 */ : now?.single ? '我家' : famWho(now ?? {}))}重新算好：相合的日子更好，相冲、不合的差一些，往下看`); }} />
        )}
        {!twoCol && restPart}
      </div>

      <div className="alm-calwrap">
        <div className="alm-cal" ref={calRef} hidden={plain && unset /* 没说哪天考，一张没有结果的空月历不摆（010） */}>
          <h3 aria-level={2} className="sr">月历</h3>
          <div className="alm-calhead">
            <button type="button" className="alm-nav" onClick={(e) => { hold(e.currentTarget, 1500); goMonth(shiftMonth(month, -1)); }} disabled={month <= MIN_MONTH} aria-label="上个月">‹</button>
            <div className="alm-ym">
              <span className="alm-ymsel" data-l={`${y}年${y === years[0] && years[1] - y > 1 ? '（最早能查）' : y === years[years.length - 1] && y - years[years.length - 2] > 1 ? '（最晚能查）' : ''}`}>
              <select value={y} onChange={(e) => { yearSet.current = e.target.value; goMonth(`${e.target.value}-${String(m).padStart(2, '0')}`); }} aria-label="年">
                {/* 头尾两年写明是最早／最晚能查的（第四轮 L-02：「1901年、2016年」像误放）；第五轮 L-29：不再插「⋯」，像能选的项 */}
                {years.map((yy, k) => (
                  <option key={yy} value={yy}>{yy}年{k === 0 && years[1] - yy > 1 ? '（最早能查）' : k === years.length - 1 && yy - years[k - 1] > 1 ? '（最晚能查）' : ''}</option>
                ))}
              </select>
              </span>
              <span className="alm-ymsel" data-l={`${m}月`}>
              <select value={m} onChange={(e) => { const want = `${y}-${String(Number(e.target.value)).padStart(2, '0')}`; goMonth(`${y}` === todayStr.slice(0, 4) && yearSet.current !== `${y}` /* 年份是自己选的就别改（盲审七 y17f-10） */ && want < todayStr.slice(0, 7) ? `${y + 1}${want.slice(4)}` : want); } /* 十二月里选「2月」，问的是明年二月（L06f-1）；要看过去的，把年份选回来 */} aria-label="月">
                {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1} disabled={((k) => k < MIN_MONTH || k > MAX_MONTH)(`${y}-${String(i + 1).padStart(2, '0')}`)}>{i + 1}月</option>)}
              </select>
              </span>
            </div>
            <button type="button" className="alm-nav" onClick={(e) => { hold(e.currentTarget, 1500); goMonth(shiftMonth(month, 1)); }} disabled={month >= MAX_MONTH} aria-label="下个月">›</button>
            <button type="button" className="alm-today-btn" onClick={() => goDate(todayStr)} disabled={selected === todayStr}>今天</button>
            {!toolsOn && !plain && layoutBtn /* 复审 g1-40：没有别的动作时，「换成列表」不独占一行，放在「今天」旁边 */}
          </div>
          {!toolsOn && !plain && <span className="pick-layout-m">{layoutBtn}</span> /* 复审 g1-40：手机上标题行放不下，浮在说明那一行右边 */}
          {!askDay && askWhich}
          {(!plain || calm) && <p className={`alm-calnote ${eventReady && !good.length ? 'is-empty' : ''}`} role="status" tabIndex={-1}>
            {/* 第六轮 F-05、F-26、F-27（D-0023 第 12 点）：考试、看病、签约、出行这类日子定死的事，第一句先说照常去 */}
            {marking && member && eventReady && FIXED_DAY.has(event) && event !== 'kaoshi' && !(event === 'qiuyi' && (fixPick || soloCard /* 页头说过听医生安排 */)) /* 填了哪天，上一行已说 */ /* 通读 C47：考试的「钟点对方定、这里挑出门」页头已说，不再说两遍 */ && <b className="alm-fixed-lead">{tidy(event === 'qiuyi' ? '看病听医院安排，不必择时。' : CHUXING_LEAD /* D-0024 第 11 点；D-0035 F45：签约也照出行说（签约多数能自己挑） */)}</b>}
            {!marking || calm ? (
              calm && (fixedOne || fromThem) ? tidy('写着「已定」的是定好的那天，点别的日子看那天怎样。') : needCouple ? tidy('选好新人的生肖（只知道一方也行），日历上就标出婚嫁吉日；现在的点是不分新人的好日子和要避的日子。') : <><span className="alm-nw">点日期</span><span className="alm-nw">看宜忌。</span>{event === 'all' && !snap && selected !== todayStr && ((c) => c && <span className="sr">{daySaid(c)}</span>)(cells.find((c) => c.date === selected)) /* 点了哪天，读屏当场念（盲审三 t20m-4） */}</> /* 复审 g1-41：黄道、百事忌由下面图例说 */
            ) : !asMember ? (
              onCard && askWhich ? null : <>
                {tidy(teaser.error && !teaserData ? <>没连上网，连上后自动标出。{retryBtn /* 就在提示旁边，不在整月下面（盲审六 x34m-27） */}</> : `点哪天都能看「${evL}」行不行${!cardOn || teaserData!.top < 2 ? '' : allMarked ? '；会员还有理由和十二个时辰' : `；月历${named.size ? `先标 ${named.size} 天` : '上还没标'}，会员一次标全，还有理由`}。`) /* 免费看什么、会员多什么只说这一句；这个月就一天的，已经给了，后半句不说（F中7）；前半句留着，结果到了月历不往上跳 */ /* D-0039 第 1 条（第十一轮 r14-2、r06-5、r07-7） */}
              </>
            ) : !eventReady ? (
              // 第五轮 M-05：日历也没取到时只在日历上说一次，不再两句、两个重试
              eventData.error ? (evNet && !(gridNet && calNet) ? <>{errText(eventData.error, '择日')}{retryBtn}</> : <>没连上网，连上后自动标出。{retryBtn /* 就在提示旁边，不在整月下面（盲审六 x34m-27） */}</>) : !teaserData && teaserKey && !teaser.error && !(needKid && !snap) || onCard ? null /* 上面的框正说着「正在查…」，不说两遍（盲审六 x32m-19）；框里已有结果的，这句写在月历下面 */ : <>正在为{evL}择日…</>
            ) : filteredEmpty ? (
              <>{awayDay.startsWith(month) && atWin && !wkOnly ? `除了原定的${md(awayDay).replace(/（.*$/, '')}，本月工作日里没有好日子了` : cert && !wkOnly ? '本月工作日里没有好日子；图好记的日子照常去办' : atWin && !wkOnly ? '本月工作日里没有好日子' : wkOnly && !ptAvoid && !cutOn ? `本月的${wkWord}没有好日子` : '本月没有符合筛选的候选日'}。{certNear && <><span className="alm-nw">{selected?.startsWith(month) ? `${md(selected).replace(/（.*$/, '')}往后最近的好日子是` : '最近的好日子是'}</span><button type="button" onClick={() => goDate(certNear)}>{nextYr(certNear)}{md(certNear)} ›</button></>}{(wkOnly || cutOn || ptAvoid) && <button type="button" onClick={() => { changeWeekend(false); setPtAvoid(false); uncut(); }}>取消筛选</button>}</>
            ) : onCard && good.length && !noHours.length && !kaishiOut.length && !(todayLate && !good.some((d) => d.date === todayStr)) ? null /* 有几天、哪天好，上面那张卡刚说过 */ : good.length ? (
              // 第五轮 F-98：只有满月落在这个月才说「满月之后」；F-11：「平」也能办；F-79：0 天时指到全年
              <>
                {!onCard && <>{inWord}{atWin ? '工作日里' : wkOnly ? wkWord : ''}{manyueFrom && manyueFrom > todayStr && manyueFrom.slice(0, 7) === month ? '满月之后' : ''}{top ? <>{zang ? '能用来' : '宜'}{doL}的<span className="alm-nw">{zang ? '日子' : goodWord}</span> <span className="alm-nw"><b>{tidy(top)}</b> 天</span></> : <>没有{zang ? '能用来' : '宜'}{doL}的<span className="alm-nw">{zang ? '日子' : goodWord}</span></> /* 2026-12-17：不写「好日子 0 天」 */}{flat > 0 && <>，<span className="alm-nw">{top ? '另有' : '有'} {flat} 天</span>可以<span className="alm-nw">考虑</span>{/* 第九轮 iOS 终版：「可以考虑」不再整块不拆，行尾不空一截 */}<span className="alm-calnote-ping">{tidy('（「平」也能办，只是几部书说法不一或另有小不利）')}</span></>}</>}
                {/* 第七轮 N2（x4 k9）：手机第一屏就写出本月最好的一天（和免费预告同一说法），点了跳过去；按远近排的不说「最好」 */}
                {todayLate && !good.some((d) => d.date === todayStr) && <>（今天本来可以，但好钟点过了，不算在内）</>}
                {event === 'chuxing' && !onCard && !top && rank.best[0] && !skip?.includes(rank.best[0].date) && <>；相对最好的是<span className="alm-nw"><button type="button" className="dj-inline alm-calnote-best" onClick={() => showDay(rank.best[0].date)}>{endR(md(rank.best[0].date))}</button></span>{/* 第十轮复测 p07-2：没有宜日的月份，直接给相对最好的一天 */}</>}
                {calBest && KID_EVENTS.has(event) && !kid && !needKid /* 设计复审 g2-A2：本月最好的一天页头「本月最好…」和下面「最好」卡都说了，这里只说数量；没填宝宝生日的照旧提醒先看哪天 */ && <>；{KID_EVENTS.has(event) && !kid ? '还没填宝宝生日，先看' : guiyueDay(rank.best[0].cautions) ? '等级最好的是' : '最好的一天是'}<span className="alm-nw"><button type="button" className="dj-inline alm-calnote-best" onClick={() => showDay(rank.best[0].date)}>{endR(md(rank.best[0].date))}</button>，{tierOf(rank.best[0])}{guiyueDay(rank.best[0].cautions) ? '（农历七月）' : '' /* 第八轮 R8 */}{noHours.length > 0 && rank.best.length <= 1 ? '；' /* 分号跟在不折行的一段里，不落到下一行行首 */ : ''}</span>{rank.best.length > 1 ? `（并列的还有 ${rank.best.length - 1} 天）` : ''}</>}
                {/* 第七轮 x18：点了店铺后整天从候选里消失的，说清为什么 */}
                {/* 第七轮 x6（fix14 K4）：日历标「平」、只在清早夜里能用的日子，不列进候选，也说一句 */}
                {/* 前面手机上「另有 N 天可以考虑」后面的说明是隐藏的，这里若用括号，读着像在解释那 N 天（2 个日期对「1 天」）；改成另起一句 */}
                {noHours.length > 0 && <span className="alm-calnote-nohour">{tidy([`${onCard || (calBest && KID_EVENTS.has(event) && !kid && rank.best.length <= 1) ? '' : '；'}${shopHour(event) && placeName ? `按「${placeName}」大门朝向排时辰，` : ''}`, ...noHours.flatMap((d, k) => [k ? '、' : '', <span key={d.date} className="alm-nw">{`${Number(d.date.slice(5, 7))}月${Number(d.date.slice(8))}日`}</span>]) /* 第九轮 U2（ios17-9）：日期不拆成「1｜月5日」 */, '白天没有能用的时辰，不列；非办不可的，按方便的钟点办' /* 和「挨个比」那里一个说法（盲审六 x03m-10） */] /* 第八轮 X2-2：不说「只算平」，读着不像被另眼看待 */)}</span>}
                {certNear && !onCard && good.length > 0 && <>。最近的好日子：<button type="button" onClick={() => goDate(certNear)}>{endR(`${nextYr(certNear)}${md(certNear)}`)}<span className="go" aria-hidden="true"> ›</span></button></>}
              </>
            ) : month < todayStr.slice(0, 7) ? (
              // 2026-12-14（交互自查）：整个月已经过去的，不说「本月剩下的日子没有…」
              <>{y}年{m}月已经过去了，要办的请看往后的日子。<button type="button" onClick={() => goMonth(todayStr.slice(0, 7))}>回到本月<span className="go" aria-hidden="true"> ›</span></button></>
            ) : cardSaid ? (
              livingWhy || (todayLate ? tidy('今天本来可以，但好钟点过了。') : null)
            ) : manyueLater ? (
              <>
                {kidName}{kidMark}在{daysTo(manyueLater, todayStr) > 180 && nextYr(manyueLater)}{md(manyueLater)}，{kidMark}前的日子不推荐
                <button type="button" onClick={() => goMonth(manyueLater.slice(0, 7))}>看{Number(manyueLater.slice(5, 7))}月<span className="go" aria-hidden="true"> ›</span></button>
              </>
            ) : kidPast ? (
              // 第六轮回归 F-98：满月酒、剃胎头只看满月后 30 天（D-0023 第 15 点），过了这段的月份不说「最近的好日子是本月某天」
              <>{kidName}{evL}一般在{kidFrom === manyueFrom || kidFrom === bairiFrom ? kidMark : '那天'}后 {KID_SPAN} 天内办（{[kidFrom!, shiftDay(kidFrom!, KID_SPAN)].map((x) => `${Number(x.slice(5, 7))}月${Number(x.slice(8))}日`).join('到')}），这个月已过了这段时间；{event === 'manyue' && bairi?.startsWith(month) ? `百日（${Number(bairi.slice(5, 7))}月${Number(bairi.slice(8))}日）在这个月，日历上标了「百日」；办百日宴在上面选「百日宴」（古书没有百日，按满月酒的判定看）` : '还想这个月办的，点日历上的日子看等级'}</>
            ) : goodPast ? (
              // 第四轮 F-10（k4）：不是「都已过去」，是剩下的日子都不合适
              <>
                {/* fix16 B1-12：看的是还没到的月份（好日子没有过去的），不说「剩下的」；能办的几天是时段里没有能用的时辰 */}
                {tidy(untilSay === '本月' && eventData.data!.days.some((d) => isGood(d) && d.date < from) ? `本月剩下的日子没有宜${doL}的了${zhu ? `（已按${jiaWord}的情况算）` : ''}${todayLate ? '；今天本来可以，但好钟点过了' : ''}` : `${untilSay}没有宜${doL}的日子${((xs) => (xs.length ? `（${xs.join('；')}）` : ''))([zhu ? `已按${jiaWord}的情况算` : '', eventData.data!.days.some((d) => isGood(d) && d.date >= from && noHourDay(d)) ? `几部书说能办的那几天，${doL}的时段里都没有能用的时辰` : ''].filter(Boolean))}`)}
                {nearStatus ?? (nextGood ? <>{tidy(sayPage(gapSay)) /* 回归 rg2 w9-B2、v4-B1：「新娘」按这一页的叫法 */}{flatBtn ? <>。{flatBtn}<br /></> : '，'}<span className="alm-nw">{nextWord /* 2026-12-15：按钮自成一行，前面这几个字不拆，末行不只剩「子是」 */}</span><button type="button" onClick={() => goDate(nextGood)}>{withGo(`${nextYr(nextGood)}${ngMd(nextGood)}`)}</button>{otherBtn}{zang && nextGood.slice(0, 7) > shiftMonth(month, 5) ? <span className="alm-teaser-sang">{zancuo('到那时前后', event, eventData.data?.days)}</span> : '' /* 第八轮第二轮 pick#12（x20-B2）：好日子已过的月份也说暂厝 */}</> : month < MAX_MONTH && <button type="button" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月<span className="go" aria-hidden="true"> ›</span></button>)}{noNearBurial}
              </>
            ) : (
              <>
                {/* 第六轮 F-05、F-26（D-0023 第 12 点）：日子定死的事第一句先说照常去 */}
                {tidy(`${untilSay}没有宜${doL}的日子`)}{monthSha}
                {/* 第五轮 A-08：补标点；丧事不把半年以后的日子当「最近」，说暂厝、调兼向 */}
                {/* 第六轮 F-83：子山这类整年都犯的，说清今年、下一年各犯什么，和出日课同一个最早日期，并给做法 */}
                  {nextGood && zang && nextGood.slice(0, 7) > shiftMonth(month, 5) && zangYearWhy && !zangRuns.length /* 第八轮 R9-2：上面「坟背靠的方向整年的讲究」已说 */ ? `，${say(zangYearWhy)}` /* 第八轮 T3.8：和页顶同说「差一些」 */ : ''}{shaRest /* 第八轮 R9-1（k23） */}
                {nearStatus ?? (nextGood ? <>{tidy(sayPage(gapSay)) /* 回归 rg2 w9-B2、v4-B1：「新娘」按这一页的叫法 */}。{flatBtn && <>{flatBtn}<br /></> /* 第十轮复测 p22-N2：近的「平」先说，再说远的好日子 */}<button type="button" onClick={() => goDate(nextGood)}>{zang && nextGood.slice(0, 7) > shiftMonth(month, 5) ? `按${FEN_ZUO}算，最早要到` : zang ? '最近可用的一天：' : '最近的好日子：' /* 复审 g2-51 */}{nextYr(nextGood)}{ngMd(nextGood)}<span className="go" aria-hidden="true"> ›</span></button>{otherBtn}{/* fix16 F-09a：按钮占满一行时「。」掉到下一行行首；这句另起一段、句号放句尾 */}{zang && nextGood.slice(0, 7) > shiftMonth(month, 5) ? <span className="alm-teaser-sang">{zancuo('到那时前后', event, eventData.data?.days)}</span> : ''}</> : yearNearKey ? (smDrop ? `，到${ng0!.slice(0, 4)}年${Number(ng0!.slice(5, 7))}月起的 12 个月也都没有合适的日子` : `，往后 ${zang ? '3 年' : '12 个月'}也没有合适的日子`) /* 第二十轮 H1：服务器没给（或给的那天逢上马杀日）时是在 12 个月里找的 */ : '，往后三年也没有合适的日子')}{noNearBurial}{/* 走查 2026-12-20：句子在这里说完，按钮另起；原来逗号结尾像话没说完 */}
                {livingWhy && <span className="alm-teaser-sang">{livingWhy}</span>}
                {month < MAX_MONTH && <button type="button" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月<span className="go" aria-hidden="true"> ›</span></button>}
                {event === 'jiaqu' && month < MAX_MONTH && <button type="button" onClick={() => { changeWeekend(true); openYear(); }}>看全年{wkWord}</button>}
              </>
            )}
          </p>}
          {/* 走查 2026-12-20：月历上方的动作（看候选、看全年、筛选周末、换成列表）原来分在三处、三种样子（下划线字、方按钮、胶囊），排成一行、同一种按钮 */}
          {/* 第六轮 F-87：全年列表在页面最下方不好找，这里一直给一个入口；L-01：手机上没有底部浮条，跳到候选的入口放这里 */}
          {toolsOn && !(idle && settled) /* 定了日子再翻别的月，看候选、看全年照样在（盲审七 y33f-2） */ && <div className="pick-tools">
            {!calm /* 定了那天，名单和全年收着，不给点了没反应的钮 */ && <>
              {(!eventReady || good.length > 1) /* 只有一天的上面那张卡写了，点了没有单子（盲审二 s22m-2） */ && <span className="alm-calnote-go"><button type="button" className="dj-inline" disabled={!eventReady} onClick={() => (yunOff ? (setYunOn(true), setTimeout(toCands, 60)) : toCands())}>看候选</button></span>}{/* 复审 g2-12：不加「↓」 */}
              <button type="button" onClick={openYear}>看全年</button>{/* 第九轮 X11（ios17pm-7）：两处同一说法 */}
            </>}
            {layoutBtn}
          </div>}
          {!onCard && leastSay}
          {shanBlock?.length && zhu?.shan ? (
            <p className="alm-why-note alm-shan-block">
              {/* 上面那张「这一年不宜」已经说了是哪一方、哪些事：这里只解释叫法，不说第二遍 */}
              {!zang && yearDown.length > 0 ? tidy(`${shanBlock.map((x) => `「${x}」是${SHA_PLAIN[x] ?? '当年凶神占了这一方'}`).join('。')}。${RUSH}`) : <>{placeLabel || '我家'}大门朝{menXiang(zhu.shan).dir}。按古法，房子坐的那一方（大门背后）{sayPage('今年逢') /* 看明年的写哪一年 */}{squeeze(shanBlock.map((x) => `「${x}」（${SHA_PLAIN[x] ?? '当年凶神占了这一方'}）`).join('、'))}，一整年都不宜{event === 'dongtu' || event === 'xiuzao' ? '' : `${evL}、`}破土、动土、盖房这类事{nextGood ? '，上面已列出往后最近的好日子' : ''}{tidy('。只搬进去住、不动工的不受影响；楼房里面装修看「室内装修」，也不受这一条影响。')}{tidy(RUSH)}</>}
            </p>
          ) : null}
          {outside && <p className="pick-outside" role="status">手选的{md(selected!)}不在筛选结果内，仍可查看。
            {good[0] && <button type="button" onClick={() => showDay(good[0].date)}>改看{md(good[0].date)}</button>}
          </p>}
          {mineOn && member && <p className="alm-state" role="status">{tidy(`${mine.length ? `已圈 ${mine.length} 天` : '正在圈日子'}：点能办的那几天，再点一下就取消，可以翻到别的月份接着圈。`)}<button type="button" className="dj-inline" onClick={() => { setMineOn(false); requestAnimationFrame(() => document.querySelector('.pick-mine h3, .pick-mine')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })); }}>{withGo(mine.length ? '圈好了' : '不圈了') /* 一天没圈不叫「圈好了」（盲审七 y33f-12） */}</button></p> /* 按下去翻回月历，得看得见在圈（盲审三 t03m-6） */}
          <div className={`alm-grid ${listView ? 'as-list' : ''} ${marking ? 'is-marking' : ''}${SANG.has(event) ? ' is-sang' : ''}${mineOn ? ' is-picking' : ''} ${(fetchedSame || monthData.error) && (!marking || !member || eventReady) ? '' : 'is-loading'}`} role="group" aria-label="日历：方向键换一天，回车选定" aria-busy={!fetchedSame && !monthData.error} onPointerDown={() => { keyboardDay.current = ''; setCursorDate(undefined); }} onClick={(e) => {
            const cell = (e.target as HTMLElement).closest<HTMLButtonElement>('button.alm-cell');
            const day = cell?.dataset.date;
            if (!day || cell?.disabled) return;
            if (mineOn && member && day >= todayStr) { toggleRest(day); return; } // 第十轮：圈日子时点一下是圈、再点取消
            if (plain) { goDate(day); requestAnimationFrame(() => document.querySelector('.pick-exam, .pick-fixed')?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() })); } // 答话在上面那张卡里
            else if (day === selected && (e.detail > 0 || !keyboardMonth.current)) showDay(day);
            else { goDate(day); if (e.detail > 0) setTimeout(() => { const p = document.querySelector('.pick-now-row > p'); const over = WIDE?.matches /* 两栏的右边那张卡就在眼前，左边月历不动（盲审七 y30m-5）；卡滑下去了的回到卡头（y30m-12） */ ? (event === 'all' ? Math.min(0, (sideRef.current?.getBoundingClientRect().top ?? 72) - 72) : 0) : p ? p.getBoundingClientRect().bottom - innerHeight + 110 : 0; if (over > 14 || over < 0) window.scrollBy({ top: over, behavior: scrollBehavior() }) /* 只滑够看见，刚点的那一行留在屏上（盲审六 x46m-9） */; }, 120); } // 说这天行不行的那句压在底栏下面，点了像没反应（盲审三 t01f-6）；看得见的不动
          }} onFocus={(e) => {
            const date = (e.target as HTMLElement).dataset.date;
            if (date && date === keyboardDay.current) setCursorDate(date);
          }} onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setCursorDate(undefined);
          }} onKeyDown={(e) => {
            // 与启动月历相同，不能拦截浏览器后退、前进或输入法组合键。
            if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.nativeEvent.isComposing) return;
            // 方向键在日历里挪（第三轮 L-10：每天一个 Tab 停顿、不支持方向键）；Tab 只停在一个日子上
            const current = (e.target as HTMLElement).closest<HTMLButtonElement>('.alm-cell')?.dataset.date;
            const step = listView && /^Arrow(Up|Down)$/.test(e.key) ? (e.key === 'ArrowUp' ? -1 : 1) : calStep(e.key);
            if (!current || !step) return;
            e.preventDefault();
            const next = shiftDay(current, step);
            if (next < MIN_DAY || next > MAX_DAY) return;
            keyboardDay.current = next;
            if (next < foldTo && next.startsWith(month)) { setEarlier(true); requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`.alm-cell[data-date="${next}"]`)?.focus()); return; }
            if (next.startsWith(month)) {
              e.currentTarget.querySelector<HTMLButtonElement>(`[data-date="${next}"]`)?.focus();
              revealKeyboardDay();
            } else {
              focusDay.current = next;
              goMonth(next.slice(0, 7));
            }
          }}>
            {/* 未取得服务器月历时，明确本机能显示的内容。 */}
            {!fetchedSame && (calNet || (slowMonth === monthKey && !monthData.error)) && <p role="status" className="alm-wait alm-grid-wait">{tidy(monthData.error ? <>{errText(monthData.error, marking && member && eventData.error ? '日历和择日' : '日历')}{localCalendar ? '农历、节气照画，吉凶等连上网再标。' : '可先选公历日期。'}{!(event !== 'all' && (eventData.error || (teaser.error && !teaserData))) /* 月历上面那句已带「重试」 */ && retryBtn}</> : `正在查 ${m} 月${event === 'all' ? '的黄历' : evL + '的日期'}…`)}</p>}
            {fetchedSame && quiet && evOn && (member ? eventData.loading : teaser.loading) && <p role="status" className="alm-wait alm-grid-wait">{tidy(`正在查 ${m} 月${evL}的日期…`) /* 定过的那件，上面不摆「正在查」的框，月历空着像一天都没有（盲审五 w25f-3） */}</p>}
            {foldTo && <button type="button" className="pick-early" onClick={() => setEarlier(true)}>{endR(`看 1${Number(foldTo.slice(8)) > 2 ? `–${Number(shiftDay(foldTo, -1).slice(8))}` : ''}日（已过）`)}</button>}
            {'一二三四五六日'.split('').map((w, i) => <span key={w} className={`alm-wk ${i >= 5 ? 'is-weekend' : ''}`}>{w}</span>)}
            {publicDays ?? renderDays()}
          </div>
          {onCard && marking && member && !calm && !eventReady && !eventData.error && !!teaserData && <p className="alm-calnote" role="status">{`正在为${evL}择日…`}</p>}
          {/* 晚到的话都放在月历下面：插在上面会把整张月历顶下去，正要点的那天就点错了（盲审六 x46m-3） */}
          {sujiAlt && marking && member && eventReady && good.length > 0 && !filteredEmpty && !calm && <p className="alm-calnote" role="status">{tidy(`${sujiLead(sujiSay)}想避开的，往后最近的好日子：`) /* 整句进同一次 tidy：末行不只剩「子：」 */}{/* 审图 2026-12-21：按钮单占一行（redesign.css .alm-calnote button 是 flex），前面用冒号引出，按钮后不跟标点，下一行不以「。」「；」起头 */}<button type="button" onClick={() => goDate(sujiAlt)}>{endR(`${nextYr(sujiAlt)}${md(sujiAlt)}`)}<span className="go" aria-hidden="true"> ›</span></button>{sujiMid.length > 0 && tidy(`更早的${sujiMid.map((d) => `${Number(d.date.slice(5, 7))}月${Number(d.date.slice(8))}日（${tierOf(d)}，${((n) => (n.startsWith('按') ? n : `逢${n}`))((sujiNames(d.cautions)[0] ?? '俗忌').replace(/（.*?）/g, ''))}）`).join('、')}也能办，介意俗忌的才往后。`)}{flatMid.length > 0 && tidy(`${sujiMid.length ? '再早' : '更早'}的${flatMid.map((d) => dayLabel(d.date)).join('、')}是「平」，照常办也行。`) /* 第九轮 X9（v4-B3）；回归 rg2 N5：「按闽台通书…」前不加「逢」；第九轮二遍回归 N-C：不放进括号，免得括号套括号 */}</p>}
          <div className={`alm-legend${SANG.has(event) ? ' is-sang' : ''}`}>
            {marking && member && !plain ? (
              <>
                {/* 五个等级一行五格：上面是格子里的样子，下面一个词（凶日没有记号，只把日期印灰） */}
                <span className="alm-legend-tiers">
                  <span><em className="seal-key is-top">上吉</em>最好</span>
                  <span><em className="seal-key" data-lv="次吉">次吉</em>可以办</span>
                  <span><em className="seal-key" data-lv="平">平</em>可考虑</span>
                  {!ONLY_GOOD.has(event) && <><span><em className="seal-x-key">凶</em>不宜</span>
                  <span><em className="seal-x-key is-dx">大凶</em>要避开</span></>}
                </span>
                {cells.some((c) => c.judged && c.date >= todayStr && isGood(c.judged) && !canUse(event, c.judged)) && <span><em className="seal-key is-nohr" data-lv="平">没吉时</em>{tidy('是「平」，但白天没有能用的时辰')}</span>}
                {cells.some((c) => c.judged && c.date >= todayStr && !isGood(c.judged) && fixedDay(c.judged.cautions)) && <span><em className="seal-key" data-lv="平">节令</em>按节令照习俗当天办</span>}
                {cells.some((c) => ringed.includes(c.date)) && <span><i className="alm-ring-key is-tick" />你圈的几天</span>}
                {cells.some((c) => c.inMonth && held.includes(c.date) && !ringed.includes(c.date)) && <span><i className="alm-ring-key is-held" />先放着的</span>}
                {cells.some((c) => c.date === todayStr) && <span><i className="sq-today" />今天</span>}
                {zhu && cells.some((c) => c.judged && c.date >= todayStr && jiaMove(c.judged)) && <span><i className="alm-mv-key"><b className="is-up">↑</b><b className="is-down">↓</b></i>{tidy(`因${jiaWord}${zang && zhu.fen && jiaWord !== '坟的坐山' ? '、坟的坐山' : ''}的情况变好、变差的（点开看原因）`)}</span>}
              </>
            ) : marking ? (
              <>
                {/* 设计复审 g1-A4：免费选了事，月历不画黄道、百事忌的点，图例也不写 */}
                {stamped > 0 && !plain && <span>{['上吉', '次吉', '平', '凶', '大凶'].filter((x) => stampTiers.has(x) && (x !== '平' || stampTiers.size === 1)).map((x) => <em key={x} className={`seal-key${x === '上吉' ? ' is-top' : ''}`} data-lv={x}>{x}</em>)}{tidy(cutOn ? '只标了你问的' : allMarked && cardOn ? `${teaserData?.best?.tier === '平' ? '能办的都标着' : '好日子都标着'}${stamped >= teaserData!.top + teaserData!.flat ? restSay : ''}` : !allMarked && named.size && teaserData!.top > named.size ? `先标 ${named.size} 天，另有 ${teaserData!.top - named.size} 天好日子，点到那天能看` /* 数和标的对不上，就地说清（盲审四 v25f-2） */ : (teaserData?.sang?.length ?? 0) > stamped ? '只标了先列的几天，别的能用的日子上面都列着' /* 免费出殡：空白的不是不行（盲审三 t10f-10） */ : soloCard && !SANG.has(event) ? `能办的都标着${restSay}` /* 修坟这类也写清空着的（盲审七 y34f-22） */ : '')}</span>}
                {!stamped && !plain && cardOn && !snap && !teaserData!.top && !teaserData!.flat && restSay && <span>{tidy(restSay.slice(1))}</span> /* 一格都没标，免费的不知道空着是什么意思（盲审二 s06f-8） */}
                {stamped > 0 && !plain && stampTiers.size > 1 && stampTiers.has('平') && <span><em className="seal-key" data-lv="平">平</em>可考虑</span>}
                <span><i className="sq-today" />今天</span>
              </>
            ) : (
              <>
                <span><i className="dot is-yi" />黄道</span>
                {cells.some((c) => c.soft && c.date >= todayStr) && <span><i className="dot is-yi is-soft" />黄道，但能办的事不多</span>}{/* 没点的也说一声（盲审五 w30f-8） */}{!marking && <span>{tidy(`没有点：平常日子${cells.some((c) => c.inMonth && c.date < todayStr) ? '（过了的不标）' : ''}`)}</span>}
                <span><i className="dot is-ji" />大事另挑</span>
                <span><i className="sq-today" />今天</span>
                {zhu && <span>小点不按生日算</span> /* 点开那天才说冲不冲你（盲审二 s01f-6） */}
              </>
            )}
            {holRegion && holMod && <span className="alm-nw"><i className="alm-hol-key">休</i>放假{holRegion === 'cn' && <><i className="alm-hol-key is-work" style={{ marginLeft: 12 }}>班</i>调休上班</> /* 两个一组，「班」不单掉一行 */}</span>}
            {holRegion && holMod && cells.some((c) => { const h = hol(c.date); return !!h && holMod.partialHoliday(h); }) && <span><i className="alm-hol-key is-part">休</i>虚框的只在部分州放</span>}
          </div>
          {holRegion && holMod && y >= holMod.FIRST_YEAR && holMod.isGuessYear(y, holRegion) && <p className="alm-calnote">{tidy(holRegion === 'cn' || holRegion === 'hk' ? `${y}年的放假安排官方还没公布，只标法定的节日${holRegion === 'cn' ? '，调休上班没标' : '，逢星期日的补假没标'}。` : y < holMod.listedFrom(holRegion as 'mo' | 'tw' | 'sg' | 'my' | 'jp' | 'uk') ? `${y}年${REGION_NAME[holRegion]}的假日没有收录。` : holRegion === 'tw' ? `${y}年台湾的办公日历表官方还没公告，假日没有标。` : `${y}年${REGION_NAME[holRegion]}的公众假期官方还没公布，假日没有标。`)}</p> /* 原来收在「日历标假日」里，图例写着「班 调休上班」，以为那年不调休（盲审六 x57m-5） */}
          {((xs) => xs.length > 0 && <p className="alm-own-list">{tidy(`${xs.join('，')}。`)}</p>)(cells.filter((c) => c.date.startsWith(month)).flatMap((c) => (c.jq ? [`${c.day}日也是${c.jq}`] : c.subKind === 'month' && c.sub.startsWith('闰') ? [`${c.day}日起是${c.sub}`] : [])) /* 盲审二 s29m-M2、L2 */)}
          {!!myDays?.length && <p className="alm-own-list"><i className="alm-own" aria-hidden="true" />{tidy('你的日子：')}{myDays.map((x, i) => <span key={x.date + x.name}>{i > 0 && '，'}<a href={x.hash}>{tidyUser(`${Number(x.date.slice(8))}日 ${x.name}`)}</a></span>)}</p>}
          {event === 'all' && !snap && selected !== todayStr && selected?.startsWith(month) && ((c) => c && (
            <div className="pick-now-row">{/* r36f-5：点了一天，月历底下当场有一行 */}
              <p>{daySaid(c)}</p>
              <button type="button" className="pick-day-details" onClick={() => showDay(c.date)}>{withGo('看这天')}</button>
            </div>
          ))(cells.find((c) => c.date === selected))}
          {/* 第十一轮 r13-10、r29-4、r29-6：点了哪天，月历下面当场说一句（读屏跟着念），旁边就能定 */}
          {marking && !plain && !needKid && selected?.startsWith(month) && !pickerOpen && (
            <div className="pick-now-row">
              <p role="status">{tidyUser(((s: string) => (calm ? s : hitSay(s)))(calm ? (fixedOne || fromThem ? `${md(selected)}，${fixedOne?.name ?? dayName(event as EventId, evL)}：已定这天${badFixed ? `，${badFixed.replace(/^这天/, '')}` : ''}` : fromCal ? `${md(selected)}，${cal0!.name || evL}${selected < todayStr ? '：已经办过了' : `：${stillGo(event, cal0!.name || evL)}`}` : `${md(lastDone?.date ?? selected)}，${fin!.name}：${finWord(fin!.name)}`) : doneHere ? `${md(selected)}，${evL}：${finWord(evL)}` : pickedSay ? `${md(selected)}${pickedGo ? '' : `，${op ? doL : evL}`}：${pickedSay}${proDays.some((x) => x.date === selected) ? '。日课单里已定这天' : ''}` : ''))}{!calm && !doneHere && ((pickedSay && pickedGo && !ELSE_FOLD.has(event) && elseSay(pickedTier!, event, goName)) || pickedJl || badWhy || amSay) && <small>{tidy([pickedGo && badWhy /* 先说为什么，再说另挑 */, pickedSay && pickedGo && !ELSE_FOLD.has(event) && elseSay(pickedTier!, event, goName), pickedJl ? folkElse(event, pickedTier!) : '', !pickedGo && badWhy, amSay].filter((x): x is string => !!x).map((x) => `${x.replace(/。$/, '')}。`).join(''))}</small>}</p>
              {dayHit && <p className="alm-why-note">{tidyUser(`一家人一起走的：这天冲${dayHit}，当天稳着来。`) /* 37c-3：为谁办只选得了一位，冲到同车的也说 */}</p>}
              {boneSay && <p><small>{tidy([boneSay, <a key="b" className="dj-inline" href={`#/pick?e=${boneOf}&m=${selected.slice(0, 7)}&d=${selected}`}>{withGo(boneOf === 'shigu' ? '看「拾骨」' : '看「修坟改葬」')}</a>])}</small></p>}
              {fewLine && !pickedJl && !fixAsk /* 有「哪天签？」那格的，那里说了 */ && <p className="alm-why-note">{tidy(cert ? noInlaw(fewLine) : fewLine)}</p>}
              {cert && !calm && !doneHere && (!officeDay(selected) || (selected ?? '9') < ageFrom) && <p className="alm-why-note">{tidy(certSay)}</p> /* 民政局不上班，摆在「定这天」上面（盲审三 t04f-4） */}
              {swap && !kaishiSel && !calm && !idle && !doneHere && <button type="button" className="pick-day-details is-swap" onClick={() => showDay(swap.date)}>{tidy(`${outDays.length === 1 && outDays[0] === swap.date ? '回去看原定的' /* 已经定的就是它，不叫「换到」（盲审三 t04f-10） */ : '换到'}${nearMd(swap.date)}${swap.tier ? `，${swap.tier}` : ''}`)}<span className="go" aria-hidden="true"> ›</span></button>}
              <button type="button" className="pick-day-details" onClick={openBooks}>{tidy(pickedSay ? '看这天' : `看${md(selected)}的通用宜忌`)}<span className="go" aria-hidden="true"> ›</span></button>
              {canFix && !((mineOn || (swapHere && restFor === evL && mine.length > 0 /* 圈完了，顶上那颗不叫人换到没圈的那天（盲审七 y06m-9） */)) && !mine.includes(selected)) /* 正在圈日子，没圈的那天先不给定（盲审七 y33f-24） */ && <button type="button" className={`pick-day-details is-fix${/凶/.test(pickedTier || '') && !pickedJl ? ' is-xiong' : ''}`} aria-pressed={fixedDays.includes(selected)} onClick={() => fixThis()}>{fixedDays.includes(selected) ? '✓ 已定这天' : swapHere ? swapSay(selected, todayStr) : fixSay}</button>}
              {canFix && swapHere && !swapOld && !mineOn && (FOR_WHO.has(event) || event === 'yanke') && <button type="button" className="dj-inline is-xin" onClick={() => fixThis(evL, false, true)}>不换，再加这天</button> /* 几个孩子各定各的，不是要换（盲审七 y26f-5） */}
              {swap && kaishiSel && !calm && !idle && !doneHere && <button type="button" className="dj-inline is-xin" onClick={() => showDay(swap.date)}>{withGo(`新店挑${nearMd(swap.date)}`)}</button>}
            </div>
          )}
          {marking && !askDay && !(needKid && !snap) /* 还没填宝宝生日，月历上没有哪天可加 */ && (!member || (eventReady && !!selJudged && !selEarly)) && <span ref={setCalSlot} className={`pick-cal-slot${badNow ? ' is-minor' : ''}`} />}
          {marking && member && eventReady && !needKid && !quiet && !plain && <MyDays ev={event} was={restFor !== evL ? restFor : ''} still={goSay()} days={mine} on={mineOn} setOn={(v) => { setMineOn(v); requestAnimationFrame(() => (v ? calRef.current : mine.length ? document.querySelector('.pick-mine h3') : null)?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })) /* 月历在上面，翻到眼前好圈（盲审二 s03m-10） */; }} clear={() => { saveRest([]); setMineOn(false); }} remove={toggleRest} pick={showDay} loadKey={`${event}:${coupleKey(couple)}:${zhuKey(zhu)}`} load={basisAt} judge={judgeDays} addRange={addRange} min={from} max={shiftDay(todayStr, 400)} hour={bestHourOf} ics={(j, b) => ((h) => calDay({ set: true, ev: event, name: evL, date: j.date, tier: tierOf(j), zang, hours: KID_BANQUET.has(event) || cert ? undefined : b?.hours, ban: h.ban, win: h.win }))(hourPlan(event as EventId, j.cautions, b?.hours ?? [], couple))} opts={{ cert, single: jia.single, owners, jiaWord, grave: zang }} doWhat={doL} note={(d) => ((h) => (h && !h.work ? `，${h.name}` : ''))(hol(d))} banquet={KID_BANQUET.has(event)} retryText={(e) => errText(e, '择日')} hint={COUPLE_EVENTS.has(event) ? (couple?.brideGz && couple.groomGz ? '' : '现在只按生肖排；填了两人的出生年月日，先后可能会变。') : zhu || kidGz || zang ? '' : leadBirth(jia) ? '还没选为谁办；选了以后，先后可能会变。' /* r37-4 */ : '还没填出生年月日；填了以后，先后可能会变。'} share={{ opts: { single: jia.single, owners: shareOwners, jiaWord: shareWord, grave: zang }, url: `${shareBase()}#/pick?e=${event}` }} out={outDay && outDay.date.length > 7 && !mine.includes(outDay.date) ? <>{tidy('能改日子的，')}{(outDay.word === '后面的好日子：' && mine.some((d) => d > outDay.date) ? '最近的好日子：' /* 圈的在它后头，它不算「后面」（盲审七 y33f-11） */ : outDay.word).replace(/：$/, '是')}<button type="button" className="dj-inline" onClick={() => showDay(outDay.date)}>{endR(`${nextYr(outDay.date)}${md(outDay.date)}`)}<span className="go" aria-hidden="true"> ›</span></button></> : null} />}
          {/* 第十轮 p09-8：几件事想同一天办。丧事各有先后不凑一天；宝宝的事要从满月起算，不放 */}
          {marking && !zang && !SANG.has(event) && !KID_EVENTS.has(event) && !cert && member && !needKid && !quiet && !plain && <AlsoEvents ready={eventReady} event={event as EventId} month={month} ahead={ahead} jia={jia} today={todayStr} pick={showDay} next={() => goMonth(shiftMonth(month, 1))} />}
          {event !== 'all' && rowCard(event) && !exam && !SANG.has(event) && !KID_EVENTS.has(event) && !/^(jiaqu|jizao|jisi)$/.test(event) && !snap && !quiet && todayStr < '2099-10' /* 只能查到 2099 年底 */ && <Suspense fallback={null}><YearImage event={event} name={evL} today={todayStr} from={from0Of('')} ask={askMonth} whose={yearWhose} q={couple ? `${couple.bride ? `&b=${couple.bride}` : ''}${couple.groom ? `&g=${couple.groom}` : ''}` : ''} auto={yearImg} /></Suspense>}
          {/* 第五轮 F-86：太岁冲生肖整年都在，只说一次，不在每天重复；不影响挑哪天，放月历下面，晚到也不把月历顶下去 */}
          {taisui.length > 0 && !quiet && !plain && <p className="alm-why-note">{tidy([taisui.map((t) => plainXz(t, jia.single, false, owners)).join('；'), "。"])}</p>}
          {/* 第十轮 p35-8：默认按手机时区选好，八个地区收起来 */}
          <details className="pick-hol"><summary>{tidy(`日历标假日：${holRegion ? REGION_NAME[holRegion] : '不标'}`)}</summary><p className="alm-hol-pick">
            {/* 胶囊按钮，和全站一样（第四轮 L-36：原生下拉） */}
            <span className="alm-hol-btns" role="group" aria-label="日历标假日">
              {([['', '不标'], ['cn', '中国大陆'], ['hk', '中国香港'], ['mo', '中国澳门'], ['tw', '中国台湾'], ['sg', '新加坡'], ['my', '马来西亚'], ['jp', '日本'], ['uk', '英国（英格兰、威尔士）'], ['us', '美国（联邦）'], ['ca', '加拿大（联邦）'], ['ca-on', '加拿大安省'], ['ca-bc', '加拿大卑诗省']] as [HolidayRegion | '', string][]).map(([v, t]) => (
                <button key={v} type="button" ref={holRegion === v ? revealHoliday : undefined} aria-pressed={holRegion === v} onClick={() => { setHolRegion(v); writeLocal('huangli.holiday', v); }}>{t}</button>
              ))}
            </span>
            {holRegion && holMod && (y < holMod.FIRST_YEAR ? <small>{tidy([y, "年的假日没有收录（从", holMod.FIRST_YEAR, "年起）。"])}</small> : null)}
          </p></details>
        </div>
        {extras}

        {!calm && <>
        {/* 第五轮 F-30：没填宝宝生日时，说清这是通用结论，满月前的日子也算在内 */}
        {/* 第六轮 E-18：从满月酒、剃胎头的分享链接进来（链接里只有孩子的生肖、没有生日），会员这边也说清最吉卡没按满月日算 */}
        {eventReady && !needKid && KID_EVENTS.has(event) && !kid && rank.best.length > 0 && <p className="alm-why-note">{tidy(linkGz ? `这里不知道链接里孩子的生日：下面「最吉」和列表没按宝宝的${kidMark === '满月' ? '满月日' : kidMark}算，${notYet}的日子也算在内；分享的那一天看上面「有人分享给你的日子」。` : `还没填宝宝的生日：下面是不论宝宝生日的通用结论，${notYet}的日子也算在内；在上面「我家」填了生日，就只从${kidMark}那天起挑。`)}</p>}
        {event === 'titou' && manyueFrom && <p className="alm-why-note">{tidy([kidName, "还没满月（满月是", dayLabel(manyueFrom), "）：满月第一次剃头看", <a className="dj-inline" href={`#/pick?e=titai&m=${manyueFrom.slice(0, 7)}`}>「剃胎头」</a>, "；这里从满月起排，满月前的日子灰掉、不推荐。"])}</p>}
        {/* 第八轮 D15-11（m3）：「加孩子的生日」上面「我家」卡已说，这里只说怎么挑，不说第三遍 */}
        {eventReady && needKid && <p className="alm-why-note alm-needkid">{tidy('满月酒、剃胎头从满月那天起挑，百日宴从出生第 100 天起挑，按离那天近的排，最多看到那天后 30 天；日历上标的是不论宝宝生日的通用等级。')}</p>}

        {/* 设计复审 g2-A2：这个月只有一天、正是上面「最好／相对好一点」卡那天时，不再另起一张只有这一行的列表卡（同一天一屏里说四五遍） */}
        {eventReady && !plain && !yunOff && (allGood.length > 0 || filtering) && !(soloCand && !filtering) && (
          <div className="alm-list" ref={listRef} id="candidates">
            {/* 第五轮 F-111：只看周末时写剩几天；A-17：和上方、底栏同一口径 */}
            <h3 aria-level={2}>{cert && !wkOnly ? `${y}年${m}月${good.length ? `${good.every(okTier) ? '能去领证的好日子' : good.some(okTier) ? '能去领证的日子' : '能考虑的日子' /* 全是「平」的，上面写没有好日子，这里不叫好日子（盲审三 t16m-3） */}，工作日里有 ${good.length} 天` : '工作日里没有领证的好日子'}` : atWin && !wkOnly && !cutOn && !ptAvoid ? `${y}年${m}月工作日里${good.length ? `能办${doL}的有 ${good.length} 天` : `没有适合${doL}的日子`}` : filtering && spanOn && spanOn.from === spanOn.to && good.length === 1 ? `只列你问的${md(spanOn.from)}` /* 没设筛选，不写「符合筛选」（盲审四 v17m-3） */ : filtering ? `${y}年${m}月${doL}有 ${good.length} 天符合筛选` : <>{top ? `${y}年${m}月宜${doL}的日子` : `${y}年${m}月可考虑的日子`}<small>{tidy(top ? `${flat ? `${goodWord} ${top} 天，另 ${flat} 天可考虑` : `共 ${good.length} 天`}${/* fix14 K20 补（k18）：按远近排的照实说 */ kidRank ? (flat ? `，从${kidMark}那天起好日子在前，各按日子先后，逢老讲究的排后` : `，从${kidMark}那天起按日子先后排`) : urgent ? '，按日子先后排' : good.some(behindSay) ? '，先列好办的' : '，好的在前'}` : good.length > 1 ? `共 ${good.length} 天，都有些不足` : '只有这一天，还有些不足')}</small></>}</h3>
            <p className="alm-year-wk">
              {(!atWin || cert || wkOnly) && <button type="button" aria-pressed={wkOnly} onClick={(e) => changeWeekend(!wkOnly, e.currentTarget)}>{wkOnly ? '✓ ' : ''}只看{wkWord}</button>}
              {ptAsk && <button type="button" aria-pressed={ptAvoid} onClick={(e) => { hold(e.currentTarget); setPtAvoid(!ptAvoid); if (ptAvoid && !selected) setAutoPick('month'); }}>{ptAvoid ? '✓ ' : ''}合伙人也避开</button>}
              {ptAsk && ptAvoid && <small>{tidy(["已隐去冲合伙人的 ", allGood.filter((d) => partnerOf(d.ganzhi).length).length, " 天（只是不列，等级不变）"])}</small>}
              {URGENT_SANG.has(event as EventId) && (allGood.length > 1 || sangBest) && <button type="button" aria-pressed={sangBest} onClick={(e) => (hold(e.currentTarget), setSangBest(!sangBest))}>{sangBest ? '✓ 不急，按最好的排' : '不急，按最好的排'}</button>}
              {wkOnly && <small>{tidy(wkNote)}</small>}
              <span className="sr" role="status">{wkOnly ? `有 ${good.length} 天落在${wkWord}` : ''}</span>
            </p>
            <ul>
              {((said: Set<string>) => good.map((f, fi) => (
                <li key={f.date}>
                  <button type="button" className={[f.date === selected && 'on', upDays.has(f.date) && 'is-up'].filter(Boolean).join(' ')} aria-pressed={f.date === selected} onClick={() => showDay(f.date)}>
                    <span className="d"><b>{tidy(Number(f.date.slice(8)))}</b><small className={weekday(f.date) % 6 ? undefined : 'is-wk'}>{tidy(`周${WEEK[weekday(f.date)]}`)}</small></span>
                    <span className="t">
                      {/* 第五轮 F-01：交节以后才能用的，不再说「很好」 */}
                      {/* 每一行都写（011-6：同是「平」，一行有「可考虑」一行没有，像是两样） */}
                      <b className="v">{tidy(lateOf(f) && !noHourDay(f) ? `${tierOf(f)}，但${dayOnly(lateOf(f))}` : roadFlat(f, event) ? verdictOf(f, 'chuxing', f.date === selected ? road : undefined) /* 出远门照常走，不叫人另挑（盲审三 t24m-1） */ : cert ? verdictOf({ ...f, few: undefined }) : verdictOf(f, upDays.has(f.date) ? event : undefined /* 上面卡里说只有几点能用的，这里也带上 */))}</b>
                      {/* 第五轮 A-44：「但另有不利」写出是什么；F-13：杨公忌加一句白话；F-26：台湾连假的周末不写成节日本身 */}
                      <small>{tidy(["农历", f.lunarLabel, "，", f.ganzhi, "日", hol(f.date) && `，${holText(f.date, hol(f.date)!, holRegion === 'tw')}${event === 'qiyue' && !hol(f.date)!.work ? '，银行、房产局多半不办' : ''}` /* 审图 2026-12-21：假日接在干支后面；原来排在另起一行的书票之后，那一行以「，假日（春节）」开头 */, !upDays.has(f.date) && rowWhy(f, { cert, single: jia.single, owners, grave: zang }) && <><span className="sr">，</span><span className="alm-row">{tidy(dayYear(glossRow(yearCut(`${topWin(f)}${oneBook(f.zonghe, rowWhy(f, { cert, single: jia.single, owners, grave: zang }), cert ? undefined : f)}`), f, said), f.date), 6)}</span></>/* 第十轮 p09-5：每一行写自己的好处和谁说不宜，不再八行都是「也有书不太赞成」 *//* 书的票数另起一行：原来接在干支后用「·」连着，窄屏折行时「·」落在行首或行尾 */, f.zonghe?.why.some((w) => w.startsWith('杨公忌日，降一等')) && <b className="is-ygj">{/* 第十轮 p15-8、p40-4：另起一行，前面不留孤零零的句号 */ tidy(noDownFix(f)('杨公忌日（老说法里一年十三天，不宜办大事），已降一等'))}</b>])}</small>
                      {/* fix16 B3-15（k6）：上一行已写「只有北京时间X（当地…）以后能用」的，这一行不再把钟点说一遍 */}
                      {KID_BANQUET.has(event) && f.zonghe?.back?.some((x) => x.startsWith('赤口日')) && !(!upDays.has(f.date) && rowWhy(f, { cert, single: jia.single, owners, grave: zang }).includes('赤口')) /* 上一行说过了（盲审五 w18m-9） */ && <small className="is-jj">{tidy('赤口日，老书说不宜请客摆酒')}</small> /* 第十轮复测 p40-N3：和请客最相干的先写 */}
                      {jiaojieOf(f.date) && <small className="is-jj">{tidy(/当地这一整天都在交节以后/.test(jiaojieOf(f.date)) ? '' : roadFlat(f, event) && roadLate(f.cautions) ? `这天交${/交(\S+?)[：，]/.exec(jiaojieOf(f.date))?.[1] ?? '节'}；${bjLocal(roadLate(f.cautions), f.date)}` : /北京时间/.test(lateOf(f)) && !noHourDay(f) && !upDays.has(f.date) /* 上一行没说几点的，这里照写「22:10 交小寒」（盲审二 s28m-19） */ ? jiaojieOf(f.date).replace(/^(?:当地 ?\d+月\d+日 ?\d+:\d{2}（[^）]*）|(前一天)?北京时间 ?\d+:\d{2}(（[^）]*）)? ?)/, '那时') : jiaojieOf(f.date).replace(/：交节以后才按节气算\S+?，交节以前的时辰仍属\S+$/, '，挑时辰只看这以后的'), 6)}</small>}
                      {/* 第五轮 F-04、F-06：鬼月、中元、正月初一，归忌、往亡，列表上就标 */}
                      {!upDays.has(f.date) && ((t) => t.length > 0 && <small className="is-jj">{tidy(t.join('；'))}</small>)([cert ? '' : fewSay(f, hourPool, md, event), dayTags(f).filter((x) => !(event === 'qiuyi' && /往亡/.test(x)) /* 第十轮 p10-2：看病不出「往亡」二字 */).join('、') /* 钟点说完断开，不和寅日这类连成一串（盲审三 t09m-L1） */].filter(Boolean))}
                      {unpicked && ((who) => !!who && <small className="is-jj">{tidy(`冲${who}，往后放`)}</small> /* 上吉排在次吉后面，说为什么（盲审四 v13m-12） */)(familyGz(jia, todayStr).filter(([n, gz]) => adultNames.includes(n) && isChong(gz[1], f.ganzhi[1])).map(([n]) => n).join('、'))}
                      {!unpicked && behindSay(f, fi, good) && <small className="is-jj">{tidy(behindSay(f, fi, good))}</small>}
                      {/* 第十轮 p14-1：家有孕妇、这天或这个月胎神在床的，列表上就标 */}
                      {expecting(jia, f.date) && taishenHeed(f.lunarLabel, f.ganzhi, event) && <small className="is-jj">{tidy(((at) => (taishenDayHit(f.ganzhi, event) ? `胎神当天就在${at}，家有孕妇的避开` : `胎神这个月在${at}、当天不在，家有孕妇的留意`))(event === 'anzao' ? '灶' : '床')) /* 第十轮复测 z7-N1：两种分开说 */}</small>}
                      {/* 第十轮 p40-6：请客只能挑周末的 */}
                      {KID_BANQUET.has(event) && weekday(f.date) % 6 === 0 && /空亡/.test(JSON.stringify(f.zonghe?.xz ?? '')) && <small className="is-jj">{tidy('亲友只有周末能来的，照办不妨')}</small>}
                      {dingOk && f.date === dingShift && <small className="is-jj">{tidy("满月逢丁，按古书前移一日")}</small>}
                      {/* 第六轮 A-19：按我家升降了等的，列表也写出原因，和日历箭头、详情同一件事 */}
                      {zhu && !upDays.has(f.date) && moveWhy(f) && !rowWhy(f, { cert, single: jia.single, owners, grave: zang }).includes(moveWhy(f).replace(/^(这天)?(逢|是|有)?/, '').split(/，|（/)[0] /* 「小有不利（四煞）」和上一行的「小有不利」是一件事（盲审七 y04m-15、y31m-17） */) && !(f.zonghe && seenNorm([downWhy(f.zonghe, { single: jia.single, owners, ji: f.ji })])(moveWhy(f).replace(/，[升降]了一等$/, ''))) /* 2026-12-17：上一行已说的原因不再说一遍 */ && <small className="is-jj">{tidy(dayYear(yearCut(moveWhy(f)), f.date), 6)}</small>}
                      {/* fix16 B1-05：选中的那天详情里说、最好那天最吉卡说，列表不再说一遍 */}{xph(f).length > 0 && f.date !== selected && !rank.best.some((b) => b.date === f.date) && <small className="is-jj">{tidy(xphLine(xph(f)).replace(/^这天/, '').replace('（只提醒，不改等级）', '（只提醒）'), 6)}</small>}
                      {/* D-0022 第 5 点：冲到家里另一位（不主事的），列表上直接标，不降等 */}
                      {!upDays.has(f.date) && minorHit(f.ganzhi).filter((h) => h.nv).map((h) => <small key={h.name} className="is-jj">{tidy([h.zheng ? '正冲' : '冲', h.name, "（属", animalOf(chongZhi(f.ganzhi)), "，留意即可）"])}</small>)}
                      {/* 第十轮 y3-N3：安床冲夫妻里另一位的同级排后，行里写出冲谁（只有首选卡说过） */}
                      {event === 'anchuang' && f.zonghe?.back?.includes('冲夫妻里另一位的生肖') && !minorHit(f.ganzhi).length && chongFamily(jia, `?${chongZhi(f.ganzhi)}`, todayStr, f.ganzhi).slice(0, 1).map((h) => <small key={h.name} className="is-jj">{tidy(`${h.zheng ? '正冲' : '冲'}${h.name}（属${animalOf(chongZhi(f.ganzhi))}），所以同级里排后`)}</small>)}
                      {partnerOf(f.ganzhi).length > 0 && <small className="is-jj">{tidy([partnerOf(f.ganzhi).some((p) => p.zheng) ? '正冲' : '冲', partnerOf(f.ganzhi).map((p) => partnerLabel(p.name)).join('、'), "（属", animalOf(chongZhi(f.ganzhi)), partnerOf(f.ganzhi).some((p) => p.zheng) ? '，要一起出面的另挑）' : "，留意即可）" /* 补做2（n3-R3）：和卡头「正冲……要一起出面的，可以另挑日子」同一说法 */])}</small>}
                      {!upDays.has(f.date) && minorHit(f.ganzhi).filter((h) => !h.nv).map((h) => <small key={h.name} className="is-jj">{tidy([h.zheng ? '正冲' : '冲', h.name, "（属", animalOf(chongZhi(f.ganzhi)), "，留意即可）"])}</small>)}
                      {/* 第五轮 C-27：候选里有今天、已到傍晚，白天的时辰都过了 */}
                      {f.date === todayStr && hourNow >= 17 && <small className="is-jj">{tidy(["今天已到", hourNow >= 21 ? '夜里' : '傍晚', "，白天的时辰都过了"])}</small>}
                    </span>
                    <span className="seals">
                      {/* 第四轮 A-31、第五轮 F-72（D-0022）：「最吉」只配上吉；次吉的最好一天写「本月最好」（第六轮 A-32 未改，维持按等级叫） */}
                      {isStar(f) ? <em className="seal is-best">{tierOf(f) === '上吉' ? '最吉' : atWin ? starWord : filtering ? '筛选内最好' : zang ? '优先考虑' : starWord}</em> : bestDates.has(f.date) && rank.byDate && <em className="seal is-best">{urgent ? urgentRank.tag : kidFrom ? kidTag : '最近能用'}</em>}
                      {/* 「★ 最吉」「★ 优先考虑」旁边都有等级牌，和别的行一样看（标准-006-3） */}
                      <em className={`seal ${tierOf(f) === '上吉' ? 'is-top' : ''}`} data-lv={tierOf(f)}>{tierOf(f)}</em>
                      {!cert && minnanJi(f.cautions) && <><span className="sr">，</span><small className="alm-minnan">闽台通书另有忌</small></>}
                    </span>
                  </button>
                </li>
              )))(new Set())}
            </ul>
          </div>
        )}
        {/* 哪天最好上面那张卡说过了：为什么先推它、该避开哪天、怎么比出来的，折在列表后面 */}
        {eventReady && !filteredEmpty && !needKid && !noTop && !yunOff && <RankCard folds rank={NO_XIONG.has(event) ? { ...rank, worst: [] } : flatTrip ? { ...rank, best: [], behind: [] } : rank} near={urgent ? urgentNear : kidFrom ? { tag: kidTag, text: () => `，${kidTag}的好日子` } /* 第十轮复测 p40-N2 */ : undefined} label={evL} scope={cert && !wkOnly ? `${mWord}工作日` : wkOnly ? `${mWord}${wkWord}` : mWord} onPick={showDay} owners={owners} single={jia.single} foldWorst gentle={zang} jiaWord={jiaWord} heed={rankHeed} say={(t: string, d: string) => certCut(yearCut(monthSpan(bjLocal(altIn(t, d), d))))} />}
        {/* 1.25.0（D-0021 第 5 点，F-48）：葬事这个月一天都没有时，丧事不能等——给不算整年那几条时不凶、最好的几天（等级不变） */}
        {tuiZang.length > 0 && (() => {
          const tui = tuiZang;
          // fix16 D-23：除夕、大年初一、辰日这类俗忌下葬的日子挪到后面（D-0023 第 11 点），列表不按先后时说一句
          const moved = tui.some((d, i) => i > 0 && d.date < tui[0].date);
          return (
            <div className="alm-list" id="alm-tui">
              <h3 aria-level={2}>{URGENT_SANG.has(event as EventId) ? '丧事不能等' : '等不了的'}：本月退一步可用的几天</h3>
              <p className="alm-why-note">{tidy(["这个月一天都没有，原因是", FEN_ZUO, "整年犯的那几条（", [...new Set(tui.flatMap((d) => d.zonghe!.unYear!.why))].map((w) => yearWhyPlain(w, true).replace(/^坟背靠的方向（坐山）/, '')).join('；'), "）。下面是不算这几条时不凶、离今天最近的几天", moved ? `（${tui.filter((d) => d.date < tui[0].date).map((d) => `${Number(d.date.slice(8))}日${chongWang(d) ? '冲过世的人的生肖' : `是${sujiNames(d.cautions)[0] ?? '民间忌下葬的日子'}`}`).join('、')}，有别的日子时排在后面）` : '', "，实际等级仍是凶，是退一步的选择；", URGENT_SANG.has(event as EventId) ? '可以先请懂行的人看能不能调整兼向，调不了的民间常先暂厝，和家里人商量。' : graveWait(event)])}</p>
              <ul>
                {tui.map((f) => (
                  <li key={f.date}>
                    <button type="button" onClick={() => showDay(f.date)}>
                      <span className="d"><b>{tidy(Number(f.date.slice(8)))}</b><small>{tidy(`周${WEEK[weekday(f.date)]}`)}</small></span>
                      {/* 第五轮 F-35：印章写实际等级，「不算这几条时」放小字，免得一眼看成上吉 */}
                      <span className="t"><b className="v">{tidy(["实际：", tierOf(f), "（不算这几条时", f.zonghe!.unYear!.tier, "）"])}</b><small>{tidy(["农历", f.lunarLabel, "，", f.ganzhi, "日"])}</small></span>
                      <span className="seals"><em className="seal" data-lv={tierOf(f)}>{tierOf(f)}</em></span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })()}

        {/* 第五轮 F-24：没按房子算时不写「按你家」；F-57：满月酒、剃胎头只列到百日 */}
        {/* 2026-12-14（交互自查）：开着时翻月（含点列表里别的月份）不收起、不换起点，正在对照的几行还在 */}
        {marking && member && !plain && (eventReady || !!yearFrom) && <YearList work={atWin ? officeDay : undefined} doing={cert ? '领证' : `办${doL}`} start={yearFrom ?? (month > todayStr.slice(0, 7) ? month : todayStr.slice(0, 7))} open={!!yearFrom} onOpen={(o) => setYearFrom(o ? yearFrom ?? (month > todayStr.slice(0, 7) ? month : todayStr.slice(0, 7)) : null)} event={event as EventId} label={op ? doL : evL} couple={couple} zhu={zhu} today={from} onPick={showDay} hol={holRegion && holMod ? hol : undefined} tw={holRegion === 'tw'} place={usesShan && zhu?.shan ? placeLabel : ''} weekend={wkOnly} setWeekend={changeWeekend} until={(event === 'manyue' || event === 'titai') && kid ? shiftDay(kid.birth, 99) : undefined} fix={off ? (ds) => smFix(ds).filter((d) => off.ok(d.date)) : backs.length ? (ds) => ds.filter((d) => !backs.includes(d.date)) : smFix} />}
        </>}
      </div>

      {!(PHONE && askDay && unset) /* 还没说哪天考，手机上不摆今天那张 */ && <div className="alm-side" ref={sideRef} tabIndex={-1} aria-label={selected ? md(selected) : undefined}>
        {twoCol && <div data-preview={previewKind} className="alm-pick is-folded pick-answer">{topPart}{restPart}</div>}
        {event === 'titou' && !manyueFrom && selected && !cutDay && !eventState('titou', todayStr).last /* 自己剪过头的、从「该理发了」点进来的不问宝宝（r21i-7） */ && <p className="alm-why-note">宝宝第一次理发？<a className="dj-inline" href={`#/pick?e=titai&m=${month}`}>看剃胎头的日子<span className="go" aria-hidden="true"> ›</span></a></p>}
        {outside && !calm && <p className="pick-outside">{tidy(["正在查看手选的", md(selected!), "，不在筛选结果内。"])}</p>}
        {selected ? inBooks(
          <FirstDetail date={selected} event={event} onPick={(e, d) => { pick(e); goDate(d); }}>{yiTier => <>
            {/* 第四轮 B-22：为孩子办时，「按我家」那一行也按孩子；丧葬类不列喜事的「另外适合」（F-49） */}
            {/* 第五轮 B-39：为孩子办不列「按宝宝另算」一长串和宝宝无关的；冲到家里谁照样提醒。B-27：订婚按别的新人看时不夹「我家」 */}
            {/* 第五轮 F-46：为谁办选了一位大人，只提醒冲不冲这一位；F-94：丧葬把通用宜忌折起来；室内装修不看房子朝向，「按我家另算」不带朝向 */}
            {/* 第五轮 F-60：免费婚嫁选了生肖，点到冲新人的日子也提醒；第六轮 A-37：放在日卡最上面，不用滚过彭祖、九星 */}
            {!member && couple && (event === 'jiaqu' || event === 'dinghun') && [couple.groom && isChong(dayZhi(selected), couple.groom) && `新郎（属${animalOf(couple.groom)}）`, couple.bride && isChong(dayZhi(selected), couple.bride) && `新娘（属${animalOf(couple.bride)}）`].filter(Boolean).map((w) => <p key={String(w)} className="alm-state is-error">{tidy(["这天冲", w, "的生肖，", cert ? '讲究的换一天。' : `${event === 'jiaqu' ? '婚嫁' : '订婚'}不选这天。`])}</p>)}
            {/* 第七轮 R5（n1）：满月前的日子（日历标「未满月」）不说这件事「可以办」：先说还没满月、从哪天起挑，下面只给通用宜忌，不出这件事的等级与依据 */}
            {selEarly && <p className="alm-state is-error" role="alert">{kidName}{notYet}（{kidMark}是{kidDay(manyueFrom ?? bairiFrom!)}{dingShift ? (dingOk ? `，逢丁前一天${dayLabel(dingShift)}也可以剃` : '，逢丁不宜剃头') : ''}），{evL}{kidGo === kidFrom ? `从${kidDay(kidFrom!)}起挑` : kidGo ? `最近的好日子是${dayLabel(kidGo)}` : `${kidMark}以后再挑`}，这天不办。下面是这天不论办什么事的通用宜忌。<button type="button" onClick={() => (kidGo ? goDate(kidTop?.date ?? kidGo) : goMonth(manyueFrom!.slice(0, 7)))}>看{kidTop ? `${dayLabel(kidTop.date)}（${kidTop.tier}）` : kidGo ? dayLabel(kidGo) : `${Number(manyueFrom!.slice(5, 7))}月`}<span className="go" aria-hidden="true"> ›</span></button></p>}
            {/* 第十轮 p37-4：签约碰上放假日，等级不变，只说一声办不办公；第十一轮 r09-5：放在结论上面 */}
            {NEEDS_WORK.has(event as EventId) && !AT_WINDOW.has(event as EventId) && hol(selected) && !hol(selected)!.work && <p className="alm-src alm-tip">{tidy([event === 'qiyue' || event === 'maifang' ? '这天放假，银行、房产局多半不办；要去窗口办的，先打电话问清' : '这天放假，要请人来办的，先问好对方上不上班', selJudged ? workLine(selJudged) : ''].filter(Boolean).join('；') + '。')}</p>}
            {AT_WINDOW.has(event as EventId) && !officeDay(selected) && <p className="alm-src alm-tip">{tidy(`这天${hol(selected) && !hol(selected)!.work ? '放假' : `是周${WEEK[weekday(selected)]}`}，窗口多半不收材料、不办登记，要去的先打电话问清${((x) => (x ? `；${x}` : ''))(selJudged ? workLine(selJudged) : '')}。`)}</p>}
            {cert && hol(selected)?.work && <p className="alm-src alm-tip">{tidy('这天是周末调休上班，各地民政局不一定开，先打电话问一声。') /* r14-5 */}</p>}
            {!settled && !selEarly && qingNote && <p className="alm-src alm-tip">{tidy(`${qingNote}。`)}</p>}
            {todaySay && !calm && !cutSay /* 页头刚说过今天怎样 */ && <p className="pick-outside">{tidy(`今天（${Number(todayStr.slice(8))}日）${evL}：${tierWord(todaySay, event)}。`)}<button type="button" className="dj-inline" onClick={() => showDay(todayStr)}>看今天<span className="go" aria-hidden="true"> ›</span></button></p> /* r02-2 */}
            {detailClock && <p className="alm-src">{tidy([marking && entitlement === 'free' && !previewTier && !selEarly && <b>通用宜忌；</b>, "时辰按", detailClock /* 走查 2026-12-20：不用「 · 」拼标签 */])}</p>}
            <AlmanacLeaf shut={yunGo} kidFirst={needKid && !snap && !fixedDays.includes(selected)} rest={resting ? `${nurse}刚过，这天还在养着` : undefined} wayOut={calm || idle ? undefined : leafNext} slow={outOf(selected) || (event === 'jiaqu' && !cert) ? outOf(selected) || slowSay(selected, couple) : backs.includes(selected) ? '这天逢归忌，老说法不宜远行回家，能换就换' : ckDay} needCouple={needCouple && toCouple} date={selected} eventLookup={selEarly ? undefined : eventLookup()} judged={selEarly ? null : selJudged} hol={hol(selected) ? holMod!.holidayLine(hol(selected)!, holRegion as HolidayRegion) : undefined} event={selEarly || li ? 'all' : event} grief={!!li} chongEv={selEarly && event !== 'all' ? event : undefined} now={event === 'all' && !li ? todayStr : undefined} evName={cert ? evL : undefined} evSay={op ? '' : ownSay} /* 搜「提新车」进来的，不说「对签约交易来说」（N02-15） */ goName={goName} own={myPick} member={member} free={entitlement === 'free'} freeWg={selEarly || event === 'qiuyi' ? undefined : teaserData?.best?.date === selected ? teaserData.best.wg : freeDayWg} freeTier={selEarly ? undefined : previewTier} freeNone={previewTier === freeDayTier && !!freeDayRow?.none} freeOnly={todayGone ? onlyNow(event, { date: selected, till: freeDayRow?.till }, '') : freeDayRow?.only ?? ((x) => (x ? nhSay(x.day.nhAt) : undefined))(cert ? undefined : cards.find((c) => c.day.date === selected && c.day.nh))} pickAt={cert || selected === todayStr || freeDayRow?.only ? undefined : ((c) => (c && !c.day.late && !c.day.nh ? c.day.hour : undefined))(cards.find((c) => c.day.date === selected))} goHour={folkHour ?? goHour} road={road} freeWhy={freeWhy} goWhy={gui || undefined} zhu={event === 'jiaqu' || zang || kidGz || (event === 'dinghun' && couple && !ownCouple) ? null : placeName ? (NO_SHAN.has(event as EventId) && placeZhu ? { ...placeZhu, shan: undefined } : placeZhu) : undefined /* fix15 T12（k21）：按某一处另算不随这页的事换主事人（安床页原来按丈夫、搬家页按妻子，同一天宜栏两样） */ /* 第二次回归新发现 6：「按我家另算」和今日页同一来源（zhuFor(我家)），不再只按为谁办的那一个人、不再去掉房子朝向 */} yiTier={yiTier} placeName={placeName} owners={owners} only={elder ? [elder.name] /* 选了长辈的，写长辈，不写丈夫、妻子 */ : FOR_WHO.has(event) && whoAsk && !kid ? [adultNames[whoIdx === -2 ? 1 : 0]] : foreignCouple ? [] : undefined} foldYiji={zang} jiaWord={jiaWord} leads={leads} onJia={() => { const d = document.querySelector<HTMLDetailsElement>('details.alm-jia'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }} />
            {/* 第五轮 F-67：搬家当天要安床的，直接去看安床 */}
            {!selEarly && wedBedOf(selected.slice(0, 7))?.hit[selected]?.includes('婚礼那天') && <p className="alm-src alm-tip" role="note">{tidy('这天和婚礼那天相冲，老书说新床最忌这样，最好另挑一天。') /* 同日课单（第七轮 y03m-5） */}</p>}
            {bedLink && <p className="alm-src alm-tip">{/* 复审 g2-23：不再裸放在两张卡之间 */}{tidy([bedLink, tidy('；入宅、安床想一起排，可以在「日课单」做入宅日课。')])}</p>}
            {/* 「我家」勾了家有孕妇：动土、安床这类动房子的事提醒胎神方位（第四轮 H-29；D-0021 第 23 点）；第五轮 F-17：室内装修也提醒 */}
            {(house || event === 'zhuangxiu') && event !== 'all' && expecting(jia) && <TaishenNote date={selected} event={event} due={jiaDue(jia, todayStr)} ganzhi={(selJudged ?? byDate.get(selected))?.ganzhi} />}
            {!selEarly && plainEntry && event === 'all' && !member && !selJudged ? (
              <CalendarBasis date={selected} tiers={yiTier} mine={!!(zhu?.gz || zhu?.nv || zhu?.shan)} checking={entitlement === 'checking'} entError={entitlement === 'error'} />
            ) : !selEarly && <Suspense fallback={<Opening name="当日详情" />}><DayDetail shut={yunGo} knew={fixedDays.includes(selected) || held.includes(selected)} noAsk={!!goneHere} own={myPick} goName={goName} hourAlt={selJudged && event === 'jiaqu' && !cert ? hourAltSay('介意的另挑一天', hourAltDay(selJudged, hourPool), md) : undefined} noAdd={!calm && !idle && !!wayOut} regOff={certOff} outSay={certOff || (!calm && badSel && outDay?.date !== selected ? outSay : '')} books={dayBooks} booksUp={selected === booksDay} word={op ? undefined : saidW || undefined} cert={cert} calSlot={calSlot} pinned={settled} unset={unset} topSaid={topSet} xph={xph} shareAlt={shareAlt} shareNote={shareNote} asIs={kaishiSel} relay={given ?? undefined} shangma={ageRules.data?.shangmaSay(event, livingBirth, selected) ?? ''} previewTier={previewTier} landingHs={snap && snapOk && snap.date === selected && snap.event === event ? snap.hs : undefined} leads={leads} whoNote={whoNote} chongSaid={!!(snap && snapOpen && snap.date === selected && snap.event === event && snapLeaf?.date === snap.date && snapLeaf.chong)} shop={placeHit?.shop ? placeName : undefined} date={selected} event={li ? 'all' : event} couple={couple} zhu={zhu} member={member} judged={selJudged} checking={entitlement === 'checking'} entError={entitlement === 'error'} placeName={placeName} owners={owners} whoLine={whoLine} who={whoToken} jiaWord={jiaWord} share={{ jiaWord: shareWord, owners: shareOwners, who: COUPLE_EVENTS.has(event) ? COUPLE_WHO /* 第六轮 E-10：婚嫁分享不带「我家」名字，叫新郎、新娘 */ : pageWho && { 男: pageWho.男 === '你' ? '我' : pageWho.男, 女: pageWho.女 === '你' ? '我' : pageWho.女 } /* 第九轮 K1：分享和页面同一叫法（我家称呼「你」写「我」） */, small: FOR_WHO.has(event) /* 第八轮 S3④：出行冲到家里人（妻子）也点名，同今日分享 */, xph: selJudged ? xph(selJudged) : [], taishen: (house || event === 'zhuangxiu') && event !== 'all' && expecting(jia), grave: zang, kid: !!kidGz, fam: /* 第七轮 N3（y2）：为孩子办的按孩子说，一个人的也不写成「和我」 */ kidGz ? '孩子' : jia.single ? fam : zang ? (wangGz ? '过世的人' : '主祭的人') : '家里人' }} win={hourWindow(event, !!placeHit?.shop)} door={shopHour(event) ? (placeName ? `推荐时辰按「${placeName}」的大门朝向排` : placeAsk ? '推荐时辰没有按大门朝向排（没选店铺）' : undefined /* 第八轮 X2-4 */) : undefined} /></Suspense>}
          </>}</FirstDetail>,
        ) : filteredEmpty ? (
          <p className="alm-empty-detail">{tidy([wkOnly || cutOn || ptAvoid ? "本月没有符合筛选的日期，请换个月份或取消筛选。" : "本月工作日里没有好日子，换个月份看看。", bedLink])}</p>
        ) : autoPick ? (
          // 断网时上面已说「网络断了」，这里不再写「正在找」（第四轮 M-08）
          !(eventData.error || monthData.error) && <p className="alm-wait">{tidy("正在找这个月的候选日…")}</p>
        ) : (
          // 第五轮 F-25：横幅标题已改，不再指名；F-84：直接给最近的那天
          <p className="alm-empty-detail">{/* 2026-12-16 小白通读：最近的好日子日历上面已给，这里只说下一步 */}{tidy("点日历上的一天，看这天的说法。") /* 复审 g2-48：不预设「不合适」 */ /* 2026-12-17：「本月没有宜X的日子」日历上面已说 */}</p>
        )}
        <p className="side-more" aria-hidden="true"><span>{tidy('在这一栏往下滑，还有')}</span></p>{/* 宽屏右栏自己滚，没滚到底时说一声（盲审五 w44m-L1） */}
      </div>}

      {/* 2026-12-16 小白通读：几部书怎么计票是给内行看的，折起来；外面只留一句 */}
      {sangNotice}
      {!plain && <details className="alm-foot">
        <summary>{tidy("结论依据哪几部古书")}</summary>
        {tidy(['依据', ...['《玉匣记》', '《协纪辨方书》', '《诹吉便览》', '《鳌头通书》', '《臞仙肘后神枢》', '《董公选择日要览》', '《历学会通》'].map((b) => <a key={b} className="dj-inline" href={bookFront(b)!}>{b}</a>), '，再加', <a key="k" className="dj-inline" href={bookFront('《剋择讲义》')!}>《剋择讲义》</a>, '（查每件事的大忌、俗忌），共八部择日书合看。别的通书（如《象吉通书》）说法可能不同。月份按节气分，从立春那天起算正月。'])}{/* 第十一轮：书名都能点进典籍； 走查 2026-12-20：和「综合八部古书来看」同一个数；「只供参考」页脚已说 */}
      </details>}

      {showBar && !quiet && (
        <div className={`alm-bar${away ? ' is-away' : ''}`} role="region" aria-label="候选日">
          {waitingMember ? (
            <span>正在确认会员资格…</span>
          ) : (
            <>
              {/* 第五轮 L-11：窄屏大字只截前面的事名，天数一直看得见 */}
              <span>
                {/* fix16 B1-13：月份只写一次（以前「1月宜婚嫁：」「1月」两段并存）；大字只收起「宜某事」 */}{m}月<i className="alm-bar-what">{top ? '宜' : ''}{doL}</i>{top ? <> <span className="alm-nw"><b>{tidy(top)}</b> 天</span></> : <b className="is-zero">没有好日子</b> /* 2026-12-17：不写「0 天」 */}{flat > 0 && <small>{tidy(`（${top ? '另' : '有'} ${flat} 天可考虑）`)}</small>}
              </span>
              {good.length > 0 ? (
                good.length > 1 && <button type="button" onClick={toCands}>看候选</button>
              ) : filteredEmpty && (wkOnly || cutOn || ptAvoid) ? (
                <button type="button" onClick={() => { changeWeekend(false); setPtAvoid(false); uncut(); }}>取消筛选</button>
              ) : zang && tuiYiBu(ahead, true).length ? (
                // 第六轮 F-40：丧事不能等，0 天时浮条不跳到两年后（绿色像好消息），指到下面「退一步」
                <button type="button" className="is-flat" onClick={() => document.getElementById('alm-tui')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })}>退一步：最近{md(tuiYiBu(ahead, true)[0].date)}（{tierOf(tuiYiBu(ahead, true)[0])}）↓</button>
              ) : (
                // 第五轮 L-33：下个月也是 0 天时「看下个月」没用，直接到最近有好日子的那天
                nextGood ? <button type="button" onClick={() => goDate(nextGood)} aria-label={`${nextWord}${nextYr(nextGood)}${md(nextGood)}`}>最近{nextYr(nextGood)}{Number(nextGood.slice(5, 7))}月{Number(nextGood.slice(8))}日{ngTag(nextGood) && `（${ngTag(nextGood).slice(1)}）`}<span className="go" aria-hidden="true"> ›</span></button> : month < MAX_MONTH && <button type="button" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月<span className="go" aria-hidden="true"> ›</span></button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** 整年那一条的白话（「退一步」列表用，1.25.0）。 */
/** 同一个开头（「坟背靠的方向（坐山）」「房子坐的那一方（大门背后）」）只说一次（回归 F-29）。 */
export const oneHead = (xs: string[]) => {
  const h = /^(坟背靠的方向（坐山）|房子坐的那一方（大门背后）)/.exec(xs[0] ?? '')?.[1];
  return h && xs.length > 1 && xs.every((x) => x.startsWith(h)) ? `${h}${xs.map((x) => x.slice(h.length)).join('；')}` : xs.join('；');
};
export const yearWhyPlain = (w: string, grave = false) => (w.startsWith('房子') ? plainXz(w, false, grave).replace(YEAR_TAIL_RE, '') : hunPlain(w.replace(/，降一等$/, '')));
/** 坟的坐山整年的讲究（fix14 K18，x17、k8）：按日子先后分段（立春前后是两年），每段犯什么、后果是「不选，最多只算凶」还是「降一等」。 */
export function zangYearRuns(days: Judged[]): { from: string; to: string; year: string; items: { name: string; veto: boolean }[] }[] {
  const runs: { from: string; to: string; year: string; items: { name: string; veto: boolean }[]; k: string }[] = [];
  for (const d of [...days].sort((a, b) => (a.date < b.date ? -1 : 1))) {
    const xz = d.zonghe?.xz;
    const all = [...(xz?.veto ?? []).map((t) => [t, true] as const), ...(xz?.minor ?? []).map((t) => [t, false] as const)].filter(([t]) => /^房子坐向（\S+山）今年逢/.test(t));
    const items = all.map(([t, veto]) => ({ name: (/今年逢(.+?)（/.exec(t)?.[1] ?? '').replace(/^坐三煞$/, '三煞'), veto }));
    const year = all.map(([t]) => /今年逢\S+?（(\S{2})年/.exec(t)?.[1]).find(Boolean) ?? '';
    const k = JSON.stringify(items);
    const last = runs[runs.length - 1];
    if (last && last.k === k) last.to = d.date;
    else runs.push({ from: d.date, to: d.date, year, items, k });
  }
  // 第十二轮回归 j2-1：整段没有的也留着（冬至后金山不再年克），说法按段写日期
  return runs.map(({ k: _k, ...r }) => r);
}
const md0 = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
export function directionYearPeriods(days: Judged[]): string[] {
  const runs = zangYearRuns(days);
  if (runs.length < 2 || runs.some(r => !r.items.length || r.items.some(x => x.veto || !['年克山家', '阴府太岁'].includes(x.name)))) return [];
  return runs.map(r => `${md0(r.from)}至${md0(r.to)}：${r.items.map(x => x.name).join('、')}。`);
}
/** 「（丙午年，2月1日到3日）犯三煞（不选，最多只算凶）、阴府太岁（降一等）；（丁未年，2月4日起）犯年克山家（新安葬不选，最多只算凶）」。整月同一段的不写日期。 */
export function zangRunsSay(runs: ReturnType<typeof zangYearRuns>): string {
  const one = runs.length === 1;
  return runs
    .map((r, i) => (!r.items.length ? '' : `${one ? `${r.year ? `${r.year}年` : '这一年'}` : `（${[r.year && `${r.year}年`, i === runs.length - 1 ? `${md0(r.from)}起` : `${md0(r.from)}到${md0(r.to)}`].filter(Boolean).join('，')}）`}犯${r.items.map((x) => `${x.name}（${x.veto ? `${x.name === '年克山家' ? '新安葬' : ''}不选，最多只算凶` : '降一等'}）`).join('、')}`))
    .filter(Boolean)
    .join('；');
}
/** 乾、亥、酉（兑）、丁四山的年克冬至起换用新山运（D-0025 第 2 条追加），不是整年都在。 */
export const JIN_KE_SAY = '坐乾、亥、酉、丁的「年克山家」从冬至当天起按新的山运计算';
const jinKe = (shan?: string, names: Iterable<string> = []) => !!shan && '乾亥酉丁'.includes(shan) && [...names].some((x) => /年克/.test(x));
function ZangYearNote({ runs, fen, label }: { runs: ReturnType<typeof zangYearRuns>; fen?: string; label: string }) {
  const names = new Set(runs.flatMap((r) => r.items.map((x) => x.name)));
  const terms = [names.has('年克山家') && '「年克山家」是这一年的年份五行克这个朝向', names.has('阴府太岁') && '「阴府太岁」是当年天干和这个朝向的卦气相克'].filter(Boolean);
  const part = runs.some((r) => !r.items.length);
  return (
    <div className="alm-infoline alm-yeardown" role="note">
      <p>{tidy([<b>{tidy([fen ? fenZuo(fen) : FEN_ZUO, part ? '这一年的讲究' : '整年的讲究', "："])}</b>, say(zangRunsSay(runs)) /* 第八轮 R9-2（u3）：同一屏「降一等」「差一些」两种说法 */, terms.length ? `（${terms.join('；')}）` : '', "。"])}</p>
      <p>{tidy(["「这一年」从立春当天算到次年立春前一天；", part ? `${jinKe(fen, names) ? `${JIN_KE_SAY}；` : ''}这个月只有上面写的那几天受影响，其余的日子不按这一条算。` : jinKe(fen, names) ? `${JIN_KE_SAY}，只影响上面标出的日期。其余各条全年适用，这处坟地${label}的日子都受影响。` /* 第十三轮回归 k 新发现 2：坟坐亥不再「不是整年都在；整年都在」 */ : `上述各条全年适用，这处坟地${label}的日子都受影响。`, runs.some((r) => r.items.some((x) => x.veto)) ? '写「不选」的那几条，日子最多只算凶。' : '', runs.some((r) => r.items.some((x) => !x.veto)) ? '写「差一些」的，本来是「平」的降成「凶」。' : ''])}</p>
    </div>
  );
}
/** 整年降一等（第三轮 F-10）：首屏讲清是哪一条、影响多大、怎么办。 */
/** blocked：同时逢岁破、三煞（整年不宜动工）时，先说最重的那一条，不再说「仍可办」（第四轮 A-05）。 */
/** grave：丧葬说坟的坐山，不说「你家房子」「大门」（第五轮 F-18）。 */
/** next：还没进入的下一年（立春起的那一年，第五轮 F-44），「今年」改说那一年。 */
/** span：这个月只有一段日子逢这一条（跨立春的月份，fix16 B1-14）。 */
export function YearDownNoteBody({ items, label, single, owners, place, shan, blocked, grave = false, next, span }: { items: string[]; label: string; single?: boolean; owners: Record<string, string>; place: string; shan?: string; blocked?: string[]; grave?: boolean; next?: number; span?: { from: string; to: string; first: string; last: string } }) {
  const bare = (w: string) => (w.startsWith('房子') ? plainXz(w, single, grave, owners).replace(YEAR_TAIL_RE, '') : hunPlain(w.replace(/，降一等$/, '')));
  // 第五轮 F-29：同一处房子的几条合成一句，「大门朝 X，房子坐的那一方」只说一次
  const house = items.filter((w) => w.startsWith('房子')).map(bare);
  const lead = grave ? (shan ? fenZuo(shan) : FEN_ZUO) : `${place}${shan ? `大门朝${menXiang(shan).dir}，` : ''}房子坐的那一方（大门背后）`;
  const lines = [...(house.length ? [`${lead}${house.map((x) => x.replace(/^(房子坐的那一方（大门背后）|坟背靠的方向（坐山）)/, '')).join('，又')}`] : []), ...items.filter((w) => !w.startsWith('房子')).map(bare)];
  const until = '「这一年」从立春当天算到次年立春前一天';
  // 第四轮 A-18：「年运克」「阴府太岁」加白话，说清只是稍有不利
  const terms = [items.some((w) => /今年逢年克/.test(w)) && '「年克山家」是这一年的年份五行克这个朝向', items.some((w) => /今年逢阴府/.test(w)) && '「阴府太岁」是当年天干和这个朝向的卦气相克'].filter(Boolean);
  const gloss = terms.length ? `（${terms.join('；')}；老书里都算稍有不利）` : '';
  // 回归新发现 10：后面括号已解释「年克山家」，前面不再接「（老书叫……）」
  if (terms.length) lines.forEach((l, i) => (lines[i] = l.replace(/（老书叫「年克山家」）/g, '')));
  // 第四轮 F-93：婚嫁往后几年的原因在合婚提示里
  const jin = jinKe(shan, items.filter((w) => w.startsWith('房子')));
  const hunMore = items.some((w) => !w.startsWith('房子')) ? '往后几年里哪一年也会整年降一等，见上面「合婚提示」。' : '';
  if (next)
    return (
      <div className="alm-infoline alm-yeardown" role="note">
        <p>{tidy([<b>{tidy(["从", next, "年立春（约2月4日）起整年降一等："])}</b>, lines.join('；').replace(/今年/g, `${next}年`), gloss, "。到时候", label, "本来是「平」的日子会降成「凶」，可选的日子可能减少；想赶在这之前办的，立春前的日子不受影响。", jin ? `${JIN_KE_SAY}。` : '' /* 第八轮 X2-1（k4）：原来两段说同一件事 */])}</p>
      </div>
    );
  if (blocked)
    return (
      <div className="alm-infoline alm-yeardown" role="note">
        <p>{tidy([<b>{tidy(["这一年不宜", label, "："])}</b>, place, shan ? `大门朝${menXiang(shan).dir}，` : '', "房子坐的那一方（大门背后）今年逢", blocked.map((x) => `「${x}」`).join(''), "，一整年都不宜", /破土|动土|动工/.test(label) ? '' : `${label}、`, "破土、动工、盖房这类事（楼房、旧房里面装修看「室内装修」，不受这一条影响）。另外", items.map(bare).join('；').replace(/^房子坐的那一方（大门背后）/, '这个坐向'), gloss, "，", tidy((jin && span ? (span.from === span.first ? `这一条也会让日子降一等，直到${md(span.to).replace(/（.*/, '')}（冬至前一天）为止。${JIN_KE_SAY}，冬至起不再按这一条降等` : `从${md(span.from).replace(/（.*/, '')}冬至起也让日子降一等（到立春前一天为止）；${JIN_KE_SAY}`) /* 第十三轮回归 k 新发现 2：坐亥三煞整年、年克按冬至分两段 */ : jin ? `也让这段时间的日子降一等（${JIN_KE_SAY}）` : '也让这一年的日子降一等') + '。', 4)])}</p>
        <p className="alm-src">{tidy([until, "。"])}</p>
      </div>
    );
  if (span && !blocked) {
    // 立春前降、立春后不降（或反过来）：只说这个月受影响的那一段；12 月是金山年克冬至换用（第十二轮回归 j2-1）
    const before = span.from === span.first;
    const cut = before ? shiftDay(span.to, 1) : span.from;
    const dz = span.first.slice(5, 7) === '12';
    const boundary = `${md(cut).replace(/（.*/, '')}（${dz ? '冬至' : '立春'}）`;
    return (
      <div className="alm-infoline alm-yeardown" role="note">
        <p>{tidy([<b>{tidy([md(span.from).replace(/（.*/, ''), "至", md(span.to).replace(/（.*/, ''), "降一等："])}</b>, before && span.first.slice(5, 7) === '02' ? lines.join('；').replace(/今年/g, `${Number(cut.slice(0, 4)) - 1}年`) /* 立春前算上一年：翻到 2028年2月，别写成「2028年逢」（盲审二 s28） */ : lines.join('；'), gloss, "。"])}</p>
        <p>{tidy(["本月在这段时间内", label, "，原为「平」的日子会降为「凶」。", before ? `从${boundary}当天起，不再按这一条降等。` : `从${boundary}当天起降等，此前的日子不受影响。`, dz ? `${JIN_KE_SAY}。` : '', hunMore])}</p>
      </div>
    );
  }
  return (
    <div className="alm-infoline alm-yeardown" role="note">
      <p>{tidy([<b>{tidy(jin ? '这个月整体降一等：' : '这一年整体降一等：')}</b>, lines.join('；'), gloss, "，", jin ? `${JIN_KE_SAY}（${until}），这个月${label}的好日子会少一些。` : `${label}的好日子会少一些（${until}）。` /* 第八轮 X2-1：并成一段 */, "老书对这一条有宽有严；下面「全年可办」里，只犯这一条的周末会另列「不算这一条时」的结论，没有就不列。" /* 第八轮 R1-6（z4）：原来说「在下面看」，那一段为空（或勾了只看周末后为空）时找不到 */, hunMore])}</p>
    </div>
  );
}

export interface WhyLine { mark: string; text: string; note?: boolean }
/** 详情理由分组（AI 用户 n4）：「✓ 有利」「✕ 不利」各先列 first 条，其余收进「展开全部」；能办的日子先说有利，不能办的先说不利。文字照原样。 */
export function splitWhy(pros: string[], cons0: WhyLine[], goodFirst: boolean, first = 2, said: (t: string) => boolean = () => false, pre: (ls: WhyLine[]) => WhyLine[] = (x) => x) {
  const cons = pre(dropSaid(cons0)).filter((c) => c.note || c.mark !== '✕' || !said(c.text)); // 2026-12-17：同一件凶事别的条目已说过的，「老通书说这天逢……」不再单列
  // 第六轮 F-59：注了「不碍事」的黑道日这类只提醒的，不放在「✕ 不利」标题下，另起「留意」
  const groups = [{ head: '✓ 有利', items: pros.map((text): WhyLine => ({ mark: '✓', text })) }, { head: '✕ 不利', items: cons.filter((c) => !c.note) }];
  if (!goodFirst) groups.reverse();
  groups.push({ head: '· 留意', items: cons.filter((c) => c.note) });
  // fix16 B3-25（k8）：第一行说「另有几处小有利（不利），见下」的那一组整组列出，不收进「展开全部」，数得对
  const full = (h: string) => h === (goodFirst ? '✕ 不利' : '✓ 有利');
  // fix16 B3-21（x3）：「· 留意」标题下面每条不再以「留意：」开头（收进「展开全部」的没有标题，照旧带）
  const bare = (h: string, w: WhyLine) => (h === '· 留意' ? { ...w, text: w.text.replace(/^(?:留意：)+/, '') } : w);
  return {
    shown: groups.filter((g) => g.items.length).map((g) => ({ head: g.head, items: (full(g.head) ? g.items : g.items.slice(0, first)).map((w) => bare(g.head, w)) })),
    rest: groups.flatMap((g) => (full(g.head) ? [] : g.items.slice(first))),
    // 第八轮 X4-7（z5）：收进「展开全部」的也按组列（原来「✓ 这天是黄道日」排在「· 留意」那几条后面，像归错组）
    // 第八轮第二轮 pick#18（X4-6）：收进「展开全部」的「· 留意」组也有标题，条目同样不再以「留意：」开头
    restGroups: groups.map((g) => ({ head: g.head, items: full(g.head) ? [] : g.items.slice(first).map((w) => bare(g.head, w)) })).filter((g) => g.items.length),
  };
}

/**
 * 第八轮 X4-3、X4-4（z9）：同一个值日宿只说一次——有专门那句（「这天虚宿值日……安葬古书说忌」「这天牛宿值日：旧书说殡葬忌……」）时，
 * 歌诀那句「值日的×宿，老说法不吉」不再列；「还有几条旧讲究（……牛宿值日……）」里已单列的宿也去掉名字（条数照旧，只是不重说）。
 */
export const suOnce = (ls: WhyLine[], more: string[] = []): WhyLine[] => {
  const OLD = /还有几条旧讲究|另有 ?\d+ ?条旧书讲究/;
  const told = (su: string, self: WhyLine) => more.some((t) => t.includes(`${su}宿值日`)) || ls.some((o) => o !== self && o.text.includes(`${su}宿值日`) && !OLD.test(o.text));
  return ls
    .filter((l) => { const m = /^值日的(\S)宿，老说法不吉$/.exec(l.text); return !(m && told(m[1], l)); })
    .map((l) => (!/(还有几条旧讲究说这天不太好|另有 ?\d+ ?条旧书讲究说这天不宜)（/.test(l.text) ? l : { ...l, text: l.text.replace(/（([^（）]+)）/, (_a, inner: string) => { const had = inner.endsWith('等'); const xs = inner.replace(/等$/, '').split('、').filter((n) => { const m = /^(\S)宿值日$/.exec(n); return !(m && told(m[1], l)); }); return xs.length ? `（${xs.join('、')}${had ? '等' : ''}）` : ''; }) }))
    .map((l) => (OLD.test(l.text) ? { ...l, text: dropTold(l.text, ls.filter((o) => !OLD.test(o.text)).map((o) => o.text).join('；')) } : l));
};
/** 整月没有可办的日子时，相对最不坏的一天（未过去的日子按综合排序取第一）与它犯的几条（第三轮 F-09：只列一条会和「整年不宜」打架）。
 *  extra：整年的原因（岁破、三煞、年运克、婚凶年），放在最前。 */
export function leastBad(ahead: Judged[], opts: { owners?: Record<string, string>; single?: boolean; year?: string[]; grave?: boolean } = {}): { d: Judged; why: string; year: string } | null {
  const d = [...ahead].sort(compareZonghe)[0];
  if (!d) return null;
  const xz = [...(d.zonghe?.xz?.veto ?? []), ...(d.zonghe?.xz?.minor ?? [])].filter((x) => !YEAR_DOWN(x)).map((x) => plainXz(x, opts.single, opts.grave, opts.owners));
  const hun = (d.zonghe?.why ?? []).slice(1).filter((w) => /，(不宜|降一等)$/.test(w) && !YEAR_DOWN(w)).map((w) => mildHun(hunPlain(w).replace(/，(不宜|降一等)$/, '')));
  // 第五轮 F-40：先说书里说不宜的主因，再说和你家不合（空亡这类只降一等的）
  const zb = d.zonghe ? plainZonghe(d.zonghe).bad.filter((b) => !suDup(b, d)) /* 第十轮回归 g5：牛宿这类歌诀已说的不说两遍（同日课单 C2-08） */ : [];
  const bad = [...hun, ...d.ji.filter((j) => !j.includes('不在《')).map(plainYxj), ...zb.filter((b) => !b.startsWith('排序参考')), ...xz, ...zb.filter((b) => b.startsWith('排序参考')).map((b) => b.replace(/^排序参考：/, '').replace(/，只管同样等级.*$/, ''))].map((x) => x.replace(/，降一等$/, ''));
  // 同一个煞只说一次（第四轮 F-63：「逢三煞」「犯三煞」各说一遍）；整年的已在 year 里说过；第五轮 F-09：杨公忌也只说一次
  const year = [...new Set(opts.year ?? [])];
  const key = (x: string) => /岁破|三煞|阴府太岁|年运克|年克|五黄|杨公忌/.exec(x)?.[0].replace('年运克', '年克山家').replace(/^年克$/, '年克山家') ?? x;
  const seen = new Set(year);
  const why = bad.filter((x) => (seen.has(key(x)) ? false : (seen.add(key(x)), true)));
  return { d, why: why.slice(0, 3).join('；'), year: year.join('、') };
}
const HOUR_RANK = ['大吉', '吉', '次吉', '平', '凶', '大凶'];
/** 白天（辰到戌时，7–21 点，与今日页、分享同一口径，第三轮 C-02）里等级最高的时辰；同级取早者。 */
export function dayHour<H extends { zhi: string; verdict: string }>(hours: H[]): H | undefined {
  const DAY = '辰巳午未申酉戌';
  return hours.filter((h) => DAY.includes(h.zhi)).sort((a, b) => HOUR_RANK.indexOf(a.verdict) - HOUR_RANK.indexOf(b.verdict) || DAY.indexOf(a.zhi) - DAY.indexOf(b.zhi))[0];
}

/** 刚点了「看全年」的那一刻；单子到位后据此再对一次位置。 */
let yearGo = 0;
const goYear = (behavior = scrollBehavior()) => { const el = document.querySelector<HTMLDetailsElement>('.alm-year'); if (!el || Math.abs(el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).scrollMarginTop || '0')) < 4) return; el.querySelector('summary')?.focus({ preventScroll: true }) /* 键盘、读屏跟着过去（v20m-4） */; el.scrollIntoView({ behavior, block: 'start' }); };
/** 全年可办的日子（D-0019 第 6 条）：从这个月起 12 个月，按日期列出；可只看周末，点一天跳到那个月。展开时才去取。 */
/** hol：标了假日时，「只看周末」改成「只看周末和假日」，调休上班的周末不算（第三轮 F-05）。 */
/** today：从这天起列（满月前、晚上的今天不列，第四轮 F-05、F-33）；weekend 与本月列表同一个开关（F-31）。 */
/** until：只列到这一天（满月酒、剃胎头到百日，第五轮 F-57）；tw：标的是台湾假日（连假的周末另写，F-26）。 */
export function YearListBody({ start, open, onOpen, event, label, couple, zhu, today, onPick, hol, tw = false, place, weekend, setWeekend, until, work, doing, fix = (ds) => ds }: { /** 只列这些天（领证只列工作日） */ work?: (d: string) => boolean; /** 只列工作日时标题里办什么（领证、办过户） */ doing?: string; fix?: (ds: Judged[]) => Judged[]; start: string; open: boolean; onOpen: (open: boolean) => void; event: EventId; label: string; couple?: Couple; zhu?: Zhu; today: string; onPick: (d: string) => void; hol?: HolOf; tw?: boolean; place?: string; weekend: boolean; setWeekend: (v: boolean, el?: Element) => void; until?: string }) {
  // 2099 年那几个月往后不满 12 个月：照实说几个月
  const n = monthsFrom(start);
  const span = n === 1 ? '这个月' : `这 ${n} 个月`;
  const key = open ? `${start}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const r = useRemote<YearAnswer>(key, () => fetchYear(start, event, couple, zhu));
  // 第二次回归新发现 4（1.27.0 第 14 条）：这件事的时段里没有能用时辰的，不进「可以考虑」（等级不变）
  const all = r.dataKey === key && r.data ? fix(r.data.days).filter((d) => isGood(d) && d.date >= today && (!until || d.date <= until) && canUse(event, d) && (!work || work(d.date))) : null;
  const isWk = (d: string) => weekday(d) === 0 || weekday(d) === 6;
  const isFree = (d: string) => { const h = hol?.(d); return h ? !h.work : isWk(d); };
  const wkWord = hol ? '周末和假日' : '周末';
  const days = all?.filter((d) => !weekend || isFree(d.date)) ?? [];
  const hidden = all ? all.length - days.length : 0;
  // 点「看全年」过来的：单子到了、上面几块也撑开了，画出来之前再对一次；自己动手翻过就不拉（盲审五 w45m-2）。走 land：不然 useStay 盯着下面那行，名单一插进来先甩到末尾（盲审六 x46m-4）
  useEffect(() => { let n = 0; if (open && Date.now() - yearGo < 8000) land(() => goYear(n++ ? 'instant' : undefined)); }, [open]);
  // 标题和周末开关始终可用。展开时结果模块和全年数据并行启动。
  useEffect(() => { if (open) void YearResults.preload(); }, [open]);
  return (
    <details className="alm-list alm-year" open={open} onToggle={(e) => e.target === e.currentTarget && e.currentTarget.open !== open && onOpen(e.currentTarget.open)}>
      {/* 第四轮 A-30：写清从哪个月起、按哪一处，和免费预告对得上 */}
      <summary>{tidy(work ? `全年可${doing}的工作日` : `全年可办${label.replace(/^办/, '')}的日子`)}<small>{tidy(`${until ? `从满月到百日（${Number(until.slice(5, 7))}月${Number(until.slice(8))}日）` : spanText(start)}${place ? `，按${place}` : ''}`)}</small></summary>{/* 复审 g2-11：不在句尾写「点开看 ›」，箭头用折叠行统一的 › */}
      {!work && <p className="alm-year-wk">
        <button type="button" aria-pressed={weekend} onClick={(e) => setWeekend(!weekend, e.currentTarget)}>{weekend ? `✓ 只看${wkWord}` : `只看${wkWord}`}</button>
        {weekend && all && hidden > 0 && <small>{tidy(["已隐去 ", hidden, " 个工作日"])}</small>}
      </p>}
      {open && (r.error ? (
        <p className="alm-wait" role="alert">{tidy(errText(r.error, '全年的日子'))}<button type="button" onClick={r.retry}>重试</button></p>
      ) : !all || !r.data ? (
        <p className="alm-wait" role="status">{tidy(`正在算${span}…`)}</p>
      ) : (
        <YearResults cert={!!work} data={work ? { ...r.data, relief: undefined, downOne: undefined, tuiyibu: undefined } : r.data} all={all} days={days} event={event} today={today} label={label}
          span={span} wkWord={wkWord} weekend={weekend} hol={hol} tw={tw} place={place} onPick={onPick} fix={fix} />
      ))}
    </details>
  );
}

const DENG_PLAIN: Record<string, string> = { 上: '最轻', 上次: '较轻', 中: '中等', 中次: '偏重', 下: '较重', 下下: '最重' };
/** 「各书怎么说」里的原话：内行简写改成能读的话（第三轮 F-21：「协纪宜忌等第：上次」）。 */
/** 已说过的话：去掉「这天是」「留意：」和标点后比，被包含就算说过（6 个字以上才比）。 */
export const seenNorm = (xs: string[]) => {
  const n = (t: string) => say(t).replace(/^(?:· )?(?:留意：)?(?:这天是|这天|是)?/, '').replace(/[，。；：、（）「」《》\s]/g, '');
  const all = xs.map(n).join('|');
  return (t: string) => { const x = n(t); return x.length >= 6 && all.includes(x); };
};
/** 「协纪辨方书、臞仙（…）」→「《协纪辨方书》、《臞仙》（…）」。 */
const bookList = (t: string) => t.split('、').map((x) => x.replace(/^([^（《、\s]{2,8})(?=（|$)/, (m) => (m === '无' ? m : `《${m}》`))).join('、');
export const origLine = (r: string) =>
  r
    // 2026-12-18 第八遍细读：「壬午日在《纳财收债吉日》之列」和上面「✓ 这天在《玉匣记》某某名单里」同一件事，写成同一句好让上面已说过的不再列
    .replace(/^(\S\S)日在《([^》]+)》之列$/, '这天（$1日）在《玉匣记》「$2」的名单里')
    // 通读 C49：「壬午日为大葬日，上吉」和综合等级打架，只说在名单里
    .replace(/^(\S\S)日为(大|小)葬日，\S+$/, '这天（$1日）在《玉匣记》「$2葬日」的名单里')
    .replace(/^说宜：(.*?)；说忌：(.*)$/, (_x, a: string, b: string) => `说可以：${bookList(a)}；说不宜：${bookList(b)}`) // 2026-12-17：书名加书名号，和别处一样
    // 第二十轮 M1：《剋择讲义》的术语配白话
    .replace(/（(上弦|下弦|望|晦|朔)逢(\S)宿）/g, (_x, p: string, x: string) => `（${{ 上弦: '上弦月', 下弦: '下弦月', 望: '月圆', 晦: '月底', 朔: '初一' }[p]}那天正值${x}宿）`)
    .replace(/从俗勿用/g, '民间俗忌，照俗不用')
    .replace(/^协纪宜忌等第：不在表内（无等第表所列凶神）$/, '《协纪辨方书》：这天没有它列的凶神')
    // 第六轮回归 F-70：闭日等是建除十二日之一，不挂在「凶神」名下
    .replace(/^协纪宜忌等第：(\S+?)（(.+)）$/, (_x, g: string, by: string) => {
      const ks = by.split('、');
      const jc = ks.filter((k) => /^[建除满平定执破危成收开闭]日$/.test(k));
      const xs = ks.filter((k) => !jc.includes(k));
      return by === '诸事不宜' ? `《协纪辨方书》：这天诸事不宜` : `《协纪辨方书》：这天${[jc.length ? `逢${jc.join('、')}` : '', xs.length ? `有凶神${xs.join('、')}` : ''].filter(Boolean).join('，')}，凶神里算${DENG_PLAIN[g] ?? g}的`;
    })
    .replace(/^协纪吉神 (\d+)、凶神 (\d+)$/, '《协纪辨方书》这天吉神 $1 个、凶神 $2 个')
    // 第四轮 R-11：「专项」「本口径」是内部话
    // 第五轮 F-27：往亡等「只作提醒」的，说清已让这天排到同级后面
    .replace(/专项按《玉匣记》，只作提醒/g, '这一条不改等级，只让这天在同级里排后面')
    .replace(/此三日大凶/, '此三日（丙子、丁丑、戊寅）大凶') // 只截了半段，不说是哪三天看不懂（盲审三 t24m）
    .replace(/专项(按|从)/g, '这件事的结论主要$1')
    .replace(/本口径从/g, '这里从')
    // 第四轮 A-04：两套黄道黑道各标出处
    .replace(/^(黄道|黑道|可用|不宜)，(\S{3,4})（(吉|凶|伏断)）$/, '黄道黑道（青龙起例，和撕页同一套）：$1；值日星宿：$2（$3）')
    .replace(/^黑道日(：.*)?$/, (_x, t: string | undefined) => `《玉匣记》建除口诀：黑道日（和上面青龙起例的黄道黑道是两套算法，只用于《玉匣记》这一部书）${t ?? ''}`)
    // 第四轮 J-14：「臞仙（人和）」说清是它给日子分的哪一档
    // 第六轮 L-11：归忌说白话
    .replace(/^归忌日（(.+?)）/, (_x, s: string) => `${guijiSay(s).replace(/）$/, `日；${s}）`)}`)
    .replace(/^归忌日：(.+)$/, (_x, s: string) => `${guijiSay(s).replace(/（归忌）$/, '（归忌日）')}：${s}`)
    .replace(/臞仙（([^）]+)）/g, (_x, g: string) => `臞仙（这天是它分的「${g}」日${/和/.test(g) ? '，属最好的一档' : ''}）`)
    // 第三次回归 t2 新发现 5：「《洗头沐浴（《鳌头通书》）》」书名号套书名号，写成「《鳌头通书》「洗头沐浴」」
    .replace(/《([^《》]+)（(《[^《》]+》)）》/g, '$2「$1」')
    // 2026-12-17 创始人：「只有一部书这么说」「不再往下降」「只提醒」这类讲算法的话不说
    .replace(/（只这一部书说）/g, '')
    .replace(/，这天已经是「[^」]+」，不再往下降$/, '')
    .replace(/（只提醒）$|，只提醒$/, '')
    .replace(/（官修已删周堂）/g, '（清代官修的书已不用周堂）')
    .replace(/^行嫁月表只作提醒（两说见页顶「大利月、闽台通书的大忌」）$/, '行嫁月表（大利月等）各书说法不一，见页顶「大利月、闽台通书的大忌」');
/** 这件事的专门吉日名单出自哪部书：一批事项《玉匣记》没有专篇，用《鳌头通书》的名单（第四轮 A-01：开头写《玉匣记》，引的却是《鳌头》）。 */
export const listBook = (j: Judged) => { const m = [...j.ji, ...j.reasons].map((r) => /（《([^》]+)》）》之列/.exec(r)).find(Boolean); return m ? `《${m[1]}》` : '《玉匣记》'; };

/** 所选那天：先说对所选的事如何，再展开看依据（会员；服务器查会员资格）。 */
/** 胎神占方一句（只作提醒，不影响等级）。 */
/** due：还没出生的孩子（预产期）；event：这件事（fix16 D-21：孕妇专门一句、链典籍；预产期前后一个月提醒，和日课单 dueNear 同一句）。 */
export function TaishenNoteBody({ date, event, due, ganzhi }: { date: string; event: string; due?: string; ganzhi?: string }) {
  const z = useRemote<AlmanacZiliao>(`ziliao:${date}`, () => fetchZiliao(date)).data;
  const now = z?.date === date ? z.sections.find((s) => s.id === 'taishen')?.now : undefined;
  const near = dueNear({ due }, event, date);
  // 第八轮 R4-2（x13-B2）：过了预产期，宝宝按期已出生，不再按孕妇说胎神
  if (!pregnantOn(true, date, due)) return <p className="alm-why-note">{tidy(`这天已过预产期（${Number(due!.slice(5, 7))}月${Number(due!.slice(8))}日），按预产期宝宝已出生，孕妇的胎神提醒不再算。${near ? `${near}。` : ''}`)}</p>;
  // 第八轮 R4-1：安床日游神一句只给家有孕妇的（服务器 1.40.0 起不再人人都给）
  const ys = ganzhi ? youshenPreg(ganzhi, event) : '';
  return (
    <>
      {now && <p className="alm-why-note alm-taishen">{tidy([<b>胎神</b>, `${taishenPlain(now, '这天').replace(/^这天胎神/, '这天')}。旧时说法，只作提醒。` /* 第十轮 p14-5：和今日页、分享同一句 */])}</p>}
      <p className="alm-why-note">{tidy(["家有孕妇", event === 'banjia' ? '搬家' : event === 'zhuangxiu' ? '装修' : event === 'anchuang' ? '安床' : '动土、装修', "，老讲究不是不能办，而是避开胎神所在的地方；这是旧时的讲究，没有医学依据；孕期身体上的事，请听医生的。"])}</p>
      {/* 第十轮 p14-2：孕妇不直接送进原书（一打开就是「伤胎」「坠胎」），先写老辈人怎么做，想看原书再点 */}
      <details className="alm-why-all alm-tips">
        <summary><Shut t="非动不可的，老辈人怎么做" /></summary>
        <p className="alm-why-note">{tidy('能等的，换一天、换一处；不能等的，旧俗是先用黄纸写「奉请胎神到此」六个字，上香默请，暂放在僻静没人走动的地方，事情办完再化掉。图个安心。')}</p>
        <p className="alm-src"><a className="dj-inline" href="#/dianji/book?b=B050&s=%E8%83%8E%E7%A5%9E">想看原书怎么写（旧时用语较重）<span className="go" aria-hidden="true"> ›</span></a></p>
      </details>
      <details className="alm-why-all alm-tips">
        <summary><Shut t="往后 14 天胎神在哪，卧室能不能动" /></summary>
        <Suspense fallback={null}><TaishenDays from={date} /></Suspense>
      </details>
      {ys && <p className="alm-why-note">{tidy(`${ys}。`)}</p>}
      {near && <p className="alm-why-note">{tidy(`${near}。`)}</p>}
    </>
  );
}

/** 专门名单原文折叠的标题（第六轮 J-07 k18：满月酒《玉匣记》名下挂的是《鳌头通书》原文）：名单出自别的书时写明《玉匣记》没有专篇、按哪部书看。 */
export function listSummary(sb: string, section: string, lbl: string): string {
  const other = /（(《[^》]+》)）$/.exec(section)?.[1];
  const name = section.replace(/（.*）$/, '');
  if (sb !== '《玉匣记》') return `${sb}「${name.replace(/^.+?·/, '')}」这一篇怎么说`; // 不叫「原文」：里面有编者按月归的名单（盲审七 y59f-1）；2026-12-17：不写「设斋建醮·逐月设斋建醮吉日」这种带点的篇名
  return other ? `《玉匣记》没有专讲${lbl.replace(/^办/, '')}的名单，这里按${other}《${name}》看` : `《玉匣记》「${section}」这一篇怎么说`;
}
/** 这部书是按哪一项说宜、说不宜的（第五轮 J-12 k18：「说不宜办满月酒」下面照抄四十多项忌，看不出是哪一项）；剃头篇另有说明的不写。 */

/**
 * 「我家」的孩子各列一行满月日（D-0019 追加确认：满三十天），已过去的不列；点了跳到那天。
 * 会员带那天的结论，与点进去看到的同一个接口；不合适时直接给前后最近的好日子（第三轮 B-24）。
 * 免费也给满月那天的等级（D-0021 第 26 点，D-10），取自免费预告；理由、最近的好日子仍是会员内容。
 */
/** 断奶、学坐、穿耳洞多大再说：世卫与国内喂养建议满 6 个月起加辅食、母乳可喂到两岁；都是照顾孩子的常理，不是书上的吉凶。 */
const GROW: Partial<Record<EventId | 'all', string>> = { duanru: '一般满 6 个月开始加辅食，断奶不急在一岁以前；要提早断的，先问医生。', zuolan: '学坐多在满 4 到 6 个月以后，自己稳得住头、撑得起来再练，不用赶日子。', chuaner: '穿耳洞不急，等大些、打过几次疫苗再去，去之前先问医生。' };
type KidFirst = 'titai' | 'manyue' | 'bairi';
export function ManyueLinesBody({ up = false, kids, wait, hint, event, member, free, today, onPick }: { /** 上面推荐卡已列了好日子，这里不再列一份（盲审七 y34f-13） */ up?: boolean; kids: Jia['kids']; /** 还没出生：日子是按预产期估的 */ wait: (birth: string) => boolean; hint: boolean; event: KidFirst; member: boolean; free: boolean; today: string; onPick: (d: string) => void }) {
  const list = (kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth)).map((k) => ({ name: k.name || '孩子', date: event === 'bairi' ? shiftDay(k.birth, 99) : manyueDay(k.birth), birth: k.birth, time: k.time })).filter((k) => k.date >= today && k.date <= MAX_DAY);
  return (
    <>
      {/* 第七轮 R10（k18）：没填孩子生日的那句，上面「宝宝哪天出生？」、免费预告已说过的不再说；只剩会员从分享链接进来时说 */}
      {hint && !kids?.some((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth)) && <p className="alm-src">{tidy('在上面「我家」里填上孩子的生日，就能算出满月是哪天，并直接看那天合不合适。')}</p>}
      {list.map((k) => <ManyueLine key={k.name + k.date} {...k} up={up} est={wait(k.birth)} event={event} member={member} free={free} today={today} onPick={onPick} />)}
      {/* 第五轮 F-98：满月过了很久的，说明是补办的参考 */}
      {(kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && shiftDay(k.birth, event === 'bairi' ? 159 : 90) < today).map((k) => <p key={k.birth} className="alm-src">{tidy([k.name || '孩子', `${event === 'bairi' ? '百日' : '满月'}已过，下面挑的日子是给补办的参考。`])}</p>)}
      {/* fix16 D-19：孩子都已出生的不再说剖腹产 */}
      {(kids ?? []).some((k) => wait(k.birth)) /* 第八轮 X2-5（n1）：没填孩子时不说 */ ? <p className="alm-src">{tidy('剖腹产、出院的时间以医生安排为准，这里不挑剖腹产的日子。')}</p> : null}
    </>
  );
}
function ManyueLine({ up, name, date, birth, time, est, event, member, free: isFree, today, onPick }: { up: boolean; name: string; date: string; birth: string; time?: string; est: boolean; event: KidFirst; member: boolean; free: boolean; today: string; onPick: (d: string) => void }) {
  // 宝宝的事按这个孩子的出生年看（1.23.0 B-05）
  const gz = yearGz(birth, time);
  const zhu = member && gz ? { gz } : undefined;
  const key = zhu ? `${date}:${event}:${zhuKey(zhu)}` : null;
  const basis = useRemote<AlmanacBasisAnswer>(key, () => fetchBasis(date, event, undefined, zhu));
  // 免费：满月那天的等级从免费预告取（只给等级）
  // 第五轮 M-15（w2）：确认是免费版才取（会员确认前不取）；已经过去的满月日不取（接口只算今天以后）
  const tKey = isFree && gz && date >= today ? `${date}:${event}:${gz}` : null;
  const free = useRemote<Teaser>(tKey, () => fetchTeaser(date.slice(0, 7), event, date, undefined, { gz }));
  const fd = free.dataKey === tKey ? free.data?.day : undefined;
  const j = key && basis.dataKey === key ? basis.data?.judged : fd?.date === date ? ({ date, level: '吉', zonghe: { tier: fd.tier, no: ['x'] } } as unknown as Judged) : null;
  // 这天合不合适都看得到的提醒（免费）：丁日、十五、除夕春节（第三轮 B-24、B-27、B-28）
  const leaf = useRemote(`day:${date}`, () => fetchLeaf(date)).data;
  // 满月后最近的好日子：满月日所在的月与下个月（第四轮 F-05：满月前的日子不推荐）
  const near = useRemote<EventAnswer[]>(j && !isGood(j) && zhu ? `near:${date}:${event}:${zhuKey(zhu)}` : null, () => Promise.all([fetchEvent(date.slice(0, 7), event, undefined, zhu), fetchEvent(shiftMonth(date.slice(0, 7), 1), event, undefined, zhu)])).data;
  // 第五轮 F-10：按日期列满月后最近的几天（次吉以上），不跳过同月更近的上吉；一天都没有才给最近的「平」
  // 1.27.0（D-0023 第 15 点）：满月后 30 天内按远近排（kidOrder，好日子在前，「平」在后）
  const all = (near ?? []).flatMap((a) => a.days).filter((d) => d.date >= today);
  const alt = kidOrder(all.filter((d) => d.date > date), shiftDay(date, 1)).slice(0, 3);
  const chi = alt.length ? all.find((d) => d.date > date && d.date < alt[alt.length - 1].date && isGood(d) && tierOf(d) !== '平' && !alt.includes(d) && d.zonghe?.back?.some((x) => x.startsWith('赤口日'))) : undefined;
  // 第六轮 F-60：满月逢丁，按古书前移的前一天能剃的，页顶就说
  const prevDay = all.find((d) => d.date === shiftDay(date, -1));
  const lunar = useRemote(`lunarmy:${birth}`, () => import('../domain/lunarManyue').then((x) => x.lunarManyue(birth))).data;
  const [y, m, d] = date.split('-').map(Number);
  const notes = [
    leaf?.festival ? `${m}月${d}日${event === 'bairi' ? '（百日当天）' : '（满月当天）'}是${leaf.festival}，家里人多半另有安排` : '',
    // 第四轮 F-15：挪一天那天本身也要合适，不依赖候选列表的相对位置
    // 第五轮 F-100：免费版看不到日历上这件事的等级，不叫人去点日历
    event === 'titai' && leaf?.ganzhi.startsWith('丁') ? `${m}月${d}日（出生第 30 天）是丁日：老规矩「满月即剃，逢丁挪一天」${j && !isGood(j) ? '，古书也说丁日不宜剃头' : ''}；${prevDay && prevDay.date >= today ? (isGood(prevDay) ? `满月逢丁，前一天${md(prevDay.date)}也可以剃（${tierOf(prevDay)}）；` : '' /* 前移那天本身不宜的不提（L05-F） */) : ''}挪到哪天要看那天本身合不合适，${alt.length ? up ? '可以从上面列的日子里挑' : '可以从列出的候选日里挑' : '点月历上的前后几天就能看到'}` : '',
    event === 'titai' && leaf && /十五$/.test(leaf.lunarLabel) ? '这天是农历十五：老书对十五剃头说法不一（有的说大吉，有的说要避开），在意的可以挪一天' : '',
    // 第五轮 A-10：这天本身凶的，不再说「满月当天就可以剃」
    event === 'titai' && leaf && j && !leaf.ganzhi.startsWith('丁') && !/十五$/.test(leaf.lunarLabel) ? (isGood(j) ? '老规矩是满月当天剃；这天不碰上要避开的日子（天干逢丁的日子、农历十五），当天就可以剃' : `老规矩是满月当天就剃，但几部古书说这天不宜剃头；${alt.length ? '可以改到上面列的好日子' : '可以点日历看前后几天'}`) : '',
    event !== 'bairi' && lunar && lunar !== date ? `按农历满一个月是${md(lunar)}，有的地方按这天办，${((d) => (d ? `那天是「${tierOf(d)}」` : '可以点日历看那天'))(all.find((d) => d.date === lunar))}` : '',
  ].filter(Boolean);
  return (
    <div className="alm-manyue-box">
      <button type="button" className="alm-manyue" onClick={() => onPick(date)}>
        {/* 第五轮 F-104：不合适的不先摆「大凶」，先说不宜、改到哪天 */}
        {/* 第六轮 F-74：还没出生的按预产期算，写明 */}
        {tidy([ /* 整句一起排：右括号和后面的逗号中间不空一块（盲审四 v22f-8） */
          `${name}${event === 'bairi' ? '百日' : '满月'}是${y}年${m}月${d}日（${est ? `按预产期${Number(birth.slice(5, 7))}月${Number(birth.slice(8))}日算，` : ''}出生当天算第 1 天，这是第 ${event === 'bairi' ? 100 : 30} 天）${!j ? '' : isGood(j) ? `，这天${event === 'bairi' ? '办百日宴' : event === 'manyue' ? '办满月酒' : '剃胎头'}：` : `，这天不适合${event === 'titai' ? '剃胎头' : '摆酒，家里自己过照常'}${alt.length ? `，可以改到${up ? '上' : '下'}面的日子` : ''}`}`,
          j && isGood(j) && <b key="t" className="alm-tier-yi">{tidy(levelText(j))}</b>, j && isGood(j) && `，${verdictOf(j)}`,
        ].filter((x) => !!x))} ›
      </button>
      {alt.length > 0 && !up && (
        <p className="alm-manyue-alt">
          {event === 'bairi' ? '百日' : '满月'}后{chi ? '避开赤口日，' : ''}最近{alt.every((a) => tierOf(a) !== '平') ? '的好日子' : '能办的日子'}：
          {alt.map((a) => <button key={a.date} type="button" onClick={() => onPick(a.date)}>{tidy(`${md(a.date)}，${tierOf(a)}`)}</button>)}
          {chi && tidy(`${md(chi.date)}也是${tierOf(chi)}，逢赤口日，老书说不宜请客摆酒，没列在前面。`) /* 月历上标着上吉，这里不列要说为什么（盲审二 s12m-7） */}
        </p>
      )}
      {notes.map((n) => <p key={n} className="alm-src">{tidy([n, "。"])}</p>)}
      {/* 第十轮 p15-10：满月、百日一次加到日历 */}
      {event !== 'bairi' && !(est && birth <= today) /* 过了预产期没生的，不把估的日子放进日历 */ && <CalendarButton label="满月、百日加到日历" name={`${name}满月百日`} days={() => { /* 第十一轮 r40-8：预产期估的写明，生了要重加 */ return [['满月', date, 30], ['百日', shiftDay(birth, 99), 100]].map(([n, at, k]) => ({ title: `${name}${n}${est ? '（按预产期估）' : ''}`, date: String(at), ahead: 3, mark: `历|${name}${n}|${at}`, note: `出生当天算第 1 天，这是第 ${k} 天。${est ? '按预产期算的；宝宝生了，把「我家」里的预产期改成生日，再加一次。' : ''}` })); }} />}{est && birth > today && event !== 'bairi' && <p className="alm-src">{tidy('现在是按预产期估的；宝宝生了改成真正的生日，再加一次日历。')}</p>}
    </div>
  );
}

/** 坐向年神的白话。 */
const REGION_NAME: Record<HolidayRegion, string> = { cn: '中国大陆', hk: '香港', mo: '澳门', tw: '台湾', sg: '新加坡', my: '马来西亚', jp: '日本', uk: '英国', us: '美国联邦', ca: '加拿大联邦', 'ca-on': '加拿大安省', 'ca-bc': '加拿大卑诗省' };
// 第四轮 F-14：说的是房子坐的那一方（大门背后），不是大门朝的那一方
const RUSH = '急着动工的，可以看下面「一定要这个月办」相对最不坏的一天，最好再请懂行的人看看。';
const SHA_PLAIN: Record<string, string> = {
  岁破: '当年太岁冲着房子坐的那一面，也就是大门对面的方向，不是大门这一面', // 第四轮 A-18
  三煞: '当年三煞落在大门背后这一方；三煞宜向不宜坐', // 第四轮 F-14
  年克山家: '当年的五行克这个坐向',
  阴府太岁: '当年天干与这个坐向的卦气相克',
};

/** 时段外吉时那一句（第六轮 C-01）：出行说出发，理发说店开门，剃胎头说只作参考，其余说清早、夜里办。 */
// 第七轮 C-13（x2）：签约推荐 9–19 点，辰时 7–9 点在时段外，说「上班前赶早签的可用」
// 第八轮 X7-1（x2、z6）：eve＝时段外有傍晚、晚上（酉、戌时）的——开业晚上开张、签约下班后签都用得上
export const nightUse = (ev: string | undefined, early: boolean, chen = false, eve = false) =>
  ev === 'chuxing' ? '太早或太晚，赶车赶飞机的才用' : ev === 'titou' ? '太早或太晚，理发店多半没开门，只作参考' /* fix16 B3-05（y1）：「店里开门的可用」和「时段外」自相矛盾 */ : ev === 'titai' ? '一般不在这时给宝宝剃，只作参考'
    : ev === 'qiyue' && chen ? (eve ? '7–9 点是上班前、晚上是下班后，赶早或晚上签的可用' : '7–9 点是上班前，赶早签的可用；其余太早或太晚，只作参考') : ev === 'qiyue' && eve ? '晚上下班后签的可用' : ev === 'kaiye' && eve ? '晚上开张的可用' : ev === 'kaiye' || ev === 'qiyue' ? '太早或太晚，一般用不上，只作参考' : `${early ? '清早、' : ''}夜里办的可用`;
