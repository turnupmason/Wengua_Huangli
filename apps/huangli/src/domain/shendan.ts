/**
 * 推算「神诞与斋日」（2026-12-15）：某一天（或某个农历月）是哪位神佛圣诞、是不是十斋日、北斗下降日、庚申日、月底；按神名查诞辰。
 * - 《玉匣记》上卷「三元五腊圣诞日期」「十殿阎君圣诞日期」「准提十斋日」，篇末北斗下降：docs/knowledge/minsu/B018-玉匣记-杂占与星命.md:8–15；
 *   表 shendanData.ts（scripts/build-shendan.ts 由 B018-zazhan.json 生成，按刻本录文 B018-huikan-wen.txt PDF 026–036 校改）。
 *   北斗下降书内两说：八月下「初三日、二十七日北斗下降」（PDF031）；篇末「每月初八、十四、十五、廿三、廿九、三十日北斗下降之辰」（PDF034，出《西天王经》）。并列。
 * - 《道门定制》卷十「更籍换案五戒牒」：三尸神每庚申日诣天曹言人过恶，月晦之日灶君亦然。docs/knowledge/daojiao/B055-道门定制.md:888（T17）、:831。
 * - 《臞仙肘后神枢》下卷保合太和章：益筭之辰、建延生醮吉日。docs/knowledge/zeri/B079-下卷-合婚通天和天倪.md:1358–1395（B079-baohe.json）。
 * 《道门定制》卷七「病者司命日」（水命第二日刻「乙未」、按规律当「己未」，B055:886 T15）要按病人纳音，不是神诞斋日，未收，见 docs/sources/tools/shendan.md。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。只列书上的日子，不判吉凶。
 */
import { Lunar, LunarMonth, Solar } from 'lunar-javascript';
import { toJian } from './jianti';
import { SHENDAN, YISUAN, YANSHENG } from './shendanData';

/** 准提十斋日；月小（二十九天）末三日用廿七、廿八、廿九。 */
export const zhaiDays = (days: number) => (days === 30 ? [1, 8, 14, 15, 18, 23, 24, 28, 29, 30] : [1, 8, 14, 15, 18, 23, 24, 27, 28, 29]);
/** 北斗下降：篇末每月一说、八月下一说。 */
export const BEIDOU_MONTHLY = [8, 14, 15, 23, 29, 30];
export const BEIDOU_BAYUE = [3, 27];

export interface LunarDay { y: number; m: number; d: number; leap: boolean; days: number }
export interface DayInfo {
  date: string;
  lunar: LunarDay;
  /** 这天的农历节日（中秋节、端午节……），没有为空 */
  fest: string;
  gz: string;
  /** 《玉匣记》当天的圣诞条目（闰月不列） */
  shen: { text: string; ten: boolean; range?: [number, number] }[];
  zhai: boolean;
  /** 北斗下降：'每月'＝篇末一说，'八月'＝八月下一说 */
  beidou: ('每月' | '八月')[];
  gengshen: boolean;
  /** 月晦（这个农历月最后一天） */
  hui: boolean;
  yisuan: string[];
  /** 《臞仙》建延生醮吉日这一干支的断语；书未言的为 undefined */
  yansheng?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (s: { getYear(): number; getMonth(): number; getDay(): number }) => `${s.getYear()}-${pad(s.getMonth())}-${pad(s.getDay())}`;
export const inRange = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= '1901-01-01' && date <= '2099-12-31';

function lunarOf(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  return Solar.fromYmd(y, m, d).getLunar();
}

/** 节名和首页同一个叫法：龙抬头、中元节；闰月不算节。 */
const festOf = (l: any, m: number, d: number, leap: boolean): string => {
  const x = (l.getFestivals() as string[])[0] ?? '';
  return leap ? '' : m === 7 && d === 15 ? '中元节' : x === '龙头节' ? '龙抬头' : x;
};

function info(l: any): DayInfo {
  const y = l.getYear() as number, mm = l.getMonth() as number, d = l.getDay() as number;
  const m = Math.abs(mm), leap = mm < 0;
  const days = LunarMonth.fromYm(y, mm).getDayCount() as number;
  const gz = l.getDayInGanZhi() as string;
  return {
    date: ymd(l.getSolar()),
    lunar: { y, m, d, leap, days },
    fest: festOf(l, m, d, leap),
    gz,
    shen: leap ? [] : SHENDAN.filter(([sm, sd, to]) => sm === m && (to ? d >= sd && d <= to : d === sd)).map(([, sd, to, ten, text]) => ({ text, ten: !!ten, ...(to ? { range: [sd, to] as [number, number] } : {}) })),
    zhai: zhaiDays(days).includes(d),
    beidou: [...(BEIDOU_MONTHLY.includes(d) ? ['每月' as const] : []), ...(!leap && m === 8 && BEIDOU_BAYUE.includes(d) ? ['八月' as const] : [])],
    gengshen: gz === '庚申',
    hui: d === days,
    yisuan: YISUAN.filter(([ym, yd]) => yd === d && (ym === 0 || (!leap && ym === m))).map(([, , t]) => t),
    yansheng: YANSHENG[gz],
  };
}

export function shendanDay(date: string): DayInfo {
  if (!inRange(date)) throw new Error(`日期不在范围：${date}`);
  return info(lunarOf(date));
}

/** 有没有可列的事（延生醮按干支天天都有一句，不算）。 */
export const hasAny = (x: DayInfo) => x.shen.length > 0 || x.zhai || x.beidou.length > 0 || x.gengshen || x.hui || x.yisuan.length > 0;

/** 这一天所在的农历月，逐日列出有事的日子；书上记在三十、而这个月只有二十九天的条目另列。 */
export function shendanMonth(date: string): { lunar: LunarDay; days: DayInfo[]; missed: string[] } {
  const first = shendanDay(date);
  const { y, m, leap, days } = first.lunar;
  const all = Array.from({ length: days }, (_, i) => info(Lunar.fromYmd(y, leap ? -m : m, i + 1)));
  const missed = leap || days === 30 ? [] : SHENDAN.filter(([sm, sd]) => sm === m && sd === 30).map(([, , , , t]) => t);
  return { lunar: { ...first.lunar, d: 1 }, days: all.filter(hasAny), missed };
}

/** 按神名找诞辰：给农历年 y 里对应的公历日子（这一年那个月没有三十的为 null）。 */
/**
 * 现在的叫法 → 书里的名字（第八轮 D-0035 F34：只加别名，不补书外的日子）。整理者按口语自拟，不是书中原文。
 */
export const SHEN_ALIAS: Record<string, string> = {
  妈祖: '天妃', 天后: '天妃', 天上圣母: '天妃', 妈祖娘娘: '天妃', 天后娘娘: '天妃',
  关公: '关圣', 关帝: '关圣', 关羽: '关圣', 关老爷: '关圣', 关二爷: '关圣',
  灶王: '灶君', 灶王爷: '灶君', 灶神: '灶君', 灶公: '灶君', 土地公: '土地', 土地爷: '土地', 福德正神: '土地',
  天公: '玉皇', 天公生: '玉皇', 天公祖: '玉皇', 天公伯: '玉皇', 伯公: '土地', 大伯公: '土地', 福德公: '土地', 观音妈: '观音', 观音娘娘: '观音', 妈祖婆: '天妃', 灶君公: '灶君', 灶君爷: '灶君',
  玉帝: '玉皇', 玉皇大帝: '玉皇', 孔夫子: '孔子', 吕洞宾: '吕纯阳', 老子: '太上老君', 佛祖: '释迦', 如来: '释迦', 二郎神: '二郎真君',
  // 盲审六 x54m：财神有两位（武财神赵公明、增福财神）；三官就是天官、地官、水官；真武和玄天上帝是同一位（三月初三圣诞、九月初九飞升）。「|」隔开的，书里有哪一个都算
  财神: '财神|赵元帅', 武财神: '赵元帅', 三官: '天官|地官|水官', 三官大帝: '天官|地官|水官', 三元大帝: '天官|地官|水官', 三界公: '天官|地官|水官', 玄武大帝: '玄天上帝', 上帝公: '玄天上帝', 真武: '玄天上帝', 玄天: '玄天上帝',
  张飞: '翼德', 岳飞: '岳元帅', 赵公明: '赵元帅', 玄坛: '赵元帅', 赵公元帅: '赵元帅', 城隍爷: '城隍', 药王爷: '药王',
  // 第三十批二轮：提醒页上能勾的十四位，照那里的叫法在这里都要找得到（原来「文昌帝君」「释迦佛」找不到：书里写文昌梓潼帝君、释迦文佛）；同一位的别的叫法一并补上，仍旧只加别名、不补日子
  文昌帝君: '文昌', 释迦佛: '释迦', 释迦牟尼: '释迦', 释迦牟尼佛: '释迦', 观世音: '观音', 观世音菩萨: '观音', 观音大士: '观音', 地藏菩萨: '地藏', 弥勒菩萨: '弥勒', 药师佛: '药师',
  真武大帝: '玄天上帝', 北帝: '玄天上帝', 关帝爷: '关圣', 土地神: '土地', 财神爷: '财神|赵元帅', 老君爷: '太上老君', 道德天尊: '太上老君', 吕祖: '吕纯阳', 孔圣人: '孔子', 仓颉: '苍颉', 西王母: '王母', 马王爷: '马神',
  斗姆: '斗母', 斗姥: '斗母', 斗姆元君: '斗母', 斗姥元君: '斗母', 碧霞元君: '泰山顶上娘娘', 泰山奶奶: '泰山顶上娘娘', 泰山娘娘: '泰山顶上娘娘', 邱祖: '邱真人', 丘祖: '邱真人', 丘处机: '邱真人', 邱处机: '邱真人', 长春真人: '邱真人',
};
/** 查的那位在书里的写法（「关公」→ 书里的名号）；日历事件的标题也按它挑那一句。 */
export const shenKey = (q: string) => { const k0 = toJian(q.replace(/\s/g, '')).replace(/(圣诞|诞辰|生日|的)$/, ''); return SHEN_ALIAS[k0] ?? k0; };
/** 这句说的是不是查的那位。 */
export const shenHas = (text: string, q: string) => shenKey(q).split('|').some((k) => text.includes(k));
export function findShen(q: string, y: number): { m: number; d: number; to: number; text: string; ten: boolean; date: string | null }[] {
  if (!shenKey(q)) return [];
  return SHENDAN.filter(([, , , , t]) => shenHas(t, q)).map(([m, d, to, ten, text]) => {
    const n = LunarMonth.fromYm(y, m)?.getDayCount() as number | undefined;
    return { m, d, to, text, ten: !!ten, date: n && d <= n ? ymd(Lunar.fromYmd(y, m, d).getSolar()) : null };
  });
}

/** 第十轮 p20-6：民间接财神在正月初五（习俗，不出《玉匣记》）；date 起最近的一次。 */
export function jieCaishen(date: string): string {
  const y = Solar.fromYmd(...(date.split('-').map(Number) as [number, number, number])).getLunar().getYear();
  const d = ymd(Lunar.fromYmd(y, 1, 5).getSolar());
  return d >= date ? d : ymd(Lunar.fromYmd(y + 1, 1, 5).getSolar());
}

/** 从 date 的第二天起，往后找 n 个有神诞或斋日的日子（最多看一年，不过 2099 年底）；下一个初一、十五还没列到的接着补上（第十一轮 r05-8），中间的神诞、斋日一天不漏（r05-30-2；第三十批：原来补的这一段只收斋日，神诞被跳过）。 */
export function nextDays(date: string, n: number): DayInfo[] {
  const out: DayInfo[] = [];
  let s = Solar.fromYmd(...(date.split('-').map(Number) as [number, number, number]));
  const has = (d: number) => out.some((x) => x.lunar.d === d);
  for (let i = 0; i < 366 && !(out.length >= n && has(1) && has(15)); i++) {
    s = s.next(1);
    if (s.getYear() > 2099) break;
    const x = info(s.getLunar());
    if (x.shen.length || x.zhai) out.push(x);
  }
  return out;
}
