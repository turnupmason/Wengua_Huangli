/**
 * 共用部件（迁自 Wengua_Meihua@1549c7c apps/mobile/src/ui/AlmanacSheet.tsx：useRemote、AlmanacLeaf、AlmanacLock）。
 * 改动：撕页加时间基准说明入口；吉凶除颜色外都带文字。
 */
import { fullMoonDays } from '../domain/fullMoonDays';
import { Fragment, createContext, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { nowClock, cityName, cityZones, chosenZone, workOffset, EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS, showLabel, tierOf, type AlmanacJudgedData, type AlmanacLeafData, type EventId, type ZiliaoHour, type Zhu } from '../domain/almanacShared';
import { sayPage, tidy, tidyUser } from './tidy';
import dateWidths from '../fonts/date-widths.json';
import { backIntoView, scrollBehavior } from './motion';
import { errText, fetchLeaf, fetchLeafZhu, fetchOften, peekPublicOften, peekTerms, peekLeaf, peekOften, setZone, setWhereCn, whereCn, type OftenAnswer, type OftenItem } from '../services/api';
import { COUPLE_EVENTS, FOR_WHO, KID_EVENTS, pickDefaults } from '../services/pickArgs';
import { chongFamily, chongPartners, partnerLabel, expecting, familyGz, fanTaisui, gzOfYear, jiaNames, needsHouse, newHomeOf, noBabyYet, setWho, taisuiLight, useJia, useJiaStore, zhuFor, type Jia } from '../services/jia';
import { taishenWarn, youshenPreg } from '../domain/taishen';
import { BIZ_EV, minorWay, spouseWay } from '../domain/calendarShare';
import { KAOSHI_LEAD, YANKE_FEST, folkFixedOf, folkFixedSay, sanniangSay, yankeFestSay, zhuKey, zhuPlain } from '../domain/almanacShared';
import { localRegion, priceLine } from '../domain/products';
import { openAccount } from './AccountFrame';
import { explainChongSha, explainPengzu, explainWangxiang, explainZibai, gzYearOf, pengzuZhi } from '../domain/leafExplain';
import { RANK_RULE, bestCaution, bestWhy, jumpName, worstWhy, type rankMonth } from '../domain/rank';
import { EVENT_PLAIN } from '../domain/eventPlain';
import { say } from '../domain/say';
import { GLOSS, isSang, smallOwn, bigOkLabels, goodYi, upOff, BIG_IDS, wgFreeLine, LEAF_EVENT, bigJiHead, yiNone, festLead, OLD_NAME, downWhy, exampleOf, laoJi, leafSummary, leafTags, meLead, plainXz, starPlain, xzOwners, yiOrder, YEAR_TAIL_RE } from '../domain/plain';
import { hourLead, hourWhy, jieClock, jieTag, pplText, type HourPeople, type XzName } from '../domain/hourSay';
import { bjLocal, guiyueDay, jieLocalDay, noHourDay, overseas, ruleOf, ymd } from '../domain/almanacShared';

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
  return h >= 7 && h < 21 ? `（${h}点多交节，交节以后的时辰对这几件也不合适）` : '';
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
/** 时辰盘里按你家算的那几条译成白话。 */
/** 「看依据」里的一条：你家项写成白话；白话里已写明是谁（你、称呼、新娘……）就不再冠「你家：」。 */
const markText = (x: string, single?: boolean, name?: XzName) => {
  if (!x.startsWith('你家：')) return x;
  const t = name ? name(x.slice(3)) : plainXz(x.slice(3), single);
  // 第二次回归 C 新发现：白话里已换成人名（与不带称呼的说法不同，如「和Amy的出生年相克」）的也不冠
  return single || t !== plainXz(x.slice(3), single) || /（属.）|新娘|新郎|丈夫|妻子|女主人|主祭的人|过世的人|坟|「/.test(t) ? t : `你家：${t}`;
};

/**
 * 向服务器取一样东西：取到之前保留上一次的结果，免得页面闪。key 为 null 时不取。
 * 出错后网络恢复（online）自动再取一次；retry 给「重试」按钮用（第三轮 M-04：选日子断网恢复后仍「暂时连不上」）。
 */
export function useRemote<T>(key: string | null, load: () => Promise<T>, peek?: () => T | null): { data: T | null; error: unknown; loading: boolean; dataKey: string | null; retry: () => void } {
  // dk：data 是哪个 key 取到的。出错时 data 仍留着上一次的，但 dk 不跟着换（第四轮 M-02：断网翻月仍把上个月的天数当这个月的）
  // 同步快照首帧即可用。仍执行 load 校验，但同一结果无需重绘整页。
  // 换办事地时同一查询也需更新。未启用的查询不用读取本机设置。
  const where = key === null ? null : chosenZone();
  const hit = useMemo(() => key === null ? null : peek?.() ?? null, [key, where]);
  const [state, setState] = useState<{ key: string | null; data: T | null; error: unknown; dk: string | null }>(() => ({
    key: hit == null ? null : key, data: hit, error: null, dk: hit == null ? null : key,
  }));
  const [tries, setTries] = useState(0);
  const prevKey = useRef<string | null>(null);
  const failed = state.key === key && !!state.error;
  useEffect(() => {
    if (!failed) return;
    const on = () => setTries((n) => n + 1);
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [failed]);
  useEffect(() => {
    if (key === null) {
      // 首次挂载时没有查询任务，保持原引用，避免整页为一组空查询再渲染一次。
      if (state.key !== null) setState({ key: null, data: null, error: null, dk: null });
      return;
    }
    let live = true;
    const go = () =>
      load().then(
        (data) => live && setState(s => s.key === key && s.dk === key && !s.error && Object.is(s.data, data)
          ? s : { key, data, error: null, dk: key }),
        (error) => live && setState((s) => ({ key, data: s.data, error, dk: s.dk })),
      );
    // fix16 A20（x12）：从一个 key 换到另一个（连点「后一天」）等 0.15 秒再取；还没取就又换了的，这一个不发请求（原来连点 25 次发 133 个）
    const switched = prevKey.current !== null && prevKey.current !== key;
    prevKey.current = key;
    // 第八轮二 today#14（U8-3，x12）：WebKit 上连点一下要一百多毫秒，0.15 秒常在两下之间就发出去了；放宽到 0.3 秒（缓存里有的首帧照样先显示）
    const t = switched ? setTimeout(go, 300) : (go(), undefined);
    return () => {
      live = false;
      if (t) clearTimeout(t);
    };
  }, [key, tries, where]); // eslint-disable-line react-hooks/exhaustive-deps
  // 翻日仍合并网络请求，但已预取的日期首帧就能用，避免空白 150ms。
  const waiting = key !== null && state.key !== key;
  const preview = waiting ? hit : null;
  return { data: key === null ? null : preview ?? state.data, error: state.key === key ? state.error : null, loading: waiting && preview == null, dataKey: preview != null ? key : state.dk, retry: () => setTries((n) => n + 1) };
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
export function useOften(date: string, ids: EventId[], n = 8) {
  const [jia] = useJia();
  const today = ymd(new Date());
  const items: OftenItem[] = ids.flatMap((e) => {
    const a = pickDefaults(e, jia, today);
    return e === 'jiaqu' && !a.couple ? [] : [{ e, couple: a.couple, zhu: a.zhu }];
  });
  const key = items.length ? `often:${date}:${n}:${JSON.stringify(items)}` : null;
  const r = useRemote<OftenAnswer>(key, () => fetchOften(date, n, items), () => peekPublicOften(date, n, items));
  const ok = r.dataKey === key && r.data?.days[0]?.date === date ? r.data : null;
  const cached = useMemo(() => r.loading ? peekOften(date, items) : null, [key, r.loading]);
  const tierOn = (id: EventId, k = 0) => {
    const i = items.findIndex((x) => x.e === id);
    return i < 0 ? undefined : ok ? ok.days[k]?.tiers[i] : k === 0 ? cached?.[i] : undefined;
  };
  // fix15 T6：取不到（断网又没存过）时页面说一句「连上网后显示」
  return { ok, tierOn, loading: r.loading, failed: !!key && !ok && (!!r.error || r.dataKey === key), retry: r.retry };
}
/** 理发、洗澡、看病、考试（plain.ts smallSay 的四件）：「日常照常」那几句按这四件的等级说，和常看的同一份。 */
const SMALL_IDS: EventId[] = ['titou', 'muyu', 'qiuyi', 'kaoshi'];
/** 总评、忌栏按等级说的几件（小事＋大事，plain.ts smallSay、bigSay）：宜栏以外也一起按我家取等级（第七轮 x10：总评和常看同一个结论）。 */
export const TIER_LABELS = [...SMALL_IDS, ...BIG_IDS].map((id) => EVENT_LIST.find((e) => e.id === id)!.label);
/**
 * 宜栏里能在选日子查的事，这一天按这件事合看的等级（第六轮 D-0023 第 19 点）；今日页与选日子详情页的撕页用同一份（第二次回归新发现 6），
 * 总评举例、「日常照常」、宜栏旁的等级、「按我家另算」里的「也合适」都从这里取。skip：选日子页上正在看的那件事（等级以页面上那件事为准）。
 */
export function useYiTier(date: string | null, onPick: (e: EventId, date: string) => void, skip?: EventId | 'all') {
  const leaf = useLeaf(date).data;
  // 第七轮 J9：宜栏每一项都取（原来只取前 12 项，后面的收蜂割蜜、建牛栏按通用等级算，免费、会员总评举的宜事不一样）
  const yiIds = date && leaf?.date === date ? yiOrder(leaf.yi).map((l) => EVENT_LIST.find((e) => e.label === l)?.id).filter((x): x is EventId => !!x) : [];
  const o = useOften(date ?? '', date && leaf?.date === date ? [...new Set([...yiIds, ...SMALL_IDS, ...BIG_IDS])] : [], 1);
  const at = (label: string, sk?: EventId | 'all') => {
    const id = EVENT_LIST.find((e) => e.label === label)?.id;
    const t = id && id !== sk && o.tierOn(id);
    // none：这件事的时段里没有能用的时辰（交节当天，第七轮 J3），总评不说「照常」
    return id && t && date ? { tier: t.tier, go: () => onPick(id, date), ...(t.none ? { none: true as const } : {}) } : undefined;
  };
  const f = (label: string) => at(label, skip);
  // fix15 T9（k18）：等级取到了（或取不到、断网）才算好；慢网时今日总评先不按通用等级说
  // fix16 B1-22：all＝不跳过这页的事，「不论办什么事」那一句按它说（和今日页同一份，不随这页选的事、为谁办变）
  return Object.assign(f, { matched: !!o.ok, failed: o.failed, retry: o.retry, ready: !!o.ok || o.failed || !(date && leaf?.date === date), all: (label: string) => at(label) });
}

// 极小屏日签的跳转保留当前日期和 URL，也把读屏与键盘焦点移到正文。
function jumpToLeaf(target?: Element | null) {
  if (!(target instanceof HTMLElement)) return;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
}

export const WEEK = '日一二三四五六';
export const weekday = (date: string) => new Date(`${date}T12:00:00`).getDay();
export const eventLabel = (id: EventId | 'all') => showLabel(EVENT_LIST.find((e) => e.id === id)?.label ?? '');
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
const jieDay = (t: string) => {
  const m = /^北京时间 ?(\d+):(\d{2}) ?交(\S+?)：交节以后才按节气算(\S+?)，交节以前的时辰仍属(\S+)$/.exec(t);
  // fix15 T7（k18）：抬头已写新月的月柱（辛丑月），只说「白天仍按十一月」读着像整天按上月；先说宜忌按哪个月，再说交节前的时辰
  return m && Number(m[1]) >= 17 ? `北京时间 ${m[1]}:${m[2]} 交${m[3]}：这天的宜忌按${m[3]}以后（${jianYue(m[4])}）看；${m[1]}:${m[2]} 以前的时辰仍按上个月（${jianYue(m[5])}）算，不推荐` : t; // 第九轮 D3：节气月写「小寒以后（丑月）」
};
/** 丧葬（选日子详情不放「不论办什么事：吉利的一天……」那一行，第六轮 F-55）。 */
const ZANG_LEAF = new Set<EventId | 'all'>(['anzang', 'pochou', 'gaizang', 'saomu', 'chuling', 'chengfu', 'shoumu', 'rulian', 'chubin', 'shigu', 'libei', 'anling', 'shengji', 'hulingcuo', 'rulingcuo', 'fuzang']);
export const FIXED_DAY = new Set<EventId | 'all'>(['kaoshi', 'qiuyi', 'qiyue', 'chuxing']);
/** 日子定死的事（签约、出行、考试）凶日那半句（第七轮 J2：不说「日子定了就照常去」）。 */
/** 出行页顶第一句（D-0024 第 11 点：出行多半能改期，先说挑日子）。 */
export const CHUXING_LEAD = '能改期的挑个好日子；日子定了的，挑个好时辰。';
export const FIXED_BAD = '；日子已定改不了的，挑个好时辰';
// 第六轮回归 C-11：看病不说「挑个好时辰」（D-0023 第 24 点：看病听医院安排，不必择时）
// 第七轮 J2：凶、大凶日不说「日子定了就照常去」（D-0023 第 13 点：正冲古书说最要避开），说「日子已定改不了的」再挑时辰
const tierSay = (t: string, ev?: EventId | 'all') => (ev && FIXED_DAY.has(ev) ? VERDICT[t]?.replace('，另挑日子', ev === 'qiuyi' ? '，看病听医院安排，急病照常去' : FIXED_BAD) : VERDICT[t]) ?? '';
/** 回归 A-33：这件事的时段里没有能用的时辰的「平」，不说「可考虑」。 */
export const verdictOf = (j: Pick<AlmanacJudgedData, 'level' | 'zonghe'> & { cautions?: string[] }, ev?: EventId | 'all') =>
  tierOf(j) === '平' && (noHourDay({ cautions: j.cautions ?? [] }) || !!j.zonghe?.why?.some((w) => w.startsWith('这件事的时段里没有能用的时辰'))) ? '但这件事的时段里没有能用的时辰，要白天办的另挑一天' : tierOf(j) === '平' && j.zonghe && !j.zonghe.no.length ? '可考虑，有些小不利'
    // 第七轮 J2（x16 B4）：日子定死的事凶日又没有能用的时辰，不叫人「挑个好时辰」
    : ev && ev !== 'qiuyi' && FIXED_DAY.has(ev) && /凶/.test(tierOf(j)) && noHourDay({ cautions: j.cautions ?? [] }) ? `${VERDICT[tierOf(j)].replace('，另挑日子', '')}；时段里也没有能用的时辰，能改就改一天` : tierSay(tierOf(j), ev);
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
  if (jd || !f || !['saomu', 'jisi', 'qifu'].includes(event)) return '';
  const day = /初一$/.test(f.lunarLabel) ? '农历初一' : /十五$/.test(f.lunarLabel) ? '农历十五' : '';
  if (event === 'qifu') return day;
  return ['清明', '冬至'].includes(f.jieqi) ? f.jieqi : f.lunarLabel === '七月十五' ? '中元' : f.lunarLabel === '十月初一' ? '寒衣节' : f.festival === '除夕' ? '除夕' : day;
}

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
const loadSearch = () => import('../domain/eventSearch');

/** marked：多选时已选上的几件（今日「常看 → 编辑」），标成选中、读屏报「已选」。 */
export function EventPicker({ value, onPick, lead, radio, locked, search, marked, collapsed }: { collapsed?: boolean; value: EventId | 'all' | null; onPick: (id: EventId) => void; lead?: ReactNode; radio?: boolean; locked?: boolean; search?: boolean; marked?: EventId[] }) {
  const isOn = (id: EventId) => id === value || !!marked?.includes(id);
  const initial = value && value !== 'all' ? Math.max(0, EVENT_GROUPS.findIndex((g) => g.ids.includes(value))) : 0;
  const [group, setGroup] = useState(initial);
  // 复审 g1-43：手机上「常用」一组 12 颗排四行，把月历挤到第二屏——先露 6 颗，后面一颗「更多」展开（选中的在后面就全露）
  const [allOn, setAllOn] = useState(false);
  const [q, setQ] = useState('');
  const searchBox = useRef<HTMLInputElement>(null);
  const labelOf = (id: EventId) => showLabel(EVENT_LIST.find((e) => e.id === id)!.label);
  const [dictionary, setDictionary] = useState<Awaited<ReturnType<typeof loadSearch>>>();
  const [failed, setFailed] = useState(false);
  const searching = !collapsed && !!search && !!q.trim();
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
  }, [searching, dictionary]);
  // 收起时保留搜索词和当前分组，不创建隐藏的按钮，也不把迟到的加载状态读给用户。
  if (collapsed) return null;
  const found = searching && dictionary ? dictionary.searchEvents(q) : null;
  return (
    <>
      {search && (
        <p className="alm-search">
          <input ref={searchBox} type="search" value={q} onFocus={() => { if (!dictionary && navigator.onLine) void loadSearch().catch(() => {}); }} onChange={(e) => setQ(e.target.value)} placeholder="如领证、提车" aria-label="搜一件事（可以用现在的说法）" />
          {q && <button type="button" className="dj-inline" onClick={() => { setQ(''); searchBox.current?.focus(); }}>清空</button>}
        </p>
      )}
      {searching && !dictionary && failed && <p className="alm-why-note" role="alert">搜索暂时不可用，联网后会自动重试。也可以直接从下面的分组选择。</p>}
      {searching && !dictionary && !failed ? <p className="alm-why-note" role="status">正在查找事项…</p> : found ? (
        <div className="alm-found" role={radio ? 'radiogroup' : undefined} aria-label={`搜「${q.trim()}」找到的事`}>
          {/* fix16 E-02、E-03k：下面另列的链接也算进去；给了相近几件的不说「没有找到」 */}
          <p className="sr" role="status">{tidy(!found.hits.length ? (found.link ? `没有对上的事，另有「${found.link.label}」` : '没有找到') : `${found.none ? `有 ${found.hits.length} 件相近的` : `找到 ${found.hits.length} 件`}${found.link ? `，另有「${found.link.label}」` : ''}`)}</p>
          {/* 没找到时先说一句，下面再给字面最接近的几件（第四轮 Q-14） */}
          {found.none && <p className="alm-why-note">{found.none} <button type="button" className="dj-inline" onClick={() => {
            setQ('');
            requestAnimationFrame(() => searchBox.current?.closest('.alm-search')?.parentElement?.querySelector<HTMLButtonElement>('.alm-groups button[aria-pressed=true]')?.focus());
          }}>查看全部事项</button></p>}
          {found.link && <p className="alm-why-note"><a href={found.link.href}>{found.link.label}<span className="go" aria-hidden="true"> ›</span></a></p>}
          <p className="alm-hit">
            {found.hits.map((h) => (
              <button key={h.id} type="button" role={radio ? 'radio' : undefined} aria-checked={radio ? h.id === value : undefined} aria-pressed={marked ? isOn(h.id) : undefined} className={`${isOn(h.id) ? 'on' : ''} ${locked ? 'is-locked' : ''}`} onClick={() => { onPick(h.id); setQ(''); setGroup(Math.max(0, EVENT_GROUPS.findIndex((g) => g.ids.includes(h.id)))); }}>
                {h.label}
              </button>
            ))}
          </p>
          {[...new Set(found.hits.map((h) => h.note).filter(Boolean))].map((n) => <p key={n} className="alm-why-note">{tidy(n?.split(/(「[^「」]{1,7}」)/g).map((part, i) => i % 2 ? <span key={i} className="alm-nw">{part}</span> : part))}</p>)}
        </div>
      ) : (
      <>
      <div className="alm-groups" aria-label="事项分组">
        {EVENT_GROUPS.map((g, i) => (
          <button key={g.label} type="button" aria-pressed={i === group} onClick={() => setGroup(i)}>
            {g.label}
          </button>
        ))}
      </div>
      <div className="alm-events" role={radio ? 'radiogroup' : undefined} aria-label={`要办的事：${EVENT_GROUPS[group].label}`}>
        {lead}
        {((ids) => (PHONE_W && group === 0 && !allOn && ids.length > 7 && !ids.slice(6).some(isOn) ? ids.slice(0, 6) : ids))(EVENT_GROUPS[group].ids).map((id) => (
          <button key={id} type="button" title={EVENT_PLAIN[id]} role={radio ? 'radio' : undefined} aria-checked={radio ? id === value : undefined} aria-pressed={marked ? isOn(id) : undefined} className={`${isOn(id) ? 'on' : ''} ${locked ? 'is-locked' : ''}`} onClick={() => onPick(id)}>
            {labelOf(id)}
          </button>
        ))}
        {PHONE_W && group === 0 && !allOn && EVENT_GROUPS[0].ids.length > 7 && !EVENT_GROUPS[0].ids.slice(6).some(isOn) && <button type="button" className="alm-events-more" onClick={() => setAllOn(true)}>更多 {EVENT_GROUPS[0].ids.length - 6} 件</button>}
      </div>
      </>
      )}
      {value && value !== 'all' && <p className="alm-event-plain">{tidy([<b>{tidy(labelOf(value))}</b>, "：", EVENT_PLAIN[value]])}</p>}
    </>
  );
}

/** 宜或忌一栏：先列前 8 项，其余点「展开」再看（一天常有二三十项，全列太乱）。用列表，读屏能听出几项（第三轮 L-10）。 */
const YIJI_FIRST = 8;
/** note：列表前的一句（忌栏里的神煞名「月破（破日）」「诸事不宜」不是一件事，放这里说，第四轮 H-25）。 */
/** allBad：诸事不宜、月忌、杨公忌的日子，忌栏不先摊开（第五轮 H-06）：只有几项的写明「书上另单列」，多的全收起。mark：宜里按你家不太合适的几项，就地标出（H-21）。 */
/** tip：某一项后面跟的一句提醒（第五轮 B-12：家有孕妇，这个月胎神在床时「安床」后提醒）。 */
/** markWord：标出来的那几项写「对谁不太合适」（第六轮 B-17：人的事说人、房子的事说房子）；标的项多（4 项以上）时不逐项标红，栏下合成一句（markAll）。 */
/** tagWhy：宜栏旁的等级和上面这件事的结论按的人不同时说一句（fix16 D-20：满月酒按宝宝、宴客开席按大人）。 */
// 这句不能从「勿」和「延误」之间断开，避免扫读时看反。
function keepCareReminder(text: string) {
  // 第八轮 U2（k13、k18、k19、k23、z6）：「真有病」一起不拆，「真」不挂在上一行行尾
  const reminder = text.includes('真有病照常看医生') ? '真有病照常看医生' : '有病照常看医生';
  const at = text.indexOf(reminder);
  if (at < 0) return tidy(text);
  return tidy([text.slice(0, at), <span className="alm-nw">{reminder}</span>, text.slice(at + reminder.length)]);
}

/** 宜忌两栏没列的事这天各是什么等级（2026-12-16 创始人「没动的都必须处理好」）：宜栏只列吉、忌栏只列大凶和两部以上书说忌的，其余一并交代，每件事都有着落。 */
const MARK_GLOSS: Record<string, string> = { 月忌: '每月初五、十四、廿三，老说法大事不宜', 杨公忌: '一年十三天，老说法大事不宜', 月破: '和这个月相冲的日子' };
const REST_ORDER = ['上吉', '次吉', '平', '凶', '大凶'];
const LABEL_TO_ID = new Map(EVENT_LIST.map((e) => [e.label, e.id]));
/** kid：家里有孩子（第八轮 D9 z7：宝宝的事按孩子生日算，常看「满月 次吉」，这里按通用是「平」，同页两个等级）：宝宝的事不在这里列，另说一句。 */
function RestTiers({ date, tiers, skip, kid }: { date: string; tiers?: Partial<Record<EventId, string>>; skip: string[]; kid?: boolean }) {
  // 折叠时只需件数，展开后才创建百余个链接。原生 details 仍负责键盘和读屏交互。
  const [opened, setOpened] = useState(false);
  if (!tiers) return null;
  const rest = EVENT_LIST.filter((e) => tiers[e.id] && shownItem(e.label) && !skip.includes(e.label) && !(kid && KID_LABELS.has(e.label)));
  if (!rest.length) return null;
  // 2026-12-17：诸事不宜那天全是「凶」，上面已说过，不再列一百多件
  if (new Set(rest.map((e) => tiers[e.id])).size === 1 && /凶/.test(tiers[rest[0].id] ?? '')) return null;
  const m = date.slice(0, 7);
  return (
    <details className="leaf-foot-more leaf-rest" onToggle={e => setOpened(e.currentTarget.open)}>
      <summary><span>{tidy(["其余 ", rest.length, '\u00a0', "件事，这天怎么样"])}</span></summary>
      {opened && <dl>
        {REST_ORDER.map((t) => [t, yiOrder(rest.filter((e) => tiers[e.id] === t).map((e) => e.label))] as const).filter(([, xs]) => xs.length).map(([t, xs]) => (
          <div key={t} data-level={t}>
            <dt>{t}<small>{tidy([xs.length, '\u00a0', "件"])}</small></dt>
            <dd>{(() => { const one = (x: string, i: number) => <Fragment key={x}><a href={`#/pick?e=${LABEL_TO_ID.get(x)}&m=${m}&d=${date}`}>{showLabel(x)}</a>{i < xs.length - 1 ? '、' : ''}</Fragment>; const k = xs.length > 1 ? xs.length - 2 : xs.length - 1; return [...xs.slice(0, k).map((x, i) => <span key={x} className="alm-nw">{one(x, i)}</span>), <span key="end" className="alm-nw">{xs.slice(k).map((x, j) => one(x, k + j))}</span>]; })() /* 最后两项连着，末行不只剩「买猪」 */}</dd>
          </div>
        ))}
      </dl>}
      {kid && <p className="leaf-xiang">{tidy('满月酒、百日宴这些宝宝的事，按宝宝的生日另算，去「选日子」看那件事。')}</p>}
    </details>
  );
}

/** lead：列表前一句（第八轮 D7：诸事不宜的日子宜栏列的是照常的几件）。 */
function YiJi({ kind, items, none, allBad, mark, markWord, markAll, tip, lead }: { kind: 'yi' | 'ji'; items: string[]; none: string; allBad?: boolean; mark?: string[]; markWord?: (x: string) => string; markAll?: (xs: string[]) => string; tip?: (x: string) => string; lead?: string }) {
  const [all, setAll] = useState(false);
  const first = allBad && items.length > 3 ? 0 : YIJI_FIRST;
  const fold = items.length > first + 1; // 只多一项时直接列出，不为一项设「展开」
  const shown = all || !fold ? items : items.slice(0, first);
  const word = kind === 'yi' ? '宜' : '忌';
  const marked = items.filter((x) => mark?.includes(x));
  const many = marked.length >= 4 && !!markAll;
  return (
    <div className={kind === 'yi' ? 'is-yi' : 'is-ji'}>
      {/* 第五轮 H-08：没有宜事时不再另写「宜：」，大字「宜」读屏念一次 */}
      <i aria-hidden={items.length > 0 || undefined}>{word}</i>
      <div>
        {/* 第六轮 H-08：说清单列的是忌 */}
        {allBad && items.length > 0 && items.length <= 3 && <p className="leaf-ji-lead">{tidy("书上另外点名忌：")}</p>}
        {lead && items.length > 0 && <p className="leaf-ji-lead">{tidy(lead)}</p>}
        {/* 老黄历、通胜的叫法小字跟在后面（第四轮 H-14） */}
        {items.length ? (
          shown.length > 0 && <ul aria-label={`${word}（${items.length} 项）`}>{shown.map((x, i) => {
            const prayer = x === '祈福还愿';
            // 第八轮 D8（x1、x3；F22 按 B）：宜栏里喜事、丧事不挨着——丧事排在后面，前面先标一个「丧事」
            const sangHead = kind === 'yi' && isSang(x) && i > 0 && !isSang(shown[i - 1]);
            return (
              <Fragment key={x}>
              {sangHead && <li className="leaf-yi-grp" aria-hidden="true">{tidy('丧事：')}</li>}
              <li>
                {showLabel(x)}
                {!prayer && OLD_NAME[x] && <small>{/* fix16 F-13：只在「、」后折行，不拆成「移／徙」，括号不单独落行 */}{tidy(OLD_NAME[x].split('、').map((w, i, a) => <span key={w} className="alm-nw">{i ? '' : '（'}{w}{i < a.length - 1 ? '、' : '）'}</span>))}</small>}
                {/* fix16 F-06：标签、等级之间给读屏和复制加停顿，不连成「安门对我们家不太合适按这件事合看」 */}{!many && mark?.includes(x) && <><span className="sr">：</span><em className="leaf-yi-mark">{markWord?.(x)}</em></>}
                {/* 别名（求医疗病）紧跟事项名，提醒放在后面，不夹在中间 */}{kind === 'ji' && x === '求医就诊' && <small className="leaf-yi-tip">有病照常看医生</small>}
                {tip?.(x) && <small className="leaf-yi-tip">{tidy(tip(x))}</small>}
              </li>
              </Fragment>
            );
          })}</ul>
        ) : (
          // 不再写「宜：诸事平平」（第四轮 H-01、L-31：像宜一件叫「诸事平平」的事）
          none && <p className="none">{tidy(none)}</p>
        )}
        {many && <p className="leaf-ji-note">{tidy(markAll!(marked))}</p>}
        {fold && (
          <button type="button" className="leaf-more" onClick={(e) => { const box = e.currentTarget.parentElement; setAll(!all); if (all) requestAnimationFrame(() => backIntoView(box)); }} aria-expanded={all}>
            {/* fix16 F-19：「展开全部」「33 项」都不拆开（数字和「项」之间用不断行空格），只在两段之间折行 */}{all ? '收起' : <><span className="alm-nw">{first === 0 ? '看书上列的' : '展开全部'}</span> {items.length}{'\u00a0'}项</>}
          </button>
        )}
      </div>
    </div>
  );
}

/** 西方节日（D-0022 第 36 点，H-22）：只标名。 */
const WEST: Record<string, string> = { '02-14': '情人节', '12-25': '圣诞节' };
const animalOf = (gz: string) => '鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(gz[1])];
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

/** 已并入别的事、选事里不单列的四件（教牛等）不在宜忌里列，件数和开通卡、官网写的件数（PICK_COUNT）对得上（第四轮 A-20）。 */
const HIDDEN_LABELS = new Set(EVENT_LIST.filter((e) => HIDDEN_EVENTS.includes(e.id)).map((e) => e.label));
const shownItem = (x: string) => !HIDDEN_LABELS.has(x);

/** 撕页：大日子、农历干支、宜忌、冲煞。数据从服务器取（免费）。 */
/** zhu：按哪一处房子调宜忌（选日子选了店铺等，AI 用户 n2、n5、u5）；不传用「我家」的家；null 不按家调（婚嫁看新人）。 */
/** owners：降等原因里「谁」的称呼（选日子为孩子办时按孩子），不传按「我家」。 */
/** after：总评下面再放一行（今日页放「好时辰」，第四轮 H-04：首屏就看到几点好）。free：确定是免费版（不是还在查会员）。 */
/** freeTier：免费版预告里已给出的这一天等级（第五轮 A-02）。only：只提醒冲到这几位（为谁办选了某个人时，第五轮 F-46）；foldYiji：通用宜忌折起来（丧葬，第五轮 F-94）。 */
/** brief：今日页（冲不冲家里人放到总评下面，第五轮 H-04）；hol：公众假期一句，放在日子上面（H-31）；onJia：没填「我家」时点「填生日」（H-14）。 */
/** taishen：今日页勾了「家有孕妇」时首屏一句胎神（第六轮 H-28）；yiTier：今日宜栏里能在选日子查的事，这天按这件事合看的等级（第六轮 D-0023 第 19 点）。 */
/** jiaWord：按谁看（选日子传；安葬只填过世的人时是「过世的人」，第二次回归 F-54）。 */
const PHONE_W = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 680px)').matches;
export function AlmanacLeaf({ needCouple, date, eventLookup, judged, event = 'all', chongEv, member = false, free = false, freeTier, freeWg, zhu: zhuIn, brief, placeName, owners, after, only, foldYiji, hol, onJia, taishen, yiTier, jiaWord, leads = [] }: { needCouple?: boolean; eventLookup?: 'pending' | (() => void); chongEv?: EventId; leads?: string[]; jiaWord?: string; date: string; judged?: AlmanacJudgedData | null; event?: EventId | 'all'; member?: boolean; free?: boolean; freeTier?: string; freeWg?: string[]; zhu?: Zhu | null; brief?: boolean; placeName?: string; owners?: Record<string, string>; after?: ReactNode; only?: string[]; foldYiji?: boolean; hol?: string; onJia?: () => void; taishen?: string; yiTier?: ((label: string) => { tier: string; go: () => void; none?: true } | undefined) & { ready?: boolean; all?: (label: string) => { tier: string; none?: true } | undefined } }) {
  const { data: raw, error, retry } = useLeaf(date);
  const netShow = useNetOnce(error, 3);
  const [gzWhy, setGzWhy] = useState(false); // 干支、黄道、建日是什么（2026-12-16 小白通读）
  const [jia] = useJia();
  // 慢网时不把前一天的内容当这一天显示（AI 用户 u5）
  // 第九轮回归（k21-B1、z10-B2）：家里到这天还没有孩子，宜栏、总评不列宝宝的事（分享同一份，TodayView leafFor）
  const f = raw?.date === date ? (event === 'all' && noBabyYet(jia, date) ? { ...raw, yi: raw.yi.filter((x) => !KID_LABELS.has(x)) } : raw) : null;
  // 会员填了「我家」资料：宜忌按事主生年与住宅坐山重算（1.15.0，D-0011 Y9）；取到之前先显示通用宜忌。
  const zhu = member ? (zhuIn === undefined ? zhuFor(jia) : zhuIn ?? undefined) : undefined;
  const zk = zhu ? `leafz:${date}:${zhuKey(zhu)}` : null;
  const z = useRemote<AlmanacLeafData>(zk, () => fetchLeafZhu(date, zhu!));
  const mine = z.dataKey === zk && z.data?.date === date ? z.data : null;
  const [y, m, d] = date.split('-').map(Number);
  // 字体到达前也给右边的星期和干支留出固定起点。字距同 almanac.css 的 .leaf-day。
  const dayWidth = String(d).split('').reduce((w, digit) => w + dateWidths[Number(digit)] - 0.02, 0);
  const wd = weekday(date);
  const loading = !f && !error;
  // 交节、中气当天（撕页有节气名）才要算时刻
  const jiaojieOf = useJiaojie((!!f?.jieqi || overseas()) && !peekTerms(date));
  const day = date === nowClock().day ? '今天' : '这天';
  // 忌栏里不是「事」的神煞名（月破、杨公忌日、诸事不宜……）另说一句（第四轮 H-25）
  // 第六轮 O-01：「明日立春」这类日期级的说法按北京日期，海外写明
  const jiMarks = f ? f.ji.filter((x) => !LEAF_EVENT.has(x)).map((x) => (overseas() ? x.replace('（明日', date === ymd(new Date()) ? '（北京时间明天' : '（北京时间次日') : x)) : [];
  // 第五轮 H-16：冬至、清明等节令当天诸事不宜，做冬、拜祖先照节俗办
  const jieling = f && (['冬至', '清明'].includes(f.jieqi) ? f.jieqi : ['除夕', '中元'].includes(f.festival) ? f.festival : '');
  // 第六轮 H-03、A-06：书上这天另把理发、求医、考试这类小事也逐项列为忌的（如 12/13 月忌列 101 项），不再一口说「日常小事照常」
  // 第六轮回归 A-03：有逐事等级（leaf.tiers）时按等级说哪件照常、哪件不宜（月忌日洗浴等按卷十已不算忌），书上列不列只作没有等级时的退路
  const smallJi = f && !f.tiers ? ['理发剃头', '洗头沐浴', '求医就诊', '应试赴考'].filter((x) => f.ji.includes(x)) : [];
  // 第二次回归新发现 3、5、6：总评举例、「日常照常」、忌栏小事那半句，和宜栏旁的等级、常看的等级同一份（按选日子默认按的人合看，useYiTier）；取到之前用通用的
  const tiers0 = f && yiTier ? { ...f.tiers, ...Object.fromEntries([...f.yi, ...TIER_LABELS].flatMap((l) => { const id = EVENT_LIST.find((e) => e.label === l)?.id; const t = yiTier(l)?.tier; return id && t ? [[id, t]] : []; })) } : f?.tiers;
  // 选日子页正在看的那件事，按页面上这件事的结论（不按通用等级说「宜安床」，上面又说安床凶）
  const jtNow = event === 'all' ? null : judged?.date === date ? levelText(judged) : free && freeTier ? freeTier : null;
  const tiers = jtNow && event !== 'all' ? { ...tiers0, [event]: jtNow } : tiers0;
  // 第七轮 J9：按选日子这件事合看（按我家）是上吉、次吉的，「按我家另算」不再说它不太合适，总评也不因此不举它（免费、会员同一句）
  const fineYi = (x: string) => /吉/.test(yiTier?.(x)?.tier ?? '');
  // 2026-12-16 创始人：宜栏只列合看上吉、次吉的（总评、分享同一份 goodYi；填了我家按我家）；拿掉的在「按你家另算」那一行或宜忌下面交代
  // 第八轮 D7（z8）：诸事不宜的日子总评说「不过签约这天还能办」的，宜栏也列出签约
  const yiList = f ? [...goodYi(f.yi, tiers), ...(f.ji.includes('诸事不宜') || laoJi(f.ji) ? bigOkLabels(tiers).filter((l) => !f.yi.includes(l)) : [])] : [];
  const yiDropped = f ? f.yi.filter((x) => !yiList.includes(x)) : [];
  // 第七轮 J3：理发、洗澡、看病、考试这天时段里没有能用时辰的（交节当天，常看的同一份），总评、宜栏空那句、忌栏都不说「照常」
  const jdNow = judged?.date === date ? judged : null;
  const night = SMALL_IDS.filter((id) => (id === event ? !!jdNow && noHourDay(jdNow) : !!yiTier?.(EVENT_LIST.find((e) => e.id === id)!.label)?.none));
  // 第二次回归新发现 7：只逢「诸事不宜」时说「这天诸事不宜：」，不说「这天逢诸事不宜」
  const gl = (m: string) => { const b = m.replace(/日$/, ''); const g = MARK_GLOSS[b] ?? GLOSS[b]; return g && !/（/.test(m) ? `${m}（${g}）` : m; };
  // 第九轮 D3（ios17-3）：月忌、杨公忌只管大事，不再接「，诸事不宜」（和总评「大事逢月忌别办；理发照常」一致）
  const jiHeadGloss = jiMarks.every((x) => x === '诸事不宜') ? `${day}诸事不宜` : `${day}逢${jiMarks.filter((x) => x !== '诸事不宜').map(gl).join('、')}${jiMarks.includes('诸事不宜') && !(f && laoJi(f.ji)) ? '，诸事不宜' : ''}`;
  // 2026-12-17：宜忌说明原来几乎逐字重复总评（大事不宜、小事哪件照常、看医生）；改成只说这天逢的是什么，总评没说的才说
  const bigX = bigJiHead(tiers);
  const jiNote = jiMarks.length ? `${bigX.startsWith('老说法大事都不宜，不过') ? `${jiHeadGloss.replace(/，老说法大事不宜）/g, '）')}，${bigX}` : jiHeadGloss}${smallJi.length ? `；书上这天另把${smallJi.map(showLabel).join('、')}列为忌，仅供民俗参考${smallJi.includes('求医就诊') ? '。就医请按医生安排，不要因择日推迟' : ''}` : ''}${jieling && !festLead([f!.festival ?? '', f!.jieqi ?? ''], f!.ji) /* 总评第一句已说节俗的不再说 */ ? `；${jieling}${jieling === '冬至' ? '做冬、' : ''}拜祖先照节俗办，不用另挑日子` : ''}。` : '';
  // 诸事不宜、月忌、杨公忌的日子：忌栏不先摊开一长串（第五轮 H-06：月忌「展开全部 101 项」吓人；破日只列「祈福还愿」像只忌祈福）
  const allBad = !!f && (f.ji.includes('诸事不宜') || !!laoJi(f.ji));
  // 第五轮 H-15：祭祀、祈福在忌里时说一句日常上香照常
  // 第六轮 H-06、H-08：这一句不再放在「忌」字下面第一行（读着像忌上香），挪到宜忌下面单独一行小字，并说清书上忌的是专门择日祈福
  // 第八轮 D9（z12）：清明、冬至、除夕、中元忌栏的「祭祀拜神」，先说节令祭扫照常（和选日子扫墓页一致）
  const xiang = f && ['祭祀拜神', '祈福还愿'].some((x) => f.ji.includes(x)) ? `${jieling && f.ji.includes('祭祀拜神') ? `${jieling}${jieling === '清明' ? '扫墓祭祖' : '拜祖先'}照常。` : ''}日常上香、初一十五拜神照常，不用挑日子；书上忌的${f.ji.includes('祈福还愿') ? '「祈福还愿」指专门挑日子去许愿、还愿' : '「祭祀拜神」指专门挑日子办的大祭'}。` : '';
  // 第六轮 H-16：正月初三赤狗日，宜栏里的喜事旁点一句
  const chigou = f?.lunarLabel === '正月初三';
  // 冲到家里谁（第四轮 H-02）：会员按你家另算的那一行里点名；免费只说冲不冲（D-0021 第 24 点）。只在本机比生年，不发生日
  // 补做2（u5-B2）：签约、开业这类不用孩子出面的事，撕页、冲煞栏也不提孩子（同详情 famHit、分享 kidOff、日课单 famFor）
  const fam = (f ? chongFamily(jia, f.chongGanzhi, ymd(new Date()), f.ganzhi) : []).filter((h) => (!only || only.includes(h.name)) && !(BIZ_EV.has(event) && (jia.kids ?? []).some((k) => (k.name || '孩子') === h.name)));
  const hit = mine && !placeName ? fam : [];
  // 第八轮 D8（z10、z11；F22 按 C）：冲到主事的人（今日页按「以谁为主」）——会员、免费、分享同一个判断
  const meHit = fam.find((h) => !minorOf(jia, [h], leadOfJia(jia)).length)?.name;
  // 第六轮 F-67：好日子冲到不主事的家人，结论那一句就带上（只提醒，不改等级）
  const famOther = fam.filter((h) => h.name !== owners?.事主 && h.name !== '你' && !leads.includes(h.name));
  const freeFam = FOR_WHO.has(event) ? fam.filter((h) => !famOther.includes(h)) : fam;
  // fix15 T2：婚嫁、订婚看的是「我家」这一对时，冲新郎、新娘已算进上面的等级（不是不主事的家人），称呼写「新郎」「新娘」
  const leadOf = (n: string) => (leads[0] === n && leads[1] !== n ? '新郎' : leads[1] === n && leads[0] !== n ? '新娘' : leads.includes(n) ? '新人' : '');
  // 今日页把冲不冲放到总评下面（第五轮 H-04），下面按你家那一行不再重复点名（noChong）
  // 这件事这一天的等级：会员取逐日结论，免费取预告（只有等级，没有理由）
  const jd = judged && judged.date === date ? judged : null;
  const jt = event === 'all' ? null : jd ? levelText(jd) : free && freeTier ? freeTier : null;
  const awaitingEvent = event !== 'all' && !jt && eventLookup;
  const jGood = !!jt && ['上吉', '次吉', '平'].includes(jt);
  // 回归新发现 6：结论那句已点名冲谁（好日子、会员）的，下面不再说一遍
  const saidOther = jGood && member && !jielingOf(event, jd, f ?? undefined) && !FOR_WHO.has(event) ? famOther.map((h) => h.name) : [];
  // 会员没有「按你家另算」那一行时另提醒冲到谁（见下面 sideOn 那段）；这里先算好，冲煞一栏点到的同一个人写「见上」（fix16 D-22：安葬同一天冲你说四遍）
  const sideOn = member && !brief && (zhuIn === null || !zhu || !!placeName) && fam.length > 0;
  // 第六轮回归 A-16：丧事不是为主祭的人办的，冲到主祭的人只提醒，不说「为你办的事最多只算凶」
  // fix15 T12（k21）：安床、安灶以女主人为主（server/xiangzhu.ts NV_MING），「事主」那一格是另一位，冲到他只提醒
  const sideMain = event === 'anchuang' || event === 'anzao' ? owners?.女主人 : owners?.事主;
  const sideHost = sideOn && sideMain && !foldYiji ? fam.filter((h) => h.name === sideMain) : [];
  // fix15 T19（n1）：考试、理发这类只看去办的人，冲到家里别人只在冲煞一栏列
  // 第十轮回归 g6（D-22）：丧事没填过世的人时，「和主祭的人的配合」已说冲主祭的人，这里不再说一遍
  const jiDup = foldYiji && (jd?.zonghe?.xz?.notes ?? []).some((n) => n.includes('冲祭主本命')) ? owners?.事主 : undefined;
  // 第八轮 X5-2：这天冲主事的人，等级上是封顶（veto）、降一等（minor），还是只提醒
  const hostCap = [...(jd?.zonghe?.xz?.veto ?? [])].some((v) => /冲|天克地冲/.test(v)) ? 'veto' : [...(jd?.zonghe?.xz?.minor ?? [])].some((v) => /冲/.test(v)) ? 'minor' : jd ? 'note' : 'veto';
  const sideRest = sideOn && !FOR_WHO.has(event) ? fam.filter((h) => !sideHost.includes(h) && !saidOther.includes(h.name) && !leadOf(h.name) && h.name !== jiDup) : [];
  const fest = f ? festLead([f.festival, f.jieqi], f.ji) : '';
  // D-0022 第 26 点（B-30）：开业、签约冲到店铺的合伙人，只提醒，不改等级
  const partners = f && (event === 'kaiye' || (event === 'qiyue' && placeName)) ? chongPartners(jia, f.chongGanzhi, placeName, f.ganzhi) : []; // fix16 B1-08
  // 第六轮 B-17：按某一套另算不合适的宜事，看房子的事说那一处（「新房」），只看人的事说主事的人（「爸爸（属虎）」）
  const houseWho = placeName ? `「${placeName}」` : setWho(jia);
  // fix16 B1-23（k11）：理发这类「为谁办」选了另一位时，宜栏标的仍是按我家主事的人算的，写明是按我家（以谁为主）算，不让给小雨看却只说「对阿哲不太合适」
  const forOther = FOR_WHO.has(event) && !!owners?.事主 && !!zhu?.who?.[0] && owners.事主 !== zhu.who[0] && !jia.single;
  const person = zhu?.gz ? (forOther ? `${setWho(jia)}（以${zhu.who![0]}为主，属${animalOf(zhu.gz)}）` : `${zhu.who?.[0] ?? (jia.single ? '你' : '丈夫')}（属${animalOf(zhu.gz)}）`) : houseWho;
  // 第二次回归 rA 新 1：「按我家另算」是按这张撕页自己的 zhu 算的，原因里的称呼也按它取；原来借用选日子那件事的 owners（为谁办还没选时是空的），
  // 落到默认「事主＝丈夫」，以妻子为主时把冲妻子写成「丈夫的生肖（属鸡）」
  const mineOwners = xzOwners(zhu, jia.single);
  // fix16 A23（x8、x1、k11）：没填房子朝向（勾了不看房子）时，安门、修厨房这些也是按人的出生年算的，不说「对『我们家』（房子）不太合适」
  const houseItem = (x: string) => { const id = EVENT_LIST.find((e) => e.label === x)?.id; return !!id && needsHouse(id) && (!!zhu?.shan || !!placeName); };
  const markWord = (x: string) => `对${houseItem(x) ? houseWho : person}不太合适`;
  // 第六轮回归 H-32：原因（「古书说最要避开」）下面「按你家另算」一行已说，这里不再说一遍，也不再用「按 X 另算」开头（一页两遍）；
  // H-34：举例先挑常见的事；新发现 4：一个人时不分「对小周（属狗）」「对你」两种叫法
  const markAll = (xs: string[]) => {
    const one = jia.single && !placeName;
    const ppl = one ? xs : xs.filter((x) => !houseItem(x));
    const hs = one ? [] : xs.filter(houseItem);
    // 第二次回归 H-34：举例只举常见的，全站同一个规则（plain.ts exampleOf）
    const ex = (l: string[]) => { const e = exampleOf(l); return `${e.join('、')}${l.length > e.length ? `等 ${l.length} 项` : ''}`; };
    return `上面宜栏里，${[ppl.length && `${ex(ppl)}对${person}不太合适`, hs.length && `${ex(hs)}对${houseWho}不太合适`].filter(Boolean).join('；')}（为什么见下面）。`;
  };
  // 第六轮 B-20：按店铺、新房另算时，「房子坐的那一方」写成那一处（店铺写店门）
  const placeShop = !!placeName && !!jia.places?.some((p) => p.name === placeName && p.shop);
  const placeWord = (t: string) => (placeName ? t.replace(/房子坐的那一方（大门背后）/g, `「${placeName}」坐的那一方（${placeShop ? '店门' : '大门'}背后）`) : t);
  const jjLines = f ? (
    <>
      {jiaojieOf(date, true) && <p className="leaf-jj">{tidy(brief ? jjShort(jiaojieOf(date, true)).replace(/^(?=\d+:)/, overseas() && whereCn() ? '北京时间 ' : '') : jieDay(jiaojieOf(date, true)).replace(/([^。])$/, '$1。'))}</p>}{/* 走查 2026-12-20：交节一句补句号 */}
      {/* 第六轮 D-0023 第 2 点：交节在傍晚以后的，直说「白天仍按上个月」（jieDay；今日页首屏用 jjShort 写短）；O-01：海外当地今天已过了北京明天的交节时刻，写「当地今天几点已交节」（日子仍按北京日期） */}
      {localJie(date) && <p className="leaf-jj">{tidy(localJie(date))}</p>}
      {/* 第九轮 D4（k22-R5）：海外当地一早就交节的，白天的时辰都在交节后，和北京那边「白天没有能用的时辰」不同，说一句为什么 */}
      {((lj) => lj && Number(lj[1]) === m && Number(lj[2]) === d && Number(lj[3]) < 7 && !whereCn() ? <p className="leaf-jj">{tidy(`当地${lj[3]}点多就交了节，白天的时辰都在交节以后，照常能用（北京那边这天白天还在交节前）。`)}</p> : null)(/当地 ?(\d+)月(\d+)日 ?(\d+):/.exec(jiaojieOf(date, true) || ''))}
      {/* 1.30.0（D-0026 第 4 条）：日食、月食当天说一句（北京能不能看见；按办事地另判的在选日子详情） */}
      {/* 第二十轮 L6：看不见的日月食不说（不忌）；看得见的说清对办事的影响 */}
      {f.eclipse && !/看不见）$/.test(f.eclipse) && <p className="leaf-jj">{tidy(`${f.eclipse}：老通书说${/能看见）$/.test(f.eclipse) ? '能看见日月食的当天' : '当地能看见日月食的话，当天'}不宜办大事`)}。</p>}
      {/* D-0022 第 39 点（O-12）；第六轮 O-04：海外写明节日按北京日期，就是这一天，不用再换算 */}
      {(f.festival || f.jieqi) && !whereCn() && workOffset(date) !== 480 && <p className="leaf-jj">{tidy(["历书日期（北京）：", Number(date.slice(5, 7)), "月", Number(date.slice(8)), "日 · ", f.festival || f.jieqi, f.jieqi === '冬至' ? '，做冬按这一天' : '', "。干支和宜忌按历书日期，时辰按办事地钟点。"])}</p>}
    </>
  ) : null;
  return (
    <article className={`leaf ${loading ? 'is-loading' : ''}${!f ? ' is-empty' : ''}`} aria-busy={loading}>
      <div className="leaf-ring" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => <i key={i} />)}
      </div>
      <header className="leaf-top">
        <span>{y}年{m}月</span>
        <span>{f ? `${f.yearGanzhi}${f.yearAnimal}年` : ''}</span>
      </header>
      <div className="leaf-body">
        {/* 初一、十五也标出来（第四轮 H-17：初一上香拜神） */}
        {(() => {
          const lday = f && !f.festival && !f.jieqi ? ldayOf(date, f.lunarLabel) : '';
          // 公众假期放在日子上面（第五轮 H-31：原来在冲煞、彭祖之后，第一屏看不到）
          // D-0022 第 36 点（H-22）：情人节、圣诞节只标名，不说节俗、不进判定
          const name = [f?.festival || f?.jieqi || lday, WEST[date.slice(5)]].filter(Boolean).join('、');
          // 第六轮 H-01：今日页手机首屏紧，节日、节气写进星期那一行（leaf-week），不另占一行
          if (brief) return null;
          return <p className={`leaf-fest ${f?.festival || (!name && hol) ? '' : name ? 'is-jq' : 'is-blank'}`}>{tidy([name, hol && (name && hol.startsWith(name) ? hol.slice(name.length).replace(/^节/, '').replace(/^[，、 ·]+/, '') /* 第八轮 X8-3（k23）：「清明 · 节，放假」 */ : hol)].filter(Boolean).join('，'))}</p>;
        })()}
        <p key={date} style={{ '--day-width': dayWidth.toFixed(3) + 'em' } as CSSProperties} className={`leaf-day ${wd === 0 || wd === 6 ? 'is-weekend' : ''}`}>{tidy(d)}</p>
        {/* 第五轮 L-09：「农历十月三十」不拆成「三／十」 */}
        {/* 第六轮 H-01：今日页写短（周几，农历日子，节日），手机首屏少占一行 */}
        {brief && f && (
          <div className="leaf-jumps" role="group" aria-label="跳到日签内容">
            <button type="button" onClick={(e) => jumpToLeaf(e.currentTarget.closest('article')?.querySelector('.leaf-yiji'))}>宜忌</button>
            <button type="button" onClick={() => jumpToLeaf(document.getElementById('today-hours-h'))}>时辰</button>
          </div>
        )}
        <p className="leaf-week"><span className="alm-nw">周{WEEK[wd] /* 复审 g1-10：全站一律「周几」 */}</span>{f && <>{'，'}<span className="alm-nw">农历{f.lunarLabel}</span></>}{brief && f && (() => {
          const lday = !f.festival && !f.jieqi ? ldayOf(date, f.lunarLabel) : '';
          const name = [f.festival || f.jieqi || lday, WEST[date.slice(5)]].filter(Boolean).join('、');
          const t = [name, hol && (name && hol.startsWith(name) ? hol.slice(name.length).replace(/^节/, '').replace(/^[，、 ·]+/, '') : hol)].filter(Boolean).join('，');
          return t ? <>{'，' /* 走查 2026-12-20：不用「·」拼，改逗号；逗号随 tidy 跟着前一段 */}<b className="leaf-week-fest">{tidy(t)}</b></> : null;
        })()}</p>
        {f && (
          <>
            {/* 每个干支不拆行（第四轮 L-14：超大字号「丁巳日」拆成两行） */}
            <p className="leaf-gz">
              <span>{f.yearGanzhi}年</span>　<span>{f.monthGanzhi}月</span>　<span className="alm-nw"><b>{tidy([f.ganzhi, "日"])}</b>
              {/* 2026-12-16 小白通读：没用过黄历的人不认识干支、黄道、建日，点「?」就地说一句（首屏不多占一行）；第八轮 U2（n4、z5、z6）：「?」和日干支同一行 */}
              <button type="button" className="leaf-gz-q" aria-expanded={gzWhy} aria-label="干支、黄道、建日是什么意思" onClick={() => setGzWhy(!gzWhy)}>?</button></span>
            </p>
            {/* 第三次回归 U-1：今日页（brief）这几行交节说明挪到宜忌下面，首屏先露出宜第一行；其他页照旧 */}
            {!brief && jjLines}
            {/* 第五轮 H-37：立春到春节之间（或春节到立春之间）页头的年和民间说的不一样 */}
            {/* 第二次回归 U-1（2026-12-11）：今日页这句「立春到春节之间的年份」挪到宜忌下面，首屏四样先露出来 */}
            {!awaitingEvent && <p className="leaf-tags">
              {/* 第七轮 J4：标签和总评按同一份等级（填了我家按我家），宜栏按这件事合看都不吉的不挂「吉利」 */}
              {leafTags({ ...f, tiers }).map((t) => {
                // 事项判凶时只留黄道、建除的历法名称，避免在凶的结论前挂绿色「吉利」。
                if (jt && !jGood && t.good !== false) {
                  return <span key={t.text}>{t.good ? f.huangHei + '日' : t.text.split('：')[0]}</span>;
                }
                // 从某件事进来、这件事可以办：凶的标签注明不碍这件事（第四轮 A-03：上吉与「危日 · 凡事小心」同屏）
                // 2026-12-18：这件事正用这种日子的（筑墙用闭日），不说「不碍事」
                const fits = !!jd?.reasons.some((r) => r.startsWith(`${t.text.split('：')[0]}，`));
                // 《玉匣记》受封篇原文写明忌黑道，不能说「不碍事」
                const ok = jGood && !fits && !(event === 'shoufeng' && /^黑道日/.test(t.text)) && (t.good === false || /^黑道日/.test(t.text));
                // 第五轮 A-04：黑道日不再接两个括号，写成「黑道日，对××不碍事」
                // 第六轮 F-89：不再接一个括号，写成「危日 · 凡事小心，对室内装修不碍事」
                const text = ok && /^黑道日/.test(t.text) ? `${t.text.replace(/(：|，).*$/, '')}，对${eventLabel(event)}不碍事` : `${t.text}${ok ? `，对${eventLabel(event)}不碍事` : ''}`;
                return <span key={t.text} className={t.good === true ? 'is-yi' : t.good === false ? 'is-ji' : ''}>{text}</span>;
              })}
            </p>}
            {gzWhy && <p className="leaf-xiang leaf-gz-say" role="note">
              {tidy(`「${f.yearGanzhi}年 ${f.monthGanzhi}月 ${f.ganzhi}日」是老历法给年、月、日起的名字，叫干支，六十个一轮；年从立春起换，月从立春、惊蛰这类节气起换，不按农历初一。黄历的宜忌、冲煞都由它推出来，不认识也不影响看结论。${f.huangHei === '黄道' || f.huangHei === '黑道' ? '黄道日、黑道日：老说法里每天有一位神当值，吉神当值叫黄道日，凶神当值叫黑道日。' : ''}「${f.jianchu}日」：建、除、满、平等十二个字每天轮一个，后面写的是这个字的大意。`)}
              <button type="button" className="dj-inline" onClick={() => setGzWhy(false)}>收起</button>
            </p>}
            {(() => {
              if (awaitingEvent) {
                return awaitingEvent === 'pending' ? (
                  <p key="waiting" className="alm-state leaf-event-wait" role="status">{tidy(["正在查询", eventLabel(event), "的当日结果…"])}</p>
                ) : (
                  <p className="alm-state is-error" role="alert">暂时查不到{eventLabel(event)}的当日结果。下面仅列通用宜忌。<button type="button" onClick={awaitingEvent}>重试</button></p>
                );
              }
              // fix15 T9（k18）：填了「我家」的，按我家的结果（会员的另算、常看同一份等级）没到之前，不先摆通用的总评，几秒后再变
              if (brief && event === 'all' && zhuFor(jia) && ((zk && !mine && !z.error) || yiTier?.ready === false)) return <p className="leaf-sum is-mid">{tidy(isOffline() ? ['网络断了，连上网再按', setWho(jia), '排这一天。'] : ["正在按", setWho(jia), "排这一天…"]) /* 第九轮 D6（x2-B5） */}</p>;
              // fix16 B1-22：选了某件事时，「不论办什么事」那一句用今日页同一份等级（不拿这页按为谁办算的结论替换），同一天各页同一句
              const tg = jt && yiTier?.all ? { ...f.tiers, ...Object.fromEntries([...f.yi, ...TIER_LABELS].flatMap((l) => { const id = EVENT_LIST.find((e) => e.label === l)?.id; const t = yiTier.all!(l)?.tier; return id && t ? [[id, t]] : []; })) } : tiers;
              const ng = jt && yiTier?.all ? SMALL_IDS.filter((id) => !!yiTier.all!(EVENT_LIST.find((e) => e.id === id)!.label)?.none) : night;
              const s0 = leafSummary(f.huangHei, f.yi, f.ji, day, tg, [...(mine ? mineLess(f, mine, jia, !!(f.festival || festLead([f.festival, f.jieqi], [])), jt && yiTier?.all ? (x) => /吉/.test(yiTier.all!(x)?.tier ?? '') : fineYi) : []), ...(chigou ? f.yi.filter((x) => XI_SHI.has(x)) : []) /* 第八轮二 share#5：赤狗日总评不举喜事 */], { night: ng, smallWhy: f.smallWhy /* 第八轮三 today#6 */, jieTail: ng.length && f.jieqi ? jieDayTail(jiaojieOf(date), date) : '', okTail: f.jieqi && overseas() && !chosenZone() && /^当地/.test(jiaojieOf(date)) ? '（按当地钟点，交节以后的时辰能用）' /* 第九轮回归 k22-R5：北京同一天是「白天没有能用的时辰」，说为什么照常 */ : '', me: meHit /* 第九轮 D8（F22 C）：选日子「不论办什么事」那一句和今日页总评同一句（冲到主事的人那天都先说冲他） */, own: zhuFor(jia) ? smallOwn(f.tiers, tg, jia.single ? jiaNames(jia)[0] : leadOfJia(jia) ?? jiaNames(jia)[0] /* 第九轮 D2：多人点名以谁为主的那一位，不说「家里人」 */) : undefined /* 第八轮二 today#6（x2 阿凯）：按我家才不宜的小事说是按谁的出生年 */ });
              // 回归 rg2 N2：考试页第一句已说「照常去考」，通用那句不再列「考试这天不宜」（另拷一份，不改共用的结果）
              const s = jt && event === 'kaoshi' && !jGood ? { ...s0, text: noKao(s0.text) } : s0;
              // 选了事：总评先针对这件事说，通用的一句退到后面（第三轮 A-13：本月最好的一天却写「不算吉日」）
              if (jt) {
                const tier = jt;
                const tierLabel = <b className="leaf-tier alm-nw">{tidy(tier)}</b>; // U-15：等级字在第一句里上色，整词不拆
                const ev = eventLabel(event);
                const good = jGood;
                // 第二次回归 F-54：只填过世的人的安葬不叫「你家」；没按人算（没填我家）的不说「和你家」
                const by = `按这件事${member && jd?.zonghe?.xz ? `和${jiaWord ?? '你家'}` : ''}单独看`;
                // 不宜时把头一条原因放在结论后面（第四轮 A-16：原因在很下面）
                const why = !good && jd?.zonghe ? say(downWhy(jd.zonghe, { single: jia.single, owners: owners ?? xzOwners(zhu, jia.single), ji: jd.ji })) : ''; // 第八轮 T3.1：撕页这句也过 say（「几部书合看本是「平」，因此降了一等」「几条叠在一起」）
                // 通用说法不好（黑道日、危日、不算吉日）而这件事可以办：说清以哪个为准（第四轮 A-03）
                const clash = good && (!s.good || f.huangHei === '黑道' || ['危', '破', '闭'].includes(f.jianchu));
                const showGeneral = !(foldYiji && ZANG_LEAF.has(event));
                const jl = jielingOf(event, jd, f);
                return (
                  <p className={`leaf-sum ${jt === '平' ? 'is-flat' : good ? 'is-yi' : jl ? '' : 'is-ji'}`}>{/* fix14 K12 补（k23）：节令、做七当天第一句照常办，不配红色凶 */}
                    {/* 第五轮 F-02、D-0022 第 8 点：清明、冬至、初一十五按节令办的，第一句就是「按节令办，不必另择」，等级照存、不说「另挑日子」 */}
                    {jl ? (
                      // 第六轮回归 H-46：只说一次——fix14 K12（x9 冬至、头七）：放在撕页第一句（会员也是），下面详情不再说
                      <><b className="leaf-jieling">{tidy(jd?.cautions.find((x) => x.startsWith(`这天是${jl}：`))?.replace(/；下面的等级是给另外择日办的人看的$/, '。') ?? (event === 'yanke' ? `${yankeFestSay(jl)}。` : event === 'jizao' || event === 'kaiye' ? `${folkFixedSay(event, jl).replace('，下面帮你挑时辰', '') /* 免费看不到时辰 */}。` : `这天是${jl}，按节令办，不必另择。`))}</b>另外择日办的，对「{ev}」来说：{tierLabel}{why ? `——${sayPage(why)}` : ''}。</>
                    ) : event === 'kaoshi' && !good ? (
                      // D-0037 Q7 B：考试、面试的日子是别人定的，第一句先说照常去，等级放后
                      <><b className="leaf-jieling">{tidy(`${!jd || noHourDay({ cautions: jd.cautions }) /* 免费看不到时辰、时段里没有能用时辰的，不说挑时辰 */ ? KAOSHI_LEAD.replace('，下面帮你挑时辰', '') : KAOSHI_LEAD}。`)}</b>能自己挑日子的，对「{ev}」来说：{tierLabel}{why ? `——${sayPage(why)}` : ''}。</>
                    ) : (
                      <>对「{ev}」来说：{tierLabel}{tidyUser(([/* 走查 2026-12-20：句尾不剩「好。」两个字 */ '，', jd ? verdictOf(jd, event) : tierSay(tier, event), why ? `——${sayPage(why)}` /* 第九轮 K1：称呼同页 */ : '', good && member && famOther.length && !FOR_WHO.has(event) /* fix15 T19（n1）：考试、理发这类只看去办的人，不提冲到家里谁（冲煞一栏照列） */ ? `；${chongSayEv(famOther, f.chong, day, famOther.map((h) => h.name), event, zhuFor(jia)?.who)}` : '', '。'] as string[]).join(''))}</>
                    )}
                    <small>
                      {/* fix16 B3-11（x4）：免费版也说逢归忌、往亡降了一等，出行说回程另挑（和免费预告同一句） */}
                      {!jd && !!freeWg?.length && `${/凶/.test(tier) ? wgFreeLine(freeWg, event).replace('，所以差一些', '，也是原因之一') /* 第九轮二遍回归 N-E：已说「凶，不宜」的不再说「差一些」，轻重一致 */ : wgFreeLine(freeWg, event)}。`}
                      {/* D-0025 第 22 点：三娘煞那句免费版也显示（同归忌、往亡） */}
                      {!jd && sanniangSay(f.lunarLabel, event)}
                      {!jd && event === 'all' && '各书怎么说、哪个时辰好，会员可看。' /* 选日子页下面「这一天的依据」已说 */}
                      {/* 2026-12-17 第七批：只说一次——通用说法照列，和这件事的等级不同时补半句；不再「以上面的…为准」「下表只列…」「没有单列」绕三遍 */}
                      {showGeneral && (!good && s.text.startsWith('总的来说：吉利的一天，')
                        ? <>{tidyUser(`别的事：${s.text.slice('总的来说：吉利的一天，'.length)}`)}</>
                        : good && meLead.test(s.text)
                        /* 补做2（k19-B5）：这件事可以办、冲主事的人那句是按家里人说的——不再冠「通用说法」「没有特别宜××办的事」，和上面的「上吉」打架 */
                        ? <>{tidyUser(`别的事：${s.text.replace(meLead, '$1冲$2，别的大事另挑日子；')}`)}</>
                        : <>{tidyUser(`${clash && !jl ? `通用说法（不论办什么事，不影响「${ev}」）：` /* 补做2（v9-T3）：先说是不论办什么事的，免费用户不当成第二个结论 */ : '通用说法：'}${s.text.replace(/^总的来说：/, '').replace(/，不过[^；。]*这天还能办/, BIG_IDS.includes(event as EventId) ? '$&' : '')}`) /* 第八轮第二轮 z8：选了理发这类事，通用说法不扯「签约这天还能办」；走查 2026-12-20：句尾不剩两字 */}</>)}
                      {/* 第四轮 A-16：宜栏里有这件事却不宜，要说以上面为准 */}
                      {!good && yiList.includes(ev) ? `下面通用的宜栏里列了「${ev}」，但${by}不宜，照这一句。` : ''}
                      {/* 第五轮 A-35：装修的好日子，忌栏里的「彩画装饰」「泥壁粉刷」是单做那一道工序的另一件事 */}
                      {good && event === 'zhuangxiu' && f.ji.some((x) => x === '彩画装饰' || x === '泥壁粉刷') ? `忌栏里的${f.ji.filter((x) => x === '彩画装饰' || x === '泥壁粉刷').map((x) => `「${x}」`).join('')}是单做那一道工序的另一件事，不改室内装修的结论。` : ''}
                    </small>
                  </p>
                );
              }
              // 「不算吉日，但宜……」不用绿色（第四轮 H-28：颜色像在说好）
              return (
                <p className={`leaf-sum ${s.text.includes('不算吉日') ? 'is-mid' : s.good ? 'is-yi' : 'is-ji'}`}>
                  {/* D-0022 第 35 点（H-01）：节日当天先说节俗，再说宜忌 */}
                  {/* 回归 rg2 ios17-15：婚嫁没选生肖时撕页第一句先说婚嫁（会员、免费同；原来只在会员详情里，还因 ev 为空不出） */}
                  {event === 'jiaqu' && needCouple && <b className="leaf-jieling">{tidy('对「婚嫁」来说：要先在上面选新郎、新娘的生肖，才按两人看这天；下面先是不论办什么事的通用说法。')}</b>}
                  {event === 'all' && fest && <b className="leaf-jieling">{tidy(fest)}</b>}
                  {event === 'all' && chigou && <b className="leaf-jieling">{tidy("正月初三俗称「赤狗日」：台湾、闽南习俗不访客、不办喜事。")}</b>}
                  {/* 第六轮 H-09：节日先说了节俗，后半句不再接「宜认亲结拜、学手艺等」冷门事 */}
                  {/* 第七轮 J4：后半句「理发、考试这天不宜」留着 */}
                  {/* fix16 A28：宜少忌多的节日（2027 春节）同样不接「只宜认亲结拜、学手艺」 */}
                  {keepCareReminder((event === 'all' && fest && s.good && s.text.startsWith('总的来说：吉利的一天') ? s.text.replace(/，宜[^；。]*/, '') : event === 'all' && fest ? s.text.replace(/，只宜[^；。]*/, '') : s.text).replace(/^总的来说：/, '') /* 2026-12-17：这一段本身就是总评，开头不再挂「总的来说：」 */)}
                  {/* 选了事但没有逐日结论（免费）：说清下面是通用宜忌（第四轮 A-16） */}
                  {/* 第五轮 H-24：通用宜忌里有这件事的，直接说这天宜还是忌 */}
                  {event !== 'all' && <small>{tidy([yiList.includes(eventLabel(event)) ? `通用的宜忌里，${day}宜${eventLabel(event)}。` : f.ji.includes(eventLabel(event)) ? `通用的宜忌里，${day}忌${eventLabel(event)}。` : '', "下面是这一天通用的宜忌，没列的事不等于不宜。"])}</small>}
                </p>
              );
            })()}
            {brief && <ChongTop why={mine && !fam.length ? (((w) => (w ? placeWord(yearSay(plainXz(w, jia.single, false, mineOwners), date, f.yearGanzhi)) : ""))((mine.xzWhyBy ? mineWhysFor(mine, f.yi) : mineWhys(mine, "all"))[0])) : ""} f={f} day={day} fam={fam} member={member} free={free} onJia={onJia} taishen={taishen} less={mine && !fam.length ? ((fest, many) => yiOrder([...new Set([...mineLess(f, mine, jia, fest, fineYi).filter((x) => f.yi.includes(x)), ...yiDropped.filter((x) => !(fest && FEST_SOFT.has(x)) && !(many && PERSONAL_LABELS.has(x)))])].filter((x) => shownItem(x) && !LIVING_LABELS.has(x))))(!!(f.festival || festLead([f.festival, f.jieqi], [])), familyGz(jia, ymd(new Date())).length > 1) : [] /* 第九轮 D5（z4-T1、v3-B1）：和下面「按你家另算」那一行同一份名单（宜栏里不合的＋通用宜里按你家不算吉拿掉的），同一个数 */} empty={!yiList.filter(shownItem).length} />}
            {after}
          </>
        )}
        {/* U-15：「理发剃头 上吉」小章和紧挨着的第一句说同一件事，去掉；等级颜色改在第一句里的等级字上 */}
      </div>
      {f ? (
        <>
          {/* U-15（w9）：冲到新郎、宅主这些主事人的那一句紧跟结论，不压到宜忌整栏下面 */}
          {sideOn && (() => {
            const [host, rest] = [sideHost, sideRest];
            return (
              <>
                {host.length > 0 && <p className="leaf-mine is-warn">{tidy(`${day}冲${host[0].name}（属${f.chong}）：${event === 'anchuang' || event === 'anzao' ? `${eventLabel(event)}照老规矩看女主人（${host[0].name}）的出生年` : `这件事按${host[0].name}的出生年看`}，${hostCap === 'veto' ? (/大凶/.test(jt ?? '') ? `冲到${host[0].name}，单这一条就不宜` /* 第九轮 DB（修6 留：v8-B2 同一问题）：已是大凶的不说「最多只算凶」 */ : `冲到${host[0].name}最多只算凶`) : hostCap === 'minor' ? `冲到${host[0].name}，这天差一些` : '当天留意即可'}。` /* 第八轮 X5-2（x16）：破土动工这类看房子的事冲人只降一等，不说「最多只算凶」 */)}</p>/* fix16 B1-20：安床不是「为王太太办的事」 */}
                {/* fix15 T20：和今日页、结论那一句同一说法（正冲照写，不主事只作提醒） */}
                {rest.length > 0 && <p className="leaf-mine is-warn">{tidy(`${chongSayEv(rest, f.chong, day, rest.map((h) => h.name), chongEv ?? event /* 第十轮回归 g2：满月前的日子按通用看，冲到爸妈仍按满月酒说要到场 */, zhuFor(jia)?.who)}${foldYiji ? '（丧事按过世的人看）' : ''}。`)}</p>/* 第八轮 T3.2：不接「不影响等级」 */}
              </>
            );
          })()}
          {partners.length > 0 && <p className="leaf-mine is-warn">{tidy(partnerSay(partners, f.chong, day))}</p>}
          {(() => {
            const yj = (
              <div className="leaf-yiji" tabIndex={brief ? -1 : undefined}>
                {event === 'pochou' && <p className="leaf-xiang">{tidy(["「破土动工」指建房打地基。墓地开挖属于", <span className="alm-nw">「斩草破土（葬）」</span>, "，两件事的宜忌分开看。"])}</p>}
                {/* 诸事不宜时宜栏不只画一道「—」（第二轮试用 n4、u1、u4：像没加载完） */}
                {/* 2026-12-16：填了我家、按你家的等级还没取到时宜栏先不列，免得通用宜事先出来又被拿掉 */}
                {/* 第九轮 D6（z13-B2、k23-B4、x2-B5）：按你家的等级没到之前不空着，先列通用的宜，说一句正在排（断网说连上网再排） */}
                <YiJi kind="yi" lead={zhu && yiTier?.ready === false ? (isOffline() ? `网络断了，先列通用的；连上网再按${setWho(jia)}排：` : `正在按${setWho(jia)}排，先列通用的：`) : allBad && event === 'all' ? '书上说诸事不宜，下面这几件照常办：' : undefined} items={zhu && yiTier?.ready === false ? yiOrder(f.yi.filter(shownItem)) : yiOrder(yiList.filter(shownItem))} none={zhu && yiTier?.ready === false ? `正在按${setWho(jia)}排…` : yiNone(f.ji, tiers, { night })} mark={mine ? mineLess(f, mine, jia, !!(f.festival || festLead([f.festival, f.jieqi], [])), fineYi).filter((x) => !jt || x !== eventLabel(event)) : undefined} markWord={markWord} markAll={markAll} tip={(x) => [expecting(jia, f.date) ? taishenWarn(f.lunarLabel, f.ganzhi, x) /* 第七轮 C12：日胎神正在床也说；第八轮 R4-2：过了预产期不说 */ : '', expecting(jia, f.date) ? youshenPreg(f.ganzhi, x) /* 第八轮 R4-1：安床日游神只给家有孕妇的（服务器 1.40.0 不再人人都给） */ : '', chigou && x === yiOrder(yiList.filter(shownItem)).find((y) => XI_SHI.has(y)) /* 第八轮二 share#5（S4-1）：按我家调过的宜栏也挂在显示出来的第一件喜事后 */ ? '赤狗日闽台俗忌办喜事，这几件喜事都算' /* fix16 A17（w7）：只在第一件喜事后说一次，不每件都挂 */ : '', /* fix16 E-23：同日忌签约时，宜买房说清是两回事 */ x === '买房置产' && f.ji.includes('签约交易') ? '指置办房产田地；签合同看忌栏「签约交易」' : '', /* 第八轮二 today#7（F23 A）：和选日子修厨房同一句提醒（server/yuxiaji.ts 1.40.0） */ x === '修厨房' && f.ganzhi[0] === '丙' ? '丙日：老说法「丙不修灶」，要动到灶台的，介意的另挑一天' : ''].filter(Boolean).join('；')} />
                {/* 忌照书上原序（D-0021 第 30 条、第四轮 H-21：第四轮按常用排后，黑道日头三项就是出行、开业、签约，吓人，改回去） */}
                <YiJi kind="ji" items={f.ji.filter((x) => shownItem(x) && LEAF_EVENT.has(x))} none={jiNote ? '见下方说明' : '无特别所忌'} allBad={allBad} />
                {/* 2026-12-16：通用宜里按选日子默认按的人合看不到吉、拿掉了的；填了我家的由下面「按你家另算」那一行说（MineLine），这里只管没有那一行的 */}
                {!mine && yiOrder(yiDropped.filter(shownItem)).length > 0 && (
                  <section className="leaf-guidance leaf-tier-note">
                    <p className="leaf-ji-note">{tidy(["通用的宜里还有", yiOrder(yiDropped.filter(shownItem)).slice(0, 4).map((x, i) => { const t = yiTier?.(x); return <span key={x}>{i ? '、' : ''}{t ? <button type="button" className="leaf-yi-tier" onClick={t.go}>{showLabel(x)}</button> : `「${showLabel(x)}」`}</span>; }), yiDropped.filter(shownItem).length > 4 ? `等 ${yiDropped.filter(shownItem).length} 项` : '', "，按", owners?.事主 ?? setWho(jia), "的情况不算吉日；点一项看为什么。"])}</p>
                  </section>
                )}
                {/* 第八轮 F38（创始人选 a）：免费版（或按我家的另算还没到）填了「我家」，常看、其余件数已按你家算出吉的，宜栏没有的，说一句只列名 */}
                {!member && event === 'all' && !!zhuFor(jia) && (() => {
                  const more = yiOrder(TIER_LABELS.filter((l) => !yiList.includes(l) && /吉/.test(yiTier?.(l)?.tier ?? '')));
                  // 第九轮 D8（z1-T2，F38 a）：免费也说按你家算不太合适的（通用算吉、按你家不吉，宜栏外的几件；宜栏里拿掉的上面那句已说）
                  const less = yiOrder(TIER_LABELS.filter((l) => !f.yi.includes(l) && /吉/.test(f.tiers?.[EVENT_LIST.find((e) => e.label === l)?.id as EventId] ?? '') && !!yiTier?.(l) && !/吉/.test(yiTier(l)!.tier)));
                  return more.length || less.length ? <p className="leaf-ji-note leaf-free-more">{tidy(`按${setWho(jia)}另算，${[more.length ? `${day}另外适合${more.map(showLabel).join('、')}` : '', less.length ? `${less.map(showLabel).join('、')}${day}不太合适` : ''].filter(Boolean).join('；')}。`)}</p> : null;
                })()}
                {jiNote && (
                  <section className="leaf-guidance">
                    <h3>宜忌说明</h3>
                    <p className="leaf-ji-note">{tidy(keepCareReminder(jiNote))}</p>
                  </section>
                )}
                {event === 'all' && <RestTiers date={date} tiers={tiers} skip={[...yiList, ...f.ji]} kid={!!jia.kids?.length} />}
                {xiang && <p className="leaf-xiang">{tidy(xiang)}</p>}
                {brief && folkYear(f) && <p className="leaf-xiang">{tidy(folkYear(f))}</p>}
                {brief && jjLines}
              </div>
            );
            if (foldYiji) return <details className="leaf-foot-more"><summary>{tidy("这一天通用的宜忌（不论办什么事）")}</summary>{yj}</details>;
            // 手机上选了某件事：上面已有这件事的结论和「不论办什么事」一句，整栏通用宜忌（约半屏）默认收起；电脑照旧摊开（U-15）
            if (PHONE_W && event !== 'all' && !brief) return <details className="leaf-foot-more leaf-yiji-fold"><summary>{tidy("通用宜忌（不论办什么事）")}</summary>{yj}{mine && <MineLine dropped={yiDropped.filter(shownItem)} poor={(x) => { const t = (jt && showLabel(x) === eventLabel(event) ? jt : undefined) ?? yiTier?.(x)?.tier ?? f.tiers?.[EVENT_LIST.find((e) => e.label === x)?.id as EventId]; return !!t && !/吉/.test(t); }} fine={fineYi} fest={!!(f.festival || festLead([f.festival, f.jieqi], []))} f={f} mine={mine} who={placeName ? `「${placeName}」` : setWho(jia)} detail={`${zhuPlain(zhu!, jia.single || zhu!.who?.[0] === zhu!.who?.[1])}${!placeName && zhu!.shan && newHomeOf(jia) ? `；房子按现住的算，搬进「${newHomeOf(jia)!.name}」的日子看「选日子」里的搬家入宅` : ''}`} hit={hit.filter((h) => !saidOther.includes(h.name) && !(jt && leadOf(h.name)) && !(FOR_WHO.has(event) && minorOf(jia, [h]).length) /* fix15 T19 */ && !(jt && zhu?.who?.includes(h.name) && !!jd?.zonghe?.xz?.notes.some((n) => /^只提醒：日支\S冲(事主|女主人)本命/.test(n))) /* 第八轮第二轮 pick#7：这件事冲他只提醒（安床冲夫妻一方），详情已说「当天留意即可」，这里不再说「最要避开」 */)} day={day} lead={!COUPLE_EVENTS.has(event) && zhu?.who?.[0] !== zhu?.who?.[1] ? zhu?.who?.[0] : undefined /* fix16 A04：这件事按以谁为主的那一位算，另一位冲到只提醒（server/xiangzhu.ts） */} skip={jt ? eventLabel(event) : undefined} noChong={brief} whys={mineWhys(mine, event).map((w) => placeWord(yearSay(plainXz(w, jia.single, false, mineOwners), date, f.yearGanzhi))) /* 第八轮 R14、X2-7 */} whyOf={mine.xzWhyBy && ((ls: string[]) => mineWhysFor(mine, ls).map((w) => placeWord(yearSay(plainXz(w, jia.single, false, mineOwners), date, f.yearGanzhi)))) /* 第八轮 R14：按「不太合适」的那几件事各自的原因说 */} shop={!!placeName && !!jia.places?.find((p) => p.name === placeName)?.shop} house={placeName ? `「${placeName}」` : jia.single ? '你家' : setWho(jia)} /> /* 复审 g2-39：手机上通用宜忌收起时，讲宜栏按你家的那段跟着收进去，不挂在折叠行外 */}</details>;
            return yj;
          })()}
          {/* 第五轮 A-31、A-32：今日页的宜忌是通用的，婚嫁上吉、考试最好的那天这里可能没列，说一句 */}
          {event === 'all' && <p className="leaf-general">{/* 2026-12-16 创始人「和纸本黄历会对不上」：一处说清，不逐项说 */}{tidy(["宜忌对照了几部择日古书，和纸本黄历偶有不同。" /* 复审 g1-28：「去选日子看那件事」上面「要办什么事？」已有，不再说 */, !f.ji.includes('嫁娶') && !f.ji.includes('诸事不宜') && <>婚嫁要看双方生肖：<a className="dj-inline" href={`#/pick?e=jiaqu&m=${date.slice(0, 7)}&d=${date}`}>看这天婚嫁 ›</a>{/* 第六轮 F-91 */}</>])}</p>}
          {/* 宜忌保持通用，转给亲戚看到的一样；按你家多出、少了的另起一行（第三轮 H-04②，D-0020） */}
          {/* 第四轮 B-02：一个人没起名时说「按你」，不说「按『我们家』」 */}
          {!(PHONE_W && event !== 'all' && !brief && !foldYiji) && mine && <MineLine dropped={yiDropped.filter(shownItem)} poor={(x) => { const t = (jt && showLabel(x) === eventLabel(event) ? jt : undefined) ?? yiTier?.(x)?.tier ?? f.tiers?.[EVENT_LIST.find((e) => e.label === x)?.id as EventId]; return !!t && !/吉/.test(t); }} fine={fineYi} fest={!!(f.festival || festLead([f.festival, f.jieqi], []))} f={f} mine={mine} who={placeName ? `「${placeName}」` : setWho(jia)} detail={`${zhuPlain(zhu!, jia.single || zhu!.who?.[0] === zhu!.who?.[1])}${!placeName && zhu!.shan && newHomeOf(jia) ? `；房子按现住的算，搬进「${newHomeOf(jia)!.name}」的日子看「选日子」里的搬家入宅` : ''}`} hit={hit.filter((h) => !saidOther.includes(h.name) && !(jt && leadOf(h.name)) && !(jt && !!h.gz && !!jd?.zonghe?.xz?.veto.some((v) => v.includes(`${h.gz}命与日柱`))) /* 补做2（x18-B4）：这件事的结论第一句已说正面相冲、最要避开，冲煞这行不再说一遍 */ && !(FOR_WHO.has(event) && minorOf(jia, [h]).length) /* fix15 T19 */ && !(jt && zhu?.who?.includes(h.name) && !!jd?.zonghe?.xz?.notes.some((n) => /^只提醒：日支\S冲(事主|女主人)本命/.test(n))) /* 第八轮第二轮 pick#7：这件事冲他只提醒（安床冲夫妻一方），详情已说「当天留意即可」，这里不再说「最要避开」 */)} day={day} lead={!COUPLE_EVENTS.has(event) && zhu?.who?.[0] !== zhu?.who?.[1] ? zhu?.who?.[0] : undefined /* fix16 A04：这件事按以谁为主的那一位算，另一位冲到只提醒（server/xiangzhu.ts） */} skip={jt ? eventLabel(event) : undefined} noChong={brief} whys={mineWhys(mine, event).map((w) => placeWord(yearSay(plainXz(w, jia.single, false, mineOwners), date, f.yearGanzhi))) /* 第八轮 R14、X2-7 */} whyOf={mine.xzWhyBy && ((ls: string[]) => mineWhysFor(mine, ls).map((w) => placeWord(yearSay(plainXz(w, jia.single, false, mineOwners), date, f.yearGanzhi)))) /* 第八轮 R14：按「不太合适」的那几件事各自的原因说 */} shop={!!placeName && !!jia.places?.find((p) => p.name === placeName)?.shop} house={placeName ? `「${placeName}」` : jia.single ? '你家' : setWho(jia)} />}
          {/* 会员没有「按你家另算」那一行时（婚嫁看新人、只填了长辈），冲到家里谁也提醒一句（D-0021 第 23 点，F-35：婚期冲不冲主婚的父母；不降等） */}
          {/* 第五轮 B-04、B-13：按新房、为孩子办时那一行不点名，冲到家里谁（长辈、办酒的大人）也另提醒一句 */}
          {/* 第六轮 A-05（D-0023 第 5 点）：这件事就是为他办的（如为孩子办满月酒），冲他最多只算凶；冲到别人只提醒，不降等 */}
          {/* 免费版填了「我家」：只给一句「这天冲不冲你家」，不给理由（D-0021 第 24 点，B-33、H-13、H-16） */}
          {/* fix16 B2-08d（r6·y4）：考试、理发这类只看去办的人，和会员同一口径（fix15 T19）：冲到家里别人只在冲煞一栏列，这里不单独一行 */}
          {free && !brief && familyGz(jia, ymd(new Date())).length > 0 && (
            <p className={`leaf-mine${freeFam.length ? ' is-warn' : ''}`}>
              {freeFam.length ? `${day}${freeFam.map((h) => (h.zheng ? `正冲${h.name}（${h.gz}年生，属${f.chong}）` : `冲${h.name}（属${f.chong}）`)).join('、')}。` /* 第八轮 R5-4 */ : fam.length ? '' : `${day}不冲${noChongWho(jia)}。`}
              {event === 'all' && <small>{tidy(["为什么、按", setWho(jia), "另算的宜忌和时辰，会员可看。"])}</small> /* 2026-12-18：选日子页上面已说「各书怎么说、哪个时辰好，会员可看」 */}
            </p>
          )}
          {/* 第五轮 B-35：没填「我家」的，在今日页也告诉他去哪里填，才会写这天冲不冲自己 */}
          {/* 今日页总评下面已有「这天冲属X的人。填生日，看冲不冲你 ›」，点了就地展开我家卡（第五轮 H-14），这一句不再重复 */}
          {event === 'all' && !judged && !brief && familyGz(jia, ymd(new Date())).length === 0 && <p className="leaf-mine"><small>{tidy(["想知道", day, "冲不冲你？在「我家」里", onJia ? <button type="button" className="leaf-mine-go" onClick={onJia}>填上生日</button> : <a href="#/pick">填上生日</a>, "，这里就会写。"])}</small></p>}
          <dl className="leaf-foot">
            {/* 第六轮 H-17：长解释默认折起，先只露一句；A-21（D-0023 第 13 点）：正冲只指天克地冲，同属相写「当天留意即可」，和上面冲不冲一行同一口径 */}
            {/* 第七轮 J5：「同属相」看不懂，说成「属相相冲，不是正冲」；和上面冲不冲一行同一句 */}
            <div><dt>冲煞</dt><dd>{tidy(`冲${f.chong}，煞${f.sha}${fam.length && !brief /* 2026-12-17：今日页顶上已说冲谁（ChongTop），这里不再说 */ ? `；${familyGz(jia, ymd(new Date())).length > 1 ? '家里' : '' /* fix16 D-15：只有一个人不说「家里」 */}属${f.chong}的：${fam.map((h) => leadOf(h.name) && jt ? `${leadOf(h.name)}（${h.zheng ? '正冲，' : ''}已算进上面「${eventLabel(event)}」的等级）` : `${h.name}${saidOther.includes(h.name) || sideHost.includes(h) || sideRest.includes(h) ? '' /* 2026-12-17：上面已说，不挂「（见上）」 */ : `（${h.zheng ? `${h.gz}年生，天干相克、地支相冲，正冲` : CHONG_LIGHT}）`}`).join('、')}` : ''}`, 4)}<details className="leaf-foot-why"><summary>什么意思</summary><small>{tidy(explainChongSha(f.chong, f.chongGanzhi, f.sha, gzYearOf(date, f.yearGanzhi), f.ganzhi))}</small></details></dd></div>
            {/* 第六轮 H-35：先说白话，吓人的原句收进「什么意思」 */}
            <div><dt>彭祖百忌</dt><dd>{tidy(pengzuShort(f.ganzhi))}<details className="leaf-foot-why"><summary>原话、什么意思</summary><small>{tidy(`原话：${f.pengzu}${pengzuZhi(f.ganzhi) ? `；${pengzuZhi(f.ganzhi)}` : ''}。${explainPengzu(f.ganzhi)}`)}</small></details></dd></div>
          </dl>
          {/* 九星、紫白、旺相是各书的老说法，折起来（第三轮 L-14：选日子页太长）；今日页另收在「其他老说法」 */}
          {!brief && (f.star || f.zibai || f.wangxiang) && (
            <details className="leaf-foot-more">
              <summary><span>{tidy('金符九星、日家紫白、旺相（老说法）') /* 第二十轮 L8：右括号不单独占一行；包一层 span，summary 是 flex，不然各段成了并排的列 */}</span></summary>
              <dl className="leaf-foot">
                {f.star && (() => {
                  const st0 = starPlain(f.star);
                  // 第六轮 F-46：婚嫁、宝宝等不对题的事不说「三年内升官或添田宅」（选日子各处同一条，出日课另见 ProView unBuild）
                  const st = { ...st0, text: upOff(st0.text, event) };
                  // 「金符九星」与「日家紫白」同叫九星，是两样东西（第三轮 A-04）
                  return <div><dt>金符九星</dt><dd className={st.good === true ? 'is-yi' : st.good === false ? 'is-ji' : ''}>{st.name}<small>{tidy(`${st.text}${st.text ? '。' : ''}${f.zibai ? '出自《玉匣记》金符经，和下面的「日家紫白」九星是两套说法。' : ''}`)}</small></dd></div>;
                })()}
                {f.zibai && <div><dt>日家紫白</dt><dd>{f.zibai}<small>{tidy(explainZibai(f.zibai))}</small></dd></div>}
                {f.wangxiang && <div><dt>旺相</dt><dd>{tidy(f.wangxiang)}<small>{tidy(explainWangxiang(f.wangxiang))}</small></dd></div>}
              </dl>
            </details>
          )}
        </>
      ) : (
        <p className="leaf-wait">{tidy(error ? (netShow ? <>{errText(error, '黄历')}{!/超出/.test(errText(error, '')) && <button type="button" className="leaf-retry" onClick={retry}>重试</button>}</> : '连上网后自动显示。') : '正在排这一天的宜忌…')}</p>
      )}
    </article>
  );
}

// ---------------------------------------------------------------- 断网只说一次（第六轮 M-07）

/**
 * 断网时同一页只说一次「网络断了」：日历（0）优先，其次择日（1）、预告（2）、黄历（3）、时辰（4）；其余各块不再各说一遍。
 * 联网时的出错（服务器答错）各块照旧各说各的。
 */
const netSay = new Map<number, number>();
const netSubs = new Set<() => void>();
let netSeq = 0;
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
export function useNetOnce(error: unknown, rank: number): boolean {
  const id = useRef(0);
  if (!id.current) id.current = ++netSeq;
  const [, force] = useReducer((x: number) => x + 1, 0);
  const active = !!error && isOffline();
  // 先订阅再登记：最后一个登记的块通知到所有块，各自重算谁来说
  useLayoutEffect(() => {
    netSubs.add(force);
    return () => void netSubs.delete(force);
  }, []);
  useLayoutEffect(() => {
    const me = id.current;
    if (active) netSay.set(me, rank);
    else netSay.delete(me);
    netSubs.forEach((f) => f());
    return () => {
      netSay.delete(me);
      netSubs.forEach((f) => f());
    };
  }, [active, rank]);
  if (!active) return true;
  let best = 0;
  let bestRank = Infinity;
  for (const [k, r] of netSay) if (r < bestRank || (r === bestRank && k < best)) (best = k), (bestRank = r);
  return !netSay.size || best === id.current;
}

/** 做寿材、修生基（给在世的人办的后事，第八轮 T7.7）。 */
const LIVING_LABELS = new Set(['合寿木', '开生坟', '做寿材', '修生基']);
/** 替孩子办的事（第八轮 F22：冲到大人那天宜栏只剩这些时，总评不说「但宜满月酒」）。 */
const KID_LABELS = new Set([...KID_EVENTS].map((id) => EVENT_LIST.find((e) => e.id === id)?.label ?? ''));
/** 喜事（冲到家里人那天不在「另外适合」里列，第五轮 A-40）。 */
const XI_SHI = new Set(['婚嫁', '订婚定亲', '安床', '宴客开席', '满月酒', '开业开张', '搬家入宅', '求子', '收养入赘', '认亲结拜', '冠笄成人礼']);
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
const SHOP_LABELS = new Set(['开业开张', '签约交易', '室内装修', '安门', '安装机器', '收账纳财', '祈福还愿']);
/** 第八轮 R14（k23）：做寿材、修生基专用的讲究（寿命建破、魁罡年等）不拿来说别的事为什么不合适。 */
const SHOU_ONLY = /寿命|魁罡年|寿木|寿材|生坟|生基|上马杀/; // 第八轮二 today#1：「上马杀年」也是做寿材专用
export const mineWhys = (mine: Pick<AlmanacLeafData, 'xzWhy'>, event: EventId | 'all') => (mine.xzWhy ?? []).filter((w) => event === 'shoumu' || event === 'shengji' || !SHOU_ONLY.test(w));
export const mineWhy = (mine: Pick<AlmanacLeafData, 'xzWhy'>, event: EventId | 'all') => mineWhys(mine, event)[0] ?? '';
/** 第八轮 R14（k23）：「不太合适」的那几件事（宜栏的名字）各自「我家」另算的原因（服务器 xzWhyBy 按事给），不拿做寿材、修生基的理由说出行；最多三条。 */
// 第八轮二 today#1（Kelly）：做寿材专用的理由只配做寿材、修生基，不拿来说「开业、出行等 20 项」
export const mineWhysFor = (mine: Pick<AlmanacLeafData, 'xzWhyBy'>, labels: string[]) =>
  [...new Set(labels.flatMap((l) => { const id = EVENT_LIST.find((e) => e.label === l || showLabel(e.label) === l)?.id as EventId; return (mine.xzWhyBy?.[id] ?? []).filter((w) => id === 'shoumu' || id === 'shengji' || !SHOU_ONLY.test(w)); }))].slice(0, 3);
/** 第八轮 X2-7（z6）：看的日子不在今年（按立春换年）时，「今年」写成那一年。 */
export const yearSay = (t: string, date: string, yearGz: string) => {
  const ly = (d: string) => Number(d.slice(0, 4)) - (d.slice(5) < '02-04' ? 1 : 0);
  return yearGz === gzOfYear(ly(ymd(new Date()))) ? t : t.replace(/今年/g, `${ly(date)} 年`);
};
function MineLine({ f, mine, who, detail, hit, day, skip, noChong, whys: whys0 = [], whyOf, fest, poor, fine, lead, dropped = [], house, shop = false }: { whyOf?: false | ((labels: string[]) => string[]); shop?: boolean; dropped?: string[]; lead?: string; poor?: (label: string) => boolean; fine?: (label: string) => boolean; f: AlmanacLeafData; mine: AlmanacLeafData; who: string; detail: string; hit: { name: string; zheng: boolean; gz?: string }[]; day: string; skip?: string; noChong?: boolean; whys?: string[]; fest?: boolean; house: string }) {
  const [jia] = useJia();
  const many = familyGz(jia, ymd(new Date())).length > 1;
  const d0 = mineDiff(f, mine);
  // 第五轮 A-40：冲到家里人的日子，「另外适合」不列喜事
  // 第六轮回归新发现 1：按这件事合看不吉的（宜栏旁标了「按这件事合看：凶」），不再说「也合适」「另外适合」
  // 2026-12-18：从某件事进来（skip 有值）时不再推荐别的事（「应试赴考」页说「另外适合洗头沐浴」不相干）；做寿材、合寿木是同一件事
  const isSkip = (x: string) => !!skip && showLabel(x) === showLabel(skip);
  const more = skip ? [] : d0.more.filter((x) => !(hit.length && XI_SHI.has(x)) && !poor?.(x));
  // fix16 B1-20（k21）：这页的事按这件事合看也不吉的，照样列进「不太适合」，搬家页、安床页同一天同一张名单（以前各自略去本页的事）
  // 第八轮 T7.7（z13）：从别的事进来（考试页）不提做寿材、修生基这类给在世的人办的后事（「寿命建破魁罡年」「灭魂」）
  // 第九轮 D5（z13-A4）：今日页（没选事）也不拿做寿材、修生基点名说「对小蔡不太合适」（21 岁的人读着刺眼）
  const offTopic = (x: string) => LIVING_LABELS.has(x) && !(skip && LIVING_LABELS.has(skip));
  const less0 = d0.less.filter((x) => (!isSkip(x) || !!poor?.(x)) && !fine?.(x) && !offTopic(x));
  // 第六轮 H-30：节日聚餐、拜神照常，不说「不太合适」；H-31、A-17：理发、看病、考试这类一个人的事不按全家算
  const softFest = fest ? less0.filter((x) => FEST_SOFT.has(x)) : [];
  const personal = many ? less0.filter((x) => PERSONAL_LABELS.has(x)) : [];
  const less = yiOrder(less0.filter((x) => !softFest.includes(x) && !personal.includes(x)));
  // 2026-12-16：宜栏按你家只列吉的，通用宜里拿掉的都在这里点名（不再说「上面宜栏里标出的」，宜栏已不标）
  const clash = yiOrder([...new Set([...less.filter((x) => f.yi.includes(x)), ...dropped.filter((x) => !isSkip(x) && !offTopic(x) && !softFest.includes(x) && !personal.includes(x))])]).filter((x) => !shop || SHOP_LABELS.has(x));
  const lessX = less.filter((x) => !clash.includes(x) && (!shop || SHOP_LABELS.has(x)));
  // 第五轮 H-51：只有不太适合时，先说上面的宜里哪些按你家也合适
  // 第六轮回归 rB 新发现：宜栏旁已写「按这件事合看：凶」的，这里不再说「也合适」
  // 2026-12-16：宜栏已按你家只列吉的，不再说「上面的宜里，某某也合适」（说第二遍）
  const keep: string[] = [];
  const [all, setAll] = useState(false);
  const long = more.length > 4 || clash.length > 4 || lessX.length > 4 || keep.length > 4;
  // 第五轮 H-19：农事、畜牧放在最后，点开才列（城里人看着像凑数）
  const list = (xs: string[]) => {
    // 第六轮 H-34：举例先挑常见的事，不挑「定磉立柱础」这类
    // 第二次回归 H-34：同一个次序（plain.ts yiOrder），「定磉立柱础」这类工序术语不打头
    // 第八轮二 today#8（N2）：和顶上「通用宜里的做寿材」同一个叫法（showLabel），不一处「做寿材」一处「合寿木」
    if (!all && xs.length > 4) return `${exampleOf(xs).map(showLabel).join('、')}等 ${xs.length} 项`;
    const farm = xs.filter((x) => FARM.has(x));
    return farm.length && farm.length < xs.length ? `${xs.filter((x) => !FARM.has(x)).map(showLabel).join('、')}；农事、畜牧：${farm.map(showLabel).join('、')}` : xs.map(showLabel).join('、');
  };
  // 第八轮 D5（k9）：句中举例不夹「农事、畜牧：」分组名
  const plainList = (xs: string[]) => (!all && xs.length > 4 ? `${exampleOf(xs).map(showLabel).join('、')}等 ${xs.length} 项` : xs.map(showLabel).join('、'));
  // 全面检查 2026-12-15：列举的最后一项整块不断行，段尾不只剩「亲。」两个字
  const listNw = (xs: string[]) => { const t = list(xs); const k = Math.max(t.lastIndexOf('、'), t.lastIndexOf('：')); return <>{t.slice(0, k + 1)}<span className="alm-nw">{t.slice(k + 1)}</span></>; };
  // 第七轮 C3（core4，k13）＋J5（jt4）：正冲写这个人自己的生年干支（chongFamily 的 gz），口气同今日页顶上、冲煞栏——一律走 chongSay
  // 第六轮回归 rB 新发现：被冲的家里人（如正冲的外婆）在原因里没提到的，一并说
  // 第五轮 H-15：祭祀、祈福按你家不太合适时，说日常上香不受影响（台湾家里天天拜拜）
  const xiang = less.some((x) => x === '祭祀拜神' || x === '祈福还愿');
  // 第七轮 N14：坐山整年的讲究（年克、阴府等）只降动工这一类（server/xiangzhu.ts 山重；搬家、安床、安灶不在内）
  // 第八轮 D5（z9、z14、n1）：原来只取服务器给的头一条原因套到所有事上（冲人的事被说成房子朝向）；现在房子朝向的原因只配动工的事，人的原因配别的事，几条都说
  // 第八轮三 A4（finA pick#7，z5 安床）：这一行说的是上面列的那几件事；正冲「古书说最要避开」写明是这些事，不和同页安床（两个人的床只排后、当天留意）的结论打架
  // 补做2（k19-B3）：几件事同一个原因（订婚、婚嫁都因相刑），只说一次
  const whys = [...new Set((whyOf ? whyOf([...clash, ...lessX]) : whys0).map((w) => w.replace(/，古书说最要避开$/, '，这些事古书说最要避开')))];
  const isHouseWhy = (w: string) => /今年(逢|犯|被|的年运)/.test(w); // 1.38.0 第 16 条：白话改成「今年被这一年的年份五行所克」后没认出
  const houseWhys = whys.filter(isHouseWhy);
  // 今日页冲谁上面已说过（noChong），人的原因里「相冲」那条不再说；朝向的原因照说
  const personWhys = whys.filter((w) => !isHouseWhy(w) && !(noChong && hit.length && /相冲/.test(w)));
  const why = personWhys.join('；') || houseWhys[0] || '';
  const yearWhy = houseWhys.length > 0;
  const alsoHit = why ? hit.filter((h) => !why.includes(h.name)).map((h) => h.name).join('、') : '';
  const work = (x: string) => { const id = EVENT_LIST.find((e) => e.label === x)?.id; return !!id && needsHouse(id) && !['banjia', 'anchuang', 'anzao'].includes(ruleOf(id)); };
  const lessWork = yearWhy ? less.filter(work) : [];
  const lessOther = yearWhy ? less.filter((x) => !work(x)) : [];
  // 2026-12-17（今日页审查第 8 条）：按你家看和通用的一样、冲谁上面已说过的，整行不显示（不再「宜忌和上面一样」「已按……核过」）
  // 第九轮 D5（k9-B1、w4-B1、z6-T1、v14-B5）：「不太合适」的都被店铺过滤掉、宜栏里的已数过时，less 非空而句子里没有可列的，只剩「对X来说，。」——按实际要列的判断
  const any = more.length > 0 || clash.length > 0 || lessX.length > 0;
  if (!any && !personal.length && !softFest.length && (!hit.length || noChong)) return <span className="leaf-mine-same" hidden />; // 留个空标记：页面不显示，测试据此知道已按你家算完
  // 第九轮 D5（z12-T1、z14-T2）：原因全是按人的（冲王姐、对张工小有不利），不冠「对『新房』来说」，说对人
  const whoSay = who.startsWith('「') && !yearWhy && personWhys.length ? (jia.single ? jiaNames(jia)[0] : setWho(jia)) : who;
  // 第九轮 D5（k6-T2）：按店铺、新房算时人和房子分开说：「按你属兔和「出租屋」（大门朝南）挑过」
  const dParts = (detail.startsWith(who) ? detail.slice(who.length) : detail).split('，');
  const doorP = dParts.filter((x) => x.startsWith('大门朝'));
  const byWho = who.startsWith('「') && doorP.length && dParts.length > doorP.length ? `${dParts.filter((x) => !doorP.includes(x)).join('、')}和${who}（${doorP.join('、')}）` : `${who}（${dParts.join('，')}）`;
  return (
    <div className={`leaf-mine${clash.length || hit.length ? ' is-warn' : ''}`}>
      {hit.length > 0 && !noChong && (
        <p className="leaf-mine-chong">
          {chongSay(hit, f.chong, day, minorOf(jia, hit, lead))}。
        </p>
      )}
      <p>
        {/* D-0022 第 35 点（H-42）：冲到家里人时，这一行先说冲谁，再说宜什么（今日页上面已点名，这里也先说一句） */}
        {noChong && hit.length > 0 && <>{day}冲{hit.map((h) => h.name).join('、')}；</>}
        {any ? (
          <>
            对{whoSay}来说，{more.length > 0 && <>这天还适合{listNw(more)}</>}{keep.length > 0 && (clash.length > 0 || lessX.length > 0) && <>上面的宜里，{list(keep)}也合适</>}{(more.length > 0 || keep.length > 0) && (clash.length > 0 || lessX.length > 0) && '；'}
            {/* fix16 A05：宜栏里的那几项上面已标出、已数过，这里不再列一遍、数一遍；只列宜栏以外另外不合的 */}
            {clash.length > 0 && <>{listNw(clash)}就不太合适</>}{clash.length > 0 && lessX.length > 0 && '；'}{lessX.length > 0 && <>{clash.length ? '也' : ''}不太适合{listNw(lessX)}</>}。
            {/* 第五轮 H-17：先说为什么（和谁的出生年、房子朝向不合） */}
            {/* 第六轮 F-10：整年朝向的讲究先说对这件事有没有影响，再说术语 */}
            {/* 第六轮回归 H-32：今日页冲不冲那一行已说正冲、最要避开的，这里不再说第三遍 */}
            {/* 第七轮 N14（y3）：朝向整年的讲究只管动工的事；不太适合里不看朝向的（开业、出行等）另说是按出生年算的，不再一句里「主要因为朝向」又「开门营业不受影响」 */}
            {why && less.length > 0 && (yearWhy ? <>{lessWork.length > 0 && <>{lessOther.length > 0 && `其中${plainList(lessWork)}`}主要因为{house}的朝向今年有讲究，只影响在这处动土、立柱、盖房这类动工的事，开门营业、搬进去住不受影响{tidy(`（${houseWhys[0].replace(/^(房子|「[^」]+」)坐的那一方（[^）]*背后）/, '').replace(YEAR_TAIL_RE, '').replace(/（([^（）]*)）/g, '，$1') /* fix16 A11：括号里不再套括号；第八轮 D5（k7、n2）：不再夹「坐乾、亥、酉、丁的年克按冬至前后分开算」 */}）。`)}</>}{lessOther.length > 0 && (personWhys.length ? <>{plainList(lessOther)}主要因为{tidy(`${personWhys.join('；')}。`, 6)}</> : <>{plainList(lessOther)}不看朝向，是按{jia.single ? jiaNames(jia)[0] /* 第八轮 D5（k6）：不说「按『出租屋』的出生年」 */ : '家里人'}的出生年另算的，{tidy('为什么在「选日子」里点这件事看。') /* 走查 2026-12-20：768 宽繁体段尾剩「看。」 */}</>)}</> : <>主要因为{alsoHit ? <>{why}；这天也<span className="alm-nw">冲{alsoHit}。</span></> : tidy(`${why}。`, 6)}</>)}
            {/* 第六轮 H-32：上面宜栏已逐项标「不太合适」，这里不再说第三遍 */}
            {xiang && <>日常上香不受影响。</>}
          </>
        ) : personal.length || softFest.length ? null : (
          // fix16 B1-21：不再「按你看，宜忌和上面一样」又「这一行另算」；只有一个人的事、节日聚餐不同时，不说「一样」
          null
        )}
        {personal.length > 0 && <>{personal.map(showLabel).join('、')}是一个人的事：只对和这天不合的那一位不太合适，家里其他人照常。</>}
        {softFest.length > 0 && <>节日一家人聚餐、拜神照常。</>}
        {long && any ? <button type="button" className="leaf-mine-more" onClick={() => setAll(!all)} aria-expanded={all}>{all ? '收起' : '点开看全部'}</button> : null /* 按钮放在段尾，不夹在两句中间 */}
      </p>
      {/* 第五轮 B-45：冲到的孩子、长辈不在括号里，说清冲不冲是逐个人看的 */}
      {/* 第八轮 D6（k12、n1、z10）：一个人时 detail 也以名字开头，不说「按小美（小美属蛇）」 */}
      <small>{tidy([`宜的几件已按${byWho}挑过，`, <span className="alm-nw">忌的几件人人一样。</span>])}{/* 复审 g1-31：末尾不只剩「人人一样。」 */}</small>
    </div>
  );
}
const FARM = new Set(EVENT_LIST.filter((e) => HIDDEN_EVENTS.includes(e.id) || EVENT_GROUPS.some((g) => (g.label === '农事' || g.label === '畜牧') && g.ids.includes(e.id))).map((e) => e.label));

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
const CHONG_LIGHT = '属相相冲，不是正冲，当天留意即可';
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
  return other && lead ? t.replace(`${other}不主事，留意即可`, chose ? `以${lead}为主，${other}当天留意` : `${other}当天留意`).replace(new RegExp(`(正冲${other}（[^）]*）)：当天留意即可`), chose ? `$1：${other}自己去办的大事另挑，家里以${lead}为主的事照常` : `$1：${other}自己去办的大事另挑`) : t;
}
/** 第九轮 D2（z13-T2、z15-T3、v1-T3）：一个人用时不说「小蔡主事的事」（主事读着像家里大事），说「大事这天不太合适」「大事另挑日子」。 */
export const oneSay = (t: string, jia: Pick<Jia, 'single'>) => (jia.single ? t.replace(/：[^：；（）]+?(?:主事|办)的(大)?事/g, '：大事') : t);
const BABY_KIN: Record<string, string> = { 丈夫: '孩子爸爸', 妻子: '孩子妈妈' };
/** 今日页主事的那一位（夫妻按「以谁为主」；婚嫁看新人两位都算，今日页不按婚嫁说）。 */
export const leadOfJia = (jia: Jia): string | undefined => zhuFor(jia)?.who?.[0];
/**
 * 今日页总评下面一句：这天冲不冲家里人（第五轮 H-04：原来在宜忌两栏下面，第一屏只见「黄道日 · 吉利」，以为对自己也好）。
 * 填了「我家」：冲到谁点名，不冲也说一句（H-11、H-29：会员、免费、冲到孩子都说；H-20：一个人用他的称呼）；
 * 没填：说冲哪个属相，给「填生日」入口（H-14、H-34）。免费版只这一句，不给理由（D-0021 第 24 点）。
 */
/** less：通用宜里按我家不太合适的几件（第八轮 D6：点名、能点）；empty：按我家宜栏是空的。 */
function ChongTop({ f, day, fam, free, onJia, taishen, less = [], why = "" }: { why?: string; f: AlmanacLeafData; day: string; fam: { name: string; zheng: boolean; gz: string }[]; member?: boolean; free: boolean; onJia?: () => void; taishen?: string; less?: string[]; empty?: boolean }) {
  const [jia] = useJia();
  // 第十轮回归（真 Safari 714 高：冲家里人又犯太岁、有孕妇时宜第一行掉出首屏 9–50px）：冲到人时，太岁、胎神两句收成一行，点开再看（D-0023 第 18 点首屏四样优先）
  const [more, setMore] = useState(false);
  const today = ymd(new Date());
  const ppl = familyGz(jia, today);
  const coupleSay = (t: string) => coupleWay(t, jia);
  const festOk = f.jieqi === '冬至' ? '做冬、拜祖先' : f.festival || WEST[f.date.slice(5)] || f.date.slice(5) === '01-01' ? '过节吃饭、拜祖先' : '';
  if (!ppl.length) return <p className="leaf-chong-top is-fill">{tidy([<span>{day}冲属{f.chong}的人。</span>, onJia && <button type="button" onClick={onJia}>填生日，看冲不冲你<span className="go" aria-hidden="true"> ›</span></button>])}</p>;
  const yr = day === '今天' ? '今年' : '这一年';
  // D-0022 第 36 点：犯太岁（值太岁＝本命年、冲太岁）；第六轮 D-0023 第 8、18 点（H-04、H-14、H-24、H-44）：并进这一行，合成一句；
  // 冲到的人同时犯太岁的，在冲那一句里带上；今年出生的孩子不提；民间另说的刑、害、破太岁轻提醒一句
  const chongNames = new Set(fam.map((h) => h.name));
  const ts = fanTaisui(jia, f.yearGanzhi[1], today);
  // 首屏紧（H-01）：犯太岁写成一小句接在后面：「今年丈夫本命年，奶奶冲太岁；妻子害太岁（民间说法，较轻）」
  const names = (xs: { name: string }[]) => xs.map((x) => x.name).join('、');
  const val = ts.filter((x) => !chongNames.has(x.name) && x.kind === '值');
  const cho = ts.filter((x) => !chongNames.has(x.name) && x.kind === '冲');
  const also = ts.filter((x) => chongNames.has(x.name));
  const light = taisuiLight(jia, f.yearGanzhi[1], today);
  const lightBy = [...new Set(light.map((x) => x.kind))].map((k) => `${names(light.filter((x) => x.kind === k))}${k}太岁`);
  // fix16 A24（x1）：「这一年你本命年」不通顺，写成「这一年是你的本命年」
  const heavy = [val.length && `是${names(val)}的本命年`, cho.length && `${names(cho)}冲太岁`].filter(Boolean);
  const suiLine = heavy.length || lightBy.length ? (
    <small className="leaf-taisui">
      {yr}{heavy.join('，')}{heavy.length && lightBy.length ? '；' : ''}{lightBy.length > 0 && `${lightBy.join('，')}，较轻`}，整年多<span className="alm-nw">留意就好。</span>{/* 复审与第九轮 U6（k19-B8）同一处：「好。」不单独一行 */}
    </small>
  ) : null;
  // 第六轮 H-28：勾了「家有孕妇」，胎神也放进这一行（只写这一天的，这个月的在下面方位栏）
  const tai = taishen ? <small className="leaf-taisui">{tidy(["胎神", taishen.split('；')[0].replace(/。$/, '').replace(/（[^）]*）/g, '') /* fix16 A01：首屏不带「石碓（舂米的石臼）」这类注解，下面方位栏照写 */, "。"])}</small> : null;
  // 第六轮 B-06、H-39：填过以后今日页也能改「我家」（勾孕妇、改生日），不用跑去选日子页
  const edit = onJia && <button type="button" className="leaf-chong-edit" onClick={onJia}>改我家<span className="go" aria-hidden="true"> ›</span></button>;
  // 太岁、本命年、胎神的提醒收成一个按钮：冲到家里人时才收（第十一轮回归 h2）；不冲时照列（H-04、H-28：胎神要在首屏）
  const moreBtn = (cls = '') => <button type="button" className={`leaf-chong-more${cls}`} onClick={() => setMore(true)}>{`还有${[suiLine && (cho.length || lightBy.length ? '太岁' : '本命年') /* 第十一轮回归 h2：只有本命年时不说「太岁」 */, tai && '胎神'].filter(Boolean).join('、')}的提醒 ›`}</button>;
  const shown = more || (!suiLine && !tai);
  const fold = shown ? <>{suiLine}{tai}</> : moreBtn();
  // 第九轮 D8（v8-T7）：这天的干支和家里谁的出生年一样（本命日），今日页也提一句（日课单、选日子已写；1.28.0 只提醒）
  const bm = ppl.filter(([, gz]) => gz === f.ganzhi).map(([n]) => n);
  const bmLine = bm.length ? <small className="leaf-taisui">{tidy(`${day}是${bm.join('、')}的本命日（干支和出生年一样），有的通书说大事避开，留意即可。`)}</small> : null;
  if (fam.length) {
    // 第六轮 D-0023 第 13 点（A-21）：正冲只指天克地冲（天干相克、地支相冲），才说「古书说最要避开」；只是同属相写「当天留意即可」
    // 第七轮 J5：免费版也按正冲说（下面冲煞一栏免费也写「正冲」）；不是正冲的和冲煞一栏同一句「当天留意即可」
    return (
      <p className="leaf-chong-top is-warn">
        <>
          {oneSay(coupleSay(chongSay(fam, f.chong, day, minorOf(jia, fam, leadOfJia(jia)), true)), jia)}
          {/* 第八轮 D6（w5、m5、n1、x3）：主事的人正冲碰上过节，说过节照常 */}
          {fam.some((h) => h.zheng && !minorOf(jia, [h], leadOfJia(jia)).length) && festOk ? `；${festOk}照常` : ''}
          {/* 第八轮第二轮 pick#6（R5-4，x19）：主事的人正冲时，孩子的满月酒、百日这些按孩子算，照办，到场留意即可（同选日子） */}
          {((m) => (m && (jia.kids ?? []).some((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= f.date && k.birth > `${Number(f.date.slice(0, 4)) - 1}${f.date.slice(4)}`) /* 一岁以内、已出生 */ ? `；为孩子办的满月酒、百日这些按孩子算，照办，${m}到场留意即可` : ''))(fam.find((h) => h.zheng && !minorOf(jia, [h], leadOfJia(jia)).length)?.name)}
          {also.length > 0 && `；${also.map((x) => x.name).join('、')}${yr}也${also[0].kind === '值' ? '是本命年' : '冲太岁'}`}。
        </>
        {/* 第六轮回归 H-01：免费版这一句缩成行内小字，不占两行（矮屏首屏放不下宜栏） */}
        {free && <button type="button" className="dj-inline leaf-taisui" onClick={() => openAccount('join')}>（为什么？会员可看 ›）</button>}
        {bmLine}
        {fold}
        {/* fix16 F-05：「改我家 ›」放在整段最后，不夹在两句中间读成一句 */}
        {edit}
      </p>
    );
  }
  return (
    <p className="leaf-chong-top">
      {day}不冲{noChongWho(jia)}{less.length > 0 && <>；通用宜里的<button type="button" className="dj-inline" onClick={() => document.querySelector('.leaf-mine')?.scrollIntoView?.({ behavior: scrollBehavior(), block: 'center' })}>{`${exampleOf(less, 2).map(showLabel).join('、')}${less.length > 2 ? `等 ${less.length} 项` : ''}`}</button>对{setWho(jia)}不太合适{/* 第九轮 D5（v2-T3）：只说几项不合适有点吓人，带上主因（只取逗号前半句） */}{why && !/朝向|坐的那一方/.test(why) ? `（${why.replace(/^这天/, "").split(/[，（]/)[0]}）` : ""}{/* 第八轮 D6（k12、w10、x5、x7、x14、x15）：点名几件、能点到原因；不说版面用语「宜栏」 */}</>}。
      {/* 标准字号照列（H-28：胎神在首屏这一行）；手机上字号调大时首屏放不下，收成「还有…的提醒 ›」（U-13，CSS 按字号切换） */}
      {bmLine}
      {shown ? <>{suiLine}{tai}</> : <><span className="leaf-chong-extra">{suiLine}{tai}</span>{moreBtn(' is-bigfs')}</>}
      {edit}
    </p>
  );
}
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
  const [ming, jin] = date === ymd(new Date()) ? ['明天', '今天'] : ['次日', '这天'];
  return `北京时间${ming} ${mm[1]}:${mm[2]} 交${mm[3]}，就是当地${jin} ${local.getUTCHours()}:${String(local.getUTCMinutes()).padStart(2, '0')}：当地${jin}这个钟点以后的时辰已按${mm[4]}算；日子的宜忌仍按北京的${jin}。`;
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
    n.length ? `${z.length ? '也' : day}冲${n.map((h) => partnerLabel(h.name)).join('、')}（属${chong}）：当天留意即可` : '',
  ].filter(Boolean).join('；')}。`; // 第八轮 T3.3：不说「不影响日子的等级」
};
/** 彭祖百忌先说白话（第六轮 H-35：「未不服药，毒气入肠」先入眼吓人）。 */
const pengzuShort = (gz: string) => `${gz[0]}日、${gz[1]}日各有一句老忌讳`; // 未日服药那句展开里有「服药请遵医嘱」，标题不再说一遍
/** 「今天不冲 X」的 X（第六轮 B-09：今日页、选日子页当天黄历同一说法）：只一个人写称呼（属X），一个人没起称呼是「你（属X）」；几个人写「你和家里人」或「『套名』的人」。 */
export function noChongWho(jia: Jia): string {
  const ppl = familyGz(jia, ymd(new Date()));
  const who = setWho(jia);
  // fix16 A08（k23、w9）、D-02、D-01：一个人的套（带了孩子、长辈）写「蔡小姐和家里人」，不写成「蔡小姐的人」；几个人的套照 B-09 写「『套名』的人」
  // 第八轮 D6（x13、x1）：几个人的套不说「『我们家』的人」（套名当人名），说「家里人」
  return ppl.length === 1 ? `${ppl[0][0]}（属${animalOf(ppl[0][1])}）` : who === '你' || jia.single ? `${who}和家里人` : '家里人';
}
/** 宜栏里按你家标「不太合适」的几项（第六轮 H-30：节日聚餐、拜神不标；H-31：理发、看病这类一个人的事，家里不止一个人时不按全家标）。 */
const PERSONAL_LABELS = new Set(['理发剃头', '洗头沐浴', '求医就诊', '应试赴考', '入学拜师']);
const FEST_SOFT = new Set(['宴客开席', '祭祀拜神']);
function mineLess(f: AlmanacLeafData, mine: AlmanacLeafData, jia: Jia, fest: boolean, fine?: (label: string) => boolean): string[] {
  const many = familyGz(jia, ymd(new Date())).length > 1;
  return mineDiff(f, mine).less.filter((x) => !(fest && FEST_SOFT.has(x)) && !(many && PERSONAL_LABELS.has(x)) && !fine?.(x));
}

/** 免费用户看到的锁：说明会员能看什么。 */
/** 会员锁。不给 action 时按钮是「开通会员」，打开账号页（未登录先登录）。 */
export function AlmanacLock({ title, text, action = { label: '开通会员', onClick: () => openAccount('join') } }: { title: string; text: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="alm-lock">
      <p className="alm-lock-title"><span className="alm-lock-badge">会员</span>{tidy(title)}</p>{/* 徽标不交给 tidy：tidy 的不断行 span 也被徽标样式选中，「还能看」画成黑块（走查 2026-12-20） */}
      {/* 改版：「；」分开的几样做成勾选清单，最后一句（免费照常有的）另起小字；原文一字不改 */}
      {(() => {
        const [body, ...tail] = text.split('。').filter(Boolean);
        const items = body.split('；');
        return items.length < 2 ? <p className="alm-lock-text">{tidy(text)}</p> : (
          <>
            <ul className="alm-lock-list">{items.map((t) => <li key={t}><span>{tidy(t)}</span></li>)}</ul>{/* li 是两栏网格，tidy 返回几段，包一层才不被拆进各格 */}
            {tail.length > 0 && <p className="alm-lock-text">{tidy(`${tail.join('。')}。`)}</p>}
          </>
        );
      })()}
      <p className="alm-lock-price">{tidy(priceLine(localRegion()))}</p>
      {action && <button type="button" onClick={action.onClick}>{action.label}</button>}
    </div>
  );
}

/** 海外等级和北京不同的那天（第七轮 C1）：说一句，旁边就给「改按北京时间」的开关（与 WhereLine 同一个开关）。 */
export function TzDiffNote({ text, lead = '' }: { text: string; lead?: string }) {
  if (!text) return null;
  return (
    <p className="alm-why-note zl-local">
      {lead}{text}。
      <button type="button" className="zl-where" onClick={() => { if (setWhereCn(true)) location.reload(); else alert('未能保存，仍用原时区。请检查本机存储设置。'); }}>在国内办事？改按北京时间<span className="go" aria-hidden="true"> ›</span></button>
    </p>
  );
}
/** 人在海外：时辰按哪里的钟点排（第六轮回归 O-02）。切换后整页重开，时辰、交节前后都重算。D-0024 第 25 点：改的是当前这一套「我家」。 */
const zones = cityZones();
export function ZoneSelect() {
  const [error, setError] = useState(false);
  const current = chosenZone();
  // 不同浏览器列出的 IANA 别名可能不同，要保留已保存的有效值。
  // 第八轮 D11：和「跟随设备」同一处的不再列第二次（吉隆坡出现两次）；已存的不在常用表里的照留一项
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const list = zones.filter((zone) => zone !== device || zone === current);
  const options = current && !zones.includes(current) ? [current, ...list] : list;
  return <label className="work-zone">办事地时区
    <select aria-label="办事地时区" value={current ?? ''} onChange={e => {
      if (setZone(e.target.value)) location.reload();
      else setError(true);
    }}>
      <option value="">跟随设备（{cityName(Intl.DateTimeFormat().resolvedOptions().timeZone || '本地')}）</option>
      {options.map(zone => <option key={zone} value={zone}>{zones.includes(zone) ? cityName(zone) : '已选的时区'}</option>)}
    </select>
    {error && <span role="alert">未能保存，仍用原时区。请检查本机存储设置。</span>}
  </label>;
}
export function WhereLine() {
  const cn = whereCn();
  const zone = chosenZone();
  const [store] = useJiaStore();
  const set = store.sets.length > 1 ? `「${store.sets[store.cur]?.name}」这一套：` : '';
  return (
    <p className="zl-local zl-whereline">
      {set}{cn ? '几点几分按办事地（北京时间）排，交节前后也按北京时间算。' : zone ? `时辰和交节按${cityName(zone)}时间排。` : '时辰按手机所在地的钟点排。'}
      <button type="button" className="zl-where" onClick={() => { if (setWhereCn(!cn)) location.reload(); else alert('未能保存，仍用原时区。请检查本机存储设置。'); }}>{cn ? '改按当地钟点 ›' : '在国内办事？改按北京时间 ›'}</button>
    </p>
  );
}

// ---------------------------------------------------------------- 十二时辰（今日页与选日子共用）

const verdictClass = (v: string) => (v === '大凶' ? 'is-xiong is-daxiong' : v === '凶' ? 'is-xiong' : v === '平' ? 'is-ping' : v === '次吉' ? 'is-mixed' : 'is-ji');

/** 十二时辰综合吉凶格：一眼看哪个时辰好。now：当前时辰的地支（今日页看今天时标「现在」，第三轮 H-08）。 */
/** 整个时辰都在交节前（仍属上个月，不能用）；跨交节的只前一段不能用。 */
const preOff = (h: ZiliaoHour) => jieTag(h) === '交节前，按上月';
/** off：盘上标吉、这件事另有忌不推荐的时辰（fix15 T3：婚嫁逢孤辰寡宿的未时，盘上写「吉」、文字说不能用，两处对不上）。 */
/** chong：冲到我家主事的人的时辰（第八轮 D4，今日页传）：格子标「冲某」、不着绿色，和下面「避开」栏、好时辰一句对上。 */
export function HourClock({ hours, caption, now, off, chong }: { hours: ZiliaoHour[]; caption: ReactNode; now?: string; off?: Set<string>; chong?: Map<string, string> }) {
  return (
    <>
      <p className="zl-cap">{tidy(caption)}</p>
      <ol className="zl-clock" aria-label="十二时辰吉凶">
        {hours.map((h) => (
          <li key={h.zhi} data-lv={h.verdict} className={`${verdictClass(h.verdict)}${h.zhi === now ? ' is-now' : ''}${jieTag(h) ? ' is-pre' : ''}${preOff(h) || chong?.has(h.zhi) ? ' is-off' : ''}`} aria-current={h.zhi === now ? 'time' : undefined}>
            {h.zhi === now && <i className="zl-now">现在</i>}
            {/* 第五轮 A-20：交节前的时辰标出来（按上个月，不进推荐），免得只看到「大吉」 */}
            {h.zhi !== now && jieTag(h) && <i className="zl-now is-pre" aria-hidden="true">{preOff(h) ? '交节前' : chong?.has(h.zhi) ? `冲${chong.get(h.zhi)}` : off?.has(h.zhi) ? '不推荐' : /凶/.test(h.verdict) ? '跨交节' : <><span className="nobr">{jieClock(h)?.at ?? '交节'}</span>{' '}<span className="nobr">后可用</span></> /* 走查 2026-12-20：窄格里折成「22:10／后可用」两行，不溢出；第九轮 RF5：钟点后留空格 */}</i>}
            {h.zhi !== now && !jieTag(h) && (chong?.has(h.zhi) || off?.has(h.zhi)) && <i className="zl-now is-pre" aria-hidden="true">{chong?.has(h.zhi) ? `冲${chong.get(h.zhi)}` : '不推荐'}</i>}
            <b>{tidy([h.zhi, "时"])}</b>
            {/* 第六轮 C-19：交节当天的子时是前一天 23 点起 */}
            <span>{jieTag(h) && h.zhi === '子' ? <>前一天<br />23–1</> /* 一行装不下格子，压到丑时上 */ : h.range.replace(/ ?点/, '')}</span>
            {/* 第六轮 C-20 原写「不用」；第八轮 F20（创始人选 B）：交节前的格子写按上个月重判出来的等级（服务器已按旧月算），仍灰着、不进推荐 */}
            {/* 第九轮 D4（w1-B2）：冲到家里人的时辰格里不再写「大吉」，写「避开」 */}
            <em>{chong?.has(h.zhi) && !/凶/.test(h.verdict) ? '避开' : h.verdict}</em>
            {/* 第九轮 U6（x11-B3）：上面的小签只给眼睛看，读屏、复制在本格最后读「（冲你）」，不再像是上一格的 */}
            {h.zhi !== now && (jieTag(h) || chong?.has(h.zhi) || off?.has(h.zhi)) && <span className="sr">（{jieTag(h) ? (preOff(h) ? '交节前' : chong?.has(h.zhi) ? `冲${chong.get(h.zhi)}` : off?.has(h.zhi) ? '不推荐' : /凶/.test(h.verdict) ? '跨交节' : `${jieClock(h)?.at ?? '交节'} 后可用`) : chong?.has(h.zhi) ? `冲${chong.get(h.zhi)}` : '不推荐'}）</span>}
          </li>
        ))}
      </ol>
      {/* 第四轮 O-10：时辰几点是当地钟点 */}
      {/* 第六轮 D-0023 第 14 点（O-02）：「当地」一律指手机所在地；海外替国内的家人办事，按北京时间对着办 */}
      {/* 第六轮回归 O-02（D-0023 第 14 点）：人在海外，可选办事地；选了国内，时辰、交节前后都按北京时间排，写「办事地（北京时间）」 */}
      {(overseas() || chosenZone()) && <WhereLine />}
      <details className="zone-settings"><summary><span>{tidy(overseas() || chosenZone() ? '更换办事地时区' : '人在海外？换办事地时区' /* 2026-12-16 小白通读：国内用户不用管，先说是给谁的 */)}</span></summary><ZoneSelect /></details>
    </>
  );
}

/**
 * 逐时说明：每个时辰先一句白话结论（hourSay）；黄黑道、各书宜忌、吉神凶神、别家说法收进「看依据」
 * （第二轮试用 n1、n2、u4：每个时辰 5–10 行，读到午时就放弃了）。
 */
/** name：「你家」项写明是谁（第四轮 C-09；选日子传，今日页没有「我家」不传）。 */
/** rec：推荐的几个时辰（第二次回归 C-15：推荐了就不再写「介意的可避开」）。 */
export function HourList({ hours, name, ppl, shop, rec }: { hours: ZiliaoHour[]; name?: XzName; ppl?: HourPeople; shop?: string; rec?: Set<string> }) {
  const [jia] = useJia();
  return (
    <ol className="zl-hours">
      {hours.map((h) => {
        const more = [...new Set([...h.ref, ...h.other].map(say))].filter((x) => x && !/^(值时的星宿|这个时辰轮到的九星)：|别的书不认|《协纪辨方书》不取/.test(x)); // say 清空的（同名目的另一种推法）不列；2026-12-17：只报星名、别的书都不认的也不列
        return (
          <li key={h.zhi}>
            <p className="zl-hhead">
              <b>{tidy([h.zhi, "时"])}</b>
              <span>{jieTag(h) && h.zhi === '子' ? '前一天 23–1 点' : h.range}</span>
              {/* D-0021 第 6 点（C-12）：交节前的时辰标出来 */}
              {jieTag(h) && <small>{tidy(preOff(h) ? '交节前' : jieTag(h)) /* 走查 2026-12-20 C1：「按上月」由下面正文说，标题不重复 */}</small>}
              {/* 第六轮回归 C-20：整个在交节前的仍属上个月，不写「大吉」 */}
              <em className={verdictClass(preOff(h) ? '平' : h.verdict)}>{preOff(h) ? '不用' : h.verdict}</em>
            </p>
            <p className="zl-say">{tidy([<b>{tidy(hourLead(h).replace(/^交节前(?=按上个月算)/, ''))}</b>, "：", tidy(hourWhy(h, name, ppl, shop, !!rec?.has(h.zhi)))])}</p>
            <details className="zl-hmore">
              <summary>看依据</summary>
              <p className="zl-yi">{tidy(`${h.dao}：${h.yi}`)}</p>
              {(h.good.length > 0 || h.bad.length > 0 || h.notes.length > 0) && (
                <ul className="zl-marks">{/* 走查 2026-12-20：标签和正文各占一格；原来正文被 tidy 拆成几块，句尾那块掉到下一行顶到标签下面 */}
                  {/* 第六轮回归 C-04：白话相同的只列一次；C 新发现：已写明是谁的不再冠「你家：」 */}
                  {[...new Set(h.good.map((x) => say(markText(x, jia.single, name))))].map((x, i) => <li key={i} className="is-ji"><i>吉</i><span>{tidy(x)}</span></li>)}
                  {[...new Set(h.bad.map((x) => say(markText(x, jia.single, name))))].map((x, i) => <li key={i} className="is-xiong"><i>凶</i><span>{tidy(x)}</span></li>)}
                  {[...new Set(h.notes.filter((x) => !(/^交节注意：/.test(x) && jieTag(h)) && !(/^时刑注意：/.test(x) && h.bad.some((b) => b.startsWith('时刑')))) /* 2026-12-17：上面标签、「凶」一行已说 */.map(say))].map((x, i) => <li key={i} className="is-notice"><i>注意</i><span>{tidy(pplText(x.replace(/^[^：]*注意：/, ''), ppl, shop))}</span></li>)}
                </ul>
              )}
              {/* 只作参考、不算进去的再折一层，不和算进去的依据混在一起（第三轮 C-15，y1、n1） */}
              {more.length > 0 && (
                <details className="zl-hmore">
                  <summary>{tidy("别的书还说")}</summary>
                  <ul className="zl-more">{more.map((x, i) => <li key={i}>{tidy(x)}</li>)}</ul>
                </details>
              )}
            </details>
          </li>
        );
      })}
    </ol>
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
export const urgentRank = {
  tag: '优先考虑',
  text: (d: AlmanacJudgedData) => `离今天近、能用的一天（「${tierOf(d)}」；有别的日子可选时，已避开冲过世的人的日子，逢俗忌的让给一样好的日子）`,
};

/** 通用那句去掉「考试」（考试页已先说照常去考，回归 rg2 N2）：「理发、考试这天不宜」→「理发这天不宜」，只剩考试的整段去掉。 */
export const noKao = (t: string) => t.replace(/、考试|考试、/g, '').replace(/；?考试(?:(?:这天)?也?不宜|白天没有能用的时辰)[^；。]*/g, '');
/** 「怎么比出来的」只说和这件事有关的几句（2026-12-18：原来 117 件事一字不差同一大段，理发页也讲孕妇安床、出行搬家逢往亡）。 */
const WG_TAIL = /出行、搬家碰上古书说忌出远门、忌搬家的日子（往亡、气往亡）或忌远行回家、搬家的日子（归忌），嫁娶碰上往亡、气往亡的，已直接降一等。$/;
export const rankRuleFor = (t: string, label: string) => t
  .replace('这件事一般办的时段里一个能用的时辰都没有的（不限交节当天），最多算「平」，不当最好的一天，也不列进「可考虑」。', '当天办这件事的时段里一个好时辰都没有的，不算好日子，也不列进「可考虑」。')
  .replace('；家有孕妇的，这个月胎神在床的安床。', /安床/.test(label) ? '；家有孕妇的，这个月胎神在床的安床。' : '。')
  // 走查 2026-12-20：搬家页不列嫁娶忌、丧事忌，婚嫁页不列丧事忌
  .replace('、闽台通书另列的嫁娶忌', /婚嫁|嫁娶/.test(label) ? '、闽台通书另列的嫁娶忌' : '')
  .replace('，丧事逢辰日、寅日', /安葬|破土|成服|入殓|出殡|移柩|丧|拾骨|立碑|安灵/.test(label) ? '，丧事逢辰日、寅日' : '')
  .replace(WG_TAIL, /出行/.test(label) ? '出行碰上往亡、气往亡、归忌的日子算差一些。' : /搬家|入宅/.test(label) ? '搬家碰上往亡、气往亡、归忌的日子算差一些。' : /婚嫁|嫁娶/.test(label) ? '嫁娶碰上往亡、气往亡的日子算差一些。' : ''); // 第八轮 T3：不说「已算」
export function RankCard({ rank, label, scope, onPick, owners, single, say = (s) => s, foldWorst, gentle, jiaWord, heed, near }: { rank: ReturnType<typeof rankMonth>; label: string; scope: string; onPick: (date: string) => void; owners?: Record<string, string>; single?: boolean; say?: (s: string, date: string) => string; foldWorst?: boolean; gentle?: boolean; jiaWord?: string; heed?: (d: AlmanacJudgedData) => string[]; near?: { tag: string; text: (d: AlmanacJudgedData) => string } }) {
  // 第二次回归 F 新 1：卡上第一句已说的降等原因，「要留意」不再说一遍
  const heedOf = (d: AlmanacJudgedData) => [bestCaution(d, { owners, single, said: bestWhy(d, { owners, single, jiaWord }) }), ...(heed?.(d) ?? [])].filter(Boolean).join('；');
  if (!rank.best.length && !rank.worst.length) return null;
  // 第八轮 R8（n2、w10、x8，D-0024 第 16 点只排后）：农历七月（鬼月）的日子等级照标，但不叫「最吉」「本月最好」，卡头写「可考虑」
  // 第九轮 X9（n4-B4、w7-T3）：赤狗日同鬼月写「可考虑」（先后不变，跨档让开归待定 Q1）
  // D-0037 Q1：喜事逢初一、赤狗、元宵、除夕（zonghe.jump）还排第一的，是没有低一档、又不逢俗忌的日子——同样叫「可考虑」并说正逢什么
  const chigou = (d: AlmanacJudgedData) => d.cautions.some((x) => x.startsWith('民间习俗：正月初三')) || !!d.zonghe?.jump?.length;
  const ghost = (kind: 'best' | 'worst', days: AlmanacJudgedData[]) => kind === 'best' && !rank.byDate && tierOf(days[0]) !== '平' && (guiyueDay(days[0].cautions) || chigou(days[0]));
  const row = (kind: 'best' | 'worst', days: AlmanacJudgedData[], inFold = false) =>
    days.length > 0 && (
      // 「平」的相对最好用中性样式，不包装成好日子（第三轮 F-11）
      <div className={`alm-rank-row is-${kind}${kind === 'best' && tierOf(days[0]) === '平' ? ' is-flat' : ''}`}>
        {/* 2026-12-17：折叠标题已说「这个月最该避开的一天」，只有一天时卡里不再说一遍 */}
        {!(inFold && days.length === 1) && <p className="alm-rank-head">
          {/* 第五轮 F-87、F-97：两个月内的不叫「本月」；第五轮 F-72（D-0022）：按等级叫，上吉「最吉」、次吉「本月最好」，第六轮 A-32 未改（维持） */}
          {/* 1.26.0（D-0022 第 12 点）：丧事按离今天最近的可用日子排 */}
          {/* 第六轮 F-19：标签和后面的句子隔开（读屏、复制时不黏成「最吉2」「本月最好本月办」）；F-72：标签按等级叫，点开说明里写清 */}
          <i>{kind === 'best' && rank.byDate ? near?.tag ?? '最近能用' : ghost(kind, days) ? '可考虑' : kind === 'best' ? (tierOf(days[0]) === '平' ? '相对好一点' : tierOf(days[0]) === '上吉' ? '最吉' : scope === '本月' ? '本月最好' : '最好') : gentle ? '请避开' : '最凶'}<span style={{ fontSize: 0 }}>：</span></i>{/* 第九轮 J5（y4-T5 等）：冒号并进标签、留在行内（.sr 是绝对定位，复制、读出来单独成一行） */}{/* 冒号留给读屏、复制；眼睛看标签本身已隔开，不再空一格再冒号 */}
          {tidy([`${kind === 'best' && !rank.byDate && tierOf(days[0]) === '次吉' && scope === '本月' && days.length === 1 && !ghost(kind, days) ? '' : scope}办「${label}」`, ghost(kind, days) ? `等级最好的${days.length > 1 ? `并列 ${days.length} 天` : '一天'}，但正逢${guiyueDay(days[0].cautions) ? '农历七月（鬼月）' : `${jumpName(days[0]) || '正月初三赤狗日'}（民间多不办喜事；没有不逢俗忌的低一档日子）`}` : kind === 'best' && rank.byDate ? near?.text(days[0]) ?? `离今天最近、能用的一天（${gentle ? '丧事不能等，' : ''}按日子先后排；等级是「${tierOf(days[0])}」）` : days.length > 1 ? `并列 ${days.length} 天` : kind === 'best' ? (tierOf(days[0]) === '平' ? (rank.skipped ? `能用的一天（只是「平」）；${rank.skipped}` /* 回归 rg2 y2-T2：标签已带冒号，不再冒号连冒号 */ : gentle ? '能用的一天（只是「平」，可以和师傅商量）' : <span className="alm-nw">能用的一天（平）</span> /* 复审 g2-15：390 宽断成「能用的／一天」，整块不拆、括号缩短 */ /* 走查 2026-12-20：出行这类「日子定了照常办」月历上方已说，卡头不说第二遍 */ /* 2026-12-17：卡上下一句就说哪几部书不赞成，这里不再说「说法不一」 */) : tierOf(days[0]) === '上吉' ? '最好的一天' : (rank.skipped ? `最好的一天；${rank.skipped}，这天在「次吉」里排第一` /* 回归 rg2 y2-T2（测试锁定） */ : '最合适的一天（没有上吉，这天在次吉里排第一）' /* 走查 2026-12-20：标签已写「本月最好」，不再说第二个「最好」，也不混用「这段时间」 */)) : gentle ? '古书都不赞成的一天' : '最该避开的一天'], 4)}{/* 走查 2026-12-20：前半句一起交给 tidy，句尾「最好的一天」不再在 320 宽剩一个「天」 */}
        </p>}
        {days.map((d) => (
          <button key={d.date} type="button" onClick={() => onPick(d.date)}>
            <b>{tidy(md(d.date))}</b>
            <span>{sayPage(say(kind === 'best' ? bestWhy(d, { owners, single, jiaWord }) : worstWhy(d), d.date))}</span>
            {/* 好处在前，最重的一条留意在后（第三轮 A-12）；分享图仍只放好话 */}
            {/* 第六轮 F-17：同级里书少的为什么排前，一句话写在卡上 */}
            {kind === 'best' && rank.lead && <span className="alm-rank-lead">{sayPage(rank.lead)}。</span>}
            {kind === 'best' && heedOf(d) && <span className="alm-rank-heed">{tidyUser(`要留意：${sayPage(say(heedOf(d), d.date)).replace(/说不宜（(《[^》]+》)：([^（）]*)）/g, '说不宜，$1说$2') /* 复审 g2-38：括号里不再套书名号加冒号 */}。`) /* 走查 2026-12-20：原来没走 tidy，「7–9｜点」、书名在行尾被拆 */}</span>}
          </button>
        ))}
      </div>
    );
  return (
    <div className="alm-rank">
      {row('best', rank.best)}
      {rank.behind.length > 0 && (
        // 折起来，只露一行（第三轮 L-14）
        <details className="alm-rank-behind">
          <summary>{tidy(`${rank.byDate ? '另有' : '另外'} ${rank.behind.length} 天${rank.byDate ? '可考虑' : '为什么差一点'}`) /* 一整段字：弹性排版里「另有 」的空格会被吃掉 */}</summary>
          {/* 2026-12-17 第七批：原因一样的几天并成一行（原来「同为上吉，但……」一字不差列三遍） */}
          <ul>{[...rank.behind.reduce((m, b) => { const w = say(b.why, b.date); m.set(w, [...(m.get(w) ?? []), b.date]); return m; }, new Map<string, string[]>())].map(([w, ds]) => <li key={ds[0]}>{tidy([<b>{ds.map((d, k) => <Fragment key={d}>{k ? '、' : ''}<span className="alm-nw">{md(d)}</span></Fragment>)}</b>, ds.length > 1 ? w.replace(/这天/g, ds.length === 2 ? '这两天' : '这几天') : w])}</li>)}</ul>{/* 走查 2026-12-20：两个日期并一行不再说「这天」 */}
        </details>
      )}
      {rank.best.length > 0 && rank.worst.length > 0 && <hr className="alm-rank-sep" /> /* 复审 g2-49：没有候选时隐藏的 hr 成了第一个子元素，「最该避开」卡顶上去不掉那道线 */}
      {foldWorst && rank.worst.length > 0 ? (
        <details className="alm-rank-behind">
          <summary>{tidy([scope === '本月' ? '这个月' : <span className="alm-nw">{scope}</span>, '最该避开的一天'])}</summary>
          {row('worst', rank.worst, true)}
        </details>
      ) : (
        row('worst', rank.worst)
      )}
      <details className="alm-rank-rule">
        <summary>{tidy("这些日子是怎么比出来的")}</summary>
        <ul>{RANK_RULE.filter((t) => ((rank.byDate && gentle) || !t.startsWith('丧事')) && (!t.startsWith('婚嫁、订婚') || /婚嫁|嫁娶|订婚|纳采|入宅|搬家|入伙|开业|开张|宴客|满月|百日|安床|安灶/.test(label)) /* D-0037：跨档排后那条只在相关的事说 */) /* 2026-12-17：丧事那条只在丧事页说；第九轮 X8（w5-B1、m3-T1）：宝宝的事也按日子先后排，不出丧事这句 */.map((t) => <li key={t}>{tidy(rankRuleFor(t, label).replace('，丧事逢辰日、寅日', gentle ? '，丧事逢辰日、寅日' : '') /* 回归 rg2 w5-B1、m3-T1：不是丧事的页不说丧事俗忌 */.replace(/和你家出生年/, `和${single && jiaWord ? `${jiaWord}的` : '你家'}出生年` /* 第九轮 X8（w7-R2） */))}</li>)}</ul>
      </details>
    </div>
  );
}

/** 按需加载的那块没下载下来（断网、弱网）：说清楚，给「重试」（第三轮 M-05：整页白屏）。重试要重新载入页面，lazy 不会再下第二次。 */
// 分包连接一直挂起时，入口骨架已经移除，原有的加载失败处理也不会触发。
// 保留原请求，迟到的响应仍能直接打开。只有用户主动重试才刷新当前地址。
export function Opening({ name }: { name: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 10000);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <p className="alm-state" role="status">
      {slow ? <>打开{name}用时较长，可以继续等待或<button type="button" onClick={() => location.reload()}>刷新重试</button></> : tidy(`正在打开${name}…`)}
    </p>
  );
}

/** retry：重新取这一块（lazyRetry 给）；auto：断网时没取到的，现在已连上网就自动再取一次。 */
export function ChunkFailed({ retry, auto }: { retry: () => void; auto?: boolean }) {
  // 网络回来自动再试（第四轮 M-07：选日子会自动，推算、典籍要手点）
  useEffect(() => {
    if (auto && navigator.onLine) return retry();
    window.addEventListener('online', retry);
    // 第九轮 D6（v1-B2）：弱网（设备一直算「在线」）不会发 online，回到前台、每 20 秒也自动再试一次
    const vis = () => { if (document.visibilityState === 'visible' && navigator.onLine) retry(); };
    document.addEventListener('visibilitychange', vis);
    const t = setInterval(() => { if (navigator.onLine) retry(); }, 20_000);
    return () => { window.removeEventListener('online', retry); document.removeEventListener('visibilitychange', vis); clearInterval(t); };
  }, [retry, auto]);
  return (
    <p className="alm-state is-error" role="alert">
      这一页没打开：网络可能断了或太慢，连上网会自动再试。<button type="button" onClick={retry}>重试</button>
    </p>
  );
}

/**
 * 按需加载的栏目：没取到时显示 ChunkFailed；连上网或点「重试」只重新取这一块，不整页重载
 * （第五轮 M-19：原来连网就整页重载，和刚点的栏目抢，落回断网时那一页）。只是这一块没取到的，再取能成（Chromium、WebKit 实测）。
 */
const reload = () => location.reload();
/** preload：先在空闲时取好；取好以后直接画，不再经过 Suspense（第六轮 J-06：React 收起 Suspense 占位至少要 300ms，点进去仍先停在「正在打开…」）。 */
export function lazyRetry<P extends object>(load: () => Promise<ComponentType<P>>, name?: string) {
  // 预取、实际挂载和多个实例共享同一次请求。失败不缓存，重试只重取这个模块。
  let ready: ComponentType<P> | null = null;
  let pending: Promise<void> | undefined;
  const request = () => pending ??= load().then((c) => { ready = c; }).finally(() => { pending = undefined; });
  function useChunk(active = true) {
    const [attempt, again] = useReducer((n: number) => n + 1, 0);
    const [failed, setFailed] = useState<{ attempt: number; offline: boolean } | null>(null);
    const [, refresh] = useReducer((n: number) => n + 1, 0);
    const R = ready;
    // 已显示加载提示时，模块到达后直接更新。避免 Suspense 继续保留提示约 300ms。
    useLayoutEffect(() => {
      if (R || !active) return;
      let live = true;
      if (ready) refresh();
      else void request().then(() => { if (live) refresh(); }, () => {
        if (!live) return;
        const offline = !navigator.onLine;
        if (!offline && attempt) reload();
        setFailed({ attempt, offline });
      });
      return () => { live = false; };
    }, [R, attempt, active]);
    return {
      Component: R,
      error: failed?.attempt === attempt ? <ChunkFailed retry={again} auto={failed.offline} /> : null,
    };
  }
  function Retry(props: P) {
    const { Component: R, error } = useChunk();
    if (R) return <R {...props} />;
    return error ?? <Opening name={name ?? '页面'} />;
  }
  Retry.useChunk = useChunk;
  Retry.preload = () => ready ? Promise.resolve() : request().catch(() => {});
  return Retry;
}

/** 表单标签：「问题（提示）」拆成问题＋下一行小字提示，括号不要；以「必填」开头的提示标赭色 */
export const hint = (t: string) => {
  let i = t.indexOf('（');
  const end = t.endsWith('）');
  // 提示在结尾：从后往前找配对的「（」，称呼里的括号（「丈夫（爸爸）的生日（建议填）」）留在问题里
  if (end) for (let k = t.length - 1, d = 0; k >= 0; k--) if (t[k] === '）') d++; else if (t[k] === '（' && !--d) { i = k; break; }
  // 第九轮 D7（v5-T3）：「妻子（妈妈）的出生地」的括号是称呼，不是提示，不拆成「妻子」「妈妈的出生地」两截
  if (!end && i > 0 && t[t.indexOf('）', i) + 1] !== '：') return t;
  // 括号拆到第二行后就不要了：「（选填）：店铺……」→「选填：店铺……」
  const rest = end ? t.slice(i + 1, -1) : t.slice(i + 1).replace('）', '');
  return i <= 0 ? t : <>{t.slice(0, i)}<small className={`alm-jia-hint${rest.startsWith('必填') ? ' is-must' : ''}${rest.length <= 3 ? ' is-inline' : '' /* 设计复审 g3-A1：「选填」这类两三个字的跟在标签同一行，同一排的标签不再一高一低 */}`}>{tidy(rest)}</small></>;
};
