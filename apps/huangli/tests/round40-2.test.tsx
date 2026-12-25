/** 第三十三批第 2 组（选日子）：试用里报的、逐屏看出来的，照原步骤复现后改掉的。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { examName, examWhat } from '../src/domain/countdown';
import { nextUp, putAsk, readAsk, renameDay, setTicked, ticked } from '../src/services/homeLine';
import { thenOf } from '../src/services/nextAsk';
import { comingDates, inCal, keepDates, markCal, readKept, readPicked } from '../src/services/picked';
import { pickedIcs } from '../src/services/pickedIcs';
import { copyOf, see, setup, tap, tick, type Look } from './one-voice/kit';

beforeAll(setup);
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
beforeEach(() => { localStorage.clear(); at('2026-12-24T10:05'); });
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');
const type = (sel: string, value: string) => async (c: HTMLElement) => {
  for (let i = 0; i < 300 && !c.querySelector(sel); i++) await tick(10);
  fireEvent.change(c.querySelector(sel)!, { target: { value } });
  await tick(20);
};
const run = (...fs: ((c: HTMLElement) => unknown)[]) => async (c: HTMLElement) => { for (const f of fs) { await f(c); await tick(60); } };
const PINS = (m: Record<string, string>) => ({ 'huangli.picked.v1': { kaoshi: Object.keys(m) }, 'huangli.picked.info.v1': Object.fromEntries(Object.entries(m).map(([d, n]) => [`kaoshi|${d}`, { n, a: '2026-12-24' }])) });
const THREE = PINS({ '2027-01-06': '高数考试', '2027-01-08': '英语考试', '2027-01-11': '概率考试' });

describe('考试写得上是哪一门（L01h-1）', () => {
  it('写什么叫什么：不重复「考试」，面试写哪家', () => {
    const said: [string, string, boolean?][] = [['高数', '高数考试'], ['期末考', '期末考试'], ['高数考试', '高数考试'], ['初试', '初试'], ['', ''], ['  ', ''], ['某某公司', '某某公司面试', true], ['二轮面试', '二轮面试', true]];
    for (const [w, n, mian] of said) expect(examName(w, mian), w).toBe(n);
    expect(examWhat('高数考试')).toBe('高数'); expect(examWhat('某某公司面试')).toBe('某某公司'); expect(examWhat('考试')).toBe('');
  });
  it('定的时候写，再加一天各写各的；不写照旧叫考试', async () => {
    let got: unknown, plain: unknown;
    const t = await face('#/pick?e=kaoshi', { act: run(type('.pick-exam input[type=date]', '2027-01-06'), type('.pick-name input', '高数'), tap(/^就定这天$/),
      (c) => { fireEvent.click(c.querySelector('[data-date="2027-01-08"]')!); }, type('.pick-name input', '英语'), tap(/^再加一天$/), () => { got = comingDates('').map((x) => [x.date, x.name]); }) });
    expect(got).toEqual([['2027-01-06', '高数考试'], ['2027-01-08', '英语考试']]);
    expect(t).toMatch(/英语考试已定 1月8日/); expect(t).toMatch(/还定了\n高数考试 1月6日（周三） ›/); expect(t).toMatch(/2 天都放进手机日历/);
    await face('#/pick?e=kaoshi', { tag: '不写', act: run(type('.pick-exam input[type=date]', '2027-01-06'), tap(/^就定这天$/), () => { plain = comingDates('').map((x) => x.name); }) });
    expect(plain).toEqual(['考试']);
  });
  it('首页、我的、日历文件、分享都叫同一个名字', async () => {
    expect(await face('#/today', { ls: THREE })).toMatch(/高数考试还有 13 天[\s\S]*英语考试还有 15 天/);
    expect(await face('#/wode', { ls: THREE })).toMatch(/高数考试\n1月6日[\s\S]*英语考试\n1月8日[\s\S]*概率考试\n1月11日/);
    expect(await copyOf('#/pick?e=kaoshi&m=2027-01&d=2027-01-08', { ls: THREE, act: tap(/^这天书上怎么说/) })).toMatch(/英语考试/);
    for (const [k, v] of Object.entries(THREE)) localStorage.setItem(k, JSON.stringify(v));
    const days = await pickedIcs(comingDates(''), undefined as never);
    expect(days.map((d) => d.title)).toEqual(['高数考试', '英语考试', '概率考试']);
    for (const [i, w] of ['高数', '英语', '概率'].entries()) expect(decodeURIComponent(days[i].url!)).toContain(`n=${w}考试`);
  });
  it('一星期里连着考的，考完最后一门才问成绩；隔得远的各问各的', () => {
    for (const [k, v] of Object.entries(PINS({ '2027-01-06': '高数考试', '2027-01-08': '英语考试', '2027-01-25': '驾照考试' }))) localStorage.setItem(k, JSON.stringify(v));
    const day = (name: string, date: string) => ({ name, date, event: 'kaoshi' as const });
    expect(thenOf(day('高数考试', '2027-01-06'))).toBeUndefined();
    expect(thenOf(day('英语考试', '2027-01-08'))!.title).toBe('考试成绩哪天出？记一下'); // 前头还有高数，不单挂英语
    expect(thenOf(day('驾照考试', '2027-01-25'))!.title).toBe('驾照考试成绩哪天出？记一下');
    at('2027-01-08T20:00');
    expect(comingDates('').filter((x) => x.date <= '2027-01-08').map((x) => [x.name, nextUp(x)])).toEqual([['高数考试', false], ['英语考试', true]]);
  });
  it('补写、改名：打过的勾、问到哪了、记下的出成绩那天一起搬；日历里还是同一条，算没放过', async () => {
    for (const [k, v] of Object.entries(PINS({ '2027-01-06': '考试' }))) localStorage.setItem(k, JSON.stringify(v));
    const x = { event: 'kaoshi' as const, name: '考试', date: '2027-01-06' }, y = { ...x, name: '高数考试' };
    const uid = async () => (await pickedIcs(comingDates(''), undefined as never)).map((d) => [d.title, d.uid, d.then?.uid]);
    markCal('kaoshi', x.date); expect(inCal('kaoshi', x.date)).toBe(true);
    setTicked(x, ['准考证、身份证找出来，看清考场在哪']); putAsk('考试|2027-01-06', 'pin|2026-12-24');
    const [was] = await uid();
    expect(renameDay(x, '高数考试')).toBe(true);
    expect(await uid()).toEqual([['高数考试', ...was.slice(1)]]); expect(inCal('kaoshi', x.date)).toBe(false);
    expect(ticked(y)).toEqual(['准考证、身份证找出来，看清考场在哪']); expect(readAsk()).toEqual({ '高数考试|2027-01-06': 'pin|2026-12-24' });
    keepDates('next', [{ name: '高数考试出成绩', date: '2027-01-20' }]);
    expect(renameDay(y, '高等数学考试')).toBe(true);
    expect(comingDates('').map((z) => z.name)).toEqual(['高等数学考试', '高等数学考试出成绩']);
    expect(readKept().next?.[0].name).toBe('高等数学考试出成绩');
  });
  it('定了几门，换一天只换那一门；没说换哪门的只给「再加一天」', async () => {
    let got: unknown;
    const t = await face('#/pick?e=kaoshi&m=2027-01&d=2027-01-08', { ls: THREE, act: run(tap(/^换一天$/), (c) => { fireEvent.click(c.querySelector('[data-date="2027-01-14"]')!); }, (c) => expect((c.querySelector('.pick-name input') as HTMLInputElement).value).toBe('英语'), tap(/^换成这天$/), () => { got = [readPicked().kaoshi, comingDates('').map((x) => x.name)]; }) });
    expect(got).toEqual([['2027-01-06', '2027-01-11', '2027-01-14'], ['高数考试', '概率考试', '英语考试']]);
    expect(t).toMatch(/英语考试已定 1月14日/);
    const u = await face('#/pick?e=kaoshi&m=2027-01&d=2027-01-20', { ls: THREE });
    expect(u).toMatch(/再加一天/); expect(u).not.toMatch(/换成这天/);
  });
});
