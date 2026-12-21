/**
 * 「把选定日期告诉家人」：分享文字。只用已算出的结果，不另加判断。
 */
import { noHourDay, overseas, tipOnly, yearWide, chosenZone, cityName, LATE_RE, isGood, menXiang, showLabel, tierOf, tzDiffSay, type AlmanacJudgedData, type AlmanacLeafData, type EventId, type ZiliaoHour, ruleOf, sanniangSay } from './almanacShared';
import { follow } from './fanti';
import { type SmallOpt, bigOkLabels, FEN_ZUO, LEAF_EVENT, goodYi, smallSay, aotouTitou, isDaliyue, isInternal, laoJi, leafSummary, minnanJi, noDownFix, plainCaution, zangChongSay, plainXz, plainYxj, plainZonghe, tierTrace, titaiNoteShown, yiTop, exampleOf, festLead, festNoTravelDup, smallOff, oneVoice } from './plain';
import { say, sayLite, whoSay, type WhoWords } from './say';
import { afterLabel, bannedHours, clockGap, bestHours, noRec, xphFallback, xphSay, guSuName, heAlso, hourLabel, hourTag, isDayHour, jieClock, jieTag, PERIOD, recLabel, usableWhenNone, windowText } from './hourSay';
import { bestCaution, dayTags } from './rank';
import { zhengOf } from './leafExplain';

const WEEK = '日一二三四五六';
export function dateLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${y}年${m}月${d}日（周${WEEK[wd]}）`;
}

/** 品牌网址：分享图、分享文字都印这个，不印当前主机名（AI 用户 u2）。 */
export const BRAND_URL = 'wengualabs.com/huangli';
// 原生 WebView 的 capacitor://localhost 只能在应用内打开。
export function shareBase(loc: Pick<Location, 'protocol' | 'origin' | 'pathname'> = location) {
  return /^https?:$/.test(loc.protocol) ? loc.origin + loc.pathname : 'https://' + BRAND_URL + '/app/';
}
/** 时差说成「比北京晚 13 小时」（不写 UTC−5:00，2026-12-16 创始人「不要用英文」）。off：当地比格林尼治快多少分钟。 */
export function utcLabel(off: number) {
  const d = 480 - off;
  if (!d) return '和北京同一时间';
  const a = Math.abs(d);
  return `比北京${d > 0 ? '晚' : '早'} ${Math.floor(a / 60)} 小时${a % 60 ? ` ${a % 60} 分` : ''}`;
}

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
  if (pick.length) return `${span}的时辰都一般，挑次吉的：${pick.map(rec).join('、')}${am ? `；上午不凶的有${hourLabel(am).slice(0, -1)}，平）` : ''}`;
  // 第六轮 F-62、C-08（回归）：一个都没有时，和页面「按你挑时辰」同一份（usableWhenNone）：时段里不凶的 → 交节后段 → 时段外能用的 → 直说
  // 创始人 2026-12-18（R-YXJ-2D0-009）：婚嫁只剩刑破害新人的时辰，退一步列一个，日子不降等
  const xf = xphFallback(hours as ZiliaoHour[], ban, win, hard ?? ban);
  if (xf) return xphSay(xf, win);
  const u = usableWhenNone(hours, ban, win);
  const lab = (h: (typeof hours)[number]) => `${hourLabel(h).slice(0, -1)}，${h.verdict}）`;
  const way = u.calm.length ? `；不凶的有${byClock(u.calm).slice(0, 2).map(lab).join('、')}` : u.after.length ? `；交节以后能用的只有${u.after.map(afterLabel).join('、')}` : u.out.length ? (u.out.every((h) => ZHI.indexOf(h.zhi) < ZHI.indexOf((win ?? '辰')[0]) && ZHI.indexOf(h.zhi) >= 3 /* 清早（卯时起）才说赶早，半夜的不算 */) ? `，最好赶早：${byClock(u.out).map(lab).join('、')}` /* 第九轮 S4（v6-T3）：时段外能用的都在清早，说「赶早」，不让「没有好时辰」紧挨「大吉」 */ : `；能用的只在时段外：${byClock(u.out).map(lab).join('、')}`) : '；这段时间的时辰都不太好，日子定了的挑凶得轻的，能改的另挑一天';
  return `${span}没有好时辰${way}`;
}
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
export const byClock = <T extends { zhi: string }>(l: T[]) => [...l].sort((a, b) => ZHI.indexOf(a.zhi) - ZHI.indexOf(b.zhi));
/** 推荐时辰的说法是「好时辰：…」或「7–21 点没有……」（页面上要接这一句的认这个）。 */
export const HOURS_LINE = /^(好时辰|今[天晚]还能用|\d+–\d+ 点(?:没有|的时辰都一般|的好时辰都和新人))/; // 第八轮第二轮 z2、R-YXJ-2D0-009 两种说法也认
/** 开席不择时（D-0021 第 17 点，C-08）：婚嫁、满月酒、宴客都只写这一行。 */
// 第六轮 F-82（D-0023 第 15 点）：满月酒、宴客写「开席不择时」
export const BANQUET_LINE = '开席不择时，按习惯的时间开席就行（介意的落在不凶的时辰）';
/**
 * 开席一行（第五轮 A-48）：午宴（午、未时）或晚宴（酉、戌时）那几个时辰全标凶时，不能只说「落在不凶的时辰」（等于说办不了）：
 * 说清开席古书没有另外的忌，按习惯开席也可以。
 */
export function banquetLine(hours?: Pick<ZiliaoHour, 'zhi' | 'verdict'>[]): string {
  const allBad = (zs: string) => { const hs = (hours ?? []).filter((h) => zs.includes(h.zhi)); return hs.length > 0 && hs.every((h) => /凶/.test(h.verdict)); };
  const slot = [allBad('午未') && '午宴（11–15 点）', allBad('酉戌') && '晚宴（17–21 点）'].filter(Boolean);
  return slot.length ? `开席不择时：这天${slot.join('、')}的时辰都标凶，古书对开席没有另外的忌，按习惯的时间开席就行；介意的另挑一天` /* 第九轮 S3（v7-T3）：不叫家里人「请师傅再看」 */ : BANQUET_LINE;
}

/** 第八轮 X7-2（x19）：满月酒、百日宴白天给孩子剃头、拜神的好时辰（开席不择时，这两样照挑），接在开席那句后面。 */
export function babyDayHours(hours?: (Pick<ZiliaoHour, 'zhi' | 'verdict' | 'range'> & Partial<Pick<ZiliaoHour, 'bad' | 'notes'>>)[], ban?: Set<string>, win?: string): string {
  if (!hours?.length) return '';
  const b = bestHours(hours, ban, win);
  if (b.fallback || !b.hours.length) return '';
  // 第九轮 S4（x19-B2）：「白天剃头挑…戌时（晚上）」自相矛盾——白天的先说，晚上的另说「晚上的话」
  const hs = byClock(b.hours).slice(0, 2);
  const eve = hs.filter((h) => '戌亥'.includes(h.zhi));
  const day = hs.filter((h) => !eve.includes(h));
  return `；${eve.length ? '' : '白天'}剃头、拜神${day.length ? `挑${day.map((h) => hourLabel(h)).join('、')}` : ''}${eve.length ? `${day.length ? '；晚上的话' : '挑'}${eve.map((h) => hourLabel(h)).join('、')}` : ''}`;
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
  return wang || !zhuji ? s.replace(/^这天冲(属.)的人：过世的人属.的，?(?:安葬|出殡)?差一些[^；]*；/, '这天冲$1的人：') : zhuji ? s.replace(/^(这天冲属.的人：过世的人属.的，?(?:安葬|出殡)?差一些[^；]*)；属.的孝子当天留意即可$/, '$1') : s;
};
/** 第八轮 T6.2：六十女逢某日半吉／凶那句，选日子、分享说白话，名目（冲夫宫、犯破碎）不外露（日课单另由 ProView 合并）。 */
export const minnanPlain = (t: string) => t.replace(/^按闽台通书的说法（《剋择讲义》引），(\S\S)年生的女方逢\S日「(凶|半吉)」（名目：[^）]*）/, (_m, gz: string, g: string) => `按闽台通书看女方的出生年（${gz}年生），这天只算${g === '凶' ? '「凶」' : '半吉'}`);
/** 能用的时辰那一句（结论下面单列；1.27.0 起不限交节当天，见 almanacShared LATE_RE）。 */
const LATE = LATE_RE;
/** 清明、冬至、初一十五按节令办的那一句（结论第一行，第五轮 F-02）。 */
// fix14 K12：做七（头七……三周年）从做七排期点进来的，日子也是定的，和节令同一说法
export const jieLingOf = (cautions: string[]) => cautions.find((c) => /^这天是\S+：(按节令|做七的日子)/.test(c));
/** 日子定了的（节令、做七）：「这天是冬至」「这天是头七」；不是的为空（分享第一行、印章用）。 */
export const fixedDay = (cautions: string[]) => /^(这天是\S+?)：/.exec(jieLingOf(cautions) ?? '')?.[1] ?? '';
/** D-0037 Q7 B：考试、面试的日子是别人定的——不是好日子时分享第一行、印章也先说照常去（等级放后，不改等级）；节令、做七照 fixedDay。 */
export const fixedOf = (ev: string | undefined, j: Pick<AlmanacJudgedData, 'cautions' | 'level' | 'zonghe'>) => fixedDay(j.cautions) || (ev === 'kaoshi' && !isGood(j) ? '考试、面试的日子是定的' : '');

/**
 * 分享链接里的「要留意」短码（第六轮 E-05、E-27、P-09：整句签进链接，链接长、二维码密，还把分享人的生肖带出去）。
 * 链接只带这几个码（签名照样防改），落地页照码写出同一句；家里人的提醒（太岁冲谁、和谁相冲）不进链接。
 */
export const HEED_CODE: Record<string, string> = {
  gj: '这天是忌远行回家的日子（归忌）',
  wg: '这天逢往亡，古书说忌出行、搬家',
  zy: '七月十五是中元节（鬼节），民间不办喜事',
  gy: '农历七月（鬼月），民间多不办喜事',
  c1: '正月初一（春节），一般不办喜事',
  cg: '正月初三（赤狗日）：台湾、闽南习俗这天不访客、不办喜事；别处一般不讲究',
  yx: '正月十五元宵，一般在家团圆，少办喜事',
  qm: '清明是扫墓祭祖的日子，民间少办喜事',
  cx: '除夕在家团圆守岁，一般不办喜事',
  // 第九轮 S3（n2-T2、w7-B3）：不是喜事（出行、剃胎头等）的除夕、初一，和页面同一句，不挂「不办喜事」
  cx1: '除夕多数人放假、在家团圆，能改期的另挑一天',
  c1a: '正月初一（春节）多数人放假、走亲访友，能改期的另挑一天',
  mt: '闽台通书（《剋择讲义》）另把这天列为嫁娶忌，只作提醒',
  // 第九轮 S2（v4-T3、w6-B3）：凶日落地页和分享文字同几条；过世的人被冲（分享人按他的出生年算过）
  yp: '这天是月破日，老通书说诸事难成',
  hz: '这天是亥日，彭祖百忌说「亥不嫁娶」',
  wc: '这天冲过世的人的生肖，分享的人已按这一条算过',
  // 1.27.0（D-0023 第 3、4、11 点）新加的提醒
  gb: '这天是忌搬家的日子（归忌），已降一等',
  wj: '这天逢往亡，古书说忌嫁娶，已降一等',
  wq: '这天逢往亡，古书说不宜求医；看病照常去，只提醒',
  qw: '这天逢气往亡（交节后固定的第几天），古书说和往亡一样忌讳，已降一等',
  // 第二次回归 F 新 2：这天本来就是凶、大凶，没再往下降（落地页不知道是哪一等，不写等级）
  gb0: '这天是忌搬家的日子（归忌），这天本来就不宜，不再往下降',
  wj0: '这天逢往亡，古书说忌嫁娶，这天本来就不宜，不再往下降',
  qw0: '这天逢气往亡（交节后固定的第几天），古书说和往亡一样忌讳，这天本来就不宜，不再往下降',
  sx: '除夕、大年初一一般不出殡、不办丧事，闽南等地年关尤其避开',
  cn: '彭祖百忌「辰不哭泣」是民间口诀，辰日安葬、出殡是否回避按各地习俗',
  cy: '大年初一忌看病是旧说，就医请按医生安排，不要因择日推迟',
  // fix14 K2（x20）：丧事逢寅日
  yr: '这天是寅日，彭祖百忌说「寅不祭祀」，下葬、除灵当天一般都要祭拜，留意',
  // 第二十轮 M2：做寿材、修生基是给在世的人办的，不按丧事说
  yr1: '这天是寅日，彭祖百忌说「寅不祭祀」，介意的另挑一天',
  cn1: '彭祖百忌「辰不哭泣」是民间口诀，介意的另挑一天',
  D: '这件事一般办的时段里没有能用的时辰',
  // fix16 B2-06b（r4·m5）：婚嫁逢归忌只是闽台通书列的嫁娶忌，等级不降，落地页和全年列表同一说法
  // 第八轮三 A5（finA share#6）：不说「不降级」这类算法话，同 rank.ts 月表小标「婚嫁照常」
  gm: '这天是忌远行回家的日子（归忌），婚嫁照常',
};
/** 按服务器原文认短码（与 rank.ts dayTags 同一认法）。 */
const CODE_OF: [RegExp, string][] = [
  [/^归忌日：《协纪》《象吉通书》/, 'gb'], [/^往亡日：\S*均忌嫁娶/, 'wj'], [/^往亡日：《协纪辨方书》说忌求医/, 'wq'], [/^气往亡日：/, 'qw'], [/^民间习俗：(除夕|大年初一)一般不出殡/, 'sx'], [/^民间习俗：彭祖百忌「辰不哭泣」.*介意的另挑一天/, 'cn1'], [/^民间习俗：彭祖百忌「辰不哭泣」/, 'cn'], [/^民间习俗：(?:旧说大年初一忌看病|俗说大年初一不看病)/, 'cy'], [/^寅日：彭祖百忌.*介意的另挑一天/, 'yr1'], [/^寅日：彭祖百忌/, 'yr'],
  [/^归忌日：《剋择讲义》列为嫁娶忌|^《剋择讲义》：归忌日：这部书列为嫁娶俗忌/, 'gm'] /* 1.40.0（D-0035 F01 ①）婚嫁归忌回到只提醒 */, [/^归忌日/, 'gj'], [/^往亡日/, 'wg'], [/^民间习俗：七月十五/, 'zy'], [/^民间习俗：农历七月/, 'gy'], [/^民间习俗：正月初一（春节）多数人放假/, 'c1a'], [/^民间习俗：正月初一/, 'c1'], [/^民间习俗：正月初三/, 'cg'], [/^民间习俗：正月十五元宵/, 'yx'], [/^民间习俗：清明/, 'qm'], [/^民间习俗：除夕多数人放假/, 'cx1'], [/^民间习俗：除夕/, 'cx'],
  [/《剋择讲义》列为(大忌|嫁娶忌)|女逢\S日凶——.*闽台通书口径/, 'mt'],
];
const XPH_CODE: Record<string, string> = { 刑: 'x', 破: 'p', 害: 'h' };
/** 一条「要留意」：code 是链接里的短码（空＝不进链接，如家里人的提醒），text 是分享文字、图上的那一句。 */
/** xz：来自「和你家的配合」那几条（详情在配合栏里说，不算进「还有 N 条旧俗讲究」，第八轮 S6）。 */
export interface HeedItem { code: string; text: string; xz?: boolean }
/**
 * 分享（图、文字、落地页）不说「已是「大凶」，不再往下降」——那是等级怎么算的话，家里人用不着（创始人 2026-12-17「去掉」）。
 * App 里「为什么是这个等级」照旧写。
 */
export const noDownSay = (t: string) => say(t
  .replace(/（(?:这天)?已(?:经)?是「?[^」，（）]+」?，不再往下降）/g, '')
  .replace(/，(?:这天)?已(?:经)?是「?[^」，（）]+」?，不再往下降/g, '')
  .replace(/，不再往下降/g, ''));
/** 落地页：照链接里的短码写回「要留意」（couple 用链接里的新人生肖写「新娘（属兔）」）；认不出的码不写。 */
/** _tier：链接带的等级（原来用来写「已是「凶」，不再往下降」；2026-12-17 分享不再说这句，留着参数不改调用处）。 */
/** up：按分享人家里的情况总的升了（链接 v 好于 v0，第九轮回归 k1-B2）——不利的几条照列，不说「所以差一些」。 */
export function heedFromCodes(h: string, couple: { bride?: string; groom?: string } = {}, tier = '', up = false): string[] {
  return h.split('.').flatMap((c) => {
    if (HEED_CODE[c]) return [noDownSay(HEED_CODE[c])];
    const late = /^J(\d{1,2})(\d{2})$/.exec(c);
    // 第九轮 S2（x5-B3）：凶日交节和分享文字同一轻重（lateSay），不说「几点以后能用」
    if (late) return [/凶/.test(tier) ? `这天北京时间 ${Number(late[1])}:${late[2]} 才交节，交节以前的时辰不推荐，交节以后也只是相对好一点` : `这天交节，只有北京时间 ${Number(late[1])}:${late[2]} 以后能用`];
    // 第九轮 S2（v4-T3）：凶日落地页也带几部书说不宜（B＋说不宜的部数＋说可以的部数）
    const bk = /^B(\d)(\d)$/.exec(c);
    if (bk) return [Number(bk[2]) ? `有 ${bk[1]} 部古书说不宜（${bk[2]} 部说可以）` : `说到的 ${bk[1]} 部古书都说不宜`];
    if (c === 'J') return ['这天交节，前后都没有能用的时辰'];
    const n = /^n(\d)$/.exec(c);
    if (n) return [`有 ${n[1]} 部古书说不宜（说可以的更多）`];
    // fix16 B2-06a（r4·k14）：婚嫁按新人降的等（太岁冲、婚凶年、相害、忌月），落地页没有升降那一句，照短码写出来
    // 末尾带 0 的：这天已是凶、封顶了，这一条实际没再降（noDownFix 同一认法）
    const y = /^([tkh])([bg])(0?)$/.exec(c);
    const yz = y && (y[2] === 'b' ? couple.bride : couple.groom);
    const down = up || (y?.[3] ?? /^f[1-4](0?)$/.exec(c)?.[1]) ? '' : '，已降一等';
    if (y && yz && ZHI.includes(yz)) { const who = `${y[2] === 'b' ? '新娘' : '新郎'}（属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'[ZHI.indexOf(yz)]}）`; return [y[1] === 't' ? `今年太岁冲${who}${down}` : y[1] === 'k' ? `今年是${who}的婚凶年${down}` : `这天和${who}生肖相害${down}`]; }
    const fy = /^f([1-4])0?$/.exec(c);
    if (fy) return [`这个月对${['公婆', '新娘的父母', '新郎', '新娘'][Number(fy[1]) - 1]}稍有不利${down}`]; // 和分享升降一句（hunShort）同一说法，落地页另带属相、降没降
    const x = /^x([bg])([xph])$/.exec(c);
    const z = x && (x[1] === 'b' ? couple.bride : couple.groom);
    if (x && z && ZHI.includes(z)) return [`和${x[1] === 'b' ? '新娘' : '新郎'}（属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'[ZHI.indexOf(z)]}）相${Object.keys(XPH_CODE).find((k) => XPH_CODE[k] === x[2])}（只提醒）`];
    return [];
  });
}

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
/** 婚嫁的降等写短（第六轮 E-06、E-37：「对新娘自己不利」吓人，说成「稍有不利」）。 */
const hunShort = (w: string) =>
  w
    .replace(/^这个月（[^）]*）对新娘自己不利.*$/, '这个月对新娘稍有不利')
    .replace(/^这个月（[^）]*）对(\S+?)不利.*$/, '这个月对$1稍有不利')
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
  const ks = [...new Set(xs.map((x) => (/贵人|禄/.test(x) ? `和${jw}很合` /* D-0023 第 25 点（P-05）：贵人、禄日是出生年的细节，分享不写 */ : /六合/.test(x) ? `和${who}的生肖六合` : /三合/.test(x) ? `和${who}的生肖三合` : plainXz(x, o.single, o.grave, o.owners).replace(/^这天/, '').replace(/（[^（）]*）$/, ''))))];
  // 第九轮 S3（z4-T2、z6-T6、x17-T4）：已说「和家里人的生肖六合／三合」的，「和爸妈家很合」同义，不再说
  return ks.filter((k) => !(k === `和${jw}很合` && ks.some((y) => /的生肖(六合|三合)$/.test(y)))).join('、');
}
/**
 * 升降一句（第八轮 T1、S2：不再「几部书本来算 X；升成 Y；降成 Z」逐级算账——等级第一行已说，这里只说好在哪、差在哪，结果说一次）：
 * 好的「有我出生年的「贵人」，所以更好」；坏的说碰上了什么，最后「所以差一些」（凶、大凶说「所以不宜」）；一好一坏按最终比「不看家里的情况」那一等说（第九轮 S1）。
 * 按家里情况升降过的，末尾补「不看家里的情况时是「X」」——和落地页（链接 v0）、免费看那天同一个数（S2，z4、k1）。
 */
export function tierLine(j: AlmanacJudgedData, o: { single?: boolean; owners?: Record<string, string>; jiaWord?: string; grave?: boolean } = {}): string {
  const z = j.zonghe;
  if (!z) return '';
  const jw = o.jiaWord ?? '你家';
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
    const own: Record<string, (w: string) => string> = { 空亡日: (w) => `这天是${w}出生年的空亡日（古书说办事容易落空）`, '小有不利（四煞日）': (w) => `这天是${w}的四煞日`, 羊刃日: (w) => `这天是${w}的羊刃日`, 正面相冲: (w) => `这天和${w}正面相冲`, 相冲: (w) => `这天和${w}的生肖相冲`, 相刑: (w) => `这天和${w}的生肖相刑`, 这个月相冲: (w) => `这个月和${w}的生肖相冲` };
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
    const text = why.startsWith(`和${jw}的配合：`) ? xzKinds([...(z.xz?.veto.length ? z.xz.veto : z.xz?.minor ?? [])]) : /^另有 \d+ 条旧书讲究说这天不宜/.test(why) ? '还有几条旧讲究说这天不太好' : why.split('；').map(hunShort).join('、');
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
  return oneVoice(`${line}${v0 && v0 !== z.tier ? `；不看${without}时是「${v0}」` : ''}${back}`);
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
  const line = tierLine(j, { single, owners, jiaWord, grave });
  // 「三年内升官」这类话不进分享（第四轮 E-26：给宝宝剃胎头的分享写「升官」）；第六轮 E-31：「排序参考」只给自己看
  // fix15 T2：升降一句已说的（「这天冲新娘的生肖（属牛）」），理由里不再单列一行「……，不宜」
  // 第十二轮回归 j1-8：《剋择讲义》那句在「为什么」里已去掉句尾（plainZonghe），升降一句说过的也不再单列一行
  // 第八轮 T1.3（x7）：升降一句写短了（「这个月对新娘的父母稍有不利」），按同一写法比；「没有能用的时辰」一句也只说一次（S 批附带发现）
  // 第九轮 S3（x6-B2）：「按女方生肖，八月出嫁对新娘本人不利」和升降一句「这个月对新娘稍有不利」同一件；（w6-R5）星宿说过的「值日的虚宿，老说法不吉」不再说
  const lineN = line.replace(/这天又/g, '这天'); // 第九轮 S1：往亡在前时其余写「这天又……」，比对时还原
  const said = (x: string) => !!line && (((m) => !!m && lineN.includes(`这个月对${m[1]}`))(/^按女方生肖，\S+?月出嫁对(新娘|公婆|新郎|新娘的父母)/.exec(x)) || ((m) => !!m && lineN.includes(`${m[1]}宿值日`))(/^值日的(\S)宿，老说法不吉$/.exec(x)) || lineN.includes(x) || say(lineN).includes(say(x)) || (/^另有 \d+ 条旧书讲究说这天不宜/.test(x) ? /还有几条旧讲究/.test(lineN) : /，(不宜|降一等)$/.test(x) ? ((y) => lineN.includes(y) || lineN.includes(hunShort(y)) || say(lineN).includes(say(y)))(x.replace(/，(不宜|降一等)$/, '')) : /^(这件事的时段里|交节当天)没有能用的时辰/.test(x) ? /没有能用的时辰/.test(line) : /^(《剋择讲义》|老通书说这天逢|这天有[日月]\S*食)/.test(x) /* 第二十轮 M1：已改成短白话 */ && (lineN.includes(x) || say(lineN).includes(say(x)) || ((ns) => !!ns && ns.every((n) => lineN.includes(n)))(x.match(/「[^」]+」/g)) /* 升降一句里几条连说成「又逢「天火日」」，按名目认 */)));
  return [z?.summary, line, ...(z ? (ok ? z.good : z.bad).filter((x) => !said(x)) : []), ...yxj.filter((x) => !said(x))]
    .filter((x): x is string => !!x && !x.startsWith('排序参考'))
    .map((x) =>
      x
        .replace(/。古书说(做大事碰上它，)?三年内[^；。]*$/, '')
        // 第五轮 E-31：和详情页一样说「黄道日」
        .replace(/^这天是黄道吉日$/, '这天是黄道日'), // 旧缓存的说法
    );
}

/** 分享与详情同一份「要留意」（第六轮根因④）：交节、节令、详情「留意」各条、家里人的提醒（去掉出生年细节）、和新人相刑破害、说不宜的书。 */
/** fam：分享里怎么称呼家里的人（一个人用时是「我」，为孩子办是「孩子」，第六轮回归新发现 5）。 */
export interface HeedOpts { ev?: string; jiaWord?: string; shan?: string; owners?: Record<string, string>; single?: boolean; grave?: boolean; couple?: { bride?: string; groom?: string }; xph?: string[]; fam?: string }
/** 详情「留意」的一条（服务器原文 raw）是不是升降一句（why）已说过的降等原因：归忌、往亡、气往亡、妨翁姑／父母、刑新人（第三次回归 t2 新发现 2、3）。 */
export function saidInTier(raw: string, why: string[]): boolean {
  const t = why.join('\n');
  const wg = /^(气往亡|往亡|归忌)日/.exec(raw)?.[1];
  if (wg) return new RegExp(wg === '往亡' ? '(?<!气)往亡' : wg).test(t);
  const fang = /^\S+月妨(翁姑|父母)/.exec(raw)?.[1];
  if (fang) return new RegExp(`这个月(（[^）]*）)?对${fang === '翁姑' ? '公婆' : '新娘的父母'}`).test(t); // 分享写短（这个月对公婆），详情、日课单照服务器原文（这个月（节气月十二月）对公婆）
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
  if (late) { const m = /^只有北京时间 ?(\d+):(\d{2}) ?以后能用/.exec(late); items.push({ code: m ? `J${m[1]}${m[2]}` : late.startsWith('这天没有能用的时辰') && /才交/.test(late) ? 'J' : late.includes('没有能用的时辰') ? 'D' : '', text: m ? heedFromCodes(`J${m[1]}${m[2]}`)[0] : late.startsWith('这天没有能用的时辰') && /才交/.test(late) ? heedFromCodes('J')[0] : late.startsWith('这天没有能用的时辰') ? HEED_CODE.D /* fix15（u3 文字 4）：不再「时段里没有能用的时辰，这天没有能用的时辰」说两遍 */ : late.includes('没有能用的时辰') ? `${HEED_CODE.D}，${late.replace(/：.*$/, '')}` : late.replace(/：.*$/, '') }); }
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
    items.push({ code, text: code ? HEED_CODE[code] : c.text.replace(/^(?!《[^》]+》：)([^：（]*)：/, '$1，') /* 第二十轮 L12：括号里的「名目：」不改 */ }); // 第十二轮回归 j1-8：「《剋择讲义》：」的冒号不改逗号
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
    if (/^(坐向专忌|坐向没定兼向|落枕空亡：|三刑：|回头贡杀：|寸土无光|真三杀|入地空亡|日克山家|年家(五黄|暗建)到坐山|坐山忌月|坐山另有|坐山所喜：|真禄马贵人到山向：|紫白到坐山)/.test(n)) { items.push({ code: '', xz: true, text: plainXz(n, o.single, o.grave, o.owners) }); continue; }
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
/** 第八轮 R13-1（k14）：六十女时辰的名目，分享、详情里说白话（转给家人看得懂）。 */
const SIXTY_SAY: Record<string, string> = { 夫星绝墓死: '老书说对丈夫不利', 反目: '老书说夫妻失和', 箭刃: '老书说不吉', 天嗣绝墓死: '老书说对子嗣不利', 河上翁杀: '老书说对公公不利' };
/** who：安床、安灶看的是女方（女主人），婚嫁看新娘（第八轮 T6.2：几条合成一句，名目只说白话）。 */
export function hourBanSay(texts: string[], who = '新娘'): string {
  const ms = texts.map((c) => HOUR_BAN.exec(c)).filter((x): x is RegExpExecArray => !!x);
  return ms.length ? `这天时辰不要选${[...new Set(ms.map((x) => x[1]))].map((z) => `${z}时（${[...new Set(ms.filter((x) => x[1] === z).map((x) => (x[2] === '孤辰寡宿' ? guSuName(z) : SIXTY_SAY[x[2]] ?? x[2]) /* fix16 C1-08：说是孤辰还是寡宿；第八轮 R13-1：别的名目说白话 */))].join('、').replace(/、老书说/g, '、') /* 第九轮 X5（z5-A2）：「老书说」只说一次 */}）`).join('、')}（按《剋择讲义》看${who}的出生年）` : '';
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

/** 冲煞一句（第四轮 E-10：选日子的分享也要写冲哪个属相；E-20：「属猴的亲友当天回避」太硬）。 */
const SHA: Record<string, string> = { 申: '南', 子: '南', 辰: '南', 寅: '北', 午: '北', 戌: '北', 巳: '东', 酉: '东', 丑: '东', 亥: '西', 卯: '西', 未: '西' };
/** 这天煞在哪一方（日支三合局的对冲方，第五轮 F-34：出行不宜往这边去）。 */
export const shaOf = (ganzhi: string) => SHA[ganzhi[1]] ?? '';
/**
 * 第五轮 E-09、B-04：names＝「我家」里冲到的人（点名，只作提醒）；known＝填了「我家」、家里人都核过没冲到；small＝考试、理发这类个人小事。
 * 后两种只写冲煞；其余写「属×的家人当天留意即可」（D-0022 第 5 点：不再叫人「请择日师再看」）。
 */
export const ZANG_EV = new Set(['anzang', 'pochou', 'gaizang', 'saomu', 'chuling', 'chengfu', 'shoumu', 'rulian', 'chubin', 'shigu', 'libei', 'anling', 'shengji', 'hulingcuo', 'rulingcuo', 'fuzang']);
const KID_EV = new Set(['manyue', 'bairi', 'titai', 'duanru', 'zuolan']);
/** 不用家里人出面的事（开业、签约、入职这类，「事业财务」一组）。 */
export const BIZ_EV = new Set(['kaiye', 'qiyue', 'shoucai', 'jiechu', 'shangren', 'xingfan', 'shoufeng', 'shangshu', 'susong', 'kezhang']);
/** 冲到不主事的家人怎么办，按事说（fix16 B1-02：丧事不说「要去的可以另挑」，签约、入职不叫宝宝、配偶「要去的另挑」）。 */
// 婚嫁、订婚：婚期是新人的，家里人（尤其看别人婚期时）不说「另挑」，到场的留意即可（fix16 B1-03）
// 第九轮 S7（n1-T1）：丧事不说两个「即可」；S3（x8-B2）：订婚说「订婚日子」，不说婚期
export const minorWay = (ev?: string) => (ev && ZANG_EV.has(ev) ? '入殓、封棺、下葬时回避一下' : ev && BIZ_EV.has(ev) ? '不用出面就不碍事' : ev === 'jiaqu' ? '婚期按新人定，不必为此另挑' : ev === 'dinghun' ? '订婚日子按新人定，不必为此另挑' : '要去的可以另挑');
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
    rest.length ? [rest, `当天留意即可，${minorWay(ev)}`] : null, // 第八轮 R5：不说「不主事」
    pt.length ? [pt, '只作提醒，要一起出面的可以另挑'] : null,
  ].filter((x): x is [string[], string] => !!x);
  return g.map(([n, t]) => (bare && g.length === 1 ? t : `${n.join('、')}${t}`)).join('；');
}
/** 最吉卡、候选、免费预告里冲到家里另一位（夫妻另一位、办酒的爸妈）的后半句，已说过「只提醒、不降等」（fix16 B1-02 a、c）。 */
// 第九轮 S7（k21-R6、z14-A4）：搬家全家都去、装修动工不是人去，不说「X也要去的，可以另挑」（返回空，调用处不接）
const HOUSE_EV = new Set(['banjia', 'zhuangxiu', 'dongtu', 'xiuzao', 'shangliang', 'anmen', 'anzao', 'xiuchu', 'nibi', 'gaiwu', 'chaiwu', 'pingji', 'zhuqiang']);
export const spouseWay = (n: string, ev?: string) => (ev && KID_EV.has(ev) ? `${n}要${ev === 'manyue' || ev === 'bairi' ? '到场' : '在场'}，介意的可以另挑` : ev && BIZ_EV.has(ev) ? `${n}不用出面就不碍事` : ev && HOUSE_EV.has(ev) ? '' : `${n}也要去的，可以另挑`);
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
    const way = w === '要去的可以另挑' ? (o.ev === 'chuxing' ? '，也要去的可以另挑' /* 第八轮 S3④：出行冲妻子，和今日分享同一句 */ : '') : `，${w}`;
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
  return o.known && o.who !== '孝子' ? head : `${head}；属${a}的${o.who ?? '家人'}当天留意即可`;
}
/** 服务器「日冲属×：……」那一条（安葬：过世的人降一等、孝子只提醒；上梁：宅主不用）。 */
const CHONG_RULE = /^日冲属.：/;
/**
 * 冲煞一句里补上这件事对冲的讲究（第二次回归 s4 新发现 4、s2：「要留意」说「属兔的孝子当天留意」，下一行又说「属兔的家人当天留意」；
 * 「过世的人属虎的，安葬降一等」下一行「属虎的家人当天留意即可」）。同一个冲只在这一句说一次。
 * dead：已填过世的人（升降一句已按他算过，不再说「过世的人属×的降一等」）。
 */
export function chongRule(cautions: string[], dead = false): { lead?: string; who?: string } {
  const m = /^日冲属(.)：(过世的人|宅主)/.exec(cautions.find((c) => CHONG_RULE.test(c)) ?? '');
  if (!m) return {};
  return m[2] === '宅主' ? { lead: `房主属${m[1]}的不要用这天`, who: '其他家人' } : { lead: dead ? undefined : `过世的人属${m[1]}的，安葬降一等`, who: '孝子' };
}
/** 落地页的冲一句（第二次回归 s4 新发现 4：安葬、上梁和分享文字冲煞一句同一说法，见 chongRule）。 */
/** small：考试、理发这类个人小事（同 chongLine small），只说冲谁，不提家人。 */
/**
 * cg：这天正冲的生年干支（日柱天克地冲那一年）。落地页不知道分享人那边冲到谁（名字不进链接），fix16 B2-06d（r3·k9）：
 * 分享文字写「正冲合伙人老王…最要避开」，落地页却只说「家人当天留意即可」——给了 cg 就把哪一年生的是正冲说出来，轻重和分享文字一致。
 */
// 第八轮 S5（w10）：收件人自己填了「我家」的，冲到他家里谁也点名（mine：收件人家里属这个生肖的人）
// 第九轮 S2（w10-B3、x1-B2、x3-B3）：mine 可直接给今日页同一句（common.tsx chongSay），正冲不再说轻成「当天留意即可」
export const snapChongLine = (ev: string, a: string, small = false, cg = '', dayGz = '', mine: string[] | string = []) => snapChong0(ev, a, small, cg, dayGz) + (typeof mine === 'string' ? (mine ? `按你填的「我家」，${mine}。` : '') : mine.length ? `按你填的「我家」，${mine.map((n) => (n === '你' ? '你自己' : n)).join('、')}属${a}，当天留意即可。` : '');
const snapChong0 = (ev: string, a: string, small = false, cg = '', dayGz = '') =>
  cg && !small && ev !== 'anzang' && ev !== 'shangliang' ? `这天冲属${a}的人：${(dayGz ? zhengOf(dayGz) : zhengPair(cg)).map((g) => `${g}年（${gzYears(g)}）`).join('、')}生的是正冲，${ZANG_EV.has(ev) ? '入殓、封棺、下葬那一刻回避一下' /* 第八轮第二轮 pick#6（x20-T3）：丧事和详情「孝子当天留意」同一轻重 */ : '古书说最要避开'}；其余属${a}的当天留意即可。` : ev === 'anzang' ? `这天冲属${a}的人：属${a}的孝子当天留意即可。` /* 第九轮 S2（w6-B3、x3-B5）：不写「过世的人属×的，安葬降一等」假设句；过世的人真被冲时链接带 wc */ : ev === 'shangliang' ? `这天冲属${a}的人：房主属${a}的不要用这天；属${a}的其他家人当天留意即可。` : small ? `这天冲属${a}的人。` : `这天冲属${a}的人；属${a}的家人当天留意即可。`; // 第三次回归 t2（fx3 照实记录①）：和分享文字冲煞一句、选日子详情同一说法（chongLine）
/** 某个生年干支最近两轮的公历年（立春换年；落地页说正冲用）。第八轮 R12-2：九十岁以上的不列（和今日页冲煞一段同一截断）。 */
const gzYears = (gz: string) => { const i = [...Array(60).keys()].find((k) => '甲乙丙丁戊己庚辛壬癸'[k % 10] + ZHI[k % 12] === gz) ?? 0; const now = new Date().getFullYear(); const y = 1984 + i + (1984 + i > now ? -60 : 0); return `${[y - 60, y].filter((x) => x >= 1901 && now - x + 1 <= 90).join('、')} 年`; };
/**
 * 第八轮 R12-1：日柱天克地冲的生年有两个（这天的天干克它、它克这天的天干，和今日页 tkdc、分享图同一份）；
 * 落地页只拿到撕页的「日冲」那一个（这天克它的），另一个天干往后数两位（庚申→壬申）。
 */
const zhengPair = (cg: string) => [cg, '甲乙丙丁戊己庚辛壬癸'[('甲乙丙丁戊己庚辛壬癸'.indexOf(cg[0]) + 2) % 10] + cg[1]];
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
}
/** 喜事（ui/common.tsx XI_SHI 同一组；domain 不引 ui）。 */
const XI_SHI = new Set(['婚嫁', '订婚定亲', '安床', '宴客开席', '满月酒', '开业开张', '搬家入宅', '求子', '收养入赘', '认亲结拜', '冠笄成人礼']);
export const MINE_NOTE = '这里的宜忌按我家的出生年、房子朝向调过，和别人手机上看到的可能不一样';
/** 没填房子朝向（不看房子）时（fix16 A23）。 */
export const MINE_NOTE_YEAR = '这里的宜忌按我家的出生年调过，和别人手机上看到的可能不一样';
/** 第九轮 S4（k9-T1）：一个人用时说「按我的出生年」，不说「我家」。 */
const mineNote = (noHouse?: boolean, single?: boolean) => (single ? (noHouse ? MINE_NOTE_YEAR : MINE_NOTE).replace('我家的', '我的') : noHouse ? MINE_NOTE_YEAR : MINE_NOTE);
/** 宜栏空时也写一句（第四轮 E-15：只写忌，发出去看着都是不好）。 */
// D-0022（H-30）：和今日页通用宜栏空时同一句
export const YI_NONE = '没有特别宜办的大事';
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
const farBad = (h: Pick<ZiliaoHour, 'notes'>) => h.notes.some((n) => n.startsWith('出门注意') || n.startsWith('嫁娶、上任、修造注意'));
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
  if (short) return rest.length ? `，出远门挑${am ? '清早' : ''}${rest.join('')}时` : share ? '，出远门另挑时辰' : '，出远门的时辰见下'; // 第八轮 D2（w10-T5）
  return rest.length ? `（坐车、开车出远门的挑${am ? PERIOD.卯 : `${rest.join('、')}时`}）` : `（坐车、开车出远门的${share ? '这几个时辰都不合适，另挑' : '另看下面「出远门」一行'}）`;
}
/** 第八轮二 today#4（D2-1，k22）：白天（7–21 点）一个能推荐的都没有、只剩清早或夜里的，先说「白天没有合适的时辰」，不直接推凌晨 3–5 点。 */
const nightHead = (pick: { zhi: string }[]) => (pick.some((h) => isDayHour(h.zhi)) ? undefined : `白天没有合适的时辰；${pick.every((h) => h.zhi === '卯') ? '清早' : '夜里'}可用：`);
/**
 * 第九轮回归（x17-B1、x6-R1）：今日页首屏好时辰一行与分享同一挑法——h 是今天此刻的钟点（不是今天不给）：已过的推荐不再写，按还没过的重挑；
 * 白天都不行时，跨交节那个时辰交节以后能用的一段说出来（jh），不说「白天没有合适的」。
 */
export function todayHoursAhead(hours: ZiliaoHour[], h?: number) {
  const gone = (zhi: string) => h !== undefined && ZHI.indexOf(zhi) * 2 + 1 <= h; // 这一天的子时是前一天 23–1 点，过了 1 点就算已过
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
export function todayHoursShare(hours: ZiliaoHour[] | undefined, noFar = false, h?: number): string | undefined {
  const { past, ahead, jh, still } = todayHoursAhead(hours ?? [], h);
  const line = jh ? `好时辰：${jieAfterLabel(jh)}` : todayHoursLine(ahead, noFar);
  return line ? (still ? line.replace(/^[^：]*：/, still) : line) : past.length ? '今天的好时辰都已过' : undefined;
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
  return `${head ?? '好时辰：'}${pick.map((h) => h.zhi).join('')}时（${spans.map(([a, b]) => `${a}–${b}`).join('、')} 点${lv}）${noFar ? '' : farPickSay(pick, far, true, false, alt)}`;
}
/** taishen：今日页「胎神」那一行（ziliao 的 taishen.now）；冲煞取自撕页（第三轮 E-05：分享缺胎神、冲煞）。 */
/** more：节俗一句、交节那句（jiaojie.ts）、这一天的链接（第五轮 E-22：亲戚点开看到的是分享的那天）。 */
/** night：理发、洗澡、看病、考试里这天时段没有能用时辰的（交节当天，和今日页总评同一份，第七轮 J3）。 */
/** chong：按我家这天冲到谁那一句（今日页顶上同一句，第七轮 k9：页面说冲属龙，分享没提）。 */
/** wg：这天出行逢往亡、归忌（常看「出行」同一份，fix15 T5：宜栏有出行远行、页面「出远门」一行说归忌，分享原来不提）。 */
/** me：冲到主事的人时他的称呼（第八轮 F22：和今日页总评同一句）。 */
/** own：按我家才不宜的小事、按谁的出生年（第八轮二 today#6，和今日页总评同一份 plain.ts smallOwn）。 */
/** single：「我家」是一个人（第九轮 S4 k9-T1）；clock：页面的「现在」（nowClock，第九轮 S4：非今天不说「今天」，好时辰都过了带「还能用」）。 */
export type TodayMore = { okTail?: string; jiesu?: string; jiaojie?: string; url?: string; night?: EventId[]; chong?: string; wg?: string; noHouse?: boolean; noFar?: boolean; me?: string; own?: SmallOpt['own']; single?: boolean; clock?: { day: string; h: number } };
export function todayShare(leaf: Pick<AlmanacLeafData, 'date' | 'lunarLabel' | 'ganzhi' | 'huangHei' | 'yi' | 'ji'> & Partial<Pick<AlmanacLeafData, 'chong' | 'chongGanzhi' | 'sha' | 'festival' | 'jieqi' | 'tiers' | 'smallWhy'>>, hours?: ZiliaoHour[], taishen?: string, mine = false, fang?: string, more: TodayMore = {}): TodayShare {
  const [, day, week] = /^(.*?)（(.*)）$/.exec(dateLabel(leaf.date))!;
  // 第九轮 S4（x18-B2）：分享人口吻，「按你的出生年」写「按我的」
  const o = { okTail: more.okTail, night: more.night, me: more.me, own: more.own && { ...more.own, who: more.own.who === '你' ? '我' : more.own.who }, smallWhy: leaf.smallWhy };
  const d0 = new Date();
  const isToday = leaf.date === (more.clock?.day ?? `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`);
  // 第七轮 J10：「宜」只列按这件事合看也吉的（页面宜栏旁标了「按这件事合看：凶」的不当宜发出去）
  // 第八轮 S4①（w7、x8）：赤狗日（正月初三）页面在喜事旁注「闽台俗忌办喜事」，同图节俗栏又写「不办喜事」——分享的宜里不列喜事，免得自相矛盾
  const chigou = leaf.lunarLabel === '正月初三';
  // 第八轮二 share#5（S4-1）：总评第一句也不举喜事（原「宜理发剃头、祭祀拜神、订婚定亲等」）
  const s = leafSummary(leaf.huangHei, leaf.yi, leaf.ji, '这天', leaf.tiers, chigou ? leaf.yi.filter((x) => XI_SHI.has(x)) : [], o);
  // 第九轮 S4（z8-B1）：诸事不宜、月忌那天按各件事合看仍吉的大事（签约……），页面宜栏列了，分享同一份（common.tsx yiList）
  const bigAdd = leaf.ji.includes('诸事不宜') || laoJi(leaf.ji) ? bigOkLabels(leaf.tiers).filter((l) => !leaf.yi.includes(l)) : [];
  const top = yiTop([...goodYi(leaf.yi, leaf.tiers), ...bigAdd].filter((x) => !(chigou && XI_SHI.has(x)))).map(showLabel);
  // 节日、节气当天写上名字（第四轮 E-34：冬至当天分享图没写冬至）
  const jie = [leaf.festival, leaf.jieqi].filter(Boolean).join(' · ');
  const leafLabel = showLabel;
  const jiEv = leaf.ji.filter((x) => LEAF_EVENT.has(x)).map(leafLabel);
  const marks = leaf.ji.filter((x) => !LEAF_EVENT.has(x) && x !== '诸事不宜');
  // 第二次回归 A-07、新发现 3、4（分享同一口径）：黑道日「今天宜……」只举按这件事合看也吉的；宜栏空又有小事不宜的，不说「宜平常干活、出门、买卖」，照总评说
  const goodRaw = yiTop(goodYi(leaf.yi, leaf.tiers).filter((x) => !(chigou && XI_SHI.has(x))));
  const good = goodRaw.map(showLabel);
  // 第七轮 k9：页面总评是「不算吉日，但宜……」的，分享照页面这一句（不另写「今天宜……」）；黑道日的「今天宜」只替「不太吉利」那一种（D-0022 第 34 点）
  // 第八轮二 today#2（D8-1／F22）：冲到主事人那天（「今天冲Kelly，没有特别宜Kelly办的事」）和页面同一句，不改成「今天宜满月酒、百日宴」
  const black = !s.text.startsWith('总的来说：不算吉日') && !(more.me && s.text.includes(`没有特别宜${more.me}办的事`)) && leaf.huangHei === '黑道' && !leaf.ji.includes('诸事不宜') && !laoJi(leaf.ji) && (good.length > 0 || (!leaf.yi.length && !smallOff(leaf.tiers, o).length));
  // fix16 A13、A14：节日页面第一句（春节「出远门最好改天」、冬至「做冬、拜祖先」）分享文字、分享图也带上，和页面同一句
  const fl = festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji);
  const out: TodayShare = {
    date: day,
    week,
    lunar: `农历${leaf.lunarLabel} · ${leaf.ganzhi}日${jie ? ` · ${jie}` : ''}`,
    // 分享里没有「下面」的时辰表；「不太吉利」的大字没人愿意发，说成能做什么（第四轮 E-31）
    // D-0022 第 34 点（H-39）：黑道日的今日图用「今天宜……」开头
    // 第七轮 J4（k4）：节日先说了节俗的，「吉利的一天」后面不再接「宜认亲结拜、学手艺」，和今日页同一句（common.tsx 节日缩写）
    summary: festNoTravelDup(fl, !black && s.good && festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji) && s.text.startsWith('总的来说：吉利的一天') ? s.text.replace(/^总的来说：/, '').replace(/，宜[^；。]*/, '') : !black && festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji) && /，只宜/.test(s.text) ? s.text.replace(/^总的来说：/, '').replace(/，只宜[^；。]*/, '') : black ? blackDay(leaf.date, exampleOf(goodRaw).map(showLabel), leaf.ji.includes('出行远行'), goodRaw.length > exampleOf(goodRaw).length) : s.text.replace(/^总的来说：/, '').replace('挑下面的好时辰', '挑好时辰').replace('不太吉利，大事最好另挑日子。', `这天办大事最好另挑日子，${smallSay(leaf.tiers, o)}。`)),
    good: s.good && !black,
    yi: top.slice(0, 6),
    more: top.length > 6,
    ji: jiEv.slice(0, 4),
    jiMore: jiEv.length > 4,
    // 第六轮 E-03：「月破（破日）」不再套括号
    // 2026-12-17：诸事不宜而没有别的名目（七夕那种）原来空着，忌栏只剩一两件事，像是大事都能办
    jiNote: marks.length ? `逢${marks.map((x) => x.replace(/（.*?）$/, '')).join('、')}` : leaf.ji.includes('诸事不宜') ? '诸事不宜' : '',
    jiesu: more.jiesu?.replace(/[。；，\s]+$/, '').replace(/^[^：。]{1,4}：/, '') ?? '', // 日期一行已写节日名，不再「节俗：冬至：」
    jieTime: more.jiaojie?.split('：')[0] ?? '',
    hours: todayHoursShare(hours, more.noFar, isToday ? more.clock?.h : undefined), // 第九轮回归（x17-B1、x6-R1）：和首屏同一句（已过的不先写、交节后能用的写出）
    // fix16 A18（x18）：页面冲煞栏写的是这天天克地冲的那几个生年（乙丑、癸丑都是正冲），分享同一份，不只写冲的那一个干支
    chongsha: leaf.chong ? `冲${leaf.chong}（${zhengOf(leaf.ganzhi).join('、') || leaf.chongGanzhi}正冲），煞${leaf.sha}` : '',
    // 胎神只留占方一句，句末带句号（第四轮 E-31、E-32：「家里没有孕妇不用管」多余又少句号）
    taishen: taishen ? `${taishen.replace(/家里没有孕妇不用管。?/, '').replace(/[。；，\s]+$/, '')}（家有孕妇留意）。` : '',
    // 第九轮 S4（k6-T1）：「这天冲我（属兔）：我办的大事这天不太合适」→「这天冲我（属兔），我的大事另挑」
    mine: [more.chong?.replace(/：我办的大事(?:这天不太合适|另挑日子)/g, '，我的大事另挑'), mine ? mineNote(more.noHouse, more.single) : ''].filter(Boolean).join('；'),
    // 第九轮 S4（x19-B1、z10-B2）：出远门的讲究单独一行，非今天不说「今天」
    far: more.wg && leaf.yi.includes('出行远行') ? (more.wg.includes('归忌') ? `逢归忌，${isToday ? '今天' : '这天'}出门可以，回家、回程的另挑一天` /* 第八轮 D9（x16）：同图宜栏有出行，不读成别出门 */ : '老说法这天不利远行，能改就改') : '',
    fang: fang ? `${fang.replace(/，贵神.*$/, '').replace(/[。；，\s]+$/, '')}。` : '',
  };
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
/** 看病的时辰一句（分享文字用；页面上页顶已说）。 */
export const QIUYI_HOURS = '看病的时辰听医院安排，急病照常去';
/**
 * 分享末行的钟点说法（fix16 B2-07，r1·x17 多伦多）：收件人多在国内，「当地」不知是哪里——东八区或选了「按北京时间排」写北京时间；
 * 海外写分享人当地，比北京早／晚几小时（按那一天算，夏令时跟着走）。
 */
export function clockSay(date: string): string {
  const zone = chosenZone(); // 已含 D-0024 第 25 点：当前这一套「我家」记的北京时间
  // 2026-12-17 创始人：「比北京晚多少小时不需要，都是当地时间起的」——不写时差；只在选了别处办事地时写哪里的时间
  if (zone && zone !== 'Asia/Shanghai') return `时辰按${cityName(zone)}时间`;
  // 第九轮 S4（x7-B2、x10-T2）：人在海外、按手机所在地排的，也写是哪里的时间（国内的爸妈会按北京时间读）；不写时差（2026-12-17 创始人）
  if (!zone && overseas(Date.parse(`${date.slice(0, 10)}T12:00:00Z`))) { let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* 取不到时区名说「当地」 */ } const n = tz && tz !== 'Asia/Shanghai' ? cityName(tz) : '当地'; return n === '当地' ? '' /* 说不出是哪里的不写（x17：「当地」收件人不知是哪里） */ : `时辰按${n}时间`; }
  return '';
}
/** 只给写了钟点的分享标时区。开席有时会写午宴、晚宴的时段，看病听医院安排则不标。 */
export function shareClock(date: string, hours?: string): string {
  return hours && (HOURS_LINE.test(hours) || /^开席不择时：.*\d+–\d+ 点/.test(hours)) ? clockSay(date) : '';
}
export function todayShareText(leaf: Parameters<typeof todayShare>[0], hours?: ZiliaoHour[], taishen?: string, mine = false, fang?: string, more: TodayMore = {}): string {
  const t = todayShare(leaf, hours, taishen, mine, fang, more);
  return follow([
    `${t.date}（${t.week}） ${t.lunar}`,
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

/** 这天冲哪个生肖（日支对冲）：婚嫁分享写「属 X 的亲友回避」（第三轮 E-05）。 */
export const chongOf = (ganzhi: string) => { const i = '子丑寅卯辰巳午未申酉戌亥'.indexOf(ganzhi[1]); return i < 0 ? '' : '鼠牛虎兔龙蛇马羊猴鸡狗猪'[(i + 6) % 12]; };
/** placeLine：按谁、按哪一处算（第四轮 E-04，不带自己起的处所名）；note：分享人自己加的一行（店名、队名电话，第四轮 E-07）。 */
/** 选日子分享的选项。jiaWord：「和你家很合」的「你家」（分享人口吻）；chong：冲到谁（chongLine）；fang：出行、婚嫁、开业的喜神财神方位（第五轮 E-38）。 */
/** leaf、needCouple：还没有这件事的结论时（婚嫁没选新人生肖、只看黄历），复制文字带这一天通用的宜忌和一句该做什么（fix15 T13，n4：原来只有日期）。 */
export interface DayShareOpts { previewTier?: string; previewMine?: boolean; leaf?: Pick<AlmanacLeafData, 'yi' | 'ji'> & Partial<Pick<AlmanacLeafData, 'lunarLabel' | 'tiers'>> | null; needCouple?: boolean; fam?: string; shop?: boolean; ban?: Set<string>; date: string; eventLabel?: string; judged?: AlmanacJudgedData | null; coupleLine?: string; url?: string; hours?: ZiliaoHour[]; win?: string; placeLine?: string; owners?: Record<string, string>; single?: boolean; note?: string; jiaWord?: string; chong?: { names?: string[]; zheng?: string[]; known?: boolean; small?: boolean; parents?: string[] }; fang?: string; ev?: string; shan?: string; grave?: boolean; couple?: { bride?: string; groom?: string }; xph?: string[]; taishen?: string; topSaid?: Set<string>; img?: boolean; /** 第九轮 K1：两位的叫法，同选日子页 */ who?: WhoWords }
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
/** img：分享图上（只有二维码，第八轮 S6：说「扫码能看到」，不说「打开链接」）。 */
export function shortHeed(xs: string[], n = 3, tips = 0, img = false): string {
  // D-0029 第 3 点：只提醒、不改等级的（tips 条）不进分享，末尾一句说还有几条
  const see = img ? '扫码能看到' : '打开链接能看到';
  const tipTail = tips ? `另有 ${tips} 条旧俗讲究，${see}` : '';
  if (xs.length <= n && tipTail) return [shortHeed(xs, n), tipTail].filter(Boolean).join('；');
  // 1.31.0：订婚、婚嫁等也有了《剋择讲义》可制项，排在相刑破害之后（真正最后；不超过条数时也挪到最后）
  const rank = (t: string) => (/时辰不要选|没有能用的时辰|交节|以后能用/.test(t) ? 0 : /归忌|往亡/.test(t) ? 1 : /^《剋择讲义》.*只提醒（等级不变）/.test(t) ? 4 : /(相刑|相破|相害)（只提醒）|古书说主|古书歌诀|古书说夫妻|古书说对|只提醒（等级不变）/.test(t) ? 3 : 2);
  if (xs.length <= n) return [...xs.filter((t) => rank(t) < 4), ...xs.filter((t) => rank(t) === 4)].join('；');
  const keep = xs.map((t, i) => ({ t, i, r: rank(t) })).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, n).sort((a, b) => a.i - b.i);
  return `${keep.map((x) => x.t).join('；')}；另有 ${xs.length - n + tips} 条小提醒${tips ? '和旧俗讲究' : ''}，${see}`;
}
/** 日子常定死的事（ui/common.tsx FIXED_DAY 去掉看病：看病另有「时辰听医院安排」）。 */
const FIXED_EV = new Set(['kaoshi', 'qiyue', 'chuxing']);
/** 不是好日子时那一句（和详情 PickView 同一说法，D-0024 第 11 点：出行能改期的挑个好日子）。 */
export const fixedSay = (ev: string, tier: string) => {
  const what = ev === 'kaoshi' ? '考试、面试' : ev === 'qiyue' ? '签约' : '出远门'; // 第九轮 X11（v8-T5）：平常出门照常，不宜的是出远门
  const go = ev === 'kaoshi' ? '挑个好时辰出门' : '挑个好时辰';
  return /凶/.test(tier) ? `这天不宜${what}；${ev === 'chuxing' ? '能改期的挑个好日子，' : ''}日子已定改不了的，${go}` : `这天不算好日子；${ev === 'chuxing' ? '出门能改期的挑个好日子，日子定了的，' : `${what}的日子定了就照常去，`}${go}`;
};
/** 分享图、复制文字共用的几行：理由、要留意、冲煞、好时辰、方位、胎神。heedCodes：链接里的「要留意」短码。 */
/** D-0037 Q5：天嗣（「这天的天干克新娘出生年的天干，老书说对求子不太顺」）不进分享——发给父母、长辈的不说生孩子的事；页面详情照说。 */
const TIANSI = /天嗣/;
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
export function dayShareLines(o0: DayShareOpts & { judged: AlmanacJudgedData }): { why: string[]; heed: string; heedCodes: string; chong: string; hours?: string; fang: string; taishen: string } {
  const o = { ...o0, judged: noTianSi(o0.judged) };
  // 几部书怎么说、升降一句总在前两条，其余好处、坏处再补一条（E-26：降等原因不被截掉）
  // 第七轮 C1：海外按当地钟点的等级和北京不同的，先说一句（收到的人多在国内）
  const tzLine = tzDiffSay(tierOf(o.judged), o.judged.tzDiff, '分享人');
  // 第九轮 S3（x20-T1）：丧事给长辈看，理由只留几部书怎么说和升降一句
  const zang0 = o.grave || (!!o.ev && ZANG_EV.has(o.ev));
  const why = [...(tzLine ? [tzLine] : []), ...shareReasons(o.judged, o.owners, o.single, o.jiaWord, o.grave).slice(0, zang0 ? 2 : 3)];
  const items = heedItems(o.judged, why, { ev: o.ev, jiaWord: o.jiaWord, shan: o.shan, owners: o.owners, single: o.single, grave: o.grave, couple: o.couple, xph: o.xph, fam: o.fam });
  // 第六轮 C-10：下拉选的新人生肖冲到的时辰也不进分享
  const ban = new Set([...bannedHours(o.judged.cautions), ...(o.ban ?? [])]);
  // fix14 K14（x19）：满月酒、宴客不择时，分享也带详情页同一行开席说法（以前整行不带，家族群最关心几点）
  // fix14 K12：日子定了的（头七、冬至）不论等级都帮着挑时辰
  // fix16 B2-09（r2·x3）：看病和详情同一句「时辰听医院安排」（D-0023 第 24 点），不推时辰、不说和谁相刑
  // 第八轮 S3③（m5）：考试、签约、出行这类日子常定死的，不是好日子也和详情一样说「日子已定改不了的，挑个好时辰」并给好时辰（common.tsx FIXED_DAY 同一组）
  // 第九轮 S1（x10-B2）：出行只因归忌降等的，升降一句已说「出发可以，回程另挑」，不再接「这天不宜出门」，好时辰照给
  const goOut = o.ev === 'chuxing' && why.some((w) => /出发可以/.test(w));
  const fixedLine = !goOut && o.ev && FIXED_EV.has(o.ev) && !isGood(o.judged) && !fixedOf(o.ev, o.judged) && !noHourDay(o.judged) ? fixedSay(o.ev, tierOf(o.judged)) : '';
  const hl = o.ev === 'qiuyi' && o.hours?.length ? QIUYI_HOURS : isGood(o.judged) || fixedDay(o.judged.cautions) || fixedLine || goOut || (o.ev === 'kaoshi' && !noHourDay(o.judged)) /* D-0037 Q7 B：考试第一行已说照常去，好时辰照给 */ ? (o.ev === 'manyue' || o.ev === 'bairi' || o.ev === 'yanke' ? `${banquetLine(o.hours)}${o.ev !== 'yanke' ? babyDayHours(o.hours, ban, o.win) : ''}` : hoursLine(o.hours, ban, o.win, o.ev, bannedHours(o.judged.cautions))) : undefined;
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
  return {
    why: [...why, ...(fixedLine ? [fixedLine] : [])].map(noDownSay),
    // 第八轮 S6：「另有 N 条旧俗讲究」和详情折叠同一个认法（isOldTip），页顶已说的不算；S3⑤：闽台通书的说法、按《剋择讲义》看新娘出生年的时辰（推荐的时辰已避开）也不进「要留意」
    // 第八轮 X9-3（k23）：丧事的分享（文字和图同一份），名目（勾绞、土禁、八座冰消、病符……）排到最后，条数多时先收进「另有 N 条」，长辈先看到白话的几条
    // 第八轮二 share#9（x20-W4、X9-3）：丧事分享只说白话——带书名、神煞名目（天兵时、勾绞、土禁、暗建……）的几条不进「要留意」，并进「另有 N 条」
    heed: noDownSay(((ts) => { const zang = o.grave || (!!o.ev && ZANG_EV.has(o.ev)); const term = zang ? ts.filter(zangTerm) : []; return shortHeed(ts.filter((t) => !term.includes(t)), zang ? 2 : 3 /* 第九轮 S6（z9-T4、x20-T1）：丧事（给长辈看）「要留意」只留两条，文字和图同一份 */, zang ? 0 /* 第九轮回归（x20-T1）：丧事不再接「另有 N 条旧俗讲究」，长辈看的版本只留要紧的 */ : items.filter((x) => x.text && !x.xz && isOldTip(x.text) && !top.has(x.text)).length + term.length, o.img); })(items.map((x) => x.text).filter((t) => t && !(hl && /没有好时辰/.test(hl) && t.startsWith(HEED_CODE.D)) /* 第九轮 S3（w7-R6）：好时辰一行已说时段外，不说第二遍 */ && !isOldTip(t) && !yearWide(t.replace('送亲的人，', '送亲的人：')) && !/按《剋择讲义》看(新娘|女方)的出生年）$/.test(t)))),
    heedCodes: items.map((x) => x.code).filter(Boolean).join('.'),
    chong: chongLine(o.judged.ganzhi, { ev: o.ev, ...o.chong, names: o.chong?.names?.filter((n) => !counted.has(n)), ...chongRule(o.judged.cautions, (o.grave && o.jiaWord === '过世的人') || !o.judged.zonghe?.xz?.notes.some((n) => /冲祭主本命/.test(n)) /* 第九轮回归（n3-RT3）：没填过世的人也不出假设句（说了冲主祭的人的照旧） */) }),
    // 第二次回归 C-15（D-0023 补记）：推荐的好时辰不再叫人避开
    // 第八轮 T1.4（k9、z11）：分享的好时辰只列时辰，和谁相刑、相破、相害留在详情（原来接「X时和店门朝向相害，不碍事」）
    hours: hl,
    fang: o.fang ? `方位：${o.fang.replace(/，贵神.*$/, '').replace(/[。；，\s]+$/, '')}` : '',
    // 第六轮 E-28：详情提醒胎神的（家有孕妇、动房子的事），分享也带，和今日分享同一句
    taishen: o.taishen ? `胎神：${o.taishen.replace(/家里没有孕妇不用管。?/, '').replace(/[。；，\s]+$/, '')}（家有孕妇留意）` : '',
  };
}
/** 丧事分享里不说的一条（带书名、神煞名目，第八轮二 share#9）。 */
export const zangTerm = (t: string) => ZANG_TERM.test(t) || /《/.test(t);
const ZANG_TERM = /勾绞|土禁|八座冰消|病符|铅弹子|重丧|重复日|天贼|魁罡|河魁|天罡|阴错|阳错|天兵|暗建|五黄|日流太岁|坐向专忌|卷[一二三四五六七八九十]/;
export function shareText(opts: DayShareOpts): string {
  const { date, eventLabel, judged, coupleLine, url } = opts;
  const lines: string[] = [];
  let h: string | undefined;
  if (eventLabel && judged) {
    // fix14 K12（x9）：冬至、清明、头七这类日子定了的，第一句先说照常办，等级是给另外择日的
    const fx = fixedDay(judged.cautions);
    // D-0037 Q7 B：考试、面试不是好日子的，第一行先说照常去考，等级放括号里
    const kao = !fx && !!fixedOf(opts.ev, judged);
    lines.push(`${eventLabel}：${dateLabel(date)}，农历${judged.lunarLabel}，${judged.ganzhi}日 —— ${fx ? `${fx}，照常办（另外择日办的：${tierOf(judged)}）` : kao ? `日子是定的，照常去考（能自己挑日子的：${tierOf(judged)}）` : `${tierOf(judged)}（${TIER_SAY[tierOf(judged)] ?? ''}）`}`);
    // 第九轮（z2-B1）：「图上加一行字」只印在分享图上，复制文字不带
    if (coupleLine) lines.push(coupleLine);
    if (opts.placeLine) lines.push(opts.placeLine);
    const s = dayShareLines({ ...opts, judged });
    lines.push(...s.why);
    if (s.heed) lines.push(`要留意：${s.heed}`);
    // 第十二轮回归 j2-5：三娘煞那句分享也带（会员、免费同详情）
    const sn = opts.ev ? sanniangSay(judged.lunarLabel, ruleOf(opts.ev as EventId)) : '';
    if (sn) lines.push(sn);
    if (s.chong) lines.push(s.chong);
    h = s.hours;
    if (h) lines.push(h);
    if (s.fang) lines.push(s.fang);
    if (s.taishen) lines.push(s.taishen);
  } else {
    // 第八轮 S7①（n1、k1、x8）：分享人自己就是免费用户，不说「按分享方的条件」；按没按「我家」照实说
    // 第九轮 S5（x10-B1）：没有预告等级时，用页面「常看」同一份等级（调用处并进 leaf.tiers），不说「未作专项判断」
    const pt = opts.previewTier || (opts.ev ? opts.leaf?.tiers?.[opts.ev as EventId] : undefined);
    if (eventLabel && pt) lines.push(`${eventLabel} · ${dateLabel(date)} —— ${pt}（${opts.previewTier ? '免费预告，' : ''}${opts.previewMine ? '按我家的情况' : '没按个人生肖算'}）`);
    else lines.push(eventLabel ? `${eventLabel} · ${dateLabel(date)}（通用宜忌，未作专项判断）` : dateLabel(date));
    if (opts.needCouple) lines.push('婚嫁要按新郎、新娘的生肖合看：打开链接，选好双方的生肖再看这一天合不合适');
    if (opts.leaf) {
      // 第九轮 S5（x3-B2、x8-B1）：宜和免费页面同一份——调用处把按我家合看的等级（常看同一份）和这件事的预告等级并进 leaf.tiers，凶的不当宜；赤狗日不列喜事并带那一句
      const tiers = { ...opts.leaf.tiers, ...(opts.ev && opts.previewTier ? { [opts.ev]: opts.previewTier } : {}) } as typeof opts.leaf.tiers;
      const chigou = opts.leaf.lunarLabel === '正月初三';
      const yi = yiTop(goodYi(opts.leaf.yi, tiers).filter((x) => LEAF_EVENT.has(x) && !(chigou && XI_SHI.has(x)))).map(showLabel);
      const ji = opts.leaf.ji.filter((x) => LEAF_EVENT.has(x)).map(showLabel);
      const all = opts.leaf.ji.includes('诸事不宜') || !!laoJi(opts.leaf.ji);
      lines.push(`${opts.previewMine ? '这天的宜忌（按我家调过）' : '这天通用的宜忌'}：${all ? '诸事不宜' : yi.length ? `宜${yi.slice(0, 4).join('、')}${yi.length > 4 ? '等' : ''}` : YI_NONE}${ji.length && !all ? `；忌${ji.slice(0, 4).join('、')}${ji.length > 4 ? '等' : ''}` : ''}`);
      if (chigou) lines.push(HEED_CODE.cg);
      // 第十二轮回归 j2-5：免费（没有这件事的结论）也带三娘煞那句，同会员
      const sn = opts.ev ? sanniangSay(opts.leaf.lunarLabel, ruleOf(opts.ev as EventId)) : '';
      if (sn) lines.push(sn);
    }
  }
  const clock = shareClock(date, h);
  lines.push(`（问卦•黄历；${clock ? `${clock}；` : ''}传统民俗参考）`); // 第四轮 O-10；fix16 B2-07 写明哪里的钟点
  lines.push(url ?? BRAND_URL);
  return follow(lines.map((l) => whoSay(sayLite(l), opts.who)).join('\n')); // 繁体设置下分享文字也是繁体；2026-12-17：复制出去的文字也去内部话（原来「只作提醒，不影响推荐」「降一等」原样发出）
}
