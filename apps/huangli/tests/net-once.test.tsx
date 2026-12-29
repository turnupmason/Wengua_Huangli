import { StrictMode } from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useNetOnce, useRemote } from '../src/ui/common';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function Notice({ name, rank, problem = true, count }: {
  name: string; rank: number; problem?: boolean; count?: () => void;
}) {
  count?.();
  const say = useNetOnce(problem, rank);
  return say && problem ? <div role="alert">{name}</div> : null;
}

it('在线挂载详情不触发月历额外渲染，服务器错误分别显示', () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  const grid = vi.fn();
  const view = render(<><Notice name="月历" rank={0} count={grid} /><Notice name="日签" rank={3} /></>);
  expect(grid).toHaveBeenCalledTimes(1);
  expect(view.getAllByRole('alert')).toHaveLength(2);
});

it('弱网、服务器忙（设备还算在线）也只说一次；日期不对这类各说各的', () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  const Bad = ({ name, rank, msg }: { name: string; rank: number; msg: string }) => (useNetOnce(new Error(msg), rank) ? <div role="alert">{name}</div> : null);
  const view = render(<><Bad name="月历" rank={0} msg="Load failed" /><Bad name="日签" rank={3} msg="almanac 503" /><Bad name="时辰" rank={4} msg="almanac 400" /></>);
  expect(view.getAllByRole('alert').map((x) => x.textContent)).toEqual(['月历', '时辰']);
});

it('点一处「重试」，同一页没取到的一起再取', async () => {
  let up = false;
  const load = vi.fn(() => (up ? Promise.resolve('有了') : Promise.reject(new Error('Load failed'))));
  const One = ({ id }: { id: string }) => { const r = useRemote(id, load); return r.error ? <button type="button" onClick={r.retry}>{`重试${id}`}</button> : <p>{r.data}</p>; };
  const view = render(<><One id="a" /><One id="b" /></>);
  const btn = await view.findByRole('button', { name: '重试a' });
  await view.findByRole('button', { name: '重试b' });
  up = true;
  fireEvent.click(btn);
  await waitFor(() => expect(view.getAllByText('有了')).toHaveLength(2));
});

it('断网只显示优先级最高的错误，同级先到先显示，恢复或卸载后交给下一项', () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  const page = (grid: boolean, leaf: boolean, other: boolean) => <StrictMode>
    {leaf && <Notice name="日签" rank={3} />}
    {other && <Notice name="第二项" rank={3} />}
    <Notice name="月历" rank={0} problem={grid} />
  </StrictMode>;
  const view = render(page(true, true, true));
  expect(view.getByRole('alert').textContent).toBe('月历');
  view.rerender(page(false, true, true));
  expect(view.getByRole('alert').textContent).toBe('日签');
  view.rerender(page(false, false, true));
  expect(view.getByRole('alert').textContent).toBe('第二项');
  online.mockReturnValue(true);
  view.rerender(page(true, true, true));
  expect(view.getAllByRole('alert')).toHaveLength(3);
  view.unmount();
  online.mockReturnValue(false);
  expect(render(<Notice name="时辰" rank={4} />).getByRole('alert').textContent).toBe('时辰');
});
