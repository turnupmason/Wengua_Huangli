// @vitest-environment jsdom
/** 盲审五 w60m-1：免费次数用完后，填过的生日要清得掉，次数不还。 */
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Tools, { readyTools } from '../src/ui/dianji/ToolRun';
import { dropSaved, toolSaved, toolTried } from '../src/domain/dianji';

afterEach(() => { cleanup(); localStorage.clear(); });
it('清掉一项不动别的，次数照旧', () => {
  localStorage.setItem('huangli.toolTrial', JSON.stringify({ hehun: '2020-01-01' }));
  localStorage.setItem('huangli.toolTrial.last', JSON.stringify({ hehun: { a: 1 }, guansha: { b: 2 } }));
  dropSaved('hehun');
  expect([toolSaved('hehun'), toolSaved('guansha'), toolTried('hehun')]).toEqual([undefined, { b: 2 }, true]);
});
it('小儿关煞：点一下，生日和结果都没了，仍是用完', async () => {
  await readyTools();
  localStorage.setItem('huangli.toolTrial', JSON.stringify({ guansha: '2020-01-01' }));
  localStorage.setItem('huangli.toolTrial.last', JSON.stringify({ guansha: { birth: '2019-03-08', time: '09:30' } }));
  const { container } = render(<Tools id="guansha" trial spent />);
  fireEvent.click(await screen.findByRole('button', { name: '清掉填的和结果' }));
  await waitFor(() => expect(container.textContent).not.toMatch(/2019年3月8日/));
  expect(toolSaved('guansha')).toBeUndefined();
  expect(screen.queryByRole('button', { name: '清掉填的和结果' })).toBeNull();
  expect(container.textContent).toMatch(/免费 1 次已用完/);
}, 60000);
