/**
 * 黄历从服务器取（迁自 Wengua_Meihua@1549c7c apps/mobile/src/services/almanac.ts）。
 * 撕页与月历免费、不用登录；选事择日与依据原文要会员，由服务器查会员资格（server/almanac.ts）。
 * 同一请求只问一次（按日期结果固定）；失败的不记，下次再问。
 *
 * 与原文件的差别：不直接依赖 Supabase 客户端；登录令牌由 setTokenProvider 接入（账号界面接入前，令牌为空，
 * 服务器按免费处理；本地开发用 HUANGLI_DEV_ENTITLEMENT 模拟会员）。另加 fetchEntitlement。
 */
import { coupleKey, zhuKey, type AlmanacBasisAnswer, type AlmanacCellData, type AlmanacEventAnswer, type AlmanacLeafData, type AlmanacShanAnswer, type AlmanacYearAnswer, type AlmanacZiliao, type Couple, type EntitlementAnswer, type EventId, type Zhu } from '../domain/almanacShared';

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
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  let p = cache.get(key) as Promise<T> | undefined;
  if (!p) {
    p = load();
    p.catch(() => cache.delete(key));
    cache.set(key, p);
    if (cache.size > 400) cache.delete(cache.keys().next().value!);
  }
  return p;
}

/** 出错时给用户的一句话：日期超出可查范围（接口回 400）不说「连不上」（AI 用户 u5：像服务器坏了）。 */
export const errText = (e: unknown, what: string) =>
  /almanac 400/.test(String((e as Error)?.message)) ? '超出可查范围：只能查 1901 年 2 月 19 日到 2099 年 12 月 31 日' : `${what}暂时连不上，稍后再试`;

async function getJSON<T>(path: string, auth?: string | null): Promise<T> {
  const res = await fetch(`${apiBase()}${path}`, auth ? { headers: { Authorization: `Bearer ${auth}` } } : undefined);
  if (!res.ok) throw new Error(`almanac ${res.status}`);
  return (await res.json()) as T;
}

const LEAF_KEY = 'huangli.days.v1';
function keptLeaves(): Record<string, AlmanacLeafData> {
  try {
    return JSON.parse(localStorage.getItem(LEAF_KEY) || '{}') as Record<string, AlmanacLeafData>;
  } catch {
    return {};
  }
}
/** 这台设备上存过的撕页立即给（按日期结果固定），只留最近十来天。 */
export function peekLeaf(date: string): AlmanacLeafData | null {
  return keptLeaves()[date] ?? null;
}

export const fetchLeaf = (date: string) =>
  once(`day:${date}`, async () => {
    const kept = peekLeaf(date);
    if (kept) return kept;
    const leaf = await getJSON<AlmanacLeafData>(`/api/almanac/day?d=${date}`);
    try {
      const all = { ...keptLeaves(), [date]: leaf };
      const days = Object.keys(all).sort().slice(-12);
      localStorage.setItem(LEAF_KEY, JSON.stringify(Object.fromEntries(days.map((d) => [d, all[d]]))));
    } catch {
      /* only a convenience */
    }
    return leaf;
  });
/** v：答复格式改了就加一，免得浏览器拿到缓存里的旧格式（接口按日缓存一天）。 */
export const fetchZiliao = (date: string) => once(`ziliao:${date}`, () => getJSON<AlmanacZiliao>(`/api/almanac/ziliao?d=${date}&v=9`));
/** 免费预告：本月几天好、最好的一天在哪一旬（不给日期）。 */
export interface Teaser { top: number; flat: number; part: '上旬' | '中旬' | '下旬' | null }
export const fetchTeaser = (month: string, event: string, from: string, couple?: { bride: string; groom: string }) =>
  once(`teaser:${month}:${event}:${from}:${couple ? couple.bride + couple.groom : ''}`, () =>
    getJSON<Teaser>(`/api/almanac/teaser?m=${month}&e=${event}&from=${from}${couple ? `&b=${encodeURIComponent(couple.bride)}&g=${encodeURIComponent(couple.groom)}` : ''}`),
  );
export const fetchMonth = (month: string) => once(`month:${month}`, () => getJSON<{ cells: AlmanacCellData[] }>(`/api/almanac/month?m=${month}`).then((x) => x.cells));

/** 会员资格：每次都问服务器（不缓存），由 useEntitlement 管状态。 */
export async function fetchEntitlement(): Promise<EntitlementAnswer> {
  return getJSON<EntitlementAnswer>('/api/entitlement', await tokenProvider());
}

/** 会员资格变了（开通、登出）时清掉会员内容。 */
export function forgetMemberAlmanac() {
  for (const k of [...cache.keys()]) if (k.startsWith('m:')) cache.delete(k);
}

async function post<T>(body: object): Promise<T> {
  const auth = await tokenProvider();
  const res = await fetch(`${apiBase()}/api/almanac`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw new AlmanacLocked('sign-in');
  if (res.status === 403) throw new AlmanacLocked('member');
  if (!res.ok) throw new Error(`almanac ${res.status}`);
  return (await res.json()) as T;
}


/** zhu：「我家」资料推出的生年干支与坐山（1.15.0 相主扶山；生日本身不上传）。 */
export const fetchEvent = (month: string, event: EventId, couple?: Couple, zhu?: Zhu) =>
  once(`m:event:${month}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}`, () => post<AlmanacEventAnswer>({ kind: 'event', month, event, ...(couple ? { couple } : {}), ...(zhu ? { zhu } : {}) }));

/** 全年可办的日子（从 month 起 12 个月，一次请求）。 */
export const fetchYear = (month: string, event: EventId, couple?: Couple, zhu?: Zhu) =>
  once(`m:year:${month}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}`, () => post<AlmanacYearAnswer>({ kind: 'year', month, event, ...(couple ? { couple } : {}), ...(zhu ? { zhu } : {}) }));

export const fetchBasis =(date: string, event?: EventId, couple?: Couple, zhu?: Zhu) =>
  once(`m:basis:${date}:${event ?? ''}:${coupleKey(couple)}:${zhuKey(zhu)}`, () => post<AlmanacBasisAnswer>({ kind: 'basis', date, ...(event ? { event } : {}), ...(couple ? { couple } : {}), ...(zhu ? { zhu } : {}) }));

/** 会员填了「我家」资料：撕页的宜忌按事主生年与坐山重算（D-0011 Y9）。 */
export const fetchLeafZhu = (date: string, zhu: Zhu) => once(`m:leaf:${date}:${zhuKey(zhu)}`, () => post<AlmanacLeafData>({ kind: 'leaf', date, zhu }));

export const fetchShan = (shan: string, jian: string, months: string[]) =>
  once(`m:shan:${shan}:${jian}:${months.join(',')}`, () => post<AlmanacShanAnswer>({ kind: 'shan', shan, jian, months }));
