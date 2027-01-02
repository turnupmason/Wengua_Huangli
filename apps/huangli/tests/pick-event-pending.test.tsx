import { fireEvent, render, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { PickView } from '../src/ui/PickView';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  localStorage.clear();
});

it('开业示例等待及失败时不拿通用吉日替代，重试后显示当日开业结论', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-12T14:00:00Z'));
  localStorage.clear();
  localStorage.setItem('huangli.holiday', '');
  let release!: () => void;
  const gate = new Promise<void>((done) => { release = done; });
  let fail = true;
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://test');
    if (url.pathname.endsWith('/often') && fail) {
      await gate;
      return new Response('{}', { status: 503 });
    }
    const res = await handleAlmanacRequest({
      method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null,
      json: async () => JSON.parse(String(init?.body ?? 'null')),
    }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => false });
    return new Response(JSON.stringify(res.body), { status: res.status });
  });
  // 1.43.0 换例：1月23日开业成了「平」；换开业仍是凶、别的事吉利的 1月14日
  const { container } = render(<PickView initial={{ event: 'kaiye', month: '2027-01', date: '2027-01-14', bride: '', groom: '' }}
    entitlement="free" onRetryEntitlement={() => {}} onRoute={() => {}} />);
  const side = () => container.querySelector('.alm-side')!;
  await waitFor(() => expect(side().textContent).toContain('正在查询开业开张'), { timeout: 20000 });
  expect(side().querySelector('.leaf-sum, .leaf-tags')).toBeNull();
  release();
  await waitFor(() => expect(side().textContent).toContain('暂时查不到开业开张'), { timeout: 8000 });
  expect(side().querySelector('.leaf-sum, .leaf-tags')).toBeNull();
  fail = false;
  fireEvent.click([...side().querySelectorAll('button')].find(b => b.textContent === '重试')!);
  await waitFor(() => expect(side().querySelector('.leaf-sum')?.textContent).toMatch(/^对「开业开张」来说：凶/), { timeout: 8000 });
  expect(side().querySelector('.leaf-sum')?.textContent).toContain('别的事：宜理发、宴客开席');
  expect(side().querySelector('.leaf-sum')?.textContent).not.toContain('吉利的一天');
  expect(side().querySelector('.leaf-tags')?.textContent).not.toContain('吉利');
}, 60000); // 和别的测试一起跑时首屏分包加载慢
