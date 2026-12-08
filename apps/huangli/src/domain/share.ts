/**
 * 「把选定日期告诉家人」：分享文字。只用已算出的结果，不另加判断。
 */
import { isGood, tierOf, type AlmanacJudgedData, type AlmanacLeafData, type ZiliaoHour } from './almanacShared';
import { follow } from './fanti';
import { isDaliyue, leafSummary, minnanJi, plainXz, plainYxj, plainZonghe, tierTrace, yiTop } from './plain';
import { bannedHours, bestHours, hourLabel, isDayHour } from './hourSay';
import { bestCaution } from './rank';

const WEEK = '日一二三四五六';
export function dateLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${y}年${m}月${d}日（周${WEEK[wd]}）`;
}

/** 品牌网址：分享图、分享文字都印这个，不印当前主机名（AI 用户 u2）。 */
export const BRAND_URL = 'wengualabs.com/huangli';

export { isDayHour };
/**
 * 分享的好时辰（第三轮 C-03、C-04；第四轮 C-01）：和「按你家挑时辰」、页面「最好的时辰」、分享链接、出日课排最前的同一挑法（hourSay.ts bestHours）。
 * ban：这天提醒「时辰勿取」的（不推荐）。7–21 点没有大吉、吉时说「能用的」次吉；上午（辰巳午）没有可用的，再给上午不凶的「平」（第四轮 C-07，u3）。
 */
export function hoursLine(hours?: (Pick<ZiliaoHour, 'zhi' | 'verdict' | 'range'> & Partial<Pick<ZiliaoHour, 'bad'>>)[], ban?: Set<string>): string | undefined {
  if (!hours?.length) return undefined;
  const { hours: pick, fallback } = bestHours(hours, ban);
  if (!fallback) return `好时辰：${pick.map(hourLabel).join('、')}`;
  const am = pick.some((h) => '辰巳午'.includes(h.zhi)) ? undefined : hours.find((h) => '辰巳午'.includes(h.zhi) && h.verdict === '平' && !ban?.has(h.zhi));
  const amText = am ? `；上午不凶的有${hourLabel(am).slice(0, -1)}，平）` : '';
  return pick.length ? `7–21 点没有大吉、吉的时辰；能用的是${pick.map((h) => `${hourLabel(h).slice(0, -1)}，次吉）`).join('、')}${amText}` : `7–21 点没有好时辰${amText}`;
}
/** 推荐时辰的说法是「好时辰：…」或「7–21 点没有……」（页面上要接这一句的认这个）。 */
export const HOURS_LINE = /^(好时辰|7–21 点没有)/;

/**
 * 婚礼开席（第三轮 C-05，D-0020）：古书择时讲迎亲、拜堂，已收的书里没有开席专门择时的说法；这里只照同一张时辰盘，
 * 看午宴（午、未时）、晚宴（酉、戌时），凶的写明，并给可用的（两个都凶时往前看巳时、申时）。不另加规则。
 */
export function banquetLines(hours: Pick<ZiliaoHour, 'zhi' | 'verdict' | 'range'>[]): { lunch: string; dinner: string; short: string } {
  const bad = (h: Pick<ZiliaoHour, 'verdict'>) => h.verdict === '凶' || h.verdict === '大凶';
  // 第四轮 C-08：结论一句（short）先给，细节折起来；不说「附近没有不凶的时辰」这种双重否定
  const say = (zs: string, spare: string) => {
    const hs = [...zs].map((z) => hours.find((h) => h.zhi === z)).filter((h): h is NonNullable<typeof h> => !!h);
    const list = hs.map((h) => `${h.zhi}时（${h.range}）${h.verdict}`).join('、');
    if (!hs.some(bad)) return { full: `看${list}`, short: `${hs.map((h) => h.zhi).join('、')}时都可以` };
    const ok = hs.filter((h) => !bad(h));
    const sp = hours.find((h) => h.zhi === spare);
    const [alt, short] = ok.length ? [`可用${ok.map((h) => `${h.zhi}时`).join('、')}`, `用${ok.map((h) => h.zhi).join('、')}时`] : sp && !bad(sp) ? [`可以挪到${sp.zhi}时（${sp.range}，${sp.verdict}）`, `可挪到${sp.zhi}时（${sp.range}）`] : ['这一段都没有吉时，按习惯开席即可', '按习惯开席即可'];
    return { full: `看${list}，${hs.filter(bad).map((h) => `${h.zhi}时`).join('、')}凶，${alt}`, short };
  };
  const [l, d] = [say('午未', '巳'), say('酉戌', '申')];
  return { lunch: l.full, dinner: d.full, short: `午宴${l.short}；晚宴${d.short}` };
}

/** 给家里人看的几句理由：好日子只说好的，坏日子只说坏的（AI 用户 u4、n1、n2：分享图上全是吓人的话）。 */
export function shareReasons(j: AlmanacJudgedData, owners?: Record<string, string>, single?: boolean): string[] {
  const ok = isGood(j);
  const z = j.zonghe ? plainZonghe(j.zonghe) : null;
  // 玉匣记判不宜时不再列它的「名单里」好话，免得「只有玉匣记说不宜」又「在玉匣记名单里」（AI 用户 u4、n1、n5）
  // 「大利月」不当好处说（第三轮 F-32）
  const yxj = (ok ? (j.level === '忌' ? [] : j.reasons.filter((r) => !isDaliyue(r))) : j.ji.filter((x) => !x.includes('不在《'))).map(plainYxj);
  // 坏日子先说真正的原因：和你家不合（冲妻子等）排在书的票数前面（第三轮 E-06）
  const xz = !ok && j.zonghe?.xz ? [...j.zonghe.xz.veto, ...j.zonghe.xz.minor].map((x) => plainXz(x, single, false, owners)) : [];
  // 第四轮 E-02：升等、降等的原因紧跟几部书怎么说，看的人才知道为什么是这一等
  const steps = ok && j.zonghe ? tierTrace(j, { single, owners }).steps : [];
  // 「三年内升官」这类话不进分享（第四轮 E-26：给宝宝剃胎头的分享写「升官」）
  return [...xz, z?.summary, ...steps, ...(z ? (ok ? z.good : z.bad) : []), ...yxj]
    .filter((x): x is string => !!x)
    .map((x) => x.replace(/。古书说(做大事碰上它，)?三年内[^；。]*$/, ''));
}

/** 分享里的「要留意」一条（第四轮 E-14，长辈最在乎）：有书说不宜的说清是哪部、为什么；闽台通书另有忌；太岁冲新人等提醒。 */
export function shareCaution(j: AlmanacJudgedData, owners?: Record<string, string>, single?: boolean): string {
  const z = j.zonghe;
  if (!z || !isGood(j)) return '';
  if (z.no.length) return bestCaution(j, { owners, single });
  if (minnanJi(j.cautions)) return '闽台通书（《剋择讲义》）另把这天列为嫁娶忌，只作提醒';
  const n = z.xz?.notes[0];
  return n ? plainXz(n, single, false, owners) : '';
}

/** 冲煞一句（第四轮 E-10：选日子的分享也要写冲哪个属相；E-20：「属猴的亲友当天回避」太硬）。 */
const SHA: Record<string, string> = { 申: '南', 子: '南', 辰: '南', 寅: '北', 午: '北', 戌: '北', 巳: '东', 酉: '东', 丑: '东', 亥: '西', 卯: '西', 未: '西' };
export function chongLine(ganzhi: string): string {
  const a = chongOf(ganzhi);
  return a ? `这天冲属${a}、煞${SHA[ganzhi[1]]}；家里有属${a}的人要主事、到场的，可以请择日师再看` : '';
}
/** 等级后面的白话（第四轮 E-28：复制文字第一行只写「—— 次吉」，长辈看不懂）。 */
const TIER_SAY: Record<string, string> = { 上吉: '很好，可以办', 次吉: '可以办', 平: '可考虑', 凶: '不宜', 大凶: '很不宜' };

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
  jiMore: boolean;
  /** 冲煞一句，如「冲马（庚午），煞南」。 */
  chongsha: string;
  /** 胎神占方，家有孕妇看。 */
  taishen: string;
  hours?: string;
  /** 宜忌按「我家」调过时说一句，转给亲戚对方不会以为看错（第三轮 H-04，m1：对方看到的不一样）。 */
  mine: string;
  /** 喜神、财神方位（第四轮 E-33）。 */
  fang: string;
}
export const MINE_NOTE = '这里的宜忌按我家的出生年、房子朝向调过，和别人手机上看到的可能不一样';
/** 宜栏空时也写一句（第四轮 E-15：只写忌，发出去看着都是不好）。 */
export const YI_NONE = '这天没有特别宜的事，日常小事照常';
/**
 * 今日分享的好时辰：与今日页「最好」同一挑法——白天（7–21 点）的大吉；白天没有大吉才列夜里的大吉并注明
 * （第三轮 C-04、E-03：分享多出丑时、比页面少一个）。
 */
export function todayHoursLine(hours?: ZiliaoHour[]): string | undefined {
  const best = (hours ?? []).filter((h) => h.verdict === '大吉');
  const day = best.filter((h) => isDayHour(h.zhi));
  const pick = day.length ? day : best;
  return pick.length ? `好时辰：${pick.map(hourLabel).join('、')}` : undefined;
}
/** taishen：今日页「胎神」那一行（ziliao 的 taishen.now）；冲煞取自撕页（第三轮 E-05：分享缺胎神、冲煞）。 */
export function todayShare(leaf: Pick<AlmanacLeafData, 'date' | 'lunarLabel' | 'ganzhi' | 'huangHei' | 'yi' | 'ji'> & Partial<Pick<AlmanacLeafData, 'chong' | 'chongGanzhi' | 'sha' | 'festival' | 'jieqi'>>, hours?: ZiliaoHour[], taishen?: string, mine = false, fang?: string): TodayShare {
  const [, day, week] = /^(.*?)（(.*)）$/.exec(dateLabel(leaf.date))!;
  const s = leafSummary(leaf.huangHei, leaf.yi, leaf.ji);
  const top = yiTop(leaf.yi);
  // 节日、节气当天写上名字（第四轮 E-34：冬至当天分享图没写冬至）
  const jie = [leaf.festival, leaf.jieqi].filter(Boolean).join(' · ');
  return {
    date: day,
    week,
    lunar: `农历${leaf.lunarLabel} · ${leaf.ganzhi}日${jie ? ` · ${jie}` : ''}`,
    // 分享里没有「下面」的时辰表；「不太吉利」的大字没人愿意发，说成能做什么（第四轮 E-31）
    summary: s.text.replace(/^总的来说：/, '').replace('挑下面的好时辰', '挑好时辰').replace('不太吉利，大事最好另挑日子。', '这天办大事最好另挑日子，日常小事照常。'),
    good: s.good,
    yi: top.slice(0, 6),
    more: top.length > 6,
    ji: leaf.ji.filter((x) => x !== '诸事不宜').slice(0, 4),
    jiMore: leaf.ji.filter((x) => x !== '诸事不宜').length > 4,
    hours: todayHoursLine(hours),
    chongsha: leaf.chong ? `冲${leaf.chong}（${leaf.chongGanzhi}），煞${leaf.sha}` : '',
    // 胎神只留占方一句，句末带句号（第四轮 E-31、E-32：「家里没有孕妇不用管」多余又少句号）
    taishen: taishen ? `${taishen.replace(/家里没有孕妇不用管。?/, '').replace(/[。；，\s]+$/, '')}（家有孕妇留意）。` : '',
    mine: mine ? MINE_NOTE : '',
    fang: fang ? `${fang.replace(/，贵神.*$/, '').replace(/[。；，\s]+$/, '')}。` : '',
  };
}
export function todayShareText(leaf: Parameters<typeof todayShare>[0], hours?: ZiliaoHour[], taishen?: string, mine = false, fang?: string): string {
  const t = todayShare(leaf, hours, taishen, mine, fang);
  return follow([
    `${t.date}（${t.week}） ${t.lunar}`,
    t.summary,
    `宜：${t.yi.length ? `${t.yi.join('、')}${t.more ? '等' : ''}` : YI_NONE}`,
    t.ji.length ? `忌：${t.ji.join('、')}${t.jiMore ? '等' : ''}` : '',
    t.mine ? `（${t.mine}）` : '',
    t.hours ?? '',
    t.chongsha,
    t.fang ? `方位：${t.fang}` : '',
    t.taishen ? `胎神：${t.taishen}` : '',
    `（问卦•黄历；${t.hours ? '时辰按当地钟点；' : ''}传统民俗参考）`, // 第四轮 O-10
    BRAND_URL,
  ].filter(Boolean).join('\n'));
}

/** 这天冲哪个生肖（日支对冲）：婚嫁分享写「属 X 的亲友回避」（第三轮 E-05）。 */
export const chongOf = (ganzhi: string) => { const i = '子丑寅卯辰巳午未申酉戌亥'.indexOf(ganzhi[1]); return i < 0 ? '' : '鼠牛虎兔龙蛇马羊猴鸡狗猪'[(i + 6) % 12]; };
/** placeLine：按谁、按哪一处算（第四轮 E-04，不带自己起的处所名）；note：分享人自己加的一行（店名、队名电话，第四轮 E-07）。 */
export function shareText(opts: { date: string; eventLabel?: string; judged?: AlmanacJudgedData | null; coupleLine?: string; url?: string; hours?: ZiliaoHour[]; placeLine?: string; owners?: Record<string, string>; single?: boolean; note?: string }): string {
  const { date, eventLabel, judged, coupleLine, url } = opts;
  const lines: string[] = [];
  let h: string | undefined;
  if (eventLabel && judged) {
    lines.push(`${eventLabel}：${dateLabel(date)}，农历${judged.lunarLabel}，${judged.ganzhi}日 —— ${tierOf(judged)}（${TIER_SAY[tierOf(judged)] ?? ''}）`);
    if (opts.note) lines.push(opts.note);
    if (coupleLine) lines.push(coupleLine);
    if (opts.placeLine) lines.push(opts.placeLine);
    lines.push(...shareReasons(judged, opts.owners, opts.single).slice(0, 3));
    const heed = shareCaution(judged, opts.owners, opts.single);
    if (heed) lines.push(`要留意：${heed}`);
    if (chongLine(judged.ganzhi)) lines.push(chongLine(judged.ganzhi));
    h = isGood(judged) ? hoursLine(opts.hours, bannedHours(judged.cautions)) : undefined;
    if (h) lines.push(h);
  } else {
    lines.push(`${dateLabel(date)}`);
  }
  lines.push(`（问卦•黄历；${h ? '时辰按当地钟点；' : ''}传统民俗参考）`); // 第四轮 O-10
  lines.push(url ?? BRAND_URL);
  return follow(lines.join('\n')); // 繁体设置下分享文字也是繁体
}
