// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';

it('我家总评仍在排或位置还在变时，不把临时首屏高度报给模拟器', async () => {
  vi.useFakeTimers();
  const send = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal('fetch', send);
  const old = location.href;
  const fonts = Object.getOwnPropertyDescriptor(document, 'fonts');
  try {
    history.replaceState(null, '', '/?fold=iPhone17_couple5_2026-12-13#/today?d=2026-12-13');
    Object.defineProperty(document, 'fonts', { value: { status: 'loaded' }, configurable: true });
    document.body.innerHTML = `
      <div class="today-date"><input value="2026-12-13" /></div>
      <div class="today-quick" aria-busy="false"></div>
      <div class="leaf-day">13</div>
      <p class="leaf-sum">正在按「我们家」排这一天…</p>
      <p class="leaf-chong-top"></p>
      <div class="leaf-hours"><button></button></div><div class="leaf-yiji"></div>`;
    const summary = document.querySelector('.leaf-sum')!;
    let bottom = 380;
    vi.spyOn(summary, 'getBoundingClientRect').mockImplementation(() => ({ bottom } as DOMRect));
    await import('../src/devFold');
    await vi.advanceTimersByTimeAsync(2400);
    expect(send).not.toHaveBeenCalled();
    summary.textContent = '总的来说：这天虽是黄道日，但是月忌。';
    await vi.advanceTimersByTimeAsync(1200);
    bottom = 449;
    await vi.advanceTimersByTimeAsync(1200);
    expect(send).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(600);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][1].body).toContain('"总评":449');
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    if (fonts) Object.defineProperty(document, 'fonts', fonts);
    else Reflect.deleteProperty(document, 'fonts');
    history.replaceState(null, '', old);
    document.body.replaceChildren();
  }
});
