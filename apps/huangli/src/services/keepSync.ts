/**
 * 存到账号（D-0041）：登录的人自己打开，才把资料存一份到账号，几台设备之间合起来。没打开时这里什么都不做，也不联网。
 *
 * 本机记着上一次和账号对过的样子（huangli.keep.v1）：每一条的短码、什么时候改的、有没有还没存上去的。改动当场记下时刻（断着网也记），
 * 所以晚连上网的旧改动不会盖掉别处的新改动。合并规则在 domain/keepList.ts，手机和服务器用同一份。
 *
 * 几条不能破的：
 * - 只在「打开的那个账号」登录时才存取；换了账号、登出了，一个字都不传。
 * - 本机整个键不见了（系统清理、清浏览器数据）不算用户删掉，从账号拿回来，绝不拿空的去删账号里的。
 * - 账号里那一份在别的设备上删掉了（gen 变了、没了），这台就停，不悄悄存回去。
 */
import { useEffect, useState } from 'react';
import { KEEP_V, PARTS, parseId, partOf, type KeepDoc, type KeepItems, type Part } from '../domain/keepList';
import { apiBase, currentToken } from './api';
import { currentUser } from './accounts';
import { putStore, loadStore } from './jia';
import { KINDS, healthOf, isClient, readLocalItems, shortHash, writeLocalItems, type Vals } from './keep';
import { KEEP_KEY } from './stays';

/** [短码（空的是删了）, 什么时候改的, 0 和账号一样 / 1 还没存上去 / 2 账号不收（改过才再试）]。 */
type Base = Record<string, [string, number, 0 | 1 | 2]>;
/** gone：在别的设备上删掉了；full：超过一个账号能存的；local：这台设备存不下了；old：要更新；net：没连上。 */
export type Trouble = 'gone' | 'full' | 'local' | 'old' | 'net' | 'sign-in';
export interface KeepState {
  uid: string;
  /** at：账号里那份上次改动的时刻；held：账号里有、这台放不下的几条。 */
  parts: Partial<Record<Part, { gen: string; at: number; held?: number }>>;
  base: Base;
  /** 服务器的钟减这台的钟。 */
  off: number;
  trouble?: Trouble;
}
const EVT = 'huangli:keep';

export function loadState(): KeepState | null {
  try {
    const x = JSON.parse(localStorage.getItem(KEEP_KEY) ?? 'null') as KeepState | null;
    return x && typeof x.uid === 'string' && x.parts && x.base ? x : null;
  } catch { return null; }
}
function saveState(s: KeepState | null) {
  try { if (s) localStorage.setItem(KEEP_KEY, JSON.stringify(s)); else localStorage.removeItem(KEEP_KEY); } catch { /* 存不下：下次再对一遍，不丢 */ }
  window.dispatchEvent(new Event(EVT));
}
const on = (s: KeepState) => PARTS.filter((p) => s.parts[p]);
const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)])) : v);
const sign = (v: unknown) => shortHash(JSON.stringify(sorted(v)));

/** 把本机和上次对过的比一遍，改了、添了、删了的记下时刻。改 s，返回本机现在的样子。 */
function stamp(s: KeepState): Vals {
  const now = Date.now() + s.off;
  const cur: Vals = new Map();
  for (const part of on(s)) for (const [id, v] of readLocalItems(part)) cur.set(id, v);
  const later = (id: string) => Math.max(now, (s.base[id]?.[1] ?? 0) + 1);
  for (const [id, v] of cur) { const h = sign(v); if (s.base[id]?.[0] !== h) s.base[id] = [h, later(id), 1]; }
  for (const id of Object.keys(s.base)) {
    if (cur.has(id) || !s.base[id][0]) continue;
    // 整个键都没了、或读不出来：不是用户删的。忘掉这几条，等会儿从账号拿回来
    if (healthOf(parseId(id)!.key) !== 'ok') delete s.base[id];
    else s.base[id] = ['', later(id), 1];
  }
  return cur;
}

class KeepError extends Error { constructor(readonly status: number, readonly why: string) { super(`keep ${status}`); } }
/** 令牌是谁的（只用来核对没有拿错账号；真伪由服务器验）。 */
const subOf = (token: string) => { try { return (JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { sub?: string }).sub; } catch { return token === 'dev-token' ? 'dev-user' : undefined; } };
/** 只用 uid 这个账号的令牌去问；登录的已经不是他，直接停。 */
async function call<T>(uid: string, method: 'GET' | 'POST' | 'DELETE', body?: object, part?: Part): Promise<T> {
  const token = await currentToken();
  if (!token || subOf(token) !== uid) throw new KeepError(401, 'sign-in');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 15000);
  try {
    const res = await fetch(`${apiBase()}/api/keep${part ? `?part=${part}` : ''}`, { method, cache: 'no-store', signal: ctl.signal, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const x = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
    if (!res.ok || !x) throw new KeepError(res.ok ? 502 : res.status, x?.error ?? '');
    return x;
  } finally { clearTimeout(timer); }
}
const troubleOf = (e: unknown): Trouble => {
  const { status, why } = e instanceof KeepError ? e : { status: 0, why: '' };
  return status === 401 ? 'sign-in' : status === 409 ? 'gone' : status === 413 ? 'full' : why === 'version' ? 'old' : 'net';
};

export interface Cloud { now: number; parts: Partial<Record<Part, KeepDoc>> }
/** 账号里现在有什么。总开关没开给 null（页面就不显示这个开关）；没连上照旧抛错。 */
export async function peek(uid: string): Promise<Cloud | null> {
  try { return await call<Cloud>(uid, 'GET'); } catch (e) { if (e instanceof KeepError && (e.why === 'off' || e.status === 404)) return null; throw e; }
}

/** 正在把账号里的写进本机：这时的变动不是用户改的。 */
let applying = false;
/** 账号给回来的一份合进本机：比我新的照它，我更新的留着等会儿存上去。改 s；这台存不下时返回 false，什么都不当成对过。 */
function absorb(s: KeepState, part: Part, doc: KeepDoc, sent: KeepItems = {}): boolean {
  const cur = stamp(s);
  const mine = (id: string) => partOf(id) === part;
  const patch: Vals = new Map();
  const items = new Map(Object.entries(doc.items).filter(([id]) => mine(id)));
  // 这一套「我家」在别处整个删了，可这台后来又改过：以后改的为准，整套留下重新存上去，不只剩改过的那一项
  const alive = new Set<string>();
  for (const [id, x] of items) {
    const p = parseId(id)!;
    if (p.key !== 'jia' || p.path.length !== 1 || x.v !== null || !cur.has(id)) continue;
    const ids = [...cur.keys()].filter((k) => { const q = parseId(k)!; return q.key === 'jia' && q.path[0] === p.path[0]; });
    if (ids.some((k) => s.base[k][1] > x.t)) for (const k of ids) { alive.add(k); s.base[k] = [s.base[k][0], Math.max(s.base[k][1], x.t + 1, Date.now() + s.off), 1]; }
  }
  for (const [id, x] of items) {
    const b = s.base[id];
    // 刚送上去、送完没再改的：服务器比过了，答复就是定论（手机钟快的，时刻会被改成服务器的）
    const done = !!b && sent[id]?.t === b[1];
    if (alive.has(id) || (b && b[2] === 1 && !done && b[1] > x.t)) continue;
    if (b && (b[1] === x.t || (done && sign(sent[id].v) === sign(x.v)))) { s.base[id] = [b[0], x.t, 0]; continue; }
    if (b) b[2] = 0;
    if (x.v !== null || cur.has(id)) patch.set(id, x.v);
  }
  for (const id of Object.keys(s.base)) {
    if (!mine(id) || items.has(id) || alive.has(id)) continue;
    const b = s.base[id];
    // 刚送上去却没收：记着，改过再试。对过的、现在账号里连记号都没有了：早就删了（记号过期）
    if (b[2] === 1) { if (sent[id] && sent[id].t === b[1]) b[2] = 2; } else if (b[2] === 0 && cur.has(id)) patch.set(id, null);
  }
  applying = true;
  const bad = writeLocalItems(patch);
  applying = false;
  if (bad.length) { s.trouble = 'local'; return false; }
  const now = readLocalItems(part);
  let held = 0;
  for (const [id, x] of items) {
    const b = s.base[id];
    if (b && b[2] === 1) continue;
    if (now.has(id)) s.base[id] = [sign(now.get(id)), x.t, 0];
    else { delete s.base[id]; if (x.v !== null && (parseId(id)!.key !== 'jia' || parseId(id)!.path.length === 1)) held++; }
  }
  // 放不下被挤掉的，不算用户删的
  for (const id of Object.keys(s.base)) if (mine(id) && s.base[id][0] && !now.has(id) && s.base[id][2] !== 1) delete s.base[id];
  for (const id of patch.keys()) if (!now.has(id) && !items.has(id)) delete s.base[id];
  s.parts[part] = { gen: doc.gen, at: doc.at, ...(held ? { held } : {}) };
  return true;
}

let running: Promise<void> | null = null;
let again = false;
/** 和账号对一遍。同时只跑一趟，中间又要的，这一趟完了接着再跑，都完了才算完。 */
export function sync(): Promise<void> {
  again = true;
  return (running ??= (async () => { try { while (again) { again = false; await run(); } } finally { running = null; } })());
}
async function run() {
  const first = loadState();
  if (!first || !on(first).length) return;
  if ((await currentUser().catch(() => null))?.id !== first.uid) return;
  for (const part of on(first)) {
    const s = loadState();
    const gen = s?.parts[part]?.gen;
    if (!s || s.uid !== first.uid || !gen) continue;
    const cur = stamp(s);
    const sent: KeepItems = {};
    for (const [id, [h, t, d]] of Object.entries(s.base)) if (d === 1 && partOf(id) === part) sent[id] = { v: h ? cur.get(id) : null, t };
    saveState(s);
    try {
      let doc: KeepDoc & { now: number };
      if (Object.keys(sent).length) doc = await call(first.uid, 'POST', { v: KEEP_V, part, gen, items: sent });
      else {
        const all = await call<Cloud>(first.uid, 'GET');
        const got = all.parts[part];
        if (got?.gen !== gen) throw new KeepError(409, 'gone');
        doc = { ...got, now: all.now };
      }
      // 等答复的工夫里可能关掉了、登出清掉了、换了账号、在另一个标签页删了：那就什么都不动
      const s2 = loadState();
      if (!s2 || s2.uid !== first.uid || s2.parts[part]?.gen !== gen) continue;
      s2.off = doc.now - Date.now(); // 答复在路上的工夫也算进去了，所以只会慢一点点，不会比服务器快
      if (s2.trouble !== 'local') delete s2.trouble;
      if (absorb(s2, part, doc, sent) && s2.trouble === 'local') delete s2.trouble;
      saveState(s2);
      // 等答复时又改了的，接着存；送过一次还没收的不在这里反复送
      if (Object.entries(s2.base).some(([id, b]) => b[2] === 1 && partOf(id) === part && sent[id]?.t !== b[1])) again = true;
    } catch (e) {
      const s2 = loadState();
      if (!s2 || s2.uid !== first.uid) continue;
      const trouble = troubleOf(e);
      if (trouble === 'gone') { if (s2.parts[part]?.gen === gen) dropPart(s2, part); }
      saveState({ ...s2, trouble });
      if (trouble !== 'gone') return;
    }
  }
}
function dropPart(s: KeepState, part: Part) {
  delete s.parts[part];
  for (const id of Object.keys(s.base)) if (partOf(id) === part) delete s.base[id];
}

/** 第一次合：同名的「我家」两边填得不一样，分不出哪边新，这台的改名留着，两套都在。 */
function splitJia(items: KeepItems) {
  const s = loadStore();
  const theirs = new Set(Object.entries(items).flatMap(([id, x]) => { const p = parseId(id); return x.v !== null && p?.key === 'jia' ? [p.path[0]] : []; }));
  const cur = readLocalItems('home');
  const clash = new Set<string>();
  for (const [id, v] of cur) {
    const p = parseId(id)!;
    if (p.key === 'jia' && p.path.length === 2 && items[id] && items[id].v !== null && sign(items[id].v) !== sign(v)) clash.add(p.path[0]);
  }
  if (!clash.size) return true;
  const names = new Set([...theirs, ...s.sets.map((x) => x.name ?? '')]);
  const sets = s.sets.map((x) => {
    if (!x.name || !clash.has(x.name)) return x;
    let n = 2;
    while (names.has(`${x.name}·${n}`)) n++;
    names.add(`${x.name}·${n}`);
    return { ...x, name: `${x.name}·${n}` };
  });
  if (!putStore({ ...s, sets })) return false;
  // 按这一套挑的日子跟着改名，不然会拿账号里那套去算
  const moved = new Map(s.sets.map((x, i) => [x.name, sets[i].name] as const).filter(([a, b]) => a !== b));
  const picks: Vals = new Map([...cur].filter(([id, v]) => parseId(id)!.key === 'picked' && moved.has((v as { j?: string }).j)).map(([id, v]) => [id, { ...(v as object), j: moved.get((v as { j?: string }).j) }]));
  return !writeLocalItems(picks).length;
}
/** 两边都有、又不知道谁新：字段合在一起，单子取并集，对不上的照账号里的。 */
const mix = (mine: unknown, theirs: unknown): unknown =>
  Array.isArray(mine) && Array.isArray(theirs) ? [...new Set([...theirs, ...mine])].slice(0, 20)
    : mine && theirs && typeof mine === 'object' && typeof theirs === 'object' ? { ...mine, ...theirs } : theirs;

/**
 * 打开。cloud 是刚给用户看过的那一份（账号里没有就是新建）。
 * 看过之后账号里又变了没关系，按最新的合；看过时没有、现在有了的，返回 'look'，要先给看再合。
 */
export async function turnOn(uid: string, parts: Part[], cloud: Cloud): Promise<'ok' | 'look' | Trouble> {
  const old = loadState();
  let s: KeepState = old?.uid === uid ? old : { uid, parts: {}, base: {}, off: 0 };
  delete s.trouble;
  try {
    for (const part of parts) {
      if (s.parts[part]) continue;
      const got = await call<Cloud>(uid, 'GET');
      s.off = got.now - Date.now();
      const doc = got.parts[part];
      if (doc && !cloud.parts[part]) return 'look';
      if (doc) {
        if (part === 'home' && !splitJia(doc.items)) return 'local';
        const mixed: Vals = new Map();
        for (const [id, v] of readLocalItems(part)) { const x = doc.items[id]; if (x && x.v !== null && sign(x.v) !== sign(v)) mixed.set(id, mix(v, x.v)); }
        if (writeLocalItems(mixed).length) return 'local';
      }
      // 这台有、账号没有（或刚合出来）的先存上去，再把账号里的拿下来：这样哪边放不下都不会丢
      const t = Date.now() + s.off;
      const items: KeepItems = {};
      for (const [id, v] of readLocalItems(part)) {
        const x = doc?.items[id], h = sign(v);
        if (x && x.v !== null && sign(x.v) === h) s.base[id] = [h, x.t, 0];
        else { items[id] = { v, t: Math.max(t, (x?.t ?? 0) + 1) }; s.base[id] = [h, items[id].t, 1]; }
      }
      const made = await call<KeepDoc & { now: number }>(uid, 'POST', { v: KEEP_V, part, gen: doc?.gen, items });
      s.parts[part] = { gen: made.gen, at: made.at };
      if (!absorb(s, part, made, items)) return 'local';
      saveState(s);
      s = loadState() ?? s;
    }
  } catch (e) {
    if (e instanceof KeepError && e.why === 'other') return 'look';
    return troubleOf(e);
  }
  startKeep();
  void sync();
  return 'ok';
}
/** 关掉（parts 不给就是全关）。wipe：账号里的那份也马上删；删不掉就不关，照实说。 */
export async function turnOff(uid: string, wipe: boolean, parts: readonly Part[] = PARTS): Promise<boolean> {
  if (wipe) {
    try { for (const p of parts.length === PARTS.length ? [undefined] : parts) await call(uid, 'DELETE', undefined, p); } catch (e) { if (!(e instanceof KeepError && (e.why === 'off' || e.status === 404))) return false; }
  }
  const s = loadState();
  if (s?.uid === uid) {
    for (const p of parts) dropPart(s, p);
    delete s.trouble;
    saveState(s);
  }
  return true;
}
/** 登出前问用户时用：还有几条没存上去（连不上时）。 */
export const unsaved = () => { const s = loadState(); if (!s) return 0; stamp(s); return Object.values(s.base).filter((b) => b[2] === 1).length; };
/** 登出、注销以后：这台不再存。留在本机的资料记着是谁留下的，别的账号来打开时要先问。 */
export function leave() {
  const s = loadState();
  if (s) saveState({ uid: s.uid, parts: {}, base: {}, off: 0 });
}
/** 这台上的资料是不是别的账号留下的。 */
export const leftByOther = (uid: string) => { const s = loadState(); return !!s && s.uid !== uid; };
/** 账号里存着的、这台不存的「客户」那几套，说明里要写一句。 */
export const hasClientSets = () => loadStore().sets.some((x) => isClient(x.name));

let started = false;
/** 打开过的才挂：开机、回到前台、换页、连上网对一遍（一分钟内不重复）；改了东西等几秒存上去。 */
export function startKeep() {
  if (started) return;
  started = true;
  let t = 0, raw = '', last = 0;
  // 没连上的，过一分钟再试
  const go = () => { last = Date.now(); void sync().then(() => { if (loadState()?.trouble === 'net') { window.clearTimeout(t); t = window.setTimeout(go, 60000); } }); };
  const soon = () => { window.clearTimeout(t); t = window.setTimeout(go, 3000); };
  const keys = Object.values(KINDS).flatMap((k) => k.raw).concat('huangli.picked.info.v1', 'huangli.after.v1', 'huangli.prep.v1');
  // 当场记下改动的时刻；晚几个钟头才连上网，也按改的时候算
  const look = () => {
    if (applying || !loadState() || !on(loadState()!).length) return;
    const now = keys.map((k) => localStorage.getItem(k) ?? '').join('\n');
    if (now === raw) return;
    raw = now;
    const s = loadState()!;
    stamp(s);
    if (Object.values(s.base).some((b) => b[2] === 1)) { saveState(s); soon(); }
  };
  for (const e of ['huangli:jia', 'huangli:picked', 'huangli:family', 'huangli:after', 'huangli:remind', 'storage', 'pagehide']) window.addEventListener(e, look);
  window.setInterval(() => { if (!document.hidden) look(); }, 5000);
  window.addEventListener('online', go);
  window.addEventListener('huangli:auth-changed', go);
  const back = () => { if (document.hidden) look(); else if (Date.now() - last > 60000) go(); };
  document.addEventListener('visibilitychange', back);
  window.addEventListener('hashchange', back);
  go();
}

export function useKeepState(): KeepState | null {
  const [s, set] = useState(loadState);
  useEffect(() => {
    const f = () => set(loadState());
    window.addEventListener(EVT, f);
    window.addEventListener('storage', f);
    return () => { window.removeEventListener(EVT, f); window.removeEventListener('storage', f); };
  }, []);
  return s;
}
