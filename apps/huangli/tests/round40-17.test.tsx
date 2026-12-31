/** 第 17 组「我家九宫格」这一页：没填朝向先问、点了出图、点格子看话、看下个月、免费和会员各看到什么、每月说一声、发出去的字。 */
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Tools from '../src/ui/dianji/Tools';
import { wojia } from '../src/domain/wojia';
import { bedSoon, homeOf, homesOf, familyOf, monthLine, turnLine, wojiaDays, wojiaNotes } from '../src/services/wojia';
import { wojiaText } from '../src/ui/dianji/tools/wojiaCard';
import type { Jia } from '../src/services/jia';

/** 虚构：一个人住，大门朝南（坐子），1991 年生。 */
const R17 = { name: '我', single: true, birth: '1991-06-15', shan: '子' } as Jia;
const Z = (s?: string | null) => (s ?? '').replace(/[​⁠]/g, '').replace(/ /g, ' ').trim();
const put = (j?: Jia) => { localStorage.clear(); localStorage.setItem('huangli.wojia', JSON.stringify({ 家: 'own' })) /* 说过是自己的房子，图上才标动工 */; if (j) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [j] })); };
const at = (d: string) => vi.setSystemTime(new Date(`${d}:00+08:00`));
const cells = (c: Element) => Object.fromEntries([...c.querySelectorAll('.wj-grid > button')].map((b) => [Z(b.querySelector('b')?.textContent), [...b.querySelectorAll(':scope > span')].map((x) => Z(x.textContent))]));
const btn = (c: Element, name: RegExp | string) => [...c.querySelectorAll('button')].find((b) => (typeof name === 'string' ? Z(b.textContent) === name : name.test(Z(b.textContent))))!;
const open = async (trial = false) => {
  location.hash = '#/tuisuan/wojia';
  const { container } = render(<Tools id="wojia" trial={trial} />);
  await waitFor(() => expect(container.querySelector('.wj')).toBeTruthy(), { timeout: 10000 });
  return container;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  at('2027-01-06T10:05');
  Element.prototype.scrollIntoView ??= () => {};
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('这一页', () => {
  it('没填朝向：只问大门朝哪边，点一下就出图；存不存由人点，存了进「我家」', async () => {
    put();
    const c = await open();
    expect(Z(c.querySelector('.wj-ask h2')?.textContent)).toBe('你家大门朝哪边？');
    expect(c.querySelector('.wj-grid')).toBeNull();
    fireEvent.click(btn(c, '南'));
    expect(Z(c.querySelector('.wj-note')?.textContent)).toContain('大门朝南。');
    expect(cells(c)).toHaveProperty('房子正中'); // 正中那格写自己是哪一格，不写大门（盲审二 s28m-10）
    expect(c.querySelector('.wj-ask')).toBeNull();
    expect(JSON.parse(localStorage.getItem('huangli.jia.v2') ?? '{"sets":[]}').sets[0]?.shan).toBeUndefined();
    expect(c.querySelector('.wj-birth')).toBeTruthy(); // 上面写着「在下面填了生日」，那几格就要在（盲审六 x37m）
    fireEvent.click(btn(c, '保存'));
    expect(JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets[0].shan).toBe('子');
    expect(Z(c.textContent)).toContain('已存进「我家」');
    expect(c.querySelector('.wj-birth')).toBeTruthy();
  });
  it('朝南那户 1 月：图上每格的字；点西边，话、去处、书上原话都在；再点收起', async () => {
    put(R17);
    const c = await open();
    expect(cells(c)).toEqual({
      西北: ['动工避开'], 北: ['书桌放这边', '头别朝这边', '动工避开'], 东北: ['动工要分着看'],
      西: ['睡觉头朝这边', '坐着朝这边', '动工避开'], 房子正中: ['动工避开'], 东: ['动工避开'] /* 出生年落在这边 */,
      西南: ['动工要分着看'], 南: ['动工避开'], 东南: ['上香挂画选这边', '原来坐着朝这边', '动工要分着看'] /* 换月头一个星期画着原来的（r17j） */,
    });
    const west = btn(c, /^西睡觉/);
    fireEvent.click(west);
    const more = c.querySelector('#wj-more')!;
    expect(west.getAttribute('aria-expanded')).toBe('true');
    expect(Z(more.textContent)).toContain('秋天、冬天睡觉，头朝西。');
    expect(Z(more.textContent)).toContain('平常住着没事，打孔、挂画、装柜子照常做。');
    expect(Z(more.textContent)).toMatch(/书上原话（\d 条）/);
    expect([...more.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([`#/pick?e=anchuang&n=${encodeURIComponent('挪床')}`, '#/tuisuan/xiufang']);
    fireEvent.click(west);
    expect(more.hasAttribute('hidden')).toBe(true);
  });
  it('北边点开说「睡觉头别朝这边」；书上没说的格子不凑话', async () => {
    put(R17);
    const c = await open();
    fireEvent.click(btn(c, /^北书桌/));
    expect(Z(c.querySelector('#wj-more')!.textContent)).toContain('睡觉头别朝北，床也别贴着北墙。挪不开的照旧睡，不用硬挪。');
    fireEvent.click(btn(c, /^东动工避开/));
    expect(Z(c.querySelector('#wj-more')!.textContent)).toContain('书桌、床头、坐向，书上都没说到这边，照常住。');
  });
  it('租的、还没说的不标动工；点了「自己的」才标，能改回来（r17i-1）', async () => {
    put(R17); localStorage.removeItem('huangli.wojia');
    const c = await open();
    expect(Z(c.querySelector('.wj-grid')!.textContent)).not.toContain('动工');
    expect(cells(c).北).toEqual(['书桌放这边', '头别朝这边']);
    expect(Z(c.textContent)).not.toMatch(/动工：|先别动(?!工)/);
    fireEvent.click(btn(c, '自己的'));
    expect(cells(c).西北).toEqual(['动工避开']);
    fireEvent.click(btn(c, '租的'));
    expect(cells(c).西北).toEqual(['照常住']);
    expect(JSON.parse(localStorage.getItem('huangli.wojia')!)).toEqual({ 家: 'zu' });
  });
  it('下个月（2月4日换）：图跟着换；这个月、下个月变什么都写着哪天', async () => {
    put(R17);
    const c = await open();
    expect(Z(c.textContent)).toContain('下个月 2月4日起变什么');
    fireEvent.click(btn(c, /^下个月2月4日–3月5日$/));
    expect(cells(c)).toMatchObject({ 东: ['睡觉头朝这边', '动工要分着看'], 南: ['坐着朝这边', '动工避开'], 东南: ['上香挂画选这边', '动工可以'], 北: ['书桌放这边', '头别朝这边', '动工要分着看'] });
  });
  it('免费：这个月、下个月都看得到，往后一年一句话加开通；会员：十二个月一行一个，点了换图', async () => {
    put(R17);
    const free = await open(true);
    expect(Z(free.querySelector('.wj-note')?.textContent)).toContain('大门朝南。');
    expect(free.querySelectorAll('.wj-year button')).toHaveLength(0);
    expect(btn(free, /看往后一年$/)).toBeTruthy();
    cleanup();
    const c = await open();
    const rows = c.querySelectorAll('.wj-year button');
    expect(rows).toHaveLength(12);
    fireEvent.click(rows[3]);
    expect(Z(c.querySelector('.wj-far')?.textContent)).toBe('正在看4月5日–5月5日。回到这个月');
  });
  it('「我家」有另外的地方：两处换着看，店铺不列', async () => {
    put({ ...R17, places: [{ name: '爸妈家', shan: '卯' }, { name: '小店', shan: '午', shop: true }] } as Jia);
    const c = await open();
    expect([...c.querySelectorAll('p.alm-place-pick button')].map((b) => Z(b.textContent))).toEqual(['家', '爸妈家']);
    fireEvent.click(btn(c, '爸妈家'));
    expect(Z(c.querySelector('.wj-note')?.textContent)).toContain('大门朝西。');
    expect(c.querySelector('.dj-save')).toBeNull();
  });
  it('没连上的会员：说一句先按免费的算，给重试（往后一年是给会员的）', async () => {
    put(R17);
    const V = (await import('../src/ui/dianji/DianjiView')).default;
    const { container } = render(<V hash="#/tuisuan/wojia" entitlement="error" onRetryEntitlement={() => {}} />);
    await waitFor(() => expect(Z(container.textContent)).toContain('刚才没连上，先按免费的算'), { timeout: 10000 });
    await act(async () => {});
  }, 15000);
});

describe('首页那一行、挪床的好年份（r17i）', () => {
  it('看过九宫格、说过大门朝向的才有；换月那天写换成什么；租的提醒里也不提动工', () => {
    put(R17);
    expect(monthLine('2027-01-06')).toBe('头朝西睡、坐着朝西');
    expect(turnLine('2027-01-06')).toBe('');
    expect(turnLine('2027-02-04')).toBe('头换成朝东睡、坐着朝南');
    expect(turnLine('2027-03-06')).toMatch(/^坐着换成朝/);
    expect(monthLine('2027-02-04')).toBe('头朝东睡、坐着朝南');
    localStorage.setItem('huangli.wojia', '{"家":"zu"}');
    expect(JSON.stringify(wojiaNotes('2027-01-06'))).not.toMatch(/动工/);
    localStorage.removeItem('huangli.wojia');
    expect(monthLine('2027-01-06')).toBe('');
  });
  it('快到挪床的好年份了，先说哪天起；已经是了不说', () => {
    put(R17);
    expect(bedSoon('2027-01-06')).toEqual({ from: '2027-02-04', say: '2月4日起是你挪床的好年份，不急的可以等到那时候。' });
    expect(bedSoon('2027-02-10')).toBeUndefined();
  });
});

describe('从「我家」取什么', () => {
  it('住人的地方才列；三岁以下的孩子不排书桌；办婚事的带新娘属相', () => {
    const j = { birth: '1991-06-15', nvBirth: '1993-03-08', shan: '酉', engaged: true, kids: [{ name: '', birth: '2020-05-05' }, { name: '二宝', birth: '2025-01-01' }], places: [{ name: '小店', shan: '午', shop: true }] } as Jia;
    expect(homesOf(j)).toEqual([{ name: '家', shan: '酉' }]);
    expect(familyOf(j, '2027-01-06').map((w) => [w.name, w.gz, !!w.kid]).slice(-1)).toEqual([['宝宝', '庚子', true]]);
    expect(homeOf(j, '酉', '2027-01-06').bride).toBe('酉');
  });
});

describe('每月换的那天说一声', () => {
  it('App：头一条 2月4日上午 10 点，说换到哪边；换月当天打开过，那条还在；没填朝向的不排', () => {
    put(R17);
    const xs = wojiaNotes('2027-01-06');
    expect(xs.map((x) => x.at)).toEqual(['2027-02-04T10:00', '2027-03-06T10:00', '2027-04-05T10:00']);
    expect(xs[0]).toMatchObject({ title: '家里哪边好，这个月换了', hash: '#/tuisuan/wojia', body: '坐着办事：从朝西换成朝南。睡觉头：从朝西换成朝东。挪床、换床：从这天起是好年份。动工：西南开始要避；东南可以动了；北、东这几边，有的地方能动了。' });
    expect(wojiaNotes('2027-02-04')[0].at).toBe('2027-02-04T10:00');
    put();
    expect(wojiaNotes('2027-01-06')).toEqual([]);
  });
  it('网页日历：往后十二次换月，当天上午响；不是会员的只写下个月变什么；条目里没有生日', () => {
    const free = wojiaDays(homeOf(R17, '子', '2027-01-06'), '2027-01-06', false), full = wojiaDays(homeOf(R17, '子', '2027-01-06'), '2027-01-06', true);
    expect(free).toHaveLength(12);
    expect(free[0]).toMatchObject({ date: '2027-02-04', morning: true });
    expect(free[0].note).toBe(full[0].note);
    expect(free[5].note).toBe('点开看这个月换到哪边。');
    expect(full[5].note).toMatch(/坐着办事|动工/);
    expect(JSON.stringify([free, full])).not.toMatch(/1991|辛未|属羊/);
  });
});

it('复制的字：五条以内，写到哪天，「你」换成「我」，不带生日', () => {
  const t = wojiaText(wojia({ shan: '酉', people: [{ name: '你', gz: '辛未' }, { name: '小宝', gz: '庚子', kid: true }] }, { y: 2027, m: 1 }), '酉', '2月4日–3月5日').split('\n');
  expect(t[1]).toBe('大门朝东，2月4日–3月5日');
  expect(t.slice(2, -2)).toEqual(['我的书桌放北边，小宝的书桌放西北边', '睡觉头朝东', '坐着办事朝南', '上香、挂画选东南边', '动工避开南、西南、西、西北，东南可以动']);
  expect(t.at(-1)).toMatch(/#\/tuisuan\/wojia$/);
  expect(t.join('')).not.toMatch(/你|辛未|庚子/);
});
