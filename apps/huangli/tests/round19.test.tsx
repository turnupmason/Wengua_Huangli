/** D-0045：办完一件、响过一次，后面都有一件下一步。九位试用者点名要的。 */
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { see, setup, type Look } from './one-voice/kit';
import { dayFacts } from '../server/yuxiaji';
import { whyAsk } from '../src/domain/whyAsk';
import { duoNotes, duoWeekends, meetHour } from '../src/domain/duo';

beforeAll(setup);
const at = (d: string, t = '09:00') => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${d}T${t}:00+08:00`)); };
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');
const add = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

it('老规矩那一问：一年里每天和黄历那边逐日对得上，不问错日子', () => {
  let n = 0;
  for (let d = '2027-01-01'; d < '2028-01-01'; d = add(d, 1)) {
    const f = dayFacts(d), next = dayFacts(add(d, 1)).jieqi, x = whyAsk(f.lunarLabel, f.jieqi, next), q = x?.q ?? '';
    const ld = f.lunarDay;
    if (/月忌/.test(q)) expect([5, 14, 23], d).toContain(ld);
    if ([5, 14, 23].includes(ld)) expect(q, d).toMatch(/月忌|杨公忌|前一天/);
    if (f.siLiJue) expect(q, d).toMatch(/前一天/);
    if (/前一天/.test(q)) expect(f.siLiJue, d).toContain(next);
    if (/交/.test(q)) expect(q).toContain(f.jieqi);
    if (x) { n++; expect(x.a).not.toMatch(/。$/); expect(x.a.length).toBeGreaterThan(20); }
  }
  expect(n).toBeGreaterThan(50); expect(n).toBeLessThan(80);
});
it('锁屏上问，点开第一屏就有答案和出处', async () => {
  at('2027-01-12');
  const f = await face('#/today?d=2027-01-12&why=1', { tag: 'why' });
  expect(f).toMatch(/今天逢月忌/); expect(f).toMatch(/《协纪辨方书》/);
  expect(await face('#/today', { tag: 'nowhy' })).not.toMatch(/君位/);
});
describe('周末和 TA（r04）', () => {
  const f = (d: string, ren: string) => ({ date: d, items: [{ kind: 'ren', word: ren }, { kind: 'men', word: '照常' }, { kind: 'shi', word: '照常' }, { kind: 'qian', word: '照常' }] }) as never;
  const days = Array.from({ length: 12 }, (_, i) => add('2026-12-28', i)); // 周一起
  it('周四说周末，和前一晚那句不重说', () => {
    const me = days.map((d) => f(d, d === '2027-01-02' ? '顺' : '照常')), ta = days.map((d) => f(d, '照常'));
    const w = duoWeekends(me, ta, '阿楠', () => '7–9、13–15、19–21 点');
    expect(w[0]).toEqual({ d: '2026-12-31', date: '2027-01-02', title: expect.stringMatching(/^周六约阿楠.{3,5}，可以$/) /* 05h-9：一周换一样去处，锁屏上没有两条一样 */, body: '13–15、19–21 点都好。想去哪儿，今晚先和阿楠商量。' }); // 后半句三周一轮（N23g-5）
    const all = duoNotes(me, ta, '阿楠');
    expect(all.filter((x) => x.d === '2027-01-01')).toEqual([]);
    expect(all.filter((x) => x.d === '2026-12-31')).toHaveLength(1);
  });
  it('都不合适也照说一声', () => {
    const me = days.map((d) => f(d, '照常'));
    expect(duoWeekends(me, me, '阿楠')[0].title).toMatch(/照常见$|随意就好$|不急着约阿楠$|碰个头也行$|约不约阿楠都行$|怎么方便怎么来$/); // 六句轮着说（N09f-1、05h-9）
  });
  it('只留上午 9 点到晚上 9 点', () => expect(meetHour('5–7、9–11、21–23 点')).toBe('9–11'));
});
it('不宜出远门那天，锁屏接着说哪天能走，点开就是那天', async () => {
  const { notices } = await import('../src/domain/remind');
  const day = { d: '2027-01-07', w: '周四', l: '冬月三十', t: 'x', s: 'x', yi: [], ji: [], c: '子', g: '甲午', p: { d: '2027-01-07', t: '适合看本书', s: '泡杯茶，看几页书' } } as never;
  const t = { d: '2027-01-07', s: [], say: '今天不宜出远门，在近处转转。', brief: '今天不宜出远门。', t: 'x', key: '', next: '2027-01-09' } as never;
  const [x] = notices({ daily: '08:00' }, '2027-01-06T09:00', { days: [day], picked: [], talks: [t] });
  expect(x.body).toMatch(/要走的，1月9日（周六）好些，点开定下/); expect(x.hash).toBe('#/pick?e=chuxing&m=2027-01&d=2027-01-09');
});
describe('人情账（N32）', () => {
  it('一人一行，收过没回的写出来；存一份带得走', async () => {
    const { byWho } = await import('../src/services/gifts');
    const r = byWho({ a: { who: '二姨', in: true, n: 500, what: '过年红包', date: '2027-02-06' }, b: { who: '阿强', in: true, n: 200, what: '生日', date: '2026-05-01' }, c: { who: '阿强', n: 300, what: '结婚', date: '2026-10-01' } });
    expect(r.map((x) => [x.who, x.got, x.gave, x.owe])).toEqual([['二姨', 500, 0, true], ['阿强', 200, 300, false]]);
    localStorage.setItem('huangli.gifts.v1', JSON.stringify({ a: { who: '二姨', in: true, n: 500, what: '过年红包', date: '2027-02-06' } }));
    const { exportAll, readKeepFile } = await import('../src/services/keep');
    expect(readKeepFile(exportAll())!.lines.join('、')).toMatch(/人情账 \d+ 笔/);
  });
  it('页面打得开', async () => { at('2027-02-06'); expect(await face('#/renqing', { tag: 'gift' })).toMatch(/人情账/); });
});
it('还钱当天晚上首页就问，不用等第二天；白天不问（32i-6）（N32）', async () => {
  at('2027-01-20', '19:00');
  localStorage.setItem('huangli.kept.v1', JSON.stringify({ next: [{ name: '对方还钱', date: '2027-01-20', hash: '#/today?d=2027-01-20' }] }));
  const { lineItems } = await import('../src/services/homeLine');
  const xs = lineItems('2027-01-20');
  expect(xs.filter((x) => x.ask === 'debt')).toHaveLength(1); expect(xs.filter((x) => x.name === '对方还钱')).toHaveLength(0);
});
