/** @vitest-environment jsdom
 * 盲审第七轮 P（y28f）：同一个生日，手填、「我家」带入、有没有出生地，各推算属相一致，页上写明按哪种算；夏令时半夜退到前一天。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { cnFast, nearLichun } from '../src/services/jia';
import Tools from '../src/ui/dianji/Tools';
import { JiaCard } from '../src/ui/JiaCard';
import { forgetTyped } from '../src/ui/dianji/toolKit';

const bare = (s: string | null | undefined) => (s ?? '').replace(/[\s\u200b\u2060\ufeff]/g, '');
const result = () => bare(document.querySelector('.dj-result')?.textContent), form = () => bare(document.querySelector('.dj-tool form')?.textContent), page = () => bare(document.body.textContent);
const open = (id: string) => { cleanup(); history.replaceState(null, '', `#/tuisuan/${id}`); render(<Tools id={id as Parameters<typeof Tools>[0]['id']} />); };
const box = (t: string, i = 0) => document.querySelectorAll<HTMLInputElement>(`.dj-tool form input[type=${t}]`)[i];
const put = (el: Element, value: string) => fireEvent.change(el, { target: { value } });
const place = (i = 0) => [...document.querySelectorAll<HTMLSelectElement>('.dj-tool form select')].filter((s) => /出生地/.test(s.getAttribute('aria-label') ?? ''))[i];
const press = (name: string | RegExp) => act(async () => { fireEvent.click(screen.getByRole('button', { name })); });
const go = async (s: RegExp) => { await act(async () => { fireEvent.submit(document.querySelector('.dj-tool form')!); }); await waitFor(() => expect(result()).toMatch(s), { timeout: 20000 }); };
const NY = 'America/New_York', home = (j: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...j }] }));

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); forgetTyped();
  Element.prototype.scrollIntoView = vi.fn();
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00'));
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x'), m = /\/api\/knowledge\/data\?p=(.+)$/.exec(decodeURIComponent(String(u)));
    if (m) return Response.json({ path: m[1], text: readFileSync(resolve('../../docs', m[1]), 'utf8') });
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true } as never);
    return Response.json(a.body, { status: a.status });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it('哪几天算挨着立春：1990年立春是2月4日10:14', () => {
  expect(['1990-02-01', '1990-02-03', '1990-02-04', '1990-02-05', '1990-02-06', '1990-07-15', ''].map((d) => nearLichun(d))).toEqual([false, true, true, false, false, false, false]);
});

it('本命：手填不选出生地属蛇，选了纽约属马；「我家」带进来的、手填同一天的都一样，页上写明北京时间', async () => {
  open('benming'); await waitFor(() => expect(box('date')).toBeTruthy());
  put(box('date'), '1990-02-05'); expect(place()).toBeUndefined();
  put(box('date'), '1990-02-03'); expect(form()).toContain('生日挨着立春：不在大陆出生的，填上时刻和出生地');
  await go(/2027年：你/); expect(result()).toContain('属蛇'); expect(result()).not.toContain('按北京时间');
  put(box('time'), '22:00'); put(place(), NY); put(document.querySelector('.dj-tool form input[inputmode=numeric]')!, '2026');
  await go(/2026年是你的本命年/); expect(result()).toContain('按北京时间2月4日11:00，属马（出生地：美国东部、加拿大多伦多；'); expect(page()).toContain('1990年2月3日22:00生（北京时间2月4日11:00，属马），看2026年');
  forgetTyped(); home({ single: true, birth: '1990-02-03', time: '22:00', tz: NY });
  open('benming'); await waitFor(() => expect(box('date')).toBeTruthy());
  put(document.querySelector('.dj-tool form input[inputmode=numeric]')!, '2026'); await go(/本命年/); const mine = result();
  put(box('date'), '1990-02-05'); put(box('date'), '1990-02-03'); expect(place().value).toBe(NY); // 改掉再手填同一天
  await go(/2026年是你的本命年/); expect(result()).toBe(mine);
}, 90000);

it('文昌：同一个生日，手填选了出生地和「我家」带进来的一样，和不选的不同，页上写明', async () => {
  open('wenchang'); put(box('date'), '1990-02-03'); await go(/文昌位：正西/); expect(result()).not.toContain('按北京时间');
  put(box('time'), '22:00'); put(place(), NY); await go(/文昌位：西北偏北/); expect(result()).toContain('按北京时间2月4日11:00，属马');
  forgetTyped(); home({ single: true, birth: '1990-02-03', time: '22:00', tz: NY });
  open('wenchang'); await go(/文昌位：西北偏北/); expect(result()).toContain('按北京时间2月4日11:00，属马');
}, 90000);

it('起名仍照当地钟点排；知道在海外出生的，写明合婚按北京时间排出来是什么，和合婚页上的八字一字不差', async () => {
  const name = async () => { open('qiming'); await screen.findByLabelText(/男孩还是女孩/); put(document.querySelector('.dj-tool form input[placeholder*=欧阳]')!, '林'); put(screen.getByLabelText(/男孩还是女孩/), '女'); put(box('date'), '1990-02-03'); put(box('time'), '22:00'); await go(/己巳丁丑己亥乙亥/); return result(); };
  const plain = await name(); expect(plain).not.toContain('庚午戊寅庚子壬午'); expect(plain).toContain('这里照出生当地的钟点排，不换成北京时间');
  forgetTyped(); home({ single: true, birth: '1990-02-03', time: '22:00', tz: NY });
  const told = await name(); expect(told).toContain('八字合婚换成北京时间（2月4日11:00）排，是「庚午戊寅庚子壬午」');
  const cut = (s: string) => s.replace(/在国外出生的，这里照当地钟点排.*?两处会不一样。/, '').replace(/这里照出生当地的钟点排.*?两处可能不一样。/, ''); expect(cut(told)).toBe(cut(plain)); // 名字、五行一字不变
  forgetTyped(); localStorage.clear(); open('hehun'); await press('准备结婚'); put(box('date', 0), '1988-07-15'); put(box('date', 1), '1990-02-03'); put(box('time', 1), '22:00'); put(place(1), NY);
  await go(/女方八字：年柱「庚午」、月柱「戊寅」、日柱「庚子」、时柱「壬午」/);
}, 90000);

it('夏令时：半夜出生的减一小时写出前一天，一点就改日期和时刻，不叫人减第二次；拨钟那天按几点分', async () => {
  expect([['1988-04-17', '00:30'], ['1988-04-17', '03:30'], ['1988-09-11', '00:30'], ['1988-09-11', '12:00']].map(([d, t]) => cnFast(d, t))).toEqual([false, true, true, false]);
  for (const id of ['hehun', 'qiming', 'guansha']) {
    forgetTyped(); open(id); await waitFor(() => expect(box('date')).toBeTruthy()); put(box('date'), '1988-07-15'); put(box('time'), '23:40'); expect(form()).toContain('就是7月15日22:40。');
    put(box('time'), '00:30'); expect(form()).toContain('就是前一天，7月14日23:30。');
    await press(/改成/); expect([box('date').value, box('time').value]).toEqual(['1988-07-14', '23:30']); expect(form()).toContain('已经减掉'); expect(form()).not.toContain('要减一小时');
  }
  // 「我家」是夫妻的，退了日期还是已结婚
  forgetTyped(); home({ birth: '1988-07-15', time: '00:30', nvBirth: '1992-11-20' }); open('hehun'); await waitFor(() => expect(box('date')?.value).toBe('1988-07-15')); await press(/改成/);
  expect(screen.getByRole('button', { name: '已结婚' }).getAttribute('aria-pressed')).toBe('true');
}, 60000);

it('「我家」出生时刻只说一次谁用得上；2月3日生的直接摆出时刻和出生地', () => {
  render(<JiaCard event="banjia" />); if (!document.querySelector('input[type=date]')) fireEvent.click(screen.getAllByRole('button')[0]);
  const birth = document.querySelector<HTMLInputElement>('input[type=date]')!; put(birth, '1990-07-15');
  expect(page()).toContain('不在大陆出生、立春那天出生、想看八字合婚的才用得上'); expect(page()).not.toContain('其他日子出生的不用填'); expect(page()).not.toContain('生日挨着立春');
  put(birth, '1990-02-03'); expect(page()).toContain('生日挨着立春');
});

it('过完的年份不劝人挑日子；神诞只有一个日子的不写两遍', async () => {
  open('benming'); await waitFor(() => expect(box('date')).toBeTruthy()); put(box('date'), '1988-07-15'); put(document.querySelector('.dj-tool form input[inputmode=numeric]')!, '2024');
  await go(/2024年已经过完了/); expect(result()).not.toMatch(/想结婚的|避开上面列的日子/);
  open('shendan'); await press('孔子'); await waitFor(() => expect(result()).toContain('孔子圣诞'), { timeout: 20000 });
  const card = bare(document.querySelector('.dj-ans')?.textContent);
  expect(card.split('2027年12月1日').length).toBe(2); expect(card.split('孔子圣诞').length).toBe(2); expect(card).toContain('农历冬月初四');
}, 60000);

it('佛诞不说「不用吃素」；药师佛九月三十今年没有，给月底廿九是哪天（y54f-2、5）', async () => {
  history.replaceState(null, '', '#/tuisuan/shendan?d=2027-05-13'); cleanup(); render(<Tools id="shendan" />);
  await waitFor(() => expect(result()).toContain('逢神佛圣诞、成道，这天也可以吃素'), { timeout: 20000 }); expect(result()).not.toContain('不用吃素');
  vi.setSystemTime(new Date('2027-05-10T07:00:00+08:00')); forgetTyped(); open('shendan'); await press('找神佛'); put(document.querySelector('.dj-tool form input:not([type=date])')!, '药师佛');
  await go(/药师佛：2027年10月28日/); expect(result()).toContain('九月廿九'); expect(result()).toContain('这年九月没有三十：在家拜可以按月底廿九'); await waitFor(() => expect(bare(document.querySelector('.dj-share button')?.textContent)).toBe('前一晚提醒我'), { timeout: 20000 });
}, 60000);
