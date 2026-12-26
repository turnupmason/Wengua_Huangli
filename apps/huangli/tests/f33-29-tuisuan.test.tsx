// @vitest-environment jsdom
/** f33-29 看图留下的几条：顿号短并列不拆、名目带「选填」的写法、按「我家」算的论日说得出来。 */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { phrases } from '../src/ui/dianji/answer';
import { hint } from '../src/ui/hint';

const ph = (t: string) => [...render(<p>{phrases(t)}</p>).container.querySelectorAll('.dj-ph')].map((x) => x.textContent!.replace(/[\u200b\u2060\ufeff]/g, ''));

describe('大字结论断行', () => {
  it('十二字以内的顿号并列连着排，长的才逐项断；冒号、逗号后照断', () => {
    expect(ph('6月30日：搬家、开业等别选这天，平常事照常')).toEqual(['6月30日：', '搬家、开业等别选这天，', '平常事照常']);
    expect(ph('江东神圣诞、显大神通降魔等诸位神佛')).toEqual(['江东神圣诞、', '显大神通降魔等诸位神佛']);
  });
  it('不拆的词后面的顿号跟着词走，不掉到行首', () => {
    const nw = [...render(<p>{phrases('出远门、订婚、安床能办')}</p>).container.querySelectorAll('.alm-nw')].map((x) => x.textContent);
    expect(nw).toContain('订婚、');
  });
  it('没有标点的整句一块，空串不炸', () => {
    expect(ph('不宜办大事')).toEqual(['不宜办大事']);
    expect(ph('')).toEqual(['']);
  });
});

it('「（选填）」跟着名目带括号，不另起一种小字写法', () => {
  expect(render(<p>{hint('出生日期（选填）')}</p>).container.textContent!.replace(/[\u200b\u2060\ufeff]/g, '')).toBe('出生日期（选填）');
});
