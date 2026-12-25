/**
 * 分享链接签名（D-0022 第 33 点，第五轮 E-11）：选日子分享出去的链接带上分享时的结论（等级、好时辰、要留意），
 * 由服务器用 HMAC-SHA256 签名，收件人打开时交回服务器核对；链接里的结论被改过就核对不上。
 * 密钥只在服务器：Worker 的密钥 SHARE_SIGNING_KEY，开发服务器用 HUANGLI_SHARE_KEY（没设给固定的开发密钥）。
 * Web Crypto（crypto.subtle）在 Worker 与 Node 20 都有。
 */

/** 签进去的参数（顺序固定）：事、日、等级、不看家里时的等级、好时辰、为谁办、新人生肖、长辈已不在、要留意。 */
export const SIGNED_KEYS = ['e', 'd', 'v', 'v0', 'hs', 'w', 'b', 'g', 'wg', 'fm', 'h'] as const;
export const DEV_SHARE_KEY = 'huangli-dev-share-key';

/**
 * 有才签的几项（没有这几项的旧链接照样核对得上，先后也不能动）：off 海外时差、r 规则集版本（第八轮 F04 D）、hf 时辰只有次吉的（第十一轮 r27-5）、
 * bd 按两人生日算的、fx 已经定了的、f 免费发的（r12h-1：核对时只认结论，不给会员才有的理由）。
 */
const MAYBE = ['off', 'r', 'hf', 'bd', 'fx', 'f'] as const;
export const canonical = (q: URLSearchParams) => [...SIGNED_KEYS.map((k) => `${k}=${q.get(k) ?? ''}`), ...MAYBE.filter((k) => q.has(k)).map((k) => `${k}=${q.get(k)}`)].join('&');

const enc = new TextEncoder();
const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** 签名：HMAC-SHA256 取前 16 字节（128 位，链接短一些、二维码小一些），base64url。 */
export async function signShare(key: string, q: URLSearchParams): Promise<string> {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(canonical(q)))).slice(0, 16));
}

/** 核对：链接里的 s 是否与按其余参数重算的签名一致（逐字比，不提前返回）。 */
export async function verifyShare(key: string, q: URLSearchParams): Promise<boolean> {
  const s = q.get('s') ?? '';
  const want = await signShare(key, q);
  if (s.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < s.length; i++) diff |= s.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}
