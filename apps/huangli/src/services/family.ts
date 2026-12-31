/**
 * 家里的日子：存在这台设备、发给家人（D-0040 第六节）。算哪天在 domain/familyDays.ts（带历法库，按需加载），这里不碰历法，页面随时能用。
 * 记多少个都免费。发给家人的资料放在链接 # 后面，不经过服务器；只带称呼、月日，生日另带属相（两边算「周末提前过」才说同一天，30 天验收 L04-1），不带年份。
 */
import { useEffect, useState } from 'react';
import { cutText } from '../domain/cutText';
import type { DayKind, FamilyDay } from '../domain/familyDays';
import { fieldHelp } from '../domain/helpGate';
import { shareBase } from '../domain/shareBase';
import { elderYear, gzOfYear, loadStore, yearGz } from './jia';

const KEY = 'huangli.family.v1';
export const FAMILY_EVT = 'huangli:family';
/** 放「家里的日子」的那一页；发出去的链接也落在这里。 */
export const FAMILY_HASH = '#/wode';
/** 称呼最长几个字；一条链接最多几个日子、多少个字符（多了不认）。 */
export const NAME_MAX = 12;
const LINK_ITEMS = 30;
const LINK_CHARS = 3000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const LETTER: Record<DayKind, string> = { birth: 'b', ji: 'j', wed: 'w', cert: 'c', move: 'm', open: 'o', other: 'x', god: 'g' };
/** 过公历的生日单用一个字母：旧版不认得，宁可不要也不当成农历。 */
const SOLAR = 's';
const KINDS: Record<string, DayKind> = { ...Object.fromEntries(Object.entries(LETTER).map(([k, v]) => [v, k as DayKind])), [SOLAR]: 'birth' };
const lunarKind = (k: DayKind) => k === 'birth' || k === 'ji' || k === 'god';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const goodZhi = (z: unknown): z is string => typeof z === 'string' && z.length === 1 && ZHI.includes(z);

/** 生日默认过哪种（D-0042）：长辈农历，自己、另一半、孩子、朋友公历。 */
export const elderly = (name: string) => !/老婆/.test(name) && /爷|奶|姥|嬷|公公|婆|外公|阿公|家公|太公|爸|妈|父|母|爹|^我?娘$|岳|叔|伯|姑(?!娘)|姨|舅|婶|丈人|老人/.test(name);

/** 称呼当纯文字：去掉换行、控制符、改变书写方向的符号和分隔号，限长。 */
export const cleanName = (s: string) => cutText(s.replace(/(?!\u200d\p{Extended_Pictographic})[\p{C};,<>]/gu /* 一家人那种表情靠 U+200D 连着，去掉就散成四个头 */, '').trim(), NAME_MAX).replace(/的$/, ''); // 「…家的」后面还要接「的生日」，不叠两个「的」（盲审七 y31m-25）
const goodMd = (k: DayKind, m: number, d: number, solar?: boolean) => Number.isInteger(m) && Number.isInteger(d) && m >= 1 && m <= 12 && d >= 1 && d <= (lunarKind(k) && !solar ? 30 : [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]);
/** 生日、忌日一定要写是谁的；周年可以不写。 */
const goodName = (k: DayKind, name: string) => !!name || !(lunarKind(k) || k === 'other');

/** 名字像在求助的、给自己记忌日的：不倒数、不提醒、不发给家人（mang5b、mang5c）。 */
export const hushed = (k: DayKind, name: string): boolean => !!name.trim() && (!!fieldHelp(name) || (k === 'ji' && /^(?:我|俺|咱)?(?:自己|本人)?$/.test(name.trim())));
/** 页面、提醒、日历都只看这份；以前存下的像求助的在 quietFamily 里，只列一行，不删。 */
export const readFamily = (): FamilyDay[] => readAll().filter((x) => !hushed(x.kind, x.name));
export const quietFamily = (): FamilyDay[] => readAll().filter((x) => hushed(x.kind, x.name));
function readAll(): FamilyDay[] {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return (Array.isArray(x) ? x : []).flatMap((v): FamilyDay[] => {
      if (!v || typeof v !== 'object' || !Object.keys(LETTER).includes(v.kind) || typeof v.name !== 'string' || typeof v.id !== 'string') return [];
      const name = cleanName(v.name);
      const solar = v.kind === 'birth' && v.solar === true;
      return goodMd(v.kind, v.m, v.d, solar) && goodName(v.kind, name) ? [{ id: v.id, kind: v.kind, name, m: v.m, d: v.d, ...(solar ? { solar } : {}), ...(ISO.test(v.from ?? '') ? { from: v.from } : {}), ...(goodZhi(v.zhi) ? { zhi: v.zhi } : {}), ...(v.kind === 'other' && Number.isInteger(v.lead) && v.lead >= 1 && v.lead <= 30 ? { lead: v.lead } : {}) }] : [];
    });
  } catch { return []; }
}
function save(list: FamilyDay[]): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { return false; }
  window.dispatchEvent(new Event(FAMILY_EVT));
  return true;
}
const same = (a: Omit<FamilyDay, 'id'>, b: Omit<FamilyDay, 'id'>) => a.kind === b.kind && a.name === b.name && a.m === b.m && a.d === b.d && !a.solar === !b.solar;
/** 记下几个；已经有的不重复记（原来没有年份、这次有的补上年份）。存不了（无痕、满了）返回 false。 */
export function addFamily(xs: Omit<FamilyDay, 'id'>[]): boolean {
  const list = readAll();
  xs.forEach((x, i) => {
    const old = list.find((v) => same(v, x));
    if (!old) list.push({ ...x, id: `${Date.now().toString(36)}${list.length + i}` });
    else {
      if (!old.from && x.from) old.from = x.from;
      if (x.lead) old.lead = x.lead;
    }
  });
  return save(list);
}
/** 做七排期里填过的过世那天（做七工具存的，只在本机）。 */
export const zuoqiDay = (): string | undefined => { try { const d: unknown = JSON.parse(localStorage.getItem('huangli.zuoqi') ?? 'null'); return typeof d === 'string' && ISO.test(d) ? d : undefined; } catch { return undefined; } };
/** 那天在过世一年以内（忌日记了哪天走的，或排过做七）：过年不叫人贴春联、拜年、派红包（N26f-2、N26g-2、D-0047 第 92 条）。除夕到十五，首句、节俗、提醒、小组件、过年安排、加到日历的都只问这一处。days 给 100：一百天以内，不劝请客、理发、买新衣、聚会，不催过年要办的（D-0047 第 155 条）。 */
export const mournYear = (d: string, days = 366): boolean => [...readFamily().map((x) => (x.kind === 'ji' ? x.from : undefined))].some((from) => !!from && from <= d && Date.parse(d) - Date.parse(from) < days * 864e5);
export const dropFamily = (id: string): boolean => save(readAll().filter((x) => x.id !== id));
/** 换掉一个（生日改过公历、改过农历）。 */
export const putFamily = (x: FamilyDay): boolean => save(readAll().map((v) => (v.id === x.id ? x : v)));
export function useFamily(): FamilyDay[] {
  const [, tick] = useState(0);
  useEffect(() => {
    const on = () => tick((n) => n + 1);
    for (const e of [FAMILY_EVT, 'storage']) window.addEventListener(e, on);
    return () => { for (const e of [FAMILY_EVT, 'storage']) window.removeEventListener(e, on); };
  }, []);
  return readFamily();
}

/** 这个人属相的地支：家人发来的带着；有出生那天的按立春分年；没有的看「我家」长辈里同称呼的出生年；都没有给空。 */
export function zhiOf(x: Pick<FamilyDay, 'kind' | 'name' | 'from' | 'zhi'>): string {
  if (x.kind !== 'birth') return '';
  if (x.zhi) return x.zhi;
  if (x.from) return yearGz(x.from)?.[1] ?? '';
  const s = loadStore();
  const e = (s.sets[s.cur]?.elders ?? []).find((v) => v.name?.trim() === x.name);
  return e?.year ? gzOfYear(elderYear(e))[1] : '';
}

type Sent = Pick<FamilyDay, 'kind' | 'name' | 'm' | 'd' | 'solar' | 'zhi'>;
/** 发给家人的链接：b,12,20,奶奶,子;s,9,9,小美;j,11,24,爷爷。只带哪一种（s 是过公历的生日）、月、日、称呼，生日知道属相的末尾带地支；不带年份。 */
export const encodeDays = (xs: Sent[]) => xs.slice(0, LINK_ITEMS).map((x) => `${x.solar ? SOLAR : LETTER[x.kind]},${x.m},${x.d},${cleanName(x.name)}${x.kind === 'birth' && x.zhi ? `,${x.zhi}` : ''}`).join(';');
export const familyLink = (xs: Sent[]) => `${shareBase()}${FAMILY_HASH}?f=${encodeURIComponent(encodeDays(xs))}`;
/** 解别人发来的（当不可信内容）：超长整条不认，格式不对的那一个不要，最多 30 个，称呼只当文字。 */
export function parseDays(raw: string): Omit<FamilyDay, 'id'>[] {
  if (!raw || raw.length > LINK_CHARS) return [];
  const out: Omit<FamilyDay, 'id'>[] = [];
  for (const s of raw.split(';').slice(0, LINK_ITEMS)) {
    const m = /^([a-z]),(\d{1,2}),(\d{1,2}),([^,]*)(?:,([^,]))?$/.exec(s);
    const kind = m && KINDS[m[1]];
    if (!m || !kind) continue;
    const solar = m[1] === SOLAR;
    const x: Omit<FamilyDay, 'id'> = { kind, m: Number(m[2]), d: Number(m[3]), name: cleanName(m[4]), ...(solar ? { solar } : {}), ...(kind === 'birth' && goodZhi(m[5]) ? { zhi: m[5] } : {}) };
    if (goodMd(kind, x.m, x.d, solar) && goodName(kind, x.name) && !out.some((v) => same(v, x))) out.push(x);
  }
  return out;
}
/** 地址里家人发来的几个日子；没有带的给 null，带了但一个都认不出的给空数组。 */
export function sharedDays(hash = location.hash): Omit<FamilyDay, 'id'>[] | null {
  const f = new URLSearchParams(hash.split('?')[1] ?? '').get('f');
  return f === null ? null : parseDays(f);
}
