/** 盲审第二轮 s18（纽约）、s19（悉尼）：给国内办的事按北京时间定的，钟点、倒数、提醒、打电话都对得上手机上的钟。 */
import { cleanup, render } from '@testing-library/react';
import { bothClocks, farZone, ringHere, thereOnly, toHere, toThere } from '../src/domain/placeClock';
import { nowClock } from '../src/domain/almanacShared';
import { notices, type PickedDay } from '../src/domain/remind';
import { occurrences } from '../src/domain/familyDays';
import { eveLate } from '../src/domain/callHome';
import { comingDates, dayGap, dayHere } from '../src/services/picked';
import { isOver, lineItems } from '../src/services/homeLine';
import { homeNow } from '../src/services/digest';
import { callNext, moreNotices } from '../src/services/homePlan';
import { baiNext } from '../src/services/bai';
import { askSide, meBirth, type Jia } from '../src/services/jia';
import { ShenLine } from '../src/ui/TodayExtras';

const NY = 'America/New_York', SYD = 'Australia/Sydney', CN = 'Asia/Shanghai';
const tz0 = process.env.TZ;
const at = (tz: string, bj: string) => { process.env.TZ = tz; vi.setSystemTime(new Date(`${bj}:00+08:00`)); };
const cn = (...es: string[]) => localStorage.setItem('huangli.where.event.v1', JSON.stringify(Object.fromEntries(es.map((e) => [e, 'cn']))));
const pick = (d: string) => localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: d }));
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); });
afterEach(() => { cleanup(); vi.useRealTimers(); localStorage.clear(); process.env.TZ = tz0; });
const HOUR = '钟点挑巳时（9–11 点，上午）';

describe('钟点两边都写', () => {
  it('纽约：夏令时前后差一小时，都落在前一天晚上', () => {
    at(NY, '2027-01-01T12:00'); cn('banjia');
    expect(bothClocks(HOUR, 'banjia', '2027-03-29')).toBe('钟点挑巳时（北京时间 9–11 点，上午，这边 3月28日 21–23 点）');
    expect(bothClocks(HOUR, 'banjia', '2027-03-13')).toContain('这边 3月12日 20–22 点');
    expect(bothClocks('钟点挑未时（13–15 点，下午）；上午开门的，巳时（9–11 点，上午）也行', 'banjia', '2027-01-23')).toBe('钟点挑未时（北京时间 13–15 点，下午，这边 0–2 点）；上午开门的，巳时（北京时间 9–11 点，上午，这边 1月22日 20–22 点）也行');
    expect(thereOnly(bothClocks(HOUR, 'banjia', '2027-03-29'))).toBe('钟点挑巳时（北京时间 9–11 点，上午）');
  });
  it('悉尼：同一天，夏令时早三小时、冬天早两小时；半小时的地方也对', () => {
    at(SYD, '2027-01-01T12:00'); cn('banjia');
    expect(bothClocks('挑午时（11–13 点，中午）', 'banjia', '2027-01-23')).toBe('挑午时（北京时间 11–13 点，中午，这边 14–16 点）');
    expect(bothClocks('挑午时（11–13 点，中午）', 'banjia', '2027-07-23')).toContain('这边 13–15 点');
    expect(bothClocks('挑子时（前一天 23 点到 1 点，半夜）', 'banjia', '2027-07-23')).toBe('挑子时（北京时间 前一天 23 点到 1 点，半夜，这边 1–3 点）'); // 子时从头一晚 23 点起
    process.env.TZ = 'Asia/Kolkata';
    expect(bothClocks('挑午时（11–13 点，中午）', 'banjia', '2027-01-23')).toContain('这边 8:30–10:30）');
  });
  it('没单选、和国内一个钟点的，一字不改；全部按北京、单这件按手机的写「当地时间」', () => {
    at(NY, '2027-01-01T12:00');
    expect(bothClocks(HOUR, 'banjia', '2027-03-29')).toBe(HOUR);
    localStorage.setItem('huangli.where', 'cn');
    expect(bothClocks(HOUR, 'banjia', '2027-03-29')).toContain('北京时间 9–11 点');
    localStorage.setItem('huangli.where.event.v1', JSON.stringify({ banjia: 'local' }));
    expect(bothClocks(HOUR, 'banjia', '2027-03-29')).toBe('钟点挑巳时（当地时间 9–11 点，上午）');
    localStorage.clear(); cn('banjia'); process.env.TZ = CN;
    expect(farZone('banjia', '2027-03-29')).toBeUndefined();
    expect(bothClocks(HOUR, 'banjia', '2027-03-29')).toBe(HOUR);
  });
  it('来回换算', () => {
    at(NY, '2027-01-01T12:00');
    for (const d of ['2027-03-14', '2027-03-15', '2027-11-07', '2027-11-08']) expect(toThere(toHere(`${d}T20:00`, CN), CN)).toBe(`${d}T20:00`);
  });
});

describe('倒数、今天是哪天', () => {
  it('纽约傍晚，国内已经是搬家那天：写「国内今天」；过了那天就问办得怎样', () => {
    cn('banjia'); pick('2027-03-29');
    at(NY, '2027-03-28T22:00'); // 纽约 28 日上午
    expect([dayGap('banjia', '2027-03-28'), lineItems('2027-03-28').find((x) => x.event === 'banjia')?.say]).toEqual([0, '国内明天搬家']);
    at(NY, '2027-03-29T08:00'); // 纽约 28 日晚 8 点
    expect(dayGap('banjia', '2027-03-28')).toBe(1);
    expect(lineItems('2027-03-28').find((x) => x.event === 'banjia')?.say).toBe('国内今天搬家');
    expect(homeNow('2027-03-28').days.find((x) => x.event === 'banjia')).toMatchObject({ date: '2027-03-28', on: '2027-03-29' });
    expect(isOver({ name: '搬家', event: 'banjia', date: '2027-03-28', on: '2027-03-29' })).toBe(false);
    at(NY, '2027-03-30T00:30'); // 纽约 29 日中午
    expect(comingDates('2027-03-29')).toEqual([]);
    expect(isOver({ name: '搬家', event: 'banjia', date: '2027-03-29' })).toBe(true);
    expect(lineItems('2027-03-29')[0]).toMatchObject({ ask: 'after', of: '搬家' });
  });
  it('悉尼半夜，国内还是前一天', () => {
    cn('banjia');
    at(SYD, '2027-01-22T22:00'); // 悉尼 23 日 1 点
    expect(dayGap('banjia', '2027-01-23')).toBe(-1);
    expect(dayHere({ event: 'banjia', date: '2027-01-23' }, '2027-01-23')).toBe('2027-01-24');
  });
  it('没单选的、整页都按北京的不动', () => {
    pick('2027-03-29'); at(NY, '2027-03-29T08:00');
    expect(lineItems('2027-03-28').find((x) => x.event === 'banjia')?.say).toBeUndefined();
    localStorage.setItem('huangli.where', 'cn');
    expect([nowClock().day, dayGap('banjia', '2027-03-29'), comingDates('2027-03-29').length]).toEqual(['2027-03-29', 0, 1]);
  });
});

describe('提醒照那边的钟点响', () => {
  const p: PickedDay = { name: '搬家', event: 'banjia', date: '2027-03-29', hash: '#/x', hour: HOUR, eve: ['钥匙'], still: true };
  const ring = (zone?: string) => notices({ picked: true }, '2027-01-01T10:00', { days: [], picked: [{ ...p, zone }] }).map((x) => [x.at, x.title]);
  it('纽约：前一晚那条 28 日早上 8 点，当天那条 28 日晚上 8 点；夏令时以前早一小时', () => {
    at(NY, '2027-01-01T12:00');
    expect(ring(CN)).toEqual([['2027-03-28T08:00', '国内明天搬家'], ['2027-03-28T20:00', '国内今天搬家']]);
    expect(ringHere('2027-03-13T08:00', CN)).toBe('2027-03-12T19:00');
    expect(ring()).toEqual([['2027-03-28T20:00', '明天搬家'], ['2027-03-29T08:00', '今天搬家']]);
  });
  it('落在半夜的提前到晚上 8 点', () => {
    at(SYD, '2027-01-01T12:00');
    expect([ringHere('2027-01-22T20:00', CN), ringHere('2027-01-23T08:00', CN)]).toEqual(['2027-01-22T20:00', '2027-01-23T11:00']);
    process.env.TZ = 'America/Los_Angeles';
    expect(ringHere('2027-03-28T20:00', CN)).toBe('2027-03-27T20:00');
    process.env.TZ = 'Asia/Kolkata';
    expect(ringHere('2027-01-23T08:00', CN)).toBe('2027-01-23T06:00'); // 前一晚 8 点那边还没到那天
  });
});

describe('给家里打电话', () => {
  it('纽约除夕：零点那通过了，接着是当晚的大年初一，再是初二，不跳到元宵', () => {
    at(NY, '2027-02-05T23:00'); expect(callNext('2027-02-05')).toMatchObject({ why: '除夕', on: '2027-02-05', at: 11 });
    at(NY, '2027-02-06T09:00'); expect(callNext('2027-02-05')).toMatchObject({ why: '大年初一', on: '2027-02-05', at: 19 });
    at(NY, '2027-02-06T23:00'); expect(callNext('2027-02-06')).toMatchObject({ why: '大年初二', on: '2027-02-06' });
  });
  it('悉尼初一早上：今天上午 11 点以后拜年；整页改按北京时间也照手机的钟', () => {
    at(SYD, '2027-02-06T05:00'); expect(callNext('2027-02-06')).toMatchObject({ why: '大年初一', on: '2027-02-06', at: 11 });
    at(NY, '2027-02-06T09:00'); localStorage.setItem('huangli.where', 'cn');
    expect(callNext('2027-02-06')).toMatchObject({ why: '大年初一', on: '2027-02-05' });
  });
  it('开着「过节」的：初一、初二不连着催，接着排元宵；单点了初一那通才响', () => {
    at(NY, '2027-02-06T09:00');
    const ring = (r: object) => moreNotices(r, '2027-02-05', []).filter((x) => x.title.startsWith('给家里打电话')).map((x) => x.at);
    expect(ring({ fest: true })).toEqual(['2027-02-19T19:00']);
    expect(ring({ fest: true, call: '2027-02-05' }).sort()).toEqual(['2027-02-05T19:00', '2027-02-19T19:00']);
  });
  it('除夕零点那通不和早上「今天出远门」并成 8 点', () => {
    at(NY, '2027-01-10T12:00');
    const one = moreNotices({ call: '2027-02-05' }, '2027-01-09', []).filter((x) => x.title.startsWith('给家里打电话'));
    const xs = notices({ picked: true, call: '2027-02-05' }, '2027-01-09T23:00', { days: [], more: one, picked: [{ name: '出远门', event: 'chuxing', date: '2027-02-05', hash: '#/x', still: true }] });
    expect(xs.filter((x) => x.at.startsWith('2027-02-05')).map((x) => x.at)).toEqual(['2027-02-05T08:00', '2027-02-05T11:00']);
  });
});

it('除夕从纽约走，到家已是初一；悉尼、国内当天到得了', () => { expect([eveLate('2027-02-05', NY), eveLate('2027-02-05', SYD), eveLate('2027-02-05', CN)]).toEqual([true, false, false]); });
it('「腊月初一还有 9 天」写全月份', () => { at(CN, '2026-12-30T10:00'); localStorage.setItem('huangli.remind.v1', '{"moon":true}'); expect(baiNext('2026-12-30')?.say).toBe('腊月初一还有 9 天'); });
it('正月十六不叫做牙，二月初二才是头牙', () => {
  localStorage.setItem('huangli.remind.v1', '{"ya":true}');
  const { container, rerender } = render(<ShenLine date="2027-02-21" lunarLabel="正月十六" eve />);
  expect(container.textContent).not.toContain('牙');
  rerender(<ShenLine date="2027-03-09" lunarLabel="二月初二" eve />);
  expect(container.textContent).toContain('头牙拜土地公');
});
it('生日碰上没有三十的腊月：说这一回，不说「那年」', () => { expect(occurrences({ id: '1', kind: 'birth', name: '爸爸', m: 12, d: 30, from: '1959-02-07' }, '2026-12-30')[0].note).toBe('这回腊月没有三十，按廿九过'); });
it('说过「都不是，替别人填」的，不再问是哪一位', () => {
  const j = { birth: '1958-03-12', nvBirth: '1960-08-20' } as Jia;
  expect([askSide(j), askSide({ ...j, none: true }), meBirth({ ...j, none: true })]).toEqual([true, false, '1958-03-12']);
});
