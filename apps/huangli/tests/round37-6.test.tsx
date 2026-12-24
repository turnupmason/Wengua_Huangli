/** 第三十批第 6 组（典籍）：呈现、检索、阅读、跳转的改动，一条一测。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanDoc, cleanText } from '../src/domain/dianjiClean';
import { DIANJI_GUIDES, backLabel } from '../src/domain/dianji';
import { gzOf, pickOf } from '../src/ui/dianji/DianjiView';
import { Markdown, isFanText, parseMarkdown, readAt } from '../src/ui/dianji/Markdown';

afterEach(() => { cleanup(); localStorage.clear(); });
const K = 'knowledge/zeri/x.md';
const css = readFileSync(resolve('src/ui/dianji/dianjiPages.css'), 'utf8');
const view = readFileSync(resolve('src/ui/dianji/DianjiView.tsx'), 'utf8');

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
    expect(cleanDoc('- 下册作盈＝十五、虚＝月尾，D-0026 第 3 条已据此定。等级照旧。', {}, K)).toBe('- 下册作盈＝十五、虚＝月尾。等级照旧。');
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
    expect(backLabel('#/dianji/search?q=x')).toBeNull();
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
