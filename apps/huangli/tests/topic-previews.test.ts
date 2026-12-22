// @vitest-environment node
// 这是 Worker 的测试：jsdom 的 AbortSignal 不能传给 Node 的 Request，会在 readDay 里被吞掉、快照永远读不到

import { afterEach, describe, expect, it, vi } from 'vitest';
import { RULESET_TAG } from '../src/domain/almanacShared';
import { publicTopicMonth } from '../server/almanac';
import * as almanac from '../server/almanac';
import { nextMonth, zeriPage } from '../server/zeri';
import { serveTopic } from '../worker/topics';

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); vi.unstubAllGlobals(); });
function data(date: string, id: 'banjia' | 'anzang' | 'manyue') {
  const m = date.slice(0, 7);
  const rows = [m, nextMonth(m), nextMonth(nextMonth(m))].map(month => publicTopicMonth(month, id)(date));
  return { date, rules: RULESET_TAG, events: { [id]: { day: rows[0].day!, months: rows.map(r => r.preview) } } };
}
const url = (id: string) => new URL('https://example.test/zeri/' + id);
const clock = (iso: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(iso)); };

describe('公开专题快照', () => {
  it.each([['banjia', '2026-12-31'], ['anzang', '2027-01-31'], ['manyue', '2028-02-29']] as const)('%s 在 %s 跨月与实时版一致，切繁体不重复读', async (id, date) => {
    clock(date + 'T22:30:00+08:00');
    const row = data(date, id);
    const assets = { fetch: vi.fn(async () => Response.json(row)) };
    const expected = [false, true].map(hant => zeriPage('/zeri/' + id, hant).html);
    const compute = vi.spyOn(almanac, 'teaserOf');
    for (const [i, path] of [id, id + '?lang=zh-Hant'].entries()) {
      const r = await serveTopic(url(path), assets);
      expect(r.status).toBe(200);
      expect((await r.text()) === expected[i]).toBe(true);
    }
    expect(assets.fetch).toHaveBeenCalledOnce();
    // 第十一轮 W-9（D-0038 第五节）：三个月里靠后的月份没有好日子，要往后找最近的一天；快照里的三个月仍不重算
    const last = nextMonth(nextMonth(date.slice(0, 7)));
    expect(compute.mock.calls.filter(([m]) => m <= last)).toHaveLength(0);
  });

  it('北京午夜后重新取新日，资源错日、缺失、版本不符或不是数据都回到实时计算', async () => {
    clock('2026-12-31T15:59:59Z');
    const old = data('2026-12-31', 'banjia');
    const assets = { fetch: vi.fn(async () => Response.json(old)) };
    const first = await serveTopic(url('banjia'), assets);
    expect(first.headers.get('cache-control')).toBe('public, max-age=1');
    vi.setSystemTime(new Date('2026-12-31T16:00:00Z'));
    const target = zeriPage('/zeri/banjia', false).html;
    const fresh = data('2027-01-01', 'banjia');
    const computed = vi.spyOn(almanac, 'teaserOf');
    for (const source of [
      assets, { fetch: async () => Response.json({ ...fresh, rules: 'old' }) },
      { fetch: async () => Response.json({ ...fresh, events: {} }) },
      { fetch: async () => Response.json({ ...fresh, events: { banjia: { ...fresh.events.banjia, months: [] } } }) },
      { fetch: async () => new Response('<html>app</html>') },
      { fetch: async () => new Response('{', { headers: { 'Content-Type': 'application/json' } }) },
      { fetch: async () => { throw Error('unavailable'); } },
    ]) {
      const r = await serveTopic(url('banjia'), source);
      expect((await r.text()) === target).toBe(true);
    }
    expect(assets.fetch).toHaveBeenCalledTimes(2);
    expect(computed.mock.calls.filter(([m]) => m <= '2027-03')).toHaveLength(7 * 3); // 之后的月份只在找最近好日子时算
  });
  it('目录、婚嫁、非法路径不读快照，繁体重定向和分享网址保留语言', async () => {
    const assets = { fetch: vi.fn(async () => new Response('404')) };
    expect((await serveTopic(new URL('https://example.test/zeri?lang=zh-Hant'), assets)).headers.get('location')).toBe('https://example.test/huangli/zeri/?lang=zh-Hant');
    for (const id of ['', 'jiaqu']) {
      const r = await serveTopic(url(id + '?lang=zh-Hant'), assets);
      expect(await r.text()).toContain('property="og:url" content="https://wengualabs.com/huangli/zeri/' + id + '?lang=zh-Hant"');
    }
    const bad = await serveTopic(url('missing'), assets);
    expect(bad.status).toBe(404);
    expect(bad.headers.get('cache-control')).toBe('no-store');
    expect(assets.fetch).not.toHaveBeenCalled();
  });
  it('缓存写入在后台执行，不阻塞页面；命中后不再渲染', async () => {
    let done!: () => void;
    const gate = new Promise<void>(ok => { done = ok; });
    const put = vi.fn(() => gate);
    const match = vi.fn().mockResolvedValueOnce(undefined).mockResolvedValueOnce(new Response('hit'));
    vi.stubGlobal('caches', { default: { put, match } });
    const ctx = { waitUntil: vi.fn() };
    const source = { fetch: vi.fn() };
    const r = await serveTopic(url(''), source, ctx);
    expect(r.status).toBe(200);
    expect(ctx.waitUntil).toHaveBeenCalledOnce();
    expect(put).toHaveBeenCalledOnce();
    done();
    await ctx.waitUntil.mock.calls[0][0];
    expect(await (await serveTopic(url(''), source, ctx)).text()).toBe('hit');
    expect(put).toHaveBeenCalledOnce();
  }, 4000);
});
