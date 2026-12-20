/**
 * 权益加载时序：查询中 → 已确认（会员／免费）；查询失败 → 重试成功。页面上的事项与日期不因此丢失。
 */
import { act, render, renderHook, waitFor, screen } from '@testing-library/react';
import { useEntitlement } from '../src/services/entitlement';
import { PickView } from '../src/ui/PickView';
import { whole } from './whole';

const reply = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

afterEach(() => vi.unstubAllGlobals());

describe('useEntitlement', () => {
  it('checking → member', async () => {
    let release: ((v: Response) => void) | undefined;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => (release = r))));
    const { result } = renderHook(() => useEntitlement());
    expect(result.current.state).toBe('checking');
    await waitFor(() => expect(release).toBeTypeOf('function'));
    await act(async () => release!(new Response(JSON.stringify({ status: 'member', signedIn: true }))));
    await waitFor(() => expect(result.current.state).toBe('member'));
  });
  it('无响应不会一直卡在查询中，重试成功后忽略上一轮迟到的响应', async () => {
    vi.useFakeTimers();
    try {
      let late!: (v: Response) => void;
      const held = new Promise<Response>(resolve => { late = resolve; });
      vi.stubGlobal('fetch', vi.fn().mockReturnValueOnce(held).mockImplementation(() => reply({ status: 'member', signedIn: true })));
      const { result } = renderHook(() => useEntitlement());
      await act(async () => { await vi.advanceTimersByTimeAsync(15001); });
      expect(result.current.state).toBe('error');
      await act(async () => { await result.current.refresh(); });
      await act(async () => late(Response.json({ status: 'free', signedIn: true })));
      expect(result.current.state).toBe('member');
    } finally { vi.useRealTimers(); }
  });
  it('error → retry → free', async () => {
    // 第六轮 M-01：网络失败先自动再取一次，两次都失败才报错
    const f = vi.fn().mockImplementationOnce(() => Promise.reject(new Error('offline'))).mockImplementationOnce(() => Promise.reject(new Error('offline'))).mockImplementation(() => reply({ status: 'free', signedIn: false }));
    vi.stubGlobal('fetch', f);
    const { result } = renderHook(() => useEntitlement());
    await waitFor(() => expect(result.current.state).toBe('error'));
    await act(async () => { await result.current.refresh(); });
    await waitFor(() => expect(result.current.state).toBe('free'));
  });
});

describe('婚嫁：会员资格确认前就选好的事项与生肖控件不丢', () => {
  it('checking 时显示生肖选择与「正在确认」，不显示开通锁', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    render(<PickView entitlement="checking" onRetryEntitlement={() => {}} initial={{ event: 'jiaqu', month: '2027-03', date: null, bride: '', groom: '' }} onRoute={() => {}} />);
    expect(screen.getByLabelText('女方生肖')).toBeTruthy();
    expect(screen.getAllByRole('status').some((e) => e.textContent!.includes('确认后自动标出婚嫁的日子'))).toBe(true);
    expect(screen.queryByText('为婚嫁选日子')).toBeNull();
  });
  it('free 时显示会员说明，生肖控件仍在', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    render(<PickView entitlement="free" onRetryEntitlement={() => {}} initial={{ event: 'jiaqu', month: '2027-03', date: null, bride: '子', groom: '寅' }} onRoute={() => {}} />);
    expect(screen.getByLabelText('女方生肖')).toBeTruthy();
    expect(screen.getByText(whole(/^会员为婚嫁选日子：开通会员还能看$/))).toBeTruthy();
  });
});
