// @vitest-environment jsdom
/** D-0042 分给 M 组的：提醒怎么排、办过的事、家里的日子、问过的事。资料全是虚构的。 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { askLater, askToReview, readAsks, waitsResult, writeAsks, type Ask } from '../src/domain/asks';
import { doneSay } from '../src/domain/after';
import { careOf, dayOf, plus } from '../src/domain/familyDays';
import { plainTip } from '../src/domain/dayTip';
import type { DigestDay } from '../src/domain/digest';
import { moonDays } from '../src/domain/lunarNext';
import { prepOf } from '../src/domain/nextThing';
import { MAX_NOTICES, notices } from '../src/domain/remind';
import { taishenTop } from '../src/domain/taishen';
import { addFamily, elderly, familyLink, sharedDays, zhiOf } from '../src/services/family';
import { doneDates, eventState, lineItems, markDone, openDates, setAnswer } from '../src/services/homeLine';
import { familyAll, homeAll, homeDays, loadYan, pickedPlan, soonDays } from '../src/services/homePlan';
import { bornOn, expecting, sanitizeJia } from '../src/services/jia';
import { mineLines } from '../src/services/keep';
import { addPicked, keepDates, readPicked } from '../src/services/picked';
import { readRemind, widgetJson } from '../src/services/remind';
import { taiOf } from '../src/services/talk';
import { stays } from '../src/services/stays';

const TODAY = '2026-12-22';
vi.mock('../src/domain/almanacShared', async (o) => { const m = await o<typeof import('../src/domain/almanacShared')>(); return { ...m, nowClock: () => ({ ...m.nowClock(), day: '2026-12-22' }) }; });
vi.mock('../src/services/digest', async (o) => ({ ...(await o<object>()), digest: async () => [], myDigest: async () => [] })); // 只换这两个，别的照原样（homeNow、busyOn 排提醒要用）
vi.mock('../src/services/api', async (o) => ({ ...(await o<object>()), fetchHour: async () => '钟点挑巳时（9–11 点）' }));
beforeEach(() => { localStorage.clear(); vi.stubGlobal('fetch', vi.fn(async () => new Response('{"hours":{}}'))); });
const jia = (x: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...x }] }));
const NOW = `${TODAY}T07:00`;
/** 往后 n 天每天一句，默认每天同一句，专看重不重复。 */
const says = (n: number, s = '收拾屋子。下个吉利的日子是1月8日（周五），宜搬家。'): DigestDay[] => Array.from({ length: n }, (_, i) => ({ d: plus(TODAY, i), w: '周二', l: '冬月十四', t: '适合收拾屋子', s, yi: [], ji: [], h: '9–11 点', c: '甲子', g: '庚午', p: plainTip(plus(TODAY, i), '建除满平定执破危成收开闭'[i % 12]) }) as DigestDay);
const src = { picked: [], home: [] };

describe('每天一句', () => {
  it('r03-2、L03-2：同一句二十天内不重（D-0044；全走法在 round13-M.test.ts）', () => {
    const xs = notices({ daily: '08:00' }, NOW, { ...src, days: says(35) });
    // 天天同一件小事的假资料：换着说，一周里不重，也不留空
    xs.forEach((x, i) => { expect(x.body.length).toBeGreaterThan(10); expect(xs.slice(Math.max(0, i - 7), i).map((y) => y.body)).not.toContain(x.body); });
  });
  it('L03-8：只在点了的周几响；晚上 6 点以后响的说明天', () => {
    const xs = notices({ daily: '08:00', wd: '24' }, NOW, { ...src, days: says(14) });
    expect(new Set(xs.map((x) => new Date(`${x.at.slice(0, 10)}T00:00:00Z`).getUTCDay()))).toEqual(new Set([2, 4]));
    const [n] = notices({ daily: '21:00' }, NOW, { ...src, days: says(3) });
    // 12-23 是月忌，有那个问题的晚上只留两句，没有大宜的先说「平常事照做」（r35h-1）
    expect([n.at, n.title.slice(0, 2), /^明天(适合|平常事照做)/.test(n.body)], n.body).toEqual([`${TODAY}T21:00`, '明天', true]);
    localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily: '08:00', wd: '135', kid: true }));
    expect(readRemind()).toEqual({ daily: '08:00', wd: '135', birth: true }); // L05-3：原来宝宝那个开关并进家里的日子
    for (const wd of ['8', '53', '1234567', '']) { localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily: '08:00', wd })); expect(readRemind()).toEqual({ daily: '08:00' }); }
  });
  it('L04-6：初一十五排足一年；每天一句最后一条说往后要打开一下', () => {
    const moons = moonDays(TODAY);
    expect(moons.length).toBeGreaterThanOrEqual(24);
    const xs = notices({ daily: '08:00', moon: true }, NOW, { ...src, days: says(35), moons });
    expect(xs.length).toBeLessThanOrEqual(MAX_NOTICES);
    expect(xs.filter((x) => /初一|十五/.test(x.title) && x.at.endsWith('T20:00')).at(-1)!.at >= '2027-11').toBe(true);
    const daily = xs.filter((x) => x.daily);
    expect(daily.map((x) => /打开一下 App/.test(x.body))).toEqual(daily.map((_, i) => i === daily.length - 1));
  });
  it('L05-2：家有孕妇的，头一句是胎神在哪', () => {
    const tai = taiOf({ pregnant: true, kids: [{ name: '', birth: '2027-03-10' }] });
    const [x] = notices({ daily: '08:00' }, NOW, { ...src, days: says(2), tai });
    expect(x.body.startsWith(`今天${taishenTop(TODAY).split('，')[0]}。`)).toBe(true); // 怎么避，二十一天说一遍
    expect(taishenTop(TODAY)).toMatch(/^胎神在/);
    expect(taiOf({})(TODAY)).toBe('');
    for (let i = 0; i < 60; i++) expect(taishenTop(plus(TODAY, i))).toMatch(/^胎神在[^。]+$/);
  });
});

describe('定好的日子', () => {
  it('r19-1、r19-2：立碑提前 45 天说先办哪几件，提前 7 天也说；做七只说前一晚和当天', async () => {
    addPicked('libei', '2027-02-23');
    keepDates('zuoqi', [{ name: '头七', date: '2027-01-20', sang: true }]);
    const xs = notices({ picked: true }, NOW, { days: [], picked: await pickedPlan(TODAY) });
    const bei = xs.filter((x) => /立碑/.test(x.title));
    expect(bei.map((x) => x.at.slice(0, 10))).toEqual(['2027-01-09', '2027-02-16', '2027-02-22', '2027-02-23']);
    expect(bei[0].body).toMatch(/碑文.*石料/);
    expect(bei.map((x) => x.body).join()).not.toMatch(/顺顺利利/);
    expect(xs.filter((x) => /头七/.test(x.title)).map((x) => x.at.slice(0, 10))).toEqual(['2027-01-19', '2027-01-20']);
  });
  it('r16-6：没清单的几样按事认，不按叫法认；后加的复查、返程用自己的', () => {
    for (const e of ['yanke', 'qiuyi', 'libei', 'saomu', 'chuxing', 'kaoshi', 'zhuangxiu'] as const) expect(prepOf('随便什么叫法', e), e).toBeTruthy();
    expect(prepOf('回老家', 'chuxing')!.week.join()).toMatch(/票/);
    expect(prepOf('复查', 'qiuyi')).not.toEqual(prepOf('看病', 'qiuyi'));
    expect(prepOf('返程', 'chuxing')).not.toEqual(prepOf('出远门', 'chuxing'));
    for (const n of ['立碑', '婚礼', '搬家', '开业', '室内装修']) expect(prepOf(n)!.far!.length, n).toBeGreaterThanOrEqual(3);
  });
  it('r16-1、r16-2：提前办完的换成那天、叫法照旧，不再倒数；办过的一直在；改期的、做七不算', () => {
    addPicked('jiaqu', '2027-01-08', '领证');
    addPicked('titou', '2026-12-01'); addPicked('banjia', '2025-10-01');
    keepDates('zuoqi', [{ name: '头七', date: '2026-12-10', sang: true }]);
    expect(eventState('jiaqu', TODAY).next).toBe('2027-01-08');
    expect(markDone(openDates(TODAY)[0], '2026-12-21', 'ok')).toBe(true);
    expect(readPicked().jiaqu).toEqual(['2026-12-21']);
    expect(openDates(TODAY)).toEqual([]);
    expect(eventState('jiaqu', TODAY)).toMatchObject({ next: undefined, last: '2026-12-21', rest: true });
    expect(doneDates(TODAY).map((x) => [x.name, x.date, x.how])).toEqual([['领证', '2026-12-21', '顺利'], ['理发', '2026-12-01', undefined], ['搬家', '2025-10-01', undefined]]);
    setAnswer({ name: '理发', date: '2026-12-01' }, 'moved');
    expect(doneDates(TODAY).map((x) => x.name)).not.toContain('理发');
    // 当天就办完：不再倒数，也算办过
    addPicked('qiuyi', TODAY, '近视手术');
    markDone(openDates(TODAY)[0], TODAY);
    expect([openDates(TODAY).length, doneDates(TODAY)[0].name, eventState('qiuyi', TODAY).rest]).toEqual([0, '近视手术', true]);
    expect(mineLines()).toEqual(expect.arrayContaining(['办过的事 4 件'])); // r16-10
    expect(mineLines().join()).not.toMatch(/定好的日子/);
  });
  it('看病、丧事收尾体面，不说恭喜', () => {
    for (const s of [doneSay('近视手术', false, 'qiuyi'), doneSay('安葬', true)]) expect(s).not.toMatch(/恭喜|顺利/);
  });
});

describe('家里的日子', () => {
  it('r14-3：自己、孩子默认公历，长辈默认农历，能改；存得进、读得回', () => {
    const j = { single: true, birth: '1996-05-03', kids: [{ name: '小满', birth: '2022-08-01' }] };
    expect(familyAll(TODAY, j).map((x) => homeDays([x], TODAY)[0].title)).toEqual(['你的生日', '小满的生日']);
    expect(familyAll(TODAY, { ...j, bd: '农历' })[0].solar).toBeUndefined();
    expect(sanitizeJia({ ...j, bd: '农历', kids: [{ ...j.kids[0], bd: '农历' }] })).toMatchObject({ bd: '农历', kids: [{ bd: '农历' }] });
    expect(['奶奶', '妈妈', '岳父', '老婆', '小姑娘', '女朋友'].map(elderly)).toEqual([true, true, true, false, false, false]);
  });
  it('r19-3、L04-2：忌日、生日有内容，标老习俗；提醒点开直接到那一行', async () => {
    addFamily([{ kind: 'ji', name: '爷爷', m: 11, d: 24, from: '2024-01-05' }]);
    const [h] = homeAll(TODAY, {}, { '2027-01-01': '9–11 点' });
    expect(h.care!.join('。')).toMatch(/老习俗.*上香、上坟挑 9–11 点.*三|老习俗.*9–11 点.*亲戚/);
    expect(careOf({ birth: true, title: '奶奶的农历生日' })[0]).toMatch(/^老习俗/);
    const xs = notices({ birth: true }, NOW, { days: [], picked: [], home: [h] });
    expect(xs.every((x) => x.hash === '#/wode?d=2027-01-01')).toBe(true);
    // r19-4：忌日还有 10 天、立碑还有 61 天，谁近先说谁
    addPicked('libei', '2027-02-23');
    expect(lineItems(TODAY, await soonDays(TODAY)).map((x) => x.name).filter((n) => n !== '冬至')).toEqual(['爷爷的忌日', '立碑']);
  });
  it('L04-1：发给家人的带属相不带年份，两边避开的周末是同一天', async () => {
    jia({ single: true, elders: [{ name: '奶奶', year: 1950 }] });
    vi.stubGlobal('fetch', vi.fn(async (_u: string, i: RequestInit) => { const b = JSON.parse(String(i.body)) as { d: string; n: number; items: object[] }; return new Response(JSON.stringify({ days: Array.from({ length: b.n }, (_, k) => ({ date: plus(b.d, k), tiers: b.items.map(() => ({ tier: '平' })) })) })); }));
    let hit = 0;
    for (let i = 0; i < 12 * 29; i += 3) {
      const x = { id: 'a', kind: 'birth' as const, name: '奶奶', m: 1 + Math.floor(i / 29), d: 1 + (i % 29) };
      await loadYan([x], TODAY);
      const [got] = sharedDays(new URL(familyLink([{ ...x, zhi: zhiOf(x), name: '我妈' }])).hash)!;
      expect(homeDays([{ id: '', ...got }], TODAY)[0].early).toBe(homeDays([x], TODAY)[0].early);
      if (/冲寿星/.test(homeDays([x], TODAY)[0].early ?? '')) hit++;
    }
    expect(hit).toBeGreaterThan(0);
    expect(decodeURIComponent(familyLink([{ kind: 'birth', name: '奶奶', m: 12, d: 20, zhi: '寅' }]))).toMatch(/\?f=b,12,20,奶奶,寅$/);
  });
  it('L04-7：半年以后又跨了年的写年份', () => {
    expect([dayOf('2027-12-05', TODAY), dayOf('2027-01-08', TODAY)]).toEqual(['2027年12月5日', '1月8日']);
  });
  it('L05-1、L05-3：预产期换成真实生日，怀孕勾去掉；满月、百日跟着家里的日子响', () => {
    const j = { pregnant: true, kids: [{ name: '', birth: '2027-01-20' }] };
    const b = bornOn(j, '2027-01-20', '2026-12-20');
    expect([b.kids, expecting(b, TODAY)]).toEqual([[{ name: '', birth: '2026-12-20' }], false]);
    const xs = notices({ birth: true }, NOW, { days: [], picked: [], home: homeAll(TODAY, b) });
    expect(xs.map((x) => x.title)).toEqual(expect.arrayContaining(['今天是宝宝满月', '今天是宝宝百日', '今天是宝宝周岁']));
    expect(xs.map((x) => x.title).join()).not.toMatch(/宝宝的生日/); // 和周岁同一天，只说周岁
  });
});

describe('小组件', () => {
  const [x] = says(1);
  it('r19-4：带家里的日子，谁近谁在前；L02-11、r16-11：宜不空；L05-2：胎神', () => {
    addPicked('libei', '2027-02-23');
    const w = JSON.parse(widgetJson([x], TODAY, [{ title: '爷爷的忌日', date: '2027-01-01' }], () => '胎神在厨房：别打孔、别搬重物'));
    expect(w.picks.map((p: { name: string }) => p.name)).toEqual(['爷爷的忌日', '立碑']);
    expect(w.days[0].yi).toEqual([x.p.t.replace(/^适合/, '')]); // 大字说胎神，宜那行写单看能懂的短句（39j-3）
    expect([w.days[0].t, w.days[0].ji[0]]).toEqual(['胎神在厨房', '动厨房（胎神）']);
    expect(JSON.parse(widgetJson([x], TODAY)).days[0].t).toBe(x.t);
  });
});

describe('问过的事', () => {
  const a = (q: string, at: string, o = {}): Ask => ({ q, date: at, time: '10:00', gong: '小吉', at, ...o });
  it('L01-1：等结果的隔几天再问，「还不知道」过几天再问，不是问三天就算了', () => {
    expect(['高数期末能不能过', '面试能不能录取', '体检报告好不好', '明天面试顺不顺', '要不要考虑换房'].map(waitsResult)).toEqual([true, true, true, false, false]);
    const l = [a('高数期末能不能过', '2026-12-24')];
    writeAsks(l);
    expect(askToReview('2026-12-25')).toBeNull();
    expect(askToReview('2026-12-29')).toMatchObject({ when: '5 天前' });
    askLater(l[0], '2027-01-10');
    expect([askToReview('2027-01-09'), askToReview('2027-01-10')?.ask.q]).toEqual([null, '高数期末能不能过']);
    expect(readAsks()[0].next).toBe('2027-01-10');
  });
});

it('r02-2、L01-2：iPhone 网页上不写得像保证；加到主屏幕、别的浏览器照旧', () => {
  const ua = (s: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(s);
  ua('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1');
  expect(stays('home')).toBe('只存在这台设备上，一周没来，Safari 会清掉');
  localStorage.setItem('huangli.keep.n', '1/1'); expect(stays('home')).toBe('只存在这台设备上'); localStorage.removeItem('huangli.keep.n'); // 灰框里说过了，表单底下不再说
  ua('Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537.36');
  expect(stays('home')).toBe('只存在这台设备上');
  vi.restoreAllMocks();
});
