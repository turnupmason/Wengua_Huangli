/** build-first.ts 按时区各开一个（TZ 要在进程一开始就定）：node vite-node scripts/first-draw.ts <时区> <天数> <最多几分钟> <目录> */
// @ts-expect-error jsdom 没带类型，构建脚本里用不着为它另装一个
import { JSDOM } from 'jsdom';
import { readFileSync, writeFileSync } from 'node:fs';
import { FIRST_PAGES, FIRST_ZONES, MAIN } from './first-pages';

const [zone, days, minutes, dir] = process.argv.slice(-4);
const w = new JSDOM('<!doctype html><html lang="zh-Hans"><body><div id="root"></div></body></html>', { url: 'https://wengualabs.com/huangli/app/', pretendToBeVisual: true }).window;
const g = globalThis as unknown as Record<string, unknown>;
const put = (k: string, value: unknown) => { for (const o of [g, w]) Object.defineProperty(o, k, { value, configurable: true, writable: true }); };
for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'history', 'navigator', 'HTMLElement', 'HTMLDetailsElement', 'HTMLInputElement', 'HTMLButtonElement', 'Element', 'Node', 'Text', 'NodeFilter', 'Event', 'CustomEvent', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']) {
  Object.defineProperty(g, k, { value: k === 'window' ? w : (w as unknown as Record<string, unknown>)[k], configurable: true, writable: true });
}
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent', 'scrollTo', 'scrollBy'] as const) g[k] = /^scroll/.test(k) ? () => {} : w[k].bind(w);
w.scrollTo = w.scrollBy = () => {};
// 按手机画（first-hint.js 只在 680 像素以下、触屏上用）
put('matchMedia', (media: string) => ({ media, matches: /max-width: 680px|pointer: coarse/.test(media), addEventListener() {}, removeEventListener() {} }));
put('innerWidth', 402); put('innerHeight', 874); put('scrollY', 0); put('scrollX', 0);
put('DeviceOrientationEvent', class {}); put('ontouchstart', null);
put('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
put('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} });
Object.defineProperty(w.navigator, 'language', { value: FIRST_ZONES[zone] });
w.HTMLElement.prototype.scrollIntoView = () => {};

// 晚到的几块隔一下才画（startup.ts inTurn、chunkLoading）：短的等不用真等，也记着还有没有没到点的，免得少半句就收了
const due = new Set<unknown>(), later = setTimeout, drop = clearTimeout;
put('setTimeout', (f: (...a: unknown[]) => void, ms = 0, ...a: unknown[]) => { const id = later(() => { due.delete(id); f(...a); }, ms > 500 ? ms : 0); if (ms <= 500) due.add(id); return id; });
put('clearTimeout', (id: NodeJS.Timeout) => { due.delete(id); drop(id); });
console.warn = () => {}; // 每画一遍都新开一个登录客户端，它每次都要提醒
const Real = Date;
let clock = Real.now();
class Fixed extends Real { constructor(...a: unknown[]) { super(...((a.length ? a : [clock]) as [number])); } static now() { return clock; } }
g.Date = Fixed;

const { handleAlmanacRequest, leafAnswer } = await import('../server/almanac');
const { feedAnswer } = await import('../server/ical');
const BASE = import.meta.env.VITE_API_BASE ?? '';
// 接口只看今天是哪天（isoDay），不看几点：同一天同一问只算一次，画一遍快一半
const leaves = new Map<string, ReturnType<typeof leafAnswer>>();
const leafFor = (d: string) => { if (!leaves.has(d)) leaves.set(d, leafAnswer(d)); return leaves.get(d)!; };
const said = new Map<string, { status: number; body: string }>();
let asking = 0;
put('fetch', async (input: string, init?: RequestInit) => { asking++; try { return await answer(input, init); } finally { asking--; } });
const answer = async (input: string, init?: RequestInit) => {
  const u = new URL(input, location.href), key = [new Fixed().toISOString().slice(0, 10), init?.method, u.href, init?.body].join(' ');
  if (!said.has(key)) {
    const path = u.pathname.replace(BASE, ''), feed = feedAnswer(path, u.searchParams, new Fixed(), leafFor); // 出门几点走问的是 digest，和 worker 一样先过它
    const a = feed ? { status: feed.status, body: JSON.parse(feed.body) as unknown } : await handleAlmanacRequest({ method: init?.method ?? 'GET', path, params: u.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body)), now: new Fixed() }, { supabaseUrl: '', supabaseAnonKey: '' });
    if (said.size > 300) said.clear();
    said.set(key, { status: a.status, body: JSON.stringify(a.body) });
  }
  const a = said.get(key)!;
  return new Response(a.body, { status: a.status, headers: { 'content-type': 'application/json' } });
};
const root = /'__PUBLIC_DAYS__'|var range ?= ?'([^']+)'/.exec(readFileSync('dist/index.html', 'utf8'))?.[1]?.split(',');
if (!root || root.length < 3) throw Error('先跑 build-daily.ts');
const { apiBase } = await import('../src/services/api');
const { RULESET_TAG } = await import('../src/domain/almanacShared');
const { createElement } = await import('react');
const { createRoot } = await import('react-dom/client');
// 晚到的分包先一个个装齐：互相引用的两份同时在装时，vite-node 会把装了一半的交出去，画到一半报错（2026-12-28 出门那页）。浏览器里没有这回事
for (const load of Object.values(import.meta.glob('../src/ui/*.{ts,tsx}'))) await load();
const { App } = await import('../src/ui/App');
/** 只留第一屏要的：今日页到日卡为止，选日子到月历下面那行为止；页脚一般不要。选好的年月写进标签里，存成字才留得住。 */
function cut(page: HTMLElement) {
  const app = page.cloneNode(true) as HTMLElement, main = app.querySelector('main')!, picked = page.querySelectorAll('select');
  app.querySelectorAll('select').forEach((x, i) => x.options[picked[i].selectedIndex]?.setAttribute('selected', ''));
  app.querySelector('.feel-box')?.remove(); // 轻提示的空盒子：它的样式晚到，先摆着会占一行
  if (main.querySelector('.pick-exam')) return app; // 考试那页只有问哪天考的一小张，页脚就在第一屏里：整页照画
  for (let last: Element | null = main.querySelector('article.leaf') ?? main.querySelector('.pick-hol'); last && last !== main; last = last.parentElement) while (last.nextSibling) last.nextSibling.remove();
  app.querySelector('.app-foot')?.remove();
  return app;
}
// 不用 setTimeout：Windows 上一等就是 15 毫秒
const wait = async (ms: number) => { const t = performance.now(); do await new Promise((r) => setImmediate(r)); while (performance.now() - t < ms); };

async function draw(hash: string, date: string, h: number) {
  clock = new Real(`${date}T${String(h).padStart(2, '0')}:20:00`).getTime();
  localStorage.clear(); sessionStorage.clear();
  history.replaceState(null, '', hash);
  const value = JSON.parse(readFileSync(`dist/daily/${root![2]}/${date}.json`, 'utf8'));
  g.__huangliDay = { url: `${apiBase()}/api/almanac/day?d=${date}&rules=${encodeURIComponent(RULESET_TAG)}`, date, snapshot: true, value, data: Promise.resolve(value) };
  const box = document.getElementById('root')!, app = createRoot(box);
  app.render(createElement(App));
  let last = '', same = 0, out = '';
  // 等到连着几次一样、第一屏里没有「正在……」
  for (let i = 0; i < 1000 && !out; i++) {
    await wait(5);
    const text = box.textContent!;
    same = text === last ? same + 1 : 0; last = text;
    if (due.size || asking || same < 3 || same % 3 || !box.querySelector('.app')) continue;
    const first = cut(box.querySelector<HTMLElement>('.app')!);
    if (first.querySelector('article.leaf, .pick-hol') && !/正在.{1,14}…/.test(first.querySelector('main')!.textContent!)) out = first.outerHTML;
  }
  app.unmount();
  if (!out) throw Error(`${zone} ${date} ${h} 点 ${hash} 一直没画完`);
  return out;
}
let n = 0, missed = 0; // performance.now() 从进程启动算起：装程序的一两分钟也占时限，不然到点前被 build-first 整个停掉、画好的全丢（2026-12-29 线上只剩美国三个时区）
const start = new Real(); // 从构建这天的前一天起：别的时区可能还是昨天
// 先各画一遍不要：分包头一次才下，那一遍可能少半句
for (const hash of Object.keys(FIRST_PAGES)) await draw(hash, [start.getFullYear(), String(start.getMonth() + 1).padStart(2, '0'), String(start.getDate()).padStart(2, '0')].join('-'), 12).catch(() => {});
const upto: number[] = [], all = Object.entries(FIRST_PAGES);
// 头 10 天每一页都先画齐（发版勤，用到的多半是这几天），再把今日、选日子、理发、搬家画满，时间有余才往后画按事的
const main = all.slice(0, MAIN), rest = all.slice(MAIN), N = Number(days);
for (const [pages, a, b] of [[main, -1, 9], [rest, -1, 9], [main, 9, N], [rest, 9, N]] as const) for (let i = a; i < b && performance.now() < Number(minutes) * 60_000; upto[+(pages === rest)] = ++i) {
  const d = new Real(start.getFullYear(), start.getMonth(), start.getDate() + i, 12), date = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  // 换时辰的钟点（夜里 0 点换日子），晚上 8 点（今天做不成了，「还有几天」从明天数起），加上北京换日子的那个钟点：那时起多写一句「（北京已是 X 日）」
  const HOURS = [...new Set([0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 20, 21, 23, new Real(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 16)).getHours()])].sort((a, b) => a - b);
  for (const [hash, name] of pages) try {
    const got: string[] = [], one = async (k: number) => (got[k] ??= (n++, await draw(hash, date, HOURS[k])));
    // 今日页每个时辰都画；选日子变得少，两头一样的中间不画
    const span = async (a: number, b: number): Promise<void> => {
      if (await one(a) === await one(b) && name !== 'today') got.fill(got[a], a, b);
      else if (b - a > 1) { const m = (a + b) >> 1; await span(a, m); await span(m, b); }
    };
    await span(0, HOURS.length - 1);
    const html = [...new Set(got)], at = Array.from({ length: 24 }, (_, h) => html.indexOf(got[HOURS.filter((x) => x <= h).length - 1]));
    writeFileSync(`${dir}/${zone.replace('/', '_')}-${date}-${name}.json`, JSON.stringify({ at, html }));
  } catch (e) { missed++; console.log(`⚠ 跳过这一页：${e instanceof Error ? e.message : e}`); } // 少一页，那页照旧等脚本；不把整个时区扔掉
}
console.log(`${zone}：常看的画了 ${upto[0] + 1} 天、别的事 ${(upto[1] ?? -1) + 1} 天，画了 ${n} 遍，${Math.round(performance.now() / 1000)} 秒${missed ? `，⚠ 跳过 ${missed} 页` : ''}`);
process.exit(0);
