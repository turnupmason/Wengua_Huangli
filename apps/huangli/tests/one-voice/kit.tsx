/**
 * 「一处一个说法」总检查的取字工具（D-0040 第四节）：把真的 App 画出来（jsdom），接口直接调真的服务器函数，取用户在屏上读到的字。
 * 不走内部函数，页面怎么改都照样查。资料全是虚构的。
 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { handleAlmanacRequest, basisOf, oftenOf } from '../../server/almanac';
import { feedAnswer } from '../../server/ical';
import { handleKnowledgeRequest } from '../../server/knowledge';
import type { EventId } from '../../src/domain/almanacShared';
import { bestHours, farHour } from '../../src/domain/hourSay';
import { hourPlan } from '../../src/domain/decisive';
import { pickDefaults } from '../../src/services/pickArgs';
import type { Jia } from '../../src/services/jia';
import { App } from '../../src/ui/App';

import.meta.glob('../../src/ui/**/*.tsx', { eager: true }); // 按需加载的工具页先装好：电脑忙时现下载，等不到按钮

/** 固定在这一刻看：2026-12-22 上午 9:20（北京）。 */
export const TODAY = '2026-12-22';
export const EVENTS: [EventId, string][] = [
  ['chuxing', '出行'], ['banjia', '搬家'], ['qiyue', '签约'], ['kaoshi', '考试面试'], ['titou', '理发'], ['kaiye', '开业'], ['jiaqu', '婚嫁'], ['anchuang', '安床'], ['qiuyi', '看病'],
  ['manyue', '满月酒'], ['titai', '剃胎头'], ['jisi', '祭祀'], ['qifu', '祈福'], ['anzang', '安葬'], ['libei', '立碑'], ['dongtu', '动土'], ['zhuangxiu', '装修'],
]; // 提车＝签约＋出行（选日子搜「提车」到签约），领证＝婚嫁里的「只是领证」，另有专门一条查
export const nameOf = (e: EventId) => EVENTS.find(([x]) => x === e)?.[1] ?? e;
export const JIAS: Record<string, Jia | undefined> = {
  没填: undefined,
  只填生日: { single: true, birth: '1996-08-14' } as Jia,
  一家人: { name: '我们家', birth: '1996-08-14', nvBirth: '1998-03-25', shan: '子', kids: [{ name: '小宝', birth: '2026-12-10' }] } as Jia,
};
/** 婚嫁要有新人生肖才有结论；三种「我家」都用这一对（属鼠、属虎）。 */
const COUPLE = { bride: '寅', groom: '子' };

const root = path.resolve('../../docs');
const docs = {
  async list() {
    const out: { path: string; size: number }[] = [{ path: 'sources/BOOKS.md', size: 1 }];
    for (const d of ['knowledge', 'dianji', 'sources/data']) for (const f of readdirSync(path.join(root, d), { recursive: true }) as string[]) {
      const p = `${d}/${f.replace(/\\/g, '/')}`;
      const st = statSync(path.join(root, p));
      if (st.isFile()) out.push({ path: p, size: st.size });
    }
    return out;
  },
  read: async (p: string) => readFileSync(path.join(root, p), 'utf8'),
};

let isMember = false;
let waiting = 0;
let copied = '';
export function setup() {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 22, 9, 20));
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
  vi.spyOn(console, 'error').mockImplementation(() => {});
  Element.prototype.scrollIntoView ??= () => {};
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => { copied = t; } } });
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
    waiting++;
    try {
      const url = new URL(String(u), 'http://x');
      const env = { supabaseUrl: '', supabaseAnonKey: '', member: async () => isMember, shareKey: 'k' };
      const say = (a: { status: number; body: unknown }) => new Response(typeof a.body === 'string' ? a.body : JSON.stringify(a.body), { status: a.status });
      const f = feedAnswer(url.pathname, url.searchParams);
      if (f) return say(f);
      const req = { method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) };
      if (url.pathname.startsWith('/api/knowledge')) return say(await handleKnowledgeRequest(req, { ...env, files: docs }));
      if (url.pathname.startsWith('/api/')) return say(await handleAlmanacRequest(req, env));
      return say({ status: 404, body: {} });
    } finally { waiting--; }
  });
  // 定好那张卡、典籍整句问的查找是分开加载的，加载时屏上没字，settle 看不出来：先取好
  return import('../../src/domain/muluFind').then(() => import('../../src/ui/NextThing'));
}
export const tick = (ms = 10) => new Promise((r) => setTimeout(r, ms));
/** 等页面不再变：没有在路上的请求、连着几次字都一样。 */
export async function settle(c: Element) {
  let last = '', same = 0;
  for (let i = 0; i < 800 && same < 8; i++) {
    await tick();
    const t = c.textContent ?? '';
    same = t === last && !waiting && !/正在[^。，\n]{1,16}…|正在打开|加载中/.test(t) ? same + 1 : 0;
    last = t;
  }
}

const BLOCK = new Set('P DIV LI UL OL H1 H2 H3 H4 DT DD DL SECTION TABLE TR TD TH BUTTON SUMMARY DETAILS LABEL OPTION SELECT SMALL ARTICLE HEADER FIGCAPTION'.split(' '));
/** 按块断行取字，一行就是屏上读到的一段。face：不算收着没打开的折叠。 */
export function linesOf(el: Element, face = false): string[] {
  let o = '';
  const walk = (n: Node) => {
    if (n.nodeType === 3) o += n.textContent;
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|svg|OPTION)$/.test((n as Element).tagName)) return;
    const fold = (n as Element).parentElement;
    if (face && fold?.tagName === 'DETAILS' && !(fold as HTMLDetailsElement).open && (n as Element).tagName !== 'SUMMARY') return;
    const b = BLOCK.has((n as Element).tagName);
    if (b) o += '\n';
    n.childNodes.forEach(walk);
    if (b) o += '\n';
  };
  walk(el);
  return o.replace(/\u00a0/g, ' ').split('\n').map((x) => x.trim()).filter(Boolean);
}
export interface Page { where: string; lines: string[]; face: string[]; txt: string; el: Element }
const toPage = (where: string, el: Element): Page => { const lines = linesOf(el); return { where, lines, face: linesOf(el, true), txt: lines.join('\n'), el }; };
export const htmlPage = (where: string, html: string): Page => { const d = document.createElement('div'); d.innerHTML = html.replace(/<(script|style|head)\b[\s\S]*?<\/\1>/g, ''); return toPage(where, d); };

export type Who = keyof typeof JIAS | Jia;
export interface Look { jia?: Who; member?: boolean; ls?: Record<string, unknown>; act?: (c: HTMLElement) => Promise<void> | void; tag?: string }
const jiaOf = (w: Who | undefined) => (typeof w === 'object' ? w : JIAS[w ?? '没填']);
export function store(o: Look) {
  localStorage.clear();
  sessionStorage.clear();
  const jia = jiaOf(o.jia);
  if (jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
  localStorage.setItem('huangli.couple', JSON.stringify(COUPLE));
  for (const [k, v] of Object.entries(o.ls ?? {})) if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
}
const seen = new Map<string, Promise<Page>>();
export let opened = 0;
/** 打开一页（同样的看法只打开一次）。 */
export function see(hash: string, o: Look = {}): Promise<Page> {
  const who = typeof o.jia === 'object' ? JSON.stringify(o.jia) : o.jia ?? '没填';
  const key = [hash, who, o.member, JSON.stringify(o.ls), o.tag ?? o.act?.toString()].join('|');
  let p = seen.get(key);
  if (!p) seen.set(key, (p = (async () => {
    opened++;
    isMember = !!o.member;
    store(o);
    history.replaceState(null, '', hash);
    const r = render(<App />);
    try {
      await settle(r.container);
      if (o.act) { await o.act(r.container); await settle(r.container); }
      const dup = [...r.container.querySelectorAll('a, button, summary, p')].find((x) => /›\s*›/.test(x.textContent ?? '')); if (dup) throw Error(`${hash} 箭头印了两个：${dup.textContent!.slice(-30)}`);
      const p = toPage(`${hash}｜${typeof o.jia === 'object' ? `我家 ${JSON.stringify(o.jia)}` : `我家${o.jia ?? '没填'}`}｜${o.member ? '会员' : '免费'}${o.tag ? `｜${o.tag}` : ''}`, r.container.cloneNode(true) as Element);
      // 点进某天的页只比字，不留整棵页面（全套有几千屏，留着会撑爆内存）
      if (/[?&]e=.*&d=/.test(hash)) p.el = document.createElement('div');
      return p;
    } finally { cleanup(); }
  })()));
  return p;
}
/** 点一个写着这几个字的按钮（工具页是按需加载的，等它出来）。 */
export const tap = (re: RegExp, nth = 0) => async (c: HTMLElement) => {
  for (let i = 0; i < 3000; i++) {
    const b = [...c.querySelectorAll<HTMLElement>('button, a, summary')].filter((x) => re.test(x.textContent ?? '') && !(x as HTMLButtonElement).disabled)[nth];
    if (b) return void fireEvent.click(b);
    await tick(10);
  }
  throw Error(`页上没有「${re.source}」这个按钮`);
};
/** 填日期再点。 */
export const fill = (vals: string[], go: RegExp) => async (c: HTMLElement) => {
  for (let i = 0; i < 3000 && c.querySelectorAll('input[type=date]').length < vals.length; i++) await tick(10);
  [...c.querySelectorAll('input[type=date]')].slice(-vals.length).forEach((x, i) => { if (vals[i]) fireEvent.change(x, { target: { value: vals[i] } }); });
  await tick(20);
  await tap(go)(c);
};
/** 点「复制文字」，拿到真复制出去的那段。 */
export async function copyOf(hash: string, o: Look = {}): Promise<string> {
  copied = '';
  await see(hash, { ...o, tag: `复制文字${o.tag ?? ''}`, act: async (c) => { await o.act?.(c); await tap(/^复制文字/)(c); for (let i = 0; i < 100 && !copied; i++) await tick(10); } });
  return copied;
}

export interface Truth { tier: string; none: boolean; hours: string[]; ban: string[]; far: string[] }
/** 真值：选日子会员版的判定（oftenOf＝今日常看与月历同一处，basisOf＋hourPlan＋bestHours＝那天「几点办」）。 */
export function truth(date: string, ev: EventId, jia?: Who): Truth {
  store({ jia });
  const a = pickDefaults(ev, jiaOf(jia) ?? ({} as Jia), TODAY);
  const t = oftenOf(date, 1, [{ e: ev, couple: a.couple, zhu: a.zhu }]).days[0].tiers[0];
  const b = basisOf(date, ev, a.couple, a.zhu);
  const plan = hourPlan(ev, b.judged?.cautions, b.hours, a.couple);
  return {
    tier: t.tier, none: !!t.none,
    hours: b.hours ? bestHours(b.hours, plan.ban, plan.win).hours.map((h) => h.zhi) : [],
    ban: b.hours ? b.hours.filter((h) => /凶|不推荐/.test(h.verdict) || plan.ban.has(h.zhi)).map((h) => h.zhi) : [],
    far: b.hours ? b.hours.filter(farHour).map((h) => h.zhi) : [],
  };
}
export const add = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const cn = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 「27日」「1月5日」「2027年2月20日」→ 日期（没写年月的按 at 往后推）。 */
export function dateIn(s: string, at = TODAY): string | undefined {
  const m = /(?:(\d{4})年)?(?:(\d{1,2})月)?(\d{1,2})日/.exec(s);
  if (!m) return;
  const p = (n: string | number) => String(n).padStart(2, '0');
  const mm = m[2] ? p(m[2]) : at.slice(5, 7);
  const y = m[1] ?? (mm < at.slice(5, 7) ? Number(at.slice(0, 4)) + 1 : at.slice(0, 4));
  return `${y}-${mm}-${p(m[3])}`;
}
export const zhisIn = (s: string) => [...s.matchAll(/([子丑寅卯辰巳午未申酉戌亥](?:、?[子丑寅卯辰巳午未申酉戌亥])*)时/g)].flatMap((m) => [...m[1].replace(/、/g, '')]);
