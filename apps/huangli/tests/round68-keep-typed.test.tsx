// 打字那一刻东西刚加载好，React 用旧字重画：刚打的字不能丢（盲测十二甲、乙）
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { render } from '@testing-library/react';
import { hold, release } from '../src/ui/keepTyped';

let load = () => {};
function Box({ kind }: { kind: 'textarea' | 'checkbox' | 'select' }) {
  const [v, setV] = useState(''), [on, setOn] = useState(false), [, setN] = useState(0);
  load = () => setN((n) => n + 1);
  return kind === 'textarea' ? <textarea value={v} onChange={(e) => setV(e.target.value)} />
    : kind === 'checkbox' ? <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
      : <select value={v} onChange={(e) => setV(e.target.value)}><option value="">无</option><option value="甲">甲</option></select>;
}
/** 夹在中间的那次重画，就是 Safari 清微任务时跑的 */
const during = (kind: string, guard: boolean, act: () => void) => {
  const mid = () => flushSync(() => load());
  const all = guard ? [hold, mid, release] : [mid];
  all.forEach((f) => window.addEventListener(kind, f, true));
  try { act(); } finally { all.forEach((f) => window.removeEventListener(kind, f, true)); }
};
const type = (el: HTMLTextAreaElement, t: string) => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, t); el.dispatchEvent(new InputEvent('input', { bubbles: true })); };

describe('打字不丢字', () => {
  it('不夹住会丢（证明测的是这回事），夹住就不丢，之后照常能打能清', () => {
    const el = render(<Box kind="textarea" />).container.querySelector('textarea')!;
    during('input', false, () => type(el, '梦')); expect(el.value).toBe('');
    during('input', true, () => type(el, '梦')); expect(el.value).toBe('梦');
    during('input', true, () => type(el, '梦见')); expect(el.value).toBe('梦见');
    flushSync(() => load()); expect(el.value).toBe('梦见'); // 真进了状态，不是只留在格子里
    type(el, ''); expect(el.value).toBe('');
  });
  it('勾选和下拉也一样', () => {
    const box = render(<Box kind="checkbox" />).container.querySelector('input')!;
    during('click', true, () => box.click()); flushSync(() => load()); expect(box.checked).toBe(true);
    const sel = render(<Box kind="select" />).container.querySelector('select')!;
    sel.selectedIndex = 1; during('change', true, () => sel.dispatchEvent(new Event('change', { bubbles: true }))); flushSync(() => load()); expect(sel.value).toBe('甲');
  });
});
