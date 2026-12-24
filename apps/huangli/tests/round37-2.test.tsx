/**
 * 第三十批第 2 组（房子朝向配日子、大门与水路、安灶、修房动土、哪年哪月动工）：
 * 安灶年份按立春换、避开的日子带年份；水井不说「宜在西……不宜在正西」；动工逐月的原因不说错；
 * 房子朝向配日子和选日子同一句「某时也很好」、当天冲家里人摆在明面上、填了时刻也列要避开的时辰。
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { dayGz } from '../src/domain/ganzhi';
import { lichunYear } from '../src/domain/lichun';
import Tools from '../src/ui/dianji/Tools';
import { avoidFrom } from '../src/ui/dianji/tools/AnzaoTool';

const jia = (x: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...x }] }));
const TWO = { birth: '1994-06-15', nvBirth: '1996-03-03', shan: '子' };
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const result = () => document.querySelector('.dj-result')!.textContent ?? '';

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  vi.useFakeTimers({ toFake: ['Date'] });
  at('2026-12-24T10:05');
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x');
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => (cleanup(), vi.unstubAllGlobals(), vi.useRealTimers()));

it('立春当天起才换年', () => {
  expect([lichunYear('2027-01-10'), lichunYear('2027-02-03'), lichunYear('2027-02-04'), lichunYear('2026-12-24')]).toEqual([2026, 2026, 2027, 2026]);
});

describe('安灶方位', () => {
  it('一月还没到立春：年份默认上一年，灶口照上一年的，写明管到哪天', () => {
    at('2027-01-10T10:05');
    jia(TWO);
    render(<Tools id="anzao" />);
    expect((screen.getByLabelText(/^哪一年安灶/) as HTMLInputElement).value).toBe('2026'); // 原来填 2027，灶口说成朝南
    click('看灶位');
    const t = result();
    expect(t).toContain('2026年安灶：灶口朝西'); // 丙午年，午年灶口朝西
    expect(t).toContain('还没到立春（2月4日），眼下装灶还算2026年');
    expect(t).toContain('管到2027年2月3日；2月4日立春起朝南');
  });
  it('年底看：避开的日子跨到明年的带年份；冲食神的日子列往后的，不列已经过去的', () => {
    jia(TWO);
    render(<Tools id="anzao" />);
    click('看灶位');
    const t = result();
    expect(t).toContain('2027年1月3日、1月15日'); // 原来只写「1月3日」
    // 女主人丙子年生，食神戊戌、冲甲辰：2026 年的甲辰日到 12 月 24 日都过了，立春前还有一个 1 月 25 日
    expect(dayGz('2027-01-25')).toBe('甲辰');
    expect(t).toContain('往后三次甲辰日：2027年1月25日、3月26日、5月25日');
  });
  it('明年的从立春列起；日课单里安灶定在立春前的，算上一年', () => {
    expect(avoidFrom('2027', '2026-12-22', '')).toBe('2027-02-04');
    expect(avoidFrom('2026', '2026-12-22', '2027-01-20')).toBe('2027-01-01');
    localStorage.setItem('huangli.pro.v1', JSON.stringify([{ choices: { anzao: { date: '2027-01-20' } } }]));
    jia(TWO);
    render(<Tools id="anzao" />);
    expect((screen.getByLabelText(/^哪一年安灶/) as HTMLInputElement).value).toBe('2026');
    expect(document.body.textContent).toContain('日课单里安灶定在 2027年1月20日，还没到立春，按 2026年看');
  });
  it('坐西的房子：水井不说「宜在西」又「不宜在正西」（书说兑方宜静）', () => {
    jia({ birth: '1990-05-05', nvBirth: '1992-08-08', shan: '酉' });
    render(<Tools id="anzao" />);
    click('看灶位');
    expect(result()).toContain('水井宜在东南、东南偏南，不宜在西边');
    expect(result()).not.toMatch(/水井宜在[^，]*西[、，]/);
  });
});

it('哪年哪月动工：整年逢岁破、三煞的不说成「日子本身多是凶日」；这句只在头一次说，也真的说', async () => {
  jia(TWO);
  render(<Tools id="donggong" />);
  click('看年月');
  await waitFor(() => expect(result()).toContain('每个月为什么这样标'), { timeout: 30000 });
  const t = result();
  const y = (a: string, b: string) => t.slice(t.indexOf(a), b ? t.indexOf(b) : undefined);
  // 2026 丙午年坐子山：岁破、三煞，逐月不再各写一行原因
  expect(y('2026年（丙午年）', '2027年（丁未年）')).toMatch(/整年：不宜动工，逢岁破.*三煞/);
  expect(y('2026年（丙午年）', '2027年（丁未年）')).not.toContain('逐日看');
  // 2027 丁未年整年稍差（年克山家）：日子是被整年那几样拉低的
  expect(y('2027年（丁未年）', '2028年（戊申年）')).toContain('整年那几样让每天都');
  // 2028 没有整年的忌：头一次说「日子本身多是凶日」，之后不重复
  expect(t.split('（日子本身多是凶日）').length).toBe(2);
}, 60000);

it('哪年哪月动工：这一年剩下的月份都不宜时，不接一句「不算大忌」', async () => {
  jia({ shan: '坤' });
  render(<Tools id="donggong" />);
  click('看年月');
  await waitFor(() => expect(result()).toContain('剩下的月份都不宜动工'), { timeout: 30000 });
  expect(result()).toMatch(/剩下的月份都不宜动工阴府太岁（[^）]+）；逐月看没有「平」以上的日子/);
}, 60000);

it('一月还没到立春：动工从上一年看起，眼下这个月在表里', () => {
  at('2027-01-10T10:05');
  jia(TWO);
  render(<Tools id="donggong" />);
  expect((screen.getByLabelText('从哪一年看起') as HTMLInputElement).value).toBe('2026');
});

describe('房子朝向配日子', () => {
  const run = async (ev: string, day: string, time = '') => {
    jia(TWO);
    render(<Tools id="zuoxiang" />);
    fireEvent.change(screen.getByLabelText(/要办的事/), { target: { value: ev } });
    fireEvent.change(document.querySelectorAll('input[type=date]')[1], { target: { value: day } });
    if (time) fireEvent.change(screen.getByLabelText(/^时刻/), { target: { value: time } });
    click('测算');
    await waitFor(() => expect(result()).toContain('好时辰'), { timeout: 30000 });
    return result();
  };
  it('选日子说「酉时也很好」的，这里也说；当天冲妻子的提醒不只藏在展开里', async () => {
    const t = await run('banjia', '2027-01-15');
    const top = t.slice(0, t.indexOf('可以这样用'));
    expect(top).toContain('申时（15–17 点，下午）');
    expect(top).toContain('酉时（17–19 点，傍晚）也很好');
    expect(top).toContain('这天冲妻子（属鼠），当天留意即可');
  }, 60000);
  it('填了时刻，也列出要避开的是哪几个时辰', async () => {
    const t = await run('banjia', '2027-01-15', '09:30');
    expect(t).toContain('你填的时辰');
    expect(t).toMatch(/另有 5 个时辰要避开，原因见下面逐项/);
    expect(t).toMatch(/避开：辰时（7–9 点，早上），和丈夫（属狗）的生肖相冲/);
  }, 60000);
});

describe('修房动土方位、大门与水路', () => {
  it('没有白话解释的凶神也点名，不只说「这里有 1 个凶神」', () => {
    render(<Tools id="xiufang" />);
    fireEvent.change(screen.getByLabelText('哪一年'), { target: { value: '1901' } });
    fireEvent.change(screen.getByRole('combobox', { name: /^要动工的方位/ }), { target: { value: '午' } });
    click('看方位');
    expect(result()).toContain('这里有金神（凶神）'); // 辛丑年金神在寅卯午未子丑
    expect(result()).not.toMatch(/这里有 \d+ 个凶神/);
  });
  it('只有一个方向要留意时，说「这一方」', () => {
    jia({ shan: '乙' });
    render(<Tools id="menshui" />);
    click('看方位');
    expect(result()).toContain('留意东这一方有没有路、河直冲过来');
    expect(result()).toContain('别朝西北排出去。');
  });
});
