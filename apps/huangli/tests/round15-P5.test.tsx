/** 30 天验收第五轮丙组（编号见 liu30/gai5.md）：点进来第一屏就是那一格；推的日子处处同一天；日子改不了的不劝改。 */
process.env.TZ = 'Asia/Shanghai';
import { lineItems } from '../src/services/homeLine';
import { fireEvent } from '@testing-library/react';
import { baishiJi, dayFacts } from '../server/yuxiaji';
import { answerTeaser } from '../server/almanac';
import { shareTail } from '../src/domain/calendarShare';
import { calDay } from '../src/domain/calTimes';
import { searchEvents } from '../src/domain/eventSearch';
import { bigAvoid } from '../src/domain/familyDays';
import { fewDays } from '../src/domain/fewDays';
import { publishedHoliday } from '../src/domain/holidayTables';
import { springSkip } from '../src/domain/nearBest';
import { plainLine } from '../src/domain/plain';
import { aheadDay } from '../src/services/ahead';
import { nextCut } from '../src/services/goodDays';
import { memoIcs } from '../src/services/nextAsk';
import { addPicked, comingDates } from '../src/services/picked';
import { oftenDefault } from '../src/ui/TodayView';
import { add, cn, see, setup, tap, type Look } from './one-voice/kit';

beforeAll(setup);
const D0 = '2026-12-23';
const at = (d: string, h = 10) => vi.setSystemTime(new Date(`${d}T${String(h).padStart(2, '0')}:00:00+08:00`));
beforeEach(() => { localStorage.clear(); at(D0); });
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');
const cnHol = (d: string) => publishedHoliday(d, 'cn');

it('H1：日子改不了的、已定的，存日历不劝改；能改的照说', () => {
  const o = { name: '考试', date: '2026-12-30', tier: '凶', ban: new Set<string>() };
  expect(calDay({ ...o, ev: 'kaoshi' }).warn).toBeUndefined();
  expect(calDay({ ...o, ev: 'qiyue', name: '签约', set: true }).warn).toBeUndefined();
  expect(calDay({ ...o, ev: 'qiyue', name: '签约' }).warn).toBeTruthy();
});
it('除夕到初三只管「替他推荐哪天」：理发、搬家、签约、装修、开业让开；拜神、祈福、出远门、请客、满月照推', () => {
  for (const e of ['titou', 'banjia', 'qiyue', 'zhuangxiu', 'kaiye']) expect(springSkip(e, '2027-02-01', 28), e).toEqual(['2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08']);
  for (const e of ['jisi', 'qifu', 'chuxing', 'yanke', 'manyue', 'bairi']) expect(springSkip(e, '2027-02-01', 28), e).toEqual([]);
  // 天数、等级不动
  const ask = (skip?: string) => answerTeaser((k) => ({ m: '2027-02', e: 'titou', from: D0, ...(skip ? { skip } : {}) } as Record<string, string>)[k] ?? null, new Date(`${D0}T04:00:00Z`)).body as { top: number };
  expect(ask(springSkip('titou', '2027-02-01', 28).join()).top).toBe(ask().top);
});
it('四离四绝、杨公忌：手机上算的和服务器逐日相同', () => {
  for (let d = '2026-01-01'; d < '2029-01-01'; d = add(d, 1)) {
    const f = dayFacts(d), want = f.siLiJue ? f.siLiJue.slice(0, 2) : baishiJi(f).some((x) => x.name === '杨公忌日') ? '杨公' : '';
    expect(bigAvoid(d).slice(0, 2).replace('月忌', ''), d).toBe(want);
  }
});
it('丙补1：发出去的凶日写冲谁、按谁算、换哪天', () => {
  const t = shareTail({ date: '2027-01-17', tier: '凶', couple: { groom: '寅', bride: '辰' }, out: '1月23日（周六），次吉' });
  expect(Object.values(t).join('；')).toBe('这天冲新郎（属虎）；按新郎属虎、新娘属龙算的；换到1月23日（周六），次吉');
});
it('N16-7：下回哪天剪，七天里有周末的先给周末，带钟点', async () => {
  const x = (await nextCut('2026-12-27'))!;
  expect(x.say).toMatch(/^1月23日（周六） \d+–\d+ 点$/);
});
it('首页「接着看」和选日子那张卡同一天；装修定了的，搬家两边都从两个月后算', async () => {
  for (const e of ['chuxing', 'qiyue', 'banjia'] as const) {
    const a = (await aheadDay(D0, e, {}))!, t = await face(`#/pick?e=${e}`);
    for (const d of [a.d, a.best?.d]) if (d) expect(t, `${e} ${d}`).toContain(cn(d));
  }
  addPicked('zhuangxiu', '2027-01-10');
  const start = '2027-03-11', a = (await aheadDay(D0, 'banjia', {}, start))!;
  expect(a.d >= start).toBe(true);
}, 60000);
describe('E1：只有几天能办、都是凶的', () => {
  it('先比看过的，假期里比整个假期，周末比这两天', () => {
    expect(fewDays('2026-12-29', ['2026-12-27', '2026-12-28'], cnHol, D0)).toEqual({ say: '看过的这 3 天', days: ['2026-12-27', '2026-12-28', '2026-12-29'] });
    expect(fewDays('2027-10-01', [], cnHol, D0)).toMatchObject({ say: '国庆这 7 天', long: true });
    expect(fewDays('2027-05-02', ['2027-05-01'], cnHol, D0)?.say).toBe('五一这 5 天');
    expect(fewDays('2027-01-17', [], cnHol, D0)?.days).toEqual(['2027-01-16', '2027-01-17']);
    expect(fewDays('2027-01-13', [], cnHol, D0)).toBeNull();
  });
  it('签合同 27、28、29：免费说出哪天相对好、差在哪；「平」不叫好日子', async () => {
    const day = (d: string) => (c: HTMLElement) => { const i = c.querySelector<HTMLInputElement>('.pick-which input[type=date]')!; fireEvent.change(i, { target: { value: d } }); fireEvent.blur(i); };
    const wait = () => new Promise((r) => setTimeout(r, 400));
    const t = await face('#/pick?e=qiyue', { act: async (c) => { for (const d of ['2026-12-27', '2026-12-28', '2026-12-29']) { day(d)(c); await wait(); } for (let i = 0; i < 40 && !/看过的这 3 天/.test(c.textContent ?? ''); i++) await wait(); } });
    expect(t).toMatch(/看过的这 3 天都不算好，非办不可的，12月29日（周二）相对轻一点（凶）：/);
    expect(t).toMatch(/最近能办的是12月30日（周三），平/);
    expect(t).not.toMatch(/最近的好日子是12月30日/);
  }, 60000);
});
it('G1：不用挑日子的词，点进去不说「没有接客人的好日子」；想挑也行的照带', () => {
  const r = searchEvents('接客人');
  expect(r.none).toMatch(/天天都能接客人，不用挑日子/);
  expect(r.meet).toBe(true);
  expect(r.hits.every((h) => !h.said && !h.note)).toBe(true);
  for (const q of ['交房租', '接机', '跑单']) expect(searchEvents(q).hits.some((h) => h.said), q).toBe(false);
  for (const q of ['见客户', '办签证', '辞职']) expect(searchEvents(q).hits.some((h) => h.said), q).toBe(q !== '见客户');
});
it('G3：网页写放进手机日历才会响', async () => {
  expect(await face('#/pick?e=kaoshi')).toMatch(/填上就替你倒数，放进手机日历，前一晚会响。/);
});
it('D1：成绩日的日历链接带着叫法；资料没了点进来先说这件事，点一下记回来；旧叫法也认', async () => {
  expect(decodeURIComponent(memoIcs({ name: '考试出成绩', date: D0 }).url!)).toMatch(/#\/today\?d=2026-12-23&from=cal&n=考试出成绩$/);
  const h = `#/today?d=${D0}&from=cal&n=${encodeURIComponent('考试出成绩')}`;
  expect(await face(h)).toContain('今天考试出成绩');
  // 到了当天先问出了没有（第 13 组走查：没存着的答「还没出」也记回来，说好三天后再问就真问得到）
  await see(h, { act: tap(/^还没出$/), tag: '没出' });
  expect(comingDates(D0).map((x) => x.name)).toEqual(['考试出成绩']);
  expect(lineItems('2026-12-26').some((x) => x.ask === 'pass')).toBe(true);
  // 前一晚点进来的给「记回来」
  localStorage.clear(); at('2026-12-22', 20);
  await see(h, { act: tap(/^记回来$/), tag: '记' });
  expect(comingDates('2026-12-22').map((x) => x.name)).toEqual(['考试出成绩']);
  at(D0);
  expect(await face(h, { tag: '旧', ls: { 'huangli.kept.v1': { next: [{ name: '考试成绩', date: D0 }] } } })).not.toContain('记回来');
});
it('丙补3、9：月份只写起止节气；「债木」不当名目甩出来', () => {
  expect(plainLine('八月妨夫主')).toBe('按女方生肖，白露到寒露这一段出嫁对新郎不利');
});
it('N07-7：没看过、没定过搬家的，常看不放搬家', () => {
  expect(oftenDefault({}, D0)).not.toContain('banjia');
  addPicked('banjia', '2027-01-23');
  expect(oftenDefault({}, D0)).toContain('banjia');
});
