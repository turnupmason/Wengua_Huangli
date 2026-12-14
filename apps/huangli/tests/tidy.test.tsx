/** 中文断行（tidy）：书名不拆、句尾 3 个字不单独落行；文字本身不变（复制、读屏照旧）。 */
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { tidy } from '../src/ui/tidy';

const html = (t: string) => render(<p>{tidy(t)}</p>).container.firstElementChild!;

it('文字不变，句尾 3 个字连标点包在一起', () => {
  const p = html('说宜：《协纪》《臞仙》《鳌头》《宗镜》；说忌：无');
  expect(p.textContent).toBe('说宜：《协纪》《臞仙》《鳌头》《宗镜》；说忌：无');
  const nw = [...p.querySelectorAll('.alm-nw')].map((s) => s.textContent);
  expect(nw.at(-1)).toBe('说忌：无');
  expect(nw).toContain('《宗镜》');
});
it('句尾是书名：书名整块算 3 个字', () => {
  const p = html('参与计票的七部古书（收在《选择》）');
  expect(p.textContent).toBe('参与计票的七部古书（收在《选择》）');
  expect([...p.querySelectorAll('.alm-nw')].at(-1)!.textContent).toBe('《选择》）');
});
it('收到的 3 个字前面紧挨开括号：开括号跟着走，不留在上一行行尾', () => {
  const p = html('只管出远门，办别的事照常（甲乙丙）');
  expect([...p.querySelectorAll('.alm-nw')].at(-1)!.textContent).toBe('（甲乙丙）');
});
it('短句原样返回', () => {
  expect(tidy('只作参考')).toBe('只作参考');
});
