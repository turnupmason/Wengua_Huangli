import { StrictMode } from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useNetOnce } from '../src/ui/common';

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
