/** 盲审六「典籍」一区（x36m、x40f、x10f、x14f） */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dayCells, titleMonth } from '../src/domain/dianjiGz';
import { nowSay } from '../src/domain/nowSay';
import { libAnswer } from '../src/domain/searchTerms';
import { Markdown } from '../src/ui/dianji/Markdown';
import { bookAsk } from '../src/domain/bookAsk';
import { BOOKS } from '../src/domain/dianjiBooks';
import { goOf } from '../src/domain/muluAsk';
import { judge } from '../src/domain/muluFind';
import { baseAns, SearchPage } from '../src/ui/dianji/DianjiBook';
import { cleanDoc } from '../src/domain/dianjiClean';
import { pickOf } from '../src/ui/dianji/DianjiBook';

const doc = (p: string) => readFileSync(resolve('../../docs', p), 'utf8');
const links = { resolve: () => null };
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

describe('干支点得开的只有日子', () => {
  it('月份、时辰的干支不给点；月表打头那一格给点，说的是那个月', () => {
    const c = render(<Markdown src={'## 五虎遁表\n\n| 年干 | 正月寅 | 二月卯 |\n|---|---|---|\n| 甲 | 丙寅 | 丁卯 |\n\n## 月表·十一月（子月）逐日吉神凶神\n\n| 日 | 吉神 | 凶神 |\n|---|---|---|\n| 甲子海中金义建日 | 天恩 天赦 | 月建 |\n| 乙丑海中金制除日 | 天恩 | — |\n'} path="dianji/x.md" links={links} gz />).container;
    const a = [...c.querySelectorAll<HTMLAnchorElement>('td a')];
    expect(a.map((x) => x.textContent)).toEqual(['甲子', '乙丑']);
    expect(a[0].getAttribute('aria-label') ?? a[0].title).toMatch(/十一月|今天就是/);
    expect(titleMonth('月表·十一月（子月）逐日吉神凶神')).toBe('十一月');
  });
  it('方位、年份的不算日子', () => {
    expect(dayCells(['年', '太岁方'], [['甲子', '子'], ['乙丑', '丑']], '年表')(0, ['甲子', '子'])).toBe(false);
    expect(dayCells(['日子', '诸神所在'], [['乙丑', '诸神在地']], '祈福还愿日期')(0, ['乙丑', '诸神在地'])).toBe(true);
  });
  it('神名、纳音各自不拆', () => {
    const c = render(<Markdown src={'| 干支 | 纳音 | 神 |\n|---|---|---|\n| 甲子乙丑 | 海中金 | 诸神在地府 |\n'} path="dianji/x.md" links={links} gz />).container;
    expect([...c.querySelectorAll('.dj-w')].map((x) => x.textContent)).toEqual(expect.arrayContaining(['海中金', '诸神在地府']));
  });
});

it('《协纪》十二张月表都写到下个节气前一天，不写到中气', () => {
  const xs = doc('dianji/B007-表.md').match(/^本月从..起，到(?:..前一天)止。$/gm);
  expect(xs).toHaveLength(12);
  expect(xs).toContain('本月从大雪起，到小寒前一天止。');
});

it('《造命千金歌》全文按六段排，四十四句一字不少', () => {
  const s = doc('knowledge/zeri/B068-造命千金歌.md'), t = s.slice(s.indexOf('**纲领（1–4 句）**'), s.indexOf('## 三、逐句要点'));
  expect(t.match(/\*\*[^*]+\*\*/g)).toHaveLength(6);
  expect(t.replace(/\*\*[^*]+\*\*/g, '').match(/[^，。<>\n]{7}(?=[，。])/g)).toHaveLength(44);
});

describe('目录跳走，回得来', () => {
  const src = Array.from({ length: 12 }, (_, i) => `## 第${i + 1}节\n\n${'正文。'.repeat(20)}\n`).join('\n');
  it('跳去另一节：条上有「回原处」，没读下去的不盖掉读到哪；点了就收', async () => {
    let y = 0; // 第几节在阅读条底下
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const n = Number((this as HTMLElement).dataset?.line ?? 0), top = this.classList.contains('dj-md') ? -500 : this.classList.contains('dj-reading') ? 60 : (n - y) * 100;
      return { top, bottom: this.classList.contains('dj-md') ? 9000 : top + 40, left: 0, right: 0, width: 0, height: 40, x: 0, y: top, toJSON: () => null } as DOMRect;
    });
    window.scrollBy = vi.fn() as never;
    Element.prototype.scrollIntoView = vi.fn();
    const c = render(<Markdown src={src} path="dianji/x.md" links={links} toc />).container;
    y = 20; fireEvent.scroll(window);
    const kept = () => JSON.parse(localStorage.getItem('dj-reading-v1') ?? '{}').line as number;
    await waitFor(() => expect(kept()).toBeGreaterThan(10));
    const was = kept();
    fireEvent.click(c.querySelector('.dj-reading .dj-menu')!);
    fireEvent.click([...document.querySelectorAll<HTMLButtonElement>('.dj-toc-sheet li button')].pop()!);
    y = 45; fireEvent.scroll(window);
    const back = await waitFor(() => { const a = [...c.querySelectorAll('.dj-reading a')].find((x) => /回原处/.test(x.textContent!)); expect(a).toBeTruthy(); return a!; });
    await new Promise((r) => setTimeout(r, 60));
    expect(kept()).toBe(was);
    fireEvent.click(back);
    await waitFor(() => expect(c.querySelector('.dj-reading')!.textContent).not.toMatch(/回原处/));
  });
});

describe('看病的事', () => {
  it('占病、问医的断语旁边配找医生那句；不相干的不配', () => {
    for (const t of ['天医克日，医生用药不当；日克天医，医术不精。', '临孟还在世，临仲有病，临季已死。', '干墓乘白虎临干，占病必死。', '病症克病人难治', '问病主死']) expect(nowSay(t), t).toMatch(/找医生/);
    for (const t of ['吊死问病、出行往亡、殡葬', '衰、病、死、墓', '忌求医疗病']) expect(nowSay(t), t).not.toMatch(/找医生/);
  });
  it('典籍里搜手术、住院和搜求医一个说法，不叫人看今天宜忌', () => {
    for (const w of ['手术', '住院', '化疗', '求医']) { const a = libAnswer(w)!; expect(a.say, w).toMatch(/不用等日子/); expect(a.go).toEqual([]); }
    expect(pickOf('看病')?.id).toBe('qiuyi');
  });
});

it('怀着孩子的人翻到的那几处，不露着吓人的话（x56m）', () => {
  const t = readFileSync(resolve('../../docs/dianji/B050.md'), 'utf8'), h = t.split('\n').filter((l) => /^#/.test(l)).join('');
  expect(h).not.toMatch(/埋儿/); expect(t).not.toContain('容易伤胎'); expect(doc('dianji/B052.md')).not.toContain('母子都会有危险');
});
it('一段数「5–10」不从横线后面断开（x39f-14）；五个字的名目整块折（x40f-6）', () => {
  const c = render(<Markdown src={'- 全歌六段：纲领（1–4 句）、四要（5–10）、制杀（11–14）。\n\n| 日子 | 诸神所在 | 配对 |\n|---|---|---|\n| 庚午 | 诸神在地府 | 2-7、4-9、7-2 |'} path="dianji/x.md" links={{ gz: () => '', event: () => null } as never} />).container;
  const nw = [...c.querySelectorAll('.alm-nw, .dj-w')].map((x) => x.textContent!.replace(/\u2060/g, ''));
  for (const w of ['1–4 句', '5–10', '11–14', '诸神在地府', '4-9']) expect(nw.some((x) => x.includes(w)), w).toBe(true);
});
describe('问月亮、节气、初一十五（x15m）', () => {
  const ask = (q: string) => bookAsk(q, new Date(2026, 11, 30, 12), { books: [], tools: [] });
  it.each(['初一没有月亮', '为什么初一没有月亮'])('%s：答月相，不当成漏了上香', (q) => { const a = ask(q)!; expect(a.say).toMatch(/太阳走到一处/); expect(a.w).not.toBe('上香'); });
  it.each(['十五的月亮', '为什么农历十五月亮圆'])('%s：答月圆', (q) => expect(ask(q)?.say).toMatch(/望日/));
  it.each(['二十四节气怎么来的', '二十四节气的来历', '节气是怎么来的'])('%s：说来历，翻得到《淮南子》那一节', (q) => { const a = ask(q)!; expect(a.say).toMatch(/西汉的《淮南子·天文训》/); expect(a.go[0].href).toMatch(/B026/); });
  it.each(['为什么初一十五', '初一十五的来历', '初一十五怎么来的'])('%s：说为什么看重这两天', (q) => expect(ask(q)?.say).toMatch(/月亮最圆/));
  it.each(['为什么初一没有月亮', '二十四节气怎么来的', '节气是怎么来的', '为什么初一十五', '初一十五怎么来的', '为什么农历十五月亮圆'])('%s：检索页直接答，不列「你想问的是不是」', (q) => {
    const all = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as never, now = new Date(2026, 11, 30, 12), base = (x: string) => baseAns(x, all, now);
    expect(judge(q, base(q), base, now, goOf).ans?.say).toBe(ask(q)!.say);
  });
  it('忘了上香的照旧', () => expect(ask('初一忘了上香怎么办')?.say).toMatch(/补一炷香/));
});

it('书里自己的「……对照」表不当整理时的对照删掉；和别的书、规则比的照旧不出', () => {
  const d = cleanDoc(doc('dianji/B026.md'), {}, 'dianji/B026.md');
  expect(d).toContain('斗柄与节气对照'); expect(d).toContain('报德之维（东北）');
  expect(cleanDoc(doc('dianji/B045.md'), {}, 'dianji/B045.md')).toContain('日与辰的对照');
  for (const h of ['与现行规则对照', '二、篇目与 B097 对照', '九、与《臞仙》合婚节对照', '〇、与库内同类书对照（同异）']) expect(cleanDoc(`## ${h}\n\n内部话\n`, {}, 'knowledge/x.md'), h).not.toContain('内部话');
  const k = cleanDoc(doc('knowledge/tianwen/B026-淮南子天文训.md'), {}, 'knowledge/tianwen/B026-淮南子天文训.md');
  const t = cleanDoc(doc('dianji/B013-表.md'), {}, 'dianji/B013-表.md').split('\n').filter((l) => l.startsWith('>'));
  expect(t.join('')).toContain('这一节就是告诉你这些凶神每个月落在哪一天'); expect(t.join('')).not.toMatch(/天賊|歸忌|雞始乳|離南/); expect(t.join('')).toMatch(/角、徵、羽[\s\S]*「辶」旁的（道、遠/); // 盲审六 x24m
  expect(k).toContain('总目里的「四守」，释文作「四宫」'); expect(k).not.toMatch(/（西北；\s+作/);
  expect(cleanDoc(doc('knowledge/zeri/B084-择吉通书.md'), {}, 'knowledge/zeri/B084-择吉通书.md')).toContain('首页有一段 10 项左右');
});

it.each(['火化', '海葬', '树葬'])('搜「%s」不说成放进墓穴、封土（x51m）', (q) => {
  const { container } = render(<SearchPage ctx={{ index: { fields: [] }, ent: { status: 'member' } } as never} p={new URLSearchParams({ q })} />);
  expect(container.textContent).not.toMatch(/墓穴/); expect(container.textContent).toMatch(q === '火化' ? /殡仪馆排/ : /看「安葬」/);
});
