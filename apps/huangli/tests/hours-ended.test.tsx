/** 今日页好时辰一行：当天好时辰都过了，「已过」并进同一个括号（「13–15点（未时，已过）」），不连排两个括号。 */
import { render, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { TodayView } from '../src/ui/TodayView';
import { setWhereCn } from '../src/services/api';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x');
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));

it('好时辰都过了的晚上：最上面先给明天的好时辰（D-0042 第二节第 4 条，不再当头一句「今天的好时辰都已过」）', async () => {
  setWhereCn(true);
  vi.setSystemTime(new Date('2026-12-13T23:30:00+08:00')); // 北京深夜，当天的好时辰都已过
  const r = render(<TodayView date="2026-12-13" onDate={() => {}} onPick={() => {}} member free={false} />);
  await waitFor(() => expect(r.container.querySelector('.leaf-hours')).not.toBeNull(), { timeout: 15000 });
  const t = r.container.querySelector('.leaf-hours')!.textContent ?? '';
  expect(t).toMatch(/^明天/);
  expect(r.container.textContent).not.toMatch(/今天的好时辰都已过/);
  expect(t).not.toContain('）（');
}, 60000);
