/**
 * 「把选定日期告诉家人」：分享文字。只用已算出的结果，不另加判断。
 */
import { noHourDay, nianSay, tipOnly, tipSay, yearWide, LATE_RE, isGood, tierWord, menXiang, tierOf, tzDiffSay, type AlmanacJudgedData, type EventId, type ZiliaoHour, ruleOf, sanniangSay } from './almanacShared';
import { mildHun, mingSay, MONTH_OFF, noInlaw, FEN_ZUO, SIXTY, aotouTitou, isDaliyue, isInternal, minnanJi, noDownFix, plainCaution, stackedNotes, zangChongSay, plainXz, plainYxj, plainVotes, plainZonghe, tierTrace, titaiNoteShown, oneVoice, taishenPlain } from './plain';
import { dropSaid, say, sayLite } from './say';
import { afterLabel, bannedHours, clockGap, bestHours, noRec, pmOut, xphFallback, xphSay, guSuName, heAlso, hourLabel, isDayHour, jieTag, recLabel, usableWhenNone, windowText } from './hourSay';
import { bestCaution, dayOnly, dayTags, onlyHours, oneBook } from './rank';
import { setGo } from './errand';
import { chongZhi, dateLabel, ZHI, byClock, jieLingOf, fixedDay, fixedOf, folkGo, elseWho, goAnyway, niangName, HEED_CODE, XPH_CODE, noDownSay, heedCodeOf, heedFromCodes, noAbove, hourCodeOf, BANQUET_LINE, SHA, ZANG_EV, KID_EV, minorWay, spouseWay, sayYear, shareYear, yearSlow, YEAR_SLOW, type DayShareOpts, previewShareText, formatShare } from './calendarShare';
export { BANQUET_LINE, elseSay, goAnyway, sayYear, yearSlow, YEAR_SLOW, dateLabel, BRAND_URL, shareBase, byClock, HOURS_LINE, jieLingOf, fixedDay, fixedOf, HEED_CODE, noDownSay, heedFromCodes, shaOf, ZANG_EV, BIZ_EV, minorWay, spouseWay, snapChongLine, chongZhi, YI_NONE, clockSay, whoseClock, shareClock, workClock, type DayShareOpts } from './calendarShare';
export { utcLabel, type TodayShare, MINE_NOTE, MINE_NOTE_YEAR, yiBody, jieAfterLabel, todayHoursLine, hoursShort, type TodayMore, todayShare, blackDay, jiBody, todayShareText } from './todayShare';

export { isDayHour };
/**
 * 分享的好时辰（第三轮 C-03、C-04；第四轮 C-01）：和「按你家挑时辰」、页面「最好的时辰」、分享链接、出日课排最前的同一挑法（hourSay.ts bestHours）。
 * ban：这天提醒「时辰勿取」的（不推荐）；win：这件事的推荐时段（hourSay.ts hourWindow）。时段里没有大吉、吉时说「能用的」次吉；
 * 上午（辰巳午）没有可用的，再给上午不凶的「平」（第四轮 C-07，u3）。
 */
export function hoursLine(hours?: (Pick<ZiliaoHour, 'zhi' | 'verdict' | 'range'> & Partial<Pick<ZiliaoHour, 'bad' | 'notes'>>)[], ban?: Set<string>, win?: string, ev?: string, hard?: Set<string>): string | undefined {
  if (!hours?.length) return undefined;
  const { hours: best, fallback } = bestHours(hours, ban, win);
  // 第五轮 E-35：按钟点先后写（按推荐度排，长辈以为写错了）
  const pick = byClock(best);
  const rec = (h: (typeof hours)[number]) => recLabel(h, ev);
  if (!fallback) return `好时辰：${pick.map(rec).join('、')}`;
  const span = windowText(win ?? '辰巳午未申酉戌');
  // 1.26.0（D-0022 第 20 点）：时段内的次吉写「也可以」
  // 第四轮 C-07：次吉里没有上午的，再给上午不凶的「平」
  const am = pick.some((h) => '辰巳午'.includes(h.zhi)) ? undefined : hours.find((h) => '辰巳午'.includes(h.zhi) && h.verdict === '平' && !ban?.has(h.zhi) && !jieTag(h) && !noRec(h as ZiliaoHour));
  // 第八轮第二轮 z2（阿May）：「没有大吉、吉的时辰；也可以」让人犯迷糊（到底几点），直说时段里的都一般、挑次吉的
  if (pick.length) return `${span}里最好的是次吉：${pick.map(rec).join('、')}${am ? `；上午不凶的有${hourLabel(am).slice(0, -1)}，平）` : ''}`;
  // 第六轮 F-62、C-08（回归）：一个都没有时，和页面「按你挑时辰」同一份（usableWhenNone）：时段里不凶的 → 交节后段 → 时段外能用的 → 直说
  // 创始人 2026-12-18（R-YXJ-2D0-009）：婚嫁只剩刑破害新人的时辰，退一步列一个，日子不降等
  const xf = xphFallback(hours as ZiliaoHour[], ban, win, hard ?? ban);
  if (xf) return xphSay(xf, win);
  const u = usableWhenNone(hours, ban, win);
  const lab = (h: (typeof hours)[number]) => `${hourLabel(h).slice(0, -1)}，${h.verdict}）`;
  const way = u.calm.length ? `；不凶的有${byClock(u.calm).slice(0, 2).map(lab).join('、')}` : u.after.length ? `；交节以后能用的只有${[...u.after.map(afterLabel), ...(win === '卯辰巳' ? u.out.filter((h) => '午未申'.includes(h.zhi)).map(lab) : []) /* 午后也算（盲审五 w51m-1） */].join('、')}` : pmOut(u.out, win).length ? `；中午以后能用的有${pmOut(u.out, win).map(lab).join('、')}` : u.out.length ? (u.out.every((h) => ZHI.indexOf(h.zhi) < ZHI.indexOf((win ?? '辰')[0]) && ZHI.indexOf(h.zhi) >= 3 /* 清早（卯时起）才说赶早，半夜的不算 */) ? `，最好赶早：${byClock(u.out).map(lab).join('、')}` /* 第九轮 S4（v6-T3）：时段外能用的都在清早，说「赶早」，不让「没有好时辰」紧挨「大吉」 */ : `；能用的只在时段外：${byClock(u.out).map(lab).join('、')}`) : '；这段时间的时辰都不太好，日子定了的挑凶得轻的，能改的另挑一天';
  return `${span}没有好时辰${way}`;
} // 第八轮第二轮 z2、R-YXJ-2D0-009 两种说法也认
/**
 * 开席一行（第五轮 A-48）：午宴（午、未时）或晚宴（酉、戌时）那几个时辰全标凶时，不能只说「落在不凶的时辰」（等于说办不了）：
 * 说清开席古书没有另外的忌，按习惯开席也可以。
 */
export function banquetLine(hours?: Pick<ZiliaoHour, 'zhi' | 'verdict'>[]): string {
  const allBad = (zs: string) => { const hs = (hours ?? []).filter((h) => zs.includes(h.zhi)); return hs.length > 0 && hs.every((h) => /凶/.test(h.verdict)); };
  const slot = [allBad('午未') && '午宴（11–15 点）', allBad('酉戌') && '晚宴（17–21 点）'].filter(Boolean);
  return slot.length ? `开席不择时：这天${slot.join('、')}的时辰都标凶，古书对开席没有另外的忌，按习惯的时间开席就行；介意的另挑一天` /* 第九轮 S3（v7-T3）：不叫家里人「请师傅再看」 */ : BANQUET_LINE;
}

/** 第八轮 X7-2（x19）：满月酒、百日宴白天拜神的好时辰（开席不择时，拜神照挑），接在开席那句后面。剃头有自己的宜忌，去「剃胎头」看，这里不提：同一天可能正写着不宜剃头（盲审 t13m）。 */
export function babyDayHours(hours?: (Pick<ZiliaoHour, 'zhi' | 'verdict' | 'range'> & Partial<Pick<ZiliaoHour, 'bad' | 'notes'>>)[], ban?: Set<string>, win?: string): string {
  if (!hours?.length) return '';
  const b = bestHours(hours, ban, win);
  if (b.fallback || !b.hours.length) return '';
  // 第九轮 S4（x19-B2）：「白天剃头挑…戌时（晚上）」自相矛盾——白天的先说，晚上的另说「晚上的话」
  const hs = byClock(b.hours).slice(0, 2);
  const eve = hs.filter((h) => '戌亥'.includes(h.zhi));
  const day = hs.filter((h) => !eve.includes(h));
  return `；${eve.length ? '' : '白天'}拜神${day.length ? `挑${day.map((h) => hourLabel(h)).join('、')}` : ''}${eve.length ? `${day.length ? '；晚上的话' : '挑'}${eve.map((h) => hourLabel(h)).join('、')}` : ''}`;
}
/**
 * 选日子详情里「留意：……」那几条（第六轮根因④：分享文字、分享图与详情取同一份，不再另拼一份漏掉只提醒的项）。
 * 不含结论下面单列的交节、节令两句（late、jieLing 另取）。raw：服务器原文（分享链接按它取短码）；text：详情上的白话。
 */
/** 往亡、归忌那一句的开头（L-11 后归忌写「忌回家的日子」「忌搬家的日子」）。 */
const WG_HEAD = /^这天是(往亡|气往亡|归忌|忌回家的日子|忌搬家的日子)/;
// wang：已填过世的人的生日（第六轮回归新发现 2：已填仍写「填了过世的人的生日会自动算进去」）
export function detailCautions(j: AlmanacJudgedData, ev: string, shan?: string, wang = false): { raw: string; text: string }[] {
  // 第四轮 F-13：大人理发借的是小孩剃头的名单，理由里说明；F-65：「求嗣」说成「求子」
  const borrow = (t: string) => (ev === 'titou' && /小儿剃头/.test(t) ? `${t}（古书只有小孩剃头的名单，大人理发借来看）` : ev === 'qiusi' ? t.replace(/求嗣/g, '求子') : t);
  const jieLing = jieLingOf(j.cautions);
  const nd = noDownFix(j);
  return j.cautions
    .filter((c) => !isInternal(c))
    .filter((c) => (ev === 'titai' ? titaiNoteShown(c, j) : true))
    .filter((c) => !c.startsWith('只按新')) // 只按一方算：已写在结论下面
    // 第七轮 k14：太岁冲新人已按「今年太岁冲新娘的生肖，降一等」说过，《选择求真》「太岁冲命最凶」这句不再另说一遍
    .filter((c) => { const m = /^\S年太岁冲(女方|男方)本命\S\S：《选择求真》称太岁冲命最凶$/.exec(c); return !(m && j.zonghe?.why.some((w) => w.includes(`太岁冲${m[1] === '女方' ? '新娘' : '新郎'}的生肖`) && /降一等$/.test(w))); })
    .filter((c) => c !== jieLing && !LATE.test(c)) // 第五轮 F-01、F-02：已放在结论下面
    .filter((c) => ev === 'jiaqu' || c !== '黑道日') // 《玉匣记》口诀的「黑道」只在婚嫁给化解办法，其余事不再说（第三轮 A-01）
    .filter((c) => !c.startsWith('女命行嫁大利月出《玉匣记》')) // 每天都一样，收进上面婚嫁的折叠里说一次（第三轮 F-32）
    // 第三轮 F-23；第九轮 S3（v12-T1）：门朝东南不算东门（「东偏南」才算），只比主方向
    .filter((c) => { const mm = /^(春|夏|秋|冬)不作(\S)门$/.exec(c); return !(mm && shan && menXiang(shan).dir.replace(/偏.$/, '') !== mm[2]); })
    // 第五轮 A-42：农历十五已有「两说」一句，《鳌头》只犯十五的那句不再另说
    .filter((c, _i, all) => !(c === '《鳌头通书》卷三剃头篇忌丙丁、建破、十五' && all.some((x) => x.startsWith('农历十五两说') && (ev !== 'titai' || titaiNoteShown(x, j))) && aotouTitou(c, j) === '这天是农历十五，《鳌头通书》剃头篇说不宜剃头'))
    .filter((c) => aotouTitou(c, j) !== '') // 第八轮三 H2：只犯丁日的，丁日那句已合进「忌丁火日」
    // 回归新发现 2：已经是凶、降不下去的，不说「已降一等」（和「为什么」里「不再往下降」一致）
    // fix16 D-22：填了过世的人的生日不再挂「过世的人属×的，安葬降一等」假设句；没填但已说冲主祭的人的，不再重复孝子那半句
    .map((c) => ({ raw: c, text: zangSay(borrow(plainCaution(aotouTitou(c, j))), wang, !!j.zonghe?.xz?.notes.some((n) => /冲祭主本命/.test(n))) }))
    // 第二次回归 F 新 2：和结论、「为什么」、一览同一个说法（plain.ts noDownFix）
    .map((c) => ({ ...c, text: minnanPlain(nd(c.text)) }))
    // 吉时里有和这天相冲的，下面时辰表标凶：说清听哪个（盲审四 v09m-4）
    .map((c) => ((z) => (z && /逐日大殓吉时：/.test(c.raw) && c.raw.split('逐日大殓吉时：')[1].includes(z) ? { ...c, text: `${c.text}；${z}时和这天相冲，这里不取` } : c))(chongZhi(j.ganzhi)))
    // 名目看不懂，凶的那天又写「尤宜」，像和结论打架（盲审四 v11m）
    .map((c) => (c.raw.startsWith('发攒棺厝鸣吠对日') ? { ...c, text: `《鳌头通书》说这天开坟起骨、移棺合适${isGood(j) ? '' : '；合起来算，照上面的等级'}` } : c))
    // 第四轮 F-08：往亡、归忌（搬家、出行最怕）排在留意的最前
    .sort((a, b) => Number(!WG_HEAD.test(a.text)) - Number(!WG_HEAD.test(b.text)));
}
/** 交节那一句（结论下面、分享同一句，第七轮 J13、第八轮 S3②）：凶日不说「只有 X 以后能用」，说成交节前的不算、交节后也只是相对好一点。 */
export const lateSay = (late: string, tier: string) => (/凶/.test(tier) ? late.replace(/^只有([^：]*?北京时间[^：]*?) ?以后能用：那时才交/, (_m, c: string) => `这天${clockGap(c)}才交`).replace(/^只有[^：]+能用：/, '').replace(/里能用的只有/, '里相对好一点的只有') : late);
/**
 * 第八轮 R10（u2、w4、w6、z9）：服务器那句已写成「过世的人属×的差一些」，plain.ts 的 zangChongSay 只认「降一等」，假设句去不掉；
 * 这里「降一等」「差一些」两种都认（plain.ts 归说法组，不动）。
 */
const zangSay = (s: string, wang: boolean, zhuji: boolean) => {
  const t = zangChongSay(s, wang || !zhuji, zhuji);
  if (t !== s) return t;
  // 第九轮回归（n3-RT3）：没填过世的人（也没说冲主祭的人）的，和选日子详情同样不出假设句
  return wang || !zhuji ? s.replace(/^这天冲(属.)的人：过世的人属.的，?(?:安葬|出殡)?差一些[^；]*；/, '这天冲$1的人：') : zhuji ? s.replace(/^(这天冲属.的人：过世的人属.的，?(?:安葬|出殡)?差一些[^；]*)；属.的子女当天留意即可$/, '$1') : s;
};
/** 第八轮 T6.2：六十女逢某日半吉／凶那句，选日子、分享说白话，名目（冲夫宫、犯破碎）不外露（日课单另由 ProView 合并）。 */
export const minnanPlain = (t: string) => t.replace(/^按闽台通书的说法（《剋择讲义》引），(\S\S)年生的女方逢\S日「(凶|半吉)」（名目：[^）]*）/, (_m, gz: string, g: string) => `按闽台通书看女方的出生年（${gz}年生），这天只算${g === '凶' ? '「凶」' : '半吉'}`);
/** 能用的时辰那一句（结论下面单列；1.27.0 起不限交节当天，见 almanacShared LATE_RE）。 */
const LATE = LATE_RE;
/** 按服务器原文认短码（与 rank.ts dayTags 同一认法）。 */
const CODE_OF: [RegExp, string][] = [
  [/^归忌日：《协纪》《象吉通书》/, 'gb'], [/^往亡日：\S*均忌嫁娶/, 'wj'], [/^往亡日：《协纪辨方书》说忌求医/, 'wq'], [/^气往亡日：/, 'qw'], [/^民间习俗：(除夕|大年初一)一般不出殡/, 'sx'], [/^民间习俗：彭祖百忌「辰不哭泣」.*介意的另挑一天/, 'cn1'], [/^民间习俗：彭祖百忌「辰不哭泣」/, 'cn'], [/^民间习俗：(?:旧说大年初一忌看病|俗说大年初一不看病)/, 'cy'], [/^寅日：彭祖百忌.*介意的另挑一天/, 'yr1'], [/^寅日：彭祖百忌/, 'yr'],
  [/^归忌日：《剋择讲义》列为嫁娶忌|^《剋择讲义》：归忌日：这部书列为嫁娶俗忌/, 'gm'] /* 1.40.0（D-0035 F01 ①）婚嫁归忌回到只提醒 */, [/^归忌日/, 'gj'], [/^往亡日/, 'wg'], [/^民间习俗：七月十五/, 'zy'], [/^民间习俗：农历七月/, 'gy'], [/^民间习俗：正月初一（春节）多数人放假/, 'c1a'], [/^民间习俗：正月初一/, 'c1'], [/^民间习俗：正月初三/, 'cg'], [/^民间习俗：正月十五元宵/, 'yx'], [/^民间习俗：清明/, 'qm'], [/^民间习俗：除夕多数人放假/, 'cx1'], [/^民间习俗：除夕/, 'cx'],
  [/《剋择讲义》列为(大忌|嫁娶忌)|女逢\S日凶——.*闽台通书口径/, 'mt'],
];
/** 一条「要留意」：code 是链接里的短码（空＝不进链接，如家里人的提醒），text 是分享文字、图上的那一句。 */
/** xz：来自「和你家的配合」那几条（详情在配合栏里说，不算进「还有 N 条旧俗讲究」，第八轮 S6）。 */
export interface HeedItem { code: string; text: string; xz?: boolean }

/**
 * 分享里不写家里人的出生年细节（D-0023 第 25 点，P-05：「爸爸出生年的禄日」→「和我家很合」）：
 * 和家里人生年、房子朝向的配合只写是哪一类，不写是谁、属什么。
 */
const XZ_SHORT: [RegExp, string | ((m: RegExpExecArray) => string)][] = [
  [/天克地冲/, '正面相冲'], [/^日支\S冲/, '相冲'], [/^日支\S刑/, '相刑'], [/羊刃/, '羊刃日'], [/天罡四煞/, '小有不利（四煞日）'], [/旬空/, '空亡日'], [/^月建\S冲本命/, '这个月相冲'], [/^天比地冲/, '天比地冲'],
  [/^(?:不动工只提醒：)?房子坐向（\S+山）今年逢(.+?)(?:：.*)?$/, (m) => (/^年克山家/.test(m[1]) ? '房子朝向今年被年份五行所克' : `房子朝向今年逢${m[1].replace(/（.*$/, '')}`)], // 第六轮 A-36：「年运克」读不懂
  [/^(?:不动工只提醒：)?今年五黄飞到房子坐向/, '房子朝向今年逢五黄'], [/^房子坐向（\S+山）本月逢月三煞/, '房子朝向这个月犯三煞'],
  [/^(本月月建|当日)\S日?冲房子坐向|^只提醒：当日\S日冲房子坐向/, '和房子朝向相冲'], [/^消灭日/, '消灭日'],
];
export const xzShort = (x: string, grave = false) => {
  for (const [re, f] of XZ_SHORT) {
    const m = re.exec(x);
    if (m) { const t = typeof f === 'string' ? f : f(m); return grave ? t.replace('房子朝向', FEN_ZUO) : t; }
  }
  return '';
};
/** 婚嫁的降等写短（第六轮 E-06、E-37）；对谁不利不写（r14h-1）。 */
const hunShort = (w: string) =>
  w
    .replace(/^这个月（[^）]*）对\S+?不利.*$/, MONTH_OFF)
    .replace(/^.*是属.(新郎|新娘)的婚凶年.*$/, '$1婚凶年')
    .replace(/^.*太岁冲(新郎|新娘)的生肖.*$/, '今年太岁冲$1')
    .replace(/^这天与(新郎|新娘)的生肖相害.*$/, '这天和$1生肖相害');

/**
 * 升降一句（第六轮 E-06：先说几部书合看是几等，再写升、再写降，最后给结论；E-26：降等的每一条都在，不被截掉）。
 * 「已是上吉，不再往上升」不算升降，不写。家里的配合只写「和我家很合」「和我家的配合：羊刃日」（P-05）。
 */
/**
 * 「没有能用的时辰，最多只算平」的说法（第六轮回归新发现 6：同一张图上三种说法）：交节当天写「这天交节，前后都没有能用的时辰」，
 * 别的日子写「这件事一般办的时段里没有能用的时辰」。升降一句、印章小字、「要留意」都用这一句。
 */
export function noHourSay(j: Pick<AlmanacJudgedData, 'cautions' | 'zonghe'>): string {
  if (!j.zonghe?.why.some((w) => /^(交节当天没有能用的时辰|这件事的时段里没有能用的时辰)/.test(w))) return '';
  return j.cautions.some((c) => /^这天没有能用的时辰：.*才交/.test(c)) || j.zonghe.why.some((w) => w.startsWith('交节当天')) ? '这天交节，前后都没有能用的时辰' : HEED_CODE.D;
}
/** 和坟背靠的方向、房子朝向有关的（不是「和谁的配合」）。 */
const PLACE_KIND = /朝向|坐山|^消灭日/;
/** 同一处说了几件（「坟背靠的方向（坐山）今年逢岁破、坟背靠的方向（坐山）今年逢坐三煞」）只说一次开头。 */
// 第二次回归 s4 新发现 2：「房子朝向今年逢岁破、房子朝向今年逢坐三煞」也只说一次「房子朝向」
// 第三次回归 t2 附带：「坟背靠的方向（坐山）这个月犯三煞、和坟背靠的方向（坐山）相冲」→「……犯三煞、和它相冲」（房子朝向同）；以这一处开头的排前面
const PLACE_HEAD = /坟背靠的方向（坐山）|房子朝向|店门朝向/;
const foldKinds = (ks0: string[]) => {
  const p = PLACE_HEAD.exec(ks0.join('、'))?.[0];
  if (!p) return ks0.join('、');
  const head = ks0.filter((k) => k.startsWith(p));
  // 第九轮 S3（x6-T2、z4-T3）：不说「和它相冲」，说「这天又和朝向（坐山）相冲」；开头那一处仍只说一次
  const short = p.startsWith('坟') ? '坐山' : '朝向';
  const rest = ks0.filter((k) => !k.startsWith(p));
  if (!head.length) return rest.join('、');
  return head.map((k, i) => (i ? k.slice(p.length) : k)).join('、') + rest.map((k) => (/^和/.test(k) ? `，这天又${k.replace(p, short)}` : `、${k}`)).join('');
};
/**
 * 相合那一步说是哪一类（第八轮 S2，z1）：六合、三合和详情同词；贵人、禄是出生年的细节，照 D-0023 第 25 点（P-05）仍说「和我很合」。
 * 不写是谁、属什么（P-05），一个人用时写称呼，一家人写「家里人」。
 */
function goodKinds(xs: string[], jw: string, o: { single?: boolean; owners?: Record<string, string>; grave?: boolean }): string {
  const who = o.single || /^(新人|孩子|过世的人|主祭的人)$/.test(jw) ? jw : '家里人';
  // 第十轮 v12-B4：页面点了名的（和小林六合），分享也点名，不说「家里人」；认不出是谁的照旧
  const at = (x: string) => { const n = who === '家里人' ? o.owners?.[/本命(\S)(?:六合|三合)/.exec(x)?.[1] ?? ''] : ''; return !n || /^(你们俩|我们俩|家里人|新人)$/.test(n) ? who : n === '你' ? '我' : n; };
  const ks = [...new Set(xs.map((x) => (/贵人|禄/.test(x) ? `和${jw}很合` /* D-0023 第 25 点（P-05）：贵人、禄日是出生年的细节，分享不写 */ : /六合/.test(x) ? `和${at(x)}的生肖六合` : /三合/.test(x) ? `和${at(x)}的生肖三合` : plainXz(x, o.single, o.grave, o.owners).replace(/^这天/, '').replace(/（[^（）]*）$/, ''))))];
  // 第九轮 S3（z4-T2、z6-T6、x17-T4）：已说「和家里人的生肖六合／三合」的，「和爸妈家很合」同义，不再说
  return ks.filter((k) => !(k === `和${jw}很合` && ks.some((y) => /的生肖(六合|三合)$/.test(y)))).join('、');
}
/** 相合的几条是不是都落在同一位新人身上：是就给「新郎」「新娘」，两位都有、认不出的给空。 */
export function niceWith(xs: string[], c: { groom?: string; bride?: string; groomGz?: string; brideGz?: string }): string {
  const of = (k: string) => [[c.groomGz ?? c.groom, '新郎'], [c.brideGz ?? c.bride, '新娘']].filter(([gz]) => gz?.includes(k)).map(([, n]) => n);
  const ns = xs.map((x) => of(/本命(\S)/.exec(x)?.[1] ?? '?'));
  return ns.length && ns.every((n) => n.length === 1 && n[0] === ns[0][0]) ? ns[0][0]! : '';
}
/**
 * 升降一句（第八轮 T1、S2：不再「几部书本来算 X；升成 Y；降成 Z」逐级算账——等级第一行已说，这里只说好在哪、差在哪，结果说一次）：
 * 好的「有我出生年的「贵人」，所以更好」；坏的说碰上了什么，最后「所以差一些」（凶、大凶说「所以不宜」）；一好一坏按最终比「不看家里的情况」那一等说（第九轮 S1）。
 * 按家里情况升降过的，末尾补「不看家里的情况时是「X」」——和落地页（链接 v0）、免费看那天同一个数（S2，z4、k1）。
 */
export function tierLine(j: AlmanacJudgedData, o: { single?: boolean; owners?: Record<string, string>; jiaWord?: string; grave?: boolean } = {}): string {
  const z = j.zonghe;
  if (!z) return '';
  const jw = o.jiaWord ?? '我家';
  // 第九轮回归（k11-B3、k14-B1）：分享拿掉了天嗣（noTianSi），升降仍按原来的一步步算（不然升了一等却只剩「所以差一些」），只是天嗣那半句不说
  const j0 = TIANSI_ORIG.get(j) ?? j;
  const t = tierTrace(j0, { ...o, jiaWord: jw });
  const ups: string[] = [];
  const downs: string[] = [];
  // 第六轮回归新发现 1、3：坟的坐山、房子朝向不说成「和我家的配合」，人的才说「和谁的配合」
  const xzKinds = (l: string[]) => {
    const kOf = (x: string) => xzShort(x, o.grave) || plainXz(x, o.single, o.grave, o.owners);
    const ks = [...new Set(l.map(kOf))];
    const place = ks.filter((k) => PLACE_KIND.test(k));
    const person = ks.filter((k) => !place.includes(k));
    // fix16 B2-09（r2·x1）：「空亡」朋友看不懂，带半句白话（和详情 plain 同一说法）；第八轮 T1：说成一句人话（「这天是我出生年的空亡日」），不说「和我的配合：」
    const who = o.single || /^(新人|孩子|过世的人|主祭的人)$/.test(jw) ? jw : '家里人';
    const own: Record<string, (w: string) => string> = { 空亡日: (w) => `这天是${w}出生年的空亡日（老书算小不利）` /* 和详情那句同一说法（plainXz） */, '小有不利（四煞日）': (w) => `这天是${w}的四煞日`, 羊刃日: (w) => `这天是${w}的羊刃日`, 正面相冲: (w) => `这天和${w}正面相冲`, 相冲: (w) => `这天和${w}的生肖相冲`, 相刑: (w) => `这天和${w}的生肖相刑`, 这个月相冲: (w) => `这个月和${w}的生肖相冲` };
    // D-0037 Q8 a（创始人 2026-12-19）：不利的点名是谁（「这天是爸爸出生年的空亡日」），好的仍写「和我家很合」
    const mine = l.flatMap((x) => (own[kOf(x)] ? [own[kOf(x)](who === '家里人' ? personOf(x, o.owners) || who : who)] : []));
    const rest = person.filter((k) => !own[k]);
    return [...new Set(mine), rest.length ? `和${jw}的配合：${rest.join('、')}` : '', foldKinds(place)].filter(Boolean).join('；');
  };
  const noHour = noHourSay(j);
  // 往亡、归忌这天相合不升等（server WANG_NO_UP）：不另说「不升等（降的那一等不被相合抵掉）」，在往亡那条后面说一句「和我很合也抵不掉」（T1.2）
  let noUp = false;
  let back = '';
  const wgs: string[] = [];
  let cutTs = false;
  for (const s0 of t.steps) {
    const s = j0 === j ? s0 : s0.split('；').filter((p) => !TIANSI.test(p)).join('；');
    if (s !== s0) cutTs = true;
    if (!s) continue;
    if (/不再往上升/.test(s)) continue;
    if (/不升等（降的那一等不被相合抵掉）$/.test(s)) { noUp = true; continue; }
    if (/^和.+?很合：.*，升一等成「.+?」$/.test(s)) { ups.push(goodKinds(z.xz?.good ?? [], jw, o)); continue; }
    if (/不升等$/.test(s)) continue; // 相合不升等那步没有升降（第十一轮回归 h1）
    // 第六轮 A-10：tierTrace 把「本是上吉、相合也升不上去」并进了降等那一句，去掉那半句
    const why = s.replace(/^几部书合看本是「.+?」，和.+?很合（.*?）也升不上去；又因/, '').replace(/，(升|降)一等成「.+?」$/, '').replace(/（已经是.+?，不再往下降）$/, '').replace(/，所以最多只算「.+?」$/, '');
    if (/^(交节当天没有能用的时辰|这件事一般办的时段里没有能用的时辰)/.test(why)) { downs.push(noHour || why.replace(/（.*$|，.*$/, '')); continue; }
    // 第八轮 T7.4：几条旧讲究的名目（地贼、朱雀中、入宅周堂……）分享里不列，详情里看
    const text = [jw, '坟山'].some((w) => why.startsWith(`和${w}的配合：`)) ? xzKinds([...(z.xz?.veto.length ? z.xz.veto : z.xz?.minor ?? [])]) : /^另有 \d+ 条旧书讲究说这天不宜/.test(why) ? '还有几条旧讲究说这天不太好' : why.split('；').map(hunShort).join('、');
    const wg = /^逢(往亡|气往亡|归忌)/.test(why);
    // fix16 B3-11（x2）：出行逢归忌的，复制文字也说回程另挑（页面「要留意」已有）
    if (/^逢归忌（/.test(why) && !/搬家|般移|入宅|移徙/.test(why)) back = '；回老家、回程的另挑日子';
    if (why === '逢杨公忌' && downs.some((x) => x.includes('杨公忌'))) continue; // 《剋择讲义》那条已点名杨公忌，不说第二遍
    (wg ? wgs : downs).push(text);
  }
  if (!ups.length && !downs.length && !wgs.length) return '';
  // 第九轮 S1（k22-R4、x10-T1）：往亡、归忌排最前，相合抵不掉不算账，说「和我很合，可这天逢……」；其余接「这天又……」
  if (wgs.length) downs.unshift(`${noUp ? `和${jw}很合，可这天` : ''}${wgs.join('、')}`), downs.splice(1, downs.length, ...downs.slice(1).map((d) => d.replace(/^这天(?!又)/, '这天又')));
  const up = ups.join('、');
  const dn = downs.join('；');
  const both = !!up && !!dn;
  const v0 = t.exact && z.xz ? tierTrace({ ...j0, zonghe: { ...j0.zonghe!, xz: undefined } }).final : '';
  // 第九轮 S1（k1-B2、k11-B3、k14-B1、y2-T3）：收尾按最终结论和末尾「不看……时是」那一等比（没有那一等时和几部书合看比），不再升了还说「好坏相抵」「所以差一些」；凶、大凶直说不宜
  const ref = v0 && v0 !== z.tier ? v0 : t.base;
  const cmp = TIER_ORDER_S.indexOf(z.tier) - TIER_ORDER_S.indexOf(ref);
  // x10-B2：出行只因归忌降等的，出发可以、回程另挑（不说「所以不宜」）
  const onlyBack = !!back && downs.length === 1 && !up;
  // 拿掉了天嗣那一步、剩下只有一边的：照最终比参照那一等说（升了说更好，没变不说结果）
  const end = onlyBack ? '出发可以' : /凶/.test(z.tier) ? '所以不宜' : !both ? (cutTs ? (cmp < 0 ? '所以更好' : cmp > 0 ? '所以差一些' : '') : up ? '所以更好' : '所以差一些') : cmp < 0 ? '总的还是好一些' : cmp > 0 ? '所以差一些' : '好坏相抵';
  if (onlyBack) back = '，回老家、回程的另挑日子';
  const line = (both ? `${up}，但${dn}，${end}` : up ? `${up}，${end}` : `${dn}，${end}`).replace(/，$/, '');
  // 「不看……时是」和落地页 snapMove 同一说法：丧事说过世的人和坟，孩子的事说孩子的生肖
  const fen = [...(z.xz?.veto ?? []), ...(z.xz?.minor ?? []), ...(z.xz?.good ?? [])].some((x) => /山）|坐山|坐向/.test(x));
  const without = o.grave || z.xz?.cls === '葬事' ? (fen ? '过世的人和坟背靠的方向' : '过世的人的出生年') : jw === '孩子' ? '孩子的生肖' : '家里的情况';
  return oneVoice(`${mildHun(line)}${v0 && v0 !== z.tier ? `；不看${without}时是「${v0}」` : ''}${back}`);
}
const TIER_ORDER_S = ['上吉', '次吉', '平', '凶', '大凶'];
/** D-0037 Q8 a：服务器「我家」条目（冲、刑、空亡、羊刃、四煞）是按谁的出生年——取称呼（分享人口吻，你→我）；两人同属或认不出的给空。 */
export const personOf = (x: string, owners: Record<string, string> = {}) => {
  const m = /本命(\S)$|(\S)命与日柱|（(\S)命[刃忌]|（\S(\S)旬空/.exec(x);
  const k = m ? m.slice(1).find(Boolean) ?? '' : '';
  const n = (k && owners[k]) || (/羊刃/.test(x) ? owners.事主 ?? '' : '');
  return !n || /^(你们俩|我们俩|家里人|新人)$/.test(n) ? '' : n === '你' ? '我' : n;
};

/** 给家里人看的几句理由：好日子只说好的，坏日子只说坏的（AI 用户 u4、n1、n2：分享图上全是吓人的话）。 */
/** jiaWord：「和你家很合」里的「你家」换成分享人的口吻（第五轮 E-03：「我家」「张哥家」、孩子的称呼）。 */
export function shareReasons(j: AlmanacJudgedData, owners?: Record<string, string>, single?: boolean, jiaWord?: string, grave?: boolean): string[] {
  const ok = isGood(j);
  const z = j.zonghe ? plainZonghe(j.zonghe) : null;
  // 玉匣记判不宜时不再列它的「名单里」好话，免得「只有玉匣记说不宜」又「在玉匣记名单里」（AI 用户 u4、n1、n5）
  // 「大利月」不当好处说（第三轮 F-32）
  const yxj = (ok ? (j.level === '忌' ? [] : j.reasons.filter((r) => !isDaliyue(r))) : j.ji.filter((x) => !x.includes('不在《') && !((x === '月忌日' || x === '杨公忌日') && !!j.zonghe?.why.some((w) => w.startsWith(`${x}：`))) /* 第八轮 S3①（n2、n4）：月忌、杨公忌对这件事只提醒的，和详情（softJi）一样不当不宜的理由 */)).map(plainYxj);
  // 第四轮 E-02、第六轮 E-06：升等、降等（含和家里不合）合成一句，紧跟几部书怎么说
  const line0 = tierLine(j, { single, owners, jiaWord, grave });
  // 第十轮 p12-6：行嫁月压低的，和页面结论一样说清是老讲究（decisive.ts leadReason）
  const line = !ok && !grave ? line0.replace(MONTH_OFF, '$&（老讲究，不讲究的照常办）') : line0;
  // 「三年内升官」这类话不进分享（第四轮 E-26：给宝宝剃胎头的分享写「升官」）；第六轮 E-31：「排序参考」只给自己看
  // fix15 T2：升降一句已说的（「这天冲新娘的生肖（属牛）」），理由里不再单列一行「……，不宜」
  // 第十二轮回归 j1-8：《剋择讲义》那句在「为什么」里已去掉句尾（plainZonghe），升降一句说过的也不再单列一行
  // 第八轮 T1.3（x7）：升降一句写短了（「这个月对新娘的父母稍有不利」），按同一写法比；「没有能用的时辰」一句也只说一次（S 批附带发现）
  // 第九轮 S3（x6-B2）：「按女方生肖，八月出嫁对新娘本人不利」和升降一句「这个月对新娘稍有不利」同一件；（w6-R5）星宿说过的「值日的虚宿，老说法不吉」不再说
  const lineN = line.replace(/这天又/g, '这天'); // 第九轮 S1：往亡在前时其余写「这天又……」，比对时还原
  // 第十轮复测 z7-N3：升降一句已说「对男方的事业不太顺」的，「命正冲天官」是同一条
  const said = (x: string) => !!line && (lineN.includes(mildHun(mingSay(x)).replace(/，(?:不宜|降一等)$/, '')) /* 已经换成缓的说法，按缓的比 */ || ((m) => !!m && lineN.includes(`${m[1]}宿值日`))(/^值日的(\S)宿，老说法不吉$/.exec(x)) || lineN.includes(x) || say(lineN).includes(say(x)) || (/^另有 \d+ 条旧书讲究说这天不宜/.test(x) ? /还有几条旧讲究/.test(lineN) : /，(不宜|降一等)$/.test(x) ? ((y) => lineN.includes(y) || lineN.includes(hunShort(y)) || say(lineN).includes(say(y)))(x.replace(/，(不宜|降一等)$/, '')) : /^(这件事的时段里|交节当天)没有能用的时辰/.test(x) ? /没有能用的时辰/.test(line) : /^(《剋择讲义》|老通书说这天逢|这天有[日月]\S*食)/.test(x) /* 第二十轮 M1：已改成短白话 */ && (lineN.includes(x) || say(lineN).includes(say(x)) || ((ns) => !!ns && ns.every((n) => lineN.includes(n)))(x.match(/「[^」]+」/g)) /* 升降一句里几条连说成「又逢「天火日」」，按名目认 */)));
  return [z?.summary, line, ...(z ? (ok ? z.good : z.bad).filter((x) => !said(x)) : []), ...yxj.filter((x) => !said(x))]
    .filter((x): x is string => !!x && !x.startsWith('排序参考') && !/^当天值日的九星「\S+」是吉星/.test(x) /* 第十一轮 r38-6：朋友看图没处问「煞贡」是什么 */)
    .filter((x) => ok || !line || !/^值日的\S宿，老说法不吉$/.test(x)) // 第十轮 p12-6：页面「不利」没列、收在「另外几条」里的星宿，不拿来当分享的理由
    .map((x) =>
      x
        .replace(/。古书说(做大事碰上它，)?三年内[^；。]*$/, '')
        // 第五轮 E-31：和详情页一样说「黄道日」
        .replace(/^这天是黄道吉日$/, '这天是黄道日'), // 旧缓存的说法
    )
    .map(mildHun);
}

/** 分享与详情同一份「要留意」（第六轮根因④）：交节、节令、详情「留意」各条、家里人的提醒（去掉出生年细节）、和新人相刑破害、说不宜的书。 */
/** fam：分享里怎么称呼家里的人（一个人用时是「我」，为孩子办是「孩子」，第六轮回归新发现 5）。 */
export interface HeedOpts { ev?: string; jiaWord?: string; shan?: string; owners?: Record<string, string>; single?: boolean; grave?: boolean; couple?: { bride?: string; groom?: string }; xph?: string[]; fam?: string }
/** 详情「留意」的一条（服务器原文 raw）是不是升降一句（why）已说过的降等原因：归忌、往亡、气往亡、妨翁姑／父母、刑新人（第三次回归 t2 新发现 2、3）。 */
export function saidInTier(raw: string, why: string[]): boolean {
  const t = why.join('\n');
  const wg = /^(气往亡|往亡|归忌)日/.exec(raw)?.[1];
  if (wg) return new RegExp(wg === '往亡' ? '(^|[^气])往亡' : wg).test(t);
  const fang = /^\S+月妨(翁姑|父母)/.exec(raw)?.[1];
  if (fang) return t.includes(MONTH_OFF) || new RegExp(`这个月(（[^）]*）)?对${fang === '翁姑' ? '公婆' : '新娘的父母'}`).test(t); // 分享写短（这个月对公婆），详情、日课单照服务器原文（这个月（节气月十二月）对公婆）
  const xing = /^\S日与(女方|男方)本命（属(.)）相刑/.exec(raw);
  return !!xing && t.includes(`刑${xing[1] === '女方' ? '新娘' : '新郎'}的生肖（属${xing[2]}）`);
}
/** 婚嫁的妨翁姑／父母、刑新人：服务器降等理由（zonghe.why）已列了的，详情、日课单的「留意」不再说一遍（第三次回归 t2 附带：和分享同一口径）。归忌、往亡另有规矩（wgFirst），不在这里。 */
export const hunSaid = (raw: string, why: string[]) => !/^(气往亡|往亡|归忌)日/.test(raw) && saidInTier(raw, why);
/**
 * 收进「还有 N 条旧俗讲究」的一条（第八轮 S6、S3⑤：详情折叠和分享「另有 N 条」同一认法）：只提醒、不改等级的，加上闽台通书的说法（原句写「只作提醒」）；
 * 时辰不要选、整年一样的不算（各在别处说）。只认显示用的白话，不改判定（tipOnly 照旧）。
 */
export const isOldTip = (t: string) => (tipOnly(t) || /闽台通书/.test(t)) && !/时辰不要选\S时/.test(t) && !yearWide(t) && !/^送亲的人，/.test(t) /* 分享里冒号改成了逗号，整年一样的照样不算 */;
export function heedItems(j: AlmanacJudgedData, why: string[], o: HeedOpts = {}): HeedItem[] {
  const z = j.zonghe;
  const fam = o.fam ?? '家里人';
  const items: HeedItem[] = [];
  const late = j.cautions.find((c) => LATE.test(c));
  if (late) { const m = /^只有北京时间 ?(\d+):(\d{2}) ?以后能用/.exec(late); items.push({ code: m ? `J${m[1]}${m[2]}` : late.startsWith('这天没有能用的时辰') && /才交/.test(late) ? 'J' : late.includes('没有能用的时辰') ? 'D' : '', text: m ? ((only) => (only ? `这天${dayOnly(only).replace(/^\d/, ' $&')}（北京时间 ${m[1]}:${m[2]} 交节以后才算）` /* 只说「8:18 以后能用」，看的人以为整天都行（s07m-3） */ : heedFromCodes(`J${m[1]}${m[2]}`)[0]))(onlyHours(j)) : late.startsWith('这天没有能用的时辰') && /才交/.test(late) ? heedFromCodes('J')[0] : late.startsWith('这天没有能用的时辰') ? HEED_CODE.D /* fix15（u3 文字 4）：不再「时段里没有能用的时辰，这天没有能用的时辰」说两遍 */ : late.includes('没有能用的时辰') ? `${HEED_CODE.D}，${late.replace(/：.*$/, '')}` : late.replace(/：.*$/, '') }); }
  // 第八轮 S3②（x5）：凶日交节那一句和详情同一句（「交节以前的时辰仍属上个月，不推荐；交节以后……相对好一点的只有未时」），不再「只有 9 时 46 分以后能用」紧跟「凶」
  if (late && items[0] && /凶/.test(tierOf(j)) && /^只有[^：]*?北京时间/.test(late)) items[0] = { ...items[0], text: lateSay(late, tierOf(j)) };
  // 升降一句已写「没有能用的时辰」的，「要留意」不再说第二遍（链接短码照带，落地页没有升降那一句）
  if (items[0] && /没有能用的时辰/.test(items[0].text) && why.some((w) => w.includes(items[0].text.replace(/，.*$/, '')))) items[0] = { ...items[0], text: '' };
  // fix16 B2-06a：婚嫁按新人降等的几条，分享文字在升降一句里说了（不再写），短码带给落地页
  for (const w of z?.why ?? []) {
    const m = /^今年（.年）(?:太岁冲(新娘|新郎)的生肖|是属.的(新娘|新郎)\S+的年份).*，降一等$/.exec(w) ?? /^这天与(新娘|新郎)的生肖相害.*，降一等$/.exec(w);
    const f = /^这个月（[^）]*）对(公婆|新娘的父母|新郎|新娘自己)不利，降一等$/.exec(w);
    const z0 = noDownFix(j)(w) !== w ? '0' : '';
    if (m) items.push({ code: `${/太岁冲/.test(w) ? 't' : /相害/.test(w) ? 'h' : 'k'}${(m[1] ?? m[2]) === '新娘' ? 'b' : 'g'}${z0}`, text: '' });
    else if (f) items.push({ code: `f${['公婆', '新娘的父母', '新郎', '新娘自己'].indexOf(f[1]) + 1}${z0}`, text: '' });
  }
  // fix14 K12（x9）：节令、做七「照常办」改在分享第一行（文字）和印章（图）说，这里不再说第二遍
  for (const c of detailCautions(j, o.ev ?? '', o.shan, !!o.grave && o.jiaWord === '过世的人' /* 第八轮 R10-1（z9）：同冲煞一句 chongRule 的 dead */)) {
    if (/另见「[^」]+」$/.test(c.raw)) continue; // 第八轮 X4-10（z9-T8）：「祭灶另见「祭灶」」是给页面看的指路，分享出去没用
    // 第二次回归 s4 新发现 4、s2：「日冲属×」（安葬、上梁）并进冲煞一句（chongRule），这里不再说一遍
    if (CHONG_RULE.test(c.raw)) continue;
    const code0 = CODE_OF.find(([re]) => re.test(c.raw))?.[1] ?? '';
    // 第二次回归 F 新 2：已经是凶、降不下去的，链接带「没再降」的码，落地页不说「已降一等」
    const code = code0 && HEED_CODE[`${code0}0`] && noDownFix(j)(HEED_CODE[code0]) !== HEED_CODE[code0] ? `${code0}0` : code0;
    // 第三次回归 t2 新发现 2、3：升降一句已说了的降等原因（归忌、往亡、妨翁姑／父母、刑新人），「要留意」不再说第二遍；短码照带给落地页（落地页没有升降那一句）
    if (saidInTier(c.raw, why)) { if (code) items.push({ code, text: '' }); continue; }
    // 第六轮 E-36：「要留意：归忌：忌回家」两个冒号连着读不顺；认得的写成一句话
    items.push({ code, text: code ? nianSay(HEED_CODE[code]) : c.text.replace(/^(?!《[^》]+》：)([^：（]*)：/, '$1，') /* 第二十轮 L12：括号里的「名目：」不改 */ }); // 第十二轮回归 j1-8：「《剋择讲义》：」的冒号不改逗号
  }
  // 说不宜的书为什么不宜：开头和落地页照短码写的那句相同（「有 1 部古书说不宜（说可以的更多）」），后面补是哪部、为什么
  if (z?.no.length && isGood(j)) {
    const m = /^(?:只有(《[^》]+》)|\d+ 部书)说不宜(?:：([^；]*))?/.exec(bestCaution({ ...j, cautions: [] }, { owners: o.owners, single: o.single }));
    const head = heedFromCodes(`n${z.no.length}`)[0];
    // 第五轮 E-31（回归仍说两遍）：上面已写「只有《X》说不宜」的，这里只补原因；原因已在别的「要留意」里（如《鳌头》剃头篇）就不写。短码照带给落地页
    const named = why.some((w) => /说不宜/.test(w));
    const dup = !!m?.[1] && items.some((x) => x.text.includes(m[1]));
    // fix15 T25（w8）：「要留意：说不宜的原因：……」两个冒号连着，改成一句话
    // 第九轮 S3（v3-T3）：上面已点名「《玉匣记》说不宜」的，这里只说原因（「这天不在《玉匣记》列的吉日里」），不说第二遍「说不宜」
    items.push({ code: `n${z.no.length}`, text: named ? (m?.[2] && !dup ? (m[1] ? m[2].replace(/它/, m[1]) : `有书说不宜，因为${m[2]}`) :  '') : m?.[2] ? `${head}，${m[1] ? `${m[1]}说` : ''}${m[2]}` : head });
  }
  const noWork: string[] = [];
  // 家里人的提醒（详情「和你家的配合」里的「留意」）：太岁冲谁（整年的、页顶已说，第六轮 E-27）不进分享；其余只写是哪一类（P-05）
  for (const n of z?.xz?.notes ?? []) {
    if (/^太岁\S冲本命/.test(n)) continue;
    // 1.28.0：本命日一句和详情同一句
    if (/^本命日（/.test(n)) { items.push({ code: '', xz: true, text: plainXz(n, o.single, o.grave, o.owners) }); continue; }
    if (/^((年克山家|阴府太岁)(、阴府太岁)?：|房子坐向（\S+山）今年逢(年克|阴府))/.test(n)) {
      // 升降那一句已写「房子朝向今年逢年运克」的，不再说第二遍；
      // 第二次回归 s4 新发现 3：已因岁破、三煞等封顶「凶」的，年克、阴府那一等实际没有再降（server/zonghe.ts），不说「已按降一等算」
      if (!z?.xz?.veto.length && !why.some((w) => /(房子朝向|坐山）)今年(被年份五行所克|逢阴府)/.test(w))) items.push({ code: '', xz: true, text: `这一年${o.grave ? FEN_ZUO : '房子朝向'}稍有不利（各书说法不一），已按降一等算` });
      continue;
    }
    // 冲到不主事的家人、主祭的人（只提醒）：冲煞一句已点名（chongLine names），不再说一遍，也不误写成「房子朝向有些不利」
    if (/^只提醒：日支\S冲/.test(n)) continue;
    // 1.29.0（D-0025 第 10、11、3、16 点）：《剋择讲义》按过世的人、坐向的几条提醒，原句已是白话、已写只提醒，照写（不说成和家里人「一处小不合」）
    // 1.32.0（D-0028）：造葬坐山的几样提醒同样照写
    if (/^两说：/.test(n)) continue; // 第八轮 S5 复走（z11）：排法两说是纯说明（D-0031 S 类），分享不说
    if (/^(坐向专忌|坐向没定兼向|落枕空亡：|三刑：|回头贡杀：|寸土无光|真三杀|入地空亡|日克山家|年家(五黄|暗建)到坐山|坐山忌月|坐山另有|坐山所喜：|真禄马贵人到山向：|紫白到坐山)/.test(n)) { items.push({ code: '', xz: true, text: plainXz(stackedNotes(z).includes(n) ? tipSay(n) /* 算进等级了，不写「只提醒」 */ : n, o.single, o.grave, o.owners) }); continue; }
    // 天比地冲是同一个人的同一个冲（升降一句已写「相冲」），不再说成「一处小不合（只提醒）」（换资料复走 w8 爸妈家）
    if (/^天比地冲/.test(n) && [...(z?.xz?.veto ?? []), ...(z?.xz?.minor ?? [])].some((x) => /^日支\S冲/.test(x))) continue;
    const k = xzShort(n, o.grave);
    // fix16 B2-09（r2·x5）：「和家里人的配合有一处小不合（这个月相冲）」看不出冲谁——这个月冲谁的生肖直说（称呼＋属相，同 fix15 T25，不写生年）
    const yue = /^月建\S冲本命(\S)/.exec(n);
    const yueWho = yue ? (o.owners?.[yue[1]] && !/^(新人|我们俩|家里人)$/.test(o.owners[yue[1]]) ? o.owners[yue[1]] : fam === '家里人' ? '家里一位' : fam) : '';
    if (/^不动工只提醒|^只提醒：/.test(n)) noWork.push(k || '房子朝向有些不利');
    else if (yue) items.push({ code: '', xz: true, text: `这个月冲${yueWho}的生肖（属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'[ZHI.indexOf(yue[1])]}），只提醒` });
    else items.push({ code: '', xz: true, text: `和${fam}的配合有一处小不合（${k ? `${k}，` : ''}只提醒）` });
  }
  // 第二次回归 s4 新发现 2：岁破、坐三煞各带一遍「只搬进去、不动工就不受影响」→ 合成一句，尾巴只说一次（安床、安灶说「只安床」「只安灶」，同 pro.ts noWorkTail）
  if (noWork.length) items.push({ code: '', text: `${foldKinds([...new Set(noWork)])}，只${o.ev === 'anchuang' ? '安床' : o.ev === 'anzao' ? '安灶' : '搬进去'}、不动工就不受影响` });
  // 第六轮 E-24：和新人相刑、相破、相害（只提醒），列表上有，分享也要有；新人生肖在链接里，落地页照写
  for (const x of o.xph ?? []) {
    const m = /^和(新娘|新郎)（属.）相(刑|破|害)$/.exec(x);
    // fix15 T25（w8）：「和家里人相破」点名是谁（和冲煞一句「冲到妈妈（属龙）」同样写称呼和属相，不写生年）
    items.push({ xz: true /* 详情在配合栏下面单列，不算进旧俗讲究（第八轮 S6） */, code: m ? `x${m[1] === '新娘' ? 'b' : 'g'}${XPH_CODE[m[2]]}` : '', text: m ? `${x}（只提醒）` : `${x.replace(/^和你（/, `和${fam === '家里人' ? '我' : fam}（`)}${/只提醒）$/.test(x) ? '' : '（只提醒）' /* 第十轮回归 g1：括号里已说只提醒的不再补一段 */}` });
  }
  // fix16 B1-15：几条「时辰不要选」合成一句，放在第一条的位置
  const ban = hourBanSay(items.filter((x) => !x.code).map((x) => x.text));
  const bi = items.findIndex((x) => !x.code && HOUR_BAN.test(x.text));
  if (ban) items.splice(0, items.length, ...items.flatMap((x, i) => (i === bi ? [{ code: '', text: ban }] : !x.code && HOUR_BAN.test(x.text) ? [] : [x])));
  // 第九轮 S2：落地页没有升降、理由那几句，凶日带上几部书说不宜、月破、亥日；过世的人被冲也带（文字里升降一句已说，这里只给短码）
  if (z && /凶/.test(z.tier)) {
    if (z.no.length) items.push({ code: `B${Math.min(z.no.length, 9)}${Math.min(z.yes?.length ?? 0, 9)}`, text: '' });
    // 只带分享文字里说到的（升降一句、理由），落地页和文字同几条
    if (j.ji.some((x) => /^月破/.test(x)) && why.some((w) => w.includes('月破'))) items.push({ code: 'yp', text: '' });
    if (o.ev === 'jiaqu' && j.ji.some((x) => /亥不嫁娶/.test(x)) && why.some((w) => /亥日|亥不嫁娶/.test(w))) items.push({ code: 'hz', text: '' });
  }
  if ([...(z?.xz?.veto ?? []), ...(z?.xz?.minor ?? [])].some((x) => /冲亡命本命|^亡命.*天克地冲/.test(x))) items.push({ code: 'wc', text: '' });
  // 详情「留意」里按新人、家里人出生年写的干支（「女方的出生年（己卯）」「天干（己）」）不进分享（P-05）
  return items.map((x) => ({ ...x, text: heedPlain(x.text.replace(/（[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]?）/g, ''), o.grave) })).filter((x, i, all) => (x.text || x.code) && (!x.text || all.findIndex((y) => y.text === x.text) === i));
}
const HOUR_BAN = /时辰不要选(\S)时，否则(?:凑成|犯)「(.+?)」/;
/**
 * 第九轮 S3（m5-T3、k14-T3、x6-B2、v8-T3、v12-T1）：分享（文字、图）里几条老讲究说白话，名目（周堂排法、驿马、白虎大杀、箭刃、坐向专忌、兼向三煞）不外露；详情照旧。
 */
export const heedPlain = (t: string, grave = false) => {
  const place = grave ? '坟的坐向' : '房子朝向';
  return t
    .replace(/^农历\S+这天，按「周堂」的排法（[^）]*）正落在(\S+?)身上：\S+?忌(\S+?)（清代官修的书已不用周堂这个说法）$/, '周堂落在$1，老书说忌$2，清代官书已不用')
    .replace(/^这天会让男方出生年的「驿马」落空，\S+?说不宜$/, '这天对新郎出门、走动不太顺（老书说法）')
    .replace(/^这天会让女方出生年的「驿马」落空，\S+?说不宜$/, '这天对新娘出门、走动不太顺（老书说法）')
    .replace(/^这天是「白虎大杀入中宫」日，(\S+?)说不宜(\S+)$/, '$1说这天不宜$2')
    .replace(/^按《剋择讲义》看(女方|男方)的出生年：(.+?)，犯「[^」]+」（古书说不吉）/, (_m, w: string, a: string) => `按${w === '女方' ? '新娘' : '新郎'}的出生年，${a}，老书说不吉`)
    .replace(/^坐向专忌（[^）]*）：.*$/, `${place}这天另有一条老讲究（只提醒）`)
    .replace(/^坐向没定兼向：.*$/, `${place}的兼向没定，有一种兼法今年犯三煞，装修动工前先定好兼向`);
};
/**
 * 「时辰不要选 X 时」几条合成一句（第三轮 F-35；第六轮回归 C-04：同一个时辰只写一次，名目合在括号里）。
 * fix16 B1-15：分享、复制文字和详情同一句（以前分享逐条「按《剋择讲义》……已有丑，时辰不要选巳时……；按《剋择讲义》……已有丑……」）。
 */
/** who：安床、安灶看的是女方（女主人），婚嫁看新娘（第八轮 T6.2：几条合成一句，名目只说白话）。bare：头一眼只说避开哪几个时辰，老书怎么说在「每部书怎么说」里（r14h-1）。 */
export function hourBanSay(texts: string[], who = '新娘', bare = false): string {
  const ms = texts.map((c) => HOUR_BAN.exec(c)).filter((x): x is RegExpExecArray => !!x);
  if (bare && ms.length) return `时辰别选${[...new Set(ms.map((x) => x[1]))].map((z) => `${z}时`).join('、')}（《剋择讲义》看${who}的出生年）`;
  return ms.length ? `这天时辰不要选${[...new Set(ms.map((x) => x[1]))].map((z) => `${z}时（${[...new Set(ms.filter((x) => x[1] === z).map((x) => (x[2] === '孤辰寡宿' ? guSuName(z) : SIXTY[x[2]] ?? x[2]) /* fix16 C1-08：说是孤辰还是寡宿；第八轮 R13-1：别的名目说白话 */))].join('、').replace(/、老书说/g, '、') /* 第九轮 X5（z5-A2）：「老书说」只说一次 */}）`).join('、')}（按《剋择讲义》看${who}的出生年）` : '';
}
/** 分享的「要留意」一句（旧名，测试与图沿用）。 */
export function shareHeed(j: AlmanacJudgedData, why: string[], owners?: Record<string, string>, single?: boolean): string {
  return heedItems(j, why, { owners, single }).map((x) => x.text).filter(Boolean).join('；');
}

/** 分享里的「要留意」一条（第四轮 E-14，长辈最在乎）：有书说不宜的说清是哪部、为什么；闽台通书另有忌；太岁冲新人等提醒。 */
export function shareCaution(j: AlmanacJudgedData, owners?: Record<string, string>, single?: boolean): string {
  const z = j.zonghe;
  if (!z || !isGood(j)) return '';
  if (z.no.length) return bestCaution(j, { owners, single });
  // 第五轮 F-01、F-04、F-06：交节以后才能用、鬼月中元、归忌往亡，分享里也写
  const lead = [j.cautions.find((c) => LATE_RE.test(c)), ...dayTags(j)].filter(Boolean).join('；');
  const rest = minnanJi(j.cautions) ? '闽台通书（《剋择讲义》）另把这天列为嫁娶忌，只作提醒' : z.xz?.notes[0] ? plainXz(z.xz.notes[0], single, z.xz.cls === '葬事', owners) : '';
  return [lead, rest].filter(Boolean).join('；');
}
/**
 * 冲到不主事的人那半句（今日、选日子、分享同一句，fix16 B1-02）：为孩子办的事，爸妈（parents）要到场，不说「要到场的可以另挑」；
 * 合伙人照合伙人那一句；其余按事给办法（minorWay）。bare：只有一种人时不再重复名字（前面已点名）。
 */
export function minorTail(names: string[], ev?: string, parents: string[] = [], bare = false): string {
  const pa = ev && KID_EV.has(ev) ? names.filter((n) => parents.includes(n)) : [];
  const pt = names.filter((n) => n.startsWith('合伙人'));
  const rest = names.filter((n) => !pa.includes(n) && !pt.includes(n));
  const g = [
    pa.length ? [pa, `要${ev === 'manyue' || ev === 'bairi' ? '到场' : '在场'}，只作提醒，介意的可以另挑`] : null,
    rest.length ? [rest, ['当天留意即可', minorWay(ev)].filter(Boolean).join('，')] : null, // 第八轮 R5：不说「不主事」
    pt.length ? [pt, '只作提醒，要一起出面的可以另挑'] : null,
  ].filter((x): x is [string[], string] => !!x);
  return g.map(([n, t]) => (bare && g.length === 1 ? t : `${n.join('、')}${t}`)).join('；');
}
/** zheng：names 里天克地冲（正冲）的那几位（fix15 T20：和今日、选日子同一句，正冲照写，不主事只作提醒；分享不写出生年）。 */
export function chongLine(ganzhi: string, o: { names?: string[]; zheng?: string[]; known?: boolean; small?: boolean; lead?: string; who?: string; ev?: string; parents?: string[] } = {}): string {
  const a = chongOf(ganzhi);
  if (!a) return '';
  const head = `这天冲属${a}、煞${SHA[ganzhi[1]]}${o.lead ? `；${o.lead}` : ''}`;
  // 第六轮 F-48：考试、理发这类个人小事只按本人，冲到不去办的家里人不提
  if (o.small) return head;
  if (o.names?.length) {
    const zn = o.names.filter((n) => o.zheng?.includes(n));
    const rest = o.names.filter((n) => !zn.includes(n));
    // fix16 A01a、B1-01：和页面 chongSay 同一说法——正冲的不主事、只作提醒；只是属相相冲的当天留意即可（不叠「要去的可以另挑」）
    // 合伙人要一起出面，正冲照页面 partnerSay 说「古书说最要避开」（第七轮 N15）；家里不主事的人只作提醒
    // 合并 B1-02：按事不同的办法（丧事回避、事业不用出面、婚期按新人）接在「只作提醒」后面，默认那句「要去的可以另挑」不说；为孩子办的事，爸妈另说要到场
    const pa = o.ev && KID_EV.has(o.ev) ? o.names.filter((n) => o.parents?.includes(n)) : [];
    const w = minorWay(o.ev);
    const way = w === '要去的可以另挑' ? (o.ev === 'chuxing' ? '，也要去的可以另挑' /* 第八轮 S3④：出行冲妻子，和今日分享同一句 */ : '') : w && `，${w}`;
    const zh = zn.filter((n) => n.startsWith('合伙人'));
    const zf = zn.filter((n) => !zh.includes(n));
    const rf = rest.filter((n) => !n.startsWith('合伙人'));
    const rh = rest.filter((n) => n.startsWith('合伙人'));
    const zfp = zf.filter((n) => pa.includes(n));
    const zfo = zf.filter((n) => !pa.includes(n));
    // 第九轮 S3（x1-T4、x3-T1、x8-B2）：分享里不写「天克地冲」，「正冲」已说清
    const zp = [zh.length ? `正冲${zh.join('、')}（属${a}），要一起出面的可以另挑日子` : '', zfo.length ? `正冲${zfo.join('、')}（属${a}）：当天留意即可${way}` : '', zfp.length ? `正冲${zfp.join('、')}（属${a}）` : ''].filter(Boolean).join('；'); // 第八轮 R5：同页面 chongSay、partnerSay
    // 合并冲突修：为孩子办的事，爸妈（pa）要到场，不说「不主事」，后面接 spouseWay
    const rfp = rf.filter((n) => pa.includes(n));
    const rg: [string[], string | null][] = [[rf.filter((n) => !pa.includes(n)), way], [rh, ''], [rfp, null]];
    const rp = rg.filter(([x]) => x.length).map(([x, wy], i) => `${zn.length || i ? '也' : ''}冲到${x.join('、')}（属${a}）${o.zheng ? '：不是正冲，当天留意即可' : wy === null ? '' : `：当天留意即可${wy}`}`).join('；'); // 没给正冲名单的（只知道属相）不断言「不是正冲」
    return `${head}；${[zp, rp, pa.length ? spouseWay(pa.join('、'), o.ev) : ''].filter(Boolean).join('；')}`;
  }
  // 孝子不只「我家」里的人，填了我家也照说
  return o.known && o.who !== '子女' ? head : `${head}；属${a}的${o.who ?? '家人'}当天留意即可`;
}
/** 服务器「日冲属×：……」那一条（安葬：过世的人降一等、孝子只提醒；上梁：宅主不用）。 */
const CHONG_RULE = /^日冲属.：/;
/**
 * 冲煞一句里补上这件事对冲的讲究（第二次回归 s4 新发现 4、s2：「要留意」说「属兔的子女当天留意」，下一行又说「属兔的家人当天留意」；
 * 「过世的人属虎的，安葬降一等」下一行「属虎的家人当天留意即可」）。同一个冲只在这一句说一次。
 * dead：已填过世的人（升降一句已按他算过，不再说「过世的人属×的降一等」）。
 */
export function chongRule(cautions: string[], dead = false): { lead?: string; who?: string } {
  const m = /^日冲属(.)：(过世的人|宅主)/.exec(cautions.find((c) => CHONG_RULE.test(c)) ?? '');
  if (!m) return {};
  return m[2] === '宅主' ? { lead: `房主属${m[1]}的不要用这天`, who: '其他家人' } : { lead: dead ? undefined : `过世的人属${m[1]}的，安葬降一等`, who: '子女' };
}
/** 等级后面的白话（第四轮 E-28：复制文字第一行只写「—— 次吉」，长辈看不懂）。 */
const TIER_SAY: Record<string, string> = { 上吉: '可以办，很好', 次吉: '可以办', 平: '可考虑', 凶: '不宜', 大凶: '很不宜' };
/** 图上写等级先说白话：「可以办（次吉）」（第十一轮 r38-6：朋友看图没处点「次吉」是什么意思）。 */
export const tierPlain = (t: string) => (TIER_SAY[t] ? `${TIER_SAY[t]}（${t}）` : t);
/** 看病的时辰一句（分享文字用；页面上页顶已说）。 */
export const QIUYI_HOURS = '看病的时辰听医院安排，急病照常去';

/** 这天冲哪个生肖（日支对冲）：婚嫁分享写「属 X 的亲友回避」（第三轮 E-05）。 */
export const chongOf = (ganzhi: string) => { const i = '子丑寅卯辰巳午未申酉戌亥'.indexOf(ganzhi[1]); return i < 0 ? '' : '鼠牛虎兔龙蛇马羊猴鸡狗猪'[(i + 6) % 12]; };
/**
 * 推荐时辰里和家里人、房子朝向相刑相破相害的，紧跟着说（第六轮 E-29：详情时辰旁有、分享没有）；不写坐山、不写家里人属什么（P-05）。
 */
export function hourHeed(hours: Pick<ZiliaoHour, 'zhi' | 'verdict' | 'range' | 'notes'>[] | undefined, ban?: Set<string>, win?: string, o: { fam?: string; shop?: boolean; grave?: boolean; owners?: Record<string, string> } = {}): string {
  if (!hours?.length) return '';
  // 第六轮回归新发现 5：一个人用时说「和我」，不说「家里人」；店铺写「店门朝向」，丧事写坟
  const where = o.grave ? FEN_ZUO : o.shop ? '店门朝向' : '房子朝向';
  // fix14 K26（k23）：时辰刑破害按服务器写的那个人认：过世的人照写过世的人（一个人用时不再安到「我」头上）；别的人才用 fam（fam 是「过世的人」时别人写「家里人」）
  const who = (x: string): string => {
    // fix15 T25（w8）：点名是谁（「和妈妈（属龙）相破」），本人写称呼；过世的人那一套里别的家人仍写「家里人」（fix14 K26）
    if (/^过世的人（属\S）$/.test(x)) return '过世的人';
    const named = /^(\S+?)（属(\S)）$/.exec(x);
    if (named) return named[1] === o.fam ? named[1] : o.fam === '过世的人' ? '家里人' : x;
    const anon = /^属(\S)的家人$/.exec(x);
    if (anon) { const n = o.owners?.[ZHI['鼠牛虎兔龙蛇马羊猴鸡狗猪'.indexOf(anon[1])]]; return n && !/^(新人|孩子|我们俩|家里人)$/.test(n) && o.fam !== '过世的人' ? (n === o.fam ? n : `${n}（属${anon[1]}）`) : o.fam === '过世的人' ? '家里人' : o.fam ?? '家里人'; }
    return x;
  };
  const notes = byClock(bestHours(hours as ZiliaoHour[], ban, win).hours).flatMap((h) => (h.notes ?? []).map((n) => /^刑破害注意：\S时与(.+?)(相刑|相破|相害)/.exec(n)).filter((m): m is RegExpExecArray => !!m && !heAlso(h as ZiliaoHour, m[1])).map((m) => `${h.zhi}时和${who(m[1].replace(/（\S+山）/, '').replace(/^「.+?」的坐向$|^店的坐向$|^房子坐向$/, where))}${m[2]}`));
  return [...new Set(notes)].join('，');
}
/**
 * 「要留意」只留最要紧的三条（fix15 T13，m5：婚嫁一段塞了 11 条，「夫妻失和」「主孤独」发给长辈会吓到）：
 * 先留叫人怎么做的（时辰不要选、没有能用的时辰、交节），再留归忌往亡，其余按原序；《剋择讲义》只提醒、等级不变的几句排最后（1.30.0 入宅表可制项多了，免得挤掉岁破、三煞）；多出的说「另有 N 条小提醒，打开链接能看到」。
 */
/** 2026-12-21 新用户试用：原写「扫码／打开链接能看到」，收到的人没开通打开也看不到，两头落空；只说还有几条。 */
export function shortHeed(xs: string[], n = 3, tips = 0): string {
  // D-0029 第 3 点：只提醒、不改等级的（tips 条）不进分享，末尾一句说还有几条
  const tipTail = tips ? `另有 ${tips} 条旧俗讲究，不影响等级` : '';
  if (xs.length <= n && tipTail) return [shortHeed(xs, n), tipTail].filter(Boolean).join('；');
  // 1.31.0：订婚、婚嫁等也有了《剋择讲义》可制项，排在相刑破害之后（真正最后；不超过条数时也挪到最后）
  const rank = (t: string) => (/时辰不要选|没有能用的时辰|交节|以后能用/.test(t) ? 0 : /归忌|往亡/.test(t) ? 1 : /^《剋择讲义》.*只提醒（等级不变）/.test(t) ? 4 : /(相刑|相破|相害)（只提醒）|古书说主|古书歌诀|古书说夫妻|古书说对|只提醒（等级不变）/.test(t) ? 3 : 2);
  if (xs.length <= n) return [...xs.filter((t) => rank(t) < 4), ...xs.filter((t) => rank(t) === 4)].join('；');
  const keep = xs.map((t, i) => ({ t, i, r: rank(t) })).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, n).sort((a, b) => a.i - b.i);
  return `${keep.map((x) => x.t).join('；')}；另有 ${xs.length - n + tips} 条小提醒${tips ? '和旧俗讲究' : ''}`;
}
/** 日子常定死的事（ui/common.tsx FIXED_DAY 去掉看病：看病另有「时辰听医院安排」）。 */
const FIXED_EV = new Set(['kaoshi', 'qiyue', 'chuxing']);
/** 不是好日子时那一句（和详情 PickView 同一说法，D-0024 第 11 点：出行能改期的挑个好日子）。 */
export const fixedSay = (ev: string, tier: string) => {
  const what = ev === 'kaoshi' ? '考试、面试' : ev === 'qiyue' ? '签约' : '出远门'; // 第九轮 X11（v8-T5）：平常出门照常，不宜的是出远门
  if (ev === 'kaoshi') return `这天${/凶/.test(tier) ? '不宜' : '不算好日子'}${/凶/.test(tier) ? what : ''}；日子、钟点都定好的，照常去`; // 几点开始由不得自己挑（盲审六 x55f-Z1）
  const go = '挑个好时辰';
  return /凶/.test(tier) ? `这天不宜${what}；${ev === 'chuxing' ? '能改期的挑个好日子，' : ''}日子已定改不了的，${go}` : `这天不算好日子；${ev === 'chuxing' ? '出门能改期的挑个好日子，日子定了的，' : `这天${what}的，`}${go}`;
};
/** 分享图、复制文字共用的几行：理由、要留意、冲煞、好时辰、方位、胎神。heedCodes：链接里的「要留意」短码。 */
/** 「另有 N 条小提醒」只在文字里说（点得开链接），图上不印（第十轮 p11-N1）。 */
export const noMore = (heed: string) => heed.replace(/(?:^|；)另有 \d+ 条(?:小提醒|旧俗讲究)[^；]*$/, '');
/** D-0037 Q5：天嗣（「这天的天干克新娘出生年的天干，老书说对求子不太顺」）不进分享——发给父母、长辈的不说生孩子的事；页面详情照说。 */
const TIANSI = /天嗣|对求子不太顺/; // 白话那句也算（第十轮复测 z7-N3 改的说法）
/** 拿掉天嗣之后的那份 → 原来那份（tierLine 照原来的步骤算升降）。 */
const TIANSI_ORIG = new WeakMap<AlmanacJudgedData, AlmanacJudgedData>();
export function noTianSi(j: AlmanacJudgedData): AlmanacJudgedData {
  const z = j.zonghe;
  const cut = (xs: string[]) => xs.filter((x) => !TIANSI.test(x));
  if (!z || ![...z.why, ...(z.xz?.veto ?? []), ...(z.xz?.minor ?? []), ...(z.xz?.notes ?? []), ...j.cautions].some((x) => TIANSI.test(x))) return j;
  const out = { ...j, cautions: cut(j.cautions), zonghe: { ...z, why: cut(z.why), ...(z.xz ? { xz: { ...z.xz, veto: cut(z.xz.veto), minor: cut(z.xz.minor), notes: cut(z.xz.notes) } } : {}) } };
  TIANSI_ORIG.set(out, j);
  return out;
}
export function dayShareLines(o0: DayShareOpts & { judged: AlmanacJudgedData }): { why: string[]; heed: string; rest: string[]; heedCodes: string; chong: string; hours?: string; fang: string; taishen: string } {
  const o = { ...o0, judged: noTianSi(o0.judged) };
  // 几部书怎么说、升降一句总在前两条，其余好处、坏处再补一条（E-26：降等原因不被截掉）
  // 第七轮 C1：海外按当地钟点的等级和北京不同的，先说一句（收到的人多在国内）
  const tzLine = tzDiffSay(tierOf(o.judged), o.judged.tzDiff, '分享人');
  // 第九轮 S3（x20-T1）：丧事给长辈看，理由只留几部书怎么说和升降一句
  const zang0 = o.grave || (!!o.ev && ZANG_EV.has(o.ev));
  const why0 = [...(tzLine ? [tzLine] : []), ...shareReasons(o.judged, o.owners, o.single, o.jiaWord, o.grave).map(o.cert ? noInlaw : (x) => oneBook(undefined, x, o.judged)).filter(Boolean).slice(0, zang0 ? 2 : 3).map((x) => (o.books && o.judged.zonghe && x === plainVotes(o.judged.zonghe) ? o.books : x) /* 第十一轮：几部说宜、几部说忌，和页面同一个数（《剋择讲义》也算一部） */)];
  const items = heedItems(o.judged, why0, { ev: o.ev, jiaWord: o.jiaWord, shan: o.shan, owners: o.owners, single: o.single, grave: o.grave, couple: o.couple, xph: o.xph, fam: o.fam })
    // 第十轮 p19-11：「当天有几种生年、岁数的亲属要回避」没说是哪几种，看了只会不安；分享不带（日课单、详情照说）。「并列两说」是底本考据，分享也不带
    .filter((x) => !/当天有几种生年|并列两说/.test(x.text) && !(o.cert && (/^f\d/.test(x.code) || (x.text && !noInlaw(x.text)))));
  // 第十轮 p11-N1：发给两家父母的，婚凶年、太岁冲新人几条合成一句缓的；本命三杀、羊刃这类名目只计数，打开链接看
  const si = items.findIndex((x) => YEAR_SLOW.test(x.text));
  if (si >= 0) items.splice(0, items.length, ...items.map((x, i) => (i === si ? { ...x, text: yearSlow(shareYear(o.date)) } : YEAR_SLOW.test(x.text) ? { ...x, text: '' } : x)));
  const nice = o.couple ? niceWith(o.judged.zonghe?.xz?.good ?? [], o.couple) : ''; // 「和新人很合」又「和新娘生肖相害」看着打架：是哪一位就写哪一位（盲审六 x48m-3）
  const why = why0.map((w) => onlyHeed(nice ? w.replace(/和新人(?=很合|的生肖[六三]合)/g, `和${nice}`) : w, items));
  // 清明、冬至上坟祭祖、修坟立碑：大章写着照常办，下面不再列书上说忌、寅日不祭祀这些，长辈看了犯嘀咕（盲审四 v11m-11）
  const folkBad = /^(saomu|jisi|qifu|shezhai|libei|gaizang)$/.test(o.ev ?? '') && !!fixedDay(o.judged.cautions) && !isGood(o.judged);
  if (folkBad) items.splice(0, items.length, ...items.filter((x) => !/寅不祭祀|宿/.test(x.text)));
  // 第六轮 C-10：下拉选的新人生肖冲到的时辰也不进分享
  const ban = new Set([...bannedHours(o.judged.cautions), ...(o.ban ?? [])]);
  // fix14 K14（x19）：满月酒、宴客不择时，分享也带详情页同一行开席说法（以前整行不带，家族群最关心几点）
  // fix14 K12：日子定了的（头七、冬至）不论等级都帮着挑时辰
  // fix16 B2-09（r2·x3）：看病和详情同一句「时辰听医院安排」（D-0023 第 24 点），不推时辰、不说和谁相刑
  // 第八轮 S3③（m5）：考试、签约、出行这类日子常定死的，不是好日子也和详情一样说「日子已定改不了的，挑个好时辰」并给好时辰（common.tsx FIXED_DAY 同一组）
  // 第九轮 S1（x10-B2）：出行只因归忌降等的，升降一句已说「出发可以，回程另挑」，不再接「这天不宜出门」，好时辰照给
  const goOut = o.ev === 'chuxing' && why.some((w) => /出发可以/.test(w));
  const fixedLine = !goOut && o.ev && FIXED_EV.has(o.ev) && !isGood(o.judged) && !fixedOf(o.ev, o.judged) && !noHourDay(o.judged) ? fixedSay(o.ev, tierOf(o.judged)) : '';
  const hl0 = o.ev === 'qiuyi' && o.hours?.length ? QIUYI_HOURS : isGood(o.judged) || fixedDay(o.judged.cautions) || fixedLine || goOut || (fixedOf(o.ev, o.judged) && !noHourDay(o.judged)) /* D-0037 Q7 B、D-0039：考试、出行第一行已说照常去，好时辰照给 */ ? (o.ev === 'manyue' || o.ev === 'bairi' || o.ev === 'yanke' ? `${((t) => (/午宴.*晚宴/.test(t) ? t : BANQUET_LINE) /* 只有一顿逢凶时的，图是发给客人的，不写「都标凶、另挑一天」（v18m-3） */)(banquetLine(o.hours))}${o.ev !== 'yanke' ? babyDayHours(o.hours, ban, o.win) : ''}` : hoursLine(o.hours, ban, o.win, o.ev, bannedHours(o.judged.cautions))) : undefined;
  // 第十轮 p12-6：不宜的日子页面照给时辰（「只在不得不这天办时参考」），分享也写挑哪个时辰；冲得太重、时辰化解不了的不写
  const force = hl0 === undefined && !zang0 && /凶/.test(tierOf(o.judged)) && !noHourDay(o.judged) && !why.some((w) => /相冲|这天冲/.test(w)) ? hoursLine(o.hours, ban, o.win, o.ev, bannedHours(o.judged.cautions)) : undefined;
  const hl1 = hl0 ?? (force && /^好时辰：/.test(force) ? `不得不这天办的，挑${force.replace(/^好时辰：/, '')}` : undefined);
  const hl = o.ev === 'jiaqu' && hl1 && /^好时辰：|里最好的是次吉：/.test(hl1) ? `${o.fixed ? hl1.replace('，介意的另挑一天', '') /* 定都定了（盲审七 y58m-3） */ : hl1}；说的是接亲，开席按习惯` /* 收到图的人不知道是接亲还是开席（盲审二 s03m-6） */ : o.fixed ? hl1?.replace('，介意的另挑一天', '') : hl1;
  // 升降一句已按他算过的冲（「和爸妈家的配合：相冲，最多只算凶」），冲煞一句不再把他列进「只作提醒」（换资料复走 w8 爸妈家）
  const ow = o.owners ?? {};
  // 第八轮 S3④（n2）：升降一句真说了冲（「这天和家里人正面相冲」）才把那位从冲煞一句里拿掉；没说的（上吉那天没有那一步）照点名
  const lineChong = why.some((w) => /相冲/.test(w));
  const counted = new Set(!lineChong ? [] : [...(o.judged.zonghe?.xz?.veto ?? []), ...(o.judged.zonghe?.xz?.minor ?? [])].flatMap((x) => {
    const m = /^日支\S冲(事主|女主人|女命|祭主|亡命)本命(\S)$/.exec(x) ?? /^(事主|女主人|女命|祭主|亡命)\S(\S)命与日柱\S+天克地冲$/.exec(x);
    const n = m ? ow[m[2]] ?? ow[m[1]] : undefined;
    return n === '我们俩' || n === '你们俩' ? [ow.事主, ow.女主人] : [n];
  }));
  // 第八轮 S6：页顶已说过的（本月每天都有的说明，详情不再列）不算进「另有 N 条」；送亲避属相这类整年的 isOldTip 已不算
  const top = new Set(o.topSaid ? detailCautions(o.judged, o.ev ?? '', o.shan).filter((c) => o.topSaid!.has(c.raw)).map((c) => c.text.replace(/^(?!《[^》]+》：)([^：（]*)：/, '$1，')) : []);
  const zang = o.grave || (!!o.ev && ZANG_EV.has(o.ev));
  const said = items.filter(({ text: t }) => t && !(hl && /没有好时辰/.test(hl) && t.startsWith(HEED_CODE.D)) /* 第九轮 S3（w7-R6）：好时辰一行已说时段外，不说第二遍 */ && !isOldTip(t) && !yearWide(t.replace('送亲的人，', '送亲的人：')) && !/按《剋择讲义》看(新娘|女方)的出生年）$/.test(t));
  const term = said.filter((x) => (zang ? zangTerm(x.text) : HUN_TERM.test(x.text)));
  const heedText = shortHeed(said.filter((x) => !term.includes(x)).map((x) => x.text), zang ? 2 : 3 /* 第九轮 S6（z9-T4、x20-T1）：丧事（给长辈看）「要留意」只留两条，文字和图同一份 */, zang ? 0 /* 第九轮回归（x20-T1）：丧事不再接「另有 N 条旧俗讲究」，长辈看的版本只留要紧的 */ : items.filter((x) => x.text && !x.xz && isOldTip(x.text) && !top.has(x.text)).length + term.length);
  // 第十一轮 r12-6：落地页和文字同几条——文字里没列的不带短码，只带「另有 N 条」；没有字的（升降一句已说）和时段里没时辰的（落地页没有那一行）照带
  const codeOf = (x: HeedItem) => x.code || (/老讲究说新人宜缓/.test(x.text) ? 'ys' : heedCodeOf(x.text));
  const listed = items.filter((x) => !x.text || heedText.includes(x.text) || /^[DJ]/.test(x.code));
  const more = /另有 (\d+) (条.*)$/.exec(heedText);
  // 文字里列了、没有短码的（少见的几句）落地页写不出来，算进条数
  const bare = listed.filter((x) => x.text && !codeOf(x) && !/^只有.*能用$/.test(x.text) /* 落地页「好时辰」一行已写 */);
  const rest = Number(more?.[1] ?? 0) + bare.length;
  // 第十一轮裁决：hs 带不了的「几点办」一句（不宜的日子、只在时段外、都和新人相害、开席）也带上；hs 带得了的只补「上午不凶的有……」
  const hc = !hl ? '' : isGood(o.judged) && /^好时辰：|里最好的是次吉：/.test(hl) ? hl.split('；上午不凶的有').slice(1).map((x) => hourCodeOf(`上午不凶的有${x}`)).join('') : hourCodeOf(sayLite(hl));
  // 几部书说不宜：和文字、页面同一个数（《剋择讲义》也算一部）
  const bk = /(?:(\d+) 部说宜、)?(\d+) 部说忌/.exec(o.books ?? '');
  const codes = [...new Set([...listed.map(codeOf).filter((c) => c && !(c === 'D' && /没有好时辰/.test(hl ?? '') && hc)).map((c) => (bk && /^B\d\d$/.test(c) ? `B${bk[2]}${bk[1] ?? 0}` : c)), hc, ...(rest ? [`${/^条旧俗/.test(more?.[2] ?? '') ? 'o' : /和旧俗/.test(more?.[2] ?? '') ? 'q' : 'p'}${rest}`] : [])])].filter(Boolean);
  // 「另有 N 条」是哪几条（分享卡上展开看，server/almanac.ts shareCardMore）：没列进「要留意」的，加上列了、没有短码的
  const cut = said.filter((x) => !heedText.includes(x.text) && !(zang && term.includes(x))), old = zang ? [] : items.filter((x) => x.text && !x.xz && isOldTip(x.text) && !top.has(x.text));
  return {
    rest: items.filter((x) => bare.includes(x) || (more && (cut.includes(x) || old.includes(x)))).map((x) => sayYear(noDownSay(x.text), o.date)),
    why: folkBad ? [] : [...why, ...(fixedLine ? [fixedLine] : [])].map(noDownSay).map((x) => noAbove(sayYear(x, o.date))),
    // 第八轮 S6：「另有 N 条旧俗讲究」和详情折叠同一个认法（isOldTip），页顶已说的不算；S3⑤：闽台通书的说法、按《剋择讲义》看新娘出生年的时辰（推荐的时辰已避开）也不进「要留意」
    // 第八轮 X9-3（k23）：丧事的分享（文字和图同一份），名目（勾绞、土禁、八座冰消、病符……）排到最后，条数多时先收进「另有 N 条」，长辈先看到白话的几条
    // 第八轮二 share#9（x20-W4、X9-3）：丧事分享只说白话——带书名、神煞名目（天兵时、勾绞、土禁、暗建……）的几条不进「要留意」，并进「另有 N 条」
    heed: noAbove(sayYear(noDownSay(heedText), o.date)),
    heedCodes: codes.join('.'),
    chong: chongLine(o.judged.ganzhi, { ev: o.ev, ...o.chong, names: o.chong?.names?.filter((n) => !counted.has(n)), ...chongRule(o.judged.cautions, (o.grave && o.jiaWord === '过世的人') || !o.judged.zonghe?.xz?.notes.some((n) => /冲祭主本命/.test(n)) /* 第九轮回归（n3-RT3）：没填过世的人也不出假设句（说了冲主祭的人的照旧） */) }),
    // 第二次回归 C-15（D-0023 补记）：推荐的好时辰不再叫人避开
    // 第八轮 T1.4（k9、z11）：分享的好时辰只列时辰，和谁相刑、相破、相害留在详情（原来接「X时和店门朝向相害，不碍事」）
    hours: hl,
    fang: o.fang ? `方位：${o.fang.replace(/，贵神.*$/, '').replace(/[。；，\s]+$/, '')}` : '',
    // 第六轮 E-28：详情提醒胎神的（家有孕妇、动房子的事），分享也带，和今日分享同一句
    taishen: o.taishen ? `胎神：${taishenPlain(o.taishen, '这天')}（家有孕妇留意）` : '',
  };
}
/**
 * 第十轮 p12-6：详情「不利」里只列真压低这天的（妨夫月），「三杀」放「留意」；分享的升降一句原来又说一遍「老通书说这天逢「本命三杀」」，两处理由对不上。
 * 升降一句里还有别的理由、而这几个名目「要留意」已说的，不再说（和详情同一条规则 say.ts dropSaid）。
 */
export const onlyHeed = (line: string, items: { text: string }[]) =>
  line.replace(/；(老通书说这天逢(?:「[^」]+」)+)(?:，稍有不利)?(?=[，；])/g, (all, t: string) => {
    const who = [...new Set(t.match(/新郎|新娘/g) ?? [])]; // 说的得是同一个人
    const it = { text: t.replace(/(?:新郎|新娘)本命/g, '本命') };
    return dropSaid([it, ...items.filter((x) => who.every((w) => x.text.includes(w)))]).includes(it) ? all : '';
  });
/** 丧事分享里不说的一条（带书名、神煞名目，第八轮二 share#9）。 */
export const zangTerm = (t: string) => ZANG_TERM.test(t) || /《/.test(t);
/** 婚嫁分享里不直接印的吓人名目（第十轮 p11-N1），并进「另有 N 条」。 */
export const HUN_TERM = /男厄|女产|羊刃|箭刃|「三杀」|孤辰|寡宿|夫星|天嗣|歌诀说对婚姻不利/;
const ZANG_TERM = /勾绞|土禁|八座冰消|病符|铅弹子|重丧|重复日|天贼|魁罡|河魁|天罡|阴错|阳错|天兵|暗建|五黄|日流太岁|坐向专忌|卷[一二三四五六七八九十]/;
/** 日子别人定的那几件（errand.ts setGo）：图、文字同一份。好日子照盖等级，书上都说可以的带上；不是好日子的盖「照常去」（和页面第一句同一个说法），不写等级。 */
export function goShare(o: DayShareOpts): { tier: string; good: boolean; lines: string[] } | undefined {
  const go = setGo(o.ev, o.fixed ?? o.eventLabel, o.own && !o.fixed);
  if (!go.length) return undefined;
  const t = o.judged ? tierOf(o.judged) : o.previewTier ?? '', good = /吉/.test(t), book = good && o.judged ? dayShareLines({ ...o, judged: o.judged }).why.find((x) => /部/.test(x) && !/忌|不宜|凶|差一些/.test(x)) : undefined;
  return { tier: good ? t : '照常去', good, lines: [...go, ...(book ? [book] : [])] };
}
/** 改期那句：发给过人又换了日子的，图和文字都放最前（盲审六 x58f-2）。 */
export const MOVED = /^改期了：/;
export function shareText(opts: DayShareOpts): string {
  const { date, eventLabel, judged, coupleLine } = opts, go = goShare(opts), lunar = judged?.lunarLabel ?? opts.leaf?.lunarLabel;
  if (go) return formatShare([`${opts.fixed ? `${opts.fixed}（已定）` : eventLabel}：${dateLabel(date)}${lunar ? `，农历${lunar}` : ''}${opts.fixed ? '' : `，${go.tier}`}`, ...(opts.notes ?? []).filter((x) => MOVED.test(x)), ...go.lines], opts);
  if (!eventLabel || !judged || opts.asIs) return previewShareText(opts);
  const lines: string[] = [];
  // fix14 K12（x9）：冬至、清明、头七这类日子定了的，第一句先说照常办，等级是给另外择日的
  const fx = fixedDay(judged.cautions);
  // D-0037 Q7 B：考试、面试不是好日子的，第一行先说照常去考，等级放括号里
  const kao = !fx && !!fixedOf(opts.ev, judged);
  const niang = opts.ev === 'chuxing' ? niangName(eventLabel, { m: judged.lunarLabel.startsWith('正月') ? 1 : 0, d: ['', '', '初二', '初三'].indexOf(judged.lunarLabel.slice(2)) }) : ''; // N22-5
  lines.push(`${opts.fixed ? `${opts.fixed}（已定）` : eventLabel}：${dateLabel(date)}，农历${judged.lunarLabel}，${judged.ganzhi}日，${fx ? `${fx}，${opts.ev === 'gaizang' ? folkGo('gaizang', '') : '照常办'}（${elseWho(opts.ev)}：${tierOf(judged)}）` : kao ? `${goAnyway(opts.ev, tierOf(judged), niang)}${opts.ev === 'qiuyi' || niang ? '' /* r10-4 */ : `（还能挑日子的：这天${tierOf(judged)}）`}` : tierWord(tierOf(judged), opts.ev) !== tierOf(judged) ? '不宜，改天就行' /* r02-5 */ : `${tierOf(judged)}（${TIER_SAY[tierOf(judged)] ?? ''}）`}`);
  if (opts.out && !fx) lines.push(`${opts.out}。`); // 第十一轮：坏日子发出去也带最近的好日子
  // 第九轮（z2-B1）：「图上加一行字」只印在分享图上，复制文字不带
  if (coupleLine) lines.push(coupleLine);
  if (opts.placeLine) lines.push(opts.placeLine);
  const s = dayShareLines({ ...opts, judged });
  lines.push(...s.why);
  // 只剩「另有几条」的不叫人「要留意」（盲审七 y58m-8），说清只是提醒、哪里看得到（落地页 SnapMore 免费展开）；名目不进分享（D-0029）
  if (s.heed) lines.push(/^另有 \d+ 条[^；]*$/.test(s.heed) ? `${s.heed.replace(/，不影响等级$/, '')}，只是提醒${opts.url ? '，打开链接能看到是哪几条' : ''}` : `要留意：${s.heed}`);
  // 第十二轮回归 j2-5：三娘煞那句分享也带（会员、免费同详情）
  const sn = opts.ev ? sanniangSay(judged.lunarLabel, ruleOf(opts.ev as EventId)) : '';
  if (sn) lines.push(sn);
  if (s.chong) lines.push(s.chong);
  const h = s.hours;
  if (h) lines.push(h);
  if (s.fang) lines.push(s.fang);
  if (s.taishen) lines.push(s.taishen);
  lines.splice(1, 0, ...(opts.notes ?? []).filter((x) => MOVED.test(x)));
  lines.push(...(opts.notes ?? []).filter((x) => !MOVED.test(x)));
  return formatShare(lines, opts, h);
}
