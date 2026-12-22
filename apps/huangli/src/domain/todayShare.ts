/** 今日页特有的时辰、提醒与分享。仅在打开今日或生成分享图时加载。 */
import { showLabel, type AlmanacLeafData, type EventId, type ZiliaoHour } from './almanacShared';
import { follow } from './fanti';
import { type SmallOpt, bigOkLabels, LEAF_EVENT, goodYi, smallSay, laoJi, BIG_LABELS, leafSummary, yiTop, exampleOf, festLead, folkLead, festNoTravelDup, smallOff, PLAIN_DAY, jiLead, taishenPlain } from './plain';
import { sayLite } from './say';
import { farHour, hourLabel, hourTag, isDayHour, jieClock, jieTag, PERIOD } from './hourSay';
import { zhengOf } from './leafExplain';
import { pregOff } from './taishen';
import { dayTip, type DayTip } from './dayTip';
import { todayLead } from './todayLead';
import { dateLabel, BRAND_URL, ZHI, byClock, XI_SHI, YI_NONE, clockSay } from './calendarShare';

/** 时差说成「比北京晚 13 小时」（不写 UTC−5:00，2026-12-16 创始人「不要用英文」）。off：当地比格林尼治快多少分钟。 */
export function utcLabel(off: number) {
  const d = 480 - off;
  if (!d) return '和北京同一时间';
  const a = Math.abs(d);
  return `比北京${d > 0 ? '晚' : '早'} ${Math.floor(a / 60)} 小时${a % 60 ? ` ${a % 60} 分` : ''}`;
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
  /** 宜栏有事但按各件事合看都不算吉时，那几件（fix16 A15）。 */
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
  /** 出远门的讲究（归忌、往亡），单独一行（第九轮 S4 x19-B1：原来接在冲谁后面）。 */
  far: string;
  /** 这天能做的一件小事（第十一轮）：没有大事可办的日子，短题、每天一句用它（digest.ts）。 */
  tip: DayTip;
}
export const MINE_NOTE = '这里的宜忌按我家的出生年、房子朝向调过，和别人手机上看到的可能不一样';
/** 没填房子朝向（不看房子）时（fix16 A23）。 */
export const MINE_NOTE_YEAR = '这里的宜忌按我家的出生年调过，和别人手机上看到的可能不一样';
/** 第九轮 S4（k9-T1）：一个人用时说「按我的出生年」，不说「我家」。 */
const mineNote = (noHouse?: boolean, single?: boolean) => (single ? (noHouse ? MINE_NOTE_YEAR : MINE_NOTE).replace('我家的', '我的') : noHouse ? MINE_NOTE_YEAR : MINE_NOTE);
/** 分享文字、分享图「宜」那一行（fix16 A15：同一句）。 */
export const yiBody = (t: Pick<TodayShare, 'yi' | 'more'>) => (t.yi.length ? `${t.yi.join('、')}${t.more ? '等' : ''}` : YI_NONE);
/**
 * 今日分享的好时辰：与今日页「最好」同一挑法——白天（7–21 点）的大吉；白天没有大吉才列夜里的大吉并注明
 * （第三轮 C-04、E-03：分享多出丑时、比页面少一个）。
 */
/** 今日好时辰挑哪几个（首屏一行与分享同一份，第六轮 H-41）：白天的大吉，没有用夜里的大吉；都没有退到吉、次吉（H-23）。交节前的不推荐。 */
/**
 * 第九轮 S4（v14-B1）：出远门不宜的时辰和选日子「出行」同一判法——截路空亡（出门注意）之外，旬中空亡（《选择》择时断例：出行所忌，
 * server/shichen.ts XUNKONG_JI）也算；选日子出行同天巳时逢旬空算大凶，今日页不能再叫人「出远门挑巳时」。
 */
const farBad = farHour;
export function todayHoursPick(hours?: ZiliaoHour[]): { pick: ZiliaoHour[]; level: '大吉' | '吉' | '次吉' | ''; far: string[]; alt: string[] } {
  // 第八轮 D2（x6、k14、w9）：白天先按等级挑（白天大吉→白天吉→白天次吉），白天一个都没有才推夜里（原来白天没大吉就直接推 23–5 点）
  for (const [lv, dayOnly] of [['大吉', true], ['吉', true], ['次吉', true], ['大吉', false], ['吉', false], ['次吉', false]] as const) {
    const pick = (hours ?? []).filter((h) => h.verdict === lv && !jieTag(h) && (!dayOnly || isDayHour(h.zhi))); // 交节前的不推荐（D-0021 第 6 点）
    // 第五轮 C-02：好时辰里有坐车、开车出远门要避开的，紧跟着说
    if (pick.length) {
      const far = pick.filter(farBad).map((h) => h.zhi);
      // 出远门另能用的（白天、不在交节前、不犯截路和旬空，吉的先；白天没有再看清早卯时）：推荐的都不宜出远门时给出远门的人
      const ok = (h: ZiliaoHour, day: boolean) => !jieTag(h) && (day ? isDayHour(h.zhi) : h.zhi === '卯') && !farBad(h);
      const alt = far.length === pick.length ? [true, false].flatMap((d) => (['大吉', '吉', '次吉'] as const).flatMap((v) => (hours ?? []).filter((h) => h.verdict === v && ok(h, d)))).slice(0, 1).map((h) => h.zhi) : [];
      return { pick, level: lv, far, alt };
    }
  }
  return { pick: [], level: '', far: [], alt: [] };
}
/**
 * 好时辰里有出远门犯截路的（fix15 T8，D-0023 补记 C-15：推荐了又叫人避开属错误）：不说「避开某时」，单说出远门挑哪个；
 * 推荐的几个出远门都不合适时，叫人看「出远门」那一行（分享里没有那一行，写「出远门另挑时辰」）。
 */
export function farPickSay(pick: { zhi: string }[], far: string[], short = false, share = false, alt: string[] = []): string {
  if (!far.length) return '';
  // 推荐的几个出远门都不合适时，给一个出远门能用的（w7：2/5 首屏「好时辰：未时，出远门避开未时」，出远门的人首屏拿不到能用的时辰）
  const rest0 = pick.map((h) => h.zhi).filter((z) => !far.includes(z));
  const rest = rest0.length ? rest0 : alt;
  const am = rest.length === 1 && rest[0] === '卯'; // 第九轮 S4（v14-B1）：白天都不宜出远门、只剩清早卯时
  if (short) return rest.length ? `，出远门挑${am ? '清早' : ''}${rest.map((z) => `${z}时`).join('、')}` : share ? '，出远门另挑时辰' : '，出远门的时辰见下'; // 第八轮 D2（w10-T5）
  return rest.length ? `（坐车、开车出远门的挑${am ? PERIOD.卯 : `${rest.join('、')}时`}）` : `（坐车、开车出远门的${share ? '这几个时辰都不合适，另挑' : '另看下面「出远门」一行'}）`;
}
/** 第八轮二 today#4（D2-1，k22）：白天（7–21 点）一个能推荐的都没有、只剩清早或夜里的，先说「白天没有合适的时辰」，不直接推凌晨 3–5 点。 */
const nightHead = (pick: { zhi: string }[]) => (pick.some((h) => isDayHour(h.zhi)) ? undefined : `白天没有合适的时辰；${pick.every((h) => h.zhi === '卯') ? '清早' : '夜里'}可用：`);
/**
 * 第九轮回归（x17-B1、x6-R1）：今日页首屏好时辰一行与分享同一挑法——h 是今天此刻的钟点（不是今天不给）：已过的推荐不再写，按还没过的重挑；
 * 白天都不行时，跨交节那个时辰交节以后能用的一段说出来（jh），不说「白天没有合适的」。
 */
/** 看的是今天、现在 h 点：这个时辰过了没有。这一天的子时是前一天 23–1 点，过了 1 点就算已过。 */
export const hourGone = (zhi: string, h?: number) => h !== undefined && ZHI.indexOf(zhi) * 2 + 1 <= h;
export function todayHoursAhead(hours: ZiliaoHour[], h?: number) {
  const gone = (zhi: string) => hourGone(zhi, h);
  const past = todayHoursPick(hours).pick.filter((x) => gone(x.zhi));
  const ahead = past.length ? hours.filter((x) => !gone(x.zhi)) : hours;
  const rest = todayHoursPick(ahead).pick;
  const jh = !rest.some((x) => isDayHour(x.zhi)) ? ahead.find((x) => jieTag(x).startsWith('跨交节') && ['大吉', '吉', '次吉'].includes(x.verdict) && isDayHour(x.zhi) && !!jieClock(x)) : undefined;
  return { past, ahead, rest, jh, still: past.length ? `${rest.some((x) => isDayHour(x.zhi)) || jh ? '今天' : '今晚'}还能用：` : '' };
}
/** 跨交节那个时辰交节以后的一段：「9:10–11 点」。 */
export const jieAfterSpan = (jh: ZiliaoHour) => `${jieClock(jh)!.at}–${/–(\d+) ?点$/.exec(jh.range)?.[1] ?? ''} 点`;
/** 「巳时（9:10–11 点，上午，交节以后）」：今日页首屏与分享同一句（D-0037 追加：时辰在前、带时段词）。 */
export const jieAfterLabel = (jh: ZiliaoHour) => `${jh.zhi}时（${jieAfterSpan(jh)}，${hourTag(jh.zhi)}，交节以后）`;
/** 分享的好时辰一行（长写法），和今日页首屏同一组。 */
export function todayHoursShare(hours: ZiliaoHour[] | undefined, noFar = false): string | undefined {
  const { ahead, jh } = todayHoursAhead(hours ?? []);
  return jh ? `好时辰：${jieAfterLabel(jh)}` : todayHoursLine(ahead, noFar);
}
/** noFar：这天不宜出远门（常看出行合看是凶，今日页「出远门」一行同一判断）——fix16 A12、A13：不再教「出远门挑某时」，说出远门改天。 */
export function todayHoursLine(hours?: ZiliaoHour[], noFar = false): string | undefined {
  const { pick, level, far, alt } = todayHoursPick(hours);
  // 第九轮 S4（x8-B3）：只有一个时说「这个」；（v8-B6）夜里另有大吉的，说「白天没有大吉的」
  const nightBig = (hours ?? []).some((h) => h.verdict === '大吉' && !jieTag(h) && !isDayHour(h.zhi));
  return pick.length ? `${nightHead(pick) ?? `好时辰${level === '大吉' ? '' : `（${nightBig ? '白天' : '这天'}没有大吉的，${pick.length > 1 ? '这几个' : '这个'}是${level}）`}：`}${pick.map(hourLabel).join('、')}${noFar ? '' /* 2026-12-17 创始人：好时辰后面接「出远门最好改天」突兀——总评、忌栏已说，和今日页首屏好时辰一样不再说 */ : farPickSay(pick, far, false, true, alt)}` : undefined;
}
/**
 * 首屏一行的短写法（第六轮 H-01、H-41：两行时第二行被底栏压住，看着少一个）：「好时辰：辰巳未时（7–11、13–15 点）」，和分享同一组时辰。
 * D-0037 追加：时辰在前（原「7–11、13–15 点（辰巳未时）」），字数和原来一样；首屏放不下时段词，时段词在下面「最好」「也可以」与分享、详情里（第九轮 RF5，首屏不比原来多一行）。
 * 等级放进括号「（…，吉）」（第九轮 D4 ios17pm-1：不放在「好时辰（吉）：」）。
 */
export function todayHoursShort(hours?: ZiliaoHour[], noFar = false): string | undefined {
  const { pick, level, far, alt } = todayHoursPick(hours);
  if (!pick.length) return undefined;
  const spans: [number, number][] = [];
  for (const h of byClock(pick)) {
    const a = (ZHI.indexOf(h.zhi) * 2 + 23) % 24;
    const last = spans[spans.length - 1];
    if (last && last[1] === a) last[1] = (a + 2) % 24;
    else spans.push([a, (a + 2) % 24]);
  }
  const head = nightHead(pick);
  const lv = !head ? `，${level}` : ''; // 第九轮 iOS 终版：大吉也标，首屏「吉／次吉」不再时有时无
  // 第十一轮 r08-1、r30-8：不宜出远门的日子，推荐的时辰盘上又标了「出门避」的，这里也写
  const away = noFar && far.length ? `，${far.length < pick.length ? `${far.join('、')}时` : ''}出门避` : '';
  return `${head ?? '好时辰：'}${pick.map((h) => `${h.zhi}时`).join('、') /* 第十轮复测 p37-N1：不连写成「未戌时」 */}（${spans.map(([a, b]) => `${a}–${b}`).join('、')} 点${away || lv /* 首屏只放得下一样 */}）${noFar ? '' : farPickSay(pick, far, true, false, alt)}`;
}
/** 今日页、分享的好时辰不分事情；搬家、结婚这些另有不合用的钟点（第十轮复测 p30-N3、v5-N6：照今日页约了早上 7 点搬家，搬家页说那个钟点不推荐）。 */
export const HOURS_OTHER = '搬家、结婚、开业的钟点不一样，点那件事看';
/** taishen：今日页「胎神」那一行（ziliao 的 taishen.now）；冲煞取自撕页（第三轮 E-05：分享缺胎神、冲煞）。 */
/** more：节俗一句、交节那句（jiaojie.ts）、这一天的链接（第五轮 E-22：亲戚点开看到的是分享的那天）。 */
/** night：理发、洗澡、看病、考试里这天时段没有能用时辰的（交节当天，和今日页总评同一份，第七轮 J3）。 */
/** chong：按我家这天冲到谁那一句（今日页顶上同一句，第七轮 k9：页面说冲属龙，分享没提）。 */
/** wg：这天出行逢往亡、归忌（常看「出行」同一份，fix15 T5：宜栏有出行远行、页面「出远门」一行说归忌，分享原来不提）。 */
/** me：冲到主事的人时他的称呼（第八轮 F22：和今日页总评同一句）。 */
/** own：按我家才不宜的小事、按谁的出生年（第八轮二 today#6，和今日页总评同一份 plain.ts smallOwn）。 */
/** single：「我家」是一个人（第九轮 S4 k9-T1）；clock：页面的「现在」（nowClock，第九轮 S4：非今天不说「今天」，好时辰都过了带「还能用」）。 */
export type TodayMore = { okTail?: string; jiesu?: string; jiaojie?: string; url?: string; night?: EventId[]; chong?: string; wg?: string; noHouse?: boolean; noFar?: boolean; me?: string; own?: SmallOpt['own']; single?: boolean; clock?: { day: string; h: number }; /** 没按我家改过的等级：挑「当天能做的小事」用，和首屏、小组件同一件。 */ tiers0?: AlmanacLeafData['tiers'] };
export function todayShare(leaf: Pick<AlmanacLeafData, 'date' | 'lunarLabel' | 'ganzhi' | 'huangHei' | 'yi' | 'ji'> & Partial<Pick<AlmanacLeafData, 'chong' | 'chongGanzhi' | 'sha' | 'festival' | 'jieqi' | 'jianchu' | 'tiers' | 'smallWhy' | 'xiao'>>, hours?: ZiliaoHour[], taishen?: string, mine = false, fang?: string, more: TodayMore = {}): TodayShare {
  const [, day, week] = /^(.*?)（(.*)）$/.exec(dateLabel(leaf.date))!;
  // 第九轮 S4（x18-B2）：分享人口吻，「按你的出生年」写「按我的」
  const o = { okTail: more.okTail, night: more.night, me: more.me, own: more.own && { ...more.own, who: more.own.who === '你' ? '我' : more.own.who }, smallWhy: leaf.smallWhy };
  const d0 = new Date();
  const isToday = leaf.date === (more.clock?.day ?? `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`);
  // 第七轮 J10：「宜」只列按这件事合看也吉的（页面宜栏旁标了「按这件事合看：凶」的不当宜发出去）
  // 第八轮 S4①（w7、x8）：赤狗日（正月初三）页面在喜事旁注「闽台俗忌办喜事」，同图节俗栏又写「不办喜事」——分享的宜里不列喜事，免得自相矛盾
  const chigou = leaf.lunarLabel === '正月初三';
  const notYi = [...(chigou ? leaf.yi.filter((x) => XI_SHI.has(x)) : []), ...(taishen ? pregOff(leaf) : [])];
  // 第八轮二 share#5（S4-1）：总评第一句也不举喜事（原「宜理发剃头、祭祀拜神、订婚定亲等」）
  const s = leafSummary(leaf.huangHei, leaf.yi, leaf.ji, '这天', leaf.tiers, notYi, o);
  // 第九轮 S4（z8-B1）：诸事不宜、月忌那天按各件事合看仍吉的大事（签约……），页面宜栏列了，分享同一份（common.tsx yiList）
  const bigAdd = leaf.ji.includes('诸事不宜') || laoJi(leaf.ji) ? bigOkLabels(leaf.tiers).filter((l) => !leaf.yi.includes(l)) : [];
  const top = yiTop([...goodYi(leaf.yi, leaf.tiers), ...bigAdd].filter((x) => !(chigou && XI_SHI.has(x)))).map(showLabel);
  // 节日、节气当天写上名字（第四轮 E-34：冬至当天分享图没写冬至）
  const jie = [leaf.festival, leaf.jieqi].filter(Boolean).join(' · ');
  const leafLabel = showLabel;
  const marks = leaf.ji.filter((x) => !LEAF_EVENT.has(x) && x !== '诸事不宜');
  // 第十轮复测 p27-3：前面已说「大事都不宜」的，「另忌」不再列搬家、签约这些大事
  const jiEv = leaf.ji.filter((x) => LEAF_EVENT.has(x) && !((marks.length || leaf.ji.includes('诸事不宜')) && BIG_LABELS.has(x))).map(leafLabel);
  // 第二次回归 A-07、新发现 3、4（分享同一口径）：黑道日「今天宜……」只举按这件事合看也吉的；宜栏空又有小事不宜的，不说「宜平常干活、出门、买卖」，照总评说
  const goodRaw = yiTop(goodYi(leaf.yi, leaf.tiers).filter((x) => !notYi.includes(x)));
  const good = goodRaw.map(showLabel);
  // 第七轮 k9：页面总评是「不算吉日，但宜……」的，分享照页面这一句（不另写「今天宜……」）；黑道日的「今天宜」只替「不太吉利」那一种（D-0022 第 34 点）
  // 第八轮二 today#2（D8-1／F22）：冲到主事人那天（「今天冲Kelly，没有特别宜Kelly办的事」）和页面同一句，不改成「今天宜满月酒、百日宴」
  const black = !PLAIN_DAY.test(s.text) && !(more.me && s.text.includes(`没有特别宜${more.me}办的事`)) && leaf.huangHei === '黑道' && !leaf.ji.includes('诸事不宜') && !laoJi(leaf.ji) && (good.length > 0 || (!leaf.yi.length && !smallOff(leaf.tiers, o).length));
  // fix16 A13、A14：节日页面第一句（春节「出远门最好改天」、冬至「做冬、拜祖先」）分享文字、分享图也带上，和页面同一句
  const fl = festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji) || folkLead(leaf.lunarLabel);
  // 第十一轮：没有大事可办的日子，分享文字、分享图开头和今日页首屏是同一句「今天适合……」，原因照旧接在后面
  const light = fl || more.me ? '' : todayLead({ ...leaf, tiers: more.tiers0 ?? leaf.tiers }, [...goodYi(leaf.yi, leaf.tiers), ...bigAdd], isToday ? '今天' : '这天', leaf.tiers)?.split('；')[0] ?? '';
  const lead = /适合/.test(light) ? `${light}。` : '';
  const out: TodayShare = {
    date: day,
    week,
    lunar: `农历${leaf.lunarLabel} · ${leaf.ganzhi}日${jie ? ` · ${jie}` : ''}`,
    // 分享里没有「下面」的时辰表；「不太吉利」的大字没人愿意发，说成能做什么（第四轮 E-31）
    // D-0022 第 34 点（H-39）：黑道日的今日图用「今天宜……」开头
    // 第七轮 J4（k4）：节日先说了节俗的，「吉利的一天」后面不再接「宜认亲结拜、学手艺」，和今日页同一句（common.tsx 节日缩写）
    summary: lead + (lead ? (t: string) => t.replace(/^这天(适合[^；]*；)?/, '') : (t: string) => t)(festNoTravelDup(fl, !black && s.good && festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji) && s.text.startsWith('总的来说：吉利的一天') ? s.text.replace(/^总的来说：/, '').replace(/，宜[^；。]*/, '') : !black && festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji) && /，只宜/.test(s.text) ? s.text.replace(/^总的来说：/, '').replace(/，只宜[^；。]*/, '') : black ? blackDay(leaf.date, exampleOf(goodRaw).map(showLabel), leaf.ji.includes('出行远行'), goodRaw.length > exampleOf(goodRaw).length) : s.text.replace(/^总的来说：/, '').replace('挑下面的好时辰', '挑好时辰').replace('不太吉利，大事最好另挑日子。', `这天办大事最好另挑日子，${smallSay(leaf.tiers, o)}。`))),
    good: s.good && !black,
    yi: top.slice(0, 6),
    more: top.length > 6,
    ji: jiEv.slice(0, 4),
    jiMore: jiEv.length > 4,
    // 第六轮 E-03：「月破（破日）」不再套括号
    // 2026-12-17：诸事不宜而没有别的名目（七夕那种）原来空着，忌栏只剩一两件事，像是大事都能办
    jiNote: marks.length ? `逢${marks.map((x) => x.replace(/（.*?）$/, '').replace('月破', '破日')).join('、')}` : leaf.ji.includes('诸事不宜') ? jiLead(leaf.tiers) /* 第十轮 p31-7：和页面忌栏同一句 */ : '',
    jiesu: more.jiesu?.replace(/[。；，\s]+$/, '').replace(/^[^：。]{1,4}：/, '') ?? '', // 日期一行已写节日名，不再「节俗：冬至：」
    jieTime: more.jiaojie?.split('：')[0] ?? '',
    // 宜里有搬家、开业这类的，写明上面的钟点只管平常办事（p30-N3）
    hours: ((h) => (h && /时（/.test(h) && top.some((x) => /^(搬家|婚嫁|开业)/.test(x)) ? `${h}；${HOURS_OTHER.replace('，点那件事看', '，另看')}` : h))(todayHoursShare(hours, more.noFar)), // 第十一轮 r01-11、r38-5：发出去的多半晚些才看，固定写全天的好时辰（原来跟着钟点变，晚上写「都已过」）；交节后能用的照写
    // fix16 A18（x18）：页面冲煞栏写的是这天天克地冲的那几个生年（乙丑、癸丑都是正冲），分享同一份，不只写冲的那一个干支
    chongsha: leaf.chong ? `冲${leaf.chong}（${zhengOf(leaf.ganzhi).join('、') || leaf.chongGanzhi}正冲），煞${leaf.sha}` : '',
    // 胎神只留占方一句，句末带句号（第四轮 E-31、E-32：「家里没有孕妇不用管」多余又少句号）
    taishen: taishen ? `${taishenPlain(taishen, isToday ? '今天' : '这天')}（家有孕妇留意）。` : '',
    // 第九轮 S4（k6-T1）：「这天冲我（属兔）：我办的大事这天不太合适」→「这天冲我（属兔），我的大事另挑」
    mine: [more.chong?.replace(/：我办的大事(?:这天不太合适|另挑日子)/g, '，我的大事另挑'), mine ? mineNote(more.noHouse, more.single) : ''].filter(Boolean).join('；'),
    // 第九轮 S4（x19-B1、z10-B2）：出远门的讲究单独一行，非今天不说「今天」
    far: more.wg && leaf.yi.includes('出行远行') ? (more.wg.includes('归忌') ? `逢归忌，${isToday ? '今天' : '这天'}出门可以，回家、回程的另挑一天` /* 第八轮 D9（x16）：同图宜栏有出行，不读成别出门 */ : '老说法这天不利远行，能改就改') : '',
    tip: dayTip(leaf, todayHoursShare(hours, more.noFar)),
    fang: fang ? `${fang.replace(/，贵神.*$/, '').replace(/[。；，\s]+$/, '')}。` : '',
  };
  // 第十轮 p33-11：没点名看病的，分享里不接「真有病照常看医生」（冬至祝福后面接这句扫兴）；点了名的照留
  if (!/看病|求医/.test(out.summary)) out.summary = out.summary.replace(/；真有病照常看医生/g, '');
  // 正月初四到初八照习俗开工开市：和今日页一样，开业不算进「大事另挑」（第十一轮）
  if (/^正月初[四五六七八]$/.test(leaf.lunarLabel)) out.summary = out.summary.replace('结婚、开业这类', '结婚这类');
  return fl && !out.summary.startsWith(fl) ? { ...out, summary: `${fl}${out.summary}` } : out;
}
/**
 * 黑道日的分享总评（D-0022 第 34 点，H-39：「不太吉利」的图不会发）：先说宜什么。宜栏有事说那几件，没有就说平常的事；
 * 大事另挑那一句放后面。逢诸事不宜、月忌的另有说法（leafSummary），不走这里。
 */
/** more：yi 只是举例（第七轮 J10：和今日页总评同一个举例次序 exampleOf，常见的事先举），后面还有。 */
export function blackDay(date: string, yi: string[], far = false, more?: boolean): string {
  const d = new Date();
  const day = date === `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` ? '今天' : '这天';
  const big = `${far ? '出远门、' : ''}搬家、结婚、开业这类大事最好另挑日子。`;
  // 宜栏里可能就有搬家：有宜的只说「别的大事另挑日子」，免得宜搬家又叫搬家另挑
  return yi.length ? `${day}宜${yi.slice(0, 3).join('、')}${more ?? yi.length > 3 ? '等' : ''}；别的大事最好另挑日子。` : `${day}宜平常干活、${far ? '' : '出门、'}买卖；${big}`;
}
/**
 * 忌一栏的话（第六轮 E-03：诸事不宜那天先说大结论，书上单列的事放后面，免得长辈以为只忌祈福）：
 * 「大事都不宜（逢月破）；另忌祈福还愿」；没有神煞名的照列事项。
 */
export const jiBody = (t: Pick<TodayShare, 'ji' | 'jiMore' | 'jiNote'>) => {
  const ev = `${t.ji.join('、')}${t.jiMore ? '等' : ''}`;
  // 第九轮 S4（v6-T2）：只逢「诸事不宜」的，直说诸事不宜，不再「大事都不宜（诸事不宜）；另忌祈福还愿」
  return t.jiNote === '诸事不宜' ? '诸事不宜' : t.jiNote ? `大事都不宜（${t.jiNote}）${ev ? `；另忌${ev}` : ''}` : ev;
};
export function todayShareText(leaf: Parameters<typeof todayShare>[0], hours?: ZiliaoHour[], taishen?: string, mine = false, fang?: string, more: TodayMore = {}): string {
  const t = todayShare(leaf, hours, taishen, mine, fang, more);
  return follow([
    `${t.date}（${t.week}） ${t.lunar.split(' · ').join('，')}`,
    t.jieTime,
    t.summary,
    `宜：${yiBody(t)}`,
    jiBody(t) ? `忌：${jiBody(t)}` : '',
    t.mine ? `注：${t.mine}。` : '', // 第十轮回归 g1（n1）：里面常带「冲我（属狗）」，外面不再套括号；和分享图「注」一行同
    t.far ? `出远门：${t.far}。` : '',
    t.hours ?? '',
    t.chongsha,
    t.fang ? `方位：${t.fang}` : '',
    t.taishen ? `胎神：${t.taishen}` : '',
    t.jiesu ? `节俗：${t.jiesu}` : '',
    `（问卦•黄历；${t.hours && clockSay(leaf.date) ? `${clockSay(leaf.date)}；` : ''}传统民俗参考）`, // 第四轮 O-10；fix16 B2-07 写明哪里的钟点
    more.url ?? BRAND_URL,
  ].filter(Boolean).map((l) => sayLite(l).replace(/，但不是最重的正冲，当天留意就行/g, '：不是正冲，当天留意即可') /* 第九轮 S4（x7-T3）：和今日页同一句 */).join('\n'));
}
