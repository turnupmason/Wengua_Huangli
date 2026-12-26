/** 「打印或保存」点了不许没反应：Safari 页面还有东西下载时会把 window.print() 悄悄丢掉。 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { PrintButton } from '../src/ui/PrintButton';

const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const setup = (ua: string, print: () => void) => {
  vi.useFakeTimers(); vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
  const p = vi.fn(print); vi.stubGlobal('print', p); window.print = p;
  render(<PrintButton>打印或保存</PrintButton>); return p;
};
const press = () => fireEvent.click(screen.getByRole('button'));
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('头两下被 Safari 丢掉：马上写「正在准备…」，自己再叫，弹出来就停', async () => {
  let n = 0; const p = setup(IOS, () => { if (++n === 3) window.dispatchEvent(new Event('beforeprint')); });
  press(); await wait(0);
  expect(screen.getByRole('button').textContent).toBe('正在准备…');
  press(); await wait(6000); // 等的时候再点不会叫两回
  expect(p).toHaveBeenCalledTimes(3); expect(screen.getByRole('button').textContent).toBe('打印或保存');
});
it('一直弹不出来：八秒后说出来，再点还能用', async () => {
  let ok = false; const p = setup(IOS, () => { if (ok) window.dispatchEvent(new Event('beforeprint')); });
  press(); await wait(10000);
  expect(screen.getByRole('button').textContent).toBe('没弹出来，再点一次');
  const was = p.mock.calls.length; ok = true; press(); await wait(0);
  expect(p).toHaveBeenCalledTimes(was + 1); expect(screen.getByRole('button').textContent).toBe('打印或保存');
});
it('别的浏览器只叫一次', async () => {
  const p = setup('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36', () => {});
  press(); await wait(6000);
  expect(p).toHaveBeenCalledTimes(1); expect(screen.getByRole('button').textContent).toBe('打印或保存');
});
it('弹出来了、beforeprint 晚 0.6 秒才到：不叫第二回', async () => {
  const p = setup(IOS, () => { setTimeout(() => window.dispatchEvent(new Event('beforeprint')), 600); });
  press(); await wait(6000);
  expect(p).toHaveBeenCalledTimes(1); expect(screen.getByRole('button').textContent).toBe('打印或保存');
});
