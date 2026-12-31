/**
 * 存到账号（D-0041）的共用约定：能存哪几样、每一样长什么样、两份怎么合。服务器（server/keep.ts）与手机（services/keepSync.ts）用同一份，
 * 名单以外的一律不收。日课单、客户资料、设备自己的设置永远不在这里。
 *
 * 资料拆成一条一条：编号是 JSON 数组（如 ["jia","我家","birth"]），每条带「什么时候改的」。删掉的留一个记号（v 为 null），别的设备才知道要删，不会又冒回来。
 */
export const KEEP_V = 1;
/** 一个账号最多存这么多（两份合计，字节）。 */
export const KEEP_MAX = 256 * 1024;
export const KEEP_ITEMS = 3000;
/** 删除记号留多久。过期后别的设备看到「存过、现在没有了」同样当作删掉（keepSync.ts），所以清了也不会冒回来。 */
export const TOMB_DAYS = 180;
/** home：我家的资料、定好的日子、家里的日子、提醒、起名收藏；own：问过的事、我的梦（D-0041：更私密，单独勾）。 */
export type Part = 'home' | 'own';
export const PARTS: readonly Part[] = ['home', 'own'];
export interface KeepItem { v: unknown; t: number }
export type KeepItems = Record<string, KeepItem>;
export interface KeepDoc { gen: string; at: number; items: KeepItems }

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const text = (v: unknown, n: number) => typeof v === 'string' && v.length <= n;
/** 只许这几个字段，值只许短文字、数字、是否、空；再套一层的（合伙人、名字里的每个字）给 sub。 */
const obj = (v: unknown, keys: readonly string[], n = 60, sub: Record<string, readonly string[]> = {}): boolean =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.entries(v).every(([k, x]) =>
    Object.hasOwn(sub, k) ? (Array.isArray(x) ? x.length <= 8 && x.every((y) => obj(y, sub[k], n)) : obj(x, sub[k], n))
      : keys.includes(k) && (x === null || text(x, n) || typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x))));

/** 「我家」里存到账号的单项。拿手机的是谁（self）各手机不同；家有孕妇（pregnant）属健康信息；称呼格里写的求助话（said）：三样只留在本机。 */
export const JIA_FIELDS = ['birth', 'time', 'tz', 'nvBirth', 'nvTime', 'nvTz', 'bd', 'nvBd', 'single', 'engaged', 'nanName', 'nvName', 'lead', 'sex', 'shan', 'noHouse', 'noWengGu', 'noFumu', 'where'] as const;
export const JIA_LISTS = ['kids', 'elders', 'places', 'partners'] as const;

const ticksOk = (v: unknown) => v === undefined || (Array.isArray(v) && v.length <= 30 /* 婚礼那张有 16 样 */ && v.every((x) => text(x, 60)));
interface Rule { part: Part; ok: (path: string[], v: unknown) => boolean }
const RULES: Record<string, Rule> = {
  /** [套名] = 1；[套名, 单项]；[套名, 'kids'|'elders'|'places'|'partners', 编号]。 */
  jia: { part: 'home', ok: ([set, f, id, more], v) => !!set && set.length <= 20 && more === undefined && (
    f === undefined ? v === 1
      : id === undefined ? (JIA_FIELDS as readonly string[]).includes(f) && (text(v, 60) || typeof v === 'boolean')
        : id.length <= 40 && (f === 'kids' ? obj(v, ['name', 'birth', 'sex', 'time', 'bd']) : f === 'elders' ? obj(v, ['name', 'year', 'lunar', 'run']) /* 填了农历生日的长辈原来整项存不进账号 */ : f === 'partners' ? obj(v, ['name', 'year']) : f === 'places' && obj(v, ['name', 'shan', 'shop', 'newHome'], 60, { partner: ['name', 'year'] }))) },
  /** [事, 日期]：n 叫法，j 按哪一套挑的，a 办完怎么答的，p 要准备的事打了勾的几条。 */
  picked: { part: 'home', ok: (p, v) => {
    if (p.length !== 2 || !/^[a-z0-9]{2,20}$/i.test(p[0]) || p[0] in {} /* 改过的文件写 constructor：按名字取会取到自带的函数 */ || !DAY.test(p[1]) || !v || typeof v !== 'object') return false;
    const { p: ticks, n, ...rest } = v as { p?: unknown; n?: unknown };
    return obj(rest, ['j', 'a'], 40) && (n === undefined || text(n, String(n).includes('\t') ? 90 /* 同一天几件，叫法接成一串 */ : 40)) && ticksOk(ticks);
  } },
  /** [事, 日期]：by 给谁办的，at 按哪处房子算的（空的是自己家），q 同一天的第二件各自办没办、打的勾。另立一样，不加进 picked：旧版见了不认识的字段会整条不收，那天就没了。 */
  pickwho: { part: 'home', ok: (p, v) => {
    if (p.length !== 2 || !/^[a-z0-9]{2,20}$/i.test(p[0]) || p[0] in {} || !DAY.test(p[1]) || !v || typeof v !== 'object') return false;
    const { q = {}, ...rest } = v as { q?: unknown };
    return obj(rest, ['by', 'at'], 20) && !!q && typeof q === 'object' && !Array.isArray(q) && Object.keys(q).length <= 8 && Object.entries(q).every(([n, x]) => { if (n.length > 40 || !x || typeof x !== 'object') return false; const { p: ticks, ...a } = x as { p?: unknown }; return obj(a, ['a'], 40) && ticksOk(ticks); });
  } },
  /** [哪一种, 称呼, 月-日]：from 那一天的公历；solar 过公历的生日；zhi 家人发来的属相；lead 「别的」提前几天说。 */
  family: { part: 'home', ok: (p, v) => p.length === 3 && /^[a-z]{2,8}$/.test(p[0]) && p[1].length <= 20 && /^\d{1,2}-\d{1,2}$/.test(p[2]) && obj(v, ['from', 'solar', 'zhi', 'lead'], 10) },
  /** [哪一项]；wd 是周几响（'1234567' 里的几个）；gods 是名字的单子。 */
  remind: { part: 'home', ok: (p, v) => p.length === 1 && /^[a-z]{2,12}$/i.test(p[0]) && !(p[0] in {}) && (v === true || text(v, 7) || (p[0] === 'gods' && Array.isArray(v) && v.length <= 20 && v.every((x) => text(x, 20)))) },
  /** [名字]：当时算出的结果。 */
  qiming: { part: 'home', ok: (p, v) => p.length === 1 && p[0].length <= 12 && obj(v, ['name', 'sex', 'mark', 'ren', 'di', 'zong', 'sancai', 'bu'], 400, { zis: ['z', 'wx', 'yi', 'n'] }) },
  /** [日期, 时刻, 问的话的短码]；hit 为空是「不用再问」。 */
  asks: { part: 'own', ok: (p, v) => p.length === 3 && DAY.test(p[0]) && p[1].length <= 8 && p[2].length <= 16 && obj(v, ['q', 'date', 'time', 'gong', 'at', 'head', 'hit', 'next'], 300) },
  /** [日期, 梦的短码]。 */
  dreams: { part: 'own', ok: (p, v) => p.length === 2 && DAY.test(p[0]) && p[1].length <= 16 && obj(v, ['q', 'date', 'head'], 600) },
};

/** 编号 → 哪一样、后面几段；格式不对给 null。 */
export function parseId(id: string): { key: string; path: string[] } | null {
  if (id.length > 200 || !id.startsWith('["')) return null;
  try {
    const x: unknown = JSON.parse(id);
    if (!Array.isArray(x) || x.length < 2 || !x.every((s) => typeof s === 'string') || JSON.stringify(x) !== id) return null;
    const [key, ...path] = x as string[];
    return Object.hasOwn(RULES, key) ? { key, path } : null;
  } catch { return null; }
}
export const idOf = (...path: string[]) => JSON.stringify(path);
export const partOf = (id: string): Part | null => { const p = parseId(id); return p ? RULES[p.key].part : null; };
export const keysOf = (part: Part) => Object.keys(RULES).filter((k) => RULES[k].part === part);
/** 拜哪几位神：看得出信仰，和孕妇、过世的人一样只留在本机（自己存的文件里有）。 */
export const homeOnly = (id: string) => id === '["remind","gods"]' || id.startsWith('["family","god",');
/** 这一条合不合规（v 为 null 是删除记号，只看编号）。 */
export function okItem(id: string, v: unknown, part: Part): boolean {
  const p = parseId(id);
  return !!p && RULES[p.key].part === part && (v === null || RULES[p.key].ok(p.path, v));
}

/**
 * 把一台设备改过的几条合进账号里的那一份：同一条后改的为准，一样早的留账号里的；时刻不许晚于服务器现在（手机钟快了也不能一直赢）。
 * 过期的删除记号顺手清掉。不改传进来的 items。
 */
export function mergeItems(items: KeepItems, sent: [string, KeepItem][], now: number): KeepItems {
  const out: KeepItems = {};
  for (const [id, x] of Object.entries(items)) if (x.v !== null || now - x.t < TOMB_DAYS * 864e5) out[id] = x;
  for (const [id, x] of sent) {
    const t = Math.min(x.t, now);
    if (!out[id] || t > out[id].t) out[id] = { v: x.v, t };
  }
  // 整套「我家」删了，里面早先填的生日、孩子跟着删：别的设备晚到的旧改动不能零零碎碎留在账号里
  for (const [id, x] of Object.entries(out)) {
    const p = x.v === null || !id.startsWith('["jia"') ? null : parseId(id);
    const set = p && p.path.length > 1 ? out[idOf('jia', p.path[0])] : undefined;
    if (set?.v === null && set.t >= x.t) out[id] = { v: null, t: set.t };
  }
  return out;
}
