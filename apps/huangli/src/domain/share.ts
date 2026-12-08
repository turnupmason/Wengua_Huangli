/**
 * 「把选定日期告诉家人」：分享文字。只用已算出的结果，不另加判断。
 */
import { isGood, tierOf, type AlmanacJudgedData, type AlmanacLeafData, type ZiliaoHour } from './almanacShared';
import { follow } from './fanti';
import { isDaliyue, leafSummary, plainXz, plainYxj, plainZonghe, yiTop } from './plain';
import { isDayHour } from './hourSay';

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
 * 分享的好时辰（第三轮 C-03、C-04）：只放白天，先大吉后吉，与今日页「最好」同一个挑法；最多三个。
 * 白天没有吉时就直说，再给白天次吉的；夜里的不放（家里人用不上）。
 */
export function hoursLine(hours?: Pick<ZiliaoHour, 'zhi' | 'verdict' | 'range'>[]): string | undefined {
  if (!hours?.length) return undefined;
  const day = hours.filter((h) => isDayHour(h.zhi));
  const of = (v: string) => day.filter((h) => h.verdict === v);
  const best = [...of('大吉'), ...of('吉')].slice(0, 3);
  if (best.length) return `好时辰：${best.map((h) => `${h.zhi}时（${h.range}）`).join('、')}`;
  const ok = of('次吉').slice(0, 2);
  return ok.length ? `白天没有吉时，较好的是${ok.map((h) => `${h.zhi}时（${h.range}，次吉）`).join('、')}` : '白天没有好时辰';
}

/**
 * 婚礼开席（第三轮 C-05，D-0020）：古书择时讲迎亲、拜堂，已收的书里没有开席专门择时的说法；这里只照同一张时辰盘，
 * 看午宴（午、未时）、晚宴（酉、戌时），凶的写明，并给可用的（两个都凶时往前看巳时、申时）。不另加规则。
 */
export function banquetLines(hours: Pick<ZiliaoHour, 'zhi' | 'verdict' | 'range'>[]): { lunch: string; dinner: string } {
  const bad = (h: Pick<ZiliaoHour, 'verdict'>) => h.verdict === '凶' || h.verdict === '大凶';
  const say = (zs: string, spare: string) => {
    const hs = [...zs].map((z) => hours.find((h) => h.zhi === z)).filter((h): h is NonNullable<typeof h> => !!h);
    const list = hs.map((h) => `${h.zhi}时（${h.range}）${h.verdict}`).join('、');
    if (!hs.some(bad)) return `看${list}`;
    const ok = hs.filter((h) => !bad(h));
    const sp = hours.find((h) => h.zhi === spare);
    const alt = ok.length ? `可用${ok.map((h) => `${h.zhi}时`).join('、')}` : sp && !bad(sp) ? `可以挪到${sp.zhi}时（${sp.range}，${sp.verdict}）` : '附近没有不凶的时辰，开席时间按习惯即可';
    return `看${list}，${hs.filter(bad).map((h) => `${h.zhi}时`).join('、')}凶，${alt}`;
  };
  return { lunch: say('午未', '巳'), dinner: say('酉戌', '申') };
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
  return [...xz, z?.summary, ...(z ? (ok ? z.good : z.bad) : []), ...yxj].filter((x): x is string => !!x);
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
  jiMore: boolean;
  /** 冲煞一句，如「冲马（庚午），煞南」。 */
  chongsha: string;
  /** 胎神占方，家有孕妇看。 */
  taishen: string;
  hours?: string;
  /** 宜忌按「我家」调过时说一句，转给亲戚对方不会以为看错（第三轮 H-04，m1：对方看到的不一样）。 */
  mine: string;
}
export const MINE_NOTE = '这里的宜忌按我家的出生年、房子朝向调过，和别人手机上看到的可能不一样';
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
/** taishen：今日页「胎神」那一行（ziliao 的 taishen.now）；冲煞取自撕页（第三轮 E-05：分享缺胎神、冲煞）。 */
export function todayShare(leaf: Pick<AlmanacLeafData, 'date' | 'lunarLabel' | 'ganzhi' | 'huangHei' | 'yi' | 'ji'> & Partial<Pick<AlmanacLeafData, 'chong' | 'chongGanzhi' | 'sha'>>, hours?: ZiliaoHour[], taishen?: string, mine = false): TodayShare {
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
    jiMore: leaf.ji.filter((x) => x !== '诸事不宜').length > 4,
    hours: todayHoursLine(hours),
    chongsha: leaf.chong ? `冲${leaf.chong}（${leaf.chongGanzhi}），煞${leaf.sha}` : '',
    taishen: taishen?.replace(/[。；，\s]+$/, '') ?? '',
    mine: mine ? MINE_NOTE : '',
  };
}
export function todayShareText(leaf: Parameters<typeof todayShare>[0], hours?: ZiliaoHour[], taishen?: string, mine = false): string {
  const t = todayShare(leaf, hours, taishen, mine);
  return follow([
    `${t.date}（${t.week}） ${t.lunar}`,
    t.summary,
    t.yi.length ? `宜：${t.yi.join('、')}${t.more ? '等' : ''}` : '',
    t.ji.length ? `忌：${t.ji.join('、')}${t.jiMore ? '等' : ''}` : '',
    t.mine ? `（${t.mine}）` : '',
    t.hours ?? '',
    t.chongsha,
    t.taishen ? `胎神：${t.taishen}${/孕妇/.test(t.taishen) ? '' : '（家有孕妇留意）'}` : '',
    '（问卦•黄历；传统民俗参考）',
    BRAND_URL,
  ].filter(Boolean).join('\n'));
}

/** 这天冲哪个生肖（日支对冲）：婚嫁分享写「属 X 的亲友回避」（第三轮 E-05）。 */
export const chongOf = (ganzhi: string) => { const i = '子丑寅卯辰巳午未申酉戌亥'.indexOf(ganzhi[1]); return i < 0 ? '' : '鼠牛虎兔龙蛇马羊猴鸡狗猪'[(i + 6) % 12]; };
export function shareText(opts: { date: string; eventLabel?: string; judged?: AlmanacJudgedData | null; coupleLine?: string; url?: string; hours?: ZiliaoHour[]; placeLine?: string; owners?: Record<string, string>; single?: boolean }): string {
  const { date, eventLabel, judged, coupleLine, url } = opts;
  const lines: string[] = [];
  if (eventLabel && judged) {
    lines.push(`${eventLabel}：${dateLabel(date)}，农历${judged.lunarLabel}，${judged.ganzhi}日 —— ${tierOf(judged)}`);
    if (coupleLine) lines.push(coupleLine);
    if (opts.placeLine) lines.push(opts.placeLine);
    lines.push(...shareReasons(judged, opts.owners, opts.single).slice(0, 3));
    if (coupleLine && chongOf(judged.ganzhi)) lines.push(`这天冲属${chongOf(judged.ganzhi)}的人，属${chongOf(judged.ganzhi)}的亲友当天回避`);
    const h = isGood(judged) ? hoursLine(opts.hours) : undefined;
    if (h) lines.push(h);
  } else {
    lines.push(`${dateLabel(date)}`);
  }
  lines.push(`（问卦•黄历；传统民俗参考）`);
  lines.push(url ?? BRAND_URL);
  return follow(lines.join('\n')); // 繁体设置下分享文字也是繁体
}
