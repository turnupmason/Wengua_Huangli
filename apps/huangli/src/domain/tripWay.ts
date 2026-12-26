/**
 * 出行看日子：荐的钟点和要去的方向得能同时用（《玉匣记》十二时方向表，chuxing.ts shiFang）。
 * 钟点先照选日子、定日卡、提醒那一个（homePlan bestHour）；他选的方向不宜那个钟点的，在同一张时辰盘里另挑一个。大字、按钮下、分享、方向图、时辰表都从这里取。
 */
import type { ZiliaoHour } from './almanacShared';
import { shiFang, type Fang } from './chuxing';
import { hourUse, leadHour } from './decisive';
import { hourGone, zhisIn } from './goodHours';
import { farAvoid, hourLabel, jieTag } from './hourSay';

export interface TripWay {
  /** 钟点那一句，和 bestHour 同一种写法 */ say: string;
  /** 荐的是哪几个时辰（头一个是首选）；没有荐的给空 */ zs: string[];
  /** 不看方向时荐的那个，换掉了、或换不出来才给 */ was?: string;
  /** 换上的那个只是不犯忌，不算好钟点：选日子写「只有几点能用」的那天不荐它 */ calm?: true;
  /** 这天走远路能用的：不凶、不用避、不冲主事的人、没过 */ able: string[];
}
const picked = (say: string) => (say.startsWith('钟点挑') ? [say[3], ...zhisIn(say.split('；')[1])] : []);

export function tripWay(base: string, hours: ZiliaoHour[], off: Set<string>, fang: Fang | '', h?: number): TripWay {
  const far = farAvoid(hours, off), free = hours.filter((x) => !off.has(x.zhi) && !far.includes(x.zhi) && !/凶/.test(x.verdict) && !jieTag(x) && !hourGone(x.zhi, h));
  const able = free.map((x) => x.zhi), zs = picked(base), ok = (z: string) => !fang || shiFang(z, fang) !== '凶';
  if (zs.every(ok)) return { say: base, zs, able };
  const left = free.filter((x) => ok(x.zhi)), alt = hourUse('chuxing', undefined, left).say, was = ok(zs[0]) ? undefined : zs[0];
  if (picked(alt).length) return { say: alt, zs: picked(alt), was, able };
  // 没有另一个好钟点的，给白天不犯忌的，书上说往这边吉的在先
  const day = left.filter((x) => '辰巳午未申酉'.includes(x.zhi)), calm = leadHour('chuxing', [...day.filter((x) => shiFang(x.zhi, fang as Fang) === '吉'), ...day]);
  return calm ? { say: `钟点挑${hourLabel(calm)}`, zs: [calm.zhi], was, able, calm: true } : { say: '', zs: [], was: zs[0], able };
}
