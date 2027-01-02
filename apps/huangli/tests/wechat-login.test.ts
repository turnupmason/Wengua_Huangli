// 微信登录服务器部分（server/wechat.ts）：code 换 unionid → 建／找账号 → 一次性登录凭据。微信与 Supabase 都用假的 fetch。
import { describe, expect, it } from 'vitest';
import { wechatLogin, wechatMail } from '../server/wechat';

const env = (fetcher: typeof fetch) => ({ wechatAppId: 'wx0000000000000000', wechatAppSecret: 'secret', supabaseUrl: 'https://sb.example', supabaseServiceKey: 'service', fetcher });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function fake(wx: unknown, created = 200) {
  const calls: { url: string; body?: unknown }[] = [];
  const fetcher = (async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    if (url.startsWith('https://api.weixin.qq.com/')) return json(wx);
    if (url.endsWith('/admin/users')) return json({}, created);
    if (url.endsWith('/admin/generate_link')) return json({ hashed_token: 'th-1' });
    return json({}, 404);
  }) as typeof fetch;
  return { calls, fetcher };
}

describe('微信登录', () => {
  it('没配密钥：503，不去问微信', async () => {
    const { calls, fetcher } = fake({});
    expect((await wechatLogin({ code: 'abcdefgh' }, { supabaseUrl: 'https://sb.example', fetcher })).status).toBe(503);
    expect(calls).toHaveLength(0);
  });

  it('code 不像样：400', async () => {
    const { fetcher } = fake({});
    expect((await wechatLogin({ code: 'a b' }, env(fetcher))).status).toBe(400);
    expect((await wechatLogin(null, env(fetcher))).status).toBe(400);
  });

  it('微信不认这个 code：401，不建账号', async () => {
    const { calls, fetcher } = fake({ errcode: 40029, errmsg: 'invalid code' });
    const r = await wechatLogin({ code: 'abcdefgh' }, env(fetcher));
    expect(r).toEqual({ status: 401, body: { error: 'wechat-code', errcode: 40029 } });
    expect(calls).toHaveLength(1);
  });

  it('新用户建账号、老用户（422）照样登录，都回凭据；同一 unionid 同一邮箱', async () => {
    for (const created of [200, 422]) {
      const { calls, fetcher } = fake({ unionid: 'oUnion_ABC-123', openid: 'o1' }, created);
      expect(await wechatLogin({ code: 'abcdefgh' }, env(fetcher))).toEqual({ status: 200, body: { tokenHash: 'th-1' } });
      const mail = await wechatMail('oUnion_ABC-123');
      expect(calls[1].body).toMatchObject({ email: mail, email_confirm: true, app_metadata: { wechat_unionid: 'oUnion_ABC-123' } });
      expect(calls[2].body).toEqual({ type: 'magiclink', email: mail });
    }
  });

  it('邮箱分得清大小写不同的 unionid，长度合规', async () => {
    const a = await wechatMail('oAbc'), b = await wechatMail('oABC');
    expect(a).not.toBe(b);
    expect(a).toMatch(/^wx_[0-9a-f]{40}@wechat\.wengualabs\.com$/);
  });

  it('网页扫码来的用网站应用那一对密钥；没配就 503，不拿 App 的去顶；同一 unionid 还是同一个账号', async () => {
    const { calls, fetcher } = fake({ unionid: 'oUnion_ABC-123' });
    expect((await wechatLogin({ code: 'abcdefgh', web: true }, env(fetcher))).status).toBe(503);
    expect(calls).toHaveLength(0);
    const both = { ...env(fetcher), wechatWebAppId: 'wxweb', wechatWebAppSecret: 'websecret' };
    expect((await wechatLogin({ code: 'abcdefgh', web: true }, both)).status).toBe(200);
    expect(calls[0].url).toContain('appid=wxweb&secret=websecret&');
    expect(calls[1].body).toMatchObject({ email: await wechatMail('oUnion_ABC-123') });
    calls.length = 0;
    await wechatLogin({ code: 'abcdefgh' }, both);
    expect(calls[0].url).toContain('appid=wx0000000000000000&secret=secret&');
  });

  it('建账号出错（非 422）：502', async () => {
    const { fetcher } = fake({ unionid: 'u' }, 500);
    expect((await wechatLogin({ code: 'abcdefgh' }, env(fetcher))).status).toBe(502);
  });
});
