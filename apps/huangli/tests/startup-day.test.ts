import { afterEach, expect, it, vi } from 'vitest';
import { RULESET_TAG } from '../src/domain/almanacShared';
import { fetchLeaf, fetchOften, fetchZiliao, setZone } from '../src/services/api';

const boot = globalThis as { __huangliDay?: { url: string; date: string; snapshot: boolean; data: Promise<unknown> } };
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
  boot.__huangliDay = { url: dateUrl(date), date, snapshot: false, data: Promise.resolve({ date, ganzhi: '甲申' }) };
  const results = await Promise.all([fetchLeaf(date), fetchLeaf(date)]);
  expect(results).toEqual([{ date, ganzhi: '甲申' }, { date, ganzhi: '甲申' }]);
  expect(network).not.toHaveBeenCalled();
  expect(boot.__huangliDay).toBeUndefined();
});

it('预请求网络失败后，页面仍然发起正常请求', async () => {
  const date = '2027-01-06';
  const network = vi.fn().mockResolvedValue(Response.json({ date }));
  vi.stubGlobal('fetch', network);
  boot.__huangliDay = { url: dateUrl(date), date, snapshot: false, data: Promise.resolve(null) };
  await expect(fetchLeaf(date)).resolves.toEqual({ date });
  expect(network).toHaveBeenCalledOnce();
});

it('预请求后切日，不会把前一天的数据存到新日期', async () => {
  const date = '2027-01-08';
  const network = vi.fn().mockResolvedValue(Response.json({ date }));
  vi.stubGlobal('fetch', network);
  boot.__huangliDay = { url: dateUrl('2027-01-07'), date: '2027-01-07', snapshot: false, data: Promise.resolve({ date: '2027-01-07', ganzhi: '丙戌' }) };
  await expect(fetchLeaf(date)).resolves.toEqual({ date });
  expect(network).toHaveBeenCalledWith(dateUrl(date), { priority: 'high' });
});

function installPublicDay(date: string, rules = RULESET_TAG) {
  const leaf = { date, ganzhi: '甲申', yi: [], ji: [] };
  const z = { date, sections: [], hours: Array(12).fill({}) };
  const days = Array.from({ length: 8 }, (_, i) => ({
    date: new Date(Date.parse(date) + i * 86400000).toISOString().slice(0, 10),
    tiers: [{ tier: '平' }, { tier: '上吉' }],
  }));
  const data = { date, rules, leaf, z, events: ['chuxing', 'titou'], days };
  boot.__huangliDay = { url: dateUrl(date), date, snapshot: true, data: Promise.resolve(data) };
  return data;
}

it('通用快照按用户的顺序复用日签、时辰与常看，个人与海外结果单独请求', async () => {
  const date = '2027-02-11';
  setZone('Asia/Shanghai');
  const network = vi.fn().mockImplementation(async () => Response.json({ days: [] }));
  vi.stubGlobal('fetch', network);
  const x = installPublicDay(date);
  await expect(fetchOften(date, 1, [{ e: 'titou' }, { e: 'chuxing' }])).resolves.toEqual({
    days: [{ date, tiers: [{ tier: '上吉' }, { tier: '平' }] }],
  });
  await expect(fetchLeaf(date)).resolves.toEqual(x.leaf);
  await expect(fetchZiliao(date)).resolves.toEqual(x.z);
  expect(network).not.toHaveBeenCalled();
  await fetchOften(date, 1, [{ e: 'titou', couple: { bride: '子' } }]);
  await fetchOften(date, 1, [{ e: 'jiaqu' }]);
  setZone('America/New_York');
  await fetchOften(date, 1, [{ e: 'titou' }]);
  await fetchZiliao(date);
  expect(network).toHaveBeenCalledTimes(4);
  expect(network.mock.calls[3][0]).toContain('tz=-300');
});

it.each(['old', 'wrong-day', 'partial'])('拒绝规则过期、错日和损坏的快照 %s', async kind => {
  const date = kind === 'old' ? '2027-03-12' : kind === 'wrong-day' ? '2027-03-13' : '2027-03-14';
  const network = vi.fn().mockImplementation(async () => Response.json({ date }));
  vi.stubGlobal('fetch', network);
  const data = installPublicDay(date);
  if (kind === 'old') data.rules = 'old';
  if (kind === 'wrong-day') data.days[2].date = date;
  if (kind === 'partial') data.z.hours.length = 0;
  await expect(fetchLeaf(date)).resolves.toEqual({ date });
  expect(network).toHaveBeenCalledOnce();
});
