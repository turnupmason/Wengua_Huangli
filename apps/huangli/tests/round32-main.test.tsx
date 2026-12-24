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

describe('填完一格接着点按钮', () => {
  const setup = () => {
    const ok = vi.fn(), card = vi.fn();
    render(<><section data-testid="card" onClick={card}><input aria-label="时辰" /><button onClick={ok}>定稿</button></section><Feel /></>);
    screen.getByLabelText('时辰').focus();
    fireEvent.mouseDown(screen.getByText('定稿'), { clientX: 100, clientY: 400 });
    return { ok, card };
  };
  it('页面挪了位置、这一下落在别处：照按下时的那个算，别处不算', () => {
    const { ok, card } = setup();
    fireEvent.click(screen.getByTestId('card'), { clientX: 100, clientY: 400 });
    expect(ok).toHaveBeenCalledTimes(1);
    expect(card).toHaveBeenCalledTimes(1); // 只有按钮那一下冒上来的，落空的那一下不算
  });
  it('正常点中只算一次；手指划开的不算', () => {
    const a = setup(); fireEvent.click(screen.getByText('定稿'), { clientX: 100, clientY: 400 }); expect(a.ok).toHaveBeenCalledTimes(1); cleanup();
    const b = setup(); fireEvent.click(screen.getByTestId('card'), { clientX: 100, clientY: 460 }); expect(b.ok).not.toHaveBeenCalled();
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
