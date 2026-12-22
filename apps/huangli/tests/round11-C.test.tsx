/** 第十一轮 C 组（其余推算）：宿曜让位给选日子、本命说人话、合婚不出「婚凶年」、神诞接提醒、文昌三岁以下、动工先分流、迎亲带入。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LIFE, STARS, lifeOf } from '../src/domain/benming';
import { findShen, nextDays } from '../src/domain/shendan';
import { XING, XIU27, jiaoSay, posOf } from '../src/domain/suyao';
import { readRemind } from '../src/services/remind';
import Tools from '../src/ui/dianji/Tools';
import BenmingTool from '../src/ui/dianji/tools/BenmingTool';
import DonggongTool from '../src/ui/dianji/tools/DonggongTool';
import { hunDownSay } from '../src/ui/dianji/tools/HehunTool';
import ShendanTool from '../src/ui/dianji/tools/ShendanTool';
import { settle } from '../src/ui/dianji/tools/SuyaoTool';
import WenchangTool, { examDay } from '../src/ui/dianji/tools/WenchangTool';
import { weddingKnown } from '../src/ui/dianji/tools/YingqinTool';

const TIER: Record<string, string> = { '2027-03-01': '凶', '2027-03-13': '大凶', '2027-03-25': '平' };
vi.mock('../src/services/api', async (orig) => ({
  ...(await orig<typeof import('../src/services/api')>()),
  fetchLeaf: async (d: string) => {
    if (d === '2027-05-01') throw new Error('net');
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
    expect(settle('坏', () => '凶').bu).toMatch(/出远门.*理发/);
  });
  it('二十七宿都有一句性情；两人互看给得出话', () => {
    for (const x of XIU27) expect(XING[x], x).toBeTruthy();
    for (const x of XIU27) expect(jiaoSay({ bInA: posOf('角', x), aInB: posOf(x, '角') })).toMatch(/在你这边，对方是「.」位：.+在对方那边/);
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
  expect(box.textContent).not.toContain('值年的是');
  fireEvent.click(btn(box, /^女$/));
  await waitFor(() => expect(c.querySelector('.dj-ans')!.textContent).toContain('值年的是'));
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
    expect(location.hash).toBe('#/tixing');
    expect(findShen('三山国王', 2026)).toEqual([]);
    fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: '三山国王' } });
    fireEvent.click(btn(c, /查一查/));
    await waitFor(() => expect(c.textContent).toContain('没有记「三山国王」'));
  });
});

describe('文昌', () => {
  it('往后找第一个考试不凶的文昌日；没有给空，断网给 undefined', async () => {
    expect(await examDay(['2027-03-01', '2027-03-13', '2027-03-25'])).toBe('2027-03-25');
    expect(await examDay(['2027-03-01'])).toBe('');
    expect(await examDay(['2027-05-01'])).toBeUndefined();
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

it('旧话不回来：论年「两种推法」、水路「不放水」、宿曜「偏好」、做七把过去的日子放进日历', () => {
  const t = src('ui/dianji/Tools.tsx');
  expect(t).not.toMatch(/是两种推法，所以说得不一样|不开门、不放水/);
  expect(t).toMatch(/zuoqiIcs\(coming/);
  expect(src('ui/dianji/tools/SuyaoTool.tsx')).not.toMatch(/今天对你偏好|之后再算/);
  expect(src('ui/dianji/tools/BenmingTool.tsx')).not.toMatch(/害太岁（较轻/);
});
