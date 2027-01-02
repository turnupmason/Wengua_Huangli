/** 第二十五组（r24j、r31j）：两位 30 天走查留下的问题。资料全是虚构的。 */
import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { see, settle, setup } from './one-voice/kit';
import { goodOf, haoOf, keepHao, yueIcs, yueTitle, type YueMonth } from '../src/services/yue';
process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const Z = (s?: string | null) => (s ?? '').replace(/[\u2060\u200b\u00a0\s]/g, '');
const at = (t: string, ls: Record<string, unknown> = {}) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v)); };
const ME = { cur: 0, sets: [{ name: '我', birth: '1998-01-15', single: true }] };

describe('每月一条的日子，点开还是那几天（r24j-1）', () => {
  it('网址里带的日子：认得真有的，别的不认', () => {
    expect(haoOf('#/yue?m=2027-01&sx=丑&hao=14.23.11&from=cal', '2027-01')).toEqual(['2027-01-11', '2027-01-14', '2027-01-23']);
    for (const h of ['&hao=', '&hao=0.32', '&hao=1998-01-15', '&hao=<b>', '']) expect(haoOf(`#/yue?m=2027-01${h}&from=cal`, '2027-01')).toEqual([]);
    expect(haoOf('#/yue?m=2027-02&hao=30.14&from=cal', '2027-02')).toEqual(['2027-02-14']);
  });
  it('没过的照列，过了的提一句，都过了的换成这个月剩下的', async () => {
    const m = { ym: '2027-01', chong: [], good: ['2027-01-24'], fests: [], own: [] } as YueMonth, hao = ['2027-01-11', '2027-01-14'];
    expect((await keepHao(m, hao, '2027-01-01', false)).good).toEqual(hao);
    expect(await keepHao(m, hao, '2027-01-12', false)).toMatchObject({ good: ['2027-01-14'], was: '日历上写的 11日过了，还剩：' });
    expect(await keepHao(m, hao, '2027-01-20', false)).toMatchObject({ good: ['2027-01-24'], was: '日历上写的 11、14日过了，这个月还有：' });
  });
  it('填着生日放的，资料清空后点开，列的就是标题写的那几天；一样不带生日', async () => {
    at('2026-12-24T20:10', { 'huangli.jia.v2': ME });
    const xs = await yueIcs('丑');
    localStorage.clear(); sessionStorage.clear();
    let n = 0;
    for (const x of xs.slice(0, 3)) {
      expect(x.url).not.toMatch(/1998|0115/);
      const hao = haoOf(x.url!, x.date.slice(0, 7)); n += hao.length;
      at(`${x.date}T20:05`);
      const p = await see(x.url!.slice(x.url!.indexOf('#')), { member: false, tag: `yue${x.date}`, act: settle } as never); await settle(p.el);
      const t = Z(p.el.textContent);
      if (hao.length) for (const d of hao) expect(t, x.title).toMatch(new RegExp(`${Number(d.slice(5, 7))}月${Number(d.slice(8))}日周.\\d+–`));
      else { expect(x.title).toContain('没有特别好的日子，要办事的，按那件事单独挑'); expect(t).toContain('这个月没有特别突出的日子'); }
      cleanup();
    }
    expect(n).toBeGreaterThan(2);
    // 清空后按通用看，这几天首页也不唱反调
    const all = xs.flatMap((x) => haoOf(x.url!, x.date.slice(0, 7)));
    at('2026-12-24T20:10'); const ok = await goodOf(all);
    expect(all.filter((d) => !ok!.has(d))).toEqual([]);
  }, 200_000);
  it('没有突出日子的月份，标题直说（r24j-4）', () => {
    const m = { ym: '2027-03', chong: ['2027-03-05'], good: [], fests: [], own: [] } as YueMonth;
    for (const ym of ['2027-03', '2027-04', '2027-05']) expect(yueTitle({ ...m, ym })).toMatch(/没有特别好的日子，要办事的，按那件事单独挑$/);
    expect(yueTitle({ ...m, own: [{ date: '2027-03-01', name: '入职', mine: true }] })).toMatch(/没有特别好的日子，要办事的，按那件事单独挑$/);
  });
});

describe('放过「每月一条」的，再定一件时请他再加一次（r24j-2）', () => {
  const PICK = { 'huangli.picked.v1': { qiyue: ['2027-02-05'] }, 'huangli.jia.v2': ME }, C = (picks: string[], to = '2027-12') => ({ 'huangli.yuecal.v1': { z: '丑', who: '你', to, picks } });
  const card = async (ls: object, d = '2027-02-05', tag = '') => { const p = await see(`#/pick?e=qiyue&m=${d.slice(0, 7)}&d=${d}`, { member: true, tag: `again${tag}`, ls: { ...PICK, ...ls }, act: settle } as never); return Z(p.face.join('')); };
  it('没放过的不说；放过、还没带上的说；带上了、放到的月份不够的不说', async () => {
    at('2027-01-10T12:00');
    expect(await card({}, undefined, 'a')).not.toContain('每月1号那条'); cleanup();
    expect(await card(C(['签约|2027-02-05']), undefined, 'b')).not.toContain('每月1号那条'); cleanup();
    expect(await card(C([], '2027-01'), undefined, 'c')).not.toContain('每月1号那条'); cleanup();
    expect(await card(C([]), undefined, 'd')).toContain('每月1号那条还没写上这件把每月那条换新›');
  }, 120_000);
  it('放好就记下放到哪个月、带了哪几件', async () => {
    at('2027-01-10T12:00', { ...PICK, ...C([]) });
    const { yueLacks, putYueCal, readYueCal, openDates, dayKey } = await import('../src/services/homeLine');
    expect(yueLacks('2027-02-05', '2027-01-10')?.z).toBe('丑');
    putYueCal({ z: '丑', who: '你', to: '2028-01', picks: openDates('2027-01-10').map(dayKey) });
    expect(readYueCal()!.picks).toEqual(['签约|2027-02-05']); expect(yueLacks('2027-02-05', '2027-01-10')).toBeUndefined();
    localStorage.setItem('huangli.yuecal.v1', '{"z":"<x>","to":"2028-01"}'); expect(readYueCal()).toBeUndefined();
  });
});

it('记过辞职的，入职也不写在首页、锁屏、每月标题上；锁屏开关打开就写全（r24j-6）', async () => {
  const { isSecret, offLock } = await import('../src/domain/secret');
  const own = { 'huangli.picked.v1': { shangren: ['2027-02-01'] } }, quit = { 'huangli.picked.v1': { shangren: ['2027-01-05', '2027-02-01'] }, 'huangli.picked.info.v1': { 'shangren|2027-01-05': { n: '辞职' } }, 'huangli.after.v1': { '辞职|2027-01-05': 'good' } };
  at('2027-01-08T12:00', own); expect([isSecret('入职', 'shangren'), offLock('入职', 'shangren')]).toEqual([false, false]);
  at('2027-01-08T12:00', quit); expect([isSecret('入职', 'shangren'), offLock('入职', 'shangren'), isSecret('签约', 'qiyue')]).toEqual([true, true, false]);
  const p = await see('#/today', { member: true, tag: 'quit', ls: { ...quit, 'huangli.jia.v2': { cur: 0, sets: [{ name: '我', birth: '1998-06-15', single: true }] } }, act: settle } as never);
  const face = Z(p.face.join(''));
  expect(face).toContain('你记下的事还有24天'); expect(face).not.toMatch(/入职还有/);
}, 60_000);

it('App 里小组件的资料存到第 90 天：一天不缺，冲他的日子不劝大事，四十天以外的忌日不劝请客；每月初一也带上，用完了还写得出农历（r31j-1）', async () => {
  const JI = { 'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '爷爷', m: 1, d: 24 }] }; // 2027 年是 3月1日
  at('2026-12-24T08:00', { 'huangli.jia.v2': { cur: 0, sets: [{ birth: '1997-06-18', single: true, name: '我' }] }, ...JI });
  vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
  try {
    const [{ myDigest }, { myTalks, farTalks, taiOf }, { widgetJson }, { homeAll }, { moonDays }] = await Promise.all([import('../src/services/digest'), import('../src/services/talk'), import('../src/services/remind'), import('../src/services/homePlan'), import('../src/domain/lunarNext')]);
    const T = '2026-12-24', near = await myDigest(true), home = homeAll(T, { birth: '1997-06-18', single: true, name: '我' });
    const far = await farTalks(home.flatMap((h) => (h.sang ? [{ name: h.title, date: h.date, sang: true as const }] : [])));
    expect([near.length, far.days.length]).toEqual([35, 55]);
    const json = widgetJson([...near, ...far.days], T, home, taiOf({}), undefined, [...await myTalks(near), ...far.talks], undefined, moonDays('2026-11-24', (_m, d) => d === 1));
    const w = JSON.parse(json) as { days: { d: string; w: string; t: string; yi: string[]; e?: string; p?: true }[]; moons: { d: string; name: string }[] };
    expect(json.length).toBeLessThan(60_000);
    expect(w.days.map((x) => x.d)).toEqual(Array.from({ length: 90 }, (_, i) => new Date(Date.parse(`${T}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10)));
    const on = (d: string) => w.days.find((x) => x.d === d)!;
    for (const d of ['2027-01-28', '2027-02-09', '2027-02-21', '2027-03-05', '2027-03-17']) { expect(on(d).t, d).toBe('冲你，大事另挑'); expect(on(d).yi.join(), d).not.toMatch(/搬家|签约|开业|宴客|装修|出行/); }
    expect(on('2027-03-01').t).toMatch(/爷爷|忌日/); expect(on('2027-03-01').yi.join()).not.toMatch(/宴客|订婚|嫁/);
    expect([on('2026-12-25').e, on('2026-12-25').p, on('2027-02-06').e, on('2027-02-06').p, on('2027-01-05').p]).toEqual(['圣诞节', true, '春节', true, undefined]);
    // 系统自带的农历把这一天算成 2月7日，所以由这里给
    expect(w.moons.find((x) => x.name === '正月')?.d).toBe('2027-02-06');
  } finally { vi.unstubAllGlobals(); }
}, 120_000);
it('服务器只认 35 天、90 天两种；点桌面上的节日到节日图，网页和小组件写的是同一个地址', async () => {
  const { feedAnswer } = await import('../server/ical'), n = (q: string) => JSON.parse(feedAnswer('/api/almanac/digest', new URLSearchParams(`d=2026-12-24${q}`), new Date('2026-12-24T00:00:00Z'))!.body).days.length;
  expect([n(''), n('&n=90'), n('&n=4000')]).toEqual([35, 90, 35]);
  expect(readFileSync('worker/index.ts', 'utf8')).toContain("['d', 'n', 'on'"); // 边缘缓存的键少了它，90 天的会拿到 35 天的
  expect(readFileSync('ios/App/HuangliWidget/Almanac.swift', 'utf8')).toContain('"#/today?pic=1"');
  expect(readFileSync('src/ui/TodayView.tsx', 'utf8')).toContain('[?&]pic=1');
}, 120_000);
