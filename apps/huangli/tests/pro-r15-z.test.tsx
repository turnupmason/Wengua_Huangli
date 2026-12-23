// @vitest-environment jsdom
/** 第六次改丁组（N39、N40）：日课单的时辰只一处分、客户单只印好的、周堂、列表和馆号、同级排后。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { answerMember } from '../server/almanac';
import { isGood, noHourDay, type AlmanacBasisAnswer, type AlmanacEventAnswer } from '../src/domain/almanacShared';
import { hourKinds, withHours } from '../src/domain/proHours';
import { PERIOD } from '../src/domain/hourSay';
import { clientReasons, finalize, isBlank, lastOffice, newCommission, orderTitle, recentSheets, zhouTangText, type Commission } from '../src/domain/pro';
import { ProView, keepSheet } from '../src/ui/ProView';
import { readKept } from '../src/services/picked';
import { CLEARED } from '../src/ui/KeepLine';

const couple = { bride: '寅', groom: '子', brideGz: '戊寅', groomGz: '丙子' };
const event = (e: string, month: string, pro: boolean) => (answerMember({ kind: 'event', event: e, month, couple, ...(pro ? { pro: true } : {}) }).body as AlmanacEventAnswer).days;
const basis = (e: string, date: string) => answerMember({ kind: 'basis', event: e, date, couple, pro: true }).body as AlmanacBasisAnswer;

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T02:00:00Z') }); });
afterEach(() => { vi.useRealTimers(); cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

describe('一个时辰一种说法（N39-1、2）', () => {
  it('十二个时辰每个都有着落；卡上写几点能用，定日后就推荐那几个', () => {
    let few = 0, none = 0;
    for (const e of ['dinghun', 'jiaqu', 'anchuang']) for (const m of ['2027-02', '2027-04', '2027-06', '2027-09', '2027-10']) for (const d of event(e, m, true).filter(isGood)) {
      const b = basis(e, d.date);
      const kinds = hourKinds(b.hours!, b.judged?.cautions, e);
      expect(kinds.size, d.date).toBe(12);
      const usable = [...kinds].filter(([, k]) => ['rec', 'calm', 'back'].includes(k)).map(([z]) => z);
      if (noHourDay(d)) { none += 1; expect(usable, `${e} ${d.date}`).toEqual([]); }
      if (d.few && !d.few.startsWith('＃')) { few += 1; for (const z of usable) expect(d.few, `${e} ${d.date} ${z}`).toContain(PERIOD[z]); }
    }
    expect(few).toBeGreaterThan(0);
    expect(none).toBeGreaterThan(0);
  });
  it('一个能用的时辰都没有的不当能用；等级、排序键一个不动，选日子那边不受影响', () => {
    const [pro, plain] = [event('dinghun', '2027-09', true), event('dinghun', '2027-09', false)];
    const day = (xs: typeof pro) => xs.find((d) => d.date === '2027-09-06')!;
    expect(noHourDay(day(pro))).toBe(true);
    expect(noHourDay(day(plain))).toBe(false);
    const key = (xs: typeof pro) => JSON.stringify(xs.map((d) => [d.date, d.level, d.zonghe]));
    expect(key(pro)).toEqual(key(plain));
  });
  it('平的时辰写成 calm；宴席不择时，不动', () => {
    const h = (zhi: string, verdict: string) => ({ zhi, verdict, range: '' }) as never;
    expect(hourKinds([h('巳', '平'), h('午', '凶'), h('未', '吉')], [], 'banjia')).toEqual(new Map([['巳', 'calm'], ['午', 'avoid'], ['未', 'rec']]));
    const d = { cautions: [] } as never;
    expect(withHours(d, [h('午', '凶')], 'yanke')).toBe(d);
  });
});

it('客户单只印好的；没有第二条就空着，都说不宜时一条不印（N39-3、N40-6）', () => {
  const z = (yes: string[], no: string[]) => ({ tier: '次吉', yes, no, why: [] }) as never;
  expect(clientReasons({ level: '吉', reasons: [], zonghe: z(['玉匣记'], ['鳌头通书']) }).join('')).not.toContain('不宜');
  expect(clientReasons({ level: '吉', reasons: [], zonghe: z([], ['鳌头通书']) })).toEqual([]);
  expect(clientReasons({ level: '吉', reasons: [], zonghe: z(['玉匣记', '鳌头通书'], []) })).toHaveLength(1);
});

it('周堂值夫、值妇写明古书忌嫁娶（N39-4）', () => {
  const xs = Array.from({ length: 28 }, (_, i) => zhouTangText(`2027-03-${String(i + 1).padStart(2, '0')}`));
  const bad = xs.filter((x) => /^周堂值[夫妇]/.test(x));
  expect(bad.length).toBeGreaterThan(2);
  for (const x of bad) expect(x).toMatch(/古书忌嫁娶$/);
  for (const x of xs.filter((y) => !bad.includes(y))) expect(x).not.toContain('忌嫁娶');
});

const saveCommissions = (xs: Commission[]) => localStorage.setItem('huangli.pro.v1', JSON.stringify(xs));
const order = (n: number, x: Partial<Commission> = {}): Commission => ({ ...newCommission('kaiye', '2027-04', new Date(`2026-12-${String(n).padStart(2, '0')}T02:00:00Z`)), id: `202612${String(n).padStart(2, '0')}-0001`, office: '某某堂', master: '某师傅', client: `客人${n}（虚构）`, items: ['kaiye'], ...x });

describe('列表、馆号、提醒（N39-6、7、9，N40-3）', () => {
  it('大字写客人和哪天办；「我的」取最近三张', () => {
    const c = order(3, { choices: { kaiye: { date: '2027-04-17' } } });
    expect(orderTitle(c)).toBe('客人3（虚构），2027年4月17日开业开张');
    saveCommissions([order(1), order(2), c, order(4)]);
    expect(recentSheets()).toHaveLength(3);
    expect(recentSheets().every((x) => x.hash.startsWith('#/pro?c='))).toBe(true);
  });
  it('馆号几样带上一单的，家用版不算；只带了馆号的仍算空单', () => {
    const list = [order(1, { phone: '000' }), order(5, { office: '新馆' }), order(9, { home: true, office: '不算' })];
    expect(lastOffice(undefined, list)).toMatchObject({ office: '新馆', master: '某师傅' });
    expect(lastOffice(list[1].id, list)).toMatchObject({ office: '某某堂', phone: '000' });
    saveCommissions(list);
    expect(isBlank({ ...newCommission('marriage', '2027-01'), office: '新馆', master: '某师傅' })).toBe(true);
    expect(isBlank({ ...newCommission('marriage', '2027-01'), office: '自己打的', master: '某师傅' })).toBe(false);
  });
  it('多于六张才有搜索框，按客人找', () => {
    saveCommissions([1, 2, 3, 4, 5, 6].map((n) => order(n)));
    const a = render(<ProView query="" entitlement="free" onRetryEntitlement={() => {}} />);
    expect(a.container.querySelector('.pro-find')).toBeNull();
    a.unmount();
    saveCommissions([1, 2, 3, 4, 5, 6, 7].map((n) => order(n)));
    const b = render(<ProView query="" entitlement="free" onRetryEntitlement={() => {}} />);
    fireEvent.change(b.container.querySelector('.pro-find input')!, { target: { value: '客人7' } });
    expect(b.container.querySelector('.pro-list')!.textContent).toContain('客人7');
    expect(b.container.querySelector('.pro-list')!.textContent).not.toContain('客人6');
  });
  it('空列表给「拿回来（导入）」；电脑 Safari 说会清掉，Chrome 不说', () => {
    const ua = vi.spyOn(navigator, 'userAgent', 'get');
    ua.mockReturnValue('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15');
    const a = render(<ProView query="" entitlement="free" onRetryEntitlement={() => {}} />);
    expect(a.container.textContent).toContain('拿回来（导入）');
    a.unmount();
    saveCommissions([order(1)]);
    const b = render(<ProView query="" entitlement="free" onRetryEntitlement={() => {}} />);
    expect(b.container.textContent).toContain(CLEARED);
    b.unmount();
    ua.mockReturnValue('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
    expect(render(<ProView query="" entitlement="free" onRetryEntitlement={() => {}} />).container.textContent).not.toContain(CLEARED);
  });
  it('替客户出的点过提醒才记，名字带客人；再定稿跟着新日子', () => {
    const c = finalize(order(3, { choices: { kaiye: { date: '2027-04-17' } } }), () => null);
    keepSheet(c);
    expect(readKept()[`pro:${c.id}`]).toBeUndefined();
    keepSheet(c, true);
    expect(readKept()[`pro:${c.id}`][0]).toMatchObject({ name: '客人3（虚构）：开业开张', date: '2027-04-17' });
    keepSheet(finalize({ ...c, choices: { kaiye: { date: '2027-04-05' } } }, () => null));
    expect(readKept()[`pro:${c.id}`][0].date).toBe('2027-04-05');
  });
});
