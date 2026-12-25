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

describe('8.02 存满了、存坏了、两个标签页、撤回', () => {
  it('存满了：先清掉能再取的黄历缓存，自己记的照样存得进；还是满的抛错并喊一声', async () => {
    const real = Storage.prototype.setItem;
    let room = false;
    Storage.prototype.setItem = function (k: string, v: string) { if (!room && Object.keys(this).some((x) => x === 'huangli.days.v2' || x === 'huangli.often.v1')) throw new DOMException('full', 'QuotaExceededError'); real.call(this, k, v); };
    const heard: string[] = [];
    const on = (e: Event) => heard.push((e as CustomEvent<string>).detail);
    window.addEventListener('huangli:full', on);
    try {
      room = true;
      localStorage.setItem('huangli.days.v2', '{"a":1}');
      localStorage.setItem('huangli.often', '["titou"]');
      room = false;
      await import('../src/services/storage');
      expect(() => localStorage.setItem('huangli.often.v1', '{}')).toThrow(); // 缓存自己存不下，不去挤别的
      expect(localStorage.getItem('huangli.days.v2')).toBe('{"a":1}');
      localStorage.setItem('huangli.family.v1', '[]');
      expect([localStorage.getItem('huangli.family.v1'), localStorage.getItem('huangli.days.v2'), localStorage.getItem('huangli.often')]).toEqual(['[]', null, '["titou"]']);
      expect(heard).toEqual([]);
      room = true; localStorage.setItem('huangli.often.v1', '{}'); room = false;
      const drop = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {});
      expect(() => localStorage.setItem('huangli.family.v1', '[1]')).toThrow();
      drop.mockRestore();
      expect(heard).toEqual(['huangli.family.v1']);
      expect(localStorage.getItem('huangli.family.v1')).toBe('[]');
    } finally { Storage.prototype.setItem = real; window.removeEventListener('huangli:full', on); }
  });
  it('点了「去掉」没存下、那一处自己没说的：底下说一声没能存下来', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { Feel } = await import('../src/ui/Feel');
    const full = (k: string) => window.dispatchEvent(new CustomEvent('huangli:full', { detail: k }));
    const view = render(<><button type="button" onClick={() => full('huangli.family.v1')}>改过公历</button><button type="button" onClick={() => full('huangli.last.v1')}>理发</button><Feel /></>);
    fireEvent.click(view.getByText('理发')); // 顺手记的那几样存不下，不打扰
    await new Promise((r) => setTimeout(r, 90));
    expect(view.container.textContent).not.toContain('没能存下来');
    fireEvent.click(view.getByText('改过公历'));
    await waitFor(() => expect(view.getByRole('status').textContent).toContain('没能存下来'));
  });
  it('「撤回」只撤刚才那一下：这几秒里又记了别的，不把后来记的盖掉', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { Feel } = await import('../src/ui/Feel');
    const set = (xs: string[]) => localStorage.setItem('huangli.family.v1', JSON.stringify(xs));
    set(['外婆', '爸爸']);
    const view = render(<><button type="button" aria-label="去掉外婆" onClick={() => set(['爸爸'])}>去掉</button><Feel /></>);
    fireEvent.click(view.getByRole('button', { name: '去掉外婆' }));
    fireEvent.click(await view.findByRole('button', { name: '撤回' }));
    expect(localStorage.getItem('huangli.family.v1')).toBe('["外婆","爸爸"]');
    fireEvent.click(view.getByRole('button', { name: '去掉外婆' }));
    const undo = await view.findByRole('button', { name: '撤回' });
    set(['爸爸', '小美']);
    fireEvent.click(undo);
    expect(localStorage.getItem('huangli.family.v1')).toBe('["爸爸","小美"]');
    expect(view.getByRole('status').textContent).toBe('后来又改过，撤不回来了');
  });
  it('另一个标签页改了「我家」，这一页跟着变；没变的不重排', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1990-06-15' }] }));
    const { useJia } = await import('../src/services/jia');
    const { result } = renderHook(() => useJia());
    const was = result.current[0];
    act(() => { window.dispatchEvent(new Event('storage')); });
    expect(result.current[0]).toBe(was);
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1990-06-15', nvBirth: '1992-02-03' }] }));
    act(() => { window.dispatchEvent(new Event('storage')); });
    expect(result.current[0].nvBirth).toBe('1992-02-03');
    act(() => result.current[1]({ ...result.current[0], time: '09:30' }));
    expect(JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets[0]).toMatchObject({ nvBirth: '1992-02-03', time: '09:30' });
  });
  it.each(['{坏', 'undefined', 'null', '{}', ''])('「我家」存坏了（%s）：再填能存进去，读不懂的那份原样留着', async (raw) => {
    localStorage.setItem('huangli.jia.v2', raw);
    const { useJia, jiaKept } = await import('../src/services/jia');
    const { result } = renderHook(() => useJia());
    act(() => result.current[1]({ birth: '1990-06-15' }));
    expect(jiaKept()).toBe(true);
    expect(JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets[0].birth).toBe('1990-06-15');
    expect(localStorage.getItem('huangli.jia.bad')).toBe(raw || null);
  });
  it('「就定这天」存到一半满了：说没存下，就真的一样没动；看不懂的日子不算', async () => {
    const { readPicked, setPicked } = await import('../src/services/picked');
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ titou: '2027-01-08', banjia: ['2027-13-45', '2027-03-06'], kaiye: 'x' }));
    expect(readPicked()).toEqual({ titou: ['2027-01-08'], banjia: ['2027-03-06'] });
    const real = Storage.prototype.setItem, was = localStorage.getItem('huangli.picked.v1');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) { if (k === 'huangli.picked.info.v1') throw new Error('full'); real.call(this, k, v); });
    expect(setPicked('titou', '2027-02-02')).toBe(false);
    expect(localStorage.getItem('huangli.picked.v1')).toBe(was);
  });
  it('日课单里夹了一张空的，别的照列', async () => {
    const { deleteCommission, loadCommissions, newCommission, recentSheets, saveCommission } = await import('../src/domain/pro');
    const c = { ...newCommission('marriage', '2027-01'), client: '甲先生、乙女士（虚构）' };
    localStorage.setItem('huangli.pro.v1', JSON.stringify([null, c]));
    expect(loadCommissions().map((x) => x.client)).toEqual(['甲先生、乙女士（虚构）']);
    expect(saveCommission({ ...c, client: '丙先生（虚构）' })).toBe(true);
    localStorage.setItem('huangli.pro.v1', 'null');
    expect(saveCommission(c)).toBe(true);
    expect(loadCommissions()).toHaveLength(1);
    // 存到一半、缺了几栏的：不列（列了整页打不开），也不替人删
    const half = { id: 'x', type: 'marriage', client: '丁女士（虚构）' };
    localStorage.setItem('huangli.pro.v1', JSON.stringify([{}, half, c]));
    expect(recentSheets().rows).toHaveLength(1);
    expect(saveCommission({ ...c, client: '丙先生（虚构）' })).toBe(true);
    expect(deleteCommission(c.id)).toBe(true);
    expect(JSON.parse(localStorage.getItem('huangli.pro.v1')!)).toEqual([{}, half]);
  });
});

/** 十种存坏了的样子：空字、半截、别的东西、老版本格式。 */
const BAD = ['', '{', 'null', '[]', '{}', '"x"', '7', '[null]', '[{}]', '{"a":null}', '{"sets":[null],"cur":0}', '{"2026-12-24":null}'];
describe('8.02 记着的随便哪一项存坏了：当没填过，不把整页带倒', () => {
  it.each(BAD)('坟向、过世的人、新人、为谁办、圈的日子存成 %s：每件事照样排得出', async (bad) => {
    for (const k of ['huangli.wang', 'huangli.fen', 'huangli.zuoqi', 'huangli.couple', 'huangli.hunGz', 'huangli.restDays', 'huangli.who::titou', 'huangli.who::*', 'huangli.said', 'huangli.lingzheng', 'huangli.qiming.fav.v1', 'huangli.pro.v1']) localStorage.setItem(k, bad);
    const { pickDefaultsFor, readCouple, readFen, readRest, readWang } = await import('../src/services/pickArgs');
    const { EVENT_LIST } = await import('../src/domain/almanacShared');
    const of = pickDefaultsFor({ birth: '1988-06-15', sex: '男', single: true }, '2026-12-24');
    for (const e of EVENT_LIST) expect(of(e.id).wangGz, e.id).toBeUndefined();
    expect([readWang(), readFen(), readRest(), readCouple()]).toEqual(['', '', [], { bride: '', groom: '', noWengGu: false, noFumu: false }]);
    const { zaoDay } = await import('../src/ui/dianji/tools/AnzaoTool');
    expect(zaoDay('2026-12-24')).toBe('');
  });
  it('存得好好的照样读回来', async () => {
    localStorage.setItem('huangli.wang', '"1938-02-03"'); localStorage.setItem('huangli.fen', '"子"'); localStorage.setItem('huangli.restDays', '["2026-12-26",7]'); localStorage.setItem('huangli.couple', '{"bride":"午","groom":"子","noFumu":true}');
    const { readCouple, readFen, readRest, readWang } = await import('../src/services/pickArgs');
    expect([readWang(), readFen(), readRest(), readCouple()]).toEqual(['1938-02-03', '子', ['2026-12-26'], { bride: '午', groom: '子', noWengGu: false, noFumu: true }]);
  });
});
describe('8.06 名字、数目极端的', () => {
  it('人情账带几角几分的，合计写到分', async () => {
    const { byWho } = await import('../src/services/gifts');
    const [x] = byWho({ a: { who: '阿强', in: true, n: 5.2, what: '生日', date: '2026-12-01' }, b: { who: '阿强', in: true, n: 13.14, what: '生日', date: '2026-12-02' }, c: { who: '阿强', n: 88.88, what: '结婚', date: '2026-12-03' } });
    expect([x.got, x.gave]).toEqual([18.34, 88.88]);
  });
  it('名字太长按字截，不把表情截成半个', async () => {
    const { sanitizeJia } = await import('../src/services/jia');
    const j = sanitizeJia({ name: '欧阳慕容诸葛司马上官夏👨‍👩‍👧', birth: '1990-06-15', kids: [{ name: '小糯米团子大宝🍡🍡', birth: '2020-01-02' }] })!;
    expect(j.kids![0].name).toBe('小糯米团子大宝🍡');
    expect(() => encodeURIComponent(j.name! + j.kids![0].name)).not.toThrow();
  });
  it('拼起来的表情（一家人、国旗、换肤色的）不拆成几张脸，页面和分享图都一样', async () => {
    const { tidyUser } = await import('../src/ui/tidy'), { wrapRows } = await import('../src/domain/shareImage');
    const wide = new Intl.Segmenter('zh', { granularity: 'grapheme' });
    for (const e of ['👨‍👩‍👧‍👦', '🇨🇳', '👍🏽', '👰‍♀️', '❤️']) {
      const { container } = render(<p>{tidyUser(`还有 3 天，${e}小美过生日`)}</p>);
      expect([...container.querySelectorAll('*'), container].some((n) => [...n.childNodes].some((t) => t.nodeType === 3 && t.textContent!.includes(e)))).toBe(true);
      expect(container.textContent).toContain(e);
      expect(wrapRows((t) => [...wide.segment(t)].length, `小美${e}小美`, 3).join('|')).toContain(e);
      cleanup();
    }
  });
});

describe('8.16 在微信里打开：存不了文件的，照实说，不当成存好了', () => {
  const WX = 'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36 MicroMessenger/8.0.49.2600(0x28003133) WeChat/arm64';
  beforeEach(() => { vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(WX); URL.createObjectURL ??= () => 'blob:x'; URL.revokeObjectURL ??= () => {}; });
  it('认得微信、QQ、微博里打开的；浏览器自己的不算', async () => {
    const { inChat } = await import('../src/services/platform');
    expect(inChat()).toBe(true);
    for (const [ua, yes] of [['Mozilla/5.0 (iPhone) AppleWebKit Mobile/15E148 QQ/9.1.0.0', true], ['Mozilla/5.0 (iPhone) Weibo (iPhone16,2__weibo__14)', true], ['Mozilla/5.0 (Linux; Android 13) Chrome/109 Mobile Safari/537.36 MQQBrowser/14.9', false], ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1', false]] as const) { vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua); expect(inChat(), ua).toBe(yes); }
  });
  it('放日历、存图、存备份：不点下载，不说「已下载」，不记成存过', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {}), said: string[] = [], on = (e: Event) => void said.push(String((e as CustomEvent).detail));
    window.addEventListener('huangli:said', on);
    const { deliverIcs } = await import('../src/ui/AddToCalendar');
    expect(await deliverIcs([{ title: '搬家', date: '2027-01-08', url: '' }], '搬家')).toMatch(/^没能放进日历.*在浏览器打开/);
    const { deliverPng } = await import('../src/domain/shareDelivery');
    expect(await deliverPng(new File(['x'], 'a.png', { type: 'image/png' }))).toBe('fail');
    const { saveAll } = await import('../src/ui/KeepPanel');
    expect(await saveAll()).toBe(false);
    expect(said).toEqual([expect.stringMatching(/^没能存下来/)]);
    expect(Object.keys(localStorage).filter((k) => /saved/.test(k))).toEqual([]);
    expect(click).not.toHaveBeenCalled();
    window.removeEventListener('huangli:said', on);
  });
});

it('8.07「放进手机日历」手快点两下：只下一份，也不记成「换过一回」', async () => {
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: ['2027-03-06'] }));
  const { CalendarButton } = await import('../src/ui/AddToCalendar');
  URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
  const down = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const { container } = render(<CalendarButton name="搬家" days={() => [{ date: '2027-03-06', title: '搬家', url: 'https://x.test/#/pick?e=banjia&m=2027-03&d=2027-03-06' }]} />);
  const b = container.querySelector('button')!;
  fireEvent.click(b);
  await waitFor(() => { expect(down).toHaveBeenCalledTimes(1); expect(b.disabled).toBe(false); });
  fireEvent.click(b);
  await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
  expect(down).toHaveBeenCalledTimes(1);
  expect(JSON.parse(localStorage.getItem('huangli.picked.info.v1')!)['banjia|2027-03-06']).not.toHaveProperty('w');
});
