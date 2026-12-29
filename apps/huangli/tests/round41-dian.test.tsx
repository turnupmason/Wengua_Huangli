/** 替几家店挑日子（p34i）：签约、装修、开业写同一家店名，「我的」收成一块，缺的那步带着店名去挑。 */
process.env.TZ = 'Asia/Shanghai';
import { forShop, nameWith, sameShop, shopOf } from '../src/domain/countdown';
import { followRows, moreNotices, shopRows } from '../src/services/homePlan';
import { renoLine } from '../src/services/reno';
import { pickedChoices } from '../src/ui/ProHome';
import { comingDates, keepDates } from '../src/services/picked';
import { see, setup, tap, tick, type Look } from './one-voice/kit';
import type { RemindSet } from '../src/domain/remind';

beforeAll(setup);
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
beforeEach(() => { localStorage.clear(); at('2026-12-23T10:05'); });
const PICKS = (m: Record<string, string>) => {
  const info = Object.fromEntries(Object.entries(m).map(([k, n]) => [k, { ...(n ? { n } : {}), a: '2026-12-23' }])), by: Record<string, string[]> = {};
  for (const k of Object.keys(m)) { const [e, d] = k.split('|'); (by[e!] ??= []).push(d!); }
  return { 'huangli.picked.v1': by, 'huangli.picked.info.v1': info };
};
const put = (ls: Record<string, unknown>) => { for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v)); };
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');
const until = (ok: (c: HTMLElement) => unknown) => async (c: HTMLElement) => { for (let i = 0; i < 400 && !ok(c); i++) await tick(10); };
const run = (...fs: ((c: HTMLElement) => unknown)[]) => async (c: HTMLElement) => { for (const f of fs) { await f(c); await tick(60); } };
const TWO = PICKS({ 'qiyue|2026-12-29': '旺角店签约', 'zhuangxiu|2027-01-14': '旺角店装修', 'kaiye|2027-04-05': '北角店开业', 'qiyue|2027-01-05': '老张签约', 'qiyue|2027-01-20': '' });

describe('哪家店（34i-1）', () => {
  it('名字里认得出店；不是店的不认', () => {
    for (const n of ['旺角店签约', '旺角店装修', '旺角店开业', '旺角店开张']) expect(shopOf(n), n).toBe('旺角店');
    expect(shopOf('旺角开业')).toBe('旺角');
    for (const n of ['签约', '开业', '装修', '老张签约', '爸妈家装修', '和平酒店签约', '重新开业', '过户', '年后开工']) expect(shopOf(n), n).toBe('');
    expect([sameShop('旺角店签约', '北角店开业'), sameShop('旺角店签约', '开业'), sameShop('旺角店签约', '旺角店开业')]).toEqual([false, true, true]);
    expect([nameWith('qiyue', '签约', '旺角店'), nameWith('qiyue', '签约', '签合同')]).toEqual(['旺角店签约', '签合同']);
    expect(forShop('#/pick?e=kaiye', '')).toBe('#/pick?e=kaiye');
  });
  it('「我的」一家一块，缺的那步带店名、从前一件以后挑；没写店名的照旧一行', async () => {
    put(TWO);
    const rows = shopRows('2026-12-23');
    expect(rows.map((r) => [r.shop, ...r.steps.map((s) => s.xs.map((x) => x.date).join() || '缺')])).toEqual([['旺角店', '2026-12-29', '2027-01-14', '缺'], ['北角店', '缺', '缺', '2027-04-05']]);
    expect(decodeURIComponent(rows[0]!.steps[2]!.go)).toMatch(/e=kaiye&m=2027-0[34]&af=\S+&dian=旺角店$/);
    expect(decodeURIComponent(rows[1]!.steps[0]!.go)).toBe('#/pick?e=qiyue&m=2026-12&dian=北角店');
    expect(renoLine({ name: '旺角店装修', date: '2027-01-14' }).at(-1)!.set, '别家店的开业不顶').toBeUndefined();
    const t = await face('#/wode', { ls: TWO });
    expect(t).toMatch(/旺角店\n签约[\s\S]*北角店\n签约[\s\S]*老张签约[\s\S]*签约/);
  });
  it('店名没带「店」字的，有了开业就收得进去', () => {
    put(PICKS({ 'qiyue|2026-12-29': '旺角签约', 'kaiye|2027-01-11': '旺角开业' }));
    expect(shopRows('2026-12-23').map((r) => [r.shop, ...r.steps.map((s) => s.xs.length)])).toEqual([['旺角', 1, 0, 1]]);
  });
  it('签完、还没挑开业的留着；店开了的，开业一周、一个月、付款都在那一块里，对完一个月的账才散开（34j-2）', () => {
    put(PICKS({ 'qiyue|2026-12-29': '旺角店签约' }));
    expect([shopRows('2027-02-01').length, shopRows('2027-06-01').length]).toEqual([1, 0]);
    put(PICKS({ 'qiyue|2026-12-29': '旺角店签约', 'kaiye|2027-01-11': '旺角店开业' }));
    at('2027-01-12T10:05'); keepDates('next', [{ name: '旺角店付款', date: '2027-01-15' }, { name: '北角店付款', date: '2027-01-20' }]);
    const [r] = shopRows('2027-01-12');
    expect([r!.shop, r!.steps.map((s) => s.step), r!.memos.map((x) => x.name), r!.follows.map((x) => x.name)]).toEqual(['旺角店', ['签约', '开业'], ['旺角店付款'], ['旺角店开业一周', '旺角店开业一个月']]);
    at('2027-02-11T10:05'); expect(shopRows('2027-02-11')).toEqual([]);
  });
  it('「去挑」点进来店名先填好，别家店定的不算已定；定下来就是全称', async () => {
    let was = '', got: string[] = [];
    await face(`#/pick?e=qiyue&m=2027-01&d=2027-01-08&dian=${encodeURIComponent('北角店')}`, { ls: TWO, act: run(until((c) => c.querySelector('.pick-name input')), (c) => { was = c.querySelector<HTMLInputElement>('.pick-name input')!.value; }, tap(/^就定这天$/), () => { got = comingDates('').filter((x) => x.date === '2027-01-08').map((x) => x.name); }) });
    expect([was, got]).toEqual(['北角店', ['北角店签约']]);
  });
  it('签自己的合同、装自己的房子，不问哪家店（r31j-4）', async () => {
    for (const e of ['qiyue', 'zhuangxiu']) {
      const t = await see(`#/pick?e=${e}&m=2027-01&d=2027-01-14`, { tag: `self${e}`, act: run(until((c) => /就定这天/.test(c.textContent!)), tap(/^就定这天$/)) });
      expect(t.face.join('\n')).not.toContain('哪家店'); expect(t.face.join('\n')).toContain('改名字');
    }
  });
  it('装修定的时候也问哪家店；没写的不催', async () => {
    const t = await see('#/pick?e=zhuangxiu&m=2027-01&d=2027-01-14', { ls: PICKS({ 'kaiye|2027-04-05': '' }), act: run(until((c) => c.querySelector('.pick-name input')), async (c) => { expect(c.querySelector('.pick-name')!.textContent).toContain('哪家店？'); await tap(/^就定这天$/)(c); }) });
    expect(t.face.join('\n')).not.toContain('写上是哪家店');
    expect(t.face.join('\n')).toContain('改名字');
  });
  it('日课单上的签约、装修开工和开业是同一家店，带日子时别家店的不带（34i-2）', () => {
    keepDates('pro:a', [{ name: '签约交易', date: '2026-12-30' }, { name: '装修开工', date: '2027-01-14' }, { name: '开业开张', date: '2027-04-05', shop: '沙田店' }]);
    expect(comingDates('').map((x) => x.name)).toEqual(['沙田店签约', '沙田店装修', '沙田店开业']);
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ qiyue: '2026-12-30', zhuangxiu: '2027-01-14' }));
    expect(comingDates('').map((x) => x.name), '同一天两处定的只列一次').toEqual(['沙田店签约', '沙田店装修', '沙田店开业']);
    localStorage.clear(); put(TWO);
    expect(pickedChoices('kaidian', '2026-12-23', '旺角店')).toEqual({ qiyue: '2026-12-29', dongtu: '2027-01-14' });
  });
});

it('开业定好点「日课单」：直接开那家店的单子，再点还是同一张（34i-2）', async () => {
  const ls = PICKS({ 'qiyue|2026-12-29': '旺角店签约', 'kaiye|2027-01-11': '旺角店开业', 'kaiye|2027-04-05': '北角店开业' });
  let hash = '', sheets: { office: string; choices: Record<string, { date?: string }> }[] = [];
  await face('#/pick?e=kaiye&m=2027-01&d=2027-01-11', { ls, act: run(until((c) => c.querySelector('a[href^="#/pro?new=kaidian"]')), (c) => { hash = c.querySelector('a[href^="#/pro?new=kaidian"]')!.getAttribute('href')!; }) });
  expect(decodeURIComponent(hash)).toBe('#/pro?new=kaidian&kaiye=2027-01-11&dian=旺角店');
  await see(hash, { ls, tag: '新单子', act: async () => { for (let i = 0; i < 300 && !/c=/.test(location.hash); i++) await tick(10); sheets = JSON.parse(localStorage.getItem('huangli.pro.v1')!); } });
  expect(sheets.map((s) => [s.office, s.choices.qiyue?.date, s.choices.kaiye?.date])).toEqual([['旺角店', '2026-12-29', '2027-01-11']]);
  await see(hash, { ls: { ...ls, 'huangli.pro.v1': sheets }, tag: '再点', act: async () => { for (let i = 0; i < 300 && !/c=/.test(location.hash); i++) await tick(10); sheets = JSON.parse(localStorage.getItem('huangli.pro.v1')!); } });
  expect(sheets).toHaveLength(1);
});

it('开了业的一周、一个月各对一次账：首页、「我的」里有，手机不多响；没开的先不列',  () => {
  put(PICKS({ 'kaiye|2027-01-11': '旺角店开业' }));
  expect(followRows('2026-12-23')).toEqual([]);
  at('2027-01-12T10:05');
  expect(followRows('2027-01-12').map((x) => [x.name, x.date])).toEqual([['旺角店开业一周', '2027-01-18'], ['旺角店开业一个月', '2027-02-10']]);
  expect(moreNotices({ picked: true } as RemindSet, '2027-01-12', []).map((x) => x.title).filter((t) => /一周(?!年)|一个月/.test(t))).toEqual([]);
});
