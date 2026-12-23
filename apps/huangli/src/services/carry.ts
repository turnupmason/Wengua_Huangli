/**
 * iPhone、iPad 的 Safari 把网页加到主屏幕时，把存着的资料一起带过去（D-0042 第九节，30 天验收 N11-新1）。
 * 主屏幕上的和 Safari 里的各存各的（webkit.org/tracking-prevention），原来要先存成文件再拿回来，试用的人没有一位肯做。
 * 办法：manifest 换成当场写的一份，起始网址的 # 后面带着资料。# 后面不发给服务器，地址栏里也看不到，转发网址不会带出去。
 * 云端模拟器照用户的走法核过：e2e/ios-keep、.github/workflows/ios-keep.yml。
 */
import { parseId } from '../domain/keepList';
import { exportAll, hasMine, readKeepFile, takeBack } from './keep';
import { iosSafari } from './stays';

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
  const all = JSON.parse(exportAll()) as { items: Record<string, unknown> };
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
  const set = (JSON.parse(text) as { set?: Record<string, unknown> }).set ?? {};
  for (const k of SETTINGS) { const v = set[k]; if (typeof v === 'string' && v.length < 40 && localStorage.getItem(k) === null) localStorage.setItem(k, v); }
  localStorage.setItem(DONE, mark);
}

type Manifest = { start_url: string; scope: string; icons: { src: string }[] };
/** 网址都写成完整的：data: 里没有「相对哪一页」。 */
export function manifestWith(m: Manifest, at: string, z: string): string {
  const to = (u: string) => new URL(u, at).href;
  return `data:application/manifest+json,${encodeURIComponent(JSON.stringify({ ...m, scope: to(m.scope), start_url: `${to('./')}#/today?z=${z}`, icons: m.icons.map((x) => ({ ...x, src: to(x.src) })) }))}`;
}

let on = false;
/** 存的东西一变，manifest 跟着重写。改动都从点按来，点完等一会儿看一眼；没变就不动。 */
export async function startCarry(): Promise<void> {
  const link = document.querySelector<HTMLLinkElement>('link[rel=manifest]');
  if (on || !link || !iosSafari()) return;
  on = true;
  const at = link.href;
  let last = '', t = 0;
  try {
    const m = await (await fetch(at)).json() as Manifest;
    const write = async () => { const { z } = await carry(); if (z !== last) { last = z; link.href = z ? manifestWith(m, at, z) : at; } };
    const soon = () => { window.clearTimeout(t); t = window.setTimeout(() => void write().catch(() => {}), 600); };
    for (const e of ['click', 'change', 'storage']) window.addEventListener(e, soon, true);
    await write();
  } catch { on = false; /* 断网或读不到：照旧，加到主屏幕后从文件拿回来 */ }
}
