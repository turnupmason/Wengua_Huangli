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
import { sayPage, setPageCut, setPageWho, tidy } from './tidy';
import { syncPickHistory } from './pickHistory';
import { backIntoView, scrollBehavior } from './motion';
import { holidayDefault } from '../services/holidayRegion';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { EVENT_LIST, guiyueDay, jumpDay, tipKind, tipSay, yearWide, workOffset, nowClock, chosenZone, cityName, EVENT_GROUPS, LATE_RE, NO_SHAN, NO_YXJ, chongWang, noHourDay, sanniangSay, sujiDay, sujiNames, SHAN_RING, URGENT_SANG, bjLocal, MAX_DAY, MAX_MONTH, MIN_DAY, MIN_MONTH, ZODIAC, compareZonghe, isGood, tierOf, tuiYiBu, ymd, type AlmanacBasisAnswer, type AlmanacDuizhao, type AlmanacCellData, tzDiffSay, RULESET, type AlmanacJudgedData, type AlmanacZiliao, type Couple, type EventId, type Zhu, coupleKey, menXiang, zhuKey } from '../domain/almanacShared';
import { calStep, keepsSelection, selectionForMonth, shiftMonth, yearWindow } from '../domain/selection';
import { dayGz } from '../domain/ganzhi';
import { ZUOQI_LABELS, zuoqiCaution } from '../domain/zuoqiLabels';
import { babyDayHours, shareBase, clockSay, HOURS_LINE, hourBanSay, spouseWay, fixedDay, hunSaid, isOldTip, lateSay, minnanPlain, BIZ_EV, snapChongLine, banquetLine, byClock, chongZhi, dayShareLines, detailCautions, heedFromCodes, hoursLine, jieLingOf, shaOf, shareText } from '../domain/share';
import { afterLabel, bannedHours, jieTag, bestHours, chongBan, dayOthers, evFlawed, mindOf, recMind, hourBads, hourLabel, hourWhy, hourWindow, jieSay, nightGood, recLabel, usableWhenNone, windowText, xphFallback, xphSay, type HourPeople } from '../domain/hourSay';
import { NOTE_MAX } from '../domain/shareLimit';
import { kzShort, upOff, xphLine, wgFreeLine, softJi, withShu, FEN_ZUO, fenZuo, guijiSay, DALIYUE_NOTE, xingPoHai, hunLax, aotouTitou, jiaMove, bookVote, dayScope, downWhy, hunPlain, noDownFix, titaiJi, isDaliyue, minnanJi, plainBooks, plainLead, plainXz, plainYxj, plainZonghe, taishenOnly, tierTrace, tierWhy, titaiNoteShown, xzFixWhat, xzOwners } from '../domain/plain';
import { oneBook, KID_SPAN, bestWhy, compareWith, wgSay, dayTags, fewTag, kidOrder, lateHead, partnerPrefer, rankMonth } from '../domain/rank';
import { dueNear, pregnantOn, taishenHeed, taishenPrefer, youshenPreg } from '../domain/taishen';
import { firstViewReady } from '../services/startup';
import { AlmanacLocked, errText, fetchBasis, fetchEvent, fetchLeaf, fetchMonth, peekMonth, fetchOften, fetchTeaser, fetchYear, fetchZiliao, signLink, verifyLink, type EventAnswer, type OftenAnswer, type Teaser, type YearAnswer } from '../services/api';
import type { EntitlementState } from '../services/entitlement';
import type { Holiday, HolidayRegion } from '../domain/holidays';
import { TRIAL_NOTE } from '../domain/products';
import { heXing } from '../domain/pro';
import { BirthInput, JiaCard, jiaReady } from './JiaCard';
import { chongFamily, chongPartners, elderName, famWho, withAlias, partnerLabel, expecting, jiaDue, isSelfSet, familyGz, gzOfYear, jiaNames, leadBirth, loadStore, manyueDay, needsHouse, newHomeOf, pickSet, placeAsks, shareFam, shopHour, tkdc, useJia, useJiaStore, usePlace, wifeLead, yearGz, zhuFor, zhuOf, type Jia } from '../services/jia';
import { AlmanacLeaf, AlmanacLock, FoldEnd, chongSayEv, minorOf, leadOfJia, CHUXING_LEAD, EventPicker, FIXED_BAD, chongSay, partnerSay, spouseChong, FIXED_DAY, HourClock, HourList, RankCard, urgentRank, TzDiffNote, WEEK, eventLabel, levelText, useJiaojie, useNetOnce, useRemote, useYiTier, verdictOf, weekday } from './common';
import { plainCaution, plainLine, suDup, YEAR_TAIL_RE } from '../domain/plain';
import { calendarDates } from '../domain/calendarDates';
import { ShareButtons } from './ShareButtons';
import { openAccount } from './AccountSheet';
import { COUPLE_EVENTS, ENGAGED_SELF, FEN_NO_EV, FOR_WHO, KID_EVENTS, LIVING_EV, ZANG_EVENTS, engagedOf, kidsFor, pickArgs, readWhoOf, tokenIdxOf } from '../services/pickArgs';
import { livingYears } from '../domain/livingYears';
import { COUPLE_WHO, dropSaid, say, type WhoWords } from '../domain/say';

type Judged = AlmanacJudgedData;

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
  /** 仅用于返回选日历史，不写进分享地址。 */
  restoreFocus?: boolean;
}

/** 记在浏览器历史记录（history.state.pv）上的看法：按日期列表、全年列表从哪个月起（开着才有）、合伙人也避开、不急按最好的排、手点的日子。不进网址、不进分享。 */
interface PickViewState { e: string; d: string | null; list?: boolean; year?: string; pt?: boolean; sang?: boolean; ex?: string }

interface Cell extends AlmanacCellData {
  inMonth: boolean;
  day: number;
  weekend: boolean;
  judged: Judged | null;
}

const TIERS5 = ['上吉', '次吉', '平', '凶', '大凶'];
const CN_NUM = ['零', '一', '两', '三', '四', '五'];
const animalOf = (zhi: string) => ZODIAC.find((z) => z.zhi === zhi)?.animal ?? '';
/**
 * 「每部书怎么说」第一栏说不宜的理由：月忌、杨公忌对这件事不算忌（只提醒）的不当理由（第二次回归新发现：
 * 一览写「不算忌」、这一栏却写「月忌日…诸事不宜」；洗浴等借《鳌头》名单的，理由是不在名单里）。
 */
export const yxjNoWhy = (j: Pick<Judged, 'ji' | 'zonghe'>) => {
  const soft = (x: string) => softJi(j, x);
  return j.ji.find((x) => !x.includes('不在《') && !soft(x)) ?? j.ji.find((x) => !soft(x)) ?? j.ji[0];
};
/** 「时辰不要选 X 时，否则……」（share.ts hourBanSay 同一认法）。 */
const HOUR_BAN_RE = /时辰不要选\S时，否则(?:凑成|犯)「/;
/** 「宜满月酒」少了「办」字（第三轮 F-20）。 */
const doLabel = (ev: EventId | 'all') => (ev === 'manyue' ? '办满月酒' : ev === 'bairi' ? '办百日宴' : eventLabel(ev));
/** 第六轮 F-81：满月酒、剃胎头先问孩子的生日。 */
const KID_ASK = '宝宝哪天出生？先在上面「我家」加孩子的生日（还没出生的填预产期）：满月酒、剃胎头从满月那天起挑，百日宴从出生第 100 天起挑，按离那天近的排，最多看到那天后 30 天。日历上标的是不论宝宝生日的通用等级。';
/** 丧事「最近」在半年以后时的一句（好日子已过、整月没有两处同一句）。 */
const ZANCUO = '丧事不能久等：先请师傅看能不能调整兼向；调不了的，民间常见的做法是先火化寄存（暂厝），到那时前后再下葬，请和师傅商量。';
/** 某天往后 n 天。 */
/** 第六轮 F-53：往亡、气往亡、归忌降了一等的，结论第一句就说（「逢归忌（……），已降一等；回老家、回程的另挑日子」）。 */
const wgFirst = (j: Pick<Judged, 'cautions' | 'zonghe' | 'level' | 'ji'>) => {
  if (!j.zonghe?.why.some((w) => /^(往亡|气往亡|归忌)\S*日（/.test(w))) return undefined;
  const c = wgSay(j.cautions.filter((x) => /^(往亡|气往亡|归忌)日：/.test(x) && !/《剋择讲义》列为嫁娶忌/.test(x)))[0];
  // 第二次回归 F 新 2：已经是凶、降不下去的，不说「已降一等」（和「为什么」「不再往下降」同一说法）
  return c ? noDownFix(j)(c.replace(/^这天是/, '逢')) : undefined;
};
const shiftDay = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
/** 时辰的钟点（子时 23–1 点）。 */
const ZHI12 = '子丑寅卯辰巳午未申酉戌亥';
const hourRange = (zhi: string) => { const a = (ZHI12.indexOf(zhi) * 2 + 23) % 24; return `${a}–${(a + 2) % 24} 点`; };
/** 预告和手选日期可能分处夏令时两侧，各自用当天的时差。 */
export function pickClock(date: string) {
  const zone = chosenZone();
  const offset = workOffset(date, zone);
  if (!zone && offset === 480) return '';
  if (zone === 'Asia/Shanghai') return '北京时间';
  const city = cityName(zone ?? (Intl.DateTimeFormat().resolvedOptions().timeZone || '当地'));
  // 第八轮（今日页 D12 同一说法）：不写「比北京晚 N 小时」；当地和北京不是同一天时说「（北京已是X月X日）」
  const bj = ymd(new Date(Date.now() + (new Date().getTimezoneOffset() + 480) * 60000));
  const here = ymd(new Date(Date.now() + (new Date().getTimezoneOffset() + offset) * 60000));
  // 第八轮三 H3（m5、z4）：只在选的是当地今天时说，别的日子挂「北京已是」读着像在说那一天
  return `${city}时间${here !== bj && date === here ? `（北京已是${Number(bj.slice(5, 7))}月${Number(bj.slice(8))}日）` : ''}`;
}

/** 免费预告全年那句的「最近在哪个月」（第五轮 D-14）：好日子与可以考虑的分开说。 */
const ym = (m: string) => `${Number(m.slice(0, 4))}年${Number(m.slice(5))}月`;
export const yearFirst = (y: { top: number; flat: number; first: string | null; firstTop?: string | null }) =>
  !y.first ? '' : y.firstTop === undefined ? `，最近的在${ym(y.first)}` : y.firstTop === y.first ? `，最近的好日子在${ym(y.first)}` : y.firstTop ? `，最近的好日子在${ym(y.firstTop)}；可以考虑的最近在${ym(y.first)}` : `，可以考虑的最近在${ym(y.first)}`;
/** 从某月起往后列几个月：最多 12 个，到 2099 年 12 月为止（2026-12-14 交互自查：2099 年 12 月写「起 12 个月」）。 */
export const monthsFrom = (start: string) => Math.max(1, Math.min(12, (Number(MAX_MONTH.slice(0, 4)) - Number(start.slice(0, 4))) * 12 + Number(MAX_MONTH.slice(5)) - Number(start.slice(5)) + 1));
const spanText = (start: string) => { const n = monthsFrom(start); return n === 12 ? `从${ym(start)}起 12 个月` : n === 1 ? `${ym(start)}（能查到的最后一个月）` : `从${ym(start)}起 ${n} 个月（能查到${ym(MAX_MONTH)}为止）`; };
const fromThis = (start: string) => { const n = monthsFrom(start); return n === 12 ? '从这个月起 12 个月里' : `从这个月起 ${n} 个月里（能查到${ym(MAX_MONTH)}为止）`; };
/** 折叠标题里的「点开看」：点开后换成「收起」（pick.css .fold-hint；字只在 CSS 里换，textContent 不变）。 */
const Shut = ({ t }: { t: ReactNode }) => <span className="fold-hint"><span>{tidy(t)}</span></span>; // 第九轮 U2（ios17-10）：「点开填（」左括号不挂行尾
const dayLabel = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日（周${WEEK[weekday(d)]}）`;
/** 某天的日支（2026-12-16 是甲子日，六十日一轮；只算地支）。 */
const dayZhi = (d: string) => '子丑寅卯辰巳午未申酉戌亥'[(((Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse('2026-12-16T00:00:00Z')) / 864e5) % 12) + 12) % 12)];
const isChong = (a: string, b: string) => !!a && !!b && ('子丑寅卯辰巳午未申酉戌亥'.indexOf(a) + 6) % 12 === '子丑寅卯辰巳午未申酉戌亥'.indexOf(b);
/** 交节当天能用的时辰只剩交节以后（或没有）那一句的开头；海外另注当地时间（第五轮 F-01、O-01）。 */
const lateOf = (j: Pick<Judged, 'cautions' | 'date'>) => bjLocal(lateHead(j.cautions), j.date);
/** 台湾的连假：周末落在假期里的写「连假」，不写成那个节日本身（第五轮 F-26：12/26 周六写成行宪纪念日）。 */
const TW_DAY: [string, string][] = [['开国纪念日', '01-01'], ['和平纪念日', '02-28'], ['国庆日', '10-10'], ['光复', '10-25'], ['行宪纪念日', '12-25']];
/** 手机宽度（≤680，底部标签栏那一档）。 */
const PHONE = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 680px)').matches;
const holText = (d: string, h: Holiday, tw: boolean) => {
  if (h.work) return '调休上班';
  const fix = tw ? TW_DAY.find(([k]) => h.name.includes(k)) : undefined;
  // 第六轮 R-07：马来西亚只在部分州放的写「部分州放假」
  if (/，部分州$/.test(h.name)) return `部分州放假（${h.name.replace(/，部分州$/, '')}）`;
  return fix && !h.name.includes('补假') && weekday(d) % 6 === 0 && d.slice(5) !== fix[1] ? `周末连假（${h.name}）` : `假日（${h.name}）`;
};
/** 整年降级的项目（与 server/almanac.ts 的 YEAR_DOWN 同）：婚凶年、太岁冲新人；房子朝向逢年克山家、阴府太岁。 */
const YEAR_DOWN = (w: string) => /^今年（.年）/.test(w) || /^房子坐向（\S+山）今年逢(年克|阴府)/.test(w);
/** 太岁冲生肖的提醒（整年都在）。 */
const TAISUI = (w: string) => /^太岁\S冲本命/.test(w);
/** 本机小记忆（无痕模式等读写失败就当没有）。 */
function readLocal<T>(k: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(k) || 'null') as T | null;
  } catch {
    return null;
  }
}
function writeLocal(k: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 存不了就算了 */
  }
}
type HolOf = (date: string) => Holiday | null;
/** 丧葬类：日历上大凶也用灰色，不用红（第四轮 L-03，k23：满屏红叉压力大）。 */
const SANG = new Set<string>(EVENT_GROUPS.filter((g) => g.label === '丧葬' || g.label === '修坟寿材').flatMap((g) => g.ids));
/** 签过的分享链接（链接＋新人＋我家 → 签名），本页打开期间复用。 */
const SIGNED = new Map<string, Promise<string>>();
/** 链接里只有孩子的生肖时（D-0022 第 32 点）：取最近一个这个生肖的年（孩子多在 12 岁以内）。 */
const zodiacGz = (zhi: string) => { const y0 = new Date().getFullYear(); for (let y = y0; y > y0 - 12; y--) if (gzOfYear(y)[1] === zhi) return gzOfYear(y); return undefined; };
/** 地址去掉 join、plan（开通页关掉时 App 会改写这两个，不算换了页）后的样子：比一比是不是还停在这一页写的地址上。 */
const routeOf = (h: string) => { const [p0, q = ''] = h.split('?'); const u = new URLSearchParams(q); u.delete('join'); u.delete('plan'); return `${p0}?${u}`; };
/** 地址里的参数（分享快照、越界的月份）：只在打开页面时读一次。 */
const hashParam = (k: string) => (typeof location === 'undefined' ? null : new URLSearchParams(location.hash.split('?')[1] ?? '').get(k));

export function PickView({ entitlement, onRetryEntitlement, initial, onRoute }: { entitlement: EntitlementState; onRetryEntitlement: () => void; initial: PickRoute; onRoute: (r: PickRoute) => void }) {
  const { day: todayStr, h: hourNow } = nowClock();
  const jiaojieOf = useJiaojie();
  const [month, setMonth] = useState(initial.month);
  const [selected, setSelected] = useState<string | null>(initial.date);
  // 2026-12-14（交互自查）：PickView 每次换地址都重建；列表视图、全年、两个排序开关和「是不是手点的日子」记在这条浏览器历史记录上，返回、前进、刷新回到原样
  const [pv0] = useState((): PickViewState | null => { const v = typeof history === 'undefined' ? null : history.state?.pv; return v && typeof v === 'object' && v.e === initial.event && v.d === initial.date ? v : null; /* 记的是这条记录上这件事、这一天的才用 */ });
  const focusDay = useRef(initial.restoreFocus ? initial.date : '');
  const keyboardDay = useRef(focusDay.current);
  const [listView, setListView] = useState(!!pv0?.list);
  // 全年列表开着时从哪个月起列：开着翻月、点列表里别的月份，起点不跟着挪（原来整块收起、再开时从新的月份起列）
  const [yearFrom, setYearFrom] = useState<string | null>(() => (typeof pv0?.year === 'string' && /^\d{4}-\d{2}$/.test(pv0.year) && pv0.year >= MIN_MONTH && pv0.year <= MAX_MONTH ? pv0.year : null));
  const [autoPick, setAutoPick] = useState<null | 'month' | 'event'>(initial.date === null ? 'month' : null);
  /** 资料变化后的计算说明。 */
  const jumpWhy = useRef('');
  const [event, setEvent] = useState<EventId | 'all'>(initial.event);
  // 分享来的结论（第三轮 E-01）：打开分享链接先看到分享时的结论，免费、没登录也看得到
  const [snap] = useState(() => {
    const v = hashParam('v');
    const T = ['上吉', '次吉', '平', '凶', '大凶'];
    const v0 = hashParam('v0');
    // 好时辰：十二个时辰都收（第五轮 E-19：分享文字有「卯时」，落地页丢了），按钟点先后（E-35）
    // D-0022 第 33、34 点：s 是服务器的签名（打开时交回核对），h 是分享时的「要留意」一句
    // 第六轮 E-02：等级改成不存在的值（「大吉」）也照样出分享卡，走「分享内容未通过核对」，不整块消失
    // 第六轮 E-05：h 是「要留意」短码（gj.n1…），落地页照码写句子；旧链接的整句照旧显示
    const h = hashParam('h') ?? '';
    // fix16 B2-10（r2·x6）：v= 空值也出分享卡，走「分享内容未通过核对」，不整块消失
    return v !== null && initial.date && initial.event !== 'all' ? { date: initial.date, event: initial.event, tier: T.includes(v) ? v : '', offset: hashParam('off'), fz: hashParam('fz') === '1', base: v0 && T.includes(v0) && v0 !== v ? v0 : '', hs: byClock([...(hashParam('hs') ?? '')].filter((z) => ZHI12.includes(z)).slice(0, 3).map((zhi) => ({ zhi }))).map((h) => h.zhi), heed: /^[\x20-\x7e]*$/.test(h) ? heedFromCodes(h, { bride: initial.bride, groom: initial.groom }, T.includes(v) ? v : '').join('；') : h.slice(0, 80), sig: hashParam('s') ?? '', q: location.hash.split('?')[1] ?? '', j: hashParam('j') ?? '' } : null;
  });
  // 用户点选或链接指定的日期可用来比较不同事项。即使不在候选内，也保留日期和真实等级。
  const explicitDate = useRef(initial.date);
  // 2026-12-14（交互自查）：「手选」只算点过的日子和链接带来的那天；刷新、返回时按这条历史记录上记的，自动选中的不算
  // （原来一律写「已选」，只看周末时说「手选的…不在筛选结果内」）。shortcut: 从今日点进来的地址和别的链接分不出，仍算手选
  const tapped = useRef(snap || !pv0 || pv0.ex === initial.date ? initial.date : null);
  // 第六轮根因①（E-21、E-08）：打开分享链接后，日子、事项、新人没变就不改写地址——刷新、Safari 切回来重载都还看得到分享卡
  const [snapLink] = useState(() => (snap ? location.hash : ''));
  const linkHash = useRef(snapLink);
  // fix14 K12：做七排期带来的这一次叫什么（头七……三周年），只认这一天、祭祀拜神
  const [zqFix0] = useState(() => { const z = hashParam('zq'); return z && ZUOQI_LABELS.includes(z) && initial.date && initial.event === 'jisi' ? { date: initial.date, label: z } : null; });
  // 第九轮 X11（w6-B2）：不是从做七排期点进来的，按排期存下的过世日子认（头七到七七、百日），和排期同一说法
  const zqDeath = useMemo(() => readLocal<string>('huangli.zuoqi'), []);
  // 分享卡收起后留一行，不再找不回（第四轮 E-19）
  const [snapOpen, setSnapOpen] = useState(true);
  const [wantJia, setWantJia] = useState(false);
  // 新人生肖记在本机：刷新、从底栏重进婚嫁都不丢（AI 用户 u3）
  const saved = initial.bride || initial.groom ? null : readLocal<{ bride: string; groom: string; noWengGu?: boolean; noFumu?: boolean }>('huangli.couple');
  const [jia, saveJia] = useJia();
  // 「我家」选了「准备结婚」：婚嫁直接用两人的生肖（第四轮 B-03），不用再点一次
  // D-0021 第 23 点（F-44）：只填了一方生日的也带过去，只按一方算
  const engaged = engagedOf(jia);
  const [bride, setBride] = useState(initial.bride || (initial.groom ? '' : engaged ? engaged.bride : saved?.bride || ''));
  const [groom, setGroom] = useState(initial.groom || (initial.bride ? '' : engaged ? engaged.groom : saved?.groom || ''));
  // 1.23.0（F-06）：没有公婆在、女方没有父母在（勾了不因「妨翁姑」「妨父母」降等）；第四轮 B-29：网址里也带，刷新不丢
  // 第五轮 B-17：「我家」是准备结婚的，长辈已不在跟着「我家」走，两处同步
  const [noWengGu, setNoWengGu] = useState(!!(initial.noWengGu || saved?.noWengGu || (jia.engaged && jia.noWengGu)));
  const [noFumu, setNoFumu] = useState(!!(initial.noFumu || saved?.noFumu || (jia.engaged && jia.noFumu)));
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
    if (jia.engaged) saveJia({ ...jia, [k]: v || undefined });
  };
  // 刚在「我家」存了「准备结婚」、还没选生肖：直接带入
  useEffect(() => {
    if (engaged && !bride && !groom) (setBride(engaged.bride), setGroom(engaged.groom));
  }, [engaged?.bride, engaged?.groom]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => writeLocal('huangli.couple', bride || groom ? { bride, groom, ...(noWengGu ? { noWengGu } : {}), ...(noFumu ? { noFumu } : {}) } : null), [bride, groom, noWengGu, noFumu]);
  // 手机上选定一件事后，选事区收成一行，把屏幕留给日历；点「更换事项」再展开（桌面不受影响，见 almanac.css .alm-pick.is-folded）。
  const [pickerOpen, setPickerOpen] = useState(initial.event === 'all');
  // 2026-12-14：事项列表很长，翻下去后顶上的「收起」看不见；底部另给一颗，收起后翻回「要办的事」那一行（同今日「常看 → 编辑」）
  const pickedRef = useRef<HTMLParagraphElement>(null);
  const closePicker = () => { setPickerOpen(false); backIntoView(pickedRef.current); };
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
  const [placeSel, setPlace] = usePlace(jia, event);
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
  const kids = kidsFor(jia, event, todayStr);
  // 为谁办：网址 w＝孩子的出生年干支，或 self（一个人）／丈夫／妻子（第四轮 E-16、B-15、B-23）；选过的也按套、按事记在本机
  // 链接里的孩子：我家里有同一年生的孩子就选他；没有就按链接里的出生年算
  // 第五轮 E-32：同一年生的第二个孩子在干支后带序号（丙午2），链接分得清是谁
  const tokenIdx = (t: string | null | undefined) => tokenIdxOf(t, jia, kids);
  // 第六轮 E-20（n2）：只带生肖时，序号按同生肖的孩子数（甲午、丙午都属马），不按同一年——不然两个属马的孩子分不清
  const kidTok = (i: number) => { const z = yearGz(kids[i]?.birth)?.[1]; const n = kids.slice(0, i).filter((k) => yearGz(k.birth)?.[1] === z).length; return z && n ? `${z}${n + 1}` : z; };
  const tokenOf = (i: number): string | undefined => (i >= 0 ? kidTok(i) : jia.single ? 'self' : (i === -1) === wifeLead(jia) ? '妻子' : '丈夫');
  const whoKey = `huangli.who:${jia.name ?? ''}:${event}`;
  // 第五轮 B-03：入学、应试、理发、求医记住上次为谁办（这件事没选过，就用上次在别的事里选的）
  const whoAny = `huangli.who:${jia.name ?? ''}:*`;
  const readWho = (ev: EventId | 'all') => readWhoOf(jia, ev);
  const [linkWho] = useState(() => initial.who ?? null);
  const [whoSel, setWhoSel] = useState<number | null>(() => tokenIdx(linkWho) ?? tokenIdx(readWho(initial.event)));
  const setWho = (i: number) => ((linkHash.current = ''), setWhoSel(i), writeLocal(whoKey, tokenOf(i) ?? null), FOR_WHO.has(event) && writeLocal(whoAny, tokenOf(i) ?? null));
  const lastWho = useRef(whoKey);
  useEffect(() => {
    if (lastWho.current === whoKey) return;
    lastWho.current = whoKey;
    setWhoSel(tokenIdx(readWho(event)));
  }, [whoKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const forWho0 = KID_EVENTS.has(event) || FOR_WHO.has(event);
  const linkGz0 = linkWho && /^[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]/.test(linkWho) && tokenIdx(linkWho) === null && whoSel === null && forWho0 ? (ZHI12.includes(linkWho[0]) ? zodiacGz(linkWho[0]) : linkWho.slice(0, 2)) : undefined;
  // 丧葬（第四轮 B-25、B-26）：坟的坐山、过世的人的生日（填了按过世的人看天克地冲，和日课单一样）；只存本机，只发干支与坐山
  const [fen, setFen] = useState(() => readLocal<string>('huangli.fen') ?? '');
  const [wangBirth, setWangBirth] = useState(() => readLocal<string>('huangli.wang') ?? '');
  const [fenOpen] = useState(!!fen || !!wangBirth); // 同 eldersOpen：只在进页时按填没填定开合
  // 第六轮 D-0023 第 1 点：按谁判和今日「常看的几件」共用一份（services/pickArgs.ts；含第六轮 B-05 没选为谁办先给通用结论、B-08 只按去办的那个人）
  const { couple, ownCouple, forWho, linkGz, otherGz, adultNames, whoAsk, unpicked, whoIdx, kid, kidGz, zang, wangEv, wangGz, famZhu, adultZhu, zhu } = pickArgs({ event, jia, today: todayStr, bride, groom, noWengGu, noFumu, fromJia, placeShan, whoSel, linkGz: linkGz0, fen, wangBirth });
  const kidName = kid ? kid.name || '孩子' : linkGz ? `属${animalOf(linkGz[1])}的孩子` : '';
  /** 写进网址、分享链接的「为谁办」。 */
  const whoToken = linkGz ? linkWho! : whoAsk && !unpicked ? tokenOf(whoIdx) : undefined;
  // 1.30.0（D-0026 第 6 条）：做寿材的上马杀日要实际岁数，只在手机上用「我家」存的生日算（选了另一位就按另一位）
  const livingBirth = LIVING_EV.has(event) && !unpicked ? (whoIdx === -2 ? (wifeLead(jia) ? jia.birth : jia.nvBirth) : leadBirth(jia)) : undefined;
  const owners0 = kidGz ? { [kidGz[0]]: kidName, [kidGz[1]]: kidName, 事主: kidName } : xzOwners(zhu, jia.single || whoIdx === -2 || FOR_WHO.has(event) || !!wangGz);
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
  const jiaWord = kidGz ? kidName : wangGz ? '过世的人' : jia.single ? jiaNames(jia)[0] : jia.engaged && ENGAGED_SELF.has(event) /* 第十一轮回归 h1：准备结婚的一对，一个人办的事只按本人算，称呼也按本人（同 pickArgs adultZhu 的 who[0]） */ ? zhuFor(jia)?.who?.[0] ?? jiaNames(jia)[0] : FOR_WHO.has(event) && whoAsk && !unpicked && adultNames.length ? (whoIdx === -2 ? adultNames[1] : adultNames[0]) : zang ? '主祭的人' : famWho(jia);
  // 分享人的口吻（第五轮 E-02、E-03）：「你」「你家」换成「我」「我家」或这一套的名字
  const fam = shareFam(jia);
  // 第二次回归新发现 6：撕页宜栏旁的等级、总评举例、「按我家另算」里的「也合适」，和今日页同一份（common.tsx useYiTier）；正在看的这件事以页面结论为准
  const yiTier = useYiTier(selected, (e, d) => { pick(e); goDate(d); }, event);
  // D-0022 第 32 点：分享里孩子只写「孩子」（带生肖，不带名字）
  // 第六轮 E-10：婚嫁、订婚一律写「新人」（不带「我家」套名、新娘称呼）；考试、理发这类只按一个人算的写那个人（一个人就是「我」），不写「我们俩」
  const coupleEv = COUPLE_EVENTS.has(event);
  const oneWho = FOR_WHO.has(event) && !kidGz ? (jia.single ? fam /* 第二次回归 rH 新 4：一个人填了称呼写称呼，和分享里别处同一个叫法 */ : whoIdx === -2 ? adultNames[1] : adultNames[0]) : '';
  const shareOwners = Object.fromEntries(Object.entries(owners).map(([k, v]) => [k, kidGz ? '孩子' : coupleEv ? '新人' : v === '你' ? '我' : v === '你们俩' ? '我们俩' : v]));
  // 第六轮回归新发现 1、3：丧事的「和谁的配合」是过世的人或主祭的人，不是「我家」
  const shareWord = kidGz ? '孩子' : coupleEv ? '新人' : wangGz ? '过世的人' : zang ? '主祭的人' : jia.single ? fam : oneWho || fam;
  const needCouple = event === 'jiaqu' && !couple;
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
  const marking = event !== 'all' && !needCouple;
  const [y, m] = month.split('-').map(Number);
  const listRef = useRef<HTMLDivElement>(null);
  // 节假日（第三轮 F-05）：数据与农历推算按需加载，不进首屏
  const [holRegion, setHolRegion] = useState<HolidayRegion | ''>(holidayDefault);
  const holMod = useRemote(holRegion ? 'holidays' : null, () => import('../domain/holidays')).data;
  const hol: HolOf = (d) => (holMod && holRegion ? holMod.holidayOf(d, holRegion) : null);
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
  useEffect(() => { if (monthData.dataKey === monthKey || monthData.error) firstViewReady(); }, [monthData.dataKey, monthData.error, monthKey]);
  // 只有填写了生日的做寿材需要按农历虚岁修正。修正模块到齐前不展示未修正的判语或分享。
  const needsAge = event === 'shoumu' && !!livingBirth;
  const ageRules = useRemote(needsAge ? 'shangma' : null, () => import('../domain/shangma'));
  const agePending = needsAge && !ageRules.data;
  const eventKey = marking && member && !agePending ? `${month}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}:${retry}` : null;
  const eventRaw = useRemote<EventAnswer>(eventKey, () => fetchEvent(month, event as EventId, couple, zhu));
  // 第二十轮 H1：做寿材逢上马杀日在这里统一封顶「凶」，下面的等级、排序、本月最好、候选、分享都用这一份
  const shangmaGz = livingBirth ? yearGz(livingBirth) : undefined;
  const smFix = <T extends Judged>(ds: T[]) => (needsAge ? ageRules.data?.shangmaFix(ds, livingBirth, shangmaGz) ?? [] : ds);
  const evFixed = useMemo(() => (eventRaw.data ? { ...eventRaw.data, days: smFix(eventRaw.data.days) } : eventRaw.data), [eventRaw.data, event, livingBirth, shangmaGz, ageRules.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const eventData = { ...eventRaw, data: evFixed };
  // 宝宝的事：从这个孩子的满月日起往后挑（第三轮 B-25：满月之前的日子排成最好；第四轮 F-05：按「为谁办」选的那个孩子，全年列表、最近好日子也一样）
  // 第七轮 R6（m3）：理发剃头为还没满月的孩子办，同剃胎头从满月起排、满月前的日子灰掉（满月第一次剃头引到「剃胎头」）
  const manyueFrom = (event === 'titai' || event === 'manyue' || event === 'titou') && kid && manyueDay(kid.birth) >= todayStr ? manyueDay(kid.birth) : null;
  // 晚上 8 点以后今天不再当候选（第四轮 F-33：22:30 仍推今天）
  // 第五轮 O-05：在海外替国内家人挑，北京那边已经过去（或已过晚上 8 点）的日子也不推荐：两边取晚的
  const bjNow = new Date(Date.now() + (new Date().getTimezoneOffset() + 480) * 60000);
  const bjLate = bjNow.getHours() >= 20 ? shiftDay(ymd(bjNow), 1) : ymd(bjNow);
  const late0 = hourNow >= 20 ? shiftDay(todayStr, 1) : todayStr;
  const late = bjLate > late0 ? bjLate : late0;
  // 1.26.0（D-0022 第 13 点）：剃胎头满月那天逢丁，按《选择》「逢丁日……前后移一日」，前一天也能剃，不灰
  const dingShift = event === 'titai' && manyueFrom && dayGz(manyueFrom)[0] === '丁' ? shiftDay(manyueFrom, -1) : null;
  // 1.28.0（D-0024 第 5 点）：百日宴单独一个入口（判定同满月酒），从出生第 100 天起挑（同日课单 babyDays）
  const bairiFrom = event === 'bairi' && kid && shiftDay(kid.birth, 99) >= todayStr ? shiftDay(kid.birth, 99) : null;
  const kidFrom = dingShift ?? manyueFrom ?? bairiFrom;
  /** 「满月」或「百日」：从哪天起挑的那一天叫什么。 */
  const kidMark = event === 'bairi' ? '百日' : '满月';
  // 第七轮 x19（fix14 K15）：满月酒、百日宴的日历上标出这个孩子的百日（出生第 100 天，同日课单 babyDays）
  const bairi = (event === 'manyue' || event === 'bairi') && kid ? shiftDay(kid.birth, 99) : null;
  const from = kidFrom && kidFrom > late ? kidFrom : late;
  // 还没出生的日子不评等级（第四轮 F-37：出生前标「上吉」）
  const bornOn = KID_EVENTS.has(event) && kid && kid.birth > todayStr ? kid.birth : null;
  const manyueLater0 = (manyueFrom ?? bairiFrom) && (manyueFrom ?? bairiFrom)!.slice(0, 7) > month ? manyueFrom ?? bairiFrom : null;
  // 免费用户：本月有几天、最好那一天的日期与等级（第三轮 D-03），理由与时辰留给会员；按「我家」算，和会员同一套（第三轮 D-01）
  // 第七轮 C12：家有孕妇时安床按胎神排后（和会员最吉同一挑法），并带胎神那一句
  // 第八轮 R4-2：整月都过了预产期的不按孕妇；D-0036 第 7 条：预产期所在那个月按天判（预产期发给服务器，和会员 pregnantOn 一致）
  const preg = expecting(jia, `${month}-01`) && ['anchuang', 'anzao', 'banjia'].includes(event);
  const pDue = preg ? jiaDue(jia) : undefined;
  const teaserKey = marking && entitlement === 'free' && month >= todayStr.slice(0, 7) ? `${month}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}:${from}:${preg ? `p${pDue ?? ''}` : ''}` : null;
  const teaser = useRemote<Teaser>(teaserKey, () => fetchTeaser(month, event, from, couple, zhu, preg, pDue));
  const teaserData = teaser.dataKey === teaserKey ? teaser.data : null;
  // 第六轮 D-0023 第 1 点（H-38、A-04 k22）：免费从今日点进来，这天这件事的等级和今日「常看的」同一个结论（同一接口），免费也看得到等级（理由仍是会员内容）
  // 只给从今日带过来的那一天（其余日子的等级仍是会员内容）
  const fdKey = marking && entitlement === 'free' && selected && selected === initial.date ? `fday:${selected}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const freeDay = useRemote<OftenAnswer>(fdKey, () => fetchOften(selected!, 1, [{ e: event as EventId, couple, zhu }]));
  const freeDayRow = freeDay.dataKey === fdKey ? freeDay.data?.days.find((day) => day.date === selected)?.tiers[0] : undefined;
  const freeDayTier = freeDayRow?.tier;
  const previewTier = teaserData?.best?.date === selected ? teaserData.best.tier : teaserData?.weekend?.date === selected ? teaserData.weekend.tier : teaserData?.day?.date === selected ? teaserData.day.tier : freeDayTier;
  const freeDayWg = freeDayRow?.wg?.split('、');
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
  const useLocal = !fetchedSame && !!(monthData.data || monthData.error || initial.restoreFocus || slowMonth === monthKey);
  // 仅在需要本机补算时读取农历库，加载失败仍可用公历选日、切月和恢复焦点。
  const localCalendar = useRemote(useLocal ? 'offlineMonth' : null, () => import('../domain/offlineMonth')).data;
  const offCells = useMemo(() => useLocal ? localCalendar?.localMonthCells(month) ?? calendarDates(month) : null, [useLocal, localCalendar, month]);
  const cells: Cell[] = ((fetchedSame ? monthData.data : offCells) ?? []).map((c) => {
    const wd = weekday(c.date);
    return { ...c, inMonth: c.date.slice(0, 7) === month, day: Number(c.date.slice(8)), weekend: wd === 0 || wd === 6, judged: marking ? byDate.get(c.date) ?? null : null };
  });
  const sameMonth = fetchedSame || !!offCells;
  const monthFail = !sameMonth && !!monthData.error;
  // 日历格子上方已说「日历（和择日）暂时连不上…重试」：日历说明里不再说第二遍（第五轮 M-05；本机画了农历时 monthFail 是 false，原来两处各一个重试）
  const gridNet = (!sameMonth || !!offCells) && !!monthData.error;
  useLayoutEffect(() => {
    if (!sameMonth || !focusDay.current) return;
    const day = document.querySelector<HTMLButtonElement>(`.alm-cell[data-date="${focusDay.current}"]`);
    if (day) day.focus();
    focusDay.current = '';
  }, [sameMonth, month]);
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
  useLayoutEffect(revealKeyboardDay, [initial, month, selected, sameMonth, fetchedSame, eventReady, teaserData]);
  // 断网时同一页只说一次（第六轮 M-07）：日历 0、择日 1、预告 2
  const calNet = useNetOnce(monthData.error && !fetchedSame ? monthData.error : null, 0);
  const evNet = useNetOnce(eventData.error, 1);
  const teaserNet = useNetOnce(teaser.error, 2);
  // 范围首月从 1901-02-19 才可选。Tab 入口不能落在禁用的一号。
  const tabDate = [selected, todayStr].find((d) => d && d >= MIN_DAY && d <= MAX_DAY && cells.some((c) => c.inMonth && c.date === d))
    ?? cells.find((c) => c.inMonth && c.date >= MIN_DAY && c.date <= MAX_DAY)?.date;
  // 综合评级（1.13.0 起）：上吉、次吉、平为候选，好的在前。已经过去的日子不当候选（AI 用户 n1、n3、n4、n5：12/7 推荐 12/1）。
  const ahead = useMemo(() => (eventReady ? eventData.data!.days.filter((d) => d.date >= from) : []), [eventReady, eventData.data, from]);
  // 1.26.0（D-0022 第 12 点）：丧事不能等，候选按离今天最近排（等级照标）
  // fix16 D-24：不急的（如迁葬、修坟），可点「不急，按最好的排」，候选与最吉卡改按等级排（等级不变）
  const [sangBest, setSangBest] = useState(!!pv0?.sang);
  const urgent = URGENT_SANG.has(event as EventId) && !sangBest;
  // 1.27.0（D-0023 第 15 点）：满月酒、剃胎头从满月起最多看 30 天，好日子按离满月近排（kidOrder）；第 2 点：时段里没有能用时辰的不算好日子
  const kidRank = !!kidFrom && (event === 'titai' || event === 'manyue' || event === 'bairi');
  const needKid = (event === 'titai' || event === 'manyue' || event === 'bairi') && !kidGz;
  const previewClock = !snap && !needKid && teaserData?.best && pickClock(teaserData.best.date);
  const detailClock = selected && event !== 'all' && pickClock(selected);
  // 第六轮 F-76：正月初四到初八落在本月才说「过年开市」（2027 年 1 月还不是正月）
  const kaishi = useRemote(event === 'kaiye' && /-0[123]$/.test(month) ? `kaishi:${month}` : null, () => import('../domain/lunarManyue').then((x) => x.hasKaishi(month))).data === true;
  // 1.27.0（D-0023 第 10 点）：家有孕妇，这个月胎神在床的，安床同一等级里排后、不当最吉
  // 1.28.0（D-0024 第 7、13 点）：日胎神正在床的那天安床同级排后；胎神在灶的月份安灶同安床
  const taiPrefer = (event === 'anchuang' || event === 'anzao') && jia.pregnant ? taishenPrefer(event, jiaDue(jia)) : undefined; // 第八轮 R4-2：过了预产期的日子不按孕妇排
  const partnerOf = (gz: string) => (event === 'kaiye' || (event === 'qiyue' && placeName) ? chongPartners(jia, `?${chongZhi(gz)}`, placeName, gz) : []); // fix16 B1-01：带上日柱，正冲（天克地冲）和结论同一判法
  // D-0035 F10（B）：正冲合伙人的日子同级排后，有别的同级日子时不当本月最好（等级不变）；收尾接线组：用 rank.ts partnerPrefer，排后的理由点名是哪位合伙人
  const ptZheng = [...new Map(ahead.flatMap((d) => partnerOf(d.ganzhi).filter((p) => p.zheng)).map((p) => [`${p.name}${p.gz}`, partnerPrefer(p.name, p.gz)])).values()];
  const ptPrefer = (event === 'kaiye' || event === 'qiyue') && !taiPrefer && ptZheng.length ? (ptZheng.length === 1 ? ptZheng[0] : { of: (d: Judged) => Math.min(...ptZheng.map((p) => p.of(d))), loss: (d: Judged) => (ptZheng.find((p) => !p.of(d)) ?? ptZheng[0]).loss as string }) : undefined;
  // 第六轮 A-33（D-0023 第 2 点）：这件事的时段里没有能用的时辰的，不算「可以考虑」
  const allGood = kidRank ? kidOrder(ahead, kidFrom!) : ahead.filter((d) => isGood(d) && !noHourDay(d)).sort(urgent ? (a, b) => (a.date < b.date ? -1 : 1) : compareWith(ptPrefer ?? taiPrefer));
  // 只看周末（第四轮 F-31：本月列表也能筛，与全年列表同一个开关）
  const [wkOnly, setWkOnly] = useState(!!initial.weekend);
  const isFreeDay = (d: string) => { const h = hol(d); return h ? !h.work : weekday(d) === 0 || weekday(d) === 6; };
  // fix16 D-21c（x14）：合伙人也要一起出面的，可以只看不冲合伙人的日子（等级不变，只是筛）
  const [ptAvoid, setPtAvoid] = useState(!!pv0?.pt);
  const ptAsk = (event === 'kaiye' || event === 'qiyue') && allGood.some((d) => partnerOf(d.ganzhi).length > 0);
  const wkWord = holRegion && holMod ? '周末和假日' : '周末';
  // D-0035 F48（A）：排班、轮休的人自己点选能办的日子（休息的那几天），可以只看这些天；只存在这台设备上
  const [restDays, setRestDays] = useState<string[]>(() => readLocal<string[]>('huangli.restDays') ?? []);
  // 第九轮 X11（v3-B3）：「只看我点选的日子」只管当前这件事（原来存成全局，换到理发整页空）
  const restKey = `huangli.restOnly.${event}`;
  const [restOnly, setRestOnly0] = useState(() => readLocal<boolean>(restKey) === true);
  useEffect(() => setRestOnly0(readLocal<boolean>(restKey) === true), [restKey]);
  const setRestOnly = (v: boolean) => { setRestOnly0(v); writeLocal(restKey, v || null); };
  const toggleRest = (d: string) => setRestDays((xs) => { const n = xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d].sort(); writeLocal('huangli.restDays', n.length ? n : null); return n; });
  const restIn = restDays.filter((d) => d.startsWith(month)).length;
  const filtering = eventReady && (wkOnly || restOnly || (ptAsk && ptAvoid));
  const matches = (d: Judged) => (!wkOnly || isFreeDay(d.date)) && (!restOnly || restDays.includes(d.date)) && !(ptAsk && ptAvoid && partnerOf(d.ganzhi).length);
  // 第九轮 X9（z13-A8）：本月已有上吉、次吉的，不在页顶挂「某天白天没有能用的时辰，不列」（点那天详情里有说）
  const noHours = ahead.filter(d => noHourDay(d) && isGood(d) && matches(d)).filter(() => !ahead.some((x) => isGood(x) && !noHourDay(x) && tierOf(x) !== '平' && matches(x)));
  const good = filtering ? allGood.filter(matches) : allGood;
  const filteredEmpty = filtering && !good.length;
  const outside = filtering && selected && selected === tapped.current && !good.some(d => d.date === selected);
  const wkNote = restOnly && !good.length ? (restIn ? '这个月点选的日子里没有候选，取消可看全部' : '这个月还没有点选日子：点日历上的一天，再点「点选这天」') : ptAsk && ptAvoid && !good.length ? '没有同时符合两项筛选的日子' : good.length ? `已隐去 ${allGood.filter((d) => !isFreeDay(d.date)).length} 个工作日` : `这个月没有落在${wkWord}的，取消可看全部`;
  // 本月的好日子都已过去：服务器不给「最近」（它只在整月没有好日子时才往后找），请人看下个月
  const goodPast = eventReady && !good.length && eventData.data!.days.some(isGood);
  // 宝宝的事：这个月整个在满月后 30 天以外（回归 F-98）
  const kidPast = kidRank && eventReady && !good.length && !manyueLater0 && month > shiftDay(kidFrom!, KID_SPAN).slice(0, 7);
  const ng0 = eventReady && !filtering && !good.length ? eventData.data!.nextGood : null;
  // 第二十轮 H1：服务器给的「最近」碰上上马杀日（它不知道岁数），改从全年里找
  const nextGood0 = ng0 && !(event === 'shoumu' && livingBirth && ageRules.data?.shangmaAge(livingBirth, ng0)) ? ng0 : null;
  // 第六轮 F-38（第五轮 F-84 写已修没修）：本月好日子都过去了（或服务器没给最近的），会员也从全年里找最近的好日子，和免费版一样说出来
  // 第六轮 F-77：本月能办的都碰上俗忌（春节当天等），也直接给往后最近的好日子
  const allSuji = eventReady && good.length > 0 && good.every((d) => sujiDay(d.cautions));
  // 第二十轮 H1：服务器给的最近那天逢上马杀日，就从那个月起往后找 12 个月；L2：那天逢俗忌（鬼月等）时也从那个月起找有没有别的
  const smDrop = !!ng0 && !nextGood0;
  // D-0035 F50（A，第八轮第二轮 pick#12）：丧事「最近」每页同一算法——从这页往后 12 个月里算到「平」、俗忌和冲过世的人的排后，不用服务器只算吉日的那一天
  const nearFrom = ng0 && !zang ? ng0.slice(0, 7) : month;
  // 第二十轮 M3：做寿材、修生基整年不宜的年份，列表顶直接说（年份从立春算起；1、2 月还可能在上一年里）
  const livingWhy = ((ys) => (ys.length ? `按${jiaWord}的生年，${ys.join('；')}，《剋择讲义》说这样的年份整年不宜${doLabel(event)}（年份从立春算起）。` : ''))(
    shangmaGz ? livingYears(event, shangmaGz, [y - 1, y, y + 1, y + 2].filter((n) => n >= y || month <= `${y}-02`)) : []);
  const yearNearKey = eventReady && !filtering && ((!good.length && !manyueLater0) || allSuji) ? `near:${nearFrom}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const yearNear = useRemote<YearAnswer>(yearNearKey, () => fetchYear(nearFrom, event as EventId, couple, zhu));
  const nearDays = yearNear.dataKey === yearNearKey && yearNear.data ? smFix(yearNear.data.days).filter((d) => d.date >= from && isGood(d) && !noHourDay(d)) : [];
  const ngRec = nextGood0 ? nearDays.find((d) => d.date === nextGood0) : undefined;
  // D-0037 Q1 B：喜事逢初一、赤狗、元宵、除夕的（zonghe.jump），往后不逢俗忌的「平」也可以顶上
  const ngAlt = ngRec && sujiDay(ngRec.cautions) ? nearDays.find((d) => !sujiDay(d.cautions) && !chongWang(d) && (tierOf(d) !== '平' || tierOf(ngRec) === '平' || (jumpDay(ngRec) > 0 && tierOf(ngRec) === '次吉'))) : undefined;
  const zangNear = zang && !good.length && yearNear.dataKey === yearNearKey && yearNear.data ? nearDays.find((d) => !sujiDay(d.cautions) && !chongWang(d)) ?? nearDays[0] ?? null : undefined;
  const nextGood = kidPast ? null : zangNear !== undefined ? zangNear?.date ?? null : good.length ? nextGood0 : (ngAlt?.date ?? nextGood0) ?? (nearDays.find((d) => tierOf(d) !== '平') ?? nearDays[0])?.date ?? null;
  // 第三次回归 t2 新发现 4：最近那天只是「平」的不叫「好日子」
  // fix16 B1-16（k4）：最近那天不在今年（或不在看的这一年）就写年份
  // 第八轮 X3-1（k12）：今天是好日子、只因过了晚上 8 点（或北京那边过了）才不算的，说出来
  const todayLate = from > todayStr && !!byDate.get(todayStr) && isGood(byDate.get(todayStr)!) && !noHourDay(byDate.get(todayStr)!) && month === todayStr.slice(0, 7);
  const nextYr = (d: string) => (Number(d.slice(0, 4)) !== y || d.slice(0, 4) !== todayStr.slice(0, 4) ? `${d.slice(0, 4)}年` : '');
  const nextWord = (zangNear ? tierOf(zangNear) === '平' : ngAlt ? tierOf(ngAlt) === '平' : nextGood0 ? eventData.data!.nextFlat : !nearDays.some((d) => tierOf(d) !== '平')) ? '最近能办的一天是' : '最近的好日子是';
  // fix14 K2（x9）：往后找的那天和「最近能用」同一个认法，冲过世的人的也跳过
  // 第九轮 X9（k1-B1、v3-T1）：「最近的好日子」逢鬼月、除夕这类俗忌的，按钮上注明（详情里才说读者看不到）
  const ngTag = (d: string) => ((n) => (n ? `，${n.includes('鬼月') ? '农历七月鬼月' : n.replace(/（.*?）/g, '')}` : ''))(sujiNames((nearDays.find((x) => x.date === d) ?? byDate.get(d))?.cautions)[0]);
  const ngMd = (d: string) => md(d).replace(/）$/, `${ngTag(d)}）`);
  // 补做2（v3-T1）：最近的好日子在一个月以后、中间有能办的「平」的，也给出来（等级不变）
  const flatAlso = nextGood && !zang && nextWord === '最近的好日子是' && nextGood > shiftDay(from, 30) ? nearDays.find((d) => d.date < nextGood && tierOf(d) === '平' && !sujiDay(d.cautions) && !chongWang(d))?.date : undefined;
  // 补做2（v4-T2、v11-T3）：最近那天隔了整月以上，说清中间几个月都没有，不让人逐月点
  const gapTo = nextGood && !zang && nextGood.slice(0, 7) > shiftMonth(month, 1) ? shiftMonth(nextGood.slice(0, 7), -1) : '';
  const gapSay = gapTo ? `，到${ym(gapTo)}都没有好日子${event === 'jiaqu' ? '（婚嫁还要看新娘的行嫁月表，不利的月份降等，合适的日子少）' : ''}` : '';
  const flatBtn = flatAlso ? <>；<span className="alm-nw">可考虑的最近一天是</span><button type="button" onClick={() => goDate(flatAlso)}>{nextYr(flatAlso)}{ngMd(flatAlso)}（平） ›</button></> : null;
  const sujiAlt = allSuji ? nearDays.find((d) => d.date.slice(0, 7) > month && !sujiDay(d.cautions) && !chongWang(d) && tierOf(d) !== '平')?.date : undefined;
  const sujiMid = sujiAlt ? nearDays.filter((d) => d.date.slice(0, 7) > month && d.date < sujiAlt && tierOf(d) !== '平' && !chongWang(d)).slice(0, 3) : [];
  // fix14 K2：写出这个月能办的几天各碰上哪一条俗忌（不再一律说「如春节、鬼月」）
  const sujiSay = allSuji ? [...good.reduce((m, d) => (sujiNames(d.cautions).forEach((n) => m.set(n, [...(m.get(n) ?? []), d.date])), m), new Map<string, string[]>())].sort((a, b) => ([...a[1]].sort()[0] < [...b[1]].sort()[0] ? -1 : 1)).map(([n, ds]) => `${[...ds].sort().map((x) => `${Number(x.slice(5, 7))}月${Number(x.slice(8))}日`).join('、')}${/逢|^按/.test(n) ? '：' : '逢'}${n}`).join('；') : ''; /* 第八轮第二轮 share#7（T6.3）：「按闽台通书……」前不加「逢」 */ // fix16 B1-11：日子按先后；名目里已有「逢」的不再「逢…逢」
  // 「平」是诸书有分歧的日子，不算进好日子的天数，另说「可考虑」（AI 用户 u1：宜 3 天里有 1 天是平）
  const flat = good.filter((d) => tierOf(d) === '平').length;
  const top = good.length - flat;
  const rankShan = eventReady && !!eventData.data!.usesShan;
  // 第五轮 F-28：「另外几天为什么差一点」里的「和你家很合」写明是谁
  const rank = useMemo(() => rankMonth(filtering ? ahead.filter(matches) : ahead, rankShan, ptPrefer ?? taiPrefer, { owners, single: jia.single, jiaWord, byDate: urgent, today: todayStr, ...(kidRank ? { kidFrom: kidFrom! } : {}) }), [ahead, wkOnly, restOnly, restDays, holRegion, holMod, ptAsk, ptAvoid, jia, placeName, rankShan, zhuKey(zhu), jiaWord, urgent, kidRank, kidFrom, !!taiPrefer]); // eslint-disable-line react-hooks/exhaustive-deps
  const bestDates = new Set(rank.best.map((d) => d.date));
  // fix14 K20（k12）：按远近排的（宝宝的事、丧事）第一天只叫「最近能用」；「最吉／本月最好」只给这一段里等级排第一的那天
  const tierBest = rank.byDate ? new Set(rankMonth(good, rankShan, ptPrefer ?? taiPrefer, { owners, single: jia.single, jiaWord }).best.map((d) => d.date)) : bestDates;
  const selEarly = !!kidFrom && !!selected && selected >= todayStr && selected < kidFrom; // 第七轮 R5：同日历格子的 early
  const selJudged0 = selected && marking ? byDate.get(selected) ?? null : null;
  // fix14 K12（x9）：从做七排期点进来的头七……三周年，日子是定的：加一句「照常办」，和节令同一说法（等级照存）
  const zqDay = (d: string) => { if (!zqDeath || d < zqDeath) return null; const n = Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${zqDeath}T00:00:00Z`)) / 86400000) + 1; const label = n === 100 ? '百日' : n % 7 === 0 && n <= 49 ? ZUOQI_LABELS[n / 7 - 1] : ''; return label ? { date: d, label } : null; };
  const zqFix = zqFix0 ?? (event === 'jisi' && selJudged0 ? zqDay(selJudged0.date) : null);
  const selJudged = selJudged0 && zqFix && zqFix.date === selJudged0.date && event === 'jisi' ? { ...selJudged0, cautions: [zuoqiCaution(zqFix.label), ...selJudged0.cautions] } : selJudged0; // 第八轮 R11-5（z9）：碰上冬至这类节令的，头七那句也说
  // 分享来的结论打开时核对（第四轮 E-01、E-13）：会员按自己这里重算比一比；免费看这天黄历是不是破日、诸事不宜
  // 第七轮 J14：夫妻家没选「为谁办」时这天冲到夫妻一位，结论旁说一句
  const selLeaf = useRemote<{ date: string; chong: string; chongGanzhi: string; ganzhi: string }>(unpicked && selected ? `day:${selected}` : null, () => fetchLeaf(selected!)).data;
  const whoSc = unpicked && selLeaf?.date === selected ? spouseChong(jia, selLeaf, todayStr) : '';
  const whoNote = whoSc ? `这天${whoSc}点上面选人；下面是通用结论。` : '';
  // 第八轮第二轮 pick#19（X6-6、y4-B1）：套里的孩子还没出生（只填了预产期），能为孩子办的事（穿耳洞、理发等）页顶说一声
  // 第九轮 X8（x2-B4、x5-B4）：上任入职、看病、考试这类和刚出生的孩子无关的事不说
  const unbornSay = ((ks) => (['titou', 'chuaner'].includes(event) && ks.length ? `（${ks.map((k) => `${k.name || '宝宝'}预计${Number(k.birth.slice(5, 7))}月${Number(k.birth.slice(8))}日出生，还没出生`).join('；')}）` : ''))((jia.kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth > todayStr));
  /** 日历上面那句写出「本月首选」时（按远近排、只有平、看分享时不写）。 */
  const calBest = !snap && !rank.byDate && !!rank.best[0] && tierOf(rank.best[0]) !== '平';
  const snapLeaf = useRemote<{ date: string; ji: string[]; jianchu: string; chong: string; chongGanzhi?: string; ganzhi?: string }>(snap ? `day:${snap.date}` : null, () => fetchLeaf(snap!.date)).data;
  const snapMine = snap && member && event === snap.event && eventReady ? byDate.get(snap.date) : undefined;
  // 第五轮 E-11：会员也先看破日、诸事不宜（谁家都不会是好日子），不说「以分享人为准」
  const snapBad = snap && snapLeaf?.date === snap.date && ['上吉', '次吉'].includes(snap.tier) ? [snapLeaf.jianchu === '破' && '破日', snapLeaf.ji.includes('诸事不宜') && '诸事不宜'].filter(Boolean).join('、') : '';
  // D-0022 第 33 点（E-11）：链接交服务器核对签名。改过的不显示结论，说「分享内容未通过核对」；旧的不带签名的照常打开，但不显示等级，只引导自己查
  const snapVerify = useRemote<Awaited<ReturnType<typeof verifyLink>>>(snap?.sig && snap.tier ? `verify:${snap.q}` : null, () => verifyLink(snap!.q));
  const snapState: 'old' | 'checking' | 'ok' | 'bad' | 'error' = snap && !snap.tier ? 'bad' : !snap?.sig ? 'old' : snapVerify.data?.ok === true ? 'ok' : snapVerify.data?.ok === false ? 'bad' : snapVerify.error ? 'error' : 'checking';
  const snapOk = snapState === 'ok';
  // fix16 B2-05b、e、f：「为什么（按你这里算）」一行已写出你这里的等级、同不同，下面不再各说一遍
  const mineShown = !!(snapMine && isGood(snapMine));
  // D-0035 F04 D：链接签进的规则集版本 r 和现在的不一样（/verify 回 ruleChanged），结论对不上时如实说规则更新过；不显示版本号
  const ruleMoved = !!snapVerify.data?.ruleChanged;
  // 这天怎么变的（change.say）下面详情结论旁已说一次，这里不再说第二遍
  const RULE_MOVED = `这条链接是规则更新之前分享的，之后择日的说法改过，所以和分享时不一样${snapVerify.data?.change?.say ? '（这天怎么变的，下面「这天和以前不一样？」里写着）' : ''}；以现在的说法为准，有疑问可以问分享的人。`;
  const snapCheck = !snap
    ? null
    : snapMine
      ? tierOf(snapMine) === snap.tier
        ? mineShown ? null : { warn: false, text: `按你这里算也是「${snap.tier}」。` }
        : snapBad
          ? { warn: true, text: `这天黄历上是「${snapBad}」，按你这里算是「${tierOf(snapMine)}」，不论谁家一般都不会是「${snap.tier}」，请向分享人核对一下。` }
          : mineShown
            // 没填我家、你这里的等级正是分享人「不看家里情况」的那一等：下面一句已说清是分享人家里的情况升降的
            ? !zhu && snap.base === tierOf(snapMine) ? null : { warn: true, text: ruleMoved ? RULE_MOVED : `两边的办事地或家庭设置不同，结论就可能不同；替分享人家里办，以分享人那边为准。` }
            : { warn: true, text: `${zhu ? '按你家的情况' : '按通用结论（不看谁家的情况）'}算，这天是「${tierOf(snapMine)}」，和分享时的「${snap.tier}」不同：${ruleMoved ? RULE_MOVED : '两边的办事地或家庭设置不同，结论就可能不同；替分享人家里办，以分享人那边为准。'}` }
      : member
        ? null
        // 第八轮第二轮 share#2（F04）：免费收件人看不到下面的详情，旧链接这天的等级改过的，这里把怎么变的说出来
        : ruleMoved && snapVerify.data?.change?.say
          ? { warn: true, text: `这条链接是规则更新之前分享的：${snapVerify.data.change.say}。以现在的说法为准，有疑问可以问分享的人。` }
        : snapBad
          ? { warn: true, text: `这天黄历上是「${snapBad}」，一般不会是「${snap.tier}」，请向分享人核对一下。` }
          // 第六轮 E-07：「分享人那边算好的」已在上面一句说过，这里只说想按自己家看怎么办；丧事不在这里推会员（E-35）
          : SANG.has(snap.event) ? null : { warn: false, text: '想按你自己家再看一遍，要开通会员。' };
  // 分享的人按什么算的（第六轮 E-13：婚嫁按双方生肖、丧事按过世的人和坟的坐山、孩子按孩子的生肖，不一律说「家里人的出生年、房子朝向」）
  const snapKid = !!linkWho && ZHI12.includes(linkWho[0]);
  const snapBasis = !snap ? '' : COUPLE_EVENTS.has(snap.event) && (initial.bride || initial.groom) ? `这是分享的人按${[initial.groom && `男方属${animalOf(initial.groom)}`, initial.bride && `女方属${animalOf(initial.bride)}`].filter(Boolean).join('、')}算的（不看房子朝向）`
    // fix16 B2-06c（r6·w6）：分享人没选坟的坐山时不说按坐山算（链接带 fz=1 才说）
    : SANG.has(snap.event) ? `这是分享的人按过世的人（或主祭的人）的出生年${snap.fz ? `和${FEN_ZUO}` : ''}算的`
    : snapKid ? `这是分享的人按孩子（属${animalOf(linkWho![0])}）的生肖算的`
    // 第八轮 S1：链接带 j（分享人按「我家」算了）就照说；不带的（旧链接、没填我家）不由等级倒推对方填了什么，也不说「链接没有注明……」这种技术话
    : snap.base || snap.j ? `这是分享的人按自己家里的情况（家里人的出生年${(snap.j ? snap.j === '2' : needsHouse(snap.event)) ? '、房子朝向' : ''}）算的`
    : '这是分享的人那边算好的结论';
  // fix16 B2-05c（r2·x8）：分享文字写了「午时和新娘相破，只作提醒」，落地页按链接里的新人生肖照写（和服务器时辰「刑破害注意」同一认法：婚嫁的相害另算降等，不在这里）
  const snapHsHeed = snap && COUPLE_EVENTS.has(snap.event) ? snap.hs.flatMap((z) => { const r = xingPoHai(z, ([['新娘', initial.bride], ['新郎', initial.groom]] as [string, string][]).filter(([, x]) => x && ZHI12.includes(x)), snap.event === 'jiaqu' ? ['害'] : []).map((x) => x.replace(/既六合又(相.)，.*$/, '$1')); return r.length ? [`${z}时${r.join('、')}`] : []; }).join('；') : '';
  const snapSteps = snap?.base ? TIERS5.indexOf(snap.base) - TIERS5.indexOf(snap.tier) : 0;
  // 上一句已说按什么算的，这里只说升降了几等、不看那一条时是哪一等；婚嫁说的是新人生肖，升降来自家里的另说一句
  const snapMove = !snap || !snapSteps ? ''
    : `${COUPLE_EVENTS.has(snap.event) ? '，按分享人家里的情况' : '，'}${snapSteps > 0 ? '好' : '差'}了一些：不看${snapKid ? '孩子的生肖' : SANG.has(snap.event) ? (snap.fz ? '过世的人和坟背靠的方向' : '过世的人的出生年') : '家里的情况'}时是「${snap.base}」`;
  const yearWarn = eventReady ? eventData.data!.yearWarn : [];
  const hunNote = eventReady ? eventData.data!.hunNote : undefined;
  // D-0029 第 2 点：「送亲的人避属…」整年一样，婚嫁页顶上说一次（详情里不逐日列）
  const songqin = eventReady && event === 'jiaqu' ? [...new Set(eventData.data!.days.flatMap((d) => d.cautions.filter(yearWide)))] : [];
  // 1.34.0（D-0031）：纯说明（排法两说、只作资料）和本月每天都一样的话，页顶说一次，不逐日重复
  const shuoTop = eventReady ? (() => {
    const ds = eventData.data!.days;
    const every = ds.length > 1 ? ds[0].cautions.filter((c) => !yearWide(c) && !LATE_RE.test(c) && ds.every((d) => d.cautions.includes(c))) : [];
    const s = ds.flatMap((d) => d.cautions.filter((c) => tipKind(c) === 'S'));
    // 第八轮 R11-4（z9）：同一个名目（「大殓吉时」）每天说法不同的，页顶会堆成二十几行；这类留给选中那天的详情说
    const head = (c: string) => c.split(/[：（]/)[0];
    const kinds = s.reduce((m, c) => m.set(head(c), (m.get(head(c)) ?? new Set<string>()).add(c)), new Map<string, Set<string>>());
    // 只填一方的提醒跟着当日结论展示，不再由整月相同说明复制到页顶。
    return [...new Set([...every, ...s.filter((c) => (kinds.get(head(c))?.size ?? 0) <= 3)])]
      .filter((c) => !/^只按新[郎娘].*一方算/.test(c));
  })() : [];
  const topSet = new Set(shuoTop);
  // 第八轮第二轮 pick#25②：婚凶年化解那句各天只差「值天德／月德」，页顶说一次（各天详情里照写这天值哪个）
  const shuoShow = [...new Set(shuoTop.map((c) => c.replace(/，这天值(?:天德|月德)(?:、(?:天德|月德))?（只说明）$/, '，本月值天德、月德的日子就算（只说明）')))];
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
    // 第四轮 E-09：新人生肖只跟婚嫁走，店铺只跟看房子朝向的事走（B-06：开业、签约的时辰也按朝向排）；E-16、B-15：为谁办跟着走；B-29：长辈已不在
    const r: PickRoute = { event, month, date: selected, ...(wkOnly && event !== 'all' ? { weekend: true } : {}), bride: COUPLE_EVENTS.has(event) ? bride : '', groom: COUPLE_EVENTS.has(event) ? groom : '', ...(placeName && event !== 'all' && (house || usesShan || placeAsks(jia, event)) ? { place: placeName } : {}), ...(whoToken && forWho ? { who: whoToken } : {}), ...(event === 'jiaqu' && noWengGu ? { noWengGu } : {}), ...(event === 'jiaqu' && noFumu ? { noFumu } : {}) };
    // 第六轮根因①：还停在分享的那一天（事项、新人、长辈都没改）就保留原链接（v、s、h、b、g 都在），不改写
    const keep = !!linkHash.current && snap && event === snap.event && selected === snap.date && r.bride === initial.bride && r.groom === initial.groom && !!r.noWengGu === !!initial.noWengGu && !!r.noFumu === !!initial.noFumu;
    const shared = keep ? linkHash.current : '';
    if (!keep) linkHash.current = '';
    return syncPickHistory(push, () => {
      if (routeOf(location.hash) !== ownHash.current) return;
      if (shared) history.replaceState(null, '', shared);
      else onRoute(r);
      ownHash.current = routeOf(location.hash);
      keepView(); // 新压的一条记录也带上看法
    }, setLinkPending);
  }, [event, month, selected, bride, groom, placeName, usesShan, whoToken, noWengGu, noFumu, wkOnly]); // eslint-disable-line react-hooks/exhaustive-deps
  const keepView = () => {
    const pv: PickViewState = { e: event, d: selected, ...(listView ? { list: true } : {}), ...(yearFrom ? { year: yearFrom } : {}), ...(ptAvoid ? { pt: true } : {}), ...(sangBest ? { sang: true } : {}), ...(tapped.current ? { ex: tapped.current } : {}) };
    try { history.replaceState({ ...(history.state ?? {}), pv }, ''); } catch { /* Safari 限制写历史的频率：这次不记 */ }
  };
  useEffect(keepView, [listView, yearFrom, ptAvoid, sangBest, selected, event]); // eslint-disable-line react-hooks/exhaustive-deps
  const shanBlock = eventReady && zhu?.shan ? eventData.data!.shanBlock : undefined;
  // 整年降级（第三轮 F-10）：这个月的日子都带的那一条（年运克、太岁冲新人、婚凶年）在首屏讲清影响
  const yearDown = eventReady ? [...new Set(eventData.data!.days.flatMap((d) => [...(d.zonghe?.why ?? []), ...(d.zonghe?.xz?.minor ?? [])].filter(YEAR_DOWN)))] : [];
  // 2026-12-17：页顶已说「这一年整体降一等」的，卡片、列表里只用短称呼，不再整段重说「年克山家……这一条整年都在……」
  const yearCut = (t: string) => (yearDown.length ? t.replace(/房子坐的那一方（大门背后）今年被这一年的年份五行所克（老书叫「年克山家」）|房子坐的那一方今年被这一年的年份五行所克/g, '今年逢「年克山家」').replace(/：这一条整年都在，[^；。]*?都降一等(?:（[^）]*）)?/g, '（整年降一等，见上）') : t);
  // 第九轮 K1：同一页两位只用一种叫法（原来婚嫁页名字、新娘、女方三种混着）——婚嫁、订婚见 coupleWho；
  // 别的事（安床等）按「我家」称呼叫，不叫新娘、新郎、事主、女主人（v5、v7）。服务器、判定认的原句不动，只在显示时换（tidy 的 pageWho、分享的 who）
  // 第九轮 X10（m3-B5、x13-R4）：宝宝的事整页叫孩子爸爸、孩子妈妈（和分享 kidRole、日课单 BABY_KIN 同一说法）
  const kidPa = KID_EVENTS.has(event) && !jia.single ? jiaNames(jia).map((n, i) => [n, i ? '孩子妈妈' : '孩子爸爸'] as const).filter(([n]) => n.length >= 2 && n !== kidName && !n.startsWith('孩子')) : [];
  const kidCut = (t: string) => kidPa.reduce((x, [n, r]) => x.split(n).join(r), t);
  const pageWho: WhoWords | undefined = COUPLE_EVENTS.has(event) ? coupleWho : event === 'all' ? undefined : kidPa.length ? { 男: '孩子爸爸', 女: '孩子妈妈' } : (([a, b]) => ({ 男: a, 女: b }))(jiaNames(jia));
  setPageCut(yearDown.length || kidPa.length ? (t) => kidCut(yearDown.length ? yearCut(t) : t) : null); // 当天详情、最吉卡、时辰里也只说短称呼（页顶横幅讲一次）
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
  const zangYearWhy = zangThis.length ? `${fenZuo(fen)}${zangRunsSay(zangRuns)}${zangNext?.names.length ? `，${zangNext.year} 年（立春起）又犯${zangNext.names.join('、')}` : ''}` : '';
  // 整月没有可办的日子（连「平」都没有）：给相对最不坏的一天（D-0019 第 10 条；等级不变）。婚礼不会三周内办，婚嫁不给（第三轮 F-12）
  // 第四轮 F-63、F-66：整年的忌只写名目（岁破、三煞、阴府太岁、年运克），不和当天犯的重复
  // 1.25.0（D-0021 第 5 点）、D-0022 第 12 点：葬事这个月一天都没有时，退一步按离今天最近排（下面「丧事不能等」）
  const tuiZang = eventReady && !filtering && zang && good.length === 0 ? tuiYiBu(ahead, true) : [];
  // fix16 D-23：「一定要这个月」和下面「丧事不能等」同一挑法——丧事按离今天最近、退一步可用的第一天，不另挑一天「最不坏」的
  const least = eventReady && !filtering && !good.length && (!goodPast || URGENT_SANG.has(event as EventId) /* D-0035 F17：成服这类丧事，好日子都过去了也给退一步 */ || zang /* 第八轮第二轮 pick#12（x20-B2）：安葬也给 */) && !manyueLater0 && event !== 'jiaqu' ? leastBad(tuiZang.length ? [tuiZang[0]] : ahead, { owners, single: jia.single, grave: zang, year: [...(shanBlock ?? []), ...(zang ? zangThis : []), ...yearDown.map((w) => /年克|阴府太岁/.exec(w)?.[0] ?? '')].map((x) => (x.startsWith('年克') ? '年克山家' : x)).filter(Boolean) }) : null;
  const leastKey = least && member ? `${least.d.date}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const leastBasis = useRemote<AlmanacBasisAnswer>(leastKey, () => fetchBasis(least!.d.date, event as EventId, couple, zhu));
  const leastHour = leastKey && leastBasis.dataKey === leastKey && leastBasis.data?.hours ? dayHour(leastBasis.data.hours) : undefined;
  const waitingMember = marking && entitlement === 'checking';
  // 有孩子满月在后面的月份，进来就翻到满月那个月（第四轮 F-37）；网址里指定了月份的不翻
  const jumped = useRef(!!hashParam('m'));
  useEffect(() => {
    if (jumped.current || explicitDate.current || !manyueLater0) return;
    jumped.current = true;
    setMonth(manyueLater0.slice(0, 7));
    setSelected(null);
    setAutoPick('month');
  }, [manyueLater0]); // eslint-disable-line react-hooks/exhaustive-deps

  // 切月（或换事项）后：等这个月的结果到了再选日，保证月历、列表、详情、分享指向同一天。
  useEffect(() => {
    if (!autoPick) return;
    if (marking && member && !eventReady) return; // 候选未到
    if (marking && !member && entitlement === 'checking') return;
    // 只在没有指定日期、预告可以公开具体日期时跟随本月预告。
    // 手点日期会取消 autoPick，较晚返回的预告不能覆盖用户选择。
    const followPreview = autoPick === 'month' && teaserKey && !snap && !needKid && !explicitDate.current;
    if (followPreview && teaser.loading) return;
    const previewDate = followPreview ? teaserData?.best?.date : null;
    const candidates = [...rank.best, ...good].map((d) => d.date);
    const why = jumpWhy.current;
    jumpWhy.current = '';
    const keep = selected && keepsSelection(selected, month) && (
      explicitDate.current === selected ||
      (autoPick === 'event' && (!marking || !member || candidates.includes(selected) || (!filtering && !candidates.length)))
    );
    const next = keep ? selected : previewDate?.startsWith(month) ? previewDate
      : selectionForMonth(month, { marking: marking && member, candidates, today: todayStr });
    if (why) {
      const was = selected && byDate.get(selected);
      const caution = was && !isGood(was) ? (tuiZang.some((d) => d.date === was.date) ? '，只能算退一步的选择' : '，请避开') : '';
      const nearest = urgent && rank.best[0] && rank.best[0].date !== selected ? `；可优先考虑${md(rank.best[0].date)}，见下面` : '';
      notify(was ? `${why}，${md(was.date)}是「${tierOf(was)}」${caution}${nearest}` : why);
    }
    setSelected(next);
    setAutoPick(null);
  }, [autoPick, marking, member, eventReady, month, entitlement, teaserKey, teaser.loading, teaserData, needKid, snap]); // eslint-disable-line react-hooks/exhaustive-deps

  // 开启筛选或更改假日地区后，选中、详情、分享始终对应可见结果。空列表不留下可分享的工作日。
  useEffect(() => {
    if (!eventReady || autoPick || !filtering) return;
    if (selected && good.some((d) => d.date === selected)) return;
    if (outside) return;
    const next = rank.best[0]?.date ?? good[0]?.date ?? null;
    if (next !== selected) {
      explicitDate.current = tapped.current = null;
      setSelected(next);
    }
  }, [eventReady, autoPick, filtering, wkOnly, restOnly, restDays, holRegion, holMod, ptAvoid, eventKey, selected, rank]);

  // 2026-12-14（交互自查）：点「只看周末」这类筛选，上面的列表跟着变长变短，按钮会跳出手指下面；点完把按钮留在屏幕上原来的位置
  const anchor = useRef<{ el: Element; top: number } | null>(null);
  const hold = (el?: Element) => { if (el) anchor.current = { el, top: el.getBoundingClientRect().top }; };
  useLayoutEffect(() => {
    const a = anchor.current;
    if (!a) return;
    const fix = () => { const d = a.el.isConnected ? a.el.getBoundingClientRect().top - a.top : 0; if (Math.abs(d) > 1) window.scrollBy({ top: d, behavior: 'instant' }); };
    fix();
    // 筛选后选中日可能在下一轮渲染里改：再对一次
    const r = requestAnimationFrame(() => { fix(); anchor.current = null; });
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
  const goMonth = (want: string) => {
    // 年、月下拉可以拼出查不到的月份（1901 年 1 月、2099 年以后）：收到能查的头尾
    const target = want < MIN_MONTH ? MIN_MONTH : want > MAX_MONTH ? MAX_MONTH : want;
    if (target === month) return;
    pushNext.current = true;
    keyboardMonth.current = !!focusDay.current;
    explicitDate.current = tapped.current = null;
    setMonth(target);
    if (!keepsSelection(selected, target)) {
      setSelected(null);
      setAutoPick('month');
    }
  };
  const goDate = (date: string) => {
    if (date !== selected && !keyboardMonth.current) pushNext.current = true;
    keyboardMonth.current = false;
    explicitDate.current = tapped.current = date;
    setMonth(date.slice(0, 7));
    setSelected(date);
    setAutoPick(null);
  };
  // 点了事项、改了生肖、保存了「我家」：算好后在选事区下面写一句「已算好」（创始人 2026-12-07：人不知道到底点没点）。
  // 不再浮在日历上（第三轮 F-13：盖住日历上的日子）。
  const pending = useRef<string | null>(null);
  const [toast, setToast] = useState('');
  const [tick, setTick] = useState(0);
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
    setToast(pending.current);
    // 保存「我家」后焦点落到结果那一句（第四轮 L-24：焦点掉到 body）
    if (pending.current.includes('重新算好（相合')) requestAnimationFrame(() => document.querySelector<HTMLElement>('.alm-calnote')?.focus());
    pending.current = null;
  }, [tick, eventReady, eventKey, marking, member, waitingMember]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const pick = (id: EventId | 'all') => {
    pending.current = null;
    setToast('');
    // 2026-12-14（交互自查）：换事项和翻月、点日一样压一条历史，返回回到上一件事（原来只改写地址，一按返回就离开了选日子）
    if (id !== event) (pushNext.current = true), setYearFrom(null);
    if (id === 'all') {
      setWkOnly(false);
      setPtAvoid(false);
      setAutoPick('event');
    }
    setEvent(id);
    setPickerOpen(id === 'all');
    // 换事项时只更新默认推荐，保留主动指定的日期。
    if (id !== 'all') setAutoPick((a) => !member && id !== event ? 'month' : a ?? 'event');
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
  // fix15 T10（k19、k7、k22）：从今日「常看的」点进来（带 d、不是分享链接）落在页顶，「这一天对理发来说」在五六屏以下；
  // 那一天的结论出来后滚到它（只滚一次，之后点日历不跳）
  const jumpTo = useRef(initial.event !== 'all' && initial.date && !snap && !initial.restoreFocus ? initial.date : '');
  // 月历和免费预告可能晚于当天的等级返回。等上方内容展开再定位，避免短屏上结论被推到底栏外。
  const panelsLoading = monthData.loading || teaser.loading;
  useEffect(() => {
    if (!jumpTo.current || !eventReady && member && marking) return;
    let n = 0;
    const t = window.setInterval(() => {
      const el = sideRef.current?.querySelector('.leaf-sum');
      if (++n > 40 || selected !== jumpTo.current) return void (window.clearInterval(t), (jumpTo.current = ''));
      // 最多沿用原有的六秒等待时间，慢请求不阻止阅读已返回的日签。
      if ((panelsLoading && n < 40) || !el || /正在/.test(el.textContent ?? '')) return;
      window.clearInterval(t);
      jumpTo.current = '';
      sideRef.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
      // 短屏或大字时，日签头部可能占满一屏。只补滚到专项等级，避免把通用日评看成所选事项的结论。
      el.querySelector(':scope > .alm-nw')?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
    }, 150);
    return () => window.clearInterval(t);
  }, [selected, eventReady, member, marking, panelsLoading]); // eslint-disable-line react-hooks/exhaustive-deps
  const showDay = (date: string) => {
    goDate(date);
    // 2026-12-14（交互自查）：点全年列表里别的月份的一天，等那个月算好、详情排好再滚过去（原来先滚，新月份的内容出来后详情被推下去一千多像素）
    if (!date.startsWith(month) || (marking && member && !eventReady)) {
      jumpTo.current = date;
      requestAnimationFrame(() => sideRef.current?.focus({ preventScroll: true }));
      return;
    }
    // 重复点同一天也要响应，不能只监听 selected 变化。
    requestAnimationFrame(() => {
      const panel = sideRef.current;
      panel?.focus({ preventScroll: true });
      panel?.scrollIntoView?.({ block: 'start' });
    });
  };
  /** 分享卡「回到分享的那天」：换回分享的事项和日子，算好后滚到那天的详情；新人、长辈没改的，地址也换回原链接。 */
  const backToSnap = () => {
    if (!snap) return;
    linkHash.current = snapLink;
    if (event !== snap.event) pick(snap.event);
    goDate(snap.date);
    jumpTo.current = snap.date;
  };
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
    let last = window.scrollY;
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
    const x = !mv || !xz ? undefined : mv > 0 ? xz.good[0] : xz.veto[0] ?? xz.minor[0];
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
  const rankHeed = (d: Judged) => [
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
      return `离今天近、能用的一天（「${tierOf(d)}」）：${skip.map((x) => `${dayLabel(x.date)}更近${compareWith()(x, d) < 0 ? '也更好' : ''}，但逢${why(x)}`).join('；')}，先推这天`;
    },
  };
  // 第八轮 X11：比较两天的长处、短处（去掉各自的日干支、日期再比，同日课单 Compare）
  const cmpLines = (d: Judged): [string, string][] => {
    const z = d.zonghe ? plainZonghe(d.zonghe) : null;
    const xz = d.zonghe?.xz;
    const px = (r: string) => plainXz(r, jia.single, zang, owners);
    return [
      ...(z?.good ?? []).map((x): [string, string] => ['＋', x]),
      ...(xz?.good ?? []).map((x): [string, string] => ['＋', px(x)]),
      ...(z?.bad ?? []).filter((x) => !x.startsWith('排序参考')).map((x): [string, string] => ['－', x]),
      ...[...(xz?.veto ?? []), ...(xz?.minor ?? [])].map((x): [string, string] => ['－', px(x)]),
      // 补做2（k18-B4）：正冲家里人、合伙人，伏断这类只提醒的也列（和最吉卡「要留意」同一句），不然最该比的两条没列
      ...rankHeed(d).map((x): [string, string] => ['·', x]),
      ...(d.zonghe?.why.some((w) => /（伏断）$/.test(w)) ? [['·', '这天是伏断日，有的书说诸事难成，不影响等级'] as [string, string]] : []),
    ];
  };
  const cmpKey = ([mk, x]: [string, string]) => mk + x.replace(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]日/g, '').replace(/\d+月\d+日/g, '');
  // 第五轮 F-79：本月没有好日子时，一键打开下面的「全年可办」
  const openYear = () => { const el = document.querySelector<HTMLDetailsElement>('.alm-year'); if (el) (el.open = true), el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }); };
  const retryBtn = <button type="button" onClick={() => setRetry((r) => r + 1)}>重试</button>;
  // fix16 D-01：替亲友开的一套写「『姐姐家』大门朝北」「阿媽家」，不写「你家」
  const placeLabel = placeName ? `「${placeName}」` : jia.noHouse ? '' : jia.single ? (jia.alias ? `${jia.alias}家` : '你家') : famWho(jia);
  const placeAsk = placeAsks(jia, event);
  // fix14 K2（x20）：整月没日子是因为坐山犯月家三煞的（如坟坐卯山逢丑月），月份说明里说出来，不用翻到日课单才看到
  const shaRe = /^房子坐向（(\S+)山）本月逢月三煞（(\S)月三煞在(\S+)）/;
  const shaDays = eventReady && !good.length ? eventData.data!.days.filter((d) => d.date.slice(0, 7) === month && d.zonghe?.xz?.veto.some((v) => shaRe.test(v))) : [];
  const shaM = shaDays.length ? shaRe.exec(shaDays[0].zonghe!.xz!.veto.find((v) => shaRe.test(v))!) : null;
  // 第八轮 R9-1（k23）：月三煞只管那几天，整月都不行的，后半月为什么不行也说一句（点日子看原因）
  const shaAfter = shaDays.length && !good.length ? ahead.filter((d) => d.date > shaDays[shaDays.length - 1].date && d.date.slice(0, 7) === month) : [];
  const shaNames = [...shaAfter.reduce((m, d) => { const b = d.zonghe ? plainZonghe(d.zonghe).bad.find((x) => !x.startsWith('排序参考') && !/黑道日/.test(x)) : ''; const k = (b ?? '').replace(/，.*$/, '').replace(/^这天的?(是|逢)?/, '').replace(/^老通书说这天逢/, ''); return k ? m.set(k, (m.get(k) ?? 0) + 1) : m; }, new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k);
  const shaRest = shaAfter.length ? `；${md(shaAfter[0].date).replace(/（.*/, '')}以后的日子也各有不利（${shaNames.length ? `多是${shaNames.join('、')}；` : ''}点日子看原因）` /* 第九轮 X9（k13-B2）：不再漏主语、句尾逗号 */ : '';
  const monthSha = shaM ? `；${zang ? fenZuo(shaM[1]) : `${placeLabel || '房子'}坐${shaM[1]}山`}，${md(shaDays[0].date).replace(/（.*/, '')}到${md(shaDays[shaDays.length - 1].date).replace(/（.*/, '')}是${shaM[2]}月，月家三煞在${shaM[3]}，正落在${zang ? '坟' : '房子'}背靠的这一方，这段不宜${doLabel(event)}` : '';
  // 分享出去写明按谁、按哪一处算（第四轮 E-04）；不带自己起的处所名（E-30）：D-0022 第 32 点写「新房」「店铺」「另一处」
  const placeWord = placeHit ? (placeHit.shop ? '店铺' : placeHit === newHomeOf(jia) ? '新房' : '另一处') : '';
  // 第五轮 E-02：用这一套的名字（「我」「我家」「张哥家」）；E-29：丧事写过世的人、主祭的人和坟的坐山；E-34：开业写时辰按店门排
  // 第六轮回归 E-10：订婚和婚嫁一样，选了新人生肖就不再写「按我们俩的出生年算」（套名），上面已有「男方属X，女方属Y」
  const whoLine = event === 'all' || event === 'jiaqu' || (coupleEv && couple) ? undefined
    : kidGz ? `为孩子（属${animalOf(kidGz[1])}）办，按孩子的出生年算`
    : (zang || wangGz) && (wangGz || zhu?.gz || fen) ? `按${wangGz ? '过世的人' : '主祭的人'}的出生年${fen && !FEN_NO_EV.has(event) ? `和${FEN_ZUO}` : ''}算`
    : zhu?.gz ? `按${coupleEv ? '我家' : oneWho || fam}的出生年${zhu.shan && usesShan ? `和${placeWord || '房子'}的朝向（大门朝${menXiang(zhu.shan).dir}）` : ''}算${shopHour(event) && placeShan ? `；推荐时辰按店铺的大门朝向（大门朝${menXiang(placeShan).dir}）排` : ''}` : undefined;
  // 婚嫁生肖框用「我家」里的称呼（第四轮 B-47）：只在框里正是「准备结婚」那两位时
  // 第五轮 B-01：以新娘为主时 zhuFor 的 who 会换位，生肖框只看男女，用 jiaNames（男方在前）
  // 第九轮 K1：和这一页同一叫法——填了称呼的写名字（「阿杰的生肖」），没填的「新郎生肖」，不再写「男方」「女方」
  const [nanCall, nvCall] = [coupleWho.男, coupleWho.女];
  const coupleTag = (a: string) => (coupleWho.named ? `${a}的` : a);
  const couplePicker = (<>
            {/* 男方在左、女方在右，和「我家」摘要「新郎属狗，新娘属猪」同序（第四轮 B-51） */}
            <label>
              <span>{coupleTag(nanCall)}生肖</span>
              <select value={groom} onChange={(e) => setCouple(e.target.value, undefined)} aria-label="男方生肖">
                <option value="">请选择</option>
                {ZODIAC.map((z) => <option key={z.zhi} value={z.zhi}>属{z.animal}</option>)}
              </select>
            </label>
            <label>
              <span>{coupleTag(nvCall)}生肖</span>
              <select value={bride} onChange={(e) => setCouple(undefined, e.target.value)} aria-label="女方生肖">
                <option value="">请选择</option>
                {ZODIAC.map((z) => <option key={z.zhi} value={z.zhi}>属{z.animal}</option>)}
              </select>
            </label>
  </>);
  // 补做2（v4-U1、y1-A5）：婚嫁已用「我家」这一对的生肖，两个生肖框收进下面「怎么挑……」那一个折叠，首屏先见日历
  const coupleSame = (() => {
    if (event !== 'jiaqu' || !jia.engaged) return '';
    const z = zhuOf(jia);
    const g = jia.single ? (jia.sex === '男' ? z?.gz : undefined) : z?.gz;
    const b = jia.single ? (jia.sex === '女' ? z?.gz : undefined) : z?.nv;
    return (g || b) && (g?.[1] ?? '') === groom && (b?.[1] ?? '') === bride ? `已用${store.sets.length > 1 && jia.name ? `我家「${jia.name}」` : '「我家」'}里${g && b ? '两人' : g ? '新郎' : '新娘'}的出生年（比只选生肖更细）；替别人看，在这里改生肖。` : '';
  })();
  // 满月在后面的月份：这个月没有能办的日子，直接说满月在哪天（第四轮 F-37）
  const manyueLater = manyueLater0;
  // 搬家转安床沿用周末筛选。没有选中日时让安床在当月重新推荐。
  const bedLink = event === 'banjia' && member && (
    <a className="dj-inline" href={`#/pick?e=anchuang&m=${month}${selected ? `&d=${selected}` : ''}${wkOnly ? '&wk=1' : ''}`}>看「安床」的日子</a>
  );

  if (agePending) return (
    <div className="alm-page">
      <h1 className="sr">选日子</h1>
      {ageRules.error ? <p className="alm-state is-error" role="alert">暂时无法核对做寿材的生年规则，请联网后重试。<button type="button" onClick={() => location.reload()}>重试</button>　<a href="#/pick">更换事项</a></p>
        : <p className="alm-state" role="status">正在核对做寿材的生年规则…</p>}
    </div>
  );
  return (
    <div className="alm-page">
      {/* 页面要有 h1（第四轮 L-39） */}
      <h1 className="sr">选日子</h1>
      <header className="alm-pagehead">
        <div>
          <p className="alm-kicker">按事选日</p>
          <h2>要看什么事？</h2>
        </div>
      </header>

      <div className={`alm-pick${event !== 'all' && !pickerOpen ? ' is-folded' : ''}`} onKeyDown={(e) => { if (pickerOpen && event !== 'all' && e.key === 'Escape') closePicker(); }}>
      {snap && (
        <div className="alm-snap" role="note">
          {/* 第四轮 E-03：发给朋友、合伙人、师傅的也有，不写「家里人」 */}
          <p className="alm-snap-head">{tidy("有人分享给你的日子")}</p>
          {/* 2026-12-17 创始人「分享的东西 UI 不太好看，而且很空」：和分享图同一个样子——事项、大号日子、等级章在右，结论一句在下 */}
          <div className="alm-snap-hero">
            <div>
              <p className="alm-snap-ev">{tidy(eventLabel(snap.event))}</p>
              {(([, d, wk]) => <p className="alm-snap-day"><b className="alm-nw">{d}</b><span>{tidy([wk, wk ? ' · ' : '', Number(snap.date.slice(0, 4)), "年"])}</span></p>)(/^(.*?日)（(.*)）$/.exec(md(snap.date)) ?? ['', md(snap.date), ''])}
            </div>
            {snapOk && <em className={`seal ${snap.tier === '上吉' ? 'is-top' : ''}`} data-lv={snap.tier}>{snap.tier}</em>}
          </div>
          {/* fix16 F-10：结论头一小句（「可以办，」）、后一小句（「比上吉差一点」）各自不拆开，不剩「可」「点」单独一个字 */}
          {snapOk && <p className="alm-snap-say">{verdictOf({ level: '吉', zonghe: { tier: snap.tier, no: ['x'] } } as never).split(/(?<=，)/).map((x, k) => <span key={k} className="alm-nw">{x}</span>)}</p>}
          {/* fix16 B2-05d（r6·y1）：去掉签名的（复制时少了末尾）和旧版链接分不出，两种都说 */}
          {snapState === 'old' && <p className="alm-src">{tidy('这个链接缺了核对用的末尾一段（可能是旧版链接，或复制时少了一截），不显示分享时的结论；可以请分享人再发一次完整的链接，或在下面自己查这一天。')}</p>}
          {snapState === 'checking' && <p className="alm-src" role="status">{tidy("正在核对分享的内容…")}</p>}
          {snapState === 'bad' && <p className="alm-state is-error" role="alert">{tidy("分享内容未通过核对，暂不显示原结论。请向分享人索取完整链接，或在下方自行查询。")}</p>}
          {snapState === 'error' && <p className="alm-state is-error" role="alert">暂时没能核对分享的内容（网络不通），稍后再打开看看；下面可以自己查这一天。<button type="button" onClick={snapVerify.retry}>重试</button></p>}
          {/* 第五轮 O-06：分享的日子已经过去（按这里或北京的日期）就说一声 */}
          {/* 第六轮根因⑥：按打开的人这里的日期算（和今日页同一个「今天」），海外打开当天的链接不说已经过去 */}
          {snap.date < todayStr && <p className="alm-state is-error" role="alert">{tidy("这一天已经过去了；要办的话请另挑日子。")}</p>}
          {snapOpen && (
            <>
              {snapOk && snap.hs.length > 0 && <p>{tidy(["好时辰：", snap.hs.map((z) => hourLabel({ zhi: z, range: hourRange(z) })).join('、'), snapHsHeed ? `；${snapHsHeed}，只作提醒，不影响推荐` : ''])}</p>}
              {/* D-0022 第 34 点（E-12、E-19）：分享时的「要留意」也带上，长辈看得到 */}
              {snapOk && snap.heed && <p>{tidy(["要留意：", snap.heed])}</p>}
              {/* 第五轮 E-24：第一屏就说冲谁、为什么（为什么按你这里算，是会员内容） */}
              {/* 第二次回归 s4 新发现 4：安葬、上梁的冲和分享文字的冲煞一句同一说法（share.ts chongRule） */}
                {snapLeaf?.date === snap.date && snapLeaf.chong && ((t) => <p>{t.slice(0, -5)}<span className="alm-nw">{t.slice(-5)}</span></p>)(snapChongLine(snap.event, snapLeaf.chong, FOR_WHO.has(snap.event) || snap.event === 'chuxing', snapLeaf.chongGanzhi, snapLeaf.ganzhi, snapLeaf.chongGanzhi ? ((fam) => chongSay(fam, snapLeaf.chong!, '', minorOf(jia, fam, leadOfJia(jia)), true))(chongFamily(jia, snapLeaf.chongGanzhi, todayStr, snapLeaf.ganzhi)) : '' /* 第八轮 S5③：收件人家里属这个生肖的人；第九轮 S2：和今日页同一句（正冲不说轻） */)) /* 第十轮回归 g1：句尾「留意即可。」不剩「可。」单独一行 */}
              {snapOk && snapMine && mineShown && <p className="alm-src">{tidy([tierOf(snapMine) === snap.tier ? `为什么（按你这里算也是「${snap.tier}」）：` : `${zhu ? '为什么按你这里算' : '按通用结论（不看谁家的情况）'}是「${tierOf(snapMine)}」，分享的人那边算是「${snap.tier}」：` /* 第九轮 X11（x6-T1）：括号读不通 */, bestWhy(snapMine, { owners, single: jia.single, jiaWord }).replace(/^「[^」]+」：/, '')])}</p>}
              {/* 第四轮 E-01：写明是按分享人家里的情况算的，升降了几等 */}
              {/* 第五轮 E-08：分享人不一定是男的，不说「他」 */}
              {/* 第六轮 E-07、E-12、E-13、E-14：落地页说明只这一句——按什么算的（分事项）、升降是不是因为家里、为什么看那段文字 */}
              {/* fix16 B2-05a（r1·x11）：写明升降了几等、是什么让它升降，再说不看那一条时是哪一等；B2-05b：上面已有「为什么」的，不再叫人去看分享文字 */}
              {snapOk && <p className="alm-src">{tidy([snapBasis, snapMove, mineShown ? '。' : '；为什么是这一天，看分享给你的那段文字。'])}</p>}
              {/* 第四轮 E-01、E-13：打开时按你这里重算对照，不一样就说为什么 */}
              {snapOk && snapCheck && <p className={snapCheck.warn ? 'alm-state is-error' : 'alm-src'} role={snapCheck.warn ? 'alert' : undefined}>{tidy(snapCheck.text)}</p>}
              {/* 2026-12-14（交互自查）：换了日子或事项后，这句和按钮说的已不是下面那一天；改成回到分享的那天 */}
              {selected === snap.date && event === snap.event && <p className="alm-src">下面的黄历是这一天通用的宜忌（不论办什么事）。</p>}
            </>
          )}
          <div className="alm-snap-acts">
            {snapOpen && (selected === snap.date && event === snap.event
              ? <button type="button" className="is-go" onClick={() => sideRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })}>看这一天的黄历 ↓</button>
              : <button type="button" className="is-go" onClick={backToSnap}>回到分享的那天</button>)}
            <button type="button" onClick={() => setSnapOpen(!snapOpen)} aria-expanded={snapOpen}>{snapOpen ? '收起' : '展开看说明'}</button>
          </div>
        </div>
      )}
      {placeMissing && (
        <p className="alm-state" role="status">
          链接是按分享人那边一处房子的大门朝向挑的；{placeSet >= 0 ? `它在你的「${store.sets[placeSet].name}」那一套里，现在看的是「${jia.name ?? '我家'}」，结论可能和分享的不同。` : !store.sets.length ? '下面是通用结论（不按哪一处房子算），可能和分享的不同。' : `你的「我家」里没有这一处，下面${zhu?.shan ? '按你家的房子' : '不按哪一处房子'}算，结论可能和分享的不同。`}
          {placeSet >= 0 && <button type="button" onClick={() => updateStore((x) => pickSet(x, placeSet))}>切到「{store.sets[placeSet].name}」</button>}
        </p>
      )}
        {event !== 'all' && (
          <p className="alm-picked" ref={pickedRef}>
            <span>要办的事：<b>{tidy(eventLabel(event))}</b></span>
            <button type="button" onClick={() => (pickerOpen ? closePicker() : setPickerOpen(true))} aria-expanded={pickerOpen}>{pickerOpen ? '收起' : '更换事项'}</button>
          </p>
        )}
        {linkPending && <p className="alm-state" role="status">{tidy("地址栏还没更新，请稍后再复制链接。")}</p>}
        {eventReady && selJudged && !selEarly && !pickerOpen && (
          <div className="pick-brief">
            <button type="button" onClick={() => showDay(selJudged.date)}>
              {tapped.current === selected ? '已选' : rank.best[0]?.date === selected && !rank.byDate && tierOf(rank.best[0]) !== '平' && !guiyueDay(rank.best[0].cautions) ? '本月最好' /* 第八轮 X2-9（x4）：「当前」读着像今天 */ : '当前'} {md(selJudged.date)}：{levelText(selJudged)}　查看依据 ›
            </button>
            <span>{zhu || couple ? '按' + (couple ? '新人生肖' : jiaWord + '的资料') : store.sets.length ? `${unpicked ? '还没选为谁办，先按通用结论' /* 第八轮第二轮 pick#20（y1-T2） */ : '没按我家算'}${unbornSay}` : '还没填我家，按通用结论'}，{chosenZone() ? cityName(chosenZone()!) + '时间' : '按手机上的时间'}</span>
            {rank.best[0] && rank.best[0].date !== selected && (
              <details><summary>{tidy(["比较两天 · ", dayLabel(selJudged.date), " 与 ", dayLabel(rank.best[0].date)])}</summary>
                {((pair) => { const ls = pair.map(cmpLines); const ks = ls.map((l) => new Set(l.map(cmpKey))); return pair.map((d, k) => (
                  <div key={d.date} className="pick-cmp-day">
                    <button type="button" onClick={() => showDay(d.date)}>
                      {md(d.date)} · {levelText(d)} · {d.ganzhi}日　<span className="alm-nw">{d.date === selected ? '查看详情' : '改看这天'} ›</span>
                    </button>
                    {/* 第八轮 X11：只列这一天有、另一天没有的（＋ 有利、－ 不利） */}
                    {ls[k].filter((l) => !ks[1 - k].has(cmpKey(l))).slice(0, 6).map(([mk, x]) => <p key={mk + x} className="alm-why-note">{tidy([mk, " ", tidy(say(x))])}</p>)}
                  </div>
                )); })([selJudged, rank.best[0]])}
              </details>
            )}
          </div>
        )}
        <p className="alm-label">
          <b>{tidy(["选一件要办的事", entitlement !== 'member' && <span className="alm-member-tag">会员</span>])}</b>
          {member ? '选一件事，在月历上看候选日和理由。' : '免费查每日宜忌和选日预告，会员可看逐日等级和依据。'}
        </p>
        <EventPicker
          value={event}
          onPick={pick}
          radio
          search
          locked={!member}
          lead={<button type="button" role="radio" aria-checked={event === 'all'} className={event === 'all' ? 'on' : ''} onClick={() => pick('all')}>只看黄历</button>}
        />
        {pickerOpen && event !== 'all' && <button type="button" className="alm-pick-done" onClick={closePicker}>收起，还看「{eventLabel(event)}」</button>}
        {/* 第四轮 E-08：从分享链接进来，先看分享的那一天，不先摊开「我家」必填表单（长辈会以为要填自己的生日） */}
        {/* D-0022 第 22 点（B-05）：丧事类不摆「我家」表单，只问下面过世的人的生年和坟的坐向 */}
        {zang ? null : snap && needJia && !wantJia ? (
          <p className="alm-state" role="status">想按你自己家的情况再看一遍？<button type="button" onClick={() => setWantJia(true)}>填我家</button></p>
        ) : (
          <JiaCard deferForm need={needMode || (needKid ? 'kid' : undefined)} event={event} fold={event !== 'all' && !house} onSaved={() => { const st = loadStore(); const now = withAlias(st, st.cur); /* fix16 D-09：宝宝的事还没填孩子，卡片和「宝宝哪天出生？」已说要填孩子生日，不再说第三遍；按哪一套算点名 */ if (needKid && now?.kids?.length) notify('已保存孩子的生日，下方按孩子的出生年挑日子。'); else if (!(KID_EVENTS.has(event) && !now?.kids?.length)) notify(`已按${now?.alias ?? (now?.name && st.sets.length > 1 ? `「${now.name}」` /* 第九轮 X11（y4-T1）：几套时点名这一套 */ : now?.single ? '你家' : famWho(now ?? {}))}重新算好：相合的日子更好，相冲、不合的差一些，往下看`); }} />
        )}
        {/* 第五轮 A-21：换了一处就重选最好的一天（不停在「本月没有候选」）；C-23：切回「家」不说「不按朝向」 */}
        {/* 这件事的等级或推荐时辰看房子朝向时让人选按哪一处（第三轮 B-06、B-22；第四轮 B-06、B-07：开业、签约的时辰也按朝向排，免费也能选） */}
        {/* 第五轮 D-26：开业、签约的店铺朝向只管推荐时辰，免费看不到时辰，不放按钮 */}
        {placeAsk && !(shopHour(event) && !member) && (
          <p className="alm-place-pick">
            {/* 第七轮 k10、x18：选了店铺，时段里没有能用时辰的日子最多算「平」，不能说「只看人」 */}{shopHour(event) ? '推荐时辰按哪家店铺的大门朝向排（日子好坏按人看）' /* 第九轮 X11（k9-T3）：括号太长，「最多算平」那半句挪到按钮下面一行 */ : NO_SHAN.has(event as EventId) ? '装修哪一处（不看大门朝向，挑出的日子一样，只用于标题和分享）' : /* 第六轮 F-16 */ '按哪一处的大门朝向挑'}：
            {[{ name: shopHour(event) ? '不按朝向' : jia.noHouse ? '不看房子' : '家', shan: '' }, ...jia.places!.filter((p) => !shopHour(event) || p.shop)].map((p, i) => (
              <button key={i} type="button" aria-pressed={i ? p.name === placeName : !placeHit} onClick={() => { linkHash.current = ''; setPlace(i ? p.name : ''); const keep = !!selected?.startsWith(month); if (event !== 'all' && !keep) setAutoPick('month'); /* fix16 B3-24（k10、k11）：同为谁办，已选了这个月某天的，换店铺、朝向后还停在那天 */ notify(`${i || !(shopHour(event) || jia.noHouse) ? `已按「${p.name}」重新${keep ? '算' : '挑'}好` : shopHour(event) ? '已改为不按朝向排时辰' : '已改为不看房子'}${keep && event !== 'all' ? '，还停在原来那天；本月最好的日子看下面列表' : '，往下看'}`); }}>{p.name}</button>
            ))}
            {/* 第五轮 B-11：名字不带「新」的（出租屋、二厂）不会默认，问一句 */}
            {event === 'banjia' && !placeHit && <small>{tidy("现在按家挑；要搬进的是另一处，就点它。")}</small>}
            {shopHour(event) && <small>{tidy('选了店铺，这件事的时段里没有能用时辰的日子最多算「平」。')}</small>}
          </p>
        )}
        {/* 第六轮 L-12：手机上这件事的说明先折成一行，日历往上提（k13：说明能折起来）；桌面照旧展开 */}
        {/* 2026-12-16 小白通读：「这件事的说明（N 条）」并进这一个折叠，不再上下两行各说一遍（没有说明时 app.css 整块藏起） */}
        <details className="alm-notes" open={(!PHONE && !shuoTop.length) || undefined}>
          <summary>{tidy(["关于「", eventLabel(event), "」，先看这几句"])}</summary>
          {/* D-0021 第 20 点（B-06、F-18）：开业、签约写明时辰按哪一处排 */}
          {/* 第八轮 X2-4（z2、z3）：「我家」没有店铺时不再说「推荐时辰没有按大门朝向排」（签租房、买车合同用不着店门）；开业照旧说一句怎么加店铺 */}
          {event === 'kaiye' && !placeAsk && member && <p className="alm-src">{tidy('要按店铺（分店）的大门排推荐时辰，在「我家」的「另外的地方」加上店铺、勾「是店铺」就行；住家的朝向不用在这里。')}</p>}
          {event === 'kaiye' && kaishi && <p className="alm-src">{tidy('过年开市：民间习俗正月初四到初八开市，各地不一（有的初五接财神）；这是习俗，不影响等级。')}</p>}
          {/* 第四轮 F-25、F-29（k4、k7）、F-27（k15）、F-57（k3）、F-71（k17）：这件事看的是哪一步、和别的事怎么配 */}
          {event === 'banjia' && <p className="alm-src">{tidy('要先装修再入住的，先在「室内装修」（楼房、旧房）或「破土动工」（新建、自建房）里定开工的日子，再挑之后的入宅日子。搬家当天要安床的，安床另看「安床」这件事，两件都合适的日子最好。')}</p>}
          {/* 第五轮 F-20：平常出门不用挑日子 */}
          {event === 'chuxing' && <p className="alm-src">{tidy(["看的是出发那一天；", <span className="alm-nw">回程的日子</span>, "不在这里挑。平常出门不用挑日子，这里挑的是出远门、回老家这类讲究的日子；不是好日子也可以照常出门。"])}</p>}
          {/* 1.25.0（D-0021 第 13 点，F-21）：动土装修拆成两件 */}
          {/* 第五轮 A-38：刷墙统一看「室内装修」 */}
          {event === 'dongtu' && <p className="alm-src">{tidy('破土、打地基、新建或自建房开工看这一件，要看房子坐向当年、当月犯不犯煞；楼房、旧房里面装修看「室内装修」；盖房、盖车库这类要立柱上梁的看「修造起房」（整栋拆了重盖也是）。' /* D-0037 Q10 A */)}</p>}
          {/* 第五轮 F-15；第九轮 X1（D-0035 F03 D）：不再借《玉匣记》动土篇 */}
          {event === 'zhuangxiu' && <p className="alm-src">{tidy('只看日子本身和家里人的出生年，不看房子朝向；要破土、打地基、新建的看「破土动工」。古书没有专讲室内装修的，这里不借破土动工的吉日表，挑出的日子和「破土动工」常常不一样。')}</p>}
          {event === 'maifang' && <p className="alm-src">{tidy('买铺位、买车位、买地也看这一件。')}</p>}
          {/* 第六轮 F-85；2026-12-18 查书改：《协纪》卷三十五按「入殓、成服各有礼制，不问阴阳」（下册书页 1238–1239），注译「旧时一般是丧礼后三日开始」；原写「当天或第二天」不对 */}
          {event === 'chengfu' && <p className="alm-src">{tidy('成服（穿上孝服）旧礼在大殓以后，过世后头几天（一般是第三天）照礼办；官修《协纪辨方书》说入殓、成服「各有礼制，不问阴阳」。要另挑的，下面照通书的成服吉日排（在家里办，不看坟的朝向）。')}</p>}
          {event === 'chuling' && <p className="alm-src">{tidy('除灵在家里办，不看坟的朝向，只看日子和过世的人。')}</p>}
          {event === 'qiusi' && <p className="alm-src">{tidy('这里挑的是去庙里求子、拜神祈求子嗣的日子，不是挑同房受孕的日子。')}</p>}
          {/* 第六轮 Q-22（k16）：快捷按钮叫「考试面试」，这里也说面试 */}
          {event === 'kaoshi' && <p className="alm-src">{tidy(["考试、面试的日子和钟点多是对方定的，照常去；这里可以挑报名、动身去考场的日子；当天几点出门，看详情里的时辰；入职报到看", <a className="dj-inline" href="#/pick?e=shangren">「上任入职」</a>, "。"])}</p>}
          {/* 第五轮 F-95：看病页常驻 */}
          {event === 'qiuyi' && <p className="alm-src">{tidy('看病、手术、体检以医生安排为准，急病马上去；这里只给不急、能自己定日子的参考。')}</p>}
          {/* 第五轮 F-02：初一、十五拜神不用挑日子 */}
          {event === 'qifu' && <p className="alm-src">{tidy('初一、十五和神诞上香拜神，照习俗当天去，不用挑日子；这里挑的是另外择日的祈福、还愿。')}</p>}
          {event === 'jisi' && !zqFix && <p className="alm-src">{tidy(["给过世的人做七（头七到七七、百日、周年）的，日子按过世那天往后数，是定的，照常办；在", <a className="dj-inline" href="#/tuisuan/zuoqi">「推算 › 做七排期」</a>, "里算出日子，点进来那天会写明「照常办」，再帮你挑时辰。"])}</p> /* 第八轮 R11-6（w6） */}
          {(event === 'saomu' || event === 'jisi') && <p className="alm-src">清明、冬至、中元、除夕按节令{event === 'saomu' ? '上坟' : '祭祖'}的，照习俗当天办，不用挑日子；这里挑的是另外择日<span className="alm-nw">{event === 'saomu' ? '扫墓、修坟' : '拜祭'}的日子。</span></p>}
          {shuoShow.map((r) => <p key={r} className="alm-src">{tidy(plainCaution(r))}</p>)}
        </details>
        {/* 第五轮 Q-26：订婚也按双方生肖算冲刑（D-0021），和婚嫁一样能直接选生肖 */}
        {COUPLE_EVENTS.has(event) && (
          <div className="alm-couple">
            {((picker) => (() => {
              // 「我家」已有生日：一键带出生肖（AI 用户 u2、u3：要再选一遍）；先问是不是自己结婚（第三轮 B-11：帮女儿挑会把父母当新人）
              const z = zhuOf(jia);
              const g = jia.single ? (jia.sex === '男' ? z?.gz : undefined) : z?.gz;
              const b = jia.single ? (jia.sex === '女' ? z?.gz : undefined) : z?.nv;
              // 第六轮 B-25：已婚的一套（表姐家、爸妈家）多半是替别人看婚期，不问「是你们俩自己结婚？」
              if ((!g && !b) || (!jia.single && !jia.engaged)) return picker;
              const setName = store.sets.length > 1 && jia.name ? `我家「${jia.name}」` : '「我家」'; // fix16 B1-19：套名不夹在书名号里（「我家 · 我们俩」读着怪）
              // 第四轮 B-03、B-42：准备结婚的已直接带入；帮子女看（「我家」那一套是准备结婚）就说用哪一套里的新郎新娘
              // 准备结婚只填了一方生日的，也算已带入（D-0021 第 23 点）
              // 第五轮 B-10：带过来的只是生肖，不说「用了生日」
              // 补做2（v4-U1、y1-A5）：已用「我家」这一对的，两个生肖框收进一行折叠（替别人看才点开），日历往上提进首屏
              if ((g?.[1] ?? '') === groom && (b?.[1] ?? '') === bride && (jia.engaged || (g && b))) return jia.engaged ? (coupleSame ? null /* 收进下面的折叠 */ : <><p className="alm-src">{tidy(["已用", setName, "里", g && b ? '两人' : g ? '新郎' : '新娘', "的出生年（比只选生肖更细）；替别人看，在下面改生肖就行。" /* 第八轮 X2-8（x1） */])}</p>{picker}</>) : picker;
              return (<>
                <button type="button" className="alm-couple-fill" onClick={() => (setCouple(g?.[1], b?.[1]), setFromJia(true))}>
                  {jia.engaged ? `用${setName}里新郎新娘的生肖` : `是${jia.single ? '你自己' : '你们俩自己'}${event === 'dinghun' ? '订婚' : '结婚'}？点这里用「我家」的生肖`}{g ? `：男方属${animalOf(g[1])}` : ''}{b ? `${g ? '、' : '：'}女方属${animalOf(b[1])}` : ''}
                </button>
                {picker}
              </>);
            })())(couplePicker)}

            {/* 第五轮 F-16：会员在每天的结论下面已写「只按新郎（属X）一方算」，顶上不再说一遍 */}
            {event === 'jiaqu' && !member && couple && !(couple.bride && couple.groom) && <p className="alm-why-note">{tidy(["只按一方算：不知道", couple.groom ? '女方' : '男方', "的生肖，", couple.groom ? '按女方生肖查的行嫁月（大利月、对长辈不利的月份）、当梁、勾绞、女方婚凶年' : '男方婚凶年', "，以及和", couple.groom ? '女方' : '男方', "生肖相冲、相刑、相害的日子都没有算。知道了再选上，日子会重新挑一遍。"])}</p>}
            {event === 'dinghun' && <p className="alm-src">{tidy('按双方生肖看：和男女双方生肖相冲、相刑的日子不选。选了生肖就按新人看（只知道一方也行），不选就按「我家」看。')}</p>}
            {event === 'jiaqu' && <>
            {/* 第五轮 F-12：页太长，说明折起来，日历往上提；怎么挑、大利月、合婚提示、长辈四块再收进一个折叠，首屏先见日历和结论 */}
            <details className="alm-infoline alm-hun-more" open={eldersOpen || undefined}>
            <summary><span>{coupleSame ? '改生肖、' : ''}{songqin.length ? '送亲、' : ''}怎么挑、大利月、合婚提示、<span className="alm-nw">家里长辈<Shut t="（点开看）" /></span></span></summary>
            {coupleSame && <div className="alm-couple-edit"><p className="alm-src">{tidy(coupleSame)}</p><div className="alm-couple-pick">{couplePicker}</div></div>}
            {/* 补做2（v4-U1、y1-A5）：送亲那句整年一样，收进这一个折叠（标题写明「送亲」），首屏先见日历 */}
            {songqin.map((w) => {
              // 小白通读：只说主说法、怎么做；另一说一句带过，不让人去选、不挂「只提醒」
              const m = /^送亲的人：按新娘的生肖（属(.)）算，属(\S+?)的不去送亲/.exec(w);
              // 第八轮 X2-11（k14）：「我家」里正好属这几样的（妈妈属虎），点名
              const named = m && ownCouple ? familyGz(jia, todayStr).filter(([n, gz]) => !leads.includes(n) && m[2].split('、').includes(animalOf(gz[1]))).map(([n, gz]) => `${n}属${animalOf(gz[1])}`) : [];
              return <p key={w} className="alm-infoline">{tidy(m ? `送亲的人（女家送亲的亲友）：按新娘的生肖（属${m[1]}）算，属${m[2]}的不去送亲${named.length ? `（${named.join('、')}）` : ''}。不讲究的照常。` /* 第九轮 X11（v11-T5） */ : w)}</p>;
            })}

            <details className="alm-infoline">
              <summary><span>按双方生肖怎么挑<Shut t="（点开看）" /></span></summary>
              <p className="alm-src">{tidy('按双方生肖挑，只知道一方的也可以先挑。和新人生肖相冲、相刑的日子不选；对父母公婆不利的月份差一些；新人的婚凶年只提醒，同样好的日子里排后。出日课单时会按双方生日再细看（羊刃、贵人等），结论可能和这里不一样。')}</p>
              <p className="alm-src">{tidy(["想按两人生日看合不合、哪几个月最好，可以用「", <a className="dj-inline" href="#/tuisuan/hehun">八字合婚</a>, "」。"])}</p>
            </details>
            {/* 第三轮 F-32、F-33：两条说法上的分歧只在这里说一次，默认收起 */}
            <details className="alm-infoline">
              <summary><span>大利月、闽台通书的大忌<Shut t="（点开看）" /></span></summary>
              <p>{tidy(DALIYUE_NOTE)}</p>
              <p>{tidy("三杀、披麻、天狗、冲天嗣等，是闽台一派的《剋择讲义》列的嫁娶大忌，官修《协纪辨方书》不忌；碰上的好日子旁边标「闽台通书另有忌」。")}</p>
            </details>
            {/* 1.23.0（F-06）：《玉匣记》「无翁姑或父母者不忌」；措辞温和、放在折叠里 */}
            <details className="alm-elders" open={eldersOpen || undefined}>
              <summary><span>家里长辈的情况<Shut t="（选填，点开）" /></span></summary>
              <p className="alm-src">{tidy(["古书说「对公婆不利」「对女方父母不利」的月份，长辈已不在的可以不忌，", tidy(`这些月份就不用避。${!jia.single && !jia.engaged && (jia.birth || jia.nvBirth) ? '这里勾的是新人的父母在不在，和「我家」里的长辈无关。' : ''}`) /* 第六轮 B-29 */])}</p>
              <label><input type="checkbox" checked={noWengGu} onChange={(e) => { setElders('noWengGu', e.target.checked); setAutoPick('month'); notify('已重新计算'); }} />男方父母（公婆）已不在</label>
              <label><input type="checkbox" checked={noFumu} onChange={(e) => { setElders('noFumu', e.target.checked); setAutoPick('month'); notify('已重新计算'); }} />女方父母已不在</label>
              {/* 第五轮 B-17：「我家」里填着在世的长辈，提醒核对 */}
              {jia.engaged && <p className="alm-src">{tidy('这两项和「我家」里同步保存。')}</p>}
              {(noWengGu || noFumu) && !!jia.elders?.length && <p className="alm-src">{tidy(["「我家」里还填着长辈（", jia.elders.map((e) => elderName(e, jia.elders!)).join('、'), "）；这里勾了「已不在」只影响婚嫁降不降等，请核对是不是同一家的长辈。"])}</p>}
            </details>
            {hunNote && (
              <details className="alm-infoline">
                <summary><span>合婚提示：哪些年份、月份对新人或家里人不利<Shut t="（点开看）" /></span></summary>
                <p>{tidy(hunNote)}</p>
              </details>
            )}
            <FoldEnd />
            </details>
            </>}
          </div>
        )}
        {/* 第六轮 B-18：替别人那一套看过以后，个人小事页顶写清现在按哪一套 */}
        {/* 第七轮 N1（x7 y4）：切换钮在这句上面；当前就是自己那套不说 */}
        {store.sets.length > 1 && !isSelfSet(store, store.cur) && (FOR_WHO.has(event) || event === 'chuxing') && <p className="alm-src">{tidy(["现在按「", jia.name, "」这一套算；要换别的一套，在上面「按哪一套资料看」里切换。" /* 第八轮 D15-3（m5、w8）：第一套不一定是自己 */])}</p>}
        {/* 为谁办（1.23.0 B-05）：宝宝的事默认按孩子；入学、应试、理发、求医可选自己或孩子 */}
        {whoAsk && (KID_EVENTS.has(event) ? kids.length > 1 : true) && (
          <p className="alm-place-pick">
            为谁办：
            {/* 第四轮 B-23：两个大人各一个按钮，写称呼 */}
            {[...(KID_EVENTS.has(event) ? [] : [{ i: -1, name: jia.single ? '自己' : adultNames[0] }, ...(otherGz ? [{ i: -2, name: adultNames[1] }] : [])]), ...kids.map((k, i) => ({ i, name: k.name || '孩子', born: k.birth <= todayStr })).filter((k) => k.born || KID_EVENTS.has(event))].map((p) => (
              // 第五轮 B-28：停在原来那天按这个人重判，不跳到别的日子
              <button key={p.i} type="button" aria-pressed={p.i === whoIdx} onClick={() => { setWho(p.i); if (!selected?.startsWith(month)) setAutoPick('month'); notify(selected?.startsWith(month) ? `已按「${p.name}」重新算好，还停在原来那天；本月最好的日子看下面列表` : `已按「${p.name}」重新挑好，往下看`); }}>{p.name}</button>
            ))}
            {/* 第五轮 B-03：没选过时说清先按谁算 */}
            {/* 第六轮 B-05：夫妻家没选时给通用结论（第七轮 J14：只有一个大人的直接按本人，不到这里） */}
            {unpicked && <small>{tidy('这件事看去办的那个人，在上面选是谁；没选时下面是通用结论。')}</small>}
          </p>
        )}
        {kid && <p className="alm-src">{tidy(["按", kidName, "的出生年看冲合、排时辰", needsHouse(event) ? '' : '；家里大人的生日可以不填', "。"])}</p>}
        {/* 第五轮 B-49：给早过了满月的孩子排满月酒、剃胎头，问一句 */}
        {(event === 'manyue' || event === 'titai') && kid && kid.birth < shiftDay(todayStr, -365) && <p className="alm-src">{tidy([kidName, "早过了满月；是给别的宝宝办的，在「我家」加一个孩子（填生日）就能按那个宝宝挑。"])}</p>}
        {/* 第六轮 E-35：亲戚打开安葬等分享链接，先看分享的结论和黄历，坐山、过世的人的生日收成一行 */}
        {zang && snap && !wantJia && <p className="alm-state" role="status">想按过世的人的生日、{FEN_ZUO}再看？<button type="button" onClick={() => setWantJia(true)}>填一下</button></p>}
        {/* 1.28.0（D-0024 第 6 点）：祭祀拜神（头七、做七）也可填过世的人的生日，填了按过世的人算 */}
        {(zang || (wangEv && !snap)) && (!snap || wantJia) && (
          <div className="alm-zang">
            {/* 第六轮 F-12：坐山、过世的人的生日都是选填，默认折起来，先给结论；F-41（D-0023 第 7 点）：成服戴孝、除灵在家里办，不看坟的坐山 */}
            <details className="alm-zang-fen" open={fenOpen || undefined}>
            <summary><span>{[!FEN_NO_EV.has(event) && (fen ? fenZuo(fen) : ''), wangBirth ? '已按过世的人的生日' : ''].filter(Boolean).join('；') || (!zang ? <>给过世的人做七、拜祭？知道过世的人的生日<Shut t="点开填（拜神、祭祖不用填）" /></> : FEN_NO_EV.has(event) ? <>知道过世的人的生日？<Shut t="点开填（不知道可以跳过）" /></> : <>知道墓碑背靠的方向、过世的人的生日？<Shut t="点开填（不知道可以跳过）" /></>)}</span></summary>
            {!FEN_NO_EV.has(event) && (
                <label>
                  <span>{tidy(`${FEN_ZUO.replace('）', '，选填）')}：墓碑背后那一方。坐北朝南（碑面朝南）就是子山`)}</span>
                  <select aria-label="坟背靠的方向（坐山，24 个方向）" value={fen} onChange={(e) => { setFen(e.target.value); writeLocal('huangli.fen', e.target.value || null); jumpWhy.current = '已按坟背靠的方向重新挑好'; setAutoPick('event'); /* 第七轮 R11（k23）：同填过世的人，原来选的仍能用就留着 */ }}>
                    <option value="">不知道／不填</option>
                    {SHAN_RING.map((s) => <option key={s} value={s}>坐{menXiang(SHAN_RING[(SHAN_RING.indexOf(s) + 12) % 24]).dir}、碑面朝{menXiang(s).dir}（{s}山）</option>)}
                  </select>
                </label>
            )}
            {/* 第五轮 F-93：改了过世的人，已选的日子仍可用就不跳；跳了要说一声 */}
            <BirthInput label={event === 'anzang' ? '过世的人的生日（选填；填了按过世的人看：正面相冲的日子不选，冲生肖的算差一些）' /* 第八轮 T3.10：读屏名同页面说法 */ : '过世的人的生日（选填；填了按过世的人看，正面相冲的日子不选）'} value={wangBirth || undefined} onChange={(v) => { setWangBirth(v); writeLocal('huangli.wang', v || null); setAutoPick('event'); (v ? (jumpWhy.current = '已按过世的人的生日重新挑好') : notify(zang ? '已改回按主祭的人挑好' : '已改回按「我家」的生日看')); }} />
            {wangBirth && <button type="button" className="alm-jia-clear" onClick={() => { setWangBirth(''); writeLocal('huangli.wang', null); setAutoPick('event'); notify(zang ? '已改回按主祭的人挑好' : '已改回按「我家」的生日看'); }}>不按过世的人看</button>}
            <p className="alm-src">{tidy(["生日只存在这台设备上；查日子时只把出生年的干支", FEN_NO_EV.has(event) ? '' /* fix16 D-25：成服、除灵不看坟的坐山 */ : `和${FEN_ZUO}`, "发给服务器。", tidy(zang ? '不填就按「我家」里主祭的人看（冲到主祭的人、孝子，当天留意即可）。' : '不填就照常按「我家」的生日看。')])}</p>
            </details>
          </div>
        )}
        {event !== 'all' && entitlement === 'checking' && <p className="alm-state" role="status">{tidy(["正在确认会员资格…确认后自动标出", eventLabel(event), "的日子，不用重新选。"])}</p>}
        {event !== 'all' && entitlement === 'error' && (
          <p className="alm-state is-error" role="alert">
            会员资格暂时查不到，免费内容照常可看。<button type="button" onClick={onRetryEntitlement}>重试</button>
          </p>
        )}
        {event !== 'all' && entitlement === 'free' && (
          <>
            {!teaserData && teaserKey && !teaser.error && <p className="alm-teaser" role="status">{tidy(["正在查 ", m, " 月的", eventLabel(event), "日期…"])}</p>}
            {teaserData && (
              <p className={teaserData.top === 0 && teaserData.flat > 0 ? 'alm-teaser is-flat' : 'alm-teaser'} role="status">
                {teaserData.top + teaserData.flat > 0 ? (
                  <>
                    {y}年{m}月{month === todayStr.slice(0, 7) ? '余下' : ''} · {doLabel(event)}　{teaserData.top > 0 && <>好日子 <b>{tidy(teaserData.top)}</b> 天</>}{teaserData.flat > 0 && `${teaserData.top ? '，另有 ' : ''}${teaserData.flat} 天可考虑`}。
                    {/* 第五轮 E-05、E-17：从分享链接进来，不在这里推另一天（和顶上分享的那天打架） */}
                    {/* 第六轮 F-81（D-0023 第 15 点）：满月酒、剃胎头没填孩子生日，不给通用的最好一天，先请填生日 */}
                    {snap ? null : needKid ? (
                      <>{KID_ASK}</>
                    ) : teaserData.best ? (
                      <>
                        {teaserData.near && <>{/* 第八轮二 share#3（S7-2）：和会员页顶「满月后最近的好日子」同一天；「最好的一天」仍按等级（fix14 K20） */}{kidFrom ? `${kidMark}后` : ''}最近的好日子是<span className="alm-nw"><button type="button" className="alm-teaser-day" onClick={() => showDay(teaserData.near!.date)}>{md(teaserData.near.date)}</button>，{teaserData.near.tier}；</span></>}
                        {URGENT_SANG.has(event) ? '本月可优先考虑' : teaserData.best.tier === '平' ? '没有上吉或次吉的日子，可考虑' : teaserData.near ? (teaserData.near.tier === teaserData.best.tier ? '也可以选' /* 第九轮 X9（x19-T1）：两天同等级，不说「等级最好的」 */ : '等级最好的是') : '最好的一天是'}
                        {/* 第五轮 L-34：WebKit 里逗号掉到下一行开头 */}
                        <span className="alm-nw"><button type="button" className="alm-teaser-day" onClick={() => showDay(teaserData.best!.date)}>{md(teaserData.best.date)}</button>，</span><em className={`seal ${teaserData.best.tier === '上吉' ? 'is-top' : ''}`} data-lv={teaserData.best.tier}>{teaserData.best.tier}</em>{teaserData.best.ties > 1 ? `（并列的还有 ${teaserData.best.ties - 1} 天）` : ''}{teaserData.best.tier === '平' && <>，古书<span className="alm-nw">说法不一</span></>}
                        {/* 第十二轮回归 j1-4：下面列表里更早的几天为什么不是「最近能用」（同会员列表） */}
                        {teaserData.best.before?.length ? `。更早的日子不优先选，原因是${teaserData.best.before.map((b) => `${md(b.date)}${/^冲/.test(b.why) ? '' : '逢'}${b.why}`).join('、')}` : ''}
                        {/* 第五轮 F-01：交节以后才能用的直说；F-33：冲家里另一位的写明；F-30：没填宝宝生日的是通用结论 */}
                        {teaserData.best.late ? `，但${bjLocal(teaserData.best.late, teaserData.best.date)}` : ''}
                        {/* fix16 B2-08c：和我家很合升过一等的说出来，和会员「升一等；又降一等」同一回事 */}
                        {teaserData.best.wg?.length ? `；${teaserData.best.up ? wgFreeLine(teaserData.best.wg, event).replace(/^这天逢/, `这天和${teaserWho}很合，但逢`).replace('，所以差一些', '，好坏相抵') : wgFreeLine(teaserData.best.wg, event)}` /* fix16 B3-11 归忌白话＋回程另挑（wgFreeLine） */ : teaserData.best.up ? (teaserData.best.tier === '平' ? `；这天和${teaserWho}很合，比别的「平」好一些` /* 第八轮 S7③（x13）：「平」后面不接「所以更好」 */ : `；这天和${teaserWho}很合，所以更好`) : ''}
                        {teaserData.best.ts ? `；家有孕妇：${teaserData.best.ts}` : ''}
                        {/* 第七轮 C1：海外按当地钟点的等级和北京不同的，免费也说一句 */}
                        {tzDiffSay(teaserData.best.tier, teaserData.best.tzDiff) ? `；${tzDiffSay(teaserData.best.tier, teaserData.best.tzDiff)}` : ''}
                        {/* D-0025 第 22 点：三娘煞免费也提醒（预告最好的一天逢农历初三、初七……，不改等级） */}
                        {teaserData.best.sn ? `；这天是农历${teaserData.best.sn}，闽南、台湾一带婚嫁讲究避「三娘煞」，只是民间讲究，介意的另挑一天` /* 第九轮 X9（x8-T1）：同会员说法 */ : ''}
                        {teaserData.best.chong ? `；这天冲${withShu(owners[teaserData.best.chong] ?? '家里另一位', animalOf(teaserData.best.chong))}${((w) => (w ? `，${w}` : ''))(spouseWay(owners[teaserData.best.chong] ?? '他', event))}` : ''}
                        {KID_EVENTS.has(event) && !kidGz ? `（这是不论宝宝生日的通用结论，${kidMark}前的日子也算在内）` : ''}。
                        {teaserData.sang?.[0] && teaserData.sang[0] < teaserData.best.date && !teaserData.best.before?.length /* 第八轮 X3-4（k23）：上面已说「更早的日子不优先选，原因是…」的不再说；「还没按过世的人…」下面小字说 */ && (wangGz ? '更早的日子也可考虑，但有俗忌或冲过世的人的生肖。' : '更早的日子也可考虑，因有俗忌未排在首位。')}
                        {/* D-0023 第 31 点：另给最近的周末好日子一天 */}
                        {/* fix16 B2-08a（r6·w5）：没另给周末的，说清是最好那天就在周末，还是这个月（剩下的）周末没有好日子 */}
                        {!teaserData.weekend && !URGENT_SANG.has(event) && (weekday(teaserData.best.date) % 6 === 0 ? '这天正是周末。' : `这个月${month === todayStr.slice(0, 7) ? '剩下的' : ''}周末没有${teaserData.top ? '好日子' : '能办的日子'}。`)}
                        {teaserData.weekend && <>{/吉/.test(teaserData.weekend.tier) ? '最近的周末好日子是' : '最近能办的周末是'}<span className="alm-nw"><button type="button" className="alm-teaser-day" onClick={() => showDay(teaserData.weekend!.date)}>{md(teaserData.weekend.date)}</button>，</span><em className={`seal ${teaserData.weekend.tier === '上吉' ? 'is-top' : ''}`} data-lv={teaserData.weekend.tier}>{teaserData.weekend.tier}</em>。</>}
                      </>
                    ) : (
                      <>{teaserData.top ? '最好的一天在' : '可考虑的日子在'}<b>{tidy(teaserData.part)}</b>。</>
                    )}
                  </>
                ) : teaserData.year && teaserData.year.top + teaserData.year.flat > 0 ? (
                  // 本月 0 天不劝退：说从这个月起 12 个月里有几天、最近的在哪个月（第三轮 D-02）
                  <>{y}年{m}月{month === todayStr.slice(0, 7) ? '余下的日子' /* 第八轮 X3-1（k12） */ : ''}没有宜{doLabel(event)}的好日子；{fromThis(month)}有好日子 <b>{tidy(teaserData.year.top)}</b> 天{teaserData.year.flat > 0 && `，另有 ${teaserData.year.flat} 天可以考虑`}{yearFirst(teaserData.year)}。</>
                ) : (
                  // 第五轮 D-28：一天都没有时直说没有，不写「很少」
                  <>按几部古书合看，{fromThis(month)}没有宜{doLabel(event)}的日子，可以开通后看看原因和相对好一点的日子。</>
                )}
                {/* D-0022 第 30 点（D-21）：免费遇到 0 天，可以翻到下个月看那一句预告 */}
                {teaserData.top === 0 && month < MAX_MONTH && <> <button type="button" className="alm-teaser-day" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月的预告 ›</button></>}
                {/* 第四轮 F-04：没填「我家」时说清还没按你家算；B-07：按哪一处算的写出来 */}
                {/* 第六轮 F-56（D-0023 第 16 点）：丧事不卡人，免费也列本月和下个月能用的日子 */}
                {teaserData.sang?.length ? <span className="alm-teaser-sang">本月和下个月能用的日子：{teaserData.sang.slice(0, 12).map((d, i) => <span key={d}>{i ? '、' : ''}<button type="button" className="alm-teaser-day" onClick={() => showDay(d)}>{md(d)}</button></span>)}{teaserData.sang.length > 12 ? ` 等 ${teaserData.sang.length} 天` : ''}（每天的等级和理由开通会员看）。</span> : null}
                {previewClock && teaserData.best && <small>{tidy([md(teaserData.best.date), " · ", previewClock])}</small>}
                <small>{/* 第六轮 E-12：「分享人是按他家的情况挑的」上面分享卡已说，这里不再说；E-16、E-19：链接里的孩子没有生日，不说「和会员看到的一样」 */}{tidy(kid ? `已按${kidName}的出生年算。` : kidGz ? `下面按链接里孩子的生肖（${kidName}）算；这里不知道孩子的生日，${KID_EVENTS.has(event) ? `${kidMark}前的日子也算在内；` : ''}你自己家的孩子，在「我家」填了生日再看。` : KID_EVENTS.has(event) ? (needKid && !snap && teaserData.top + teaserData.flat > 0 ? '' /* fix16 D-17：上一句「宝宝哪天出生？」已说要在「我家」加孩子的生日 */ : '还没填孩子的生日：这件事按孩子的出生年看，在「我家」加一个孩子就能算。') : COUPLE_EVENTS.has(event) && couple ? `已按${couple.bride && couple.groom ? '双方' : couple.groom ? `男方属${animalOf(couple.groom)}` : `女方属${animalOf(couple.bride!)}`}的生肖算${couple.bride && couple.groom ? '' : `（${couple.groom ? '女方' : '男方'}生肖没选）`}。` : zang || wangGz /* 第七轮 R7（k23）：丧事看的是过世的人，不说「已按蔡小姐的出生年算」 */ ? (wangGz ? `已按过世的人的出生年${fen && !FEN_NO_EV.has(event) ? '、坟的坐山' : ''}算。` : `还没按过世的人的生日${fen || FEN_NO_EV.has(event) ? '' : '、坟的坐山'}算：填了，结果可能会变。`) : zhu ? (needsHouse(event) ? `已按${placeLabel || '你家'}的情况算。` : `已按${jia.single ? (zhu.who?.[0] ?? '你') : zhu.nv ? /* fix16 B2-08b（r6·y3）：写是哪两位，不写「你家大人」 */ (zhu.who?.join('、') ?? '你家大人') : zhu.who?.[0] ?? '你'}${!jia.single && zhu.gz && !zhu.nv && zhu.who?.[0] ? `（属${animalOf(zhu.gz[1])}）` : ''}的出生年算${FOR_WHO.has(event) && otherGz ? '；要按另一位算，点上面「为谁办」' : '（这件事日子好坏只看人）'}。`) : event === 'dinghun' ? '还没按双方生肖算：在上面选好男女双方的生肖，会避开冲刑双方的日子，结果可能会变。' : zang ? '还没按过世的人的生日、坟的坐山算：填了，结果可能会变。' : FOR_WHO.has(event) && whoAsk && unpicked ? '还没按人算：在上面「为谁办」选是谁去办，会避开冲他生肖的日子，结果可能会变。' /* 回归新发现 7 */ : jia.kids?.length && !leadBirth(jia) ? `「我家」只填了孩子；${eventLabel(event)}这类大人的事，填上大人的生日才按你家算，结果可能会变。` : '通用预告。填「我家」生日可按生肖重算。')}</small>
              </p>
            )}
            {/* 第五轮 M-09（k22）：断网时预告取不到，说一声，不悄悄不见 */}
            {!teaserData && teaser.error && teaserKey && teaserNet && <p className="alm-wait">{tidy(/400 range/.test(String((teaser.error as Error)?.message)) ? '暂时查不到这个月的预告。请核对设备日期和办事地时区。' /* fix15 T26（w8）：不说「超出 1901–2099」 */ : <>{errText(teaser.error, '本月选日预告')}<button type="button" onClick={teaser.retry}>重试</button></>)}</p>}
            {/* D-0021 第 26 点（D-11）：丧葬类不放价格大卡，只放一行；其余锁卡写清会员多看到什么（D-12、D-17） */}
            {SANG.has(event) ? (
              <p className="alm-src">想看每天的依据、哪几天合适，可以<button type="button" className="dj-inline" onClick={() => openAccount('join')}>开通会员</button>。{TRIAL_NOTE}</p>
            ) : (
              <details className="pick-benefits" onToggle={({ currentTarget }) => {
                /* D56：320 宽点开后「开通会员」落在底栏下面，看不到；露出来（和「我家」点开的做法一样） */
                const go = currentTarget.open && currentTarget.querySelector('.alm-lock button');
                const bar = document.querySelector('.app-tabbar')?.getBoundingClientRect().top || innerHeight;
                if (go && go.getBoundingClientRect().bottom > bar) go.scrollIntoView?.({ block: 'center', behavior: scrollBehavior() });
              }}>
                <summary>{tidy("会员可看逐日等级、依据和时辰")}</summary>
                <AlmanacLock title={kidGz || KID_EVENTS.has(event) ? '逐日比较' : `为${eventLabel(event)}选日子：开通会员还能看`} text={kidGz || KID_EVENTS.has(event)
                  ? `每日等级和古书依据；${kid ? '孩子与候选日的冲合' : linkGz ? '按链接里孩子的生肖看冲合' : '填好生日后看孩子与各日的冲合'}；推荐时辰。${!snap && !needKid && teaserData?.best && teaserData.best.tier !== '平' ? '本月首选和简评免费' : '月历、每日宜忌和选日预告免费'}。`
                  : `本月逐日等级和古书依据；推荐时辰和全年候选；${jia.single ? '按你的出生年' : '按你家每个人的出生年'}看冲合${jia.noHouse || !needsHouse(event) ? '' : '，也看房子朝向'}。月历、每日宜忌和选日预告免费。`} />
              </details>
            )}
          </>
        )}
        {/* 婚嫁：合婚的忌年忌月写在顶部（D-0019 第 6 条）；中性信息块、默认收起成一行（第三轮 F-27） */}
        {/* 合婚提示收进上面「怎么挑……」的折叠里（第五轮 F-12）；男命禁婚年等只管结婚当天（第四轮 F-67：挂在订婚、安床页顶上让人以为也不行） */}
        {!hunNote && event === 'jiaqu' && yearWarn.map((w) => <p key={w} className="alm-infoline">{tidy(w)}</p>)}
        {zang && zangRuns.length > 0 && <ZangYearNote runs={zangRuns} fen={fen} label={eventLabel(event)} />}
        {directionPeriods.length > 0 && zhu?.shan ? (
          <div className="alm-infoline alm-yeardown" role="note">
            <p>{tidy([<b>{tidy(["本月", eventLabel(event), "降一等："])}</b>, placeLabel, "大门朝", menXiang(zhu.shan).dir, "，不同日期受影响的原因不同。"])}</p>
            {directionPeriods.map(t => <p key={t}>{tidy(t)}</p>)}
          </div>
        ) : !zang && yearDown.length > 0 && <YearDownNote items={yearDown} span={ydSpan} label={eventLabel(event)} single={jia.single} owners={owners} place={zang ? '' : placeLabel} shan={zang ? zhu?.fen : zhu?.shan} grave={zang} blocked={shanBlock?.length ? shanBlock : undefined} />}
        {/* 第五轮 F-44：还没进入那一年，下一年整年降一等的先说 */}
        {!zang && !yearDown.length && !shanBlock?.length && eventReady && eventData.data!.nextYearDown && <YearDownNote items={eventData.data!.nextYearDown.why} next={eventData.data!.nextYearDown.year} label={eventLabel(event)} single={jia.single} owners={owners} place={zang ? '' : placeLabel} shan={zang ? zhu?.fen : zhu?.shan} grave={zang} />}
        {/* 第五轮 F-86：太岁冲生肖整年都在，只在顶上说一次，不在每天重复 */}
        {taisui.length > 0 && <p className="alm-infoline">{tidy([taisui.map((t) => plainXz(t, jia.single, false, owners)).join('；'), "。"])}</p>}
        {/* 第四轮 B-15、F-05：只列「为谁办」选的那个孩子，和日历用同一个孩子 */}
        {(event === 'titai' || event === 'manyue') && <ManyueLines kids={kid ? [kid] : jia.kids} hint={member && !!linkGz} event={event} member={member} free={entitlement === 'free'} today={todayStr} onPick={showDay} />}
        {toast && <p className="alm-toast-inline" role="status">{tidy(toast)}</p>}
      </div>

      <div className="alm-calwrap">
        <div className="alm-cal" ref={calRef}>
          <div className="alm-calhead">
            <button type="button" className="alm-nav" onClick={() => goMonth(shiftMonth(month, -1))} disabled={month <= MIN_MONTH} aria-label="上个月">‹</button>
            <div className="alm-ym">
              <span className="alm-ymsel" data-l={`${y}年${y === years[0] && years[1] - y > 1 ? '（最早能查）' : y === years[years.length - 1] && y - years[years.length - 2] > 1 ? '（最晚能查）' : ''}`}>
              <select value={y} onChange={(e) => goMonth(`${e.target.value}-${String(m).padStart(2, '0')}`)} aria-label="年">
                {/* 头尾两年写明是最早／最晚能查的（第四轮 L-02：「1901年、2016年」像误放）；第五轮 L-29：不再插「⋯」，像能选的项 */}
                {years.map((yy, k) => (
                  <option key={yy} value={yy}>{yy}年{k === 0 && years[1] - yy > 1 ? '（最早能查）' : k === years.length - 1 && yy - years[k - 1] > 1 ? '（最晚能查）' : ''}</option>
                ))}
              </select>
              </span>
              <span className="alm-ymsel" data-l={`${m}月`}>
              <select value={m} onChange={(e) => goMonth(`${y}-${String(Number(e.target.value)).padStart(2, '0')}`)} aria-label="月">
                {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1} disabled={((k) => k < MIN_MONTH || k > MAX_MONTH)(`${y}-${String(i + 1).padStart(2, '0')}`)}>{i + 1}月</option>)}
              </select>
              </span>
            </div>
            <button type="button" className="alm-nav" onClick={() => goMonth(shiftMonth(month, 1))} disabled={month >= MAX_MONTH} aria-label="下个月">›</button>
            <button type="button" className="alm-today-btn" onClick={() => goDate(todayStr)} disabled={selected === todayStr}>今天</button>
          </div>
          <p className={`alm-calnote ${eventReady && !good.length ? 'is-empty' : ''}`} role="status" tabIndex={-1}>
            {/* 第六轮 F-05、F-26、F-27（D-0023 第 12 点）：考试、看病、签约、出行这类日子定死的事，第一句先说照常去 */}
            {marking && member && eventReady && FIXED_DAY.has(event) && event !== 'kaoshi' /* 通读 C47：考试的「钟点对方定、这里挑出门」页头已说，不再说两遍 */ && <b className="alm-fixed-lead">{tidy(event === 'qiuyi' ? '看病听医院安排，不必择时。' : CHUXING_LEAD /* D-0024 第 11 点；D-0035 F45：签约也照出行说（签约多数能自己挑） */)}</b>}
            {!marking ? (
              needCouple ? '选好新人的生肖（只知道一方也行），日历上就标出婚嫁吉日' : '点日期看那天的宜忌。绿点是黄道日（老黄历里的好日子），红点是百事忌（什么事都不宜）'
            ) : !member ? (
              <>
                <span className="pick-narrow-hint">点日期看宜忌，再点已选日期看详情</span>
                <span className="pick-wide-hint">点日期，在右侧看当天的宜忌</span>
              </>
            ) : !eventReady ? (
              // 第五轮 M-05：日历也没取到时只在日历上说一次，不再两句、两个重试
              eventData.error ? (monthFail ? <>日历取到后再为{eventLabel(event)}择日</> : evNet && !(gridNet && calNet) ? <>{errText(eventData.error, '择日')}{retryBtn}</> : <>连上网后自动标出。</>) : <>正在为{eventLabel(event)}择日…</>
            ) : filteredEmpty ? (
              <>本月没有符合筛选的候选日{restOnly && !restIn ? '（这个月还没有点选能办的日子）' : ''}。<button type="button" onClick={() => { changeWeekend(false); setPtAvoid(false); setRestOnly(false); }}>取消筛选</button></>
            ) : good.length ? (
              // 第五轮 F-98：只有满月落在这个月才说「满月之后」；F-11：「平」也能办；F-79：0 天时指到全年
              <>
                本月{wkOnly ? wkWord : ''}{manyueFrom && manyueFrom > todayStr && manyueFrom.slice(0, 7) === month ? '满月之后' : ''}{top ? <>宜{doLabel(event)}的好日子 <b>{tidy(top)}</b> 天</> : <>没有宜{doLabel(event)}的好日子</> /* 2026-12-17：不写「好日子 0 天」 */}{flat > 0 && <>，{top ? '另有' : '有'} {flat} 天<span className="alm-nw">可以考虑</span><span className="alm-calnote-ping">{tidy('（「平」也能办，只是几部书说法不一或另有小不利）')}</span></>}
                {/* 第七轮 N2（x4 k9）：手机第一屏就写出本月最好的一天（和免费预告同一说法），点了跳过去；按远近排的不说「最好」 */}
                {todayLate && !good.some((d) => d.date === todayStr) && <>（今天本来可以，但白天的时辰已过，不算在内）</>}
                {calBest && <>；{KID_EVENTS.has(event) && !kid ? '还没填宝宝生日，先看' : guiyueDay(rank.best[0].cautions) ? '等级最好的是' : '最好的一天是'}<span className="alm-nw"><button type="button" className="dj-inline alm-calnote-best" onClick={() => showDay(rank.best[0].date)}>{md(rank.best[0].date)}</button>，{tierOf(rank.best[0])}{guiyueDay(rank.best[0].cautions) ? '（农历七月）' : '' /* 第八轮 R8 */}{noHours.length > 0 && rank.best.length <= 1 ? '；' /* 分号跟在不折行的一段里，不落到下一行行首 */ : ''}</span>{rank.best.length > 1 ? `（并列的还有 ${rank.best.length - 1} 天）` : ''}</>}
                {/* 第七轮 x18：点了店铺后整天从候选里消失的，说清为什么 */}
                {/* 第七轮 x6（fix14 K4）：日历标「平」、只在清早夜里能用的日子，不列进候选，也说一句 */}
                {/* 前面手机上「另有 N 天可以考虑」后面的说明是隐藏的，这里若用括号，读着像在解释那 N 天（2 个日期对「1 天」）；改成另起一句 */}
                {noHours.length > 0 && <span className="alm-calnote-nohour">{tidy([`${calBest && rank.best.length <= 1 ? '' : '；'}${shopHour(event) && placeName ? `按「${placeName}」大门朝向排时辰，` : ''}`, ...noHours.flatMap((d, k) => [k ? '、' : '', <span key={d.date} className="alm-nw">{`${Number(d.date.slice(5, 7))}月${Number(d.date.slice(8))}日`}</span>]) /* 第九轮 U2（ios17-9）：日期不拆成「1｜月5日」 */, '白天没有能用的时辰，不列'] /* 第八轮 X2-2：不说「只算平」，读着不像被另眼看待 */)}</span>}
                {/* 第六轮 F-87：全年列表在页面最下方不好找，这里一直给一个入口 */}
                {/* 第六轮 L-01：手机上没有底部浮条，跳到候选的入口放这里 */}
                {/* U-3：手机上这几颗排成一行（flex），「按日期列表查看」也并进来，不单占一行（日历下面那颗手机上藏起） */}
                <span className="alm-calnote-acts">
                <span className="alm-calnote-go"><button type="button" className="dj-inline" onClick={() => listRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })}>看候选 ↓</button></span>
                {top ? <button type="button" className="dj-inline" onClick={openYear}>看全年可办的日子 ↓</button> : <button type="button" onClick={openYear}>看全年可办的日子 ↓</button> /* 第九轮 X11（ios17pm-7）：两处同一说法 */}
                <span className="alm-calnote-go"><button type="button" className="pick-layout-m" aria-pressed={listView} onClick={() => setListView(!listView)}><span className="alm-nw">{listView ? '换回月历' : '换成列表'}</span></button></span>
                </span>
                {sujiAlt && <><br />这个月能办的日子都碰上俗忌：{sujiSay}。想避开的，往后最近的好日子是<button type="button" onClick={() => goDate(sujiAlt)}>{Number(sujiAlt.slice(0, 4)) !== y ? `${sujiAlt.slice(0, 4)}年` : ''}{md(sujiAlt)} ›</button>{sujiMid.length > 0 && `（更早的${sujiMid.map((d) => `${Number(d.date.slice(5, 7))}月${Number(d.date.slice(8))}日（${tierOf(d)}，逢${(sujiNames(d.cautions)[0] ?? '俗忌').replace(/（.*?）/g, '')}）`).join('、')}也能办，介意俗忌的才往后）` /* 第九轮 X9（v4-B3） */}</>}
              </>
            ) : month < todayStr.slice(0, 7) ? (
              // 2026-12-14（交互自查）：整个月已经过去的，不说「本月剩下的日子没有…」
              <>{y}年{m}月已经过去了，要办的请看往后的日子。<button type="button" onClick={() => goMonth(todayStr.slice(0, 7))}>回到本月 ›</button></>
            ) : manyueLater ? (
              <>
                {kidName}{kidMark}在 {md(manyueLater)}，{kidMark}前的日子不推荐
                <button type="button" onClick={() => goMonth(manyueLater.slice(0, 7))}>看{Number(manyueLater.slice(5, 7))}月 ›</button>
              </>
            ) : kidPast ? (
              // 第六轮回归 F-98：满月酒、剃胎头只看满月后 30 天（D-0023 第 15 点），过了这段的月份不说「最近的好日子是本月某天」
              <>{kidName}{eventLabel(event)}一般在{kidFrom === manyueFrom || kidFrom === bairiFrom ? kidMark : '那天'}后 {KID_SPAN} 天内办（{[kidFrom!, shiftDay(kidFrom!, KID_SPAN)].map((x) => `${Number(x.slice(5, 7))}月${Number(x.slice(8))}日`).join('到')}），这个月已过了这段时间；{event === 'manyue' && bairi?.startsWith(month) ? `百日（${Number(bairi.slice(5, 7))}月${Number(bairi.slice(8))}日）在这个月，日历上标了「百日」；办百日宴在上面选「百日宴」（古书没有百日，按满月酒的判定看）` : '还想这个月办的，点日历上的日子看等级'}</>
            ) : goodPast ? (
              // 第四轮 F-10（k4）：不是「都已过去」，是剩下的日子都不合适
              <>
                {/* fix16 B1-12：看的是还没到的月份（好日子没有过去的），不说「剩下的」；能办的几天是时段里没有能用的时辰 */}
                {eventData.data!.days.some((d) => isGood(d) && d.date < from) ? `本月剩下的日子没有宜${doLabel(event)}的了${zhu ? `（已按${jiaWord}的情况算）` : ''}${todayLate ? '；今天本来可以，但白天的时辰已过' : ''}` : `本月没有宜${doLabel(event)}的日子${((xs) => (xs.length ? `（${xs.join('；')}）` : ''))([zhu ? `已按${jiaWord}的情况算` : '', eventData.data!.days.some((d) => isGood(d) && d.date >= from && noHourDay(d)) ? `几部书说能办的那几天，${doLabel(event)}的时段里都没有能用的时辰` : ''].filter(Boolean))}`}
                {nextGood ? <>{gapSay}，<span className="alm-nw">{nextWord /* 2026-12-15：按钮自成一行，前面这几个字不拆，末行不只剩「子是」 */}</span><button type="button" onClick={() => goDate(nextGood)}>{nextYr(nextGood)}{ngMd(nextGood)} ›</button>{flatBtn}{zang && nextGood.slice(0, 7) > shiftMonth(month, 5) ? <span className="alm-teaser-sang">{ZANCUO}</span> : '' /* 第八轮第二轮 pick#12（x20-B2）：好日子已过的月份也说暂厝 */}</> : month < MAX_MONTH && <button type="button" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月 ›</button>}
              </>
            ) : (
              <>
                {/* 第六轮 F-05、F-26（D-0023 第 12 点）：日子定死的事第一句先说照常去 */}
                本月没有宜{doLabel(event)}的日子{monthSha}
                {/* 第五轮 A-08：补标点；丧事不把半年以后的日子当「最近」，说暂厝、调兼向 */}
                {/* 第六轮 F-83：子山这类整年都犯的，说清今年、下一年各犯什么，和出日课同一个最早日期，并给做法 */}
                  {nextGood && zang && nextGood.slice(0, 7) > shiftMonth(month, 5) && zangYearWhy && !zangRuns.length /* 第八轮 R9-2：上面「坟背靠的方向整年的讲究」已说 */ ? `，${say(zangYearWhy)}` /* 第八轮 T3.8：和页顶同说「差一些」 */ : ''}{shaRest /* 第八轮 R9-1（k23） */}
                {nextGood ? <>{gapSay}，<button type="button" onClick={() => goDate(nextGood)}>{zang && nextGood.slice(0, 7) > shiftMonth(month, 5) ? `按${FEN_ZUO}算，最早要到` : '最近是'}{nextYr(nextGood)}{ngMd(nextGood)} ›</button>{flatBtn}{/* fix16 F-09a：按钮占满一行时「。」掉到下一行行首；这句另起一段、句号放句尾 */}{zang && nextGood.slice(0, 7) > shiftMonth(month, 5) ? <span className="alm-teaser-sang">{ZANCUO}</span> : ''}</> : yearNearKey ? (smDrop ? `，到${ng0!.slice(0, 4)}年${Number(ng0!.slice(5, 7))}月起的 12 个月也都逢上马杀日或别的忌` : '，往后 12 个月也没有合适的日子') /* 第二十轮 H1：服务器没给（或给的那天逢上马杀日）时是在 12 个月里找的 */ : '，往后三年也没有合适的日子'}
                {livingWhy && <span className="alm-teaser-sang">{livingWhy}</span>}
                {month < MAX_MONTH && <button type="button" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月 ›</button>}
                {event === 'jiaqu' && month < MAX_MONTH && <button type="button" onClick={() => { changeWeekend(true); openYear(); }}>看全年{wkWord}</button>}
              </>
            )}
          </p>
          {eventReady && (allGood.length > 0 || wkOnly) && (
            <div className="alm-year-wk">
              <button type="button" aria-pressed={wkOnly} onClick={(e) => changeWeekend(!wkOnly, e.currentTarget)}>{wkOnly ? '✓ ' : ''}筛选{wkWord}候选</button>
              {wkOnly && <small>{tidy("只筛选推荐和候选日，月历仍显示整月。")}</small>}
            </div>
          )}
          {least && (
            // 第四轮 F-66：先说整年的忌让这个月哪天都不好，再给相对最不坏的一天和时辰
            <p className="alm-why-note alm-least">
              {FIXED_DAY.has(event) ? '日子还没定、能自己挑的：' : '实在要这个月办的话，'}{least.year ? `${zang ? '这座坟' : placeLabel || '你家'}今年犯了整年的忌（${least.year}），这个月都不太好；` : ''}{tuiZang.length ? '离今天最近、退一步可用的是' : '凶得最轻的是'}
              <button type="button" data-lv={tierOf(least.d)} onClick={() => goDate(least.d.date)}>{md(least.d.date).replace(/）$/, `，${tierOf(least.d)}）`)}</button>
              {/* 第五轮 F-89：退一步的日子碰上春节、假日，写出来 */}
              {/^正月初[一二三四五六七]$/.test(least.d.lunarLabel) ? `（${least.d.lunarLabel}，春节假期，工人多半放假）` : hol(least.d.date) && !hol(least.d.date)!.work ? `（${hol(least.d.date)!.name}放假）` : ''}
              {leastHour ? `，时辰挑${leastHour.zhi}时（${leastHour.range}）` : ''}
              {/* 第六轮 F-05：日子定死的事凶神名不放第一屏（点日子看详情） */}
              {tidy(least.why && !FIXED_DAY.has(event) ? `；这天的不利：${least.why}。` : '。', 1)}
            </p>
          )}
          {shanBlock?.length && zhu?.shan ? (
            <p className="alm-why-note alm-shan-block">
              {placeLabel || '你家'}大门朝{menXiang(zhu.shan).dir}。按古法，房子坐的那一方（大门背后）今年逢{shanBlock.map((x) => `「${x}」（${SHA_PLAIN[x] ?? '当年凶神占了这一方'}）`).join('、')}，一整年都不宜{event === 'dongtu' || event === 'xiuzao' ? '' : `${eventLabel(event)}、`}破土、动土、盖房这类事{nextGood ? '，上面已列出往后最近的好日子' : ''}{tidy('。只搬进去住、不动工的不受影响；楼房里面装修看「室内装修」，也不受这一条影响。急着动工的，可以看下面「一定要这个月办」相对最不坏的一天，最好再请师傅看。')}
            </p>
          ) : null}
          {outside && <p className="pick-outside" role="status">手选的{md(selected!)}不在筛选结果内，仍可查看。
            {good[0] && <button type="button" onClick={() => showDay(good[0].date)}>改看{md(good[0].date)}</button>}
          </p>}
          <button type="button" className="pick-layout" aria-pressed={listView} onClick={() => setListView(!listView)}>{listView ? '看整月日历' : '按日期列表查看'}</button>
          <div className={`alm-grid ${listView ? 'as-list' : ''} ${marking ? 'is-marking' : ''}${SANG.has(event) ? ' is-sang' : ''} ${(fetchedSame || monthData.error) && (!marking || !member || eventReady) ? '' : 'is-loading'}`} role="group" aria-label="日历：方向键换一天，回车选定" aria-busy={!fetchedSame && !monthData.error} onPointerDown={() => { keyboardDay.current = ''; }} onKeyDown={(e) => {
            // 方向键在日历里挪（第三轮 L-10：每天一个 Tab 停顿、不支持方向键）；Tab 只停在一个日子上
            const current = (e.target as HTMLElement).closest<HTMLButtonElement>('.alm-cell')?.dataset.date;
            const step = listView && /^Arrow(Up|Down)$/.test(e.key) ? (e.key === 'ArrowUp' ? -1 : 1) : calStep(e.key);
            if (!current || !step || !sameMonth) return;
            e.preventDefault();
            const next = shiftDay(current, step);
            if (next < MIN_DAY || next > MAX_DAY) return;
            keyboardDay.current = next;
            if (next.startsWith(month)) {
              e.currentTarget.querySelector<HTMLButtonElement>(`[data-date="${next}"]`)?.focus();
              revealKeyboardDay();
            } else {
              focusDay.current = next;
              goMonth(next.slice(0, 7));
            }
          }}>
            {/* 未取得服务器月历时，明确本机能显示的内容。 */}
            {(!sameMonth || offCells) && (calNet || (slowMonth === monthKey && !monthData.error)) && <p role="status" className="alm-wait alm-grid-wait">{tidy(monthData.error ? <>{errText(monthData.error, marking && member && eventData.error ? '日历和择日' : '日历')}{localCalendar ? '农历、节气照画，吉凶等连上网再标。' : '可先选公历日期。'}{retryBtn}</> : `正在查 ${m} 月的${event === 'all' ? '黄历' : eventLabel(event) + '日期'}…`)}</p>}
            {'一二三四五六日'.split('').map((w, i) => <span key={w} className={`alm-wk ${i >= 5 ? 'is-weekend' : ''}`}>{w}</span>)}
            {/* 第五轮 M-20：取不到这个月时不留上个月的格子（标题已是新月份，格子还是旧数字） */}
            {!monthFail && cells.map((c) => {
              // 已经过去的日子淡显、不标吉凶（AI 用户 n4；第三轮 F-17：没选事、没填生肖时也淡显）
              // 还没出生的日子也不标吉凶（第四轮 F-37）
              // 满月酒、剃胎头：满月前的日子灰掉、标「还没满月」（D-0021 第 15 点，F-05）；格子里写「未满月」（第五轮 F-105：四个字在手机上挤成一串），读屏仍念「还没满月」
              const early = !!kidFrom && c.date >= todayStr && c.date < kidFrom;
              const dingDay = c.date === dingShift;
              const past = c.date < todayStr || (!!bornOn && c.date < bornOn) || early;
              const lv = c.judged && !past ? tierOf(c.judged) : undefined;
              const h = hol(c.date); // 月头月尾借来的日子也标（第四轮 O-09：12 月页上 1 月 1 日没标「休」）
              const ok = !!c.judged && !past && isGood(c.judged);
              // fix14 K12 补（k23）：清明、冬至、初一十五这类按节令照常办的日子，不盖凶章、不画 ✕，印「节令」（等级照存，点开看另外择日的等级）
              const jie = !!lv && !ok && !past && !!c.judged && !!fixedDay(c.judged.cautions);
              // 第五轮 F-14：填了「我家」升、降了一等的，格子角上标 ↑↓
              const mv = lv && zhu ? jiaMove(c.judged!) : 0;
              const cls = [
                'alm-cell',
                c.inMonth ? '' : 'is-out',
                past ? 'is-past' : '',
                c.weekend ? 'is-weekend' : '',
                c.date === todayStr ? 'is-today' : '',
                c.date === selected ? 'is-sel' : '',
                lv === '上吉' ? 'lv-top' : ok ? 'lv-yi' : jie ? '' : lv === '大凶' ? 'lv-ji lv-dx' : lv ? 'lv-ji' : '',
              ].join(' ');
              return (
                <button key={c.date} data-date={c.date} type="button" className={cls} disabled={c.date > MAX_DAY || c.date < MIN_DAY} tabIndex={c.date === tabDate ? 0 : -1} onClick={(e) => c.date === selected && (e.detail > 0 || !keyboardMonth.current) ? showDay(c.date) : goDate(c.date)} aria-description={`${c.date.slice(0, 4)}年${Number(c.date.slice(5, 7))}月${c.day}日 星期${WEEK[weekday(c.date)]}${lv ? (jie ? ` 节令，照习俗当天办（另外择日的：${lv}）` : ` ${lv}${mv ? `（${moveWhy(c.judged!)}）` : ''}`) : ''}${h ? ` ${holMod!.holidayLine(h, holRegion as HolidayRegion)}` : ''}${early ? (event === 'bairi' ? ' 还没到百日' : ' 还没满月') : past ? ' 已过' : dingDay ? ' 满月逢丁，按古书前移一日' : c.date === bairi ? ` ${kidName}百日` : ''}${c.date === todayStr ? ' 今天' : ''}`} aria-pressed={c.date === selected} aria-current={c.date === todayStr ? 'date' : undefined} title={h ? (h.work ? '调休上班' : `${h.name}（放假）`) : undefined}>
                  {/* 第六轮 R-07：只在部分州放的，「休」画虚框，图例写明 */}
                  {h && <i className={`alm-hol${h.work ? ' is-work' : ''}${holMod?.partialHoliday(h) ? ' is-part' : ''}`} aria-hidden="true">{h.work ? '班' : '休'}</i>}
                  {marking && mv !== 0 && <i className={`alm-mv ${mv > 0 ? 'is-up' : 'is-down'}`} aria-hidden="true">{mv > 0 ? '↑' : '↓'}</i>}
                  <b>{c.day}<span className="sr">日</span></b>
                  {c.date === todayStr && <span className="pick-now" aria-hidden="true">今</span>}
                  {listView && <span>周{WEEK[weekday(c.date)]}</span>}
                  {/* 第六轮 O-08：选了标哪里的假日，当地的节日（圣诞节等）没有中式节日、节气时也写进格子，和元旦一视同仁 */}
                  <small data-three={early || dingDay || undefined} className={early ? 'is-early' : c.subKind ? `is-${c.subKind}` : westHol(h) ? 'is-fest' : ''}>{tidy(early ? (event === 'bairi' ? '未百日' : '未满月') : dingDay ? '逢丁移' /* 第十轮回归 g1：四个字比格子宽，和「未满月」一样三个字 */ : c.date === bairi ? '百日' : !c.subKind && westHol(h) ? holMod!.holidayShort(h!) : c.sub)}</small>
                  {listView && lv ? <span>{jie ? '节令' : lv}</span> : marking && lv ? ok ? <em className="seal" data-lv={lv}>{lv}</em> : jie ? <em className="seal" data-lv="平" aria-hidden="true">节令</em> : <em className="seal-x" aria-hidden="true">✕</em> : !marking && !past && <i className={c.baishi ? 'dot is-ji' : c.huangdao ? 'dot is-yi' : 'dot'} />}
                </button>
              );
            })}
          </div>
          {marking && !member && selected && selected.startsWith(month) && (
            <button type="button" className="pick-day-details" onClick={() => showDay(selected)}>
              {md(selected)}<span className="alm-nw">{!selEarly && previewTier ? '看宜忌' : '看通用宜忌'} <span aria-hidden="true">↓</span></span>
            </button>
          )}
          <div className={`alm-legend${SANG.has(event) ? ' is-sang' : ''}`}>
            {marking && member ? (
              <>
                {/* 五个等级一行五格：上面是格子里的样子，下面一个词（凶日没有记号，只把日期印灰） */}
                <span className="alm-legend-tiers">
                  <span><em className="seal-key is-top">上吉</em>最好</span>
                  <span><em className="seal-key" data-lv="次吉">次吉</em>可以办</span>
                  <span><em className="seal-key" data-lv="平">平</em>可考虑</span>
                  <span><em className="seal-x-key is-num" aria-hidden="true">15</em>凶<small className="sr">：日期印成灰色</small></span>
                  <span><em className="seal-x-key is-dx">✕</em>大凶</span>
                </span>
                {cells.some((c) => c.judged && c.date >= todayStr && !isGood(c.judged) && fixedDay(c.judged.cautions)) && <span><em className="seal-key" data-lv="平">节令</em>按节令照习俗当天办（点开看另外择日的等级）</span>}
                {zhu && cells.some((c) => c.judged && c.date >= todayStr && jiaMove(c.judged)) && <span><i className="alm-mv-key"><b className="is-up">↑</b><b className="is-down">↓</b></i>因{jiaWord}的情况变好、变差的日子（点日子看原因）</span>}
              </>
            ) : (
              <>
                <span><i className="dot is-yi" />黄道</span>
                <span><i className="dot is-ji" />百事忌</span>
                <span><i className="sq-today" />今天</span>
              </>
            )}
            {holRegion && holMod && <span><i className="alm-hol-key">休</i>{REGION_NAME[holRegion]}假日</span>}
            {holRegion && holMod && cells.some((c) => { const h = hol(c.date); return !!h && holMod.partialHoliday(h); }) && <span><i className="alm-hol-key is-part">休</i>虚框的只在部分州放</span>}
            {holRegion === 'cn' && holMod && <span><i className="alm-hol-key is-work">班</i>调休上班</span>}
          </div>
          <p className="alm-hol-pick">
            {/* 胶囊按钮，和全站一样（第四轮 L-36：原生下拉） */}
            <span className="alm-hol-btns" role="group" aria-label="日历标假日">
              <span>日历标假日</span>
              {([['', '不标'], ['cn', '中国大陆'], ['hk', '中国香港'], ['tw', '中国台湾'], ['sg', '新加坡'], ['my', '马来西亚'], ['us', '美国（联邦）'], ['ca', '加拿大（联邦）']] as [HolidayRegion | '', string][]).map(([v, t]) => (
                <button key={v} type="button" aria-pressed={holRegion === v} onClick={() => { setHolRegion(v); writeLocal('huangli.holiday', v); }}>{t}</button>
              ))}
            </span>
            {holRegion && holMod && (y < holMod.FIRST_YEAR ? <small>{tidy([y, "年的假日没有收录（从 ", holMod.FIRST_YEAR, " 年起）。"])}</small> : holMod.isGuessYear(y, holRegion) ? <small>{tidy(holRegion === 'cn' || holRegion === 'hk' ? `${y}年的放假安排官方还没公布，只标法定的节日${holRegion === 'cn' ? '，调休上班没标' : '，逢星期日的补假没标'}。` : y < holMod.listedFrom(holRegion as 'tw' | 'sg' | 'my') ? `${y}年${REGION_NAME[holRegion]}的假日没有收录。` : holRegion === 'tw' ? `${y}年台湾的办公日历表官方还没公告，假日没有标。` : `${y}年${REGION_NAME[holRegion]}的公众假期官方还没公布，假日没有标。`)}</small> : null)}
          </p>
        </div>

        {/* 第五轮 F-30：没填宝宝生日时，说清这是通用结论，满月前的日子也算在内 */}
        {/* 第六轮 E-18：从满月酒、剃胎头的分享链接进来（链接里只有孩子的生肖、没有生日），会员这边也说清最吉卡没按满月日算 */}
        {eventReady && !needKid && KID_EVENTS.has(event) && !kid && rank.best.length > 0 && <p className="alm-why-note">{tidy(linkGz ? `这里不知道链接里孩子的生日：下面「最吉」和列表没按宝宝的${event === 'bairi' ? '百日' : '满月日'}算，还没${event === 'bairi' ? '到百日' : '满月'}的日子也算在内；分享的那一天看上面「有人分享给你的日子」。` : `还没填宝宝的生日：下面是不论宝宝生日的通用结论，还没${event === 'bairi' ? '到百日' : '满月'}的日子也算在内；在上面「我家」填了生日，就只从${kidMark}那天起挑。`)}</p>}
        {event === 'titou' && manyueFrom && <p className="alm-why-note">{tidy([kidName, "还没满月（满月是", dayLabel(manyueFrom), "）：满月第一次剃头看", <a className="dj-inline" href={`#/pick?e=titai&m=${manyueFrom.slice(0, 7)}`}>「剃胎头」</a>, "；这里从满月起排，满月前的日子灰掉、不推荐。"])}</p>}
        {/* 第八轮 D15-11（m3）：「加孩子的生日」上面「我家」卡已说，这里只说怎么挑，不说第三遍 */}
        {eventReady && needKid && <p className="alm-why-note alm-needkid">{tidy('满月酒、剃胎头从满月那天起挑，百日宴从出生第 100 天起挑，按离那天近的排，最多看到那天后 30 天；日历上标的是不论宝宝生日的通用等级。')}</p>}
        {eventReady && !filteredEmpty && !needKid && <RankCard rank={rank} near={urgent ? urgentNear : undefined} label={eventLabel(event)} scope={wkOnly ? `本月${wkWord}` : '本月'} onPick={showDay} owners={owners} single={jia.single} foldWorst gentle={zang} jiaWord={jiaWord} heed={rankHeed} fixed={FIXED_DAY.has(event)} say={(t: string, d: string) => yearCut(bjLocal(t, d))} />}

        {eventReady && (allGood.length > 0 || filtering) && (
          <div className="alm-list" ref={listRef} id="candidates">
            {/* 第五轮 F-111：只看周末时写剩几天；A-17：和上方、底栏同一口径 */}
            <h3>{filtering ? `${y}年${m}月 · ${doLabel(event)} · ${good.length} 天符合筛选` : <>{top ? `${y}年${m}月宜${doLabel(event)}的日子` : `${y}年${m}月可以考虑的日子`}<small>{tidy(top ? `${flat ? `好日子 ${top} 天，另 ${flat} 天可考虑` : `共 ${good.length} 天`}${/* fix14 K20 补（k18）：按远近排的照实说 */ kidRank ? (flat ? `，从${kidMark}那天起好日子在前，各按日子先后` : `，从${kidMark}那天起按日子先后排`) : urgent ? '，按日子先后排' : '，好的在前'}` : `共 ${good.length} 天，都有些不足`)}</small></>}</h3>
            <p className="alm-year-wk">
              <button type="button" aria-pressed={wkOnly} onClick={(e) => changeWeekend(!wkOnly, e.currentTarget)}>{wkOnly ? '✓ ' : ''}只看{wkWord}</button>
              {ptAsk && <button type="button" aria-pressed={ptAvoid} onClick={(e) => { hold(e.currentTarget); setPtAvoid(!ptAvoid); if (ptAvoid && !selected) setAutoPick('month'); }}>{ptAvoid ? '✓ ' : ''}合伙人也避开</button>}
              {ptAsk && ptAvoid && <small>{tidy(["已隐去冲合伙人的 ", allGood.filter((d) => partnerOf(d.ganzhi).length).length, " 天（只是不列，等级不变）"])}</small>}
              {URGENT_SANG.has(event as EventId) && <button type="button" aria-pressed={sangBest} onClick={(e) => (hold(e.currentTarget), setSangBest(!sangBest))}>{sangBest ? '✓ 不急，按最好的排' : '不急，按最好的排'}</button>}
              {urgent && rank.best[0] && !tierBest.has(rank.best[0].date) && <small>{tidy("星标里，「最好」看等级，「优先考虑」看日期远近，有其他选择时也会避开俗忌和冲过世者生肖的日子。")}</small>}
              {wkOnly && <small>{tidy(wkNote)}</small>}
              {/* D-0035 F48：只看我点选的日子（排班、轮休）；点选只存在这台设备上 */}
              <button type="button" aria-pressed={restOnly} onClick={(e) => { hold(e.currentTarget); setRestOnly(!restOnly); }}>{restOnly ? '✓ ' : ''}只看我点选的日子{restIn ? `（本月 ${restIn} 天）` : ''}</button>
              {selected?.startsWith(month) && <button type="button" aria-pressed={restDays.includes(selected)} onClick={(e) => { hold(e.currentTarget); toggleRest(selected); }}>{restDays.includes(selected) ? `✓ 已点选${dayLabel(selected)}` : `点选${dayLabel(selected)}（我这天能办）`}</button>}
              {restOnly && <small>{tidy(wkOnly ? '' : '排班、轮休的，先在日历上点一天，再点「点选这天」，把能办的日子一天天加进来；只存在这台设备上，等级不变。')}{restOnly && !good.length ? tidy(wkNote) : ''}</small>}
            </p>
            <ul>
              {good.map((f) => (
                <li key={f.date}>
                  <button type="button" className={f.date === selected ? 'on' : ''} aria-pressed={f.date === selected} onClick={() => showDay(f.date)}>
                    <span className="d"><b>{tidy(Number(f.date.slice(8)))}</b><small>{tidy(`周${WEEK[weekday(f.date)]}`)}</small></span>
                    <span className="t">
                      {/* 第五轮 F-01：交节以后才能用的，不再说「很好」 */}
                      {/* 2026-12-17：同一等级只在第一行说「可以办，比上吉差一点」，后面的行看右边标签 */}
                      {(lateOf(f) || good.findIndex((g) => tierOf(g) === tierOf(f) && !lateOf(g)) === good.indexOf(f)) && <b className="v">{tidy(lateOf(f) ? `${tierOf(f)}，但${lateOf(f)}` : verdictOf(f))}</b>}
                      {/* 第五轮 A-44：「但另有不利」写出是什么；F-13：杨公忌加一句白话；F-26：台湾连假的周末不写成节日本身 */}
                      <small>{tidy(["农历", f.lunarLabel, " · ", f.ganzhi, "日", f.zonghe && !/^说到的 \d+ 部古书都说可以$/.test(plainBooks(f.zonghe, tierOf(f))) /* 2026-12-17：等级已说明，一行行「都说可以」不再重复 */ && <><span className="sr"> · </span><span className="alm-row">{tidy(yearCut(oneBook(f.zonghe, plainBooks(f.zonghe, tierOf(f))).replace(/另有不利$/, downWhy(f.zonghe, { single: jia.single, owners, ji: f.ji }) || '另有不利')), 6)}</span></>/* 书的票数另起一行：原来接在干支后用「·」连着，窄屏折行时「·」落在行首或行尾 */, f.zonghe?.why.some((w) => w.startsWith('杨公忌日，降一等')) && <b className="is-ygj">{tidy([" · ", noDownFix(f)('杨公忌日（老说法里一年十几个不宜办大事的日子），已降一等')])}</b>, hol(f.date) && ` · ${holText(f.date, hol(f.date)!, holRegion === 'tw')}`])}</small>
                      {/* fix16 B3-15（k6）：上一行已写「只有北京时间X（当地…）以后能用」的，这一行不再把钟点说一遍 */}
                      {jiaojieOf(f.date) && <small className="is-jj">{tidy(/北京时间/.test(lateOf(f)) ? jiaojieOf(f.date).replace(/^(?:当地\d+月\d+日\d+时\d+分（[^）]*）|(前一天)?北京时间\d+时\d+分(（[^）]*）)?)/, '那时') : jiaojieOf(f.date), 6)}</small>}
                      {/* 第五轮 F-04、F-06：鬼月、中元、正月初一，归忌、往亡，列表上就标 */}
                      {[fewTag(f), ...dayTags(f)].some(Boolean) && <small className="is-jj">{tidy([fewTag(f), ...dayTags(f)].filter(Boolean).join(' · '))}</small>}
                      {f.date === dingShift && <small className="is-jj">{tidy("满月逢丁，按古书前移一日")}</small>}
                      {/* 第六轮 A-19：按我家升降了等的，列表也写出原因，和日历箭头、详情同一件事 */}
                      {zhu && moveWhy(f) && !(f.zonghe && seenNorm([downWhy(f.zonghe, { single: jia.single, owners, ji: f.ji })])(moveWhy(f).replace(/，[升降]了一等$/, ''))) /* 2026-12-17：上一行已说的原因不再说一遍 */ && <small className="is-jj">{tidy(yearCut(moveWhy(f)), 6)}</small>}
                      {/* fix16 B1-05：选中的那天详情里说、最好那天最吉卡说，列表不再说一遍 */}{xph(f).length > 0 && f.date !== selected && !rank.best.some((b) => b.date === f.date) && <small className="is-jj">{tidy(xphLine(xph(f)).replace(/^这天/, '').replace('（只提醒，不改等级）', '（只提醒）'), 6)}</small>}
                      {/* D-0022 第 5 点：冲到家里另一位（不主事的），列表上直接标，不降等 */}
                      {minorHit(f.ganzhi).filter((h) => h.nv).map((h) => <small key={h.name} className="is-jj">{tidy([h.zheng ? '正冲' : '冲', h.name, "（属", animalOf(chongZhi(f.ganzhi)), "，留意即可）"])}</small>)}
                      {partnerOf(f.ganzhi).length > 0 && <small className="is-jj">{tidy([partnerOf(f.ganzhi).some((p) => p.zheng) ? '正冲' : '冲', partnerOf(f.ganzhi).map((p) => partnerLabel(p.name)).join('、'), "（属", animalOf(chongZhi(f.ganzhi)), partnerOf(f.ganzhi).some((p) => p.zheng) ? '，要一起出面的另挑）' : "，留意即可）" /* 补做2（n3-R3）：和卡头「正冲……要一起出面的，可以另挑日子」同一说法 */])}</small>}
                      {minorHit(f.ganzhi).filter((h) => !h.nv).map((h) => <small key={h.name} className="is-jj">{tidy([h.zheng ? '正冲' : '冲', h.name, "（属", animalOf(chongZhi(f.ganzhi)), "，留意即可）"])}</small>)}
                      {/* 第五轮 C-27：候选里有今天、已到傍晚，白天的时辰都过了 */}
                      {f.date === todayStr && hourNow >= 17 && <small className="is-jj">{tidy(["今天已到", hourNow >= 21 ? '夜里' : '傍晚', "，白天的时辰都过了"])}</small>}
                    </span>
                    <span className="seals">
                      {/* 第四轮 A-31、第五轮 F-72（D-0022）：「最吉」只配上吉；次吉的最好一天写「本月最好」（第六轮 A-32 未改，维持按等级叫） */}
                      {tierBest.has(f.date) && tierOf(f) !== '平' && !guiyueDay(f.cautions) /* 第八轮 R8：鬼月的不标「最吉」「本月最好」 */ ? <em className="seal is-best">{tierOf(f) === '上吉' ? '最吉' : filtering ? '筛选内最好' : '本月最好'}</em> : bestDates.has(f.date) && rank.byDate && <em className="seal is-best">{urgent ? urgentRank.tag : '最近能用'}</em>}
                      <em className={`seal ${tierOf(f) === '上吉' ? 'is-top' : ''}`} data-lv={tierOf(f)}>{tierOf(f)}</em>
                      {minnanJi(f.cautions) && <><span className="sr"> · </span><small className="alm-minnan">闽台通书另有忌</small></>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {/* 1.25.0（D-0021 第 5 点，F-48）：葬事这个月一天都没有时，丧事不能等——给不算整年那几条时不凶、最好的几天（等级不变） */}
        {tuiZang.length > 0 && (() => {
          const tui = tuiZang;
          // fix16 D-23：除夕、大年初一、辰日这类俗忌下葬的日子挪到后面（D-0023 第 11 点），列表不按先后时说一句
          const moved = tui.some((d, i) => i > 0 && d.date < tui[0].date);
          return (
            <div className="alm-list" id="alm-tui">
              <h3>丧事不能等：本月退一步可用的几天</h3>
              <p className="alm-why-note">{tidy(["这个月一天都没有，原因是", FEN_ZUO, "整年犯的那几条（", [...new Set(tui.flatMap((d) => d.zonghe!.unYear!.why))].map((w) => yearWhyPlain(w, true).replace(/^坟背靠的方向（坐山）/, '')).join('；'), "）。下面是不算这几条时不凶、离今天最近的几天", moved ? `（${tui.filter((d) => d.date < tui[0].date).map((d) => `${Number(d.date.slice(8))}日${chongWang(d) ? '冲过世的人的生肖' : `是${sujiNames(d.cautions)[0] ?? '民间忌下葬的日子'}`}`).join('、')}，有别的日子时排在后面）` : '', "，实际等级仍是凶，是退一步的选择；可以先请师傅看能不能调整兼向，调不了的民间常先暂厝，请和师傅商量。"])}</p>
              <ul>
                {tui.map((f) => (
                  <li key={f.date}>
                    <button type="button" onClick={() => showDay(f.date)}>
                      <span className="d"><b>{tidy(Number(f.date.slice(8)))}</b><small>{tidy(`周${WEEK[weekday(f.date)]}`)}</small></span>
                      {/* 第五轮 F-35：印章写实际等级，「不算这几条时」放小字，免得一眼看成上吉 */}
                      <span className="t"><b className="v">{tidy(["实际：", tierOf(f), "（不算这几条时", f.zonghe!.unYear!.tier, "）"])}</b><small>{tidy(["农历", f.lunarLabel, " · ", f.ganzhi, "日"])}</small></span>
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
        {marking && member && (eventReady || !!yearFrom) && <YearList start={yearFrom ?? (month > todayStr.slice(0, 7) ? month : todayStr.slice(0, 7))} open={!!yearFrom} onOpen={(o) => setYearFrom(o ? yearFrom ?? (month > todayStr.slice(0, 7) ? month : todayStr.slice(0, 7)) : null)} event={event as EventId} label={eventLabel(event)} couple={couple} zhu={zhu} today={from} onPick={showDay} hol={holRegion && holMod ? hol : undefined} tw={holRegion === 'tw'} place={usesShan && zhu?.shan ? placeLabel : ''} weekend={wkOnly} setWeekend={changeWeekend} until={(event === 'manyue' || event === 'titai') && kid ? shiftDay(kid.birth, 99) : undefined} fix={smFix} />}
      </div>

      <div className="alm-side" ref={sideRef} tabIndex={-1} aria-label={selected ? md(selected) : undefined}>
        {event === 'titou' && !manyueFrom && selected && <p className="alm-why-note">宝宝第一次理发？<a className="dj-inline" href={`#/pick?e=titai&m=${month}`}>看剃胎头的日子 ›</a></p>}
        {outside && <p className="pick-outside">{tidy(["正在查看手选的", md(selected!), "，不在筛选结果内。"])}</p>}
        {selected ? (
          <>
            {/* 第四轮 B-22：为孩子办时，「按我家」那一行也按孩子；丧葬类不列喜事的「另外适合」（F-49） */}
            {/* 第五轮 B-39：为孩子办不列「按宝宝另算」一长串和宝宝无关的；冲到家里谁照样提醒。B-27：订婚按别的新人看时不夹「我家」 */}
            {/* 第五轮 F-46：为谁办选了一位大人，只提醒冲不冲这一位；F-94：丧葬把通用宜忌折起来；室内装修不看房子朝向，「按我家另算」不带朝向 */}
            {/* 第五轮 F-60：免费婚嫁选了生肖，点到冲新人的日子也提醒；第六轮 A-37：放在日卡最上面，不用滚过彭祖、九星 */}
            {!member && couple && (event === 'jiaqu' || event === 'dinghun') && [couple.groom && isChong(dayZhi(selected), couple.groom) && `新郎（属${animalOf(couple.groom)}）`, couple.bride && isChong(dayZhi(selected), couple.bride) && `新娘（属${animalOf(couple.bride)}）`].filter(Boolean).map((w) => <p key={String(w)} className="alm-state is-error">{tidy(["这天冲", w, "的生肖，", event === 'jiaqu' ? '婚嫁' : '订婚', "不选这天。"])}</p>)}
            {/* 第七轮 R5（n1）：满月前的日子（日历标「未满月」）不说这件事「可以办」：先说还没满月、从哪天起挑，下面只给通用宜忌，不出这件事的等级与依据 */}
            {selEarly && <p className="alm-state is-error" role="alert">{kidName}还没{event === 'bairi' ? '到百日' : '满月'}（{kidMark}是{dayLabel(manyueFrom ?? bairiFrom!)}{dingShift ? `，逢丁前一天${dayLabel(dingShift)}也可以剃` : ''}），{eventLabel(event)}从{dayLabel(kidFrom!)}起挑，这天不办。下面是这天不论办什么事的通用宜忌。<button type="button" className="dj-inline" onClick={() => goDate(kidFrom!)}>看{dayLabel(kidFrom!)} ›</button></p>}
            {detailClock && <p className="alm-src">{tidy([marking && entitlement === 'free' && !previewTier && !selEarly && <b>通用宜忌 · </b>, "办事地时区 · ", detailClock])}</p>}
            <AlmanacLeaf date={selected} eventLookup={selEarly ? undefined : eventLookup()} judged={selEarly ? null : selJudged} hol={hol(selected) ? holMod!.holidayLine(hol(selected)!, holRegion as HolidayRegion) : undefined} event={selEarly ? 'all' : event} chongEv={selEarly && event !== 'all' ? event : undefined} member={member} free={entitlement === 'free'} freeWg={selEarly ? undefined : teaserData?.best?.date === selected ? teaserData.best.wg : freeDayWg} freeTier={selEarly ? undefined : previewTier} zhu={event === 'jiaqu' || zang || kidGz || (event === 'dinghun' && couple && !ownCouple) ? null : placeName ? (NO_SHAN.has(event as EventId) && placeZhu ? { ...placeZhu, shan: undefined } : placeZhu) : undefined /* fix15 T12（k21）：按某一处另算不随这页的事换主事人（安床页原来按丈夫、搬家页按妻子，同一天宜栏两样） */ /* 第二次回归新发现 6：「按我家另算」和今日页同一来源（zhuFor(我家)），不再只按为谁办的那一个人、不再去掉房子朝向 */} yiTier={yiTier} placeName={placeName} owners={owners} only={FOR_WHO.has(event) && whoAsk && !kid ? [adultNames[whoIdx === -2 ? 1 : 0]] : foreignCouple ? [] : undefined} foldYiji={zang} jiaWord={jiaWord} leads={leads} onJia={() => { const d = document.querySelector<HTMLDetailsElement>('details.alm-jia'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }} />
            {/* 第五轮 F-67：搬家当天要安床的，直接去看安床 */}
            {bedLink && <p className="alm-src">{tidy([bedLink, tidy('；入宅、安床想一起排，可以在「日课单」做入宅日课。')])}</p>}
            {/* 「我家」勾了家有孕妇：动土、安床这类动房子的事提醒胎神方位（第四轮 H-29；D-0021 第 23 点）；第五轮 F-17：室内装修也提醒 */}
            {(house || event === 'zhuangxiu') && event !== 'all' && expecting(jia) && <TaishenNote date={selected} event={event} due={jiaDue(jia, todayStr)} ganzhi={(selJudged ?? byDate.get(selected))?.ganzhi} />}
            {!selEarly && <DayDetail topSaid={topSet} xph={xph} shangma={ageRules.data?.shangmaSay(event, livingBirth, selected) ?? ''} previewTier={previewTier} landingHs={snap && snapOk && snap.date === selected && snap.event === event ? snap.hs : undefined} leads={leads} whoNote={whoNote} chongSaid={!!(snap && snapOpen && snap.date === selected && snap.event === event && snapLeaf?.date === snap.date && snapLeaf.chong)} shop={placeHit?.shop ? placeName : undefined} date={selected} event={event} couple={couple} zhu={zhu} member={member} judged={selJudged} lockShown={event !== 'all' && entitlement === 'free'} checking={entitlement === 'checking'} entError={entitlement === 'error'} placeName={placeName} owners={owners} whoLine={whoLine} who={whoToken} jiaWord={jiaWord} share={{ jiaWord: shareWord, owners: shareOwners, who: COUPLE_EVENTS.has(event) ? COUPLE_WHO /* 第六轮 E-10：婚嫁分享不带「我家」名字，叫新郎、新娘 */ : pageWho && { 男: pageWho.男 === '你' ? '我' : pageWho.男, 女: pageWho.女 === '你' ? '我' : pageWho.女 } /* 第九轮 K1：分享和页面同一叫法（我家称呼「你」写「我」） */, small: FOR_WHO.has(event) /* 第八轮 S3④：出行冲到家里人（妻子）也点名，同今日分享 */, xph: selJudged ? xph(selJudged) : [], taishen: (house || event === 'zhuangxiu') && event !== 'all' && expecting(jia), grave: zang, kid: !!kidGz, fam: /* 第七轮 N3（y2）：为孩子办的按孩子说，一个人的也不写成「和我」 */ kidGz ? '孩子' : jia.single ? fam : zang ? (wangGz ? '过世的人' : '主祭的人') : '家里人' }} win={hourWindow(event, !!placeHit?.shop)} door={shopHour(event) ? (placeName ? `推荐时辰按「${placeName}」的大门朝向排` : placeAsk ? '推荐时辰没有按大门朝向排（没选店铺）' : undefined /* 第八轮 X2-4 */) : undefined} />}
          </>
        ) : filteredEmpty ? (
          <p className="alm-empty-detail">{tidy(["本月没有符合筛选的日期，请换个月份或取消筛选。", bedLink])}</p>
        ) : autoPick ? (
          // 断网时上面已说「网络断了」，这里不再写「正在找」（第四轮 M-08）
          !(eventData.error || monthData.error) && <p className="alm-wait">{tidy("正在找这个月的候选日…")}</p>
        ) : (
          // 第五轮 F-25：横幅标题已改，不再指名；F-84：直接给最近的那天
          <p className="alm-empty-detail">{/* 2026-12-16 小白通读：最近的好日子日历上面已给，这里只说下一步 */}{tidy("点日历上哪一天，就看哪一天为什么不合适。") /* 2026-12-17：「本月没有宜X的日子」日历上面已说 */}</p>
        )}
      </div>

      {/* 2026-12-16 小白通读：几部书怎么计票是给内行看的，折起来；外面只留一句 */}
      <details className="alm-foot">
        <summary>{tidy("结论依据哪几部古书（点开看）")}</summary>
        {tidy('依据《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》《董公选择日要览》《历学会通》，再加《剋择讲义》（查每件事的大忌、俗忌），共八部古书综合来看。别的通书（如《象吉通书》）说法可能不同。月份按节气分，从立春那天起算正月。择日是传统民俗，只供参考。')}
      </details>

      {showBar && (
        <div className={`alm-bar${away ? ' is-away' : ''}`} role="region" aria-label="候选日">
          {waitingMember ? (
            <span>正在确认会员资格…</span>
          ) : (
            <>
              {/* 第五轮 L-11：窄屏大字只截前面的事名，天数一直看得见 */}
              <span>
                {/* fix16 B1-13：月份只写一次（以前「1月宜婚嫁：」「1月」两段并存）；大字只收起「宜某事」 */}{m}月<i className="alm-bar-what">{top ? '宜' : ''}{doLabel(event)}</i>{top ? <> <b>{tidy(top)}</b> 天</> : <b className="is-zero">没有好日子</b> /* 2026-12-17：不写「0 天」 */}{flat > 0 && <small>{tidy(`（${top ? '另' : '有'} ${flat} 天可考虑）`)}</small>}
              </span>
              {good.length > 0 ? (
                <button type="button" onClick={() => listRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })}>看候选 ↓</button>
              ) : filteredEmpty ? (
                <button type="button" onClick={() => { changeWeekend(false); setPtAvoid(false); setRestOnly(false); }}>取消筛选</button>
              ) : zang && tuiYiBu(ahead, true).length ? (
                // 第六轮 F-40：丧事不能等，0 天时浮条不跳到两年后（绿色像好消息），指到下面「退一步」
                <button type="button" className="is-flat" onClick={() => document.getElementById('alm-tui')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })}>退一步：最近 {md(tuiYiBu(ahead, true)[0].date)}（{tierOf(tuiYiBu(ahead, true)[0])}）↓</button>
              ) : (
                // 第五轮 L-33：下个月也是 0 天时「看下个月」没用，直接到最近有好日子的那天
                nextGood ? <button type="button" onClick={() => goDate(nextGood)} aria-label={`${nextWord}${nextGood.slice(0, 4)}年${md(nextGood)}`}>最近 {nextYr(nextGood)}{Number(nextGood.slice(5, 7))}月{Number(nextGood.slice(8))}日{ngTag(nextGood) && `（${ngTag(nextGood).slice(1)}）`} ›</button> : month < MAX_MONTH && <button type="button" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月 ›</button>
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
const oneHead = (xs: string[]) => {
  const h = /^(坟背靠的方向（坐山）|房子坐的那一方（大门背后）)/.exec(xs[0] ?? '')?.[1];
  return h && xs.length > 1 && xs.every((x) => x.startsWith(h)) ? `${h}${xs.map((x) => x.slice(h.length)).join('；')}` : xs.join('；');
};
const yearWhyPlain = (w: string, grave = false) => (w.startsWith('房子') ? plainXz(w, false, grave).replace(YEAR_TAIL_RE, '') : hunPlain(w.replace(/，降一等$/, '')));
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
function YearDownNote({ items, label, single, owners, place, shan, blocked, grave = false, next, span }: { items: string[]; label: string; single?: boolean; owners: Record<string, string>; place: string; shan?: string; blocked?: string[]; grave?: boolean; next?: number; span?: { from: string; to: string; first: string; last: string } }) {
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
        <p>{tidy([<b>{tidy(["从 ", next, " 年立春（约 2 月 4 日）起整年降一等："])}</b>, lines.join('；').replace(/今年/g, `${next} 年`), gloss, "。到时候", label, "本来是「平」的日子会降成「凶」，可选的日子可能减少；想赶在这之前办的，立春前的日子不受影响。", jin ? `${JIN_KE_SAY}。` : '' /* 第八轮 X2-1（k4）：原来两段说同一件事 */])}</p>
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
        <p>{tidy([<b>{tidy([md(span.from).replace(/（.*/, ''), "至", md(span.to).replace(/（.*/, ''), "降一等："])}</b>, lines.join('；'), gloss, "。"])}</p>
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
    .map((l) => (!/(还有几条旧讲究说这天不太好|另有 ?\d+ ?条旧书讲究说这天不宜)（/.test(l.text) ? l : { ...l, text: l.text.replace(/（([^（）]+)）/, (_a, inner: string) => { const had = inner.endsWith('等'); const xs = inner.replace(/等$/, '').split('、').filter((n) => { const m = /^(\S)宿值日$/.exec(n); return !(m && told(m[1], l)); }); return xs.length ? `（${xs.join('、')}${had ? '等' : ''}）` : ''; }) }));
};
/** 整月没有可办的日子时，相对最不坏的一天（未过去的日子按综合排序取第一）与它犯的几条（第三轮 F-09：只列一条会和「整年不宜」打架）。
 *  extra：整年的原因（岁破、三煞、年运克、婚凶年），放在最前。 */
export function leastBad(ahead: Judged[], opts: { owners?: Record<string, string>; single?: boolean; year?: string[]; grave?: boolean } = {}): { d: Judged; why: string; year: string } | null {
  const d = [...ahead].sort(compareZonghe)[0];
  if (!d) return null;
  const xz = [...(d.zonghe?.xz?.veto ?? []), ...(d.zonghe?.xz?.minor ?? [])].filter((x) => !YEAR_DOWN(x)).map((x) => plainXz(x, opts.single, opts.grave, opts.owners));
  const hun = (d.zonghe?.why ?? []).slice(1).filter((w) => /，(不宜|降一等)$/.test(w) && !YEAR_DOWN(w)).map((w) => (w.startsWith('《剋择讲义》') ? kzShort(w).replace(/，(不宜|降一等)$/, '') /* 第八轮 X4-9（x12） */ : hunPlain(w.replace(/，(不宜|降一等)$/, ''))));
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

/** 全年可办的日子（D-0019 第 6 条）：从这个月起 12 个月，按日期列出；可只看周末，点一天跳到那个月。展开时才去取。 */
/** hol：标了假日时，「只看周末」改成「只看周末和假日」，调休上班的周末不算（第三轮 F-05）。 */
/** today：从这天起列（满月前、晚上的今天不列，第四轮 F-05、F-33）；weekend 与本月列表同一个开关（F-31）。 */
/** until：只列到这一天（满月酒、剃胎头到百日，第五轮 F-57）；tw：标的是台湾假日（连假的周末另写，F-26）。 */
function YearList({ start, open, onOpen, event, label, couple, zhu, today, onPick, hol, tw = false, place, weekend, setWeekend, until, fix = (ds) => ds }: { fix?: (ds: Judged[]) => Judged[]; start: string; open: boolean; onOpen: (open: boolean) => void; event: EventId; label: string; couple?: Couple; zhu?: Zhu; today: string; onPick: (d: string) => void; hol?: HolOf; tw?: boolean; place?: string; weekend: boolean; setWeekend: (v: boolean, el?: Element) => void; until?: string }) {
  // 2099 年那几个月往后不满 12 个月：照实说几个月
  const n = monthsFrom(start);
  const span = n === 1 ? '这个月' : `这 ${n} 个月`;
  const key = open ? `${start}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const r = useRemote<YearAnswer>(key, () => fetchYear(start, event, couple, zhu));
  // 第二次回归新发现 4（1.27.0 第 14 条）：这件事的时段里没有能用时辰的，不进「可以考虑」（等级不变）
  const all = r.dataKey === key && r.data ? fix(r.data.days).filter((d) => isGood(d) && d.date >= today && (!until || d.date <= until) && !noHourDay(d)) : null;
  // 第五轮 F-01、F-04、F-06：交节以后才能用、鬼月中元、归忌往亡，全年列表也标
  const rowV = (d: Judged) => (lateOf(d) ? `${tierOf(d)}，但${lateOf(d)}` : verdictOf(d));
  // 2026-12-17：同一等级的说法只在第一行出现，后面的行看右边标签
  const firstV = (xs: Judged[], d: Judged, k: number) => (lateOf(d) || xs.findIndex((x) => tierOf(x) === tierOf(d) && !lateOf(x)) === k ? rowV(d) : '');
  // 第八轮 U2④：分隔的「·」跟前一段走（前面不断行空格），不落在行尾
  const rowNote = (d: Judged) => [fewTag(d), ...dayTags(d)].filter(Boolean).join(' · ') || undefined; // 第八轮第二轮 pick#17
  const isWk = (d: string) => weekday(d) === 0 || weekday(d) === 6;
  const isFree = (d: string) => { const h = hol?.(d); return h ? !h.work : isWk(d); };
  const wkWord = hol ? '周末和假日' : '周末';
  const days = all?.filter((d) => !weekend || isFree(d.date)) ?? [];
  const row = (d: { date: string; lunarLabel?: string }, v: string, tier: string, note?: string) => (
    <li key={d.date}>
      <button type="button" onClick={() => onPick(d.date)}>
        <span className="d"><b>{tidy([Number(d.date.slice(5, 7)), "/", Number(d.date.slice(8))])}</b><small>{tidy(`周${WEEK[weekday(d.date)]}`)}</small></span>
        <span className="t">
          {v && <b className="v">{tidy(v)}</b>}
          <small>{tidy(`${d.date.slice(0, 4)}年${d.lunarLabel ? ` · 农历${d.lunarLabel}` : ''}${hol?.(d.date) ? ` · ${holText(d.date, hol(d.date)!, tw)}` : ''}${note ? ` · ${note}` : ''}`)}</small>
        </span>
        <span className="seals"><em className={`seal ${tier === '上吉' ? 'is-top' : ''}`} data-lv={tier}>{tier}</em></span>
      </button>
    </li>
  );
  const top = days.filter((d) => tierOf(d) !== '平');
  const flat = days.filter((d) => tierOf(d) === '平');
  const hidden = all ? all.length - days.length : 0;
  const allFlat = all?.filter((d) => tierOf(d) === '平').length ?? 0;
  // 整年降级时，不算那一条的周末（只作参考，实际等级没变；第三轮 F-10）
  const relief = r.dataKey === key ? (r.data?.relief?.days ?? []).filter((d) => d.date >= today && isWk(d.date)) : [];
  // 婚嫁一个周末都没有时：列出只因一项降等才不能办的周末，写明犯了哪一条（只作展示，1.23.0 F-06）
  // 第四轮 F-28：上面「不算整年那一条」已列过的周末不再列一遍
  const downOne = all && !all.some((d) => isWk(d.date)) && r.dataKey === key ? (r.data?.downOne ?? []).filter((d) => d.date >= today && !relief.some((x) => x.date === d.date)) : [];
  // 1.25.0（D-0021 第 4、5 点）：12 个月一天都没有时，退一步的几天（只犯整年一条、其余都吉；葬事是不算那几条时不凶的最好几天）
  const tui = r.dataKey === key ? fix(r.data?.tuiyibu ?? []).filter((d) => d.date >= today && !d.zonghe?.xz?.veto.some((v) => v.startsWith('上马杀日'))) : [];
  const grave = ZANG_EVENTS.has(event);
  const house = (r.data?.relief?.why ?? []).filter((w) => w.startsWith('房子'));
  const hunW = (r.data?.relief?.why ?? []).filter((w) => !w.startsWith('房子')).map((w) => hunPlain(w.replace(/，降一等$/, '')));
  const reliefWhy = {
    // 第六轮 F-44：不再一长句，写成「这两条：丙午年的「年运克」、丁未年的「阴府太岁」（都是房子坐向和那一年不合）」
    long: [...(house.length ? [`这${house.length > 1 ? `${house.length === 2 ? '两' : house.length}条` : '一条'}：${house.map((w) => { const gz = /（(\S\S)年/.exec(w)?.[1]; const n = /阴府/.test(w) ? '阴府太岁' : /年克/.test(w) ? '年运克' : '整年那一条'; return gz ? `${gz}年的「${n}」` : `「${n}」`; }).join('、')}（都是${grave ? FEN_ZUO : `${place ?? ''}房子的坐向`}和那一年不合${house.some((w) => /阴府/.test(w)) ? '；「阴府太岁」是按坐向和那一年的天干推的整年忌，各书说法不一' : ''}）`] : []), ...hunW].join('；'),
    short: [...house.map((w) => (/阴府/.test(w) ? '阴府太岁' : /年克/.test(w) ? '年运克' : '整年那一条')), ...hunW.map((w) => (/婚凶年/.test(w) ? '婚凶年' : /太岁冲/.test(w) ? '太岁冲新人' : '整年那一条'))].filter((x, i, a) => a.indexOf(x) === i).join('、'),
  };
  const reliefN = house.length + hunW.length;
  return (
    <details className="alm-list alm-year" open={open} onToggle={(e) => e.target === e.currentTarget && e.currentTarget.open !== open && onOpen(e.currentTarget.open)}>
      {/* 第四轮 A-30：写清从哪个月起、按哪一处，和免费预告对得上 */}
      <summary>全年可办{label.replace(/^办/, '')}的日子<small>{until ? `从满月到百日（${Number(until.slice(5, 7))}月${Number(until.slice(8))}日）` : spanText(start)}{place ? `，按${place}` : ''}，<span className="alm-nw"><Shut t="点开看 ›" /></span></small></summary>
      <p className="alm-year-wk">
        <button type="button" aria-pressed={weekend} onClick={(e) => setWeekend(!weekend, e.currentTarget)}>{weekend ? `✓ 只看${wkWord}` : `只看${wkWord}`}</button>
        {weekend && all && hidden > 0 && <small>{tidy(["已隐去 ", hidden, " 个工作日"])}</small>}
      </p>
      {!all ? (
        <p className="alm-wait" role="status">{tidy(r.error ? errText(r.error, '全年的日子') : `正在算${span}…`)}</p>
      ) : (
        <>
          <h3>宜{label}的日子（{top.length}）</h3>
          {top.length ? <ul>{top.map((d, k) => row(d, firstV(top, d, k), tierOf(d), rowNote(d)))}</ul> : <p className="alm-why-note">{tidy([span, "里", weekend ? wkWord : '', "没有次吉以上的日子。"])}</p>}
          {(flat.length > 0 || (weekend && allFlat > 0)) && (
            <>
              <h3>可以考虑（{flat.length}，都有些不足）</h3>
              {flat.length ? <ul>{flat.map((d, k) => row(d, firstV(flat, d, k), tierOf(d), rowNote(d)))}</ul> : <p className="alm-why-note">{tidy([wkWord, "没有可以考虑的日子（工作日里有 ", allFlat, " 天，取消「只看", wkWord, "」可见）。"])}</p>}
            </>
          )}
          {relief.length > 0 && (
            <>
              {/* 第五轮 F-78：标题说人话；F-29：「大门朝 X，房子坐的那一方」只说一次；F-35：印章写实际等级 */}
              <h3>如果不算「{reliefWhy.short}」{reliefN > 1 ? `这${reliefN === 2 ? '两' : reliefN}条` : '这一条'}，这些周末可以考虑（只作参考）</h3>{/* fix16 B3-18（y3）：和下面「如果不算这两条」同一说法、同一条数 */}
              <p className="alm-why-note">{tidy(["下面这些周末只犯了", reliefWhy.long, "，括号里是不算这一条时的结论；要不要办，可以请择日师看。"])}</p>
              <ul>{relief.slice(0, 12).map((d) => row(d, `实际：凶（不算这一条时${d.tier}）`, '凶'))}</ul>
            </>
          )}
          {downOne.length > 0 && (
            <>
              <h3>婚嫁降等后为「凶」的周末</h3>
              <p className="alm-why-note">{tidy(`${span}里没有符合条件的周末。下列日期因婚嫁条件降等，实际等级仍是凶。括号里是未计入这些条件时的等级。`)}</p>
              <ul>{downOne.slice(0, 12).map((d) => row(d, `实际：凶（降等前${d.tier}）`, '凶', d.why.join('；')))}</ul>
            </>
          )}
          {tui.length > 0 && (
            <>
              <h3>{grave ? '丧事不能等：退一步可用的几天' : (event === 'jiaqu' ? '退一步：只犯一条的日子' : '退一步：只犯整年一条的日子')}（等级没有放宽）</h3>
              <p className="alm-why-note">{tidy([grave ? `${span}一天都没有。下面是不算${FEN_ZUO}整年那几条时不凶、离今天最近的几天；可以先请师傅看能不能调整兼向，调不了的民间常先暂厝，请和师傅商量。` : `${span}一天都没有。下面这些日子只犯了整年的一条${event === 'jiaqu' ? '（或对新人、长辈不利的月份一条）' : ''}，其余都吉（右边是不算这一条时的等级）。`, "实际等级仍是凶，这是退一步的选择，办不办请自己斟酌，或请择日师看。"])}</p>
              {/* 1.26.0（D-0022 第 6 点）：婚嫁写明是哪一条、有几部书不讲究 */}
              {/* 第九轮 X11（w6-R3）：丧事写的是「离今天最近的几天」，就按日子先后列（俗忌那天在理由里说） */}
              <ul>{(grave ? [...tui].sort((a, b) => (a.date < b.date ? -1 : 1)) : tui).map((d) => row(d, `实际：${tierOf(d)}（不算这${d.zonghe!.unYear!.why.length > 1 ? '几' : '一'}条时${d.zonghe!.unYear!.tier}）`, tierOf(d), oneHead([...d.zonghe!.unYear!.why.map((w) => `${yearWhyPlain(w, grave)}${hunLax(w) ? `（${hunLax(w)}）` : ''}`), ...(grave && sujiNames(d.cautions)[0] ? [`又逢${sujiNames(d.cautions)[0]}`] : [])])))}</ul>
            </>
          )}
          <FoldEnd />
        </>
      )}
    </details>
  );
}

const DENG_PLAIN: Record<string, string> = { 上: '最轻', 上次: '较轻', 中: '中等', 中次: '偏重', 下: '较重', 下下: '最重' };
/** 「各书怎么说」里的原话：内行简写改成能读的话（第三轮 F-21：「协纪宜忌等第：上次」）。 */
/** 已说过的话：去掉「这天是」「留意：」和标点后比，被包含就算说过（6 个字以上才比）。 */
const seenNorm = (xs: string[]) => {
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
const listBook = (j: Judged) => { const m = [...j.ji, ...j.reasons].map((r) => /（《([^》]+)》）》之列/.exec(r)).find(Boolean); return m ? `《${m[1]}》` : '《玉匣记》'; };

/** 所选那天：先说对所选的事如何，再展开看依据（会员；服务器查会员资格）。 */
/** 胎神占方一句（只作提醒，不影响等级）。 */
/** due：还没出生的孩子（预产期）；event：这件事（fix16 D-21：孕妇专门一句、链典籍；预产期前后一个月提醒，和日课单 dueNear 同一句）。 */
function TaishenNote({ date, event, due, ganzhi }: { date: string; event: string; due?: string; ganzhi?: string }) {
  const z = useRemote<AlmanacZiliao>(`ziliao:${date}`, () => fetchZiliao(date)).data;
  const now = z?.date === date ? z.sections.find((s) => s.id === 'taishen')?.now : undefined;
  const near = dueNear({ due }, event, date);
  // 第八轮 R4-2（x13-B2）：过了预产期，宝宝按期已出生，不再按孕妇说胎神
  if (!pregnantOn(true, date, due)) return <p className="alm-why-note">{tidy(`这天已过预产期（${Number(due!.slice(5, 7))}月${Number(due!.slice(8))}日），按预产期宝宝已出生，孕妇的胎神提醒不再算。${near ? `${near}。` : ''}`)}</p>;
  // 第八轮 R4-1：安床日游神一句只给家有孕妇的（服务器 1.40.0 起不再人人都给）
  const ys = ganzhi ? youshenPreg(ganzhi, event) : '';
  return (
    <>
      {now && <p className="alm-why-note alm-taishen">{tidy([<b>胎神</b>, taishenOnly(now), "你家有孕妇：这些地方、这个方位这天别动土、钉钉子、搬重物（旧时说法，只作提醒）。"])}</p>}
      <p className="alm-why-note">{tidy(["家有孕妇", event === 'banjia' ? '搬家' : event === 'zhuangxiu' ? '装修' : event === 'anchuang' ? '安床' : '动土、装修', "，老讲究不是不能办，而是避开胎神所在的地方；万一动到了，古书另有化解的说法，见", <a className="dj-inline" href="#/dianji/book?b=B050&s=%E8%83%8E%E7%A5%9E">《剋择讲义》胎神 ›</a>, "（旧时说法，只作参考）。"])}</p>
      {ys && <p className="alm-why-note">{tidy(`${ys}。`)}</p>}
      {near && <p className="alm-why-note">{tidy(`${near}。`)}</p>}
    </>
  );
}

/** win：这件事的推荐时段（hourWindow）；door：开业、签约的时辰按哪家店的大门排（D-0021 第 20 点）。 */
/** share：分享用分享人的口吻（第五轮 E-03）；small：考试、理发这类小事，冲煞句不叫人请择日师（E-09）。 */
/** chongSaid：落地页顶上已说了这天冲属×（snapChongLine），详情「留意」不再说第二遍（第三次回归 t2，fx3 照实记录②）。 */
function DayDetail({ topSaid, shangma, date, event, previewTier, couple, zhu, member, judged, lockShown, checking, entError, owners, whoLine, who, jiaWord = '你家', share, win, door, shop, xph, chongSaid, whoNote, leads = [], landingHs }: { topSaid?: Set<string>; shangma?: string; previewTier?: string; landingHs?: string[]; leads?: string[]; whoNote?: string; chongSaid?: boolean; xph?: (d: Judged) => string[]; date: string; event: EventId | 'all'; couple?: Couple; zhu?: Zhu; member: boolean; judged: Judged | null; lockShown: boolean; checking: boolean; entError?: boolean; placeName?: string; owners: Record<string, string>; whoLine?: string; who?: string; jiaWord?: string; share?: { jiaWord: string; owners: Record<string, string>; who?: WhoWords; small: boolean; xph?: string[]; taishen?: boolean; grave?: boolean; kid?: boolean; fam?: string }; win?: string; door?: string; shop?: string }) {
  const ev = event === 'all' || (event === 'jiaqu' && !couple) ? undefined : event;
  const key = member ? `${date}:${ev ?? ''}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const remote = useRemote<AlmanacBasisAnswer>(key, () => fetchBasis(date, ev, couple, zhu));
  const { error, loading } = remote;
  // 不显示上一天的依据：换日期时，取到之前只显示「正在查」。
  const data = loading ? null : remote.data;
  const [jia] = useJia();
  // 第四轮 F-13：大人理发借的是小孩剃头的名单，理由里说明；F-65：「求嗣」说成「求子」
  const borrow = (t: string) => (ev === 'titou' && /小儿剃头/.test(t) ? `${t}（古书只有小孩剃头的名单，大人理发借来看）` : ev === 'qiusi' ? t.replace(/求嗣/g, '求子') : t);
  const j = judged ?? data?.judged ?? null;
  // 第六轮 C-10、u5：下拉选的新人生肖（只选一方也算），冲到的时辰不进推荐、不进分享
  const coupleBan = couple && ev && COUPLE_EVENTS.has(ev) ? chongBan([couple.bride, couple.groom]) : new Set<string>();
  // D-0035 F19（婚嫁 B；R13-4 z15、X7-3）：婚嫁时辰和新郎、新娘相刑、相破、相害的不进推荐（其余事照旧：同级里不犯的排前，hourSay bestHours）
  const xphNew = (h: { notes?: string[]; bad?: string[] }) => !!h.notes?.some((n) => /^刑破害注意：\S时与新(娘|郎)(相刑|相破|相害)/.test(n)) || !!h.bad?.some((b) => /^你家：\S时与新(娘|郎)的生肖相害/.test(b));
  const xphBan = ev === 'jiaqu' && data?.hours ? new Set(data.hours.filter(xphNew).map((h) => h.zhi)) : new Set<string>();
  const ban = new Set([...bannedHours(j?.cautions), ...coupleBan, ...xphBan]);
  // 开席不择时（D-0021 第 17 点）：宴客、满月酒不推荐时辰，只说一行
  const banquet = ev === 'yanke' || ev === 'manyue' || ev === 'bairi';
  const plain = j?.zonghe ? plainZonghe(j.zonghe) : null;
  // 通读 C48：《玉匣记》✕／✓ 那几句（plainYxj）也算已说过，「其他依据」里同一条忌不再列
  const said = j && ev ? seenNorm([plain?.summary ?? '', ...(plain?.good ?? []), ...(plain?.bad ?? []), ...j.ji.map(plainYxj), ...(j.level === '忌' && !j.zonghe?.yes.includes('玉匣记') ? [] : j.reasons.map(plainYxj)), ...detailCautions(j, ev, zhu?.shan, zhu?.who?.[0] === '过世的人').map((c) => c.text)]) : () => false;
  // 这件事的专门名单不是《玉匣记》的（《鳌头》），说法里的书名跟着换（第四轮 A-01）
  // 第六轮 J-07（k18 改坏）：满月酒、宴客的名单「铺筵设席」出自《鳌头》，判语里不带「之列」也要认出来，不挂在《玉匣记》名下
  const sb = (data?.listQuote && /（(《[^》]+》)）$/.exec(data.listQuote.section)?.[1]) || (j ? listBook(j) : '《玉匣记》');
  const bk = (x: string) => (sb === '《玉匣记》' ? x : x.replace(/《玉匣记》/g, sb));
  // 第四轮 B-29：勾了长辈已不在的，分享出去也写明；B-51：男方在前
  const elders = couple ? [couple.noWengGu && '男方父母已不在', couple.noFumu && '女方父母已不在'].filter(Boolean).join('、') : '';
  const coupleLine = couple ? `${[couple.groom && `男方属${animalOf(couple.groom)}`, couple.bride && `女方属${animalOf(couple.bride)}`].filter(Boolean).join('，')}${couple.bride && couple.groom ? '' : `（不知道${couple.groom ? '女方' : '男方'}的生肖，只按一方算）`}${elders ? `（${elders}，不按对长辈不利的月份降等）` : ''}` : undefined;
  // 分享链接带上这一刻的结论，家里人打开先看到它（第三轮 E-01）；好时辰与分享文字、图片同一挑法（第四轮 E-17）；
  // 不看家里情况时的等级不同的，另带 v0（第四轮 E-01：收件人知道是按分享人家里升降的）
  // D-0022 第 33 点（E-11）：链接交服务器签名，收件人打开时核对；签不了（断网、服务器没配密钥）就给不带签名的，对方那边只引导自己查
  // 第 34 点（E-12、E-19）：「要留意」一句也进链接（签在里面），落地页照着显示
  const shareUrl = async (): Promise<string> => {
    if (typeof location === 'undefined') return '';
    const base = shareBase();
    const q = new URLSearchParams();
    if (event !== 'all') q.set('e', event);
    q.set('m', date.slice(0, 7));
    q.set('d', date);
    if (!j || !ev) return `${base}#/pick?${q}`;
    // 和分享文字、图、「按你家挑时辰」同一挑法（第四轮 C-01、E-17）
    const best = bestHours(banquet ? [] : data?.hours ?? [], ban, win);
    const hs = best.fallback ? '' : byClock(best.hours).map((h) => h.zhi).join('');
    // 第六轮 E-09：v0 是不看家里情况（去掉和家里人、房子朝向的配合）时的等级；归忌、杨公忌这类日子本身的降等算在里面，不说成家里的原因
    const v0 = j.zonghe?.xz && tierTrace(j).exact ? tierTrace({ ...j, zonghe: { ...j.zonghe, xz: undefined } }).final : '';
    // 第六轮 E-05：链接只带「要留意」的短码，不带整句（也就不会把分享人的生肖带出去，E-27、P-09）
    const heed = dayShareLines({ ...opts(), judged: j }).heedCodes;
    // 第五轮 P-03（k2）：自己起的处所名（店名、「陈太新屋」之类）不进分享出去的网址；D-0022 第 32 点：孩子只带生肖（「丙午2」→「午2」），不带出生年
    if (couple?.bride) q.set('b', couple.bride);
    if (couple?.groom) q.set('g', couple.groom);
    if (couple?.noWengGu) q.set('wg', '1');
    if (couple?.noFumu) q.set('fm', '1');
    q.set('off', String(workOffset(date)));
    q.set('v', tierOf(j));
    if (v0 && v0 !== tierOf(j)) q.set('v0', v0);
    if (j.zonghe?.xz?.veto.some((x) => x.startsWith('上马杀日'))) q.set('sm', '1'); // 第二十轮 H1：服务器签名时认这一天按生日封顶凶
    if (hs && isGood(j) && ev !== 'qiuyi') q.set('hs', hs); // fix16 B2-09：看病不推时辰，链接也不带
    if (who) q.set('w', /^[甲乙丙丁戊己庚辛壬癸]/.test(who) ? who.slice(1) : who);
    if (heed) q.set('h', heed);
    // fix16 B2-06c：丧事选了坟的坐山才带（落地页据此说「和坟背靠的方向」）；不签名，只影响那一句说法
    if (share?.grave && zhu?.fen && !FEN_NO_EV.has(ev)) q.set('fz', '1');
    // 第八轮 S1（10 人）：按「我家」算了（家里人的出生年，带房子的事还有朝向）就带个标记，等级没变也带——落地页照着说，不再「链接没有注明是否使用了家庭资料」
    // 不签名（canonical 只认 SIGNED_KEYS 与 off）：只影响落地页那一句说法；组 A 若要签，照 off 那样「有才拼接」，旧链接照样核对得上
    if (zhu && (zhu.gz || zhu.nv) && !share?.kid && !share?.grave && !COUPLE_EVENTS.has(ev)) q.set('j', zhu.shan && needsHouse(ev) ? '2' : '1');
    // D-0035 F04 D：带上分享时的规则集版本 r（服务器签进 canonical「有才拼接」），落地页对不上时如实说规则更新过（不在页面上显示版本号）
    q.set('r', RULESET.version);
    const link = q.toString();
    // 同一条链接只签一次；一进这一天就先签好（下面 useEffect），点按钮时不用等网络（iPhone 上复制、系统分享要在点按后马上调）
    const ck = `${link}|${coupleKey(couple)}|${zhuKey(zhu)}`;
    let p = SIGNED.get(ck);
    if (!p) SIGNED.set(ck, (p = signLink(link, couple, zhu).catch(() => (SIGNED.delete(ck), ''))));
    const s = await p;
    return `${base}#/pick?${link}${s ? `&s=${s}` : ''}`;
  };
  useEffect(() => {
    if (member && j && ev && data) void shareUrl();
  }, [member, j, ev, data]); // eslint-disable-line react-hooks/exhaustive-deps
  // 图上加一行字（店名、队名电话等，第四轮 E-07）：记在本机
  // 第九轮 X11（z2-B1）：按事项分开记（换到别的事不带过去），只印在图上，复制文字不带
  const noteKey = `huangli.shareNote.${event}`;
  const readNote = () => { try { return localStorage.getItem(noteKey) ?? ''; } catch { return ''; } };
  const [note, setNote] = useState(readNote);
  useEffect(() => setNote(readNote()), [noteKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const keepNote = (v: string) => { setNote(v); try { if (v) localStorage.setItem(noteKey, v); else localStorage.removeItem(noteKey); } catch { /* 存不了就算了 */ } };
  // 第五轮 E-38：出行、婚嫁、开业的分享带喜神财神方位
  const zl = useRemote<AlmanacZiliao>(ev && (['chuxing', 'jiaqu', 'kaiye'].includes(ev) || share?.taishen) ? `zl:${date}` : null, () => fetchZiliao(date)).data;
  const fang = zl?.date === date && ['chuxing', 'jiaqu', 'kaiye'].includes(ev ?? '') ? zl.sections.find((s) => s.id === 'fangwei')?.now : undefined;
  // 第六轮 E-28：详情上方提醒了胎神的（家有孕妇、动房子的事），分享也带同一句
  // 第七轮 C12：安床、安灶、搬家碰上胎神在床的，分享也带最吉卡那一句
  const tsHeed = share?.taishen && j && ev ? taishenHeed(j.lunarLabel, j.ganzhi, ev) : '';
  const taishen = share?.taishen && zl?.date === date ? `${taishenOnly(zl.sections.find((s) => s.id === 'taishen')?.now ?? '').replace(/[。；，\s]+$/, '')}${tsHeed ? `；${tsHeed}` : ''}` : undefined;
  // 第五轮 B-04、E-09：这天冲到「我家」里谁（长辈、孩子也算）就点名；家里人都核过没冲到的，不再叫人「家里有属×的再看」
  const today = nowClock().day;
  // D-0022 第 32 点：孩子不写名字，写「孩子」
  const kidNames = new Set((jia.kids ?? []).map((k) => k.name || '孩子'));
  // 第八轮 D15-7（u5）：签约、开业这类店里的事不用家里人出面，分享里不提孩子（冲煞一句、相刑相破都不列）
  // 第九轮 DB（k8-R1）：替别人看婚嫁、订婚（选的新人不是「我家」那两位），不点名我家的人（婆婆等）
  const famOff = !!couple && !!ev && COUPLE_EVENTS.has(ev) && !leads.length;
  const kidOff = (n: string) => famOff || (!!ev && BIZ_EV.has(ev) && kidNames.has(n));
  // 第八轮 F37（D-0035 选 a，k18）：为孩子办的事，孩子不点名，大人也写身份（「孩子妈妈（属狗）」），不再一个不点名一个点名
  const [dadN, momN] = jia.single ? ['', ''] : jiaNames(jia);
  const kidRole = (n: string) => (share?.kid && n && n === dadN ? '孩子爸爸' : share?.kid && n && n === momN ? '孩子妈妈' : n);
  // 第六轮 E-32：为孩子办时，冲到的另一个孩子写「家里另一个孩子」，免得和「为孩子（属马）办」读成同一个
  // 第六轮 B-14：开业、签约冲到店铺合伙人也写进分享
  // fix15 T2：婚嫁冲新娘（新郎）已算进等级、升降一句已说，冲煞一句不再把他们列进「只作提醒」，也不带名字
  const hit = j ? [...new Set([...chongFamily(jia, `?${chongZhi(j.ganzhi)}`, today).filter((h) => !leads.includes(h.name) && !kidOff(h.name)).map((h) => (h.name === '你' ? '我' : kidNames.has(h.name) ? (share?.kid ? '家里另一个孩子' : '孩子') : kidRole(h.name))), ...(ev === 'kaiye' || (ev === 'qiyue' && shop) ? chongPartners(jia, `?${chongZhi(j.ganzhi)}`, shop).map((p) => partnerLabel(p.name)) : [])])] : [];
  // fix15 T20：正冲的几位（分享和页面同一句「正冲……古书说最要避开；不主事，留意即可」）
  const zhengHit = j ? chongFamily(jia, `?${chongZhi(j.ganzhi)}`, today, j.ganzhi).filter((h) => h.zheng && !leads.includes(h.name) && !kidOff(h.name)).map((h) => (h.name === '你' ? '我' : kidNames.has(h.name) ? (share?.kid ? '家里另一个孩子' : '孩子') : kidRole(h.name))).concat(/* 第七轮 N15：正冲合伙人，分享和页面同一句 */ ev === 'kaiye' || (ev === 'qiyue' && shop) ? chongPartners(jia, `?${chongZhi(j.ganzhi)}`, shop, j.ganzhi).filter((p) => p.zheng).map((p) => partnerLabel(p.name)) : []) : [];
  const chong = { names: hit, zheng: zhengHit, known: familyGz(jia, today).length > 0, small: share?.small, parents: ev && KID_EVENTS.has(ev) ? (zhuFor(jia)?.who ?? []).map((n: string) => (n === '你' ? '我' : kidRole(n))) : [] };
  // fix15 T13（n4）：婚嫁没选新人生肖、只看黄历时，复制文字带这一天通用的宜忌，不只有日期
  const day = useRemote(`day:${date}`, () => fetchLeaf(date));
  const leafDay = day.data?.date === date ? day.data : null;
  // 第九轮 S5（x3-B2、x8-B1、x10-B1）：免费分享的宜忌和免费页面同一份——并进按我家合看的等级（常看同一份）
  const yiT = useYiTier(date, () => undefined, event);
  const evRaw = EVENT_LIST.find((e) => e.id === event)?.label ?? '';
  const leafMine = leafDay && { ...leafDay, tiers: { ...leafDay.tiers, ...Object.fromEntries(leafDay.yi.flatMap((l) => { const id = EVENT_LIST.find((e) => e.id !== event && e.label === l)?.id; const t = yiT(l)?.tier; return id && t ? [[id, t]] : []; })), ...(evRaw && yiT.all(evRaw)?.tier ? { [event]: yiT.all(evRaw)!.tier } : {}) } };
  const needsLeaf = !j && !leafDay;
  const opts = () => ({ previewTier, previewMine: !!(zhu?.gz || zhu?.nv || zhu?.shan), leaf: leafMine, needCouple: event === 'jiaqu' && !couple, ban: new Set([...coupleBan, ...xphBan]), date, eventLabel: event !== 'all' ? eventLabel(event) : undefined, judged: j, coupleLine, hours: data?.hours, win, placeLine: whoLine, owners: share?.owners ?? owners, jiaWord: share?.jiaWord, single: jia.single, note: note.trim() || undefined, chong, fang, ev, shan: zhu?.shan, grave: share?.grave, couple, xph: share?.xph, taishen, fam: share?.fam, shop: !!shop, topSaid, who: share?.who });
  // 两处分享按钮同一套样式与提示（第三轮 E-07；第四轮 E-25、E-27）
  const shareBtns = (
    <>
      {j && ev && (
        <label className="alm-share-note">
          <span>{tidy('图上加一行字（选填，如店名、队名和电话）')}</span>
          {/* 第六轮 E-34：粘贴超长不再悄悄截掉——照收，超出时说清图上只印得下前 24 个字 */}
          <input value={note} onChange={(e) => keepNote(e.target.value)} placeholder="不填就不加" aria-label="图上加一行字（选填）" aria-invalid={note.length > NOTE_MAX} />
          {note && <small role={note.length > NOTE_MAX ? 'alert' : undefined} className={note.length > NOTE_MAX ? 'is-over' : undefined}>{tidy(note.length > NOTE_MAX ? `超出 ${note.length - NOTE_MAX} 个字：图上只印得下 ${NOTE_MAX} 个字，请删短一些` : `还能写 ${NOTE_MAX - note.length} 个字`)}</small>}
        </label>
      )}
      {j && ev && <p className="alm-src">{tidy(`${date.slice(0, 4)}年${md(date)}「${eventLabel(ev)}」：${levelText(j)}。`)}{clockSay(date) && `${clockSay(date)}。`}
        {tidy(`发出去的图和文字里会有称呼、生肖，发之前看一眼${note.trim() ? '（图上也会带上你加的那行字）' : ''}；生日、朝向这些资料不会发出去。对方点开链接能看到这一天和结论，详细依据要开通会员才能看。`, 6)}</p>}
      {/* D-0022 第 34 点（E-10）：分享图带二维码，扫了到这一天 */}
      {needsLeaf && (day.error
        ? <p className="alm-state is-error" role="alert">这天的宜忌暂时没取到，无法复制。<button type="button" onClick={day.retry}>重试</button></p>
        : <p className="alm-wait" role="status">{tidy("正在读取这天的宜忌，稍后可复制。")}</p>)}
      <ShareButtons disabled={needsLeaf} image={j && ev ? async () => {
        const [{ dayImageFile, shareImageContent }, qr] = await Promise.all([import('../domain/shareImage'), shareUrl()]);
        return dayImageFile({ ...shareImageContent({ ...opts(), eventLabel: eventLabel(ev), judged: j }), qr });
      } : undefined} text={async () => shareText({ ...opts(), note: undefined, url: (await shareUrl()) || undefined })} link={j && ev ? shareUrl : undefined} />
    </>
  );
  if (!member || error instanceof AlmanacLocked)
    return (
      <section className="alm-basis">
        <h3 className="alm-basis-title">这一天的依据</h3>
        {/* 上面已有一张开通卡时不再放第二张（第三轮 D-11：同一页三张一样的卡） */}
        {/* 会员资格查不到时不放开通卡（第四轮 D-25：已是会员的人看了心里一紧） */}
        {checking ? <p className="alm-why-note" role="status">正在确认会员资格…</p> : entError ? <p className="alm-why-note">{tidy('会员资格暂时查不到；查到后，这一天每一条宜忌的依据会在这里列出。')}</p> : lockShown ? <p className="alm-why-note">{tidy('这天各书怎么说、哪个时辰好、每一条出自哪部书，会员可看。')}</p> : <AlmanacLock title="为什么宜、为什么忌" text="这一天每一条宜忌的理由，和它出自哪部古书的原话，一条条写明。" />}
        {shareBtns}
      </section>
    );
  const dao = data?.rows.find((r) => r.k === '黄黑道');
  const general = data?.rows.find((r) => r.k === '建除');
  const warns = data?.rows.filter((r) => r.k === '百事忌') ?? [];
  const ygj = !!j?.zonghe?.why.some((w) => w.startsWith('杨公忌日，降一等'));
  // 伏断日（子虚、丑斗、寅室、卯女、辰箕、巳房、午角、未张、申鬼、酉觜、戌胃、亥壁）
  const xiu = data?.rows.find((r) => r.k === '二十八宿')?.v ?? '';
  const fuduan = j && xiu && '虚斗室女箕房角张鬼觜胃壁'['子丑寅卯辰巳午未申酉戌亥'.indexOf(j.ganzhi[1])] === xiu[0] && !j.reasons.some((r) => r.includes('伏断')) /* 1.38.0 第 13 条：伏断本是这件事所宜 */ ? `${j.ganzhi[1]}日逢${xiu[0]}宿` : '';
  const jieLing = j ? jieLingOf(j.cautions) : undefined;
  // 第六轮 C-02：时辰和「属X的家人」相刑害，写成人名（一个人写「你」或称呼）
  // 回归 C-18：过世的人的生年（wang）也写名，不叫「属猴的家人」
  const hourPpl: HourPeople = [...[zhu?.gz, zhu?.nv].filter((g): g is string => !!g).map((g): [string, string] => [owners[g[1]] ?? '家里人', g[1]]), ...(zhu?.wang ? [['过世的人', zhu.wang[1]] as [string, string]] : [])];
  // fix16 B3-15（k6）：上面撕页已写交节钟点（海外还注当地），这里「只有某几个时辰能用」的不再把钟点说一遍
  const lateCau = j ? bjLocal((j.cautions.find((c) => LATE_RE.test(c)) ?? '').replace(/^(只有[^：]*?能用)：(前一天)?北京时间\d+时\d+分交(\S+?)，/, (x, h: string, _p, q: string) => (/北京时间/.test(h) ? x : `${h}：这天交${q}，`))
    // 第八轮 X2-3（w7）：不是交节日、白天一个能用的都没有的，只说白天没有、哪一段才有，钟点见下面时辰（原来页顶、这里、时辰区三处都列钟点）
    .replace(/^只有([^：]+)能用：这件事一般在 (.+?)办，这段时间里没有能用的时辰$/, (_x, ps: string, span: string) => `${span}没有好时辰，${[...new Set(ps.split('、').map((s) => s.split(' ')[0]))].join('、')}才有（钟点见下面的时辰）`), date) : '';
  // 第五轮 A-14、A-49：靠「我家」升了一等的，第一行就说，免得「有两部书不太赞成」推不出次吉
  const trace = j?.zonghe ? tierTrace(j, { single: jia.single, owners, jiaWord }) : null;
  const steps = trace?.steps ?? [];
  const upped = steps.some((x) => /，升一等成/.test(x));
  // 第六轮 A-08：降了几等照逐条数（u3：列了两条降一等，页头却说「一处不合」）
  const downs = steps.filter((x) => /，降一等成/.test(x)).length;
  // 第六轮回归 A-08：往亡、归忌那一等由下一句（wgFirst）说，这里不再数进去
  // 第七轮（x10 Bug 4）：归忌那一步写成「逢忌回家的日子（归忌日……）」，也要认出来，不然「又有一处不利降了一等」和后面「已降一等」说两遍
  const downs2 = downs - (j && wgFirst(j) ? steps.filter((x) => /^逢/.test(x) && /往亡|归忌/.test(x) && /，降一等成/.test(x)).length : 0);
  // fix15 T23（w7）：说实际是什么升的（「冠宇出生年的「禄」日」），不笼统说「很合」——同一块下面还有「相破」，读着打架
  const upWhat = j?.zonghe?.xz?.good.length ? plainXz(j.zonghe.xz.good[0], jia.single, false, owners).replace(/^这天(是|有)?/, '').replace(/（[^）]*）/g, '').replace(/，(古书说吉|最好|好|很合)$/, '') : '';
  const upBy = upWhat ? `${upWhat}，` : `和${jiaWord ?? '你家'}很合，`;
  // 2026-12-18 第八遍细读：「又有一处不利」写明是哪一处，不说「两相抵消」这类算账的话
  const downWhat = downs2 === 1 ? (steps.find((x) => /，降一等成/.test(x) && !(/^逢/.test(x) && /往亡|归忌/.test(x))) ?? '').replace(/^和[^：]{1,12}的配合：/, '').replace(/，降一等成「[^」]+」$/, '').replace(/^这天/, '') : '';
  // 第九轮 D5（z7-B2，修3 改）：降的那一等在不看家里时就已算进（不看家里是「平」、结果「次吉」），不说「好坏相抵」；真回到原来那一等才说相抵（同 share.ts）
  const v0 = trace?.exact && j?.zonghe?.xz ? tierTrace({ ...j, zonghe: { ...j.zonghe, xz: undefined } }).final : '';
  const evened = !v0 || v0 === trace?.final;
  const upNote = upped ? `${upBy}${downs2 ? (downWhat ? `本来更好，但这天${downWhat}，${evened ? '好坏相抵' : '还是更好一些'}` : `本来更好，但另有${CN_NUM[downs2]}处不利`) : '所以更好'}` : undefined;
  // 第六轮 A-08（k4）：不宜的日子不止一条原因（往亡又冲家里人）时，第一行把升降都说出来，推得出最后的等级
  const whyAll = steps.length > 1 && steps.every((x) => /(升|降)一等成「|最多只算「/.test(x)) ? steps.map((x) => x.replace(/，所以最多只算「(.+?)」$/, '，最多只算「$1」')).join('；') : '';
  // 结论那一句（下面「为什么」和它说的一样时就不再折叠一遍）
  const sumText = j && ev ? `${j.zonghe ? oneBook(j.zonghe, ZANG_EVENTS.has(ev) && !isGood(j) ? `${bk(plainBooks(j.zonghe, levelText(j)))}，${jieLing ? '另外择日的请避开这天' : '这天请避开'}` : bk(plainLead(j.zonghe, levelText(j), { why: whyAll || downWhy(j.zonghe, { single: jia.single, owners, ji: j.ji }), bad: isGood(j) ? (plain?.bad ?? []).filter((r) => !r.startsWith('排序参考') && !/^这天是黑道日/.test(r)).length : 0 /* fix16 B3-03（k22）：只数下面「✕ 不利」里真列出来的（排序参考、不碍事的黑道日在「留意」里） */, up: upNote, pros: isGood(j) ? 0 : (plain?.good.length ?? 0) + (j.zonghe.xz?.good.length ?? 0), first: wgFirst(j) }))) /* 第八轮 X5-3（z5） */ : verdictOf(j)}。` : '';
  return (
    <section className={`alm-basis ${loading ? 'is-loading' : ''}`} aria-busy={loading}>
      {/* 第九轮 X11（ios17-15）：婚嫁没选生肖时详情首屏先说一句，不只剩通用的「大事最好另挑」 */}
      {!j && ev === 'jiaqu' && !loading && <p className="alm-why-note">{tidy('对「婚嫁」来说：要先在上面选新郎、新娘的生肖，才按两人看这天；下面先是不论办什么事的通用说法。')}</p>}
      {j && ev && (
        <div className={`alm-verdict ${isGood(j) ? 'is-yi' : jieLing ? '' : 'is-ji'}`}>{/* fix14 K12 补：节令、做七当天不用红底凶色 */}
          {/* 第六轮 F-39：清明、冬至按节令上坟的，第一句先说照习俗当天办，等级放后面 */}
          {/* fix14 K12（x9）：节令、做七「照常办」一句放在上面撕页的第一句，这里不再说第二遍 */}
          <p className="alm-verdict-head">
            {jieLing ? '另外择日办' : '这一天对'}「{eventLabel(ev).slice(0, -1)}<span className="alm-nw">{/* 等级不单独掉到下一行；事项名只连最后一个字，超大字号下长事项名（如斩草破土）照样能折行 */}{eventLabel(ev).slice(-1)}」{jieLing ? '的' : ''}：{levelText(j)}</span>
            {isGood(j) && minnanJi(j.cautions) && <><span className="sr"> · </span><small className="alm-minnan">闽台通书另有忌</small></> /* 第八轮 X8-4 */}
          </p>
          {/* 第一行说人话，几部书、哪几部、为什么是这一等收进第二层（第三轮 F-18，y1、u2） */}
          {/* 第四轮 A-08、A-17：好日子下面还列着不利的，说一声；降等的写出头一条原因。F-50：丧葬不说「很不宜办」，说「请避开」 */}
          {/* 第五轮 F-02：清明、冬至、初一十五按节令办的，放在结论第一行，不折叠 */}
          {/* 第五轮 F-01、O-01：交节以后才能用、或没有能用的时辰，紧跟结论说 */}
          {/* 第七轮 J13：凶日不说「只有 X 以后能用」（紧接着又判凶），说成交节前的不算、交节后也只是相对好一点 */}
          {lateCau && <p className="alm-state is-error">{tidy(lateSay(lateCau, levelText(j!)) /* 2026-12-17：凶日下面结论第一句就是「不宜办」，这里不再说「只有 X 以后能用」；第八轮 S3② 分享同一句 */)}</p>}
          {/* 第七轮 C1（x18、x16）：海外按当地钟点的等级和北京不同的，结论下面直说，就近给「改按北京时间」 */}
          <TzDiffNote text={tzDiffSay(tierOf(j), j.tzDiff)} />
          {/* 1.30.0（D-0026 第 6 条）：做寿材逢上马杀日（手机上按生日算），标不能用 */}
          {shangma && <p className="alm-why-note">{tidy(shangma)}</p>}
          {/* 第五轮 F-05：考试、看病日子定了的，不劝人另挑 */}
          {/* 第七轮 J14：夫妻家没选「为谁办」（通用结论），这天冲到夫妻一位的 */}
          {whoNote && <p className="alm-why-note">{tidy(whoNote)}</p>}
          {/* fix16 D-24：春节假期里的丧事（除夕、大年初一另有民间习俗一句），只提醒，不改等级 */}
          {ZANG_EVENTS.has(ev) && /^正月初[二三四五六七]$/.test(j.lunarLabel) && <p className="alm-why-note">{tidy(["这天是", j.lunarLabel, "，还在春节假期：不少人家过年期间避开办丧事，殡葬、工人也多半放假，请和家里人、师傅商量（只作提醒，不影响等级）。"])}</p>}
          {/* D-0024 第 17 点：纳采、嫁娶逢三娘煞只提醒一句（民间俗忌，不改等级、先后） */}
          {sanniangSay(j.lunarLabel, ev) && <p className="alm-why-note alm-sanniang">{tidy(sanniangSay(j.lunarLabel, ev))}</p>}
          {/* 第七轮 J2：凶、大凶日（含正冲本人）不说「日子定了就照常去」；时段里没有能用时辰的不叫人「挑下面的好时辰」 */}
          {FIXED_DAY.has(ev) && !isGood(j) && <p className="alm-why-note">{tidy(ev === 'qiuyi' ? '这天不算好日子；看病以医生安排为准，急病照常去。' : noHourDay(j!) ? `这天不算好日子，${ev === 'kaoshi' ? '考试时段' : '白天'}也没有能用的时辰，能改就改一天。` : /凶/.test(levelText(j!)) ? (ev === 'kaoshi' ? '能自己选日子的，另挑一天。' /* D-0037 Q7 B：「日子是定的，照常去考」已在上面撕页第一句说，这里只说能自己选的 */ : `这天不宜${ev === 'qiyue' ? '签约' : '出远门' /* 第九轮 X11（v8-T5）：平常出门照常 */}${FIXED_BAD.replace('挑个好时辰', '挑下面的好时辰')}。`) : ev === 'kaoshi' ? '能自己选日子的，挑个更好的日子。' /* D-0037 Q7 B */ : ev === 'qiyue' ? '这天不算好日子；签约的日子定了就照常去，挑下面的好时辰。' : '这天不算好日子；出门能改期的挑个好日子，日子定了的，挑下面的好时辰。' /* D-0024 第 11 点 */)}</p>}
          {/* 第五轮 F-43：面试按「应试赴考」看 */}
          {ev === 'shangren' && <p className="alm-why-note">{tidy(["去面试的，按", <a className="dj-inline" href={`#/pick?e=kaoshi&m=${date.slice(0, 7)}&d=${date}`}>「应试赴考」</a>, "看这一天；", tidy('这里看的是上任、入职报到。')])}</p>}
            {/* 第八轮 X4-8（z1）：上面撕页「——说可以和说不宜的书一样多……」已说的原因，这里不再说一遍 */}
            <p className="alm-verdict-sum">{tidy(!isGood(j) && j.zonghe && /^不宜办，/.test(sumText) && ((w) => !!w && seenNorm([w])(sumText.replace(/^不宜办，|。$/g, '')))(downWhy(j.zonghe, { single: jia.single, owners, ji: j.ji })) ? '不宜办。' : sumText)}</p>
            {/* D-0035 F04：规则更新后这天的等级变了（服务器 change.say，不出版本号） */}
            {/* 第九轮 X2（z2、z9、v10 等）：新用户当噪音、办丧事的看了慌——收进折叠，结论下面不再直接说 */}
            {j.change?.say && <details className="alm-why-all"><summary><Shut t="这天和以前不一样？" /></summary><p className="alm-why-note">{tidy(`${j.change.say}。`)}</p></details>}
          {/* D-0021 第 23 点（F-44）：只知道一方生肖，结论下面就写明只按一方算 */}
          {couple && (ev === 'jiaqu' || ev === 'dinghun') && !(couple.bride && couple.groom) && <p className="alm-why-note">{tidy([j.cautions.find((c) => c.startsWith('只按新')) ?? `只按${couple.groom ? '男方' : '女方'}一方算：不知道${couple.groom ? '女方' : '男方'}的生肖，冲、刑${couple.groom ? '女方' : '男方'}生肖的日子没有查；知道了请再核一次`, "。"])}</p>}
          {/* 等级怎么来的：几部书、降了几等（第三轮 A-05、B-04） */}
          {j.zonghe && plain && !((w) => { const cs = w.replace(/^为什么是「.+?」：|。$/g, '').split('；').slice(1); const sd = seenNorm([sumText]); return cs.every(sd); })(tierWhy(j, { single: jia.single, owners, jiaWord })) /* 2026-12-17：「为什么」除了几部书那句都在结论里说过了，就不再折一遍（几部书怎么说在「各书怎么说」里） */ && (
            <details className="alm-why-all alm-tierwhy">
              <summary>{tidy(["几部书怎么说、为什么是「", levelText(j), "」"])}</summary>
              {/* 2026-12-17：标题已问「为什么是X」，下面不再挂「为什么是「X」：」；「为什么」开头就是几部书那句的，那句不再单说一遍 */}
              {((w) => <>
                {!w.startsWith(plain.summary) && <p className="alm-why-note">{tidy(`${bk(plain.summary)}。`)}</p>}
                {w && w !== plain.summary && <p className="alm-why-note">{tidy(`${bk(w)}。`)}</p>}
              </>)(tierWhy(j, { single: jia.single, owners, jiaWord }).replace(/^为什么是「.+?」：|。$/g, ''))}
            </details>
          )}
          {j.zonghe?.xz && <XzBlock xz={j.zonghe.xz} owners={owners} zhu={zhu} j={j} jiaWord={jiaWord} ev={ev} shop={shop} xph={xph ? xph(j) : []} foreign={!!couple && COUPLE_EVENTS.has(ev) && !leads.length} />}
          {/* 第六轮 A-12：列表标了相刑、相破、相害的，详情也写（只提醒）；有配合栏的在配合栏末尾写（XzBlock） */}
          {!j.zonghe?.xz && xph && xph(j).length > 0 && <p className="alm-why-note">{tidy(`· ${xphLine(xph(j))}` /* 第八轮 X4-6（x3）：不再「· 留意：」开头 */)}</p>}
          {(() => {
            // 《玉匣记》说不宜时，它的「名单里」不再当有利理由，和不宜的原因写在一起（第三轮 A-07：同一部书两边都有）
            // 1.25.0（F-38）：婚嫁《玉匣记》只因冲害新人、妨夫主月说不宜的，已按新人各算一次，这一票不再算说不宜
            const yxjNo = j.level === '忌' && !j.zonghe?.yes.includes('玉匣记');
            const bigDe = (plain?.good ?? []).filter((g) => g.startsWith('这天逢')).join('');
            // 第六轮 F-58：农历十五已有「两说」一句，「✓ 农历十五剃头：大吉」不再另列
            const yxjPros = yxjNo ? [] : j.reasons.filter((r) => !(j.cautions.some((c) => c.startsWith('农历十五两说')) && /农历十五/.test(plainYxj(r)))).filter((r) => !isDaliyue(r)).map(plainYxj).map((r) => upOff(r, ev)) /* 第四轮 F-80、fix16 B1-10：不对题的事（婴儿、婚嫁、出行、丧葬……）不说升官发财 */.filter((r) => { const mm = /^这天有([^，；（]+)/.exec(r); return !(mm && mm[1].split('、').every((x) => bigDe.includes(x))); }); // 第三轮 F-19：天德说两遍
            // 第四轮 A-01：书名对上；「不在名单里」不再接「本在它的名单里」；在名单里而犯了忌的，紧接着写犯的那一条
            const inList = j.reasons.some((r) => /日在《.+》之列/.test(r));
            // 第五轮 A-41：初五、三十那一条已在《玉匣记》不宜里说过，「专讲胎头」不再说第二遍
            const taiJi = j.ji.some((r) => /^(初五|三十)日剃胎头/.test(r));
            const noDown = noDownFix(j);
            const hunDup = (r: string) => (/冲(女方|男方)本命/.test(r) && (j.zonghe?.why ?? []).some((w) => /冲新(郎|娘)/.test(w))) || (/月妨(父母|翁姑|夫主|本身)/.test(r) && (j.zonghe?.why ?? []).some((w) => /不利，降一等$/.test(w)));
            // 第六轮回归 A-03：月忌（卷十所宜）、杨公忌（小事）不算忌的，不进「✕ 不利」（只在下面提醒）
            const softJi = (r: string) => (r === '月忌日' || r === '杨公忌日') && !!j.zonghe?.why.some((w) => w.startsWith(`${r}：`));
            const yxjCons = yxjNo ? j.ji.filter((r) => !(r === '杨公忌日' && ygj) && !softJi(r) && !hunDup(r)).map((r, i) => ({ mark: '✕', text: borrow(i === 0 ? `${sb}说不宜：${plainYxj(r)}${inList && !r.includes('不在《') ? `。这天本在${sb}的名单里，碰上这一条就不算了` : ''}` : plainYxj(r)) })) : [];
              // 第六轮根因④：和分享文字、分享图同一份（share.ts detailCautions）；F-53：往亡、归忌降等已写在结论第一句的，这里不再列
              const famNamed = ZANG_EVENTS.has(ev) && chongFamily(jia, `?${chongZhi(j.ganzhi)}`, nowClock().day, j.ganzhi).length > 0;
              const zhuji = !zhu?.wang && !!j.zonghe?.xz?.notes.some((n) => /^只提醒：日支\S冲\S+本命/.test(n)) && j.zonghe?.xz?.cls === '葬事';
              const cautions = detailCautions(j, ev, zhu?.shan, zhu?.who?.[0] === '过世的人').filter((c) => !(chongSaid && /^日冲属.：/.test(c.raw)) && !(zhuji && /^日冲属.：过世的人/.test(c.raw)) /* 第八轮 X4-5、R10-2：一页只说一次 */ && !hunSaid(c.raw, j.zonghe?.why ?? [])) /* 第三次回归 t2 附带：妨翁姑／父母、刑新人已在 ✕、为什么里说了降等 */.filter((c) => !(wgFirst(j) && /^(往亡|气往亡|归忌)日：/.test(c.raw) && !/《剋择讲义》列为嫁娶忌/.test(c.raw))).filter((c) => !topSaid?.has(c.raw)).map((c) => bjLocal(c.text, date))
                .map((t) => (ev !== 'anzang' && ev !== 'chuling' ? t.replace('下葬、除灵当天一般都要祭拜', `${eventLabel(ev).replace(/（.*$/, '')}当天一般也要祭拜`) : t)) /* 第八轮 R11-7（z9） */
                .map((t) => (famNamed ? t.replace(/^(这天冲属.的人：过世的人属.的，[^；]*)；属.的孝子当天留意即可$/, '$1') : t)); /* 第八轮 R10-2（n1）：上面已点名冲到家里谁 */ // O-02：「X 时交节」换成当地钟点
            // 「时辰不要选 X 时」合成一句（第三轮 F-35）；第六轮回归 C-04：同一个时辰只写一次，名目合在括号里
            const hourBan = cautions.map((c) => /时辰不要选(\S)时，否则(?:凑成|犯)「(.+?)」/.exec(c)).filter((x): x is RegExpExecArray => !!x);
            // D-0029：只提醒、不改等级的收进「还有 N 条旧俗讲究 ›」（和 D-0027 第 6 条婚嫁旧俗是同一个折叠）；送亲避属相整年一样，在婚嫁页顶上说一次
            const restCau = cautions.filter((c) => !/时辰不要选\S时，否则/.test(c) && !yearWide(c));
            const tipCau = restCau.filter(isOldTip); // 第八轮 S6、S3⑤：和分享「另有 N 条旧俗讲究」同一认法（闽台通书的说法也收进来）
            const cauLines: WhyLine[] = [
              ...(hourBan.length ? [{ mark: '·', text: `留意：${hourBanSay(cautions)}`, note: true }] : []), // fix16 B1-15：和分享同一句
              ...restCau.filter((c) => !isOldTip(c)).map((r) => ({ mark: '·', text: `留意：${r}`, note: true })),
            ];
            const why = splitWhy(
              [...yxjPros, ...(plain?.good ?? [])].filter((r) => !(/三合|本命合/.test(r) && (j.zonghe?.xz?.good ?? []).some((g) => /三合/.test(g)) && /本命合/.test(r))) /* 第八轮 X4-7（z5）：《宗镜》「婚娶宜取本命合」和新人生肖三合说的是一回事 */,
              // 第四轮 F-79：剃胎头初五、三十，《玉匣记》那一条已说过，「专讲胎头」不再说一遍
              // 第五轮 F-08：不改等级的轻凶神不进「✕ 不利」，标「·」排在后面
              // 第二次回归新发现：剃胎头初五、三十《玉匣记》这一票仍说可以时，「专讲胎头」那一条要在「✕ 不利」里说出来（写明初五还是三十）；F 新 2：没降下去的不说「降一等」
              [...yxjCons, ...(plain?.bad ?? []).filter((r) => !suDup(r, j) && !(wgFirst(j) && /^(?:逢)?(?:往亡|气往亡|归忌|忌回家的日子)/.test(r)) /* 第八轮第二轮 share#6（T3.5）：往亡、归忌结论第一句已说 */ && !(isGood(j) && /^这天是黑道日/.test(r)) /* 2026-12-18：日期下面已说「黑道日，对这件事不碍事」 */ && !(yxjNo && taiJi && r.startsWith('《玉匣记》专讲胎头')) && !r.startsWith('排序参考')).sort((a, b) => Number(!a.startsWith('《玉匣记》专讲胎头')) - Number(!b.startsWith('《玉匣记》专讲胎头'))).map((r): WhyLine => (isGood(j) && /^这天是黑道日/.test(r) ? { mark: '·', text: `按通用说法是黑道日（对${eventLabel(ev)}不碍事）`, note: true } : { mark: '✕', text: r.startsWith('《玉匣记》专讲胎头') ? titaiJi(j.ji) || r : noDown(r).replace(/^(这天逢杨公忌（[^）]*）)，按老规矩(差一些|降一等)$/, '$1；老说法忌出远门、搬家、嫁娶这类大事，所以$2') /* 第八轮 X4-11（k19） */ })), ...cauLines, ...(plain?.bad ?? []).filter((r) => r.startsWith('排序参考')).map((r) => ({ mark: '·', text: r, note: true }))],
              isGood(j),
              2,
              ev === 'titai' ? undefined : seenNorm([sumText]), // 2026-12-17：结论那句已原样说过的「✕ 不利」不再列一遍（剃胎头初五、三十照 F 新 2 两处都说）
              (ls) => suOnce(ls, tipCau), // 第八轮 X4-4：「还有 N 条旧俗讲究」折叠里已单列的宿也算说过
            );
            const tail = ''; // 2026-12-17：「《玉匣记》对这件事没有别的忌讳」是空话，不说
            const line = (w: WhyLine, i: number) => <p key={i} className={w.note ? 'alm-why-note' : w.mark === '✕' ? 'is-bad' : 'is-good'}>{tidy([w.mark, " ", tidy(say(w.text))])}</p>;
            return (
              <>
                {why.shown.map((g) => (
                  <div key={g.head}>
                    <p className="alm-why-head">{tidy(g.head)}</p>
                    {g.items.map(line)}
                  </div>
                ))}
                {why.rest.length > 0 ? (
                  <details className="alm-why-all">
                    <summary><Shut t={`展开全部（另 ${why.rest.length} 条）`} /></summary>
                    {why.restGroups.length > 1 ? why.restGroups.map((g) => <div key={g.head}><p className="alm-why-head">{tidy(g.head)}</p>{g.items.map(line)}</div>) : why.rest.map(line)}
                    {tail && <p className="alm-why-note">{tidy(tail)}</p>}
                    {why.rest.length > 3 && <FoldEnd />}
                  </details>
                ) : (
                  tail && <p className="alm-why-note">{tidy(tail)}</p>
                )}
                {tipCau.length > 0 && (
                  <details className="alm-why-all alm-tips">
                    <summary><Shut t={`还有 ${tipCau.length} 条旧俗讲究`} /></summary>
                    {tipCau.map((r, i) => <p key={i} className="alm-why-note">{tidy(["· ", tidy(tipSay(r))])}</p>)}
                    {tipCau.length > 3 && <FoldEnd />}
                  </details>
                )}
              </>
            );
          })()}
          {/* 第六轮回归 F-58：农历十五已有「两说」一句，一览里不再另列「十五剃头大吉」「剃头篇忌十五」 */}
          <details className="alm-orig">
            <summary><Shut t="其他依据（原话、神煞）" /></summary>
            {/* 2026-12-17：上面结论、✓✕、留意已说过的，这里不再说第二遍 */}
            {/* 第五轮 A-11：这一票用的是《鳌头》的专门名单时，一览里也写《鳌头》，不写玉匣记 */}
            {j.zonghe?.why.filter((r) => !r.startsWith('说宜：') && !(wgFirst(j) && /^(往亡|气往亡|归忌)/.test(r)) /* 第八轮第二轮 share#6（T3.5）：往亡、归忌结论第一句已说 */ && !/^协纪吉神 \d+、凶神 \d+$/.test(r) && !/^协纪宜忌等第：\S+（(?!诸事不宜).+）$/.test(r) /* 2026-12-18：凶神上面「留意」已列 */ && !/^(黄道|黑道)，/.test(r) /* 黄黑道、值日星宿上面已说 */ && !/^杨公忌日/.test(r) && !/^逢往亡、归忌：和我家相合也不升等/.test(r) /* 第八轮 T3.5：讲升降的原话不列 */ /* 吉神凶神只报个数没意思，名字在「每部书怎么说」里； 2026-12-17：几部说可以、几部说不宜，「每部书怎么说」里已列 */).filter((r) => !(r.startsWith('《玉匣记》专讲胎头') && j.ji.some((x) => /^(初五|三十)日剃胎头/.test(x)))).filter((r) => !said(origLine(r)) && !said(plainYxj(r))).map((r) => <p key={r}>{tidy(noDownFix(j)(origLine(sb === '《玉匣记》' || !r.startsWith('说宜：') ? r : r.replace(/玉匣记|鳌头通书/g, (m) => (m === '玉匣记' ? `${sb.slice(1, -1)}（专门名单）` : sb === '《鳌头通书》' ? '鳌头通书（逐日表）' : m)))))}</p>)}
            {/* 第四轮 F-16：剃胎头的两说只在相关那天列 */}
            {/* 第五轮 F-108：行嫁月表两说已在页顶说过，这里一句带过 ；A-43：《鳌头》剃头篇只在犯了那天列 */}
            {[...j.reasons.filter((r) => !(j.cautions.some((c) => c.startsWith('农历十五两说')) && /农历十五/.test(plainYxj(r)))), ...j.ji, ...j.cautions.filter((c) => !c.startsWith('只按新') /* 回归 F-61：结论下面已说 */ && !(c === '黑道日' && !!j.zonghe?.why.some((w) => /^黑道，/.test(w))) /* 第二十轮 L5：两套算法都是黑道时只说一次 */ && !(/^(往亡|气往亡|归忌)日：/.test(c) && !!j.zonghe?.why.some((w) => /^(往亡|气往亡|归忌)\S*日（/.test(w))) /* 回归 F-01：上面一条已说降一等 */ && (ev === 'titai' ? titaiNoteShown(c, j) : true) && (c !== '《鳌头通书》卷三剃头篇忌丙丁、建破、十五' || (!j.cautions.some((x) => x.startsWith('农历十五两说')) && aotouTitou(c, j) !== c && aotouTitou(c, j) !== '')))].filter((r) => !r.startsWith('女命行嫁大利月出《玉匣记》') && r !== '杨公忌日' /* 2026-12-18：日期下面通用说法已说 */ && !(zhu?.who?.[0] === '过世的人' && /^这天冲属.的人：过世的人属.的/.test(r)) /* 第八轮第二轮 pick#13（R10-1）：填了过世的人的生日，「过世的人属×的……（填了生日会自动算进去）」假设句不再列；孝子那半句上面「留意」已说 */ && !yearWide(r) && !LATE_RE.test(r) /* 页顶、结论上面已说 */ && !said(origLine(r)) && !said(plainYxj(r))).map((r) => <p key={r}>{tidy(origLine(r))}</p>)}
          </details>
        </div>
      )}
      {ev && general && (
        <div className="alm-scope">
          {/* 黄黑道只用青龙起例这一套，与撕页同（第三轮 A-01）；百事忌写「逢某某」（A-08 病句） */}
          {(warns.length > 0 || ygj) /* 2026-12-17：只说黄道、建除的，上面撕页已有，不重复 */ && <p>{tidy([<b>{tidy("这一天本身怎么样")}</b>, "（不论办什么事）：", tidy(`${dayScope(dao?.tag?.[0] ?? '', general.v.replace(/日$/, ''), warns.map((w) => w.v), dao?.v.replace(/[黄黑]道$/, '') ?? '', !j || ygj)}。`)])}</p>}
          {/* 只有一部书说凶、结论仍可办、又不是杨公忌这类老说法的凶日时才宽慰（AI 用户 u1、n5；第三轮 A-08） */}
          {/* 第四轮 A-12：只在次吉以上说，免得「1 比 1 判凶」的日子也读成不用担心 */}
          {/* 第五轮 A-49：只有一部说不宜本来只到「平」，到次吉以上都是靠「我家」升的，不再说「不必太担心」（和「这一条很严」打架） */}
          {j && ['上吉', '次吉'].includes(tierOf(j)) && j.zonghe?.no.length === 1 && !warns.length && !ygj && !upped /* 2026-12-17：靠你家升上来的，上面「为什么」已说 */ && <p>{tidy('说可以的书占多数，不必太担心。')}</p>}
          {/* fix16 B3-19（u5）：「我家」已填、只是这件事没按它算（夫妻没选为谁办、婚嫁按选的生肖）的，不说「填了我家」 */}
          {!zhu && (!zhuOf(jia) ? <p>{tidy(["填了「我家」，还会配合家里人的出生年", NO_SHAN.has(ev) || ZANG_EVENTS.has(ev) ? '' : '和房子朝向', "来看。"])}</p> : FOR_WHO.has(ev) ? <p>{tidy('按上面「为谁办」选的人的出生年来看。')}</p> : null)}
          {/* 第五轮 A-31：今日页、日历上的宜忌是通用的，不一定列这件事 */}
          {/* 2026-12-17：「今日页的宜忌不一定列出……以这里为准」撕页日评下已说，不再说第二遍 */}
        </div>
      )}
      {/* 第六轮 C-11（D-0023 第 24 点）：看病听医院安排，时辰盘默认收起 */}
      {/* 2026-12-18：页顶已说「看病、手术、体检以医生安排为准」，日历上又有「看病听医院安排」，时辰这里不说第三遍（分享文字仍带 QIUYI_HOURS） */}
      {ev && data?.xzHours && data.hours && !banquet && qiuyiFold(ev, <XzHours date={date} hours={data.hours} owners={owners} ban={ban} hard={bannedHours(j?.cautions)} win={win} badDay={!!j && !isGood(j) && !jieLing /* 第九轮 X11（x20-RT1）：做七、节令照常办的不说「不得不这天办」 */} ev={ev} grave={ZANG_EVENTS.has(ev)} jiaWord={jiaWord} shop={shop} ppl={hourPpl} landingHs={landingHs} />)}
      {/* 第四轮 F-47：出行、婚嫁、开业当天的喜神、财神方位，不用回今日页找 */}
      {ev && ['chuxing', 'jiaqu', 'kaiye'].includes(ev) && <FangLine date={date} />}
      {data?.duizhao && ev && <Duizhao d={data.duizhao} list={data.listQuote} ev={ev} yxjNo={j?.level === '忌' && !j.zonghe?.yes.includes('玉匣记')} sb={sb} why={j && !(ev === 'titai' && (j.ji.some((x) => /^(初五|三十)日剃胎头/.test(x)) || j.cautions.some((c) => c.startsWith('农历十五两说')))) ? (j.level === '忌' && j.zonghe?.yes.includes('玉匣记') && j.ji.every((x) => x === '月忌日' || x === '杨公忌日') ? `这天逢${j.ji.map((x) => x.replace(/日$/, '')).join('、')}，这件事不算忌（只提醒）` /* 第六轮回归 A-03：月忌、杨公忌对小事不算忌 */ : upOff(plainYxj((j.level === '忌' ? yxjNoWhy(j) : j.reasons[0]) ?? ''), ev)) : ''} />}
      {/* 第五轮 F-19：丑日斗宿这类伏断日，说清为什么没算进出行的等级 */}
      {/* 第六轮 F-20（D-0023 第 9 点）：各件事都说，不只出行 */}{ev && fuduan && <p className="alm-why-note">{tidy(["这天是伏断日（", fuduan, "），老说法是这天办事难成；《协纪辨方书》不认这一说，在意的可以另挑一天。"])}</p>}
      {ev && data?.hours && qiuyiFold(ev, 
        <div className="alm-hours">
          <HourClock hours={data.hours} off={new Set(data.hours.filter((h) => !/凶/.test(h.verdict) && (evFlawed(h) || ban.has(h.zhi))).map((h) => h.zhi))} caption={<>办「{eventLabel(ev)}」挑哪个时辰<small>{tidy('一个时辰两小时。')}</small></>} />
          {/* 推荐时辰全站一套（第四轮 C-01）：填了「我家」的，上面「按你家挑时辰」就是这几个（婚嫁写明迎亲、拜堂），这里不再列第二遍；没填的婚嫁也总有迎亲一行（C-19） */}
          {door && <p className="alm-why-note">{tidy(`${door}。`)}</p>}
          <HourNotes hours={data.hours} ban={ban} win={win} ev={ev} date={date} />
          {!data.xzHours && !banquet && <BestLine hours={data.hours} ban={ban} hard={bannedHours(j?.cautions)} win={win} ev={ev} landingHs={landingHs} />}
          {/* 第六轮 C-10：下拉选的新人生肖冲到的时辰，说清不推荐 */}
          {couple && data.hours.some((h) => coupleBan.has(h.zhi) && ['大吉', '吉', '次吉'].includes(h.verdict)) && <p className="alm-why-note">{tidy(["不推荐：", data.hours.filter((h) => coupleBan.has(h.zhi) && ['大吉', '吉', '次吉'].includes(h.verdict)).map((h) => `${hourLabel(h)}（和${[couple.bride && isChong(h.zhi, couple.bride) && `${ev === 'dinghun' ? '女方' : '新娘'}（属${animalOf(couple.bride)}）`, couple.groom && isChong(h.zhi, couple.groom) && `${ev === 'dinghun' ? '男方' : '新郎'}（属${animalOf(couple.groom)}）`].filter(Boolean).join('、')}的生肖相冲）`).join('；'), "。"])}</p>}
          {xphBan.size > 0 && data.hours.some((h) => xphBan.has(h.zhi) && ['大吉', '吉', '次吉'].includes(h.verdict)) && ((xf, hs) => (hs.length || xf) && <p className="alm-why-note">{tidy([hs.length ? `不推荐：${hs.map((h) => `${hourLabel(h)}（和新人的生肖${[...new Set((h.bad ?? []).map((x) => /的生肖(相刑|相破|相害)/.exec(x)?.[1]).filter(Boolean))].join('、') || '相刑、相破或相害'}）`).join('；')}` : '', xf ? `${hs.length ? '；' : ''}这天好时辰都和新人${xf.kinds || '不合'}，实在要用这天，可退一步用${xf.h.zhi}时` : '', "。"])}</p>)(...((xf) => [xf, data.hours.filter((h) => xphBan.has(h.zhi) && ['大吉', '吉', '次吉'].includes(h.verdict) && h.zhi !== xf?.h.zhi)] as const)(xphFallback(data.hours, ban, win, bannedHours(j?.cautions)))) /* 第九轮 X5：退一步给的那个时辰不同时列在「不推荐」里 */ /* D-0035 F19；第八轮三 A7（finA N2）：和上面「退一步可用」同一说法，不再挂「婚嫁不…用」那半句 */}
          {ev === 'jiaqu' && couple && (couple.brideGz || couple.groomGz ? <p className="alm-why-note">{tidy(["已按", [couple.groomGz && `新郎出生年（${couple.groomGz}）`, couple.brideGz && `新娘出生年（${couple.brideGz}）`].filter(Boolean).join('、'), "再细筛过时辰。"])}</p> : <p className="alm-why-note">{tidy('这里只按生肖挑时辰；在「日课单」填上两人的出生年，会再细筛一遍，可能再去掉一两个时辰。')}</p>)}
          {/* D-0021 第 17 点（C-08）：开席不择时，婚嫁、满月酒、宴客只说一行 */}
          {(ev === 'jiaqu' || banquet) && <p className="alm-why-note">{tidy(`${banquetLine(data.hours)}${ev === 'manyue' || ev === 'bairi' ? babyDayHours(data.hours, ban, win) : '' /* 第八轮 X7-2（x19） */}。`)}</p>}
          <details className="zl-item">
            <summary><b>时辰</b><Shut t={tidy('点开看每个时辰为什么吉、为什么凶')} /></summary>
            <div className="zl-body">
              <HourList hours={data.hours} name={(w) => shopWord(plainXz(w, jia.single, !!ev && ZANG_EVENTS.has(ev), owners), shop)} ppl={hourPpl} shop={shop} rec={new Set(banquet ? [] : [...bestHours(data.hours, ban, win).hours, ...dayOthers(data.hours, ban, win).second].map((h) => h.zhi))} />
              {data.hoursNote && (
                <details className="zl-hmore">
                  <summary>{tidy("看依据")}</summary>
                  <p className="zl-explain">{/* 第六轮回归 C-09、C-18：说明里的「房子朝向」按店铺写店、安葬写坟的坐山；一个人不写「你家」 */}{tidy((ev && ZANG_EVENTS.has(ev) ? data.hoursNote.replace(/房子朝向/g, '坟的坐山').replace(/家里人生肖/g, wangGzOf(zhu) ? '过世的人的生肖' : '家里人生肖') : shopWord(data.hoursNote, shop)).replace(/你家/g, jia.single ? '你' : '你家'))}</p>
                </details>
              )}
            </div>
          </details>
        </div>
      )}
      <details className="alm-more">
        <summary><Shut t="点开看黄黑道、建除、二十八宿、九星、彭祖百忌等细节" /></summary>
        {data ? (
          <dl className="alm-rows">
            {data.rows.map((r) => (
              <div key={r.k + r.v} className={r.k === '百事忌' ? 'is-warn' : ''}>
                <dt>{tidy(r.k)}</dt>
                <dd>
                  <p className="alm-row-head">
                    {r.v && <b>{tidy(r.v)}</b>}
                    {/* 《玉匣记》建除口诀的黄黑不上红绿色，免得和上面的黄道黑道打架 */}
                    {r.tag && <span className={`alm-tag ${r.tag[0].startsWith('《') ? '' : r.tag[1] ? 'is-yi' : 'is-ji'}`}>{tidy(r.tag[0])}</span>}
                  </p>
                  {r.q && !data.rows.some((x, k) => k < data.rows.indexOf(r) && (x.q === r.q || !!x.src?.includes(r.q!))) /* 2026-12-17：百事忌又引一遍建除口诀的不再列 */ && <p className="alm-quote">{tidy(r.q)}</p>}
                  {r.src && <p className="alm-src">{tidy(r.src)}</p>}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="alm-wait">{tidy(error ? errText(error, '依据') : '正在查这一天的依据…')}</p>
        )}
        {data && <FoldEnd />}
      </details>
      {shareBtns}
    </section>
  );
}

function FangLine({ date }: { date: string }) {
  const z = useRemote(`zl:${date}`, () => fetchZiliao(date)).data;
  const f = z?.date === date && z.sections.find((s) => s.id === 'fangwei');
  return f ? <p className="alm-why-note alm-fang">{tidy(["这天的方位：", f.now.replace(/。$/, ''), tidy('（出门、迎亲、开张常朝喜神或财神的方向）。')])}</p> : null;
}

/** 专门名单原文折叠的标题（第六轮 J-07 k18：满月酒《玉匣记》名下挂的是《鳌头通书》原文）：名单出自别的书时写明《玉匣记》没有专篇、按哪部书看。 */
export function listSummary(sb: string, section: string, lbl: string): string {
  const other = /（(《[^》]+》)）$/.exec(section)?.[1];
  const name = section.replace(/（.*）$/, '');
  if (sb !== '《玉匣记》') return `${sb}「${name.replace(/^.+?·/, '')}」的原文（点开看）`; // 2026-12-17：不写「设斋建醮·逐月设斋建醮吉日」这种带点的篇名
  return other ? `《玉匣记》没有专讲${lbl.replace(/^办/, '')}的名单，这里按${other}《${name}》看（点开看原文）` : `《玉匣记》「${section}」原文（点开看）`;
}
/** 这部书是按哪一项说宜、说不宜的（第五轮 J-12 k18：「说不宜办满月酒」下面照抄四十多项忌，看不出是哪一项）；剃头篇另有说明的不写。 */
/** 第八轮三 H2：各书一栏的说明不带卷数（「《鳌头通书》卷三专讲剃头的一篇」「卷十说月忌日宜…」），书名照留。 */
export const noteNoJuan = (t: string) => t.replace(/(《[^》]+》)卷[一二三四五六七八九十百]+/g, '$1').replace(/；卷[一二三四五六七八九十百]+说/g, '；书里说').replace(/按卷[一二三四五六七八九十百]+算/g, '按书里这一条算');
const hitOf = (b: AlmanacDuizhao['books'][number]) => (b.note || !b.hits.length ? '' : `（这天${b.verdict === '忌' ? '忌' : '宜'}「${b.hits.join('、')}」）`);
/** 诸书对照（ZHENGLI 11.4）：每部书对这一天怎么说；每一行标明算不算一票，和上面「几部说可以」数得上（第三轮 A-06）。 */
/** list：这件事专门吉日名单的篇名与原文（第五轮 J-01：全 App 找不到《玉匣记》原句）。 */
/** 一部书当天还说了什么（宜、忌、神煞），一行一句。 */
const origLines = (b: { yi: string[]; ji: string[]; jishen: string[]; xiongshen: string[] }) => [
  b.yi.length ? `宜做的事：${b.yi.join('、')}` : '',
  b.ji.length ? `忌做的事：${b.ji.join('、')}` : '',
  b.jishen.length || b.xiongshen.length ? `当天的吉神：${b.jishen.join('、') || '无'}；凶神：${b.xiongshen.join('、') || '无'}` : '',
].filter(Boolean);
function Duizhao({ d, ev, yxjNo, sb, why = '', list }: { d: AlmanacDuizhao; ev: EventId; yxjNo: boolean; sb: string; why?: string; list?: AlmanacBasisAnswer['listQuote'] }) {
  const lbl = doLabel(ev);
  const votes = d.books.map((b) => bookVote(b, d.books));
  // 第七轮 C4（x19）：专门名单也出自《鳌头通书》、它的逐日表又另算一票时，两行分开叫，部数按书算（票数、等级不变）
  const dup = sb !== '《玉匣记》' && d.books.some((b, i) => `《${b.short}》` === sb && (votes[i] === 'yes' || votes[i] === 'no'));
  const nm = (b: AlmanacDuizhao['books'][number]) => ((dup || b.one) && `《${b.short}》` === sb ? `${sb}逐日表` : `《${b.short}》`);
  const sbName = dup ? `${sb}专门名单` : sb;
  const noY = NO_YXJ.has(ev); // 第九轮 X1（D-0035 F03 D）：室内装修不借《玉匣记》动土篇，那一格不列、不计部数
  const yes = [sbName, ...d.books.filter((_, i) => votes[i] === 'yes').map(nm)].filter((_x, i) => i > 0 || (!yxjNo && !noY));
  const no = [...(yxjNo && !noY ? [sbName] : []), ...d.books.filter((_, i) => votes[i] === 'no').map(nm)];
  const u = dup ? '票' : '部';
  const tag = (b: AlmanacDuizhao['books'][number], v: string) =>
    v === 'merged' ? (b.one ? '和上面的专门名单是同一部书' : '和《协纪辨方书》同源') : v === 'yes' ? (b.id === 'quxian' ? '说可以' : `说可以${lbl}${hitOf(b)}`) : v === 'no' ? (b.id === 'quxian' ? '说不宜' : `说不宜${lbl}${hitOf(b)}`) : b.id === 'quxian' ? '不好不坏' : b.xi ? `细判笼统说${b.xi === '忌' ? '不宜' : '可以'}，没点名${lbl || '这件事'}` : `这天没说到${lbl}`; // 第四轮 A-29；fix14 K1 董公细判：有专篇、只是没说到这天的，不写「没有提到」
  return (
    <section className="alm-duizhao">
      {/* 整块折起，只露部数（第三轮 L-14：搬家页太长） */}
      <details>
      <summary className="alm-basis-title">每部书怎么说<small>{/* 2026-12-17：不报「0 部」，不讲怎么归票 */}{[yes.length ? `${yes.length} ${u}说可以` : '', no.length ? `${no.length} ${u}说不宜` : ''].filter(Boolean).join('、')}<span className="alm-nw"><Shut t="，点开看" /></span></small></summary>
      {/* 2026-12-17：「数下来：说可以的 N 部……」和标题、逐行标签重复，删 */}
      {!d.mapped && <p className="alm-why-note">{tidy(["各书逐日的宜忌没有专门提到「", lbl, "」，下面是它们这天说的宜忌。"])}</p>}
      <ul className="alm-books">
        {noY ? <li><p className="alm-src">{tidy(`《玉匣记》没有专讲${lbl.replace(/^办/, '') || '这件事'}的篇章，这里不借它破土动工的吉日名单，这部书不算一票。`)}</p></li> : <li>
          <p className="alm-row-head">
            <b>{sb}</b>
            <span className={`alm-tag ${yxjNo ? 'is-ji' : 'is-yi'}`}>{tidy(yxjNo ? `说不宜${lbl}` : `说可以${lbl}`)}</span>
          </p>
          {/* 第五轮 J-01（k18、m4）：判定一览里是按名单逐条怎么判，不是原句；F-53：理由直接写在这一栏 */}
          <p className="alm-src">{tidy((why ? `${why}。` : '') + (sb === '《玉匣记》' ? '按名单逐条怎么说，在上面「点开看各书怎么说」里。' : why?.includes('《玉匣记》') ? `《玉匣记》没有专讲这件事的篇章，这句出自它的建除口诀。` /* 2026-12-17：结拜等按《玉匣记》建除口诀判，不再说「看《鳌头》名单」两头打架 */ : `《玉匣记》没有这件事的专篇，这一票用${sb}${sb === '《永吉通书》' ? '专讲这件事的忌日（书里只列忌、不列宜）' : '的专门吉日名单'}。`))}</p>
          {list && (
            <details className="alm-src alm-listquote">
              <summary>{tidy(((t) => { const i = t.lastIndexOf('（'); return i >= 0 && t.slice(i).includes('点开看') ? <>{t.slice(0, i)}<Shut t={t.slice(i)} /></> : t; })(listSummary(sb, list.section, lbl)))}</summary>
              <p>{tidy(list.quote)}</p>
            </details>
          )}
        </li>}
        {d.books.map((b, i) => (sb === `《${b.short}》` && votes[i] !== 'yes' && votes[i] !== 'no' && votes[i] !== 'merged' ? null /* 第八轮 X5-4（x13）：一书一行，逐日表没说到这件事的不另列 */ : (
          <li key={b.id}>
            <p className="alm-row-head">
              <b>{tidy(nm(b))}</b>
              {b.grade && <span className="alm-tag">{tidy(`列为「${b.grade.replace(/（.*）$/, '')}」`)}</span>}
              <span className={`alm-tag ${votes[i] === 'no' ? 'is-ji' : votes[i] === 'yes' ? 'is-yi' : ''}`}>{tidy(tag(b, votes[i]))}</span>
            </p>
            {b.note && <p className="alm-src">{tidy(noteNoJuan(b.note))}</p>}
            {origLines(b).length > 0 && (
              <details className="alm-orig">
                <summary><Shut t="点开看这部书当天还说了什么" /></summary>
                {/* 2026-12-17：《诹吉便览》与《协纪》同源，当天宜忌、神煞常一字不差，上面那部说过的不再列 */}
                {((ls) => (ls.length ? ls.map((l) => <p key={l}>{tidy(l)}</p>) : <p>{tidy(`和上面${nm(d.books.find((x, k) => k < i && origLines(x).length)!)}说的一样。`)}</p>))(origLines(b).filter((l) => !d.books.slice(0, i).some((x) => origLines(x).includes(l))))}
              </details>
            )}
          </li>
        )))}
      </ul>
      <p className="alm-src">{tidy(["按节气算，这天是", ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'][d.monthNo], "月、", d.ganzhi, "日。"])}</p>{/* 2026-12-17：《臞仙》分档、《诹吉》合算一部等计票说明不再给用户看 */}
      <FoldEnd />
      </details>
    </section>
  );
}


/**
 * 「我家」的孩子各列一行满月日（D-0019 追加确认：满三十天），已过去的不列；点了跳到那天。
 * 会员带那天的结论，与点进去看到的同一个接口；不合适时直接给前后最近的好日子（第三轮 B-24）。
 * 免费也给满月那天的等级（D-0021 第 26 点，D-10），取自免费预告；理由、最近的好日子仍是会员内容。
 */
function ManyueLines({ kids, hint, event, member, free, today, onPick }: { kids: Jia['kids']; hint: boolean; event: 'titai' | 'manyue'; member: boolean; free: boolean; today: string; onPick: (d: string) => void }) {
  const list = (kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth)).map((k) => ({ name: k.name || '孩子', date: manyueDay(k.birth), birth: k.birth })).filter((k) => k.date >= today && k.date <= MAX_DAY);
  return (
    <>
      {/* 第七轮 R10（k18）：没填孩子生日的那句，上面「宝宝哪天出生？」、免费预告已说过的不再说；只剩会员从分享链接进来时说 */}
      {hint && !kids?.some((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth)) && <p className="alm-src">{tidy('在上面「我家」里填上孩子的生日，就能算出满月是哪天，并直接看那天合不合适。')}</p>}
      {list.map((k) => <ManyueLine key={k.name + k.date} {...k} event={event} member={member} free={free} today={today} onPick={onPick} />)}
      {/* 第五轮 F-98：满月过了很久的，说明是补办的参考 */}
      {(kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && shiftDay(k.birth, 90) < today).map((k) => <p key={k.birth} className="alm-src">{tidy([k.name || '孩子', "满月已过，下面挑的日子是给补办的参考。"])}</p>)}
      {/* fix16 D-19：孩子都已出生的不再说剖腹产 */}
      {(kids ?? []).some((k) => k.birth > today) /* 第八轮 X2-5（n1）：没填孩子时不说 */ ? <p className="alm-src">{tidy('剖腹产、出院的时间以医生安排为准，这里不挑剖腹产的日子。')}</p> : null}
    </>
  );
}
function ManyueLine({ name, date, birth, event, member, free: isFree, today, onPick }: { name: string; date: string; birth: string; event: 'titai' | 'manyue'; member: boolean; free: boolean; today: string; onPick: (d: string) => void }) {
  // 宝宝的事按这个孩子的出生年看（1.23.0 B-05）
  const gz = yearGz(birth);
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
  // 第六轮 F-60：满月逢丁，按古书前移的前一天能剃的，页顶就说
  const prevDay = all.find((d) => d.date === shiftDay(date, -1));
  const lunar = useRemote(`lunarmy:${birth}`, () => import('../domain/lunarManyue').then((x) => x.lunarManyue(birth))).data;
  const [y, m, d] = date.split('-').map(Number);
  const notes = [
    leaf?.festival ? `这天是${leaf.festival}，家里人多半另有安排` : '',
    // 第四轮 F-15：挪一天那天本身也要合适，不依赖候选列表的相对位置
    // 第五轮 F-100：免费版看不到日历上这件事的等级，不叫人去点日历
    event === 'titai' && leaf?.ganzhi.startsWith('丁') ? `${m}月${d}日（出生第 30 天）是丁日：老规矩「满月即剃，逢丁挪一天」${j && !isGood(j) ? '，古书也说丁日不宜剃头' : ''}；${prevDay && prevDay.date >= today ? (isGood(prevDay) ? `满月逢丁，前一天 ${md(prevDay.date)} 也可以剃（${tierOf(prevDay)}）；` : `按古书前移一天是 ${md(prevDay.date)}（日历上标「逢丁前移」），那天古书合看是「${tierOf(prevDay)}」，也不宜；` /* fix16 B3-06（k14）：前移那天本身不宜的，页面直说 */) : ''}挪到哪天要看那天本身合不合适，${alt.length ? '可以从列出的候选日里挑' : member ? '可以点日历看前后几天' : '前后几天合不合适，开通会员可以逐日看'}` : '',
    event === 'titai' && leaf && /十五$/.test(leaf.lunarLabel) ? '这天是农历十五：老书对十五剃头说法不一（有的说大吉，有的说要避开），在意的可以挪一天' : '',
    // 第五轮 A-10：这天本身凶的，不再说「满月当天就可以剃」
    event === 'titai' && leaf && j && !leaf.ganzhi.startsWith('丁') && !/十五$/.test(leaf.lunarLabel) ? (isGood(j) ? '老规矩是满月当天剃；这天不碰上要避开的日子（天干逢丁的日子、农历十五），当天就可以剃' : `老规矩是满月当天就剃，但这天几部古书合看是「${levelText(j)}」，不宜剃头；${alt.length ? '可以改到上面列的满月后的好日子' : '可以点日历看前后几天'}`) : '',
    lunar && lunar !== date ? `按农历满一个月是 ${md(lunar)}，有的地方按这天办，可以点日历看那天` : '',
  ].filter(Boolean);
  return (
    <div className="alm-manyue-box">
      <button type="button" className="alm-manyue" onClick={() => onPick(date)}>
        {/* 第五轮 F-104：不合适的不先摆「大凶」，先说不宜、改到哪天 */}
        {/* 第六轮 F-74：还没出生的按预产期算，写明 */}
        {name}满月是 {y}年{m}月{d}日（{birth > today ? `按预产期 ${Number(birth.slice(5, 7))}月${Number(birth.slice(8))}日算，` : ''}出生当天算<span className="alm-nw">第 1 天</span>，这是<span className="alm-nw">第 30 天</span>）{/* 第九轮 U2（y1-T1）：数字与「天」不拆 */}{j && (isGood(j) ? <>，这天{event === 'manyue' ? '办满月酒' : '剃胎头'}：<b className="alm-tier-yi">{tidy(levelText(j))}</b> · {verdictOf(j)}</> : <>，这天不宜{event === 'manyue' ? '办满月酒' : '剃胎头'}（古书合看是「{levelText(j)}」）{alt.length ? '，可以改到下面的日子' : ''}</>)} ›
      </button>
      {alt.length > 0 && (
        <p className="alm-manyue-alt">
          满月后最近{alt.every((a) => tierOf(a) !== '平') ? '的好日子' : '能办的日子'}：
          {alt.map((a) => <button key={a.date} type="button" onClick={() => onPick(a.date)}>{md(a.date)}，{tierOf(a)}</button>)}
        </p>
      )}
      {notes.map((n) => <p key={n} className="alm-src">{tidy([n, "。"])}</p>)}
    </div>
  );
}

/** 坐向年神的白话。 */
const REGION_NAME: Record<HolidayRegion, string> = { cn: '中国大陆', hk: '香港', tw: '台湾', sg: '新加坡', my: '马来西亚', us: '美国联邦', ca: '加拿大联邦' };
// 第四轮 F-14：说的是房子坐的那一方（大门背后），不是大门朝的那一方
const SHA_PLAIN: Record<string, string> = {
  岁破: '当年太岁冲着房子坐的那一面，也就是大门对面的方向，不是大门这一面', // 第四轮 A-18
  三煞: '当年三煞落在大门背后这一方；三煞宜向不宜坐', // 第四轮 F-14
  年克山家: '当年的五行克这个坐向',
  阴府太岁: '当年天干与这个坐向的卦气相克',
};

/** 相主扶山（1.15.0，D-0011）：这一天与事主生年、住宅坐向的配合。写明是谁、降没降等（第三轮 B-03、B-04）。 */
function XzBlock({ xz, owners, zhu, j, jiaWord = '你家', ev, shop, xph = [], foreign = false }: { xz: NonNullable<NonNullable<Judged['zonghe']>['xz']>; owners: Record<string, string>; zhu?: Zhu; j?: Judged; jiaWord?: string; ev?: EventId; shop?: string; xph?: string[]; foreign?: boolean }) {
  const xphN = xph.length;
  const living = !!ev && LIVING_EV.has(ev);
  const [jia] = useJia();
  // 第四轮 F-83：「只避开相冲」与下面列的合、空亡、禄、贵人对不上；第五轮 A-03、F-11：室内装修不看房子朝向
  const head = ev && NO_SHAN.has(ev) ? '' /* 通读 C110：页头已说「不看房子朝向」 */ : xz.cls === '山重' ? '这件事主要看房子朝向，也看家里人的出生年' : xz.cls === '命重' ? '这件事主要看人的出生年' : xz.cls === '葬事' ? `丧葬只看这天和${owners.事主 === '过世的人' ? '过世的人' : '主祭的人'}是否正面相冲` : `这件事主要避开和${zhu?.gz && (!zhu.nv || zhu.one) ? owners.事主 ?? (jia.single ? '你' : '家里人') : '家里人'}相冲的日子，也看相合、空亡、禄、贵人`; // fix16 B3-03（k22）：只按一个人算的，不说「家里人」
  // 第八轮 R5（z5）：「X不主事，留意即可」读着像说他不算数，和冲煞一句同一说法
  const p = (r: string) => shopWord(plainXz(r.replace(/^只提醒：日支(\S)冲亡命本命(\S)（(.+)）$/, (_x, _d: string, m: string, t: string) => `这天冲过世的人的生肖（属${animalOf(m)}）：${t}`) /* 第八轮 R11-1（z9）：原文没翻成白话就露出来 */, jia.single, xz.cls === '葬事', owners), shop).replace(/：[^：；（]{1,10}?不主事，留意即可/g, '：当天留意即可');
  const all = [...xz.veto, ...xz.minor, ...xz.good, ...xz.notes];
  const STAY = (r: string) => /^不动工只提醒：/.test(r);
  const NV60 = (r: string) => /^《剋择讲义》六十女：/.test(r);
  const LIANG = (r: string) => r.startsWith('两说：');
  const liang = xz.notes.filter(LIANG);
  const nv60 = xz.notes.filter(NV60).filter((r) => !(jia.single && !jia.engaged && /夫星|反目|河上翁|天嗣|夫妻/.test(plainLine(r))));
  const nv60Ban = hourBanSay(nv60.map(plainLine), ev && COUPLE_EVENTS.has(ev) ? '新娘' : '女方');
  const nv60Rest = nv60.filter((r) => !(nv60Ban && HOUR_BAN_RE.test(plainLine(r))));
  // 第九轮 X11（z7-T6、z2-A1）：兼向三煞只对动工要紧——安床、安灶不展开；搬家的说白话，不出「坐乾山若兼亥，亥一侧落在今年三煞亥子丑」
  const stay = xz.notes.filter(STAY).filter((r) => !(/兼向三煞/.test(r) && (ev === 'anchuang' || ev === 'anzao'))).map((r) => r.replace(/坐\S山若兼\S+?，(\S)一侧落在今年三煞\S+?，要动工的请师傅定兼向/, '大门背后若偏向「$1」那一侧，那一侧今年逢三煞，要动工的请师傅定偏哪一侧'));
  // 第五轮 F-106：冲配偶为什么也降等；F-107：地支相冲和天克地冲差在哪
  const lead = zhu?.who?.[0] ?? '主事的人';
  // 1.27.0（D-0023 第 5 点）：冲另一位只提醒、不降等（服务器已不把它算进降等项），这里不再说「冲另一位降一等」
  const spouse = '';
  void lead;
  // 第九轮 X6（v8-B2、v9-B1、z8-T1）：这天已是大凶的不说「最多只算凶」；括号里不再塞「降一等」（显示时变成「所以差一些」）
  const dx = !!j && tierOf(j) === '大凶';
  const capSay = dx ? '单这一条就不宜' : '最多只算凶';
  const chongKind = [...xz.veto, ...xz.minor].some((r) => /天克地冲/.test(r)) && [...xz.veto, ...xz.minor].some((r) => /^日支\S冲/.test(r)) ? `只冲生肖的差一些；天干相克、地支又相冲的叫「天克地冲」，${capSay}` : [...xz.veto, ...xz.minor].some((r) => /天克地冲/.test(r)) ? `「天克地冲」是天干相克、地支又相冲，比只冲生肖重，${capSay}` : '';
  // 第四轮 F-19（k10）：这件事按主事人看，另一位被冲也写出来（只提醒，不改等级）
  const dz = j?.ganzhi?.[1];
  // 第六轮：一个人（女）gz、nv 是同一个人，不算「另一位」
  const nz = zhu?.nv && !zhu.one ? zhu.nv[1] : undefined; // D-0036 第 3 条
  const otherChong = dz && nz && '子丑寅卯辰巳午未申酉戌亥'.indexOf(dz) === ('子丑寅卯辰巳午未申酉戌亥'.indexOf(nz) + 6) % 12 && !all.some((r) => r.includes(`冲`) && r.includes(nz)) ? `这天${j && zhu?.nv && tkdc(j.ganzhi, zhu.nv) ? `正冲${owners[nz] ?? '另一位'}（${zhu.nv}年生，属${animalOf(nz)}）` /* 第十轮回归 g1：和结论同一说法（正冲照写） */ : `和${withShu(owners[nz] ?? '另一位', animalOf(nz))}的生肖相冲`}；这件事按${zhu?.who?.[0] ?? '主事的人'}看，不因此降等，在意的可以另挑` : '';
  // fix16 D-18（x19）：宝宝的事，这天的天干克孩子出生年的天干，日子这段也说一句（时辰里「能调和这天克孩子的不利」不再是第一次提到）；只提醒，不改等级
  const WX: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
  const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
  const kg = zhu?.gz?.[0], dg = j?.ganzhi?.[0];
  const kidKe = ev && KID_EVENTS.has(ev) && kg && dg && KE[WX[dg]] === WX[kg] && !all.some((r) => /天克地冲/.test(r)) ? `这天的天干${dg}（${WX[dg]}）克${owners.事主 ?? jiaWord}出生年的天干${kg}（${WX[kg]}），是轻的不合，留意即可` : '';
  // 第二次回归 F 新 2：已经是凶、降不下去的，不写「△ 降一等」（和「为什么」里「不再往下降」同一说法）
  const hunDown = (j?.zonghe?.why.slice(1) ?? []).filter((w) => /，降一等$/.test(w) && !/^(杨公忌|往亡|归忌|另有 \d+ 条旧书讲究)/.test(w) && !/^这天(的地支冲今年太岁|是赤口日|是天贼日|\S宿值日|是咸池日|是六不成日|是田痕日)/.test(w) /* 补做2（z9-A2）：当天的神煞（server/zonghe.ts d28Down）在下面「✕ 不利」里列，配合栏不再说一遍 */) /* 旧讲究那条不是和你家合不合，下面「✕ 不利」里说 */.map((w) => hunPlain(w.replace(/，降一等$/, '')));
  // fix14 K24（k14）：冲到家里人（长辈等，只提醒）、下面另列相刑相破、冲另一位的，第一句不说「没有冲、合」
  // fix15 T19（n1）：考试、理发这类只看去办的人，冲到家里别人不在这里说（冲煞一栏照列）
  const famHit = j && !(ev && FOR_WHO.has(ev)) && !foreign ? chongFamily(jia, `?${chongZhi(j.ganzhi)}`, nowClock().day, j.ganzhi).filter((h) => !(zhu?.who ?? ([] as string[])).includes(h.name) && h.name !== '你' && !(ev && BIZ_EV.has(ev) && (jia.kids ?? []).some((k) => (k.name || '孩子') === h.name)) /* 第九轮 X8（u5-B2）：签约、开业这类不用孩子出面，同分享 kidOff */) : [];
  const below = xphN + (otherChong ? 1 : 0) + xz.notes.filter((r) => !TAISUI(r)).length;
  const noneLine = famHit.length || below
    ? [hunDown.length ? `${hunDown.join('；')}，${hunDown.length > 1 ? '各' : '已'}降一等（见下）` : '没有要降等的不利', famHit.length ? `${chongSayEv(famHit, animalOf(famHit[0].gz[1]), '这天', famHit.map((h) => h.name), ev, zhuFor(jia)?.who)}，不降等` /* fix16 B1-01：和结论同一句（正冲照写）；第十轮回归 g2：为孩子办的事爸妈不说「不主事」 */ : '', below ? '和家里人生肖的冲、合等见下面几行，只提醒、不改等级' : ''].filter(Boolean).join('；')
    : hunDown.length ? `${hunDown.some((w) => /冲/.test(w)) ? '' : `当天和${jiaWord}的生肖、出生年没有冲、合；另有`}${hunDown.join('；')}，${hunDown.length > 1 ? '各' : '已'}降一等（见下）` /* 第八轮 R13-2（k14） */ : '没有要降等的不利，也没有特别相合';
  // fix15 T23（w7）：同一块里又「△ 降一等」又「✓ 很合／最好」时说清为什么没抵消（或一升一降相抵）
  const tr = j ? tierTrace(j, { single: jia.single, owners }).steps : [];
  // 第八轮 X5-1（w7、n1）：称呼按这件事的人、不利写出是哪几条（在上面），条数照实
  const minorWhat = [...new Set(xz.minor.map((r) => p(r).replace(/^这天(是|逢|有)?/, '').replace(/（[^）]*）/g, '').replace(/，.*$/, '')))].join('、');
  const goodWhat = p(xz.good[0] ?? '').replace(/^这天(是|有|和)?/, '').replace(/（[^）]*）/g, '').replace(/，.*$/, '');
  const hx = heXing(xz.good.map(p), xph);
  // 补做2（k12-R4）：升了一等又降回来的，结论第一句已说「本来更好，但……好坏相抵」，这里不再说第二遍
  const mix = xz.good.length > 0 && xz.minor.length > 0 && !xz.veto.length && !tr.some((x) => /，升一等成/.test(x))
    ? `有${goodWhat || `和${jiaWord}相合`}，但这天逢${minorWhat}（见上）${tr.some((x) => /很合.*不再往上升/.test(x)) ? '，所以差一些' : tr.some((x) => /很合.*升一等成/.test(x)) ? '，好坏相抵' : '，所以没有更好'}`
    : '';
  return (
    <div className="alm-xz">
      {/* 第六轮 F-54（D-0023 第 6 点）：丧葬写过世的人（哪年生）或主祭的人，不写「我家」的称呼 */}
      <p className="alm-why-note">{tidy([<b>{tidy(living ? `和${jiaWord}的配合` : xz.cls === '葬事' ? (zhu?.wang ? `和过世的人（${zhu.wang}年生）的配合` : '和主祭的人的配合') : `和${jiaWord}的配合`)}</b>, tidy(!living && xz.cls !== '葬事' && !head ? '' : `（${living ? `做寿材、修生基是给在世的人办的，按${jiaWord}本人的生年看` /* 第二十轮 M2 */ : xz.cls === '葬事' ? (zhu?.wang ? `按过世的人看：正面相冲的日子不选，只冲生肖的${ev === 'anzang' || ev === 'chubin' ? `${eventLabel(ev).replace(/（.*$/, '')}降一等` : '当天留意即可' /* 第九轮 X11（z9-A1、z9-T1） */}` /* 第二十轮 M4：烧灵屋等不说「安葬」；第八轮 R11-1（z9）：只有安葬、出殡降等（server/xiangzhu.ts WANG_DOWN） */ : '主祭的人、孝子被冲的当天留意即可；填了过世的人的生日按过世的人看') : head}）`, 4)])}</p>
      {/* 第六轮 F-51：婚嫁冲新娘、新郎，「几部书怎么说」里已说，这里不再说第二遍 */}
      {/* 一个人既当主事人又当女主人时同一句只列一次（第六轮 A-11） */}
      {[...new Set(xz.veto.filter((r) => !(ev === 'jiaqu' && /^日支\S冲女命本命/.test(r) && j?.zonghe?.why.some((w) => /冲新(娘|郎)/.test(w)))).map(p))].map((x) => <p key={x} className="is-bad">{tidy([dx ? "✕ 不宜：" : "✕ 不宜（最多只算凶）：", x.replace(/，古书说最要避开$/, '') /* 补做2（x18-B4）：结论已说「最要避开」，依据只说犯了什么 */])}</p>)}
      {xz.minor.length > 0 && !xz.veto.length && <p className="is-minor">{tidy(["△ 稍有不利：", xz.minor.map(p).join('；'), spouse])}</p>}
      {xz.minor.length > 0 && xz.veto.length > 0 && <p className="is-minor">{tidy(["△ 另有：", xz.minor.map(p).join('；')])}</p>}
      {/* 补做2（k12-R4）：既六合又相刑的，并进「✓ 六合」那一行（同日课单 heXing），不再另起一行 */}
      {hx.good.map((r) => <p key={r} className="is-good">{tidy(["✓ ", tidy(r)])}</p>)}
      {/* 第五轮 F-74：「只搬进去、不动工就不受影响」几条并成一句；F-86：太岁冲生肖已在页顶说过 */}
      {stay.length > 0 && <p className="alm-why-note">{tidy(`· 留意：房子坐的那一方（大门背后）${stay.map((r) => p(r).replace(/^只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：房子坐的那一方（大门背后）/, '').replace(/^只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：/, '').replace(/^今年「五黄」到了房子坐的那一方（大门背后）$/, '今年「五黄」到了这里')).join('，又')}：${ev === 'anchuang' ? '只安床、不动工就不受影响' : ev === 'anzao' ? '只安灶、不动工就不受影响' : '只搬进去、不动工就不受影响；要装修另挑「室内装修」的日子'}`) /* fix16 B3-14（x17）：安床、安灶页不说「只搬进去」（同日课单 noWorkTail） */}</p>}
      {xz.notes.filter((r) => !STAY(r) && !TAISUI(r) && !NV60(r) && !LIANG(r)).map((r) => <p key={r} className="alm-why-note">{tidy(`· 留意：${p(r)}`)}</p>)}
      {/* 第八轮 R13-3（z10）：六十女那几条是只提醒的旧俗讲究，收进折叠（D-0029）；一个人不看夫星、反目、公公、子嗣这几条 */}
      {nv60.length > 0 && (
        <details className="alm-why-all alm-tips">
          <summary><Shut t={sayPage(`还有 ${nv60Rest.length + (nv60Ban ? 1 : 0)} 条旧俗讲究（按女方出生年）`) /* 第九轮 X10：折叠标题也过这一页的叫法 */} /></summary>
          {nv60Ban && <p className="alm-why-note">{tidy(`· ${nv60Ban}`)}</p>/* 第八轮 T6.2（安床 2/26）：几条「时辰不要选」合成一句 */}
          {nv60Rest.map((r) => <p key={r} className="alm-why-note">{tidy(`· ${minnanPlain(plainLine(r)).replace(/（只提醒[^）]*）$/, '')}`)}</p>)}
        </details>
      )}
      {/* 补做2（z8-T2）：书上两说（如庚年贵人丑未、寅午）只提醒、不改等级，对一般人太细，收进折叠 */}
      {liang.length > 0 && (
        <details className="alm-why-all alm-tips">
          <summary><Shut t={`书上另有一说（${liang.length} 条，不影响等级）`} /></summary>
          {liang.map((r) => <p key={r} className="alm-why-note">{tidy(`· ${p(r)}`)}</p>)}
        </details>
      )}
      {chongKind && <p className="alm-why-note">{tidy(`· ${chongKind}`)}</p>}
      {otherChong && <p className="alm-why-note">{tidy(`· 留意：${otherChong}`)}</p>}
      {kidKe && <p className="alm-why-note">{tidy(`· 留意：${kidKe}`)}</p>}
      {/* 第八轮 T3.4（k12、z2、z6）：配合栏不讲「相合没有因此升一等」（原 noRaise 一行删去）；X5-1（w7、n1）那句写明好在哪、逢了什么，照留 */}
      {mix && <p className="alm-why-note">{tidy(`· ${mix}`)}</p>}
      {/* 第六轮 A-08（w1）：婚嫁的婚凶年、不利月这类降等不在这里列，但要说一句，不说「没有要降等的不利」 */}
      {!xz.veto.length && !xz.minor.length && !xz.good.length && <p className="alm-why-note">{tidy(`· ${noneLine}`)}</p>}
      {hx.xph.length > 0 && <p className="alm-why-note">{tidy(`· ${xphLine(hx.xph)}` /* 第八轮 X4-6（x3）：不再「· 留意：」开头 */)}</p>}
    </div>
  );
}

/** 「最好的时辰」一行（没填「我家」时；婚嫁写「迎亲、拜堂」）：和分享、出日课同一挑法，夜里的另说一句（第四轮 C-01、C-02、C-04、C-28）。 */
/** landingHs：从分享链接打开、正看分享的那一天时，链接里的好时辰（fix16 B2-05c：不说「分享出去写的也是这个」，说和分享时的同不同）。 */
const landTail = (best: { zhi: string }[], landingHs: string[], paren = false) => { const t = !landingHs.length ? '' : byClock(best).map((h) => h.zhi).join('') === landingHs.join('') ? '和分享时写的一样' : '这是按你这里算的；分享时写的见上面「好时辰」'; return t && (paren ? `（${t}）` : `${t}。`); };
/** 第九轮 X5（x18-T5）：时段里的好时辰都在交节以前（时辰盘标「大吉（交节前，按上月）」）时，「X–Y 点没有好时辰」改说清楚。 */
const preJieGood = <L extends string | undefined>(line: L, hours: { zhi: string; verdict: string; notes?: string[] }[], win: string | undefined, n: number) =>
  !n && hours.some((h) => (win ?? hourWindow()).includes(h.zhi) && jieTag(h) === '交节前，按上月' && ['大吉', '吉', '次吉'].includes(h.verdict)) ? line?.replace(/^(\d+–\d+ 点)没有好时辰/, '$1的好时辰都在交节以前，不推荐；交节以后也没有好时辰') as L : line;
function BestLine({ hours, ban, hard, win, ev, landingHs }: { hours: NonNullable<AlmanacBasisAnswer['hours']>; ban: Set<string>; hard?: Set<string>; win?: string; ev: EventId; landingHs?: string[] }) {
  const n = bestHours(hours, ban, win).hours.length;
  const line = preJieGood(hoursLine(hours, ban, win, ev, hard), hours, win, n);
  if (!line || !HOURS_LINE.test(line)) return null;
  const night = nightGood(hours, ban, win);
  // fix16 B3-09（w7）：「能用的只在时段外：……」已列出时段外的时辰，不再折一个「时段外还有」说第二遍
  const outSaid = n === 0 && /能用的只在时段外：/.test(line);
  return (
    <>
      <p className="alm-why-note">{/* 第五轮 C-14：出行直说几点出门 */}{tidy((ev === 'jiaqu' ? '迎亲、拜堂（按嫁娶挑时辰）：' : ev === 'chuxing' ? '几点出门：' : '') + (outSaid ? line.replace(/(能用的只在时段外：[^；]*)/, `$1（${nightUse(ev, night.some((h) => h.zhi === '卯' || h.zhi === '寅'), night.some((h) => h.zhi === '辰'), EVE(night))}）`) : line).replace(/^好时辰：/, ev === 'jiaqu' || ev === 'chuxing' ? '' : '最好的时辰：') + (landingHs ? landTail(bestHours(hours, ban, win).hours, landingHs, true) : ''))}</p>
      <OtherHours hours={hours} ban={ban} win={win} why={(h) => hourBads(h)} skip={n ? undefined : xphFallback(hours, ban, win ?? hourWindow(), hard)?.h.zhi} />
      {jieSay(hours) && <p className="alm-why-note">{tidy(`${jieSay(hours)}。`)}</p>}
      {night.length > 0 && !outSaid && <NightGood hours={night} win={win} ev={ev} />}
    </>
  );
}

/**
 * 推荐时辰的两句补充：祈福推荐到酉时时说寺庙多已关门（第五轮 C-24）；看的是今天、推荐的时辰都已过去时直说（C-27）。
 */
function endedHours(date: string, hours: { zhi: string }[]) {
  const now = nowClock();
  const ended = new Set<string>();
  if (date === now.day) for (const { zhi } of hours) {
    // 子时跨午夜，当天 23 点仍可用。
    const i = ZHI12.indexOf(zhi);
    if (i > 0 && 2 * i + 1 <= now.h) ended.add(zhi);
  }
  return ended;
}

function HourNotes({ hours, ban, win, ev, date }: { hours: NonNullable<AlmanacBasisAnswer['hours']>; ban: Set<string>; win?: string; ev: EventId; date: string }) {
  const best = bestHours(hours, ban, win).hours;
  const ended = endedHours(date, best);
  const over = best.length > 0 && best.every(h => ended.has(h.zhi));
  return (
    <>
      {ev === 'qifu' && best.some((h) => h.zhi === '酉') && <p className="alm-why-note">{tidy('去寺庙的留意：多数寺庙傍晚就关门，酉时（17–19 点）适合在家上香、还愿。')}</p>}
      {!over && ended.size > 0 && <p className="alm-why-note">{tidy(["今天的", [...ended].join('、'), "时已过。还可看", best.filter(h => !ended.has(h.zhi)).map(h => h.zhi).join('、'), "时。"])}</p>}
      {over && <p className="alm-why-note">{tidy('推荐的时辰今天都已经过了；今天还要办的，看下面时辰盘里还没过、不凶的时辰。')}</p>}
    </>
  );
}

/** 时段里没进推荐的（第五轮 C-06、C-05）：次吉的也能用；犯这件事专门忌讳的不推荐，说清为什么。say：按你家挑时给原因。 */
function OtherHours({ hours, ban, win, why, say, skip }: { hours: NonNullable<AlmanacBasisAnswer['hours']>; ban: Set<string>; win?: string; why: (h: NonNullable<AlmanacBasisAnswer['hours']>[number]) => string; say?: (h: NonNullable<AlmanacBasisAnswer['hours']>[number]) => string; skip?: string }) {
  const { more, second, flawed: flawed0 } = dayOthers(hours, ban, win);
  const flawed = flawed0.filter((h) => h.zhi !== skip); // 第九轮 X5：上面已退一步给了的时辰，这里不再「不推荐」
  return (
    <>
      {more.length > 0 && <p className="alm-why-note">{tidy(`${more.map((h) => hourLabel(h)).join('、')}也很好。`)}</p>}
      {/* 1.26.0（D-0022 第 20 点）：时段内的次吉当可选，写「也可以」 */}
      {/* 第三次回归 t2（pk3 照实记录）：备选也是给人用的，相刑相破相害和推荐行同一说法「只作提醒，不影响推荐」 */}
      {second.length > 0 && <p className="alm-why-note">{tidy(`也可以（次吉，比上面差一点）：${second.map((h) => `${hourLabel(h)}${say ? `——${recMind(say(h))}` : ''}`).join('；')}`)}</p>}
      {flawed.length > 0 && <p className="alm-why-note">{tidy(`不推荐：${flawed.map((h) => `${hourLabel(h)}，${why(h) || '这件事忌这个时辰'}`).join('；')}`)}</p>}
    </>
  );
}

const wangGzOf = (z?: Zhu) => z?.wang;
/** 看病的时辰收起来（第六轮 C-11，D-0023 第 24 点）。 */
const qiuyiFold = (ev: EventId, node: ReactNode) => (ev === 'qiuyi' ? <details className="alm-why-note"><summary><Shut t="想讲究的，点开看时辰" /></summary>{node}</details> : node);
/** 按店铺排时辰时，「房子朝向」说成店门（第五轮 C-01）。 */
// 第六轮 B-20：「房子坐的那一方（大门背后）」也换成店
const shopWord = (s: string, shop?: string) => (shop ? s.replace(/房子(这个)?朝向/g, `「${shop}」大门朝向`).replace(/房子坐的那一方（大门背后）/g, `「${shop}」坐的那一方（店门背后）`).replace(/房子坐向/g, `「${shop}」的坐向`) : s);

/** 时段外吉时那一句（第六轮 C-01）：出行说出发，理发说店开门，剃胎头说只作参考，其余说清早、夜里办。 */
// 第七轮 C-13（x2）：签约推荐 9–19 点，辰时 7–9 点在时段外，说「上班前赶早签的可用」
// 第八轮 X7-1（x2、z6）：eve＝时段外有傍晚、晚上（酉、戌时）的——开业晚上开张、签约下班后签都用得上
export const nightUse = (ev: string | undefined, early: boolean, chen = false, eve = false) =>
  ev === 'chuxing' ? `${early ? '清早出发、' : ''}夜里动身的可用` : ev === 'titou' ? '太早或太晚，理发店多半没开门，只作参考' /* fix16 B3-05（y1）：「店里开门的可用」和「时段外」自相矛盾 */ : ev === 'titai' ? '一般不在这时给宝宝剃，只作参考'
    : ev === 'qiyue' && chen ? (eve ? '7–9 点是上班前、晚上是下班后，赶早或晚上签的可用' : '7–9 点是上班前，赶早签的可用；其余太早或太晚，只作参考') : ev === 'qiyue' && eve ? '晚上下班后签的可用' : ev === 'kaiye' && eve ? '晚上开张的可用' : ev === 'kaiye' || ev === 'qiyue' ? '太早或太晚，一般用不上，只作参考' : `${early ? '清早、' : ''}夜里办的可用`;
const EVE = (hs: { zhi: string }[]) => hs.some((h) => '酉戌'.includes(h.zhi));
/** 推荐时段外的吉时（D-0021 第 16 点）：折起来另列，不叫首选。 */
function NightGood({ hours, win, ev }: { hours: { zhi: string; range: string; verdict: string; notes?: string[] }[]; win?: string; ev?: EventId }) {
  // 1.26.0（D-0022 第 12 点）：出殡下葬先挑上午，午后能用的另列
  const am = win === hourWindow('anzang');
  return (
    <details className="alm-why-note is-night">
      {/* 第五轮 C-04：不说「一般用不上」——赶早班车、清早出发的正用得上 */}
      {/* 第六轮 C-01：按事说，「出发」只给出行 */}
      {/* 第五轮 C-16（回归）：凌晨、夜里的不叫「午后」 */}
      <summary>{tidy(am ? `${[hours.some((h) => '午未申酉'.includes(h.zhi)) && '午后', hours.some((h) => !'午未申酉'.includes(h.zhi)) && '夜里、凌晨'].filter(Boolean).join('和')}能用的还有 ${hours.length} 个吉时（出殡下葬一般不过午，按当地习惯）` : `另外还有 ${hours.length} 个吉时在清早或夜里（${nightUse(ev, hours.some((h) => h.zhi === '卯' || h.zhi === '寅'), hours.some((h) => h.zhi === '辰'), EVE(hours))}）`)}</summary>
      {/* 通读 C31：出殡下葬先列午后的，再列夜里、凌晨的，各按钟点 */}
      {tidy((am ? [...hours].sort((a, b) => ((ZHI12.indexOf(a.zhi) + 6) % 12) - ((ZHI12.indexOf(b.zhi) + 6) % 12)) : byClock(hours)).map((h) => `${hourLabel(h)}${h.verdict}`).join('、')) /* 全角括号后不再加空格 */}
    </details>
  );
}

/**
 * 按你家挑时辰：直接取自下面的时辰盘（已合入你家的冲合与化解），不另算。
 * 第四轮 C-01、C-02：和「最好的时辰」、分享、出日课同一张清单（7–21 点的大吉、吉），每个写合你家的理由；夜里的另起一行「夜里还有」；
 * 写明是谁（C-09）；凶日先说一句（C-20）。时辰吉凶不改。
 */
/** shop：按店铺的大门排时辰时的店名（第五轮 C-01：理由不说「房子朝向」，标题不说「按你家」）。 */
function XzHours({ date, hours, owners, ban, hard, win, badDay, ev, grave = false, jiaWord = '你家', shop, ppl, landingHs }: { date: string; landingHs?: string[]; hours: NonNullable<AlmanacBasisAnswer['hours']>; owners: Record<string, string>; ban: Set<string>; hard?: Set<string>; win?: string; badDay: boolean; ev: EventId; grave?: boolean; jiaWord?: string; shop?: string; ppl?: HourPeople }) {
  const [jia] = useJia();
  // 第四轮 F-14（n3）：丧葬说坟的坐山，不说房子
  const name = (w: string) => shopWord(plainXz(w, jia.single, grave, owners), shop);
  const mine = (l: string[]) => l.filter((w) => w.startsWith('你家：')).map((w) => name(w.slice(3)));
  const say = (h: (typeof hours)[number], rec = false) => {
    const raw = h.good.filter((w) => w.startsWith('你家：')).map((w) => w.slice(3));
    const fix = [...new Set(raw.map(xzFixWhat).filter(Boolean))];
    const rest = raw.filter((w) => !xzFixWhat(w)).map(name);
    const who0 = grave ? (ppl?.some(([n]) => n === '过世的人') ? '冲过世的人的生肖' : '冲主祭的人的生肖') : jia.single ? '冲你的生肖' : '冲家里人生肖';
    const xz = fix.length ? [...rest, `能化解这天${fix.join('、').replace(/冲家里人生肖/g, who0) /* 第八轮 X6-3（z10）、R11-1（z9） */}的不利`] : rest;
    // 没有合你家的，就用时辰盘那一句（等级怎么来的、降了什么都在里面）
    const flaw = hourBads(h, name);
    // 第五轮 A-46：大吉不说「打了折扣」，说吉多于凶
    // 第六轮回归 C-09、C 新发现：「能化解这天五行耗泄房子朝向」按店铺写店、安葬写坟的坐山
    // 第六轮回归 C-15：合你家的理由后面也带上相刑相破害提醒（原来漏了，推荐第二名的提醒看不到）；推荐里只说「只作提醒」，不叫人避开推荐的时辰
    if ([...xz, ...h.good, ...h.bad].some((t) => /时辰化解不了/.test(t))) return '这天冲得太重，时辰化解不了，只在不得不这天办时参考'; // 第八轮 X7-5（k23）
    const mind = xz.length ? mindOf(h, ppl, shop, flaw) : []; // 第九轮 X5（v13-T2）：前面已说「和这天有些不和」的，不再接「只是和这天稍有相犯」
    const out0 = xz.length ? `${xz.join('；')}${flaw ? (h.verdict === '大吉' ? `；虽${flaw}，吉多于凶` : `；但${flaw}，所以差一点`) : ''}${mind.length ? `；只是${mind.join('、')}，介意的可避开` : ''}` : hourWhy(h, name, ppl, shop).replace(/。$/, '');
    const out = rec ? recMind(out0) : out0;
    return grave ? out.replace(/房子(这个)?朝向/g, '坟的坐山') : shopWord(out, shop);
  };
  const xiong = (h: (typeof hours)[number]) => h.verdict === '凶' || h.verdict === '大凶';
  const { hours: best, fallback } = bestHours(hours, ban, win);
  const ended = endedHours(date, best);
  const displayHours = ended.size ? [...best].sort((a, b) => Number(ended.has(a.zhi)) - Number(ended.has(b.zhi))) : best;
  const night = nightGood(hours, ban, win);
  const span = windowText(win ?? hourWindow());
  const u = usableWhenNone(hours, ban, win ?? hourWindow());
  const xf = xphFallback(hours, ban, win ?? hourWindow(), hard);
  // fix15 T3：盘上不凶、只因这件事另有忌不推荐的（和时辰盘上标「不推荐」同一份）
  const offs = byClock(hours.filter((h) => !xiong(h) && (evFlawed(h) || ban.has(h.zhi))));
  const lab = (h: (typeof hours)[number]) => `${hourLabel(h).slice(0, -1)}，${h.verdict}）`;
  // 第八轮 X7-1（x2）：签约不列半夜、凌晨的时辰（像凑数），只留上班前的辰时、下班后的戌时
  const outU = ev === 'qiyue' ? u.out.filter((h) => '辰戌'.includes(h.zhi)) : u.out;
  const noneWay = u.calm.length ? `，不凶的有${byClock(u.calm).slice(0, 2).map(lab).join('、')}` : u.after.length ? `；交节以后能用的只有${u.after.map(afterLabel).join('、')}` : outU.length ? `，能用的只在时段外：${byClock(outU).map(lab).join('、')}（${nightUse(ev, outU.some((h) => h.zhi === '卯' || h.zhi === '寅'), outU.some((h) => h.zhi === '辰'), EVE(outU))}）；白天办的，建议另挑一天` : offs.length ? `；时辰盘上不凶的只有${offs.map(lab).join('、')}，这件事另有忌（见下面「不推荐」），也不能用；建议另挑一天` : '，时辰盘上也没有不凶的；建议另挑一天';
  // 第五轮 C-25：白天办的事不列夜里冲你家的时辰（时段外的本来就不推荐）
  const bad = hours.filter((h) => xiong(h) && mine(h.bad).length && (win ?? hourWindow()).includes(h.zhi));
  return (
    <div className="alm-xz-hours">
      <h3 className="alm-basis-title">按{shop ?? jiaWord}挑时辰{ev === 'jiaqu' ? '（迎亲、拜堂）' : ev === 'chuxing' ? '（几点出门）' : ev === 'kaoshi' ? '（几点出门去考试、面试）' : ''}</h3>
      {badDay && <p className="alm-why-note">{tidy('下面的时辰只在不得不这天办时参考。') /* 第九轮 X6（z9-A3、z10-A2）：顶上已说这天不宜，这里不再说第二遍 */}</p>}
      {best.length ? (
        <>
          {fallback && <p className="alm-why-note">{tidy([span, best.length > 1 ? "的时辰都一般，挑这几个次吉的：" : "的时辰都一般，挑这个次吉的："]) /* 第九轮 X5（z2-T2）：只有一个不说「这几个」 */ /* 第八轮第二轮 z2：不说「没有大吉、吉的时辰，也可以」 */}</p>}
          {displayHours.map((h) => <p key={h.zhi}>{tidy([<b>{tidy([ended.has(h.zhi) && '已过 · ', recLabel(h, ev), h.verdict])}</b>, "：", tidy(say(h, true))])}</p>)}
          {!badDay && landingHs && landingHs.length > 0 && <p className="alm-why-note">{tidy(landTail(best, landingHs))}</p>}
          {/* fix16 B3-26（k9）：推荐只在下午等，考试、面试定在别的时辰的怎么办 */}
        </>
      ) : <p className="alm-why-note">{/* 第六轮 C-08、回归 C-06：和分享、卡上同一份（usableWhenNone），交节后段能用的直说；R-YXJ-2D0-009：婚嫁只剩刑破害新人的，退一步列一个 */}{tidy(xf ? `${xphSay(xf, win ?? hourWindow())}。` : [preJieGood(`${span}没有好时辰`, hours, win, 0), noneWay, "。"])}</p>}
      <OtherHours hours={hours} ban={ban} win={win} why={(h) => hourBads(h, name)} say={say} skip={best.length ? undefined : xf?.h.zhi} />
      {jieSay(hours) && <p className="alm-why-note">{tidy(`${jieSay(hours)}。`)}</p>}
      {/* fix16 B3-09（w7）：上面「能用的只在时段外」已列过这几个时辰，不再折一个「时段外还有」说第二遍 */}
      {night.length > 0 && !(!best.length && !u.calm.length && !u.after.length && u.out.length) && <NightGood hours={night} win={win} ev={ev} />}
      {/* 第八轮第二轮 z8（夜班护士）：理发、洗澡、看病这类个人小事，夜里办的知道去哪看 */}
      {(ev === 'titou' || ev === 'muyu' || ev === 'qiuyi') && <p className="alm-why-note">{tidy('上夜班、夜里办的，夜里的时辰在下面时辰盘里看。')}</p>}
      {/* 第六轮 C-03、C-04：每个时辰一行，理由去掉重复的「X时：」前缀、同一句不说两遍，两条之间写「又」 */}
      {bad.map((h) => <p key={h.zhi} className="alm-why-note">{tidy(`避开${hourLabel(h)}：${[...new Set(mine(h.bad).map((r) => r.replace(/^\S时：/, '')))].join('；又')}`)}</p>)}
      <details className="alm-src">
        <summary><span>出处<Shut t="（5 部，点开看）" /></span></summary>
        《协纪辨方书》《造命宗镜集》《地理正义铅弹子砂水要诀》《滴天髓》《剋择讲义》。《滴天髓》是讲八字的书，这里只借它「通关」的道理：这天的五行克{jia.single ? '你' : '家里人'}的出生年时，挑能从中调和的时辰。
      </details>
    </div>
  );
}
