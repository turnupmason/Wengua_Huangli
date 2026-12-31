// @vitest-environment jsdom
/** 盲审五·典籍（w36m、w07m、w10f）：点进去落在真讲它的那一行、问句不切坏、吓人话旁边配今天的说法。 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanDoc } from '../src/domain/dianjiClean';
import { inSection, SEARCH_HINTS } from '../src/domain/dianji';
import { muluAsk } from '../src/domain/muluAsk';
import { askedWord, libAnswer, termAnswer } from '../src/domain/searchTerms';
import { termIn } from '../src/domain/bookAsk';
import { nowSay } from '../src/domain/nowSay';
import { BookPage, SearchPage } from '../src/ui/dianji/DianjiBook';
import { Markdown } from '../src/ui/dianji/Markdown';

afterEach(cleanup);
const doc = (b: string) => cleanDoc(readFileSync(resolve('../../docs/dianji', `${b}.md`), 'utf8'), {}, `dianji/${b}.md`);
/** 照链接进去停在哪一行 */
const landed = (w: string) => {
  const a = libAnswer(w) ?? termAnswer(w, new Date(2026, 11, 30)), href = a?.go.map((g) => g.href).find((h) => h.startsWith('#/dianji/book?')) ?? '';
  const p = new URLSearchParams(href.split('?')[1]), text = doc(p.get('b')!), h = (p.get('h') ?? '').split(' ').filter(Boolean);
  const n = h.length ? inSection(text, p.get('s')!, h) : null;
  return n ? text.split('\n')[n - 1] : '';
};

describe('「书里讲「X」的那一段」', () => {
  it.each([['杨公忌', /杨公忌/], ['犯太岁', /太岁/], ['月破', /破/], ['三合', /三合/]] as const)('%s 落在写着它的那一行', (w, re) => {
    expect(landed(w)).toMatch(re);
  });
  it('十二直表里照名字找那一行', () => {
    const t = '## 直\n\n说到破日的话。\n\n| 直 | 事 |\n|---|---|\n| 建 | 出行 |\n| 破 | 万事不利 |';
    expect(inSection(t, '直', ['破'])).toBe(8);
  });
});

describe('问句', () => {
  it('「买房子好不好」不切成「子好不好」', () => {
    for (const q of ['明年买房子好不好', '买房子好不好', '明年装修房子好不好']) expect(termIn(q, new Date(2026, 11, 30, 10), []) ?.w ?? '').not.toMatch(/^子/);
  });
  it('请人看看的客气话去掉，照那件事搜', () => {
    const known = (w: string) => !!SEARCH_HINTS[w];
    for (const q of ['请老师看看搬家', '搬家看看', '帮我看看搬家', '请大师看看搬家']) expect(askedWord(q, known)).toBe('搬家');
  });
});

describe('吓人话旁边配今天的说法', () => {
  const links = { gz: () => '', event: () => null } as never;
  const page = (src: string) => render(<Markdown src={src} path="dianji/x.md" links={links} />).container;
  it('探病、产图、养胎、变蒸各配一句', () => {
    expect(nowSay('传说这几天探病，探病的人会替病人遭殃。')).toMatch(/照常去看望/);
    expect(nowSay('书中说生产如果不依「产图」，母子都会有危险。')).toMatch(/找医生/);
    expect(nowSay('卷五讲婴儿的变蒸')).toMatch(/找医生/);
    for (const [b, head, want] of [['B081', '日辰类', /照常去看望/], ['B052', '逐月养胎', /找医生/], ['B052', '反支月与产图', /找医生/], ['B052', '小儿变蒸', /找医生/]] as const) {
      const sec = doc(b).split(/\n(?=#{1,6} )/).find((s) => s.split('\n')[0].includes(head))!;
      const el = page(sec), notes = [...el.querySelectorAll('[role="note"]')].map((x) => x.textContent!.replace(/\u2060/g, ''));
      expect(notes.filter((x) => want.test(x)), head).toHaveLength(1);
      cleanup();
    }
  });
  it('同一节同一句只配一次；自己写了提醒的不配；平常话不配', () => {
    expect(page('## 一\n\n犯之伤胎。\n\n- 主损胎\n- 也伤胎').querySelectorAll('.dj-now')).toHaveLength(1);
    cleanup();
    expect(page('## 一\n\n真生病了先看医生。\n\n病人必死。').querySelector('.dj-now')).toBeNull();
    for (const t of ['长生、沐浴、冠带、临官、帝旺、衰、病、死、墓、绝、胎、养', '丧门、死符、病符', '治產難方', '病者不死', '出行宜早']) expect(nowSay(t), t).toBe('');
  });
});

describe('书目还没到就点了检索结果（地址里书号是空的）', () => {
  const q = new URLSearchParams({ b: '', d: 'dianji/B081.md' }), ent = 'free' as never;
  const index = { fields: [{ id: 'zeri', books: [{ id: 'B081', field: 'zeri', title: '《中华择吉》', author: '李少林主编', era: '当代', about: '讲择吉', method: '查表', toc: [], docs: [{ path: 'dianji/B081.md', title: '白话讲解' }] }] }] } as never;
  it('先说正在取，书目到了自己显示那本书；取不到给「重试」', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    const retryIndex = vi.fn(), at = { ent, retry: () => {}, from: '', retryIndex };
    const r = render(<BookPage ctx={{ ...at, index: null }} q={q} />);
    expect(r.container.textContent).toContain('正在取书目');
    r.rerender(<BookPage ctx={{ ...at, index: null, indexError: new Error('x') }} q={q} />);
    fireEvent.click(screen.getByRole('button', { name: '重试' }));
    expect(retryIndex).toHaveBeenCalled();
    r.rerender(<BookPage ctx={{ ...at, index }} q={q} />);
    expect(r.container.textContent).not.toContain('书目里没有这本书');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('中华择吉');
    vi.unstubAllGlobals();
  });
});

describe('相书、梦、检索的几条（w14f、w15m）', () => {
  const links = { gz: () => '', event: () => null } as never;
  it('相书每一节的断语上方都写着「不必当作对某个人的定论」；落点离得远的，旁边再写一次', () => {
    const sec = doc('B082').split(/\n(?=#{1,6} )/).find((s) => s.startsWith('### 论眼'))!;
    const el = render(<Markdown src={sec} path="dianji/B082.md" links={links} />).container, note = el.querySelector('.dj-now')!;
    expect(note.textContent).toContain('定论');
    expect(note.compareDocumentPosition(el.querySelector('table')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    cleanup();
    const long = `### 论眼\n\n| 相 | 主 |\n|---|---|\n${Array.from({ length: 20 }, (_, i) => `| 样子${i} | 凶死 |`).join('\n')}`;
    const far = render(<Markdown src={long} path="dianji/B082.md" links={links} line={20} terms={['样子15']} cite={() => ''} />).container;
    expect(far.querySelectorAll('.dj-now')).toHaveLength(2);
  });
  const ent = 'member' as never, book = { id: 'B084', field: 'zeri', title: '《四民月令》', author: '', era: '', about: '', method: '', toc: [], docs: [{ path: 'dianji/B084.md', title: '白话讲解' }] };
  const index = { fields: [{ id: 'zeri', books: [book] }] } as never;
  const search = (q: string, total: number) => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ total, locked: 0, books: [{ id: 'B084', field: 'zeri', title: '《四民月令》', n: total }], hits: total ? [{ book: '《四民月令》', path: 'dianji/B084.md', title: '白话讲解', heading: '', text: '進酒次第，當從小起', line: 3 }] : [] }), { status: 200, headers: { 'content-type': 'application/json' } })));
    return render(<SearchPage ctx={{ ent, retry: () => {}, from: '', index }} p={new URLSearchParams({ q })} />);
  };
  it('带逗号的整句有结果时，不说「这里还没有这一条」', async () => {
    const r = search('進酒次第，當從小起', 1);
    await vi.waitFor(() => expect(r.container.textContent!.replace(/\u2060/g, '')).toContain('共 1 处'), { timeout: 20000 });
    await new Promise((x) => setTimeout(x, 300));
    expect(r.container.textContent).not.toContain('这里还没有这一条');
    vi.unstubAllGlobals();
  });
  it('已经在「占梦」这一页，不再给「古人怎么占梦」', async () => {
    const r = search('占梦', 1);
    await vi.waitFor(() => expect(r.container.textContent!.replace(/\u2060/g, '')).toContain('共 1 处'), { timeout: 20000 });
    expect(r.container.textContent).not.toContain('古人怎么占梦');
    vi.unstubAllGlobals();
  });
  it('几个同义的叫法只拿一个去搜，读屏不念竖线', () => {
    expect(muluAsk('诅咒别人会灵吗', new Date(2026, 11, 30))?.w ?? '').not.toContain('|');
  });
  it('两部书前后不再打架：斗首五气、水年月禽', () => {
    const read = (p: string) => readFileSync(resolve('../../docs', p), 'utf8');
    expect(read('knowledge/zeri/B098-三台通书正宗.md')).toMatch(/生山者为\*\*贪官\*\*[^。]*克山者为\*\*破鬼/);
    for (const p of ['dianji/B043.md', 'dianji/B043-表.md']) expect(read(p)).toContain('| 角 | 室 | 星 | 牛 | 参 | 心 | 胃 |');
  });
});

it('宋体里的品牌名：圆点单独画，不显得像「 · 」（w23f）；目录里只写「免费」（w21f）', () => {
  const el = render(<Markdown src={'这和问卦•黄历「典籍」里的书不同。'} path="dianji/B092.md" links={{ gz: () => '', event: () => null } as never} />).container;
  expect(el.textContent!.replace(/\u2060/g, '')).toContain('问卦•黄历「典籍」');
  expect(el.querySelector('.nm-dot')!.textContent).toBe('•');
  expect(readFileSync(resolve('src/ui/dianji/DianjiBook.tsx'), 'utf8')).not.toContain('免费试读');
});

describe('孕产、小儿、克夫克妻这类重话（w56m 高 1）', () => {
  const links = { gz: () => '', event: () => null } as never, SAY = '旧时说法，没有医学依据；身体不舒服找医生。';
  const text = (e: Element) => e.textContent!.replace(/\u2060/g, '');
  const part = (b: string, h: string) => doc(b).split(/\n(?=#{1,6} )/).find((x) => x.replace(/^#+ /, '').startsWith(h))!;
  it('胎神、埋儿宿、安床凶方、小儿关煞：每一节开头都有那一句，在正文前面', () => {
    for (const [b, h] of [['B050', '胎神'], ['B050', '旧时安床忌'], ['B050', '安床凶方'], ['B079', '下卷 · 小儿关煞'], ['B013', '小儿诸事与关煞']]) {
      const el = render(<Markdown src={part(b, h)} path={`dianji/${b}.md`} links={links} />).container;
      expect(text(el), `${b} ${h}`).toMatch(/没有医学依据|看医生|听医生|就医/);
      if (b === 'B050') expect(text(el.querySelector('h1, h2, h3, h4, h5')!.nextElementSibling!), h).toBe(SAY);
      cleanup();
    }
  });
  it('「埋儿」「坠胎」先收着，点开一个字不少；检索点进来的那一条直接打开', () => {
    const src = part('B050', '旧时安床忌'), md = (p: object) => render(<Markdown src={src} path="dianji/B050.md" links={links} {...p} />).container;
    const el = md({}), d = el.querySelector('details.dj-heavy') as HTMLDetailsElement;
    expect(d.open).toBe(false); expect(text(el)).not.toContain('养最难'); expect(text(d)).toBe('旧时用语较重，点开看');
    d.open = true; fireEvent(d, new Event('toggle'));
    expect(text(el)).toContain('犯此孩儿养最难');
    cleanup();
    const hit = md({ line: 3, terms: ['孩儿'], cite: () => '' });
    expect(text(hit)).toContain('犯此孩儿养最难');
    expect(text(hit.querySelector('li')!)).toContain(SAY); // 段头那句滚出屏外了，旁边也有
    cleanup();
    const bed = render(<Markdown src={part('B050', '安床凶方')} path="dianji/B050.md" links={links} />).container;
    expect(text(bed)).not.toContain('坠胎'); expect(bed.querySelector('table')).toBeTruthy();
  });
  it('克妻、绝嗣同样；没有的不收；解梦书、辨伪的不收', () => {
    const md = (src: string, path = 'dianji/B080.md') => render(<Markdown src={src} path={path} links={links} />).container;
    const el = md('### 神煞\n\n- **亡神**在日支克妻。\n- 驿马主走动。\n- 天喜主喜事。');
    expect(text(el)).toContain('旧时说法，没有依据，不必当真。'); expect(text(el)).toContain('亡神：旧时用语较重，点开看'); expect(text(el)).toContain('驿马主走动');
    cleanup();
    expect(md('### 甲\n\n埋兒得金，天感其孝。', 'knowledge/minsu/B102-03.md').querySelector('.dj-heavy')).toBeNull();
    expect(md('### 甲\n\n克妻之说无稽，不足道。').querySelector('.dj-heavy')).toBeNull();
    expect(nowSay('土克子水、金克妻宫')).toBe('');
  });
});
