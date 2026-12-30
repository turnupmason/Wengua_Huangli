/**
 * 微信登录（创始人 2026-12-15「三项都先做」）：App 用微信 SDK 拿到一次性 code，交到这里；
 * 这里用 AppSecret 向微信换 unionid，在共用的 Supabase 里找到或新建这个人的账号，回一个一次性登录凭据（token_hash），
 * App 再用 supabase.auth.verifyOtp 换成正常会话。之后会员、「我家」等都和别的登录方式一样按 Supabase 用户 id 走。
 *
 * 一个微信号（unionid，同一开放平台下各 App 相同）对应一个账号：账号邮箱由 unionid 推出（wx_<哈希>@wechat.wengualabs.com，
 * 这个子域不收信，从不往这里发邮件），所以不用另建对照表；页面上不显示这个邮箱（accounts.ts 的 toUser）。
 * 密钥：WECHAT_APP_SECRET、SUPABASE_SERVICE_ROLE_KEY（只在 Worker，npx wrangler secret put）；WECHAT_APP_ID 是公开值。
 * 网页扫码登录（创始人 2026-12-29）用开放平台另建的「网站应用」，另有一对 WECHAT_WEB_APP_ID、WECHAT_WEB_APP_SECRET；请求里带 web: true。两个应用在同一开放平台账号下，unionid 相同，所以是同一个账号。
 */
export const WX_MAIL = '@wechat.wengualabs.com';

export interface WechatEnv {
  wechatAppId?: string;
  wechatAppSecret?: string;
  wechatWebAppId?: string;
  wechatWebAppSecret?: string;
  supabaseUrl: string;
  supabaseServiceKey?: string;
  fetcher?: typeof fetch;
}

/** unionid → 账号邮箱：取 SHA-256 前 40 位十六进制（unionid 分大小写，邮箱不分，不能直接放进去）。 */
export async function wechatMail(unionid: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`wechat:${unionid}`)));
  return `wx_${Array.from(h.slice(0, 20), (b) => b.toString(16).padStart(2, '0')).join('')}${WX_MAIL}`;
}

export async function wechatLogin(body: unknown, env: WechatEnv): Promise<{ status: number; body: unknown }> {
  const f = env.fetcher ?? fetch;
  const { code, web } = (body ?? {}) as { code?: unknown; web?: unknown };
  // 哪个应用发的 code 只能用哪个应用的密钥换
  const [appid, secret] = web === true ? [env.wechatWebAppId, env.wechatWebAppSecret] : [env.wechatAppId, env.wechatAppSecret];
  if (!appid || !secret || !env.supabaseServiceKey || !env.supabaseUrl) return { status: 503, body: { error: 'wechat-off' } };
  if (typeof code !== 'string' || !/^[\w-]{8,128}$/.test(code)) return { status: 400, body: { error: 'code' } };

  const q = new URLSearchParams({ appid, secret, code, grant_type: 'authorization_code' });
  const wx = (await (await f(`https://api.weixin.qq.com/sns/oauth2/access_token?${q}`)).json()) as { unionid?: string; errcode?: number };
  // code 过期、用过、伪造：微信回 errcode（40029、40163 等）
  if (!wx.unionid) return { status: 401, body: { error: 'wechat-code', errcode: wx.errcode ?? null } };

  const email = await wechatMail(wx.unionid);
  const admin = (path: string, payload: object) =>
    f(`${env.supabaseUrl.replace(/\/$/, '')}/auth/v1/admin/${path}`, {
      method: 'POST',
      headers: { apikey: env.supabaseServiceKey!, Authorization: `Bearer ${env.supabaseServiceKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  // 第一次用微信登录就建账号；已有（422 email_exists）照常往下走
  const made = await admin('users', { email, email_confirm: true, app_metadata: { wechat_unionid: wx.unionid } });
  if (!made.ok && made.status !== 422) return { status: 502, body: { error: 'account' } };
  const link = await admin('generate_link', { type: 'magiclink', email });
  if (!link.ok) return { status: 502, body: { error: 'account' } };
  const l = (await link.json()) as { hashed_token?: string; properties?: { hashed_token?: string } };
  const tokenHash = l.hashed_token ?? l.properties?.hashed_token;
  return tokenHash ? { status: 200, body: { tokenHash } } : { status: 502, body: { error: 'account' } };
}
