import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const asked: string[] = [];
vi.mock('../src/services/api', async (old) => ({
  ...(await old<typeof import('../src/services/api')>()),
  fetchTeaser: async (m: string, e: string) => {
    asked.push(e);
    if (e === 'jiaqu') throw new Error('/api/almanac/teaser 400 couple');
    return { top: 1, flat: 0, part: '上旬', best: { date: `${m}-20`, tier: '次吉', ties: 1 } };
  },
}));
import { newCommission, saveCommission } from '../src/domain/pro';
import { ProView } from '../src/ui/ProView';

window.scrollTo = vi.fn() as never;
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} unobserve() {} } as never;
globalThis.IntersectionObserver ??= class { observe() {} disconnect() {} unobserve() {} } as never;

afterEach(cleanup);
it('搜「过大礼」点进婚嫁日课，还没选生肖：过大礼照样给日子，不被嫁娶那一件带倒（r11-8）', async () => {
  localStorage.clear();
  const c = { ...newCommission('marriage', '2027-01'), home: true };
  saveCommission(c);
  render(<ProView query={`c=${c.id}`} entitlement="free" onRetryEntitlement={() => {}} />);
  await vi.waitFor(() => expect(document.body.textContent).toMatch(/「纳采」[\s\S]*2月20日/), 4000);
  expect(asked).not.toContain('jiaqu');
  expect(document.body.textContent).not.toContain('这次没加载出来');
});
