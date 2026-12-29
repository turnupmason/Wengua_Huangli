// @vitest-environment jsdom
/** 常问的话六丙 2、23、24：典籍搜索页上，白话和去处摆在「共几处」前面；答了的不再写「没找到」。 */
import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { see, setup } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
beforeAll(() => setup());
afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); });
const page = async (q: string) => {
  const { el } = await see(`#/dianji/search?q=${encodeURIComponent(q)}`, { tag: 'changwen' });
  await vi.waitFor(() => expect(el.querySelector('#dj-total')).toBeTruthy());
  await vi.waitFor(() => { const h = el.querySelector('.dj-hint'); expect(h && h.compareDocumentPosition(el.querySelector('#dj-total')!) & 4).toBeTruthy(); }, { timeout: 20_000 }); // 整句问的那块按需下载，机器忙时比「共几处」晚到
  return { text: (el.textContent ?? '').replace(/[\u2060\u200b]/g, '').replace(/\u00a0/g, ' '), hrefs: [...el.querySelectorAll('.dj-hint a')].map((a) => a.getAttribute('href')), first: !!(el.querySelector('.dj-hint')!.compareDocumentPosition(el.querySelector('#dj-total')!) & 4) };
};
it.each([
  ['太岁', /太岁是老历法里管一年的神/, '#/tuisuan/benming'],
  ['二十四节气', /一年二十四个节气/, '#/today'],
  ['小六壬', /拿不定小事时问一声/, '#/tuisuan/xiaoliuren'],
  ['犯太岁怎么化解', /犯太岁，说的是你的属相/, '#/pick?e=qifu'],
  ['今天冲什么', /今天冲/, '#/today'],
  ['董公选日', /打开这本书：《董公选择日要览》/, '#/dianji/book?b=B015'],
  ['剪头发', /老书里把「剪头发」写作「剃头」/, '#/pick?e=titou'],
  ['黄历', /^(?!.*是一回事。).*黄历/, '#/today'],
])('搜「%s」：先答，再给去处', async (q, say, href) => {
  const p = await page(q);
  expect(p.text).toMatch(say);
  expect(p.first).toBe(true);
  expect(p.hrefs).toContain(href);
  expect(p.text).not.toMatch(/没找到|整容|犯太、|先问一声/);
});
it('搬家、甲子、入宅这类平常词不问「心里撑不住」；干支只说一遍是哪天', async () => {
  for (const q of ['搬家', '入宅', '甲子']) { const p = await page(q).catch(() => null) ?? { text: document.body.textContent ?? '', hrefs: [] as (string | null)[] }; expect(p.text, q).not.toMatch(/心里撑不住|找人帮忙/); cleanup(); }
  const p = await page('甲子');
  expect(p.text.match(/下一个(?:甲子日)?是/g)).toHaveLength(1); expect(p.hrefs).not.toContain('#/today'); expect(p.hrefs.some((h) => /^#\/today\?d=/.test(h ?? ''))).toBe(true);
});
