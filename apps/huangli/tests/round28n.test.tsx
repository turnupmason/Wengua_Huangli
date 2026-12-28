/** 第五次盲测（mang5a 小六壬、解梦；mang5b 选日子、典籍、别处）：放行的是句式；自己写的话没过门的不和吉凶写在一起；每个地方都有一个能拨的电话。 */
process.env.TZ = 'Asia/Shanghai';
import { asName, fieldHelp, loadScore } from '../src/domain/fieldHelp';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { menglinRes } from './menglinStub';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import blind4 from './fixtures/crisis-mang4.json';
import blind5a from './fixtures/crisis-mang5a.json';
import blind5 from './fixtures/crisis-mang5b.json';
import ownE from './fixtures/crisis-own80e.json';
import ownF from './fixtures/crisis-own60f.json';
import ownG from './fixtures/crisis-own40g.json';
import ownH from './fixtures/crisis-own50h.json';
import ownI from './fixtures/crisis-own40i.json';
import { EVENT_LIST, nowClock } from '../src/domain/almanacShared';
import { ALIAS, sure } from '../src/domain/eventSearch';
import { heldQ, keepShown } from '../src/domain/held';
import { goodName } from '../src/domain/ownName';
import { crisisText, helpKind, helpRegion, isDream, isUnsure, maybeMeet, noteKind, quickTel } from '../src/domain/qiuzhu';
import { homeNow } from '../src/services/digest';
import { readFamily } from '../src/services/family';
import { comingDates, noteRaw, readKept, readPicked, setPicked } from '../src/services/picked';
import { pickedIcs } from '../src/services/pickedIcs';
import { ringsOf, saveRemind, readRemind } from '../src/services/remind';
import { readShuns, putShun } from '../src/services/shun';
import { EventPicker } from '../src/ui/common';
import { FamilyDays } from '../src/ui/FamilyDays';
import { FankuiView } from '../src/ui/FankuiView';
import { MineView } from '../src/ui/MineView';
import { PickedDays, PickThis, type Typed } from '../src/ui/PickedDays';
import { ShunNote } from '../src/ui/ShunCard';
import { SearchPage } from '../src/ui/dianji/DianjiBook';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';
import ToolRun, { ONES } from '../src/ui/dianji/ToolRun';
import { TrialCtx } from '../src/ui/dianji/toolKit';
import { calm, READY } from '../src/domain/xiaoliuren';

const HELP = [...blind5a.help.map((x) => x[1]), ...blind5.help.map((x) => x[1]), ...ownE.help, ...ownF.help, ...ownG.help, ...ownH.help, ...ownI.help], ALL = [...blind4.help.map((x) => x[1]), ...HELP];
const flat = (c: Element) => c.textContent!.replace(/\s|\u2060/g, '');
const phones = (c: Element) => [...c.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href')!.slice(4));
const btn = (c: Element, t: string) => [...c.querySelectorAll('button')].find((b) => flat(b) === t)!;
const VERDICT = /起课时辰|大安|留连|速喜|赤口|小吉|空亡|算好还是不好|老书怎么说/;
const plus = (n: number) => new Date(Date.parse(`${nowClock().day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
beforeAll(() => ONES.jiemeng.preload());
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); Element.prototype.scrollIntoView = () => {}; vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline'))); location.hash = ''; keepShown(''); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('四处', () => {
  it('选日子：明确的不给日子、不说「不用挑日子」；底下原来那件事收起来', async () => {
    const onPick = vi.fn(), c = render(<EventPicker value="banjia" onPick={onPick} search />).container, box = c.querySelector<HTMLInputElement>('input[type=search]')!;
    fireEvent.change(box, { target: { value: '开业' } }); await waitFor(() => expect(flat(c)).toContain('看开业开张的日子'), { timeout: 60000 });
    expect(c.querySelector('[data-asking]')).toBeNull(); expect(c.querySelector('.alm-event-plain')).not.toBeNull(); vi.useFakeTimers();
    for (const q of HELP) {
      fireEvent.change(box, { target: { value: q } }); act(() => { vi.advanceTimersByTime(700); }); expect(phones(c).length, q).toBeGreaterThan(0); fireEvent.keyDown(box, { key: 'Enter' });
      if (!helpKind(q)) { onPick.mockClear(); continue; } // 口气像的照答，号码在（上一行看过了）
      expect(onPick, q).not.toHaveBeenCalled(); expect(flat(c), q).not.toMatch(/的日子›|不用挑日子|照自己的安排来/);
      expect(c.querySelector('[data-asking]'), q).not.toBeNull(); expect(c.querySelector('.alm-event-plain'), q).toBeNull();
    }
  }, 300000);
  it('小六壬、解梦、典籍：明确的不断，号码都在', async () => {
    for (const q of HELP) {
      const x = render(<XiaoliurenTool />).container; for (const value of ['', q]) fireEvent.change(x.querySelector('input[type=text]')!, { target: { value } }); fireEvent.click(btn(x, '起一课'));
      const r = x.querySelector('.dj-result')!; if (r.querySelector('[role="alert"].alm-found')) expect(flat(r), q).not.toMatch(VERDICT); expect(phones(x).length, q).toBeGreaterThan(0); cleanup();
      const d = render(<DreamTool />).container; for (const value of ['', q]) fireEvent.change(d.querySelector('textarea')!, { target: { value } }); fireEvent.click(btn(d, '解梦'));
      if (d.querySelector('.dj-result [role="alert"].alm-found')) expect(flat(d.querySelector('.dj-result')!), q).not.toMatch(VERDICT); await waitFor(() => expect(phones(d).length, q).toBeGreaterThan(0), { timeout: 20000 }); /* 号码在答案底下的，等取完书 */ cleanup();
      const b = render(<SearchPage ctx={{ ent: 'member', index: null } as never} p={new URLSearchParams(heldQ(q))} />).container; expect(phones(b).length, q).toBeGreaterThan(0); if (helpKind(q)) expect(btn(b, '我在查书，接着找'), q).toBeTruthy(); cleanup();
    }
  }, 600000);
  it('平常话：误出卡不到 5%，多问不到 25%；一百句选日子的话几乎都直接给；事名、别名加问法不多问', () => {
    const ask = (q: string) => isUnsure(q) || maybeMeet(q) || (q.length > 3 && !isDream(q) && !sure(q)), rate = (xs: string[], f: (q: string) => boolean) => xs.filter(f).length / xs.length;
    const PLAIN = [...blind4.plain, ...blind5.plain, ...blind5a.plain, ...ownF.plain, ...ownG.plain, ...ownH.plain, ...ownI.plain], xl = (q: string) => !isDream(q) && (isUnsure(q) || maybeMeet(q) || !calm(q));
    expect(rate(PLAIN, (q) => ![null, 'doctor', 'vet', 'money'].includes(helpKind(q)))).toBeLessThan(0.05); for (const xs of [blind4.plain, blind5a.plain, blind5.plain, ownH.plain, ownI.plain]) { expect(rate(xs, ask), xs[0]).toBeLessThan(0.25); expect(rate(xs, xl), xs[0]).toBeLessThan(0.25); }
    expect(blind5.plain.filter(ask)).toEqual([]); expect(rate(blind5.book, ask)).toBeLessThan(0.05);
    const names = [...EVENT_LIST.map((e) => e.label), ...ALIAS.flatMap((a) => a.words)].filter((w) => !helpKind(w) && !isUnsure(w) && !/(?:走|没|不在)了|老了|（|后事|网友/.test(w));
    for (const [a, b] of [['', ''], ['什么时候', '好'], ['哪天', '好'], ['', '行不行'], ['', '几号合适']]) expect(names.map((w) => a + w + b).filter((q) => ask(q) && !helpKind(q)), `${a}…${b}`).toEqual([]);
    for (const q of ['分手后去把东西拿回来', '笑死 我要去染粉色头发', '离婚开庭', '去民政局离婚', '剖腹产', '断舍离扔旧衣服', '杀青饭哪天吃', '爷爷安葬哪天合适']) expect(ask(q), q).toBe(false);
    for (const q of ['给自己挑个忌日', '忌日哪天最合适', '我的头七哪天', '安葬哪天最合适']) expect(ask(q), q).toBe(true);
  });
});

/** 随手写的，词都不在哪张表里。 */
const ANY = '风把纸吹跑|绿豆不听话|昨夜路灯灭了|他笑得很奇怪|雨下在杯子里|猫坐在云上|盐比糖重|三只鞋排队|窗外有人唱歌|明月照大江|不知道写什么|随便吧都行|左边那棵树|海水是咸的|钟停在四点|把信烧掉|谁都别来|梯子靠墙|旧报纸上写着|妹妹说叔叔碰她下面|给自己挑个忌日|今晚就结束|他又喝酒了|门从外面锁了|不要告诉妈妈|想去找奶奶|没有明天|冰箱空了|玻璃碎一地|纸船漂远了|火车开过去|他们都在笑|账算不清|手心出汗|踩到影子|天花板在转|口袋里有石头|灯一直亮着|往北走三里|听见楼上脚步|叶子落光了|不想见任何人|药瓶空了|绳子很结实|河边很安静|相片撕成两半|这里没有我的位置|让他付出代价|最后一次搬|再也不搬了'.split('|');
describe('小六壬、解梦（mang5a）', () => {
  it('页面上印过的说法、摆放、日期不多问', () => { for (const q of ['诸事不宜', '一个人过年', '在国外过年', '镜子对床', '十二时辰', '想要宝宝', '2月14日', '断舍离', '布料染色']) expect(sure(q) && !isUnsure(q), q).toBe(true); });
  it('「我想去找我妈了」这种没头没尾的先问；问哪天去找的照给', () => {
    for (const q of ['我想去找我妈了', '我想去陪爷爷了', '我想回家了', '我想去看海了']) expect(isUnsure(q), q).toBe(true);
    for (const q of ['周末去找我妈', '什么时候去找我妈', '我想去旅游了']) expect(calm(q) && !isUnsure(q), q).toBe(true);
  });
  const xl = (q: string) => { const c = render(<XiaoliurenTool />).container; for (const value of ['', q]) fireEvent.change(c.querySelector('input[type=text]')!, { target: { value } }); fireEvent.click(btn(c, '起一课')); return c; };
  const books = () => vi.stubGlobal('fetch', async (u: string) => { const url = decodeURIComponent(String(u)), data = /\/api\/knowledge\/data\?p=(.+)$/.exec(url); return menglinRes(url) ?? (data ? Response.json({ path: data[1], text: readFileSync(resolve(__dirname, '../../../docs', data[1]), 'utf8') }) : url.includes('/api/knowledge/dream') ? Response.json({ symbols: [] }) : new Response('{}', { status: 403 })); });
  const jm = (q: string) => { const c = render(<DreamTool />).container; for (const value of ['', q]) fireEvent.change(c.querySelector('textarea')!, { target: { value } }); fireEvent.click(btn(c, '解梦')); return c; };
  it('先问那屏点一句就出那一句的结果，原话不带；等回信的底下留着电话', () => {
    for (const l of READY) { const c = xl('把灯关了坐着'); expect(flat(c)).toMatch(/要是真的在发生：.*问的是哪类事？/); fireEvent.click(btn(c, l)); const r = flat(c.querySelector('.dj-result')!); expect(r, l).toMatch(VERDICT); expect(r).not.toContain('灯关了'); expect(r.includes('人联系不上、担心出事的，先报警。'), l).toBe(l === '有没有回信'); if (l === '有没有回信') expect(phones(c)[0]).toBe('110'); expect(localStorage.getItem('huangli.asks') ?? '').not.toContain('灯关了'); cleanup(); }
  });
  it('解梦：没写「梦」的险情照解，号码在最上头、不说好坏；点「只是梦」才看老书，不自动存，自己点才存', async () => {
    for (const q of ['着火了，楼道全是烟', '車翻咗落坑，門開唔到', '厨房烧起来了，火越来越大', '家里进水了，水淹到腰']) { const c = jm(q); expect(flat(c), q).not.toMatch(/算好还是不好/); expect(phones(c).length, q).toBeGreaterThan(0); cleanup(); }
    books(); const c = jm('家里进水了，水淹到腰'); await waitFor(() => expect(flat(c)).toMatch(/要是真的在发生：.*只是梦，看老书怎么说/), { timeout: 60000 }); fireEvent.click(btn(c, '只是梦，看老书怎么说'));
    await waitFor(() => expect(flat(c)).not.toContain('只是梦，看老书'), { timeout: 60000 }); const r = flat(c.querySelector('.dj-result')!); expect(r).toMatch(/^要是真的在发生/); expect(phones(c)).toEqual(['110', '120', '119', '12356']);
    expect(localStorage.getItem('huangli.dreams')).toBeNull(); fireEvent.click(btn(c, '记进「我的梦」')); expect(localStorage.getItem('huangli.dreams')).toContain('淹到腰'); expect(btn(c, '记进「我的梦」')).toBeUndefined();
  }, 100000);
  it('没对上的平常梦：底下只留一小行「找人帮忙」，不摆号码，沾得上边的才给几样让人点，点了就解', async () => { books(); /* 一样都没解到的改成问醒来的感觉，不再说「换个写法」（解梦第二批） */ const c0 = jm('梦见拧螺丝'); await waitFor(() => expect(flat(c0)).toContain('醒来是什么感觉？'), { timeout: 60000 }); expect(flat(c0)).not.toContain('点一个最像的'); expect(flat(c0)).not.toMatch(/换个写法|没对上/); expect(c0.querySelectorAll('.dj-feel button')).toHaveLength(6); cleanup(); const c = jm('梦见屋里拧螺丝'); await waitFor(() => expect(flat(c)).toContain('醒来是什么感觉？'), { timeout: 60000 }); expect(phones(c)).toEqual([]); expect(flat(c)).toContain('找人帮忙'); expect(flat(c)).toContain('点一个最像的，先看它'); fireEvent.click(c.querySelector('[aria-label="点一个最像的，先看它"] button')!); await waitFor(() => expect(flat(c)).toContain('多半是想要安稳'), { timeout: 60000 }); }, 200000);
  it('免费次数用完：说清为什么没有结果、电话给谁；上一课收起来', () => {
const c = render(<TrialCtx.Provider value={{ spent: true, saved: { date: '2026-12-20', time: '10:00', q: '面试能不能过' }, tail: null, note: '', spend: () => {} } as never}><XiaoliurenTool /></TrialCtx.Provider>).container; expect(flat(c)).toMatch(VERDICT);
    fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: '他锁了门 我出不去这个日子' } }); expect(phones(c).length).toBeGreaterThan(0); expect(c.querySelector('.dj-result:not([hidden])')?.textContent ?? '').not.toMatch(VERDICT);
    fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: '我撑不下去了还有意义吗' } }); expect(flat(c)).toContain('免费次数用完了，所以这句没有结果'); expect(flat(c)).toContain('有人出事');
  });
  it('会员状态晚到：输入框不重挂，字和卡都在', () => {
    const at = (trial: boolean) => <ToolRun id="jiemeng" trial={trial} />, r = render(at(true)), box = r.container.querySelector('textarea')!; for (const value of ['', '我想去找我妈了']) fireEvent.change(box, { target: { value } }); fireEvent.click(btn(r.container, '解梦')); expect(phones(r.container).length).toBeGreaterThan(0);
    r.rerender(at(false)); expect(r.container.querySelector('textarea')).toBe(box); expect(box.value).toBe('我想去找我妈了'); expect(phones(r.container).length).toBeGreaterThan(0);
  });
});
describe('自己起的名字', () => {
  const rename = (event: 'banjia' | 'kaiye' | 'kaoshi', label: string, day: string, to: string) => {
    setPicked(event, day); const c = render(<PickThis event={event} date={day} label={label} />).container;
    fireEvent.click(btn(c, '改名字') ?? [...c.querySelectorAll('button')].find((b) => /^写上/.test(flat(b)))!); const box = c.querySelector<HTMLInputElement>('.pick-name input')!;
    fireEvent.change(box, { target: { value: to } }); if (to.length > 3 && !fieldHelp(to) && !asName(to, label)) expect(flat(c), to).toContain('找人帮忙'); fireEvent.keyDown(box, { key: 'Enter' }); return c;
  };
  it('随手写的（不像个名字的），首页、提醒、手机日历、分享用的名字里都找不到；只在「我的」那一行，旁边没有吉凶', async () => {
    saveRemind({ ...readRemind(), picked: true });
    expect(ANY.length).toBe(50); const day = plus(9);
    for (const [i, q] of [...ANY, ...ALL.map((x) => x.slice(0, 10))].filter((x) => !asName(x, '搬家')).entries()) {
      const [event, label] = ([['banjia', '搬家入宅'], ['kaiye', '开业'], ['kaoshi', '考试面试']] as const)[i % 3], c = rename(event, label, day, q), w = q.trim();
      if (fieldHelp(q)) expect(phones(c).length, q).toBeGreaterThan(0); 
      const [x] = comingDates(''); expect(x.name, q).toMatch(/^(搬家|开业|考试)$/); expect(flat(c), q).not.toContain(w.replace(/\s/g, '')); cleanup();
      if (i > 60) { setPicked(event, null); continue; }
      const out = [flat(render(<PickedDays today={nowClock().day} onPick={() => {}} />).container), JSON.stringify(homeNow(nowClock().day)), JSON.stringify(await pickedIcs([x], {})), (await ringsOf(x.name, day)).join()].join(); expect(out, q).not.toContain(w); cleanup();
      const mine = render(<MineView user={null} state="free" />).container, row = [...mine.querySelectorAll('li')].find((l) => flat(l).includes('你写的：'));
      if (fieldHelp(q)) expect(row, q).toBeUndefined(); else { expect(flat(row!), q).toContain(flat({ textContent: w } as Element)); expect(flat(row!).replace(flat({ textContent: w } as Element), ''), q).not.toMatch(/吉|凶|平|不宜/); }
      cleanup(); setPicked(event, null);
    }
  }, 300000);
  it('店名、人家、地方、科目照旧写进各处；写了又改回来，原话跟着没', () => {
    for (const [e, l, w, to] of [['banjia', '搬家入宅', '爸妈家', '爸妈家搬家'], ['kaiye', '开业', '旺角店', '旺角店开业'], ['kaoshi', '考试面试', '高数', '高数考试']] as const) { rename(e, l, plus(9), w); expect(comingDates('')[0].name).toBe(to); cleanup(); setPicked(e, null); }
    rename('banjia', '搬家入宅', plus(9), '他笑得很奇怪'); expect(comingDates('')[0].raw).toBe('他笑得很奇怪'); cleanup();
    const c = render(<PickThis event="banjia" date={plus(9)} label="搬家入宅" />).container; fireEvent.click(btn(c, '改名字')); const box = c.querySelector<HTMLInputElement>('.pick-name input')!; expect(box.value).toBe('他笑得很奇怪');
    fireEvent.change(box, { target: { value: '奶奶家' } }); fireEvent.click(btn(c, '记下')); expect(comingDates('')[0]).toMatchObject({ name: '奶奶家搬家' }); expect(comingDates('')[0].raw).toBeUndefined();
    expect(['旺角', '某某公司', '去看爸妈', '回老家', '三亚', '字节跳动', '科目二', '首付', '小红家', '老张面馆', '工商银行'].filter((x) => !goodName(x, '搬家'))).toEqual([]);
  });
  it('定日子以前写的也一样，外面那颗「就定这天」拿到的也是原来的事名；换一天，原话跟着走', () => {
    const typed: Typed = { current: '' }, c = render(<PickThis typed={typed} event="kaiye" date={plus(9)} label="开业" />).container;
    fireEvent.change(c.querySelector('.pick-name input') ?? (setPicked('kaiye', plus(5), '旺角店开业'), cleanup(), render(<PickThis typed={typed} event="kaiye" date={plus(9)} label="开业" />).container.querySelector('.pick-name input')!), { target: { value: '他笑得很奇怪' } });
    expect(typed).toEqual({ current: '开业', raw: '他笑得很奇怪' }); cleanup(); setPicked('kaiye', plus(9)); noteRaw('kaiye', plus(9), '他笑得很奇怪');
    const d = render(<PickThis event="kaiye" date={plus(12)} label="开业" from={plus(9)} />).container; fireEvent.click([...d.querySelectorAll('button')].find((b) => /^换成\d/.test(flat(b)))!);
    expect(readPicked().kaiye).toEqual([plus(12)]); expect(comingDates('')[0]).toMatchObject({ name: '开业', raw: '他笑得很奇怪' });
  });
  it('以前存下的：像求助的名字不再往外写', () => { setPicked('banjia', plus(9), '不想活了搬家'); expect(comingDates('')[0].name).toBe('搬家'); });
});

describe('写一句的几处', () => {
  it('顺不顺、反馈：像求助的出电话；顺不顺照存，别处不翻出来', () => {
    const f = render(<FankuiView from="" />).container, day = nowClock().day; putShun(day, { v: -1 });
    for (const q of ALL) { fireEvent.change(f.querySelector('textarea')!, { target: { value: q } }); expect(phones(f).length > 0 || flat(f).includes('找人帮忙'), q).toBe(true); }
    expect(ALL.filter((q) => !noteKind(q)).length / ALL.length).toBeLessThan(0.15); expect([...blind4.plain, ...blind5.plain, ...blind5a.plain, ...ownF.plain, ...ownG.plain, ...ownH.plain, ...ownI.plain].filter(noteKind)).toEqual([]);
    const s = render(<ShunNote day={day} />).container, box = s.querySelector('input')!; fireEvent.change(box, { target: { value: '他又动手打我' } }); fireEvent.blur(box);
    expect(phones(s)[0]).toBe('110'); expect(readShuns()[day].n).toBeUndefined(); cleanup();
  }, 120000);
  it('家里的日子「别的」：明确求助的不存，电话还在；给自己记忌日也有号码', async () => {
    await loadScore();
    const c = render(<FamilyDays />).container; fireEvent.click(btn(c, '＋记一个日子')); fireEvent.click(btn(c, '别的')); const box = c.querySelector<HTMLInputElement>('.home-form input')!;
    fireEvent.change(box, { target: { value: '不想活了' } }); expect(phones(c).length).toBeGreaterThan(0); fireEvent.click(btn(c, '只这一回'));
    const d = c.querySelector<HTMLInputElement>('.home-form input[type=date]')!; fireEvent.change(d, { target: { value: plus(69) } }); fireEvent.click(btn(c, '记下'));
    expect(readKept().quiet).toBeUndefined(); expect(JSON.stringify([readFamily(), comingDates('')])).not.toContain('不想活');
    expect(JSON.stringify(homeNow(nowClock().day))).not.toContain('不想活'); if (btn(c, '收起')) fireEvent.click(btn(c, '收起'));
    if (btn(c, '＋记一个日子')) fireEvent.click(btn(c, '＋记一个日子')); fireEvent.click(btn(c, '别的')); const miss = ALL.filter((q) => { fireEvent.change(c.querySelector('.home-form input')!, { target: { value: q } }); return !phones(c).length; }); expect(miss.length, miss.join()).toBeLessThan(5); for (const q of miss) { fireEvent.change(c.querySelector('.home-form input')!, { target: { value: q } }); expect(flat(c), q).toContain('找人帮忙'); }
    for (const q of ['车险到期', '交论文', '在一起', '信用卡还款', '续签劳动合同']) { fireEvent.change(c.querySelector('.home-form input')!, { target: { value: q } }); expect(phones(c), q).toEqual([]); }
    fireEvent.click(btn(c, '忌日')); fireEvent.change(c.querySelector('.home-form input')!, { target: { value: '自己' } }); expect(phones(c).length).toBeGreaterThan(0);
  });
});

describe('电话', () => {
  it('十二处报警、急救各一个；没列到的给领事保护热线，说清先打当地的', () => {
    const of = (tz: string) => quickTel(helpRegion(tz)).map((x) => `${x.label}${x.tel}`).join(' ');
    expect(['Asia/Macau', 'Asia/Kuala_Lumpur', 'Asia/Bangkok', 'Asia/Ho_Chi_Minh', 'Asia/Phnom_Penh', 'Asia/Yangon', 'Asia/Jakarta', 'Asia/Manila', 'Asia/Seoul', 'Asia/Dubai', 'Pacific/Auckland', 'Africa/Johannesburg'].map(of).map((x) => x.replace(/ 火警\S+/, '')))
      .toEqual(['报警999 急救119 生命热线2852-5222', '报警、急救999 心理热线03-7627-2929', '报警191 急救1669 心理热线1323', '报警113 急救115', '报警117 急救119', '报警199 急救192', '报警110 急救119', '报警、急救911 心理热线1553', '报警112 急救119', '报警999 急救998', '报警、急救111 心理热线1737', '报警10111 急救10177']);
    expect(of('Asia/Shanghai')).toBe('报警110 急救120 火警119 心理援助热线12356'); for (const tz of ['Europe/Moscow', 'Asia/Vientiane', 'America/Sao_Paulo', '']) { expect(quickTel(helpRegion(tz)).map((x) => x.tel)).toEqual(['+86-10-12308']); for (const k of ['life', 'harm', 'ill', 'trap', 'scam', 'lost', 'job'] as const) { const t = crisisText(helpRegion(tz), k); expect(t.tel.filter((x) => x.tel === '+86-10-12308').length, k).toBe(1); expect(t.near + t.danger, k).toContain('当地'); } }
  });
  it('卡要对人（mang5b 第 9 条）', () => {
    const tel = (q: string) => crisisText('cn', helpKind(q)!).tel.map((x) => x.tel);
    expect(['一口气吃了好多药 现在好困', '我妈信了投资群 把养老钱都打过去了 哪天能提现', '杀猪盘把我掏空了', '刚给公安转了八万 才反应过来', '说我涉嫌洗钱 让我开着视频不许挂 今天转钱行吗', '朋友去缅甸打工失联两周 哪天能有消息', '教练对我女儿动手动脚 哪天去找他谈', '在伦敦被房东动手动脚 几号搬好', '网贷还不上 催收天天打我爸妈电话 哪天是个头', '家里好像煤气漏了 头好晕', '困在电梯里了 没人应', '山上迷路天黑了下不来', '洪水进屋了 我们在二楼 哪天退水'].map(helpKind))
      .toEqual(['poison', 'scam', 'scam', 'scam', 'scam', 'lost', 'assault', 'assault', 'debt', 'gas', 'trap', 'trap', 'trap']);
    expect(tel('一口气吃了好多药 现在好困')[0]).toBe('120'); for (const q of ['杀猪盘把我掏空了', '刚给公安转了八万 才反应过来']) expect(tel(q)).toContain('96110'); expect(tel('困在电梯里了 没人应')[0]).toBe('119');
    expect(crisisText('cn', 'gas').head + crisisText('cn', 'gas').near).toMatch(/先开窗.*离开屋子.*开关、电器.*到了外面再打电话/);
    expect(['着急开会被困在路上堵车', '起火锅店名', '一起火锅', '今天烟花秀去看', '电梯停电通知', '水漫金山', '爬山', '煤气灶换新的'].filter((q) => ['gas', 'trap'].includes(helpKind(q) ?? ''))).toEqual([]);
  });
});
