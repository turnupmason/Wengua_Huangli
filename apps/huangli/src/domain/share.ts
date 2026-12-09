/**
 * 「把选定日期告诉家人」：分享文字。只用已算出的结果，不另加判断。
 */
import { isGood, showLabel, tierOf, type AlmanacJudgedData, type AlmanacLeafData, type ZiliaoHour } from './almanacShared';
import { follow } from './fanti';
import { LEAF_EVENT, isDaliyue, laoJi, leafSummary, minnanJi, plainXz, plainYxj, plainZonghe, tierTrace, yiTop } from './plain';
import { bannedHours, bestHours, hourLabel, isDayHour, jieTag, recLabel, windowText } from './hourSay';
import { bestCaution, dayTags } from './rank';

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
 * ban：这天提醒「时辰勿取」的（不推荐）；win：这件事的推荐时段（hourSay.ts hourWindow）。时段里没有大吉、吉时说「能用的」次吉；
 * 上午（辰巳午）没有可用的，再给上午不凶的「平」（第四轮 C-07，u3）。
 */
export function hoursLine(hours?: (Pick<ZiliaoHour, 'zhi' | 'verdict' | 'range'> & Partial<Pick<ZiliaoHour, 'bad' | 'notes'>>)[], ban?: Set<string>, win?: string): string | undefined {
  if (!hours?.length) return undefined;
  const { hours: best, fallback } = bestHours(hours, ban, win);
  // 第五轮 E-35：按钟点先后写（按推荐度排，长辈以为写错了）
  const pick = byClock(best);
  if (!fallback) return `好时辰：${pick.map(recLabel).join('、')}`;
  const am = pick.some((h) => '辰巳午'.includes(h.zhi)) ? undefined : hours.find((h) => '辰巳午'.includes(h.zhi) && h.verdict === '平' && !ban?.has(h.zhi) && !jieTag(h));
  const amText = am ? `；上午不凶的有${hourLabel(am).slice(0, -1)}，平）` : '';
  const span = windowText(win ?? '辰巳午未申酉戌');
  // 1.26.0（D-0022 第 20 点）：时段内的次吉写「也可以」
  return pick.length ? `${span}没有大吉、吉的时辰；也可以：${pick.map((h) => `${recLabel(h).slice(0, -1)}，次吉）`).join('、')}${amText}` : `${span}没有好时辰${amText}`;
}
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
export const byClock = <T extends { zhi: string }>(l: T[]) => [...l].sort((a, b) => ZHI.indexOf(a.zhi) - ZHI.indexOf(b.zhi));
/** 推荐时辰的说法是「好时辰：…」或「7–21 点没有……」（页面上要接这一句的认这个）。 */
export const HOURS_LINE = /^(好时辰|\d+–\d+ 点没有)/;
/** 开席不择时（D-0021 第 17 点，C-08）：婚嫁、满月酒、宴客都只写这一行。 */
export const BANQUET_LINE = '开席不另择时，落在不凶的时辰即可';
/**
 * 开席一行（第五轮 A-48）：午宴（午、未时）或晚宴（酉、戌时）那几个时辰全标凶时，不能只说「落在不凶的时辰」（等于说办不了）：
 * 说清开席古书没有另外的忌，按习惯开席也可以。
 */
export function banquetLine(hours?: Pick<ZiliaoHour, 'zhi' | 'verdict'>[]): string {
  const allBad = (zs: string) => { const hs = (hours ?? []).filter((h) => zs.includes(h.zhi)); return hs.length > 0 && hs.every((h) => /凶/.test(h.verdict)); };
  const slot = [allBad('午未') && '午宴（11–15 点）', allBad('酉戌') && '晚宴（17–21 点）'].filter(Boolean);
  return slot.length ? `${BANQUET_LINE}；这天${slot.join('、')}的时辰都标凶，古书对开席没有另外的忌，按习惯的时间开席也可以，介意的请师傅再看` : BANQUET_LINE;
}

/** 给家里人看的几句理由：好日子只说好的，坏日子只说坏的（AI 用户 u4、n1、n2：分享图上全是吓人的话）。 */
/** jiaWord：「和你家很合」里的「你家」换成分享人的口吻（第五轮 E-03：「我家」「张哥家」、孩子的称呼）。 */
export function shareReasons(j: AlmanacJudgedData, owners?: Record<string, string>, single?: boolean, jiaWord?: string): string[] {
  const ok = isGood(j);
  const z = j.zonghe ? plainZonghe(j.zonghe) : null;
  // 玉匣记判不宜时不再列它的「名单里」好话，免得「只有玉匣记说不宜」又「在玉匣记名单里」（AI 用户 u4、n1、n5）
  // 「大利月」不当好处说（第三轮 F-32）
  const yxj = (ok ? (j.level === '忌' ? [] : j.reasons.filter((r) => !isDaliyue(r))) : j.ji.filter((x) => !x.includes('不在《'))).map(plainYxj);
  // 坏日子先说真正的原因：和你家不合（冲妻子等）排在书的票数前面（第三轮 E-06）
  const xz = !ok && j.zonghe?.xz ? [...j.zonghe.xz.veto, ...j.zonghe.xz.minor].map((x) => plainXz(x, single, false, owners)) : [];
  // 第四轮 E-02：升等、降等的原因紧跟几部书怎么说，看的人才知道为什么是这一等
  const steps = ok && j.zonghe ? tierTrace(j, { single, owners, jiaWord }).steps : [];
  // 「三年内升官」这类话不进分享（第四轮 E-26：给宝宝剃胎头的分享写「升官」）
  return [...xz, z?.summary, ...steps, ...(z ? (ok ? z.good : z.bad) : []), ...yxj]
    .filter((x): x is string => !!x)
    .map((x) =>
      x
        .replace(/。古书说(做大事碰上它，)?三年内[^；。]*$/, '')
        // 第五轮 E-31：和详情页一样说「黄道日」；E-20：「很合（……（……）……），升一等」括号套括号
        .replace(/^这天是黄道吉日$/, '这天是黄道日')
        .replace(/很合（(.+)），升一等/, '很合：$1，升一等'),
    );
}

/**
 * 分享的「要留意」（第五轮）：E-31 上面已写「只有《X》说不宜」的不再说一遍；E-12 整年的房子朝向提醒缩成一句，不吓收件人。
 * why：同一份分享里已写的理由。
 */
export function shareHeed(j: AlmanacJudgedData, why: string[], owners?: Record<string, string>, single?: boolean): string {
  return shareCaution(j, owners, single)
    .replace(/只有(《[^》]+》)说不宜(：[^；]*)?；说可以的有 \d+ 部/, (all, b: string, w?: string) => (why.some((x) => x.includes(`只有${b}说不宜`)) ? (w ? `${b}说不宜的原因${w}` : '') : all))
    .replace(/^只搬进去、不动工就不受影响.*$/, '房子朝向今年有些不利，只搬进去、不动工就不受影响')
    .replace(/^(「年克山家」「阴府太岁」各书说法不一|房子坐的那一方（大门背后）今年(被这一年的年份五行所克|逢阴府太岁)).*$/, '这一年房子朝向稍有不利（各书说法不一），已按降一等算')
    .replace(/^；|；$/g, '');
}

/** 分享里的「要留意」一条（第四轮 E-14，长辈最在乎）：有书说不宜的说清是哪部、为什么；闽台通书另有忌；太岁冲新人等提醒。 */
export function shareCaution(j: AlmanacJudgedData, owners?: Record<string, string>, single?: boolean): string {
  const z = j.zonghe;
  if (!z || !isGood(j)) return '';
  if (z.no.length) return bestCaution(j, { owners, single });
  // 第五轮 F-01、F-04、F-06：交节以后才能用、鬼月中元、归忌往亡，分享里也写
  const lead = [j.cautions.find((c) => /^(只有\S+以后能用|这天没有能用的时辰)：/.test(c)), ...dayTags(j)].filter(Boolean).join('；');
  const rest = minnanJi(j.cautions) ? '闽台通书（《剋择讲义》）另把这天列为嫁娶忌，只作提醒' : z.xz?.notes[0] ? plainXz(z.xz.notes[0], single, false, owners) : '';
  return [lead, rest].filter(Boolean).join('；');
}

/** 冲煞一句（第四轮 E-10：选日子的分享也要写冲哪个属相；E-20：「属猴的亲友当天回避」太硬）。 */
const SHA: Record<string, string> = { 申: '南', 子: '南', 辰: '南', 寅: '北', 午: '北', 戌: '北', 巳: '东', 酉: '东', 丑: '东', 亥: '西', 卯: '西', 未: '西' };
/** 这天煞在哪一方（日支三合局的对冲方，第五轮 F-34：出行不宜往这边去）。 */
export const shaOf = (ganzhi: string) => SHA[ganzhi[1]] ?? '';
/**
 * 第五轮 E-09、B-04：names＝「我家」里冲到的人（点名，只作提醒）；known＝填了「我家」、家里人都核过没冲到；small＝考试、理发这类个人小事。
 * 后两种只写冲煞；其余写「属×的家人当天留意即可」（D-0022 第 5 点：不再叫人「请择日师再看」）。
 */
export function chongLine(ganzhi: string, o: { names?: string[]; known?: boolean; small?: boolean } = {}): string {
  const a = chongOf(ganzhi);
  if (!a) return '';
  const head = `这天冲属${a}、煞${SHA[ganzhi[1]]}`;
  if (o.names?.length) return `${head}；冲到${o.names.join('、')}（属${a}），只作提醒，办事时留意`;
  return o.known || o.small ? head : `${head}；属${a}的家人当天留意即可`;
}
/** 这天冲的地支（日支对冲），给「我家」比生年用。 */
export const chongZhi = (ganzhi: string) => { const i = ZHI.indexOf(ganzhi[1]); return i < 0 ? '' : ZHI[(i + 6) % 12]; };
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
  /** 忌栏里不是「事」的神煞名（月破、月忌日……），另说一句（第五轮 E-15：和事项混在一行看不懂）。 */
  jiNote: string;
  /** 节俗、交节时刻（第五轮 E-39：冬至分享没写做冬、几点交节）。 */
  jiesu: string;
  jieTime: string;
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
// D-0022（H-30）：和今日页通用宜栏空时同一句
export const YI_NONE = '没有特别宜办的大事';
/**
 * 今日分享的好时辰：与今日页「最好」同一挑法——白天（7–21 点）的大吉；白天没有大吉才列夜里的大吉并注明
 * （第三轮 C-04、E-03：分享多出丑时、比页面少一个）。
 */
/** 今日好时辰挑哪几个（首屏一行与分享同一份，第六轮 H-41）：白天的大吉，没有用夜里的大吉；都没有退到吉、次吉（H-23）。交节前的不推荐。 */
export function todayHoursPick(hours?: ZiliaoHour[]): { pick: ZiliaoHour[]; level: '大吉' | '吉' | '次吉' | ''; far: string[] } {
  for (const lv of ['大吉', '吉', '次吉'] as const) {
    const best = (hours ?? []).filter((h) => h.verdict === lv && !jieTag(h)); // 交节前的不推荐（D-0021 第 6 点）
    const day = best.filter((h) => isDayHour(h.zhi));
    const pick = day.length ? day : best;
    // 第五轮 C-02：好时辰里有坐车、开车出远门要避开的，紧跟着说
    if (pick.length) return { pick, level: lv, far: pick.filter((h) => h.notes.some((n) => n.startsWith('出门注意'))).map((h) => h.zhi) };
  }
  return { pick: [], level: '', far: [] };
}
export function todayHoursLine(hours?: ZiliaoHour[]): string | undefined {
  const { pick, level, far } = todayHoursPick(hours);
  return pick.length ? `好时辰${level === '大吉' ? '' : `（这天没有大吉的，这几个是${level}）`}：${pick.map(hourLabel).join('、')}${far.length ? `（坐车、开车出远门的避开${far.join('、')}时）` : ''}` : undefined;
}
/** 首屏一行的短写法（第六轮 H-01、H-41：两行时第二行被底栏压住，看着少一个）：「好时辰：7–11、13–15 点（辰、巳、未时）」，和分享同一组时辰。 */
export function todayHoursShort(hours?: ZiliaoHour[]): string | undefined {
  const { pick, level, far } = todayHoursPick(hours);
  if (!pick.length) return undefined;
  const spans: [number, number][] = [];
  for (const h of byClock(pick)) {
    const a = (('子丑寅卯辰巳午未申酉戌亥'.indexOf(h.zhi) * 2 + 23) % 24);
    const last = spans[spans.length - 1];
    if (last && last[1] === a) last[1] = (a + 2) % 24;
    else spans.push([a, (a + 2) % 24]);
  }
  return `好时辰${level === '大吉' ? '' : `（${level}）`}：${spans.map(([a, b]) => `${a}–${b}`).join('、')}点（${pick.map((h) => h.zhi).join('')}时）${far.length ? `，出远门避开${far.join('')}时` : ''}`;
}
/** taishen：今日页「胎神」那一行（ziliao 的 taishen.now）；冲煞取自撕页（第三轮 E-05：分享缺胎神、冲煞）。 */
/** more：节俗一句、交节那句（jiaojie.ts）、这一天的链接（第五轮 E-22：亲戚点开看到的是分享的那天）。 */
export type TodayMore = { jiesu?: string; jiaojie?: string; url?: string };
export function todayShare(leaf: Pick<AlmanacLeafData, 'date' | 'lunarLabel' | 'ganzhi' | 'huangHei' | 'yi' | 'ji'> & Partial<Pick<AlmanacLeafData, 'chong' | 'chongGanzhi' | 'sha' | 'festival' | 'jieqi'>>, hours?: ZiliaoHour[], taishen?: string, mine = false, fang?: string, more: TodayMore = {}): TodayShare {
  const [, day, week] = /^(.*?)（(.*)）$/.exec(dateLabel(leaf.date))!;
  const s = leafSummary(leaf.huangHei, leaf.yi, leaf.ji);
  const top = yiTop(leaf.yi).map(showLabel);
  // 节日、节气当天写上名字（第四轮 E-34：冬至当天分享图没写冬至）
  const jie = [leaf.festival, leaf.jieqi].filter(Boolean).join(' · ');
  const jiEv = leaf.ji.filter((x) => LEAF_EVENT.has(x)).map(showLabel);
  const marks = leaf.ji.filter((x) => !LEAF_EVENT.has(x) && x !== '诸事不宜');
  const black = leaf.huangHei === '黑道' && !leaf.ji.includes('诸事不宜') && !laoJi(leaf.ji);
  return {
    date: day,
    week,
    lunar: `农历${leaf.lunarLabel} · ${leaf.ganzhi}日${jie ? ` · ${jie}` : ''}`,
    // 分享里没有「下面」的时辰表；「不太吉利」的大字没人愿意发，说成能做什么（第四轮 E-31）
    // D-0022 第 34 点（H-39）：黑道日的今日图用「今天宜……」开头
    summary: black ? blackDay(leaf.date, top, leaf.ji.includes('出行远行')) : s.text.replace(/^总的来说：/, '').replace('挑下面的好时辰', '挑好时辰').replace('不太吉利，大事最好另挑日子。', '这天办大事最好另挑日子，日常小事照常。'),
    good: s.good && !black,
    yi: top.slice(0, 6),
    more: top.length > 6,
    ji: jiEv.slice(0, 4),
    jiMore: jiEv.length > 4,
    jiNote: marks.length ? `这天逢${marks.join('、')}，大事都不宜` : '',
    jiesu: more.jiesu?.replace(/[。；，\s]+$/, '') ?? '',
    jieTime: more.jiaojie?.split('：')[0] ?? '',
    hours: todayHoursLine(hours),
    chongsha: leaf.chong ? `冲${leaf.chong}（${leaf.chongGanzhi}），煞${leaf.sha}` : '',
    // 胎神只留占方一句，句末带句号（第四轮 E-31、E-32：「家里没有孕妇不用管」多余又少句号）
    taishen: taishen ? `${taishen.replace(/家里没有孕妇不用管。?/, '').replace(/[。；，\s]+$/, '')}（家有孕妇留意）。` : '',
    mine: mine ? MINE_NOTE : '',
    fang: fang ? `${fang.replace(/，贵神.*$/, '').replace(/[。；，\s]+$/, '')}。` : '',
  };
}
/**
 * 黑道日的分享总评（D-0022 第 34 点，H-39：「不太吉利」的图不会发）：先说宜什么。宜栏有事说那几件，没有就说平常的事；
 * 大事另挑那一句放后面。逢诸事不宜、月忌的另有说法（leafSummary），不走这里。
 */
export function blackDay(date: string, yi: string[], far = false): string {
  const d = new Date();
  const day = date === `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` ? '今天' : '这天';
  const big = `${far ? '出远门、' : ''}搬家、结婚、开业这类大事最好另挑日子。`;
  // 宜栏里可能就有搬家：有宜的只说「别的大事另挑日子」，免得宜搬家又叫搬家另挑
  return yi.length ? `${day}宜${yi.slice(0, 3).join('、')}${yi.length > 3 ? '等' : ''}；别的大事最好另挑日子。` : `${day}宜平常干活、${far ? '' : '出门、'}买卖；${big}`;
}
/** 忌一栏的话：事项在前，神煞名另说（第五轮 E-15）。 */
/** 第六轮 H-08：诸事不宜的日子先说「大事都不宜」，书上另点名的写「书上另忌……」，不让图上只印「忌 祈福还愿」像只忌拜拜。 */
export const jiBody = (t: Pick<TodayShare, 'ji' | 'jiMore' | 'jiNote'>) => (t.ji.length && t.jiNote ? `${t.jiNote}；书上另忌${t.ji.join('、')}${t.jiMore ? '等' : ''}` : t.ji.length ? `${t.ji.join('、')}${t.jiMore ? '等' : ''}` : t.jiNote);
export function todayShareText(leaf: Parameters<typeof todayShare>[0], hours?: ZiliaoHour[], taishen?: string, mine = false, fang?: string, more: TodayMore = {}): string {
  const t = todayShare(leaf, hours, taishen, mine, fang, more);
  return follow([
    `${t.date}（${t.week}） ${t.lunar}`,
    t.jieTime,
    t.summary,
    `宜：${t.yi.length ? `${t.yi.join('、')}${t.more ? '等' : ''}` : YI_NONE}`,
    jiBody(t) ? `忌：${jiBody(t)}` : '',
    t.mine ? `（${t.mine}）` : '',
    t.hours ?? '',
    t.chongsha,
    t.fang ? `方位：${t.fang}` : '',
    t.taishen ? `胎神：${t.taishen}` : '',
    t.jiesu ? `节俗：${t.jiesu}` : '',
    `（问卦•黄历；${t.hours ? '时辰按当地钟点；' : ''}传统民俗参考）`, // 第四轮 O-10
    more.url ?? BRAND_URL,
  ].filter(Boolean).join('\n'));
}

/** 这天冲哪个生肖（日支对冲）：婚嫁分享写「属 X 的亲友回避」（第三轮 E-05）。 */
export const chongOf = (ganzhi: string) => { const i = '子丑寅卯辰巳午未申酉戌亥'.indexOf(ganzhi[1]); return i < 0 ? '' : '鼠牛虎兔龙蛇马羊猴鸡狗猪'[(i + 6) % 12]; };
/** placeLine：按谁、按哪一处算（第四轮 E-04，不带自己起的处所名）；note：分享人自己加的一行（店名、队名电话，第四轮 E-07）。 */
/** 选日子分享的选项。jiaWord：「和你家很合」的「你家」（分享人口吻）；chong：冲到谁（chongLine）；fang：出行、婚嫁、开业的喜神财神方位（第五轮 E-38）。 */
export interface DayShareOpts { date: string; eventLabel?: string; judged?: AlmanacJudgedData | null; coupleLine?: string; url?: string; hours?: ZiliaoHour[]; win?: string; placeLine?: string; owners?: Record<string, string>; single?: boolean; note?: string; jiaWord?: string; chong?: { names?: string[]; known?: boolean; small?: boolean }; fang?: string }
/** 分享图、复制文字共用的几行：理由、要留意、冲煞、好时辰、方位。 */
export function dayShareLines(o: DayShareOpts & { judged: AlmanacJudgedData }): { why: string[]; heed: string; chong: string; hours?: string; fang: string } {
  const why = shareReasons(o.judged, o.owners, o.single, o.jiaWord).slice(0, 3);
  return {
    why,
    heed: shareHeed(o.judged, why, o.owners, o.single),
    chong: chongLine(o.judged.ganzhi, o.chong),
    hours: isGood(o.judged) ? hoursLine(o.hours, bannedHours(o.judged.cautions), o.win) : undefined,
    fang: o.fang ? `方位：${o.fang.replace(/，贵神.*$/, '').replace(/[。；，\s]+$/, '')}` : '',
  };
}
export function shareText(opts: DayShareOpts): string {
  const { date, eventLabel, judged, coupleLine, url } = opts;
  const lines: string[] = [];
  let h: string | undefined;
  if (eventLabel && judged) {
    lines.push(`${eventLabel}：${dateLabel(date)}，农历${judged.lunarLabel}，${judged.ganzhi}日 —— ${tierOf(judged)}（${TIER_SAY[tierOf(judged)] ?? ''}）`);
    if (opts.note) lines.push(opts.note);
    if (coupleLine) lines.push(coupleLine);
    if (opts.placeLine) lines.push(opts.placeLine);
    const s = dayShareLines({ ...opts, judged });
    lines.push(...s.why);
    if (s.heed) lines.push(`要留意：${s.heed}`);
    if (s.chong) lines.push(s.chong);
    h = s.hours;
    if (h) lines.push(h);
    if (s.fang) lines.push(s.fang);
  } else {
    lines.push(`${dateLabel(date)}`);
  }
  lines.push(`（问卦•黄历；${h ? '时辰按当地钟点；' : ''}传统民俗参考）`); // 第四轮 O-10
  lines.push(url ?? BRAND_URL);
  return follow(lines.join('\n')); // 繁体设置下分享文字也是繁体
}
