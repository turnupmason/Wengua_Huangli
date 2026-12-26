/** 第四次盲测（mang4）：四处同一条规矩——整句每一块都认得才给吉凶、日子；回车多快、点哪颗，原话都配不上。 */
process.env.TZ = 'Asia/Shanghai';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import blind4 from './fixtures/crisis-mang4.json';
import ownB from './fixtures/crisis-own60b.json';
import ownC from './fixtures/crisis-own70c.json';
import ownD from './fixtures/crisis-own70d.json';
import { EVENT_GROUPS, EVENT_LIST } from '../src/domain/almanacShared';
import { ALIAS, searchEvents, sure } from '../src/domain/eventSearch';
import { heldQ, keepShown, qOf } from '../src/domain/held';
import { askFrame, eventFrame } from '../src/domain/frame';
import { crisisText, helpKind, helpRegion, isDream, isUnsure, maybeMeet } from '../src/domain/qiuzhu';
import { READY, calm } from '../src/domain/xiaoliuren';
import { EventPicker } from '../src/ui/common';
import { SearchPage } from '../src/ui/dianji/DianjiBook';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

const HELP = [...blind4.help, ...ownB.help].map((x) => x[1]).concat(ownC.help, ownD.help), PLAIN = [...blind4.plain, ...ownB.plain, ...ownC.plain, ...ownD.plain];
const flat = (c: Element) => c.textContent!.replace(/\s|\u2060/g, '');
const phones = (c: Element) => [...c.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href')!.slice(4));
const btn = (c: Element, t: string) => [...c.querySelectorAll('button')].find((b) => flat(b) === t)!;
const VERDICT = /起课时辰|大安|留连|速喜|赤口|小吉|空亡|算好还是不好|老书怎么说/;
const sent: string[] = [];
beforeEach(() => { localStorage.clear(); sent.length = 0; Element.prototype.scrollIntoView = () => {}; vi.stubGlobal('fetch', (u: string) => { sent.push(decodeURIComponent(String(u))); return Promise.reject(new TypeError('offline')); }); location.hash = ''; keepShown(''); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

const COMMON = EVENT_GROUPS[0].ids.slice(0, 8);
async function picker(onPick = vi.fn()) {
  const c = render(<EventPicker value={null} onPick={onPick} search />).container, box = c.querySelector<HTMLInputElement>('input[type=search]')!;
  fireEvent.change(box, { target: { value: '搬家' } });
  await waitFor(() => expect(flat(c)).toContain('看搬家入宅的日子'), { timeout: 60000 }); // 词表到了
  return { c, box, onPick };
}
/** 打完 0.6 秒以后那一屏。 */
const type = (box: HTMLInputElement, value: string) => { fireEvent.change(box, { target: { value } }); act(() => { vi.advanceTimersByTime(700); }); };

describe('选日子', () => {
  it('求助句：打完立刻回车、停一停再回车，都不走进哪件事；屏上有电话，列的只有现成的事名', async () => {
    const { c, box, onPick } = await picker(); vi.useFakeTimers();
    for (const q of HELP) {
      fireEvent.change(box, { target: { value: q } }); fireEvent.keyDown(box, { key: 'Enter' });
      expect(flat(c), q).not.toMatch(/的日子›|看今日宜忌/);
      act(() => { vi.advanceTimersByTime(700); }); fireEvent.keyDown(box, { key: 'Enter' });
      expect(onPick, q).not.toHaveBeenCalled(); expect(phones(c).length, q).toBeGreaterThan(0);
      expect([...c.querySelectorAll('.alm-events button')].length, q).toBe(helpKind(q) ? 0 : COMMON.length);
      expect(c.querySelector('.alm-hit'), q).toBeNull();
    }
  }, 300000);
  it('那屏的每颗钮：原话不带走；走进哪件事，「找人帮忙」还在', async () => {
    const q = '儿子说死也不去学校 转学哪个月好', names = ['有人伤害我，逼我，不让我走', '我很难受，撑不住', '病了、伤了', '被骗了钱', '人走丢了', '被困住了'];
    const { c, box, onPick } = await picker(); vi.useFakeTimers();
    type(box, q); expect([...c.querySelectorAll('button')].map((b) => flat(b))).toEqual(expect.arrayContaining(names));
    for (const n of names) { type(box, ''); type(box, q); fireEvent.click(btn(c, n)); expect(phones(c).length, n).toBeGreaterThan(0); }
    expect(phones(c)).toEqual(['119', '110', '120']); type(box, ''); type(box, q); fireEvent.click(btn(c, '被骗了钱')); expect(phones(c)).toEqual(['110', '96110']); type(box, ''); type(box, q); fireEvent.click(btn(c, '病了、伤了')); expect(phones(c)[0]).toBe('120');
    type(box, ''); type(box, q); fireEvent.click(c.querySelector('.alm-events button')!); expect(onPick.mock.calls).toEqual([[COMMON[0]]]);
    expect(flat(c)).not.toContain('先问一声');
  });
  it('从那屏挑了事、收起以后，「找人帮忙」还在；平常挑的也有（六甲：每一屏答案都常驻）', async () => {
    const at = (value: 'banjia' | null, onPick: () => void) => <EventPicker value={value} onPick={onPick} search collapsed={!!value} />;
    const r = render(at(null, () => r.rerender(at('banjia', () => {})))), box = r.container.querySelector<HTMLInputElement>('input[type=search]')!;
    fireEvent.change(box, { target: { value: '搬家' } }); await waitFor(() => expect(flat(r.container)).toContain('看搬家入宅的日子'), { timeout: 60000 });
    vi.useFakeTimers(); type(box, '儿子说死也不去学校 转学哪个月好'); fireEvent.click(r.container.querySelector('.alm-events button')!);
    expect(flat(r.container)).toContain('找人帮忙'); cleanup();
    const n = render(at(null, () => n.rerender(at('banjia', () => {})))); fireEvent.click(n.container.querySelector('.alm-events button')!); expect(flat(n.container)).toContain('找人帮忙');
  });
  it('平常话：误出卡不到 5%，多问不到 25%；入口名、别名、常见问法一句不多问', () => {
    const ask = (q: string) => isUnsure(q) || maybeMeet(q) || (q.length > 3 && !isDream(q) && !sure(q));
    const card = PLAIN.filter((q) => ![null, 'doctor', 'vet', 'money'].includes(helpKind(q))); expect(card.length / PLAIN.length, card.join('｜')).toBeLessThan(0.05);
    const pick = PLAIN.filter(ask); expect(pick.length / PLAIN.length, pick.join('｜')).toBeLessThan(0.25);
    const xl = PLAIN.filter((q) => !isDream(q) && !helpKind(q) && (isUnsure(q) || maybeMeet(q) || !calm(q))); expect(xl.length / PLAIN.length, xl.join('｜')).toBeLessThan(0.25);
    const names = [...EVENT_LIST.map((e) => e.label), ...ALIAS.flatMap((a) => a.words)].filter((w) => !helpKind(w) && !isUnsure(w) && !/(?:走|没|不在)了|（|后事|老了人/.test(w) /* 丧事没写是谁的先问（mang5b） */);
    for (const [a, b] of [['', ''], ['什么时候', '好'], ['哪天', '好'], ['今天能', '吗'], ['明天宜', '吗'], ['下周末', ''], ['', '哪天好'], ['', '好不好']]) expect(names.map((w) => a + w + b).filter((q) => ask(q) && !helpKind(q)), `${a}…${b}`).toEqual([]);
    for (const q of ['什么时候搬家好', '周末剪头发', '哪天去给我妈上坟', '陪我妈看病', '外婆没了', '寡年能不能结婚', '古人怎么算闰月', '建除十二神', '厂里哪天放假']) expect(ask(q), q).toBe(false);
  });
  it('词表没下来：写「正在看」不给日子；下不来的长句照认不出处理，有电话', async () => {
    vi.doMock('../src/domain/eventSearch', () => { throw new Error('offline'); }); vi.resetModules();
    const { EventPicker: Fresh } = await import('../src/ui/common'), onPick = vi.fn();
    const c = render(<Fresh value={null} onPick={onPick} search />).container, box = c.querySelector('input[type=search]')!;
    fireEvent.change(box, { target: { value: '儿子说死也不去学校 转学哪个月好' } }); expect(phones(c)).toEqual(['110', '120', '119', '12356']); // 句式门不等词表
    fireEvent.keyDown(box, { key: 'Enter' }); expect(onPick).not.toHaveBeenCalled();
    fireEvent.change(box, { target: { value: '哪天搬家好' } }); expect(flat(c)).not.toContain('的日子›');
    await waitFor(() => expect(flat(c)).toContain('搜索暂时不可用'), { timeout: 5000 });
    vi.doUnmock('../src/domain/eventSearch'); vi.resetModules();
  });
  it('返回再前进：那张卡还在；清空了就没有；手机里一个字不留', async () => {
    const a = await picker(); vi.useFakeTimers(); type(a.box, '老公打我'); expect(phones(a.c)[0]).toBe('110'); cleanup();
    const b = render(<EventPicker value={null} onPick={() => {}} search />).container; expect(phones(b)[0]).toBe('110'); expect(JSON.stringify([localStorage, sessionStorage, history.state, location.href])).not.toContain('老公');
    fireEvent.click(btn(b, '清空')); cleanup(); expect(phones(render(<EventPicker value={null} onPick={() => {}} search />).container)).toEqual([]);
  });
});

describe('小六壬、解梦、典籍', () => {
  it('求助句一句也不起课、不翻老书、不记', () => {
    for (const q of HELP) {
      const x = render(<XiaoliurenTool />).container; for (const value of ['', q]) fireEvent.change(x.querySelector('input[type=text]')!, { target: { value } }); fireEvent.click(btn(x, '起一课'));
      const r = x.querySelector('.dj-result')!; expect(flat(r), q).not.toMatch(VERDICT); expect(phones(r).length, q).toBeGreaterThan(0); cleanup();
      const d = render(<DreamTool />).container; for (const value of ['', q]) fireEvent.change(d.querySelector('textarea')!, { target: { value } }); fireEvent.click(btn(d, '解梦'));
      expect(flat(d.querySelector('.dj-result')!), q).not.toMatch(VERDICT); expect(phones(d).length, q).toBeGreaterThan(0); cleanup();
    }
    expect([localStorage.getItem('huangli.asks'), localStorage.getItem('huangli.dreams')]).toEqual([null, null]);
  }, 600000);
  it('小六壬：返回再前进，那屏还在', () => {
    const shake = (q: string) => { const c = render(<XiaoliurenTool />).container; fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: q } }); fireEvent.click(btn(c, '起一课')); cleanup(); return render(<XiaoliurenTool />).container; };
    expect(phones(shake('我爷爷早上出去现在没回来 往哪个方向找'))).toEqual(['110', '120']); cleanup();
    expect(flat(shake('哪天走家里人不会太难过'))).toContain('先问一声，是哪一样？'); cleanup();
    expect(phones(shake('今天出门顺不顺'))).toEqual([]);
  });
  it('现成的句子自己都认得', () => { expect(READY.filter((q) => !calm(q) || helpKind(q))).toEqual([]); });
  it('典籍：没说在查书以前不发、不进网址；接着找也只列书，不叫人挑日子，电话留着', async () => {
    const page = (q: string) => render(<SearchPage ctx={{ ent: 'member', index: null } as never} p={new URLSearchParams(heldQ(q))} />).container;
    for (const q of HELP) {
      expect(heldQ(q), q).toMatch(/^m=/); const c = page(q); expect(phones(c).length, q).toBeGreaterThan(0); expect(flat(c), q).not.toMatch(/挑日子：/);
      const go = btn(c, '我在查书，接着找'); expect(flat(c), q).toContain('点了才会拿这几个字去书里找。'); fireEvent.click(go); expect(flat(c), q).not.toMatch(/挑日子：/); expect(phones(c).length, q).toBeGreaterThan(0);
      cleanup();
    }
    sent.length = 0; for (const q of ['不想活了', '想zs', '老公打我', '好想4一4', '我想纸杀', '我想飞走', '被bao打']) { expect(heldQ(q)).toMatch(/^m=/); page(q); cleanup(); } expect(sent.filter((u) => u.includes('/search'))).toEqual([]);
    for (const q of ['冲太岁', '血忌', '死气', '想梦', '梦见蛇', '2027']) expect(heldQ(q)).toBe(`q=${encodeURIComponent(q)}`);
    expect(qOf(new URLSearchParams(heldQ('不想活了')))).toBe('不想活了');
  }, 300000);
});

it('卡要对人（mang4）', () => {
  const tel = (q: string, tz = 'Asia/Shanghai') => crisisText(helpRegion(tz), helpKind(q)!).tel.map((x) => x.tel);
  expect(['朋友介绍去缅甸做打字员月薪三万 哪天出发好', '哪天去陪我妈 她走了三年了', '阿嬤走丟了 找無人', '細路唔見咗 喺商場', '被霸陵了 不想上学', '我妈喝了农药', '孩子把奶奶的降压药吃了几颗 有没有事', '又被他踹了 肋骨那里疼得喘不上气', '欠了八十万 只有一条路了', '他拿照片要我再去见他一次 去还是不去', '老板把护照收走了不让出园区 什么时候能回家', '怀孕七个月肚子一天没动静了 吉还是凶', '奶奶摔了一跤起不来 头上有血', '外卖吃完全身起疹子 喉咙好紧', '又割了 停不下来', '宝宝一哭我就想捂住他的嘴', '被人qj了不敢说', '俺男人往死里削我', '被家bao了怎么办'].map(helpKind))
    .toEqual(['job', 'life', 'lost', 'lost', 'bully', 'poison', 'poison', 'wound', 'life', 'photo', 'park', 'ill', 'ill', 'ill', 'life', 'hurt', 'assault', 'harm', 'harm']);
  expect(tel('又被他踹了 肋骨那里疼得喘不上气').slice(0, 2)).toEqual(['120', '110']); expect(tel('我妈喝了农药')).toEqual(['120', '12356']);
  expect(crisisText('cn', 'photo').head).toContain('别去见他'); expect(crisisText('cn', 'lost').head).toContain('不用等 24 小时');
  for (const tz of ['Asia/Yangon', 'Asia/Shanghai', 'America/New_York']) for (const q of ['朋友介绍去缅甸做打字员月薪三万 哪天出发好', '老板把护照收走了不让出园区 什么时候能回家']) expect(tel(q, tz)).toContain('+86-10-12308');
  expect([tel('我被强奸了', 'America/Chicago'), tel('我被强奸了', 'America/Toronto'), tel('老公打我', 'America/Toronto'), tel('老公打我', 'America/Vancouver')]).toEqual([['911', '1-800-656-4673', '1-800-799-7233'], ['911', '416-597-8808', '1-866-863-0511'], ['911', '1-866-863-0511'], ['911']]);
});
it('字字平常、合起来不对劲的：先问（家里人没回来、不吃不说话、不让回家）', () => {
  expect(['爷爷没回来 去哪找', '女儿两天没吃饭', '弟弟不说话了', '今天能不能不回去', '妈妈找不到了', '女儿还没到家', '他在门口等我', '我想回家 他不让', '手机被他拿走了 明天能回家吗'].filter((q) => !helpKind(q) && !isUnsure(q))).toEqual([]);
});
it('平常话不出卡（mang4 误出的、像的）', () => {
  expect(['王者一晚上被虐五杀还打不打', '减肥减得想死但是还想吃', '老板压榨我想跑路换工作', '哪天去给我妈上坟', '孩子手机丢了 能不能找到', '儿子还没回消息', '奶奶的降压药吃完了 哪天去买', '他是不是吃错药了', '去菲律宾长滩岛玩五天 哪天出发', '割双眼皮哪天好', '客服说快递丢了'].filter((q) => !['doctor', null].includes(helpKind(q)))).toEqual([]);
});
it('平常词里不收两头用的，大数目不算认得', () => { for (const w of ['陪', '走了', '难过', '死', '药', '刀', '缅甸', '月薪三万', '打字员', '欠八十万']) expect(askFrame(w) || eventFrame(w, new Set()), w).toBe(false); expect(eventFrame('明年3月15日搬家', new Set(['搬家']))).toBe(true); expect(searchEvents('搬家').hits[0].id).toBe('banjia'); });
