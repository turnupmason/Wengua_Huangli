/** 盲审第六轮 字母 E：今日、我的、人情账、家里日子、这一周。每条照原步骤复现；资料全是虚构的。 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { explainChongSha } from '../src/domain/leafExplain';
import { leadLine } from '../src/domain/todayLead';
import { jielingOf } from '../src/ui/common';
import { weekendBefore } from '../src/domain/familyDays';
import { homeYi } from '../src/domain/homeSay';
import { expecting, lateSay } from '../src/services/jia';
import { isSecretWord } from '../src/domain/secret';
import { homeNow } from '../src/services/digest';
import { addGift } from '../src/services/gifts';
import { heldDates } from '../src/services/homeLine';
import { shopRows } from '../src/services/homePlan';
import { keepDates } from '../src/services/picked';
import { GiftsView } from '../src/ui/GiftsView';
import { leftSpan } from '../src/ui/TodayView';
import { drafts } from '../src/ui/dianji/toolKit';

process.env.TZ = 'Asia/Shanghai';
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
beforeEach(() => { localStorage.clear(); drafts.clear(); vi.useFakeTimers({ toFake: ['Date'] }); at('2026-12-30T10:05'); vi.stubGlobal('fetch', vi.fn(async () => new Response('{}'))); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const text = (el: Element | null = document.body) => el!.textContent!.replace(/[\u2060\u200b\s]/g, '');
const tap = (t: string) => fireEvent.click([...document.querySelectorAll('button')].find((b) => text(b) === t || b.getAttribute('aria-label')?.replace(/[\u2060\u200b]/g, '') === t)!);
const box = (label: string) => [...document.querySelectorAll('label')].find((l) => text(l).startsWith(label))!.querySelector('input')!;

it('人情账：改完一笔旧的，日期、事由回到改之前，不留 2019 年白事（x38m-1）', () => {
  addGift({ who: '阿强', in: true, n: 500, what: '白事', date: '2019-03-18' });
  render(<GiftsView />);
  const now = () => [...document.querySelectorAll('[aria-pressed="true"]')].map(text).join() + [...document.querySelectorAll<HTMLInputElement>('input[type="date"]')].map((x) => x.value).join(), was = now(); expect(was).not.toBe('');
  tap('细看，阿强的'); tap('改2019年3月18日白事'); expect(box('谁').value).toBe('阿强'); expect(now()).not.toBe(was);
  tap('保存'); expect(document.getElementById('gift-said')?.textContent).toContain('改好了：阿强'); tap('＋记一笔'); // 盲审七 y38f-5：改完收起表单，回到那个人
  expect(box('谁').value).toBe(''); expect(now()).toBe(was);
});
it('理发 7–11 点，十点看只剩 9–11 点；没过的、不是今天的原样（x40f-3）', () => {
  expect([leftSpan('7–11 点', 10), leftSpan('7–11 点', 9), leftSpan('7–11 点', 6), leftSpan('7–11 点', 0), leftSpan('13–15 点', 10)]).toEqual(['9–11 点', '9–11 点', '7–11 点', '7–11 点', '13–15 点']);
});
it('家搬完了，放着的另一天不再问；还没搬的照问（x06f-2）', () => {
  at('2027-04-18T09:00');
  localStorage.setItem('huangli.hold.v1', JSON.stringify({ 'banjia|2027-04-25': { n: '搬家', at: '2027-04-18' } }));
  expect(heldDates('2027-04-18').length).toBe(1);
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: ['2027-04-17'] })); localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ 'banjia|2027-04-17': { a: '2027-04-15' } }));
  expect(heldDates('2027-04-18')).toEqual([]);
});
it('日课单上定的店，单子里没勾的那步不写「还没定」（x07m-6）', () => {
  keepDates('pro:c1', [{ name: '开业开张', date: '2027-03-06', shop: '旺角店' }]);
  const [r] = shopRows('2026-12-30');
  expect(r?.shop).toBe('旺角店'); expect(r!.steps.every((s) => s.xs.length > 0)).toBe(true);
});
it('自己生日那天先说怎么过，不用别人的说法（x01f-2）', () => {
  const f = { date: '2027-01-06', ji: ['诸事不宜'] } as never, t = { say: '这天见面顺。', mute: undefined } as never;
  const home = (name: string) => ({ days: [], born: [{ name, date: '2027-01-06' }] }) as never;
  expect(leadLine(t, f, [], { yanke: '凶' } as never, '这天', { home: home('你的生日') })).toMatch(/^这天是你的生日，吃饭聚会照常，摆酒席另挑一天。/);
  expect(leadLine(t, f, [], { yanke: '凶' } as never, '这天', { home: home('外婆的农历生日') })).toMatch(/^这天是外婆的农历生日。/);
});
it('本人不满十八：宜里不列签约、订婚、开业；满了那天起照列（x14f-2）', () => {
  const yi = ['签约交易', '订婚定亲', '开业开张', '理发剃头', '学手艺'];
  const on = (birth: string) => { localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth, single: true })); return homeYi(homeNow('2026-12-30'), '2026-12-30', yi); };
  expect(on('2014-05-10')).toEqual(['理发剃头', '学手艺']); expect(on('2008-12-31')).toEqual(['理发剃头', '学手艺']);
  expect(on('2008-12-30')).toEqual(yi);
});
it('重阳当天上坟、祭祖照习俗办，和清明、中元一样（x16m-2）', () => {
  const on = (e: 'saomu' | 'jisi' | 'qifu', lunarLabel: string) => jielingOf(e, null, { jieqi: '', festival: '', lunarLabel });
  expect(on('saomu', '九月初九')).toBe('重阳'); expect(on('jisi', '九月初九')).toBe('重阳');
  expect(on('qifu', '九月初九')).toBe(''); expect(on('saomu', '九月初十')).toBe('');
});
it('双胞胎没满月：这一周写「照常带，不用管」，不写「正冲」；明年的提前过写年份（x12m-6、9）', async () => {
  const { server } = await import('./round13-M-walk'); server();
  const { weekOfDays } = await import('../src/services/week');
  const jia = { self: '男' as const, birth: '1993-08-12', nvBirth: '1995-05-20', kids: [{ name: '大宝', birth: '2027-03-02' }, { name: '小宝', birth: '2027-03-02' }] };
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...jia }] }));
  const said = (await weekOfDays('2027-03-20', jia)).rows.map((r) => r.chong ?? '').filter((s) => /大宝/.test(s));
  expect(said).toEqual(['冲大宝、小宝，照常带，不用管']);
  expect(weekendBefore('2028-03-02', '2027-03-20', '', () => false)!.say).toContain('选2028年2月26日');
}, 60_000);
it('冲煞那段和首页「平常过日子没影响」一个口径（x31m-10）', () => {
  expect(explainChongSha('猴', '甲申', '北', 2026, '戊寅')).toMatch(/属猴的，大事换一天，平常过日子没影响；/);
});

it('同一天两个人过农历生日，都写上（x13m-1）', () => {
  const f = { date: '2027-02-20', ji: [] } as never, t = { say: '照常过。', mute: false } as never;
  const home = { days: [], born: ['六妹', '舅舅'].map((n) => ({ name: `${n}的农历生日`, date: '2027-02-20' })) } as never;
  expect(leadLine(t, f, [], undefined as never, '这天', { home })).toMatch(/^这天是六妹、舅舅的农历生日。/);
});
it('过了预产期：周数照天数数；算作出生以后不再说胎神，再填预产期照说（x18m-6、11）', () => {
  expect([lateSay(7), lateSay(17)].map((s) => s.slice(0, 7))).toEqual(['满 41 周了', '满 42 周了']); expect(lateSay(3)).not.toMatch(/周了/);
  const j = (birth: string) => ({ pregnant: true, kids: [{ birth }] }) as never;
  expect([expecting(j('2026-12-20'), '2026-12-30'), expecting(j('2027-03-01'), '2026-12-30')]).toEqual([true, true]);
  expect(expecting(j('2026-09-01'), '2026-12-30')).toBe(false); expect(expecting(j('2023-09-01'), '2026-12-30')).toBe(true);
});
it('给老人先备的寿衣、寿材，首页不写名字（x11m-M1、M2）', () => {
  expect([isSecretWord('裁寿衣', 'caishouyi'), isSecretWord('做寿材', 'shoumu'), isSecretWord('裁衣服', 'caiyi')]).toEqual([true, true, false]);
});
