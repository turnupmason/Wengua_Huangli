/**
 * 一天的钟点只在这里挑（D-0044，第十四轮甲组）：平常办事挑哪几个、跑长途避开哪几个、要不要挑。
 * 今日页首屏那行、时辰盘下面几行、每天那条提醒、小组件、「这一周」、分享图都从这里取，不各算一份。
 */
import type { ZiliaoHour } from './almanacShared';
import { farAvoid, farHour, isDayHour, jieClock, jieTag, zhiRange } from './hourSay';

type Hour = Pick<ZiliaoHour, 'zhi' | 'range' | 'verdict'> & { notes?: string[] };
const ZHI = '子丑寅卯辰巳午未申酉戌亥';

/** h：此刻的钟点。这个时辰过了没有；这一天的子时是前一天 23–1 点，过了 1 点就算已过。 */
export const hourGone = (zhi: string, h?: number) => h !== undefined && ZHI.indexOf(zhi) * 2 + 1 <= h;
/** 连着的时辰并成一段；从半夜一直连到早上 7 点以后的，在 7 点断开，不出「1–13 点」。 */
export function runs(zhis: Iterable<string>, same: (a: string, b: string) => boolean = () => true): string[][] {
  const out: string[][] = [];
  for (const z of [...new Set(zhis)].sort((a, b) => ZHI.indexOf(a) - ZHI.indexOf(b))) {
    const last = out[out.length - 1], p = last?.[last.length - 1];
    if (p && !(z === '辰' && last.length > 1) && ZHI.indexOf(z) === ZHI.indexOf(p) + 1 && same(p, z)) last.push(z);
    else out.push([z]);
  }
  return out;
}
/** 「9–11、19–23 点」；一个都没有给空。 */
export const spanSay = (zhis: Iterable<string>) => { const xs = runs(zhis).map((r) => `${(ZHI.indexOf(r[0]) * 2 + 23) % 24}–${ZHI.indexOf(r[r.length - 1]) * 2 + 1}`); return xs.length ? `${xs.join('、')} 点` : ''; };

/** 反过来：「13–15 点」是哪几个时辰（白天的）。 */
export const zhisIn = (span = ''): string[] => { const [, a, b] = /(\d+)–(\d+) 点/.exec(span) ?? []; return a ? [...ZHI].filter((_, i) => i * 2 - 1 >= Number(a) && i * 2 + 1 <= Number(b)) : []; };

/** 夜里 23 点到清早 5 点还醒着的（上夜班）：眼前到早上 7 点，盘上有大吉的说一句（N10-3）；没有给空。h 此刻几点，23 点起给明天那张盘。short：首屏那行只放得下短的。 */
export const nightHours = (hours: Hour[], off: { has(zhi: string): boolean } | undefined, h: number, short = false): string => {
  if (h < 23 && h >= 5) return '';
  const now = ZHI[Math.floor(((h + 1) % 24) / 2)], xs = hours.filter((x) => '子丑寅卯'.includes(x.zhi) && x.verdict === '大吉' && !off?.has(x.zhi) && !jieTag(x) && !(h < 5 && hourGone(x.zhi, h))).map((x) => x.zhi), rest = spanSay(xs.filter((z) => z !== now));
  if (short) return xs.includes(now) ? `这会儿${now}时大吉` : rest && `${xs.join('') === '寅卯' ? '凌晨到清早' /* 5–7 点不是夜里（盲审七 y30m-15） */ : xs.every((z) => z === '卯') ? '清早' /* 5–7 点说「夜里」会当成今夜（盲审五 w31m-6） */ : '夜里'} ${rest}大吉`;
  return xs.includes(now) ? `这会儿${now}时大吉${rest && `，${rest}也好`}` : rest && `夜里忙着的，${rest}也行`;
};

/**
 * 平常办事挑哪几个：白天（7–21 点）里最好的那一等，大吉、没有就吉、再没有就次吉。交节前的（D-0021 第 6 点）不推荐。
 * 同一等里先给没标「长途避」的；那一等全标了的照样推，跑长途避开几点另有一行（30 天验收 r27-C1：盘上三个大吉，下面写不用挑；D-0045 改 D-0042 第二节第 5 条）。
 * 白天一个都没有就是不用挑，不拿半夜、凌晨的顶上（N12-5：叫人半夜 22:10 办事）。
 */
export function todayHoursPick<T extends Hour>(hours: T[] = []): { pick: T[]; level: '大吉' | '吉' | '次吉' | '' } {
  const some = hours.filter((h) => /吉/.test(h.verdict) && isDayHour(h.zhi) && !jieTag(h));
  const level = (['大吉', '吉', '次吉'] as const).find((lv) => some.some((h) => h.verdict === lv)) ?? '';
  const top = some.filter((h) => h.verdict === level), near = top.filter((h) => !farHour(h));
  return { pick: near.length ? near : top, level };
}
/**
 * 「平常办事挑几点」那行的头几个字，首页、每天那条、这一周同一处（14h-2：首页写办事缓一缓，同晚的提醒说「平常办事，7–9 点正合适」）：
 * 跟着「今天对你」办事那一格走；没填生日的，看这天大事宜不宜。
 */
export const holdBiz = (shi: string | undefined, bad: boolean) => (shi ? shi === '缓一缓' : bad);
export const hourLead = (hold: boolean) => (hold ? '要办事就挑' : '平常办事挑');
/** 跨交节那个时辰交节以后的一段：「9:10–11 点」。 */
export const jieAfterSpan = (jh: Hour) => `${jieClock(jh)!.at}–${/–(\d+) ?点$/.exec(jh.range)?.[1] ?? ''} 点`;

export interface GoodHours<T extends Hour = Hour> {
  /** 平常办事挑这几个；空的、又没有 jh，就是不用挑。 */
  good: T[]; level: string;
  /** 好的已经过了几个。 */
  past: T[];
  /** 白天都不行时，跨交节那个时辰交节以后能用的一段。 */
  jh?: T;
  /** 跨交节那个时辰，交节以后能用的（夜里的也算）：只在时辰盘下面说，不拿来推荐。 */
  after?: T;
  /** 跑长途避开这几个；标「凶」的不在里面，盘上看得见。 */
  far: string[];
  /** 「9–11、15–17 点」，写进提醒、小组件的；空的就是不说钟点。 */
  h: string; v: string;
  /** 清早 5 点到夜里 23 点标「大凶」的几段：没有好钟点还要上路的，先避开这几段（eventSay worstOr）。 */
  w: string;
  /** 跑远路避开哪几段：长途避的，加上标「大凶」的。不挑钟点、照常走的（常跑车的、这天没有好钟点的），全站都说这一份（盲审七 y25m-1）。 */
  out: string;
  /** 挑了好钟点的出远门，别的哪几段要避开（清早 5 点起）：标凶的、长途避的、冲主事的人的都在里面，不漏最凶的（盲审七 y06m-3）。 */
  no: string;
  /** 今天几点交什么节。 */
  jie?: { at: string; name: string };
}
/** 长途避的不管冲没冲家里人都在内：填了生日，不该少说一段。 */
const roadOut = (hours: Hour[]) => { const far = farAvoid(hours as unknown as ZiliaoHour[]); return spanSay(hours.filter((x) => far.includes(x.zhi) || deadly(x)).map((x) => x.zhi)); };
const deadly = (x: Hour) => x.verdict === '大凶' && !jieTag(x) && !'子丑寅'.includes(x.zhi);
/** off：冲主事的人的时辰（services/hours.ts hoursFor）；h：看的是今天就给此刻的钟点，过了的不再列。 */
export function goodHours<T extends Hour>(all: T[], off?: { has(zhi: string): boolean }, h?: number): GoodHours<T> {
  const mine = all.filter((x) => !off?.has(x.zhi)), left = mine.filter((x) => !hourGone(x.zhi, h));
  const past = todayHoursPick(mine).pick.filter((x) => hourGone(x.zhi, h));
  const { pick: good, level } = todayHoursPick(left);
  const after = left.find((x) => jieTag(x).startsWith('跨交节') && /吉/.test(x.verdict) && !!jieClock(x));
  const jh = !good.length && after && isDayHour(after.zhi) ? after : undefined;
  const far = farAvoid(left as unknown as ZiliaoHour[]);
  const jie = all.map((x) => jieClock(x)).find(Boolean) ?? undefined;
  return { good, level, past, jh, after, far, h: jh ? jieAfterSpan(jh) : spanSay(good.map((x) => x.zhi)), v: spanSay(far), w: spanSay(all.filter((x) => !hourGone(x.zhi, h) /* 冲家里人的大凶更要避，照列（盲审六 x52f-Z8） */ && deadly(x)).map((x) => x.zhi)), out: roadOut(all.filter((x) => !hourGone(x.zhi, h))), no: spanSay(all.filter((x) => !hourGone(x.zhi, h) && !'子丑寅'.includes(x.zhi) && (/凶/.test(x.verdict) || far.includes(x.zhi) || off?.has(x.zhi))).map((x) => x.zhi)), jie };
}
/** 出远门看的那张盘，按「我家」分成几类，各是哪几段。几点走落在哪一类，只看这个（drive.ts notHour）。 */
export interface GoDay {
  /** 长途避的 */ v: string; /** 同 GoodHours 的 out */ out: string; /** 标凶、大凶的；交节前、不算的不在里面 */ xiong: string; /** 带「吉」字、又不犯别的的；清早夜里的也算 */ good: string;
  /** 冲主事的人的：谁、哪几段 */ hit: [string, string][];
  /** 交节前、不拿来挑的，和几点交节（「09:10」，不在这天里的给空） */ jie: string; jieAt: string;
}
export function goDay(hours: Hour[], off: { zhi: string; who: string }[]): GoDay {
  const hit = new Set(off.map((o) => o.zhi)), far = farAvoid(hours as unknown as ZiliaoHour[], hit), at = hours.map((x) => jieClock(x)?.at).find(Boolean) ?? '';
  const span = (ok: (x: Hour) => boolean) => spanSay(hours.filter(ok).map((x) => x.zhi));
  return {
    v: spanSay(far), out: roadOut(hours), xiong: span((x) => /凶/.test(x.verdict) && jieTag(x) !== '交节前，按上月' /* 盘上写着「不算」（盲审七 y25m-2） */), good: span((x) => /吉/.test(x.verdict) && !hit.has(x.zhi) && !far.includes(x.zhi) && jieTag(x) !== '交节前，按上月'),
    hit: [...new Set(off.map((o) => o.who))].map((who) => [who, spanSay(off.filter((o) => o.who === who).map((o) => o.zhi))]),
    jie: span((x) => !!jieTag(x)), jieAt: /^\d+:\d\d$/.test(at) ? at.padStart(5, '0') : '',
  };
}

/** 盘上一样好的不止这几个，为什么只挑这几个（A旧44：五个大吉只推巳时）：不在白天的、跑长途要避的各说一声（避开几点只在「出远门」那行说，32j-9）；没有别的给空。 */
export const pickWhy = (g: GoodHours, all: Hour[], off?: { has(zhi: string): boolean }, h?: number): string => {
  const rest = g.good.length ? all.filter((x) => x.verdict === g.level && !g.good.some((y) => y.zhi === x.zhi) && !off?.has(x.zhi) && !jieTag(x) && !hourGone(x.zhi, h)) : [];
  // 盘上还有更高一等的（除夕傍晚推戌时次吉，亥时写着大吉）：说一声是太早、太晚（盲审五 w31m-5）
  const up = g.good.length ? all.filter((x) => (x.verdict === '大吉' || x.verdict === '吉') && x.verdict !== g.level && g.level !== '大吉' && !off?.has(x.zhi) && !jieTag(x) && !hourGone(x.zhi, h) && !isDayHour(x.zhi)).map((x) => x.zhi) : [];
  const early = up.filter((z) => '子丑寅卯'.includes(z)), late = up.filter((z) => !early.includes(z)), more = [early.length && `${early.join('、')}时更好，就是太早`, late.length && `${late.join('、')}时更好，就是太晚`].filter(Boolean).join('；');
  const say = (at: (zhi: string) => boolean, why: string) => { const zs = rest.filter((x) => at(x.zhi)).map((x) => x.zhi); return zs.length ? [`${zs.join('、')}时${why}`] : []; };
  // 白天的只是走远路要避，平常办事一样能用：不拿走远路当平常办事不挑它的理由（盲审七 y30m-3）
  const why = [...say((z) => '子丑寅卯'.includes(z), '太早'), ...say((z) => !isDayHour(z) && !'子丑寅卯'.includes(z), '太晚')].join('，'), near = say(isDayHour, '在近处办事也一样好，走远路才避开')[0] ?? '';
  const same = rest.length ? `一样是「${g.level}」的，${[why && (near ? why : `${why}，所以先挑${g.good.length > 2 ? '这几个' : g.good.length > 1 ? '这两个' : '这个'}`), near].filter(Boolean).join('；')}` : '';
  return [more, same].filter(Boolean).join('；');
};
/** 白天的只剩一个傍晚的，夜里还有更好的：句尾补一句，免得和盘上的「大吉」对不上（r28j-7）。23 点以后的算明天，不提。 */
export const nightMore = (g: GoodHours, all: Hour[], off?: { has(zhi: string): boolean }): string => {
  const hai = all.find((x) => x.zhi === '亥');
  return hai?.verdict === '大吉' && g.level !== '大吉' && g.good.length && g.good.every((x) => x.zhi === '戌') && !off?.has('亥') && !jieTag(hai) ? '；不嫌晚的，亥时（21–23 点）更好' : '';
};
/** 看的是今天，好的几个都过了：首页那行、时辰盘、「这一周」同一句（N17-2：三处三个说法）。还有好的给空。 */
export const leftSay = (g: GoodHours): string => (g.good.length || g.jh || !g.past.length ? '' : '白天的好钟点过了，平常事照常' /* 晚上九点，盘上亥时标着大吉（r27b-D1） */);
/** 每天一句带着的一天十二个时辰（server/digest.ts 出）：等级，出远门要避开的带「*」；jn 交节那天各时辰的注意。 */
export interface PackedHours { z?: string[]; jn?: Record<string, string> }
export const packHours = (hours: Hour[]): PackedHours => {
  const jn = Object.fromEntries(hours.flatMap((h) => { const n = h.notes?.find((x) => x.startsWith('交节注意')); return n ? [[h.zhi, n]] : []; }));
  return { z: hours.map((h) => `${h.verdict}${farHour(h) ? '*' : ''}`), ...(Object.keys(jn).length ? { jn } : {}) };
};
export const openHours = ({ z = [], jn }: PackedHours): Hour[] => z.map((v, i) => ({ zhi: ZHI[i], range: zhiRange(ZHI[i]), verdict: v.replace('*', '') as Hour['verdict'], notes: [...(v.endsWith('*') ? ['出门注意'] : []), ...(jn?.[ZHI[i]] ? [jn[ZHI[i]]] : [])] }));
/** 每天一句那一天的钟点：off 已按我家写好（services/digest.ts）。 */
/** 两段钟点（「7–9 点」「9–11、15–17 点」）有没有撞上的。 */
export const crossHours = (a: string, b: string): boolean => { const of = (s: string) => [...s.matchAll(/(\d+)(?::\d\d)?–(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]); return of(a).some(([f, t]) => of(b).some(([g, u]) => f < u && g < t)); };
export const dayGood = (x: PackedHours & { off?: string[] }, h?: number) => goodHours(openHours(x), new Set(x.off ?? []), h);
