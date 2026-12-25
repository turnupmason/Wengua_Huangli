// 2026-12-21 标点挤压：相邻全角标点收半个字，文字不变
import { readdirSync, readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Nw, squeeze, tidy } from '../src/ui/tidy';

it('收尾括号、句读在前收右半；开括号在后收左半；文字不变', () => {
  const t = '纳采（过大礼）、安床，「好」。另说（《玉匣记》）';
  const { container } = render(<p>{tidy(t)}</p>);
  expect(container.textContent).toBe(t);
  expect([...container.querySelectorAll('.pq-r')].map((x) => x.textContent).join('')).toBe('）」》');
  // 开括号一律收左半：前面是字的（「采（」「说（」）先补半格再收，行中间抵消、折到行首就顶到左边线；前面是标点的（「，「」「（《」）直接收
  expect([...container.querySelectorAll('.pq-l')].map((x) => x.textContent).join('')).toBe('（「（《');
  expect([...container.querySelectorAll('.zh')].map((x) => x.nextElementSibling?.textContent?.[0]).join('')).toBe('（（');
});
it('2026-12-24：各家浏览器同一套——关掉 Chrome 自己的挤压，样式里不再分浏览器写两份', () => {
  const css = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.css')).map((f) => readFileSync(`src/${f}`, 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  expect(css.match(/text-spacing-trim[^;}]*/g)).toEqual(['text-spacing-trim: space-all']);
  expect(css).toMatch(/html \{ text-spacing-trim: space-all; \}/);
});
it('行首的开括号：不断行的块以括号打头时，补的半格收在前一块里，不跟着括号走；整句头一个字是括号的另记', () => {
  const { container } = render(<p>{tidy('今天还能用：巳时、未时（9–11、13–15 点，大吉）')}</p>);
  const pad = container.querySelector('.zh')!;
  const box = pad.closest('.alm-nw')!; // 补的半格在前一块末尾：和括号同一块的话会跟着折到下一行，等于没收
  expect(box.textContent).toBe('未时');
  expect(box.nextElementSibling!.textContent![0]).toBe('（');
  expect(box.nextElementSibling!.querySelector('.pq-l')!.textContent).toBe('（');
  const head = render(<p>{tidy('「平」是可以办、不好不坏。')}</p>).container;
  expect(head.querySelector('.pq-0')!.textContent).toBe('「');
  expect(head.querySelector('.zh')).toBeNull();
  // 「3 天（周六）」数字和量词是一块，不拆开包
  expect(render(<p>{tidy('离过年还有 3 天（周六）要备的东西')}</p>).container.querySelector('.zh')).toBeNull();
});
it('「1 部《诹吉便览》」：数字量词后面的书名号照样补半格（只有「3 天（周六）」那种连着的括号不补）', () => {
  const { container } = render(<p>{tidy('8 部书里，3 部说宜；另 1 部《诹吉便览》照《协纪》编')}</p>);
  // 2026-12-24：前面紧挨着不拆的块（「1 部」）时，半格收在那一块的尾巴里，后面那一块才是书名号
  const after = (e: Element) => ((e.nextElementSibling ?? e.parentElement!.nextElementSibling)?.textContent ?? '')[0];
  expect([...container.querySelectorAll('.zh')].map(after)).toEqual(['《', '《']);
  expect(container.querySelector('.alm-nw > .zh:last-child')!.parentElement!.textContent).toBe('1 部');
});
it('一两个字的引号也整块不拆（「五合」不折成两行）', () => {
  const { container } = render(<p>{tidy('日干相合叫「五合」，书里算吉；合看是「平」的照常办。')}</p>);
  expect([...container.querySelectorAll('.alm-nw')].map((e) => e.textContent!.replace(/[，。]$/, '')).filter((x) => /^「/.test(x))).toEqual(['「五合」', '「平」']); // 引号和里面的字在同一块里（后面跟的逗号也带着）
});
it('句子中间的开括号不当成段首（样式认不出前面还有字，会把它拉去压住前一个字：选日子安葬「本月办「安葬」」）', () => {
  // 数组里不是头一段的、接在链接后面的：照句中的办（补半格再收），不带「段首」记号
  const a = render(<p>{tidy(['本月办', <Nw key="l">{'「安葬」'}</Nw>, '离今天最近、能用的一天（按日子先后排）。'])}</p>).container;
  expect(a.querySelector('.pq-0')).toBeNull();
  expect(a.querySelector('.zh + .alm-nw > .pq-l:first-child')?.textContent).toBe('「'); // 补的半格在不拆的块外面：折到行首时括号顶到左边线
  const b = render(<p>{tidy(['看', <a key="a" href="#x">这天</a>, '（周六）怎么样，再看别的日子好不好。'])}</p>).container;
  expect(b.querySelector('.pq-0')).toBeNull();
  expect(render(<p>{tidy(['前面的字', <b key="b">加粗</b>, '「短」'])}</p>).container.querySelector('.pq-0')).toBeNull();
  // 真在段首的照旧带记号
  expect(render(<p>{tidy(['（按你算）', <b key="b">宜</b>, '出门'])}</p>).container.querySelector('p > .pq-0:first-child, p > .tw:first-child > .pq-0:first-child, p > .alm-nw:first-child > .pq-0, p > .tw:first-child > .alm-nw:first-child > .pq-0')?.textContent).toBe('（');
  expect(render(<p>{tidy('（按你算）')}</p>).container.querySelector('.pq-0')?.textContent).toBe('（');
});
it('不拆的块不以空格打头（行内块开头的空格会被吃掉：「还有 12 天」成了「还有12 天」）', () => {
  const blocks = (n: React.ReactNode) => [...render(<p>{n}</p>).container.querySelectorAll('.alm-nw')].map((e) => e.textContent!);
  for (const n of [tidy(['下一位：', <b key="b">财神</b>, ' 17日周四']), tidy(['还有', <b key="b">12</b>, ' 天。']), tidy('腊月十六 · 壬寅日，离今天还有 12 天。'), tidy('总格 16（吉），人格 9。')]) {
    expect(blocks(n).filter((t) => /^\s/.test(t))).toEqual([]);
  }
  // 空格没丢：整段的字和原来一样
  expect(render(<p>{tidy(['下一位：', <b key="b">财神</b>, ' 17日周四'])}</p>).container.textContent).toBe('下一位：财神 17日周四');
  expect(render(<p>{tidy(['还有', <b key="b">12</b>, ' 天。'])}</p>).container.textContent).toBe('还有12 天。');
});
it('没有相邻标点不加 span；短字也收', () => {
  expect(squeeze('普通的一句话。')).toBe('普通的一句话。');
  const { container } = render(<p>{tidy('（甲）、乙')}</p>);
  expect(container.querySelectorAll('.pq-r').length).toBe(1);
});
it('繁体字体的句读画在格子正中：「。」」另记 pq-m，繁体只收四分之一，不叠上后面的引号；收尾括号照收半个字', () => {
  const { container } = render(<p>{tidy('书上说「宜嫁娶。」、「宜移徙」，')}</p>);
  expect([...container.querySelectorAll('.pq-m')].map((x) => x.textContent)).toEqual(['。']);
  expect([...container.querySelectorAll('.pq-r:not(.pq-m)')].map((x) => x.textContent).join('')).toMatch(/^」+$/);
  expect(readFileSync('src/redesign.css', 'utf8')).toMatch(/:lang\(zh-Hant\) \.pq-m \{ margin-inline-end: -0\.25em; \}/);
  expect(readFileSync('src/app.css', 'utf8')).not.toContain("'PMingLiU'"); // 它的标点只有半格宽
});

import { cleanText } from '../src/domain/dianjiClean';
test('段号引注去掉后不留残点', () => {
  expect(cleanText('雨水后日躔在亥宫（亥将，[4027]）：甲日卯时', {}, true)).toBe('雨水后日躔在亥宫（亥将）：甲日卯时');
  expect(cleanText('玉女守门时：宜公庭宴乐（¶6408、¶6464、¶6536）。', {}, true)).toBe('玉女守门时：宜公庭宴乐。');
});
