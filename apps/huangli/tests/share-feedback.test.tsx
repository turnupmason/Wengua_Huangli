import { act, fireEvent, render } from '@testing-library/react';
import { ShareButtons } from '../src/ui/ShareButtons';

it('再次复制会重新计时，离开页面后不再更新提示', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
  try {
    const { getByText, getByRole, unmount } = render(<ShareButtons text={() => '12月20日'} />);
    const click = () => act(async () => { fireEvent.click(getByText('复制文字')); });
    await click();
    act(() => { vi.advanceTimersByTime(3100); });
    await click();
    act(() => { vi.advanceTimersByTime(3499); });
    expect(getByRole('status').textContent).toContain('已复制');
    act(() => { vi.advanceTimersByTime(1); });
    expect(getByRole('status').textContent).toBe('');
    await click();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
