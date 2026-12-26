/** 第五轮 M-19：按需加载的栏目断网没取到，连上网只重新取这一块，不整页重载。 */
import { act, render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { lazyRetry } from '../src/ui/common';

it('断网时取失败显示「重试」；连上网自动再取，取到就显示栏目', async () => {
  let online = false;
  const spy = vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
  let n = 0;
  const Page = lazyRetry(() => (++n === 1 ? Promise.reject(new Error('offline')) : Promise.resolve(({ who }: { who: string }) => <p>典籍页 {who}</p>)));
  render(<Suspense fallback={<p>正在打开…</p>}><Page who="甲" /></Suspense>);
  expect(await screen.findByRole('button', { name: '重试' })).toBeTruthy();
  online = true;
  act(() => void window.dispatchEvent(new Event('online')));
  expect(await screen.findByText('典籍页 甲')).toBeTruthy();
  expect(n).toBe(2);
  spy.mockRestore();
});

it('联网时单个分包请求失败，点重试先重取分包并保留日期', async () => {
  const spy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  try {
    let calls = 0;
    const Page = lazyRetry(async () => {
      if (++calls <= 2) throw new Error('connection reset'); // 头一回自己再取一次
      return ({ date }: { date: string }) => <p>日期 {date}</p>;
    });
    render(<Suspense fallback={<p>正在打开…</p>}><Page date="2027-01-05" /></Suspense>);
    const retry = await screen.findByRole('button', { name: '重试' });
    await act(async () => { retry.click(); });
    expect(await screen.findByText('日期 2027-01-05')).toBeTruthy();
    expect(calls).toBe(3);
  } finally {
    spy.mockRestore();
  }
});

it('还在预取时进入页面只请求一次，分包到达就显示最新日期', async () => {
  let finish!: () => void;
  const gate = new Promise<void>(resolve => { finish = resolve; });
  const load = vi.fn(async () => {
    await gate;
    return ({ day }: { day: string }) => <p>选中 {day}</p>;
  });
  const Page = lazyRetry(load, '选日子');
  const pending = Page.preload();
  const view = render(<Page day="初一" />);
  expect(screen.getByRole('status').textContent).toContain('选日子');
  view.rerender(<Page day="初二" />);
  await act(async () => { finish(); await pending; });
  expect(screen.getByText('选中 初二')).toBeTruthy();
  expect(load).toHaveBeenCalledTimes(1);
});

it('预取失败不影响首次进入，关闭页面后迟到的错误不刷新其他栏目', async () => {
  let fail!: () => void;
  let calls = 0;
  const Page = lazyRetry(async () => {
    if (++calls === 1) throw Error('preload');
    if (calls === 2) await new Promise<void>((_, reject) => { fail = () => reject(Error('later')); });
    return () => <p>已重新打开</p>;
  });
  await Page.preload();
  const view = render(<Page />);
  view.unmount();
  await act(async () => { fail(); });
  render(<Page />);
  expect(await screen.findByText('已重新打开')).toBeTruthy();
  expect(calls).toBe(3);
});

it('连着等两块（日课单、再到单子）：从头一块算起，一共等过五秒就给重试，不从头再数', async () => {
  vi.useFakeTimers();
  try {
    let first!: () => void;
    const Inner = lazyRetry(() => new Promise<() => null>(() => {}), '单子'); // 连接挂住，一直不回
    const Outer = lazyRetry(() => new Promise<typeof Inner>((ok) => { first = () => ok(Inner); }), '日课单');
    render(<Outer />);
    await act(async () => { await vi.advanceTimersByTimeAsync(4000); first(); });
    expect(screen.getByRole('status').textContent).toBe('正在打开单子…');
    await act(async () => { await vi.advanceTimersByTimeAsync(1100); });
    expect(screen.getByRole('button', { name: '刷新重试' })).toBeTruthy();
  } finally { vi.useRealTimers(); }
});
