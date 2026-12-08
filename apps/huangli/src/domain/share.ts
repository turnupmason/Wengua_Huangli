/**
 * 「把选定日期告诉家人」：分享文字。只用已算出的结果，不另加判断。
 */
import { isGood, tierOf, type AlmanacJudgedData, type AlmanacLeafData, type ZiliaoHour } from './almanacShared';
import { follow } from './fanti';
import { leafSummary, plainYxj, plainZonghe, yiTop } from './plain';
import { isDayHour } from './hourSay';

const WEEK = '日一二三四五六';
export function dateLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${y}年${m}月${d}日（周${WEEK[wd]}）`;
}

/** 品牌网址：分享图、分享文字都印这个，不印当前主机名（AI 用户 u2）。 */
export const BRAND_URL = 'wengualabs.com/huangli';

/** 推荐时辰：大吉、吉的时辰，白天（7–21 点，与今日页「最好」同）在前，最多两个（AI 用户 u3、n5：家里人最关心几点办）。 */
export function hoursLine(hours?: ZiliaoHour[]): string | undefined {
  if (!hours?.length) return undefined;
  const day = (h: ZiliaoHour) => '辰巳午未申酉戌'.includes(h.zhi);
  const pick = hours.filter((h) => h.verdict === '大吉' || h.verdict === '吉').sort((a, b) => Number(day(b)) - Number(day(a)) || (a.verdict === '大吉' ? -1 : 0) - (b.verdict === '大吉' ? -1 : 0)).slice(0, 2);
  return pick.length ? `好时辰：${pick.map((h) => `${h.zhi}时（${h.range}）`).join('、')}` : undefined;
}

/** 给家里人看的几句理由：好日子只说好的，坏日子只说坏的（AI 用户 u4、n1、n2：分享图上全是吓人的话）。 */
export function shareReasons(j: AlmanacJudgedData): string[] {
  const ok = isGood(j);
  const z = j.zonghe ? plainZonghe(j.zonghe) : null;
  // 玉匣记判不宜时不再列它的「名单里」好话，免得「只有玉匣记说不宜」又「在玉匣记名单里」（AI 用户 u4、n1、n5）
  const yxj = (ok ? (j.level === '忌' ? [] : j.reasons) : j.ji.filter((x) => !x.includes('不在《'))).map(plainYxj);
  return [z?.summary, ...(z ? (ok ? z.good : z.bad) : []), ...yxj].filter((x): x is string => !!x);
}

/**
 * 今日页「分享这一天」的内容（第二轮试用 n1、n2）：日期、农历、总评一句、宜几项、好时辰两个。只用撕页与时辰盘已有的结论。
 * 宜项按总评的挑法（常用事在前，丧葬不进，除非只剩丧葬）。
 */
export interface TodayShare {
  date: string;
  week: string;
  lunar: string;
  summary: string;
  good: boolean;
  /** 宜的几项（已挑好、去掉丧葬），空则不列。 */
  yi: string[];
  more: boolean;
  /** 忌的几项（不含「诸事不宜」，总评已说），空则不列（第三轮 E-03：分享图太素，没有忌）。 */
  ji: string[];
  hours?: string;
}
/**
 * 今日分享的好时辰：与今日页「最好」同一挑法——白天（7–21 点）的大吉；白天没有大吉才列夜里的大吉并注明
 * （第三轮 C-04、E-03：分享多出丑时、比页面少一个）。
 */
export function todayHoursLine(hours?: ZiliaoHour[]): string | undefined {
  const best = (hours ?? []).filter((h) => h.verdict === '大吉');
  const day = best.filter((h) => isDayHour(h.zhi));
  const pick = day.length ? day : best;
  return pick.length ? `好时辰：${pick.map((h) => `${h.zhi}时（${h.range}${isDayHour(h.zhi) ? '' : '，夜里'}）`).join('、')}` : undefined;
}
export function todayShare(leaf: Pick<AlmanacLeafData, 'date' | 'lunarLabel' | 'ganzhi' | 'huangHei' | 'yi' | 'ji'>, hours?: ZiliaoHour[]): TodayShare {
  const [, day, week] = /^(.*?)（(.*)）$/.exec(dateLabel(leaf.date))!;
  const s = leafSummary(leaf.huangHei, leaf.yi, leaf.ji);
  const top = yiTop(leaf.yi);
  return {
    date: day,
    week,
    lunar: `农历${leaf.lunarLabel} · ${leaf.ganzhi}日`,
    // 分享里没有「下面」的时辰表
    summary: s.text.replace(/^总的来说：/, '').replace('挑下面的好时辰', '挑好时辰'),
    good: s.good,
    yi: top.slice(0, 6),
    more: top.length > 6,
    ji: leaf.ji.filter((x) => x !== '诸事不宜').slice(0, 4),
    hours: todayHoursLine(hours),
  };
}
export function todayShareText(leaf: Parameters<typeof todayShare>[0], hours?: ZiliaoHour[]): string {
  const t = todayShare(leaf, hours);
  return follow([
    `${t.date}（${t.week}） ${t.lunar}`,
    t.summary,
    t.yi.length ? `宜：${t.yi.join('、')}${t.more ? '等' : ''}` : '',
    t.ji.length ? `忌：${t.ji.join('、')}` : '',
    t.hours ?? '',
    '（问卦•黄历；传统民俗参考）',
    BRAND_URL,
  ].filter(Boolean).join('\n'));
}

export function shareText(opts: { date: string; eventLabel?: string; judged?: AlmanacJudgedData | null; coupleLine?: string; url?: string; hours?: ZiliaoHour[] }): string {
  const { date, eventLabel, judged, coupleLine, url } = opts;
  const lines: string[] = [];
  if (eventLabel && judged) {
    lines.push(`${eventLabel}：${dateLabel(date)}，农历${judged.lunarLabel}，${judged.ganzhi}日 —— ${tierOf(judged)}`);
    if (coupleLine) lines.push(coupleLine);
    lines.push(...shareReasons(judged).slice(0, 3));
    const h = isGood(judged) ? hoursLine(opts.hours) : undefined;
    if (h) lines.push(h);
  } else {
    lines.push(`${dateLabel(date)}`);
  }
  lines.push(`（问卦•黄历；传统民俗参考）`);
  lines.push(url ?? BRAND_URL);
  return follow(lines.join('\n')); // 繁体设置下分享文字也是繁体
}
