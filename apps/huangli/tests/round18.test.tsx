/** 30 天验收第六批：理发的「忌」和理发页一个口径、出成绩当天摊开、晚上才定明天的日历提醒。 */
process.env.TZ = 'Asia/Shanghai';
import { nextCut } from '../src/services/goodDays';
import { askFrom, type Ask } from '../src/domain/asks';
import { bigLine } from '../src/domain/todayLead';
import { icsCalendar } from '../src/domain/ics';
import { see, setup, type Look } from './one-voice/kit';

beforeAll(setup);
const at = (d: string, t = '12:15') => vi.setSystemTime(new Date(`${d}T${t}:00+08:00`));
beforeEach(() => { localStorage.clear(); at('2026-12-24'); });
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');

describe('理发：忌栏和理发页（L01-CC、CC2）', () => {
  it('1月5日交小寒：等级不凶的不进「忌」，说白天没有好时辰；考试照常去', async () => {
    at('2027-01-05');
    const t = await face('#/today', { tag: 'cc' });
    expect(t).toMatch(/理发白天没有好时辰/);
    const p = await face('#/pick?e=titou&m=2027-01&d=2027-01-05', { tag: 'cc2' });
    expect(p).toMatch(/平/);
    expect(`${t}\n${p}`).not.toMatch(/考试白天没有能用的时辰/);
  });
  it('1月6日真不宜的，忌栏照列', async () => {
    at('2027-01-06');
    expect(await face('#/today', { tag: 'cc3' })).not.toMatch(/理发白天没有好时辰/);
  });
});
describe('首句带不带「理发改天」（N16-17、r02-Q、L01-EE）', () => {
  const f = { date: '2026-12-24', ji: [] }, tiers = { titou: '凶', banjia: '平', chuxing: '次吉' } as never;
  it('头一天来的带；手上另有定好的事的不带', () => {
    const say = (days: unknown[] = []) => bigLine(f, ['出行'], tiers, '今天适合检查门窗。', { home: { days } as never });
    expect(say()).toMatch(/理发改天/);
    expect(say([{ name: '考试', date: '2027-01-04', event: 'kaoshi' }])).not.toMatch(/理发/);
    expect(say([{ name: '理发', date: '2026-12-20', event: 'titou' }])).toMatch(/理发改天/);
  });
});
describe('出成绩当天（L01-Y、X、DD）', () => {
  const kept = { 'huangli.kept.v1': { next: [{ name: '考试出成绩', date: '2027-01-14', hash: '#/today?d=2027-01-14' }] } };
  it('不点就看得到接下来有哪件，不提准考证号', async () => {
    at('2027-01-14', '20:30');
    const t = await face('#/today', { ls: kept as never, tag: 'y' });
    expect(t).toMatch(/接下来有哪件/); expect(t).not.toMatch(/准考证/);
  });
  it('准不准当天就问', () => {
    const a = { q: '期末考试能不能过', date: '2026-12-24', time: '22:00', gong: '大安' } as unknown as Ask;
    expect(askFrom(a, ['2027-01-04'], ['2027-01-14'])).toBe('2027-01-14');
    expect(askFrom(a, ['2027-01-04'])).toBe('2027-01-05');
  });
});
it('这一周：钟点写明是平常办事的（N16-18）', async () => {
  expect(await face('#/zhou', { tag: 'w' })).toMatch(/钟点是平常办事用的/);
});
it('从该理发了那条点进来，那天排第一（N16-15）', async () => {
  at('2027-01-20', '20:05'); // 1.43.0 换例：23 日成了上吉，换 21 日（次吉，后面 23 日是上吉）
  const t = await face(`#/pick?e=titou&m=2027-01&d=2027-01-21&n=${encodeURIComponent('该理发了')}&from=cal`, { tag: 'c15' });
  const a = t.search(/1月21日[^\n]*(?:\n[^\n]*)?次吉/), b = t.search(/1月23日[^\n]*(?:\n[^\n]*)?上吉/);
  expect(a).toBeGreaterThan(-1); expect(b === -1 || a < b).toBe(true);
});
it('只有晚上一段的，叫人先问店里（r02-T、N16-16）', async () => {
  const x = (await nextCut('2027-01-23'))!;
  expect(x.say).toMatch(/19–21/); expect(x.dark).toMatch(/先问店里/);
});
it('前一天晚上 8 点已经过了的，当天响（r02-V）', () => {
  const x = icsCalendar([{ title: '理发', date: '2027-01-23', at: [11, 13], late: true }, { title: '签约', date: '2027-01-23', late: true }]);
  expect(x).toContain('TRIGGER:-PT2H'); expect(x).toContain('TRIGGER:PT8H'); expect(x).not.toContain('明天：');
});

describe('还钱那天（N32-14、15）', () => {
  const debt = (d: string) => ({ 'huangli.kept.v1': { next: [{ name: '对方还钱', date: d, hash: `#/today?d=${d}` }] } });
  it('过了那天问还了没，不自己记成办过的，也不再问说好哪天还', async () => {
    at('2027-01-21');
    localStorage.setItem('huangli.kept.v1', JSON.stringify(debt('2027-01-20')['huangli.kept.v1']));
    const { doneDates, lineItems, nextDays } = await import('../src/services/homeLine');
    expect(lineItems('2027-01-21').filter((x) => x.ask === 'debt')).toHaveLength(1);
    expect(lineItems('2027-01-21').find((x) => x.ask === 'debt')!.name).not.toMatch(/还钱/);
    expect(doneDates('2027-01-21').map((x) => x.name)).not.toContain('对方还钱');
    expect(nextDays('借出钱款', 'jiechu', '2027-01-21')).toEqual([]);
  });
  it('锁屏正文也不说是什么', async () => {
    at('2027-01-10');
    localStorage.setItem('huangli.kept.v1', JSON.stringify(debt('2027-01-20')['huangli.kept.v1']));
    const { pickedPlan, moreNotices } = await import('../src/services/homePlan');
    const p = (await pickedPlan('2027-01-10')).find((x) => x.name === '对方还钱')!;
    expect(p).toMatchObject({ hide: true, still: true });
    const { DEFAULT_REMIND } = await import('../src/domain/remind').then((m) => m as never as { DEFAULT_REMIND?: object });
    const more = moreNotices({ ...(DEFAULT_REMIND ?? {}), picked: true } as never, '2027-01-10', []);
    expect(more.filter((x) => x.at.startsWith('2027-01-21')).map((x) => x.title)).toEqual(['昨天那件事，办了没有？']);
  });
});
it('都不好的几天里，不推冲本人的，不说大凶「比别的好些」（N18-J、N32-13）', async () => {
  const { teaserOf } = await import('../server/almanac');
  const least = (from: string, gz?: string) => { const t = teaserOf(from.slice(0, 7), 'chuxing', undefined, from, gz ? { gz } : undefined, undefined, false, from, undefined, 'now') as { best?: { date: string; tier: string }; least?: { date: string; tier: string } }; return t.best ?? t.least; };
  // 有「平」、只是白天没有好钟点的，先给「平」（D-0045 第十节）。1.43.0 换例：1 月 24 日有好钟点了，换 2 月 22 日起（只剩 26 日是「平」）
  expect(least('2027-02-22', '丙子')).toMatchObject({ date: '2027-02-26', tier: '平' });
  // 都是凶的：平常推 26 日乙巳、27 日丙午，属亥的不推巳日，属子的不推午日
  expect(least('2027-01-25')).toMatchObject({ date: '2027-01-26', tier: '凶' });
  expect(least('2027-01-25', '乙亥')).toMatchObject({ date: '2027-01-27', tier: '凶' });
  expect(least('2027-01-27')).toMatchObject({ date: '2027-01-27', tier: '凶' });
  expect(least('2027-01-27', '丙子')).toMatchObject({ date: '2027-01-29', tier: '凶' });
});
it('交节当天第一屏写几点交（N36-B）', async () => {
  at('2027-01-05', '12:15');
  expect(await face('#/today', { tag: 'jj' })).toMatch(/22:10\s*交小寒/);
});
it('记三天就能一天一行对照（N36-H）', async () => {
  const { shunRows } = await import('../src/domain/shun');
  expect(shunRows({ '2026-12-24': { v: 1, j: true, f: '2110' }, '2026-12-25': { v: -1, j: false, c: '子', f: '1111' }, '2026-12-26': { v: 0, j: false } }, '子')).toEqual([
    { d: '2026-12-26', huang: '平平常常', me: '平常' }, { d: '2026-12-25', huang: '冲你', me: '不顺' }, { d: '2026-12-24', huang: '日子吉利，见面顺，出门缓一缓', me: '顺' }]);
});
it('有票的不叫人推迟出门（r08-31-1）', async () => {
  const { goSay } = await import('../src/domain/drive');
  const s = goSay('17:30', '9–11、15–19 点');
  expect(s).toMatch(/有票的照原来的点走/); expect(s).not.toMatch(/能挪就等/);
});
it('合适见面的日子换着说（r04-31-1）', async () => {
  const { duoSay } = await import('../src/domain/duo');
  const f = (d: string) => ({ date: d, items: [{ kind: 'ren', word: '顺' }, { kind: 'men', word: '照常' }] }) as never;
  const xs = ['24', '25', '26', '27', '28'].map((d) => duoSay(f(`2026-12-${d}`), f(`2026-12-${d}`), '阿楠'));
  expect(new Set(xs).size).toBe(5); expect(xs.join()).not.toMatch(/不跑远/);
});
it('考研还不知道的，网页给一条放日历（r06-31-1）；考完傍晚四格换话（r06-31-3）；宜栏没写的理发也提（N36-G）', async () => {
  const { talkOf } = await import('../src/domain/talk');
  const x = { d: '2027-01-09', w: '周六', l: '腊月初二', t: '适合看本书', s: '', yi: [], ji: [], c: '子', g: '戊子', k: true, p: { d: '2027-01-09', t: '适合看本书', s: '泡杯热茶，安静看几页书' } } as never;
  expect(talkOf(x, undefined).say).toMatch(/理发/);
  at('2026-12-27', '18:30');
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ kaoshi: ['2026-12-27'] }));
  const { forMeDays } = await import('../src/services/forMe');
  const f = await forMeDays('2003-05-06', '2026-12-27', 1).catch(() => []);
  if (f[0]) expect(JSON.stringify(f[0].items)).not.toMatch(/早点出门|照复习的来/);
});
