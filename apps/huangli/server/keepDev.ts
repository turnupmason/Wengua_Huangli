/** 开发服务器与测试用的假 Durable Object：同一个 Keep 类，资料只放内存，关掉就没。正式 Worker 不引这个文件。 */
import { Keep, type KeepEnv, type KeepState } from './keep';

/** who：令牌 → 账号（退出、注销的给 null）；now 可调，测过期用。 */
export function memoryKeep(who: (authorization: string | null) => { sub: string; anonymous: boolean } | null, now: () => number = Date.now, extra: Partial<KeepEnv> = {}) {
  const boxes = new Map<string, { data: Map<string, string>; alarm: number | null; keep: Keep }>();
  const fetcher = (async (url: string, init: RequestInit) => {
    const u = who(new Headers(init.headers).get('Authorization'));
    return new Response(JSON.stringify(u ? { id: u.sub } : { error_code: 'user_not_found' }), { status: u ? 200 : String(url).includes('/admin/') ? 404 : 401 });
  }) as typeof fetch;
  const env: KeepEnv = { KEEP_ON: '1', SUPABASE_URL: 'https://auth.example', SUPABASE_ANON_KEY: 'k', ALLOWED_ORIGINS: '', ...extra };
  const box = (name: string) => {
    let b = boxes.get(name);
    if (!b) {
      const data = new Map<string, string>();
      const storage: KeepState['storage'] = {
        get: async <T,>(k: string) => (data.has(k) ? (JSON.parse(data.get(k)!) as T) : undefined),
        put: async (k, v) => void data.set(k, JSON.stringify(v)),
        delete: async (k) => data.delete(k),
        deleteAll: async () => { data.clear(); b!.alarm = null; },
        getAlarm: async () => b!.alarm,
        setAlarm: async (at) => { b!.alarm = at; },
      };
      b = { data, alarm: null, keep: new Keep({ storage }, env, now, fetcher) };
      boxes.set(name, b);
    }
    return b;
  };
  // 真的 Durable Object 一次只办一件（input gate），这里排队顶替
  let line: Promise<unknown> = Promise.resolve();
  env.KEEP = { idFromName: (n) => n, get: (id) => ({ fetch: (r) => { const p = line.then(() => box(id as unknown as string).keep.fetch(r)); line = p.catch(() => {}); return p; } }) };
  return { env, box, boxes, verify: async (a: string | null) => who(a) };
}
