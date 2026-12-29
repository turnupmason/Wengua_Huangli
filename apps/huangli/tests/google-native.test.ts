/** App 里「通过 Google 登录」从头走到尾：只有系统小窗和登录服务器是假的（2026-12-29 真机上「登录未完成」）。 */
const phone = vi.hoisted(() => ({ back: '', opened: '' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ open: async ({ url }: { url: string }) => { phone.opened = url; return { url: phone.back }; } }) }));
const set = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock('../src/services/cloud', () => ({ CLOUD: { supabaseUrl: 'https://s.example', supabaseAnonKey: 'k' }, supabase: async () => ({ auth: { setSession: set } }) }));
import { signInWithGoogleNative } from '../src/services/native';

const seg = (x: object) => Buffer.from(JSON.stringify(x)).toString('base64url');
const jwt = `${seg({ alg: 'HS256' })}.${seg({ sub: 'u', exp: 4102444800 })}.x`;
let asked: { auth_code?: string; code_verifier?: string }[] = [];
beforeEach(() => {
  asked = []; set.mockClear();
  vi.stubGlobal('fetch', vi.fn(async (_u: string, i?: RequestInit) => {
    asked.push(JSON.parse(String(i?.body)));
    return new Response(JSON.stringify({ access_token: jwt, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, user: { id: 'u' } }), { headers: { 'Content-Type': 'application/json' } });
  }));
});
afterEach(() => vi.unstubAllGlobals());

it.each(['huangli://login?code=UUID', 'huangli://login/?code=UUID#', 'huangli://login?code=UUID&#'])('回来的网址是 %s，都换得到会话', async (url) => {
  phone.back = url;
  await signInWithGoogleNative();
  expect(new URL(phone.opened, 'https://x').pathname).toMatch(/\/api\/auth\/google$/);
  expect(asked).toHaveLength(1);
  expect(asked[0].auth_code).toBe('UUID'); expect(asked[0].code_verifier).toMatch(/^.{43,}$/);
  expect(set).toHaveBeenCalledWith({ access_token: jwt, refresh_token: 'r' });
});
it('在 Google 那边点了不同意：当作自己取消', async () => {
  phone.back = 'huangli://login?error=access_denied&#';
  await expect(signInWithGoogleNative()).rejects.toMatchObject({ code: 'canceled' });
});
