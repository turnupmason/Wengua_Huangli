/** 盲审第六轮 字母 E2：今日、我的、家里的日子、这一周、设置。资料全是虚构的。 */
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { avoidSay, goSay, tripLine } from '../src/domain/drive';
import { goodHours } from '../src/domain/goodHours';
import { careOf } from '../src/domain/familyDays';
import { addFamily } from '../src/services/family';
import { exportAll, readKeepFile, takeBack } from '../src/services/keep';
import { addPicked } from '../src/services/picked';
import { weekOwn } from '../src/services/week';
import { App } from '../src/ui/App';
import { FamilyDays } from '../src/ui/FamilyDays';
import { JiaCard } from '../src/ui/JiaCard';
import { BabyDays } from '../src/ui/NextThing';

vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T10:05:00+08:00') });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); vi.stubGlobal('scrollTo', () => {});
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('offline'))));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); location.hash = ''; });
const text = (el: Element | null = document.body) => el!.textContent!.replace(/[\u2060\u200b\u00a0\s]/g, '');
const btn = (t: string) => [...document.querySelectorAll('button')].find((b) => text(b) === t)!;

it('出车：出远门是凶的那天，三处同一句；他走的那段标凶，头一句就说（x25f-3、4）', () => {
  expect(goSay('10:30', '', '', true, '', true)).toContain('常跑的照常走');
  expect(tripLine('10:30', '', { s: '', road: 'bad' })).toBe('10 点半走，常跑的照常走');
  expect(tripLine('10:30', '15–17 点', { s: '', road: 'bad' }, '9–11 点')).toBe('10 点半走，这段钟点书上算凶，慢一点，15–17 点歇');
  expect(avoidSay('15–17 点', '', '10:30', '9–11 点')).toContain('你 10 点半走，这段钟点书上算凶');
  expect(avoidSay('15–17 点', '', '10:30')).not.toContain('算凶');
});

it('大凶的钟点冲到家里人，「最要避开」里照列（x52f-Z8）', () => {
  const h = (zhi: string, range: string, verdict: string) => ({ zhi, range, verdict }) as never;
  const all = [h('申', '15–17', '大凶'), h('酉', '17–19', '大凶')];
  expect(goodHours(all).w).toBe('15–19 点');
  expect(goodHours(all, new Set(['申'])).w).toBe('15–19 点');
  expect(goodHours(all, undefined, 17).w).toBe('17–19 点');
});

it('自己的生日不叫自己打电话（x30f-11）', () => {
  expect(careOf({ birth: true, title: '我自己的生日' })).toEqual(['老习俗：吃碗长寿面']);
  expect(careOf({ birth: true, title: '外婆的生日', date: '2027-03-01' })[0]).toContain('打个电话');
});

it('发给家人：「我自己」要先写家里人怎么叫；没勾的说有几个（x30f-1、2）', async () => {
  addFamily([{ kind: 'birth', name: '我自己', m: 1, d: 8 }, ...['大哥', '二姐', '外孙', '小姨', '舅舅'].map((name, i) => ({ kind: 'birth' as const, name, m: i + 2, d: 9 }))]);
  render(<FamilyDays />);
  fireEvent.click(btn('发给家人'));
  expect(text()).toContain('勾了5个，还有1个没勾');
  expect(document.querySelector('[aria-label="我自己，家里人怎么叫"]')).not.toBeNull();
  expect(document.querySelector('[aria-label="大哥，家里人怎么叫"]')).toBeNull();
});

it('换手机放进来的日子，记下哪天放进来的，先办的几样照样提醒（x22m-3）', () => {
  addPicked('banjia', '2027-04-17');
  const file = readKeepFile(exportAll());
  localStorage.clear();
  takeBack(file as never);
  expect(JSON.parse(localStorage.getItem('huangli.picked.info.v1') ?? '{}')['banjia|2027-04-17']?.a).toBe('2026-12-30');
});

it('选日子和丧事单里定的同一场出殡，这一周只列一行（x51m-10）', () => {
  addPicked('chubin', '2027-01-02');
  localStorage.setItem('huangli.kept.v1', JSON.stringify({ 单子: [{ name: '出殡', date: '2027-01-02', sang: true }] }));
  expect(weekOwn('2026-12-30', {}).filter((x) => x.date === '2027-01-02').length).toBe(1);
});

const due = (birth: string) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1992-05-01', nvBirth: '1994-03-02', lead: '丈夫', self: '男', pregnant: true, kids: [{ name: '宝宝', birth }] }] }));
const jiaNow = () => JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets[0];
it('去掉「家有孕妇」，预产期一起收走，到日子不当成出生（x56m-1）', () => {
  due('2027-09-10');
  render(<JiaCard />);
  const open = [...document.querySelectorAll('button, summary')].find((b) => /改|我家/.test(b.textContent ?? '')) as HTMLElement | undefined;
  if (!document.querySelector('input[name=pregnant]')) fireEvent.click(open!);
  fireEvent.click(document.querySelector('input[name=pregnant]')!);
  expect(text()).toContain('预产期也一起收走了');
  fireEvent.click([...document.querySelectorAll('button')].find((b) => /^(保存|存)/.test(text(b)))!);
  expect(jiaNow().pregnant).toBeUndefined();
  expect(jiaNow().kids).toBeUndefined();
});
it('生日两栏都空着，一次都标出来', () => {
  render(<FamilyDays />);
  fireEvent.click([...document.querySelectorAll('button')].find((b) => /记一个日子/.test(text(b)))!);
  fireEvent.click([...document.querySelectorAll('button')].find((b) => /^(记下|记好|存)/.test(text(b)))!);
  expect(text()).toContain('写一下是谁');
  expect(text()).toContain('选一下农历几月初几');
});
it('过了预产期没留住的，点「不用再提了」就收走（x56m-2）', () => {
  due('2026-12-20');
  render(<BabyDays today="2026-12-30" />);
  expect(text()).not.toMatch(/恭喜|出生。/);
  fireEvent.click(btn('不用再提了'));
  expect(text()).toBe('');
  expect(jiaNow().kids).toBeUndefined();
  expect(jiaNow().pregnant).toBeUndefined();
});

it('从今日点进选日子有「返回」；设置里换时区以后面板还开着', async () => {
  location.hash = '#/today';
  const r = render(<App />);
  const brand = () => text(r.container.querySelector('.app-brand'));
  await waitFor(() => expect(r.container.querySelector('.today-main')).toBeTruthy(), { timeout: 15000 });
  expect(brand()).not.toContain('返回');
  await act(async () => { location.hash = '#/pick?e=chuxing&m=2026-12&d=2026-12-30'; });
  await waitFor(() => expect(brand()).toContain('返回'));
  cleanup();
  location.hash = `#/today?d=2026-12-30&gz=${encodeURIComponent('今天就是戊寅日')}`;
  const c = render(<App />);
  await waitFor(() => expect(text(c.container.querySelector('.today-note'))).toContain('书里的干支日，今天就是戊寅日。'));
  expect(text(c.container.querySelector('.today-note'))).toContain('回书里');
  cleanup();
  sessionStorage.setItem('huangli.setopen', '1');
  location.hash = '#/today';
  const b = render(<App />);
  expect(b.container.querySelector('.app-fs-menu')).not.toBeNull();
  expect(sessionStorage.getItem('huangli.setopen')).toBeNull();
  await waitFor(() => expect(b.container.querySelector('.today-main')).toBeTruthy(), { timeout: 15000 });
  await act(async () => { await new Promise((r) => setTimeout(r, 300)); }); // 会员状态那一问收了尾再拆
}, 60_000);
