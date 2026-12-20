import { calendarDates } from '../src/domain/calendarDates';
import { RULESET_TAG } from '../src/domain/almanacShared';
import { fetchEvent, fetchLeaf, fetchMonth, fetchOften, fetchZiliao, peekLeaf, peekOften, peekZiliao, setZone } from '../src/services/api';

const rules = 'rules=' + encodeURIComponent(RULESET_TAG) + '|';
const date = '1992-02-29';
const month = '1992-02';
afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('已有多笔远期缓存时，刚写入的历史日签、时辰、月历、择日和常看都可留存', async () => {
  setZone('Asia/Shanghai');
  const sizes = { 'huangli.days.v2': 12, 'huangli.ziliao.v14': 10, 'huangli.month.v1': 6, 'huangli.event.v2': 6, 'huangli.often.v1': 1200 };
  for (const [key, n] of Object.entries(sizes)) {
    const prefix = key === 'huangli.ziliao.v14' ? '' : rules;
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(Array.from({ length: n }, (_, i) => [prefix + '2031-01-' + i, {}]))));
  }
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json({ date }))
    .mockResolvedValueOnce(Response.json({ date }))
    .mockResolvedValueOnce(Response.json({ cells: calendarDates(month) }))
    .mockResolvedValueOnce(Response.json({ month }))
    .mockResolvedValueOnce(Response.json({ days: [{ date, tiers: [{ tier: '平' }] }] })));
  await fetchLeaf(date);
  await fetchZiliao(date);
  await fetchMonth(month);
  await fetchEvent(month, 'banjia');
  await fetchOften(date, 1, [{ e: 'titou' }]);
  expect.soft(peekLeaf(date)?.date).toBe(date);
  expect.soft(peekZiliao(date)?.date).toBe(date);
  expect.soft(peekOften(date, [{ e: 'titou' }])).toEqual([{ tier: '平' }]);
  for (const [key, n] of Object.entries(sizes)) {
    const keys = Object.keys(JSON.parse(localStorage.getItem(key)!));
    expect.soft(keys, key).toHaveLength(n);
    expect.soft(keys.some(k => k.includes(month)), key).toBe(true);
  }
});
