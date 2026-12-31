// @vitest-environment jsdom
/** 盲审第三轮 t15m（典籍）、t14f（文昌、本命、搜梦）：核实成立的几条。 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanDoc } from '../src/domain/dianjiClean';
import { searchEvents } from '../src/domain/eventSearch';
import { benming } from '../src/domain/benming';
import { dayGz } from '../src/domain/ganzhi';
import { pickOf } from '../src/ui/dianji/DianjiBook';
import { Markdown, cellLines } from '../src/ui/dianji/Markdown';
import { carefulDays } from '../src/ui/dianji/tools/BenmingTool';
import { examDay, okDays } from '../src/ui/dianji/tools/WenchangTool';
import { handleAlmanacRequest, oftenOf } from '../server/almanac';
import { search } from '../server/knowledge';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const doc = (p: string) => readFileSync(resolve('../../docs', p), 'utf8');
const shown = (p: string) => cleanDoc(doc(p), {}, p);
const zeri = 'knowledge/zeri/';

describe('典籍里的书', () => {
  it('年表篇写给读者看：没有校对底稿的话；死符在岁前五辰、病符在岁后一辰', () => {
    const t = shown(`${zeri}B007/15-19-卷十四至十九-年表.md`);
    expect(t).not.toMatch(/校本|现有|此条可|补记|行号|录入|待核|底稿|JSON/);
    expect(t).toMatch(/死符[^。\n]{0,30}前[^。\n]{0,6}五/);
    expect(t).toMatch(/病符[^。\n]{0,30}后[^。\n]{0,6}一/);
  });
  it('进 App 的书稿不出「补记」「行号指该文件」「数据记作」这类整理的话', () => {
    const walk = (d: string): string[] => readdirSync(resolve('../../docs', d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.md') ? [`${d}/${e.name}`] : []));
    const BAD = /补记|行号指|数据(?:为|记作|一律)|知识文档|（图证）|《([^》]{2,12})》（《\1》/;
    const bad = [...walk('dianji'), ...walk('knowledge')].filter((f) => BAD.test(doc(f)) /* 先看原稿，有的才整理：整库逐篇整理太慢 */).flatMap((f) => shown(f).split('\n').filter((l) => BAD.test(l)).map((l) => `${f}: ${l.slice(0, 60)}`));
    expect(bad).toEqual([]);
  }, 120_000);
  it('《造命千金歌》：巳酉丑一局配巽庚癸，辛只在火局；第 23 句照通行本作「得令」', () => {
    for (const p of ['dianji/B068.md', 'dianji/B078-表.md', `${zeri}B078-永吉通书.md`]) expect(shown(p)).toContain('巳酉丑巽庚癸');
    expect(doc('dianji/B068.md')).not.toContain('巳酉丑巽庚辛');
    expect(shown(`${zeri}B068-造命千金歌.md`)).toContain('得令');
  });
  it('七篇大论是第六十六至七十一篇和第七十四篇；「考试宜代笔」写明今天违法', () => {
    expect(shown('dianji/B051.md')).toContain('第六十六至第七十一篇和第七十四篇');
    for (const l of shown('dianji/B045.md').split('\n').filter((x) => x.includes('代笔'))) expect(l).toContain('违法');
  });
  it('长格一条一行：写成话的留着「；」，光列名目的照旧不要', () => {
    const say = `先看${'甲'.repeat(60)}；再看${'乙'.repeat(60)}；最后看丙。`;
    expect(cellLines(say).map((x) => x.slice(-1))).toEqual(['；', '；', '。']);
    expect(cellLines(`${'甲'.repeat(90)}；乙乙乙乙；丙丙丙丙`).join('')).not.toContain('；');
  });
});

describe('典籍检索：书里的词不当成要办的事', () => {
  it('只凭一个字像的不叫人挑日子', () => {
    for (const w of '飞宫 飞马 飞碟 飞廉 飞伏 飞大煞 飞天禄 太白游 游都 日游神 走马六壬 走兽 行年 行狠 驿马 天马 船山 去官留煞 食神 甲子开 震庚 巨门'.split(' ')) expect([w, pickOf(w)?.id]).toEqual([w, undefined]);
  });
  it('真是一件事的照认', () => {
    for (const [w, id] of [['出行', 'chuxing'], ['坐飞机', 'chuxing'], ['搭飞机', 'chuxing'], ['嫁娶', 'jiaqu'], ['移徙', 'banjia'], ['剃頭', 'titou'], ['宜会亲友', 'yanke'], ['造船', 'zaochuan'], ['冠笄', 'guanji'], ['起造', 'xiuzao']]) expect([w, pickOf(w)?.id]).toEqual([w, id]);
  });
  it('选日子里「飞」后面只跟一个字的不当出门，飞去哪儿的照认；「搭飞机」不是搭棚子', () => {
    for (const w of ['飞宫', '飞马', '飞碟']) expect(searchEvents(w).hits.map((h) => h.id)).not.toContain('chuxing');
    for (const w of ['飞上海', '下周飞成都', '飞北京哪天好', '坐飞机', '搭飞机', '搭火车去上海']) expect([w, searchEvents(w).hits[0]?.id]).toEqual([w, 'chuxing']);
    expect(searchEvents('搭个棚子').hits[0]?.id).toBe('xiuzao');
  });
});

describe('文昌位：和选日子同一处算白天有没有能用的时辰', () => {
  it('那边叫「没约的另挑一天」的，这里不推', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00'));
    vi.stubGlobal('fetch', vi.fn(async (u: string, o?: RequestInit) => { const url = new URL(String(u), 'http://x'); const a = await handleAlmanacRequest({ method: o?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => (o?.body ? JSON.parse(String(o.body)) : null) } as never, {} as never); return new Response(JSON.stringify(a.body), { status: a.status }); }));
    const days = ['2027-01-05', '2027-01-17', '2027-01-29', '2027-02-10', '2027-02-22', '2027-03-06', '2027-03-18', '2027-03-30'];
    const none = (d: string, e: 'kaoshi' | 'ruxue') => !!oftenOf(d, 1, [{ e }]).days[0].tiers[0].none;
    expect(none('2027-01-05', 'kaoshi')).toBe(true);
    const got = (await okDays(days, '申'))!;
    expect(got.days.map((d) => d.date)).not.toContain('2027-01-05');
    for (const d of got.days) { if (d.use !== '入学拜师') expect(none(d.date, 'kaoshi')).toBe(false); if (d.use !== '考试面试') expect(none(d.date, 'ruxue')).toBe(false); }
    expect(await examDay(['2027-01-05'])).toBe('');
  }, 60_000);
});

it('本命流年：最重的一共几天照实数，最近几天里也是最重的标出来', () => {
  const r = benming('己丑', 2027, 2009), c = carefulDays('己丑', r, '2026-12-30');
  expect(c.n).toBe(r.jiri.filter((j) => j.kind.startsWith('天克')).flatMap((j) => j.dates).length);
  expect(c.n).toBeGreaterThan(8);
  expect(c.near).toEqual(['2027-01-04', '2027-01-16', '2027-01-28']);
  expect(c.both).toEqual(['2027-01-04', '2027-01-16']);
  expect(c.heavy.map((d) => dayGz(d))).toEqual(expect.arrayContaining(c.both.map((d) => dayGz(d))));
});

it('翻到底就算读完：下次不再叫人接着读', async () => {
  localStorage.clear();
  Object.defineProperty(HTMLElement.prototype, 'getBoundingClientRect', { configurable: true, value: () => ({ top: -500, bottom: 300, height: 800, left: 0, right: 0, width: 300, x: 0, y: 0, toJSON: () => null }) });
  render(<Markdown src={'# 甲\n\n一段话。\n\n## 乙\n\n又一段话。\n\n再一段。'} path="dianji/zz.md" links={{ resolve: () => null }} toc />);
  act(() => { window.dispatchEvent(new Event('scroll')); });
  await waitFor(() => expect(JSON.parse(localStorage.getItem('dj-read-docs-v1') ?? '{}')['dianji/zz.md']?.[1]).toBe(100));
  delete (HTMLElement.prototype as { getBoundingClientRect?: unknown }).getBoundingClientRect;
});

it('九宫格没填生日：图下说清书桌要看生日；存不存还问着，生日那格也在；说了不用的，下回不再问', async () => {
  localStorage.clear();
  const { default: WojiaTool } = await import('../src/ui/dianji/tools/WojiaTool');
  const { container: c } = render(<WojiaTool />);
  const b = (re: RegExp) => [...c.querySelectorAll('button')].find((x) => re.test(x.textContent ?? ''))!;
  act(() => b(/^南$/).click());
  await waitFor(() => expect(c.querySelector('.wj-note')?.textContent).toContain('在下面填了生日，图上会标出书桌放哪边。'));
  expect(c.querySelector('.wj-birth')).not.toBeNull(); expect(c.textContent).not.toContain('先选存不存');
  act(() => b(/^不用$/).click());
  await waitFor(() => expect(c.textContent).not.toContain('存进「我家」')); expect(c.querySelector('.wj-birth')).not.toBeNull();
  cleanup(); const { container: d } = render(<WojiaTool />);
  await waitFor(() => expect(d.querySelector('.wj-birth')).not.toBeNull()); expect(d.textContent).not.toContain('存进「我家」');
}, 60_000);

it('搜「梦见水」只数真在说梦的几句，不把水德星算进来；不是问梦的照旧', async () => {
  const d = (path: string, title: string) => ({ path, title });
  const built = { index: { docCount: 2, fields: [{ id: 'tianwen', books: [{ id: 'B1', title: '《星书》', field: 'tianwen', docs: [d('a.md', '星书')] }] }, { id: 'minsu', books: [{ id: 'B2', title: '《梦书》', field: 'minsu', docs: [d('b.md', '梦书')] }] }] } } as never;
  const text: Record<string, string> = { 'a.md': '# 星书\n\n水德星主冬，水属北方。\n\n## 占\n\n占得此卦，梦见水的，财来。', 'b.md': '# 梦书\n\n水：清的吉，浊的不吉。' };
  const read = async (p: string) => text[p];
  expect((await search(read, built, '梦见水')).total).toBe(2);
  expect((await search(read, built, '水')).total).toBe(3);
});
