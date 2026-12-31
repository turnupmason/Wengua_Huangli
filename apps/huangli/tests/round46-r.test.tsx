/** 两位走 30 天留下的（L01j、34j）：一串事按先后挑，一家店的付款、合同带店名，倒着排一套，考完的卡先问成绩。 */
process.env.TZ = 'Asia/Shanghai';
import { stillGo } from '../src/domain/calendarShare';
import { memoOf } from '../src/domain/after';
import { nextDays, readAsk, renameDay, whatSay } from '../src/services/homeLine';
import { aheadDay, shopPlan } from '../src/services/ahead';
import { calSays, thenOf } from '../src/services/nextAsk';
import { orderOf, orderSay } from '../src/services/order';
import { keepDates, readKept } from '../src/services/picked';
import { dealAsk, roundIcs, roundRows } from '../src/services/yearRound';
import { see, setup, tap, tick } from './one-voice/kit';

beforeAll(setup);
const NOW = '2026-12-26', at = (d: string) => vi.setSystemTime(new Date(`${d}T10:05:00+08:00`));
beforeEach(() => { localStorage.clear(); at(NOW); });
const PICKS = (m: Record<string, string>) => {
  const by: Record<string, string[]> = {};
  for (const k of Object.keys(m)) { const [e, d] = k.split('|'); (by[e!] ??= []).push(d!); }
  return { 'huangli.picked.v1': by, 'huangli.picked.info.v1': Object.fromEntries(Object.entries(m).filter(([, n]) => n).map(([k, n]) => [k, { n, a: NOW }])) };
};
const put = (ls: Record<string, unknown>) => { for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v)); };
const until = (re: RegExp) => async (c: HTMLElement) => { for (let i = 0; i < 600 && !re.test(c.textContent ?? ''); i++) await tick(10); };
const SHOP = PICKS({ 'qiyue|2026-12-30': '旺角店签约', 'kaiye|2027-01-11': '旺角店开业' });

describe('一串事按先后挑（34j-1）', () => {
  const ends = (e: Parameters<typeof orderOf>[0], w = '', shop = '') => { const o = orderOf(e, w, shop, NOW); return [o.lo?.from ?? '', o.hi?.to ?? '']; };
  it('一家店：签约、装修、开业；别家店的不管', () => {
    put(SHOP);
    expect(ends('zhuangxiu', '', '旺角店')).toEqual(['2026-12-31', '2027-01-10']);
    expect(ends('qiyue', '', '旺角店')).toEqual(['', '2027-01-10']);
    expect(ends('zhuangxiu', '', '北角店')).toEqual(['', '']);
    expect(ends('qiyue'), '只写签约，不知道签的是什么').toEqual(['', '']);
    expect(ends('titou')).toEqual(['', '']);
  });
  it('安家、结婚也一样；领证和办婚礼分得开', () => {
    put(PICKS({ 'banjia|2027-05-08': '', 'jiaqu|2027-05-16': '', 'dinghun|2027-02-20': '订婚' }));
    expect(ends('zhuangxiu')).toEqual(['', '2027-05-07']);
    expect(ends('anzao'), '搬进去当天安灶也行').toEqual(['', '2027-05-08']);
    expect(ends('dinghun', '过大礼')).toEqual(['2027-02-21', '2027-05-15']);
    expect(ends('jiaqu', '领证')).toEqual(['', '2027-05-15']);
    expect(ends('yanke', '暖房')).toEqual(['2027-05-09', '']);
  });
  it('那句话：剩一两天、一天没有、只有前一件的', () => {
    put(SHOP);
    const o = orderOf('zhuangxiu', '', '旺角店', NOW);
    expect(orderSay(o, ['2027-01-01'])).toBe('1月11日开业前只有 ');
    expect(orderSay(o, [])).toBe('1月11日开业，那以前没有能办的日子了。');
    expect(orderSay(o)).toBe('签约 12月30日、开业 1月11日都定了，这里只给中间的。');
    expect(orderSay({ lo: o.lo })).toBe('签约定在12月30日，从12月31日列起。');
  });
  it('屏上：只推开业以前的那一天，点「都看」才往后', async () => {
    const hash = `#/pick?e=zhuangxiu&m=2026-12&dian=${encodeURIComponent('旺角店')}`;
    const t = (await see(hash, { ls: SHOP, act: until(/1月11日开业前只有\s*1月1日/) })).face.join('');
    expect(t).toMatch(/1月11日开业前只有\s*1月1日（周五）/);
    expect(t).not.toMatch(/1月14日|1月23日/);
    const all = (await see(hash, { ls: SHOP, tag: '都看', act: async (c) => { await until(/先后不要紧的/)(c); await tap(/先后不要紧的/)(c); await tick(300); } })).face.join('');
    expect(all).not.toMatch(/开业前只有/);
  });
  it('首页推的那天同一个头尾', async () => {
    put(PICKS({ 'banjia|2027-01-20': '' }));
    const d = await aheadDay(NOW, 'zhuangxiu', {});
    expect(d ? d.d < '2027-01-20' && (!d.best || d.best.d < '2027-01-20') : d).not.toBe(false);
  }, 60_000);
});

describe('照开业那天倒着排', () => {
  it('来得及的：签约在装修前头，装修按工期弄得完', async () => {
    const p = await shopPlan('2027-05-24', {}, {}, NOW);
    expect(p.days.map((d) => d.e)).toEqual(['qiyue', 'zhuangxiu']);
    expect(p.days[0]!.date < p.days[1]!.date && p.late === undefined).toBe(true);
  }, 60_000);
  it('最后二十几天正赶上过年、两样凑不齐的，往后再找，不说排不出（盲审五 w07m-1）', async () => {
    const p = await shopPlan('2027-04-05', {}, {}, '2026-12-30');
    expect(p.days.map((d) => d.e)).toEqual(['qiyue', 'zhuangxiu']);
    expect(p.late ?? '').not.toMatch(/排不出/);
    expect(p.days[0]!.date < p.days[1]!.date && p.days[1]!.date < '2027-04-05').toBe(true);
  }, 60_000);
  it('来不及的直说；一天也排不出的叫改开业', async () => {
    const p = await shopPlan('2027-01-11', { sign: '2026-12-30' }, {}, NOW);
    expect(p.days).toEqual([{ e: 'zhuangxiu', date: '2027-01-01', tier: '次吉' }]);
    expect(p.late).toMatch(/赶不上：1月1日开工，要到3月\d+日才弄完（过年停工的日子不算）/);
    expect((await shopPlan('2026-12-27', {}, {}, NOW)).late).toMatch(/^12月27日开业，那以前排不出签约和装修/);
  }, 60_000);
});

describe('一家店的付款、合同到期（34j-3、34j-4）', () => {
  it('带店名，两家各记各的；日历里也带', () => {
    put(PICKS({ 'qiyue|2026-12-28': '旺角店签约', 'qiyue|2026-12-29': '北角店签约' }));
    const q = (n: string) => nextDays(n, 'qiyue', NOW).map((x) => x.what);
    expect(q('旺角店签约')).toEqual(['旺角店付款', '旺角店交铺', '旺角店合同到期']);
    keepDates('next', [{ name: '旺角店付款', date: '2027-01-15' }]);
    expect([q('旺角店签约').length, q('北角店签约').length]).toEqual([2, 3]);
    expect(whatSay(nextDays('北角店签约', 'qiyue', NOW), '北角店签约')).toBe('付款、交铺、合同到期');
    expect(thenOf({ name: '北角店签约', event: 'qiyue', date: '2026-12-29' })?.title).toBe('北角店哪天付款、哪天交铺、合同到哪天？记一下');
    expect(calSays([{ name: '北角店签约', event: 'qiyue', date: '2026-12-29' }])).toContain('记下北角店付款、交铺、合同到期的日子');
    for (const n of ['旺角店付款', '旺角店交铺', '旺角店合同到期']) expect(memoOf({ name: n }), n).toBeTruthy();
  });
  it('签约后来才写上店名，记下的跟着改', () => {
    put(PICKS({ 'qiyue|2026-12-28': '' })); keepDates('next', [{ name: '付款', date: '2027-01-15' }, { name: '发工资', date: '2027-01-15', every: true }]);
    renameDay({ event: 'qiyue', name: '签约', date: '2026-12-28' }, '旺角店签约');
    expect(readKept().next!.map((x) => x.name)).toEqual(['旺角店付款', '发工资']);
  });
  it('「一年到头」：记过的不再问，日历里只有一条，不年年重复', async () => {
    put(SHOP);
    expect(dealAsk(NOW)).toEqual({ name: '旺角店合同到期', ask: '旺角店的合同哪天到期（选填）' });
    keepDates('next', [{ name: '旺角店合同到期', date: '2028-12-29' }]);
    expect(dealAsk(NOW)).toBeUndefined();
    expect(roundRows('shop', NOW).filter((x) => /合同/.test(x.name))).toMatchObject([{ name: '旺角店合同到期', date: '2028-12-29' }]);
    const ics = (await roundIcs('shop')).filter((x) => /合同/.test(x.title));
    expect(ics).toHaveLength(1); expect(JSON.stringify(ics[0])).not.toMatch(/yearly|monthly|lunar/i);
  }, 60_000);
});

it('从日历点回来：开店写「照常开」，不是谁都「照常去」（34j-6）', () => {
  expect([stillGo('kaiye', '旺角店开业'), stillGo('kaiye', '放假收工'), stillGo('banjia', '搬家'), stillGo('qiyue', '旺角店签约'), stillGo('qiyue', '提新车'), stillGo('chuxing', '出远门'), stillGo('jiaqu', '婚礼')]).toEqual(['照常开', '照常收工', '照常搬', '照常签', '照常去', '照常去', '照常办']);
});

describe('考完以后（L01j）', () => {
  const EX = PICKS({ 'kaoshi|2027-01-06': '高数考试', 'kaoshi|2027-01-08': '英语考试' });
  it('各门成绩哪天出排最前，「回家」「开学」在后；清了资料从日历点进来也一样', async () => {
    for (const [ls, h] of [[EX, '#/today'], [{}, `#/pick?e=kaoshi&m=2027-01&d=2027-01-08&n=${encodeURIComponent('英语考试')}&from=cal`]] as const) {
      at('2027-01-09');
      const t = (await see(h, { ls, tag: h, act: async (c: HTMLElement) => { await until(/成绩/)(c); const b = [...c.querySelectorAll('button')].find((x) => /成绩哪天出？/.test(x.textContent ?? '')); if (b && !/开学/.test(c.textContent ?? '')) b.click(); await until(/开学/)(c); } })).face.join('\n');
      expect(t.search(/成绩哪天出/), t).toBeGreaterThan(-1);
      expect(t.lastIndexOf('成绩哪天出') < t.search(/开学/), t).toBe(true);
    }
  }, 60_000);
  it('只考一门的也有过没过；没过的问补考哪天', async () => {
    const ls = { ...PICKS({ 'kaoshi|2027-01-06': '驾照考试' }), 'huangli.kept.v1': { next: [{ name: '驾照考试出成绩', date: '2027-01-09' }] } };
    at('2027-01-09'); 
    const r = await see('#/today', { ls, act: async (c: HTMLElement) => { await until(/没过/)(c); await tap(/^没过$/)(c); await tick(100); } });
    expect(r.face.join('\n')).toMatch(/哪天再考|补考哪天/);
    expect(r.face.join('\n')).not.toMatch(/刷不出来/);
    expect(readAsk()).toBeTruthy();
  }, 60_000);
});
