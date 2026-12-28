/** 小六壬：词库还没下好就按「起一课」，也得有回应（盲测十二甲第 7 节：拿不准的话抢先跑，用到没到的词库就崩，按钮没反应）。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

Element.prototype.scrollIntoView = vi.fn();
afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

it.each(['还有没有必要撑到过年', '保险生效满两年了,这样他们能拿到钱吧', '脸上的印子周一上班前能不能消', '不想活了', '明天面试能过吗'])('一进来就问「%s」', async (q) => {
  vi.resetModules(); // 每句都从没下过词库开始
  const { default: Tool } = await import('../src/ui/dianji/tools/XiaoliurenTool');
  const c = render(<Tool />).container, before = c.querySelectorAll('a[href^="tel:"], .dj-ans, [role=alert]').length;
  fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: q } });
  fireEvent.click([...c.querySelectorAll('button')].find((b) => /起一课/.test(b.textContent!))!);
  await waitFor(() => expect(c.querySelectorAll('a[href^="tel:"], .dj-ans, [role=alert]').length).toBeGreaterThan(before), { timeout: 20000 });
}, 60_000);
