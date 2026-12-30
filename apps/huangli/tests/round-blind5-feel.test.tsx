// @vitest-environment jsdom
/** 盲审第五轮 w20m：点完按钮没了，焦点送到原处补上来的那块，不掉回页首。 */
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { Feel } from '../src/ui/Feel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
function Page() {
  const [on, setOn] = useState(false);
  return <main><section><h2>家里</h2>{on ? <form id="new"><input /></form> : <button type="button" onClick={() => setOn(true)}>发给家人</button>}<p>下面</p></section></main>;
}
vi.stubGlobal('matchMedia', () => ({ matches: false }));
it('按完换成表单：焦点在表单上；手指点的（焦点不在按钮上）不动', async () => {
  vi.useFakeTimers();
  for (const key of [true, false]) {
    const box = document.body.appendChild(document.createElement('div')), root = createRoot(box);
    await act(async () => root.render(<><Page /><Feel /></>));
    const b = box.querySelector('button')!;
    if (key) b.focus();
    await act(async () => { b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); });
    await act(async () => { vi.advanceTimersByTime(900); });
    expect(document.activeElement === box.querySelector('#new')).toBe(key);
    await act(async () => root.unmount());
    box.remove();
  }
  vi.useRealTimers();
});
