import { afterEach, expect, it, vi } from 'vitest';
import { RULESET_TAG } from '../src/domain/almanacShared';
import { fetchLeaf } from '../src/services/api';

const boot = globalThis as { __huangliDay?: { url: string; response: Promise<Response | null> } };
const dateUrl = (d: string) => `/api/almanac/day?d=${d}&rules=${encodeURIComponent(RULESET_TAG)}`;
afterEach(() => {
  delete boot.__huangliDay;
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('并行日签只接管一次，组件并发读取不再下载', async () => {
  const date = '2027-01-05';
  const network = vi.fn();
  vi.stubGlobal('fetch', network);
  boot.__huangliDay = { url: dateUrl(date), response: Promise.resolve(Response.json({ date })) };
  const results = await Promise.all([fetchLeaf(date), fetchLeaf(date)]);
  expect(results).toEqual([{ date }, { date }]);
  expect(network).not.toHaveBeenCalled();
  expect(boot.__huangliDay).toBeUndefined();
});

it('预请求网络失败后，页面仍然发起正常请求', async () => {
  const date = '2027-01-06';
  const network = vi.fn().mockResolvedValue(Response.json({ date }));
  vi.stubGlobal('fetch', network);
  boot.__huangliDay = { url: dateUrl(date), response: Promise.resolve(null) };
  await expect(fetchLeaf(date)).resolves.toEqual({ date });
  expect(network).toHaveBeenCalledOnce();
});

it('预请求后切日，不会把前一天的数据存到新日期', async () => {
  const date = '2027-01-08';
  const network = vi.fn().mockResolvedValue(Response.json({ date }));
  vi.stubGlobal('fetch', network);
  boot.__huangliDay = { url: dateUrl('2027-01-07'), response: Promise.resolve(Response.json({ date: '2027-01-07' })) };
  await expect(fetchLeaf(date)).resolves.toEqual({ date });
  expect(network).toHaveBeenCalledWith(dateUrl(date), { priority: 'high' });
});
