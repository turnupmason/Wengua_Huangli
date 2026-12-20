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
      if (++calls === 1) throw new Error('connection reset');
      return ({ date }: { date: string }) => <p>日期 {date}</p>;
    });
    render(<Suspense fallback={<p>正在打开…</p>}><Page date="2027-01-05" /></Suspense>);
    const retry = await screen.findByRole('button', { name: '重试' });
    await act(async () => { retry.click(); });
    expect(await screen.findByText('日期 2027-01-05')).toBeTruthy();
    expect(calls).toBe(2);
  } finally {
    spy.mockRestore();
  }
});
