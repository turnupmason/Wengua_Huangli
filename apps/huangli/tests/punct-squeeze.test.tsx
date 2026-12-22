// 2026-12-21 标点挤压：相邻全角标点收半个字，文字不变
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { squeeze, tidy } from '../src/ui/tidy';

it('收尾括号、句读在前收右半；开括号在后收左半；文字不变', () => {
  const t = '纳采（过大礼）、安床，「好」。另说（《玉匣记》）';
  const { container } = render(<p>{tidy(t)}</p>);
  expect(container.textContent).toBe(t);
  expect([...container.querySelectorAll('.pq-r')].map((x) => x.textContent).join('')).toBe('），」》');
  expect([...container.querySelectorAll('.pq-l')].map((x) => x.textContent).join('')).toBe('《');
  // 收尾接开括号（Chrome 不自己挤）另标 pq-x，哪个内核都收
  expect([...container.querySelectorAll('.pq-x')].map((x) => x.textContent).join('')).toBe('，'); // 「，「」
});
it('没有相邻标点不加 span；短字也收', () => {
  expect(squeeze('普通的一句话。')).toBe('普通的一句话。');
  const { container } = render(<p>{tidy('（甲）、乙')}</p>);
  expect(container.querySelectorAll('.pq-r').length).toBe(1);
});

import { cleanText } from '../src/domain/dianjiClean';
test('段号引注去掉后不留残点', () => {
  expect(cleanText('雨水后日躔在亥宫（亥将，[4027]）：甲日卯时', {}, true)).toBe('雨水后日躔在亥宫（亥将）：甲日卯时');
  expect(cleanText('玉女守门时：宜公庭宴乐（¶6408、¶6464、¶6536）。', {}, true)).toBe('玉女守门时：宜公庭宴乐。');
});
