/** 第四十四批·小满、小叶、阿杰：几门考试先顾哪门、成绩一门一门记、几笔借款一人一行、理发每月都有一个。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { cutMonths } from '../src/services/goodDays';
import { debtsOf, lineItems, lentOn, nextDays, owing, paid, settle as payBack } from '../src/services/homeLine';
import { dailyIcs, pickedIcs } from '../src/services/pickedIcs';
import { comingDates, keepDates, readKept } from '../src/services/picked';
import { linesOf, see, setup, tick, type Look } from './one-voice/kit';

beforeAll(setup);
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
beforeEach(() => { localStorage.clear(); at('2026-12-24T10:05'); });
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');
const PINS = (e: string, m: Record<string, string>) => ({ 'huangli.picked.v1': { [e]: Object.keys(m) }, 'huangli.picked.info.v1': Object.fromEntries(Object.entries(m).map(([d, n]) => [`${e}|${d}`, { n, a: '2026-12-24' }])) });
const THREE = PINS('kaoshi', { '2027-01-06': '高数考试', '2027-01-08': '英语考试', '2027-01-12': '概率考试' });
const keep = (ls: Record<string, unknown>) => Object.entries(ls).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
/** 那天还没考的头一门。 */
const near = (d: string) => (d <= '2027-01-06' ? '高数' : d <= '2027-01-08' ? '英语' : '概率');

describe('几门考试，先顾最近一门（L01i-1）', () => {
  for (const [d, x] of [['2027-01-04', '高数'], ['2027-01-05', '高数'], ['2027-01-07', '英语'], ['2027-01-11', '概率']] as const) it(`${d} 从早到晚，首页说的都是${x}`, async () => {
    for (const h of d === '2027-01-05' ? [0, 6, 9, 12, 15, 17, 18, 19, 20, 21, 22, 23] : [9, 15, 18, 20, 22]) {
      at(`${d}T${String(h).padStart(2, '0')}:10`);
      const t = await face('#/today', { ls: THREE, tag: `${d} ${h}` });
      for (const m of t.matchAll(/先顾(高数|英语|概率)/g)) expect(m[1], `${d} ${h} 点`).toBe(x);
      expect(t, `${d} ${h} 点`).toContain(`${x}考试`);
    }
  }, 300_000);
  it('每天一句加到日历的，早上那条、晚上那条也是', async () => {
    keep(THREE);
    for (const eve of [false, true]) for (const x of await dailyIcs(eve)) {
      const day = eve ? new Date(Date.parse(`${x.date}T00:00:00Z`) + 864e5).toISOString().slice(0, 10) : x.date; // 晚上响的说明天
      for (const m of `${x.title}${x.note ?? ''}`.matchAll(/先顾(高数|英语|概率)/g)) expect(m[1], `${x.date} ${x.title}`).toBe(near(day));
    }
  }, 120_000);
});

describe('成绩一门一门记（L01i-2、L01i-6）', () => {
  const LINK = (d: string, n: string) => `#/pick?e=kaoshi&m=2027-01&d=${d}&n=${encodeURIComponent(n)}&from=cal&jot=1`;
  it('后面还有两门，从「高数考试成绩哪天出」点进来，那一格也摊开；记下只记这一门', async () => {
    at('2027-01-07T10:05');
    let kept: unknown;
    const t = await face(LINK('2027-01-06', '高数考试'), { ls: THREE, act: async (c) => {
      for (let i = 0; i < 300 && !c.querySelector('.next-ask input[type=date]'); i++) await tick(10);
      expect(linesOf(c.querySelector('.next-ask')!).join('')).toMatch(/^高数考试成绩哪天出？/);
      fireEvent.change(c.querySelector('.next-ask input[type=date]')!, { target: { value: '2027-01-20' } });
      await tick(20);
      fireEvent.click([...c.querySelectorAll<HTMLButtonElement>('.next-ask button')].find((x) => x.textContent === '记下')!);
      await tick(50); kept = readKept().next;
    } });
    expect(kept).toMatchObject([{ name: '高数考试出成绩', date: '2027-01-20' }]);
    expect(t).toMatch(/各门成绩[\s\S]*高数考试[\s\S]*1月20日/);
  }, 60_000);
  it('考完了：一门一行；从哪门点进来，哪门排第一', async () => {
    at('2027-01-13T10:05'); keep(THREE);
    expect(nextDays('概率考试', 'kaoshi', '2027-01-13').map((x) => x.what)).toEqual(['高数考试出成绩', '英语考试出成绩', '概率考试出成绩']);
    const t = await face(LINK('2027-01-12', '概率考试'), { ls: THREE });
    expect(t.match(/(高数|英语|概率)考试成绩哪天出/g)).toEqual(['概率考试成绩哪天出', '高数考试成绩哪天出', '英语考试成绩哪天出']);
  }, 60_000);
  it('两门同一天出、一门前天刚出：首页只摆一张单子，答过的写过了没有', async () => {
    at('2027-01-20T20:10');
    const next = [['英语', '2027-01-18'], ['高数', '2027-01-20'], ['概率', '2027-01-20']].map(([n, d]) => ({ name: `${n}考试出成绩`, date: d, hash: `#/today?d=${d}` }));
    const t = await face('#/today', { ls: { ...THREE, 'huangli.kept.v1': { next }, 'huangli.after.v1': { '高数考试|2027-01-06': 'ok', '英语考试|2027-01-08': 'bumpy' } }, act: async (c) => {
      if (!c.querySelector('.next-more')) fireEvent.click([...c.querySelectorAll('button')].find((x) => /出成绩/.test(x.textContent!))!);
      for (let i = 0; i < 300 && !c.querySelector('.next-more'); i++) await tick(10);
    } });
    expect(t.match(/各门成绩/g)).toHaveLength(1);
    expect(t).toMatch(/高数考试\s*过了[\s\S]*英语考试\s*没过[\s\S]*概率考试\s*1月20日出，过了没有？/);
  }, 60_000);
  it('回家不挑钟点：页上说「不用看时辰」，日历里是全天', async () => {
    at('2027-01-14T10:05'); keep(PINS('chuxing', { '2027-01-18': '回家' }));
    const [x] = await pickedIcs(comingDates('2027-01-14'), {});
    expect([x.title, x.at, x.hours]).toEqual(['回家', undefined, undefined]);
    at('2027-01-17T20:05');
    expect(await face('#/today', { ls: PINS('chuxing', { '2027-01-18': '回家' }), tag: '前一晚' })).toMatch(/回家的日子，车票、证件、充电器今晚装好/);
  }, 60_000);
});

describe('借出去的钱，一人一行（N32i-1、N32i-2）', () => {
  it('两笔各问各的；还清的留着哪天借、哪天还清；首页不写人名、金额', async () => {
    at('2027-01-08T10:05'); keep(PINS('jiechu', { '2027-01-05': '借出钱款', '2027-01-07': '借出钱款' }));
    // 以前记的那笔没写是哪天借的，照先后对上头一回；第二回照样问
    keepDates('next', [{ name: '对方还钱', date: '2027-01-20', hash: '#/today?d=2027-01-20', who: '阿强', n: 30000 }]);
    expect(lentOn(owing()[0])).toBe('2027-01-05');
    expect(nextDays('借出钱款', 'jiechu', '2027-01-08', '2027-01-05')).toEqual([]);
    expect(nextDays('借出钱款', 'jiechu', '2027-01-08', '2027-01-07')).toHaveLength(1);
    keepDates('next', [...readKept().next!, { name: '对方还钱', date: '2027-01-20', hash: '#/today?d=2027-01-20', who: '小陈', n: 5000, from: '2027-01-07' }]);
    expect(debtsOf('2027-01-07').map((x) => x.who)).toEqual(['小陈']);
    // 当天白天只说有件事，晚上才问；两笔同一天只问一行
    at('2027-01-20T08:05'); expect(lineItems('2027-01-20').filter((x) => x.ask === 'debt')).toHaveLength(0);
    at('2027-01-20T20:05'); expect(lineItems('2027-01-20').filter((x) => x.ask === 'debt')).toHaveLength(1);
    at('2027-01-21T12:05');
    expect(payBack(owing().find((x) => x.who === '阿强')!, '2027-01-21')).toBe(true);
    expect([owing().map((x) => x.who), paid().map((x) => [x.who, x.from, x.back])]).toEqual([['小陈'], [['阿强', '2027-01-05', '2027-01-21']]]);
    expect(nextDays('借出钱款', 'jiechu', '2027-01-21', '2027-01-05')).toEqual([]);
    const ls = Object.fromEntries(['huangli.picked.v1', 'huangli.picked.info.v1', 'huangli.kept.v1'].map((k) => [k, JSON.parse(localStorage.getItem(k)!)]));
    expect(await face('#/today', { ls })).not.toMatch(/阿强|小陈|5000|3 万/);
    expect(await face('#/wode', { ls })).toMatch(/还清的 1 笔/);
  }, 60_000);
});

it('往后半年理发：每个月都有一个，不是周末、还在正月、调休上班的都写明（N16i-1、N16i-3）', async () => {
  const xs = await cutMonths('2027-01-23', 5);
  expect(xs.map((x) => x.date)).toEqual([...xs.map((x) => x.date)].sort());
  expect(xs).toHaveLength(5);
  for (const x of xs) if (!/（周[六日]）/.test(x.say)) expect(x.why).toMatch(/没有合适的周末，给的是下班后能去的平日/);
  expect(xs.find((x) => x.date === '2027-02-14')?.why).toMatch(/正月.*调休上班/); // 春节调休
}, 60_000);
