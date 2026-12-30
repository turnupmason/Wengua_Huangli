/**
 * iPhone、iPad 的 Safari 把网页加到主屏幕时，把存着的资料一起带过去（D-0042 第九节，30 天验收 N11-新1）。
 * 主屏幕上的和 Safari 里的各存各的（webkit.org/tracking-prevention），原来要先存成文件再拿回来，试用的人没有一位肯做。
 * 办法：「怎么加」那一页的网址 # 后面带着资料，从那一页加，图标记住的就是这个网址。# 后面不发给服务器。
 * 前提是 Safari 上没有 manifest：有的话图标只认 manifest 里的起始网址，而且只认开页那一刻的，后来改的不算（iOS 26 模拟器 2026-12-22）。所以 manifest 由 main.tsx 给别的浏览器补上。
 * 云端模拟器照用户的走法核过：e2e/ios-keep、.github/workflows/ios-keep.yml。
 */
import { parseId } from '../domain/keepList';
import { putAsk, putDailyCal, putYueCal, readAsk, readDailyCal, readYueCal } from './homeLine';
import { exportAll, hasMine, readKeepFile, takeBack } from './keep';

/** 起始网址里最多带这么长；一般的人几百字。再长先不带「问过的事」和「我的梦」，还装不下就要存文件。 */
export const CARRY_MAX = 6000;
/** 同一台手机上，字号、简繁、假期这几样设置也带过去，不用重设。 */
const SETTINGS = ['huangli.fs', 'huangli.zt', 'huangli.holiday'];
const DONE = 'huangli.carried';

const b64 = (x: Uint8Array) => { let s = ''; for (const c of x) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function run(x: Uint8Array, how: CompressionStream | DecompressionStream, max = Infinity): Promise<Uint8Array> {
  const w = how.writable.getWriter();
  void w.write(x as Uint8Array<ArrayBuffer>).then(() => w.close()).catch(() => {});
  const out: number[] = [];
  const r = (how.readable as ReadableStream<Uint8Array>).getReader();
  for (let p = await r.read(); !p.done; p = await r.read()) { for (const c of p.value) out.push(c); if (out.length > max) { void r.cancel(); throw new Error('too big'); } }
  return Uint8Array.from(out);
}
/** 头一个字：1 压过，0 没压（Safari 16.4 以前）。 */
async function pack(text: string): Promise<string> {
  const x = new TextEncoder().encode(text);
  return typeof CompressionStream === 'undefined' ? `0${b64(x)}` : `1${b64(await run(x, new CompressionStream('deflate')))}`;
}
const unpack = async (z: string) => new TextDecoder().decode(z[0] === '0' ? unb64(z.slice(1)) : await run(unb64(z.slice(1)), new DecompressionStream('deflate'), 1e6));

/** 带得走的那一串；left 是没带上的：'' 全带了，some 是少了问过的事和梦，all 是一样也装不下。什么都没存就给空串。 */
export async function carry(max = CARRY_MAX): Promise<{ z: string; left: '' | 'some' | 'all' }> {
  const set = Object.fromEntries(SETTINGS.flatMap((k) => { const v = localStorage.getItem(k); return v === null ? [] : [[k, v]]; }));
  if (!hasMine() && !Object.keys(set).length) return { z: '', left: '' };
  // 手机日历还是同一本：放过哪几样一起带过去，不然主屏幕上那份不知道，「每天一句」又说一遍（N34h-3）
  const cal = { put: Object.fromEntries(Object.entries(readAsk()).filter(([k]) => k.startsWith('历'))), daily: readDailyCal(), yue: readYueCal() };
  const all = { ...JSON.parse(exportAll()) as { items: Record<string, unknown> }, tm: undefined /* 钟点不带：网址不用每分钟换 */, cal };
  const z = await pack(JSON.stringify({ ...all, set }));
  if (z.length <= max) return { z, left: '' };
  const items = Object.fromEntries(Object.entries(all.items).filter(([id]) => !['asks', 'dreams'].includes(parseId(id)!.key)));
  const y = await pack(JSON.stringify({ ...all, items, set }));
  return y.length <= max ? { z: y, left: 'some' } : { z: '', left: 'all' };
}

/** 从主屏幕图标打开：头一次把带来的放进来（已有的不动）。记下放过了，不然自己删掉的下次又冒出来；存的整个被清掉时，这个记号也没了，会再放一次。 */
export async function takeCarried(z: string): Promise<void> {
  const mark = `${z.length}:${z.slice(-24)}`;
  if (localStorage.getItem(DONE) === mark) return;
  const text = await unpack(z);
  const f = readKeepFile(text);
  if (f) takeBack(f);
  const { set = {}, cal } = JSON.parse(text) as { set?: Record<string, unknown>; cal?: { put?: Record<string, unknown>; daily?: { eve?: unknown; to?: unknown; picks?: unknown }; yue?: Partial<Record<'z' | 'who' | 'to' | 'picks', unknown>> } };
  for (const [k, v] of Object.entries(cal?.put ?? {}).slice(-40)) if (k.startsWith('历') && typeof v === 'string' && !(k in readAsk())) putAsk(k, v);
  const d = cal?.daily;
  if (d && /^\d{4}-\d\d-\d\d$/.test(String(d.to)) && !readDailyCal()) putDailyCal({ eve: !!d.eve, to: String(d.to), picks: Array.isArray(d.picks) ? d.picks.map(String) : [] });
  if (cal?.yue && !readYueCal()) putYueCal(cal.yue as never); // 读的时候逐样核
  for (const k of SETTINGS) { const v = set[k]; if (typeof v === 'string' && v.length < 40 && localStorage.getItem(k) === null) localStorage.setItem(k, v); }
  localStorage.setItem(DONE, mark);
}
