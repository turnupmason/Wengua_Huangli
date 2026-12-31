/**
 * 出行看日子：荐的钟点和要去的方向得能同时用（《玉匣记》十二时方向表，chuxing.ts shiFang）。
 * 钟点先照选日子、定日卡、提醒那一个（homePlan bestHour）；他选的方向不宜那个钟点的，在同一张时辰盘里另挑一个。大字、按钮下、分享、方向图、时辰表都从这里取。
 */
import type { ZiliaoHour } from './almanacShared';
import { goodHours, shiFang, shiSay, type Fang } from './chuxing';
import { hourUse, leadHour } from './decisive';
import { hourGone, zhisIn } from './goodHours';
import { farAvoid, hourLabel, jieTag } from './hourSay';

export interface TripWay {
  /** 钟点那一句，和 bestHour 同一种写法 */ say: string;
  /** 荐的是哪几个时辰（头一个是首选）；没有荐的给空 */ zs: string[];
  /** 不看方向时荐的那个，换掉了、或换不出来才给 */ was?: string;
  /** 换上的那个只是不犯忌，不算好钟点：选日子写「只有几点能用」的那天不荐它 */ calm?: true;
  /** 这天走远路能用的：不凶、不用避、不冲主事的人、没过 */ able: string[];
  /** 其余的为什么不能用（时辰 → 几个字） */ why: Record<string, string>;
}
const picked = (say: string) => (say.startsWith('钟点挑') ? [say[3], ...zhisIn(say.split('；')[1])] : []);

export function tripWay(base: string, hours: ZiliaoHour[], off: Set<string>, fang: Fang | '', h?: number, who: Record<string, string> = {} /* 哪个时辰冲谁 */): TripWay {
  const far = farAvoid(hours, off), free = hours.filter((x) => !off.has(x.zhi) && !far.includes(x.zhi) && !/凶/.test(x.verdict) && !jieTag(x) && !hourGone(x.zhi, h));
  const why = Object.fromEntries(hours.filter((x) => !free.includes(x)).map((x) => [x.zhi, far.includes(x.zhi) ? '要避' : off.has(x.zhi) ? `冲${who[x.zhi] ?? '家里人'}` : jieTag(x) === '交节前，按上月' /* 盘上写着「不算」，不说它凶（盲审七 y25m-2） */ ? '赶上交节' : /凶/.test(x.verdict) ? '凶时' : jieTag(x) ? '赶上交节' : '已经过了']));
  const able = free.map((x) => x.zhi), zs = picked(base), ok = (z: string) => !fang || shiFang(z, fang) !== '凶';
  if (zs.every(ok)) return { say: base, zs, able, why };
  const left = free.filter((x) => ok(x.zhi)), alt = hourUse('chuxing', undefined, left).say, was = ok(zs[0]) ? undefined : zs[0];
  if (picked(alt).length) return { say: alt, zs: picked(alt), was, able, why };
  // 没有另一个好钟点的，给白天不犯忌的，书上说往这边吉的在先
  const day = left.filter((x) => '辰巳午未申酉'.includes(x.zhi)), calm = leadHour('chuxing', [...day.filter((x) => shiFang(x.zhi, fang as Fang) === '吉'), ...day]);
  return calm ? { say: `钟点挑${hourLabel(calm)}`, zs: [calm.zhi], was, able, why, calm: true } : { say: '', zs: [], was: zs[0], able, why };
}
/** 「十二个时辰出门往哪边」：上面那句话和表里每一行同一处。那天不拿来挑的写明缘由；荐的那个照写。没连上网的（way 空）只照书列。 */
const cut = (z: string, way?: TripWay) => (way?.zs.includes(z) ? undefined : way?.why[z]);
export const hourRow = (z: string, way?: TripWay): { off: boolean; say: string } => { const w = cut(z, way); return { off: !!w, say: w === '要避' || w === '凶时' /* 不写「四方都吉（这天是凶时）」 */ ? `这天${w === '凶时' ? '是凶时' : w}，不拿来挑` : w ? `${shiSay(z)}（${w === '已经过了' ? w : w.startsWith('冲') ? `这个时辰${w}` : `这天${w}`}）` : shiSay(z) }; };
/** 往 go 去：ok 书上说顺、这天也能用的白天时辰；lost 书上说顺、这天不拿来挑的，带着缘由。 */
export const roadHours = (go: Fang, way?: TripWay): { ok: string[]; lost: string } => {
  const book = goodHours(go).filter((z) => '卯辰巳午未申酉戌'.includes(z));
  return { ok: book.filter((z) => !cut(z, way)), lost: book.filter((z) => cut(z, way)).map((z) => `${z}时（${cut(z, way)}）`).join('、') };
};
