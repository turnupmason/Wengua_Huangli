/** 第三十批第 6 组（典籍）：呈现、检索、阅读、跳转的改动，一条一测。 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanDoc, cleanText, pageHead, registerText } from '../src/domain/dianjiClean';
import { DIANJI_GUIDES, DREAM_TERMS } from '../src/domain/dianji';
import { sayLite } from '../src/domain/say';
import { tidy, tidyBook } from '../src/ui/tidy';
import { backLabel, gzOf, pickOf } from '../src/ui/dianji/DianjiBook';
import { jieHash } from '../src/domain/jieQuotes';
import { JieFound } from '../src/ui/dianji/JieView';
import { Markdown, autoCut, cellLines, highlight, foldSections, foldSub, headRows, isFanText, parseMarkdown, readAt, signNote } from '../src/ui/dianji/Markdown';

afterEach(() => { cleanup(); localStorage.clear(); });
const K = 'knowledge/zeri/x.md';
const css = readFileSync(resolve('src/ui/dianji/dianjiPages.css'), 'utf8');
// 2026-12-25 典籍首页另成一包：翻书、检索在 DianjiBook，零碎的在 dianjiBits
const view = ['DianjiView', 'DianjiBook', 'dianjiBits'].map((f) => readFileSync(resolve(`src/ui/dianji/${f}.tsx`), 'utf8')).join('\n');

describe('简体篇不再露出「换成简体看」', () => {
  it('扩展区的字、换完长短不一的词不让后面错位', () => {
    const jian = '𥕦𣴑' + '民间流传最广的择日与杂占合集，嫁娶入宅动土出行安葬开市栽种等数十种事的吉日与禁忌。'.repeat(8);
    expect(isFanText(jian)).toBe(false);
    expect(isFanText('黃帝問曰：人之居處動靜勇怯，脈亦為之變乎？岐伯對曰：凡人之驚恐恚勞動靜，皆為變也。'.repeat(5))).toBe(true);
  });
});

describe('清理内部话时不误伤正文', () => {
  it('「仓库」是书里的用事（开仓库、修仓库），照留；说我们自己的照去', () => {
    expect(cleanText('九空是月内杀神；其日忌修造仓库、出入货财。', {}, true)).toContain('修造仓库');
    expect(cleanText('开仓库出货财忌有月虚天贼。', {}, false)).toContain('开仓库');
    expect(cleanText('推法见下；本仓库已收书三种。吉日照旧。', {}, true)).toBe('推法见下；吉日照旧。');
  });
  it('反引号里的分号不拦腰切：不剩半个反引号', () => {
    const out = cleanDoc('- `五虚 | 季 | 春木旺→金局绝；夏火旺→水局绝；笔记者注） | 开仓库`', {}, K);
    expect((out.match(/`/g) ?? []).length % 2).toBe(0);
    expect(out).toContain('夏火旺→水局绝');
    expect(out).not.toContain('笔记者');
  });
  it('标题里的「；供核」「程序化」去掉，标题留着；裁决编号不给读者看', () => {
    expect(cleanDoc('#### 番禽／到将的程序化解读（原书只给口诀，无数值例题；供核）\n\n前提：宿与宫照掌位对。', {}, K).split('\n')[0]).toBe('#### 番禽／到将的解读（原书只给口诀，无数值例题）');
    expect(cleanDoc('- 下册作盈＝十五、虚＝月尾，D-0026 第 3 条已据此定。等级照旧。', {}, K)).toBe('- 下册作盈是十五、虚是月尾。等级照旧。');
    expect(cleanDoc('半黑圈左右按像素灰度比对判定。', {}, K)).toBe('半黑圈左右按图判定。');
    expect(cleanDoc('以上读法按 《剋择讲义》 q89 翻禽例推算相合。', {}, K)).not.toMatch(/q89/);
  });
  it('表里的原稿行号、起始段不显示；「逆、顺」和第几行照留', () => {
    const t = (head: string, rows: string[]) => [`| ${head} |`, `|${head.split('|').map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r} |`)].join('\n');
    expect(cleanDoc(t('# | 行 | 天象', ['1 | 226 | 日晕', '2 | 227–228 | 月晕']), {}, K)).not.toMatch(/行|226|227/);
    expect(cleanDoc(t('行 | 内容', ['1 | 甲', '2 | 乙', '3 | 丙']), {}, K)).toContain('| 行 |');
    expect(cleanDoc(t('行 | 宫', ['逆 | 坎', '顺 | 离']), {}, K)).toContain('逆');
    expect(cleanDoc(t('篇名 | 起始段', ['毕法赋 | 4027']), {}, K)).not.toMatch(/起始段|4027/);
  });
});

describe('正文怎么排', () => {
  const md = (src: string) => render(<Markdown src={src} path="dianji/x.md" links={{ resolve: () => null }} />).container;
  it('篇首、篇尾、连着的分隔线不留', () => {
    expect(parseMarkdown('---\n\n甲\n\n---\n\n---\n\n乙\n\n---\n').map((b) => b.t)).toEqual(['p', 'hr', 'p']);
  });
  it('『…』里的原句单独一个样子；格子里的 <br> 是换行', () => {
    const c = md('问：脉也随之变吗？『黃帝問曰：脈亦為之變乎？』\n\n| 甲 | 乙 |\n|---|---|\n| 上<br>下 | 丙 |\n');
    expect(c.querySelector('.dj-yuan')?.textContent).toBe('『黃帝問曰：脈亦為之變乎？』');
    expect(c.querySelector('td br')).toBeTruthy();
    expect(c.textContent).not.toContain('<br>');
    expect(css).toMatch(/\.dj-md \.dj-yuan \{ color: var\(--mo-3\); white-space: normal/); // 包进不折行小块时里面照常折行
  });
  it('短字栏的表头整行排；有八个字以上的格的中等栏至少排得下三个字', () => {
    const c = md('| 方位（地支） | 子年在此的神煞 |\n|---|---|\n| 子 | 太岁、金神、岁刑一类都在这一方 |\n| 丑 | 太阳、天乙贵人 |\n');
    expect(c.querySelector('th')?.className).toBe('is-short is-fit');
    expect(css).toMatch(/\.dj-md \.dj-table:not\(\.is-compact\):not\(\.is-day-list\) td\.is-mid8 \{ min-width: 4\.2em; \}/);
    const t = md('| 纪 | 年份 | 天象 |\n|---|---|---|\n| 赫曦 | 戊子、戊午、戊寅、戊申 | 火星明亮些 |\n| 敦阜 | 六个甲年 | 土星明亮些 |\n');
    expect([...t.querySelectorAll('tbody tr:first-child td')].map((x) => x.className)).toEqual(['is-short', 'is-mid is-mid8', 'is-mid']);
    expect(css).toMatch(/th\.is-fit:first-child \{ white-space: nowrap; \}/);
  });
  it('从「出处」跳进来的那一节标题带记号', () => {
    Element.prototype.scrollIntoView = () => {}; // jsdom 没有
    const c = render(<Markdown src={'## 甲\n\n一\n\n## 居家与器用\n\n二\n'} path="dianji/x.md" links={{ resolve: () => null }} section="居家与器用" />).container;
    expect(c.querySelector('.dj-hit')?.textContent).toBe('居家与器用');
  });
});

describe('读到哪、怎么回去', () => {
  it('每篇各记各的；坏数据不认', () => {
    localStorage.setItem('dj-read-docs-v1', JSON.stringify({ 'a.md': [120, 42], 'b.md': [0, 5], 'c.md': 'x' }));
    expect(readAt('a.md')).toEqual({ line: 120, percent: 42 });
    expect(readAt('b.md')).toBeNull();
    expect(readAt('c.md')).toBeNull();
    expect(readAt('d.md')).toBeNull();
    localStorage.setItem('dj-read-docs-v1', '{坏');
    expect(readAt('a.md')).toBeNull();
  });
  it('从今日、选日子、推算进来才给「回去」，典籍里自己翻的不给', () => {
    expect(backLabel('#/today?d=2026-12-24')).toBe('今日');
    expect(backLabel('#/pick?e=banjia')).toBe('选日子');
    expect(backLabel('#/tuisuan/hehun')).toBe('推算');
    expect(backLabel('#/dianji/search?q=x')).toBe('检索结果');
    expect(backLabel('')).toBeNull();
    expect(view).toMatch(/history\.back\(\)/); // 回去走后退：落回原来的位置
  });
});

describe('首页和检索', () => {
  it('「按事先读」手机上一行左右滑；随手看的小事排在前面', () => {
    expect(css).toMatch(/max-width: 680px\) \{\s*\.app \.dj-guide-tabs \{ flex-wrap: nowrap; overflow-x: auto/);
    expect(DIANJI_GUIDES.map((g) => g.id).slice(0, 6)).toEqual(['jiehun', 'banjia', 'kaiye', 'chuxing', 'kaoshi', 'meng']);
  });
  it('「有原文」的标记和「白话讲解」不一个样', () => {
    expect(css).toMatch(/\.dj-tag\.is-free \{ border-color: var\(--amber\); color: var\(--amber\)/);
  });
  it('搜一件事指到选日子：古名先换回平常说法；一个字的、说梦的不猜', () => {
    expect(pickOf('嫁娶')?.id).toBe('jiaqu');
    expect(pickOf('移徙')?.id).toBe('banjia');
    expect(pickOf('搬家')?.id).toBe('banjia');
    expect(pickOf('水')).toBeNull();
    expect(pickOf('梦见搬家')).toBeNull();
    expect(pickOf('阿凡达')).toBeNull();
  });
  it('搜干支给下一个这样的日子；六十甲子里没有的不给', () => {
    expect(gzOf('甲子')).toBe('甲子');
    expect(gzOf(' 癸亥日 ')).toBe('癸亥');
    expect(gzOf('甲丑')).toBeNull();
    expect(gzOf('甲子年')).toBeNull();
  });
});

/* ── 第二轮（D-0047）：录入痕迹、算式、表格、标题级数、展开、面包屑 ── */
const docs = (p: string) => readFileSync(resolve('../../docs', p), 'utf8').replace(/\r/g, '');

describe('按页分节的标题显示成小节名', () => {
  it('页码去掉，留书里的题目；接上页的那几项不重复报', () => {
    expect(pageHead('PDF p.130（书 107）——奇门遁甲占事：出行、走失、生育')).toBe('奇门遁甲占事：出行、走失、生育');
    expect(pageHead('PDF 218–219 四、奇特的择吉心理；(一)婚姻的择吉需要')).toBe('四、奇特的择吉心理；(一)婚姻的择吉需要');
    expect(pageHead('梦见蛇｜PDF 页 197')).toBe('梦见蛇');
    expect(pageHead('PDF p.141（书 118）——岁刑（下）；月神吉凶（上）')).toBe('月神吉凶');
    expect(pageHead('PDF p.150——□民间禁忌 + 图 3')).toBe('民间禁忌');
  });
  it('只有页码的、不是这种格式的不动', () => {
    expect(pageHead('PDF 74＝卷二 1a')).toBe('第一叶 正面'); // 康熙本按叶录，页号换成第几叶
    for (const h of ['PDF 12', 'PDF p.9——见上表', '三、推法', 'p057（书页 42）已录']) expect(pageHead(h)).toBe(h);
  });
  it('「（见下页）」不留，「见上页」说成「见上文」；《择吉术》的章节记号不带', () => {
    expect(cleanText('十二建除见下表（见下页）。', {}, true)).toBe('十二建除见下表。');
    expect(cleanText('推法见上页。', {}, true)).toBe('推法见上文。');
    const out = cleanDoc('## 甲\n\n- **□民间禁忌**：正文一句。\n- 以下是「○ 说命」一节。\n', {}, 'knowledge/zeri/B083-择吉术-2-吉日与协纪.md');
    expect(out).not.toMatch(/[□○●]/);
    expect(out).toContain('**民间禁忌**：正文一句。');
  });
  it('《择吉术》三册显示出来没有「PDF」、没有 g_T 这类记号', () => {
    for (const f of ['1-诸术', '2-吉日与协纪', '3-禽星易见']) {
      const p = `knowledge/zeri/B083-择吉术-${f}.md`;
      const out = cleanDoc(docs(p), {}, p);
      expect(out).not.toMatch(/PDF|g_[A-Za-z]|g\*|```/);
    }
  });
});

describe('机读表拿来当键的标题：原稿不动，显示时收拾', () => {
  it('《择吉术》禽星三条', () => {
    const out = cleanDoc('## 3. 二十八宿名\n\n### 3.1 二十八宿名（宿＋七曜＋禽），按原书四列排印顺序\n\n甲。\n\n### 6.3 算法（可编程）\n\n乙。\n\n### 6.6 年禽、月禽（年上起月）（p.341 首段，书 p.318）\n\n丙。\n', {}, K);
    expect(out).toContain('### 二十八宿名（宿＋七曜＋禽）\n');
    expect(out).toContain('### 推法\n');
    expect(out).toContain('### 年禽、月禽（年上起月）\n');
    const keep = cleanDoc('## 甲\n\n### 3.1 择吉之法（p3，作者自述的选日步骤）\n\n乙。\n\n### 候气经式章（p1 左 – p6 左）\n\n丙。\n', {}, K);
    expect(keep).toContain('### 择吉之法（作者自述的选日步骤）'); // 括注里带着别的话的照旧，只去页码
    expect(keep).toContain('### 候气经式章\n');
  });
  it('原稿里这三条标题还是机读表的键', () => {
    const md = readFileSync(resolve('../../docs/knowledge/zeri/B083-择吉术-3-禽星易见.md'), 'utf8');
    const keys = Object.keys(JSON.parse(readFileSync(resolve('../../docs/sources/data/B083-qinxing.json'), 'utf8')).sections);
    for (const k of keys.filter((x) => /^(?:3\.1|6\.3|6\.6) /.test(x))) expect(md).toContain(`### ${k}\n`.replace(/\n$/, ''));
    expect(keys.filter((x) => /^(?:3\.1|6\.3|6\.6) /.test(x))).toHaveLength(3);
  });
});

describe('括注：记号去掉，算式、读音留着', () => {
  it('算式不少半截', () => {
    expect(cleanText('天盘支 X 临地盘 ＝ 时支 ＋（X − 月将）', {}, true)).toBe('天盘支 X 临地盘 ＝ 时支 ＋（X − 月将）');
    expect(cleanText('男 n 岁 = 丙寅 + (n−1)；女 n 岁 = 壬申 − (n−1)。', {}, true)).toBe('男 n 岁 = 丙寅 + (n−1)；女 n 岁 = 壬申 − (n−1)。');
    expect(cleanText('s ＝ 矢(b)；位 = (s + k mod 3) mod 5。', {}, true)).toBe('s ＝ 矢(b)；位 = (s + k 除以 3 取余数) 除以 5 取余数。');
    expect(cleanText('闰余 ＝ 闰积 mod 朔实。', {}, true)).toBe('闰余 ＝ 闰积 除以朔实取余数。');
  });
  it('读音、外文原词留着', () => {
    expect(cleanText('卫国姞（jí）姓孔氏。', {}, true)).toBe('卫国姞（jí）姓孔氏。');
    expect(cleanText('似曾相识（déjà vu）的梦。', {}, true)).toBe('似曾相识（déjà vu）的梦。');
  });
  it('页码、文件、代号、分条号照去', () => {
    expect(cleanText('三奇十三格（p340–341）；不将（PDF 12）；天辅时表（JSON「天辅时」）。', {}, true)).toBe('三奇十三格；不将；天辅时表。');
    expect(cleanText('吴中甫例（J4K06、J4K07）：正文。', {}, true)).toBe('吴中甫例：正文。');
    expect(cleanText('飞大煞（feigong「飞大煞」）：通书。', {}, true)).toBe('飞大煞：通书。');
    expect(cleanText('牛头天王神话要点（L–）', {}, true)).toBe('牛头天王神话要点');
    expect(cleanDoc('## （c）书中印误\n\n正文。', {}, K).split('\n')[0]).toBe('## 书中印误');
  });
  it('括注里有分号的不从中间切：整句去就整句去，不留后半截', () => {
    expect(cleanText('整理者核对，大体合声母五行（b p m → 水；d t n → 火），夹杂字义。卦用字约六成合。', {}, true)).toBe('卦用字约六成合。');
    expect(cleanText('时禽 = 元首 + 12·d + h（mod 28；d = 第 d 日）。', {}, true)).toBe('时禽 = 元首 + 12·d + h（除以 28 取余数；d = 第 d 日）。');
  });
  it('前一句去掉、括号没关上：后半个括号跟着去', () => {
    expect(cleanText('宜忌列表字小不能逐字辨（宜含祭祀；忌含解除、破土）。值日吉神照留。', {}, true)).toBe('值日吉神照留。');
    // 后半截里另有括号的是正文，不跟着去
    expect(cleanText('核对通行歌诀（冬至一七四；夏至九三六）：大寒印「三九五」（通行三九六）。', {}, true)).toContain('通行三九六');
  });
});

describe('表格', () => {
  it('格里以「在」「见」收尾的不当残句去掉（《开元占经》「彗星见」、表头「人神所在」）', () => {
    const out = cleanDoc('## 甲\n\n| 日 | 人神所在 |\n|---|---|\n| 甲 | 彗星见 |\n| 乙 | 详见 |\n', {}, K);
    expect(out).toContain('| 日 | 人神所在 |');
    expect(out).toContain('| 甲 | 彗星见 |');
  });
  it('格里写的「\\|」是字，不多切出一格', () => {
    const out = cleanDoc('## 甲\n\n| 时日 | 祀事 |\n|---|---|\n| 清明 | 祭帝王庙（原作「前祭一 \\| 帝王庙」） |\n', {}, K);
    expect(out.split('\n')[4].split(/(?<!\\)\|/).length).toBe(4);
    expect(out).toContain('祭帝王庙');
  });
  it('「#」栏的「4a」显示成 4，接着的「4b」空着', () => {
    const out = cleanDoc('## 甲\n\n| # | 出处 | 天象 |\n|---|---|---|\n| 3 | 甘氏曰 | 天棓 |\n| 4a | 班固曰 | 岁星赢 |\n| 4b | 班固曰 | 东北 |\n', {}, K);
    expect(out).toContain('| 4 | 班固曰 | 岁星赢 |');
    expect(out).toMatch(/\|\s*\| 班固曰 \| 东北 \|/);
  });
  it('《六壬大全》逐段稿的表有表头', () => {
    expect(cleanDoc('## 甲\n\n| 段 | 知识点 |\n|---|---|\n| 12 | 天乙贵人居中。 |\n', {}, 'knowledge/liuren/B045/逐段/01-段0000-0879.md')).toContain('| 内容 |');
  });
  it('资料里那几张表每行格数和表头一样；没有只剩表头的空表', () => {
    const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').length;
    // 按表头那一行找，不写死行号：表上面加一句话就会挪位
    for (const [p, head] of [['dianji/B007-表.md', '| 日 | 部位 | 一云 |'], ['dianji/B007-表.md', '| 时 | 部位 | 一云 |'], ['dianji/B013-表.md', '|生年|10|20|30|40|50|60|70|80|90|'], ['dianji/B085-表.md', '|字|篇|拆法取象|断|']] as const) {
      const L = docs(p).split('\n'), at = L.findIndex((l) => l.trim() === head) + 1;
      expect(at, `${p} ${head}`).toBeGreaterThan(0);
      for (let i = at + 1; L[i]?.startsWith('|'); i++) expect(`${p}:${i + 1}:${cells(L[i])}`).toBe(`${p}:${i + 1}:${cells(L[at - 1])}`);
      expect(L[at + 1].trim().endsWith('|')).toBe(true);
    }
    const p = 'knowledge/qiming/B093-姓名判断术批判.md';
    const out = cleanDoc(docs(p), {}, p).split('\n');
    expect(out.filter((l, i) => /^\|[\s|:-]*-[\s|:-]*\|$/.test(l) && !(out[i + 1] ?? '').startsWith('|'))).toEqual([]);
  });
});

describe('标题不跳级', () => {
  it('二级下面直接四级的显示成三级，兄弟一起降；本来不跳的不动', () => {
    const src = '## 甲\n\n一。\n\n#### 乙\n\n二。\n\n#### 丙\n\n三。\n\n### 丁\n\n四。\n\n#### 戊\n\n五。\n';
    expect(cleanDoc(src, {}, K).split('\n').filter((l) => l.startsWith('#'))).toEqual(['## 甲', '### 乙', '### 丙', '### 丁', '#### 戊']);
    expect(cleanDoc('### 甲\n\n一。\n\n## 乙\n\n二。\n', {}, K).split('\n').filter((l) => l.startsWith('#'))).toEqual(['### 甲', '## 乙']);
  });
});

describe('全部展开、面包屑、回去', () => {
  it('点「全部展开」马上说「正在展开…」，分两拨摊开', async () => {
    const src = Array.from({ length: 6 }, (_, i) => `## 第${i + 1}节\n\n${Array.from({ length: 30 }, (_, k) => `第 ${k} 段正文。`).join('\n\n')}\n`).join('\n'); // 段数过了折叠的线才有这个按钮
    const c = render(<Markdown src={src} path="dianji/x.md" links={{ resolve: () => null }} />).container;
    const btn = c.querySelector('.dj-fold-all button') as HTMLButtonElement;
    expect(btn).toBeTruthy();
    fireEvent.click(btn);
    expect(btn.textContent).toBe('正在展开…');
    expect(btn.getAttribute('aria-busy')).toBe('true');
    await waitFor(() => expect(btn.textContent).toBe('全部收起'));
    expect(btn.getAttribute('aria-busy')).toBe('false');
  });
  it('面包屑书名打头的书名号单独一格，收半格；上一页由 App 传进来，不在公共文件里自己听', () => {
    expect(view).toMatch(/<span className="dj-q0">\{book\.title\[0\]\}<\/span>/);
    expect(css).toMatch(/\n\.app \.dj-crumb \.dj-q0 \{ display: inline-block; line-height: normal; margin-inline-start: -0\.5em; \}/);
    expect(readFileSync(resolve('src/domain/dianji.ts'), 'utf8')).not.toMatch(/hashchange|cameFrom/);
    expect(readFileSync(resolve('src/ui/App.tsx'), 'utf8').match(/<DianjiView key=\{nav\} hash=\{route\.hash\} from=\{from\.current\}/g)?.length).toBe(2);
    expect(view).toMatch(/history\.state\?\.djFrom as string \| undefined\) \?\? `#\$\{prev\}`/); // App 传的是去掉 # 的那段，这里补上
  });
});


describe('《解梦灵书》卷二逐叶原文放出来（D-0047 第 74 条）', () => {
  it('一栏原文：接续、换行、行号、位置话去掉；一条一行，逐时一支一行', () => {
    expect(registerText('标题 債不日　（小字）此日最忌放債　图（八格）：右列「自如」　文：大月從初一起｜爵祿向自如（下接 p40L）')).toBe('債不日　此日最忌放債<br>图（八格）：右列「自如」<br>文：大月從初一起爵祿向自如（接下一叶）');
    expect(registerText('右段（逐時斷鴉鳴续）酉　主喜信至大吉｜戌　主有貴人大吉　○逐時斷火笑吉凶｜子　主有外面煩惱（下接 p45L）　左段（定節氣续）九回幹食｜支中節氣同')).toBe('右段　酉　主喜信至大吉<br>戌　主有貴人大吉<br>○逐時斷火笑吉凶<br>子　主有外面煩惱（接下一叶）<br>左段　九回幹食支中節氣同');
    expect(registerText('孫真人調論神云凡夢皆緣夢魂後物（下接 p39L；「調論神」疑「調神論」）')).toBe('孫真人調論神云凡夢皆緣夢魂後物（「調論神」疑「調神論」）（接下一叶）');
    expect(registerText('午　左主酒食右主凶（下接 p47L？见备注）')).toBe('午　左主酒食右主凶'); // 拿不准接哪儿的不说
    expect(registerText('送之吉–c9 初二日［符］吞一道｜貼三道手足疼（初十日条）痛')).toBe('送之吉<br>初二日［符］吞一道貼三道手足疼痛');
    expect(registerText('吉慶之兆也符 鎮床帳怪符［符］書一道｜佩吉')).toBe('吉慶之兆也<br>鎮床帳怪符［符］書一道佩吉');
    expect(registerText('作客者獲利萬倍（下接 p43R）')).toBe('作客者獲利萬倍（接下一叶）'); // 原文里的「倍」不动
  });
  it('整篇：九成以上的字都在，录入记号一个不露', () => {
    const P = 'knowledge/minsu/B101-解梦灵书-卷二杂占.md';
    const raw = readFileSync(resolve('../../docs', P), 'utf8');
    const out = cleanDoc(raw, {}, P);
    expect(out.split('\n')).toHaveLength(raw.replace(/\r/g, '').split('\n').length); // 行号不变
    expect(out.match(/^\*\*[上下]栏\*\*<br>/gm)?.length).toBe(99);
    expect(out).toMatch(/^## 二、逐叶全文\n原书每半叶分上下两栏.*［符］是原书画着符的地方。\n### 上官出行指掌之圖$/m); // 怎么读、记号是什么，先说
    expect(parseMarkdown(out).filter((b) => b.t === 'h' && b.level === 3)).toHaveLength(48);
    expect((out.match(/[\u3400-\u9fff]/g) ?? []).length).toBeGreaterThan(14000); // 原先 1 300 多
    for (const re of [/｜/, /下接|上接/, /续[）)]/, /p\d\d[LR]?/, /\bc\d/, /已看过|核定|盘点|复核/, /\d\s*倍/, /[\ue000-\uefff\u0003]/, /[A-Za-z]{2,}(?<!br)/]) expect(out.split('\n').filter((l) => re.test(l.replace(/<br>/g, ''))).map((l) => l.slice(0, 60))).toEqual([]);
  });
});

describe('第三轮：显示上的几处（D-0047 第 75–77 条）', () => {
  it('「#」栏整栏只有一条（1a、1b 拆两行）的去掉；有几条的照旧', () => {
    const one = cleanDoc('# x\n\n| # | 原文 | 白话 |\n|---|---|---|\n| 1a | 甲 | 乙 |\n| 1b | 丙 | 丁 |\n', {}, K);
    expect(one).toContain('| 原文 | 白话 |');
    expect(one).not.toMatch(/\| # \|/);
    const two = cleanDoc('# x\n\n| # | 原文 | 白话 |\n|---|---|---|\n| 1a | 甲 | 乙 |\n| 1b | 丙 | 丁 |\n| 2 | 戊 | 己 |\n', {}, K);
    expect(two).toMatch(/\| # \|/);
    expect(two).toMatch(/\| ?1 ?\|/);
  });
  it('《协纪》月表附录：推算比对、检查结果整节不显示；各月的「还有几条」标上月份', () => {
    const P = 'knowledge/zeri/B007/20-31-卷二十至三十一-月表.md';
    const out = cleanDoc(readFileSync(resolve('../../docs', P), 'utf8'), {}, P);
    for (const re of [/推算比对|规则比对|检查结果/, /模块/, /印误归一|规则无需改|校印误/, /^#{1,6} (?:补记|还有几条)\s*$/m, /与推算「成」不合/]) expect(out).not.toMatch(re);
    expect(out.match(/^## (?:正|[二三四五六七八九十]|十[一二])月还有几条$/gm)).toHaveLength(12);
    expect(out).not.toMatch(/推算不合|逐格比较|印误|安碓碨/); // 印错的字只记在书的校改记录里，不上页面
    const day = 'knowledge/zeri/B007/32-卷三十二-日表.md'; // 「OCR 校正」一节是录入时的改字表，整节不显示
    expect(cleanDoc(readFileSync(resolve('../../docs', day), 'utf8'), {}, day)).not.toMatch(/印作 \| 改为|77O|页眉，删/);
  });
  it('整行是整理时验算的话不显示；句子里带的算例照旧', () => {
    expect(cleanDoc('# x\n\n- **动物**｜p187：动物象征身体。\n- 正 丁卯｜二 癸卯\n', {}, K)).toBe('\n\n- **动物**：动物象征身体。\n- 正 丁卯｜二 癸卯\n'); // 页码去掉以后不留「｜：」；当分隔用的「｜」照旧
    expect(cleanDoc('# x\n\n- 略释：表中虚奎毕总在子辰申时。\n  （验：时禽每 4 时辰前进 48 ≡ 20 ≡ −8 宿，相差 8 宿。）\n', {}, K)).not.toMatch(/验：|≡/);
    expect(cleanDoc('# x\n\n- 推法：月将加亥减贵人支（验：申+10=午）。\n', {}, K)).toContain('申+10=午');
  });
  it('一节里小标题多、段数也多的，节里再折一层；小节之前的话、不大的节不折', () => {
    const big = ['## 甲', '开头的话', ...Array.from({ length: 80 }, (_, i) => `### 条${i}\n\n第${i}条的话`), '## 乙', '### 子', '话', '## 丙', '话'].join('\n\n');
    const blocks = parseMarkdown(big);
    const fold = foldSections(blocks)!;
    const sub = foldSub(blocks, fold);
    expect(fold.level).toBe(2);
    expect(sub[0]).toBe(-1); // 节标题
    expect(sub[1]).toBe(-1); // 小标题之前的话
    expect(sub[2]).toBe(2); // 头一个小标题管自己
    expect(sub[3]).toBe(2); // 和它下面的话
    expect(sub.slice(blocks.findIndex((b) => b.t === 'h' && b.text === '乙'))).toEqual([-1, -1, -1, -1, -1]); // 小的节不再折
    const { container } = render(<Markdown src={big} path="dianji/x.md" links={{ resolve: () => null }} />);
    const top = container.querySelector('details.dj-sec')!; // 头一节默认打开
    expect(top.querySelectorAll(':scope > details.dj-sub')).toHaveLength(80);
    expect(top.querySelectorAll(':scope > details.dj-sub[open]')).toHaveLength(0);
    expect(top.textContent).toContain('开头的话');
    expect(top.textContent).not.toContain('第3条的话');
    const d = top.querySelectorAll<HTMLDetailsElement>(':scope > details.dj-sub')[3];
    d.open = true; fireEvent(d, new Event('toggle'));
    expect(top.textContent).toContain('第3条的话');
  });
});
describe('表格里的干支日：能点的范围撑大（press-audit 报的 4 处）', () => {
  it('不排成小格的也包一层，撑出来的那一圈垫在所有日子的字下面', () => {
    const src = '| 月 | 吉日 |\n|--|--|\n| 正月 | 甲子、癸巳 丙寅 |';
    const { container } = render(<Markdown src={src} path="dianji/B018.md" links={{ resolve: () => null }} gz />);
    const run = container.querySelector('td > span.dj-gz-run');
    expect(run?.textContent).toBe('甲子、癸巳 丙寅');
    expect(run?.querySelectorAll(':scope > a.dj-gzday')).toHaveLength(3);
    // 那一圈在外面那层自己的叠放次序里垫底（z-index -1），后一个日子的字压在前一个的圈上面
    expect(css).toMatch(/:is\(\.dj-gz-run, \.dj-day-grid\) \{ isolation: isolate; pointer-events: none; \}/);
    expect(css).toMatch(/> a\.dj-gzday \{ position: relative; pointer-events: auto; \}/);
    expect(css).toMatch(/\.dj-gz-run \{ display: block; \}/); // iPhone：行内的一层那一圈点不着
    expect(css).toMatch(/> a\.dj-gzday::after \{ content: ''; position: absolute; inset: -10px; z-index: -1; \}/);
  });
});

describe('行首的开括号顶到左边线、时辰名不拆（line-start 三档查出来的）', () => {
  const md = (src: string) => render(<Markdown src={src} path="dianji/x.md" links={{ resolve: (p) => `#/x?${p}` }} />).container;
  it('折起的节标题：开括号前补的半格在不拆的块外面（收进前一块），不跟着括号折到下一行', () => {
    const big = ['## 三、祈福还愿日期（许真君日期）', ...Array.from({ length: 160 }, (_, i) => `第${i}段`), '## 乙', '话', '## 丙', '话'].join('\n\n');
    const h = md(big).querySelector('details.dj-sec > summary h3')!;
    expect(h.textContent).toBe('三、祈福还愿日期（许真君日期）');
    const open = [...h.querySelectorAll('.pq-l')].find((x) => x.textContent === '（')!;
    expect(open.parentElement!.className).toBe('alm-nw');
    expect(open.previousElementSibling).toBeNull(); // 括号是它那一块的头一个，前面没有补的半格
    const pad = h.querySelector('.zw.zh')!;
    expect(pad.parentElement).not.toBe(open.parentElement); // 半格在前一块里
    expect(pad.parentElement!.textContent).toBe('三、祈福还愿日期'); // 序号和后面的字一块
  });
  it('原句『…』：前面是字的补半格再收，半格在原句那一块外面；前面是标点的只收；一段话打头的记段首', () => {
    const a = md('经文里写作『兩隅相拄而立』，后人改了。\n');
    const y = a.querySelector('.dj-yuan')!;
    expect(y.textContent).toBe('『兩隅相拄而立』，'); // 后面紧跟的标点带在一起：隔着标签的话收不了半个字，iPhone 还会把它单折到下一行行首
    expect(y.querySelector('.pq-l')!.textContent).toBe('『');
    expect(y.querySelector('.pq-r')!.textContent).toBe('』');
    // 补的半格和前一个字包成不拆的一小块：不会单独掉到下一行行首
    const g = y.previousElementSibling!;
    expect(g.className).toBe('alm-nw');
    expect(g.textContent).toBe('作');
    expect(g.lastElementChild!.className).toBe('zw zh');
    const b = md('受惊恐。『有所驚恐，喘出於肺』是原话。\n').querySelector('.dj-yuan')!;
    expect(b.querySelector('.pq-l')!.className).toBe('pq-l');
    expect(b.parentElement!.querySelector('.zw.zh')).toBeNull();
    const c = md('『四時五臟，病隨五味所宜也』是这一篇的话。\n').querySelector('.dj-yuan')!;
    expect(c.querySelector('.tw > .pq-l:first-child')!.className).toBe('pq-l pq-0');
    expect(c.parentElement!.tagName).toBe('P');
    expect(css).toMatch(/> :is\(b, \.dj-yuan, a, code\):is\(:first-child, br \+ \*\) > \.tw:first-child > :is\(\.pq-0/);
  });
  it('原句、链接里面的开括号同样收（『凝泣（澀）』超大字时「（」折到行首）；检索标亮时字不丢', () => {
    const y = md('注里说『凝泣（澀）』两个字。\n').querySelector('.dj-yuan')!;
    expect(y.textContent).toBe('『凝泣（澀）』');
    expect([...y.querySelectorAll('.pq-l')].map((x) => x.textContent)).toEqual(['『', '（']);
    expect(y.querySelector('.zw.zh')).not.toBeNull(); // 里面那个「（」前面补半格
    const link = md('详见[《协纪辨方书》卷五（义例三）](B007.md)一篇。\n').querySelector('a')!;
    expect(link.textContent).toBe('《协纪辨方书》卷五（义例三）');
    expect(link.querySelector('.pq-l')!.textContent).toBe('《');
    expect(link.previousElementSibling!.textContent).toBe('见');
    expect(link.previousElementSibling!.lastElementChild!.className).toBe('zw zh');
    const hit = render(<Markdown src={'注里说『凝泣（澀）』两个字。\n'} path="dianji/x.md" links={{ resolve: () => null }} terms={['凝泣']} />).container.querySelector('.dj-yuan')!;
    expect(hit.textContent).toBe('『凝泣（澀）』');
    expect(hit.querySelector('mark')!.textContent).toBe('凝泣');
  });
  it('时辰名连后面一个标点不拆；「时辰」「时候」不算', () => {
    const c = md('平常办事挑辰时、巳时、未時都可以，子时辰光不算，这个时候也不算。\n');
    const nw = [...c.querySelectorAll('.alm-nw')].map((x) => x.textContent);
    expect(nw).toEqual(expect.arrayContaining(['辰时、', '巳时、', '未時']));
    expect(nw.some((t) => /子时|时候/.test(t ?? ''))).toBe(false);
    expect(c.textContent).toContain('平常办事挑辰时、巳时、未時都可以，子时辰光不算');
  });
  it('数字、时辰名前面紧挨的开括号跟它包在一块（《鳌头通书大全》「「四十七年…」打头的引号顶不到左边线）', () => {
    const li = md('- 「四十七年」是康熙四十七年。\n').querySelector('li')!;
    expect(li.textContent).toBe('「四十七年」是康熙四十七年。');
    const first = li.firstElementChild!;
    expect(first.className).toBe('alm-nw');
    expect(first.textContent).toBe('「四十七年」');
    expect(first.firstElementChild!.className).toBe('pq-l pq-0'); // 段首：公共样式把这一块顶到左边线
    expect(li.firstChild).toBe(first); // 前面没有单留一个「「」
    const mid = md('- 书里写的（十二）是月份，「申时」是时辰。\n').querySelector('li')!;
    expect(mid.textContent).toBe('书里写的（十二）是月份，「申时」是时辰。');
    const nw = [...mid.querySelectorAll('.alm-nw')].map((x) => x.textContent);
    expect(nw).toEqual(expect.arrayContaining(['的', '（十二）', '「申时']));
    expect([...mid.querySelectorAll('.alm-nw')].find((x) => x.textContent === '的')!.lastElementChild!.className).toBe('zw zh');
  });
  it('开括号前面隔着空格的（原文拿空格当句读）、「数字 量词（」：括号到行首也顶得到边', () => {
    const a = md('與黃道日并行黃道方則不避孤虛 《萬年曆》二月寅日為兵吉。\n').querySelector('p')!;
    expect(a.textContent).toBe('與黃道日并行黃道方則不避孤虛 《萬年曆》二月寅日為兵吉。'); // 空格还在
    const nw = [...a.querySelectorAll('.alm-nw')];
    expect(nw.find((x) => x.textContent === '虛 ')!.lastElementChild!.className).toBe('zw zh'); // 空格、补的半格跟着前一个字
    expect(nw.find((x) => x.textContent === '《萬年曆》')!.firstElementChild!.className).toBe('pq-l');
    const b = md('太公 72 局，张良 18 局（阳九、阴九）。\n').querySelector('p')!;
    expect(b.textContent).toBe('太公 72 局，张良 18 局（阳九、阴九）。');
    expect([...b.querySelectorAll('.alm-nw')].map((x) => x.textContent)).toContain('18 局（阳'); // 括号在块中间，到不了行首
  });
  it('一段话打头就是加粗的书名：记段首、由样式顶格；前面有字的照句中的办', () => {
    expect(md('- **《鲁班经》**：开门的尺寸。\n').querySelector('li > b .pq-0')).not.toBeNull();
    const c = md('- 详见 **《鲁班经》**：开门的尺寸。\n').querySelector('li > b')!;
    expect(c.querySelector('.pq-0')).toBeNull();
    expect(c.querySelector('.pq-l')).not.toBeNull();
    expect(css).toMatch(/> :is\(b, \.dj-yuan, a, code\):is\(:first-child, br \+ \*\) > :is\(\.pq-0, \.alm-nw:has\(> \.pq-0:first-child\)\):first-child/);
    expect(css).toMatch(/\.dj-row-label > :is\(\.pq-0/);
    // 「十四」：数字块外面又被包了一层
    const td = md('| 日 | 说 |\n|--|--|\n| 「十四」 | 这一天的话写在这里比较长一些 |\n').querySelector('td')!;
    expect(td.textContent).toBe('「十四」');
    expect(td.querySelector('.pq-0')).not.toBeNull();
    expect(css).toMatch(/> \.alm-nw:is\(:first-child, br \+ \*\) > \.alm-nw:first-child:has\(> \.pq-0:first-child\)/);
  });
  it('<br> 后面另起的一行、反引号里的说明、上一篇下一篇的篇名：开括号同样管到', () => {
    // 表格格子里的 <br>：后一行开括号打头，记行首
    const td = md('| 名 | 说 |\n|--|--|\n| 甲乙 | 头一行的话<br>「大不宜」是书里的原话，后面还有一些字 |\n').querySelectorAll('td')[1];
    expect(td.textContent).toBe('头一行的话「大不宜」是书里的原话，后面还有一些字');
    const head = td.querySelector('br')!.nextElementSibling!;
    expect(head.className).toBe('pq-l pq-0');
    expect(head.textContent).toBe('「');
    // 段落里的换行（一行一次 tidy）：样式认 br 后面那一块
    expect(css).toMatch(/> br \+ \.tw > :is\(\.pq-0, \.alm-nw:has\(> \.pq-0:first-child\)\):first-child/);
    expect(css).toMatch(/> br \+ :is\(\.pq-0, \.alm-nw:has\(> \.pq-0:first-child\)\)/);
    const code = md('忌：`七元大败煞（「大不宜」「凶曜不须为」）`。\n').querySelector('code')!;
    expect(code.textContent).toBe('七元大败煞（「大不宜」「凶曜不须为」）');
    expect([...code.querySelectorAll('.pq-l')].map((x) => x.textContent)).toContain('（');
    expect(view).toContain('{tidy(prev.title, 6, true)');
    expect(view).toContain('{tidy(`${next.title} ›`, 6, true)}');
  });
  it('检索页：总数那句、相关词那句、书名、表格摘要都过折行和标点的那一道；摘要里的时辰名不拆', () => {
    expect(view).toContain('{tidyUser(`「${q}」${fb || ff ?');
    expect(view).toContain('{tidyUser(`查「${h.word}」也可试试这些相关词（点一下改搜）：`)}');
    expect(view).toContain("<span>{tidy('古书里多用两三个字的老说法，"); // 弹性盒里：话外面包一层
    expect(view).toContain('{squeeze(name)');
    expect(view).toContain('{tidyUser(`表格里有 ${h.rows} 行提到「${q}」，看整张表`)}');
    expect(view).toContain('{highlight(tidyBook(h.text === h.heading ? inJian(h.text) : h.text), marks)}'); // 先排好再标搜的词
    expect(view).toContain('{tidyUser(((sec) => (/》$/.test(p.title) ?'); // 首页「按事先读」的篇名
    expect(css).toMatch(/:is\(\.dj-books, \.dj-hits, \.dj-guide\) a > span > \.tw:first-child > :is\(\.pq-0, \.alm-nw:has\(> \.pq-0:first-child\)\):first-child/);
  });
});

describe('第四轮：被整行去掉的原文放出来（D-0047 第 104 条）', () => {
  const doc = (p: string) => readFileSync(resolve('../../docs', p), 'utf8');
  const shown = (p: string) => cleanDoc(doc(p), {}, p);
  const han = (s: string) => (s.match(/[㐀-鿿]/g) ?? []).length;
  it('《象吉通书》康熙本卷二、三、四、七：原文放出来，录入记号去掉，开头交代怎么读', () => {
    for (const [p, words] of [
      ['zeri/B011-康熙本卷二-斗首', 9000], ['yunqi/B011-康熙本卷三-运气', 9000], ['fengshui/B011-康熙本卷四-金精', 9000], ['qimen/B011-康熙本卷七-奇门', 2500],
    ] as [string, number][]) {
      const out = shown(`knowledge/${p}.md`);
      expect(han(out), p).toBeGreaterThan(words);
      expect(out, p).toContain('原书一叶两面，');
      expect(out, p).not.toMatch(/PDF|dpi|（下接|续）」|[｜]\s*$/m);
    }
    expect(shown('knowledge/yunqi/B011-康熙本卷三-运气.md')).toContain('鸿雁来宾（「来」字半残），雀入大水为蛤');
  });
  it('书里本来就有的「审定」「空白」「覆盖」「程序」「上栏」不当录入的话；说自己怎么录的照去', () => {
    for (const s of ['须再三审定而后行。', '壬辰 路空白虎。', '伏吟之课，事未交付，行人消息不实。', '主丧者以茅草覆盖其上。', '婚礼程序有六。']) expect(cleanText(s, {}, true), s).toBe(s);
    expect(cleanText('甲子日吉。本页覆盖已核。乙丑日凶。', {}, true)).toBe('甲子日吉。乙丑日凶。');
  });
  it('一句里只有末尾是录入时的话：只去末尾，前半句照留；离了后半句读不通的整句去', () => {
    expect(cleanText('天贼：本书正辰、二酉、三寅、四未、五子、六巳，与现行规则相同；余同。', {}, true)).toBe('天贼：本书正辰、二酉、三寅、四未、五子、六巳；余同。');
    expect(cleanText('首字缺，按版心补。', {}, true)).toBe('');
    // 前一句因括号没关上去掉，后半截自己又带录入的话：一起去，不留半个括号
    expect(cleanText('甲（乙（丙）存疑；丁戊己庚辛壬癸子丑，录入时补）。', {}, true)).toBe('');
  });
  it('「每段 14.82 日」「第三阶段 20%」是书里的数，不当段号去掉', () => {
    expect(cleanText('五运每段 73.05 日；第三阶段 20%–50% 的人会梦见。', {}, true)).toBe('五运每段 73.05 日；第三阶段 20%–50% 的人会梦见。');
    expect(cleanText('详见段 12–15。', {}, true)).not.toContain('12');
  });
  it('标题后面拖着的文件名、「——逐个照录」只去这一截，整节留着', () => {
    const out = cleanDoc('# x\n\n## 二、逐页录文（简体）\n\n原文一。\n\n### 三、合卦推法——可编程步骤\n\n原文二。\n\n### 四、三易秘说——三家岁首（可编程的关键口径）\n\n原文三。\n\n### 五、天德表 → `B050-a.json`\n\n原文四。\n', {}, K);
    expect(out.match(/^#+ .*$/gm)).toEqual(['## 二、全文', '### 三、合卦推法', '### 四、三易秘说——三家岁首', '### 五、天德表']);
    for (const t of '一二三四') expect(out).toContain(`原文${t}。`);
  });
  it('每篇的 ``` 都成对：落单一个，从那里到文末整段不见（《择吉术》分册二 3.10 起四百多行）', () => {
    const odd: string[] = [];
    for (const f of readdirSync(resolve('../../docs/knowledge'), { recursive: true }) as string[])
      if (f.endsWith('.md') && (doc(`knowledge/${f.replace(/\\/g, '/')}`).match(/^```/gm) ?? []).length % 2) odd.push(f);
    expect(odd).toEqual([]);
    expect(shown('knowledge/zeri/B083-择吉术-2-吉日与协纪.md')).toContain('### 成服除服吉日');
  });
  it('《武经总要》残卷行里的「／」是原书另起一行：换行，不露记号', () => {
    const out = shown('knowledge/liuren/B099-武经总要-出军择日占候.md');
    expect(out).toContain('不可用<br>○皇〔朱：黃〕帝占曰反支日不可出軍');
    expect(out.split('\n').filter((l) => /^以順天心|^十一日十七日/.test(l) && l.includes('／'))).toEqual([]);
  });
});

describe('第四轮：太高的节、大表（D-0047 第 108 条）', () => {
  const links = { resolve: () => null };
  const table = (n: number, w = 60) => `| 日 | 说法 |\n|---|---|\n${Array.from({ length: n }, (_, i) => `| 第${i} | ${`话${i}`.repeat(w / 3)} |`).join('\n')}`;
  it('大表先出约三屏，剩得不多的整张出；短栏多的表一样估得准', () => {
    const rows = (n: number, cells: string[]) => Array.from({ length: n }, () => cells);
    expect(headRows(rows(200, ['甲子', '宜']))).toBeGreaterThan(50); // 一行一行的短表：一屏二十来行
    expect(headRows(rows(200, ['甲子', '宜']))).toBeLessThan(90);
    expect(headRows(rows(40, ['甲子', '说'.repeat(170)]))).toBeLessThan(12); // 一格十行字
    expect(headRows(rows(60, ['甲子', '宜']))).toBe(60); // 多不了几行的不截
    expect(headRows([])).toBe(0);
  });
  it('点「看全部 N 行」出全部，焦点到新出来的头一行；按钮在表的滚动框外面', () => {
    const { container } = render(<Markdown src={table(60)} path="dianji/x.md" links={links} />);
    const shown = container.querySelectorAll('tbody tr').length;
    expect(shown).toBeLessThan(40);
    const btn = container.querySelector<HTMLButtonElement>('.dj-more-rows')!;
    expect(btn.textContent).toBe('看全部 60 行');
    expect(btn.closest('.dj-table')).toBeNull();
    fireEvent.click(btn);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(60);
    expect(container.querySelector('.dj-more-rows')).toBeNull();
    expect(document.activeElement).toBe(container.querySelectorAll('tbody tr')[shown]);
  });
  it('检索、上次读到的那一行在折起的部分里：整张出，停在那一行', () => {
    const { container } = render(<Markdown src={table(60)} path="dianji/x.md" links={links} line={57} terms={['话54']} />);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(60);
    expect(container.querySelector('tr.dj-hit')?.textContent).toContain('第54');
    expect(document.activeElement).toBe(container.querySelector('tr.dj-hit'));
  });
  it('打印时打开着的节里大表整张印出来，印完照旧', () => {
    const { container } = render(<Markdown src={table(60)} path="dianji/x.md" links={links} />);
    const shown = container.querySelectorAll('tbody tr').length;
    act(() => { window.dispatchEvent(new Event('beforeprint')); });
    expect(container.querySelectorAll('tbody tr')).toHaveLength(60);
    act(() => { window.dispatchEvent(new Event('afterprint')); });
    expect(container.querySelectorAll('tbody tr')).toHaveLength(shown);
  });
  it('「全部展开」连节里的小节、大表一起打开；字太多的一次少开几节，按钮说还有几节', async () => {
    const small = Array.from({ length: 160 }, (_, k) => `### 条${k}\n\n话${k}`).join('\n\n');
    const src = ['## 甲', small, '## 乙', table(60), '## 丙', '话'].join('\n\n');
    const { container } = render(<Markdown src={src} path="dianji/x.md" links={links} />);
    const btn = container.querySelector<HTMLButtonElement>('.dj-fold-all button')!;
    expect(btn.textContent).toBe('全部展开'); // 头一节开着，里头的小节还折着，也算没展开完
    fireEvent.click(btn);
    await waitFor(() => expect(btn.textContent).toBe('全部收起'));
    expect(container.querySelectorAll('details:not([open])')).toHaveLength(0);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(60);
    fireEvent.click(btn);
    expect(container.querySelectorAll('details[open]')).toHaveLength(0);
    cleanup();
    const huge = ['甲', '乙', '丙'].map((x) => `## ${x}\n\n${Array.from({ length: 60 }, () => '字'.repeat(1100)).join('\n\n')}`).join('\n\n'); // 一节六万六千字
    const b2 = render(<Markdown src={huge} path="dianji/y.md" links={links} />).container.querySelector<HTMLButtonElement>('.dj-fold-all button')!;
    expect(b2.textContent).toBe('展开 1 节'); // 头一节里每三四屏折一次（第四轮补件 6），没全开，也算一节
  });
  it('节里按哪一级折：下一级够五个、每个不太大就用它；太大的往下一级；都太大用头一个够五个的', () => {
    const at = (md: string) => { const b = parseMarkdown(md), f = foldSections(b)!, s = foldSub(b, f); return new Set(s.flatMap((x) => { const h = b[x]; return h?.t === 'h' ? [h.level] : []; })); };
    const tail = '\n\n## 乙\n\n话\n\n## 丙\n\n话';
    const p = (n: number) => Array.from({ length: n }, (_, k) => `话${k}`).join('\n\n');
    const l4 = (n: number) => Array.from({ length: n }, (_, k) => `#### 目${k}\n\n${p(5)}`).join('\n\n');
    expect(at(`## 甲\n\n${Array.from({ length: 8 }, (_, k) => `### 条${k}\n\n${p(25)}`).join('\n\n')}${tail}`)).toEqual(new Set([3]));
    expect(at(`## 甲\n\n### 上\n\n${l4(20)}\n\n### 下\n\n${l4(20)}${tail}`)).toEqual(new Set([4])); // 三级只有两个（《鳌头》「丧葬山向」）
    expect(at(`## 甲\n\n${Array.from({ length: 5 }, (_, k) => `### 条${k}\n\n${l4(10)}`).join('\n\n')}${tail}`)).toEqual(new Set([4])); // 三级一个六十多段
    expect(at(`## 甲\n\n${Array.from({ length: 5 }, (_, k) => `### 条${k}\n\n${p(60)}`).join('\n\n')}${tail}`)).toEqual(new Set([3]));
  });
});

describe('第四轮：抄哪条、停在哪、搜不到给什么（30 天重走）', () => {
  const links = { resolve: () => null }, cite = (h: string) => `出处：《某书》「${h}」`;
  it('搜索点进来：「复制这一条」在真抄的那一条里头，框也只框那一条', () => {
    const { container } = render(<Markdown src={'## 灶\n\n- 节期：俗称小年。\n- 别称：灶君。\n- 源流：很早。'} path="dianji/x.md" links={links} line={4} terms={['灶君']} cite={cite} />);
    const li = container.querySelectorAll('li')[1];
    expect(container.querySelector('.dj-hit')).toBe(li);
    expect(li.querySelector('.dj-copy button')?.textContent).toBe('复制这一条，带出处');
    expect(container.querySelectorAll('ul + .dj-copy')).toHaveLength(1); // 底下那颗是「复制这一段」
    expect(container.querySelector('ul + .dj-copy')?.textContent).toBe('复制这一段，带出处');
  });
  it('表里的一行：「复制这一行」紧跟在那一行下面', () => {
    const { container } = render(<Markdown src={'## 节\n\n| 日 | 节 |\n|---|---|\n| 初一 | 春节 |\n| 廿四 | 小年 |\n| 三十 | 除夕 |'} path="dianji/x.md" links={links} line={6} terms={['小年']} cite={cite} />);
    const hit = container.querySelector('tr.dj-hit')!;
    expect(hit.textContent).toContain('小年');
    expect(hit.nextElementSibling?.className).toBe('dj-tail no-print');
    expect(hit.nextElementSibling?.textContent).toBe('复制这一行，带出处');
  });
  it('从梦来的搜不到，给梦里常见的，不给嫁娶、动土；到了停在搜索框，不滚过它', () => {
    expect(DREAM_TERMS.map(([a]) => a)).toEqual(['水', '蛇', '牙齿', '考试', '过世的人']);
    expect(view).toMatch(/const dreamy = \/梦\/\.test\(q\) \|\| ff === 'minsu';/);
    expect(view).toMatch(/const pick0 = ff === 'minsu' (?:\|\| \w+ )*\? null : pickOf\(q\);/);
    expect(view).toMatch(/querySelector\('\.dj-search'\)\?\.scrollIntoView/);
    expect(view).not.toMatch(/dj-total'\);\s*total\?\.scrollIntoView/);
    expect(view).toMatch(/className="dj-note alm-nw">第 /); // 「第 1 / 10 页」不拆
  });
});

describe('第四轮：书里的字一个不改，只动排法（真机走查）', () => {
  const links = { resolve: () => null }, md = (src: string) => render(<Markdown src={src} path="dianji/x.md" links={links} />).container;
  const bare = (s?: string | null) => (s ?? '').replace(/\u2060/g, '');
  it('底本缺字「□」、全站口径会改写的词，在书里原样出来', () => {
    const s = '宜祭祀、□禁、入宅、安葬，此日用之大吉';
    expect(sayLite(s)).not.toContain('□'); // 自己写的话里不列缺字那一项
    expect(bare(render(<p>{tidyBook(s)}</p>).container.textContent)).toBe(s);
    expect(bare(render(<p>{tidy(s)}</p>).container.textContent)).not.toContain('□'); // 用完就还回去，不带到下一处
    expect(bare(md(`## 甲\n\n${s}。`).querySelector('p')?.textContent)).toBe(`${s}。`);
  });
  it('标出搜的词，字不多不少；跨在两块上的词也标得到', () => {
    const s = '论搬家入宅之日，《通书·择日》所载甚详，凡搬家者慎之。';
    const c = render(<p>{highlight(tidyBook(s), ['搬家', '通书·择日'])}</p>).container;
    expect(bare(c.textContent)).toBe(s);
    expect(bare([...c.querySelectorAll('mark')].map((m) => m.textContent).join('|'))).toMatch(/^搬家\|.*通.*日.*\|搬家$/);
  });
  it('窄格里「五月、七月」「四月初八」不从中间断', () => {
    const c = md('## 甲\n\n| 月 | 日 |\n|---|---|\n| 正月、五月、七月、十月 | 四月初八 |');
    expect([...c.querySelectorAll('td .dj-w')].map((e) => bare(e.textContent))).toEqual(['正月、', '五月、', '七月、', '十月', '四月初八']);
    expect([...c.querySelectorAll('td')].map((e) => bare(e.textContent))).toEqual(['正月、五月、七月、十月', '四月初八']);
  });
  it('搜到大表靠下的一行：滚到那一行眼前，不停在表头', async () => {
    const seen: string[] = [], was = Element.prototype.scrollIntoView, box = Element.prototype.getBoundingClientRect;
    Element.prototype.scrollIntoView = function (this: Element) { seen.push(this.tagName); };
    Element.prototype.getBoundingClientRect = function (this: Element) { return { top: 9000, bottom: 9100, left: 0, right: 300, width: 300, height: 100, x: 0, y: 9000, toJSON: () => null } as DOMRect; };
    try {
      render(<Markdown src={'## 甲\n\n| 日 | 说 |\n|---|---|\n' + Array.from({ length: 60 }, (_, i) => `| 第${i}日 | ${i === 50 ? '丙辰煞在南方' : '平'} |`).join('\n')} path="dianji/x.md" links={links} line={55} terms={['丙辰']} />);
      await waitFor(() => expect(seen.at(-1)).toBe('MARK')); // 先把表带过来，再到那一行标黄的字
    } finally { Element.prototype.scrollIntoView = was; Element.prototype.getBoundingClientRect = box; }
  });
  it('「甲子年」「丙午月」「庚子时」不从中间断', () => {
    const nw = [...render(<p>{tidyBook('比如今年是甲子年，那个月是丙午月，生在庚子时的人怎么看都行')}</p>).container.querySelectorAll('.alm-nw')].map((e) => bare(e.textContent));
    for (const w of ['甲子年', '丙午月', '庚子时']) expect(nw.some((t) => t.includes(w))).toBe(true);
  });
  it('整理者的口头话「，只作参考」不出来，前后的话不动', () => {
    expect(cleanText('民间风俗，只作参考。', {}, true)).toBe('民间风俗。');
    expect(cleanText('p251（书页 229）· 益后 · 续世（血忌）· 九神总论', {}, true)).toBe('益后 · 续世（血忌） · 九神总论');
    expect(cleanText('**宜与忌。** 某一天对某件事有利', {}, true)).toBe('**宜与忌**。某一天对某件事有利');
    expect(cleanText('只是旧说，只作参考；挑日子看今日页。', {}, true)).toBe('只是旧说；挑日子看今日页。');
  });
  it('《玉匣记》用事、吉日、宜、忌的表，手机上一件事一块；没有的不列', () => {
    const { container: c } = render(<Markdown path="dianji/x.md" links={links} gz src={'## 甲\n\n| 用事 | 吉日 | 宜 | 忌 |\n|---|---|---|---|\n| 祭祀 | 甲子、乙丑、丁卯、戊辰、辛未、壬申、癸酉、甲戌 | 天德 | — |\n| 祈福 | 壬申、乙亥、丙子、丁丑、壬午、癸未、丁亥、己丑 | 成日 | 破日 |'} />);
    expect(c.querySelector('.is-day-list')).toBeTruthy();
    expect(c.querySelectorAll('td.is-none')).toHaveLength(1);
    expect(css).toMatch(/\.is-day-list[^{]*td\.is-none/);
  });
  it('小标签的字居中：不跟着书名往左挪半个字', () => {
    expect(readFileSync(resolve('src/dianji.css'), 'utf8')).toMatch(/\.dj-tag \{[^}]*text-indent: 0/);
  });
  it('资料里不留整理时的分隔号「｜」和「续）」「（下接」；刻龟图「契不｜方比」画的是中线，留着', () => {
    const walk = (d: string): string[] => readdirSync(resolve(d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.md') ? [`${d}/${e.name}`] : []));
    const bad = [...walk('../../docs/knowledge'), ...walk('../../docs/dianji')].flatMap((f) => cleanDoc(readFileSync(resolve(f), 'utf8'), {}, f.replace('../../docs/', '')).split('\n').filter((l) => (l.includes('｜') && !l.includes('契不｜方比')) || /（下接|月续）|类续）|风续）/.test(l)).map((l) => `${f}: ${l.slice(0, 60)}`));
    expect(bad).toEqual([]);
  }, 60_000);
});

describe('第四轮补件：长格拆行、长篇折起、标题录入话、灶、年份', () => {
  const links = { resolve: () => null };
  it('一格几百字：「；」一条一行，书名、名目自成一行，八节三奇排齐；字一个不少', () => {
    const src = '《通天竅》云水之位煞在南方巳午未忌丙壬丁癸四向名坐煞向煞；大利方乾兌山；上元白年 一白中 八白震 六白艮；年剋山家甲寅辰巽戌坎辛申；羅天大退在子方忌起造葬主退財損丁羅天大退在子方忌起造；八節 立春 春分 立夏 夏至 / 乙奇 艮 震 巽 離 / 丙奇 離 巽 中 艮';
    const x = cellLines(src);
    expect(x).toHaveLength(6);
    expect(x[0]).toMatch(/^\*\*《通天竅》云\*\*<br>水之位/);
    expect(x[2]).toBe('**上元白年**<br>一白中 八白震 六白艮');
    expect(x[5].split('<br>').map((l) => l.slice(0, 6))).toEqual(['**八節**', '**乙奇**', '**丙奇**']);
    expect(x.join('').replace(/\*\*|<br>|[\s　]/g, '')).toBe(src.replace(/[；/\s]/g, ''));
  });
  it('每项同一个字打头的按斜杠分行；短句、括号里的「；」不拆', () => {
    expect(cellLines('爻：初；宿度：斗十 / 爻：二；宿度：斗十一')).toEqual(['爻：初；宿度：斗十', '爻：二；宿度：斗十一']);
    expect(cellLines('宜祭祀；忌动土；吉')).toEqual(['宜祭祀；忌动土；吉']);
    expect(cellLines(`${'甲'.repeat(90)}（一；二；三）；乙；丙`)).toEqual([`${'甲'.repeat(90)}（一；二；三）`, '乙', '丙']);
  });
  it('全库的表：拆行只去掉「；」「 / 」，不丢字', () => {
    const md = readFileSync(resolve('../../docs/dianji/B013-表.md'), 'utf8'), bare = (t: string) => t.replace(/\*\*|<br>|[；/／\s　]/g, '');
    for (const b of parseMarkdown(md)) if (b.t === 'table') for (const c of b.rows.flat()) if (c.length > 40 && bare(cellLines(c).join('')) !== bare(c)) throw new Error(c.slice(0, 80));
  }, 60_000);
  it('两栏、每行一大段的表折成一年一条；搜索点进来的那条开着、标着', () => {
    const src = '## 甲\n\n| 太岁年 | 年家总论 |\n|---|---|\n' + ['甲子', '乙丑', '丙寅', '丁卯', '戊辰', '己巳'].map((g) => `| ${g} | ${`${g}煞在南方；`.repeat(30)} |`).join('\n');
    const { container: c } = render(<Markdown src={src} path="dianji/x.md" links={links} line={8} terms={['戊辰']} />);
    const ds = [...c.querySelectorAll('details[data-row]')];
    expect(ds).toHaveLength(6);
    expect(ds.filter((d) => (d as HTMLDetailsElement).open).map((d) => d.querySelector('summary')!.textContent)).toEqual(['丁卯']);
  });
  it('没有小节的长篇每三四屏折一次，字不丢、行号照原文；短篇不动', () => {
    const src = Array.from({ length: 60 }, (_, i) => `第${i}段${'古人择日先看太岁'.repeat(20)}。`).join('\n\n'), raw = parseMarkdown(src), cut = autoCut(raw);
    const heads = cut.filter((b) => b.t === 'h');
    expect(heads.length).toBeGreaterThan(4);
    expect(cut.filter((b) => !(b.t === 'h' && b.auto))).toEqual(raw);
    expect(heads[0]).toMatchObject({ auto: true, line: raw[0].line });
    expect(foldSections(cut)).not.toBeNull();
    const short = parseMarkdown('甲\n\n乙');
    expect(autoCut(short)).toBe(short);
  });
  it('标题里的录入话、重复的篇题不上页面；行数不变', () => {
    const out = cleanDoc('## 經脈別論篇第二十一（卷七，篇题，正文）\n\n- 篇题『經脈別論篇第二十一』\n\n正文。', {}, 'knowledge/yunqi/B051/x.md').split('\n');
    expect(out).toHaveLength(5);
    expect(out[0]).toBe('## 經脈別論篇第二十一');
    expect(out.join('')).not.toMatch(/篇题/);
  });
  it('祀灶、灶神、送灶都指到「祭灶、小年」；安灶是要挑日子的事，不指', () => {
    const k = (q: string) => render(<JieFound q={q} />).container.querySelector('a');
    for (const q of ['祀灶', '灶神', '送灶', '灶君', '谢灶', '小年']) { const a = k(q)!; expect(a.getAttribute('href')).toBe(jieHash('小年')); expect(a.textContent!.replace(/[^\p{L}\p{N}、，]/gu, '')).toMatch(/^祭灶、小年北方\d+月\d+日，南方\d+月\d+日怎么过/u); }
    for (const q of ['安灶', '修灶', '梦见灶']) expect(k(q)).toBeNull();
  });
  it('年份连着顿号，折行时顿号不单独占一行', () => {
    const { container: c } = render(<Markdown src={'| 年 | 公元 | 诗 |\n|---|---|---|\n| 甲子 | 1924、1984 | 太岁 |'} path="dianji/x.md" links={links} />);
    expect([...c.querySelectorAll('td .dj-w')].map((x) => x.textContent)).toEqual(expect.arrayContaining(['1924、', '1984']));
  });
});

describe('第四轮再补：章节摘要、□ 的意思、个时辰、差一点的表', () => {
  it('「章节：」「摘要：」「小节」「插图：……无数据」是录入的栏目名，不上页面', () => {
    const show = (l: string) => cleanDoc(`${l}\n\n正文照旧。`, {}, 'knowledge/bazi/B080/x.md').split('\n')[0];
    expect(show('**章节：7. 日干旺衰**')).toBe('**7. 日干旺衰**');
    expect(show('- 插图：《周易讲座》书影，无数据。')).toBe('');
    expect(show('- 插图：太极图。')).toBe('- 书里配图：太极图。');
    expect(show('- 小节「历法」摘要：历法即以年月日组合计算长时间的系统。')).toBe('- 「历法」：历法即以年月日组合计算长时间的系统。');
    const walk = (d: string): string[] => readdirSync(resolve(d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.md') ? [`${d}/${e.name}`] : []));
    const bad = walk('../../docs/knowledge').flatMap((f) => cleanDoc(readFileSync(resolve(f), 'utf8'), {}, f.replace('../../docs/', '')).split('\n').filter((l) => /^[\s*>-]*(?:章节|摘要|插图)[：:]|，无数据|（无数据）/.test(l)).map((l) => `${f} ${l.slice(0, 50)}`));
    expect(bad).toEqual([]);
  }, 60_000);
  it('折起的标题：自己带章节号的照用，不另编号', () => {
    const body = Array.from({ length: 40 }, (_, i) => `- 第${i}条${'古人择日先看太岁'.repeat(25)}。`);
    const h = autoCut(parseMarkdown(['- 三、命运探索的必备知识：1. 阴阳学说的起源。', ...body].join('\n\n'))).find((b) => b.t === 'h');
    expect(h).toMatchObject({ text: '三、命运探索的必备知识' });
  });
  it('折起的标题：「三、」不单占一行，和后面的字在同一块里', () => {
    const src = Array.from({ length: 170 }, (_, i) => (i % 40 ? `第${i}段的字。` : `## ${'一二三四五'[i / 40]}、命运探索的必备知识`)).join('\n\n');
    const { container: c } = render(<Markdown path="dianji/x.md" links={{ resolve: () => null }} src={src} />);
    expect([...c.querySelectorAll('.dj-sec > summary .alm-nw')].some((e) => /^一、命运探索的必备知识$/.test(e.textContent!.replace(/[\u200b\u2060]/g, '')))).toBe(true);
  });
  it('□ 在书里是「半吉」「没有」「填名字」的，开头不说它是认不出的字', () => {
    for (const t of ['○＝诱导力吉，□＝感应力半吉', '○34、□23、▲24', '天德合：壬 □ 丁 丙 □ 己', '黄纸黑书「□□到此」四字']) expect(signNote(t)).toBe('');
    expect(signNote('家豐國□，氣運亨新')).toBe('□ 是认不出的字');
  });
  it('「十二个时辰」「半个时辰」不从中间断', () => {
    const nw = [...render(<p>{tidyBook('就能推出这一天十二个时辰各是什么干支，它不是整个时辰，差半个时辰左右也算，别的照旧看')}</p>).container.querySelectorAll('.alm-nw')].map((e) => e.textContent!.replace(/[^\p{Script=Han}]/gu, ''));
    for (const w of ['十二个时辰', '整个时辰', '半个时辰']) expect(nw.some((t) => t.includes(w))).toBe(true);
  });
  it('典籍正文里「十二个时辰」「哪个时辰」同样整块不拆', () => {
    const { container: c } = render(<Markdown path="dianji/x.md" links={{ resolve: () => null }} src={'- 就能推出这一天十二个时辰各是什么干支，按当天的天干来定它落在哪个时辰，照书里的排法看。'} />);
    const nw = [...c.querySelectorAll('.alm-nw')].map((e) => e.textContent!.replace(/[^\p{Script=Han}]/gu, ''));
    for (const w of ['十二个时辰', '哪个时辰']) expect(nw).toContain(w);
  });
  it('《鳌头》十二支所藏五行，午宫照扫描件：丙丁火七分、己土二分', () => {
    expect(readFileSync(resolve('../../docs/dianji/B013-表.md'), 'utf8')).toContain('|午|丙丁火·七分 ／ 己土·二分 ／ 乙木·初生一分|');
  });
  it('录入时的旁注「（某疑为某）」「疑作」「印误」全库不上页面；书里自己的疑照留', () => {
    const walk = (d: string): string[] => readdirSync(resolve(d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.md') ? [`${d}/${e.name}`] : []));
    const bad: string[] = [];
    for (const f of [...walk('../../docs/dianji'), ...walk('../../docs/knowledge')])
      cleanDoc(readFileSync(resolve(f), 'utf8'), {}, f.replace('../../docs/', '')).split('\n').forEach((l, i) => {
        // 留着的：古注（新校正、钟按、四库提要）自己的疑，讲别处已疑当作某的比对，说「不是印误」的
        if (/新校正|馆臣|不是印误|他医|《考原》|已?疑当作申|已疑当作子/.test(l)) return;
        const m = /疑为[「“]|（疑[）「]|疑作[「（]|疑当作|疑脱|疑衍|疑误|误印|(?<!排|不是)印误|原书误作|原书如此|，疑）/.exec(l);
        if (m) bad.push(`${f}:${i + 1} ${l.slice(Math.max(0, m.index - 20), m.index + 20)}`);
      });
    expect(bad).toEqual([]);
    expect(cleanText('敬堂[?敬安]一格。', {}, false)).toBe('敬堂（多半是「敬安」）一格。');
  }, 90_000);
});
