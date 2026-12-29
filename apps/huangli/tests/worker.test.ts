// @vitest-environment node

import worker from '../worker/index';
import { resetKnowledgeIndex } from '../server/knowledge';
import { calCells, leafAnswer } from '../server/almanac';
import { RULESET_TAG } from '../src/domain/almanacShared';

const env = { ASSETS: { fetch: async () => new Response('page') }, SUPABASE_URL: '', SUPABASE_ANON_KEY: '', ALLOWED_ORIGINS: 'https://wengualabs.com' };

describe('Worker', () => {
  it('换版缺失的脚本、样式和日签不返回入口页，不长期缓存失败结果', async () => {
    for (const status of [200, 404]) for (const path of ['/assets/index-old.js', '/assets/PickView-old.js?retry=1', '/assets/old.css', '/daily/old/leaf-2027-01-05.json']) {
      const assets = { fetch: async () => new Response('old HTML', {
        status, headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'public, max-age=31536000, immutable' },
      }) };
      const res = await worker.fetch(new Request('https://x' + path, { headers: { Accept: 'text/html' } }), { ...env, ASSETS: assets });
      expect(res.status).toBe(404);
      expect(res.headers.get('Cache-Control')).toBe('no-store');
      expect(await res.text()).toBe('');
    }
  });
  it('有效分包保留缓存，只有缺失的文档导航回退到入口并保留查询参数', async () => {
    const assets = { fetch: async (input: Request | string) => {
      const req = new Request(input);
      const url = new URL(req.url);
      if (url.pathname === '/assets/good.js') return new Response('good', { headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'immutable' } });
      if (url.pathname === '/' && url.search === '?lang=zh-Hant') return new Response(req.method === 'HEAD' ? null : 'app');
      return new Response(null, { status: 404 });
    } };
    const bindings = { ...env, ASSETS: assets };
    const js = await worker.fetch(new Request('https://x/assets/good.js'), bindings);
    expect(js.headers.get('Cache-Control')).toBe('immutable');
    expect(await js.text()).toBe('good');
    const deep = 'https://x/calendar?lang=zh-Hant';
    for (const method of ['GET', 'HEAD']) {
      const page = await worker.fetch(new Request(deep, { method, headers: { Accept: 'text/html' } }), bindings);
      expect(page.status).toBe(200);
      expect(await page.text()).toBe(method === 'HEAD' ? '' : 'app');
    }
    expect((await worker.fetch(new Request(deep), bindings)).status).toBe(404);
  });
  it('WebKit 用 HTML 加载入口依赖，其他引擎保留首包提示，不改变响应内容和缓存策略', async () => {
    const link = '<./assets/react-test.js>; rel=preload; as=script';
    const variants = [
      ['AppleWebKit/605.1.15 Version/18 Safari/605.1.15', false],
      ['AppleWebKit/605.1.15 CriOS/125 Mobile/15E148', false],
      ['AppleWebKit/537.36 Chrome/132 Safari/537.36', true],
      ['Mozilla/5.0 Firefox/141', true],
      ['', true],
    ] as const;
    for (const [agent, hint] of variants) for (const path of ['/', '/index.html']) {
      const assets = { fetch: async (input: Request | string) => {
        const req = new Request(input);
        expect(req.url).toBe('https://x/?lang=zh-Hant');
        expect(req.headers.get('If-None-Match')).toBe('"old"');
        return new Response('app', { headers: { Link: link, Vary: 'Origin', ETag: '"new"', 'Cache-Control': 'max-age=0' } });
      } };
      const res = await worker.fetch(new Request('https://x' + path + '?lang=zh-Hant', {
        headers: { 'User-Agent': agent, 'If-None-Match': '"old"' },
      }), { ...env, ASSETS: assets });
      expect(res.headers.get('Link')).toBe(hint ? link : null);
      expect(res.headers.get('Vary')).toBe('Origin, User-Agent');
      expect(res.headers.get('ETag')).toBe('"new"');
      expect(res.headers.get('Cache-Control')).toBe('max-age=0');
      expect(await res.text()).toBe('app');
    }
  });
  it('WebKit 条件请求保持 304，非入口资源不受影响', async () => {
    const assets = { fetch: async () => new Response(null, { status: 304, headers: { Link: '<./main.js>; rel=preload', Vary: 'User-Agent' } }) };
    for (const path of ['/', '/assets/item.js']) {
      const res = await worker.fetch(new Request('https://x' + path, {
        method: 'HEAD', headers: { 'User-Agent': 'AppleWebKit/605.1' },
      }), { ...env, ASSETS: assets });
      expect(res.status).toBe(304);
      expect(res.body).toBeNull();
      expect(res.headers.get('Vary')).toBe('User-Agent');
      expect(res.headers.has('Link')).toBe(path !== '/');
    }
  });
  it('显式 index.html 在黄历应用内读入口，保留参数、请求方法和响应头', async () => {
    for (const method of ['GET', 'HEAD']) {
      const assets = { fetch: async (input: Request | string) => {
        const r = new Request(input);
        expect(r.url).toBe('https://x/?lang=zh-Hant');
        expect(r.method).toBe(method);
        return new Response(method === 'HEAD' ? null : 'app', { headers: { Link: '<./assets/main.js>; rel=preload' } });
      } };
      const res = await worker.fetch(new Request('https://x/index.html?lang=zh-Hant', { method }), { ...env, ASSETS: assets });
      expect(res.status).toBe(200);
      expect(res.headers.get('Location')).toBeNull();
      expect(res.headers.get('Link')).toContain('preload');
      expect(await res.text()).toBe(method === 'HEAD' ? '' : 'app');
    }
  });
  it('serves the free day leaf and treats everyone as free without accounts', async () => {
    const day = await worker.fetch(new Request('https://x/api/almanac/day?d=2026-12-06'), env);
    expect(day.status).toBe(200);
    expect((await day.json()).ganzhi).toBe('甲寅');
    const ent = await worker.fetch(new Request('https://x/api/entitlement'), env);
    expect(await ent.json()).toEqual({ status: 'free', signedIn: false });
    const ev = await worker.fetch(new Request('https://x/api/almanac', { method: 'POST', body: '{"kind":"event","month":"2026-12","event":"banjia"}' }), env);
    expect(ev.status).toBe(503);
  });
  it('没填资料的人问的同一句：算一次存着；带生日生肖的、别的部署、没编号的都现算不存（2026-12-29）', async () => {
    const box = new Map<string, Response>(), puts: Promise<unknown>[] = [];
    vi.stubGlobal('caches', { default: { match: async (r: Request) => box.get(r.url)?.clone(), put: async (r: Request, x: Response) => { box.set(r.url, x); } } });
    try {
      const today = new Date().toISOString().slice(0, 10), ctx = { waitUntil: (p: Promise<unknown>) => { puts.push(p); } };
      const ask = async (path: string, b: object, id: string | null = 'v1') => { const r = await worker.fetch(new Request(`https://x/api/almanac/${path}`, { method: 'POST', body: JSON.stringify(b) }), { ...env, ...(id ? { VERSION: { id } } : {}) }, ctx); await Promise.all(puts); expect(r.headers.get('Cache-Control')).toBe('no-store'); return [r.status, await r.text()]; };
      const plain = { m: today.slice(0, 7), e: 'banjia', from: today, scope: 'now' };
      const first = await ask('teaser', plain); expect(first[0]).toBe(200); expect(box.size).toBe(1);
      const k = [...box.keys()][0]; box.set(k, new Response('"存着的"')); expect(await ask('teaser', plain)).toEqual([200, '"存着的"']);
      expect(await ask('teaser', plain, null)).toEqual(first); // 没有部署编号：不查也不存
      expect(await ask('teaser', plain, 'v2')).toEqual(first); expect(box.size).toBe(2); // 换版重算
      for (const own of [{ gz: '丙子' }, { b: '子' }, { shan: '子' }, { pd: today }, { p: '1' }, { hr: '9-11' }]) expect((await ask('teaser', { ...plain, ...own }))[0], JSON.stringify(own)).toBeLessThan(500);
      expect((await ask('teaser', { ...plain, e: 'x' }))[0]).toBe(400); expect(box.size).toBe(2);
      expect((await ask('often', { d: today, n: 1, items: [{ e: 'banjia' }] }))[0]).toBe(200); expect(box.size).toBe(3);
      await ask('often', { d: today, n: 1, items: [{ e: 'banjia', zhu: { gz: '丙子' } }] }); expect(box.size).toBe(3);
    } finally { vi.unstubAllGlobals(); }
  }, 60000);
  it('一天、一个月：先给构建时算好的；没有的算一次存着，回答和现算的一样（2026-12-29，App 的月历线上现算要 10 秒）', async () => {
    const box = new Map<string, Response>(), puts: Promise<unknown>[] = [], ctx = { waitUntil: (p: Promise<unknown>) => { puts.push(p); } };
    vi.stubGlobal('caches', { default: { match: async (r: Request) => box.get(r.url)?.clone(), put: async (r: Request, x: Response) => { box.set(r.url, x); } } });
    vi.resetModules();
    try {
      const fresh = (await import('../worker/index')).default, cells = [{ date: '2027-02-01' }];
      const own = { ...env, VERSION: { id: 'v1' }, ASSETS: { fetch: async (u: Request | string) => (String(u).endsWith('/kb/months.json') ? new Response(JSON.stringify({ rules: RULESET_TAG, days: { '2027-02': cells } })) : new Response('', { status: 404 })) } };
      const ask = async (q: string) => { const r = await fresh.fetch(new Request(`https://x/api/almanac/${q}`), own, ctx); await Promise.all(puts); return { status: r.status, cc: r.headers.get('Cache-Control'), body: await r.json() }; };
      expect(await ask('month?m=2027-02&rules=x')).toEqual({ status: 200, cc: 'public, max-age=86400', body: { cells } }); expect(box.size).toBe(0);
      const live = await ask('month?m=2027-03'); expect(live).toEqual({ status: 200, cc: 'public, max-age=86400', body: { cells: calCells('2027-03') } }); expect(box.size).toBe(1);
      box.set([...box.keys()][0], new Response('{"cells":"存着的"}')); expect((await ask('month?m=2027-03&rules=别的写法')).body).toEqual({ cells: '存着的' });
      expect((await ask('month?m=bad')).status).toBe(400); expect((await ask('day?d=2027-02-30')).status).toBe(400); expect(box.size).toBe(1);
      expect((await ask('day?d=2027-02-06')).body).toEqual(JSON.parse(JSON.stringify(leafAnswer('2027-02-06'))));
    } finally { vi.unstubAllGlobals(); vi.resetModules(); }
  }, 60000);
  it('App 里 Google 登录回来的中转：只带登录要的几样，转回 huangli://login', async () => {
    const go = await worker.fetch(new Request('https://x/api/auth/google?provider=evil&code_challenge=abc&redirect_to=https%3A%2F%2Fwengualabs.com%2Fb'), { ...env, SUPABASE_URL: 'https://s.example' });
    expect(go.status).toBe(302); expect(go.headers.get('Location')).toBe('https://s.example/auth/v1/authorize?provider=google&code_challenge=abc&redirect_to=https%3A%2F%2Fwengualabs.com%2Fb');
    const r = await worker.fetch(new Request('https://x/api/auth/back?code=a%26b&evil=1&error=access_denied'), env);
    expect(r.status).toBe(302); expect(r.headers.get('Location')).toBe('huangli://login?code=a%26b&error=access_denied&'); expect(r.headers.get('Cache-Control')).toBe('no-store');
    // Google 跳回来常带「#」，浏览器一路带着；构建 6 按「?」切开取，也不能粘上
    const ok = await worker.fetch(new Request('https://x/api/auth/back?code=UUID'), env);
    expect(new URLSearchParams(`${ok.headers.get('Location')}#`.split('?')[1]).get('code')).toBe('UUID');
  });
  it('refuses forged tokens when accounts are configured', async () => {
    const res = await worker.fetch(new Request('https://x/api/almanac', { method: 'POST', headers: { Authorization: 'Bearer a.b.c' }, body: '{}' }), { ...env, SUPABASE_URL: 'https://example.invalid', SUPABASE_ANON_KEY: 'k' });
    expect(res.status).toBe(401);
  });
  it('CORS only for listed origins', async () => {
    const ok = await worker.fetch(new Request('https://x/api/almanac/day?d=2026-12-06', { headers: { Origin: 'https://wengualabs.com' } }), env);
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('https://wengualabs.com');
    const no = await worker.fetch(new Request('https://x/api/almanac/day?d=2026-12-06', { headers: { Origin: 'https://evil.example' } }), env);
    expect(no.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
  // 第三轮 M-09：打开一篇只读 kb/doc/<路径>.json，不读整本书 book/Bxxx.json；免费试读只限每本第一篇
  it('knowledge doc reads one file, not the whole book; trial rule unchanged', async () => {
    resetKnowledgeIndex();
    const doc = (path: string) => ({ path, title: path });
    const built = {
      index: { fields: [{ id: 'zeri', books: [{ id: 'B013', title: '', field: 'zeri', author: '', era: '', about: '', method: '', toc: [], docs: [doc('dianji/B013.md'), doc('dianji/B013-表.md')] }] }], docCount: 2 },
      docs: ['dianji/B013.md', 'dianji/B013-表.md'],
      data: [],
      titles: {},
      bookOf: { 'dianji/B013.md': 'B013', 'dianji/B013-表.md': 'B013' },
    };
    const kb: Record<string, unknown> = { 'built.json': built, 'doc/dianji/B013.md.json': '第一篇', 'doc/dianji/B013-表.md.json': '第二篇' };
    const seen: string[] = [];
    const assets = {
      fetch: async (u: string) => {
        const p = decodeURIComponent(new URL(u).pathname.replace(/^\/kb\//, ''));
        seen.push(p);
        return p in kb ? Response.json(kb[p]) : new Response('page');
      },
    };
    const get = (p: string, member = false) =>
      worker.fetch(new Request(`https://x/api/knowledge/doc?p=${encodeURIComponent(p)}`, member ? { headers: { Authorization: 'Bearer a.b.c' } } : {}), { ...env, ASSETS: assets });
    const first = await get('dianji/B013.md');
    expect(first.status).toBe(200);
    expect(((await first.json()) as { text: string }).text).toBe('第一篇');
    expect(seen).toEqual(['built.json', 'doc/dianji/B013.md.json']);
    expect((await get('dianji/B013-表.md')).status).toBe(401);
    resetKnowledgeIndex();
  });
});
