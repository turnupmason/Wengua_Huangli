// @vitest-environment jsdom
/** 两位 30 天走查留下的（r32j、r39j）：答过的记住；打电话记的那行默认不进日历；下回钓鱼先给白天；提醒说的事首页接着说；小组件单看能懂；钓鱼那句前一晚带出来。 */
process.env.TZ = 'Asia/Shanghai';
import { notices } from '../src/domain/remind';
import { putAsk } from '../src/services/homeLine';
import { digest } from '../src/services/digest';
import { nextAgain } from '../src/services/goodDays';
import { CALL_NOTE, callIcs, pickedPlan } from '../src/services/homePlan';
import { widgetJson } from '../src/services/remind';
import type { Jia } from '../src/services/jia';
import { see, setup, store } from './one-voice/kit';

beforeAll(async () => { await setup(); }, 600_000);
const at = (y: number, m: number, d: number, h: number, mi = 0) => vi.setSystemTime(new Date(y, m - 1, d, h, mi));

it('面试结果答过「出了」：首页头一句跟着换，不再问（32j-2）', async () => {
  at(2027, 1, 12, 20);
  const kept = { 'huangli.kept.v1': JSON.stringify({ next: [{ name: '面试出结果', date: '2027-01-12', hash: '#/today?d=2027-01-12' }] }) };
  const a = (await see('#/today', { ls: kept })).lines.join('\n');
  expect(a).toMatch(/今天面试出结果/);
  const b = (await see('#/today', { ls: { ...kept, 'huangli.nextask.v1': JSON.stringify({ '面试出结果|2027-01-12': 'x' }) } })).lines.join('\n');
  expect(b).toMatch(/今天面试结果出了/);
  expect(b).not.toMatch(/出了没有|今天面试出结果|到下午还没消息/);
}, 120_000);

it('打完电话记的那一行：默认不写进手机日历，自己打开才写（32j-3）', () => {
  localStorage.clear();
  localStorage.setItem(CALL_NOTE, '周三体检');
  const x = { who: '家里', why: '元旦', on: '2027-01-01', date: '2027-01-01', ask: '问问家里', at: 8, clock: '早上 8 点', there: '国内晚上' } as Parameters<typeof callIcs>[0];
  expect(callIcs(x).note).not.toMatch(/体检/);
  putAsk('话进历', '1');
  expect(callIcs(x).note).toMatch(/上回说的：周三体检/);
});

it('下回钓鱼：好钟点只在晚上的说清楚，另给一个白天能去的（39j-2）', async () => {
  at(2027, 1, 24, 10); store({});
  const x = (await nextAgain('diaoyu', '2027-01-23'))!;
  const h = Number(/(\d+)–/.exec(x.say)?.[1] ?? 9);
  if (h < 17) expect(x.dark).toBeUndefined();
  else { expect(x.dark).toMatch(/晚上/); expect(Number(/(\d+)–/.exec(x.alt!.say)?.[1] ?? 9)).toBeLessThan(17); }
}, 120_000);

it('提醒说明天钓鱼也合适：晚上点进来首句底下接着说，带「就定」；下面不再说第二遍（39j-1）', async () => {
  at(2027, 1, 22, 21, 5);
  const ls = { 'huangli.picked.v1': JSON.stringify({ diaoyu: '2027-01-02' }), 'huangli.after.v1': JSON.stringify({ '钓鱼捕鱼|2027-01-02': 'ok' }) };
  const p = await see('#/today?eve=1', { ls }), t = p.lines.join('\n');
  expect(t).toMatch(/明天钓鱼（\d+–\d+ 点）也合适。/);
  expect(t).toMatch(/就定明天/);
  expect(t).not.toMatch(/下回钓鱼/);
}, 120_000);

it('小组件：大字说的是别的，宜那行写单看能懂的短句，不摆一串东西（39j-3）', async () => {
  at(2026, 12, 23, 9); store({});
  const days = await digest();
  for (const d of days.filter((x) => !x.yi.length && !x.k)) {
    const yi = JSON.parse(widgetJson([d], d.d, [], () => '胎神在厨房：别打孔')).days[0].yi as string[];
    expect(yi).toEqual([d.p.t.replace(/^适合/, '')]);
  }
}, 120_000);

it('钓鱼记的那句：下回定了，前一晚的提醒带出来；没定没记的不带（r39j）', async () => {
  at(2027, 2, 20, 9);
  store({ ls: { 'huangli.picked.v1': JSON.stringify({ diaoyu: ['2027-01-23', '2027-02-21'] }), 'huangli.donenote.v1': JSON.stringify({ 'diaoyu|2027-01-23': '乌龙江，三斤' }) } });
  const p = await pickedPlan('2027-02-20');
  const x = p.find((v) => v.event === 'diaoyu')!;
  const eve = (last?: string) => notices({ picked: true }, '2027-02-20T09:00', { days: [], picked: [{ ...x, last }] }).map((n) => `${n.title} ${n.body}`).join('\n');
  expect(x.last).toBe('乌龙江，三斤');
  expect(eve(x.last)).toMatch(/上回：乌龙江，三斤。/);
  expect(eve(undefined)).not.toMatch(/上回/);
}, 120_000);

it('当月出远门：荐最早能走的 1月11日，15日、23日也说一声（32i-3、32k-1；1.43.0 起 11 日也能走）', async () => {
  at(2027, 1, 6, 10);
  const p = await see('#/pick?e=chuxing&m=2027-01', { jia: { single: true, birth: '1993-08-16' } as Jia });
  expect(p.lines.join('\n')).toMatch(/1月11日（周一） 平[\s\S]*1月15日、1月23日也能走/);
}, 120_000);

it('除夕前一天：签约那格写「17日 平」，下面说除夕签约也合适（32j-6）', async () => {
  at(2027, 2, 4, 20);
  const p = await see('#/today');
  expect(p.lines.join('\n')).toMatch(/明天除夕，[^\n]*签约也合适/);
}, 120_000);
