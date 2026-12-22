/**
 * /api/keep：登录的人自愿存一份资料到账号（D-0041）。GET 取、POST 存、DELETE 删。
 * 每个账号一个 Durable Object（名字就是账号 id），所以取不到别人的；同一个账号的存取排队做，两台设备同时改也不会互相盖掉；删就是整个清空。
 * 总开关 KEEP_ON='1' 才接；没开时只许删。日志里不写内容、不写账号。
 */
import { verifiedUser } from './auth';
import { KEEP_ITEMS, KEEP_MAX, KEEP_V, PARTS, homeOnly, mergeItems, okItem, type KeepDoc, type KeepItem, type Part } from '../src/domain/keepList';

/** 用到的 Durable Object 接口（只列这几样，测试里用假的顶替）。 */
export interface KeepState {
  storage: {
    get<T>(key: string): Promise<T | undefined>;
    put(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<boolean>;
    deleteAll(): Promise<void>;
    getAlarm(): Promise<number | null>;
    setAlarm(at: number): Promise<void>;
  };
}
interface Stub { fetch(input: Request): Promise<Response> }
export interface KeepEnv {
  KEEP?: { idFromName(name: string): unknown; get(id: never): Stub };
  /** '1' 才接（wrangler vars）。隐私政策上线后再打开。 */
  KEEP_ON?: string;
  ALLOWED_ORIGINS?: string;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

const answer = (status: number, body: object, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });

/** 读正文，超过上限就不读了（不信 Content-Length，边读边数）；超了给 null。 */
async function readCapped(request: Request, max: number): Promise<string | null> {
  if (Number(request.headers.get('Content-Length')) > max) return null;
  const reader = request.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let out = '', size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return out + decoder.decode();
    size += value.byteLength;
    if (size > max) { await reader.cancel().catch(() => {}); return null; }
    out += decoder.decode(value, { stream: true });
  }
}
const partIn = (url: URL): Part | null | undefined => {
  const p = url.searchParams.get('part');
  return p === null ? null : (PARTS as readonly string[]).includes(p) ? (p as Part) : undefined;
};

/** Worker 这一头：来源、开关、令牌、大小，都过了才交给这个账号自己的那一格。cors 由 worker/index.ts 给。 */
export async function handleKeep(request: Request, env: KeepEnv, cors: Record<string, string>, verify: typeof verifiedUser = verifiedUser): Promise<Response> {
  const headers = cors['Access-Control-Allow-Origin'] ? { ...cors, 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS' } : cors;
  const say = (status: number, error: string) => answer(status, { error }, headers);
  // 浏览器带了来源、又不在名单里的，一律不接（不只是不给跨站头）
  if (request.headers.get('Origin') && !cors['Access-Control-Allow-Origin']) return say(403, 'origin');
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (!env.KEEP || !env.SUPABASE_URL || (env.KEEP_ON !== '1' && request.method !== 'DELETE')) return say(503, 'off');
  if (!['GET', 'POST', 'DELETE'].includes(request.method)) return say(405, 'method');
  const authorization = request.headers.get('Authorization');
  let user: Awaited<ReturnType<typeof verifiedUser>>;
  try { user = await verify(authorization, env.SUPABASE_URL); } catch { return say(502, 'retry'); }
  if (!user || user.anonymous) return say(401, 'sign-in');
  const part = partIn(new URL(request.url));
  if (part === undefined) return say(400, 'part');
  const body = request.method === 'POST' ? await readCapped(request, KEEP_MAX + 64 * 1024) : undefined;
  if (body === null) return say(413, 'full');
  try {
    const res = await env.KEEP.get(env.KEEP.idFromName(user.sub) as never).fetch(new Request(`https://keep/${part ? `?part=${part}` : ''}`, { method: request.method, body, headers: { Authorization: authorization!, 'X-Keep-User': user.sub } }));
    return new Response(res.body, { status: res.status, headers: { ...Object.fromEntries(res.headers), ...headers } });
  } catch {
    return say(502, 'retry');
  }
}

const YEAR = 365 * 864e5, WEEK = 7 * 864e5;
/** 每分钟最多这么多次（取、存、删合计）。shortcut: 次数记在内存里，这一格闲下来会清零；挡的是连着刷，不是按天限量。 */
const PER_MINUTE = 40;

/**
 * 一个账号的那一格。存着：home、own 两份（各带一个 gen，删了重建就换一个），seen 最后一次存取，uid 账号。
 * 一年没有任何设备来过，整格清空；账号已经注销的（在梅花易数那边注销也算），每周查一次，查到就清空。
 */
export class Keep {
  private hits: number[] = [];
  constructor(private state: KeepState, private env: KeepEnv, private now: () => number = Date.now, private fetcher: typeof fetch = (...a) => fetch(...a)) {}

  async fetch(request: Request): Promise<Response> {
    const { storage } = this.state;
    const now = this.now();
    const uid = request.headers.get('X-Keep-User')!;
    this.hits = this.hits.filter((t) => now - t < 60_000);
    if (this.hits.length >= PER_MINUTE) return answer(429, { error: 'slow' }, { 'Retry-After': '60' });
    this.hits.push(now);
    // 令牌一小时内不过期，但人可能已经退出、注销、改了密码：再问一次账号服务，退出后的旧令牌取不到也存不进
    const live = await this.fetcher(`${this.env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: this.env.SUPABASE_ANON_KEY, Authorization: request.headers.get('Authorization')! } }).catch(() => null);
    if (live && (live.status === 401 || live.status === 403 || live.status === 404)) return answer(401, { error: 'sign-in' });
    if (!live?.ok) return answer(502, { error: 'retry' });
    if (((await live.json().catch(() => null)) as { id?: string } | null)?.id !== uid) return answer(401, { error: 'sign-in' });

    const part = new URL(request.url).searchParams.get('part') as Part | null;
    if (request.method === 'DELETE') {
      if (part) await storage.delete(part);
      if (!part || !(await this.docs()).length) await storage.deleteAll();
      return answer(200, { now });
    }
    if (request.method === 'GET') {
      const docs = await this.docs();
      if (docs.length) await this.touch(uid, now);
      return answer(200, { now, parts: Object.fromEntries(docs) });
    }
    return this.put(await request.text(), uid, now);
  }

  private async docs(): Promise<[Part, KeepDoc][]> {
    const all = await Promise.all(PARTS.map(async (p) => [p, await this.state.storage.get<KeepDoc>(p)] as const));
    return all.filter((x): x is [Part, KeepDoc] => !!x[1]);
  }

  private async put(raw: string, uid: string, now: number): Promise<Response> {
    let b: { v?: unknown; part?: unknown; gen?: unknown; items?: unknown };
    try { b = JSON.parse(raw); } catch { return answer(400, { error: 'json' }); }
    if (!b || typeof b !== 'object' || b.v !== KEEP_V) return answer(400, { error: 'version' });
    if (!PARTS.includes(b.part as Part) || !b.items || typeof b.items !== 'object' || Array.isArray(b.items)) return answer(400, { error: 'format' });
    const part = b.part as Part;
    const sent = Object.entries(b.items) as [string, KeepItem][];
    if (sent.length > KEEP_ITEMS) return answer(413, { error: 'full' });
    // 不合规的几条不收，别的照存；手机看到答复里没有，就知道没存进去
    const good = sent.filter(([id, x]) => !!x && typeof x === 'object' && Number.isFinite(x.t) && x.t > 0 && x.v !== undefined && !homeOnly(id) && okItem(id, x.v, part));
    const docs = new Map(await this.docs());
    const old = docs.get(part);
    // 没带 gen：第一次存；账号里已经有一份的，要先看过再合。带了 gen 却对不上：那一份在别的设备上删掉了，不能悄悄又存回来
    if ((b.gen ?? undefined) !== old?.gen) return answer(409, { error: old ? 'other' : 'gone' });
    const doc: KeepDoc = { gen: old?.gen ?? crypto.randomUUID(), at: good.length || !old ? now : old.at, items: mergeItems(old?.items ?? {}, good, now) };
    docs.set(part, doc);
    if (Object.keys(doc.items).length > KEEP_ITEMS || new TextEncoder().encode(JSON.stringify([...docs])).length > KEEP_MAX) return answer(413, { error: 'full' });
    await this.state.storage.put(part, doc);
    await this.touch(uid, now);
    return answer(200, { now, ...doc });
  }

  /** 记下来过。一天最多写一次。 */
  private async touch(uid: string, now: number) {
    const { storage } = this.state;
    if (now - ((await storage.get<number>('seen')) ?? 0) > 864e5) { await storage.put('seen', now); await storage.put('uid', uid); }
    if ((await storage.getAlarm()) === null) await storage.setAlarm(now + WEEK);
  }

  /** 每周一次。出了错也要排下一次，不然以后就不会自动删了。 */
  async alarm(): Promise<void> {
    const { storage } = this.state;
    const now = this.now();
    try {
      const [seen, uid] = [await storage.get<number>('seen'), await storage.get<string>('uid')];
      if (!seen || now - seen > YEAR || (uid && (await this.closed(uid)))) return await storage.deleteAll();
    } catch { /* 下周再看 */ }
    await storage.setAlarm(now + WEEK);
  }
  /** 账号已经注销。没配服务密钥、查不到都算没有。 */
  private async closed(uid: string): Promise<boolean> {
    const key = this.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!key || !this.env.SUPABASE_URL) return false;
    const r = await this.fetcher(`${this.env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(uid)}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } }).catch(() => null);
    if (r?.status !== 404) return false;
    return ((await r.json().catch(() => null)) as { error_code?: string } | null)?.error_code === 'user_not_found';
  }
}
