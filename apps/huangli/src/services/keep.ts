/**
 * 「存一份／拿回来」（D-0040 第三节）：把这台设备上的用户资料一次存成一个文件，换手机、换浏览器再拿回来。存到账号（keepSync.ts）用同一份清单。
 *
 * STORE_KEYS 是全站本机存储键的总表：**新加一个 huangli.* 键，要在这里归类**，不归类 tests/round11-L.test.ts 会报错。
 * 属于用户资料、要跟人走的，再在 KINDS（拆成一条一条，可以合）或 MORE（整个一项，只进文件）里写一条。
 */
import { homeOnly, idOf, okItem, parseId, partOf, JIA_FIELDS, JIA_LISTS, type Part } from '../domain/keepList';
import { nowClock, ymd, type EventId } from '../domain/almanacShared';
import { byLunar, dayOf } from '../domain/familyDays';
import { dayCn, MON_CN } from '../domain/lunarLite';
import { homeDays } from './homePlan';
import { CALENDAR_ONLY } from '../domain/flags';
import { hushed, quietFamily } from './family';
import { isGift, SOMEONE } from './gifts';
import { fieldHelp } from '../domain/fieldHelp';
import { isHeavy } from '../domain/qiuzhu';
import type { Answer } from '../domain/after';
import { exportJia, jiaClash, jiaPairs, loadStore, putStore, restoreJia, sanitizeJia, MAX_ELDERS, MAX_SETS, type Jia } from './jia';
import { answerOf, dayKey, setAnswer, rawTicks, setTicked } from './homeLine';
import { comingDates, infos, QUIET, readPicked, type Coming } from './picked';
import { asked, readRemind, saveRemind, setAsked } from './remindStore';
import { cleanShuns, SHUN_WORD } from '../domain/shun';
import { cleanDrive } from './drive';
import { isFollow } from './follow';
import { isTa } from './ta';
import { WORK } from './reno';

/**
 * mine：用户资料，带走。其余四类不带，理由：near 只是记着上次选了什么；device 是这台设备自己的设置、问过没有；
 * pro 日课单和委托，有自己的导出，永远不进「存一份」和账号；cache 能重算、重取，或是登录状态。
 * 「从这台设备清掉」清 mine、near、cache，留 device、pro。以 * 结尾的是一类键。
 */
export const STORE_KEYS: Record<string, 'mine' | 'near' | 'device' | 'pro' | 'cache'> = {
  'huangli.jia.v1': 'mine', 'huangli.jia.v2': 'mine', 'huangli.jia.bad': 'cache' /* 读不懂的那份原样放着（jia.ts），清掉这台设备时一起清 */, 'huangli.picked.v1': 'mine', 'huangli.picked.info.v1': 'mine', 'huangli.family.v1': 'mine',
  'huangli.remind.v1': 'mine', 'huangli.qiming.fav.v1': 'mine', 'huangli.asks': 'mine', 'huangli.dreams': 'mine',
  'huangli.wang': 'mine', 'huangli.fen': 'mine', 'huangli.zuoqi': 'mine', 'huangli.zuoqi.who': 'mine', 'huangli.zuoqi.guest': 'near' /* 替客人排的那张，关页就没 */, 'huangli.couple': 'mine', 'huangli.hunGz': 'mine',
  'huangli.often': 'mine', 'huangli.restDays': 'mine', 'huangli.restFor': 'near' /* 那几天是给哪件事圈的，只管一句话 */, 'huangli.place': 'mine', 'huangli.after.v1': 'mine', 'huangli.prep.v1': 'mine', 'huangli.hold.v1': 'near', 'huangli.shun.v1': 'mine', 'huangli.ta.v1': 'mine', 'huangli.drive.v1': 'mine', 'huangli.follow.v1': 'mine', 'huangli.gifts.v1': 'mine', 'huangli.hush.v1': 'mine', 'huangli.abroad.v1': 'mine',
  'huangli.google': 'cache' /* Google 登录那一次用的（native.ts），只在内存里，不落本机 */,
  // 日课单定稿时顺手记的倒数，跟着日课单那份文件走
  'huangli.kept.v1': 'near', 'huangli.callnote.v1': 'near', 'huangli.donenote.v1': 'near' /* 办过的事每回写的那句：只存这台设备（D-0047 第 132 条） */,
  // 定好、办完以后顺手问的那一句（四周后剪发、哪天出成绩）问过了没有
  'huangli.nextask.v1': 'device', 'huangli.round.v1': 'near', 'huangli.sx': 'near' /* 从日历点进来带的属相，只记到关页 */,
  'huangli.jia.draft': 'near', 'huangli.zoned': 'near', 'huangli.told': 'near' /* 推算里填的人带进选日子（toldJia.tsx），关页就没 */, 'huangli.last.v1': 'near', 'huangli.who:*': 'near', 'huangli.shareNote.*': 'near', 'huangli.often.nokid': 'near',
  'huangli.toolTrial.last': 'near', 'huangli.toolRecent': 'near', 'huangli.lastShan': 'near', 'huangli.wojia': 'near', 'huangli.lingzheng': 'near', 'huangli.zaihun': 'near', 'huangli.said': 'near', 'huangli.hushed.v1': 'near' /* 判过像求助的那几句的短码（domain/fieldHelp.ts） */, 'huangli.guansha.last': 'near', 'huangli.suyao.last': 'near',
  'huangli.pro.v1': 'pro',
  'huangli.checkout.v1': 'device' /* 没弄清付成没有的那笔：清资料也留着，免得再付一次 */,
  'huangli.guest': 'device' /* 没登录就开通过（store.ts carry）：清资料也留着，不然登录后会员带不过去 */,
  'huangli.keep.n': 'device', 'huangli.setopen': 'device', 'huangli.callist': 'device' /* 月历上次换成列表 */, 'huangli.wojia.no': 'device', 'huangli.keep.saved': 'device', 'huangli.fs': 'device', 'huangli.start': 'device', 'huangli.noqr': 'device', 'huangli.sharelook': 'device', 'huangli.fankui': 'near', 'huangli.zt': 'device', 'huangli.holiday': 'device', 'huangli.where': 'device', 'huangli.where.event.v1': 'device', 'huangli.noSaveBirth': 'device', 'huangli.toolTrial': 'device', 'huangli.keep.told': 'device', 'huangli.dj.jian': 'device', 'huangli.askremind.v1': 'device', 'huangli.dailycal.v1': 'device', 'huangli.yuecal.v1': 'device', 'huangli.carried': 'device','huangli.askfamily.v1': 'device', 'huangli.askday.v1': 'device', 'huangli.shun.from': 'device', 'huangli.dev-account': 'device',
  'huangli.days.v2': 'cache', 'huangli.ziliao.v*': 'cache', 'huangli.month.v1': 'cache', 'huangli.often.v1': 'cache', 'huangli.change.v1': 'cache', 'huangli.event.v2': 'cache', 'huangli.leafz.v1': 'cache', 'huangli.digest.v1': 'cache', 'huangli.digest.v2': 'cache', 'huangli.digest.v3': 'cache', 'huangli.digest.v4': 'cache', 'huangli.digest.v5': 'cache', 'huangli.digest.v6': 'cache',
  // 照家里的日子、定好的日子算出来的，换了设备会重算
  'huangli.soon.v1': 'cache', 'huangli.talk.v1': 'cache', 'huangli.hour.v1': 'cache',
  'huangli.ent.last': 'cache', 'huangli.trial.used': 'cache', 'huangli.after-sign-in': 'cache', 'huangli.keep.v1': 'cache',
};
export const kindOfKey = (k: string) => STORE_KEYS[k] ?? STORE_KEYS[Object.keys(STORE_KEYS).find((x) => x.endsWith('*') && k.startsWith(x.slice(0, -1))) ?? ''];

/** 把用户资料从这台设备清掉（登出时用户自己选的）。日课单和设备设置不动。清完要重开页面，内存里的才跟着没。 */
export function clearMine() {
  for (const s of [localStorage, sessionStorage]) for (const k of Object.keys(s)) {
    const kind = k.startsWith('huangli.') ? kindOfKey(k) : undefined;
    if (kind === 'mine' || kind === 'near' || kind === 'cache') s.removeItem(k);
  }
}

// ---------------------------------------------------------------- 拆成一条一条

export type Vals = Map<string, unknown>;
interface Kind {
  /** 本机存在哪几个键；一个都没有，就是没存过或被清掉了。 */
  raw: string[];
  /** 现在有的每一条。只给这一版认得、也存得住的，旧版不会把新版才有的当成「删了」。 */
  read(): Vals;
  /** 改几条（null 是删），别的不动；放不下的不放。存不进去返回 false，原来的不变。 */
  write(patch: Vals): boolean;
}
const json = (k: string): unknown => JSON.parse(localStorage.getItem(k) ?? 'null');
const put = (k: string, v: unknown, evt: string): boolean => {
  const s = JSON.stringify(v);
  if (localStorage.getItem(k) === s) return true;
  try { localStorage.setItem(k, s); } catch { return false; }
  window.dispatchEvent(new Event(evt));
  return true;
};
/** 一段话的短码，只用来当编号、比有没有变。 */
export function shortHash(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const own = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** 套名带「客户」的是替客户存的：客户资料永远不进账号（CLAUDE.md 第七节、D-0041）。 */
export const isClient = (name?: string) => !!name?.includes('客户');

type Row = Record<string, unknown>;
const LIST_CAP = { kids: 6, elders: MAX_ELDERS, places: 3, partners: 3 };
/** 孩子按生日认（没起名的会自动叫大宝、二宝，名字会变）；长辈按称呼加出生年；地方按名称。同一天生的加序号。 */
const rowsOf = (list: (typeof JIA_LISTS)[number], xs: Row[]) => {
  const out = new Map<string, Row>();
  for (const x of xs) {
    const base = String(list === 'kids' ? x.birth : list === 'elders' || list === 'partners' ? `${x.name}|${x.year}` : x.name);
    let id = base;
    for (let n = 2; out.has(id); n++) id = `${base}·${n}`;
    out.set(id, x);
  }
  return out;
};
/** 几套「我家」的编号就是套名；重名的后一套加序号。 */
const setKeys = (sets: Jia[]) => sets.reduce<string[]>((all, x, i) => {
  const base = x.name || `第${i + 1}套`;
  let id = base;
  for (let n = 2; all.includes(id); n++) id = `${base}·${n}`;
  return [...all, id];
}, []);
const full = (v: unknown) => v !== undefined && v !== null && v !== '' && v !== false;

const jia: Kind = {
  raw: ['huangli.jia.v2', 'huangli.jia.v1'],
  read() {
    const out: Vals = new Map();
    const { sets } = loadStore();
    setKeys(sets).forEach((key, i) => {
      const x = sets[i] as Row;
      out.set(idOf('jia', key), 1);
      for (const f of JIA_FIELDS) if (full(x[f])) out.set(idOf('jia', key, f), x[f]);
      for (const l of JIA_LISTS) for (const [id, row] of rowsOf(l, (x[l] as Row[] | undefined) ?? [])) out.set(idOf('jia', key, l, id), Object.fromEntries(Object.entries(row).filter(([, v]) => full(v))));
    });
    return out;
  },
  write(patch) {
    const s = loadStore();
    const slots: ({ key: string; j: Jia } | null)[] = setKeys(s.sets).map((key, i) => ({ key, j: s.sets[i] }));
    const by = new Map<string, [string[], unknown][]>();
    for (const [id, v] of patch) { const [set, ...path] = parseId(id)!.path; by.set(set, [...(by.get(set) ?? []), [path, v]]); }
    const fresh: { key: string; j: Jia }[] = [];
    for (const [key, xs] of by) {
      const i = slots.findIndex((x) => x?.key === key);
      const mark = xs.find(([p]) => !p.length)?.[1];
      if (mark === null) { if (i >= 0) slots[i] = null; continue; }
      if (i < 0 && mark !== 1) continue; // 这一套在别处已经删了，剩下的零星几项不单独成一套
      const j: Row = i >= 0 ? { ...slots[i]!.j } : { name: key };
      for (const [[f, id], v] of xs) {
        if (!f) continue;
        if (id === undefined) {
          const good = v === null ? undefined : (sanitizeJia({ [f]: v }) as Row | null)?.[f];
          if (v === null) delete j[f]; else if (good !== undefined) j[f] = good;
          continue;
        }
        const l = f as (typeof JIA_LISTS)[number];
        const rows = rowsOf(l, (j[l] as Row[] | undefined) ?? []);
        const good = v === null ? undefined : (sanitizeJia({ [l]: [v] }) as Row | null)?.[l] as Row[] | undefined;
        const added = !rows.has(id);
        if (v === null) rows.delete(id); else if (good?.[0] && (!added || rows.size < LIST_CAP[l])) rows.set(id, good[0]);
        const list = [...rows.values()];
        if (added && l === 'kids') list.sort((a, b) => String(a.birth).localeCompare(String(b.birth)));
        if (list.length) j[l] = list; else delete j[l];
      }
      if (i >= 0) slots[i] = { key, j: j as Jia }; else fresh.push({ key, j: j as Jia });
    }
    // 别处改了名（删旧添新）的补在原来的位置：第一套是「自己」，不能因此换成爸妈那套
    const at = s.sets.length ? slots[s.cur]?.key : undefined;
    for (let i = 0; i < slots.length && fresh.length; i++) slots[i] ??= fresh.shift()!;
    const renamed = slots[s.cur]?.key;
    const sets = [...slots.filter((x) => !!x), ...fresh].slice(0, Math.max(MAX_SETS, s.sets.length));
    const next = { cur: Math.max(0, sets.findIndex((x) => x.key === (at ?? renamed))), sets: sets.map((x) => x.j) };
    return JSON.stringify(next) === JSON.stringify(s) || putStore(next);
  },
};

const sos = (t: unknown) => (typeof t === 'string' && fieldHelp(t) ? t : undefined);
const PICKED = 'huangli.picked.v1', INFO = 'huangli.picked.info.v1';
/** 打的勾、怎么答的，本机按「叫法|日期」记；跟着自己定的那一天走，日课单定下的不算。 */
/** 同一天同一类有两件的（婚礼和领证），这里是头一件的；后面几件的在 pickwho。 */
const called = () => new Map<string, Coming>(comingDates('').reverse().flatMap((x) => (x.event ? [[`${x.event}|${x.date}`, x] as const] : [])));
const picked: Kind = {
  raw: [PICKED],
  read() {
    const info = json(INFO);
    const day = called();
    const out: Vals = new Map();
    for (const [e, ds] of Object.entries(readPicked())) for (const d of ds ?? []) {
      const x = own(info) ? info[`${e}|${d}`] : undefined;
      const { n, j } = (own(x) ? x : {}) as { n?: string; j?: string };
      const at = day.get(`${e}|${d}`);
      const a = at && answerOf(at), p = at ? rawTicks(at) : [];
      out.set(idOf('picked', e, d), { ...(n ? { n } : {}), ...(j ? { j } : {}), ...(a ? { a } : {}), ...(p.length ? { p } : {}) });
    }
    return out;
  },
  write(patch) {
    const all: Record<string, string[]> = { ...readPicked() } as Record<string, string[]>;
    const old = json(INFO);
    const info: Row = own(old) ? { ...old } : {};
    for (const [id, v] of patch) {
      const [e, d] = parseId(id)!.path, k = `${e}|${d}`;
      all[e] = [...new Set([...(all[e] ?? []).filter((x) => x !== d), ...(v === null ? [] : [d])])].sort();
      // t、s（定的时候的等级、按谁算的）各设备自己算，不传；叫法和按哪一套跟着走
      const { n, j } = (v ?? {}) as Row;
      const was = (own(info[k]) ? info[k] : {}) as Row;
      if (v === null) delete info[k]; else if (info[k] || n || j || d > nowClock().day) info[k] = { ...was, a: was.a ?? nowClock().day /* 哪天记下的不传；没有的话，先办的那几样就不提醒了（盲审六 x22m-3） */, n: typeof n === 'string' && n.split('\t').includes('') && sos(was.n) ? was.n : n ?? sos(was.n), j: j ?? sos(was.j) }; // 原话没存上去的，回来的那份没有，不当成删了
    }
    const keep = Object.fromEntries(Object.entries(all).filter(([, ds]) => ds.length).map(([e, ds]) => [e, ds.length > 1 ? ds : ds[0]]));
    try { if (Object.keys(info).length || old) localStorage.setItem(INFO, JSON.stringify(info)); } catch { return false; }
    if (!put(PICKED, keep, 'huangli:picked')) return false;
    const day = called();
    return [...patch].every(([id, v]) => {
      const at = v === null ? undefined : day.get(parseId(id)!.path.join('|'));
      if (!at) return true;
      const { a, p = [] } = v as { a?: Answer; p?: string[] };
      return (answerOf(at) === a || setAnswer(at, a!)) && (JSON.stringify(rawTicks(at)) === JSON.stringify(p) || setTicked(at, p));
    });
  },
};

/** 同一天的第二件往后：键「事|日期」。 */
const others = () => { const out = new Map<string, Coming[]>(); for (const x of comingDates('')) { const [e, d, n] = x.key.split('|'); if (n !== undefined && readPicked()[e as EventId]?.includes(d)) out.set(`${e}|${d}`, [...(out.get(`${e}|${d}`) ?? []), x]); } return out; };
/** 定的那天给谁办的、第二件的答复和勾（盲审七 y26f-4、y03m-1）。那天本身在 picked。 */
const pickwho: Kind = {
  raw: [INFO],
  read() {
    const more = others(), info = infos(), out: Vals = new Map();
    for (const [e, ds] of Object.entries(readPicked())) for (const d of ds ?? []) {
      const k = `${e}|${d}`, { by, at } = info[k] ?? {};
      const q = Object.fromEntries((more.get(k) ?? []).flatMap((x) => { const a = answerOf(x), p = rawTicks(x); return a || p.length ? [[x.name, { ...(a ? { a } : {}), ...(p.length ? { p } : {}) }]] : []; }));
      if (by || at !== undefined || Object.keys(q).length) out.set(idOf('pickwho', e, d), { ...(by ? { by } : {}), ...(at !== undefined ? { at } : {}), ...(Object.keys(q).length ? { q } : {}) });
    }
    return out;
  },
  write(patch) {
    const all = infos(), days = readPicked(), more = others();
    const mine = [...patch].map(([id, v]) => [parseId(id)!.path, (v ?? {}) as { by?: string; at?: string; q?: Record<string, { a?: Answer; p?: string[] }> }] as const).filter(([[e, d]]) => days[e as EventId]?.includes(d));
    for (const [[e, d], { by, at }] of mine) { const k = `${e}|${d}`; all[k] = { ...all[k], by, at: at ?? sos(all[k]?.at) /* 原话没带走的，留着 */ }; }
    if (mine.length && !put(INFO, all, 'huangli:picked')) return false;
    return mine.every(([[e, d], { q = {} }]) => (more.get(`${e}|${d}`) ?? []).every((x) => {
      const { a, p = [] } = q[x.name] ?? {};
      return (answerOf(x) === a || setAnswer(x, a!)) && (JSON.stringify(rawTicks(x)) === JSON.stringify(p) || setTicked(x, p));
    }));
  },
};

const remind: Kind = {
  raw: ['huangli.remind.v1'],
  read: () => new Map(Object.entries(readRemind()).map(([k, v]) => [idOf('remind', k), v])),
  write(patch) {
    const old = readRemind() as Row;
    const next = { ...old };
    for (const [id, v] of patch) { const [k] = parseId(id)!.path; if (v === null) delete next[k]; else next[k] = v; }
    if (JSON.stringify(next) !== JSON.stringify(old)) saveRemind(next);
    return localStorage.getItem('huangli.remind.v1') !== null || !Object.keys(next).length;
  },
};

/** 一整串的（收藏、问过的事、梦、家里的日子）。path 给编号，认不出给 null；认不出的原样留在本机，不带走。 */
function list(key: string, raw: string, evt: string, o: { path: (x: Row) => string[] | null; cap?: number; toV?: (x: Row) => Row; from?: (path: string[], v: Row, old?: Row) => Row; order?: (x: Row) => string }): Kind {
  const all = () => { const x = json(raw); return (Array.isArray(x) ? x : []) as Row[]; };
  const id = (x: Row) => { const p = own(x) ? o.path(x) : null; return p && idOf(key, ...p); };
  return {
    raw: [raw],
    read: () => new Map(all().flatMap((x) => { const k = id(x); return k ? [[k, o.toV ? o.toV(x) : x] as [string, unknown]] : []; })),
    write(patch) {
      const rows = new Map(all().map((x, i) => [id(x) ?? `?${i}`, x]));
      for (const [k, v] of patch) if (v === null) rows.delete(k); else if (own(v)) rows.set(k, o.from ? o.from(parseId(k)!.path, v, rows.get(k)) : v);
      const xs = [...rows.values()];
      if (o.order) xs.sort((a, b) => o.order!(b).localeCompare(o.order!(a)));
      return put(raw, o.cap ? xs.slice(0, o.cap) : xs, evt);
    },
  };
}
const str = (v: unknown): v is string => typeof v === 'string' && !!v;
/** 看病、出事、不想活这类话（domain/qiuzhu.ts）本来就不该记；万一早先记下过，也不带走。 */
const fine = (x: Row) => str(x.q) && str(x.date) && !isHeavy(x.q);

export const KINDS: Record<string, Kind> = {
  jia, picked, pickwho /* 排在 picked 后面：先有那天，再说给谁 */, remind,
  family: list('family', 'huangli.family.v1', 'huangli:family', {
    path: (x) => (str(x.kind) && typeof x.name === 'string' ? [x.kind, x.name, `${x.m}-${x.d}`] : null),
    toV: (x) => ({ ...(str(x.from) ? { from: x.from } : {}), ...(x.solar === true ? { solar: true } : {}), ...(str(x.zhi) ? { zhi: x.zhi } : {}), ...(typeof x.lead === 'number' ? { lead: x.lead } : {}) }),
    from: ([kind, name, md], v, old) => { const [m, d] = md.split('-').map(Number); return { id: old?.id ?? shortHash(`${kind}|${name}|${md}`), kind, name, m, d, ...v }; },
  }),
  qiming: list('qiming', 'huangli.qiming.fav.v1', 'storage', { path: (x) => (str(x.name) ? [x.name] : null), cap: 12 }),
  asks: list('asks', 'huangli.asks', 'storage', { path: (x) => (fine(x) ? [x.date as string, String(x.time ?? ''), shortHash(x.q as string)] : null), cap: 50, order: (x) => `${x.at ?? x.date}${x.time ?? ''}` }),
  dreams: list('dreams', 'huangli.dreams', 'storage', { path: (x) => (fine(x) ? [x.date as string, shortHash(x.q as string)] : null), cap: 50, order: (x) => String(x.date) }),
};

/** 这一样在本机的样子：ok 能读；none 一个键都没有（没存过，或被系统清了）；bad 内容坏了，别碰。 */
export function healthOf(key: string): 'ok' | 'none' | 'bad' {
  const raws = KINDS[key].raw.map((k) => localStorage.getItem(k)).filter((x) => x !== null);
  if (!raws.length) return 'none';
  try { return own(JSON.parse(raws[0])) || Array.isArray(JSON.parse(raws[0])) ? 'ok' : 'bad'; } catch { return 'bad'; }
}
/** 像求助的原话只留在这台设备（D-0047 第 237 条）：存到账号的、存成文件又没勾「连原话」的，换成这一句或平常叫法。swapped 数换了几句。 */
export const SAID = '一句话';
let swapped = 0;
const plain = (t: string, to: string) => (t !== to && fieldHelp(t) ? (swapped++, to) : t);
/** 家里的日子，编号里就是那句话：整条不带。 */
const saidDay = (id: string) => { const { key, path } = parseId(id)!; return key === 'family' && hushed(path[0] as never, path[1]); };
const muteItem = (id: string, v: unknown): unknown => {
  const { key } = parseId(id)!;
  if (key === 'pickwho' && own(v) && sos(v.at)) return (swapped++, Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'at')));
  if (key !== 'picked' || !own(v) || !(sos(v.n) || sos(v.j))) return v;
  swapped++;
  // 同一天两件的，只去掉那一件的原话，还是两件
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'n' && sos(x) && (x as string).includes('\t') ? (x as string).split('\t').map((y) => (sos(y) ? '' : y)).join('\t') : x] as const).filter(([k, x]) => !((k === 'n' || k === 'j') && sos(x))));
};
/** 不进账号的：替客户存的那套和它的日子，像求助的那几天，还有 homeOnly。 */
const localOnly = (id: string, v: unknown) => { const { key, path } = parseId(id)!; return homeOnly(id) || saidDay(id) || (key === 'jia' ? isClient(path[0]) : key === 'picked' ? isClient((v as { j?: string }).j) : key === 'pickwho' && isClient(infos()[path.join('|')]?.j)); };
/** 本机现在有的，全部（存成文件用）；给了 part 是能存到账号的那一份。 */
export function readLocalItems(part?: Part): Vals {
  const out: Vals = new Map();
  for (const [key, k] of Object.entries(KINDS)) if (healthOf(key) === 'ok') for (const [id, v] of k.read()) if (!part) out.set(id, v); else if (partOf(id) === part && !localOnly(id, v)) out.set(id, muteItem(id, v));
  return out;
}
/** 改几条。哪一样存不进去（满了、坏了），名字放进返回的数组。 */
export function writeLocalItems(patch: Vals): string[] {
  const by = new Map<string, Vals>();
  for (const [id, v] of patch) { const p = parseId(id); if (p && okItem(id, v, partOf(id)!)) by.set(p.key, (by.get(p.key) ?? new Map()).set(id, v)); }
  // 原来那台关着的，不因为资料刚放进来就替他打开（birthOn、pickOn 一听见有日子就开）；这台自己设过的不动
  if (by.has('remind') && !Object.keys(readRemind()).length) for (const [k, has] of [['birth', 'family'], ['picked', 'picked']] as const) if (by.has(has) && !by.get('remind')!.has(idOf('remind', k)) && !asked()[k]) setAsked(k, 'off');
  return Object.keys(KINDS).filter((key) => by.has(key) && (healthOf(key) === 'bad' || !KINDS[key].write(by.get(key)!)));
}

// ---------------------------------------------------------------- 说给人听：里面有什么

/** 「我家：我家、爸妈家」「定好的日子 3 个」……一行一样，没有的不列。 */
/** 只有一套、又没起别的名字的，不写成「我家：我家」。 */
const jiaLine = (xs: string[]) => (xs.length === 1 && /^我家?$/.test(xs[0]) ? '我家的资料' : `我家：${xs.join('、')}`);
export function describe(vals: Iterable<[string, unknown]>): string[] {
  const by = new Map<string, string[][]>();
  // 和「我的」一样分开数：办过了的不算「定好的日子」（30 天验收 r16-10）
  const today = ymd(new Date());
  let open = 0, past = 0;
  for (const [id, v] of vals) {
    const p = v === null ? null : parseId(id);
    if (!p) continue;
    by.set(p.key, [...(by.get(p.key) ?? []), p.path]);
    if (p.key === 'picked') { if (p.path[1] < today || (own(v) && v.a)) past++; else open++; }
  }
  const n = (k: string) => by.get(k)?.length ?? 0;
  const sets = (by.get('jia') ?? []).filter((p) => p.length === 1).map(([x]) => x);
  return [
    sets.length && jiaLine(sets), open && `定好的日子 ${open} 个`, past && `办过的事 ${past} 件`, n('family') && `家里的日子 ${n('family')} 个`, n('remind') && '提醒的设置',
    n('qiming') && `起名收藏：${by.get('qiming')!.map(([x]) => x).join('、')}`, // App 首版没有小六壬、解梦：网页版存的文件里带着的照样收、照样带走，只报个数，不说是哪两样
    ...(CALENDAR_ONLY ? [n('asks') + n('dreams') > 0 && `其他记下的 ${n('asks') + n('dreams')} 样`] : [n('asks') && `问过的事 ${n('asks')} 件`, n('dreams') && `我的梦 ${n('dreams')} 个`]),
  ].filter((x): x is string => !!x);
}

// ---------------------------------------------------------------- 存成文件、从文件拿回来

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (v: unknown) => typeof v === 'string' && DAY.test(v) && !Number.isNaN(Date.parse(v));
const small = (v: unknown) => JSON.stringify(v)?.length <= 2000;
/** 「叫法|日期」记着一句或几句的。 */
const bag = (v: unknown) => own(v) && JSON.stringify(v).length <= 20000 && Object.values(v).every((x) => (Array.isArray(x) ? x : [x]).every((y) => typeof y === 'string' && y.length <= 200));
/** 整个一项的，只进文件、不进账号（D-0041 没点名的不放宽）。本机已经有的不动。打的勾、怎么答的，自己定的那几天已经跟着「定好的日子」走，这里带的是别处来的（做七、宝宝出生）。 */
const names = (xs: string[]) => `${xs.slice(0, 4).join('、')}${xs.length > 4 ? ` 等 ${xs.length} 个` : ''}`;
/** 头一格是叫法：能叫出名字的照叫（05h-10：没发过工资的看见「发工资、付款、出成绩」）。 */
const MORE: Record<string, [string | ((v: any) => string), (v: unknown) => boolean]> = { // eslint-disable-line @typescript-eslint/no-explicit-any -- 验过再用
  'huangli.wang': ['过世的人的生日', day],
  'huangli.fen': ['坟的朝向', (v) => sanitizeJia({ shan: v }) !== null],
  'huangli.zuoqi': ['过世的日子（排做七用）', day],
  'huangli.zuoqi.who': ['做七排期里的称呼', (v) => Array.isArray(v) && v.length === 2 && day(v[0]) && typeof v[1] === 'string' && v[1].length <= 12],
  'huangli.couple': ['两位新人的生肖', (v) => own(v) && small(v) && Object.values(v).every((x) => typeof x === 'boolean' || (typeof x === 'string' && x.length <= 2))],
  'huangli.hunGz': ['合婚的两人出生年', (v) => own(v) && small(v) && Object.values(v).every((x) => typeof x === 'string' && x.length <= 2)],
  'huangli.after.v1': ['办过的事顺不顺', bag],
  'huangli.prep.v1': ['要准备的事打过的勾', bag],
  'huangli.shun.v1': [(v) => `每天顺不顺 ${Object.keys(v).length} 天`, (v) => own(v) && Object.keys(v).length > 0 && Object.keys(cleanShuns(v)).length === Object.keys(v).length],
  'huangli.ta.v1': [(v) => `「今天和 TA」记的${v.name}`, (v) => isTa(v)],
  'huangli.drive.v1': ['出门几点走', (v) => own(v) && small(v) && JSON.stringify(cleanDrive(v)) !== '{}'],
  'huangli.follow.v1': ['车险续保这类改过的日子', isFollow],
  'huangli.abroad.v1': ['不回家过年那张单子', bag],
  'huangli.hush.v1': ['不写是什么事的几件', (v) => Array.isArray(v) && v.length > 0 && v.length <= 40 && v.every((x) => typeof x === 'string' && x.length <= 20)],
  'huangli.gifts.v1': [(v) => `人情账 ${Object.keys(v).length} 笔`, (v) => own(v) && Object.keys(v).length > 0 && JSON.stringify(v).length <= 100000 && Object.values(v).every(isGift)],
  'huangli.kept.v1': [(v) => `记着的日子：${names([...new Set(Object.entries(v as Record<string, { name: string }[]>).flatMap(([g, xs]) => xs.map((x) => (g === QUIET || fieldHelp(x.name) ? '一个日子' : x.name))))])}` /* 像求助的原话不列出来 */, (v) => isKept(v)],
  'huangli.often': ['常看的几件事', (v) => Array.isArray(v) && small(v) && v.every((x) => typeof x === 'string')],
  'huangli.restDays': ['圈出来能办的日子', (v) => Array.isArray(v) && v.length <= 200 && v.every(day)],
  // 顺手问的那一袋里只有装修工期跟人走（D-0047 第 66 条：换手机回到两个月）；别的是这台设备问过没有，不带
  'huangli.nextask.v1': ['装修工期', (v) => own(v) && Object.keys(v).length === 1 && WORK.includes(Number(v['工期']))],
  'huangli.place': ['按哪一处挑', (v) => (own(v) && Object.values(v).every((x) => typeof x === 'string' || typeof x === 'number') && small(v)) || (typeof v === 'string' && v.length <= 20) || typeof v === 'number'],
};
/** 「记一下」的日子：日课单定稿顺手记的跟着日课单走，客户的不进这份文件。 */
const KEPT = 'huangli.kept.v1';
const isKept = (v: unknown) => own(v) && JSON.stringify(v).length <= 20000 && Object.entries(v).length > 0 && Object.entries(v).every(([g, xs]) => !/^(pro:|zuoqi$)/.test(g) && Array.isArray(xs) && xs.every((x) => own(x) && typeof x.name === 'string' && x.name.length <= 300 /* 求助的整句留着，不截 */ && day(x.date)));
const ASK = 'huangli.nextask.v1';
/** 丢了不心疼的：光有这几样不催人存、不算「又添了几样」。 */
const LIGHT = new Set(['huangli.often', 'huangli.place', ASK]);
const readMore = (k: string): unknown => { try { const v = json(k); if (k === ASK) return own(v) && v['工期'] !== undefined ? { 工期: v['工期'] } : null; if ((own(v) && !Object.keys(v).length) || (Array.isArray(v) && !v.length && k !== 'huangli.often')) return null; /* 记过又全删了的，不算还有东西（v22f-2） */ if (k !== KEPT || !own(v)) return v; const mine = Object.entries(v).filter(([g]) => !/^(pro:|zuoqi$)/.test(g)); return mine.length ? Object.fromEntries(mine) : null; } catch { return null; } };
/** 这一样叫什么；内容坏了叫不出名字的，照存、说「其他记下的」。 */
const sayMore = (k: string, v: unknown) => { const t = MORE[k][0]; return typeof t === 'string' ? t : MORE[k][1](v) ? t(v) : '其他记下的'; };
type Kept = Record<string, { name: string; date: string }[]>;
const each = (v: unknown, f: (x: Row) => Row): Row => Object.fromEntries(Object.entries(v as Record<string, Row>).map(([k, x]) => [k, f(x)]));
/** 这几样里有自己写的话。内容都验过才来。 */
const MUTE: Record<string, (v: unknown) => unknown> = {
  'huangli.shun.v1': (v) => each(v, (x) => (str(x.n) ? { ...x, n: plain(x.n, SAID) } : x)),
  'huangli.gifts.v1': (v) => each(v, (x) => ({ ...x, who: plain(x.who as string, SOMEONE) })),
  'huangli.ta.v1': (v) => ({ ...(v as Row), name: plain((v as { name: string }).name, 'TA') }),
  [KEPT]: (v) => {
    const { [QUIET]: quiet = [], ...rest } = v as Kept, hush = (xs: Kept[string]) => xs.map((x) => (x.name === SAID ? x : (swapped++, { name: SAID, date: x.date })));
    const all = [...hush(quiet), ...hush(Object.values(rest).flat().filter((x) => fieldHelp(x.name)))];
    const out = Object.fromEntries(Object.entries(rest).map(([g, xs]) => [g, xs.filter((x) => !fieldHelp(x.name))] as const).filter(([, xs]) => xs.length));
    return all.length ? { ...out, [QUIET]: all } : out;
  },
};
const mute = (k: string, v: unknown): unknown => MUTE[k]?.(v) ?? v;
/** 「家里的日子」里以前存下的那几天，不带原话的文件里放在 QUIET 那一组。 */
const saidDays = () => quietFamily().map((x) => ({ name: x.name, date: homeDays([x], ymd(new Date()))[0].date }));
/** 刚添进来的那几条：不把这台原来就有的也数上（盲审七 y22f-2：添了 1 笔说成 2 笔）。 */
const addedOf = (now: unknown, was: unknown): unknown => (Array.isArray(now) && Array.isArray(was) ? now.filter((x) => !was.includes(x)) : own(now) && own(was) ? Object.fromEntries(Object.entries(now).flatMap(([k, x]): [string, unknown][] => (JSON.stringify(x) === JSON.stringify(was[k]) ? [] : [[k, Array.isArray(x) && Array.isArray(was[k]) ? x.filter((y) => !(was[k] as unknown[]).some((z) => JSON.stringify(z) === JSON.stringify(y))) : x]])).filter(([, x]) => !Array.isArray(x) || x.length)) : now);
/** 有没有东西可存。 */
export const hasMine = () => readLocalItems().size > 0 || Object.keys(MORE).some((k) => !LIGHT.has(k) && !!readMore(k));

/** 在选日子、推算里顺手填的，别处没有地方去掉：「存一份资料」那页给「去掉」（盲审七 y22f-4）。[哪个键, 那一行怎么写]。 */
export const oddLines = (): [string, string][] => ['huangli.couple', 'huangli.hunGz', 'huangli.wang', 'huangli.fen', 'huangli.zuoqi', 'huangli.zuoqi.who'].flatMap((k): [string, string][] => { const v = readMore(k); return v === null ? [] : [[k, sayMore(k, v)]]; });
/** 这台设备上有什么，一行一样。给了 parts：只列这几样，加上从来不进账号的（登出要清掉时，说清会丢什么）。 */
export function mineLines(parts?: Part[]): string[] {
  const items = [...readLocalItems()].filter(([id, v]) => !parts || parts.includes(partOf(id)!) || localOnly(id, v));
  // 打的勾、怎么答的，跟着定好的日子已经在账号里的，不算没存
  const kept = new Set(parts?.includes('home') ? [...called().values()].map(dayKey) : []);
  const has = (v: unknown) => v !== null && (!kept.size || !own(v) || !bag(v) || Object.entries(v).some(([k, x]) => !kept.has(k) && (x as string).length > 0));
  return [...describe(items), ...Object.keys(MORE).filter((k) => has(readMore(k))).map((k) => sayMore(k, readMore(k)))];
}
const hm = () => { const d = new Date(); return [d.getHours(), d.getMinutes()].map((x) => String(x).padStart(2, '0')).join(':'); };
/** 存成文件的那一份。raw：连像求助的原话一起（用户自己勾了才带）。 */
export function exportAll(raw = false): string {
  swapped = 0;
  const { sets } = loadStore(), days = raw ? [] : saidDays();
  if (!raw) swapped += sets.reduce((n, x) => n + (x.said?.length ?? 0), 0);
  const items = [...readLocalItems()].filter(([id]) => parseId(id)!.key !== 'jia' && (raw || !saidDay(id))).map(([id, v]) => [id, raw ? v : muteItem(id, v)] as const);
  const more = Object.entries(MORE).flatMap(([k, [, ok]]) => { let v = readMore(k); if (k === KEPT && days.length) v = { ...(v as Kept | null), [QUIET]: [...((v as Kept | null)?.[QUIET] ?? []), ...days] }; return v !== null && ok(v) ? [[k, raw ? v : mute(k, v)]] : []; });
  return JSON.stringify({ app: 'huangli', kind: 'keep', v: 1, at: ymd(new Date()), tm: hm(), jia: JSON.parse(exportJia(loadStore(), { said: raw })), items: Object.fromEntries(items), more: Object.fromEntries(more) }, null, 1);
}
/** 有几句原话，不勾就不进文件。 */
export const heldBack = (): number => { exportAll(); return swapped; };

// ---------------------------------------------------------------- 上次哪天存的，之后又添了几样（N37-2：存过以后新记的忌日，换手机丢了没人说）
const SAVED = 'huangli.keep.saved';
/** 每一条的短码：编号加内容，改过的也算新的。常看的几件、按哪一处挑，丢了不心疼，不算。 */
const marks = () => [...[...readLocalItems()].map(([id, v]) => shortHash(id + JSON.stringify(v))), ...Object.keys(MORE).filter((k) => !LIGHT.has(k)).flatMap((k) => { const v = readMore(k); return v ? [shortHash(k + JSON.stringify(v))] : []; })];
/** 刚存成文件（或刚从文件拿回来）记一笔。 */
/** got：从文件拿回来的；那天以后在旧手机上记的，这台不知道（N37f-1）。 */
export function markSaved(at = ymd(new Date()), got = false) { try { localStorage.setItem(SAVED, JSON.stringify({ at, m: marks(), ...(got ? { got } : {}) })); } catch { /* 下次照旧不说 */ } }
/** 存了几样东西：多了就再说一次会被清掉（p05-新2）。 */
export const markCount = () => { try { return marks().length - pickwho.read().size /* 和那一天算一样 */; } catch { return 0; } };
/** 上次存的那天，之后添改了几样；没存过给 null。 */
export function sinceSaved(): { at: string; n: number; got?: boolean } | null {
  try {
    const x = json(SAVED);
    if (!own(x) || !day(x.at) || !Array.isArray(x.m)) return null;
    const had = new Set(x.m);
    if (x.got && x.m.length && !marks().some((k) => had.has(k))) return null; // 放进来的那份全删了，不再提它（盲审七 y22f-9）
    const items = new Set([...readLocalItems()].filter(([id, v]) => !had.has(shortHash(id + JSON.stringify(v)))).map(([id]) => ((p) => (p.key === 'jia' ? `jia|${p.path[0]}` : p.key === 'pickwho' ? idOf('picked', ...p.path) : id))(parseId(id)!))); // 一套「我家」算一样，不照格子数（盲审五 w22m-4）；给谁办的和那一天算一样
    const more = Object.keys(MORE).filter((k) => !LIGHT.has(k) && ((v) => !!v && !had.has(shortHash(k + JSON.stringify(v))))(readMore(k))).length;
    return { at: x.at as string, n: items.size + more, ...(x.got ? { got: true } : {}) };
  } catch { return null; }
}
/** 添的是哪几样：「定好的日子、家里的日子」（N37f-3：数字自己变，不知道多了什么）。 */
export function addedWhat(): string {
  const x = json(SAVED), had = new Set(own(x) && Array.isArray(x.m) ? x.m : []);
  const items = [...readLocalItems()].filter(([id, v]) => !had.has(shortHash(id + JSON.stringify(v)))).map(([id, v]): [string, unknown] => [id.replace('["pickwho"', '["picked"'), v]);
  const more = Object.keys(MORE).filter((k) => !LIGHT.has(k) && ((v) => !!v && !had.has(shortHash(k + JSON.stringify(v))))(readMore(k))).map((k) => sayMore(k, readMore(k)));
  const all = [...describe(items).map((s) => s.replace(/：.*$| \d+ .$/, '')), ...more];
  return all.slice(0, 2).join('、') + (all.length > 2 ? '这些' : '');
}

export interface KeepFile { at: string; /** 几点存的；以前的文件没有 */ tm?: string; jia: string | null; items: Vals; more: [string, unknown][]; lines: string[] }
/** 读文件，先给看里面有什么。认「存一份」的文件，也认以前「我家」单独导出的。认不出给 null。内容来自外部，逐条核过才收。 */
export function readKeepFile(text: string): KeepFile | null {
  let r: unknown;
  try { r = JSON.parse(text); } catch { return null; }
  if (!own(r) || (r.kind !== 'keep' && r.kind !== 'jia')) return null;
  const j = own(r.kind === 'jia' ? r : r.jia) ? ((r.kind === 'jia' ? r : r.jia) as Row) : null;
  const sets = Array.isArray(j?.sets) ? j.sets.map(sanitizeJia).filter((x) => !!x) : [];
  const items: Vals = new Map(r.kind === 'keep' && own(r.items) ? Object.entries(r.items).slice(0, 3000).filter(([id, v]) => { const p = partOf(id); return !!p && parseId(id)!.key !== 'jia' && v !== null && okItem(id, v, p); }) : []);
  const from = r.kind === 'jia' ? { 'huangli.wang': r.wang, 'huangli.fen': r.fen } : own(r.more) ? r.more : {};
  const more = Object.entries(MORE).flatMap(([k, [, ok]]): [string, unknown][] => { const v = (from as Row)[k]; return v !== undefined && v !== null && ok(v) ? [[k, v]] : []; });
  if (!sets.length && !items.size && !more.length) return null;
  return {
    at: day(r.at) ? (r.at as string) : '', ...(typeof r.tm === 'string' && /^\d\d:\d\d$/.test(r.tm) ? { tm: r.tm } : {}), jia: sets.length ? JSON.stringify({ kind: 'jia', cur: j!.cur, sets: j!.sets }) : null, items, more,
    lines: [...(sets.length ? [jiaLine(sets.map((x, i) => x.name || `第${i + 1}套`))] : []), ...describe(items), ...more.map(([k, v]) => sayMore(k, v))],
  };
}
// ---- 两台一起用、改过再放的：同一样东西两边不一样（盲审五 w22m-1：改过的没带过来，却说「都有了」）
interface Clash { say: string; /** 用文件里的：这几条写进去，null 是去掉 */ set: [string, unknown][]; /** 留这台的：文件里这一条不添 */ skip?: string; more?: [string, string | null, unknown] }
const canon = (v: unknown): string => JSON.stringify(v, (_k, x: unknown) => (own(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
const mdCn = (d: string) => d.replace(/^\d{4}-/, '').replace(/^0?(\d+)-0?(\d+)$/, '$1月$2日');
/** 家里的日子是哪天：按农历记的写农历，不写成公历的样子（盲审七 y22f-3）。 */
const homeMd = ([kind, , md]: string[], v: unknown) => { const [m, d] = md.split('-').map(Number); return byLunar({ kind: kind as never, ...(own(v) && v.solar === true ? { solar: true as const } : {}) }) ? `农历${MON_CN[m - 1]}月${dayCn(d)}` : `${m}月${d}日`; };
const HOME_WORD: Record<string, string> = { birth: '生日', ji: '忌日', wed: '结婚纪念日', cert: '领证', move: '搬家', open: '开业' };
const homeName = ([kind, name]: string[]) => { const w = HOME_WORD[kind]; return !w || name.endsWith(w.slice(-2)) ? name : name ? `${name}的${w}` : w; };
/** 家里的日子两边差在哪：只有哪年不一样的写出年份（盲审六 x22m-5）。 */
const bornSay = (who: string, a: unknown, b: unknown) => ((x, y) => (/^\d{4}/.test(x) && /^\d{4}/.test(y) && x.slice(0, 4) !== y.slice(0, 4) ? `${who}：这台是 ${x.slice(0, 4)} 年，文件里是 ${y.slice(0, 4)} 年` : `${who}那天记的`))(String(own(a) && a.from), String(own(b) && b.from));
/** 那天顺不顺，两边各记的什么（盲审七 y22f-7）。 */
const shunSay = (d: string, a: unknown, b: unknown) => { const [x, y] = [a, b].map((v) => SHUN_WORD[(v as { v: number }).v]), at = dayOf(d, ymd(new Date())); return x !== y ? `${at}顺不顺：这台是${x}，文件里是${y}` : `${at}顺不顺那条写的话`; };
function clashOf(f: KeepFile): Clash[] {
  const have = readLocalItems(), out: Clash[] = [], day = called();
  const sameThing = (id: string) => { const { key, path } = parseId(id)!; return key === 'picked' ? `p|${path[0]}` : key === 'family' ? `f|${path[0]}|${path[1]}` : ''; };
  const group = (xs: Iterable<string>) => { const m = new Map<string, string[]>(); for (const id of xs) { const g = sameThing(id); if (g) m.set(g, [...(m.get(g) ?? []), id]); } return m; };
  const mine = group(have.keys()), theirs = group(f.items.keys());
  for (const [id, v] of f.items) {
    const { key, path } = parseId(id)!, g = sameThing(id), old = have.get(id);
    if (old !== undefined) {
      if (key === 'qiming' || canon(muteItem(id, old)) === canon(v)) continue;
      const o = key === 'picked' && own(old) ? { ...(sos(old.n) ? { n: old.n } : {}), ...(sos(old.j) ? { j: old.j } : {}) } : {}; // 原话没存进文件的，留着
      out.push({ say: key === 'remind' ? '提醒的设置' : key === 'picked' ? `${day.get(path.join('|'))?.name ?? '定好的事'}（${mdCn(path[1])}）的${([['n', '叫法'], ['a', '办没办'], ['p', '打的勾'], ['j', '按哪一套挑的']] as const).filter(([k]) => canon((old as Row)[k] ?? null) !== canon((v as Row)[k] ?? null)).map(([, w]) => w).join('、') || '记的'}` : key === 'pickwho' ? `${day.get(path.join('|'))?.name ?? '定好的事'}（${mdCn(path[1])}）${canon((old as Row).by ?? null) !== canon((v as Row).by ?? null) ? '给谁办的' : canon((old as Row).at ?? null) !== canon((v as Row).at ?? null) ? '按哪处房子算的' : '那天别的事记的'}` : key === 'family' ? (homeMd(path, old) !== homeMd(path, v) ? `${homeName(path)}：这台是${homeMd(path, old)}，文件里是${homeMd(path, v)}` : bornSay(path[1] || homeName(path), old, v)) : '其他记下的', set: [[id, own(v) ? { ...v, ...o } : v]] });
    } else if (g && mine.get(g)?.length === 1 && theirs.get(g)?.length === 1) { // 换了一天的，不变成办两回
      const was = mine.get(g)![0], w = parseId(was)!.path;
      out.push({ say: key === 'picked' ? `${day.get(w.join('|'))?.name ?? '定好的事'}：这台是${mdCn(w[1])}，文件里是${mdCn(path[1])}` : `${homeName(w)}：这台是${homeMd(w, have.get(was))}，文件里是${homeMd(path, v)}`, set: [[was, null], [id, v]], skip: id });
    }
  }
  for (const [k, v] of f.more) {
    const here = readMore(k);
    if (here === null || LIGHT.has(k) || k === KEPT || Array.isArray(v)) continue;
    if (!k.endsWith('.v1') || k === 'huangli.ta.v1' || !own(here) || !own(v)) { if (canon(mute(k, here)) !== canon(v)) out.push({ say: sayMore(k, v), set: [], more: [k, null, v] }); continue; }
    for (const [d, x] of Object.entries(v)) {
      const o = here[d];
      if (o === undefined || canon((mute(k, { [d]: o }) as Row)[d]) === canon(x)) continue;
      const a = o as { who?: string; n?: unknown }, b = x as { who?: string; n?: unknown };
      const say = k === 'huangli.gifts.v1' ? `人情账「${b.who}」${typeof a.n === 'number' && typeof b.n === 'number' && a.n !== b.n ? `：这台是 ${a.n}，文件里是 ${b.n}` : '那笔'}` : k === 'huangli.shun.v1' ? shunSay(d, o, x) : sayMore(k, v);
      out.push({ say, set: [], more: [k, d, own(x) && own(o) ? { ...x, ...(x.who === SOMEONE ? { who: o.who } : {}), ...(x.n === SAID ? { n: o.n } : {}) } : x] });
    }
  }
  return out;
}
/** 选「用文件里的」，这台有哪几套「我家」会另外留着。 */
export const clashKept = (f: KeepFile): string[] => { const kept: string[] = []; if (f.jia) jiaClash(f.jia, false, kept); return kept; };
/** 两边不一样的几套「我家」（jia.ts jiaPairs）。 */
export const clashPairs = (f: KeepFile) => ({ ...jiaPairs(f.jia ?? '{}'), /** 别的也有不一样的 */ rest: clashOf(f).length > 0 });
/** 两边都有、可内容不一样的，一样一句；没有给空的。 */
export const clashSay = (f: KeepFile): string[] => [...new Set([...(f.jia ? jiaClash(f.jia) ?? [] : []), ...clashOf(f).map((x) => x.say)])];
/** 不一样的几样换成文件里的。返回换了几样；有写不进去的给 -1。 */
function useFile(f: KeepFile, kept: string[]): number {
  const xs = clashOf(f), j = f.jia ? jiaClash(f.jia, true, kept) : [];
  let ok = j !== null && !writeLocalItems(new Map(xs.flatMap((x) => x.set))).length;
  for (const { more } of xs) if (more) {
    const [k, d, v] = more;
    try { localStorage.setItem(k, JSON.stringify(d === null ? v : { ...(json(k) as Row), [d]: v })); } catch { ok = false; }
  }
  return ok ? xs.length + j!.length : -1;
}
/** 合进这台设备：已有的不动，只添没有的。use：两边不一样的用哪边的；both 是「我家」两套都留、别的留这台的。返回说给人听的几句。 */
export function takeBack(f0: KeepFile, use?: 'file' | 'mine' | 'both'): { ok: boolean; notes: string[] } {
  const notes: string[] = [], was = new Set(marks());
  let ok = true;
  if (use === 'file') { const kept: string[] = [], n = useFile(f0, kept); if (n < 0) { ok = false; notes.push('有些没换成文件里的，这台设备可能存满了'); } else if (n) notes.push(`${n} 样换成了文件里的`); if (n >= 0 && kept.length) notes.push(`这台原来那套还在，叫${kept.map((x) => `「${x}」`).join('、')}`); }
  const keepMine = use === 'mine' || use === 'both', skip = new Set(keepMine ? clashOf(f0).flatMap((x) => (x.skip ? [x.skip, idOf('pickwho', ...parseId(x.skip)!.path)] : [])) : []), f = skip.size ? { ...f0, items: new Map([...f0.items].filter(([id]) => !skip.has(id))) } : f0;
  if (use === 'mine' && clashSay(f0).length) notes.push('不一样的留了这台的');
  if (use === 'both' && clashOf(f0).length) notes.push('别的不一样的留了这台的');
  if (f.jia) {
    const r = restoreJia(f.jia, use === 'mine');
    if (r?.memoryOnly) { ok = false; notes.push('「我家」没能存进这台设备'); }
    else if (r) {
      if (r.added) notes.push(`「我家」添了 ${r.added} 套`);
      if (r.over) notes.push(`有 ${r.over} 套没放进来（最多 ${MAX_SETS} 套，先删掉不用的再拿一次）`);
      if (r.invalidDates) notes.push(`${r.invalidDates} 个生日看不懂，请核对后补填`);
    }
  }
  const have = readLocalItems();
  const add: Vals = new Map([...f.items].filter(([id]) => !have.has(id)));
  const bad = writeLocalItems(add);
  if (bad.length) ok = false;
  const now = readLocalItems();
  notes.push(...describe([...add].filter(([id]) => now.has(id))).map((x) => `添了${x}`));
  const left = [...add].filter(([id]) => !now.has(id)).length;
  if (left) notes.push(`有 ${left} 条没放进来（${bad.length ? '存储满了，或原来的资料读不出来' : '这台已经放满'}）`);
  for (const [k, v0] of f.more) {
    const mine = readMore(k);
    let v = v0, quiet: Kept | undefined;
    if (k === KEPT) { // 求助的那几天一条一条合：有原话的用原话，换过的「一句话」不再添一条
      const { [QUIET]: q = [], ...rest } = v0 as Kept, own1 = (mine as Kept | null)?.[QUIET] ?? [], here = saidDays(), at = (xs: Kept[string]) => new Set(xs.filter((x) => x.name !== SAID).map((x) => x.date));
      const said = at([...q, ...own1, ...here, ...Object.values((mine ?? {}) as Kept).flat().filter((x) => fieldHelp(x.name))]);
      const days = [...own1, ...q.filter((x) => !own1.some((y) => y.name === x.name && y.date === x.date))].filter((x) => x.name !== SAID || !said.has(x.date));
      v = { ...(mine as Kept | null), ...Object.fromEntries(Object.entries(rest).filter(([g]) => !(mine as Kept | null)?.[g])), ...(days.length ? { [QUIET]: days } : {}) };
      if (JSON.stringify(v) === JSON.stringify(mine ?? {})) continue;
      if (!days.length) delete (v as Kept)[QUIET];
      if (!Object.keys(v as Row).length) continue;
      quiet = v as Kept;
    }
    // 本机的为准；只有本机那句是换过的「一句话」、文件里带着原话的，才换回原话
    const both = quiet ?? (k.endsWith('.v1') && k !== 'huangli.ta.v1' /* 一个人，不拼 */ && own(mine) ? { ...(v as Row), ...mine, ...(MUTE[k] ? Object.fromEntries(Object.entries(v as Row).filter(([d, x]) => mine[d] !== undefined && JSON.stringify((mute(k, { [d]: x }) as Row)[d]) === JSON.stringify(mine[d]))) : {}) } : Array.isArray(mine) && Array.isArray(v) ? [...new Set([...mine, ...v])] : undefined); // 一条一条记的，添没有的（不写是什么事的那几件是一串叫法）
    if (mine !== null && (!both || (Object.keys(both).length === Object.keys(mine as Row).length && !Object.entries(both).some(([d, x]) => JSON.stringify(x) !== JSON.stringify((mine as Row)[d]))))) continue;
    try { localStorage.setItem(k, JSON.stringify(k === KEPT || k === ASK /* 只带了其中一部分的，添进原来那一袋 */ ? { ...(json(k) as Row | null), ...(both ?? (v as Row)) } : both ?? v)); notes.push(`添了${sayMore(k, addedOf(both ?? v, mine))}`); } catch { ok = false; notes.push(`${MORE[k][0]}没存进去`); }
  }
  // 放进来的不算「在这台上添改」；日期写最后放的那份（盲审五 w22m-4）。自己存过的那份里没有刚放进来的，照算没存（盲审六 x22m-2）
  const saved = json(SAVED);
  if (ok && own(saved) && saved.got && Array.isArray(saved.m)) try { localStorage.setItem(SAVED, JSON.stringify({ ...saved, ...(f.at ? { at: f.at } : {}), m: [...saved.m, ...marks().filter((k) => !was.has(k))] })); } catch { /* 下次多说几样，不碍事 */ }
  window.dispatchEvent(new Event('storage'));
  return { ok, notes: notes.length ? notes : ['这些这台设备上都有了，没有重复加'] };
}
