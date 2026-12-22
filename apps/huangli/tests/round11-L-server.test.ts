// @vitest-environment node
/** 第十一轮 L 组：存到账号的服务端（D-0041，server/keep.ts）。假资料，不连网。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { handleKeep, type KeepEnv } from '../server/keep';
import { memoryKeep } from '../server/keepDev';
import { KEEP_ITEMS, KEEP_MAX, idOf, mergeItems, okItem } from '../src/domain/keepList';
import worker, { Keep } from '../worker/index';

const DAY = 864e5;
const T0 = Date.parse('2026-12-22T00:00:00Z');
const pick = (d: string, n = '搬新家', t = T0) => ({ [idOf('picked', 'banjia', d)]: { v: { n }, t } });
function make(extra: Partial<KeepEnv> = {}) {
  const clock = { t: T0 };
  const gone = new Set<string>();
  const k = memoryKeep((a) => { const m = /^Bearer (guest-)?(\w+)$/.exec(a ?? ''); return m && !gone.has(m[2]) ? { sub: m[2], anonymous: !!m[1] } : null; }, () => clock.t, extra);
  const ask = async (who: string | null, method: string, body?: unknown, o: { q?: string; cors?: Record<string, string>; origin?: string; env?: Partial<KeepEnv>; raw?: BodyInit } = {}) => {
    const r = await handleKeep(new Request(`https://x/api/keep${o.q ?? ''}`, { method, headers: { ...(who ? { Authorization: `Bearer ${who}` } : {}), ...(o.origin ? { Origin: o.origin } : {}) }, body: o.raw ?? (body === undefined ? undefined : JSON.stringify(body)) }), { ...k.env, ...o.env }, o.cors ?? {}, k.verify);
    return { status: r.status, headers: r.headers, body: (await r.json().catch(() => null)) as any };
  };
  return { ...k, ask, clock, gone };
}

describe('谁能存取', () => {
  it('没登录、游客、令牌失效：一律 401；都不许缓存', async () => {
    const s = make();
    for (const who of [null, 'guest-a', 'bad token']) {
      const r = await s.ask(who, 'GET');
      expect([r.status, r.headers.get('Cache-Control')]).toEqual([401, 'no-store']);
    }
    expect(s.boxes.size).toBe(0);
  });
  it('各人各一格：别人的取不到、改不了、删不了；自报家门的头不认', async () => {
    const s = make();
    await s.ask('ann', 'POST', { v: 1, part: 'home', items: pick('2027-01-03') });
    expect((await s.ask('bob', 'GET')).body.parts).toEqual({});
    await s.ask('bob', 'DELETE');
    const r = await handleKeep(new Request('https://x/api/keep', { headers: { Authorization: 'Bearer bob', 'X-Keep-User': 'ann' } }), s.env, {}, s.verify);
    expect(((await r.json()) as any).parts).toEqual({});
    expect(Object.keys((await s.ask('ann', 'GET')).body.parts.home.items)).toHaveLength(1);
  });
  it('退出、注销以后，还没过期的旧令牌取不到也存不进（验签过了还要再问账号服务）', async () => {
    const s = make();
    await s.ask('ann', 'POST', { v: 1, part: 'home', items: pick('2027-01-03') });
    s.gone.add('ann');
    const stale = async () => ({ sub: 'ann', anonymous: false });
    for (const method of ['GET', 'DELETE']) expect((await handleKeep(new Request('https://x/api/keep', { method, headers: { Authorization: 'Bearer ann' } }), s.env, {}, stale)).status).toBe(401);
    expect(s.box('ann').data.has('home')).toBe(true);
  });
  it('总开关：没开回 503、什么都不收；已经存了的仍删得掉；没有绑定（预览环境）全回 503', async () => {
    const s = make();
    await s.ask('ann', 'POST', { v: 1, part: 'home', items: pick('2027-01-03') });
    for (const off of ['', '0', 'true', undefined]) expect((await s.ask('ann', 'GET', undefined, { env: { KEEP_ON: off } })).body).toEqual({ error: 'off' });
    expect((await s.ask('ann', 'DELETE', undefined, { env: { KEEP: undefined } })).status).toBe(503);
    expect((await s.ask('ann', 'DELETE', undefined, { env: { KEEP_ON: '' } })).status).toBe(200);
    expect(s.box('ann').data.size).toBe(0);
  });
  it('来源：不在名单里的 403；名单里的给跨站头，准许 DELETE；预检不用登录', async () => {
    const env = { ASSETS: { fetch: async () => new Response('') }, SUPABASE_URL: 'https://auth.example', SUPABASE_ANON_KEY: 'k', ALLOWED_ORIGINS: 'https://wengualabs.com,capacitor://localhost', KEEP: make().env.KEEP, KEEP_ON: '1' };
    const go = (origin: string, method = 'OPTIONS') => worker.fetch(new Request('https://x/api/keep', { method, headers: { Origin: origin } }), env as never);
    for (const bad of ['https://evil.example', 'null', 'https://wengualabs.com.evil.example', 'http://wengualabs.com']) {
      const r = await go(bad, 'GET');
      expect([bad, r.status, r.headers.get('Access-Control-Allow-Origin')]).toEqual([bad, 403, null]);
    }
    for (const ok of ['https://wengualabs.com', 'capacitor://localhost']) {
      const r = await go(ok);
      expect([r.status, r.headers.get('Access-Control-Allow-Origin')]).toEqual([204, ok]);
      expect(r.headers.get('Access-Control-Allow-Methods')).toContain('DELETE');
    }
    const r = await go('https://wengualabs.com', 'GET');
    expect([r.status, r.headers.get('Access-Control-Allow-Origin')]).toEqual([401, 'https://wengualabs.com']);
  });
});

describe('收什么', () => {
  it('名单以外的、写错的一条不收，别的照存', async () => {
    const s = make();
    const good = pick('2027-01-03');
    const bad: Record<string, unknown> = {
      [idOf('pro', 'x')]: { v: 1, t: T0 }, [idOf('jia', '我家', 'pregnant')]: { v: true, t: T0 }, [idOf('jia', '我家', 'self')]: { v: '女', t: T0 }, [idOf('remind', 'gods')]: { v: ['观音诞'], t: T0 }, [idOf('__proto__', 'x')]: { v: 1, t: T0 }, [idOf('constructor', 'x')]: { v: 1, t: T0 },
      [idOf('picked', 'banjia', '2027-1-3')]: { v: {}, t: T0 }, [idOf('picked', 'banjia', '2027-01-04')]: { v: { evil: 1 }, t: T0 }, [idOf('picked', 'banjia', '2027-01-05')]: { v: { n: 'x'.repeat(99) }, t: T0 }, [idOf('picked', 'banjia', '2027-01-09')]: { v: { p: ['x'.repeat(99)] }, t: T0 }, [idOf('picked', 'banjia', '2027-01-10')]: { v: { p: [{ evil: 1 }] }, t: T0 },
      [idOf('picked', 'banjia', '2027-01-06')]: { v: {}, t: 'now' }, [idOf('asks', '2026-12-22', '09:00', 'abc')]: { v: { q: '问' }, t: T0 }, junk: { v: 1, t: T0 }, ' ["picked","banjia","2027-01-07"]': { v: {}, t: T0 }, [idOf('picked', 'banjia', '2027-01-08')]: null,
    };
    const r = await s.ask('ann', 'POST', { v: 1, part: 'home', items: { ...bad, ...good } });
    expect(r.status).toBe(200);
    expect(Object.keys(r.body.items)).toEqual(Object.keys(good));
  });
  it('不是 JSON、版本新、不认得的那一份、不认得的办法：拒', async () => {
    const s = make();
    expect((await s.ask('ann', 'POST', undefined, { raw: '{' })).body.error).toBe('json');
    expect((await s.ask('ann', 'POST', undefined, { raw: 'null' })).body.error).toBe('version');
    expect((await s.ask('ann', 'POST', { v: 2, part: 'home', items: {} })).body.error).toBe('version');
    for (const b of [{ v: 1, part: 'pro', items: {} }, { v: 1, part: 'home', items: [] }, { v: 1, part: 'home' }]) expect((await s.ask('ann', 'POST', b)).body.error).toBe('format');
    expect((await s.ask('ann', 'GET', undefined, { q: '?part=pro' })).status).toBe(400);
    expect((await s.ask('ann', 'PUT', {})).status).toBe(405);
    expect(s.box('ann').data.size).toBe(0);
  });
  it('太大：正文边读边数，超了不读完；两份合计超 256 KB 不收，原来的不动', async () => {
    const s = make();
    let sentBytes = 0;
    const endless = new ReadableStream<Uint8Array>({ pull(c) { sentBytes += 65536; if (sentBytes > 50e6) c.close(); else c.enqueue(new Uint8Array(65536).fill(32)); } });
    const r = await handleKeep(new Request('https://x/api/keep', { method: 'POST', headers: { Authorization: 'Bearer ann' }, body: endless, duplex: 'half' } as RequestInit), s.env, {}, s.verify);
    expect(r.status).toBe(413);
    expect(sentBytes).toBeLessThan(1e6);
    await s.ask('ann', 'POST', { v: 1, part: 'home', items: pick('2027-01-03') });
    const big = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [idOf('dreams', '2026-12-22', `d${i}`), { v: { q: '梦'.repeat(500) }, t: T0 }]));
    expect(JSON.stringify(big).length).toBeLessThan(KEEP_MAX);
    expect((await s.ask('ann', 'POST', { v: 1, part: 'own', items: big })).body.error).toBe('full');
    const many = Object.fromEntries(Array.from({ length: KEEP_ITEMS + 1 }, (_, i) => [`${i}`, 1]));
    expect((await s.ask('ann', 'POST', { v: 1, part: 'own', items: many })).status).toBe(413);
    expect(Object.keys((await s.ask('ann', 'GET')).body.parts)).toEqual(['home']);
  });
  it('刷得太快：429，过一分钟又行；不影响别人', async () => {
    const s = make();
    let last = 200;
    for (let i = 0; i < 41; i++) last = (await s.ask('ann', 'GET')).status;
    expect(last).toBe(429);
    expect((await s.ask('bob', 'GET')).status).toBe(200);
    s.clock.t += 61000;
    expect((await s.ask('ann', 'GET')).status).toBe(200);
  });
  it('日志里不打印：代码里没有 console', () => {
    expect(readFileSync(resolve(__dirname, '../server/keep.ts'), 'utf8')).not.toMatch(/console\./);
  });
});

describe('怎么合、怎么删', () => {
  it('同一条后改的为准，先后到不影响；手机钟快了也不能一直赢；删了的不冒回来', () => {
    const id = idOf('picked', 'banjia', '2027-01-03');
    const a: [string, any] = [id, { v: { n: '甲' }, t: T0 - 5 }], b: [string, any] = [id, { v: { n: '乙' }, t: T0 - 1 }];
    expect(mergeItems(mergeItems({}, [a], T0), [b], T0)).toEqual(mergeItems(mergeItems({}, [b], T0), [a], T0));
    const fast = mergeItems({}, [[id, { v: { n: '快' }, t: T0 + 9 * DAY }]], T0);
    expect(fast[id].t).toBe(T0);
    expect(mergeItems(fast, [[id, { v: null, t: T0 + 10 }]], T0 + 20)[id].v).toBeNull();
    expect(mergeItems(mergeItems({}, [[id, { v: null, t: T0 }]], T0), [a], T0)[id].v).toBeNull();
    expect(mergeItems({ [id]: { v: null, t: T0 } }, [], T0 + 181 * DAY)).toEqual({});
    expect(mergeItems({ [id]: { v: {}, t: T0 } }, [], T0 + 999 * DAY)[id]).toBeTruthy();
  });
  it('重放旧的一次：改不回去', async () => {
    const s = make();
    const old = { v: 1, part: 'home', items: pick('2027-01-03', '旧') };
    const { gen } = (await s.ask('ann', 'POST', old)).body;
    s.clock.t += 5000;
    await s.ask('ann', 'POST', { v: 1, part: 'home', gen, items: pick('2027-01-03', '新', T0 + 5000) });
    const r = await s.ask('ann', 'POST', { ...old, gen });
    expect(Object.values<any>(r.body.items)[0].v.n).toBe('新');
  });
  it('没看过账号里已有的那份就要存：409 other；那份被删过：409 gone，不悄悄存回去', async () => {
    const s = make();
    const { gen } = (await s.ask('ann', 'POST', { v: 1, part: 'home', items: pick('2027-01-03') })).body;
    expect((await s.ask('ann', 'POST', { v: 1, part: 'home', items: pick('2027-01-04') })).body.error).toBe('other');
    await s.ask('ann', 'DELETE', undefined, { q: '?part=home' });
    expect(s.box('ann').data.size).toBe(0);
    expect((await s.ask('ann', 'POST', { v: 1, part: 'home', gen, items: pick('2027-01-04') })).body.error).toBe('gone');
    const again = (await s.ask('ann', 'POST', { v: 1, part: 'home', items: pick('2027-01-04') })).body;
    expect(again.gen).not.toBe(gen);
  });
  it('只删一份，另一份还在；全删就整格清空，连闹钟', async () => {
    const s = make();
    await s.ask('ann', 'POST', { v: 1, part: 'home', items: pick('2027-01-03') });
    await s.ask('ann', 'POST', { v: 1, part: 'own', items: { [idOf('dreams', '2026-12-22', 'x')]: { v: { q: '梦见下雨', date: '2026-12-22' }, t: T0 } } });
    await s.ask('ann', 'DELETE', undefined, { q: '?part=own' });
    expect(Object.keys((await s.ask('ann', 'GET')).body.parts)).toEqual(['home']);
    await s.ask('ann', 'DELETE');
    expect([s.box('ann').data.size, s.box('ann').alarm]).toEqual([0, null]);
  });
  it('一年没有设备来过，自动清空；期间来过就重新算；账号注销了的，下一周就清', async () => {
    const s = make({ SUPABASE_SERVICE_ROLE_KEY: 'svc-role' });
    const weeks = async (n: number) => { for (let i = 0; i < n; i++) { const b = s.box('ann'); if (b.alarm === null) return; s.clock.t = b.alarm; await b.keep.alarm(); } };
    await s.ask('ann', 'POST', { v: 1, part: 'home', items: pick('2027-01-03') });
    // 管理接口按 id 问：假账号服务里 Authorization 是服务密钥，这里让它认得
    const closed = vi.spyOn(Keep.prototype as any, 'closed').mockResolvedValue(false);
    await weeks(50);
    expect((await s.ask('ann', 'GET')).body.parts.home).toBeTruthy();
    await weeks(50);
    expect(s.box('ann').data.size).toBeGreaterThan(0);
    await weeks(5);
    expect(s.box('ann').data.size).toBe(0);
    await s.ask('ann', 'POST', { v: 1, part: 'home', items: pick('2027-01-03') });
    closed.mockRejectedValueOnce(new Error('net'));
    await weeks(1);
    expect([s.box('ann').data.size > 0, s.box('ann').alarm! > s.clock.t]).toEqual([true, true]);
    closed.mockRestore();
    await weeks(1); // 假账号服务不认得服务密钥，回 404 user_not_found
    expect(s.box('ann').data.size).toBe(0);
  });
  it('配置：总开关默认不开；绑定只在正式环境；类从 Worker 入口导出', () => {
    const cfg = readFileSync(resolve(__dirname, '../wrangler.jsonc'), 'utf8');
    expect(cfg).toMatch(/"KEEP_ON": ""\n? *\r?\n? *\}/);
    expect(cfg).toMatch(/"new_sqlite_classes": \["Keep"\]/);
    expect(cfg.slice(cfg.indexOf('"previews"'))).not.toMatch(/durable_objects/);
    // 绑定、建库和总开关同一次放开：开关关着就不建（建过后台退不回去）
    expect(/^ *"migrations"/m.test(cfg)).toBe(/"KEEP_ON": "1"/.test(cfg));
    expect(/^ *"durable_objects"/m.test(cfg)).toBe(/"KEEP_ON": "1"/.test(cfg));
    expect(typeof Keep).toBe('function');
  });
  it('存得住的长什么样：我家各项', () => {
    expect(okItem(idOf('jia', '我家', 'birth'), '1994-05-06', 'home')).toBe(true);
    expect(okItem(idOf('jia', '我家', 'kids', '2020-01-02'), { name: '大宝', birth: '2020-01-02' }, 'home')).toBe(true);
    expect(okItem(idOf('jia', '我家', 'birth'), '1994-05-06', 'own')).toBe(false);
    expect(okItem(idOf('jia', '我家', 'birth'), null, 'home')).toBe(true);
    expect(okItem(idOf('jia', '我家', 'pregnant'), null, 'home')).toBe(true);
  });
});
