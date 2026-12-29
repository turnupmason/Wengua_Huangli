import { afterEach, expect, it, vi } from 'vitest';
import { RULESET_TAG } from '../src/domain/almanacShared';
import { fetchLeaf, fetchOften, fetchZiliao, peekLeaf, peekTerms, peekOften, peekPublicOften, peekZiliao, setZone } from '../src/services/api';

const boot = globalThis as { __huangliDay?: { url: string; date: string; snapshot: boolean; value?: unknown; data: Promise<unknown> } };
const dateUrl = (d: string) => `/api/almanac/day?d=${d}&rules=${encodeURIComponent(RULESET_TAG)}`;
afterEach(() => {
  delete boot.__huangliDay;
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('普通月历首帧即可复制已到的精简日签，后续读取仍共用原结果', async () => {
  const date = '2027-03-16';
  const value = { date, ganzhi: '甲申', yi: ['出行'], ji: [] };
  const network = vi.fn();
  vi.stubGlobal('fetch', network);
  boot.__huangliDay = { url: dateUrl(date), date, snapshot: false, data: Promise.resolve(value), value };
  expect(peekLeaf('2027-03-17')).toBeNull();
  expect(peekLeaf(date)).toBe(value);
  expect(peekTerms(date)).toBeNull();
  expect(await fetchLeaf(date)).toBe(value);
  expect(network).not.toHaveBeenCalled();
});

it('精简日签必须与当前规则、日期和宜忌结构一致才用于首帧', () => {
  const date = '2027-03-19';
  const value = { date, ganzhi: '甲申', yi: [], ji: [] };
  for (const entry of [{ value: { ...value, date: '2027-03-20' } }, { value: { ...value, ji: null } },
    { value, url: dateUrl(date) + '-old' }, { value, snapshot: true }]) {
    boot.__huangliDay = { url: dateUrl(date), date, snapshot: false, data: Promise.resolve(null), ...entry };
    expect(peekLeaf(date)).toBeNull();
  }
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
  expect(network).toHaveBeenCalledWith(dateUrl(date), { priority: 'high', signal: expect.any(AbortSignal) });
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
  // 时辰的答复要是这一天的才算数（第三十三批 8.01：空壳、错日当没取到），假答复带上日期
  const network = vi.fn().mockImplementation(async () => Response.json({ date, days: [] }));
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

it('首帧可读精确时区的交节、时辰和等级，切换到同偏移的其他城市不串用', async () => {
  const date = '2027-03-14';
  setZone('America/New_York');
  const x = installPublicDay(date);
  const terms = ['交节', '交中气', '次日'];
  const z = { ...x.z, sections: [{ id: '当地' }] };
  const days = x.days.map(d => ({ ...d, tiers: [{ tier: '凶' }, { tier: '平' }] }));
  const ny = { offset: -240, z, days, extra: { kaoshi: { tier: '次吉' } } };
  const value = { ...x, terms, local: { 'America/New_York': ny } };
  Object.assign(boot.__huangliDay!, { value, data: Promise.resolve(value) });
  expect(peekLeaf(date)).toEqual(x.leaf);
  expect(peekZiliao(date)).toEqual(z);
  expect(peekTerms(date)).toEqual(terms);
  expect(peekPublicOften(date, 1, [{ e: 'kaoshi' }, { e: 'chuxing' }])?.days[0].tiers).toEqual([{ tier: '次吉' }, { tier: '凶' }]);
  expect(peekPublicOften(date, 2, [{ e: 'kaoshi' }])).toBeNull();
  expect(peekPublicOften(date, 1, [{ e: 'titou', zhu: { gz: '庚午' } }])).toBeNull();
  expect(peekPublicOften(date, 1, [{ e: 'titou', couple: { bride: '子' } }])).toBeNull();
  expect(peekTerms('2027-03-15')).toBeNull();
  setZone('America/Toronto');
  expect(peekPublicOften(date, 1, [{ e: 'chuxing' }])).toBeNull();
  setZone('America/New_York');
  ny.offset = -300;
  expect(peekZiliao(date)).toBeNull();
  expect(peekPublicOften(date, 1, [{ e: 'chuxing' }])).toBeNull();
});

it('请求期间改时区，旧结果只写入发起请求的城市', async () => {
  const date = '2027-03-13';
  const items = [{ e: 'chuxing' as const }];
  setZone('America/New_York');
  const x = installPublicDay(date);
  const ny = { offset: -300, z: x.z, days: x.days };
  boot.__huangliDay!.data = Promise.resolve({ ...x, local: { 'America/New_York': ny } });
  const inFlight = fetchOften(date, 2, items);
  setZone('Asia/Shanghai');
  await inFlight;
  expect(peekOften(date, items)).toEqual([undefined]);
  setZone('America/New_York');
  expect(peekOften(date, items)).toEqual([{ tier: '平' }]);
});

it('日签预请求与接口共用两次机会，超时后手动重试重新获得完整预算', async () => {
  vi.useFakeTimers();
  try {
    const date = '2028-06-08';
    boot.__huangliDay = { url: dateUrl(date), date, snapshot: false, data: Promise.resolve(null) };
    const network = vi.fn()
      .mockImplementationOnce(() => new Promise(() => {}))
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(Response.json({ date }));
    vi.stubGlobal('fetch', network);
    const failed = expect(fetchLeaf(date)).rejects.toThrow('timeout');
    await vi.advanceTimersByTimeAsync(5001);
    await failed;
    expect(network).toHaveBeenCalledTimes(1);
    expect(network.mock.calls[0][1].cache).toBe('reload');
    const retried = fetchLeaf(date);
    await vi.advanceTimersByTimeAsync(401);
    expect(await retried).toEqual({ date });
    expect(network).toHaveBeenCalledTimes(3);
  } finally { vi.useRealTimers(); }
});

it('日签缓存为合法 JSON 的 null 时，仍可读取并重新写入', async () => {
  const date = '2031-07-18';
  localStorage.setItem('huangli.days.v2', 'null');
  const network = vi.fn().mockResolvedValue(Response.json({ date }));
  vi.stubGlobal('fetch', network);
  expect(await fetchLeaf(date)).toEqual({ date });
  expect(network).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem('huangli.days.v2')).toContain(date);
});

it('交节表按公历日定位，次日交节、已知空日、范围外和残缺行有不同含义', () => {
  const start = Date.parse('2027-03-13') / 86400000;
  const next = ['', '', '次日交节'];
  vi.stubGlobal('__huangliTerms', { rules: RULESET_TAG, start, days: [0, next, ['不完整'], [false, '', '']] });
  expect(peekTerms('2027-03-12')).toBeNull();
  expect(peekTerms('2027-03-13')).toEqual(['', '', '']);
  expect(peekTerms('2027-03-14')).toEqual(next);
  expect(peekTerms('2027-03-15')).toBeNull();
  expect(peekTerms('2027-03-16')).toBeNull();
  expect(peekTerms('2027-03-17')).toBeNull();
  vi.stubGlobal('__huangliTerms', { rules: 'old', start, days: [0] });
  expect(peekTerms('2027-03-13')).toBeNull();
});
