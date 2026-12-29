import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const original = location.href;
const subscribe = vi.fn();
const getSession = vi.fn(async () => ({
  data: { session: { access_token: 'sample', user: { id: 'sample-user' } } },
}));
const createClient = vi.fn(() => ({ auth: { onAuthStateChange: subscribe, getSession } }));

beforeEach(() => {
  history.replaceState(null, '', '/huangli/app/#/pick');
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test');
  vi.doMock('@supabase/supabase-js', () => ({ createClient }));
});
afterEach(() => {
  history.replaceState(null, '', original);
  localStorage.clear();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.doUnmock('@supabase/supabase-js');
  vi.resetModules();
});

it.each(['account', 'storage', 'resume'])('无会话月历不加载账号组件，%s 后只订阅一次', async mode => {
  const { startAccounts, currentUser } = await import('../src/services/accounts');
  const { currentToken } = await import('../src/services/api');
  const { supabase, SESSION_KEY } = await import('../src/services/cloud');
  startAccounts(true);
  startAccounts(true);
  expect(await currentToken()).toBeNull();
  expect(await currentUser()).toBeNull();
  window.dispatchEvent(new StorageEvent('storage', { key: 'huangli.days.v2', newValue: '{}' }));
  expect(createClient).not.toHaveBeenCalled();
  const changed = vi.fn();
  window.addEventListener('huangli:auth-changed', changed);
  try {
    if (mode === 'storage') {
      window.dispatchEvent(new StorageEvent('storage', { key: SESSION_KEY, newValue: 'sample' }));
    } else if (mode === 'resume') {
      localStorage.setItem(SESSION_KEY, 'sample');
      window.dispatchEvent(new Event('pageshow'));
    } else {
      await supabase();
      expect(subscribe).toHaveBeenCalledTimes(1);
    }
    await vi.waitFor(() => expect(changed).toHaveBeenCalledTimes(1));
    await supabase();
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(await currentToken()).toBe('sample');
    expect(await currentUser()).toMatchObject({ id: 'sample-user' });
  } finally { window.removeEventListener('huangli:auth-changed', changed); }
});

it.each(['stored', 'verifier', 'query', 'fragment', 'join', 'unavailable'])('保留原有账号恢复顺序 %s', async mode => {
  if (mode === 'stored') localStorage.setItem('wengua.auth.v1', 'sample');
  if (mode === 'verifier') localStorage.setItem('wengua.auth.v1-code-verifier', 'sample');
  if (mode === 'query') history.replaceState(null, '', '?code=sample#/pick');
  if (mode === 'fragment') history.replaceState(null, '', '#access_token=sample');
  if (mode === 'join') history.replaceState(null, '', '#/today?join=1');
  const { startAccounts, currentUser } = await import('../src/services/accounts');
  if (mode === 'unavailable') vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw Error('no storage'); });
  startAccounts(true);
  await vi.waitFor(() => expect(subscribe).toHaveBeenCalledTimes(1));
  expect(await currentUser()).toMatchObject({ id: 'sample-user' });
});
