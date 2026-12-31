/**
 * 黄历从服务器取（迁自 Wengua_Meihua@1549c7c apps/mobile/src/services/almanac.ts）。
 * 撕页与月历免费、不用登录；选事择日与依据原文要会员，由服务器查会员资格（server/almanac.ts）。
 * 同一请求只问一次（按日期结果固定）；失败的不记，下次再问。
 *
 * 与原文件的差别：不直接依赖 Supabase 客户端；登录令牌由 setTokenProvider 接入（账号界面接入前，令牌为空，
 * 服务器按免费处理；本地开发用 HUANGLI_DEV_ENTITLEMENT 模拟会员）。另加 fetchEntitlement。
 */
import { deviceTimeZone } from './deviceZone';
import { backgroundDelay } from './startup';
import { holidayLine, isGuessYear, publishedHoliday, type HolidayRegion } from '../domain/holidayTables';
import { setCurWhere } from './jia';
import type { DonggongAnswer } from '../../server/donggong';
import { ROAD_ANY, roadIn } from '../domain/eventSay';
import type { BestBooks } from '../domain/booksSay';
import { RULESET_TAG, URGENT_SANG, WHERE_KEY, chosenZone, nowClock, pageEvent, setEventWhere, validZone, workOffset, coupleKey, zhuKey, type AlmanacBasisAnswer, type AlmanacCellData, type AlmanacEventAnswer, type AlmanacJudgedData, type AlmanacLeafData, type AlmanacShanAnswer, type AlmanacYearAnswer, type AlmanacZiliao, type Couple, type EntitlementAnswer, type EventId, type Zhu } from '../domain/almanacShared';
import type { ShareMore } from '../domain/calendarShare';

const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
export const apiBase = () => env.VITE_API_BASE ?? '';

/** 会员内容取不到的原因：不是会员，或还没登录。 */
export class AlmanacLocked extends Error {
  constructor(readonly reason: 'member' | 'sign-in') {
    super(reason);
  }
}

let tokenProvider: () => Promise<string | null> = async () => null;
/** 账号模块接入时调用（例如 Supabase 会话的 access_token）。 */
export function setTokenProvider(p: () => Promise<string | null>) {
  tokenProvider = p;
}
/** 当前登录令牌（「典籍」频道的会员内容也用它）。 */
export const currentToken = () => tokenProvider();

const cache = new Map<string, Promise<unknown>>();
// 日签和月历在同一规则下不变。同步读取复用请求已校验的结果，
// 避免切页时重新解析整份本地缓存。换地区、淘汰、失败都跟随原请求失效。
const publicResults = new WeakMap<Promise<unknown>, unknown>();
function readyPublic<T>(key: string): T | undefined {
  const request = cache.get(key);
  return request ? publicResults.get(request) as T | undefined : undefined;
}
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  let p = cache.get(key) as Promise<T> | undefined;
  if (!p) {
    const request = p = load();
    request.then(value => {
      if (key.startsWith('day:') || key.startsWith('month:')) publicResults.set(request, value);
    }, () => {
      // 旧请求可能在切换办事地清缓存后才失败，不能误删同一键的新请求。
      if (cache.get(key) === request) cache.delete(key);
    });
    cache.set(key, p);
    if (cache.size > 400) cache.delete(cache.keys().next().value!);
  }
  return p;
}

/** 可查的范围，越界提示各页同一句（第三轮 M-06）。 */
export const RANGE_TEXT = '可以查1901年2月19日到2099年12月31日。';
/** 设备说自己断网了。 */
const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
/**
 * 出错时给用户的一句话：日期超出可查范围（接口回 400）不说「连不上」（AI 用户 u5：像服务器坏了）；
 * 断网、弱网直说是网络的事（第三轮 M-02、M-03），连上网后页面会自动再取（common.tsx useRemote）。
 */
export const errText = (e: unknown, what: string) =>
  // 第六轮 M-17：服务器说「我家」资料不合法（坐山、生年干支对不上），直说去改，不说成没有这一天
  /almanac 400 zhu/.test(String((e as Error)?.message))
    ? `${what}查不到：这一套「我家」资料有误，请点开「我家」改正。`
    : /almanac 400/.test(String((e as Error)?.message))
    ? // 第五轮 M-10（w9）：400 也可能是没有这一天（2 月 30 日），不一律说超出范围
      `${what}查不到：可能没有这一天，或超出可查范围（${RANGE_TEXT.replace(/。$/, '')}）。`
    : offline()
      ? `网络断了，${what}暂时打不开；连上网会自动再试。`
      : `${what}暂时连不上，可能是网络不好，稍后再试。`;

/**
 * 第六轮 M-01：网络层偶发失败（WebKit「rewinding of the data stream」、复用了已断开的连接）先自动再取一次，再不行才报错；
 * 设备说断网了不重试；服务器答了错（4xx、500）不重试。
 * 半路上闪了一下的（502、503、504、Cloudflare 的 52x）也再取一次：只因这一下，会员会被说成「先按免费的算」。这里都是只读的请求，多取一次不会多做一件事。
 */
const blip = (status: number) => (status >= 502 && status <= 504) || (status >= 520 && status <= 527);
export async function fetchAgain(url: string, init?: RequestInit): Promise<Response> {
  try {
    const res = await fetch(url, init);
    if (!blip(res.status) || offline()) return res;
    await new Promise((r) => setTimeout(r, 400));
    return init?.signal?.aborted ? res : await fetch(url, init).catch(() => res);
  } catch (e) {
    if (offline() || init?.signal?.aborted) throw e;
    await new Promise((r) => setTimeout(r, 400));
    return fetch(url, init);
  }
}
/** 出错的答复：400 带上服务器说的原因（如 zhu），其余只带状态码。 */
async function failOf(res: Response): Promise<Error> {
  const why = res.status === 400 ? ((await res.json().catch(() => null)) as { error?: string } | null)?.error : undefined;
  return new Error(`almanac ${res.status}${why ? ` ${why}` : ''}`);
}

/**
 * 读服务器的答复。空壳（{}、null、[]）当没取到，不往手机里存：存进去就坏了——
 * 网好了还是先读手机里那份，那天一直打不开，点「重试」也没用。
 */
export async function jsonOf<T>(res: Response): Promise<T> {
  const x: unknown = await res.json();
  if (!x || !Object.keys(x).length) throw new Error('almanac empty answer');
  return x as T;
}
/** 存着的、答来的是不是这一天的；不是的当没有。 */
const ofDay = <T extends { date: string }>(x: T | null | undefined, date: string) => (x?.date === date ? x : null);
function must<T>(x: T | null): T {
  if (!x) throw new Error('almanac wrong day');
  return x;
}

// AbortSignal 负责停止传输，独立的计时器负责让调用方结束等待（包括正文读取器忽略取消的情况）。
export async function boundedRead<T>(ms: number, read: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('calendar timeout'));
      controller.abort();
    }, ms);
  });
  try {
    return await Promise.race([read(controller.signal), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

// 只用于可重复读取的黄历数据。超时覆盖收响应头和读取 JSON 两段，避免一次挂起让
// once 中的所有后续请求一直等待。HTTP 错误保留原含义，断网、取消和失败的二次读取不再重试。
export async function readCalendar<T>(path: string, init: RequestInit = {}, alreadyTried = false): Promise<T> {
  for (let attempt = alreadyTried ? 1 : 0; ; attempt++) {
    let httpError = false;
    const read = async (signal: AbortSignal) => {
      const res = await fetch(apiBase() + path, {
        ...init, signal, ...(attempt ? { cache: 'reload' as const } : {}),
      });
      if (!res.ok) {
        httpError = !blip(res.status);
        throw await failOf(res);
      }
      return jsonOf<T>(res);
    };
    try {
      return await boundedRead(5000, read);
    } catch (error) {
      if (httpError || attempt || offline()) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 400));
    if (offline()) throw new Error('offline');
  }
}

async function getJSON<T>(path: string, auth?: string | null, priority?: RequestPriority): Promise<T> {
  if (!auth && path.startsWith('/api/almanac/ziliao?')) {
    return readCalendar<T>(path, { priority });
  }
  const res = await fetchAgain(`${apiBase()}${path}`, auth ? { headers: { Authorization: `Bearer ${auth}` } } : priority ? { priority } : undefined);
  if (!res.ok) throw await failOf(res);
  return jsonOf<T>(res);
}

// 存储格式未变也可能换了规则。按规则集隔离结果，沿用原有容量上限和登出清理。
// GET 日签与月历允许浏览器缓存一天，网址也必须区分规则集。
const rules = `rules=${encodeURIComponent(RULESET_TAG)}`;
const ruleKey = (key: string) => `${rules}|${key}`;
const LEAF_KEY = 'huangli.days.v2';
/** 今日页的时辰与资料也存几天，断网时今天照样能看（第三轮 M-02）。v 随 fetchZiliao 的格式号走。 */
const ZILIAO_V = 14; // 11：加纳音、吉神凶神、节俗（第三轮 H-05）；12：节俗、气候、胎神改写（第四轮）；13：海外当地已过交节的时辰按下个月（第六轮 O-01）；14：时辰依据区分交节前后
const ZILIAO_KEY = `huangli.ziliao.v${ZILIAO_V}`;
function kept<T>(key: string): Record<string, T> {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}
/** 按日期结果固定的东西存在这台设备上，按写入顺序保留最近 n 条，避免查询较早日期时把刚拿到的结果丢掉。 */
function keep<T>(key: string, date: string, x: T, n: number) {
  try {
    const all = { ...kept<T>(key) };
    // 覆写已有键不会改变对象枚举顺序。先移除再写，刷新过的结果才会排到最后。
    delete all[date];
    all[date] = x;
    const days = Object.keys(all).filter((k) => key === ZILIAO_KEY || k.startsWith(ruleKey(''))).slice(-n);
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(days.map((d) => [d, all[d]]))));
  } catch {
    /* only a convenience */
  }
}
/** 这台设备上存过的撕页立即给（按日期结果固定），只留最近十来天。 */
export function peekLeaf(date: string): AlmanacLeafData | null {
  const cached = readyPublic<AlmanacLeafData>(`day:${date}`) ?? storedLeaf(date);
  if (cached) return cached;
  const early = earlyDay(date);
  const value = early?.value;
  if (early?.snapshot) return validDay(value, date)?.leaf ?? null;
  // 入口已校验规则版本，这里仍须核对 URL、日期和结构，不能将错日或残缺数据用于复制。
  return value && typeof value === 'object' && 'ganzhi' in value && value.ganzhi && value.date === date &&
    Array.isArray(value.yi) && Array.isArray(value.ji) ? value : null;
}

/** 存过的里头离这天最近的一天：没网时今天的取不到，先给这一天。 */
export const keptNear = (date: string): string | undefined => Object.keys(kept(LEAF_KEY)).filter((k) => k.startsWith(ruleKey(''))).map((k) => k.slice(-10)).filter((d) => d !== date && storedLeaf(d))
  .sort((a, b) => Math.abs(Date.parse(a) - Date.parse(date)) - Math.abs(Date.parse(b) - Date.parse(date)))[0];
const storedLeaf = (date: string) => ofDay(kept<AlmanacLeafData>(LEAF_KEY)[ruleKey(date)], date);

// 已到达的官网快照首帧即可读。时辰、常看按确切时区匹配，未覆盖的时区仍从对应接口取。
type RegionDay = OftenAnswer & { z: AlmanacZiliao; extra?: Partial<Record<EventId, OftenAnswer['days'][number]['tiers'][number]>> };
type PublicDay = RegionDay & {
  date: string; rules: string; leaf: AlmanacLeafData; events: EventId[];
  local?: Record<string, Partial<RegionDay> & { offset: number }>;
  holidays?: Record<string, string>; terms?: string[];
};
type EarlyDay = { url: string; date: string; snapshot: boolean; fromFile?: boolean; data: Promise<PublicDay | AlmanacLeafData | null>; value?: PublicDay | AlmanacLeafData | null };
let firstDay: EarlyDay | undefined;
function earlyDay(date: string) {
  const boot = globalThis as { __huangliDay?: EarlyDay };
  if (boot.__huangliDay) {
    firstDay = boot.__huangliDay;
    delete boot.__huangliDay;
  }
  return firstDay?.date === date && firstDay.url === `${apiBase()}/api/almanac/day?d=${date}&${rules}` ? firstDay : undefined;
}

function validRegion(x: RegionDay, date: string) {
  return x.z?.date === date && Array.isArray(x.z.hours) && x.z.hours.length === 12 && Array.isArray(x.z.sections) &&
    Array.isArray(x.days) && x.days.length === 8 && x.days.every((d, i) => typeof d?.date === 'string' &&
      Date.parse(d.date) === Date.parse(date) + i * 86400000 && Array.isArray(d.tiers));
}
function validDay(x: PublicDay | AlmanacLeafData | null | undefined, date: string) {
  return x && typeof x === 'object' && 'rules' in x && x.rules === RULESET_TAG && x.date === date && x.leaf?.date === date &&
    !!x.leaf.ganzhi && Array.isArray(x.leaf.yi) && Array.isArray(x.leaf.ji) && Array.isArray(x.events) && validRegion(x, date) ? x : null;
}
function peekDay(date: string) {
  const early = earlyDay(date);
  return early?.snapshot ? validDay(early.value, date) : null;
}
async function publicDay(date: string) {
  const early = earlyDay(date);
  return early?.snapshot ? validDay(await early.data, date) : null;
}
function forRegion(x: PublicDay | null, zone: string | null, offset: number) {
  if (!x) return null;
  if (!zone) return offset === 480 ? x : null;
  const patch = x.local?.[zone];
  if (!patch || patch.offset !== offset) return null;
  const r = { ...x, ...patch };
  return validRegion(r, x.date) ? r : null;
}
export function peekHoliday(date: string, region: HolidayRegion) {
  const line = peekDay(date)?.holidays?.[region];
  if (typeof line === 'string') return line;
  // 今日与月历共享已公布的安排。仅未公布且需要农历推算时，才让今日页取完整计算库。
  // 空串表示已核对、这天没有假日。undefined 表示还需查询。
  if ((region === 'cn' || region === 'hk') && isGuessYear(Number(date.slice(0, 4)), region)) return undefined;
  const h = publishedHoliday(date, region);
  return h ? holidayLine(h, region) : '';
}
function validTerms(t: unknown): t is string[] {
  return Array.isArray(t) && t.length === 3 && t.every(x => typeof x === 'string');
}
const noTerms = ['', '', ''];
export function peekTerms(date: string) {
  // 精简日签和省流量入口无需为了判断今天、明天是否交节而下载整个历法库。
  // 日期按公历日序索引，不能用当地午夜相减（夏令时会相差一小时）。
  const table = (globalThis as { __huangliTerms?: { rules: string; start: number; days: unknown[] } }).__huangliTerms;
  if (table?.rules === RULESET_TAG && Number.isInteger(table.start) && Array.isArray(table.days)) {
    const row = table.days[Date.parse(date) / 86400000 - table.start];
    if (row === 0) return noTerms;
    if (validTerms(row)) return row;
  }
  const t = peekDay(date)?.terms;
  return validTerms(t) ? t : null;
}

export const fetchLeaf = (date: string, priority: RequestPriority = 'high') => {
  // 第七轮 C1（x18）：撕页宜忌照书按北京日期，不随时区变（海外按当地钟点的等级只在选日子、常看里）
  return once(`day:${date}`, async () => {
    const hit = storedLeaf(date);
    if (hit) return hit;
    const path = `/api/almanac/day?d=${date}&${rules}`;
    const early = earlyDay(date);
    const data = !early ? null : early.snapshot ? (await publicDay(date))?.leaf : await early.data;
    // 静态文件和单日接口是两条路径。文件未命中不能耗掉接口的网络重试机会。
    // 如果入口已经请求过接口，只补一次。HTTP 错误及离线仍交给用户手动重试。
    const triedDay = !!early && !early.snapshot;
    if (triedDay && firstDay === early) firstDay = undefined;
    const leaf = data && typeof data === 'object' && 'ganzhi' in data && data.date === date
      ? data : must(ofDay(await readCalendar<AlmanacLeafData>(path, { priority }, triedDay && !early?.fromFile), date));
    keep(LEAF_KEY, ruleKey(date), leaf, 12);
    return leaf;
  });
};
/** v：答复格式改了就加一，免得浏览器拿到缓存里的旧格式（接口按日缓存一天）。存过的先给。 */
/**
 * 设备在这一天的时区（东经为正的分钟数）；东八区给 null（第五轮 O-03：海外的时辰按当地钟点，交节前后按同一时刻比，服务器据此换算）。
 * 按那一天中午取，夏令时跟着日子走。
 */
/**
 * 办事地（第六轮回归 O-02，D-0023 第 14 点）：人在海外、替国内的家里人挑的，可选「按北京时间排」——时辰、交节前后都按北京算，
 * 页面写「办事地（北京时间）」；不选就按手机所在地（当地）的钟点。记在本机。
 */
export const whereCn = () => chosenZone() === 'Asia/Shanghai';
export const setWhereCn = (v: boolean) => setZone(v ? 'Asia/Shanghai' : '');
export function setZone(zone: string) {
  if (zone && !validZone(zone)) return false;
  // 在选日子里换了时区：这件事原来单选的不再盖着它
  if (pageEvent()) setEventWhere([pageEvent()], null);
  const saved = setCurWhere(zone === 'Asia/Shanghai' ? 'cn' : zone || 'local');
  if (saved === false) return false;
  if (saved === null) try {
    if (zone) localStorage.setItem(WHERE_KEY, zone === 'Asia/Shanghai' ? 'cn' : zone);
    else localStorage.removeItem(WHERE_KEY);
  } catch { return false; }
  cache.clear();
  return true;
}
export const tzOf = (date: string): number | null => {
  const offset = workOffset(date);
  return offset === 480 ? null : offset;
};
export const tzName = (date: string): string | null => zoneName(date, chosenZone());
/** 这件事按哪里的钟点（第十一轮 r12-3）：单给它选过办事地的照它，没有就跟着全部走。 */
const zoneOfEvent = (e: string, date: string) => zoneName(date, chosenZone(e));
const zoneName = (date: string, zone: string | undefined): string | null => {
  if (zone) return zone === 'Asia/Shanghai' ? null : zone;
  const y = date.slice(0, 4);
  if ([date.length === 7 ? `${date}-15` : date, `${y}-01-15`, `${y}-07-15`].every((d) => new Date(`${d}T12:00:00`).getTimezoneOffset() === -480)) return null;
  return deviceTimeZone();
};
const tzBody = (date: string) => { const tzn = tzName(date); return tzn ? { tzn } : {}; };
const ziliaoKey = (date: string, tz: number | null) => tz === null ? date : `${date}@${tz}`;
export const peekZiliao = (date: string) => {
  const offset = tzOf(date);
  const hit = ofDay(kept<AlmanacZiliao>(ZILIAO_KEY)[ziliaoKey(date, offset)], date);
  if (hit) return hit;
  const day = peekDay(date);
  return day ? forRegion(day, tzName(date), offset ?? 480)?.z ?? null : null;
};
export const fetchZiliao = (date: string, priority: RequestPriority = 'high') =>
  once(`ziliao:${date}@${tzOf(date) ?? ''}`, async () => {
    const tz = tzOf(date);
    const k = ziliaoKey(date, tz);
    const hit = ofDay(kept<AlmanacZiliao>(ZILIAO_KEY)[k], date);
    if (hit) return hit;
    const day = await publicDay(date);
    const initial = day ? forRegion(day, tzName(date), tz ?? 480)?.z : undefined;
    const z = initial ?? must(ofDay(await getJSON<AlmanacZiliao>(`/api/almanac/ziliao?d=${date}&v=${ZILIAO_V}${tz === null ? '' : `&tz=${tz}`}`, null, priority), date));
    keep(ZILIAO_KEY, k, z, 10);
    return z;
  });
/**
 * 联网时把往后几天的撕页与时辰先存下（每天约 1KB、6KB），明天断网打开也有今天的宜忌（第三轮 M-02，y4）。
 * 只在空闲时、联网时做，失败不管。
 */
/** more：撕页取到后顺手备的（按这位算的等级），翻过去不用先看通用的再变。 */
export function prefetchDays(dates: string[], more?: (leaf: AlmanacLeafData) => unknown) {
  const delay = backgroundDelay(400);
  if (delay === null || offline()) return;
  let cancelled = false;
  const run = async () => {
    for (const d of dates) {
      if (cancelled || offline()) break;
      const [leaf] = await Promise.allSettled([fetchLeaf(d, 'low'), fetchZiliao(d, 'low')]);
      if (leaf.status === 'fulfilled') await Promise.resolve(more?.(leaf.value)).catch(() => {});
    }
  };
  const timer = setTimeout(() => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(() => void run(), { timeout: 1500 });
    else void run();
  }, delay);
  return () => { cancelled = true; clearTimeout(timer); };
}
/**
 * 发给服务器的「我家」只留生年干支与坐山（第四轮 P-03：称呼 who 只给页面用，不随请求发出去，与「我家」说明一致）。
 */
export const zhuWire = (z?: Zhu): Zhu | undefined => {
  if (!z) return undefined;
  const w: Zhu = {};
  for (const k of ['gz', 'nv', 'shan', 'fen', 'wang', 'jian'] as const) if (z[k]) w[k] = z[k];
  if (z.one) w.one = z.one; // D-0036 第 3 条：一个人的那一套，服务器据此认单身（不再拿 gz 等于 nv 认）
  return Object.keys(w).length ? w : undefined;
};
/** 免费预告：本月几天好、最好的一天的日期与等级（第三轮 D-03；理由与时辰不给）；本月没有时，另给 12 个月里的天数与最近的月份。 */
/** 预告点了名的一天，连同要一起说的几样（server/almanac.ts DayMore）。books：每部书怎么说，只有一天有（D-0038 第 2 条）。 */
export interface TeaserDay { /** 出远门清早那段赶不上的，后面还能用的：「15–17 点、19–21 点」 */ hourTo?: string; /** 比它更近、一样是「平」，只因那天不上班没给 */ shut?: string; /** 最近的周末那天：更早的周末也好，只因他那天有事让开了 */ gone?: { date: string; tier: string }; /** 请客逢赤口日 */ ck?: true; /** 婚嫁：白天没有好钟点 */ nh?: true; /** 那就退到这一段 */ nhAt?: string; date: string; tier: string; late?: string; /** 挑几点：「9–11 点」；有 late 的不给 */ hour?: string; chong?: string; wg?: string[]; up?: true; ts?: string; tzDiff?: { bj: string; hours: string }; sn?: string; sj?: string; qm?: string; books?: BestBooks }
export interface Teaser { /** 婚嫁：头一行那天的好钟点都和新人不合，往后最近一天没这毛病的 */ hourOk?: { date: string; tier: string }; /** 头一个荐的逢杨公忌这类时，往后一个星期里不逢的那天（客户端补的，services/ahead.ts dodged） */ dodge?: TeaserDay; /** 他说的时间里没有能办的：离得最近的那天（server/almanac.ts） */ out?: TeaserDay | null; hrOut?: true; inHr?: string[]; /** 出行含春节的月份：年前、年后各最好的一天（D-0038 第 4 条）。 */ spring?: { before: { date: string; tier: string } | null; after: { date: string; tier: string } | null }; top: number; flat: number; part: '上旬' | '中旬' | '下旬' | null; best?: TeaserDay & { ties: number; before?: { date: string; why: string }[]; tsUp?: { date: string; tier: string }; soon?: number }; /** 等级最高里最早的好日子：结论卡第一行 */ lead?: TeaserDay; /** 比它早、或等级比它高，没推的那天（放假、冲他、那天有事） */ passed?: { date: string; tier: string }; /** 丧事：书上能用，只因白天的钟点冲主祭的人没列的那天 */ noHr?: { date: string; tier: string; late?: string; hit?: true }; near?: { date: string; tier: string; late?: string; hour?: string }; weekend?: TeaserDay; year?: { top: number; flat: number; first: string | null; firstTop?: string | null; /** 有好日子的月份（没有就是有「平」的），六个以内才给 */ months?: string[]; /** 翻着的那个月以后，头一个有好日子的月份（server/almanac.ts，盲审四 v04f-1） */ later?: string; /** 那个月里有上吉（不逢俗忌的） */ laterTop?: true; laterDay?: string; /** 最近的那一天（第十轮复测 p15-N3） */ near?: { date: string; tier: string; /** 白天好钟点都和新人不合 */ nh?: true; sj?: string; /** 正逢清明时，下一个好日子 */ qm?: string; /** 只有几点能用，同 best.late */ late?: string; hour?: string }; /** 比 near 早、因俗忌让开的头一个好日子（r11-B1） */ over?: { date: string; tier: string; sj: string; /** 白天好钟点都和新人不合 */ nh?: true; /** 同样让开的另几天 */ more?: { date: string; tier: string; sj: string }[] }; /** 等不及的：比 near 早、不好不坏的头一天（D-0042） */ wait?: TeaserDay; /** 往后最近能办的周末、上班日（第十一轮 p16-N7、r30-3） */ weekend?: TeaserDay; /** 十二个月一天都没有时，往后两年里最早能办的一天（r19-1）。 */ next?: { date: string; tier: string }; passed?: { date: string; tier: string }; office?: { date: string; tier: string; late?: string }; /** 出行：年前最好那天（r03-3） */ before?: { date: string; tier: string }; /** 翻到 near 那个月时第一行的那天 */ lead?: TeaserDay }; /** 头一行那天冲合伙人的，另给一天不冲的（r20-30-3） */ alt?: { date: string; tier: string; late?: string; hour?: string }; /** 没有上吉、次吉时一句原因 */ none?: string; /** 一天都没有时相对好一点的 */ least?: { date: string; tier: string }; /** 「可以考虑」的是哪几天（看病：全部） */ days?: { date: string; tier: string }[]; /** 最好那天不上班的：这个月最好的上班日 */ office?: { date: string; tier: string; late?: string }; day?: { date: string; tier: string }; sang?: string[] }
/** zhu：「我家」的生年干支与坐山，和会员同一套筛法（第三轮 D-01）；生日不上传。 */
/** preg：家有孕妇（第七轮 C12：安床按胎神排后、带胎神那一句）；due：预产期（D-0036 第 7 条：服务器按天判过没过预产期，和会员一致；只用不存）。 */
/** scope：now 只到这个月；year 只要往后 12 个月有几天、最近在哪个月（这个月没有时再取，第十一轮 p35-11：原来一起算，手机上要等 5 到 11 秒）。 */
export const fetchTeaser = (month: string, event: string, from: string, couple?: Couple, zhu?: Zhu, preg = false, due?: string, scope?: 'now' | 'year' | 'month', /** 只看工作日（领证）：按哪里的假日，x＝只看周末 */ wd?: string, /** 另给一个上班日（面试、签约）：同 wd 的写法 */ wo?: string, /** 不当「最好」「最近」的几天（goodDays.ts hairSkip）；生日不上传，只带日子 */ skip?: string[], /** 最晚哪天（ahead.ts bedSpan） */ to?: string, /** 正要换掉的那天：不列、不数 */ not?: string, /** 他说的时间（askSpan.ts bits）：要避开的、那一段、几点到几点 */ cut?: { off?: string; sp?: string; hr?: string; /** 1＝那一段说的是「某天以后」：里头没有的，只往后找 */ sa?: string }) => {
  const q = new URLSearchParams({ m: month, e: event, from, ...(scope ? { scope } : {}), ...(wd ? { wd } : {}), ...(wo ? { wo } : {}), ...(skip?.length ? { skip: skip.join() } : {}), ...(to ? { to } : {}), ...(not ? { not } : {}), ...cut });
  const now = nowClock();
  if (from === now.day && now.h) q.set('h', String(now.h)); // 过了的钟点不推荐
  if (URGENT_SANG.has(event as EventId)) q.set('td', now.day);
  if (preg) q.set('p', '1');
  if (preg && due) q.set('pd', due);
  // 只知道一方的只带这一方（1.25.0 F-44）
  if (couple?.bride) q.set('b', couple.bride);
  if (couple?.groom) q.set('g', couple.groom);
  // 第七轮 C14（k1）：新人生年干支也带上（会员按它看三合、六十女等升降等；原来免费少传，2/21 免费次吉、会员上吉）
  if (couple?.bride && couple.brideGz) q.set('bg', couple.brideGz);
  if (couple?.groom && couple.groomGz) q.set('gg', couple.groomGz);
  // 1.23.0（F-06）：没有公婆、女方父母在的勾选
  if (couple?.noWengGu) q.set('nw', '1');
  if (couple?.noFumu) q.set('nf', '1');
  for (const [k, v] of Object.entries(zhuWire(zhu) ?? {})) q.set(k, v);
  const tzn = tzName(month);
  if (tzn) q.set('tzn', tzn);
  // 第四轮 P-05：生年干支、坐山放在请求体里（POST），不进网址，免得留在服务器与 CDN 的访问日志
  return once(`teaser:${q.toString()}`, () => postFree<Teaser>('/api/almanac/teaser', Object.fromEntries(q)));
};
/**
 * 今日「常看的几件」「最近的好日子」（第六轮 D-0023 第 1 点）：这几件事从 date 起 n 天的等级，和选日子同一个判定（免费）。
 * items 的新人、我家由 services/pickArgs.ts 的 pickDefaults 给（与选日子页默认按的人一样）；生年干支、坐山放请求体，不进网址。
 */
export interface OftenItem { e: EventId; couple?: Couple; zhu?: Zhu }
export interface OftenAnswer { days: { date: string; tiers: { tier: string; none?: true; /** 好日子只有一两个时辰能用的那句（rank.ts onlyHours） */ only?: string; /** only 里最好的一段（rank.ts bestIn） */ best?: string; /** 好时辰到几点为止（decisive.ts goneToday） */ till?: number; wg?: string; tzDiff?: { bj: string; hours: string } }[] }[] }
/** 常看的等级按「哪天|哪件事、按谁、时区」逐条存在本机（fix15 T6，k22：断网时常看的等级全没了）；保留最近写入的一千来条。 */
const OFTEN_KEY = 'huangli.often.v1';
function oftenKeys(items: OftenItem[], zone: string | null) {
  const wire = items.map((x) => ({ e: x.e, ...(x.couple ? { couple: x.couple } : {}), ...(zhuWire(x.zhu) ? { zhu: zhuWire(x.zhu) } : {}) }));
  const sig = (d: string, i: number) => ruleKey(`${d}|${JSON.stringify([wire[i], zone ? { tzn: zone } : {}])}`);
  return { wire, sig };
}
/** 只在翻日时先显示缓存里完全匹配的这一天；不用它推断后几天。 */
export function peekOften(date: string, items: OftenItem[]) {
  const all = kept<OftenAnswer['days'][number]['tiers'][number]>(OFTEN_KEY);
  return items.map((x) => all[oftenKeys([x], zoneOfEvent(x.e, date)).sig(date, 0)]);
}
function fromSnapshot(x: PublicDay | null, wire: OftenItem[], n: number, zone: string | null, offset: number): OftenAnswer | null {
  if (!x || n < 1 || n > 8 || wire.some(item => item.zhu || item.couple)) return null;
  const r = forRegion(x, zone, offset);
  if (!r) return null;
  const days: OftenAnswer['days'] = [];
  for (const d of r.days.slice(0, n)) {
    const tiers: OftenAnswer['days'][number]['tiers'] = [];
    for (const { e } of wire) {
      const i = r.events.indexOf(e);
      const t = i >= 0 ? d.tiers[i] : n === 1 ? r.extra?.[e] : undefined;
      if (!t?.tier) return null;
      tiers.push(t);
    }
    days.push({ date: d.date, tiers });
  }
  return { days };
}
/** 某件事某一天为什么是这个等级（免费，D-0039）：只在要说原因时取。hour：最好的一段钟点，只给定好的日子提醒用（D-0040 第六节）。 */
const whyTier = (date: string, { e, couple, zhu }: OftenItem) => {
  const zone = zoneOfEvent(e, date);
  const now = nowClock(undefined, e);
  const body = { d: date, why: true, ...(date === now.day && now.h ? { h: now.h } : {}), ...(zone ? { tzn: zone } : {}), items: [{ e, ...(couple ? { couple } : {}), ...(zhuWire(zhu) ? { zhu: zhuWire(zhu) } : {}) }] };
  return once(`why:${JSON.stringify(body)}`, () => postFree<{ days: { tiers: { j?: AlmanacJudgedData; hour?: string; am?: string }[] }[] }>('/api/almanac/often', body).then((x) => x.days[0]?.tiers[0]));
};
export const fetchWhy = (date: string, item: OftenItem) => whyTier(date, item).then((x) => x?.j);
/** 婚礼那天上午哪几段不合适（decisive.ts amOff）。 */
export const fetchAm = (date: string, item: OftenItem) => whyTier(date, item).then((x) => x?.am ?? '');
export const fetchHour = (date: string, item: OftenItem): Promise<string> => whyTier(date, item).then(async (x) => (x?.hour?.endsWith(ROAD_ANY) ? roadIn(x.hour, await import('./homePlan').then((m) => m.roadAt(date))) : x?.hour ?? '')); // 出远门避开几点，照那天的时辰盘（32j-1）
export function peekPublicOften(date: string, n: number, items: OftenItem[]) {
  const x = peekDay(date);
  const zone = tzName(date);
  if (!x || items.some((y) => zoneOfEvent(y.e, date) !== zone)) return null;
  return fromSnapshot(x, oftenKeys(items, zone).wire, n, zone, workOffset(date));
}
export const fetchOften = async (date: string, n: number, items: OftenItem[]): Promise<OftenAnswer> => {
  const zones = items.map((x) => zoneOfEvent(x.e, date));
  const uniq = [...new Set(zones)];
  if (uniq.length < 2) return oftenIn(date, n, items, uniq.length ? uniq[0] : tzName(date));
  // 有的事单选了办事地：按时区分开取，再照原来的次序拼回去
  const parts = await Promise.all(uniq.map((z) => oftenIn(date, n, items.filter((_, i) => zones[i] === z), z)));
  const at = zones.map((z, i) => [uniq.indexOf(z), zones.slice(0, i).filter((y) => y === z).length] as const);
  return { days: parts[0].days.slice(0, Math.min(...parts.map((p) => p.days.length))).map((d, k) => ({ date: d.date, tiers: at.map(([p, i]) => parts[p].days[k].tiers[i]) })) };
};
/** 手机上存齐了的首帧就给；有的事单选了办事地，等 fetchOften 拼。 */
export function peekKeptOften(date: string, n: number, items: OftenItem[]): OftenAnswer | null {
  const zone = tzName(date), days = items.some((y) => zoneOfEvent(y.e, date) !== zone) ? [] : keptOften(date, n, oftenKeys(items, zone).sig, items.length);
  return n > 0 && days.length === n ? { days } : null;
}
/** 手机上存着的，从 date 起连着有的几天。 */
const keptOften = (date: string, n: number, sig: (d: string, i: number) => string, items: number): OftenAnswer['days'] => {
  const all = kept<OftenAnswer['days'][number]['tiers'][number]>(OFTEN_KEY), days: OftenAnswer['days'] = [];
  for (let k = 0; k < n; k++) {
    const d = new Date(`${date}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + k);
    const ds = d.toISOString().slice(0, 10), tiers = Array.from({ length: items }, (_, i) => all[sig(ds, i)]);
    if (!tiers.length || tiers.some((t) => !t)) break;
    days.push({ date: ds, tiers });
  }
  return days;
};
/** 这次打开以后问过服务器的（键同本机存的）。 */
const asked = new Set<string>();
// 等待响应时可能已经切换城市；写入和断网读取都用发起请求时的时区。
const oftenIn = (date: string, n: number, items: OftenItem[], zone: string | null) => {
  const { wire, sig } = oftenKeys(items, zone);
  // 手机上存齐了的先给（键里带规则版本和时区），早上点开、往后翻都不用等；这次还没问过的照旧问一遍，新的存着下次用
  const had = keptOften(date, n, sig, wire.length), whole = n > 0 && had.length === n;
  if (whole && had.every((d) => wire.every((_, i) => asked.has(sig(d.date, i))))) return Promise.resolve<OftenAnswer>({ days: had });
  const body = { d: date, n, ...(zone ? { tzn: zone } : {}), items: wire };
  const load = async (): Promise<OftenAnswer> => {
    if (earlyDay(date)?.snapshot && wire.every(item => !item.zhu && !item.couple)) {
      const offset = workOffset(date);
      const saved = fromSnapshot(await publicDay(date), wire, n, zone, offset);
      if (saved) return saved;
    }
    return postFree<OftenAnswer>('/api/almanac/often', body);
  };
  const ask = once(`often:${JSON.stringify(body)}`, () =>
    load().then(
      (x) => {
        try {
          const all = { ...kept<OftenAnswer['days'][number]['tiers'][number]>(OFTEN_KEY) };
          for (const d of x.days) d.tiers.forEach((t, i) => {
            const key = sig(d.date, i);
            asked.add(key);
            delete all[key];
            all[key] = t;
          });
          const ks = Object.keys(all).filter((k) => k.startsWith(ruleKey(''))).slice(-1200);
          localStorage.setItem(OFTEN_KEY, JSON.stringify(Object.fromEntries(ks.map((k) => [k, all[k]]))));
        } catch { /* 存不了就算了 */ }
        return x;
      },
      (e) => {
        // 断网：存过的照给（从 date 起连着有的几天）；一天都没有才报错
        const days = keptOften(date, n, sig, wire.length);
        if (days.length) return { days };
        throw e;
      },
    ),
  );
  return whole ? (ask.catch(() => {}), Promise.resolve<OftenAnswer>({ days: had })) : ask;
};
/** 月历按月份结果固定，存在本机（第四轮 M-06：断网时看过的月份还能看）。 */
const MONTH_KEY = 'huangli.month.v1';
type PublicMonth = { month: string; rules: string; cells: AlmanacCellData[] };
const monthBoot = () => globalThis as {
  __huangliMonthFiles?: Record<string, string>;
  __huangliInitialMonths?: Record<string, PublicMonth>;
  __huangliMonth?: { month: string; data: Promise<PublicMonth | null>; value?: PublicMonth | null };
};

function checkedCells(month: string, cells: AlmanacCellData[] | undefined) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null;
  if (!Array.isArray(cells) || ![28, 35, 42].includes(cells.length)) return null;
  const first = new Date(month + '-01T00:00:00Z');
  const lead = (first.getUTCDay() + 6) % 7;
  const end = new Date(first);
  end.setUTCMonth(end.getUTCMonth() + 1);
  if (cells.length !== Math.ceil((lead + (end.getTime() - first.getTime()) / 86400000) / 7) * 7) return null;
  return cells.every((c, i) => c?.date === new Date(+first + (i - lead) * 86400000).toISOString().slice(0, 10)
    && typeof c.sub === 'string' && typeof c.huangdao === 'boolean' && typeof c.baishi === 'boolean'
    && ['', 'fest', 'jq', 'month'].includes(c.subKind)) ? cells : null;
}
function readPublicMonth(month: string, result?: PublicMonth | null) {
  return result?.rules === RULESET_TAG && result.month === month ? checkedCells(month, result.cells) : null;
}
// 入口自带的日期格和独立月历文件共用规则、日期和完整性校验。过期或残缺仍走常规读取。
function initialMonth(month: string) {
  return readPublicMonth(month, monthBoot().__huangliInitialMonths?.[month]);
}
function storedMonth(month: string) {
  return checkedCells(month, kept<AlmanacCellData[]>(MONTH_KEY)?.[ruleKey(month)]);
}
/** 只读已到达且校验通过的当月数据，避免首帧空格和翻月时短暂显示旧月。 */
export function peekMonth(month: string) {
  const ready = readyPublic<AlmanacCellData[]>(`month:${month}`);
  if (ready) return ready;
  const early = monthBoot().__huangliMonth;
  return (early?.month === month ? readPublicMonth(month, early.value) : null) ?? initialMonth(month) ?? storedMonth(month);
}
async function publicMonth(month: string) {
  const boot = monthBoot();
  const url = boot.__huangliMonthFiles?.[month];
  if (!url || !/^\d{4}-\d{2}$/.test(month)) return null;
  const early = boot.__huangliMonth;
  try {
    if (early?.month === month) delete boot.__huangliMonth;
    const result = await boundedRead<PublicMonth | null>(3500, signal =>
      early?.month === month ? early.data :
        fetch(url, { signal, priority: 'high' }).then(r => r.ok ? r.json() : null));
    return readPublicMonth(month, result);
  } catch {
    return null;
  }
}
async function monthFromServer(month: string) {
  // 一次超时覆盖网络重试和读取正文，挂起后释放 once 的请求，允许用户再次点按。
  return boundedRead(10000, async signal => {
    const url = apiBase() + '/api/almanac/month?m=' + month + '&' + rules;
    // 收到响应头后也可能中断。两次尝试共用时限，错误月、残缺周和截断的 JSON 均不能写入缓存。
    let canRetry = true;
    const read = async (retry: boolean) => {
      const res = await fetch(url, { signal, cache: retry ? 'reload' : 'default' });
      if (!res.ok) {
        canRetry = res.status >= 500;
        throw await failOf(res);
      }
      const data = await res.json() as { cells?: AlmanacCellData[] } | null;
      const cells = checkedCells(month, data?.cells);
      if (!cells) throw new Error('invalid month data');
      return cells;
    };
    try {
      return await read(false);
    } catch (error) {
      if (!canRetry || offline() || signal.aborted) throw error;
      await new Promise(resolve => setTimeout(resolve, 400));
      if (offline() || signal.aborted) throw error;
      return await read(true);
    }
  });
}
export const fetchMonth = (month: string) =>
  once(`month:${month}`, async () => {
    const hit = initialMonth(month) ?? storedMonth(month);
    if (hit) return hit;
    const cells = await publicMonth(month) ?? await monthFromServer(month);
    keep(MONTH_KEY, ruleKey(month), cells, 6);
    return cells;
  });

/** 会员资格：每次都问服务器（不缓存），由 useEntitlement 管状态。 */
export async function fetchEntitlement(): Promise<EntitlementAnswer> {
  return getJSON<EntitlementAnswer>('/api/entitlement', await tokenProvider());
}

/** 会员资格变了（开通、登出）时清掉会员内容。 */
export function forgetMemberAlmanac() {
  for (const k of [...cache.keys()]) if (k.startsWith('m:')) cache.delete(k);
  try {
    for (const k of [EVENT_KEY, LEAFZ_KEY]) localStorage.removeItem(k);
  } catch {
    /* 私密窗口 */
  }
}

/** 微信登录：App 拿到的一次性 code 交服务器（server/wechat.ts），换一次性登录凭据。 */
export const wechatTokenHash = (code: string) => postFree<{ tokenHash: string }>('/api/auth/wechat', { code });

/** 核对分享、免费试算这类偶尔问一次的，最多等这么久（D-0047 第 46 条）。 */
const LONGEST = 25000;
/** 免费的 POST（免费预告）：不带登录令牌。 */
async function postFree<T>(path: string, body: object): Promise<T> {
  const init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
  if (path === '/api/almanac/teaser' || path === '/api/almanac/often') return readCalendar<T>(path, init);
  return boundedRead(LONGEST, async (signal) => {
    const res = await fetchAgain(`${apiBase()}${path}`, { ...init, signal });
    if (!res.ok) throw await failOf(res);
    return jsonOf<T>(res);
  });
}

async function post<T>(body: { kind: string; [key: string]: unknown }): Promise<T> {
  const read = async (signal: AbortSignal) => {
    const auth = await tokenProvider();
    if (signal.aborted) throw new Error('calendar timeout');
    const res = await fetchAgain(`${apiBase()}/api/almanac`, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
      body: JSON.stringify(body),
    });
    if (res.status === 401) throw new AlmanacLocked('sign-in');
    if (res.status === 403) throw new AlmanacLocked('member');
    if (!res.ok) throw await failOf(res);
    return jsonOf<T>(res);
  };
  // 会员选日的共享查询也要覆盖取令牌、响应头和 JSON 正文；超时后 once 会释放相同查询。
  // 年表计算较慢，留更长时间；分享签名和坐山那几样也有个头，服务器不吭声时不让人一直等着。
  return boundedRead({ event: 15000, basis: 15000, leaf: 15000, year: 20000 }[body.kind] ?? LONGEST, read);
}


/** usesShan：这件事看不看房子朝向。 */
export type EventAnswer = AlmanacEventAnswer & { usesShan?: boolean };
/** relief：整年降级时，不算那一条能办的日子（只作参考）。 */
export type YearAnswer = AlmanacYearAnswer & { relief?: { why: string[]; days: { date: string; tier: string }[] }; downOne?: { date: string; tier: string; why: string[] }[]; tuiyibu?: AlmanacJudgedData[] };
/** zhu：「我家」资料推出的生年干支与坐山（1.15.0 相主扶山；生日本身不上传）。 */
// 最近查过的几次选日子结果存在本机，断网时还能看（第四轮 M-06）；不是会员了（403）不给旧的，登出时清掉（forgetMemberAlmanac）
const EVENT_KEY = 'huangli.event.v2';
// pro：出日课的请求（第十二轮回归 j1-10：服务器只对它给当天回避 huibi）
export const fetchEvent = (month: string, event: EventId, couple?: Couple, zhu?: Zhu, pro = false) => {
  const zone = tzName(month);
  const k = `${month}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}${zone ? `@${zone}` : ''}${pro ? ':pro' : ''}`;
  return once(`m:event:${k}`, () =>
    post<EventAnswer>({ kind: 'event', month, event, ...(couple ? { couple } : {}), zhu: zhuWire(zhu), ...tzBody(month), ...(pro ? { pro } : {}) }).then(
      (x) => (keep(EVENT_KEY, ruleKey(k), x, 6), x),
      (e) => {
        const hit = !(e instanceof AlmanacLocked) && kept<EventAnswer>(EVENT_KEY)[ruleKey(k)];
        if (hit) return hit;
        throw e;
      },
    ),
  );
};

/** 全年可办的日子（从 month 起 12 个月，一次请求）。 */
export const fetchYear = (month: string, event: EventId, couple?: Couple, zhu?: Zhu) =>
  once(`m:year:${month}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}:${tzName(month) ?? ''}`, () => post<YearAnswer>({ kind: 'year', month, event, ...(couple ? { couple } : {}), zhu: zhuWire(zhu), ...tzBody(month) }));

export const fetchBasis = (date: string, event?: EventId, couple?: Couple, zhu?: Zhu, pro = false) =>
  once(`m:basis:${date}:${event ?? ''}:${coupleKey(couple)}:${zhuKey(zhu)}:${tzOf(date) ?? ''}${pro ? ':pro' : ''}`, () => post<AlmanacBasisAnswer>({ kind: 'basis', date, ...(event ? { event } : {}), ...(couple ? { couple } : {}), zhu: zhuWire(zhu), ...(tzOf(date) === null ? {} : { tz: tzOf(date) }), ...(pro ? { pro } : {}) }));

/** 给分享链接签名（D-0022 第 33 点）：link 是链接 # 后问号后面那一串；服务器按同样的「我家」、新人重判一次，对得上才签。free：免费发的，只带等级和最好的一段钟点（r12h-1）。 */
export const signLink = (link: string, couple?: Couple, zhu?: Zhu, free = false) => {
  const body = { link, ...(couple ? { couple } : {}), zhu: zhuWire(zhu), ...tzBody(new URLSearchParams(link).get('d') ?? '') };
  return (free ? postFree<{ s: string }>('/api/almanac/sign', body) : post<{ s: string }>({ kind: 'sign', ...body })).then((x) => x.s);
};
/** 核对分享链接（免费）：q 同上，带着 s。 */
/** more：分享卡上的理由和旧俗讲究（第十一轮）。第八轮 F04：服务器另回 ruleChanged（链接里的规则集版本 r 和现行不同）与这天的 change（落地页说「规则更新过」用）。 */
export const verifyLink = (q: string) => postFree<{ ok: boolean; ruleChanged?: boolean; change?: AlmanacJudgedData['change']; more?: ShareMore }>('/api/almanac/verify', { q });
/** 房子朝向配日子的免费试用（D-0022 第 30 点）：那一天的依据加那个月最前的五天。 */
export const fetchZuoxiangTrial = (date: string, event: EventId, zhu?: Zhu) =>
  postFree<{ basis: AlmanacBasisAnswer; month: AlmanacEventAnswer }>('/api/almanac/trial', { kind: 'zuoxiang', date, event, zhu: zhuWire(zhu), ...(tzOf(date) === null ? {} : { tz: tzOf(date) }) });

/** 会员填了「我家」资料：撕页的宜忌按事主生年与坐山重算（D-0011 Y9）。存最近 8 天，早上点开首帧就有；登出、不是会员了就清掉。 */
export const fetchLeafZhu = (date: string, zhu: Zhu) => once(`m:leaf:${date}:${zhuKey(zhu)}`, () => post<AlmanacLeafData>({ kind: 'leaf', date, zhu: zhuWire(zhu) }).then((x) => (keep(LEAFZ_KEY, leafzAt(date, zhu), x, 8), x)));
const LEAFZ_KEY = 'huangli.leafz.v1', leafzAt = (date: string, zhu: Zhu) => ruleKey(`${date}|${zhuKey(zhu)}`);
export const peekLeafZhu = (date: string, zhu: Zhu) => ofDay(kept<AlmanacLeafData>(LEAFZ_KEY)[leafzAt(date, zhu)], date);

export const fetchShan = (shan: string, jian: string, months: string[]) =>
  once(`m:shan:${shan}:${jian}:${months.join(',')}`, () => post<AlmanacShanAnswer>({ kind: 'shan', shan, jian, months }));

/** 哪年哪月适合动工（坐山三年逐月）：会员走会员接口；免费试用（trial）走 /api/almanac/trial，次数在本机记。 */
export type DonggongQuery = { shan: string; jian?: string; gz?: string; year: number };
export const fetchDonggong = (q: DonggongQuery, trial = false) =>
  trial
    ? postFree<DonggongAnswer>('/api/almanac/trial', { kind: 'donggong', ...q })
    : once(`m:donggong:${q.shan}:${q.jian ?? ''}:${q.gz ?? ''}:${q.year}`, () => post<DonggongAnswer>({ kind: 'donggong', ...q }));
