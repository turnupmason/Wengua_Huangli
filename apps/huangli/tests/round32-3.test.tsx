// @vitest-environment jsdom
/** 第二十九批「提醒、日历」（2026-12-24）：前一晚一定有一条、每天一句放进日历、从日历和提醒点进来、锁屏写不写名字、各关各的。编号见 docs/feedback 三十天验收。 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { feedAnswer } from '../server/ical';
import { duoDays, duoNotes, duoSay } from '../src/domain/duo';
import { icsCalendar } from '../src/domain/ics';
import type { Notice, RemindSet } from '../src/domain/remind';
import { weekNotes } from '../src/domain/weekNote';
import { see, setup } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
const at = (t: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); };
const put = (o: Record<string, unknown>) => { localStorage.clear(); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); };
const read = (k: string) => JSON.parse(localStorage.getItem(k) ?? 'null');
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const app = () => vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
afterEach(() => { cleanup(); vi.stubGlobal('Capacitor', undefined); vi.useRealTimers(); localStorage.clear(); });

const ME = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1996-08-14', single: true }] } };
const FAM = [{ id: 'a', kind: 'birth', name: '妈妈', m: 11, d: 27 }, { id: 'b', kind: 'ji', name: '外公', m: 12, d: 3 }, { id: 'c', kind: 'ji', name: '外婆', m: 11, d: 13, from: '2026-12-21' }];
/** 有生日、忌日、做七、手术、婚礼、装修、周岁、对象的一位（虚构）。 */
const WED = {
  'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', self: '女', engaged: true, birth: '1994-03-12', nvBirth: '1996-08-14' }] }, 'huangli.family.v1': FAM, 'huangli.ta.v1': { name: '老公', birth: '1994-03-12' },
  'huangli.picked.v1': { qiuyi: ['2027-01-12'], jiaqu: ['2027-05-22'], zhuangxiu: ['2026-12-20'], yanke: ['2027-01-02'] },
  'huangli.picked.info.v1': { 'qiuyi|2027-01-12': { n: '近视手术', a: '2026-12-22' }, 'jiaqu|2027-05-22': { n: '婚礼', a: '2026-12-23' }, 'yanke|2027-01-02': { n: '周岁', a: '2026-12-20' }, 'zhuangxiu|2026-12-20': { a: '2026-12-01' } },
  'huangli.after.v1': { '装修|2026-12-20': 'ok' },
};
async function plan(now: string, ls: Record<string, unknown>, r: RemindSet, waits?: Set<string>): Promise<Notice[]> {
  at(now); put({ ...ls, 'huangli.remind.v1': r });
  const { planned, readRemind } = await import('../src/services/remind'), { myDigest } = await import('../src/services/digest'), { myTalks } = await import('../src/services/talk');
  const rr = readRemind(), days = await myDigest(true);
  return planned(rr, days, await myTalks(days), waits);
}
const bare = (e: Element) => e.textContent!.replace(/[\u200b\u2060]/g, '');
const on = (xs: Notice[], t: string) => xs.filter((x) => x.at.startsWith(t));
const BASE = { picked: true, birth: true } as const;

describe('前一晚一定有一条，写上要备什么', () => {
  it('忌日、做七、生日、装修验收（N26g-1、N17g-9、N04g-3、N24g-7）；估的日子叫人跟工长对一下', async () => {
    const xs = await plan('2026-12-24T08:20', WED, BASE);
    expect(on(xs, '2026-12-26T20:00')[0]).toMatchObject({ title: '明天是外婆头七', body: expect.stringMatching(/香、水果、清茶/) });
    expect(on(xs, '2027-01-09T20:00')[0].title).toBe('明天是外公的忌日');
    // 过年停工的二十来天不算：墙面瓷砖从 1月31日 排到 2月23日
    expect(on(xs, '2027-02-22T20:00')[0]).toMatchObject({ title: '按估的日子，明天该看墙面和瓷砖了', body: expect.stringMatching(/没弄完就改日子。手电筒今晚找出来/) });
    expect(on(xs, '2027-01-15T20:00')[0]).toMatchObject({ title: '按估的日子，明天该量门和橱柜了', body: expect.stringMatching(/^先问工长是不是明天。.*今晚想好。$/) });
    // 同一个晚上只响一回：妈妈生日、水电验收撞在一起，并成一条，两件都说
    const [a, ...more] = on(xs, '2027-01-03T2');
    expect(more).toHaveLength(0);
    expect(a.title).toBe('明天是妈妈的农历生日');
    expect(a.body).toMatch(/今晚先想好。按估的日子，明天该验水电了/);
  }, 60_000);
  it('开了「晚上说明天」的，一个晚上还是一条；定好的那天不在一条里说两遍（N25g-5）', async () => {
    const xs = await plan('2026-12-24T08:20', { ...ME, 'huangli.family.v1': FAM.slice(0, 2), 'huangli.picked.v1': { dinghun: ['2027-01-23'] } }, { ...BASE, daily: '21:00' });
    const nights = xs.filter((x) => x.at.slice(11) >= '18:00').map((x) => x.at.slice(0, 10));
    expect(new Set(nights).size).toBe(nights.length);
    for (const x of xs) expect((x.title + x.body).match(/订婚/g)?.length ?? 0, x.title + x.body).toBeLessThan(3);
    expect(xs.filter((x) => /后天订婚/.test(x.body) && /订婚/.test(x.title))).toEqual([]);
  }, 60_000);
  it('装修验收：首页大字、每天那句都说它，前一晚一条里不说两遍；自己改过日子的，不再说「按估的」（N24g-7）', async () => {
    const LS = { ...ME, 'huangli.picked.v1': { zhuangxiu: ['2026-12-29'] }, 'huangli.picked.info.v1': { 'zhuangxiu|2026-12-29': { a: '2026-12-23' } }, 'huangli.after.v1': { '装修|2026-12-29': 'ok' } };
    const am = await plan('2027-01-11T08:20', LS, { ...BASE, daily: '08:00' });
    expect(on(am, '2027-01-12T20:00')[0]).toMatchObject({ title: '按估的日子，明天该验水电了' });
    expect(on(am, '2027-01-13T08:00')[0].body).toMatch(/^按估的日子，今天该验水电了，封墙前把管线拍下来。/);
    const pm = on(await plan('2027-01-11T08:20', LS, { ...BASE, daily: '21:00' }), '2027-01-12T2');
    expect(pm).toHaveLength(1);
    expect((pm[0].title + pm[0].body).match(/验水电/g), pm[0].title + pm[0].body).toHaveLength(1);
    // 放进手机日历的那份也是这一句，早上响说今天、前一晚响说明天
    put(LS); const { dailyIcs } = await import('../src/services/pickedIcs');
    for (const [eve, day] of [[false, '今天'], [true, '明天']] as const) expect((await dailyIcs(eve)).map((x) => x.title).filter((x) => /验水电/.test(x))).toEqual([`按估的日子，${day}该验水电了，封墙前把管线拍下来`]);
    const mine = { ...LS, 'huangli.follow.v1': { '水电验收|2026-12-29': '2027-01-16' } };
    const xs = await plan('2027-01-11T08:20', mine, { ...BASE, daily: '08:00' });
    expect(on(xs, '2027-01-15T20:00')[0]).toMatchObject({ title: expect.stringMatching(/^明天水电验收/) });
    expect(on(xs, '2027-01-16T08:00')[0].body).toMatch(/^今天验水电，封墙前把管线拍下来。/);
    expect(xs.filter((x) => /水电/.test(x.title + x.body)).map((x) => x.title + x.body).join()).not.toMatch(/按估的|估的/);
  }, 90_000);
  it('装修四步、初一十五：提前三天、前一晚、下一回，二十天里没有一句一样的', async () => {
    const LS = { ...ME, 'huangli.picked.v1': { zhuangxiu: ['2026-12-29'] }, 'huangli.after.v1': { '装修|2026-12-29': 'ok' } };
    const xs = await plan('2026-12-30T08:20', LS, { picked: true, moon: true, fest: true }), last = new Map<string, string>();
    expect(xs.filter((x) => /按估的日子/.test(x.title))).toHaveLength(4);
    for (const x of xs) for (const v of x.body.match(/[^。？！]{9,}[。？！]/g) ?? []) {
      const d = x.at.slice(0, 10), was = last.get(v);
      if (was) expect((Date.parse(d) - Date.parse(was)) / 864e5, `${was} ${d} ${v}`).toBeGreaterThan(20);
      last.set(v, d);
    }
  }, 60_000);
  it('过节前一晚只说今晚备什么，不把三天前那句老习俗再念一遍', async () => {
    const xs = await plan('2027-01-11T08:20', ME, { fest: true });
    const of = (n: string) => xs.filter((x) => x.title.includes(n) && x.hash !== '#/guonian').map((x) => x.body);
    expect(on(xs, '2027-01-14T20:00')[0]).toMatchObject({ title: '明天是腊八', body: expect.stringMatching(/今晚泡上/) });
    for (const n of ['腊八', '北方小年', '除夕']) { expect(of(n).length, n).toBeGreaterThan(1); expect(new Set(of(n)).size, n).toBe(of(n).length); }
  }, 60_000);
});

describe('看病、手术：锁屏写不写是什么事（10g-A、10g-D）', () => {
  const OP = { ...ME, 'huangli.picked.v1': { qiuyi: ['2027-01-12'] }, 'huangli.picked.info.v1': { 'qiuyi|2027-01-12': { n: '近视手术', a: '2026-12-22' } } };
  it('平常不写名字，三回三个说法；自己打开了才写全，要备什么一起说', async () => {
    const hid = await plan('2026-12-24T08:20', OP, { picked: true });
    expect(hid.map((x) => x.title + x.body).join('')).not.toMatch(/手术|近视/);
    const three = ['2027-01-05', '2027-01-11', '2027-01-12'].map((d) => on(hid, d)[0]);
    expect(new Set(three.map((x) => x.body)).size).toBe(3);
    const full = await plan('2026-12-24T08:20', OP, { picked: true, full: true });
    expect(on(full, '2027-01-05')[0]).toMatchObject({ title: '近视手术还有 7 天', body: expect.stringMatching(/隐形眼镜/) });
    expect(on(full, '2027-01-11T20:00')[0].title).toBe('明天近视手术');
    // 自己勾了「不写是什么事」的，开着也不写
    const kept = await plan('2026-12-24T08:20', { ...OP, 'huangli.hush.v1': ['近视手术'] }, { picked: true, full: true });
    expect(kept.map((x) => x.title + x.body).join('')).not.toMatch(/手术|近视/);
  }, 60_000);
  it('下周那条说「有件你记下的事」', () => {
    const days = Array.from({ length: 12 }, (_, i) => ({ d: plus('2027-01-09', i) })) as never;
    expect(weekNotes('2027-01-09', [{ name: '你记下的事', date: '2027-01-12' }, { name: '签约', date: '2027-01-12' }, { name: '腊八', date: '2027-01-15' }], days)[0].body).toBe('周二有件你记下的事，还要签约，周五是腊八。');
  });
});

describe('哪天说都行的几条', () => {
  it('错开要紧的日子；没响的留着，响过的不再响（N34、N02-7）', async () => {
    const xs = await plan('2027-01-07T12:00', ME, { fest: true }), xi = xs.find((x) => /^离除夕/.test(x.title));
    expect(xi).toBeUndefined(); // 1月1日 那句，今天才装的不补
    const a = (await plan('2026-12-30T08:20', ME, { fest: true })).find((x) => /^离除夕/.test(x.title))!;
    expect(a).toMatchObject({ at: '2027-01-01T10:00', title: '离除夕还有 35 天', hash: '#/guonian' });
    // 原来排在 1月1日，那天有别的，挪到后面还没响：天数照新的那天说
    const b = (await plan('2027-01-04T08:20', ME, { fest: true }, new Set(a.wait))).find((x) => /^离除夕/.test(x.title))!;
    expect(b).toMatchObject({ at: '2027-01-04T10:00', title: '离除夕还有 32 天' });
  }, 60_000);
  it('过了腊八那句，过了腊月初九也不跑到明年去；拖到小年跟前就不说了', async () => {
    const la = (xs: Notice[]) => xs.find((x) => x.title === '过了腊八就是年');
    const a = la(await plan('2027-01-10T08:20', ME, { fest: true }))!;
    expect(a.at).toBe('2027-01-16T10:00');
    expect(la(await plan('2027-01-17T08:20', ME, { fest: true }, new Set(a.wait)))!.at).toBe('2027-01-17T10:00');
    expect(la(await plan('2027-01-25T08:20', ME, { fest: true }, new Set(a.wait)))).toBeUndefined();
  }, 60_000);
  it('除夕发工资：两件都说，句子不粘在一起', async () => {
    const xs = await plan('2027-02-01T07:20', { ...ME, 'huangli.kept.v1': { next: [{ name: '发工资', date: '2027-02-05', every: true }] } }, { ...BASE, daily: '08:00' });
    const [x] = on(xs, '2027-02-05T08:00');
    expect(x.title).toBe('今天发工资');
    expect(x.body).toMatch(/给自己加个菜。除夕：[^。]+。/);
  }, 60_000);
  it('样样都开、排满 60 条的，一个半月里的除夕不让给明年冬天的忌日', async () => {
    const xs = await plan('2026-12-24T08:20', { ...WED, 'huangli.kept.v1': { next: [{ name: '发工资', date: '2027-01-05', every: true }, { name: '房租', date: '2027-01-01', every: true }] } }, { ...BASE, daily: '08:00', moon: true, moonAm: true, ya: true, fest: true, week: true, cut: true, gods: ['观音菩萨', '财神', '关圣帝君'], ta: true });
    expect(xs).toHaveLength(60);
    expect(xs.some((x) => x.title === '明天是除夕')).toBe(true);
  }, 60_000);
});

describe('和 TA（N17g-13、N23g-5、N11g-10）', () => {
  const WORDS = ['顺', '照常', '顺', '缓一缓', '顺'];
  const cells = (d: string, i: number, k: number) => ({ date: d, items: ['ren', 'men', 'shi', 'cai'].map((kind, j) => ({ kind, word: WORDS[(i * k + j) % 5], say: '' })) }) as never;
  it('四个周日都有，周四不重样；二十天里没有一字不差的两条；过年那周只说拜年', () => {
    const D = Array.from({ length: 60 }, (_, i) => plus('2026-12-24', i));
    const xs = duoNotes(D.map((d, i) => cells(d, i, 3)), D.map((d, i) => cells(d, i, 1)), '小雅', () => '9–11');
    const sun = xs.filter((x) => new Date(`${x.d}T00:00:00Z`).getUTCDay() === 0);
    expect(sun.filter((x) => x.d < '2027-01-25').map((x) => x.d)).toEqual(['2026-12-27', '2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24']);
    for (const a of xs) for (const b of xs) if (a.d < b.d && b.d <= plus(a.d, 20)) expect(a.title + a.body, `${a.d} ${b.d}`).not.toBe(b.title + b.body);
    const nian = xs.find((x) => x.d === '2027-02-04')!;
    expect(nian.title).toBe('过年这几天，给小雅拜个年');
    expect(xs.filter((x) => x.date && x.date > '2027-02-04' && x.date < '2027-02-09' && x !== nian)).toEqual([]);
  });
  it('除夕到初三，首页那块和提醒同一句，往后几天也不列这四天；住一起的照常', () => {
    const D = Array.from({ length: 8 }, (_, i) => plus('2027-02-04', i)), xs = D.map((d) => cells(d, 0, 0)); // 两人天天都顺
    expect(D.filter((_, i) => duoSay(xs[i], xs[i], '小雅', '明天') === '过年这几天，给小雅拜个年')).toEqual(['2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08']);
    expect(duoDays(xs, xs).map((x) => x.d)).toEqual(['2027-02-04', '2027-02-09', '2027-02-10', '2027-02-11']);
    expect(duoDays(xs, xs, true)).toHaveLength(8);
    expect(D.some((_, i) => /拜个年/.test(duoSay(xs[i], xs[i], '老公')))).toBe(false);
  });
});

describe('每天一句放进手机日历（N06g、N11g、N34g、L06g）', () => {
  it('前一晚响的说明天，早上响的说今天；最后一条叫人再放；接着放的从后一天起', async () => {
    at('2026-12-24T11:05'); put({ ...ME, 'huangli.picked.v1': { banjia: ['2027-01-02'] } });
    const { dailyIcs } = await import('../src/services/pickedIcs');
    const eve = await dailyIcs(true), am = await dailyIcs(false);
    for (const xs of [eve, am]) {
      expect(xs).toHaveLength(31);
      expect(xs.at(-1)).toMatchObject({ title: '这 30 句说完了，点开再放 30 天', url: expect.stringMatching(/#\/tixing\?to=day&from=cal$/) });
      expect(xs.slice(0, -1).every((x) => /[?&]from=cal/.test(x.url!) && !/1996|生日=|birth/.test(x.url! + x.title + (x.note ?? '')))).toBe(true); // 链接、文件里没有生日
    }
    expect(eve.slice(0, -1).every((x) => /明天|后天/.test(x.title))).toBe(true);
    expect(eve.map((x) => x.title + (x.note ?? '')).join('')).not.toMatch(/今天/);
    expect(am.map((x) => x.title + (x.note ?? '')).join('')).not.toMatch(/「?明天(周|宜|平常|见面)/);
    expect(eve.map((x) => x.title)).toContain('明天是搬家的日子，贵重的自己拿着，慢慢搬');
    const ics = icsCalendar(eve);
    expect(ics).toMatch(/DTSTART:20261224T200000/);
    expect(icsCalendar(am)).toMatch(/TRIGGER:PT8H/);
    at('2027-01-20T09:05');
    const next = await dailyIcs(false, '2027-01-23');
    expect(next[0].date).toBe('2027-01-24');
  }, 60_000);
  it('做七那七个礼拜，前一天、当天都各说各的，不是只换一个字', async () => {
    at('2026-12-24T11:05'); put({ ...ME, 'huangli.family.v1': [FAM[2]] });
    const { dailyIcs } = await import('../src/services/pickedIcs'), a = await dailyIcs(false);
    at('2027-01-20T11:05');
    const xs = [...a, ...await dailyIcs(false, '2027-01-23')].map((x) => x.title).filter((t) => /外婆.七/.test(t)).map((t) => t.replace(/外婆.七/, ''));
    expect(xs).toHaveLength(14);
    expect(new Set(xs).size, xs.join('\n')).toBe(14);
  }, 60_000);
  it('不想让旁人看见的，日历里一样不写名字：到点亮在锁屏上（10g-A）', async () => {
    at('2026-12-24T11:05');
    const { dailyIcs, pickedIcs } = await import('../src/services/pickedIcs'), { hushDay } = await import('../src/services/nextAsk');
    for (const [e, n, hush] of [['qiuyi', '近视手术'], ['qiuyi', '看病'], ['qiusi', '求子'], ['jiechu', '辞职'], ['jiaqu', '领证', true]] as const) {
      put({ ...ME, 'huangli.picked.v1': { [e]: ['2027-01-12'] }, 'huangli.picked.info.v1': { [`${e}|2027-01-12`]: { n, a: '2026-12-22' } }, ...(hush ? { 'huangli.hush.v1': [n] } : {}) });
      for (const eve of [false, true]) expect((await dailyIcs(eve)).filter((x) => (x.title + x.note).includes(n)).map((x) => x.title), `${n} ${eve}`).toEqual([]);
    }
    // 辞职第二天上午接着问的那条，原来标题就是「新工作哪天入职？」
    put({ ...ME, 'huangli.picked.v1': { jiechu: ['2027-01-12'] }, 'huangli.picked.info.v1': { 'jiechu|2027-01-12': { n: '辞职', a: '2026-12-22' } } });
    const d = hushDay((await pickedIcs([{ event: 'jiechu', name: '辞职', date: '2027-01-12', hash: '' }], {}))[0], 'jiechu'), shown = icsCalendar([d, d.then!]).replace(/\r\n /g, '').split('\r\n').filter((l) => /^SUMMARY|^DESCRIPTION:(明天|今天|还有|昨天)/.test(l));
    expect(shown).toContain('SUMMARY:昨天那件事，办得怎么样？');
    expect(shown.join()).not.toMatch(/辞职|入职/);
    expect(d.then!.note).toMatch(/^新工作哪天入职？记一下。/);
  }, 90_000);
  it('每月发工资放过一回，下个月不再叫人放（N01g-2）；提前响几回照日子的性质', async () => {
    at('2026-12-24T11:05'); put({ ...ME, 'huangli.nextask.v1': { '历|发工资|2027-01-05': '1' } });
    const { calIn, memoIcs } = await import('../src/services/nextAsk');
    expect(calIn({ name: '发工资', date: '2027-02-05', every: true })).toBe(true);
    expect(calIn({ name: '房租', date: '2027-02-05', every: true })).toBe(false);
    const x = memoIcs({ name: '发工资', date: '2027-02-05', every: true });
    expect(x.url).toMatch(/&every=1$/); // App 只认放在最后的
    expect(x.uid).toBe(memoIcs({ name: '发工资', date: '2027-01-05', every: true }).uid);
  });
  it('订阅的那份，人在国外的除夕写上国内零点；没写时区的不猜（N34f-2）', () => {
    const get = (q: string) => String(feedAnswer('/api/almanac/cal.ics', new URLSearchParams(q), new Date('2026-12-24T03:00:00Z'))!.body).replace(/\r\n /g, '');
    expect(get('k=nian&tzn=America/Los_Angeles')).toMatch(/国内零点，是这边除夕早上 8 点/);
    expect(get('k=jie&tzn=America/New_York')).toMatch(/国内零点，是这边除夕上午 11 点/);
    for (const q of ['k=nian', 'k=nian&tzn=Asia/Shanghai']) expect(get(q)).not.toMatch(/国内零点/);
  }, 60_000);
  it('入职那条日历标题不带等级（N01-28）', async () => {
    at('2026-12-24T11:05'); put({ ...ME, 'huangli.picked.v1': { shangren: ['2027-01-11'] }, 'huangli.picked.info.v1': { 'shangren|2027-01-11': { n: '入职', a: '2026-12-22' } } });
    const { pickedIcs } = await import('../src/services/pickedIcs');
    const [x] = await pickedIcs([{ event: 'shangren', name: '入职', date: '2027-01-11', hash: '' }], {});
    expect(x.title).toBe('入职');
  }, 60_000);
});

describe('页面：放过、快放完、放完', () => {
  const card = async (now: string, ls: Record<string, unknown>, hash = '#/tixing') => { at(now); return (await see(hash, { tag: `32-3|${now}|${Object.keys(ls).join()}|${JSON.stringify(ls).length}`, ls: { ...ME, ...ls } })).txt; };
  const DC = (to: string, eve = false, picks: string[] = []) => ({ 'huangli.dailycal.v1': { eve, to, picks }, 'huangli.askremind.v1': { daily: 'x' } });
  it('两颗按钮一直在，写着放到哪天；后来定了大事的叫人重放（L06g-1、L06g-3、L06g-5）', async () => {
    expect(await card('2026-12-25T11:08', {})).toMatch(/往后 30 天，每天一句对你怎样[\s\S]*早上 8 点响\n前一晚 8 点响/);
    expect(await card('2027-01-05T11:08', DC('2027-01-24'))).toMatch(/已放到 1月24日（周日），每天早上 8 点响。想换成前一晚响，点另一颗。/);
    expect(await card('2027-01-21T11:08', DC('2027-01-24', true))).toMatch(/快说完了，点「前一晚 8 点响」，接着往后放 30 天/);
    expect(await card('2027-01-26T11:08', DC('2027-01-24'))).toMatch(/那 30 天说完了，挑一颗，再放 30 天/);
    expect(await card('2027-01-05T11:09', { ...DC('2027-01-24'), 'huangli.picked.v1': { qiyue: ['2027-01-20'] } })).toMatch(/后来又定了签约，重放一次更准/);
  }, 120_000);
  it('首页：快放完、放完了提一句，平时不提（N11g-4）', async () => {
    const line = /日历里每天那句/;
    expect(await card('2027-01-10T09:08', DC('2027-01-24'), '#/today')).not.toMatch(line);
    expect(await card('2027-01-22T09:08', DC('2027-01-24'), '#/today')).toMatch(/日历里每天那句放到 1月24日，再放 30 天/);
    expect(await card('2027-01-26T09:08', DC('2027-01-24'), '#/today')).toMatch(/日历里每天那句说完了，再放 30 天/);
  }, 120_000);
});

describe('页面：从日历、从提醒点进来', () => {
  it('除夕前一晚，首页说拜年，「跟小雅说一声」发的是年后那天，不约除夕吃饭（N11g-10）', async () => {
    const LIN = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我', birth: '2001-08-14', sex: '男', single: true }] }, 'huangli.ta.v1': { name: '小雅', birth: '2002-11-05' } };
    const x = await go('2027-02-04T21:06', '#/today', LIN, async (c) => {
      const b = () => [...c.querySelectorAll('button')].find((v) => bare(v) === '跟小雅说一声');
      const row = () => c.querySelector('.ta-line .ta-add'); // 第三十三批第 1 组：约 TA 平常收成一行，点开才有这颗
      for (let i = 0; i < 400 && !row(); i++) await new Promise((r) => setTimeout(r, 20));
      fireEvent.click(row()!);
      for (let i = 0; i < 400 && !b(); i++) await new Promise((r) => setTimeout(r, 20));
      fireEvent.click(b()!);
    });
    expect(x.txt).toMatch(/过年这几天，给小雅拜个年 ›[^]{0,40}?往后几天约，挑下周二。/ /* 收着那行一句，点开接下一句 */);
    expect(x.txt).toMatch(/已复制，粘贴到聊天里就能发：「下周二/);
  }, 60_000);
  it('提醒点进来说「拖了一周」，回的话写挪到哪天；碰上过年停工的，不说只挪了一周', async () => {
    const x = { name: '装修', date: '2026-12-28' };
    put({ ...ME, 'huangli.picked.v1': { zhuangxiu: [x.date] }, 'huangli.picked.info.v1': { [`zhuangxiu|${x.date}`]: { a: '2026-12-01' } } });
    const { RenoLine } = await import('../src/ui/RenoLine'), { renoLine } = await import('../src/services/reno');
    const late = async (today: string) => { at(`${today}T10:00`); render(<RenoLine x={x} today={today} />); fireEvent.click(screen.getByRole('button', { name: '拖了一周' })); const t = bare(document.querySelector('.next-steps')!); cleanup(); return t; };
    const [water] = renoLine(x);
    expect(await late(water.date)).toContain(`好，挪到${Number(plus(water.date, 7).slice(5, 7))}月${Number(plus(water.date, 7).slice(8))}日，后面几步跟着挪。`);
    const door = renoLine(x).find((s) => s.name === '量门和橱柜')!;
    localStorage.setItem('huangli.follow.v1', JSON.stringify({ [`量门和橱柜|${x.date}`]: '2027-01-25' }));
    expect(door.key).toBe(`量门和橱柜|${x.date}`);
    expect(await late('2027-01-25')).toMatch(/好，过年停工不算，挪到2月24日，后面几步跟着挪。/);
  });
  const go = async (now: string, hash: string, ls: Record<string, unknown>, act?: (c: HTMLElement) => Promise<void> | void) => { at(now); return see(hash, { tag: `32-3|${now}|${JSON.stringify(ls).length}|${String(act).length}`, ls, act }); };
  it('这里没存着资料的，先说从图标打开，再给填（N06g-2、N11g-3、N01g-1、L06g-2）', async () => {
    expect((await go('2026-12-30T20:05', '#/today?d=2026-12-31&from=cal&me=1', {})).txt).toMatch(/日历里那句是按你的生日算的，这个网页里没存着。加过主屏幕的，从图标打开，都在那边。[\s\S]*以前填过生日的，也填回来/);
    expect((await go('2026-12-31T20:05', '#/today?d=2027-01-01&from=cal&ta=1', ME)).txt).toMatch(/按你们俩的生日算的[\s\S]*补上生日，接着每周看/); // 05h-6：一张小表填完
    expect((await go('2027-01-06T09:05', `#/today?d=2027-01-06&from=cal&n=${encodeURIComponent('面试结果')}`, {})).txt).toMatch(/今天面试结果\s*这个网页里没存着这一天。加过主屏幕的，从图标打开/);
    expect((await go('2027-01-10T08:05', '#/pick?e=qiyue&m=2027-01&d=2027-01-09&from=cal&jot=1', {})).txt).toMatch(/没存着这件事。加过主屏幕的，从图标打开再记，都在那边。[\s\S]*哪天付款/);
  }, 120_000);
  it('「哪天付款？记一下」存着的，点进来直接记，不先问顺不顺利', async () => {
    const x = await go('2027-01-10T08:05', '#/pick?e=qiyue&m=2027-01&d=2027-01-09&from=cal&jot=1', { ...ME, 'huangli.picked.v1': { qiyue: ['2027-01-09'] }, 'huangli.picked.info.v1': { 'qiyue|2027-01-09': { a: '2026-12-24' } } });
    expect(x.txt).toMatch(/签好了，合同收在好找的地方。[\s\S]*哪天付款/);
    expect(x.txt).not.toMatch(/顺利吗/);
  }, 60_000);
  it('前一晚 8 点那条点进来，先给明天对你的四样（N11 要什么）；「点开看」进来就摊开（N11g-6）', async () => {
    const x = (await go('2026-12-30T20:05', '#/today?d=2026-12-31&from=cal&me=1', ME)).txt;
    expect(x.indexOf('明天对你')).toBeGreaterThan(0);
    expect(x.indexOf('明天对你')).toBeLessThan(x.indexOf('农历冬月廿二')); // 今天那页撕页在它后面
    const why = (await go('2026-12-28T20:06', '#/today?d=2026-12-29&from=cal&me=1&why=1', ME)).txt;
    expect(why).toMatch(/收起/);
    expect(why).toMatch(/杨公忌[\s\S]*十三/);
  }, 120_000);
  it('「昨天搬家，顺利吗？」点进来，问话摊开在最上面，不收在「另有几件」里（16g-A）', async () => {
    const ls = { ...ME, 'huangli.family.v1': FAM.slice(0, 1), 'huangli.picked.v1': { banjia: ['2027-01-02'] }, 'huangli.picked.info.v1': { 'banjia|2027-01-02': { a: '2026-12-22' } } };
    const xs = await plan('2027-01-02T12:00', ls, { picked: true });
    const ask = xs.find((x) => /昨天搬家/.test(x.title))!;
    expect((await go('2027-01-03T10:02', ask.hash, ls)).txt).toMatch(/昨天搬家，顺利吗？\n顺利\n有点小插曲/);
    expect((await go('2027-01-03T10:03', '#/today', ls)).txt).toMatch(/有点小插曲/); // 平常打开也摊开，不用再点一下才看得到那几颗钮（34h-6，创始人试用反馈；原来是收着）
  }, 120_000);
  it('「搬家一周了」落在那四样上，一样样勾，勾了记住（16g-A）', async () => {
    const ls = { ...ME, 'huangli.picked.v1': { banjia: ['2027-01-02'] }, 'huangli.picked.info.v1': { 'banjia|2027-01-02': { a: '2026-12-22' } }, 'huangli.after.v1': { '搬家|2027-01-02': 'ok' } };
    const [n] = (await plan('2027-01-05T12:00', ls, { picked: true })).filter((x) => /搬家一周/.test(x.title));
    let kept: unknown;
    const x = await go('2027-01-09T10:02', n.hash, ls, (c) => { fireEvent.click(c.querySelector('[aria-label="搬完家要办的"] input')!); kept = read('huangli.prep.v1'); });
    expect(x.txt).toMatch(/搬家 7 天了，这几样办了没有\n水、电、燃气过户\n宽带移过来/);
    expect(JSON.stringify(kept)).toContain('水、电、燃气过户');
  }, 60_000);
  it('手术后一个月那条，落在「该约复查了，约了哪天？」；说了过三天的，首页先不催（10g-B）', async () => {
    const ls = { ...ME, 'huangli.picked.v1': { qiuyi: ['2027-01-12'] }, 'huangli.picked.info.v1': { 'qiuyi|2027-01-12': { n: '近视手术', a: '2026-12-22' } }, 'huangli.after.v1': { '近视手术|2027-01-12': 'ok' } };
    const [n] = (await plan('2027-02-05T12:00', ls, { picked: true })).filter((x) => /过去一个月/.test(x.title));
    let kept: unknown;
    const x = await go('2027-02-11T10:02', n.hash, ls, (c) => { const b = [...c.querySelectorAll('button')].find((v) => v.textContent === '过三天再说')!; expect(c.textContent).toMatch(/近视手术过去 30 天了，该约复查了/); fireEvent.click(b); kept = read('huangli.kept.v1'); });
    expect(x.txt).toMatch(/记下了，2月14日（周日）再说一声/);
    const line = /你记下的事，后面还有一样要记/;
    expect((await go('2027-02-12T10:02', '#/today', ls)).txt).toMatch(line);
    const later = (await go('2027-02-12T10:03', '#/today', { ...ls, 'huangli.kept.v1': kept as object })).txt;
    expect(later).not.toMatch(line);
    expect(later).not.toMatch(/手术|近视/); // 首页不写名字
  }, 120_000);
});

describe('提醒页的开关（App）', () => {
  const page = async (ls: Record<string, unknown>) => { at('2026-12-24T12:10'); app(); put({ ...ME, ...ls }); history.replaceState(null, '', '#/tixing'); const { RemindView } = await import('../src/ui/RemindView'); let c!: HTMLElement; await act(async () => { c = render(<RemindView />).container; }); return c; };
  it('时间填成晚上的，先问一声，不自己跳成「晚上说明天」（N13-6）', async () => {
    const c = await page({ 'huangli.remind.v1': { daily: '08:00' } });
    const box = () => c.querySelector<HTMLInputElement>('.remind-time input')!;
    await act(async () => { fireEvent.change(box(), { target: { value: '19:00' } }); fireEvent.blur(box()); });
    expect(c.textContent).toMatch(/19:00 响的，说的是明天。/);
    expect(read('huangli.remind.v1')).toEqual({ daily: '08:00' });
    await act(async () => { const [yes, no] = c.querySelectorAll<HTMLElement>('.remind-turn button'); expect([yes, no].map((v) => v.textContent!.replace(/\u2060/g, '').replace(/\u00a0/g, ' '))).toEqual(['就 19:00，说明天', '不改了']); fireEvent.click(yes); });
    expect(read('huangli.remind.v1')).toEqual({ daily: '19:00' });
  }, 60_000);
  it('关了每天一句，小雅的那几条还在（N17g-4）', async () => {
    await page({ 'huangli.ta.v1': { name: '小雅', birth: '1998-03-25' }, 'huangli.remind.v1': { daily: '21:00', birth: true } });
    await act(async () => { fireEvent.click(screen.getByRole('switch', { name: /每天说一句/ })); });
    expect(read('huangli.remind.v1')).toEqual({ birth: true, ta: true });
  }, 60_000);
  it('首页说「不用」，只是不要每天的，接着问小雅那几条要不要（N17g-5）', async () => {
    at('2026-12-24T12:10'); app();
    let after = '';
    await see('#/today', { tag: '32-3|不用', ls: { ...ME, 'huangli.ta.v1': { name: '小雅', birth: '1998-03-25' } }, act: async (c) => {
      const b = [...c.querySelectorAll<HTMLElement>('.fm-remind .is-quiet')].find((v) => v.textContent === '不用')!;
      await act(async () => { fireEvent.click(b); });
      await vi.waitFor(() => { after = c.querySelector('.fm-remind')?.textContent ?? ''; expect(after).toMatch(/每天那句不说/); }, { timeout: 5000 });
    } });
    expect(after).toMatch(/小雅的生日、合适见面的日子，到时说一声？/);
  }, 60_000);
});
