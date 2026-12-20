import { calendarDates } from '../src/domain/calendarDates';
import { RULESET_TAG } from '../src/domain/almanacShared';
import { act, renderHook } from '@testing-library/react';
import { peekOften, peekZiliao, setZone } from '../src/services/api';
import { useLeaf, useRemote } from '../src/ui/common';

const rules = `rules=${encodeURIComponent(RULESET_TAG)}`;

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('翻到已预取的日期首帧就有目标日，没存过的日期不能冒用上次结果', () => {
  const start = '2026-12-12', next = '2026-12-13';
  localStorage.setItem('huangli.days.v2', JSON.stringify({ [rules + '|' + next]: { date: next } }));
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  const { result, rerender } = renderHook((d: string) => useLeaf(d), { initialProps: start });
  rerender(next);
  expect(result.current.data?.date).toBe(next);
  expect(result.current.loading).toBe(false);
  rerender('2026-12-14');
  expect(result.current.loading).toBe(true);
  expect(result.current.data?.date).not.toBe(next);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('首帧时辰按目标小时偏移量读取，常看按事项、资料、办事地逐项匹配', () => {
  const date = '2027-07-12';
  setZone('Asia/Shanghai');
  localStorage.setItem('huangli.ziliao.v14', JSON.stringify({ [date]: { date }, [date + '@-240']: { date, tz: -240 } }));
  localStorage.setItem('huangli.often.v1', JSON.stringify({ [rules + '|' + date + '|' + JSON.stringify([{ e: 'titou' }, {}])]: { tier: '平' } }));
  expect(peekZiliao(date)).toEqual({ date });
  expect(peekOften(date, [{ e: 'titou' }, { e: 'chuxing' }])).toEqual([{ tier: '平' }, undefined]);
  expect(peekOften(date, [{ e: 'titou', zhu: { gz: '庚午' } }])).toEqual([undefined]);
  setZone('America/New_York');
  expect(peekZiliao(date)).toEqual({ date, tz: -240 });
  expect(peekOften(date, [{ e: 'titou' }])).toEqual([undefined]);
});

it('升级后不复用旧规则的日签、月历与常看结果，新日签仍可离线读取', async () => {
  const { fetchLeaf, peekLeaf, fetchMonth } = await import('../src/services/api');
  const date = '2026-12-13';
  const old = { date, ji: ['合寿木开生坟'] };
  const current = { date, ji: ['合寿木', '开生坟'] };
  setZone('Asia/Shanghai');
  localStorage.setItem('huangli.days.v2', JSON.stringify({ [date]: old }));
  localStorage.setItem('huangli.month.v1', JSON.stringify({ '2026-12': [old] }));
  localStorage.setItem('huangli.often.v1', JSON.stringify({ [date + '|' + JSON.stringify([{ e: 'titou' }, {}])]: { tier: '平' } }));
  expect(peekLeaf(date)).toBeNull();
  expect(peekOften(date, [{ e: 'titou' }])).toEqual([undefined]);
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json(current))
    .mockResolvedValueOnce(Response.json({ cells: calendarDates('2026-12') })));
  expect(await fetchLeaf(date)).toEqual(current);
  expect(await fetchMonth('2026-12')).toEqual(calendarDates('2026-12'));
  expect(peekLeaf(date)).toEqual(current);
  expect(fetch).toHaveBeenCalledTimes(2);
  // WebKit 还会保存一天 HTTP 响应，只换本地键仍会把旧响应写进新缓存。
  for (const [url] of vi.mocked(fetch).mock.calls) {
    expect(new URL(String(url), 'https://example.org').searchParams.get('rules')).toBe(RULESET_TAG);
  }
});

it('已预热的公开月历和日签不依赖磁盘，换地区后释放内存快照', async () => {
  const { fetchLeaf, fetchMonth, peekLeaf, peekMonth } = await import('../src/services/api');
  const date = '2033-06-04';
  const month = date.slice(0, 7);
  setZone('Asia/Tokyo');
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json({ date, ganzhi: '甲子' }))
    .mockResolvedValueOnce(Response.json({ cells: calendarDates(month) })));
  const leaf = await fetchLeaf(date);
  const grid = await fetchMonth(month);
  localStorage.removeItem('huangli.days.v2');
  localStorage.removeItem('huangli.month.v1');
  expect(peekLeaf(date)).toBe(leaf);
  expect(peekMonth(month)).toBe(grid);
  setZone('Asia/Shanghai');
  expect(peekLeaf(date)).toBeNull();
  expect(peekMonth(month)).toBeNull();
});

it('相同快照不再重绘，真实的新答复仍会替换预览', async () => {
  const first = { v: 1 };
  const next = { v: 2 };
  const load = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(next);
  let renders = 0;
  const { result } = renderHook(() => {
    renders++;
    return useRemote('test', load, () => first);
  });
  expect(result.current.data).toBe(first);
  expect(result.current.loading).toBe(false);
  const before = renders;
  await act(async () => {});
  expect(load).toHaveBeenCalledTimes(1);
  expect(renders).toBe(before);
  await act(async () => result.current.retry());
  expect(result.current.data).toBe(next);
});
