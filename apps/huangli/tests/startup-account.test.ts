import { expect, it, vi } from 'vitest';

it('离线启动失败不缓存失败状态，重连只订阅一次并刷新账号', async () => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test');
  const onAuthStateChange = vi.fn();
  const createClient = vi.fn().mockImplementationOnce(() => { throw Error('offline'); })
    .mockReturnValue({ auth: { onAuthStateChange } });
  vi.doMock('@supabase/supabase-js', () => ({ createClient }));
  const changed = vi.fn();
  window.addEventListener('huangli:auth-changed', changed);
  try {
    const { startAccounts } = await import('../src/services/accounts');
    startAccounts();
    startAccounts();
    await vi.waitFor(() => expect(createClient).toHaveBeenCalledTimes(1));
    expect(changed).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(changed).toHaveBeenCalledTimes(1));
    window.dispatchEvent(new Event('online'));
    const { supabase } = await import('../src/services/cloud');
    await supabase();
    expect(createClient).toHaveBeenCalledTimes(2);
    expect(onAuthStateChange).toHaveBeenCalledTimes(1);
  } finally {
    window.removeEventListener('huangli:auth-changed', changed);
    vi.unstubAllEnvs();
    vi.doUnmock('@supabase/supabase-js');
    vi.resetModules();
  }
});
