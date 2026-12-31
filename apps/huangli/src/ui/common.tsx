/**
 * 共用部件（迁自 Wengua_Meihua@1549c7c apps/mobile/src/ui/AlmanacSheet.tsx：useRemote、AlmanacLeaf、AlmanacLock）。
 * 改动：撕页加时间基准说明入口；吉凶除颜色外都带文字。
 */
import { openRounds } from '../services/rounds';
import { short4 } from '../domain/short4';
import { animalOf } from '../domain/animalOf';
import { hint } from './hint';
import { oftenItems, useOften } from './useOften';
import { NO_HOUR_SAY, eventLabel, noHourSay } from '../domain/eventSay';
export { animalOf, hint, oftenItems, useOften, eventLabel, NO_HOUR_SAY, noHourSay };
import { byCourt } from '../domain/errand';
import { fullMoonDays } from '../domain/fullMoonDays';
import { Suspense, createContext, useContext, useEffect,  useReducer, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { cityName, overseas, chosenZone, eventWhere, pageEvent, setEventWhere, workOffset, EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS, showLabel, tierOf, type AlmanacJudgedData, type AlmanacLeafData, type EventId } from '../domain/almanacShared';
import { OWN, STEP_NAME } from '../domain/after';
import { keepShown, keptShown } from '../domain/shownQ';
import { aboutWork, apartFrom, helpInBook, helpKind, isDream, isUnsure, loadHelp, useHelp } from '../domain/helpGate';
import { askSpan, splitOff, loadAsk } from '../domain/askLate';
import { HelpCard, HelpLine, here, PhoneLine, preloadCard } from './HelpLine';
import { mindLine } from '../domain/helpTel';
import { useIme } from './ime';
import { endR, NwFit, pageFar, sayPage, squeeze, tidy, tidyUser, withGo } from './tidy';
import { backIntoView } from './motion';
import { fetchLeaf,   peekTerms, peekLeaf,  setWhereCn, whereCn } from '../services/api';
import { CERT, KID_EVENTS } from '../services/pickArgs';
import { readFamily, zhiOf } from '../services/family';
import { chongFamily, partnerLabel, familyGz, gzOfYear, jiaNames, setWho, useJia, useJiaStore, zhuFor, leadBirth, meBirth, meSide, type Jia } from '../services/jia';
import { minorWay, sayYear, shareYear, spouseWay, thatYear } from '../domain/calendarShare';
import { cutEarly, goneToday, onlyNow } from '../domain/decisive';
import { lunarMD } from '../domain/ya';
import { YANKE_FEST, folkFixedOf, localDay, tierWord } from '../domain/almanacShared';
import { RANK_RULE, dayOnly, bestCaution, bestWhy, jumpName, onlyBest, onlyHours, worstWhy, type rankMonth } from '../domain/rank';
import { AlmanacLock, LockLine, ChunkFailed, Opening, late, lazyRetry, retryAll, useNetOnce, useRemote, isOffline } from './shell';
export { AlmanacLock, LockLine, ChunkFailed, Opening, late, lazyRetry, retryAll, useNetOnce, useRemote, isOffline };
export { ZoneSelect } from './shell';
import { EVENT_PLAIN } from '../domain/eventPlain';
import { BIG_IDS, yiOrder } from '../domain/plain';
import { bjLocal, guiyueDay, jieLocalDay, noHourDay, nowClock, ymd } from '../domain/almanacShared';
import { land } from './stay';

// 交节时刻要用 lunar-javascript（约 285KB）：按需加载，不进首屏主包（第三轮 M-08）；加载好之前这一行先不显示
let jjMod: typeof import('../domain/jiaojie') | null = null;
let jjLoad: Promise<void> | null = null;
// need：今日页只在节气当天才要（第四轮 M-10：每天都下这一包，和时辰请求抢带宽）
/**
 * 撕页上初一、十五、望日的小字（第四轮 H-17）。2026-12-15：望日按天文月圆那天（D-0028 Q49，与判定同一套月相，北京日期），
 * 原来十五一律写「十五（望日）」，2025–2028 年 49 次望只有 19 次在十五。
 */
export const ldayOf = (date: string, lunarLabel: string): string => {
  const wang = fullMoonDays.has(Date.parse(date) / 86400000);
  if (/初一$/.test(lunarLabel)) return '初一';
  if (/十五$/.test(lunarLabel)) return wang ? '十五（望日）' : '十五';
  return wang ? '望日（月圆）' : '';
};

/**
 * 第八轮二 today#13（D3-3，伦敦 1/5 当地 14:10 交节）：交节落在白天（7–21 点）的，「白天没有能用的时辰」后补一句交节后的也不好，
 * 免得人以为还按北京的钟点算。text：useJiaojie 给的那句（海外带「当地 M月D日H时」）。
 */
export function jieDayTail(text: string, date: string): string {
  const loc = /当地 ?(\d+)月(\d+)日 ?(\d+):/.exec(text);
  const h = loc ? (Number(loc[1]) === Number(date.slice(5, 7)) && Number(loc[2]) === Number(date.slice(8)) ? Number(loc[3]) : NaN) : Number(/北京时间 ?(\d+):/.exec(text)?.[1] ?? NaN);
  // 第九轮 D4（ios17-2）：只说白天的（下一行还推夜里亥时，不说「交节以后的几个时辰也都不好」）
  // x17-B1：海外交节在白天、巳时后段通用能用，这里只说对这几件事（各有各的时段）不合适
  return h >= 7 && h < 21 ? `（${h} 点多交节，交节以后的时辰对这几件也不合适）` /* 第九轮 iOS 终版：钟点前后留空格（D-0037 追加） */ : '';
}
export function useJiaojie(need = true): (date: string, withQi?: boolean) => string {
  const [, setReady] = useState(!!jjMod);
  useEffect(() => {
    if (jjMod || !need) return;
    let live = true;
    (jjLoad ??= import('../domain/jiaojie').then((m) => void (jjMod = m), () => void (jjLoad = null))).then(() => live && setReady(!!jjMod));
    return () => void (live = false);
  }, [need]);
  // 第四轮 O-12：海外另注当地时间
  // 第六轮回归 O-02：选了「按北京时间排」（办事地在国内）的，交节时刻只写北京时间，不换算成当地
  return (date, withQi) => {
    const text = peekTerms(date)?.[withQi ? 1 : 0] ?? jjMod?.jiaojieOf(date, withQi) ?? '';
    return whereCn() ? text : jieLocalDay(bjLocal(text, date), date);
  };
}
function useDaySource(date: string | null) {
  return useRemote<AlmanacLeafData>(date ? `day:${date}` : null, () => fetchLeaf(date!), () => peekLeaf(date!));
}

// 选日的宜忌、依据和复制共用同一次读取及重试，避免一处恢复、另一处还报错。
export const DaySource = createContext<{ date: string; result: ReturnType<typeof useDaySource> } | null>(null);
export function useLeaf(date: string | null) {
  const source = useContext(DaySource);
  const shared = source?.date === date ? source.result : null;
  const own = useDaySource(shared ? null : date);
  return shared ?? own;
}
/**
 * 常看的几件这几天的等级（第六轮 D-0023 第 1 点，A-02、A-03、A-04）：和「选日子」同一个结论——同一天同一件事，
 * 按选日子默认按的人（我家、为谁办、新人、店铺）由服务器同一个判定函数算，今日页不再按通用宜忌自己判。
 * 婚嫁没选新人生肖时没有结论（选日子那边也要先选），不标。days：从 date 起 8 天（「最近的好日子」也用）。
 */
/** 理发、洗澡、看病、考试（plain.ts smallSay 的四件）：「日常照常」那几句按这四件的等级说，和常看的同一份。 */
export const SMALL_IDS: EventId[] = ['titou', 'muyu', 'qiuyi', 'kaoshi'];
/** 总评、忌栏按等级说的几件（小事＋大事，plain.ts smallSay、bigSay）：宜栏以外也一起按我家取等级（第七轮 x10：总评和常看同一个结论）。 */
export const TIER_LABELS = [...SMALL_IDS, ...BIG_IDS].map((id) => EVENT_LIST.find((e) => e.id === id)!.label);
/**
 * 宜栏里能在选日子查的事，这一天按这件事合看的等级（第六轮 D-0023 第 19 点）；今日页与选日子详情页的撕页用同一份（第二次回归新发现 6），
 * 总评举例、「日常照常」、宜栏旁的等级、「按我家另算」里的「也合适」都从这里取。skip：选日子页上正在看的那件事（等级以页面上那件事为准）。
 */
export function useYiTier(date: string | null, onPick: (e: EventId, date: string) => void, skip?: EventId | 'all') {
  return useLeafTiers(useLeaf(date).data, date, onPick, skip);
}

/** 撕页上要按这位算等级的几件：宜栏每一项（第七轮 J9：原来只取前 12 项，后面的收蜂割蜜、建牛栏按通用等级算，免费、会员总评举的宜事不一样），再加常说的小事、大事。 */
export const leafIds = (leaf: AlmanacLeafData): EventId[] => [...new Set([...yiOrder(leaf.yi).flatMap((l) => EVENT_LIST.find((e) => e.label === l)?.id ?? []), ...SMALL_IDS, ...BIG_IDS])];
// 选日历的日签、宜栏与复制由详情区共用同一份数据，避免三处各自订阅和重排月历。
export function useLeafTiers(leaf: AlmanacLeafData | null, date: string | null, onPick: (e: EventId, date: string) => void, skip?: EventId | 'all', who?: Jia) {
  const yiIds = date && leaf?.date === date ? yiOrder(leaf.yi).map((l) => EVENT_LIST.find((e) => e.label === l)?.id).filter((x): x is EventId => !!x) : [];
  const o = useOften(date ?? '', date && leaf?.date === date ? leafIds(leaf) : [], 1, who);
  const at = (label: string, sk?: EventId | 'all') => {
    const id = EVENT_LIST.find((e) => e.label === label)?.id;
    const t = id && id !== sk && o.tierOn(id);
    // none：这件事的时段里没有能用的时辰（交节当天，第七轮 J3），总评不说「照常」
    return id && t && date ? { tier: t.tier, go: () => onPick(id, date), ...(t.none ? { none: true as const } : {}) } : undefined;
  };
  const f = (label: string) => at(label, skip);
  // fix15 T9（k18）：等级取到了（或取不到、断网）才算好；慢网时今日总评先不按通用等级说
  // 今天好钟点已经过了的几件：首句不再叫人今天去（N36-A）；宜栏没写的理发、签约也看钟点（N34g-3）；本来就不宜的不在内
  const now = nowClock(), gone = [...new Set<EventId>([...yiIds, 'titou', ...BIG_IDS])].filter((id) => { const t = o.tierOn(id); return !!t && /吉/.test(t.tier) && ((date === now.day && goneToday(id, t, now.h)) || cutEarly(id, t)); });
  // fix16 B1-22：all＝不跳过这页的事，「不论办什么事」那一句按它说（和今日页同一份，不随这页选的事、为谁办变）
  return Object.assign(f, { matched: !!o.ok, failed: o.failed, retry: o.retry, ready: !!o.ok || o.failed || !(date && leaf?.date === date), all: (label: string) => at(label), gone, /** 今天宜理发、只有清早能用，还没过的（N11g-12） */ cut: ((t) => (t && date === now.day && /吉/.test(t.tier) && cutEarly('titou', t) && !goneToday('titou', t, now.h) ? t.only : undefined))(o.tierOn('titou')) });
}

/** 把按我家算的等级（useYiTier、useLeafTiers）并进撕页的通用等级：总评、宜栏、分享、宿曜那句都用这一份（第十轮复测 p16-N1、p16-N3：同一天两个答案）。 */
export const mineTiers = (f: Pick<AlmanacLeafData, 'tiers' | 'yi'>, at: (label: string) => { tier: string } | undefined) =>
  ({ ...f.tiers, ...Object.fromEntries([...f.yi, ...TIER_LABELS].flatMap((l) => { const id = EVENT_LIST.find((e) => e.label === l)?.id; const t = at(l)?.tier; return id && t ? [[id, t]] : []; })) }) as NonNullable<AlmanacLeafData['tiers']>;
/** 别的页要说「黄历这天怎么样」时用（all 是没按我家算的那份，当天的小事照它挑，和首页同一件）：撕页，等级已换成按我家算的（和今日页、选日子同一个判定）；没取到给 null。more：宜栏、常说的大事小事以外还要按我家算的几件。 */
export function useMyLeaf(date: string | null, more: EventId[] = [], who?: Jia): (AlmanacLeafData & { all: AlmanacLeafData['tiers']; gone: EventId[] }) | null {
  const leaf = useLeaf(date).data;
  const at = useLeafTiers(leaf, date, () => {}, undefined, who);
  const o = useOften(date ?? '', date ? more : [], 1, who);
  if (!leaf || leaf.date !== date || !at.ready || o.loading) return null;
  const tiers = mineTiers(leaf, at);
  for (const e of more) { const t = o.tierOn(e)?.tier; if (t) tiers[e] = t as NonNullable<typeof tiers[EventId]>; }
  return { ...leaf, tiers, all: leaf.tiers, gone: at.gone };
}

export const WEEK = '日一二三四五六';
export const weekday = (date: string) => new Date(`${date}T12:00:00`).getDay();
/** 显示等级：诸书合看的综合等级（上吉、次吉、平、凶、大凶）。 */
export const levelText = (j: Pick<AlmanacJudgedData, 'level' | 'zonghe'>) => tierOf(j);
/** 一句话结论（AI 用户 u1、u5：每个日子先说能不能办，依据放后面）。 */
// 凶日用中性的说法（第三轮 B-24：「千万别办」太吓人）
// 第四轮 A-33：「平」统一叫「可考虑」
// 第五轮 A-33：「次吉」看不懂，说清是第二好
const VERDICT: Record<string, string> = { 上吉: '可以办，很好', 次吉: '可以办，比上吉差一点', 平: '可考虑', 凶: '不宜，另挑日子', 大凶: '很不宜，另挑日子' };
// 「平」若没有一部书说不宜（是和你家、新人不合降下来的），不说「古书说法不一」（AI 用户 u4、n4：后面紧跟「都说可以」）
/** 日子定死了的事（考试、看病、签约、出行）：凶日不劝人「另挑日子」（第五轮 F-05、F-95；D-0022 第 7 点）。 */
/** 吉星说「升官、添田宅」对得上题的事（第六轮 F-46）：修造、上任、买房。 */
/** 交节在傍晚 5 点以后的（白天整段都在交节前）：先说当天宜忌，再说交节前的时辰（第六轮，D-0023 第 2 点）。 */
export const jieDay = (t: string) => {
  const m = /^北京时间 ?(\d+):(\d{2}) ?交(\S+?)：交节以后才按节气算(\S+?)，交节以前的时辰仍属(\S+)$/.exec(t);
  // fix15 T7（k18）：抬头已写新月的月柱（辛丑月），只说「白天仍按十一月」读着像整天按上月；先说宜忌按哪个月，再说交节前的时辰
  return m && Number(m[1]) >= 17 ? `北京时间 ${m[1]}:${m[2]} 交${m[3]}：这天的宜忌按${m[3]}以后（${jianYue(m[4])}）看；${m[1]}:${m[2]} 以前的时辰仍按上个月（${jianYue(m[5])}）算，不推荐` : t; // 第九轮 D3：节气月写「小寒以后（丑月）」
};
/** 丧葬（选日子详情不放「不论办什么事：吉利的一天……」那一行，第六轮 F-55）。 */
export const ZANG_LEAF = new Set<EventId | 'all'>(['anzang', 'pochou', 'gaizang', 'saomu', 'chuling', 'chengfu', 'shoumu', 'rulian', 'chubin', 'shigu', 'libei', 'anling', 'shengji', 'hulingcuo', 'rulingcuo', 'fuzang']);
export const FIXED_DAY = new Set<EventId | 'all'>(['kaoshi', 'qiuyi', 'qiyue', 'chuxing']);
/** 日子定死的事（签约、出行、考试）凶日那半句（第七轮 J2：不说「日子定了就照常去」）。 */
/** 出行页顶第一句（D-0024 第 11 点：出行多半能改期，先说挑日子）。 */
export const CHUXING_LEAD = '能改期的挑个好日子；日子定了的，挑个好时辰。';
export const FIXED_BAD = '；日子已定改不了的，挑个好时辰';
/** 考试、面试几点开始也是别人定的，不叫人挑时辰（盲审六 x55f-Z1）。 */
const fixedBad = (ev: EventId | 'all') => (ev === 'kaoshi' ? '；日子、钟点都定好的，照常去' : FIXED_BAD);
// 第六轮回归 C-11：看病不说「挑个好时辰」（D-0023 第 24 点：看病听医院安排，不必择时）
// 第七轮 J2：凶、大凶日不说「日子定了就照常去」（D-0023 第 13 点：正冲古书说最要避开），说「日子已定改不了的」再挑时辰
export const tierSay = (t: string, ev?: EventId | 'all') => ((ev === 'manyue' || ev === 'bairi') && /凶/.test(t) ? '不适合摆酒，家里自己过照常' /* 和上面那句同一个说法（r13-B3） */ : tierWord(t, ev) !== t ? (ev === 'yanke' ? '摆酒席改天，平常约饭照常' : '改天就行') /* r02-5 */ : ev === 'qiuyi' && /吉/.test(t) ? `${t === '上吉' ? '老黄历上的好日子' : '老黄历上也是好日子，比上吉差一点'}；哪天做听医生的` : ev === 'ruxue' && /凶/.test(t) ? '不宜；学校定的日子照常去，拜师、报班能自己挑的换一天' /* 搜「开学」那边说照学校的，这里不叫人另挑（盲审四 v13m-6） */ : ev && FIXED_DAY.has(ev) ? VERDICT[t]?.replace('，另挑日子', ev === 'qiuyi' ? '，看病听医院安排，急病照常去' : fixedBad(ev)) : VERDICT[t]) ?? '';
/** 第十一轮 r20-6：好日子只有一两个时辰能用的，和等级写在同一句（「可以办，但只有 13–15 点能用」）；免费、会员同一句。 */
export const goodSay = (tier: string, only: string, ev?: EventId | 'all') => (only && !/凶/.test(tier) && ev !== 'kaoshi' && ev !== 'shangren' /* 几点开始由不得自己挑（盲审六 x55f-Z1） */ ? ev === 'chuxing' && /^只有 [\d–、 点]+能用(，.+最好)?$/.test(only) ? `${tier === '平' ? '可考虑' : '可以办'}，挑 ${only.slice(3).replace('能用', '').replace(/、/g, '或 ')}` /* 「但 5–21 点里只有…」绕（盲审四 v30f-8） */ : `${tier === '平' ? '可考虑' : '可以办'}${only.startsWith('钟点挑') ? '；' : '，但'}${dayOnly(only).replace(/^\d/, ' $&')}` : tierSay(tier, ev));
/** 回归 A-33：这件事的时段里没有能用的时辰的「平」，不说「可考虑」。 */
export const verdictOf = (j: Pick<AlmanacJudgedData, 'level' | 'zonghe'> & { cautions?: string[]; few?: string; date?: string; till?: number; best?: string }, ev?: EventId | 'all', /** 出远门避开几点（homePlan roadAt） */ road?: string) =>
  tierOf(j) === '平' && ev !== 'kaoshi' && ev !== 'shangren' && (noHourDay({ cautions: j.cautions ?? [] }) || !!j.zonghe?.why?.some((w) => w.startsWith('这件事的时段里没有能用的时辰'))) ? noHourSay(ev, road) : ev && ev !== 'all' && !/凶/.test(tierOf(j)) && onlyNow(ev, j, onlyHours(j, ev)) ? goodSay(tierOf(j), onlyBest(onlyNow(ev, j, onlyHours(j, ev)), j.best, j.date), ev) : /^＃.*的好时辰都和新人/.test(j.few ?? '') && !/凶/.test(tierOf(j)) ? `${tierOf(j) === '平' ? '可考虑' : '可以办'}，但白天的好钟点都和新人不合` /* 盲审 s04：和「只有 17–19 点能用」的日子比，看着反而省事 */ : tierOf(j) === '平' && j.zonghe && !j.zonghe.no.length ? '可考虑，有些小不利'
    // 第七轮 J2（x16 B4）：日子定死的事凶日又没有能用的时辰，不叫人「挑个好时辰」
    : ev && ev !== 'qiuyi' && ev !== 'kaoshi' && FIXED_DAY.has(ev) && /凶/.test(tierOf(j)) && noHourDay({ cautions: j.cautions ?? [] }) ? `${VERDICT[tierOf(j)].replace('，另挑日子', '')}；时段里也没有能用的时辰，能改就改一天` : tierSay(tierOf(j), ev);
/**
 * 节令当天按节令扫墓、拜祭、上香（D-0022 第 8 点）：撕页第一句「按节令办，不必另择」，等级照存。
 * 会员取逐日结论里的那句提醒（server/almanac.ts folkNotes）；免费没有逐日结论，按撕页自己的节令认（同一口径）。
 */
export function jielingOf(event: EventId | 'all', jd?: Pick<AlmanacJudgedData, 'cautions'> | null, f?: Pick<AlmanacLeafData, 'jieqi' | 'festival' | 'lunarLabel'> | null): string {
  const c = jd?.cautions.find((x) => /^这天是\S+：(按节令|做七的日子)/.test(x));
  if (c) return /^这天是(\S+)：/.exec(c)![1];
  if (!jd && f && event === 'yanke' && YANKE_FEST.has(f.festival)) return f.festival;
  // D-0037 Q7 B：小年祭灶、正月初四到初八开市（免费按撕页的农历认，同 server folkNotes）
  if (!jd && f && (event === 'jizao' || event === 'kaiye')) return f.lunarLabel === '腊月廿三' || f.lunarLabel === '腊月廿四' ? folkFixedOf(event, 12, f.lunarLabel.endsWith('三') ? 23 : 24) : /^正月初[四五六七八]$/.test(f.lunarLabel) ? folkFixedOf(event, 1, 4 + '四五六七八'.indexOf(f.lunarLabel.slice(-1))) : '';
  if (!jd && (event === 'libei' || event === 'gaizang')) return f?.jieqi === '清明' ? '清明' : '';
  if (jd || !f || !['saomu', 'jisi', 'qifu', 'shezhai'].includes(event)) return '';
  const day = /初一$/.test(f.lunarLabel) ? '农历初一' : /十五$/.test(f.lunarLabel) ? '农历十五' : '';
  const god = ((x) => (x ? folkFixedOf(event as EventId, ...x) : ''))(lunarMD(f.lunarLabel)); // 送灶、神诞（盲审六 x54m-1）
  if (event === 'shezhai') return god;
  if (event === 'qifu') return day || god;
  return ['清明', '冬至'].includes(f.jieqi) ? f.jieqi : f.lunarLabel === '七月十五' ? '中元' : f.lunarLabel === '九月初九' ? '重阳' : f.lunarLabel === '十月初一' ? '寒衣节' : f.lunarLabel === '十月十五' ? '下元节' : f.festival === '除夕' ? '除夕' : day || (event === 'jisi' && /初二$|十六$/.test(f.lunarLabel) ? folkFixedOf('jisi', f.lunarLabel.startsWith('腊月') ? 12 : f.lunarLabel.startsWith('二月') ? 2 : /^闰?正月/.test(f.lunarLabel) ? 1 /* 正月不做牙（D-0047） */ : 0, f.lunarLabel.endsWith('初二') ? 2 : 16) : god);
}

/** 寅日「不宜祭祀」，碰上照习俗拜的日子（清明、除夕、做牙、小年、神诞）说一声。 */
export const yinFolk = (f: Pick<AlmanacLeafData, 'jieqi' | 'festival' | 'lunarLabel' | 'ganzhi'>): string => { const n = f.ganzhi[1] === '寅' && jielingOf('jisi', null, f).replace(/（.*/, ''); return n ? `（${n}照习俗祭拜，不论这条）` : ''; };
export { qingNear } from '../domain/familyDays';

/**
 * 选事：上面一排分组，下面只列该组的事（入口多了，手机上不再挤掉日历）。
 * 打开时默认显示已选之事所在的分组，否则「常用」。radio 为真时按单选组标注（选日子页）。
 */
/** search：上面加搜索框，可搜现代说法（第三轮 F-01：面试、提车、装修……对到古书里最接近的事）。 */
/** 长折叠段的底部「收起」（2026-12-14 交互自查：读到底不用翻回标题去收）。默认收起所在的 <details>；onClose 给自管开关的块用。收起后标题翻回屏内。 */
export function FoldEnd({ label = '收起', onClose }: { label?: string; onClose?: () => void }) {
  return (
    <button type="button" className="fold-end" onClick={(e) => {
      const box = e.currentTarget.closest('details') ?? e.currentTarget.parentElement;
      if (onClose) onClose(); else if (box instanceof HTMLDetailsElement) box.open = false;
      backIntoView(box);
      box?.querySelector<HTMLElement>(':scope > summary')?.focus({ preventScroll: true }); // 读屏、键盘接着从标题走
    }}>{label}</button>
  );
}

// 搜索词典只在聚焦或输入时加载。网络出错仍能按分组选事，已输入的字保留在原框内。
// 旋转屏幕、缩放浏览器或进入分屏时只在跨过断点后更新。
const narrow = typeof matchMedia === 'undefined' ? null : matchMedia('(max-width: 680px)');
const onWidth = (update: () => void) => {
  narrow?.addEventListener?.('change', update);
  return () => narrow?.removeEventListener?.('change', update);
};
const isNarrow = () => !!narrow?.matches;
export const useNarrow = () => useSyncExternalStore(onWidth, isNarrow, () => false);
/** 词典和求助的认词一起取：两样都到了才算看得懂他写的。 */
const loadSearch = () => Promise.all([import('../domain/eventSearch'), loadHelp(), loadAsk(), preloadCard()]).then(([m]) => m);
const GuiNote = lazyRetry(() => import('./GuiNote').then((m) => m.default), '哪天不宜回家');
const TaishenDays = lazyRetry(() => import('./TaishenDays').then((m) => m.default), '胎神表');
const MeetHours = lazyRetry(() => import('./MeetHours').then((m) => m.default), '见面的时辰');
const SearchMore = lazyRetry(() => import('./SearchMore').then((m) => m.default), '今天是不是这一天', <></>); // 边打字边出的，还没到时不占一行（盲审 s27）

/** marked：多选时已选上的几件（今日「常看 → 编辑」），标成选中、读屏报「已选」。 */
/** 没认出是哪件事的（「2027年是寡妇年吗」）：老实说没找到，给几件近的。sos：口气像求助的，不从原话里猜，号码直接摆出来（D-0047 第 267 条起）。 */
/** 括号里的词不拆：放不下就整个折到下一行（盲审五 w32m-5「安神位（移／香火）」）。 */
/** 一看不懂的几个古名，格子里括号注一句（盲审七 y32f-18） */
const BTN_PLAIN: Partial<Record<EventId, string>> = { jiama: '（木工）', dingsang: '（柱脚石）', andui: '（石磨）' };
const whole = (l: string) => { const i = l.indexOf('（'); return i > 0 ? <>{l.slice(0, i)}<span className="alm-nw">{l.slice(i)}</span></> : l; };
const SAD_WORD = /死(?!也|活)|[去过离逝]世|病逝|(?:爸|妈|爷|奶|公|婆|父|母|老人|老伴)[^，。]{0,4}(?:刚走|离开)|丧|葬礼|没了|走了|不在了|断气|咽气/; // 「死也不去」「死活不肯」不是有人过世
const SAYS = ['下个月哪天搬家', '周末剪头发好不好', '年前哪天请客'];
function Missed({ q, near, sos, top, onPick, onSay, onDir }: { q: string; near: EventId[]; sos: boolean; /** 口气重的、瞒着人走的：号码在最上头 */ top: boolean; onPick: (id: EventId) => void; /** 换一句再搜 */ onSay: (q: string) => void; onDir: () => void }) {
  const sad = SAD_WORD.test(q); // 话里有「死」「没了」：不递婚嫁、开业这类喜事
  return <div role="status">
    {top && <HelpLine loud />}
    <p className="alm-why-note">{tidyUser(`没找到「${q.trim()}」。`)}{tidy(sad ? '换个说法再搜。' : `要挑日子的，点一件，或者换个说法再搜${sos && !top ? '。' /* 紧跟着的是电话 */ : '：'}`)}</p>
    {sos && !top && <HelpLine loud />}
    {!sad && <div className="alm-events">{[...new Set([...(sos ? [] : near.slice(0, 4)), ...EVENT_GROUPS[0].ids])].slice(0, 8).map((id) => <button key={id} type="button" title={EVENT_PLAIN[id]} onClick={() => onPick(id)}>{whole(showLabel(EVENT_LIST.find((e) => e.id === id)!.label))}</button>)}</div>}
    {!sad && <p className="alm-why-note">{tidy('可以照这样说：')}</p>}
    <div className="go-rows">{[...(sad ? [] : SAYS), ''].map((x) => <button key={x} type="button" onClick={() => (x ? onSay(x) : onDir())}>{x || '看事项目录'}<span className="go" aria-hidden="true"> ›</span></button>)}</div>
    {!sos && <HelpLine bare />}
  </div>;
}
/** 照话里哪几个字找到的（空：不用说），同一句里还说了哪件 */
export interface HeardSay { w: string; also: { id: EventId; label: string; said?: string; /** 话里说这件的那半句（「26号搬，27号摆酒」） */ q?: string }[] }
export function EventPicker({ value, onPick: onPick0, onTyped, onNone, lead, radio, locked, search, marked, collapsed }: { /** 搜到「不挑日子」的（生产、剖腹产……）给那一句，没有给空串（r13-3）。 */ onNone?: (say: string) => void; /** 选这件事以前打没打过字：打过的给「不方便让谁知道」的那位（没有给空串），直接点的给 null；认得出是哪件、只是有个把字不认得的给 false，号码收在小字里。 */ onTyped?: (from: string | null | false) => void; collapsed?: boolean; value: EventId | 'all' | null; onPick: (id: EventId, q?: string, word?: string, heard?: HeardSay) => void; lead?: ReactNode; radio?: boolean; locked?: boolean; search?: boolean; marked?: EventId[] }) {
  const isOn = (id: EventId) => id === value || !!marked?.includes(id);
  const initial = value && value !== 'all' ? Math.max(0, EVENT_GROUPS.findIndex((g) => g.ids.includes(value))) : 0;
  const [group, setGroup] = useState(initial);
  // 复审 g1-43：手机上「常用」一组 12 颗排四行，把月历挤到第二屏——先露 8 颗，后面一颗「更多」展开（选中的在后面就全露）
  const [allOn, setAllOn] = useState(false);
  const focusMore = useRef(false);
  const [dir, setDir] = useState(false); // 「看事项目录」：每组一行，点开写着每件是什么（盲审六 x32m-4：原来只回到「常用」那几件，像没点动）
  const compact = useNarrow() && group === 0 && !allOn && EVENT_GROUPS[0].ids.length > 9 && !EVENT_GROUPS[0].ids.slice(8).some(isOn);
  const ids = EVENT_GROUPS[group].ids;
  const [typed, setQ] = useState(() => (search ? keptShown() : ''));
  const searchBox = useRef<HTMLInputElement>(null);
  const labelOf = (id: EventId) => showLabel(EVENT_LIST.find((e) => e.id === id)!.label);
  const [dictionary, setDictionary] = useState<Awaited<ReturnType<typeof loadSearch>>>();
  const [failed, setFailed] = useState(false);
  const [attempt, retrySearch] = useReducer((n: number) => n + 1, 0);
  // 组字中停下手来、认得出是哪件的先给（安卓英文键盘打「banjia」一直算在组字）
  const ime = useIme(typed, setQ), [rested, setRested] = useState('');
  useEffect(() => { if (!ime.raw) return; const t = setTimeout(() => setRested(typed), 800); return () => clearTimeout(t); }, [ime.raw, typed]);
  const q = short4(ime.raw && !(rested === typed && !!dictionary?.solidHit(short4(typed))) ? ime.q : typed);
  const searching = !collapsed && !!search && !!q.trim() && !dictionary?.halfWord(q);
  const [jiaNow] = useJia(), known = useHelp(), wordy = q.trim().length > 3 || !known; // 求助的认词还没到：两三个字的也先摆号码
  useEffect(() => {
    if (!searching || dictionary) return;
    let live = true;
    const tryLoad = () => {
      setFailed(false);
      void loadSearch().then((d) => { if (live) setDictionary(d); }, () => { if (live) setFailed(true); });
    };
    tryLoad();
    window.addEventListener('online', tryLoad);
    return () => { live = false; window.removeEventListener('online', tryLoad); };
  }, [searching, dictionary, attempt]);
  // 打开这一页就先把词典取来：等打字时断了网，平常的话也认不出（mang6b「搬新家请客」）
  useEffect(() => { if (!search || collapsed || !navigator.onLine) return; const t = setTimeout(() => void loadSearch().then(setDictionary, () => {}), 1500); return () => clearTimeout(t); }, [search, collapsed]);
  // 收起时保留搜索词和当前分组，不创建隐藏的按钮，也不把迟到的加载状态读给用户。
  // 第十一轮 r28-3：轻生一类的话只给求助办法，不等词典、不给任何事项和占问
  const gone = !!dictionary?.died(q) /* 「奶奶不在了」「我妈昨天没了」：是家里有人过世，照丧事答，不弹求助卡 */;
  const own = !!dictionary?.ownReady(q) /* 老人给自己备寿材、修坟：求助照留，事也给（盲审五 w11m-1） */, ward = !!dictionary?.ward(q) || !!dictionary?.born(q) /* 人已经在医院、孩子已经生下来（盲审五 w10f-3、w12m-2） */;
  const will = !!dictionary?.will(q); // 立遗嘱是正经事：照答，底下留一行热线（盲审六 x10f-2）
  const kind0 = searching && !gone && !ward && !will ? ((k) => (k && dictionary?.daily(q) && !['doctor', 'vet', 'money', 'debt'].includes(k) ? null : k))(dictionary?.surely(q) ?? helpKind(q)) : null, kind = kind0 === 'debt' && !(q.trim().length > 5 && dictionary?.pressing(q)) ? helpInBook(q) /* 只写一个词的照常搜 */ : kind0;
  const [things, setThings] = useState(''), [still, setStill] = useState('');
  const crisis = things !== q && !!kind && !['doctor', 'vet', 'money'].includes(kind); // 急症先叫去医院，和小六壬同一段（r28i-3）；约好的检查、借钱照常搜得到对应的事
  const found = searching && dictionary ? ((r, b) => (/^\d{4}-\d{2}-\d{2}$/.test(b) && `${Number(b.slice(0, 4)) + 18}${b.slice(4)}` > nowClock().day ? dictionary.forYoung(r, q) : r))(dictionary.searchEvents(q), meBirth(jiaNow) ?? '') : null;
  const none = found?.none ?? '';
  // 认得出是哪件事的直接给，底下一行号码；认不出的老实说没找到，等手停下来再说，打到一半不闪（D-0047 第 267 条起，以前先问一声是哪一样）。
  // 话里有轻生的意思、只是还不到出卡那条线的：认得几个字也不推日子（「想把药都吃了」推「看看病的日子」）
  useEffect(() => { if (!searching) return; const t = setTimeout(() => setStill(q), 600); return () => clearTimeout(t); }, [q, searching]);
  const has = !!found?.hits.length && !none; // 认得出是哪件事
  const plot = gone || own || !!dictionary?.ownPlot(q); // 老人提前给自己备寿坟：照答，号码摆在上面
  const heavy = searching && !crisis && things !== q && isUnsure(q) && !plot && !dictionary?.daily(q);
  const unsure = searching && !crisis && !will && things !== q && (heavy || (!!found && !found.hits.length && none.startsWith('没认出')) /* 三个字以内的也一样说（盲审五 w32m-6） */ || (q.trim().length > 3 && !!found && (!found.hits.length || none.startsWith('没认出')) && !plot && !!dictionary?.VAGUE.test(none) /* 单个名词、乱打的：没有要办的事，不拿「还没有单独的一条」搪塞 */) || (q.trim().length > 3 && !!dictionary && !has && !isDream(q) && !dictionary.sure(q) && !dictionary.errand(q) && !dictionary.hears(q) && !dictionary.homely(q, found!) && !dictionary.answered(q, found!) && !dictionary.dayTask(q)) || (!!dictionary && !plot && !isDream(q) && dictionary.gloomy(q)) /* 口气很重的，认得出是哪件事也不荐日子 */);
  // 说得出要办什么、只是口气急或认不出是哪件的：照平常事答，号码该醒目的照旧摆在最上头
  const plain = unsure && !heavy && !!dictionary?.doable(q), lost = unsure && !plain;
  const sos = heavy || !dictionary || (!will && dictionary.uneasy(q)) || dictionary.torn(q) || dictionary.loud(q);
  const asking = crisis || lost, toTool = !!found?.link?.href.startsWith('#/tuisuan'); // 去推算看一眼再返回，打的字还在（盲审三 t27m-12）
  const sick = !!found && !heavy && !gone && things !== q && found.hits.every((h) => h.id === 'qiuyi') && (none.startsWith('身体的事别等') || (lost && kind === 'doctor' && !dictionary?.gloomy(q))); // 有人病着、烧着：先叫去看医生，不摆理发、婚嫁（盲审三 t27m-8）
  useEffect(() => { if (!searching) return; keepShown(asking || toTool || q === keptShown() ? q : ''); }, [searching, asking, toTool, q]);

  const dirBox = useRef<HTMLDivElement>(null);
  const openDir = () => { setQ(''); keepShown(''); setDir(true); requestAnimationFrame(() => dirBox.current?.querySelector('summary')?.focus({ preventScroll: true })); };
  /** 事项按钮共有的几样：格子里、目录里都照它 */
  const act = (id: EventId) => ({ type: 'button' as const, role: radio ? 'radio' : undefined, 'aria-checked': radio ? id === value : undefined, 'aria-pressed': marked ? isOn(id) : undefined, className: `${isOn(id) ? 'on' : ''} ${locked ? 'is-locked' : ''}`, onClick: () => { if (!marked) setDir(false); onPick(id); } });
  const pickCert = () => { setDir(false); onPick('jiaqu', '领证', '领证'); }, certIn = (label: string) => !marked && label === '婚嫁家庭'; // 原来只搜得到（盲审三 t04f-9）
  // 选着的那一类排在后面的（婚嫁、出行），进来就滚到眼前
  const groupsBar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = groupsBar.current, on = bar?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (!bar || !on) return;
    const l = on.offsetLeft - bar.offsetLeft;
    if (l < bar.scrollLeft + 24 || l + on.offsetWidth > bar.scrollLeft + bar.clientWidth - 32) bar.scrollLeft = on.previousElementSibling ? (on.previousElementSibling as HTMLElement).offsetLeft - bar.offsetLeft : 0; /* 停在整个词上，不露半个字（盲审七 y32f-22） */
  }, [group, collapsed /* 收着再打开的也滚到（盲审五 w32m-4） */]);
  useEffect(() => onNone?.(none), [none]); // eslint-disable-line react-hooks/exhaustive-deps
  const hitName = (h: { id?: string; label: string; said?: string }) => (h.said && (OWN[h.said] || STEP_NAME[h.said] || h.said === '领证' || h.said === '借给别人' || h.said === '买墓地') ? h.said : h.id === 'jiaqu' && CERT.test(q) ? '领证' /* p13c-4 */ : showLabel(h.label)); // 辞职不叫「上任入职」（N20-1）
  const onPick: typeof onPick0 = (...x) => { onTyped?.(q.trim() ? apartFrom(q) || (!dictionary || dictionary.loud(q) ? '' : dictionary.whole(q) ? null : false) : null); onPick0(...x); };
  const choose = (id: EventId) => { const said = found?.hits.find((h) => h.id === id)?.said; const part = (e: EventId) => (found && dictionary ? dictionary.partFor(e, q, found) : q); onPick(id, part(id), said, { w: found?.w && found.hits[0]?.id === id && found.w.length < 9 ? found.w : '', also: (found?.also ?? []).filter((h) => h.id !== id).map((h) => ({ ...h, q: part(h.id) })) }); if (!heavy && !dictionary?.uneasy(q) && !dictionary?.loud(q) && found?.hits.some((h) => h.id === id)) keepShown(q); /* 照这个词找到的，返回时词还在（「搬家行不行」也留，盲审七 y32f-4）；求助的话不留 */ setQ(''); setGroup(Math.max(0, EVENT_GROUPS.findIndex((g) => g.ids.includes(id)))); };
  // 回车就是选第一件；只是相近的、另有去处的，停到结果上让人自己挑（第十一轮 r29-9）
  const enter = (r: NonNullable<typeof found>) => (r.hits.length && !r.none ? choose(r.hits[0].id) : searchBox.current?.closest('.alm-search')?.parentElement?.querySelector<HTMLElement>('.alm-found :is(.alm-hit button, .go-rows a, .go-rows button)')?.focus({ preventScroll: true }) /* 答案长的，去处在第二屏：滚过去就看不到答案了 */ /* 电话那行不算去处：回车落在 110 上，再按一下就拨出去了 */);
  // 还在「正在看…」就按了回车的，记下，一看好就接着走；改了字就不算（301 句新测第 22 条）
  const [queued, setQueued] = useState('');
  useEffect(() => { if (!queued || (queued === q && !found)) return; setQueued(''); if (queued === q) { if (asking) setStill(q); else enter(found!); } }, [queued, q, !found]); // eslint-disable-line react-hooks/exhaustive-deps
  if (collapsed) return null;
  const ask1 = crisis || lost || (searching && !dictionary && !failed && wordy) /* 还在看的也先收着：求助的话认出来以前，不和当天宜忌同屏（盲测七乙） */; // 正在问、在给电话：底下原来那件事的吉凶、月历先收着（pick.css data-asking，mang5b）
  // 别的去处，一行一个；没有那一条的，最近的那件排在它们前头，末一行是全部事项
  // 问自己生日的，填过就把那天递上（盲审六 x01f）
  const mine = found && /^生日就是那一天/.test(none) && /^[^爸妈父母爷奶公婆姥老孩宝儿女朋孙对男他她]*生日/.test(q) ? (meSide(jiaNow) ? jiaNow.nvBirth : jiaNow.birth) : '', bday = mine && [0, 1].map((n) => new Date(Date.UTC(+nowClock().day.slice(0, 4) + n, +mine.slice(5, 7) - 1, +mine.slice(8))).toISOString().slice(0, 10)).find((d) => d >= nowClock().day);
  const links = [bday ? { href: `#/today?d=${bday}`, label: `看你生日那天：${md(bday)}` } : undefined, found?.link, ...(found?.more ?? [])].filter((l, i, a) => l && !(l.label === '到「我家」填生日' && leadBirth(jiaNow)) /* 填过的不叫他再填（盲审五 w32m-14） */ && a.findIndex((v) => v?.href === l.href) === i); // 同一个去处只留一行，换个词也不留下上一回的（N21f-6）
  // 说了哪天、哪个月的，按钮上就写出来（盲审六 x32m-8：原来点进去才知道听懂了没有）
  const at = found && dictionary && found.hits.length === 1 && !marked ? askSpan(q, nowClock().day) : null, when = at && at.say.length < 9 && !(at.from === at.to && ['kaoshi', 'qiuyi'].includes(found!.hits[0].id)) ? at : null;
  const only = found && !marked ? /^只要(.{2,4})$/.exec(splitOff(q, nowClock().day).off?.say ?? '')?.[1] ?? '' : ''; // 「找个周末搬家」：按钮上也写周末（盲审七 y32f-12）
  const seeSay = (n: string) => `${n.startsWith('看') ? (when?.from === when?.to && when ? '' : '挑') : '看'}${when?.say ?? ''}${only}${n}${when && when.from === when.to ? '好不好' : '的日子'}`;
  const hitBtns = found && <>
    <p className={`alm-hit ${found.hits.length > 1 && !found.maybe ? 'is-many' : ''}`}>
      {found.hits.map((h) => (
        <button key={h.id} type="button" role={radio ? 'radio' : undefined} aria-checked={radio ? h.id === value : undefined} aria-pressed={marked ? isOn(h.id) : undefined} className={`${isOn(h.id) ? 'on' : ''} ${locked ? 'is-locked' : ''} ${found.maybe || none.startsWith('没认出') ? 'is-maybe' : ''}`} onClick={() => choose(h.id)}>
          {found.maybe || (found.hits.length === 1 && none.startsWith('没认出')) /* 没认出来的，不拿不相干的当答案（盲审七 y57f-15） */ ? h.id === 'qiuyi' ? withGo('看病能自己挑日子的，点这里') : `要是问「${hitName(h)}」，点这里 ›` : found.hits.length === 1 && !marked ? <>{withGo(byCourt(h.id, h.said) ? `记下哪天${h.said}` : h.id === 'kaoshi' && h.said === '高考' ? '填高考日子，倒数' /* 日子是国家定的，不用挑（盲审七 y14f-9） */ : seeSay(hitName(h)))}</> /* 第十一轮 r01-10：只有一个框时写清点了去哪 */ : whole(hitName(h))}
        </button>
      ))}
    </p>
    {[...new Set(found.hits.map((h) => h.note?.replace(/^请节哀。/, '')).filter(Boolean))].map((n) => n!.includes('点到那天会告诉你') ? <Suspense key={n} fallback={<p className="alm-why-note">{tidy(n!)}</p>}><GuiNote text={n!} /></Suspense> : <p key={n} className="alm-why-note">{tidy((/。.*[^。？！]$/.test(n!) ? `${n}。` : n) /* 两句话的，末尾别漏了句号 */?.split(/(「[^「」]{7}」)/g).map((part, i) => i % 2 ? <span key={i} className="alm-nw">{part}</span> : part)) /* 六个字以内的引号 tidy 自己整块不拆，连着的标点也收得对（「嫁娶」：后面不多出半格）；这里只补七个字的 */}</p>)}
  </>;
  const sorry = !!found?.hits[0]?.note?.startsWith('请节哀。'); // 家里刚有人过世：这句放最前，出殡、安葬在前，做七排期在后（盲审七 y32f-9）
  const goes = (links.length > 0 || none) && <div className="go-rows">
    {links.map((l) => l && <a key={l.href} href={l.href}>{tidy(l.label)}<span className="go" aria-hidden="true"> ›</span></a>)}
    {none && <button type="button" onClick={openDir}>{none.includes('照平常事看') ? '想挑大日子，点一件' : '看事项目录'}<span className="go" aria-hidden="true"> ›</span></button>}
  </div>;
  return (
    <div data-asking={ask1 ? (crisis ? 'sos' : 'ask') : undefined} style={{ display: 'contents' }}>
      {search && (
        <p className="alm-search">
          <input ref={searchBox} type="search" enterKeyHint="search" /* Feel 晚一步才到，一开页就点的也要对 */ value={typed} onFocus={() => { if (!dictionary && !failed && navigator.onLine) void loadSearch().catch(() => {}); }} onChange={(e) => { setQ(e.target.value); setDir(false); if (!e.target.value) keepShown(''); }} {...ime.on} onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229 /* 苹果的先报组完字、再报这个回车：是选字，不是搜 */ || !q.trim()) return;
            e.preventDefault();
            if (found && !asking) enter(found);
            else if (lost && dictionary) setStill(q); // 认不全的不等那半秒，马上问是哪一样
            else if (!crisis && !lost) { setQueued(q); if (failed) retrySearch(); }
          }} placeholder="搜一件事，如领证、提车" aria-label="搜一件事（可以用现在的说法）" />
          {typed.trim() && <button type="button" className="dj-inline" onClick={() => { setQ(''); keepShown(''); searchBox.current?.focus(); }}>清空</button>}
        </p>
      )}
      {searching && !crisis && !dictionary && failed && <p className="alm-why-note" role="alert">搜索暂时不可用，联网后会自动重试。也可以从下面的分组选择。 <button type="button" className="dj-inline" onClick={() => { searchBox.current?.focus(); retrySearch(); }}>重试搜索</button></p>}
      {crisis ? <><HelpCard kind={kind!} lead={kind === 'ill' ? '这种事不用看日子。' : ''} said={q} onGo={(aboutWork(q) || own || !!dictionary?.soft(q, kind)) && (() => setThings(q))} go={aboutWork(q) ? undefined : '没有危险，接着挑日子'} />{own && <div className="alm-found">{hitBtns}</div>}</> : sick ? <div className="alm-found"><HelpCard kind="doctor" /></div> /* 套着这一层，底下不接「我家」和月历（盲审七 y32f-23） */ : lost && (heavy || still === q) ? <Missed key={q} q={q} sos={sos} top={heavy} near={found?.hits.map((h) => h.id as EventId) ?? []} onPick={(id) => { setQ(''); keepShown(''); onPick(id); land(() => document.querySelector('.alm-picked')?.scrollIntoView?.({ block: 'start', behavior: 'instant' })); }} onSay={(x) => { setQ(x); keepShown(''); searchBox.current?.focus({ preventScroll: true }); }} onDir={openDir} /> : lost ? <p className="alm-why-note" role="status">正在看…</p> : searching && !dictionary && !failed ? <><p className="alm-why-note" role="status">正在看…</p>{(still === q || (!known && q.trim().length > 2)) /* 认词还没到，三个字起不等手停，号码先摆上 */ && wordy && <HelpLine loud={!known} />}</> : searching && !dictionary && wordy ? <HelpLine loud /> /* 没连上网，认不出是哪件：号码先摆着 */ : found ? (
        <div className="alm-found" role={radio ? 'radiogroup' : undefined} aria-label={`搜「${q.trim()}」找到的事`}>
          {((plot && !gone) /* 说家里有人过世的，和搜「过世」一样直接答 */ || (plain && sos) || (things === q && !aboutWork(q))) && <HelpLine loud />}
          {/* fix16 E-02、E-03k：下面另列的链接也算进去；给了相近几件的不说「没有找到」 */}
          <p className="sr" role="status">{tidy(!found.hits.length ? (found.link ? `可以看「${found.link.label.replace(/^看/, '')}」` : found.none ?? '没有找到') : `${found.none ? `${found.maybe ? '照平常事答，另' : ''}有 ${found.hits.length} 件相近的` : `找到 ${found.hits.length} 件`}${found.link ? `，另有「${found.link.label}」` : ''}`)}</p>
          {/* 没找到时先说一句，下面再给字面最接近的几件（第四轮 Q-14） */}
          {found.none && !found.extra?.first && <p className="alm-why-note is-say">{tidy(found.none)}</p>}
          {found.extra && <div className={found.extra.first ? 'is-say' : undefined}><Suspense fallback={null}><SearchMore {...found.extra} /></Suspense></div>}
          {found.none && found.extra?.first && <p className="alm-why-note">{tidy(found.none.replace(/^好不好、宜什么.*?；/, '') /* 上面已经答了那天 */)}</p>}
          {found.meet && <Suspense fallback={null}><MeetHours q={q} name={typeof found.meet === 'string' ? found.meet : q.trim().length <= 6 ? q.trim() : '见面'} /></Suspense> /* 第十轮复测 p05-5 */}
          {sorry && <p className="alm-why-note is-say">请节哀。</p>}
          {!found.none && !found.tail && !sorry && goes}
          {found.taishen && <Suspense fallback={null}><TaishenDays /></Suspense>}
          {hitBtns}
          {(found.none || found.tail || sorry) && goes}
          {(will || gone) /* 家里刚没了人的，怎么说都留一行热线（盲审六 x51m-3、盲审七 y51m-9） */ && <PhoneLine lead="心里撑不住，打" only={new RegExp(mindLine(here())?.label ?? '.')} />}
          {!will && !gone && !!dictionary?.solo(q) && <PhoneLine lead="想找人说说话，打" only={new RegExp(mindLine(here())?.label ?? '.')} />}
          {!plot && !(plain && sos) && !(things === q && !aboutWork(q)) && (found.none || !found.hits.length || q.trim().length > 3) && (plain || !!apartFrom(q) || things === q || /急救电话|报警|自己心里难受/.test(found.none ?? '') || !dictionary?.whole(q)) && ((loud) => <HelpLine from={apartFrom(q)} loud={loud} bare={!loud} />)(!!apartFrom(q) || things === q || /急救电话|报警|信得过的人|看看医生/.test(found.none ?? '') || !dictionary || (!found.known && dictionary.loud(q))) /* 有一个字没认出来，就带着号码：漏了也看得见（盲测九甲） */}
        </div>
      ) : dir ? (
      <div className="alm-dir" ref={dirBox}>
        {EVENT_GROUPS.map((g) => <details key={g.label} className="zl-item"><summary><b>{g.label}</b>{tidy(`${g.ids.slice(0, 3).map(labelOf).map((l) => l.replace(/（.*/, '')).join('、')}${g.ids.length > 3 ? '等' : ''}`)}</summary>
          <div className="go-rows">{g.ids.flatMap((id) => [
            <button key={id} {...act(id)}><b>{labelOf(id)}</b>{tidy(EVENT_PLAIN[id].replace(/（[^）]*）/g, '').split(/[。；]/)[0])}<span className="go" aria-hidden="true"> ›</span></button>,
            ...(id === 'jiaqu' && certIn(g.label) ? [<button key="领证" type="button" className={locked ? 'is-locked' : undefined} onClick={pickCert}><b>领证</b>{tidy('去民政局登记，只列工作日')}<span className="go" aria-hidden="true"> ›</span></button>] : []),
          ])}</div></details>)}
        <button type="button" className="fold-end" onClick={() => setDir(false)}>收起目录</button>
      </div>
      ) : (
      <>
      <div className="alm-groups" aria-label="事项分组" ref={groupsBar}>
        {EVENT_GROUPS.map((g, i) => (
          <button key={g.label} type="button" aria-pressed={i === group} onClick={() => setGroup(i)}>
            {g.label}
          </button>
        ))}
      </div>
      <div className="alm-events" role={radio ? 'radiogroup' : undefined} aria-label={`要办的事：${EVENT_GROUPS[group].label}`}>
        {lead}
        {(compact ? ids.slice(0, 8) : ids).flatMap((id, i) => [
          <button key={id} ref={i === 8 ? el => {
            if (el && focusMore.current) {
              focusMore.current = false;
              el.focus();
            }
          } : undefined} title={EVENT_PLAIN[id]} {...act(id)}>
            {whole(labelOf(id) + (BTN_PLAIN[id] ?? ''))}
          </button>,
          ...(id === 'jiaqu' && certIn(EVENT_GROUPS[group].label) ? [<button key="领证" type="button" className={locked ? 'is-locked' : undefined} onClick={pickCert}>领证</button>] : []) /* 紧跟着婚嫁（盲审六 x32m-16） */,
        ])}
        {compact && <button type="button" className="alm-events-more" onClick={e => { focusMore.current = e.detail === 0; setAllOn(true); }}>再看 {EVENT_GROUPS[0].ids.length - 8} 件</button>}
      </div>
      </>
      )}
      {value && value !== 'all' && !ask1 && EVENT_GROUPS[group].ids.includes(value) /* 翻到别的组，不留着原来那件的说明（盲审七 y32f-16） */ && <p className="alm-event-plain">{tidy([<b>{tidy(labelOf(value))}</b>, "：", EVENT_PLAIN[value]])}</p>}
    </div>
  );
}

/** 立春到春节之间（或春节到立春之间），页头按立春算的年和民间（过了春节才算）不一样，说一句（第五轮 H-37：除夕写「丁未羊年」像错了）。 */
export function folkYear(f: Pick<AlmanacLeafData, 'date' | 'lunarLabel' | 'yearGanzhi'>): string {
  const [y, m] = f.date.split('-').map(Number);
  if (m > 3) return '';
  const folk = gzOfYear(/^闰?[冬腊]月/.test(f.lunarLabel) ? y - 1 : y);
  if (folk === f.yearGanzhi) return '';
  return f.yearGanzhi === gzOfYear(y)
    ? `已过立春，按节气算已是${animalOf(f.yearGanzhi)}年；民间过了春节才算${animalOf(f.yearGanzhi)}年。`
    : `还没到立春，按节气仍是${animalOf(f.yearGanzhi)}年；民间春节起就算${animalOf(folk)}年。`;
}

// ---------------------------------------------------------------- 断网只说一次（第六轮 M-07）


/** 做寿材、修生基（给在世的人办的后事，第八轮 T7.7）。 */
export const LIVING_LABELS = new Set(['合寿木', '开生坟', '做寿材', '修生基', '裁寿衣' /* 第十轮复测 p05-7：19 岁的人看到「对你来说，裁寿衣就不太合适」 */]);
/** 替孩子办的事（第八轮 F22：冲到大人那天宜栏只剩这些时，总评不说「但宜满月酒」）。 */
export const KID_LABELS = new Set([...KID_EVENTS].map((id) => EVENT_LIST.find((e) => e.id === id)?.label ?? ''));
/** 喜事（冲到家里人那天不在「另外适合」里列，第五轮 A-40）。 */
export const XI_SHI = new Set(['婚嫁', '订婚定亲', '安床', '宴客开席', '满月酒', '开业开张', '搬家入宅', '求子', '收养入赘', '认亲结拜', '冠笄成人礼']);
/** 按你家：通用宜忌之外另外适合、不太适合的（只是对比两份宜忌，不另判）。 */
export function mineDiff(f: Pick<AlmanacLeafData, 'yi' | 'ji'>, mine: Pick<AlmanacLeafData, 'yi' | 'ji'>): { more: string[]; less: string[] } {
  const more = yiOrder(mine.yi.filter((x) => !f.yi.includes(x)));
  const less = [...new Set([...f.yi.filter((x) => !mine.yi.includes(x)), ...mine.ji.filter((x) => !f.ji.includes(x) && x !== '诸事不宜')])];
  return { more, less };
}
/**
 * 按你家另算的一行（第四轮 H-02、H-06、H-12、H-31）：冲到家里谁先点名；先说适合、再说不适合；
 * 只列前三项，「等 N 项」点开看全部；上面宜里有、按你家不合的，点明是哪几项（琥珀色，不和上面的宜打架）。
 */
/** skip：从某件事进来、上面已单说这件事的结论时，这一行不再列它（第五轮 A-22：「平，可考虑」又「不太适合搬家入宅」）。 */
/** noChong：冲到谁已在上面说过（今日页，第五轮 H-04），这一行不再点名；why：降等的头一条原因（H-17）。 */
/** 第八轮 X2-6（w4）：按店铺另算时，「不太合适」只列店铺常办的事（不列修厨房、竖柱这类和开店无关的）。 */
export const SHOP_LABELS = new Set(['开业开张', '签约交易', '室内装修', '安门', '安装机器', '收账纳财', '祈福还愿']);
/** 第八轮 R14（k23）：做寿材、修生基专用的讲究（寿命建破、魁罡年等）不拿来说别的事为什么不合适。 */
const SHOU_ONLY = /寿命|魁罡年|寿木|寿材|生坟|生基|上马杀/; // 第八轮二 today#1：「上马杀年」也是做寿材专用
export const mineWhys = (mine: Pick<AlmanacLeafData, 'xzWhy'>, event: EventId | 'all') => (mine.xzWhy ?? []).filter((w) => event === 'shoumu' || event === 'shengji' || !SHOU_ONLY.test(w));
export const mineWhy = (mine: Pick<AlmanacLeafData, 'xzWhy'>, event: EventId | 'all') => mineWhys(mine, event)[0] ?? '';
/** 第八轮 R14（k23）：「不太合适」的那几件事（宜栏的名字）各自「我家」另算的原因（服务器 xzWhyBy 按事给），不拿做寿材、修生基的理由说出行；最多三条。 */
// 第八轮二 today#1（Kelly）：做寿材专用的理由只配做寿材、修生基，不拿来说「开业、出行等 20 项」
export const mineWhysFor = (mine: Pick<AlmanacLeafData, 'xzWhyBy'>, labels: string[]) =>
  [...new Set(labels.flatMap((l) => { const id = EVENT_LIST.find((e) => e.label === l || showLabel(e.label) === l)?.id as EventId; return (mine.xzWhyBy?.[id] ?? []).filter((w) => id === 'shoumu' || id === 'shengji' || !SHOU_ONLY.test(w)); }))].slice(0, 3);
/** 一行说一天的：「今年」照那天自己的日期写。看 2 月下旬时，2 月 1–3 日还算上一年，不跟着整页写成新一年。 */
export const dayYear = (t: string, date: string) => (pageFar ? sayYear(t, date) : thatYear(t, date, localDay()));
/** 第八轮 X2-7（z6）：看的日子不在今年时，「今年」写成那一年；哪天算今年，和 calendarShare.thatYear 同一条。 */
export const yearSay = (t: string, date: string, yearGz: string) => {
  return yearGz === gzOfYear(new Date().getFullYear()) ? t : t.replace(/今年/g, `${shareYear(date)}年`);
};
export const FARM = new Set(EVENT_LIST.filter((e) => HIDDEN_EVENTS.includes(e.id) || EVENT_GROUPS.some((g) => (g.label === '农事' || g.label === '畜牧') && g.ids.includes(e.id))).map((e) => e.label));

/**
 * 第七轮 J14：夫妻家理发、看病、考试这类「为谁办」没选（给的是通用结论，第六轮 B-05）时，这天冲到夫妻哪一位，结论旁说一句，
 * 不让「理发 平」和同屏「这天冲妻子」读着打架。返回「冲妻子（属鸡），妻子去办的」；不冲到夫妻给空。
 */
export function spouseChong(jia: Jia, f: Pick<AlmanacLeafData, 'chong' | 'chongGanzhi' | 'ganzhi'> | null | undefined, today: string): string {
  if (!f) return '';
  const who: string[] = zhuFor(jia)?.who ?? [];
  const hit = chongFamily(jia, f.chongGanzhi, today, f.ganzhi).filter((h) => who.includes(h.name));
  const n = hit.map((h) => h.name).join('、');
  // 第八轮 D1（z11、k18）：「李建国去办的点进去另算」读不懂，改「冲李建国（属猴）；他去办的点进去看」
  // 第九轮回归（N4）：冲的是「拿手机的是我」那位，说「你」，不说「她」
  const ta = hit.length > 1 ? '他们' : n === '你' ? '你' : (jia.single ? jia.sex === '女' : hit[0]?.name === jiaNames(jia)[1]) ? '她' : '他';
  return hit.length ? `冲${n}（属${f.chong}）；${ta}去办的` : '';
}
/** 不是天克地冲、只是属相相冲的（D-0023 第 13 点「当天留意即可」；第七轮 J5：「同属相」看不懂）。 */
export const CHONG_LIGHT = '属相相冲，不是正冲，当天留意即可';
/**
 * 「这天冲谁」一句（第七轮 J5）：今日页顶上、按我家另算一行、冲煞一栏同一口径——天克地冲才说「正冲，古书说最要避开」，
 * 只是属相相冲的说「当天留意即可」（D-0023 第 13 点），不再一处「办大事宜谨慎」一处「留意即可」。
 */
/**
 * minor：不主事的家人（长辈、孩子等；fix15 T20，u5：今日页对奶奶说「古书说最要避开」，选日子说「奶奶要去的可以另挑」）。
 * 正冲的事实照写（D-0023 第 5 点：不主事的只提醒、不降等）；今日、选日子、分享同一句。
 */
/**
 * fix16 A01a、A04、B1-01：一人一种说法、不重复——主事的人正冲「古书说最要避开」（today：今日页没选事，补「大事另挑日子」说清避开什么）；
 * 不主事的正冲「X不主事，留意即可」；只是属相相冲的「不是正冲，当天留意即可」（不再叠「不主事，留意即可，要去的可以另挑」）。
 * 「要去的可以另挑」按事不同（满月酒妈妈必到场、入职不带家人），不放在这一句里。
 */
// 合并冲突修（2026-12-12）：pa＝为孩子办的事里孩子的爸妈，主事的是孩子、爸妈要到场，正冲只写事实，不说「不主事」；paWay 是跟在后面的那句（spouseWay）
export function chongSay(fam: { name: string; zheng: boolean; gz?: string }[], chong: string, day: string, minor: string[] = [], today = false, way = '', pa: string[] = [], paWay = ''): string {
  const zp = fam.filter((h) => h.zheng && pa.includes(h.name));
  const zm = fam.filter((h) => h.zheng && !minor.includes(h.name) && !pa.includes(h.name));
  const zn = fam.filter((h) => h.zheng && minor.includes(h.name) && !pa.includes(h.name));
  // 第八轮 F21（创始人选 A）：主事的人只是属相相冲（不是正冲），服务器照样降等，不再说「留意即可」，说「X主事的事这天不太合适」；不主事的照旧留意即可
  const sm = fam.filter((h) => !h.zheng && !minor.includes(h.name) && !pa.includes(h.name));
  const same = fam.filter((h) => !h.zheng && !sm.includes(h));
  const born = (hs: typeof fam) => hs.map((h) => `${h.name}（${h.gz ? `${h.gz}年生，` : ''}属${chong}）`).join('、');
  const smWho = sm.map((h) => h.name).join('、');
  return [
    // 第八轮三 A3（finA pick#6，x19）：今日页没选事，不说「古书说最要避开」，和属相相冲那句（F21）同一种说法：说清是谁主事的大事另挑
    zm.length ? `正冲${born(zm)}：${today ? `${zm.map((h) => h.name).join('、')}${zm.length === 1 && (zm[0].name === '你' || zm[0].name === '我') ? '办' : '主事'}的大事另挑日子` : '古书说最要避开'}` : '',
    zp.length ? `正冲${born(zp)}${paWay ? `：${paWay}` : ''}` : '',
    zn.length ? `正冲${born(zn)}：当天留意即可${way ? `，${way}` : ''}` : '', // 第八轮 R5：不说「X不主事」（读着像说他不算数），和属相相冲、今日页同一轻重
    sm.length ? `冲${smWho}（属${chong}）：${smWho === '你' || smWho === '我' ? `${smWho}办的大事这天不太合适` : `${smWho}主事的事这天不太合适`}` : '',
    same.length ? `冲${same.map((h) => h.name).join('、')}（属${chong}）：不是正冲，当天留意即可` : '',
  ].filter(Boolean).map((s, i) => `${i ? '也' : day}${s}`).join('；');
}
/**
 * 选日子里按某件事说冲到家里人（合并 A01a＋B1-02）：句子用 chongSay（A：不叠「要去的可以另挑」）；按事不同的办法接在后面（B1 minorWay：丧事回避、事业不用出面、婚期按新人，默认那句不说）；
 * 为孩子办的事，孩子的爸妈另说要到场（B1 spouseWay）。
 */
export function chongSayEv(fam0: { name: string; zheng: boolean; gz?: string }[], chong: string, day: string, minor0: string[], ev?: EventId | 'all', parents0: string[] = []): string {
  const e = ev === 'all' ? undefined : ev;
  // 第九轮 K1 余项（x13 满月酒「正冲妻子：妻子要到场」，分享、日课单写「孩子妈妈」）：为孩子办的事，「我家」没起称呼的丈夫、妻子叫孩子爸爸、孩子妈妈（同 pro.ts BABY_KIN）；起了称呼的照称呼
  const kin = (n: string) => (e && KID_EVENTS.has(e) ? BABY_KIN[n] ?? n : n);
  const fam = fam0.map((h) => ({ ...h, name: kin(h.name) }));
  const minor = minor0.map(kin);
  const parents = parents0.map(kin);
  const pa = e && KID_EVENTS.has(e) ? fam.map((h) => h.name).filter((n) => minor.includes(n) && parents.includes(n)) : [];
  const w = minorWay(e);
  const zpa = pa.filter((n) => fam.some((h) => h.name === n && h.zheng));
  const rpa = pa.filter((n) => !zpa.includes(n));
  return [chongSay(fam, chong, day, minor, false, w === '要去的可以另挑' ? '' : w, zpa, zpa.length ? spouseWay(zpa.join('、'), e) : ''), rpa.length ? spouseWay(rpa.join('、'), e) : ''].filter(Boolean).join('；');
}
/**
 * 不主事的家人（fix15 T20）：lead 以外的人。没给 lead（选日子按某件事看、那件事夫妻都算的）时，「我家」那一对（或一个人）以外的长辈、孩子。
 * fix16 A04：今日页没选事，夫妻只有「以谁为主」的那一位主事（选日子各件事另一位冲到只提醒，server/xiangzhu.ts），传 lead。
 */
export const minorOf = (jia: Jia, fam: { name: string }[], lead?: string): string[] => { const who: string[] = lead ? [lead] : zhuFor(jia)?.who ?? []; return fam.map((h) => h.name).filter((n) => !who.includes(n) && n !== '你' && n !== '我'); };
/**
 * 合并组 F（R5）：chongSay 不再说「X不主事」，正冲另一位是「正冲X（…）：当天留意即可」
 * 第九轮 D2（x5-T2）：「正冲婷婷：以老公为主，婷婷当天留意」绕——冲的是她，先说她自己的大事另挑，再说家里以谁为主的照常
 * 第九轮 DB（v11-B3）：准备结婚没选过以谁为主的，不替用户说「以阿Ken为主」
 * 第九轮回归（N3）：今日分享同一句（原来分享只说「当天留意即可」，比页面轻）；分享口吻「你」写「我」。
 */
export function coupleWay(t: string, jia: Jia, me = '你'): string {
  const [nan, nv] = jiaNames(jia).map((n) => (n === '你' ? me : n));
  const lead0 = leadOfJia(jia);
  const lead = lead0 === '你' ? me : lead0;
  const other = jia.single ? '' : lead === nan ? nv : lead === nv ? nan : '';
  const chose = !jia.engaged || !!jia.lead;
  // 两位都冲到的，不说「家里以X为主的事照常」：前半句刚说 X 的大事另挑（盲审五 w31m-1）
  const both = !!lead && t.split('；').some((s) => [`冲${lead}（`, `冲${lead}、`, `、${lead}（`, `、${lead}、`].some((x) => s.split('：')[0].includes(x)));
  return other && lead ? t.replace(`${other}不主事，留意即可`, chose ? `以${lead}为主，${other}当天留意` : `${other}当天留意`).replace(new RegExp(`(正冲${other}（[^）]*）)：当天留意即可`), chose && !both ? `$1：${other}自己去办的大事另挑，家里以${lead}为主的事照常` : `$1：${other}自己去办的大事另挑`) : t;
}
/** 第九轮 D2（z13-T2、z15-T3、v1-T3）：一个人用时不说「小蔡主事的事」（主事读着像家里大事），说「大事这天不太合适」「大事另挑日子」。 */
export const oneSay = (t: string, jia: Pick<Jia, 'single'>) => (jia.single ? t.replace(/：[^：；（）]+?(?:主事|办)的(大)?事/g, '：大事') : t);
const BABY_KIN: Record<string, string> = { 丈夫: '孩子爸爸', 妻子: '孩子妈妈' };
/** 今日页主事的那一位（夫妻按「以谁为主」；婚嫁看新人两位都算，今日页不按婚嫁说）。 */
export const leadOfJia = (jia: Jia): string | undefined => zhuFor(jia)?.who?.[0];
/**
 * 今日页首屏交节一句写短（第六轮 H-01、H-19）：「北京时间 22:10 交小寒，之前的时辰仍按十一月算」；海外换算过的（带「当地」）照原句。
 */
export function jjShort(t: string): string {
  const m = /^北京时间 ?(\d+):(\d{2}) ?交(\S+?)：交节以后才按节气算(\S+?)，交节以前的时辰仍属(\S+)$/.exec(t);
  if (!m) return t;
  // D-0023 第 2 点（与 jieDay 同一口径）：傍晚以后才交节的，白天仍按上个月
  // fix15 T7（k18）：同 jieDay，先说宜忌按新月，再说白天的时辰按上月
  // 第九轮 D3（k10-T2、x12-T2）：节气月不写「十二月」（同屏农历写「冬月」，读着打架），写「小寒以后（丑月）」「上个月（子月）」
  return Number(m[1]) >= 17 ? `${m[1]}:${m[2]} 交${m[3]}：宜忌按${m[3]}以后（${jianYue(m[4])}）看；${m[1]}:${m[2]} 以前的时辰仍按上个月（${jianYue(m[5])}）算，不推荐` : `${m[1]}:${m[2]} 交${m[3]}，之前的时辰仍按上个月（${jianYue(m[5])}）算`;
}
/** 节气月「十二月」→「丑月」（月建；不和农历月名「腊月」「冬月」打架）。 */
export const jianYue = (m: string) => { const i = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'].indexOf(m); return i < 0 ? m : `${'寅卯辰巳午未申酉戌亥子丑'[i]}月`; };
/**
 * 海外：当地这一天里已过了北京明天的交节时刻（第六轮 D-0023 第 14 点，O-01：洛杉矶 12/6 傍晚已交大雪）。
 * 日子（宜忌、四绝、明日立春）仍按北京日期；时辰按同一瞬间换成当地钟点，写「当地今天 X 点已交」。
 */
export function localJie(date: string): string {
  if (whereCn()) return '';
  const off = workOffset(date);
  if (off >= 480) return '';
  const [y, m, d] = date.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
  const t = peekTerms(date)?.[2] ?? jjMod?.jiaojieOf(next) ?? '';
  const mm = /^北京时间 ?(\d+):(\d{2}) ?交(\S+?)：交节以后才按节气算(\S+?)，/.exec(t);
  if (!mm) return '';
  // 北京 next 日 h:mm 在当地是几点
  const at = Date.UTC(y, m - 1, d + 1, Number(mm[1]) - 8, Number(mm[2]));
  const local = new Date(at + off * 60000);
  if (local.getUTCDate() !== d) return '';
  // 第六轮回归新发现 7：看的不是今天时说「次日」「这天」，不说「明天」「今天」
  const [ming, jin] = date === nowClock().day ? ['明天', '今天'] : ['次日', '这天'];
  return `北京时间${ming} ${mm[1]}:${mm[2]} 交${mm[3]}，就是当地${jin} ${local.getUTCHours()}:${String(local.getUTCMinutes()).padStart(2, '0')}：当地${jin}这个钟点以后的时辰已按节气的${mm[4]}算（和农历几月不是一回事）；日子的宜忌仍按北京的${jin}。`;
}
/**
 * 开业、签约冲到合伙人一句（第七轮 C3 写他自己的生年；N15：和家里人那句 chongSay 同一句式）：
 * 「这天正冲合伙人阿伟（己卯年生，属兔）：古书说最要避开；要一起出面的，可以另挑日子。」
 */
export const partnerSay = (ps: { name: string; zheng: boolean; gz: string }[], chong: string, day: string) => {
  const z = ps.filter((h) => h.zheng), n = ps.filter((h) => !h.zheng);
  // 第八轮 R5（n3、w2）：和冲家里人同一种轻重——正冲的要一起出面就另挑，属相相冲的当天留意；都不影响等级（「古书说最要避开」和「只作提醒」不再并列）
  return `${[
    z.length ? `${day}正冲${z.map((h) => `${partnerLabel(h.name)}（${h.gz}年生，属${chong}）`).join('、')}：要一起出面的，可以另挑日子` : '',
    n.length ? `${z.length ? '也' : day}冲${n.map((h) => partnerLabel(h.name)).join('、')}（属${chong}）：只是合伙，能办，当天留意；两位都要到场、由对方主事的，换一天` /* 换到对方那套资料看是「不宜」，两处说成一句（r20-30-1） */ : '',
  ].filter(Boolean).join('；')}。`; // 第八轮 T3.3：不说「不影响日子的等级」
};
/** 「今天不冲 X」的 X（第六轮 B-09：今日页、选日子页当天黄历同一说法）：只一个人写称呼（属X），一个人没起称呼是「你（属X）」；几个人写「你和家里人」或「『套名』的人」。 */
export function noChongWho(jia: Jia): string {
  const ppl = familyGz(jia, ymd(new Date()));
  const who = setWho(jia);
  // fix16 A08（k23、w9）、D-02、D-01：一个人的套（带了孩子、长辈）写「蔡小姐和家里人」，不写成「蔡小姐的人」；几个人的套照 B-09 写「『套名』的人」
  // 第八轮 D6（x13、x1）：几个人的套不说「『我们家』的人」（套名当人名），说「家里人」
  // 大人的生日一个都没填：只说看得到的那几个，不说「你和家里人」（r23-B）
  // 有一位没填的（夫妻只填一方、孩子没填生日、长辈没填年份）：点名说核过的那几位，不说「家里人」（盲审七 y02f-1）
  const gap = !jia.birth || (!jia.single && !jia.nvBirth) || (jia.kids ?? []).some((k) => !k.birth) || (jia.elders ?? []).some((e) => !(e.year >= 1901));
  if ((!jia.birth && !jia.nvBirth && ppl.length) || (gap && ppl.length > 1)) return [...new Set(ppl.map(([n]) => n))].slice(0, 3).join('、');
  // 「家里的日子」另记了别的家里人、知道属相的（大姐）：上面会说冲到她，这里只算「我家」的，写明（盲审七 y13m-2）
  const all = readFamily().some((x) => x.kind === 'birth' && zhiOf(x) && !ppl.some(([n]) => n === x.name)) ? '「我家」里填的人' : '家里人';
  return ppl.length === 1 ? `${ppl[0][0]}（属${animalOf(ppl[0][1])}）` : who === '你' || jia.single ? `${who}和${all}` : all;
}
const NOT_SAVED = '未能保存，仍用原时区。请检查本机存储设置。';
const ZONED = 'huangli.zoned';
const reloadIf = (ok: boolean, mark = '1') => { if (!ok) return alert(NOT_SAVED); try { sessionStorage.setItem(ZONED, mark); } catch { /* 记不下：只是重开后停在页顶 */ } location.reload(); };
/** 海外等级和北京不同的那天（第七轮 C1）：说一句，旁边就给「改按北京时间」。第十一轮 r12-3：只改这几件事，别的页不跟着变；events 不给就是选日子正看的那件。 */
export function TzDiffNote({ text, lead = '', events = [pageEvent()], pin }: { text: string; lead?: string; events?: string[]; /** 摆在「就定这天」上面的：改完停回那颗钮 */ pin?: boolean }) {
  if (!text) return null;
  return (
    <p className="alm-why-note zl-local">
      {squeeze(`${lead}${text}。`)}
      {((xs) => xs.length > 0 && <button type="button" className="zl-where" onClick={() => reloadIf(setEventWhere(xs, 'cn'), pin ? 'pin' : '1')}>在国内办？{xs.length > 1 ? '这几件事' : '这件事'}按北京时间<span className="go" aria-hidden="true"> ›</span></button>)(events.filter((e) => e !== 'chuxing'))}
    </p>
  );
}
/** 单选过按北京时间的几件事：说一句，能退回（今日页常看下面）。 */
export function EventZoneNote({ events, names }: { events: string[]; names: string }) {
  if (!events.length || chosenZone('') === 'Asia/Shanghai' || !overseas()) return null;
  return <p className="alm-why-note zl-local">{tidy(`${names}按北京时间算，别的照你这边的钟点。`)}<button type="button" className="zl-where" onClick={() => reloadIf(setEventWhere(events, null))}>改回你这边的钟点<span className="go" aria-hidden="true"> ›</span></button></p>;
}
/** 点完「按北京时间」整页重开，停回定日卡的（时辰表收着，WhereLine 不在）：卡上说一声改好了（v18m-5）。 */
export function ZonedSay({ event, pin }: { event: string; /** 还没定、摆在「就定这天」上面的 */ pin?: boolean }) {
  const [done] = useState(() => { try { return sessionStorage.getItem(ZONED) === (pin ? 'pin' : '1'); } catch { return false; } }), me = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (!done) return; try { sessionStorage.removeItem(ZONED); } catch { /* 读得到就删得掉 */ } if (pin) land(() => me.current?.scrollIntoView?.({ block: 'center' })); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps -- 只在重开后停一次
  if (pin) return eventWhere(event) === 'cn' && overseas() ? <p ref={me} className="alm-why-note zl-local" role={done ? 'status' : undefined}>{tidy(`${done ? '改好了，' : ''}钟点、提醒按北京时间算。`)}</p> : null;
  return done ? <p className="pick-said" role="status">{tidy(`改好了，这件事现在按${eventWhere(event) === 'cn' ? '北京时间' : '你这边的钟点'}算。`)}</p> : null;
}
/** 人在海外：时辰按哪里的钟点排（第六轮回归 O-02）。切换后整页重开，时辰、交节前后都重算。D-0024 第 25 点：改的是当前这一套「我家」。 */
/** 第十一轮 r12-3：在选日子里换的只管这一件事；在今日页换的是全部，写明「以后全部」，旁边能退回。 */
export function WhereLine() {
  const cn = whereCn();
  const zone = chosenZone();
  const ev = pageEvent();
  const [store] = useJiaStore();
  const set = !ev && store.sets.length > 1 ? `「${store.sets[store.cur]?.name}」这一套：` : '';
  const swap = () => reloadIf(ev ? setEventWhere([ev], eventWhere(ev) ? null : cn ? 'local' : 'cn') : setWhereCn(!cn));
  // 刚改过、整页重开的：停回这一行，说一声改好了（盲审 s19）
  const [done] = useState(() => { try { return sessionStorage.getItem(ZONED) === '1'; } catch { return false; } }), me = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (!done) return; try { sessionStorage.removeItem(ZONED); } catch { /* 读得到就删得掉 */ } land(() => me.current?.scrollIntoView?.({ block: 'center' })); }, [done]);
  if (ev === 'chuxing') return <p className="zl-local zl-whereline">{tidy('出门的时辰按你所在地的钟点排。')}</p>; // 不给改按北京时间（盲审五 w18m-4）
  return (
    <p ref={me} className="zl-local zl-whereline" role={done ? 'status' : undefined}>
      {done && <b>改好了。</b>}
      {set}{cn ? `${ev ? '这件事' : '现在全部'}按办事地（北京时间）排，交节前后也按北京时间算。` : zone ? `时辰和交节按${cityName(zone)}时间排。` : '时辰按你所在地的钟点排。' /* 第十轮 p09-11、p18-11：电脑上看写「手机所在地」不对 */}
      <button type="button" className="zl-where" onClick={swap}>{cn ? (ev ? '这件事改按当地钟点 ›' : '改回当地钟点 ›') : ev ? '在国内办？这件事按北京时间 ›' : '以后全部按北京时间 ›'}</button>
    </p>
  );
}

// ---------------------------------------------------------------- 最吉、最凶（选日子与出日课共用）

const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日（周${WEEK[weekday(d)]}）`; // 和选日子别处同一写法

/** 范围内最吉、最凶的日子与理由；点日子跳过去。 */
/** owners、single：「要留意」里写明是家里谁（第三轮 A-12）。 */
/** foldWorst：「最凶」默认收起（第四轮 F-43：家庭用户只想找好日子）；gentle：丧葬类措辞放轻（F-50、F-51）；jiaWord：为孩子办时写孩子。 */
/** heed：页面另加的「要留意」（第五轮 F-33 冲家里另一位、F-34 出行的煞方）。 */
/** fixed：考试、看病、签约这类日子定死的事（第六轮 F-06：「平」打头时不劝另挑月份）。 */
/** near：按日期挑、不是丧事的（出日课后一件跟着前一件、宝宝跟着满月百日；第六轮 G-07、G-04）那一张的叫法。 */
// 丧事按日期排，但首推可能会避开更早的俗忌日或冲亡命日。
/** 隔了一个半月以上的不叫「离今天近」（盲审三 t09m-M6：一年半后还这么说）。 */
export const farOff = (d: string) => Date.parse(d) - Date.parse(localDay()) > 45 * 864e5;
export const urgentRank = {
  tag: '优先考虑',
  text: (d: AlmanacJudgedData) => `${farOff(d.date) ? '这段日子里最早能用的一天' : '离今天近、能用的一天'}（「${tierOf(d)}」；有别的日子可选时，已避开冲过世的人的日子，逢俗忌的让给一样好的日子）`,
};

/** 通用那句去掉「考试」（考试页已先说照常去考，回归 rg2 N2）：「理发、考试这天不宜」→「理发这天不宜」，只剩考试的整段去掉。 */
export const noKao = (t: string) => t.replace(/、考试|考试、/g, '').replace(/；?考试(?:(?:这天)?也?不宜|照常去|白天没有能用的时辰)[^；。]*/g, '');
/** 「怎么比出来的」只说和这件事有关的几句（2026-12-18：原来 117 件事一字不差同一大段，理发页也讲孕妇安床、出行搬家逢往亡）。 */
const WG_TAIL = /出行、搬家碰上古书说忌出远门、忌搬家的日子（往亡、气往亡）或忌远行回家、搬家的日子（归忌），嫁娶碰上往亡、气往亡的，已直接降一等。$/;
export const rankRuleFor = (t: string, label: string) => t
  .replace('这件事一般办的时段里一个能用的时辰都没有的（不限交节当天），最多算「平」，不当最好的一天，也不列进「可考虑」。', '当天办这件事的时段里一个好时辰都没有的，不算好日子，也不列进「可考虑」。')
  .replace(/一个好时辰都没有的，不算好日子，也不列进「可考虑」。/, (x) => /出行|出远门/.test(label) ? '一个好时辰都没有的，不算好日子；出门照常走，仍列在「可考虑」里。' /* D-0045：照常走的也算（盲审四 v24m-2） */ : (/婚嫁|嫁娶|订婚/.test(label) ? '一个能用的时辰都没有的，不算好日子，也不列进「可考虑」；好时辰只是和新人相刑、相害的照列，写明退到哪个钟点。' : x)) // 盲审三 t24m-5：8月25日照列，和这句对不上
  .replace('；家有孕妇的，这个月胎神在床的安床。', /安床/.test(label) ? '；家有孕妇的，这个月胎神在床的安床。' : '。')
  // 走查 2026-12-20：搬家页不列嫁娶忌、丧事忌，婚嫁页不列丧事忌
  .replace('、闽台通书另列的嫁娶忌', /婚嫁|嫁娶/.test(label) ? '、闽台通书另列的嫁娶忌' : '')
  .replace('，丧事逢辰日、寅日', /安葬|破土|成服|入殓|出殡|移柩|丧|拾骨|立碑|安灵/.test(label) ? '，丧事逢辰日、寅日' : '')
  .replace(WG_TAIL, /出行/.test(label) ? '出行碰上往亡、气往亡、归忌的日子算差一些。' : /搬家|入宅/.test(label) ? '搬家碰上往亡、气往亡、归忌的日子算差一些。' : /婚嫁|嫁娶/.test(label) ? '嫁娶碰上往亡、气往亡的日子算差一些。' : ''); // 第八轮 T3：不说「已算」
export function RankCard({ skip, poor, flaw, rank, label, scope, onPick, owners, single, say = (s) => s, foldWorst, gentle, jiaWord, heed, first, near, after, folds }: { /** 「要留意」里别处已说过的那一条（日课单：整年的讲究在候选前头说了） */ skip?: RegExp; /** 全折起来，接在候选列表后面（选日子：哪天最好，页头那张卡说过了） */ folds?: boolean; /** 接在最上面那张后面的（日课单的候选列表） */ after?: ReactNode; /** 「要留意」头一句先说的（新床冲嫁日） */ first?: (d: AlmanacJudgedData) => string; /** 没有上吉、排第一的也有明显不利（日课单嫁娶，第十一轮 r11-3）：不叫「最好」 */ poor?: boolean; /** 排第一的这天自己也有要让的地方：写「候选里最好」，一句说清为什么还排第一 */ flaw?: boolean | string; rank: ReturnType<typeof rankMonth>; label: string; scope: string; onPick: (date: string) => void; owners?: Record<string, string>; single?: boolean; say?: (s: string, date: string) => string; foldWorst?: boolean; gentle?: boolean; jiaWord?: string; heed?: (d: AlmanacJudgedData) => string[]; near?: { tag: string; text: (d: AlmanacJudgedData) => string } }) {
  // 第二次回归 F 新 1：卡上第一句已说的降等原因，「要留意」不再说一遍
  const heedOf = (d: AlmanacJudgedData) => [first?.(d), bestCaution(d, { owners, single, said: bestWhy(d, { owners, single, jiaWord }) }), ...(heed?.(d) ?? [])].filter(Boolean).join('；').split('；').filter((x) => !skip?.test(x)).join('；');
  if (!rank.best.length && !rank.worst.length) return null;
  // 第八轮 R8（n2、w10、x8，D-0024 第 16 点只排后）：农历七月（鬼月）的日子等级照标，但不叫「最吉」「本月最好」，卡头写「可考虑」
  // 第九轮 X9（n4-B4、w7-T3）：赤狗日同鬼月写「可考虑」（先后不变，跨档让开归待定 Q1）
  // D-0037 Q1：喜事逢初一、赤狗、元宵、除夕（zonghe.jump）还排第一的，是没有低一档、又不逢俗忌的日子——同样叫「可考虑」并说正逢什么
  const qing = (d: AlmanacJudgedData) => d.cautions.some((x) => x.startsWith('民间习俗：清明')); // 清明开张、办喜事，不叫「最吉」（N40-5）；先后照旧（D-0037 Q1）
  const chigou = (d: AlmanacJudgedData) => d.cautions.some((x) => x.startsWith('民间习俗：正月初三')) || !!d.zonghe?.jump?.length || (qing(d) && /开业|婚|嫁|搬家|入宅/.test(label));
  const ghost = (kind: 'best' | 'worst', days: AlmanacJudgedData[]) => kind === 'best' && !rank.byDate && tierOf(days[0]) !== '平' && (guiyueDay(days[0].cautions) || chigou(days[0]));
  // 前面还有更早、一样好的，照实说为什么没排它（N40-18）
  const soonerSay = (date: string) => { const xs = rank.behind.flatMap((x) => { const why = x.date < date && /更早，但(.+?)，有别的日子/.exec(x.why)?.[1]; return why ? [`${md(x.date)}${why.replace(/^这天/, '')}`] : []; }); return xs.length ? `更早的${xs.join('，')}，排在后面${rank.byDate && gentle && xs.some((x) => /点能用/.test(x)) ? '；急着办的可以看' : ''}。` : ''; }; // 更早的几天都说，不只说一天（盲审三 t07m-13）
  const row = (kind: 'best' | 'worst', days: AlmanacJudgedData[], inFold = false) =>
    days.length > 0 && (
      // 「平」的相对最好用中性样式，不包装成好日子（第三轮 F-11）
      <div className={`alm-rank-row is-${kind}${kind === 'best' && tierOf(days[0]) === '平' ? ' is-flat' : ''}`}>
        {/* 2026-12-17：折叠标题已说「这个月最该避开的一天」，只有一天时卡里不再说一遍 */}
        {!(inFold && days.length === 1) && <p className="alm-rank-head">
          {/* 第五轮 F-87、F-97：两个月内的不叫「本月」；第五轮 F-72（D-0022）：按等级叫，上吉「最吉」、次吉「本月最好」，第六轮 A-32 未改（维持） */}
          {/* 1.26.0（D-0022 第 12 点）：丧事按离今天最近的可用日子排 */}
          {/* 第六轮 F-19：标签和后面的句子隔开（读屏、复制时不黏成「最吉2」「本月最好本月办」）；F-72：标签按等级叫，点开说明里写清 */}
          <i>{kind === 'best' && rank.byDate ? tidy(near?.tag ?? '最近能用') : ghost(kind, days) ? '可考虑' : kind === 'best' ? (typeof flaw === 'string' ? flaw : poor || tierOf(days[0]) === '平' ? '相对好一点' : flaw ? '候选里最好' : tierOf(days[0]) === '上吉' ? '最吉' : /^(本月|\d+月)$/.test(scope) ? `${scope}最好` : '最好') : gentle ? '请避开' : '最凶'}<span style={{ fontSize: 0 }}>：</span></i>{/* 第九轮 J5（y4-T5 等）：冒号并进标签、留在行内（.sr 是绝对定位，复制、读出来单独成一行） */}{/* 冒号留给读屏、复制；眼睛看标签本身已隔开，不再空一格再冒号 */}
          {/* 第十轮 v12-N3、v10-N5：按日子先后排的，卡头只留标签，日期、等级放第一行，怎么挑的写在日期下面（原来日期上面压着四到七行） */}
          {!(kind === 'best' && rank.byDate) && tidy([...(after ? [] /* 日课单里这张就在「安床」标题下面，几个月内、办什么都说过了 */ : [`${!rank.byDate && kind === 'best' && tierOf(days[0]) === '次吉' && /^(本月|\d+月)$/.test(scope) && days.length === 1 && !ghost(kind, days) ? '' : scope}办`, <NwFit key="l">{`「${label}」`}</NwFit> /* 320 宽不拆成「搬／家入宅」 */]), ghost(kind, days) ? `等级最好的${days.length > 1 ? `并列 ${days.length} 天` : '一天'}，但正逢${guiyueDay(days[0].cautions) ? '农历七月（鬼月）' : `${jumpName(days[0]) || (qing(days[0]) ? '清明' : '正月初三赤狗日')}（民间多不办喜事${qing(days[0]) ? '' : '；没有不逢俗忌的低一档日子'}）`}` : days.length > 1 ? `并列 ${days.length} 天` : kind === 'best' ? (tierOf(days[0]) === '平' ? (rank.skipped ? `能用的一天（平）。${rank.skipped}` /* 回归 rg2 y2-T2：标签已带冒号，不再冒号连冒号 */ : gentle ? '能用的一天（只是「平」，可以和懂行的人、家里长辈商量）' : <span className="alm-nw">能用的一天（平）</span> /* 复审 g2-15：390 宽断成「能用的／一天」，整块不拆、括号缩短 */ /* 走查 2026-12-20：出行这类「日子定了照常办」月历上方已说，卡头不说第二遍 */ /* 2026-12-17：卡上下一句就说哪几部书不赞成，这里不再说「说法不一」 */) : flaw ? (rank.skipped ? '能办的里面排第一' /* 有更高一等、只因俗忌让开的，不能说「等级最高」（盲审六 x46m-2）；让开的是哪天放到下面，标签后头紧跟着另一天会看错（第七轮 y35f-3） */ : rank.behind.length ? (/天也是/.test(rank.lead ?? '') ? '一样好的几天里排第一' : '等级最高，所以排第一') : '能用的只有这一天') : tierOf(days[0]) === '上吉' ? (after ? '' : '最好的一天') /* 日课单里标签已写「最吉」，不再说第二遍 */ : poor ? '没有上吉，这天相对好些' : (rank.skipped ? `最合适的一天。${rank.skipped}` /* 第十轮 z7-T3 */ /* 回归 rg2 y2-T2（测试锁定） */ : after ? '没有上吉，次吉里它排第一' : '最合适的一天（没有上吉，这天在次吉里排第一）' /* 走查 2026-12-20：标签已写「本月最好」，不再说第二个「最好」，也不混用「这段时间」 */)) : gentle ? '古书都不赞成的一天' : '最该避开的一天'], 4)}{/* 走查 2026-12-20：前半句一起交给 tidy，句尾「最好的一天」不再在 320 宽剩一个「天」 */}{kind === 'best' && days[0].nh && tidy(`${rank.byDate ? '' : '。'}这天没有好钟点`)}
        </p>}
        {days.map((d) => (
          <button key={d.date} type="button" onClick={() => onPick(d.date)}>
            <b>{after && Number(d.date.slice(0, 4)) !== new Date().getFullYear() && `${Number(d.date.slice(0, 4))}年` /* 日课单一次看好几个月，跨到明年的写上年份（盲审六 x05m-11） */}{kind === 'best' && rank.byDate ? <>{endR(md(d.date))}<em className="seal" data-lv={tierOf(d)}>{tierOf(d)}</em></> : tidy(md(d.date))}</b>
            {kind === 'best' && !/宴客|满月|百日|求医|看病|领证/.test(label) && onlyHours(d) && <span className="alm-rank-lead">{tidy(`这天${dayOnly(onlyBest(onlyHours(d), d.best)).replace(/^\d/, ' $&')}。`)}</span>}
            <span>{tidy(sayPage(dayYear(say(kind === 'best' ? bestWhy(d, { owners, single, jiaWord }) : worstWhy(d), d.date), d.date)))}</span>
            {kind === 'best' && rank.byDate && <span className="alm-rank-lead">{tidy([...(after ? [] : [`${scope}办`, <NwFit key="l">{`「${label}」`}</NwFit>]), (near?.text(d) ?? `${farOff(d.date) ? '这段日子里最早能用的一天' : '离今天最近、能用的一天'}（${gentle ? '丧事不能等，' : ''}按日子先后排；等级是「${tierOf(d)}」）`).replace(/这段日子里最早能用的一天|离今天(?:近|最近)、能用的一天/, (t) => (/点能用/.test(soonerSay(d.date)) ? '钟点宽裕的日子里，这天最早' /* 后半句又说有更早、只剩几个钟点能用的，不说「最早能用」（第七轮 y09m-3） */ : t)), '。', soonerSay(d.date)])}</span>}
            {/* 好处在前，最重的一条留意在后（第三轮 A-12）；分享图仍只放好话 */}
            {/* 第六轮 F-17：同级里书少的为什么排前，一句话写在卡上 */}
            {kind === 'best' && rank.lead && <span className="alm-rank-lead">{tidy(`${sayPage(rank.lead)}。`)}</span>}
            {kind === 'best' && flaw && !rank.byDate && !ghost(kind, days) && days.length === 1 && tierOf(d) !== '平' && rank.skipped && <span className="alm-rank-lead">{tidy(`${rank.skipped}。`)}</span>}
            {kind === 'best' && heedOf(d) && <span className="alm-rank-heed">{tidyUser(`要留意：${sayPage(dayYear(say(heedOf(d), d.date), d.date)).replace(/(《[^》]+》)?说不宜（(《[^》]+》)：([^（）]*)）/g, (_m, a: string | undefined, b: string, w: string) => (a === b ? `${a}说不宜，因为${w}` : `${a ?? ''}说不宜，${b}是因为${w}`)) /* 复审 g2-38：括号里不再套书名号加冒号 */}。`) /* 走查 2026-12-20：原来没走 tidy，「7–9｜点」、书名在行尾被拆 */}</span>}
          </button>
        ))}
      </div>
    );
  return (
    <div className={`alm-rank${folds ? ' is-folds' : ''}`}>
      {folds ? rank.best.length > 0 && <details className="alm-rank-behind"><summary>{tidy(`${near && /^离/.test(near.tag) /* 宝宝的事按离满月远近排，和上面大卡推的可能不是同一天（盲审二 s13m-4） */ ? `${near.tag}的是` : tierOf(rank.best[0]) === '平' ? `${scope}相对好一点的是` /* 这个月最好也只是「平」，上面大字推的多半是别的月（盲审三 t28m-12） */ : '为什么先推'}${rank.best.slice(0, 2).map((d) => md(d.date).replace(/（.*$/, '')).join('、')}`)}</summary>{row('best', rank.best)}</details> : row('best', rank.best)}
      {after}
      {rank.behind.length > 0 && (
        // 折起来，只露一行（第三轮 L-14）
        <details className="alm-rank-behind">
          <summary>{tidy(rank.byDate ? `为什么没先推另外 ${rank.behind.length} 天` : `接下来的 ${rank.behind.length} 天为什么差一点`) /* 审图 2026-12-21：只列排在后面的前三天，「另外 3 天」读着像其余全部（上面说「另有 4 天也是上吉」对不上） */ /* 一整段字：弹性排版里「另有 」的空格会被吃掉 */}</summary>
          {/* 2026-12-17 第七批：原因一样的几天并成一行（原来「同为上吉，但……」一字不差列三遍） */}
          <ul>{[...rank.behind.reduce((m, b) => { const w = say(b.why, b.date); m.set(w, [...(m.get(w) ?? []), b.date]); return m; }, new Map<string, string[]>())].map(([w, ds]) => <li key={ds[0]}>{tidy([<b>{tidy(ds.map(md).join('、'))}</b>, ds.length > 1 ? w.replace(/这天/g, ds.length === 2 ? '这两天' : '这几天') : w])}</li>)}</ul>{/* 走查 2026-12-20：两个日期并一行不再说「这天」 */}
        </details>
      )}
      {!folds && rank.best.length > 0 && rank.worst.length > 0 && <hr className="alm-rank-sep" /> /* 复审 g2-49：没有候选时隐藏的 hr 成了第一个子元素，「最该避开」卡顶上去不掉那道线 */}
      {foldWorst && rank.worst.length > 0 ? (
        <details className="alm-rank-behind">
          <summary><span>{tidy([scope === '本月' ? '这个月' : <span className="alm-nw">{scope}</span>, '最该避开的一天'])}</span>{/* 第三十批 7：包成一块——标题是弹性排的，「2 个月内」和后半句原来各算一块，窄屏超大字下并排成两栏 */}</summary>
          {row('worst', rank.worst, true)}
        </details>
      ) : (
        row('worst', rank.worst)
      )}
      <details className="alm-rank-rule">
        <summary>{tidy("这些日子是怎么比出来的")}</summary>
        <ul>{RANK_RULE.filter((t) => (rank.byDate && gentle ? /^(综合|丧事)/.test(t) /* 丧事按离今天远近排，不讲办喜事、宴会的那几条（s10m-13） */ : !t.startsWith('丧事')) && (!t.startsWith('长短星') || /开业|开张|签约/.test(label)) && (!t.startsWith('婚嫁、订婚') || /婚嫁|嫁娶|订婚|纳采|入宅|搬家|入伙|开业|开张|宴客|满月|百日|安床|安灶/.test(label)) /* D-0037：跨档排后那条只在相关的事说 */) .flatMap((t) => t.split(/(?=同一等级里排在前面)/)) /* 排前、排后各一条，都有点 */ /* 2026-12-17：丧事那条只在丧事页说；第九轮 X8（w5-B1、m3-T1）：宝宝的事也按日子先后排，不出丧事这句 */.map((t) => <li key={t}>{ruleRows(rankRuleFor(t, label).replace('，丧事逢辰日、寅日', gentle ? '，丧事逢辰日、寅日' : '') /* 回归 rg2 w5-B1、m3-T1：不是丧事的页不说丧事俗忌 */.replace(/和我家出生年/, `和${single && jiaWord ? `${jiaWord}的` : after ? owners?.事主 ?? '主事人' /* 日课单可能是替客户排的（s09m-14） */ : '我家'}出生年` /* 第九轮 X8（w7-R2） */))}</li>)}</ul>
      </details>
    </div>
  );
}
/** 「排后面的」「排前面的」一条一行，不挤成十几行的一段（盲审七 y34f-24）。 */
function ruleRows(t: string): ReactNode {
  return t.startsWith('同一等级') ? t.split(/(?=同一等级)/).map((x) => { const [head, body] = x.split(/：(.*)/); return <div key={head}>{tidy(`${head}：`)}<ul>{body.replace(/。$/, '').split(/；(?![^（]*）)/).map((y) => <li key={y}>{tidy(y)}</li>)}</ul></div>; }) : tidy(t);
}
/** 常做的事下回哪天：首页「接下来」那几行、首句底下那句同一份。 */
export const useRounds = (today: string, go: boolean) => { const [jia] = useJia(), open = openRounds(today); return useRemote(go && open.length ? `round:${today}|${JSON.stringify([open, jia])}` : null, () => import('../services/goodDays').then((m) => m.nextRounds(today))).data; };
