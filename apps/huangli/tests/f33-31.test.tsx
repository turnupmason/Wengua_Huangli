// @vitest-environment jsdom
/** 模拟器逐屏看图后的一批小毛病（2026-12-27）。资料均为虚构；不改任何一天的等级。 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { flatWhy } from '../src/domain/booksSay';
import { priceText } from '../src/domain/products';
import { homeYear } from '../src/services/homeYear';
import { calSays } from '../src/services/nextAsk';
import { copyWords } from '../src/ui/dianji/toolShare';
import { freeBest } from '../src/ui/ProView';
import { see, settle, setup, tap } from './one-voice/kit';

beforeAll(async () => { await setup(); vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });
const flat = (el: Element | null) => (el?.textContent ?? '').replace(/[\u200b\u2060]/g, '').replace(/\u00a0/g, ' ');
const pro = (type: string, items: string[], over: object = {}) => ({ id: '20261227-0001', type, createdAt: '2026-12-22T01:00:00.000Z', office: '某某堂', master: '某师傅', client: '甲先生（虚构）', couple: null, print: { client: true, couple: true, birth: true }, from: '2026-12', months: 3, items, choices: {}, notes: '', finals: [], ...over });

describe('免费看日课单', () => {
  it('给理由的那天才拿来说：头一行和最好那天不同，用头一行', () => {
    const a = { date: '2027-02-17' }, b = { date: '2027-02-23' };
    expect(freeBest({ lead: a, best: b } as never)).toBe(a); expect(freeBest({ best: b } as never)).toBe(b);
  });
  it('「平」多说一句为什么；没填生日、逢杨公忌的不赖到生日上', async () => {
    const p = await see('#/pro?c=20261227-0001', { member: false, ls: { 'huangli.pro.v1': [pro('zhuangxiu', ['dongtu', 'anmen'])] }, tag: '免费装修', act: async (el) => { await settle(el); } });
    const cards = [...p.el.querySelectorAll('[id^=pro-item-]')].map(flat);
    expect(cards.join()).toMatch(/2026年12月|2027年/);
    for (const t of cards) if (/「平」/.test(t)) expect(t).toMatch(/所以是「平」|说不宜|说忌/);
    expect(cards.join()).not.toMatch(/填的生日算差一些/);
    expect(flatWhy(undefined, 'dongtu', '装修', false, false)).toBe('');
  });
});

it('定了日子：推荐那张和候选合成一张，日期只写一遍', async () => {
  const c = pro('zhuangxiu', ['dongtu', 'anmen'], { choices: { dongtu: { date: '2027-01-14', hour: '' }, anmen: { date: '2027-02-23', hour: '' } } });
  const p = await see('#/pro?c=20261227-0001', { member: true, ls: { 'huangli.pro.v1': [c] }, tag: '定了一张', act: async (el) => { await settle(el); await tap(/^安门/)(el); await tap(/^换一天$/)(el); } });
  const top = p.el.querySelector('.pro-cands > li.is-top.on');
  expect(flat(top)).toContain('已定此日'); expect(top!.querySelector('.pro-dh')).toBeNull();
});

it('核对单抬头：重复的那半句只在屏上藏，打印续页还要', async () => {
  const p = await see('#/pro?c=20261227-0001', { member: true, ls: { 'huangli.pro.v1': [pro('ruzhai', ['banjia'], { choices: { banjia: { date: '2026-12-24', hour: '未时（13–15 点，下午）' } } })] }, tag: '核对单', act: async (el) => { await settle(el); el.querySelector<HTMLInputElement>('.pro-sure input')?.click(); await tap(/^定稿$/)(el); await tap(/^师傅核对单$/)(el); } });
  const run = p.el.querySelector('.ps-running');
  expect(flat(run!.querySelector('.ps-again'))).toMatch(/入宅.*委托人：甲先生/);
  expect([...run!.querySelectorAll('.alm-nw')].map(flat).join('|')).toMatch(/委托 20261227-0001\|第 1 版定稿/);
});

it('年价、月价同一种写法', () => { expect(priceText('CN')).toMatch(/约合人民币 ¥\d+.*约合人民币 ¥\d+/); });
it('第二天才提醒记的，先说定的是哪天', () => { vi.useFakeTimers({ now: new Date('2026-12-24T09:00:00+08:00') }); expect(calSays([{ name: '签约', date: '2026-12-29', event: 'qiyue' }])).toMatch(/^定了12月29日，12月30日（周三）还会提醒你记下/); });
it('我的：迎财神并进正月初五那一行，要备的跟过去', () => {
  localStorage.clear(); localStorage.setItem('huangli.remind.v1', JSON.stringify({ gods: ['财神'] }));
  const rows = homeYear('2026-12-24', {} as never).flatMap((m) => m.rows).filter((r) => r.date === '2027-02-10');
  expect(rows.map((r) => r.title)).toEqual(['正月初五']); expect(rows[0].says).toContain('香烛果品前一晚备好');
  vi.useRealTimers();
});

it('复制不了：字摆出来、选好，点收起就没；复制好了自己收', async () => {
  const put = (writeText: () => Promise<void>) => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  put(() => Promise.reject(new Error('denied')));
  expect(await copyWords('这一段话')).toMatch(/没能复制.*长按.*拷贝/);
  const t = document.querySelector<HTMLTextAreaElement>('.copy-box textarea')!;
  expect([t.value, t.selectionStart, t.selectionEnd]).toEqual(['这一段话', 0, 4]);
  document.querySelector<HTMLButtonElement>('.copy-box button')!.click(); expect(document.querySelector('.copy-box')).toBeNull();
  await copyWords('订阅地址', false); expect(document.querySelector('.copy-box')).toBeNull();
  await copyWords('再来'); put(() => Promise.resolve()); expect(await copyWords('再来')).toMatch(/已复制/); expect(document.querySelector('.copy-box')).toBeNull();
});
