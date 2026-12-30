/** 2026-12-24：考试页重排（合并后再改.md A），和第二十九批几条「高」。 */
process.env.TZ = 'Asia/Shanghai';
import { hourUse } from '../src/domain/decisive';
import { add, copyOf, see, setup, tap } from './one-voice/kit';

beforeAll(setup);
beforeEach(() => { localStorage.clear(); vi.setSystemTime(new Date('2026-12-24T10:05:00+08:00')); });
const JIA = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1996-06-15', single: true }] } };
const seals = (el: Element) => el.querySelectorAll('.alm-grid .seal').length;

describe('考试、面试', () => {
  // 带 d= 的页测试工具不留整棵页面，数印章用不带 d= 的
  for (const member of [true, false]) it(`没定以前先问哪天，月历不盖等级；点了「能自己挑」才盖（${member ? '会员' : '免费'}）`, async () => {
    const m = '#/pick?e=kaoshi&m=2027-01', a = await see(m, { member, ls: JIA, tag: `考-${member}` });
    expect(a.face.join('\n')).toMatch(/哪天考？[\s\S]*照常去考。填上就替你倒数/);
    expect(a.face.join('\n')).not.toMatch(/凶|没吉时|最近的好日子/);
    expect(seals(a.el)).toBe(0);
    const b = await see(m, { member, ls: JIA, tag: `考挑-${member}`, act: tap(/^考试能自己挑哪天的/) });
    expect(b.txt).toMatch(/哪天都照常去|正在看往后哪天合适/);
    if (member) expect(seals(b.el)).toBeGreaterThan(0);
    const c = (await see(`${m}&d=2027-01-09`, { member, ls: JIA, tag: `考那天-${member}` })).face.join('\n');
    expect(c).toMatch(/1月9日（周六）：还有 16 天，照常去考/);
    expect(c).not.toMatch(/凶|没吉时|最近的好日子/);
  }, 90_000);
  it('定了一天，翻到另一天就能再加，不用找', async () => {
    let card = '';
    await see('#/pick?e=kaoshi&m=2027-01&d=2027-01-10', { member: true, ls: { ...JIA, 'huangli.picked.v1': { kaoshi: ['2027-01-09'] } }, tag: '再加', act: (c) => { card = c.querySelector('.pick-exam')?.textContent ?? ''; } });
    expect(card).toMatch(/再加一天/); expect(card).not.toMatch(/换成/); // 盲审五 w55f-1：一点就把定好的那门冲掉
  }, 60_000);
  it('钟点分上午、下午说，下午三点以后的不提', () => {
    const hs = (good: string) => [...'子丑寅卯辰巳午未申酉戌亥'].map((zhi, i) => ({ zhi, tier: '', verdict: good.includes(zhi) ? '吉' : '凶', range: `${(2 * i + 23) % 24}–${(2 * i + 1) % 24} 点` })) as never;
    expect(hourUse('kaoshi', null, hs('辰未申'))).toEqual({ t: '', say: '上午考就 7–9 点出门，下午考就 13–15 点出门' });
    expect(hourUse('kaoshi', null, hs('辰申')).say).toBe('上午考就 7–9 点出门，下午考的照常走');
    expect(hourUse('kaoshi', null, hs('申酉')).say).toBe('');
  });
});

describe('第二十九批的几条「高」', () => {
  const NAMES = /受死|天瘟|灾煞|劫煞|月煞|死神|死气|往亡|归忌|天罡|河魁|月厌|大煞|血支|血忌/;
  it('发出去的字和图上不写凶神的名字（N13g-1）：点名过的五天真的点「复制文字」，往后 60 天逐日看图上要用的字', async () => {
    for (const d of ['2026-12-31', '2027-01-10', '2027-01-12', '2027-01-13', '2027-01-22']) {
      vi.setSystemTime(new Date(`${d}T18:30:00+08:00`));
      const t = await copyOf('#/today', { tag: `复制 ${d}` });
      expect(t, d).toMatch(new RegExp(`${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`));
      expect(t, d).not.toMatch(NAMES);
    }
    const { leafAnswer } = await import('../server/almanac'), { todayShare } = await import('../src/domain/todayShare');
    for (let i = 0; i < 60; i++) { const d = add('2026-12-24', i); expect(JSON.stringify(todayShare(leafAnswer(d))), d).not.toMatch(NAMES); }
  }, 90_000);
  it('求子这类不写出来的事，点「今天日子怎样」也不写名字、不写凶（N23g-1）', async () => {
    for (const [d, picked] of [['2026-12-25', '2026-12-26'], ['2027-01-03', ''], ['2027-01-21', ''], ['2027-01-26', '']]) {
      vi.setSystemTime(new Date(`${d}T21:05:00+08:00`));
      const x = await see('#/today', { member: true, ls: { ...JIA, 'huangli.last.v1': { e: 'qiusi', d }, ...(picked ? { 'huangli.picked.v1': { qiusi: [picked] } } : {}) }, tag: `求子 ${d}`, act: async (c) => { await tap(/^(今天日子怎样|为什么)/)(c); } });
      const sum = x.el.querySelector('.leaf-sum')!.textContent!;
      expect(sum, d).not.toMatch(/求子|凶。/);
    }
  }, 90_000);
});
