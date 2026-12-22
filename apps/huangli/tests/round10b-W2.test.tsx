// @vitest-environment jsdom
// 第十轮复测 W 组：日课单带「我家」资料打开不出错（八种单子都开一遍）、从别处直接进丧事日课
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { NEW_TYPES, loadCommissions, newCommission, saveCommission } from '../src/domain/pro';
import { ProView } from '../src/ui/ProView';

window.scrollTo = vi.fn() as never;
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} unobserve() {} } as never;
globalThis.IntersectionObserver ??= class { observe() {} disconnect() {} unobserve() {} } as never;
afterEach(() => { cleanup(); localStorage.clear(); });
const jia = () => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我们家', birth: '1984-11-02', nvBirth: '1986-03-20', kids: [{ name: '二宝', birth: '2026-12-05' }], places: [{ name: '新房', shan: '子', newHome: true }] }] }));

describe('日课单带「我家」资料', () => {
  it('哪种单子都打得开（v12-N7 显示带入哪一套时，丧事单曾打不开）', () => {
    jia();
    for (const t of NEW_TYPES) {
      const c = { ...newCommission(t, '2027-01'), home: true };
      saveCommission(c);
      const v = render(<ProView query={`c=${c.id}`} entitlement="free" onRetryEntitlement={() => {}} />);
      expect(v.container.textContent, t).not.toContain('打不开');
      expect(v.container.querySelector('#pro-review, .pro-items'), t).toBeTruthy();
      cleanup();
    }
  });
  it('#/pro?new=sangshi&chubin=…：建好家用丧事单，出殡日和过世日都带过去（p19-7）', async () => {
    jia();
    localStorage.setItem('huangli.zuoqi', '"2026-12-20"');
    render(<ProView query="new=sangshi&chubin=2026-12-26&anzang=坏" entitlement="free" onRetryEntitlement={() => {}} />);
    await waitFor(() => expect(loadCommissions()).toHaveLength(1));
    const c = loadCommissions()[0];
    expect([c.type, c.home, c.death, c.choices.chubin?.date, c.choices.anzang]).toEqual(['sangshi', true, '2026-12-20', '2026-12-26', undefined]);
  });
});
