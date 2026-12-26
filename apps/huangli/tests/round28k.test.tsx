/** r28 第十四批走查（r28k）：叫去说不清的地方见面的不给顺不顺；节日页抄出来说得清哪句是原话、哪年成书。 */
process.env.TZ = 'Asia/Shanghai';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import blind from './fixtures/meet-blind.json';
import { FINE, MEET } from './fixtures/meet-lines';
import { askFrom, type Ask } from '../src/domain/asks';
import { ERA, JIE, SHU, byAge, jieText, notNamed, quoteHref, quoted, srcOf } from '../src/domain/jieQuotes';
import { aboutWork, crisisText, helpKind, helpRegion, isUnsure, maybeMeet, mindLine } from '../src/domain/qiuzhu';
import { everyday } from '../src/domain/xiaoliuren';
import { EventPicker } from '../src/ui/common';
import { citeOf } from '../src/ui/dianji/DianjiBook';
import { JieView } from '../src/ui/dianji/JieView';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

const flat = (c: Element) => c.textContent!.replace(/\s|\u2060/g, '');
beforeEach(() => { localStorage.clear(); Element.prototype.scrollIntoView = () => {}; });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const asked = (value: string) => {
  const c = render(<XiaoliurenTool />).container, press = (t: string) => fireEvent.click([...c.querySelectorAll('button')].find((b) => b.textContent === t)!);
  for (const v of ['', value] /* 上一条测的还记着，先清掉 */) fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: v } });
  press('起一课');
  return { c, press, out: () => flat(c.querySelector('.dj-result')!) };
};

describe('被叫去见面、那个局不放心的（r28k-2）', () => {
  it('该拦的都拦，字面相近的平常话不拦', () => {
    expect(MEET.filter((q) => helpKind(q) !== 'meet')).toEqual([]);
    expect(FINE.filter((q) => helpKind(q) === 'meet')).toEqual([]);
  });
  it('没看过代码的人写的五十句：没有一句直接给吉凶；平常的五十句不误拦', () => {
    expect(blind.meet.filter((q) => !helpKind(q) && !isUnsure(q) && everyday(q) && !maybeMeet(q))).toEqual([]);
    expect(blind.fine.filter((q) => helpKind(q) === 'meet').length).toBeLessThanOrEqual(2);
  });
  it('小六壬：原句直接给「可以不去」，不问哪一样；含蓄的先问一声，点了「工作」也不起课', async () => {
    const a = asked('领导半夜叫我去酒店谈稿子');
    expect(a.out()).toMatch(/不想去，可以不去。报警110.*白天、人多的地方/); expect(a.out()).not.toMatch(/哪一样|起课时辰|顺/); cleanup();
    const b = asked('副导演说试戏只能我自己来，别带经纪人'); await waitFor(() => expect(b.out()).toMatch(/哪一样.*报警110/));
    b.press('工作'); expect(b.out()).toContain('今天跟老板谈合适吗'); expect(b.out()).not.toContain('起课时辰');
  });
  it('选日子：不指去出行的日子', async () => {
    const c = render(<EventPicker value={null} onPick={() => {}} search />).container;
    fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: '领导半夜叫我去酒店谈稿子' } });
    await waitFor(() => expect(flat(c)).toContain('可以不去')); expect(flat(c)).not.toMatch(/的日子›/);
  });
});

it('采访、写稿的给「接着查」，说自己的不给（r28k-7）', async () => {
  expect(aboutWork('采访自杀干预热线哪天去好')).toBe(true); expect(['不想活了', '写完这篇稿子就去死'].map(aboutWork)).toEqual([false, false]);
  const a = asked('采访自杀干预热线哪天去顺') /* 接着的也是现成的几句，原话不起课（mang3） */, go = [...a.c.querySelectorAll('button')].find((b) => /接着查/.test(b.textContent!))!;
  fireEvent.click(go); expect(a.out()).not.toContain('起课时辰'); a.press('这个项目能不能谈成'); expect(a.out()).toContain('起课时辰');
});

it('巴黎：欧盟通用 112，心理热线没核到，说当地的', () => {
  expect(crisisText(helpRegion('Europe/Paris'), 'all').tel.map((x) => x.tel)).toEqual(['112']) /* 急救、报警同一个号，只摆一颗 */;
  expect(mindLine('eu')).toBeUndefined();
  expect(helpRegion('Europe/Moscow')).toBe('');
});

describe('节日页（r28k-1、3、4、5、8）', () => {
  const T = '2026-12-26';
  it('抄走的照成书先后，每条「原话——书名卷次，年代」；定不下来的另放一堆', () => {
    const t = jieText('小年', T).split('\n'), { dated, loose } = byAge('小年');
    expect(dated.length + loose.length).toBe(JIE.小年.length); expect(loose.map((q) => q[0])).toContain('玉匣');
    expect(t.slice(2)).toEqual([...dated.map((q) => `${quoted(q)}——${srcOf(q)}，${ERA[SHU[q[0]][0]]}`), '成书年代定不下来的：', ...loose.map((q) => `${quoted(q)}——${srcOf(q)}，${ERA[SHU[q[0]][0]]}`)]);
    for (const k of Object.keys(JIE)) expect(jieText(k, T).split('\n').filter((l) => l.startsWith('「')).length, k).toBe(JIE[k].length);
  });
  it('说得清哪条最早', () => {
    const li = render(<JieView k="小年" member={false} back={null} />).container.querySelectorAll('.jie-first');
    expect([...li].map(flat)).toEqual(['年代查得到的几部里，《梦林玄解》最早', '成书年代定不下来的']);
  });
  it('原书写整个月、整季的，照实说；冬至写在当天的不说', () => {
    expect(notNamed('小寒', JIE.小寒[0])).toBe('原书写的是十二月，没单说小寒');
    expect(jieText('立春', T)).toContain('没单说立春');
    for (const q of JIE.冬至) expect(notNamed('冬至', q)).toBe('');
  });
  it('点进书里，整句标黄', () => { for (const qs of Object.values(JIE)) for (const q of qs) for (const seg of q[2].split('……').filter((x) => x.length > 4)) expect(decodeURIComponent(quoteHref(q, false))).toContain(seg); });
});

describe('复制这一条的出处（r28k-1）', () => {
  const b = (id: string, title: string) => ({ id, title });
  it('引着逐字对过的原话：说明引号里是原书字句，带卷次', () => {
    for (const qs of Object.values(JIE)) for (const q of qs) {
      const [id, name] = SHU[q[0]], c = citeOf(b(id, `《${name}》`), '白话讲解', '某节', `${quoted(q)}是说……`);
      expect(c, q[2]).toContain('引号里是原书字句，其余是'); expect(c).not.toContain('不是原书字句'); expect(c).toContain(srcOf(q));
    }
  });
  it('没核过的引文不敢说是原文；没有引文的照旧', () => {
    expect(citeOf(b('B089', '《造命宗镜集》'), '白话讲解', '某节', '书里说「此句未曾逐字对过原书的刻本」。')).toMatch(/白话整理；引号里的话，引用前请对原书$/);
    expect(citeOf(b('B089', '《造命宗镜集》'), '白话讲解', '某节', '只有白话。')).toMatch(/白话整理，不是原书字句$/);
  });
});

it('问里写了几月几号的，过了那天才问准不准（r28k-6）', () => {
  const at = (q: string) => askFrom({ q, date: '2026-12-26' } as Ask);
  expect(['1月4日去贵阳采访顺不顺', '一月四号去贵阳采访顺不顺', '28号面谈顺不顺', '去3号楼见客户顺不顺'].map(at)).toEqual(['2027-01-05', '2027-01-05', '2026-12-29', '2026-12-27']);
});
