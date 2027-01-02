/**
 * 第三十批第 1 组：起名的字表取不到时——很快就失败的自动再取一次（第八轮 U9）；
 * 等了很久才断的（一分钟没回）不再自动取，直接说「没取到」给「重试」，不让人再干等一分钟。
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Tools from '../src/ui/dianji/Tools';

let calls = 0;
let failAfter = 0;
vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDianjiData: () => { calls++; return new Promise((_, no) => setTimeout(() => no(new Error('没回')), failAfter)); },
}));

beforeEach(() => {
  localStorage.clear();
  calls = 0;
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
  vi.useFakeTimers();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

const start = () => {
  render(<Tools id="qiming" />);
  fireEvent.change(screen.getByLabelText('姓'), { target: { value: '李' } });
  fireEvent.change(screen.getByLabelText('男孩还是女孩'), { target: { value: '男' } });
  fireEvent.click(screen.getByRole('button', { name: '看结果' }));
};
const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const said = () => document.querySelector('.dj-result')!.textContent!;

describe('起名：字表没取到', () => {
  it('一分钟没回才断的：不再自动取第二次，马上说没取到、给重试', async () => {
    failAfter = 60000;
    start();
    await pass(59000);
    expect([calls, said()]).toEqual([1, '']);
    await pass(1500);
    expect(calls).toBe(1);
    expect(said()).toContain('起名用的字表没加载出来，网络可能断了或太慢。');
    await pass(5000); // 过了原来「隔 1.2 秒再取」的那一下，也没有再取
    expect(calls).toBe(1);
    expect(screen.getByRole('button', { name: '重试' })).toBeTruthy();
  });
  it('很快就失败的（如刚断了一下）：隔 1.2 秒自动再取一次，还不行才说没取到', async () => {
    failAfter = 300;
    start();
    await pass(400);
    expect([calls, said()]).toEqual([1, '']);
    await pass(1300);
    expect(calls).toBe(2);
    await pass(400);
    expect(said()).toContain('起名用的字表没加载出来');
    expect(calls).toBe(2);
  });
});
