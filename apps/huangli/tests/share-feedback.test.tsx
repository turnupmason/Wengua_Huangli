import { act, fireEvent, render } from '@testing-library/react';
import { ShareButtons } from '../src/ui/ShareButtons';

it('「已复制」不自己收，去了别处才收；离开页面不留计时', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
  try {
    const { getByText, getByRole, unmount } = render(<ShareButtons text={() => '12月20日'} />);
    const click = () => act(async () => { fireEvent.click(getByText('复制文字')); });
    await click();
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(getByRole('status').textContent).toContain('已复制'); // 自己收掉的话，下面整块往上跳一行
    act(() => { window.dispatchEvent(new HashChangeEvent('hashchange')); });
    expect(getByRole('status').textContent).toBe('');
    await click();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
