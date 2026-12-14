import { syncPickHistory } from '../src/ui/pickHistory';

const denied = () => { throw new DOMException('History limit', 'SecurityError'); };
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  history.replaceState(null, '', '#/pick');
});

it('连续选日只补写最后一次，取消上一轮重试', () => {
  const old = vi.fn().mockImplementationOnce(denied);
  const cancel = syncPickHistory(false, old);
  cancel();
  const next = vi.fn().mockImplementationOnce(denied);
  syncPickHistory(false, next);
  vi.advanceTimersByTime(1500);
  expect(old).toHaveBeenCalledTimes(1);
  expect(next).toHaveBeenCalledTimes(2);
});

it('已压入历史后重试不会新增空白后退步骤', () => {
  const push = vi.spyOn(history, 'pushState');
  const write = vi.fn().mockImplementationOnce(denied);
  syncPickHistory(true, write);
  expect(history.state?.pickFocus).toBe(true);
  vi.advanceTimersByTime(500);
  expect(history.state?.pickFocus).toBe(true);
  expect(push).toHaveBeenCalledTimes(1);
  expect(write).toHaveBeenCalledTimes(2);
});

it('限流期间离开选日页面，重试不覆盖新地址', () => {
  const write = vi.fn().mockImplementationOnce(denied);
  syncPickHistory(false, write);
  history.replaceState(null, '', '#/today');
  vi.advanceTimersByTime(500);
  expect(write).toHaveBeenCalledTimes(1);
});

it('初次历史写入也能重试，其他异常继续抛出', () => {
  vi.spyOn(history, 'replaceState').mockImplementationOnce(denied);
  const write = vi.fn();
  syncPickHistory(true, write);
  vi.advanceTimersByTime(500);
  expect(write).toHaveBeenCalledTimes(1);
  expect(() => syncPickHistory(false, () => { throw new Error('route'); })).toThrow('route');
});

it('仅在浏览器限流时提示不要复制旧地址，重试成功后撤掉提示', () => {
  const pending = vi.fn();
  const write = vi.fn().mockImplementationOnce(denied).mockImplementationOnce(denied);
  syncPickHistory(false, write, pending);
  expect(pending.mock.calls).toEqual([[true]]);
  vi.advanceTimersByTime(1000);
  expect(pending.mock.calls).toEqual([[true], [false]]);
});
