/** 30 天验收第五批（甲组）：从日历点回来、办完接下一件、过年那几天、假期全是凶日、梦见认识的人。 */
process.env.TZ = 'Asia/Shanghai';
import { nextCut } from '../src/services/goodDays';
import { fixDay, lineItems, nextDays, nextSay } from '../src/services/homeLine';
import { keepFromUrl } from '../src/ui/AddToCalendar';
import { comingDates, keepDates } from '../src/services/picked';
import { homeSay } from '../src/domain/homeSay';
import { leadLine } from '../src/domain/todayLead';
import { searchEvents } from '../src/domain/eventSearch';
import { shunSays, shunTitle, type Shuns } from '../src/domain/shun';
import { see, setup, tap, type Look } from './one-voice/kit';

beforeAll(setup);
const at = (d: string, t = '12:15') => vi.setSystemTime(new Date(`${d}T${t}:00+08:00`));
beforeEach(() => { localStorage.clear(); at('2026-12-24'); });
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');
const CUT = `#/pick?e=titou&m=2027-01&d=2027-01-23&n=${encodeURIComponent('该理发了')}&from=cal`;

describe('「该理发了」（r02-R、N16-12）', () => {
  it('资料清掉了点进来，照平常列那天和年前的好日子，不说丢了', async () => {
    at('2027-01-22', '20:05');
    const t = await face(CUT);
    expect(t).not.toMatch(/没存着|清掉/);
    expect(t).toMatch(/1月23日/); expect(t).toMatch(/次吉|上吉/);
    expect(t).toMatch(/就定这天/);
  });
  it('加到日历记下的叫「理发」（r02-S）', () => {
    keepFromUrl(`https://x/${CUT}`, '该理发了：周六合适');
    expect(comingDates('2026-12-24').map((x) => x.name)).toEqual(['理发']);
  });
  it('落在正月的，出正月那天也给一条（r02-T）', async () => {
    const x = (await nextCut('2027-01-23'))!;
    expect(x.zheng).toMatch(/等出正月/);
    expect(x.later!.date > x.date).toBe(true);
    expect(x.zheng).toContain(x.later!.say.replace(/）.*$/, '）'));
    const y = (await nextCut('2026-12-27'))!;
    expect(y.later).toBeUndefined();
  });
  it('傍晚六点起问剪了没有，点一下就记（r02-P、N16-8）', async () => {
    const say = (t: string) => { at('2026-12-27', t); return homeSay({ days: [{ name: '理发', date: '2026-12-27', event: 'titou' }] } as never, '2026-12-27', '今天')!.s; }; // 第 14 组：过没过钟点由 homeSay 当场看
    const f = { date: '2026-12-27', ji: [] } as never;
    expect(leadLine({ say: say('17:00') }, f, [], {} as never, '今天', { h: 17 })).toMatch(/照约的点去/);
    expect(leadLine({ say: say('18:00') }, f, [], {} as never, '今天', { h: 18 })).toMatch(/剪了吗？/);
    at('2026-12-27', '19:30');
    const t = await face('#/today', { tag: '剪完了', ls: { 'huangli.picked.v1': { titou: ['2026-12-27'] } }, act: async (c) => { await tap(/^今天理发/)(c); await tap(/已经剪完了/)(c); } });
    expect(t).not.toMatch(/理发，哪天办的/); expect(t).toMatch(/去看/);
  });
});
describe('办完接下一件', () => {
  it('出成绩那天、后三天都能记面试；点了不用就不问（N29-10）', async () => {
    keepDates('next', [{ name: '考试出成绩', date: '2027-01-20' }]);
    const next = localStorage.getItem('huangli.kept.v1') ?? '';
    expect(lineItems('2027-01-20').some((x) => x.ask === 'pass')).toBe(false);
    expect(lineItems('2027-01-21')[0]).toMatchObject({ ask: 'pass', name: '考试出成绩了吗？' });
    expect(lineItems('2027-01-24').some((x) => x.ask === 'pass')).toBe(false);
    localStorage.setItem('huangli.nextask.v1', JSON.stringify({ '考试出成绩|2027-01-20': 'x' }));
    expect(lineItems('2027-01-21').some((x) => x.ask === 'pass')).toBe(false);
    expect(next).toBeTypeOf('string');
    at('2027-01-20', '09:05');
    const t = await face('#/today', { tag: '出成绩当天', ls: { 'huangli.kept.v1': { next: [{ name: '考试出成绩', date: '2027-01-20', hash: '#/today?d=2027-01-20' }] } }, act: tap(/^过了$/) }); // 当天自己就打开着；过了才说面试（r06h）
    expect(t).toMatch(/后面还有面试的，记一下哪天/);
  });
  it('借出钱款办完问哪天还，锁屏和首页不写是什么（N32-11）', () => {
    fixDay('jiechu', '2026-12-24');
    expect(nextDays('借出钱款', 'jiechu', '2026-12-24')).toMatchObject([{ what: '对方还钱', ask: '说好哪天还' }]);
    expect(nextSay({ name: '借出钱款', date: '2026-12-24', event: 'jiechu' })).not.toMatch(/借|钱/);
  });
});
describe('过年和假期', () => {
  it('正月初三是好日子，却没当「最近的」：卡上、点开都说一句为什么（N32-9）', async () => {
    const ls = { 'huangli.jia.v2': { cur: 0, sets: [{ single: true, birth: '1994-06-18', name: '我' }] } };
    // 1.43.0 换例（原借出钱款，2 月 8 日变凶）
    expect(await face('#/pick?e=caiyi&m=2027-02&huan=1', { ls })).toMatch(/除夕到初三（2月5日到2月8日）在过年，先不推荐/);
    expect(await face('#/pick?e=caiyi&m=2027-02&d=2027-02-08', { ls })).toMatch(/正月初三在过年，多数人不挑这几天办/);
  });
  it('考试还没填哪天，不拿今天去放日历、去定（N29-13）', async () => {
    const t = await face('#/pick?e=kaoshi&huan=1', { tag: '没填哪天' });
    expect(t).not.toMatch(/会放进去|^加到日历/m /* 说明里那句「填上就替你倒数，加到日历」不算 */);
  });
});
describe('查和记', () => {
  it('催债并到收账纳财（N32-3）', () => { expect(searchEvents('催债').hits[0].id).toBe('shoucai'); expect(searchEvents('讨债').hits[0].id).toBe('shoucai'); });
  it('梦见前任，先说「想梦」那一段；只看梦书的说法通顺（N31-10、N31-11）', async () => {
    const t = await face(`#/dianji/search?q=${encodeURIComponent('梦见前男友')}`);
    expect(t).toMatch(/想梦.*好坏都不用当真/);
    expect(await face(`#/dianji/search?q=${encodeURIComponent('梦见夫妻')}&f=minsu`)).not.toMatch(/在民俗里|里在免费/);
  });
  it('顺不顺：句子说全，头几天一天没顺的不念 0（N31-6）', () => {
    const xs = Object.fromEntries([0, 1, 2, 3].map((i) => [`2027-01-0${i + 1}`, { v: 0, f: i < 2 ? '2111' : '1111', j: false }])) as Shuns;
    expect(shunSays(xs).join('')).not.toMatch(/顺了 0 天/);
    expect(shunTitle(xs)).toBe('黄历说见面顺的那几天，你过得怎样');
  });
});
