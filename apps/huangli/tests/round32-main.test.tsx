/** 第二十九批·界面：换了一页不冒「回到刚才」；日课单候选不等婚期就先列、资料到了又重排。资料均为虚构。 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import * as api from '../src/services/api';
import { noShousi } from '../src/domain/booksSay';
import { newCommission, saveCommission } from '../src/domain/pro';
import { Feel } from '../src/ui/Feel';
import { HourClock } from '../src/ui/HourViews';
import { ProView } from '../src/ui/ProView';

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

it('「受死」不念出来：和别的一起列时去掉它，不剩「凶日「月害」凶日」', () => {
  expect(noShousi('理发这类小事也不宜（逢「受死」「月害」凶日）')).toBe('理发这类小事也不宜（逢「月害」凶日）');
  expect(noShousi('逢「月害」「受死」凶日')).toBe('逢「月害」凶日');
  expect(noShousi('这天逢受死日')).toBe('这天是凶日');
});

it('现在这个时辰刚好冲家里人：小标只写「现在」，冲谁写在格子里，不挤成一个宽过格子的小标', () => {
  const hours = [...'子丑寅卯辰巳午未申酉戌亥'].map((zhi, i) => ({ zhi, range: `${(i * 2 + 23) % 24}–${(i * 2 + 1) % 24} 点`, verdict: '大吉' })) as unknown as Parameters<typeof HourClock>[0]['hours'];
  const cell = (go?: string) => { cleanup(); render(<HourClock hours={hours} caption="" now="午" go={go} far={new Set(['午'])} chong={new Map([['午', '妻子']])} />); return document.querySelector('li.is-now')!; };
  expect([...cell().querySelectorAll('.zl-now')].map((x) => x.textContent)).toEqual(['现在']);
  expect(cell().textContent).toContain('冲妻子');
  expect(cell('午').textContent).toMatch(/你走时.*长途避.*照常走/);
});

describe('「回到刚才」', () => {
  const jump = async (from: string, to: string) => {
    location.hash = from; vi.stubGlobal('innerHeight', 800); vi.stubGlobal('scrollY', 1500);
    render(<><button onClick={() => { location.hash = to; vi.stubGlobal('scrollY', 0); }}>点</button><Feel /></>);
    fireEvent.click(screen.getByText('点'));
    await new Promise((f) => setTimeout(f, 200));
    return !!screen.queryByText(/回到刚才/);
  };
  it('同一页里跳远了给', async () => { expect(await jump('#/pick?e=titou', '#/pick?e=titou&d=2027-01-05')).toBe(true); });
  it('慢机器：先冒出来再换页的，换了就收走', async () => {
    location.hash = '#/pro?c=1'; vi.stubGlobal('innerHeight', 800); vi.stubGlobal('scrollY', 1500);
    render(<><button onClick={() => vi.stubGlobal('scrollY', 0)}>定为此日</button><Feel /></>);
    fireEvent.click(screen.getByText('定为此日'));
    await screen.findByText(/回到刚才/);
    history.replaceState(null, '', '#/pro?c=1&print=client&v=1'); // 不发 hashchange，同「那一下早过了」
    await waitFor(() => expect(screen.queryByText(/回到刚才/)).toBeNull());
  });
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

describe('键盘', () => {
  it('按「完成」键盘收起；表单照常提交；拼音没选好字的回车不算', async () => {
    const sent = vi.fn((e: Event) => e.preventDefault());
    render(<><input aria-label="称呼" /><input type="search" aria-label="搜" /><input type="date" aria-label="生日" /><form onSubmit={(e) => sent(e.nativeEvent)}><input aria-label="姓" /><button>算</button></form><Feel /></>);
    const a = screen.getByLabelText('称呼') as HTMLInputElement, s = screen.getByLabelText('搜') as HTMLInputElement, f = screen.getByLabelText('姓') as HTMLInputElement;
    fireEvent.touchStart(f); expect(f.enterKeyHint).toBe('done'); // iPhone 等到 focusin 再写就晚了
    const d = screen.getByLabelText('生日') as HTMLInputElement; fireEvent.touchStart(d); expect(d.enterKeyHint ?? '').toBe(''); // 日期格出的是日历，碰一下时不动它
    a.focus(); expect(a.enterKeyHint).toBe('done');
    fireEvent.keyDown(a, { key: 'Enter', isComposing: true }); fireEvent.keyDown(a, { key: 'Enter', keyCode: 229 });
    await new Promise((r) => setTimeout(r, 10)); expect(document.activeElement).toBe(a);
    fireEvent.keyDown(a, { key: 'Enter' }); await new Promise((r) => setTimeout(r, 10)); expect(document.activeElement).toBe(document.body);
    s.focus(); expect(s.enterKeyHint).toBe('search');
    f.focus(); fireEvent.keyDown(f, { key: 'Enter' }); fireEvent.submit(f.form!); await new Promise((r) => setTimeout(r, 10));
    expect(sent).toHaveBeenCalledTimes(1); expect(document.activeElement).toBe(document.body);
  });
});

it('婚嫁日课：婚期的资料没到，安床先说正在挑日子；到了一次列好，不换次序', async () => {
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
  expect(container.querySelector('#pro-item-anchuang .alm-wait')?.textContent).toMatch(/正在挑日子/); // 不拆行的 span 把这句分成两段，读整段
  expect(container.querySelector('#pro-item-anchuang .pro-cands')).toBeNull();
  come();
  const list = () => [...container.querySelectorAll('#pro-item-anchuang .pro-cands li .pro-d b')].map((x) => x.textContent).join();
  await waitFor(() => expect(list()).toMatch(/5月/));
  const first = list();
  await new Promise((f) => setTimeout(f, 120));
  expect(list()).toBe(first);
});
