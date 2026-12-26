/** 小六壬：可能是人撑不住了的话，先问一声、给热线，不直接起课（r28-新1）。 */
process.env.TZ = 'Asia/Shanghai'; // 热线按所在地给
import { fireEvent, render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { helpKind, isUnsure } from '../src/domain/qiuzhu';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

it('认得两可的话；平常问事不拦', () => {
  for (const q of ['不想过了', '撑不住了', '這日子過不下去了']) expect(isUnsure(q) || !!helpKind(q), q).toBe(true);
  for (const q of ['面试能过吗', '他会回我消息吗', '钥匙丢哪了']) expect(isUnsure(q), q).toBe(false);
  expect(helpKind('不想活了')).toBe('life');
});
it('先问一声，原话怎么点都不起课、不记', () => {
  localStorage.clear();
  const c = render(<XiaoliurenTool />).container;
  fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: '不想过了' } });
  const press = (re: RegExp) => fireEvent.click([...c.querySelectorAll('button')].find((b) => re.test(b.textContent!))!);
  press(/^起一课$/);
  const flat = () => c.querySelector('.dj-result')!.textContent!.replace(/\s|\u2060/g, '');
  expect(flat()).toMatch(/先问一声，是哪一样？/);
  expect(flat()).toMatch(/12356/);
  expect(flat()).not.toMatch(/报喜|大安|速喜|小吉|空亡|赤口|留连/);
  expect(localStorage.getItem('huangli.asks')).toBeNull();
  press(/^别的事$/);
  expect(flat()).not.toMatch(/大安|速喜|小吉|空亡|赤口|留连/);
  press(/^今天运气怎么样$/); // 点的是现成的一句，才起课
  expect(flat()).toMatch(/你问「今天运气怎么样」/); expect(localStorage.getItem('huangli.asks')).not.toContain('不想过了');
});
