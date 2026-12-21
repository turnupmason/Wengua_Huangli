import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ShareButtons } from '../src/ui/ShareButtons';
import { afterEach, expect, it, vi } from 'vitest';

const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
function clipboard(value: unknown) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (original) Object.defineProperty(navigator, 'clipboard', original);
  else Reflect.deleteProperty(navigator, 'clipboard');
});

it('Safari 不接受异步 ClipboardItem 时只生成一份分享内容', async () => {
  vi.stubGlobal('ClipboardItem', class {});
  const write = vi.fn().mockRejectedValue(new Error('not allowed'));
  const writeText = vi.fn().mockResolvedValue(undefined);
  clipboard({ write, writeText });
  const get = vi.fn(async () => '这一天的签名链接');
  render(<ShareButtons text={get} />);
  fireEvent.click(screen.getByRole('button', { name: '复制文字' }));
  await screen.findByText(/已复制/);
  expect(write).toHaveBeenCalledOnce();
  expect(get).toHaveBeenCalledOnce();
  expect(writeText).toHaveBeenCalledWith('这一天的签名链接');
});

it('拒绝剪贴板时可全选，重试成功即收起', async () => {
  const writeText = vi.fn().mockRejectedValueOnce(new Error('denied')).mockResolvedValue(undefined);
  clipboard({ writeText });
  render(<ShareButtons text={() => '正月初三\n宜忌与链接'} />);
  const copy = screen.getByRole('button', { name: '复制文字' });
  fireEvent.click(copy);
  const box = await screen.findByRole('textbox') as HTMLTextAreaElement;
  expect(box.value).toBe('正月初三\n宜忌与链接');
  fireEvent.click(box);
  expect([box.selectionStart, box.selectionEnd]).toEqual([0, box.value.length]);
  expect(screen.getByRole('status').textContent).not.toContain('连上网');
  fireEvent.click(copy);
  await screen.findByText(/已复制/);
  expect(screen.queryByRole('textbox')).toBeNull();
});

it('链接生成失败不重发请求、不留下未处理的拒绝', async () => {
  vi.stubGlobal('ClipboardItem', class { constructor() { throw new Error('unsupported'); } });
  const link = vi.fn().mockRejectedValue(new Error('offline'));
  const writeText = vi.fn();
  clipboard({ write: vi.fn(), writeText });
  render(<ShareButtons text={() => ''} link={link} />);
  fireEvent.click(screen.getByRole('button', { name: '复制链接' }));
  await screen.findByText(/没能复制/);
  expect(link).toHaveBeenCalledOnce();
  expect(writeText).not.toHaveBeenCalled();
  expect(screen.queryByRole('textbox')).toBeNull();
});

it('切日后旧内容迟到不覆盖当前日签', async () => {
  let done!: (s: string) => void;
  const old = new Promise<string>(resolve => { done = resolve; });
  clipboard(undefined);
  const page = render(<ShareButtons key="1" text={() => old} />);
  fireEvent.click(screen.getByRole('button', { name: '复制文字' }));
  page.rerender(<ShareButtons key="2" text={() => '第二天'} />);
  fireEvent.click(screen.getByRole('button', { name: '复制文字' }));
  await screen.findByRole('textbox');
  done('第一天');
  await waitFor(() => expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('第二天'));
  fireEvent.click(screen.getByRole('button', { name: '收起文字' }));
  expect(screen.queryByRole('textbox')).toBeNull();
});
