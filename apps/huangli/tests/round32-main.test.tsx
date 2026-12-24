/** 第二十九批·界面：换了一页不冒「回到刚才」；日课单候选不等婚期就先列、资料到了又重排。资料均为虚构。 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import * as api from '../src/services/api';
import { newCommission, saveCommission } from '../src/domain/pro';
import { Feel } from '../src/ui/Feel';
import { ProView } from '../src/ui/ProView';

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe('「回到刚才」', () => {
  const jump = async (from: string, to: string) => {
    location.hash = from; vi.stubGlobal('innerHeight', 800); vi.stubGlobal('scrollY', 1500);
    render(<><button onClick={() => { location.hash = to; vi.stubGlobal('scrollY', 0); }}>点</button><Feel /></>);
    fireEvent.click(screen.getByText('点'));
    await new Promise((f) => setTimeout(f, 200));
    return !!screen.queryByText(/回到刚才/);
  };
  it('同一页里跳远了给', async () => { expect(await jump('#/pick?e=titou', '#/pick?e=titou&d=2027-01-05')).toBe(true); });
  it('打印预览、打开一份单子、换一件事，都是换了一页，不给', async () => {
    expect(await jump('#/pro?c=1', '#/pro?c=1&print=client&v=1')).toBe(false); cleanup();
    expect(await jump('#/pro', '#/pro?c=1')).toBe(false); cleanup();
    expect(await jump('#/pick?e=titou', '#/pick?e=banjia')).toBe(false);
  });
});

it('婚嫁日课：婚期的资料没到，安床先说正在筛日；到了一次列好，不换次序', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-24T04:00:00Z'));
  const day = (date: string, level: '上吉' | '次吉') => ({ date, ganzhi: '庚子', lunarLabel: '四月十六', jianchu: '定', level, reasons: [], cautions: [], ji: [] });
  let come = () => {};
  const wed = new Promise<void>((f) => { come = f; });
  vi.spyOn(api, 'fetchEvent').mockImplementation(async (month, event) => {
    if (event === 'jiaqu') await wed;
    return { days: month !== '2028-05' ? [] : event === 'jiaqu' ? [day('2028-05-24', '上吉')] : [day('2028-05-03', '上吉'), day('2028-05-20', '次吉')], nextGood: null, yearWarn: [] } as never;
  });
  vi.spyOn(api, 'fetchBasis').mockResolvedValue({ rows: [], judged: day('2028-05-03', '上吉') } as never);
  const c = { ...newCommission('marriage', '2028-05'), office: '甲堂', master: '甲', months: 1, couple: { bride: '丑', groom: '巳' }, items: ['jiaqu', 'anchuang'], choices: {} };
  saveCommission(c as never);
  const { container } = render(<ProView query={`c=${c.id}`} entitlement="member" onRetryEntitlement={() => {}} />);
  const card = () => within(container.querySelector<HTMLElement>('#pro-item-anchuang')!);
  await waitFor(() => expect(api.fetchEvent).toHaveBeenCalled());
  await new Promise((f) => setTimeout(f, 80));
  expect(card().getByText(/正在筛日/)).toBeTruthy();
  expect(container.querySelector('#pro-item-anchuang .pro-cands')).toBeNull();
  come();
  const list = () => [...container.querySelectorAll('#pro-item-anchuang .pro-cands li .pro-d b')].map((x) => x.textContent).join();
  await waitFor(() => expect(list()).toMatch(/5月/));
  const first = list();
  await new Promise((f) => setTimeout(f, 120));
  expect(list()).toBe(first);
});
