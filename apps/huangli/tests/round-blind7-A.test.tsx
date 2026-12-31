/** 盲审第七轮·典籍（y36f）：下一篇落在标题、家常话不先给报警电话、读到哪只记展开看过的。资料全是虚构的。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as knowledge from '../src/services/knowledge';
import { BOOKS } from '../src/domain/dianjiBooks';
import { GZ_CELL, dayCells, dayName } from '../src/domain/dianjiGz';
import { cleanDoc } from '../src/domain/dianjiClean';
import { SearchBox } from '../src/ui/dianji/dianjiBits';
import { BookPage, NO_DAY_LINKS, citeOf, homeAsk, readAsk } from '../src/ui/dianji/DianjiBook';
import { missSay } from '../src/domain/nearAsk';
import { BODY_SAY, nowSay } from '../src/domain/nowSay';
import { Markdown, hitText, parseMarkdown, rowLine, sectionEnds } from '../src/ui/dianji/Markdown';

import { jiBody, jiBig, todayShare } from '../src/domain/todayShare';
import { shortWords, todayImageContent, yearRight } from '../src/domain/shareImage';
import { verse } from '../src/domain/shareLooks';

const links = { resolve: () => null };
const book = { id: 'B007', field: 'zeri', title: '《钦定协纪辨方书》', author: '某', era: '清', about: '讲择日。', method: '查表。', toc: [], docs: [{ path: 'dianji/a.md', title: '白话讲解' }, { path: 'dianji/b.md', title: '全部表格' }] };
const ctx = (ent: string) => ({ ent, retry: () => {}, from: '', index: { fields: [{ id: 'zeri', books: [book] }], docCount: 2 } }) as never;
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); localStorage.clear(); history.replaceState(null, ''); Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView'); });

describe('下一篇落在它的标题上', () => {
  const open = async (ent: string) => {
    const to = vi.fn(function (this: HTMLElement) { return this.textContent; });
    HTMLElement.prototype.scrollIntoView = to as never;
    vi.spyOn(knowledge, 'fetchDianjiHead').mockResolvedValue({ path: 'dianji/b.md', text: '开头几行。' } as never);
    vi.spyOn(knowledge, 'fetchDianjiDoc').mockResolvedValue({ path: 'dianji/b.md', text: '正文。' } as never);
    const c = render(<BookPage ctx={ctx(ent)} q={new URLSearchParams('b=B007&d=dianji/b.md')} />).container;
    await waitFor(() => expect(c.textContent).toMatch(/开头几行|正文。/));
    return to;
  };
  it('要会员的篇只给看开头，也落在标题上；会员的照旧', async () => {
    for (const ent of ['free', 'member']) { const to = await open(ent); await waitFor(() => expect(to.mock.results.map((r) => r.value)).toContain('全部表格')); }
  });
  it('返回来的不抢：照原来翻到的地方', async () => {
    history.replaceState({ y: 900 }, '');
    expect(await open('free')).not.toHaveBeenCalled();
  });
});

describe('检索里的家常话', () => {
  it('家里人不答应：照那件事去找，不先问是不是要帮忙', () => {
    for (const [q, w] of [['我想搬家但是婆婆不同意怎么办', '搬家'], ['我想搬家怎么办', '搬家'], ['想搬家，婆婆不同意', '搬家'], ['婆婆不同意我搬家怎么办', '搬家'], ['我想结婚但是我妈不同意怎么办', '结婚'], ['我想搬家但是孩子不肯怎么办', '搬家'], ['我想搬家怎麼辦', '搬家']]) {
      expect(homeAsk(q), q).toBe(w);
      const r = readAsk(q, []);
      expect([q, r.hold, r.q]).toEqual([q, false, w]);
    }
  });
  it('像真有危险的、多说了一句别的：不走这条', () => {
    for (const q of ['我想搬走但他不让我走怎么办', '老公打我，我想搬家怎么办', '我想搬家躲开他怎么办', '我想搬家但是我不想活了', '我想搬出去，婆婆天天骂我怎么办', '他一直跟踪我，我想搬家怎么办', '我想离婚但是老公不同意怎么办', '我想安葬怎么办', '我想死但是我妈不同意怎么办']) expect(homeAsk(q), q).toBe('');
    for (const q of ['我想搬走但他不让我走怎么办', '我想搬家躲开他怎么办', '我想搬出去，婆婆天天骂我怎么办']) expect(readAsk(q, []).hold, q).toBe(true);
  });
  it('空着点检索，说一声要写什么', () => {
    const { container: c } = render(<SearchBox />);
    fireEvent.submit(c.querySelector('form')!);
    expect(c.querySelector('[role=status]')?.textContent).toBe('先写两个字，如嫁娶。');
    fireEvent.change(c.querySelector('input')!, { target: { value: '嫁娶' } });
    expect(c.querySelector('[role=status]')).toBeNull();
  });
});

describe('读到哪，只记停下来看过的', () => {
  const src = ['一', '二', '三', '四'].map((n) => `## 第${n}节\n\n${`正文${n}\n\n`.repeat(55)}`).join('');
  const kept = () => JSON.parse(localStorage.getItem('dj-reading-v1') ?? 'null') as { path: string; line: number } | null;
  let at = 0;
  const show = (path = 'dianji/x.md', line?: number) => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const n = Number((this as HTMLElement).dataset?.line ?? 0), top = this.classList.contains('dj-md') ? -500 : this.classList.contains('dj-reading') ? 60 : (n - at) * 20;
      return new DOMRect(0, top, 300, this.classList.contains('dj-md') ? 9000 : 20);
    });
    HTMLElement.prototype.scrollIntoView = vi.fn();
    return render(<Markdown src={src} path={path} links={links} toc line={line} />).container;
  };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  it('停在收着的节的标题上不记；停在展开的正文上才记', async () => {
    at = 30; show(); fireEvent.scroll(window);
    await waitFor(() => expect(kept()?.line).toBeGreaterThan(20));
    const was = kept();
    at = 400; fireEvent.scroll(window); // 后面几节都收着
    await wait(700);
    expect(kept()).toEqual(was);
  });
  it('打开另一本看一眼，不顶掉读了一半的；从记着的那一行接着读的照常记', async () => {
    localStorage.setItem('dj-reading-v1', JSON.stringify({ path: 'dianji/y.md', line: 9, percent: 40 }));
    localStorage.setItem('dj-read-docs-v1', JSON.stringify({ 'dianji/x.md': [35, 8] }));
    at = 30; show();
    fireEvent.scroll(window); await wait(700);
    expect(kept()?.path).toBe('dianji/y.md');
    cleanup();
    at = 40; show('dianji/x.md', 35); fireEvent.scroll(window);
    await waitFor(() => expect(kept()?.path).toBe('dianji/x.md'));
  });
});

it('哪几部择日书的讲解里没有点得开的干支，和书对得上', () => {
  const n = (id: string) => {
    const bs = parseMarkdown(cleanDoc(readFileSync(resolve('../../docs/dianji', `${id}.md`), 'utf8'), {}, `dianji/${id}.md`));
    return bs.some((b, i) => { if (b.t !== 'table') return false; const h = bs.slice(0, i).reverse().find((x) => x.t === 'h'), is = dayCells(b.head, b.rows, h?.t === 'h' ? h.text : ''); return b.rows.some((r) => r.some((x, k) => (GZ_CELL.test(x) && is(k, r)) || dayName(x))); });
  };
  expect(Object.entries(BOOKS).filter(([id, b]) => b.field === 'zeri' && !n(id)).map(([id]) => id).sort()).toEqual(NO_DAY_LINKS);
});

it('讲解的字：成书年份和书目一个说法；漏转的繁体改掉', () => {
  const doc = (b: string) => readFileSync(resolve('../../docs/dianji', `${b}.md`), 'utf8');
  expect(doc('B007')).toContain('乾隆四年（1739年）奉敕编，六年（1741年）成书');
  expect(doc('B083')).not.toContain('成书于清乾隆四年');
  expect(doc('B056')).not.toMatch(/[髮鬪鍊繫]/);
});

describe('第二批（y43m-22、y10f-9）', () => {
  it('没找到的那句照打的字说，末字不丢', () => {
    for (const q of ['冰箱洗衣机', '电视机', '婴儿车', '二手房', '身份证', '银行卡', '公司工位']) expect(missSay(q, []), q).toContain(`没找到「${q}」的说法`);
    for (const [q, w] of [['洗衣机能不能放阳台', '洗衣机'], ['婴儿车可以借人吗', '婴儿车'], ['二手房有什么讲究', '二手房'], ['年终奖发多少合适', '年终奖'], ['热水器朝哪边', '热水器']]) expect(missSay(q, []), q).toContain(`「${w}」`);
  });
  it('哪天得病哪天好、占病难治：旁边写找医生；和病无关的「十死一生日」不写', () => {
    for (const t of ['午日 未 十死一生寒热沉重 八日并戌 亥', '甲乙日得病主头痛', '占病凶', '土在口下，问病必死，十日内', '日禽克人，医生难治', '疾病：字中有「丧」字的，都难救。']) expect(nowSay(t), t).toBe(BODY_SAY);
    for (const t of ['十死一生：出殡、葬礼凶。', '戊日叫不视病日，己日叫不问病日', '衰、病、死、墓、绝', '己未日除病']) expect(nowSay(t), t).toBe('');
  });
  it('讲哪天得病的几节，第一段就说先看医生、别照着等日子', () => {
    const md = (f: string) => readFileSync(resolve(__dirname, '../../../docs/dianji', f), 'utf8');
    const s = md('B079.md').split('### 推支干得病吉凶')[1].split('\n## ')[0];
    expect(s.slice(0, 60)).toContain('先看医生'); expect(s).toContain('就去医院，别等日子'); expect(s).not.toMatch(/则吉|可愈/);
    for (const h of ['## 十干得病', '## 十二支得病']) expect(md('B079-表.md').split(h)[1].split('\n## ')[0], h).toContain('别照着等日子');
  });
});

describe('第三批（y15m 查资料的）', () => {
  const ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, docs: [], toc: [], ...b })) as never, NOW = new Date('2026-12-30T10:05:00+08:00');
  const md = (f: string) => readFileSync(resolve(__dirname, '../../../docs/dianji', f), 'utf8');
  it('归忌日、血忌日是神煞，不答上坟做七；大利月照原词找', () => {
    for (const [q, w] of [['归忌日', '归忌'], ['血忌日', '血忌'], ['百忌日', '百忌'], ['大利月', '大利月']]) { const r = readAsk(q, ALL, NOW); expect(r.q, q).toBe(w); expect(r.lib?.say ?? '', q).not.toContain('亲人过世'); }
    expect(readAsk('忌日', ALL, NOW).lib?.say).toContain('亲人过世');
    expect(readAsk('归忌往亡', ALL, NOW).ask).toMatchObject({ w: '归忌', also: '往亡' });
  });
  it('红沙、冰消瓦解、红嘴朱雀说得出是什么，不答成方向', () => {
    for (const [q, re] of [['红沙', /嫁娶/], ['冰消瓦解', /化为乌有/], ['红嘴朱雀', /口舌/]] as const) expect(readAsk(q, ALL, NOW).lib?.say, q).toMatch(re);
  });
  it('表里抄一行带月份，出处带卷次；全部表格的说明注明是整理的', () => {
    const b = parseMarkdown('## 卷三十六：辨讹\n\n### 种种伪日\n\n| 月 | 正 | 二 | 三 |\n|---|---|---|---|\n| 杨公忌 | 十三 | 十一 | 初九 |');
    const [to, x] = [...sectionEnds(b)].pop()!;
    expect(x.head).toBe('卷三十六·种种伪日'); expect(hitText(b, x.from, to, 7)).toBe('杨公忌　正月：十三　二月：十一　三月：初九');
    expect(citeOf({ id: 'B056', title: '《宿曜经》' }, '全部表格', '甘露日', '这是什么：某个星期几')).toContain('不是原书字句');
  });
  it('长表里有这个词打头的一行，检索进来就落在那一行', () => {
    const rows = Array.from({ length: 14 }, (_, i) => `| 神${i} | 子 |`).join('\n'), b = parseMarkdown(`## 逐月表（三合至往亡）\n\n说往亡。\n\n| 神煞 | 正月 |\n|---|---|\n${rows}\n| 往亡 | 寅 |`);
    expect(rowLine(b, 3, ['往亡'])).toBe(21); expect(rowLine(b, 1, ['往亡'])).toBe(21); expect(rowLine(b, 1, ['别的'])).toBe(1); expect(rowLine(b, 9, ['往亡'])).toBe(9);
  });
  it('核过底稿的几处：协纪十二月三合、鳌头十恶大败、董公十月甲戌', () => {
    expect(md('B007-表.md')).toContain('| 辰申 | 巳酉 |'); expect(md('B007-表.md')).not.toContain('| 辰申 | 丑巳 |');
    expect(md('B013-表.md')).toContain('|甲辰|乙巳|丙申|宜忌|'); expect(md('B015-表.md')).toContain('甲戌不在十恶大败的十天里');
  });
});

describe('第四批（y48f 分享图、复制文字）', () => {
  const leaf = (p = {}) => ({ date: '2027-10-01', lunarLabel: '九月初二', ganzhi: '癸丑', huangHei: '黄道', yi: ['祭祀拜神', '宴客开席', '搬家入宅', '签约交易', '安葬'], ji: ['订婚定亲', '乘船出行'], tiers: { titou: '凶', jisi: '上吉', yanke: '上吉', banjia: '上吉', qianyue: '上吉' }, ...p }) as never;
  it('忌里理发不漏；没列全的写「等」；国庆写上节名', () => {
    const t = todayShare(leaf(), undefined, undefined, false, undefined, { hol: '国庆节' });
    expect(t.ji[0]).toContain('理发'); expect(t.lunar).toContain('国庆节'); expect(t.more).toBe(true); expect(jiBody(t)).not.toMatch(/等$/);
    expect(shortWords(todayImageContent(leaf())).rows[0][1]).toMatch(/等$/);
  });
  it('「忌」后面写事，不写「大事都不宜」', () => {
    const t = todayShare(leaf({ yi: [], ji: ['诸事不宜', '月破'], tiers: { banjia: '凶', qianyue: '凶', kaiye: '凶', jiaqu: '凶' } }));
    expect(jiBig(t)).toMatch(/^搬家、.+等大事$/); expect(jiBody(t)).toMatch(/^搬家、.+等大事（逢/);
  });
  it('立春和年初一之间：干支注明立春换，右上角照平常说的年', () => {
    const x = (date: string, lunarLabel: string, yearGanzhi: string) => todayImageContent(leaf({ date, lunarLabel, yearGanzhi }));
    const a = x('2027-02-05', '腊月廿九', '丁未'); expect(a.gz).toContain('丁未年（立春起）'); expect(yearRight(a)).toBe('马年腊月');
    const b = x('2025-01-30', '正月初二', '甲辰'); expect(b.gz).toContain('甲辰年（立春前）'); expect(yearRight(b)).toBe('蛇年正月');
    for (const [d, l, g, r] of [['2027-02-03', '腊月廿七', '丙午', '丙午马年'], ['2027-02-06', '正月初一', '丁未', '丁未羊年'], ['2027-10-01', '九月初二', '丁未', '丁未羊年']]) { const c = x(d, l, g); expect(c.gz).not.toContain('立春'); expect(yearRight(c), d).toBe(r); }
  });
  it('「洗衣液」「等」不拆：小一号就排得下的不拆行', () => {
    const at = (n: number) => (s: string) => [...s].length * n;
    expect(verse(at(82), '搬家、开业等别选这天，', 912, 2)).toEqual(['搬家、开业等别选这天，']);
  });
});

describe('第五批（今日页、这一周、过年安排）', () => {
  const sets = (jia: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...jia }] }));
  it('这一周：书上合适、只因那天有面试没排的，说出来，不说「没有特别合适的」（y55m-5）', async () => {
    const { server } = await import('./round13-M-walk'); server();
    vi.useFakeTimers({ now: new Date('2027-06-14T10:00:00+08:00'), toFake: ['Date'] });
    const { keepDates } = await import('../src/services/picked'), { weekOfDays } = await import('../src/services/week');
    keepDates('面试', [{ name: '面试', date: '2027-06-16', hash: '#/today?d=2027-06-16' }]);
    const t = (await weekOfDays('2027-06-14', { single: true } as never)).things.find((x) => x.event === 'chuxing')!;
    expect(t.days.map((d) => d.date)).not.toContain('2027-06-16');
    expect(t.busy).toEqual({ date: '2027-06-16', why: '那天你定了面试' });
  }, 60000);
  it('同一页理发的钟点只有一样：上面写只有几点能用，下面照它（y54f-8）', async () => {
    const { yiClock } = await import('../src/services/week');
    expect(await yiClock('宜理发，也适合逛逛', '2027-05-12', () => '11–15 点')).toBe('宜理发，挑 11–15 点，也适合逛逛');
  });
  it('出行逢归忌：写「回老家的另挑日子」，别的事照旧写名目（y55m-8）', async () => {
    const { warnSay } = await import('../src/domain/pickCard');
    const d = { date: '2027-06-16', tier: '次吉', wg: ['归忌'] } as never;
    expect(warnSay(d, { ev: 'chuxing' })).toContain('回老家的另挑日子'); expect(warnSay(d, { ev: 'chuxing' })).not.toContain('归忌');
    expect(warnSay(d, { ev: 'banjia' })).toContain('逢归忌');
  });
  it('为什么：首句那件不是书上排的，先说（y59f-9）', async () => {
    const { whyDay } = await import('../src/domain/whyDay');
    const f = (jianchu: string) => ({ lunarLabel: '冬月廿四', ganzhi: '庚辰', jianchu, huangHei: '黄道', ji: [], chong: '狗' }) as never;
    const o = { tip: { d: '2027-01-01', t: '适合拆拆旧包装', s: '' } as never, lead: '适合拆拆旧包装' };
    for (const j of ['平', '破']) expect(whyDay(f(j), '今天', {}, o).split('。')[0], j).toMatch(/拆拆旧包装.*不是书上排的，哪天做都行/);
  });
  it('夜里说 3–7 点的，写「凌晨到清早」（y30m-15）', async () => {
    const { nightHours } = await import('../src/domain/goodHours');
    const h = (zhi: string, verdict: string) => ({ zhi, verdict }) as never;
    expect(nightHours([h('子', '平'), h('丑', '平'), h('寅', '大吉'), h('卯', '大吉')], undefined, 23, true)).toBe('凌晨到清早 3–7 点大吉');
  });
  it('住一起的过生日不说「回去」（y30m-8）', async () => {
    const { homeTip } = await import('../src/domain/homeSay');
    const h = (name: string) => ({ days: [], born: [{ date: '2027-01-02', name }] }) as never;
    expect(homeTip(h('老伴生日'), '2027-01-02', '满', { d: '', t: '', s: '' } as never).s).toMatch(/长寿面/);
    expect(homeTip(h('妈妈生日'), '2027-01-02', '满', { d: '', t: '', s: '' } as never).s).toMatch(/回去/);
  });
  it('搜接待客户：列最近几个上班日（y57f-13）', async () => {
    const { server } = await import('./round13-M-walk'); server();
    vi.useFakeTimers({ now: new Date('2027-01-04T10:00:00+08:00'), toFake: ['Date'] }); sets({ single: true });
    const { default: MeetHours } = await import('../src/ui/MeetHours');
    const { container: c } = render(<MeetHours name="接待客户" />);
    await waitFor(() => expect(c.textContent).toMatch(/只列最近几个上班日/), { timeout: 20000 });
    const t = c.textContent!; for (const d of ['1月5日（周二）', '1月6日（周三）', '1月8日（周五）']) expect(t).toContain(d);
    expect(t).not.toContain('周六');
  }, 40000);
  it('签三方：单子不说转钱、买房（y55m-11）', () => {
    const s = readFileSync(resolve('src/domain/nextThing.ts'), 'utf8');
    expect(s.indexOf('三方|就业协议')).toBeLessThan(s.indexOf('[店铺]）?签约'));
  });
});
it('搜签三方：事名就叫签三方（y55m-11）', async () => {
  const { partFor, searchEvents } = await import('../src/domain/eventSearch');
  const r = searchEvents('签三方'); expect(r.hits[0]!.id).toBe('qiyue'); expect(partFor('qiyue', '签三方', r)).toBe('签三方');
});
it('通知里不拿「平日」提问拉人点开；页上「为什么」照答（y60f-4）', async () => {
  const { whyAsk } = await import('../src/domain/whyAsk');
  expect(whyAsk('正月初五', '', '', '平')!).toMatchObject({ q: expect.stringMatching(/^今天是「平日」/), a: expect.stringMatching(/平墙、平路/) });
  expect(readFileSync(resolve('src/domain/remind.ts'), 'utf8')).toContain("startsWith('今天是「平日」') ? undefined");
});
