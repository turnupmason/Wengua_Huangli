// @vitest-environment jsdom
/** 今天对你：没填生日的只在点了以后问、填完当场变自己的、换人、免费与会员、出处点得开。资料全是虚构的。 */
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { loadStore, type Jia } from '../src/services/jia';
import { ForMe, ForMeAhead } from '../src/ui/ForMe';

const TODAY = '2026-12-22';
const bodies: string[] = [];
const go = vi.fn(), asked = vi.fn();
const put = (jia: Jia) => { localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] })); window.dispatchEvent(new Event('huangli:jia-changed')); };
const text = (c: Element, s = '.leaf-foryou') => c.querySelector(s)?.textContent?.replace(/\s|\u2060|\u200b/g, '') ?? '';
beforeEach(() => {
  localStorage.clear(); bodies.length = 0; go.mockClear(); asked.mockClear();
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${TODAY}T10:00:00+08:00`));
  Element.prototype.scrollIntoView = vi.fn();
  window.addEventListener('huangli:open-account', asked);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x'); bodies.push(String(init?.body ?? url.search));
    const a = await handleAlmanacRequest(
      { method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) },
      { supabaseUrl: '', supabaseAnonKey: '', member: async () => false },
    );
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => { cleanup(); window.removeEventListener('huangli:open-account', asked); vi.useRealTimers(); vi.unstubAllGlobals(); });

const COUPLE = { name: '我们家', birth: '1996-05-18', nvBirth: '1998-04-09', self: '男', kids: [{ name: '大宝', birth: '2021-06-01' }] } as Jia;
const ready = (c: Element) => waitFor(() => expect(c.querySelectorAll('.fm-four button').length).toBeGreaterThan(0), { timeout: 8000 });
const dateBox = (c: Element) => waitFor(() => { const x = c.querySelector<HTMLInputElement>('.fm-ask input[type="date"]'); expect(x).not.toBeNull(); return x!; }, { timeout: 8000 });

describe('今天对你', () => {
  it('没填生日：平常不占地方；点了只问生日一项，填完当场是自己的、先给一句最近哪天顺，生日不发出去（D-0042：r02-3、L01-4、L02-2）', async () => {
    const bare = render(<ForMe date={TODAY} />).container;
    expect(bare.innerHTML).toBe('');
    const { container: c } = render(<ForMe date={TODAY} ask />);
    const box = await dateBox(c);
    expect(c.querySelectorAll('.fm-ask input, .fm-ask select').length).toBe(1);
    fireEvent.submit(c.querySelector('.fm-ask')!); expect(c.querySelector('.fm-ask [role=alert]')?.textContent).toBe('先填你的生日。'); // 空着点：不存，说差什么（盲审七 y43m-3）
    fireEvent.change(box, { target: { value: '2003-07-09' } });
    fireEvent.submit(c.querySelector('.fm-ask')!);
    await ready(c);
    expect(text(c)).toMatch(/往后看，(周|下周).（12月\d+日），.*顺/);
    expect(c.querySelectorAll('.fm-four button').length).toBe(4);
    expect(loadStore().sets[0]).toMatchObject({ single: true, birth: '2003-07-09' });
    expect(bodies.join()).not.toMatch(/2003-07-09|2003-7-9/);
  });
  it('一家人的先问清是哪一位，记到自己名下', async () => {
    put({ name: '我们家', kids: [{ name: '小宝', birth: '2026-10-05' }] } as Jia);
    const { container: c } = render(<ForMe date={TODAY} ask />);
    fireEvent.change(await dateBox(c), { target: { value: '1998-04-09' } });
    const ok = c.querySelector<HTMLButtonElement>('.fm-ask button[type="submit"]')!;
    fireEvent.submit(c.querySelector('.fm-ask')!); expect(c.querySelector('.fm-ask [role=alert]')?.textContent).toBe('先点你是哪一位。'); // 没选不存（盲审七 y43m-3）
    fireEvent.click(within(c as HTMLElement).getByText('我是妻子'));
    expect(c.querySelector('.fm-ask [role=alert]')).toBeNull(); expect(ok.disabled).toBe(false);
    fireEvent.submit(c.querySelector('.fm-ask')!);
    await ready(c);
    const j = loadStore().sets[0];
    expect([j.nvBirth, j.birth, j.self, j.kids?.length]).toEqual(['1998-04-09', undefined, '女', 1]);
    expect(text(c)).toMatch(/^今天对你/);
  });
  it('四件每件点开有整句、哪部书哪一卷哪句；再点收起', async () => {
    put({ name: '我', single: true, birth: '2003-07-09' } as Jia);
    const { container: c } = render(<ForMe date={TODAY} />);
    await ready(c);
    for (const b of [...c.querySelectorAll<HTMLButtonElement>('.fm-four button')]) {
      fireEvent.click(b);
      expect(b.getAttribute('aria-expanded')).toBe('true');
      expect(text(c, '.fm-why')).toMatch(/出处：.*《宿曜经》卷[上下]/);
      expect(c.querySelector('.fm-why a')!.getAttribute('href')).toBe(`#/tuisuan/suyao?d=${TODAY}`);
    }
    fireEvent.click(c.querySelectorAll('.fm-four button')[3]);
    expect(c.querySelector('.fm-why')).toBeNull();
  });
  it('两个人都填了的能换着看，下面往前看的跟着换；出处写的是那一位', async () => {
    put(COUPLE);
    const { container: c } = render(<><ForMe date={TODAY} /><ForMeAhead onDay={go} /></>);
    await ready(c);
    await waitFor(() => expect(text(c, '.fm-ahead')).toContain('往后几天')); // 「明天对你」「往后 7 天」并进这一行（1.33）
    fireEvent.click(within(c as HTMLElement).getByText('看妻子的'));
    await waitFor(() => { expect(text(c)).toMatch(/^今天对妻子平常小事看这里，大事看宜忌看你的/); });
    await ready(c);
    fireEvent.click(c.querySelector('.fm-four button')!);
    expect(c.querySelector('.fm-why a')!.getAttribute('href')).toBe(`#/tuisuan/suyao?d=${TODAY}&p=nv`);
    expect(text(c, '.fm-why')).not.toContain('你的');
    fireEvent.click(within(c as HTMLElement).getByText('看你的'));
  });
  it('别的日子：免费给一句，会员给四件；明天免费也是四件', async () => {
    put({ name: '我', single: true, birth: '2003-07-09' } as Jia);
    const n = async (date: string, member: boolean) => { const { container: c } = render(<ForMe date={date} member={member} />); await ready(c); const k = c.querySelectorAll('.fm-four button').length; cleanup(); return k; };
    expect([await n('2026-12-30', false), await n('2026-12-30', true), await n('2026-12-23', false)]).toEqual([2, 4, 4]); // 免费那天两格：给的一件，旁边「另外三件 会员能看 ›」（r24h-7）
  });
});

describe('往前看', () => {
  it('免费：往后几天一行，点开往后 7 天就看得到，第 8–30 天写明会员，点了才去开通（D-0042：r10-7、r14-4、L04-8）', async () => {
    put({ name: '我', single: true, birth: '2003-07-09' } as Jia);
    const { container: c } = render(<ForMeAhead onDay={go} />);
    await waitFor(() => expect(text(c, '.fm-ahead')).toMatch(/^往后几天/), { timeout: 8000 });
    expect(c.querySelectorAll('.fm-ahead > :is(button, a)')).toHaveLength(1);
    fireEvent.click(c.querySelector('.fm-more')!);
    await waitFor(() => expect(c.querySelectorAll('.fm-30 tbody tr').length).toBe(7), { timeout: 15000 });
    expect(asked).not.toHaveBeenCalled();
    const vip = c.querySelector<HTMLButtonElement>('.fm-30 .fm-more')!;
    expect(vip.textContent).toContain('会员');
    fireEvent.click(vip);
    expect(asked).toHaveBeenCalledTimes(1);
  });
  it('会员：30 天、家里每个人；孩子只看和人、出门，不给大人的句子', async () => {
    put(COUPLE);
    const { container: c } = render(<ForMeAhead member onDay={go} />);
    await waitFor(() => expect(c.querySelector('.fm-more')).not.toBeNull(), { timeout: 8000 });
    fireEvent.click(c.querySelector('.fm-more')!);
    await waitFor(() => expect(c.querySelectorAll('.fm-30 tbody tr').length).toBe(30), { timeout: 15000 });
    expect(asked).not.toHaveBeenCalled();
    expect([...c.querySelectorAll('.fm-30 > p button')].map((b) => b.textContent)).toEqual(['你', '妻子', '大宝', '你和妻子']); // 两口子并排看（第三十三批第 15 组）
    fireEvent.click(c.querySelectorAll('.fm-30 > p button')[2]);
    await waitFor(() => { expect(c.querySelectorAll('.fm-30 tbody tr').length).toBe(30); expect(text(c, '.fm-30 thead')).toBe('日期和人出门'); }, { timeout: 15000 });
    fireEvent.click(c.querySelector('.fm-30 tbody button')!);
    expect(c.querySelectorAll('.fm-30 .fm-why > div').length).toBe(2);
    expect(text(c, '.fm-30 .fm-why b')).toMatch(/^和人(顺|照常|缓一缓)$/);
    fireEvent.click(c.querySelector('.fm-go')!);
    expect(go).toHaveBeenCalledWith(TODAY);
  }, 40000);
});
