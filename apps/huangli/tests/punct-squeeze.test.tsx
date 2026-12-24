// 2026-12-21 标点挤压：相邻全角标点收半个字，文字不变
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { squeeze, tidy } from '../src/ui/tidy';

it('收尾括号、句读在前收右半；开括号在后收左半；文字不变', () => {
  const t = '纳采（过大礼）、安床，「好」。另说（《玉匣记》）';
  const { container } = render(<p>{tidy(t)}</p>);
  expect(container.textContent).toBe(t);
  expect([...container.querySelectorAll('.pq-r')].map((x) => x.textContent).join('')).toBe('），」》');
  // 开括号一律收左半：前面是字的（「采（」「说（」）先补半格再收，行中间抵消、折到行首就顶到左边线；前面是标点的（「，「」「（《」）直接收
  expect([...container.querySelectorAll('.pq-l')].map((x) => x.textContent).join('')).toBe('（「（《');
  expect([...container.querySelectorAll('.zh')].map((x) => x.nextElementSibling?.textContent?.[0]).join('')).toBe('（（');
  // 收尾接开括号（Chrome 不自己挤）另标 pq-x：Chrome 收它，WebKit 收后面那个开括号
  expect([...container.querySelectorAll('.pq-x')].map((x) => x.textContent).join('')).toBe('，'); // 「，「」
});
it('行首的开括号：不断行的块以括号打头时，补的半格在块外面；整句头一个字是括号的另记', () => {
  const { container } = render(<p>{tidy('今天还能用：巳时、未时（9–11、13–15 点，大吉）')}</p>);
  const pad = container.querySelector('.zh')!;
  expect(pad.closest('.alm-nw')).toBeNull(); // 放在块里会跟着括号一起折到下一行，等于没收
  expect(pad.nextElementSibling!.textContent![0]).toBe('（');
  expect(pad.nextElementSibling!.querySelector('.pq-l')?.textContent ?? pad.nextElementSibling!.textContent).toBe('（');
  const head = render(<p>{tidy('「平」是可以办、不好不坏。')}</p>).container;
  expect(head.querySelector('.pq-0')!.textContent).toBe('「');
  expect(head.querySelector('.zh')).toBeNull();
  // 「3 天（周六）」数字和量词是一块，不拆开包
  expect(render(<p>{tidy('离过年还有 3 天（周六）要备的东西')}</p>).container.querySelector('.zh')).toBeNull();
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
