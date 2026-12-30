/** 盲审第五轮日课单（w05m、w07m、w08m、w09m、w34m、w35m、w46m）改过的几处。资料都是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { deathNth, finalize, jieClient, joinParen, moveChengfu, orderWarnings, type Commission } from '../src/domain/pro';
import { eventMonth } from '../server/almanac';
import type { EventId } from '../src/domain/almanacShared';
import { see, settle, setup, tick, type Page } from './one-voice/kit';

beforeAll(async () => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); await setup(); });
beforeEach(() => vi.setSystemTime(new Date('2026-12-30T10:00:00+08:00')));
const KEY = 'huangli.pro.v1';
const base = { createdAt: '2026-12-23T03:00:04.196Z', office: '某某堂', master: '某师傅', client: '', couple: null, print: { client: true, couple: true }, months: 6, finals: [], choices: {} };
const SANG = { ...base, id: '20261230-2342', type: 'sangshi', client: '林女士', fen: null, wangRole: '亡者', death: '2026-12-28', from: '2026-12', months: 2, items: ['chengfu', 'anzang'], choices: { chengfu: { date: '2026-12-30' }, anzang: { date: '2027-01-11' } } };
const open = (c: object, tag: string, act?: (el: HTMLElement) => Promise<void> | void) => see(`#/pro?c=${(c as { id: string }).id}`, { member: true, tag, ls: { [KEY]: [c] }, act: async (el) => { await act?.(el); await settle(el); } });
const btn = (el: Element, re: RegExp) => [...el.querySelectorAll<HTMLButtonElement>('button')].filter((x) => re.test(x.textContent ?? ''));
const flat = (el: Element | null) => (el?.textContent ?? '').replace(/[\s\u00a0\u200b\u2060]/g, '');
const item = (p: Page, id: string) => flat(p.el.querySelector(`#pro-item-${id}`));

describe('过世的日子改了，照礼推出的跟着改（w09m-H1）', () => {
  const c = SANG as unknown as Commission;
  it('照推荐定的成服挪到新的第三天；另选过的不动，说一声现在是第几天', () => {
    const go = (x: Commission, d: string) => moveChengfu(x, '2026-12-28', d, '2026-12-30');
    expect(go(c, '2026-12-29')).toMatchObject({ date: '2026-12-31', say: expect.stringContaining('跟着改到12月31日') });
    const own = { ...c, choices: { ...c.choices, chengfu: { date: '2027-01-02', custom: true } } } as Commission;
    expect(go(own, '2026-12-29')!.date).toBeUndefined();
    expect(go(own, '2026-12-29')!.say).toMatch(/没有跟着改，现在是过世后第 5 天（第三天是12月31日）/);
    expect(go(c, '2026-12-28')).toBeNull();
    expect(deathNth({ death: '2026-12-29' }, '2026-12-31')).toBe(3);
  });
  /** 先定稿一版，再改过世的日子；fetch 从这时起放慢。 */
  const change = async (el: HTMLElement, slow: number) => {
    const ok = el.querySelector<HTMLInputElement>('.pro-sure input'); if (ok) fireEvent.click(ok);
    await settle(el);
    fireEvent.click(el.querySelector('.pro-final')!); await settle(el);
    for (const b of btn(el, /^改资料$/)) fireEvent.click(b);
    await settle(el);
    const real = globalThis.fetch; let hold = 0;
    vi.stubGlobal('fetch', async (...a: Parameters<typeof fetch>) => { hold++; await tick(slow); try { return await real(...a); } finally { hold--; } });
    fireEvent.change(el.querySelector('input[type=date][aria-label^="过世的日子"]')!, { target: { value: '2026-12-29' } });
    const seen: string[] = [];
    // 核对结果晚到：没回来以前，每一眼「定稿」都不能点出一版错的
    for (let i = 0; i < 400 && (i < 20 || hold); i++) {
      await tick(5);
      const f = el.querySelector<HTMLButtonElement>('.pro-final'), t = flat(el.querySelector('#pro-review'));
      if (f && !f.disabled && /12月30日/.test(t.split('与第1版相比')[0])) seen.push(t.slice(0, 80));
    }
    vi.stubGlobal('fetch', real);
    return seen;
  };
  it.each([['结果马上回来', 0], ['结果晚到', 300]])('%s：成服跟着改，旧日子定不了稿', async (n, ms) => {
    let bad: string[] = [];
    const p = await open(SANG, `rike-h1-${n}`, async (el) => { bad = await change(el, ms); });
    expect(bad).toEqual([]);
    expect(p.txt).toContain('过世的日子改了，成服跟着改到12月31日');
    expect(flat(p.el.querySelector('#pro-review'))).toMatch(/成服（戴孝）从12月30日改到12月31日/);
  }, 60000);
});

it('前后都挡住的那一项：两种走法都说，去改哪件的按钮都有（w05m-1、w07m-6）', async () => {
  const K = { ...base, id: '20261230-1993', type: 'kaidian', home: true, office: '', master: '', from: '2026-12', items: ['qiyue', 'dongtu', 'anmen', 'banjia', 'kaiye'], gongqi: 30, choices: { kaiye: { date: '2027-04-05' }, qiyue: { date: '2027-03-29' } } };
  const t = item(await open(K, 'rike-gap'), 'anmen');
  expect(t).toMatch(/排不下：开业开张（4月5日）离装修太近。把开业开张改到4月17日以?后?.*；或者提早签约。/);
  expect(t).not.toContain('排到「开业开张」（4月5日）后面了');
  const q = item(await open({ ...K, choices: { kaiye: { date: '2027-04-05' } } }, 'rike-late'), 'qiyue');
  const late = q.indexOf('签了再装修，赶不上4月5日');
  expect(late).toBeGreaterThan(-1);
  expect(q.indexOf('2月5日')).toBeLessThan(late);
}, 60000);

it('挑的时辰在交节以后，客户单不印交节那句；时辰在交节以前的照印（w08m-13）', () => {
  // 2027-02-04 立春 09:46
  expect(jieClient('2027-02-04', '未时（13:00–15:00）')).toBe('');
  expect(jieClient('2027-02-04', '卯时（5:00–7:00）')).toContain('立春');
  expect(joinParen('（也算相破）', '（好上加好，算高一等）')).toBe('（也算相破，好上加好，算高一等）');
});

/** 定好稿的单子，打开印的那一版。 */
const printed = (c: object, ev: Record<string, EventId>, kind: 'client' | 'master', tag: string) => {
  const f = finalize(c as Commission, (id, d) => (ev[id] ? eventMonth(d.slice(0, 7), ev[id], (c as Commission).couple ?? undefined).days.find((x) => x.date === d)! : null), new Date());
  return see(`#/pro?c=${f.id}&print=${kind}&v=1`, { member: true, tag, ls: { [KEY]: [f] }, act: settle });
};
it('核对单：每件一张里层表，表头带事名和日期，续页重印得出是哪一件；最后一件和落款不分开（w35m-4、5）', async () => {
  const HL = { ...base, id: '20261230-5658', type: 'marriage', couple: { groom: '亥', bride: '丑', groomGz: '乙亥', brideGz: '丁丑' }, from: '2027-05', items: ['anchuang', 'jiaqu'], choices: { anchuang: { date: '2027-05-27', hour: '申时（15–17 点，下午）' }, jiaqu: { date: '2027-06-16', hour: '酉时（17–19 点，傍晚）' } } };
  const p = await printed(HL, { anchuang: 'anchuang', jiaqu: 'jiaqu' }, 'master', 'rike-master');
  const boxes = [...p.el.querySelectorAll('.ps-check .ps-item')];
  expect(boxes).toHaveLength(2);
  expect(flat(boxes[0].querySelector('thead.ps-head'))).toMatch(/安床.*2027年5月27日/);
  expect(flat(boxes[1].querySelector('thead.ps-head'))).toMatch(/嫁娶（迎亲）.*2027年6月16日/);
  expect(boxes[1].querySelector('tbody.ps-keep')).toBeTruthy();
  expect(p.txt).not.toContain('书上点名忌这件事的');
}, 60000);
it('客户单写成服是过世后第几天，按实际日期算（w09m-H1）', async () => {
  const c = { ...SANG, death: '2026-12-29', items: ['chengfu'], choices: { chengfu: { date: '2026-12-30' } } };
  const t = flat((await printed(c, { chengfu: 'chengfu' }, 'client', 'rike-nth')).el.querySelector('.print-sheet'));
  expect(t).not.toContain('一般是过世后第三天');
  expect(t).toContain('这天是过世后第二天');
}, 60000);
it('婚期还在查就去看排期，结果晚到也不换先后（w46m-M3）', async () => {
  const HL = { ...base, id: '20261230-5848', type: 'marriage', couple: { groom: '寅', bride: '辰', groomGz: '甲寅', brideGz: '丙辰' }, from: '2027-01', items: ['nacai', 'anchuang', 'jiaqu'] };
  await open(HL, 'rike-slow', async (el) => {
    const ids = () => [...el.querySelectorAll('[id^="pro-item-"]')].map((x) => x.id).join();
    const was = ids(); await settle(el);
    expect(ids()).toBe(was);
    expect(was.startsWith('pro-item-jiaqu')).toBe(true);
  });
}, 60000);
it('满月酒定了，剃胎头先推同一天；没定时更近的那天说一声为什么没先推（w34m-4）', async () => {
  const BB = { ...base, id: '20261230-6890', type: 'baobao', home: true, office: '', master: '', zhuBirth: '2026-12-12', from: '2027-01', months: 2, items: ['manyue', 'titai'] };
  expect(item(await open(BB, 'rike-bb1'), 'manyue')).toMatch(/最近的好日子；1月11日更近，但白天能用的时辰只有/);
  expect(item(await open({ ...BB, choices: { manyue: { date: '2027-01-14' } } }, 'rike-bb2'), 'titai')).toMatch(/1月14日（周四）上吉.*和满月酒同一天，两件一起办/);
}, 60000);
it('安灶离开工不到半个工期的，定稿前提醒（w05m-6）', () => {
  const o = (gq?: number) => orderWarnings('zhuangxiu', (id) => (({ dongtu: '2027-04-24', anzao: '2027-05-05' }) as Record<string, string>)[id], true, gq).map((x) => x.text).join();
  expect(o(60)).toMatch(/安灶（5月5日）离装修开工（4月24日）不到 30 天/);
  expect(o(14)).not.toContain('不到');
});

it('「我家」没选自己是哪一方：宝宝单上写「家里大人」，不猜谁是孩子妈妈（w24m-2）', async () => {
  const jia = (x: object) => ({ cur: 0, sets: [{ name: '我家', birth: '1993-05-06', nvBirth: '1995-05-06', kids: [{ name: '小宝', birth: '2026-12-12' }], ...x }] });
  const kin = async (x: object, tag: string) => { let got: { name: string }[] = []; await see('#/pro', { member: true, tag, ls: { 'huangli.jia.v2': jia(x) }, act: async (el) => { fireEvent.click(btn(el, /宝宝/)[0]); await settle(el); for (const b of btn(el, /^自己家用$/)) fireEvent.click(b); await settle(el); got = JSON.parse(localStorage.getItem(KEY) ?? '[]')[0]?.family ?? []; } }); return got.map((f) => f.name); };
  expect(await kin({ yet: true }, 'rike-yet')).toEqual(['家里大人', '家里大人']);
  expect(await kin({ self: '男' }, 'rike-pa')).toEqual(['孩子爸爸', '孩子妈妈']);
}, 60000);

it('竖排存图：全家福、肤色、国旗各占一格，不拆开（w29m-3）', async () => {
  const { cellsOf } = await import('../src/domain/redSheetImage');
  expect(cellsOf('致 林家👨‍👩‍👧‍👦🎂👵🏻🇨🇳 A 12')).toEqual(['致', ' ', '林', '家', '👨‍👩‍👧‍👦', '🎂', '👵🏻', '🇨🇳', ' ', 'A 12']);
});
it('自己家的日课单：定过时辰的，今日页、「我的」写出来；没定的说还没定、挑哪个（w29m-1）', async () => {
  const { comingDates } = await import('../src/services/picked'), { sheetHour } = await import('../src/services/homePlan');
  const put = (hour?: string) => ({ 'huangli.kept.v1': { 'pro:20261230-1': [{ name: '入宅', date: '2027-01-23', ...(hour ? { hour } : {}), hash: '#/pro?c=20261230-1' }] } });
  const H = '午时（11–13 点，中午）', today = async (hour: string | undefined, at: string, tag: string) => { vi.setSystemTime(new Date(at)); return (await see('#/today', { member: true, tag, ls: put(hour) })).txt.replace(/[\u200b\u2060]/g, ''); };
  for (const at of ['2027-01-23T08:00:00+08:00', '2027-01-22T20:00:00+08:00']) {
    const a = await today(H, at, `rike-h${at}`), b = await today(undefined, at, `rike-n${at}`);
    expect(a).toMatch(/入宅定在午时（11–13 点/);
    expect(b).toMatch(/时辰还没定，入宅挑\S时（\d+–\d+ 点/);
    for (const t of [a, b]) expect(t).not.toContain('照定好的时间来');
  }
  localStorage.setItem('huangli.kept.v1', JSON.stringify(put(H)['huangli.kept.v1']));
  vi.setSystemTime(new Date('2027-01-20T09:00:00+08:00'));
  expect(await sheetHour(comingDates('2027-01-20')[0])).toBe(`时辰定在${H}`);
}, 60000);

describe('开店的几张单子（w53m）', () => {
  const kept = (o: object) => localStorage.setItem('huangli.kept.v1', JSON.stringify(o)), day = '2027-05-24', H = (id: string) => `#/pro?c=${id}`;
  it('两张单子同一天开业：各列各的，去掉只去那一张；没写店名的也分两行', async () => {
    const { comingDates, readKept } = await import('../src/services/picked');
    kept({ 'pro:a': [{ name: '开业开张', date: day, hash: H('a') }], 'pro:b': [{ name: '开业开张', date: day, hash: H('b') }] });
    expect(comingDates('').map((x) => x.name)).toEqual(['开业', '开业（另一张单子）']);
    comingDates('')[0].drop();
    expect(Object.keys(readKept())).toEqual(['pro:b']);
    kept({ 'pro:a': [{ name: '安门', date: '2027-04-01', hash: H('a') }, { name: '开业开张', date: day, hash: H('a'), shop: '城东店' }], 'pro:b': [{ name: '开业开张', date: day, hash: H('b') }] });
    expect(comingDates('').map((x) => x.name)).toEqual(['城东店安门', '城东店开业', '开业']);
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ kaiye: [day] })); // 选日子里也定了这天：跟着头一张，不多一行
    expect(comingDates('').filter((x) => x.date === day)).toHaveLength(2);
    localStorage.clear();
  });
  it('只改店名也算有改动；店名写在「写给谁」里的认得；排前那句照实说', async () => {
    const { shopNameOf, stageSay } = await import('../src/domain/proBase'), { leadWhy } = await import('../src/domain/rank');
    const c = { ...base, id: 'k', type: 'kaidian', home: true, office: '城东店', master: '', from: '2027-04', items: ['kaiye'], choices: { kaiye: { date: day } } } as unknown as Commission;
    const f = { version: 1, office: '城东店', master: '', client: '', items: [{ itemId: 'kaiye', date: day }] };
    expect(stageSay({ ...c, finals: [f] } as unknown as Commission)).toBe('已定稿第 1 版');
    expect(stageSay({ ...c, office: '城东万达店', finals: [f] } as unknown as Commission)).toBe('有改动，还没定稿');
    expect([shopNameOf({ office: '', client: '城西大学城店' }), shopNameOf({ office: '', client: '老王' })]).toEqual(['城西大学城店', '']);
    const zhu = { gz: '壬戌', shan: '子' }, of = (d: string) => eventMonth(d.slice(0, 7), 'banjia', undefined, zhu).days.find((x) => x.date === d)!;
    const [a, b] = [of('2027-07-31'), of('2027-04-17')];
    expect([a, b].map((x) => x.zonghe!.tier)).toEqual(['上吉', '上吉']);
    expect(leadWhy(a as never, [a, b] as never)).toMatch(/小讲究说不好的少一些/);
  });
  it('开店单：店名露在外面；没定工期按两个月（w57m-13）', async () => {
    const p = await open({ ...base, id: '20261230-0009', type: 'kaidian', home: true, office: '', master: '', from: '2027-04', items: ['dongtu', 'kaiye'] }, 'rike-dian');
    const box = p.el.querySelector<HTMLInputElement>('input[aria-label="店名"]');
    expect(box && !box.closest('details')).toBe(true);
    expect(flat(p.el)).toContain('先按约2个月排');
  }, 60000);
});
it('时辰冲的是另一半：推荐那行和核对单都写明冲谁（w57m-4）', async () => {
  const c = { ...base, id: '20270820-0001', type: 'zhuangxiu', home: true, office: '', master: '', from: '2027-08', months: 2, zhuBirth: '1974-06-15', nvBirth: '1975-09-20', shan: { shan: '子', jian: '' }, items: ['dongtu'], choices: { dongtu: { date: '2027-08-22', hour: '酉时（17–19 点，傍晚）', hourFrom: 'pick' } } };
  vi.setSystemTime(new Date('2027-08-20T19:30:00+08:00'));
  const p = await open(c, 'rike-you');
  expect(item(p, 'dongtu')).toMatch(/冲女主人（属兔），介意的挑别的时辰/);
  expect(flat(p.el)).toMatch(/酉时冲女主人（属兔），介意的挑别的时辰/);
}, 60000);
