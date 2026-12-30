// @vitest-environment jsdom
/** 盲审第三轮「两套房、装修、安床、搬家」（t05m）和红框原因（t20m-B1）。资料虚构。 */
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { answerOften } from '../server/almanac';
import { leafSummary, PLAIN_DAY, xphLine } from '../src/domain/plain';
import { wojia } from '../src/domain/wojia';
import { hourWhy } from '../src/domain/hourSay';
import { loadStore, putJia, putStore, type Jia } from '../src/services/jia';
import { orderOf } from '../src/services/order';
import { pickDefaults } from '../src/services/pickArgs';
import { pickChanges } from '../src/services/pickedCheck';
import { comingDates, placeAt, readPicked, sameHouse, setPicked } from '../src/services/picked';
import { moveFrom } from '../src/services/reno';

const TODAY = '2027-03-02';
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T09:00:00`) });
  vi.stubGlobal('fetch', vi.fn(async (_u: string, init: RequestInit) => { const r = answerOften(JSON.parse(String(init.body))); return new Response(JSON.stringify(r.body), { status: r.status }); }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const TWO: Jia = { birth: '1988-05-12', shan: '子', places: [{ name: '滨江那套', shan: '卯' }] };
const save = (j: Jia) => putStore(putJia(loadStore(), j));
const jia = () => { const s = loadStore(); return s.sets[s.cur]!; };
const go = (e: string, name: string) => localStorage.setItem('huangli.place', JSON.stringify({ ...JSON.parse(localStorage.getItem('huangli.place') ?? '{}'), [`${jia().name}|${e}`]: name }));
const names = () => comingDates(TODAY).map((x) => `${x.name}${x.date.slice(5)}`);
const info = () => JSON.parse(localStorage.getItem('huangli.picked.info.v1') ?? '{}') as Record<string, { at?: string; n?: string }>;

it('定下时记住是哪套：名字写出来，以后照那套算（t05m-1、2）', () => {
  save(TWO);
  go('anchuang', '滨江那套');
  setPicked('anchuang', '2027-03-27');
  go('anchuang', '');
  setPicked('anchuang', '2027-03-27'); // 再存一次，不改那天记下的
  expect(names()).toEqual(['滨江那套安床03-27']);
  // 眼下选的是家，定好的那天仍按滨江的朝向
  expect(pickDefaults('anchuang', jia(), TODAY).zhu?.shan).toBe('子');
  expect(pickDefaults('anchuang', jia(), TODAY, '2027-03-27').zhu?.shan).toBe('卯');
});

it('以前定的、换机拿回来的：没记哪套的看名字，认不出的照眼下选的', () => {
  save(TWO);
  const put = (n?: string) => localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ ...info(), 'anchuang|2027-03-27': n ? { n } : {} }));
  localStorage.setItem('huangli.picked.v1', '{"anchuang":"2027-03-27"}');
  put(); expect(placeAt('anchuang', '2027-03-27', jia())).toBeUndefined();
  put('滨江那套安床'); expect(placeAt('anchuang', '2027-03-27', jia())).toBe('滨江那套');
  put('家里安床'); expect(placeAt('anchuang', '2027-03-27', jia())).toBe('');
  expect(readPicked().anchuang).toEqual(['2027-03-27']);
  // 滨江那套搬家「接下来」只认滨江的床，不拿家里那张顶
  go('banjia', '滨江那套');
  setPicked('banjia', '2027-05-24');
  const move = { event: 'banjia' as const, date: '2027-05-24' }, bed = { event: 'anchuang' as const, date: '2027-03-27' };
  expect(sameHouse(move, bed)).toBe(false);
  put('滨江那套安床'); expect(sameHouse(move, bed)).toBe(true);
});

it('只有一处房子的不写是哪套', () => {
  save({ birth: '1988-05-12', shan: '子' });
  setPicked('anchuang', '2027-03-27');
  expect(names()).toEqual(['安床03-27']);
  expect(info()['anchuang|2027-03-27'].n).toBeUndefined();
});

it('同一套装修，安床、搬家从弄完那天起；另一套房不受影响（t05m-3）', () => {
  save(TWO);
  for (const e of ['zhuangxiu', 'anchuang', 'banjia', 'dongtu']) go(e, '滨江那套');
  setPicked('zhuangxiu', '2027-03-06');
  const end = moveFrom(TODAY);
  expect(end > '2027-04-15').toBe(true);
  expect(moveFrom(TODAY, 'anchuang')).toBe(end);
  expect(orderOf('dongtu', '', '', TODAY).hi?.to).toBe('2027-03-05');
  go('anchuang', ''); go('dongtu', '');
  expect(moveFrom(TODAY, 'anchuang')).toBe('');
  expect(orderOf('dongtu', '', '', TODAY).hi).toBeUndefined();
});

it('九宫格「动工避开」：每一格都说得出为什么，不叫人去这一页没有的那一栏找（t05m-6）', async () => {
  const { why } = await import('../src/ui/dianji/tools/XiufangTool');
  let n = 0;
  for (const shan of ['子', '卯', '午', '酉']) for (let m = 1; m <= 12; m++) {
    const c = wojia({ shan, people: [] }, { y: 2027, m } as never).cells.find((x) => x.gong === '中')!;
    if (c.dig !== 'no') continue;
    n++;
    const g = c.parts[0].grade, t = c.parts[0].say || why(c.parts[0].items, g);
    expect(t, `${shan}${m}`).toBeTruthy();
    expect(t).not.toMatch(/ 0 个|名字在下面/);
  }
  expect(n).toBeGreaterThan(0);
});

it('宜栏里还有好几件大事，不说「别的大事另挑日子」（t05m-7）；相破相害说「影响不大」（t05m-11）；朝向一个叫法（t05m-12）', () => {
  const t = leafSummary('黑道', ['破土动工', '盖屋封顶', '上任入职', '安门', '安灶', '签约', '搬家入宅'], [], '今天').text;
  expect(t).toContain('别的大事看宜忌');
  expect(PLAIN_DAY.test(t)).toBe(true);
  expect(leafSummary('黑道', ['签约'], [], '今天').text).toContain('别的大事另挑日子');
  expect(xphLine(['和你（属龙）相破'])).toBe('这天和你（属龙）相破，影响不大');
  const h = { zhi: '午', range: '', verdict: '大吉', huang: true, dao: '', yi: '', yiBy: [], jiBy: [], good: [], bad: [], notes: ['刑破害注意：午时与房子坐向（卯山）相破（只提醒，不改等级）'], ref: [], other: [] } as never;
  expect(hourWhy(h)).toContain('和房子朝向相破');
});

it('先选大门朝向、再填生日：红框说真正让它变的那一样（t20m-B1）', async () => {
  vi.setSystemTime(new Date('2027-01-04T09:30:00'));
  const d = '2027-01-23', change = async () => (await pickChanges()).find((x) => x.date === d)!;
  save({});
  setPicked('banjia', d);
  await pickChanges();
  save({ places: [{ name: '新家', shan: '子', newHome: true }] });
  const door = await change();
  expect(door.say).toContain('按大门朝向重算');
  expect(door.why).toMatch(/^11–13 点每天都冲房子朝向/);
  save({ birth: '1990-06-15', single: true, places: [{ name: '新家', shan: '子', newHome: true }] });
  const both = await change();
  expect([both.say, both.why]).toEqual([door.say, door.why]);
});

it('先选朝向、再填冲的生日：两样都让它变的都写', async () => {
  vi.setSystemTime(new Date('2027-01-04T09:30:00'));
  const d = '2027-01-23';
  save({});
  setPicked('banjia', d);
  await pickChanges();
  save({ birth: '1984-06-15', single: true, places: [{ name: '新家', shan: '子', newHome: true }] }); // 属鼠：单这一样也会变
  expect((await pickChanges())[0].say).toContain('按大门朝向和你的生日重算');
});

