/** 第十一轮 C 组（其余推算）：宿曜让位给选日子、本命说人话、合婚不出「婚凶年」、神诞接提醒、文昌三岁以下、动工先分流、迎亲带入。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LIFE, STARS, lifeOf } from '../src/domain/benming';
import { chuxing, fangTag, stepFang } from '../src/domain/chuxing';
import { flatGo } from '../src/domain/decisive';
import { todayZiliao } from '../server/today-extra';
import { findShen, nextDays } from '../src/domain/shendan';
import { XING, XIU27, jiaoSay, posOf } from '../src/domain/suyao';
import { readRemind } from '../src/services/remind';
import Tools, { daySum } from '../src/ui/dianji/Tools';
import BenmingTool from '../src/ui/dianji/tools/BenmingTool';
import DonggongTool from '../src/ui/dianji/tools/DonggongTool';
import { hunDownSay, hunNearMonth } from '../src/ui/dianji/tools/HehunTool';
import ShendanTool from '../src/ui/dianji/tools/ShendanTool';
import { settle } from '../src/ui/dianji/tools/SuyaoTool';
import WenchangTool, { examDay } from '../src/ui/dianji/tools/WenchangTool';
import { weddingKnown } from '../src/ui/dianji/tools/YingqinTool';
import { toolsSrc } from './toolsSrc';

const TIER: Record<string, string> = { '2027-03-01': '凶', '2027-03-13': '大凶', '2027-03-25': '平' };
vi.mock('../src/services/api', async (orig) => ({
  ...(await orig<typeof import('../src/services/api')>()),
  fetchOften: async (d: string, _n: number, items: unknown[]) => ({ days: [{ date: d, tiers: items.map(() => ({ tier: '平' })) }] }),
  fetchLeaf: async (d: string) => {
    if (d === '2027-05-12') throw new Error('net');
    return { date: d, yi: [], ji: [], hours: [], tiers: { kaoshi: TIER[d] ?? '凶', ruxue: '次吉' } };
  },
}));
const src = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8');
const btn = (c: HTMLElement, name: RegExp) => [...c.querySelectorAll('button')].find((b) => name.test(b.textContent ?? ''))!;
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); history.replaceState(null, '', '#/'); });

describe('宿曜', () => {
  it('和黄历说反的不列：黄历凶的从「宜」里拿掉，黄历吉的从「不宜」里拿掉；选日子里没有的事照旧', () => {
    expect(settle('安', () => '大凶')).toEqual({ yi: '收拾屋子', bu: '没有特别要避的' });
    expect(settle('安', () => '上吉').yi).toContain('搬家入住');
    expect(settle('坏', () => '次吉').bu).not.toMatch(/出远门|理发/);
    expect(settle('坏', () => '平').bu).not.toMatch(/出远门|理发/); // D-0040：黄历说「可考虑」的，宿曜也不另说不宜
    expect(settle('坏', () => '凶').bu).toMatch(/出远门.*理发/);
  });
  it('二十七宿都有一句性情；两人互看给得出话', () => {
    for (const x of XIU27) expect(XING[x], x).toBeTruthy();
    expect(jiaoSay({ bInA: posOf('角', '角'), aInB: posOf('角', '角') })).toMatch(/^你们俩是同一宿：.+。$/); // r21i-6
    for (const x of [...XIU27].filter((v) => v !== '角')) expect(jiaoSay({ bInA: posOf('角', x), aInB: posOf(x, '角') })).toMatch(/在你这边，对方是「.」位：.+在对方那边/);
  });
});

it('本命：九颗值年星男女都给得出能用的话', () => {
  expect(Object.keys(LIFE).sort()).toEqual(Object.keys(STARS).sort());
  for (const s of Object.keys(STARS)) for (const x of ['男', '女']) expect(lifeOf(s, x).length, s + x).toBeGreaterThan(0);
});

it('本命：漏选男女不拦，结果里点一下就补上这一年怎么过', async () => {
  const { container: c } = render(<BenmingTool />);
  fireEvent.change(c.querySelector('input[type=date]')!, { target: { value: '1998-06-01' } });
  fireEvent.click(btn(c, /看本命/));
  await waitFor(() => expect(c.querySelector('.dj-ans')).toBeTruthy());
  const box = c.querySelector<HTMLElement>('.dj-ans')!;
  expect(box.textContent).not.toContain('看这年值年的星');
  fireEvent.click(btn(box, /^女$/));
  await waitFor(() => expect(c.querySelector('.dj-ans')!.textContent).toContain('看这年值年的星'));
});

it('合婚：不宜的年份只说有老讲究、想结婚照常办，不出「婚凶年」', () => {
  const t = hunDownSay([{ y: 2027 }] as never);
  expect(t).toMatch(/2027.*照常办/);
  expect(t).not.toMatch(/婚凶年/);
  expect(hunDownSay([])).toBe('');
});

describe('神诞与斋日', () => {
  it('往后列的日子一定有下个初一和十五，次序不乱、不重', () => {
    for (const d of ['2026-12-22', '2026-02-17', '2026-02-16', '2026-07-30']) {
      const r = nextDays(d, 5);
      expect(r.map((x) => x.lunar.d)).toEqual(expect.arrayContaining([1, 15]));
      expect(r.map((x) => x.date)).toEqual([...new Set(r.map((x) => x.date))].sort());
    }
  });
  it('找观音：按一下就在「提醒」里勾上；书里没有的神直说没有记', async () => {
    const { container: c } = render(<ShendanTool />);
    fireEvent.click(btn(c, /找神佛/));
    fireEvent.click(btn(c, /^观音$/));
    await waitFor(() => expect(c.textContent).toContain('观音菩萨圣诞'));
    fireEvent.click(btn(c, /前一晚提醒我/));
    expect(readRemind().gods).toContain('观音菩萨');
    expect(location.hash).toBe('#/tixing?to=gods'); // 网页：还是订日历那一格（N05-11），勾着的换成刚才要的那几位神，不是「每天一句」（第三十批二轮；勾的是哪样见 round37-3）
    expect(findShen('三山国王', 2026)).toEqual([]);
    fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: '三山国王' } });
    fireEvent.click(btn(c, /查一查/));
    await waitFor(() => expect(c.textContent).toContain('书里没有「三山国王」'));
  });
});

describe('文昌', () => {
  it('往后找第一个考试不凶的文昌日；没有给空，断网给 undefined', async () => {
    expect(await examDay(['2027-03-01', '2027-03-13', '2027-03-25'])).toBe('2027-03-25');
    expect(await examDay(['2027-03-01'])).toBe('');
    expect(await examDay(['2027-05-12'])).toBeUndefined();
  });
  it('三岁以下只讲书桌，不列日子、不提约面试', async () => {
    const { container: c } = render(<WenchangTool />);
    const y = new Date().getFullYear();
    fireEvent.change(c.querySelector('input[type=date]')!, { target: { value: `${y - 1}-06-10` } });
    fireEvent.click(btn(c, /看文昌/));
    await waitFor(() => expect(c.querySelector('.dj-result')!.textContent).toContain('孩子还小'));
    expect(c.querySelector('.dj-result')!.textContent).not.toMatch(/挑日子\d|约面试|正在对照/);
  });
});

it('动工：表单前第一句就说只装修的不用看这一页，并直接连到室内装修', () => {
  const { container: c } = render(<DonggongTool />);
  const li = c.querySelector('.dj-tool li')!;
  expect(li.textContent).toMatch(/^只装修屋里.*不用看这一页/);
  expect(li.querySelector('a')!.getAttribute('href')).toMatch(/^#\/pick\?e=zhuangxiu/);
});

it('房子朝向配日子：不看朝向的两件排在最后，选之前就写明', () => {
  const { container: c } = render(<Tools id="zuoxiang" />);
  const o = [...c.querySelectorAll<HTMLSelectElement>('select')].find((s) => [...s.options].some((x) => x.value === 'banjia'))!;
  expect([...o.options].slice(-2).map((x) => x.textContent)).toEqual(['开业开张（朝向只用来挑时辰）', '室内装修（不看朝向）']);
});

it('迎亲：日课单、合婚里填过的新娘属相和婚期直接带入；过去的婚期不带，存坏了不报错', () => {
  localStorage.setItem('huangli.hunGz', JSON.stringify({ groom: '甲子', bride: '辛巳' }));
  expect(weddingKnown('2026-12-22')).toMatchObject({ zhi: '巳', date: '' });
  localStorage.setItem('huangli.pro.v1', JSON.stringify([{ type: 'marriage', couple: { bride: '卯' }, choices: { jiaqu: { date: '2027-05-16' } } }]));
  expect(weddingKnown('2026-12-22')).toMatchObject({ zhi: '卯', date: '2027-05-16', from: '日课单' });
  expect(weddingKnown('2028-01-01').date).toBe('');
  // 领证、婚礼各定一天：迎亲带婚礼那天，不带领证那天
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ jiaqu: ['2027-01-08', '2027-05-16'] }));
  localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ 'jiaqu|2027-01-08': { n: '领证' } }));
  expect(weddingKnown('2026-12-22').date).toBe('2027-05-16');
  localStorage.setItem('huangli.pro.v1', '{"a":1}');
  expect(weddingKnown('2026-12-22').zhi).toBe('巳');
});

it('旧话不回来：论年「两种推法」、水路「不放水」、宿曜「偏好」、做七把过去的日子加到日历', () => {
  const t = toolsSrc();
  expect(t).not.toMatch(/是两种推法，所以说得不一样|不开门、不放水/);
  expect(t).toMatch(/zuoqiIcs\(coming/);
  expect(src('ui/dianji/tools/SuyaoTool.tsx')).not.toMatch(/今天对你偏好|之后再算/);
  expect(src('ui/dianji/tools/BenmingTool.tsx')).not.toMatch(/害太岁（较轻/);
});

describe('一处一个说法（D-0040）', () => {
  const D60 = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10));
  it('出门先朝哪边：喜神方不宜就换财神方，两边都不宜就不说；60 天里三种都有，从不指向不宜往的方向', () => {
    const got = D60.map((d) => [d, stepFang(d)] as const);
    expect(new Set(got.map(([, s]) => s?.by ?? '不说'))).toEqual(new Set(['喜神', '财神', '不说']));
    for (const [d, s] of got) if (s) expect(fangTag(chuxing(d), s.to).v, d).not.toBe('不宜');
  });
  it('服务器「方位」那一节带着同一个答案（两边都不宜就没有 step）', () => {
    for (const d of D60.slice(0, 12)) expect(todayZiliao(d).sections.find((s) => s.id === 'fangwei')!.step, d).toEqual(stepFang(d) ?? undefined);
  });
  it('出门是「平」：全站同一句办法', () => {
    expect(flatGo()).toBe('没有大好，也没有大忌，照常出门就好');
    expect(flatGo(true)).toMatch(/^没有大好，也没有大忌，照常出门就好；.*仅供参考$/);
    expect(src('ui/dianji/tools/ChuxingTool.tsx')).not.toMatch(/可以另挑好些的日子/);
  });
  it('论日第一句逐件点名，和选日子同一份等级；不笼统说大事能不能办', () => {
    expect(daySum({ banjia: '上吉', kaiye: '次吉', qiyue: '凶', chuxing: '平' })).toMatch(/^搬家、开业能办；签约另挑日子$/);
    expect(daySum({ banjia: '平', kaiye: '平' })).toMatch(/平.*可考虑/);
    expect(daySum({})).toBe('');
    expect(toolsSrc()).not.toMatch(/大事不宜，小事照常|大事另挑日子，小事照常/);
  });
  it('合婚：只领证的按工作日另找月份，问的是同一个函数', async () => {
    const asked: string[] = [];
    const near = (work: boolean) => hunNearMonth({ bride: '寅', groom: '子' }, undefined, '2026-12-22', (m) => (asked.push(m), Promise.resolve({ top: m === (work ? '2027-02' : '2027-01') ? 1 : 0, flat: 0 } as never)));
    expect(await near(false)).toBe('2027-01');
    expect(await near(true)).toBe('2027-02');
    expect(src('ui/dianji/tools/HehunTool.tsx')).toMatch(/holidayDefault\(\) \|\| 'x'/);
  });
  it('朝向：凶日不接「这天本身相合」', () => {
    expect(toolsSrc()).toMatch(/!isXiong[^`]{0,60}&& layer\(xz\.minor\[0\]\)/);
  });
});
