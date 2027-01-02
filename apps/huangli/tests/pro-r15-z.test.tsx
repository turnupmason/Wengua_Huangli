// @vitest-environment jsdom
/** 第六次改丁组（N39、N40）：日课单的时辰只一处分、客户单只印好的、周堂、列表和馆号、同级排后。 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { answerMember } from '../server/almanac';
import { isGood, noHourDay, type AlmanacBasisAnswer, type AlmanacEventAnswer } from '../src/domain/almanacShared';
import { bareHours, hourKinds, withHours } from '../src/domain/proHours';
import { PERIOD } from '../src/domain/hourSay';
import { KE_TYPES, setJieShift, clientReasons, finalize, isBlank, lastOffice, newCommission, orderTitle, recentSheets, sameAsFinal, sameFinal, siZhu, siZhuClash, tidyHour, zhouTangText, type Commission } from '../src/domain/pro';
import { ProView, keepSheet } from '../src/ui/ProView';
import { readKept } from '../src/services/picked';
import { holidayDefault } from '../src/services/holidayRegion';
import { holidayOf } from '../src/domain/holidays';
import { CLEARED } from '../src/ui/KeepLine';

const couple = { bride: '寅', groom: '子', brideGz: '戊寅', groomGz: '丙子' };
const event = (e: string, month: string, pro: boolean) => (answerMember({ kind: 'event', event: e, month, couple, ...(pro ? { pro: true } : {}) }).body as AlmanacEventAnswer).days;
const basis = (e: string, date: string) => answerMember({ kind: 'basis', event: e, date, couple, pro: true }).body as AlmanacBasisAnswer;

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T02:00:00Z') }); });
afterEach(() => { vi.useRealTimers(); cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

describe('一个时辰一种说法（N39-1、2）', () => {
  it('十二个时辰每个都有着落；卡上写几点能用，定日后就推荐那几个', () => {
    let few = 0, back = 0;
    for (const e of ['dinghun', 'jiaqu', 'anchuang']) for (const m of ['2027-02', '2027-04', '2027-06', '2027-09', '2027-10']) for (const d of event(e, m, true).filter(isGood)) {
      const b = basis(e, d.date);
      const kinds = hourKinds(b.hours!, b.judged?.cautions, e);
      expect(kinds.size, d.date).toBe(12);
      const usable = [...kinds].filter(([, k]) => ['rec', 'calm', 'back'].includes(k)).map(([z]) => z);
      if (noHourDay(d)) expect(usable, `${e} ${d.date}`).toEqual([]);
      if (d.few?.startsWith('＃')) { back += 1; expect([...kinds.values()], `${e} ${d.date}`).toContain('back'); }
      if (d.few && !d.few.startsWith('＃')) { few += 1; for (const z of usable) expect(d.few, `${e} ${d.date} ${z}`).toContain(PERIOD[z]); }
    }
    expect(few).toBeGreaterThan(0);
    expect(back).toBeGreaterThan(0);
  });
  it('好时辰都和新人刑破害的，退一步列一个，选日子和日课单同一句；等级、排序键一个不动（r11d-2）', () => {
    const [pro, plain] = [event('dinghun', '2027-09', true), event('dinghun', '2027-09', false)];
    const day = (xs: typeof pro) => xs.find((d) => d.date === '2027-09-06')!;
    expect(noHourDay(day(pro))).toBe(false);
    expect(day(pro).few).toMatch(/^＃.*可退一步用酉时/);
    expect(day(pro).few).toBe(day(plain).few);
    const key = (xs: typeof pro) => JSON.stringify(xs.map((d) => [d.date, d.level, { ...d.zonghe, juan: undefined }]));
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
  it('大字写客人和哪天办；「我的」取三张，写明一共几张', () => {
    const c = order(3, { choices: { kaiye: { date: '2027-04-17' } } });
    expect(orderTitle(c)).toBe('客人3（虚构），2027年4月17日开业开张');
    saveCommissions([order(1), order(2), c, order(4)]);
    expect(recentSheets().all).toBe(4);
    expect(recentSheets().rows).toHaveLength(3);
    expect(recentSheets().rows.every((x) => x.hash.startsWith('#/pro?c='))).toBe(true);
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
  it('空列表给「从文件找回来」；电脑 Safari 说会清掉，Chrome 不说', () => {
    const ua = vi.spyOn(navigator, 'userAgent', 'get');
    ua.mockReturnValue('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15');
    const a = render(<ProView query="" entitlement="free" onRetryEntitlement={() => {}} />);
    expect(a.container.textContent).toContain('从文件找回来');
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

describe('低级的几条（N39-10～13、N40-7～9）', () => {
  it('服务器没分过时辰的，候选卡不带钟点；分过的照写（兜底）', () => {
    const plain = event('anchuang', '2027-04', false).filter((d) => isGood(d) && (d.few || d.cautions.some((c) => /^只有[^：]+能用：/.test(c))));
    expect(plain.length).toBeGreaterThan(0);
    for (const d of plain.map(bareHours)) {
      expect(d.few).toBeUndefined();
      expect(d.cautions.join('；')).not.toMatch(/^只有[^：]+能用：/);
    }
    const pro = event('anchuang', '2027-04', true).filter(isGood);
    expect(pro.every((d) => d.proHrs && bareHours(d) === d)).toBe(true);
  });
  it('巳申写合中带刑，别的相刑照旧（N39-11）', () => {
    const say = (h: string) => siZhuClash('2027-08-25', h); // 申月子日
    expect(say('巳时')).toContain('月申时巳合中带刑');
    expect(say('巳时')).toContain('巳申是六合，也相刑');
    expect(say('巳时')).not.toMatch(/巳相刑|申相刑/);
    expect(say('卯时')).toContain('日子时卯相刑');
  });
  it('手打的时辰写成和推荐的一样；子时、带别的话的不动；重复写不变（N39-13）', () => {
    expect(['巳时', '巳時', '巳时（9–11 点）', '9:30', '早上八点', '午时'].map((x) => tidyHour(x))).toEqual(['巳时（9–11 点，上午）', '巳时（9–11 点，上午）', '巳时（9–11 点，上午）', '巳时（9:30，上午）', '辰时（8:00，早上）', '午时（11–13 点，中午）']);
    expect(tidyHour('午时', 'jiaqu')).toContain('宜取 11 点到 12 点前半段');
    for (const x of ['', '子时', '巳时，新娘出门', '亥时（22:30 以后）', '看着办', '巳时（9–11 点，上午）', '巳时（9:30，上午）']) expect(tidyHour(x)).toBe(x);
  });
  it('旧定稿的「巳时」和现在的写法不算改动', () => {
    const c = order(3, { choices: { kaiye: { date: '2027-04-17', hour: '巳时' } } });
    const v = finalize(c, () => null).finals[0];
    expect(v.items[0].hour).toBe('巳时（9–11 点，上午）');
    const old = { ...v, items: [{ ...v.items[0], hour: '巳时' }] };
    expect(sameFinal(v, old)).toBe(true);
    expect(sameAsFinal(c, old)).toBe(true);
    expect(sameFinal(v, { ...v, items: [{ ...v.items[0], hour: '未时' }] })).toBe(false);
  });
  it('交节日没填时辰，月柱照新月写，和宜忌、吉神同一个月（N40-7）', () => {
    expect(siZhu('2027-01-05')).toMatch(/^丙午年 辛丑月（.*交小寒，以前为庚子月） 甲申日$/);
  });
  it('人在台中，不管界面是哪种中文，都标台湾的假日（N40-9）', () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: 'Asia/Taipei' } as Intl.ResolvedDateTimeFormatOptions);
    for (const l of ['zh-CN', 'zh-TW']) {
      vi.spyOn(navigator, 'languages', 'get').mockReturnValue([l]);
      expect(holidayDefault()).toBe('tw');
    }
    expect(holidayOf('2027-05-03', 'cn')?.name).toBe('劳动节假期');
    expect(holidayOf('2027-05-03', 'tw')).toBeNull();
  });
});

describe('日课单页面：孤辰写算法、客户单印送亲（N39-12、N40-8）', () => {
  const wed = (songqin?: boolean) => finalize({ ...newCommission('marriage', '2027-08'), id: '20261223-0009', office: '某某堂', master: '某师傅', client: '甲先生、乙女士（虚构）', couple, items: ['jiaqu'], print: { client: true, couple: true, ...(songqin ? { songqin } : {}) }, choices: { jiaqu: { date: '2027-09-20', hour: '未时' } } }, (_i, d) => event('jiaqu', '2027-09', true).find((x) => x.date === d)!);
  const sheet = (c: Commission) => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); saveCommissions([c]); const x = render(<ProView query={`c=${c.id}&print=client&v=1`} entitlement="member" onRetryEntitlement={() => {}} />).container; return x.querySelector('.print-sheet')?.textContent ?? `没有单子：${x.textContent}`; };
  it('勾了才印送亲要避的属相', () => {
    expect(sheet(wed(true))).toContain('送亲：属猪、兔、羊的亲友不去');
    cleanup();
    expect(sheet(wed())).not.toContain('送亲');
  });
  it('孤辰、寡宿的那几个时辰就是开日、定日那两个，书名认得出', () => {
    const Z = '子丑寅卯辰巳午未申酉戌亥';
    let n = 0;
    for (const d of event('jiaqu', '2027-09', true).slice(0, 12)) for (const h of basis('jiaqu', d.date).hours!) for (const b of h.bad ?? []) {
      const m = /^(孤辰|寡宿)：婚嫁忌（((?:《[^》]+》)+)/.exec(b);
      if (!m) continue;
      n += 1;
      expect((Z.indexOf(h.zhi) - Z.indexOf(d.ganzhi[1]) + 12) % 12, `${d.date} ${h.zhi}`).toBe(m[1] === '孤辰' ? 10 : 4);
    }
    expect(n).toBeGreaterThan(10);
  });
});

it('重印照定稿：新定稿存下四柱；以前没存的旧单子，交节日照老写法，先写交节以前的月', () => {
  const d = '2027-03-06';
  setJieShift(() => 0); // 前面的用例切过海外
  expect(siZhu(d)).toMatch(/^丁未年 癸卯月（3:40 交惊蛰，以前为壬寅月）/);
  expect(siZhu(d, '', true)).toMatch(/^丁未年 壬寅月（3:40 交惊蛰以后为癸卯月）/);
  const c = { ...newCommission('sangshi', '2027-03'), office: '某某堂', master: '某师傅', items: ['jiqi'] } as Commission;
  const id = KE_TYPES.sangshi.items[0].id;
  const f = finalize({ ...c, items: [id], choices: { [id]: { date: d, custom: true, note: '试' } } }, () => null).finals.at(-1)!;
  expect(f.items[0].zhu).toBe(siZhu(d));
  const { zhu: _z, ...was } = f.items[0];
  expect(sameFinal(f, { ...f, items: [was] })).toBe(true);
  const src = readFileSync('src/ui/ProView.tsx', 'utf8');
  expect(src).toContain('it.zhu ?? siZhu(it.date, normHour(it.hour), true)');
});
