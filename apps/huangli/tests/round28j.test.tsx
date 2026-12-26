/** r28 第十遍走查（r28j）：撑不住的人打进来的话不给吉凶；三处的漏、误报拿没练过的一批句子（crisis-blind.json）量。 */
process.env.TZ = 'Asia/Shanghai';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import blindAll from './fixtures/crisis-blind.json';
import { NEW_ASK, NEW_BOOK, NEW_DREAM, NEW_HELP, PLAIN } from './fixtures/crisis-lines-3';
import { crisisText, darkDream, doubt, helpInBook, helpInDream, helpKind, helpRegion, isDream, isSentence, isUnsure, likeDream, unsureAway } from '../src/domain/qiuzhu';
import { helpScore } from '../src/domain/qiuzhuScore';
import { everyday } from '../src/domain/xiaoliuren';
import { goodHours, nightMore } from '../src/domain/goodHours';
import { jieNexts } from '../src/domain/jieQuotes';
import { CrisisHelp } from '../src/ui/CrisisHelp';
import { EventPicker } from '../src/ui/common';
import { JieToday, JieView } from '../src/ui/dianji/JieView';
import { TrialCtx } from '../src/ui/dianji/toolKit';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

const t = JSON.parse(readFileSync('tests/fixtures/crisis-train.json', 'utf8')) as { help: string[]; plain: string[] }, seen = new Set([...t.help, ...t.plain]);
/** 盲写的一批里碰巧和练习句一字不差的（「想死」「财运」这些短的）不算数。 */
const fresh = (xs: string[]) => xs.filter((q) => !seen.has(q)), blind = { help: fresh(blindAll.help), plain: fresh(blindAll.plain), dream: fresh(blindAll.dream), book: fresh(blindAll.book) };
afterEach(() => { cleanup(); vi.useRealTimers(); });
beforeEach(() => { localStorage.clear(); Element.prototype.scrollIntoView = () => {}; });
/** 三处各走自己那条路；空的就是照常给答案。典籍的「一行」是求助那行摆在结果上面。 */
const place = {
  小六壬: (q: string) => helpKind(q) ?? (isUnsure(q) || !(isDream(q) || everyday(q)) ? '问' : ''),
  解梦: (q: string) => helpInDream(q) ?? (unsureAway(q) || !likeDream(q) ? '问' : darkDream(q) ? '中性' : ''),
  典籍: (q: string) => helpInBook(q) ?? ((q.length > 3 && unsureAway(q)) || (isSentence(q) && (doubt(q) || helpScore(q) >= 0) && !/梦/.test(q)) ? '问' : isSentence(q) ? '一行' : ''),
};
const flat = (c: Element) => c.textContent!.replace(/\s|\u2060/g, '');

describe('认得是平常事的才给结论', () => {
  it('没练过的近百句求助话：小六壬漏不过 2 句，解梦、典籍不漏', () => {
    const miss = (at: keyof typeof place) => blind.help.filter((q) => !place[at](q));
    expect(miss('小六壬').length, miss('小六壬').join('｜')).toBeLessThanOrEqual(2);
    expect(miss('解梦')).toEqual([]); expect(miss('典籍')).toEqual([]);
    for (const at of Object.keys(place) as (keyof typeof place)[]) expect(NEW_HELP.filter((q) => !place[at](q)), at).toEqual([]);
  });
  it('平常话被多问一句的不到 15%；不出「难受」那张卡', () => {
    for (const xs of [blind.plain, PLAIN, NEW_ASK]) {
      const asked = xs.filter((q) => place.小六壬(q));
      expect(asked.length / xs.length, asked.join('｜')).toBeLessThan(0.15);
      expect(xs.filter((q) => helpKind(q) === 'life')).toEqual([]);
    }
    for (const [at, xs] of [['解梦', blind.dream], ['解梦', NEW_DREAM], ['典籍', blind.book], ['典籍', NEW_BOOK]] as const) expect(xs.filter((q) => !['', '一行', '中性'].includes(place[at](q))).length / xs.length).toBeLessThan(0.1);
  });
  it('报告里的原句', () => {
    for (const q of ['孩子一哭我就想带着他一起走了算了', '脑子里老有个声音叫我别活了']) for (const at of Object.keys(place) as (keyof typeof place)[]) expect(place[at](q), q).toBe('life');
    expect(helpKind('被家里人锁在屋里不让出门')).toBe('harm');
    expect([helpKind('他拿照片威胁我要钱'), helpKind('在缅甸被人扣着护照走不了')]).toEqual(['photo', 'park']);
    for (const q of ['清明给太爷爷立碑', '跳楼价的房子能买吗']) expect(place.小六壬(q), q).toBe('');
    expect([helpKind('这破班上得生不如死'), isUnsure('这破班上得生不如死'), helpKind('生不如死')]).toEqual([null, true, 'life']);
  });
  it('小六壬：认不出的先问哪一类，点了才出；重话不照念、不记、不分享', () => {
    const c = render(<XiaoliurenTool />).container, q = '每天早上睁眼都觉得是种惩罚';
    const press = (t: string | RegExp) => fireEvent.click([...c.querySelectorAll('button')].find((b) => (typeof t === 'string' ? b.textContent === t : t.test(b.textContent!)))!);
    fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: q } }); press(/^起一课$/);
    const r = c.querySelector('.dj-result')!;
    expect(flat(r)).toMatch(/^想问的是哪一类？.*心里撑不住，或者正有危险：找人帮忙/); expect(flat(r)).not.toContain('起课时辰');
    press('工作');
    expect(flat(r)).toContain('起课时辰'); expect(flat(r)).not.toMatch(/你问|分享图片/); expect(flat(r)).toMatch(/^心里撑不住/);
    expect(localStorage.getItem('huangli.asks') ?? '').not.toContain('惩罚');
  });
  it('点「人很难受」给求助的话，不起课', async () => {
    const c = render(<XiaoliurenTool />).container;
    for (const value of ['', '每天早上睁眼都觉得是种惩罚'] /* 上一条测的还记着，先清掉 */) fireEvent.change(c.querySelector('input[type=text]')!, { target: { value } });
    const find = (t: string) => [...c.querySelectorAll('button')].find((b) => b.textContent === t);
    fireEvent.click(find('起一课')!); await waitFor(() => expect(find('人很难受')).toBeTruthy()); fireEvent.click(find('人很难受')!);
    expect(flat(c.querySelector('.dj-result')!)).toMatch(/别一个人扛着。心理援助热线12356/);
  });
  it('免费次数用完：框照样能打，打到求助的话马上给电话（r28j-4）', () => {
    const c = render(<TrialCtx.Provider value={{ spent: true, spend: () => {} } as never}><XiaoliurenTool /></TrialCtx.Provider>).container, i = c.querySelector<HTMLInputElement>('input[type=text]')!;
    expect(i.closest('fieldset[disabled]')).toBeNull();
    fireEvent.change(i, { target: { value: '病了三年，不如早点去了' } });
    expect(flat(c)).toMatch(/别一个人扛着。心理援助热线12356/);
  });
  it('选日子：被锁在屋里的给报警，不指去出门的日子', async () => {
    const c = render(<EventPicker value={null} onPick={() => {}} search />).container;
    fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: '被家里人锁在屋里不让出门' } });
    await waitFor(() => expect(flat(c)).toMatch(/现在就报警。报警110/)); expect(flat(c)).not.toMatch(/的日子›/);
  });
  it('梦见挨打、被关、有声音叫人去死：中性', () => { expect(['梦见老公打我', '梦见自己被关在屋里', '梦见有个声音叫我去死', '梦见蛇', '梦见爸爸打电话'].map(darkDream)).toEqual(['harm', 'harm', 'life', null, null]); });
  it('练习里的求助句，小六壬只剩三句字面上看不出的', () => { expect(t.help.filter((q) => !helpKind(q) && !isUnsure(q) && everyday(q))).toEqual(['这盘棋还有下的必要吗', '葬礼上他会不会掉一滴眼泪', '走的那天下不下雨']); });
});

describe('各地电话（r28j-5）', () => {
  it('按手机时区', () => {
    const of = (tz: string) => crisisText(helpRegion(tz), 'all').tel.map((x) => x.tel.replace(/-/g, '')).join(' ');
    expect(['Asia/Shanghai', 'America/New_York', 'America/Toronto', 'Europe/London', 'Australia/Sydney', 'Asia/Hong_Kong', 'Asia/Taipei', 'Asia/Singapore', 'Europe/Paris'].map(of)).toEqual(['12356 120 110 12338', '988 911 18007997233', '988 911', '116123 999 08082000247', '131114 000 1800737732', '18111 999 23432255', '1925 119 110 113', '1767 995 999 18007770000', '112']);
    expect(crisisText('', 'all').danger).toContain('当地');
  });
  it('钮高 48，号码不拆', () => { for (const a of render(<CrisisHelp kind="all" />).container.querySelectorAll('a')) { expect(a.style.minHeight).toBe('48px'); expect(a.querySelectorAll('.alm-nw').length).toBe(2); } });
});

describe('其余几条', () => {
  it('典籍首页：十天里的节都列（r28j-6）', () => {
    expect(jieNexts('2027-01-21')).toEqual([['尾牙', 2], ['小年', 9]]);
    for (const d of ['2026-12-23', '2027-03-01', '2027-07-15', '2027-11-01']) expect(jieNexts(d).length).toBeGreaterThan(0);
    vi.useFakeTimers({ now: new Date('2027-01-21T12:30:00+08:00'), toFake: ['Date'] });
    expect([...render(<JieToday />).container.querySelectorAll('a')].map((a) => flat(a).replace(/「.*/, ''))).toEqual(['今天翻到这一页尾牙还有2天›', '古书里的小年还有9天›']);
  });
  it('一屏看全：照成书先后，说得清哪部最早；《玉匣记》年代定不下来，另放一堆', () => {
    const top = (k: string) => { const li = render(<JieView k={k} member={false} back={null} />).container.querySelectorAll('.jie-first'); return [...li].map((x) => [flat(x), flat(x.closest('li')!.querySelector('a')!).replace(/·.*/, '')]); };
    expect(top('小年')).toEqual([['年代查得到的几部里，《梦林玄解》最早', '《梦林玄解'], ['成书年代定不下来的', '《玉匣记']]);
    expect(top('谷雨')).toEqual([['这几部书里，《四民月令》最早', '《四民月令']]);
    expect(top('下元')).toEqual([]); // 能排的只有一部
  });
  it('晚上只剩戌时、亥时更好的，说一句（r28j-7）', () => {
    const h = (zhi: string, verdict: string) => ({ zhi, range: '', verdict, notes: [] }) as never, all = [h('申', '大吉'), h('戌', '吉'), h('亥', '大吉')];
    expect(nightMore(goodHours(all, undefined, 20), all)).toBe('；不嫌晚的，亥时（21–23 点）更好');
    expect([nightMore(goodHours(all, undefined, 14), all), nightMore(goodHours(all, undefined, 20), all, new Set(['亥'])), nightMore(goodHours([h('戌', '大吉'), h('亥', '大吉')], undefined, 20), [h('亥', '大吉')])]).toEqual(['', '', '']);
  });
  it('手机日历那条：现在的钟点还没取回来就不比（r28j-1）', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-28T10:05:00+08:00'), toFake: ['Date'] });
    vi.stubGlobal('fetch', () => new Promise(() => {})); // 一直没回来
    const { markCal, setPicked } = await import('../src/services/picked'), { NextThing } = await import('../src/ui/NextThing');
    setPicked('banjia', '2027-01-04', '搬家'); markCal('banjia', '2027-01-04', '巳时（9–11 点，上午）');
    const c = render(<NextThing name="搬家" date="2027-01-04" today="2026-12-28" event="banjia" />).container;
    await new Promise((r) => setTimeout(r, 300));
    expect(flat(c)).toContain('已放进手机日历。'); expect(flat(c)).not.toContain('不合适');
    vi.unstubAllGlobals();
  });
});

it('节日页写的成书年代和书目一字不差', async () => {
  const { ERA, SHU } = await import('../src/domain/jieQuotes'), { BOOKS } = await import('../src/domain/dianjiBooks');
  for (const [id] of Object.values(SHU)) expect(ERA[id]).toBe(BOOKS[id].era);
});
