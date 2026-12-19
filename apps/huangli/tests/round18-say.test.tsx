/**
 * D-0025（创始人 2026-12-12）说法组：第 21、22 条。不改等级、不改规则集。资料一律虚构（甲先生、乙女士）。
 */
import { act, render, waitFor } from '@testing-library/react';
import { eventMonth, handleAlmanacRequest } from '../server/almanac';
import { SANNIANG_DAYS, sanniangSay } from '../src/domain/almanacShared';
import { setWhereCn, whereCn } from '../src/services/api';
import { addSet, loadStore, putJia, useJiaStore, type Jia } from '../src/services/jia';
import { PickView, type PickRoute } from '../src/ui/PickView';
import { SetSwitch, newSetSay } from '../src/ui/JiaCard';
import type { EventId } from '../src/domain/almanacShared';

const A: Jia = { name: '我们家', birth: '1990-06-18', nvBirth: '1992-09-03', shan: '子' };
const C: Jia = { name: '岳父母家', birth: '1962-04-05', single: true };
const store = (cur: number, sets: Jia[]) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur, sets }));

describe('第 21 条：「我家」新加一套默认按手机所在地的钟点', () => {
  beforeEach(() => localStorage.clear());
  it('新加的一套记成 local，不跟全站开关；已有的套不变', () => {
    localStorage.setItem('huangli.where', 'cn');
    store(0, [{ ...A, where: 'cn' }]);
    const s = putJia({ ...loadStore(), cur: 1 }, C);
    expect(s.sets.map((x) => x.where)).toEqual(['cn', 'local']);
    // 已有的套改了再存，钟点照旧
    expect(putJia({ ...s, cur: 0 }, { ...A, name: '我们家' }).sets[0].where).toBe('cn');
    expect(putJia({ ...s, cur: 1 }, { ...C, birth: '1962-04-06' }).sets[1].where).toBe('local');
    // 旧的没记过的一套仍照全站开关（不动已有的套）
    store(1, [A, { ...A, name: '爸妈家', where: 'local' }]);
    localStorage.setItem('huangli.where', 'cn');
    expect(loadStore().sets[0].where).toBeUndefined();
  });
  it('第一套（还没有我家）：照用户没填我家时点过的全站开关；没点过按当地', () => {
    expect(putJia({ cur: 0, sets: [] }, A).sets[0].where).toBe('local');
    localStorage.setItem('huangli.where', 'cn');
    expect(putJia({ cur: 0, sets: [] }, A).sets[0].where).toBe('cn');
    // addSet 的空白一套保存时也是新的一套
    const s = addSet(putJia({ cur: 0, sets: [] }, A));
    expect(putJia(s, C).sets[1].where).toBe('local');
  });
  it('海外加完一套说一句，旁边能改按北京时间；切套仍是原来那句；东八区不说', async () => {
    function Adder() {
      const [, u] = useJiaStore();
      return <button type="button" id="add" onClick={() => u((s) => putJia({ ...s, cur: s.sets.length }, C))}>加</button>;
    }
    const run = async (off: number) => {
      localStorage.clear();
      localStorage.setItem('huangli.where', 'cn');
      store(0, [{ ...A, where: 'cn' }]);
      const spy = vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(off);
      try {
        const r = render(<><SetSwitch onAdd={() => {}} /><Adder /></>);
        act(() => r.container.querySelector<HTMLButtonElement>('#add')!.click());
        await waitFor(() => expect(r.container.textContent).toContain('岳父母家'));
        expect(whereCn()).toBe(false);
        const text = r.container.textContent ?? '';
        const btn = [...r.container.querySelectorAll('button')].find((b) => b.textContent === '改按北京时间 ›');
        r.unmount();
        return { text, btn: !!btn };
      } finally {
        spy.mockRestore();
      }
    };
    const la = await run(480);
    expect(la.text).toContain(newSetSay('岳父母家'));
    expect(newSetSay('岳父母家')).toBe('「岳父母家」按当地时间排时辰。替国内家人办事，可改用北京时间。');
    expect(la.btn).toBe(true);
    const sh = await run(-480);
    expect(sh.text).not.toContain('这一套按当地钟点');
    expect(sh.btn).toBe(false);
  });
  it('点「改按北京时间」只改新的这一套', () => {
    store(1, [{ ...A, where: 'local' }, { ...C, where: 'local' }]);
    setWhereCn(true);
    expect(loadStore().sets.map((x) => x.where)).toEqual(['local', 'cn']);
  });
});

describe('第 22 条：三娘煞那句免费版也显示', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 11, 9, 20));
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => false });
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
  });
  afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));
  async function pickFree(ev: EventId, d: string, extra: Partial<PickRoute> = {}) {
    const route: PickRoute = { event: ev, month: d.slice(0, 7), date: d, bride: '', groom: '', ...extra };
    const r = render(<PickView entitlement="free" onRetryEntitlement={() => {}} initial={route} onRoute={() => {}} />);
    await waitFor(() => expect(r.container.querySelector('.leaf-sum')?.textContent).toContain('来说：'), { timeout: 12000 });
    return r;
  }
  const days = eventMonth('2027-01', 'jiaqu', { bride: '子', groom: '丑' }).days;
  const d = days.find((x) => SANNIANG_DAYS.some((s) => x.lunarLabel.endsWith(s)))!;
  const plain = days.find((x) => !SANNIANG_DAYS.some((s) => x.lunarLabel.endsWith(s)))!;
  it('嫁娶逢三娘煞：免费卡上有一句（和会员同一句）；不逢的没有', async () => {
    const r = await pickFree('jiaqu', d.date, { bride: '子', groom: '丑' });
    await waitFor(() => expect(r.container.querySelector('.leaf-sum')?.textContent).toContain(sanniangSay(d.lunarLabel, 'jiaqu')), { timeout: 12000 });
    r.unmount();
    const q = await pickFree('jiaqu', plain.date, { bride: '子', groom: '丑' });
    // 1.40.1（R-YXJ-2D0-009）后这对新人 2027-01 免费预告的最好一天变成逢三娘煞的 1/14（平），月预告那句照说；这里只看这天的卡。原断言：expect(q.container.textContent).not.toContain('三娘煞')
    expect(q.container.querySelector('.leaf-sum')?.textContent).not.toContain('三娘煞');
    q.unmount();
  }, 60000);
  it('订婚定亲也有；搬家同一天没有', async () => {
    const r = await pickFree('dinghun', d.date);
    await waitFor(() => expect(r.container.querySelector('.leaf-sum')?.textContent).toContain('三娘煞'), { timeout: 12000 });
    r.unmount();
    const q = await pickFree('banjia', d.date);
    expect(q.container.textContent).not.toContain('三娘煞');
    q.unmount();
  }, 60000);
});
