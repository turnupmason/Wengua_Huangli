/**
 * 「本命与流年」：书中例子与机读表逐格核对（docs/sources/tools/benming.md）。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { benming, biChong, keChong, starOf, STARS } from '../src/domain/benming';
import { feiGong, zhenLuMaGui } from '../src/domain/benmingFei';
import { fanTaisui, taisuiLight } from '../src/services/jia';

const data = (p: string) => JSON.parse(readFileSync(path.resolve('../../docs/sources/data', p), 'utf8'));

describe('本命与流年', () => {
  it('九曜值年星：与《玉匣记》值年星辰 11–99 岁 89 行逐格相同；10 岁以下书上没有', () => {
    const z = data('B018-zazhan.json').zhinian as Record<string, { 男: string; 女: string }>;
    expect(Object.keys(z)).toHaveLength(89);
    // 表照刻本作「罗喉」，页面用通行写法「罗睺」
    const n = (x: string) => x.replace('罗喉', '罗睺');
    for (const [age, s] of Object.entries(z)) {
      expect(starOf(Number(age), '男'), `${age}男`).toBe(n(s.男));
      expect(starOf(Number(age), '女'), `${age}女`).toBe(n(s.女));
    }
    expect(starOf(10, '男')).toBeNull();
    expect(starOf(100, '女')).toBeNull();
    for (const s of Object.values(z)) expect(STARS[n(s.男)] && STARS[n(s.女)]).toBeTruthy();
  });
  it('本命忌日：与《永宁通书》花甲本命忌日立成 60 行逐格相同', () => {
    const rows = data('B012-dj2-benming-jiri.json').tables[0].rows as { name: string; cells: [string, string] }[];
    expect(rows).toHaveLength(60);
    for (const r of rows) {
      const gz = r.name.replace('生', '');
      expect([biChong(gz), keChong(gz)], gz).toEqual(r.cells);
    }
  });
  it('《永吉通书》年的、月的：丙寅生人壬戌年本命落离宫；九月庚戌入中，甲寅（大溪水）到离，克丙寅（炉中火）', () => {
    const b = benming('丙寅', 1982, null);
    expect(b.yearGz).toBe('壬戌');
    expect(b.nianDe).toBe('离');
    const sep = b.months[8];
    expect(sep.gz).toBe('庚戌');
    expect(sep.yongji).toEqual({ arrive: '甲寅', ke: true });
  });
  it('《协纪》例：甲子生人乙丑年，丙寅到乾、辛未到坤、丁丑到艮（与选日子同一实现）', () => {
    const b = benming('甲子', 1985, null);
    expect(b.zhen).toEqual(zhenLuMaGui('甲子').map(([name, gz]) => ({ name, gz, gong: feiGong('乙丑', gz) })));
    expect(b.zhen.find((x) => x.gz === '丙寅')!.gong).toBe('乾');
    expect(b.zhen.find((x) => x.gz === '辛未')!.gong).toBe('坤');
    expect(b.zhen.find((x) => x.gz === '丁丑')!.gong).toBe('艮');
  });
  it('值年星按虚岁；忌日都落在这一年立春到下一年立春前一天之间，每 60 天一次', () => {
    const b = benming('庚午', 2027, 1990, '女'); // 虚岁 38
    expect(b.age).toBe(38);
    expect(b.star?.name).toBe(starOf(38, '女'));
    expect([b.from, b.to]).toEqual(['2027-02-04', '2028-02-03']);
    for (const j of b.jiri) {
      expect(j.dates.length).toBeGreaterThanOrEqual(6);
      for (const d of j.dates) expect(d >= b.from && d <= b.to).toBe(true);
    }
    expect(b.jiri.map((j) => j.gz)).toEqual(['庚午', '庚子', '丙子', '甲子']);
    expect(b.months.map((m) => m.gz)).toEqual(['壬寅', '癸卯', '甲辰', '乙巳', '丙午', '丁未', '戊申', '己酉', '庚戌', '辛亥', '壬子', '癸丑']);
  });
  it('犯太岁直接用「我家」那一套（一个人）：2027 未年，属牛冲、属羊值，属狗刑、破，属鼠害', () => {
    const one = (year: number) => ({ single: true, elders: [{ name: '你', year }] });
    expect(fanTaisui(one(1985), '未', '2027-03-01')).toEqual([{ name: '你', zhi: '丑', kind: '冲' }]);
    expect(fanTaisui(one(1991), '未', '2027-03-01')[0].kind).toBe('值');
    expect(taisuiLight(one(1994), '未', '2027-03-01')[0].kind).toBe('刑、破');
    expect(taisuiLight(one(1996), '未', '2027-03-01')[0].kind).toBe('害');
  });
});

describe('本命与流年页面', () => {
  afterEach(() => { Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView'); });
  it('只填出生年、选性别：结论四项和展开各节都出来，不漏程序字样', async () => {
    const { createElement } = await import('react');
    const { fireEvent, render, screen } = await import('@testing-library/react');
    const { default: BenmingTool } = await import('../src/ui/dianji/tools/BenmingTool');
    // jsdom 未实现滚动，明确等到结果获得焦点的下一帧，避免回调跑到测试结束后。
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    render(createElement(BenmingTool));
    fireEvent.change(screen.getByLabelText(/出生年（公历）/), { target: { value: '1985' } });
    fireEvent.click(screen.getByRole('button', { name: '女' })); // 第十轮复测 p06-N5：性别改成两个大按钮
    fireEvent.change(screen.getByLabelText(/看哪一年/), { target: { value: '2027' } });
    fireEvent.click(screen.getByRole('button', { name: '看本命' }));
    await vi.waitFor(() => expect(scroll).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' }));
    const text = document.querySelector('.dj-result')!.textContent!;
    for (const h of ['太岁', '值年星', '别动土的方位', '大事避开的日子', '每个月别动土的方位', '吉星这一年、每月到哪', '冲得最正的和本命日，全年在哪天']) expect(text).toContain(h);
    expect(text).toContain('冲太岁');
    expect(text).toMatch(/虚岁 43/);
    expect(text).not.toMatch(/undefined|NaN|null|\[object|\$|[{}]/);
  });
});
