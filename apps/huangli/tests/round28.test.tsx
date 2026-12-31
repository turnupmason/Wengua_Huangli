// @vitest-environment jsdom
/** 第二十八批（2026-12-23）：没过 8 分的 19 位说的问题，照原来的样子各走一遍。编号见 docs/feedback 三十天验收。 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { icsCalendar } from '../src/domain/ics';
import { askSearch } from '../src/domain/searchAsk';
import { searchEvents } from '../src/domain/eventSearch';
import { shunSays, type Shuns } from '../src/domain/shun';
import { notices } from '../src/domain/remind';
import { stepsOf } from '../src/domain/nextThing';
import { see, setup, tap } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
const at = (d: string, h = 12) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${d}T${String(h).padStart(2, '0')}:05:00+08:00`)); };
afterEach(() => { vi.useRealTimers(); localStorage.clear(); });
const put = (x: Record<string, unknown>) => Object.entries(x).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
const ME = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1996-06-15', single: true }] } };

describe('首页与提醒', () => {
  it('装修开工以后按工期接着说：水电、量门、墙面、保洁，日子能改（N24f-3）', async () => {
    at('2027-01-05'); put({ 'huangli.picked.v1': { zhuangxiu: ['2027-01-04'] } });
    const { followRows } = await import('../src/services/homePlan');
    const xs = followRows('2027-01-05');
    expect(xs.map((x) => x.name)).toEqual(['水电验收', '量门和橱柜', '墙面瓷砖验收', '约保洁清垃圾']);
    expect(xs.every((x) => /哪天跟工长对一下/.test(x.guess ?? ''))).toBe(true);
    expect(xs[0].date).toBe('2027-01-19');
    put({ 'huangli.nextask.v1': { 工期: '30' } });
    expect(followRows('2027-01-05')[0].date < '2027-01-19').toBe(true);
  });
  it('订婚、开业那天不劝约别人；对象的订婚写订婚（N25f-4）', async () => {
    at('2027-02-10'); put({ 'huangli.picked.v1': { dinghun: ['2027-02-20'] }, 'huangli.ta.v1': { name: '小玲', birth: '1995-03-03' } });
    const { bigDay, outOn } = await import('../src/services/meet');
    expect([outOn('2027-02-20'), bigDay('2027-02-20')]).toEqual([true, '']);
    put({ 'huangli.ta.v1': { name: '对象', birth: '1995-03-03' } });
    expect([outOn('2027-02-20'), bigDay('2027-02-20')]).toEqual([false, '订婚']);
  });
  it('只说缓的那天，先带一句顺的（N14f-2）', async () => {
    const { talkOf } = await import('../src/domain/talk');
    const x = { d: '2027-01-07', w: '周四', l: '冬月三十', yi: [], ji: [], p: { t: '适合整理', s: '收一收' }, h: '9–11', c: '子', g: '甲子', b: '建' } as never;
    const cell = (k: string, name: string, word: string, say: string) => ({ k, name, word, say });
    const t = talkOf(x, [cell('ren', '和人', '顺', '约人见面正好'), cell('shi', '办事', '缓一缓', '先把手头的做完'), cell('cai', '花钱', '照常', '照常'), cell('men', '出门', '照常', '照常')] as never, { plan: { k: 'shi', slow: true } });
    expect(t.say).toMatch(/^今天见面顺，办事缓一缓：先把手头的做完/);
  });
  it('合在一条里：当天要紧的事后面不挂节日倒数；下周怎么安排带上内容（N22f-9、N38f-3）', () => {
    const go = (more: unknown[]) => notices({ picked: true } as never, '2027-01-01T00:00', { days: [], picked: [], more: more as never });
    const a = { rank: 0, at: '2027-02-07T06:00', title: '今天回娘家', body: '慢慢办。', hash: '#/pick' };
    expect(go([a, { rank: 2, at: '2027-02-07T10:00', title: '正月初五还有 3 天', body: '', hash: '#/today' }])[0].body).toBe('慢慢办。');
    expect(go([{ ...a, rank: 1, at: '2027-01-17T19:00', title: '明天看牙' }, { rank: 2, at: '2027-01-17T19:00', title: '下周怎么安排', body: '周六日子好。', hash: '#/zhou' }])[0].body).toBe('慢慢办。下周：周六日子好。');
  });
  it('该理发了那条，点进来直接看那天（N03f-2）', async () => {
    at('2026-12-28'); put({ 'huangli.picked.v1': { titou: ['2026-12-26'] } });
    const { cutNote } = await import('../src/services/homePlan');
    const [n] = await cutNote('2026-12-28');
    expect(n.hash).toMatch(/&d=\d{4}-\d{2}-\d{2}&look=1$/);
  });
  it('南半球不写数九（N33f-4）', async () => {
    const { southern } = await import('../src/services/deviceZone');
    const z = vi.spyOn(Intl, 'DateTimeFormat');
    for (const [tz, is] of [['Australia/Sydney', true], ['Asia/Shanghai', false], ['America/New_York', false], ['America/Sao_Paulo', true]] as const) {
      z.mockReturnValue({ resolvedOptions: () => ({ timeZone: tz }) } as never);
      await Promise.resolve(); await Promise.resolve();
      expect(southern(), tz).toBe(is);
    }
    z.mockRestore();
  });
});

describe('按生日的一份日历（N11f-2、N06f-3）', () => {
  it('往后每天一句，和早上那条同一句；前一晚响或当天早上响', async () => {
    at('2026-12-23', 13); put(ME);
    const { dailyIcs } = await import('../src/services/pickedIcs');
    const xs = await dailyIcs(true);
    expect(xs.length).toBeGreaterThan(25);
    expect(xs.every((x) => !/^今天|。$/.test(x.title) && x.title.length > 2)).toBe(true);
    expect(new Set(xs.map((x) => x.date)).size).toBe(xs.length);
    expect(icsCalendar(xs)).toMatch(/DTSTART:20261223T200000[\s\S]*TRIGGER:PT0S/); // 前一晚 8 点那一刻响，写的是明天（N06g-3）
    expect(icsCalendar(await dailyIcs(false))).toMatch(/TRIGGER:PT8H/);
    expect(icsCalendar(xs)).not.toContain('1996'); // 生日不进文件
  }, 60_000);
});

describe('我的规律、备份、搜索', () => {
  const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  it('满 7 天先给一句话，没算进来的说一声（L02f-2）', () => {
    const xs = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [plus('2026-12-23', i), i === 0 ? { v: 1 } : { v: i % 2 ? 1 : 0, f: i < 4 ? '0111' : '1111' }])) as Shuns;
    const s = shunSays(xs).join('');
    expect(s).toMatch(/目前还看不出差别：黄历说见面缓一缓的 3 天/);
    expect(s).toMatch(/另有 1 天是没填生日时记的，没算进来/);
  });
  it('存过以后添的，写清是什么（N37f-3）', async () => {
    at('2026-12-23');
    const { addedWhat, markSaved } = await import('../src/services/keep');
    markSaved(); put({ 'huangli.picked.v1': { titou: ['2026-12-26'] }, 'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '外婆', m: 11, d: 3 }] });
    expect(addedWhat()).toBe('定好的日子、家里的日子');
  });
  it('尾牙请客直接看腊月那个月；年终奖、发版不用挑日子（N21f-8、N14f-6）', () => {
    at('2026-12-23');
    const a = askSearch('尾牙', new Date())!;
    expect(a.go!.map((g) => 'href' in g && g.href)).toContain('#/pick?e=yanke&m=2027-01');
    for (const w of ['年终奖', '发版', '上线']) expect(JSON.stringify(searchEvents(w)), w).toMatch(/多半照公司的时间/);
  });
  it('宝宝过了百日，满月、剃胎头、百日收掉，只留周岁（N19f-3）', () => {
    expect(stepsOf('baby', '2026-01-05', '2026-12-23').map((x) => x.name)).toEqual(['周岁']);
    expect(stepsOf('baby', '2026-12-20', '2026-12-23').map((x) => x.name)).toContain('满月酒');
  });
});

describe('页面', () => {
  it('看过明年十月的婚期，回首页接着看的也是十月（N25f-5）', async () => {
    at('2026-12-24', 18);
    const t = (await see('#/today', { tag: '28-month', ls: { ...ME, 'huangli.last.v1': { e: 'jiaqu', d: '2026-12-23', m: '2027-10' } } })).txt;
    expect(t).toMatch(/接着看.*2027年10月/);
  }, 60_000);
  it('半夜还醒着的，也说到清早哪几个钟头行（N10-3）；头七不挂在圣诞节后头（N26f-5）', async () => {
    at('2027-01-04', 1);
    const xs = (await see('#/today', { tag: '28-night', ls: ME })).txt;
    expect(xs).toMatch(/((夜里|凌晨到清早) \d+–\d+ ?点大吉|这会儿.时大吉)；(天亮后|明天)挑 \d+–\d+/);
    at('2027-01-04', 9);
    expect((await see('#/today', { tag: '28-day', ls: ME })).txt).not.toMatch(/(夜里|凌晨到清早) \d+–\d+ ?点大吉|这会儿.时大吉/);
  }, 60_000);
  it('装修完才搬的：那个月没有好日子，直接停在最近的好日子；自己翻回去的不动（N24f-5）', async () => {
    at('2026-12-30', 21);
    const ls = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1990-08-14', nvBirth: '1992-03-03' }] }, 'huangli.picked.v1': { zhuangxiu: ['2026-12-25'] } };
    // 过年停工那三个星期不算工期（N24g-1）：两个月的从 3月18日列起，原来是 2月23日
    expect((await see('#/pick?e=banjia', { tag: '28-reno', member: true, ls })).txt).toMatch(/从3月18日列起[\s\S]*\n2027年3月29日（周一） 次吉\n/);
    const quick = { ...ls, 'huangli.nextask.v1': { 工期: '30' } };
    expect((await see('#/pick?e=banjia', { tag: '28-reno1', member: true, ls: quick })).txt).toMatch(/从1月25日列起，头一个好日子在3月[\s\S]*\n3月6日（周六），搬家入宅：次吉\n/);
    expect((await see('#/pick?e=banjia', { tag: '28-reno2', member: true, ls: quick, act: async (c) => { await tap(/^‹$|上个?月/)(c); await tap(/^‹$|上个?月/)(c); } })).txt).toMatch(/\n1月25日（周一），搬家入宅：/);
  }, 90_000);
  it('没填生日、刚办完一件的，App 里问要不要每晚说一声（N03f-1）', async () => {
    at('2026-12-24', 18); vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
    const t = (await see('#/today', { tag: '28-ask', ls: { 'huangli.picked.v1': { titou: ['2026-12-24'] }, 'huangli.after.v1': { '理发|2026-12-24': 'done' } } })).txt;
    vi.unstubAllGlobals();
    expect(t).toMatch(/每晚 9 点说一声\s*明天宜什么？/); // D-0047 第 78 条：一行、两颗按钮
  }, 60_000);
});
