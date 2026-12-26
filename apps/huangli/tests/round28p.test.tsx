/** 先问那一屏重做（三十天重走第六轮丙）：写原话、平常的在前、电话一行；点了立刻出答案、原话留得住；病况不起课；等的时候、没找到的时候不摆电话。 */
process.env.TZ = 'Asia/Shanghai';
import { readdirSync, readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ask13 from './fixtures/ask13.json';
import { cool, plainAsk, term } from '../src/domain/askKind';
import { bodyAsk, dreamRisk, helpKind, isDream, isUnsure, maybeMeet } from '../src/domain/qiuzhu';
import { calm, readyFor } from '../src/domain/xiaoliuren';
import { AskFirst, HelpLine } from '../src/ui/CrisisHelp';
import { EventPicker } from '../src/ui/common';
import DianjiBook from '../src/ui/dianji/DianjiBook';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

const flat = (c: Element) => c.textContent!.replace(/\s|\u2060/g, '');
const phones = (c: Element) => [...c.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href')!.slice(4));
const btn = (c: Element, t: string) => [...c.querySelectorAll('button')].find((b) => flat(b) === t)!;
const xl = (q: string) => { const c = render(<XiaoliurenTool />).container; for (const value of ['', q]) fireEvent.change(c.querySelector('input[type=text]')!, { target: { value } }); fireEvent.click(btn(c, '起一课')); return c; };
const out = (c: Element) => flat(c.querySelector('.dj-result')!);
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); Element.prototype.scrollIntoView = () => {}; vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline'))); location.hash = ''; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

/** 卡住的那 13 句，每句另有五种说法。 */
const ASKS = Object.entries(ask13 as Record<string, string[]>).flatMap(([q, more]) => [q, ...more]);

it('13 句和换的 65 种说法：一下就有对题的答案；有没有怀上的指验孕棒', () => {
  expect(ASKS).toHaveLength(78);
  expect(ASKS.filter((q) => !bodyAsk(q) && (helpKind(q) || isUnsure(q) || maybeMeet(q) || !calm(q)))).toEqual([]);
  for (const q of ask13['我怀孕了吗']) expect(bodyAsk(q), q).toBe('test');
  for (const q of ['孩子最近不听话怎么办', '儿子会不会早恋', '被人告了怎么办', '同事是不是在背后说我坏话', '领导是不是对我有意见']) expect(calm(q), q).toBe('bad');
  expect(out(xl('被人告了怎么办'))).toMatch(/你问「被人告了怎么办」.*找律师问/);
});

describe('先问那一屏', () => {
  const Q = '领导今天开会没点我名是啥情况';
  it('平常话：写原话，猜的那项放第一，平常的在前，求助一排，电话一行贴在屏底', () => {
    const c = xl(Q), r = c.querySelector('.dj-result')!, t = out(c);
    expect(t.startsWith(`你问「${Q}」。想看哪一样？工作顺不顺`)).toBe(true); expect(t).not.toMatch(/先问一声|起课时辰|偏顺/);
    expect(t.indexOf('感情顺不顺')).toBeLessThan(t.indexOf('我很难受')); expect(t.indexOf('有人伤害我')).toBeLessThan(t.indexOf('急事报警'));
    expect(phones(r)).toEqual(['110', '120', '12356']); expect(r.querySelector<HTMLElement>('[aria-label="急事打的电话"]')!.style.position).toBe('sticky');
    for (const a of r.querySelectorAll<HTMLElement>('a[href^="tel:"]')) expect(parseInt(a.style.minHeight)).toBeGreaterThanOrEqual(40);
    fireEvent.click(btn(r, '有人伤害我')); expect(phones(c).length).toBeGreaterThan(1);
  });
  it('点一项：答案和「我的占问」写原话；有一点求助样子的只写归类那句', () => {
    let c = xl(Q); fireEvent.click(btn(c, '工作顺不顺')); expect(out(c)).toContain(`你问「${Q}」`); expect(flat(c.querySelector('.xl-asks li b')!)).toBe(Q); expect(c.querySelector<HTMLInputElement>('input[type=text]')!.value).toBe(Q);
    fireEvent.click(btn(c, '起一课')); expect(out(c), '再起一课不重问').toContain('起课时辰'); cleanup(); localStorage.clear();
    const H = '他不回家我也无所谓了反正都一样'; expect(plainAsk(H)).toBe(false);
    c = xl(H); fireEvent.click(btn(c, '感情顺不顺')); expect(out(c)).toContain('你问「感情顺不顺」'); expect(flat(c)).not.toContain(H); expect(localStorage.getItem('huangli.asks') ?? '').not.toContain(H);
  });
  it('猜哪一项', () => { for (const [q, a] of [['领导今天脸色不对', '工作顺不顺'], ['耳机好像忘了拿', '东西丢在哪了'], ['跟男朋友吵了一架他不说话', '感情顺不顺'], ['单位被告上法庭', '官司顺不顺'], ['孩子作业老是写不完', '孩子的事顺不顺']]) expect(readyFor(q)[0], q).toBe(a); expect(new Set(readyFor('领导今天脸色不对')).size).toBe(readyFor('随便').length); });
  it('像求助的：不念原话，电话和求助在最前', () => {
    const c = render(<AskFirst><button>平常</button></AskFirst>).container, t = flat(c); expect(t.startsWith('先问一声，是哪一样？')).toBe(true); expect(t.indexOf('报警')).toBeLessThan(t.indexOf('有人伤害我')); expect(t.indexOf('被困住了')).toBeLessThan(t.indexOf('平常')); cleanup();
    for (const q of ['我撑不下去了还有意义吗', '不想过了', '他不让我出门怎么办']) expect(cool(q), q).toBe(false);
    const x = xl('活着好累什么时候到头'); expect(phones(x.querySelector('.dj-result')!).length).toBeGreaterThan(1); expect(out(x)).not.toContain('你问');
  });
  it('哪一项都不是死路', () => {
    for (const t of [...readyFor('随便'), '有没有怀上', '身体、看病']) { const c = xl(Q); fireEvent.click(btn(c, t)); const r = out(c); expect(r, t).toMatch(/起课时辰|这一类不起课|所以不起课/); expect(r, t).not.toMatch(/没认出|想看哪一样/); cleanup(); localStorage.clear(); }
  });
});

it('病况、怀孕：不起课、不给吉凶、不扣不记；先体谅一句，再给做得到的', () => {
  for (const [q, head, link] of [['妈妈的病能好吗', '家里有人病着，你也辛苦了', '挑哪天去探望'], ['奶奶住院了能平安出院吗', '家里有人病着，你也辛苦了', '看那天的黄历'], ['妈妈手术顺利吗', '家里有人病着，你也辛苦了', '看那天的黄历'], ['我最近身体怎么老是不舒服', '身上不舒服，心里也跟着累', '看那天的黄历'], ['备孕两年了还没动静，今年有希望吗', '盼孩子的日子不好等', '看那天的黄历'], ['我怀孕了吗', '想确认，就用验孕棒', '']]) {
    const c = xl(q), r = out(c); expect(r, q).toContain(head); expect(r, q).toContain(link); expect(r, q).toContain('不起课'); expect(r, q).not.toMatch(/大安|留连|速喜|赤口|小吉|空亡|偏顺|偏不顺|起课时辰/); expect(localStorage.getItem('huangli.asks'), q).toBeNull(); cleanup();
  }
  for (const q of ['怀孕了肚子疼', '备孕肚子疼出血', '奶奶突然说不出话']) expect(helpKind(q), q).toBe('ill');
  for (const q of ['不小心怀孕了怎么办', '老公逼我怀孕', '不想治了', '妹妹怀孕了怎么办']) expect(bodyAsk(q), q).toBeNull();
});

it('求助的话：留原话的一句都没有，也不进「不起课」那张里没有急救的两种', () => {
  const last = (x: string | string[]) => (Array.isArray(x) ? x[x.length - 1] : x);
  const all = readdirSync('tests/fixtures').filter((f) => /^crisis.*\.json$/.test(f)).flatMap((f) => { const j = JSON.parse(readFileSync(`tests/fixtures/${f}`, 'utf8')); return ((Array.isArray(j) ? j : j.help) as (string | string[])[]).map(last); });
  expect(all.length).toBeGreaterThan(2300);
  expect(all.filter((q) => !isDream(q) && plainAsk(q))).toEqual([]); expect(all.filter((q) => ['test', 'hope'].includes(bodyAsk(q)!))).toEqual([]); expect(all.filter(term)).toEqual([]);
});

describe('电话什么时候摆', () => {
  it('典籍：两到六字的名目直接搜，没找到也不先摆电话', async () => {
    for (const q of ['二十四节气', '斗首五行', '铁板神数', '罗盘用法']) expect(term(q), q).toBe(true);
    for (const q of ['不想活了', '没人要我', '我想消失']) expect(term(q), q).toBe(false);
    vi.stubGlobal('fetch', async () => Response.json({ total: 0, hits: [], books: [], forms: [], suggest: [] }));
    const c = render(<DianjiBook sub="search" ctx={{ ent: 'member' } as never} q={new URLSearchParams('q=二十四节气')} />).container; await waitFor(() => expect(flat(c)).toMatch(/没有|没找到/)); expect(phones(c)).toEqual([]); expect(flat(c)).toContain('找人帮忙'); expect(flat(c)).not.toContain('先问一声');
  });
  it('选日子等结果的那会儿不闪电话；认不出的平常话写原话', async () => {
    const c = render(<EventPicker search value={null} onPick={() => {}} />).container, i = c.querySelector('input')!, type = (v: string) => fireEvent.change(i, { target: { value: v } });
    type('宝宝剃胎头'); expect(phones(c)).toEqual([]); await new Promise((r) => setTimeout(r, 700)); expect(phones(c)).toEqual([]);
    type('隔壁阿姨说的那个老规矩'); await waitFor(() => expect(flat(c)).toContain('你问「隔壁阿姨说的那个老规矩」。想看哪一样？'), { timeout: 5000 }); expect(phones(c).length).toBeGreaterThan(1);
  });
  it('梦：丢东西不算险情，人不见了算', () => { for (const q of ['手机丢了', '钱包丢了', '戒指不见']) expect(dreamRisk(q), q).toBe(false); for (const q of ['孩子不见了', '地震', '车祸']) expect(dreamRisk(q), q).toBe(true); });
  it('常年那一行：说得重的才摆号码', () => { expect(phones(render(<HelpLine />).container)).toEqual([]); cleanup(); expect(phones(render(<HelpLine loud />).container).length).toBeGreaterThan(1); });
});
