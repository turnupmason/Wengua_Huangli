// @vitest-environment jsdom
/** 盲审第七轮：发出去的图、文字、链接、日历，和页面上那天同一个结论（y17f-1）；领证、婚礼几条。资料全是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { see, settle, setup, tap, tick, type Look } from './one-voice/kit';
import { sealOf, shortLines, type ShareImageContent } from '../src/domain/shareImage';
import { overNote } from '../src/domain/pickCard';
import { appPage } from '../server/sharePage';
import { newCommission } from '../src/domain/proBase';
import { amAvoid, amOff } from '../src/domain/decisive';

const cards: ShareImageContent[] = [], words: string[] = [], cals: { title: string }[] = [];
vi.mock('../src/domain/shareImage', async (orig) => ({ ...(await orig<object>()), dayImageFile: async (x: ShareImageContent) => (cards.push(x), null) }));
vi.mock('../src/domain/calTimes', async (orig) => { const m = await orig<typeof import('../src/domain/calTimes')>(); return { ...m, calDay: (o: Parameters<typeof m.calDay>[0]) => { const r = m.calDay(o); cals.push(r); return r; } }; });
beforeAll(async () => { await setup(); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => void words.push(t) } }); });
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00')); });

const wait = async (ok: () => boolean) => { for (let i = 0; i < 400 && !ok(); i++) await tick(20); };
const flat = (s: string) => s.replace(/[\s\u200b\u2060\u00a0]/g, '');
const kind = (t: string) => (/没有大好，也没有大忌/.test(t) /* 出行的「平」 */ ? '平' : /照常|照习俗/.test(t) ? '照常' : /凶|不宜|改天/.test(t) ? '坏' : /吉|好日子|可以办/.test(t) ? '好' : /平|可考虑/.test(t) ? '平' : t);
const JIA = { birth: '1993-08-16', nvBirth: '1995-05-20', shan: '子' } as never, BOTH = { 'huangli.couple': { groom: '酉', bride: '亥' } }, SG = { ...BOTH, 'huangli.holiday': '"sg"' };
// 二月有除夕、周末、元宵，八月有鬼月；两份日子错开，合起来四十多天
const FEB = [1, 3, 5, 6, 8, 11, 13, 14, 16, 18, 20, 21, 23, 26, 28].map((d) => `2027-02-${String(d).padStart(2, '0')}`);
const AUG = [2, 4, 5, 7, 9, 10, 12, 15, 17, 19, 22, 24, 25, 27, 29].map((d) => `2027-08-${String(d).padStart(2, '0')}`);
const CASES: [string, string, Look, string[]][] = [
  ['领证，新加坡，会员', 'e=jiaqu&lz=1', { ls: SG, member: true }, [...FEB, ...AUG]],
  ['领证，新加坡，免费', 'e=jiaqu&lz=1', { ls: SG }, [...FEB, ...AUG]],
  ['领证，大陆，会员', 'e=jiaqu&lz=1', { ls: BOTH, member: true }, FEB],
  ['领证，大陆，免费', 'e=jiaqu&lz=1', { ls: BOTH }, FEB],
  ['婚嫁，填了我家，会员', 'e=jiaqu&lz=0', { ls: BOTH, jia: JIA, member: true }, AUG],
  ['婚嫁，免费', 'e=jiaqu&lz=0', { ls: BOTH }, AUG],
  ['宴客，填了我家，会员', 'e=yanke', { jia: JIA, member: true }, FEB],
  ['宴客，没填，免费', 'e=yanke', {}, AUG],
  ['搬家，填了我家，会员', 'e=banjia', { jia: JIA, member: true }, AUG],
  ['搬家，没填，免费', 'e=banjia', {}, FEB],
  ['签约，填了我家，免费', 'e=qiyue', { jia: JIA }, FEB],
  ['理发，没填，会员', 'e=titou', { member: true }, FEB],
  ['出行，填了我家，会员', 'e=chuxing', { jia: JIA, member: true }, AUG],
  ['看病，填了我家，免费', 'e=qiuyi', { jia: JIA }, AUG],
];
/** 链接照落地页那段脚本走一遍，看进 App 的是哪一串（同 round40-10）。 */
const land = (link: string) => {
  const u = new URL(link), { html } = appPage(new URL(u.pathname.slice(u.pathname.indexOf('/s/')) + u.search, 'https://x.y'))!;
  let to = '';
  new Function('location', 'navigator', /<script>([\s\S]*?)<\/script>/.exec(html)![1])({ pathname: u.pathname, search: u.search, hash: u.hash, replace: (x: string) => { to = x; } }, { serviceWorker: { controller: {} } });
  return to.slice(to.indexOf('#'));
};
let n = 0;
it.each(CASES)('图、文字、日历和页面同一个结论：%s', async (tag, q, o, days) => {
  const bad: string[] = [];
  for (const m of ['2027-02', '2027-08']) {
    const ds = days.filter((d) => d.startsWith(m));
    if (ds.length) await see(`#/pick?${q}&m=${m}`, { ...o, tag: tag + m, act: async (c) => {
      for (const d of ds) {
        const at0 = () => c.querySelector<HTMLElement>(`.alm-cell[data-date="${d}"]`); await wait(() => !!at0());
        const cell = at0(); if (!cell) { bad.push(`${d} 没有日历：${flat(c.textContent!).slice(0, 300)}`); continue; }
        if (!cell.matches('[aria-pressed="true"], .is-sel, .is-selected')) fireEvent.click(cell);
        await settle(c);
        const p = c.querySelector('.pick-now-row p')?.cloneNode(true) as Element | undefined; p?.querySelectorAll('small').forEach((x) => x.remove()); // 只看结论那句，小字里的「凶日」不算等级
        const page = flat(p?.textContent ?? ''), says = page.slice(page.indexOf('）') + 1), tier = /大凶|上吉|次吉|凶|平/.exec(says)?.[0] ?? '';
        if (!page.startsWith(`${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`)) { bad.push(`${d} 没点上：${page}`); continue; }
        cards.length = words.length = 0; const cal = cals.at(-1)?.title ?? '';
        await tap(/^\s*分享这天/)(c); await wait(() => cards.length > 0);
        await tap(/复制文字/)(c); await wait(() => words.length > 0);
        const x = cards[0], seal = x && sealOf(x.tier, x.flatDown, x.late, x), first = flat(words[0]?.split('\n')[0] ?? ''), text = first.slice(first.indexOf('）') + 1);
        n++;
        const at = `${d}｜页面「${says}」`;
        if (!seal) { bad.push(`${at}｜没出图`); continue; }
        const alt = /另外择日办的：(.+?)）/.exec(text)?.[1]; // 元宵这类节日：图上「照常办」，等级写在后面，也得是同一个
        if (alt && tier /* 除夕、初一页面只说「一家人聚餐，照常办就好」，不报等级 */ ? alt !== tier : kind(seal.text) !== kind(says)) bad.push(`${at}｜图「${seal.text}」`);
        if (tier && /[吉平凶]/.test(x.tier) && x.tier !== tier) bad.push(`${at}｜图上等级「${x.tier}」`);
        if ((!alt && kind(text) !== kind(says)) || (tier && /大凶|上吉|次吉|凶|平/.exec(text)?.[0] !== tier)) bad.push(`${at}｜文字「${text}」`);
        if (/凶|不宜/.test(says) ? /吉/.test(cal) : /[上次]吉/.test(cal) && !cal.includes(tier)) bad.push(`${at}｜日历「${cal}」`);
        if (/换一天/.test(seal.text + flat(words[0]))) bad.push(`${at}｜叫人换一天`);
        // 页面写了逢鬼月、登记处办不办的，图和文字也写
        const card = flat(c.textContent!), sent = [flat(x.lines.join('')), flat(words[0])];
        if (q.includes('lz=1')) for (const re of [/逢鬼月，老辈人多避开|逢中元节，老辈人/, /当地登记处办不办，先问清楚|民政局一般不上班/]) if ((re.source.startsWith('逢') ? c.querySelector('.leaf-wayout') && [...c.querySelectorAll('.leaf-wayout')].some((e) => re.test(flat(e.textContent!))) : re.test(card)) && !sent.every((s) => re.test(s) || /俗称鬼月|中元节/.test(s))) bad.push(`${at}｜没带上「${re.source.slice(0, 12)}」`);
      }
    } });
  }
  expect(bad).toEqual([]);
}, 600000);
afterAll(() => { if (n) expect(n).toBeGreaterThan(200); });

it('y12f-6：满月酒逢赤口，免费的日课单也不写「没有说忌的」', async () => {
  const c = { ...newCommission('baobao', '2027-07', new Date('2026-12-30T10:05:00')), id: '20261230-1301', home: true, office: '', months: 1, items: ['manyue'], zhuBirth: '2027-06-04', zhuName: '小宝' };
  const { txt } = await see(`#/pro?c=${c.id}`, { tag: 'M宝', ls: { 'huangli.pro.v1': [c] }, act: async (el) => { await tap(/2 ?排期/)(el); await wait(() => /部书说可以/.test(flat(el.textContent!))); } }), at = /7月19日（周一）上吉.{0,80}/.exec(flat(txt))?.[0];
  expect(at).toContain('赤口日，老书说不宜请客摆酒'); expect(at).not.toContain('没有说忌的');
}, 60000);
describe('领证、婚礼', () => {
  it('y17f-1：领证周日，页面上吉，图上写上吉、头一句说登记处；链接点开也是上吉', async () => {
    cards.length = 0; words.length = 0;
    const o: Look = { ls: { 'huangli.couple': null, 'huangli.holiday': '"sg"' }, jia: { birth: '1993-08-16', nvBirth: '1995-05-20', engaged: true } as never, member: true };
    const { face } = await see('#/pick?e=jiaqu&lz=1&m=2027-02&d=2027-02-21', { ...o, tag: '链接', act: async (c) => { await tap(/^\s*分享这天/)(c); await wait(() => cards.length > 0); await tap(/复制文字/)(c); await wait(() => words.length > 0); } });
    expect(face.map(flat).join('\n')).toContain('领证：上吉');
    expect(sealOf(cards[0].tier, false, '', cards[0])).toMatchObject({ text: '上吉', sub: '' });
    expect(cards[0].lines[0]).toMatch(/^周日，当地登记处办不办/); expect(shortLines(cards[0].lines, '上吉')[0]).toMatch(/^周日/);
    const link = /https?:\S+/.exec(words[0])![0], to = await see(land(link), { ls: { 'huangli.couple': null }, tag: '收到的人' });
    const got = flat(to.txt); expect(got).toMatch(/有人分享给你的日子领证2月21日2027年，周日上吉可以办，很好周日，[^。]*(先问清楚|挑上班的日子)/); // 收到的人头一张卡：同一件事、同一个等级、同一句登记处
  }, 60000);
  it('y17f-3：没填生肖，先推的上班日让开除夕到初三', async () => {
    const { txt } = await see('#/pick?e=jiaqu&lz=1&m=2027-01', { ls: { 'huangli.couple': null } });
    expect(flat(txt)).toMatch(/最近宜办喜事的上班日是2月17日/);
  }, 60000);
  it('y17f-7：领证逢鬼月，当天那张卡上写', async () => {
    const { txt } = await see('#/pick?e=jiaqu&lz=1&m=2027-08&d=2027-08-25', { ls: SG });
    expect(flat(txt)).toContain('比上吉差一点。逢鬼月，老辈人多避开，不讲究的照用。');
  }, 60000);
  it('y03m-8：上午要避开的钟点说全，一段都不合适的直说', () => {
    const h = (zhi: string, verdict: string, range: string) => ({ zhi, verdict, range }) as never;
    const hs = (a: string) => [h('卯', a, '5–7 点'), h('辰', '凶', '7–9 点'), h('巳', '大凶', '9–11 点'), h('午', '次吉', '11–13 点'), h('申', '凶', '15–17 点')];
    expect(amOff(hs('吉'), new Set())).toBe('7–11 点'); expect(amOff(hs('吉'), new Set(['午']))).toBe('7–13 点'); expect(amOff(hs('凶'), new Set(['午']))).toBe('全');
    expect(amAvoid('上午接亲的，照当地习惯定时间', '全')).toContain('上午没有好钟点');
  });
  it('y03m-9：更早那天好钟点和新人不合，一起说', () => {
    const v = { date: '2027-02-26', tier: '次吉', sj: '披麻日（闽台通书）' }, at = { date: '2027-05-09', tier: '次吉' };
    expect(overNote([{ ...v, nh: true }], at, '2026-12-30')).toMatch(/别处照用，只是好钟点都和新人不太合$/);
    expect(overNote([v], at, '2026-12-30')).toMatch(/别处照用$/);
  });
});
