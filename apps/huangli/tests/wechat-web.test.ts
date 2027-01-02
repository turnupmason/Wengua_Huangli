// 网页微信扫码登录（src/services/accounts.ts）：跳出去的地址、跳回来核 state、换会话、没成时说一声。微信和 Supabase 都是假的。
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const verifyOtp = vi.fn();
const fetcher = vi.fn();
const said = vi.fn();
const hear = (e: Event) => said((e as CustomEvent).detail);

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test');
  vi.stubEnv('VITE_WECHAT_WEB_APP_ID', 'wxweb');
  vi.doMock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { onAuthStateChange: vi.fn(), verifyOtp } }) }));
  vi.stubGlobal('fetch', fetcher);
  vi.stubGlobal('screen', { width: 1440, height: 900 });
  verifyOtp.mockReset().mockResolvedValue({ error: null });
  fetcher.mockReset().mockImplementation(async () => new Response(JSON.stringify({ tokenHash: 'th-1' })));
  said.mockReset();
  sessionStorage.clear();
  document.body.innerHTML = '';
  history.replaceState(null, '', '/');
  window.addEventListener('huangli:said', hear);
});
afterEach(() => {
  window.removeEventListener('huangli:said', hear);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.doUnmock('@supabase/supabase-js');
  history.replaceState(null, '', '/');
});

const back = async (state: string) => {
  sessionStorage.setItem('huangli.wx-state', 'mine');
  sessionStorage.setItem('huangli.after-sign-in', '#/pick?e=ruzhai');
  history.replaceState(null, '', `/?code=wxcode123&state=${state}`);
  (await import('../src/services/accounts')).startAccounts(true);
};

it('没填 AppID、手机、微信里面都不出现；电脑和平板出现', async () => {
  const { webWechatReady } = await import('../src/services/accounts');
  expect(webWechatReady()).toBe(true);
  vi.stubGlobal('screen', { width: 768, height: 1024 });
  expect(webWechatReady()).toBe(true);
  vi.stubGlobal('screen', { width: 932, height: 430 });
  expect(webWechatReady()).toBe(false);
  vi.stubGlobal('screen', { width: 1440, height: 900 });
  const ua = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 MicroMessenger/8.0');
  expect(webWechatReady()).toBe(false);
  ua.mockRestore();
  vi.resetModules();
  vi.stubEnv('VITE_WECHAT_WEB_APP_ID', '');
  expect((await import('../src/services/accounts')).webWechatReady()).toBe(false);
});

it('跳去微信：回调是这一页、不带参数，state 记在本机', async () => {
  const assign = vi.fn();
  vi.stubGlobal('location', { origin: 'https://wengualabs.com', pathname: '/huangli/app/', search: '?x=1', hash: '#/mine', assign });
  const { signInWithWechatWeb } = await import('../src/services/accounts');
  signInWithWechatWeb();
  const url = new URL(assign.mock.calls[0][0] as string);
  expect(url.origin + url.pathname + url.hash).toBe('https://open.weixin.qq.com/connect/qrconnect#wechat_redirect');
  expect(Object.fromEntries(url.searchParams)).toEqual({ appid: 'wxweb', redirect_uri: 'https://wengualabs.com/huangli/app/', response_type: 'code', scope: 'snsapi_login', state: sessionStorage.getItem('huangli.wx-state') });
  vi.restoreAllMocks();
});

it('跳回来 state 对得上：code 交服务器换会话，网址里不留 code', async () => {
  await back('mine');
  expect(location.search).toBe('');
  await vi.waitFor(() => expect(verifyOtp).toHaveBeenCalledWith({ token_hash: 'th-1', type: 'magiclink' }));
  expect(JSON.parse(String(fetcher.mock.calls[0][1].body))).toEqual({ code: 'wxcode123', web: true });
  expect(sessionStorage.getItem('huangli.wx-state')).toBeNull();
  expect(said).not.toHaveBeenCalled();
});

it('state 对不上（别人发来的链接）：不拿去登录', async () => {
  await back('theirs');
  await new Promise((r) => setTimeout(r, 20));
  expect(fetcher).not.toHaveBeenCalled();
  expect(verifyOtp).not.toHaveBeenCalled();
});

it('换不到会话：回到原来那一页，说一声', async () => {
  fetcher.mockImplementation(async () => new Response('{"error":"wechat-code"}', { status: 401 }));
  await back('mine');
  await vi.waitFor(() => expect(location.hash).toBe('#/pick?e=ruzhai'));
  expect(said).not.toHaveBeenCalled(); // 说话的那一条还没到，先不说
  document.body.innerHTML = '<div class="feel-box"></div>';
  await vi.waitFor(() => expect(said).toHaveBeenCalledWith('微信登录未完成，请重试。'));
  expect(verifyOtp).not.toHaveBeenCalled();
});

it('微信账号的假邮箱不给人看，也不拿去寄账单', async () => {
  const { realEmail } = await import('../src/services/cloud');
  const { wechatMail } = await import('../server/wechat');
  expect(realEmail(await wechatMail('oABC'))).toBeNull();
  expect(realEmail('a@example.com')).toBe('a@example.com');
  expect(realEmail(undefined)).toBeNull();
});
