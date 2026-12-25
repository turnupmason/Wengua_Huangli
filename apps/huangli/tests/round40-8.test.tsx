/** 第三十三批第 8 组：断网、空壳答复、存不了、坏资料、过零点这些极端情况。 */
import { act, cleanup, fireEvent, render, renderHook, waitFor } from '@testing-library/react';
import { calendarDates } from '../src/domain/calendarDates';
import { RULESET_TAG } from '../src/domain/almanacShared';

const ruled = (k: string) => `rules=${encodeURIComponent(RULESET_TAG)}|${k}`;
const reply = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
const leaf = (date: string) => ({ date, ganzhi: '壬申', yi: ['祭祀'], ji: ['动土'], tiers: {} });

beforeEach(() => { vi.resetModules(); localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); vi.restoreAllMocks(); localStorage.clear(); });

describe('8.01 服务器答了个空壳（代理、运营商、酒店 Wi-Fi）', () => {
  it.each([['{}', {}], ['null', null], ['[]', []], ['别的一天', { date: '2020-01-01', ganzhi: '壬申', yi: [], ji: [] }]])('撕页回 %s：当没取到，不存；网好了再取就有', async (_n, shell) => {
    const { fetchLeaf, peekLeaf } = await import('../src/services/api');
    let good = false;
    vi.stubGlobal('fetch', vi.fn(() => reply(good ? leaf('2031-05-06') : shell)));
    await expect(fetchLeaf('2031-05-06')).rejects.toThrow();
    expect(localStorage.getItem('huangli.days.v2')).toBeNull();
    good = true;
    expect((await fetchLeaf('2031-05-06')).yi).toEqual(['祭祀']);
    expect(peekLeaf('2031-05-06')?.ganzhi).toBe('壬申');
  });
  it('手机里已经存进空壳的（以前的版本）：不拿来用，再取一次就好', async () => {
    localStorage.setItem('huangli.days.v2', JSON.stringify({ [ruled('2031-05-06')]: {} }));
    localStorage.setItem('huangli.ziliao.v14', JSON.stringify({ '2031-05-06': {} }));
    const { fetchLeaf, peekLeaf, peekZiliao } = await import('../src/services/api');
    vi.stubGlobal('fetch', vi.fn(() => reply(leaf('2031-05-06'))));
    expect(peekLeaf('2031-05-06')).toBeNull();
    expect(peekZiliao('2031-05-06')).toBeNull();
    expect((await fetchLeaf('2031-05-06')).ji).toEqual(['动土']);
  });
  it('常看的几件、选日子、月历、典籍回空壳：都算没取到，不记着', async () => {
    const api = await import('../src/services/api'), kb = await import('../src/services/knowledge');
    vi.stubGlobal('fetch', vi.fn(() => reply({})));
    await expect(api.fetchOften('2031-05-06', 1, [{ e: 'titou' }])).rejects.toThrow();
    await expect(api.fetchEvent('2031-05', 'banjia')).rejects.toThrow();
    await expect(api.fetchMonth('2031-05')).rejects.toThrow();
    await expect(kb.fetchDianjiIndex()).rejects.toThrow();
    await expect(kb.fetchDianjiDoc('dianji/B007.md')).rejects.toThrow();
    expect(localStorage.length).toBe(0);
    const cells = calendarDates('2031-05');
    vi.stubGlobal('fetch', vi.fn((u: string) => reply(/month/.test(u) ? { cells } : { path: 'dianji/B007.md', text: '正文' })));
    expect(await api.fetchMonth('2031-05')).toHaveLength(cells.length);
    expect((await kb.fetchDianjiDoc('dianji/B007.md')).text).toBe('正文');
  });
  it('问会员回空壳：说没取到，不当成「免费」（会把存着的会员资料清掉）', async () => {
    const { useEntitlement } = await import('../src/services/entitlement');
    localStorage.setItem('huangli.event.v2', '{"a":1}');
    vi.stubGlobal('fetch', vi.fn(() => reply({})));
    const { result } = renderHook(() => useEntitlement());
    await waitFor(() => expect(result.current.state).toBe('error'));
    expect(localStorage.getItem('huangli.event.v2')).toBe('{"a":1}');
  });
});

describe('8.01 没连上：一页只说一遍，点一次「重试」全页都再取', () => {
  it('点了哪一处的「重试」，页脚的会员状态也一起再问', async () => {
    const { useEntitlement } = await import('../src/services/entitlement');
    const { retryAll } = await import('../src/ui/common');
    let up = false;
    vi.stubGlobal('fetch', vi.fn(() => (up ? reply({ status: 'member', signedIn: true }) : reply({}, 500))));
    const { result } = renderHook(() => useEntitlement());
    await waitFor(() => expect(result.current.state).toBe('error'));
    up = true;
    act(() => retryAll());
    await waitFor(() => expect(result.current.state).toBe('member'));
    const n = vi.mocked(fetch).mock.calls.length;
    act(() => retryAll()); // 已经取到的不再问
    expect(vi.mocked(fetch).mock.calls.length).toBe(n);
  });
  it('日历那句已经给了「重试」，复制那一处只留半句；日历好了它自己再说清', async () => {
    const { LeafNotice } = await import('../src/ui/CalendarBasis');
    const { useNetOnce } = await import('../src/ui/common');
    const day = { data: null, error: new Error('almanac 500'), loading: false, dataKey: null, retry: () => {} };
    const Grid = () => { useNetOnce(new Error('almanac 500'), 0); return <button type="button">重试</button>; };
    const view = render(<><Grid /><LeafNotice day={day} /></>);
    expect(view.getAllByRole('button')).toHaveLength(1);
    expect(view.getByRole('status').textContent).toBe('连上网后就能复制。');
    view.rerender(<><LeafNotice day={day} /></>);
    expect(view.getByRole('alert').textContent).toBe('这天的宜忌暂时没取到，无法复制。重试');
  });
  it('解梦、出行这几样结果没取到时，页头「先按免费的算」那句收着', async () => {
    const { Fetching } = await import('../src/ui/dianji/toolKit');
    const { useNetOnce } = await import('../src/ui/common');
    const Head = () => (useNetOnce(Error(), 1) ? <p>刚才没连上</p> : null);
    const again = vi.fn(), heard = vi.fn();
    window.addEventListener('huangli:again', heard);
    const view = render(<><Head /><Fetching what="解梦资料" busy={false} net retry={again} /></>);
    expect(view.queryByText('刚才没连上')).toBeNull();
    fireEvent.click(view.getByRole('button', { name: '重试' }));
    expect(again).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledTimes(1);
    window.removeEventListener('huangli:again', heard);
    view.rerender(<><Head /><Fetching what="解梦资料" busy={false} net={false} retry={again} /></>);
    expect(view.getByText('刚才没连上')).toBeTruthy();
  });
});

describe('8.01 服务器一直不吭声：到点就算没取到，不一直等', () => {
  it.each([
    ['核对分享', 26000, async () => (await import('../src/services/api')).verifyLink('d=2031-05-06')],
    ['给分享链接签名', 26000, async () => (await import('../src/services/api')).signLink('d=2031-05-06')],
    ['每天一句', 11000, async () => (await import('../src/services/digest')).digest()],
    ['典籍一篇', 26000, async () => (await import('../src/services/knowledge')).fetchDianjiDoc('dianji/B007.md')],
  ] as const)('%s', async (_n, ms, ask) => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    vi.useFakeTimers();
    let end = '';
    void ask().then(() => { end = '好了'; }, () => { end = '没取到'; });
    await vi.dynamicImportSettled();
    await vi.advanceTimersByTimeAsync(ms);
    expect(end).toBe('没取到');
  });
});

describe('8.02 浏览器不让存（阻止所有 Cookie）', () => {
  it('碰一下 localStorage 就抛的，换成空的：读得到空、枚举得到空、存的时候照样抛，页面照开', async () => {
    const real = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } });
    try {
      await import('../src/services/storage');
      expect(localStorage.getItem('huangli.jia.v2')).toBeNull();
      expect(Object.keys(localStorage)).toEqual([]);
      expect(localStorage.length).toBe(0);
      expect(() => localStorage.removeItem('x')).not.toThrow();
      expect(() => localStorage.setItem('x', '1')).toThrow();
      const { loadStore } = await import('../src/services/jia');
      expect(loadStore().sets.length).toBeLessThan(2);
    } finally {
      delete (window as { localStorage?: Storage }).localStorage;
      if (real) Object.defineProperty(window, 'localStorage', real);
    }
  });
});
