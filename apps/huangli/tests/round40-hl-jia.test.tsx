// @vitest-environment jsdom
/** 核漏甲（11 份 30 天走查逐条对回来）当场改的几处。资料全是虚构的。 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cardRows } from '../src/domain/pickCard';
import { homeSay, type Home } from '../src/domain/homeSay';
import { bigLine } from '../src/domain/todayLead';
import { lineItems, lineOf } from '../src/services/homeLine';
import { pickChanges } from '../src/services/pickedCheck';
import { see, setup } from './one-voice/kit';

beforeAll(setup);
const at = (t: string) => { process.env.TZ = 'Asia/Shanghai'; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(t)); };
type Set = [event: string, date: string, info?: object];
const picked = (...xs: Set[]) => { const by: Record<string, string[]> = {}; for (const [e, d] of xs) (by[e] ??= []).push(d); return { 'huangli.picked.v1': by, 'huangli.picked.info.v1': Object.fromEntries(xs.map(([e, d, o]) => [`${e}|${d}`, { a: '2026-12-01', ...o }])) }; };
const put = (o: Record<string, unknown>) => { localStorage.clear(); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, JSON.stringify(v)); };
const flat = (s: string) => s.replace(/\s/g, '');
const me = (birth: string) => ({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth, single: true }] } });
const EYE = { ...me('1993-07-19'), ...picked(['qiuyi', '2027-01-18', { n: '近视手术', t: '平' }]), 'huangli.after.v1': { '近视手术|2027-01-18': 'done' } };

describe('手术刚过、养着的那几天（r10h-1）', () => {
  it('理发页点开那天：先说养着，按钮要问过医院才定；不说「刚剪过」', async () => {
    at('2027-01-21T10:30:00+08:00');
    const t = flat((await see('#/pick?e=titou&d=2027-01-21', { ls: EYE, tag: '养着' })).txt);
    expect(t).toMatch(/理发：还在养着，能洗头了再说/);
    expect(t).toContain('问过医院了，就定这天');
    expect(t).toContain('这阵子先养着，先看后面的');
    expect(t).not.toMatch(/这个月刚剪过|1月21日（周四），理发：上吉/);
  }, 60000);
  it('洗头页：等着能洗，最早的好日子排第一', async () => {
    at('2027-01-21T10:30:00+08:00');
    const t = flat((await see('#/pick?e=muyu', { ls: EYE, tag: '养着' })).txt);
    expect(t.indexOf('2月2日（周二）')).toBeGreaterThan(0);
    expect(t.indexOf('2月2日（周二）')).toBeLessThan(t.indexOf('2月14日（周日）'));
    const d = (date: string, tier: string) => ({ date, tier }) as never;
    const rows = cardRows({ lead: d('2027-02-14', '上吉'), best: d('2027-02-14', '上吉'), near: d('2027-02-02', '次吉') } as never, { month: '2027-02', today: '2027-01-21', weekend: () => false, soonest: true });
    expect(rows[0].day.date).toBe('2027-02-02');
  }, 60000);
  it('看病、考试的日子由不得自己挑，等级变了不叫人换一天；搬家照样说', async () => {
    at('2027-01-10T10:00:00+08:00');
    put({ ...me('1993-07-19'), ...picked(['qiuyi', '2027-01-19', { n: '复查', t: '上吉' }], ['kaoshi', '2027-01-19', { t: '上吉' }], ['banjia', '2027-01-19', { t: '上吉' }]) });
    const xs = await pickChanges([{ event: 'qiuyi', date: '2027-01-19', name: '复查' }, { event: 'kaoshi', date: '2027-01-19', name: '考试' }, { event: 'banjia', date: '2027-01-19', name: '搬家' }]);
    expect(xs.map((x) => x.event)).toEqual(['banjia']);
  }, 60000);
});

describe('办完以后', () => {
  it('去程、返程都定了，走完问话不带「明天」', () => {
    at('2026-12-29T10:00:00+08:00');
    put(picked(['chuxing', '2026-12-28', { n: '回国' }], ['chuxing', '2027-01-16', { n: '返程' }]));
    const l = lineOf(lineItems('2026-12-29'), '2026-12-29');
    expect(l?.first.ask).toBeTruthy();
    expect(JSON.stringify(l)).not.toMatch(/明天昨天/);
  });
  it('从庙里回来，下回有周末先给周末（N23h-7：给过周一，十二天后的周六也合适；1.43.0 换例，原 3月4日周四、3月21日周日）', async () => {
    at('2027-07-05T21:30:00+08:00');
    put(me('1997-08-12'));
    const { nextAgain } = await import('../src/services/goodDays');
    expect((await nextAgain('qiusi', '2027-07-05'))?.say).toMatch(/7月31日（周六）/); // 7月19日周一先到
  }, 60000);
});

describe('一屏不说两遍', () => {
  it('标签写了「破日」「逢月忌」，首句不再带括号', () => {
    const f = { date: '2027-02-22', ji: ['诸事不宜', '月破日'] } as never, tiers = { titou: '凶', banjia: '凶' } as never;
    expect(bigLine(f, [], tiers, '今天适合认认星星。', {})).toContain('（逢破日）');
    expect(bigLine(f, [], tiers, '今天适合认认星星。', { told: true })).not.toContain('逢');
  });
  it('记满几天，首页直接写答话（39h-3）', async () => {
    at('2027-01-15T12:00:00+08:00');
    const shun = Object.fromEntries([6, 7, 8, 9, 10, 11, 12, 13, 14].map((d) => [`2027-01-${String(d).padStart(2, '0')}`, { v: d % 3 ? 1 : 0, j: d % 2 === 0, c: '子', f: d % 2 ? '2110' : '1111' }]));
    expect(flat((await see('#/today', { ls: { ...me('1987-04-20'), 'huangli.shun.v1': shun }, tag: '答话' })).txt)).toMatch(/记了9天，.*黄历说见面顺的\d天，你(顺了\d天|一天也没顺)/);
  }, 60000);
});

describe('考前三天（r06-32-3，提了两次）', () => {
  it('先说考试，不劝请客；前一晚、当天的话照旧；白事当中不接', () => {
    at('2026-12-20T10:00:00+08:00');
    const h = { days: [{ name: '考研', date: '2026-12-26', event: 'kaoshi' }, { name: '考研', date: '2026-12-27', event: 'kaoshi' }] } as unknown as Home;
    expect(homeSay(h, '2026-12-22', '今天')).toBeNull();
    expect(homeSay(h, '2026-12-23', '今天')?.s).toBe('今天先顾考研，错过的题再看一遍');
    expect(homeSay(h, '2026-12-24', '今天')?.s).toBe('今天先顾考研，怎么去、几点到先查好');
    expect(homeSay(h, '2026-12-25', '今天')?.s).toMatch(/^明天考研/);
    expect(homeSay({ ...h, sad: () => true } as Home, '2026-12-24', '今天')).toBeNull();
    expect(homeSay({ days: [{ name: '面试', date: '2026-12-26', event: 'kaoshi' }] } as unknown as Home, '2026-12-23', '今天')?.s).toBe('今天先顾面试，想问的、要答的，先写几条');
  });
});
