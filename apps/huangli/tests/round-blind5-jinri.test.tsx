// @vitest-environment jsdom
/** 盲审第五轮，今日页（w31m、w03m-8、w02m-5、w44m-M0）。资料全是虚构的。 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { animalOf } from '../src/domain/animalOf';
import { goodHours, nightHours, pickWhy } from '../src/domain/goodHours';
import { leafTags } from '../src/domain/plain';
import { say } from '../src/domain/say';
import { chongSay, coupleWay } from '../src/ui/common';
import { cutSay } from '../src/ui/LeadSay';
import { RestTiers } from '../src/ui/AlmanacLeaf';
import { PrepList } from '../src/ui/NextThing';
import { whyDay } from '../src/domain/whyDay';
import { chosenZone, eventWhere, nowClock } from '../src/domain/almanacShared';
import { askList, eventState, isOver, lineItems } from '../src/services/homeLine';
import { dayHere } from '../src/services/picked';
import { see, setup } from './one-voice/kit';
import type { Jia } from '../src/services/jia';

const h = (zhi: string, verdict: string) => ({ zhi, range: '', verdict }) as never;

it('w44m-M0：选日子只选了生肖（存的是单个地支），「其余 85 件」照写属什么，不出 undefined', () => {
  expect([animalOf('寅'), animalOf('丁巳'), animalOf('?酉'), animalOf('')]).toEqual(['虎', '蛇', '鸡', '']);
  localStorage.setItem('huangli.couple', JSON.stringify({ groom: '寅', bride: '巳' }));
  const c = render(<RestTiers wed f={{ date: '2026-12-30' } as never} tiers={{ dinghun: '凶', kaiye: '平', qiyue: '平' } as never} skip={[]} kid={false} note="" />).container, d = c.querySelector('details')!;
  d.open = true; d.dispatchEvent(new Event('toggle'));
  return new Promise((r) => setTimeout(r, 50)).then(() => {
    expect(c.textContent!.replace(/\u2060/g, '')).toContain('新郎属虎、新娘属蛇。'); expect(c.textContent).not.toContain('undefined'); localStorage.clear();
  });
});
describe('w31m', () => {
  it('1：两位都正冲，不再说「家里以你为主的事照常」；只冲另一位的照旧说', () => {
    const jia = { birth: '1992-05-06', nvBirth: '1992-05-06' } as Jia, you = { name: '丈夫', zheng: true }, ta = { name: '妻子', zheng: true };
    const both = coupleWay(chongSay([you, ta], '猴', '今天', ['妻子'], true), jia), one = coupleWay(chongSay([ta], '猴', '今天', ['妻子'], true), jia);
    expect(both).toContain('妻子自己去办的大事另挑'); expect(both).not.toContain('照常'); expect(one).toContain('家里以丈夫为主的事照常');
  });
  it('2、10：宜栏拿空了不写「宜的几件照办」；宜有几十件的不说「几件」', () => {
    expect(leafTags({ huangHei: '黑道', jianchu: '满', yi: [], ji: [] })[0].text).not.toContain('照办');
    expect(leafTags({ huangHei: '黑道', jianchu: '满', yi: Array.from({ length: 12 }, (_, i) => `事${i}`), ji: [] })[0].text).toBe('黑道日、满日：宜的照办');
  });
  it('5、6：推次吉时交代夜里那个大吉太晚；卯时说清早', () => {
    const hs = [h('寅', '大吉'), h('戌', '次吉'), h('亥', '大吉')];
    expect(pickWhy(goodHours(hs, undefined, 18), hs, undefined, 18)).toBe('亥时更好，就是太晚');
    expect(nightHours([h('卯', '大吉')], undefined, 23, true)).toBe('清早 5–7 点大吉');
  });
});
it('w03m-8：理发和别的事写在一句的，钟点只跟着理发说', () => {
  expect(cutSay('今天理发、请客吃饭不错。', '13–15 点')).toBe('今天理发、请客吃饭不错，理发挑 13–15 点。');
  expect(cutSay('今天理发不错。', '13–15 点')).toBe('今天理发不错，挑 13–15 点。');
});
it('w40f-16：协纪补上书名号', () => { expect(say('天乙贵人（协纪：白天的阳贵），宜求人办事、见贵人')).toContain('《协纪》：白天的'); });

describe('w19m、w46m', () => {
  const text = (name: string, event: string, date: string, today: string, brief = false) => render(<PrepList name={name} event={event as never} date={date} today={today} brief={brief} />).container.textContent!.replace(/\u2060/g, '');
  it('首页说「早该办的」，卡上同一个叫法；最后七天也列得出、勾得了（w31m-4）', () => {
    expect(text('搬家', 'banjia', '2027-05-15', '2027-04-30', true)).toMatch(/早该办的还有 3 样没勾/);
    const far = text('搬家', 'banjia', '2027-05-15', '2027-04-30'); expect(far).toContain('早该办的要定做的柜子'); expect(far).not.toContain('现在就能办的');
    expect(text('搬家', 'banjia', '2027-07-15', '2027-04-30')).toContain('现在就能办的');
    expect(text('出远门', 'chuxing', '2027-01-05', '2026-12-30')).toContain('早该办的票、住处订好');
  });
  it('修船当天写「动手前看一眼」，出远门照旧', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-02-20T09:00:00') });
    try { expect(text('造船修船', 'zaochuan', '2027-02-20', '2027-02-20')).toContain('动手前看一眼'); expect(text('出远门', 'chuxing', '2027-02-20', '2027-02-20')).toContain('出门前看一眼'); } finally { vi.useRealTimers(); }
  });
  it('「为什么」里不写「受死」', () => {
    const t = whyDay({ lunarLabel: '冬月廿三', ganzhi: '己卯', jianchu: '平', huangHei: '黑道', ji: ['诸事不宜'], chong: '鸡', smallWhy: { titou: ['受死'] } }, '这天', { titou: '凶' }, { off: true });
    expect(t).toContain('理发：老书说这天不宜'); expect(t).not.toContain('受死');
  });
});

describe('w18m-4：出门、回国的钟点照人在的地方', () => {
  const tz0 = 'Asia/Shanghai';
  const at = (iso: string) => vi.setSystemTime(new Date(iso));
  afterEach(() => { vi.useRealTimers(); localStorage.clear(); process.env.TZ = tz0; });
  it('办事地改成北京：回国照温哥华的日子和钟点，搬家照北京', () => {
    process.env.TZ = 'America/Vancouver'; vi.useFakeTimers({ toFake: ['Date'] }); at('2027-05-08T19:00:00-07:00');
    localStorage.setItem('huangli.where', 'cn'); localStorage.setItem('huangli.where.event.v1', JSON.stringify({ chuxing: 'cn' })); // 以前单选过的也不算
    expect([chosenZone('chuxing'), chosenZone('banjia')]).toEqual([undefined, 'Asia/Shanghai']);
    expect([nowClock().day, nowClock(undefined, 'chuxing').day]).toEqual(['2027-05-09', '2027-05-08']);
    const back = { name: '回国', event: 'chuxing', date: '2027-05-09' };
    expect(dayHere(back, nowClock().day)).toBe('2027-05-10'); // 北京页面上的「明天」
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ chuxing: '2027-05-09' }));
    expect(lineItems('2027-05-09').find((x) => x.event === 'chuxing')?.say).toMatch(/^当地明天/);
    at('2027-05-09T09:30:00-07:00'); expect([nowClock().day, dayHere(back, nowClock().day), isOver(back)]).toEqual(['2027-05-10', '2027-05-10', false]);
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ chuxing: '2027-05-09' }));
    expect(lineItems('2027-05-10').find((x) => x.event === 'chuxing')).toMatchObject({ say: expect.stringMatching(/^当地今天/) }); expect(askList('2027-05-10')).toEqual([]); // 还没走，不问「路上顺利吗」
    expect(eventState('chuxing', '2027-05-10')).toMatchObject({ next: '2027-05-09' });
    at('2027-05-10T09:30:00-07:00'); expect(askList('2027-05-11').map((x) => x.date)).toEqual(['2027-05-09']);
  });
  it('没改办事地的，一字不变', () => { expect(eventWhere('chuxing')).toBeUndefined(); });
});
describe('w20m：读屏', () => {
  beforeAll(setup);
  /** 名字和屏上的字：有字的钮，名字以屏上那几个字开头，语音喊得到。 */
  const seen = (el: Element) => { const c = el.cloneNode(true) as Element; c.querySelectorAll('[aria-hidden=true], .sr').forEach((x) => x.remove()); return c.textContent!.replace(/[\u2060\s›▾×：，。]/g, ''); };
  const odd = (c: HTMLElement) => [...c.querySelectorAll('.today-page :is(button, a, summary)[aria-label]')].filter((b) => /[\u4e00-\u9fff]/.test(seen(b)) && !b.getAttribute('aria-label')!.replace(/[\s：，。]/g, '').startsWith(seen(b))).map((b) => `${seen(b)}｜${b.getAttribute('aria-label')}`);
  it('名字开头就是屏上的字；按「平常办事挑…」「改我家」，焦点跟过去', async () => {
    let bad: string[] = [], hours = '', jia = '', date = '';
    await see('#/today', { member: true, jia: '一家人', tag: 'w20m', act: async (c) => {
      await waitFor(() => expect([...c.querySelectorAll('button')].some((b) => /改我家/.test(b.textContent!)) && c.querySelector('.leaf-hours button') && c.querySelector('.today-often-edit')).toBeTruthy(), { timeout: 20000 });
      const tap = (re: RegExp, box = 'button') => fireEvent.click([...c.querySelectorAll(box)].find((b) => re.test(b.textContent!))!);
      tap(/./, '.leaf-hours button'); hours = document.activeElement!.id;
      tap(/^编辑/); bad = odd(c); date = c.querySelector('.today-date input')!.getAttribute('aria-label')!;
      tap(/改我家/); await waitFor(() => expect(document.activeElement?.closest('.today-jia')).toBeTruthy(), { timeout: 20000 }); jia = document.activeElement!.closest('.today-jia')!.getAttribute('aria-label')!;
    } });
    expect(bad).toEqual([]); expect(hours).toBe('today-hours-h'); expect(jia).toBe('我家'); expect(date).toMatch(/^今天 \d+月\d+日 周.，选择日期$/);
  }, 60000);
});

describe('w23f-1：定在今天、钟点还没到', () => {
  const card = async (at: string) => {
    const { PickThis } = await import('../src/ui/PickedDays');
    process.env.TZ = 'Asia/Shanghai'; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(at));
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ qiyue: '2026-12-30' }));
    const c = render(<PickThis event="qiyue" date="2026-12-30" label="签约" />).container;
    await waitFor(() => expect(c.querySelector('.next-thing')).toBeTruthy(), { timeout: 15000 });
    return c;
  };
  const fin = (c: HTMLElement) => [...c.querySelectorAll('button')].find((b) => /办完了|签完了/.test(b.textContent!))!;
  afterEach(() => { cleanup(); vi.useRealTimers(); localStorage.clear(); });
  it('上午：描边、放在清单下面、写成动作；点错了退得回来', async () => {
    const c = await card('2026-12-30T10:05:00+08:00'), b = fin(c);
    expect([b.className, b.textContent]).toEqual(['', expect.stringMatching(/完了吗？点这里$/)]);
    expect(b.compareDocumentPosition(c.querySelector('.next-thing')!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    fireEvent.click(b); const back = await waitFor(() => { const x = [...c.querySelectorAll('button')].find((v) => /点错了，还没办/.test(v.textContent!)); expect(x).toBeTruthy(); return x!; });
    fireEvent.click(back); await waitFor(() => expect(fin(c).textContent).toMatch(/点这里$/));
    expect(eventState('qiyue', '2026-12-30')).toMatchObject({ next: '2026-12-30', rest: false }); // 撤回后照样定着，挑日子不跳过
  });
  it('钟点过了：照旧是主要那颗', async () => { expect(fin(await card('2026-12-30T21:00:00+08:00')).className).toBe('pick-main'); });
});
describe('w24m-3：方位', () => {
  beforeAll(setup);
  const lore = async (d: string) => (await see(`#/today?d=${d}`, { member: true, tag: `方位${d}`, act: async (c) => { await waitFor(() => expect(c.querySelector('#lore-fang')).toBeTruthy(), { timeout: 20000 }); (c.querySelector('#lore-fang') as HTMLDetailsElement).open = true; } })).el.querySelector('#lore-fang')!.textContent!.replace(/\u2060/g, '');
  it('财神、喜神两边都不宜往的那天，写明出门不挑方向；别的日子照写朝哪走', async () => {
    const none = await lore('2027-01-05'), has = await lore('2027-01-01');
    expect(none).toContain('求财朝哪坐，出门不挑方向'); expect(none).toMatch(/出门不用挑方向：喜神.*这天书上都说不宜往/);
    expect(has).toContain('出门先朝哪走'); expect(has).toMatch(/出门先朝.{2}走几步/); expect(has).not.toContain('不用挑方向');
  }, 60000);
});

describe('w54m：忌日、清明、中元', () => {
  beforeAll(setup);
  const ji = (m: number, d: number) => ({ 'huangli.family.v1': [{ id: 'j', kind: 'ji', name: '爷爷', m, d }] });
  it('3：忌日那天点理发，上香的钟点和今日页同一段，不写死「上午」', async () => {
    const ls = ji(3, 3), hour = /上香、上坟挑 (\d+–\d+) 点/;
    const day = await see('#/today?d=2027-04-09', { member: true, ls, tag: 'w54-今日', act: (c) => waitFor(() => expect(c.textContent!.replace(/\u2060/g, '')).toMatch(hour), { timeout: 20000 }).then(() => {}) });
    const cut = await see('#/pick?e=titou&m=2027-04&d=2027-04-09', { member: true, ls, tag: 'w54-理发', act: (c) => waitFor(() => expect(c.textContent!.replace(/\u2060/g, '')).toMatch(/爷爷的忌日，上香/), { timeout: 20000 }).then(() => {}) });
    expect(hour.exec(cut.txt)?.[1]).toBe(hour.exec(day.txt)![1]); expect(cut.txt).toMatch(/这天是爷爷的忌日，上香、上坟挑 \d+–\d+ 点，要不要换一天？/); expect(cut.txt).not.toMatch(/上午(要|先)上香/);
  }, 60000);
  it('8：忌日碰上清明，两样都写，上坟要带的也列；平常的忌日不写', async () => {
    const { QiDay } = await import('../src/ui/OwnDays');
    const txt = (date: string) => { cleanup(); return render(<QiDay label="爷爷的忌日" date={date} today="2027-03-28" />).container.textContent!.replace(/\u2060/g, ''); };
    const qing = txt('2027-04-05'), dong = txt('2027-12-22'), ping = txt('2027-04-09');
    expect(qing).toContain('这天也是清明，扫墓祭祖、踏青，照习俗当天办就好。'); expect(qing).toMatch(/供桌擦干净.*去上坟的.*鲜花、水果、抹布、手套/);
    expect(dong).toContain('这天也是冬至，拜祖先'); expect(dong).not.toContain('去上坟的'); expect(ping).not.toMatch(/这天也是|去上坟的/);
  });
  it('9、10：中元、清明不接闲话，发出去的也不带；「一年到头」家里用有中元', async () => {
    const { talkOf, pubSay } = await import('../src/domain/talk'), { leafDay } = await import('../src/domain/leafDay'), { leafOf } = await import('../server/almanac'), { roundRows } = await import('../src/services/yearRound');
    for (const [d, s] of [['2027-08-16', '中元：祭祖'], ['2027-04-05', '清明：扫墓祭祖、踏青']]) {
      const x = leafDay(leafOf(d)), t = talkOf(x, undefined);
      expect(t.say.startsWith(`${s}。`)).toBe(true); expect(t.say + pubSay(x) + t.t).not.toMatch(/适合/); expect(t.t).toBe(s);
    }
    localStorage.clear(); expect(roundRows('home', '2027-03-28').find((r) => r.name === '中元')).toMatchObject({ date: '2027-08-16' });
  });
});
