/**
 * 今日「常看」编辑面板（2026-12-14 创始人反馈：删、加事项后关不上）：面板很长，往下翻着加事项时顶上的「完成」看不见。
 * 底下另有一颗「完成」（手机上跟着屏幕走），点它、点顶上那颗、按 Esc 都能收起，改过的事项留着。
 */
import { fireEvent, render, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { TodayView } from '../src/ui/TodayView';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x');
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => vi.unstubAllGlobals());

const chips = (c: HTMLElement) => [...c.querySelectorAll('.today-quick button.is-often')].map((b) => b.childNodes[0].textContent);

it('删一件、加一件以后，底下的「完成」、顶上的「完成」、Esc 都能收起面板，改动保留', async () => {
  const r = render(<TodayView date="2026-12-15" onDate={() => {}} onPick={() => {}} member free={false} />);
  const c = r.container;
  await waitFor(() => expect(chips(c).length).toBeGreaterThan(0));
  const before = chips(c);
  const open = () => fireEvent.click(c.querySelector('.today-often-edit')!);
  const pick = () => c.querySelector('.today-often-pick');

  open();
  fireEvent.click(pick()!.querySelector('p button')!); // 去掉第一件
  fireEvent.click([...pick()!.querySelectorAll('p button')].find((b) => b.textContent!.startsWith('+') && !b.textContent!.includes(before[0]!))!); // 加另一件
  fireEvent.click(pick()!.querySelector('.today-often-done')!);
  expect(pick()).toBeNull();
  const after = chips(c);
  expect(after).not.toContain(before[0]);
  expect(after.length).toBe(before.length);

  open();
  expect(c.querySelector('.today-often-edit')!.textContent).toBe('完成');
  open(); // 顶上那颗
  expect(pick()).toBeNull();

  open();
  fireEvent.keyDown(pick()!, { key: 'Escape' });
  expect(pick()).toBeNull();
  expect(chips(c)).toEqual(after);
});
