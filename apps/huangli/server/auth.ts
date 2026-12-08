/**
 * 账号令牌校验（迁自 Wengua_Meihua@1549c7c apps/mobile/server/reading.ts 的 verifiedUser，逐字未改算法）。
 * 问卦•黄历与原问卦 App 共用同一 Supabase 账号体系：Supabase 用 ES256 签发访问令牌，公钥在 /auth/v1/.well-known/jwks.json。
 * 黄历只需要「这是谁」，不读断语，所以只迁这一段。
 */
type Jwk = JsonWebKey & { kid?: string; alg?: string };

const keyCache = new Map<string, { at: number; keys: Promise<Map<string, CryptoKey>> }>();

function keysOf(supabaseUrl: string, fetcher: typeof fetch): Promise<Map<string, CryptoKey>> {
  const cached = keyCache.get(supabaseUrl);
  // Keys rotate rarely; read them again after an hour.
  if (cached && Date.now() - cached.at < 3600_000) return cached.keys;
  {
    const k = fetcher(`${supabaseUrl}/auth/v1/.well-known/jwks.json`)
      .then((r) => (r.ok ? (r.json() as Promise<{ keys: Jwk[] }>) : Promise.reject(new Error('jwks'))))
      .then(async ({ keys }) => {
        const out = new Map<string, CryptoKey>();
        for (const j of keys ?? []) {
          if (j.kty !== 'EC' || j.crv !== 'P-256' || !j.kid) continue;
          out.set(j.kid, await crypto.subtle.importKey('jwk', { kty: j.kty, crv: j.crv, x: j.x, y: j.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']));
        }
        return out;
      });
    k.catch(() => keyCache.delete(supabaseUrl));
    keyCache.set(supabaseUrl, { at: Date.now(), keys: k });
    return k;
  }
}

const b64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

/**
 * The account a bearer token belongs to, checked here before any 断语 file is opened (so an
 * unsigned request costs nothing). Returns null for a missing, forged or expired token.
 */
export async function verifiedUser(authorization: string | null, supabaseUrl: string, fetcher: typeof fetch = fetch): Promise<{ sub: string; anonymous: boolean } | null> {
  const token = authorization?.replace(/^Bearer\s+/i, '') ?? '';
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let header: { alg?: string; kid?: string };
  let payload: Record<string, unknown>;
  try {
    header = JSON.parse(new TextDecoder().decode(b64url(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(b64url(parts[1])));
  } catch {
    return null;
  }
  if (header.alg !== 'ES256' || typeof header.kid !== 'string') return null;
  // 取公钥失败（网络）不算「没登录」：抛出去，接口回 500，前端显示「查询失败」而不是开通卡（第三轮 M-03）
  const keys = await keysOf(supabaseUrl, fetcher);
  try {
    const key = keys.get(header.kid);
    if (!key) return null;
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, b64url(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    if (!ok) return null;
    if (typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now()) return null;
    if (payload.role !== 'authenticated' || typeof payload.sub !== 'string') return null;
    if (payload.iss && payload.iss !== `${supabaseUrl}/auth/v1`) return null;
    return { sub: payload.sub, anonymous: payload.is_anonymous === true };
  } catch {
    return null;
  }
}
