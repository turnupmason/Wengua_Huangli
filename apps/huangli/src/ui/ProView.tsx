/**
 * 出日课（职业择日师）：承接委托 → 各用事分别筛日 → 比较两个候选 → 定日定时 → 定稿 → 打印 A4 日课表。
 * 家庭用户不必经过这里：「选日子」里直接选婚嫁即可。
 */
import { spanSay } from '../domain/goodHours';
import { sameDays } from './AlsoEvents';
import { yearsIn } from '../domain/familyDays';
import { Bits, NwFit, Tidy, cutNw, endR, setPageWho, squeeze, tidy, tidyUser, tidyUserWords, tidyWords, withGo } from './tidy';
import { backIntoView, scrollBehavior } from './motion';
import { Children,  Fragment, Suspense, isValidElement, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { LATE_RE, guiyueDay, shuBackOf, tipSay, workOffset, chosenZone, setZoneOverride, zoneOfWhere, validZone, cityName, MAX_DAY, SHAN_RING, TIERS, URGENT_SANG, chongWang, sanniangSay, sujiDay, sujiNames, noHourDay, bjLocal, overseas, TIME_BASIS, ZODIAC, menXiang, ymd, isGood, tierOf, tuiYiBu, coupleKey, zhuKey, type AlmanacBasisAnswer, type Zhu, type AlmanacEventAnswer, type AlmanacJudgedData, type AlmanacShanAnswer, type Couple, type EventId, type ZiliaoHour } from '../domain/almanacShared';
import { nhSay } from '../domain/pickCard';
import { gzBirthYears } from '../domain/leafExplain';
import { COUPLE_EVENTS } from '../services/pickArgs';
import { writeTold, type Told } from './toldJia';
import { pregnantOn, taishenDayHit, taishenHeed, taishenMonthWarn, taishenPrefer, taishenWarn, youshenPreg } from '../domain/taishen';
import { zaoOn, DEATH_FUTURE, deathOff, jianWire, jianYue, shanXiang, YEAR_XZ, yearXzNames, jianSha, nayinNote, notGanzhi, moveChengfu, deathNth, loadCommissions, noHourBuyi, redated, ownersOf, nearSay, animal,   tidyHour, lastOffice,  clientOf, saidOf, shopNameOf, orderWho, proHourLabel, proTime, swapZhu, siZhuClash, suDup, xzGoodTail, joinParen, doorSay, KE_TYPES,  chongHead, CHONG_DOWN_RE, headNotes, type HeadNote, WED_GAP, freePlan, HUN_YEAR_RE, hunYearOf, plusDays, yearWord, deadKnownSay, yearXzLine, softYearNote, xphLine, withDayHours, AFTER_WORK, EARLY_OK, HALF_WORK, gongqiOf, yearDayChong, GONGQI, yue, wedOrder, pushedWhy, HUN_MONTH_RE, yxjMonthOnly, yxjMonthLine, downCause, heidaoOk, setJieShift, dayHits, newlywedChecked, dedupeLines, withJiaZang, hourText, namedKin, chongNamedLine, sheetFile, swapOfItem, zhuOfItemOf, noUseHour, dueNear, candRange, bestTierOf, heXing,  byHour, afterBound, beforeCap, prevBound, babyDays, BABY_SPAN, candBound, candCap, nearOrder, lateDay, buyiAsk, stripNoWork, noWorkTail, yearNoteSay, mainName, preJieHour, isShop, zhaiNames, zhouTangText, buyiOn, buyiText, chongFamilyOf, famFor, coupleOf, defaultReasons, isBlank, mergeNotes, noteName, orderClash, chongClash, suClash, isZhai, placeXz, SHAN_24, SHAN_JIAN, birthGz, gzOfBirth, chongLine, chongNewlywed, chongWho, clientReasons, cnDate, cnNums, jieClient, minguo, peopleOf, wangGzOf, exportText,   forPrint, SHORT_MAX, fenOf, hourSpan, jieText, menSeasonShown, noCandWhy, shaWait, shaYears, orderWarnings, proXz, retainedNotes, sameFinal, siZhu, sortHours, zhuWho, coupleText, shanText,  finalize, yearGzOf, finalizeProblems, pastKept,  neededInputs,  reprintNote,  sheetTitle, type Commission, type FinalVersion, type ItemChoice, type KeItemDef, type KeTypeId, type Shan, sameAsFinal, newYearDay, ghostMonth, sinkSame, sinkTier, benmingWho, fenjinPlaces, ZHENG_XIANG, topicOf, hasWang, hasFen, chengfuSpan, liChengfu,  zhengChong } from '../domain/pro';
import { zuoqi } from '../domain/zuoqi';
import { chunCount, GUA_NIAN, lunarYearOf } from '../domain/guaNian';
import { COUPLE_WHO, oneParen, say, sayLite } from '../domain/say';
import { shiftMonth } from '../domain/selection';
import { dayGz as dayGzOf, isYang } from '../domain/ganzhi';
import { banquetLine, dateLabel, hunSaid, hoursLine } from '../domain/share';
import { ZANG_EV, hunDownSay, tuneShan, yearSlow } from '../domain/calendarShare';
import { springSkip, yearEnd } from '../domain/nearBest';
import { dayReason, goneToday, softMonth } from '../domain/decisive';
import { errText as netText, fetchBasis, fetchEvent, fetchShan, fetchTeaser, fetchWhy, fetchYear, type Teaser, type TeaserDay, whereCn } from '../services/api';
import { badTime, normTime, bjOf, familyGz, gzOfYear, partnerLabel, matesOf, jiaNames, loadStore, newHomeOf, toBeijing, twinsOne, unborn, useJia, wifeLead, zhuFor, type Jia } from '../services/jia';
import { saveFile } from './JiaCard';
import { BirthInput, BirthPlace, birthTz } from './BirthInput';
import { EIGHT, ZhDate } from './JiaParts';
import type { EntitlementState } from '../services/entitlement';
import { sampleKey, samplePics } from './samplePics';
import { joinLabel } from '../domain/products';
import { openAccount } from './AccountFrame';
import { AlmanacLock, RankCard, farOff, urgentRank, hint, levelText, useRemote } from './common';
import { bareHours, hourKinds, usableSay, wedHit } from '../domain/proHours';
import { oneBook, dayOnly, fewTag, onlyHours, sameHours, compareWith, jumpWith, lateHead, rankMonth } from '../domain/rank';
import { NOON_NOTE, noonNote, noonSay, xphFallback, xphSay, afterLabel, bannedHours, bestHours, evFlawed, nightGood, hourBads, hourWhy, hourWindow, jieTag, usableWhenNone, usableWindow, windowText } from '../domain/hourSay';
import { follow } from '../domain/lang';
import { shareSheetImage } from '../domain/shareImage';
import { copySay } from '../domain/shareDelivery';
import { sheetWords } from '../domain/sheetWords';
import { HOUR_ONE, KEEP, shareRedSheet, type RedBlock } from '../domain/redSheetImage';
import type { HolidayRegion } from '../domain/holidays';
import { holidayDefault as holRegion } from '../services/holidayRegion';
import { workAlt, workSay } from '../domain/altDay';
import { keepShan, noteBirth } from './dianji/toolKit';
import { bookNos, bookRows, bookTally, flatWhy } from '../domain/booksSay';
import { isOldTip } from '../domain/share';
import { comingDates, keepDates, readKept, type Coming } from '../services/picked';
import { fieldHelp } from '../domain/fieldHelp';
import { Say, heardIn, nameLike } from './Say';
import { turnOn } from '../services/remind';
import { PrintButton } from './PrintButton';
import { hasNativeBridge } from '../services/platform';
import { cutAfter } from '../domain/cutAfter';
import { safariWeb } from '../services/stays';
import { CalendarButton } from './AddToCalendar';
import { CLEARED } from './KeepLine';
import { setWorkDays, WORK } from '../services/ahead';
import { WORK0 } from '../services/workDays';
import { kzNo, offSlot, tierTrace, upOff, BLACK_OK, DALIYUE_NOTE, hunPlain, xingPoHai, isDaliyue, isInternal, plainBooks, plainCaution, plainVotes, plainYxj, plainZonghe, softJi } from '../domain/plain';
import './pro.css';
import { clientFit, measurePrint, shouldTighten } from './printFit';
import { DateBox } from './DateBox';
import { letterPaper } from '../services/deviceZone';
import { sameThing, proShift, pickedChoices, type PrintKind, proHash, down } from './ProHome';
export { pickedChoices, proHash, parseProQuery, ProView } from './ProHome';
const RemindMe = lazy(() => import('./NextThing').then((m) => ({ default: m.RemindMe })));
/**
 * 第三轮 2（D-0047 第 68 条）：筛日时，同一件事在选日子里已经定了的那天标一句——只标，不替人定；资料只在本机读。
 * 选日子里的叫法和这一项对不上的（「装修开工」对选日子的「室内装修」），带上那边的叫法，免得以为是同一个名字。
 */
export function pickedNote(it: Pick<KeItemDef, 'id' | 'label' | 'ruleEvent'>, date: string, mine: Coming[] = comingDates('')): string {
  const x = mine.find((v) => v.date === date && sameThing(it, v));
  return !x ? '' : it.label.includes(x.name) ? '选日子里定的是这天' : `选日子里「${x.name}」定的是这天`;
}
/** N39g-2：好时辰都和新人刑破害的，说清是哪几样：「相刑、相破」，没有这回事给空。排不排后只看 d.nh（一个好时辰都没有）。 */
const noClean = (d: { few?: string }) => /的好时辰都和新人(.+?)，实在/.exec(d.few ?? '')?.[1] ?? '';
/** 同一等级里排后的几样（哪件事都看）：交节只剩一两个时辰、一个好时辰都没有、书点名之忌、冲主事人、本命日、俗忌、除夕初一。 */
const lateAny = (c: Commission, id: string, d: Judged, urgent = false) => lateDay(d) || !!d.nh || shuBackOf(d).length > 0 || chongWho(c, id, d.ganzhi).length > 0 || benmingWho(c, id, d.ganzhi).length > 0 || (!urgent && (sujiDay(d.cautions) || !!newYearDay(d.date)));
const bandOf = (d: Judged) => `${noHourDay(d) ? 2 : TIERS.indexOf(tierOf(d)) <= 1 ? 0 : 1}`;
/** 跨档的（cross 1、2）先排后，再把同级里该让的排后。嫁娶那张卡和「按眼下排第一的婚期往前挑」都用这一份，不然两处指两天。 */
const sinkCrossed = (xs: Judged[], cross: (d: Judged) => number) => sinkSame(sinkSame(xs, bandOf, (d) => cross(d) > 0), bandOf, (d) => cross(d) > 1);
/** 都有要排后的地方时，一个好时辰都没有的再往后：同级里只要还有天有好钟点，头一张就不是它。 */
const sinkAll = (xs: Judged[], cross: (d: Judged) => number, late: (d: Judged) => boolean) => [late, (d: Judged) => !!d.nh].reduce((ys, f) => sinkSame(ys, (d) => tierOf(d) + cross(d), f), sinkCrossed(xs, cross));
/** 留意：不出内部话（「尚未计入，请师傅复核」）；「春不作东门」一类只在门朝那一方时留下。 */
const shownFor = (shan?: string) => (c: string) => !isInternal(c) && menSeasonShown(c, shan);
const isYgj = (d: Pick<Judged, 'zonghe'>) => !!d.zonghe?.why.some((w) => w.startsWith('杨公忌日，降一等'));
/** 第五轮 A-05：婚嫁已按新人「太岁冲……降一等」，「我家」那条「太岁冲本命（只提醒，不降等）」不再另印。 */
/** 第六轮 G-19：嫁娶已按「太岁冲新人」降一等写在不利里，留意里《选择求真》那一句不再重说。 */
// 第三次回归 t2 附带：妨翁姑／父母、刑新人在降等理由里已列的，「留意」不再说（hunSaid，和选日子详情、分享同一口径）
/**
 * 第八轮三 A1（finA pro#5）：服务器 why、cautions 里带「《剋择讲义》：」前缀的回头贡杀「只差一字」原话（b050Ming 的 notes，属X的女主人／事主），
 * 卡上、核对单已由 nv60Notes 从 xz.notes 合进「时辰不要选…」那一句的，不再另列原话（同一个时辰说两遍，还把新娘叫「女主人」）。
 */
const HT_ANY = /^(?:《剋择讲义》：)?年月日已有\S+?，属(.)的(\S+?)回头贡杀只差一字：时辰勿取(\S)时(?:（只提醒）)?。?$/;
// 同一个时辰已由《剋择讲义》六十女那条（cautions，「丁丑女回头贡杀——时辰勿取寅时」）或 xz.notes 的同一条说过的才算重复
export const htDup = (x: string, d: Pick<Judged, 'zonghe'> & { cautions?: string[] }) => {
  const m = HT_ANY.exec(x);
  return !!m && [...(d.zonghe?.xz?.notes ?? []), ...(d.cautions ?? [])].some((n) => n !== x && (HT_ANY.exec(n)?.[3] === m[3] || (n.startsWith('《剋择讲义》六十女：') && n.includes(`时辰勿取${m[3]}时`))));
};
/** 候选池里去掉重复的回头贡杀原话（A1；没有重复的原样返回，不换对象）。 */
const htClean = <T extends Pick<Judged, 'zonghe' | 'cautions'>>(d: T): T => (d.cautions.some((x) => htDup(x, d)) || d.zonghe?.why.some((w) => htDup(w, d)) ? { ...d, cautions: d.cautions.filter((x) => !htDup(x, d)), ...(d.zonghe ? { zonghe: { ...d.zonghe, why: d.zonghe.why.filter((w) => !htDup(w, d)) } } : {}) } : d);
/** plainZonghe 之前去掉已合进一句的回头贡杀原话（A1）。 */
const pzOf = (d: Pick<Judged, 'zonghe' | 'cautions'>) => d.zonghe && plainZonghe({ ...d.zonghe, why: d.zonghe.why.filter((w) => !htDup(w, d)) });
const tsCauDup = (x: string, d: Pick<Judged, 'zonghe' | 'cautions'>) => (/^\S年太岁冲(女方|男方)本命/.test(x) && !!d.zonghe?.why.some((w) => /太岁冲\S+的生肖.*降一等$/.test(w))) || hunSaid(x, d.zonghe?.why ?? []) || htDup(x, d);
/** 第九轮 J5（k4-T1、m3-T2、z15-T1）：纳采、安床的太岁冲新人一句补嫁娶怎么算——D-0035 F01④ 起不降等、同级排后；并进原来的括号，不两个括号连着。 */
export const tsWed = (x: string) => (x.endsWith('）') ? `${x.slice(0, -1)}；嫁娶同样好的日子里排后）` : `${x}（嫁娶同样好的日子里排后）`);
const tsDup = (x: string, d: Pick<Judged, 'zonghe'>) => /^太岁\S冲本命/.test(x) && !!d.zonghe?.why.some((w) => /太岁冲\S+的生肖.*降一等$/.test(w));
/**
 * 坐山、主命那几条写明是谁（第四轮 G-03、G-10、G-11）：不再统一冠「宅主、朝向」「房子坐山、主事人」，
 * 每句自己说「女主人（属牛）」「新郎（属龙）」「店坐酉山（店门朝东）」。swap：入宅以女主人为主时服务器的事主是女主人。
 */
export { ownersOf };
/** 入宅、装修入伙以女主人为主时，入宅、安门、装修开工服务器的事主是女主人（安床、安灶本来就以女主人为主，不换）。 */
const swapItem = (type: KeTypeId, nvLead: boolean | undefined, itemId: string) => isZhai(type) && !!nvLead && itemId !== 'anchuang' && itemId !== 'anzao';
/** 出日课里的措辞（第四轮 G-24、G-47）：没有「上面的黄道黑道」；「本 App」对客户说不通。 */
// 第五轮 G-37：建除口诀的「黑道」和黄黑道的「黑道」同处出现，写明是另一套叫法
const proSay = (s: string) => say(
  s
    .replace(/；今年(\S)年，坐/, '；办事那年是$1年，坐') // 年底出明年的单子，「今年未年」对不上（盲审六 x53m-9）
    .replace(/这里对家里人不利/g, '本单对家里人不利')
    .replace(/（填了过世的人的生日会自动算进去）/g, '（不知道过世的人属什么的，先留意）') // 第九轮 J5（k16-T1）：不在单子、比较里说操作
    .replace(/按《玉匣记》建除口诀，这天（满、平、收、建这类日子）算「黑道」；和上面的黄道黑道是两套说法/g, '这天在建除口诀里也叫「黑道」，和常说的黄道黑道是两回事') // 第九轮 J5（k6-R1）
    .replace(/这天（满、平、收、建这类日子）算「黑道」；和上面的黄道黑道是两套说法/g, '满、平、收、建这类日子也叫「黑道」（与常说的黄道黑道不是一回事）')
    .replace(/这天算「黑道」（和上面的黄道黑道是两套说法）/g, '这天也叫「黑道」（与常说的黄道黑道不是一回事）')
    .replace(/(有的书说这几天屋里不宜(?:动工、搬家|办喜事))，只提醒/g, '$1；只有个别书这么说，不影响这天的好坏，可以不管') // 第十轮 p17-5：说清为什么不用管
    .replace(/；和上面的黄道黑道是两套说法/g, '（与常说的黄道黑道是两套说法）')
    .replace(/（和上面的黄道黑道是两套说法）/g, '（与常说的黄道黑道是两套说法）')
    // 第六轮 G-19：「太岁冲命最凶」不放第一眼，说清已降一等
    .replace(/^(\S)年太岁冲(女方|男方)本命\S\S：《选择求真》称太岁冲命最凶$/, (_m, y: string, w: string) => `${y}年太岁冲${w === '女方' ? '新娘' : '新郎'}（《选择求真》把这一条说得最重；嫁娶不因此差一些，同样好的日子里排后）`));
// 第六轮 G-48：出日课各处说「黄道日」——第六轮回归新发现 7 起由 plain.ts 从源头说，这里不再另换
/** 造葬：凶星后果不细说（第四轮 G-32：家里刚出事，「一年内有丧事、血光」太吓人）；吉星（煞贡等）不动（第五轮 G-32：曾把「三年内升官」改成「不利」）。 */
const soften = (s: string) => (/吉星/.test(s) ? s : s.replace(/(碰上它)，[^；。）]*/g, '$1不利'));
/** 婚嫁：吉星「三年内升官或添田宅」不对题（第五轮 G-32 n1），只说能化解不吉。 */
// 第六轮回归新发现：「人专」的「三年内升官、发财」同样不对题
const unBuild = (s: string) => s.replace(/。古书说做大事碰上它，三年内升官或添田宅/g, '').replace(/。古书说三年内升官、发财/g, '');
/** 建除「黑道」那条：这件事《玉匣记》正宜这一日（如开张宜满日）时补一句（第五轮 G-37 u5）。 */
// 第六轮 A-35：一句说完（「黑道」与「正宜满日」不再前后打架），候选卡、比较、核对单同一句
// 第二次回归 s1 新发现 8：这天又按通用说法是黑道日（吉日里不算不利）的，两种「黑道」合成一句（generic），那一条「按通用说法是黑道日」不再另列
export const heidaoFor = (d: Pick<Judged, 'reasons' | 'jianchu'>, generic = false) => (c: string) =>
  /也叫「黑道」/.test(c) && d.reasons.some((r) => r.startsWith(`${d.jianchu}日，`)) ? (generic ? heiBoth(d.jianchu) : `（「${d.jianchu}」日在建除里叫「黑道」，但这件事正宜${d.jianchu}日，不碍事）`) : c;
// 第八轮 T4.5（k6-T4、u2-T5）：一句说完，不讲「都是不论办什么事的说法」「正取」
export const heiBoth = (jc: string) => `按通用说法是黑道日，「${jc}」日在建除里也叫「黑道」，但这件事正宜${jc}日，不碍事`;
/** 吉日（不算不利）里有没有通用说法的黑道日那一条。 */
const genericHei = (d: Pick<Judged, 'level' | 'zonghe'>) => isGood(d) && !!d.zonghe && ((z) => z.lines.includes(BLACK_OK) || z.bad.some((l) => /^这天是黑道日/.test(l)))(plainZonghe(d.zonghe));
/** 最吉卡「要留意」：两种黑道合成的那一天，和候选卡、核对单同一句。 */
const heiSay = (s: string, d?: Judged) => {
  const m = /^这天按通用说法是黑道日，对这件事不碍事(.*)$/.exec(s);
  return m && d && genericHei(d) && d.cautions.some((x) => heidaoFor(d, true)(proSay(plainCaution(x))).startsWith('按通用说法是黑道日，「')) ? `这天${heiBoth(d.jianchu)}${m[1]}` : s;
};
/** 「家里的我妈（属猴）」→「属猴的我妈」（第十轮 v12-T6：定稿区、候选卡、核对单同一说法）。 */
export const shuOf = (w: string) => w.replace(/^(?:家里的)?(.+?)（属(.)）$/, '属$2的$1');
/** 只对破土、盖房说的忌（第十轮 v12-B3：室内装修的单子不列）。 */
export const NOT_INDOOR = /动土建屋|犯土|土痕|破土/;
/** 合成一句以后，「按通用说法是黑道日」那一条不再另列。 */
const isHeiLine = (l: string) => l === BLACK_OK || /^这天(按通用说法)?是黑道日/.test(l);
const isMinnan = (c: string) => /闽台|黄鞋/.test(c);
/** 校勘口气、俗书来历这类话（第八轮 K8-5、K14-2：长短星各本不一、大退日伪退、《解梦灵书》俗忌）：只印在核对单，候选卡、比较不列。 */
const masterOnly = (c: string) => /各本写法不一|伪退|《解梦灵书》/.test(c);
/** 坐向专忌原词（刺穴杀、星曜杀日、日流太岁……）合成一句白话（第八轮 F11，D-0035 A：家用版照印，改白话、去重）。 */
// 第九轮 J6（w4-R3、w4-T1、w6-T1、v6-B1、x14-T3）：家用版连《铅弹子》、勾绞土禁、飞天官符、暗建、剑锋杀、丧坑这些坐山的老讲究一起合成一句，写明是哪几条
const LORE = /^坐向专忌|《铅弹子》|勾绞|土禁|八座冰消|飞天官符|暗建|飞吊|剑锋|丧坑/;
const goodLore = (x: string) => /《铅弹子》说(?:是)?好|所喜/.test(x);
export const isLore = (x: string) => LORE.test(x) && !goodLore(x);
/** 「另有几种讲究（勾绞、土禁、八座冰消）这里没有算」：程序没算这天犯没犯，家用版不列（原来说成「这天另有几条老讲究：勾绞……」，天天都有，没填朝向也有；第十轮 p19-N5）。 */
const NOT_COUNTED = /这里没有算|^另有.+(?:等讲究|没有算（.+）)，在意的可以再请/;
const loreNames = (x: string): string[] => {
  const y = /^((?:年克山家|阴府太岁|消灭日)(?:、(?:年克山家|阴府太岁))?)：/.exec(x); // 第十轮 p17-6：说出是哪一条
  if (y) return y[1].split('、');
  if (x.startsWith('坐向专忌')) return [(/：(\S+?)(?:日|（|，)/.exec(x)?.[1] ?? '').replace(/^(山方|星曜|曜)杀$/, '星曜杀')]; // 同一类几种叫法只算一条
  const q = [...x.matchAll(/「([^」]+)」/g)].map((k) => k[1].replace(/（[^）]*）/g, ''));
  return q.length ? q : x.match(/飞天官符|暗建|飞吊还家|剑锋杀|丧坑/g) ?? [];
};
const LORE_MEAN: Record<string, string> = { 日流太岁: '按这个朝向，每六十天里有十天轮到「太岁」，这天正在这十天里，书说头一回办事不太顺', 星曜杀: '书说这个朝向逢这天不吉', 冲丁杀: '书说修房、下葬逢这天不吉，也有书说是后来添的', 年克山家: '书说这一年的五行克这个朝向，几部书说法不一', 阴府太岁: '书说这一年的天干和这个朝向相克，几部书说法不一', 消灭日: '书说这个朝向修房、下葬不用这天' };
/** done：定稿的客户单（第十轮 p17-6）：日子已定，只写是哪条、影响什么，不再劝另挑一天。 */
export function zxPlain(notes: string[], place: string, done = false): string {
  const zs = notes.filter((x) => isLore(x) && !NOT_COUNTED.test(x));
  if (!zs.length) return '';
  const names = [...new Set(zs.flatMap(loreNames).filter(Boolean))];
  const fen = zs.some((x) => /分金/.test(x));
  const fake = zs.every((x) => /伪例/.test(x));
  // 第九轮回归 v6-B1、x14-T3：只一条、又是常见的（日流太岁）说白话是什么意思；都说清只提醒、不影响等级，要不要换日子
  const mean = names.length === 1 ? LORE_MEAN[names[0]] : undefined;
  if (done) return `按${place}的朝向，${names.length ? `这天逢${names.slice(0, 4).map((n) => `「${n}」`).join('、')}${mean ? `（${mean}）` : ''}：这是老通书的说法` : '老通书说这天另有一条讲究'}，不影响这天的等级，照用${fen ? '；下葬时分金对好即可' : ''}`;
  return `${place}的朝向这天另有${names.length > 1 ? `几条老讲究：${names.slice(0, 4).join('、')}${names.length > 4 ? '等' : ''}` : names.length ? `一条老讲究：${names[0]}` : '一条老讲究'}（${mean ? `${mean}；` : ''}老通书的说法${fake ? '，有的书说是后来添的，不必太在意' : ''}）${fen ? '，下葬时分金对好就能用' : ''}，只是提醒、不影响等级；在意的可以另挑一天，或再请懂行的人看`;
}
/** 家用版：坐山老讲究那几条换成一句（zxPlain），说好的那几条（《铅弹子》说好）不列。 */
export const homeLore = (xs: string[], place: string) => (xs.some((x) => LORE.test(x)) ? [...xs.filter((x) => !LORE.test(x)), ...(zxPlain(xs, place) ? [zxPlain(xs, place)] : [])] : xs);
/**
 * 第九轮 J5（z9-A4）、J10（w4-T3）：寅日那句同卡头一个说法（「老口诀说这天不宜祭拜」），出殡、入殓等不说「下葬、除灵」，说这一件。
 */
export const yinDay = (x: string, it: Pick<KeItemDef, 'label' | 'ruleEvent'>) =>
  x.replace(/^这天是寅日：彭祖百忌说「寅不祭祀」/, '这天是寅日（老口诀说这天不宜祭拜，彭祖百忌「寅不祭祀」）').replace('下葬、除灵当天一般都要祭拜', it.ruleEvent === 'anzang' ? '下葬当天一般都要祭拜' : `${it.label.replace(/（.*?）/g, '')}当天一般也要祭拜`).replace('辰日安葬、出殡当天是否回避', `辰日${it.label.replace(/（.*?）/g, '')}是否回避`);
/**
 * 第九轮 J10（k9-B2、k10-T4、k12-R5、n2-T3）：核对单同一件事不两路各说——打了 ✕ 的杨公忌、值日星宿，「·」「✓」里同一条不再说；
 * 月德已在「✓ 有天德、月德」里的，「逢月德能化解不吉」不再列；这天另有当天的 ✕（冲人、月破……），整年那句不说「不是这天本身不好」。
 */
export function sameTopic(ls: [string, string][]): [string, string][] {
  const bad = ls.filter(([m]) => m === '✕').map(([, x]) => x);
  const su = (x: string) => /值日的?(\S)宿/.exec(x)?.[1];
  const dayBad = bad.some((x) => !/整年|这一年/.test(x));
  return ls
    .filter(([m, x], i) => m === '✕' || !((/杨公忌/.test(x) && bad.some((y) => /杨公忌/.test(y))) || (su(x) && bad.some((y) => su(y) === su(x))) || (/^这天逢月德/.test(x) && ls.slice(0, i).some(([m2, y]) => m2 === '✓' && /月德/.test(y)))))
    .map(([m, x]): [string, string] => [m, dayBad ? x.replace(/，不是这天本身不好(（[^）]*）)?/, '$1') : x]);
}
/** 家用版没有师傅（第八轮 K8-7，x5-T3）。 */
// 第八轮二轮 pro#11（N7）：丧事回避、「这里没有算」那几句家用版不叫人找师傅
/** 第十轮 p17-5、p19-11：两句光说「别办」「要回避」不说为什么、是谁的，说清楚。D-0025 第 18 条：几岁、哪年生的只印在核对单，卡上指过去。 */
export const plainTip = (x: string) => x
  .replace(/^这天日游神在屋里（.*?）：有的书说这几天屋里不宜动工、搬家/, '老说法里有位「日游神」，这几天轮到在屋里，怕惊动，所以有的书说屋里先别动工、搬家')
  .replace(/^老规矩：当天有几种生年、岁数的亲属在入殓、出殡、下葬那一刻要回避片刻（各家讲究不同，按自家习惯；.*?）$/, '老规矩：那一刻有几位亲属要回避片刻，按生年、岁数算，是哪几种写在定稿后的核对单上（各家讲究不同，按自家习惯）');
const homeSay = (x0: string, home: boolean) => ((x) => home ? homeSix(x).replace(/请师傅定兼向/g, '请懂行的人确认兼向').replace(/请师傅看/g, '请懂行的人看').replace(/请师傅/g, '请懂行的人') : x.replace(/在意的可以再请懂行的人看/g, '在意的再斟酌').replace(/在意的可以另挑一天，或再请懂行的人看/g, '在意的可以另挑一天') /* 替客户出单的自己就是师傅（盲审三 t09m-L5） */)(plainTip(x0));
/**
 * 第九轮 J6（w4-T2、w5-T1、w8-R1、z1-T3、m3-T4）：家用版核对单里几句书上的话说成家常话——
 * 六十女「按《剋择讲义》看女主人的出生年（丙子）：这天按闽台通书只算半吉；时辰不要选戌、酉时」→「这天对女主人（属鼠）只算半吉，时辰别选戌、酉时」；
 * 回头贡杀「只差一字」、天贼「娄金狗时可制」、卧尸「漳泉两本各重其一」、禄日「本来是上吉…相抵后是次吉」。
 */
const ANIMAL_OF: Record<string, string> = Object.fromEntries(ZODIAC.map((z) => [z.zhi, z.animal]));
export const homeSix = (x: string) =>
  x
    .replace(/^按《剋择讲义》看(\S+?)的出生年（\S(\S)）：(.+)$/, (_m, who: string, zhi: string, rest: string) => `这天对${who}（属${ANIMAL_OF[zhi]}）${rest.replace(/^这天按闽台通书只算半吉/, '只算半吉').replace(/^这天闽台通书说凶/, '不太好（老通书说凶）').replace(/时辰不要选/g, '时辰别选')}`)
    .replace(/^(?:今年、本月、这天已有[^，]+，)?按(\S+?)的生肖（属(.)），时辰不要选(\S)时(?:，否则凑成「回头贡杀」)?$/, '$3时别用：按$1的生肖（属$2），这个时辰不利')
    .replace(/：书说用[^。；]*?时可制/g, '，书上说挑对时辰能化解，不必太在意')
    .replace(/^《剋择讲义》：大退日（罗天大退）：.*$/, '这天逢大退日：闽广一带避开，别的地方不忌，有的书说不可信')
    .replace(/这天逢卧尸日：漳州、泉州两本通书排法不同、各重其一/g, '这天逢卧尸日（闽南老通书说安床不太好，两地说法不一）')
    .replace(/（主有福气、财禄，本来是「上吉」；这天另有不利，相抵后是「次吉」）/g, '（主有福气、财禄），更好一些');
/** 第九轮回归 m3-T4：家用版不讲「本来是上吉；相抵后是次吉」这类怎么算的话。 */
export const homeTail = (t: string, home: boolean) => (home && /^（本来是「上吉」；/.test(t) ? '' : t);
const DALI = '女命行嫁大利月出《玉匣记》';
/** 留意的整理（第四轮 G-02）：大利月两说只在用事开头说一次；「时辰不要选 X 时」合成一句；闽台通书、只提醒不降级的另收起来。 */
/** 委托资料的出生时刻（第七轮 R12，同「我家」pk5 K19）：看不懂的（「9点」「25:00」）按没填存，框下说一句。 */
/** 没填生日也能先填：原来锁着、占位字减淡，看着像坏了（盲审六 x39f-13、x53m-14）。 */
function TimeField({ value, onChange }: { value?: string; onChange: (v: string | undefined) => void }) {
  const [bad, setBad] = useState('');
  return (
    <>
      <DateBox type="time" value={value ?? ''} onChange={(e) => { const v = e.target.value; setBad(badTime(v) ? v : ''); onChange(normTime(v)); }} />
      {bad && <small className="pro-warn" role="alert">{tidy(["时刻「", bad, "」看不懂，按没填算；请按 24 小时制填，如 09:30。"])}</small>}
    </>
  );
}
/** 第七轮 R5 补（w5）：宝宝日课满月酒、剃胎头定在满月（逢丁前移那天）以前：还没满月，同选日子日历「未满月」。 */
/** 孩子的百日后 30 天已过（宝宝日课没有能排的了；fix16 C1-14）。 */
const BANQUET_LABELS = KE_TYPES.baobao.items.filter((i) => i.id === 'manyue' || i.id === 'bairi').map((i) => i.label);
/** D-0037 Q11：嫁娶离今天不足这么多天，前面来不及排纳采、安床。 */
const SOON_WED = 14;
const babyPast = (birth: string, today: string) => { const b = babyDays({ zhuBirth: birth }); return !!b && new Date(Date.parse(`${b.bairi}T12:00:00Z`) + BABY_SPAN * 86_400_000).toISOString().slice(0, 10) < today; };
const babyEarly = (c: Commission, id: string, date: string, dateOf: (id: string) => string | undefined) => {
  const b = c.type === 'baobao' && (id === 'manyue' || id === 'titai' || id === 'bairi') ? candBound(c, id, dateOf) : undefined;
  // fix16 C1-13：百日早于第 100 天同样提醒（同满月）
  return b && /^(满月|百日)/.test(b.label) && date < b.date ? `${b.label.startsWith('百日') ? '还没到百日' : '还没满月'}：${/是丁日/.test(b.label) ? `${md(b.date)}（满月是丁日，提前一天）` : b.label}以前不办${KE_TYPES[c.type].items.find((i) => i.id === id)!.label}` : '';
};
// dead：已填过世的人生日（第七轮 R7，见 pro.ts deadKnownSay）
// nv：女方在这份委托里的称呼（婚嫁是新娘，入宅等是女主人）
export function sortCautions(cs: string[], dead = false, nv = '新娘'): { main: string[]; minnan: string[] } {
  // 1.34.0（D-0031）：说忌、说吉的旧书讲究已算进先后和等级，师傅单照样全列，去掉「只提醒、等级不变」
  // 第八轮 R10（u2-B5、w4-B2、w6-B1）：过世的人那句假设句在改字之前就去掉
  const ps = cs.filter((c) => !c.startsWith(DALI)).map((c) => proSay(tipSay(dead ? deadKnownSay(plainCaution(c)) : plainCaution(c)))).map((c) => (dead ? deadKnownSay(c) : c));
  const ban = ps.map((c) => /时辰不要选(\S)时，否则(?:凑成|犯)「(.+?)」/.exec(c)).filter((x): x is RegExpExecArray => !!x);
  // 第八轮 F12（D-0035 b）、T6.2：《剋择讲义》六十女那几条（逢某日半吉／凶、年月日凑齐、时辰不要选）白话合成一句，名目不外露
  const SIX = /^按(?:闽台通书的说法（《剋择讲义》引），(\S\S)年生的女方逢\S日「(凶|半吉)」|《剋择讲义》看女方的出生年（(\S\S)）：今年、本月、这天的地支凑齐了)/;
  const six = ps.map((c) => SIX.exec(c)).filter((x): x is RegExpExecArray => !!x);
  const rest = ps.filter((c) => !/时辰不要选\S时，否则/.test(c) && !SIX.test(c));
  const gz = six.map((x) => x[1] ?? x[3]).find(Boolean) ?? /出生年（(\S\S)）/.exec(ps.find((c) => /时辰不要选\S时，否则/.test(c)) ?? '')?.[1];
  const grade = six.find((x) => x[2])?.[2];
  const parts = [grade && (grade === '凶' ? '这天闽台通书说凶' : '这天按闽台通书只算半吉'), six.some((x) => x[3]) && '今年、本月、这天的地支凑成了对她不利的组合', ban.length && `时辰不要选${[...new Set(ban.map((x) => x[1]))].join('、')}时`].filter(Boolean);
  return {
    main: [...(parts.length ? [`按《剋择讲义》看${nv}的出生年${gz ? `（${gz}）` : ''}：${parts.join('；')}`] : []), ...rest.filter((c) => !isMinnan(c))],
    minnan: rest.filter(isMinnan),
  };
}
/**
 * 第八轮二轮 pro#5（F12、T6.2、新-2）：xz.notes 里《剋择讲义》六十女、回头贡杀「只差一字」那几条（安床、入宅、装修……的卡和核对单）
 * 同嫁娶卡合成一句白话（sortCautions）；同一个时辰只说一次。回头贡杀不是女方的（事主），另说一句按谁的生肖。
 */
const HT_RE = /^(?:《剋择讲义》：)?年月日已有\S+?，属(.)的(\S+?)回头贡杀只差一字：时辰勿取(\S)时(?:（只提醒）)?$/; // 第八轮三 A1：带书名前缀的也认
export function nv60Notes(notes: string[], nv: string, zhu = '主事人'): string[] {
  const six = notes.filter((x) => x.startsWith('《剋择讲义》六十女：') || HT_RE.test(x));
  if (!six.length) return notes;
  const other = six.map((x) => HT_RE.exec(x)).filter((m): m is RegExpExecArray => !!m && m[2] !== '女主人' && m[2] !== nv);
  const mine = six.filter((x) => !other.some((m) => m[0] === x)).map((x) => x.replace(HT_RE, '时辰不要选$3时，否则凑成「回头贡杀」'));
  const s = sortCautions(mine, false, nv);
  return [...notes.filter((x) => !six.includes(x)), ...s.main, ...s.minnan, ...other.map((m) => `按${zhu}的生肖（属${m[1]}），时辰不要选${m[3]}时`)];
}
/**
 * 第八轮二轮 pro#12（K14-4、N9）：同一件事不说两遍——《玉匣记》说不宜里已说了杨公忌的，「不利」里那条不再列；
 * 「还有几条旧讲究说这天不太好（傍四废日、地空日）」下面逐条说了的，括号里的名目不再列一遍。bad、said 都是已过说法清理的白话。
 */
export const oneSay = (bad: string[], said: string[]) => {
  const all = said.join('\n');
  return bad.filter((l) => !(/^这天逢杨公忌.*差一些$/.test(l) && /杨公忌/.test(all.replace(l, '')))).map((l) => l.replace(/（([^（）]+)）(?=，所以差一些)/, (m, ns: string) => (ns.split('、').every((n) => all.includes(n)) ? '' : m)));
};
/** 《剋择讲义》看女方生年「说凶」的那句（过 homeSix 前后两种写法）：放卡头、定稿前也核对，不折在理由里（盲审四 v16m-4）。 */
const NV_XIONG = /^按《剋择讲义》看\S+的出生年\S*：这天闽台通书说凶|^这天对\S+?（属.）不太好（老通书说凶）/;
/** 旧例点名忌这件事的：核对单归一组，「没印在单子上」也照列（盲审六 x07m-12）。寅日那条忌的是祭祀，不是下葬、出殡（盲审五 w09m-M4）；天吏、方位、太岁冲、旧俗不算。 */
const namesJi = (x: string) => /忌|不宜/.test(x) && /《|书/.test(x) && !/各书说法不一|^寅日|寅不祭祀|不宜祭拜|天吏|方位|宜向|坐向专忌|太岁\S*冲|旧俗|民间|俗例|习俗|闽台|闽南/.test(x);
/** 只提醒的旧俗讲究：排期卡折进「旧俗讲究」、核对单归「旧俗、俗例」，同一个认法（盲审四 v08m-1、2）。 */
const isOldSay = (x: string) => isOldTip(x) && !sujiDay([x]) && !LORE.test(x) && !/黑道|冲|出生年/.test(x);
const binlangSay = (ev: string | null, d: Pick<Judged, 'cautions'>) => (ev === 'dinghun' && d.cautions.some((x) => /槟榔杀日/.test(x)) ? '这天是槟榔杀日：闽台俗说忌订婚、送聘，台湾最嫌，讲究的另挑' : '');
/** 《永吉通书》卷八这个坐山这个月的吉日有没有这天；整月写着犯煞、冲山的照抄，不轻写成「未列」（第七轮 y09m-1、10）。 */
export function yongjiSay(s: AlmanacShanAnswer | null | undefined, itemId: string, date: string): string {
  const k = itemId === 'anzang' ? 'anzang' : 'shuzao', day = s?.days[date];
  if (!s || !day) return '';
  const cell = (s.yongji[k][day.monthNo] ?? '').trim();
  return `《永吉通书》卷八${shanXiang(s)}${/^\S*(?:煞|冲)\S*(?: 冲山)?$/.test(cell) && !day[k] ? `：本月${k === 'anzang' ? '安葬' : '竖造'}写着「${cell}」` : `本月${k === 'anzang' ? '安葬' : '竖造'}吉日：${day[k] ? '列入' : '未列'}`}`;
}
const shanSay = (s?: Shan | null) => (s?.shan ? shanText(s) : '');
/** 几部书怎么说：《剋择讲义》列为俗忌、嫁娶忌的，和绿卡同一句，不接着说「都说可以」（盲审五 w08m-2、w35m-2）。 */
const votesOf = (j: Pick<Judged, 'zonghe' | 'cautions'>) => oneBook(undefined, plainVotes(j.zonghe!), j);
/** 安床周堂不太好的那句：卡头和定稿前的一览同一句（盲审四 v08m-5）。 */
const ztBad = (d: Pick<Judged, 'cautions'>) => { const w = d.cautions.map((x) => /这天安床周堂值「(\S)」/.exec(x)?.[1]).find(Boolean); return w ? `安床周堂值「${w}」，不太好；一个月约一半日子这样，只提醒，不改等级` : ''; };
/** 手打、点选的时辰都认繁体「時」（第四轮 G-28）。 */
const normHour = (h: string) => h.replace(/時/g, '时').replace(/點/g, '点');
const hourZhi = (h: string) => proTime(h)?.zhi;
/** 第三十批 7-16：填 23 点、早子时、晚子时的，说清为什么认不了、该怎么写（原来只说「不明确」，照例子写「23:30」也不认）。 */
const ZI_LATE = /(?:^|\D)23\s*[:：点時时]|[早晚夜]子[时時]|(?:晚上|夜里|半夜)\s*(?:11|十一)\s*[:：点點]/;
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日`;
/** 定稿时间：本机时间，写成「2026年12月8日 11:00」（第四轮 G-58：不用 zh-CN 的 2026/12/8 11:00:00）。 */
const atText = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
/**
 * 接口 400 不是连不上。日课单的月份已截在 2099 年 12 月以内、自定日期框也限了范围，400 不会是超出范围，
 * 不再说「超出可查范围（可查到 2099 年 12 月）」（第七轮 k7：看 4 个月起坐山资料回 400，原因说错）；「我家」资料不对的照 api.errText 说。
 * 断网直说是网络的事（第五轮 M-04，同选日子）。
 */
const errText = (e: unknown, what: string) => {
  const m = String((e as Error)?.message ?? e);
  return / 400\b/.test(m) && !/ 400 zhu/.test(m) ? `${what}这次没取到，请点「重试」；还不行，${hasNativeBridge() ? '少看几个月，或把 App 关掉重开再试' : '少看几个月或刷新页面再试'}。` : netText(e, what);
};
const LAST_MONTH = MAX_DAY.slice(0, 7);
const FIRST_MONTH = '1901-01';
const clampMonth = (m: string) => (m > LAST_MONTH ? LAST_MONTH : m < FIRST_MONTH ? FIRST_MONTH : m);

type Judged = AlmanacJudgedData;
/** 每个生肖对应的五个生年干支（地支同、天干隔二）。 */
const GZ_OF: Record<string, string[]> = Object.fromEntries(ZODIAC.map((z, i) => [z.zhi, [0, 1, 2, 3, 4].map((k) => '甲乙丙丁戊己庚辛壬癸'[(i % 2) + 2 * k] + z.zhi)]));
const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
/** 干支对应的公历年（1924–今年，立春前出生的算上一年；第三轮 m5：只写干支容易选错）。 */
const gzYears = (gz: string) => {
  const i = [...Array(60).keys()].find((k) => GAN[k % 10] + ZHI[k % 12] === gz) ?? 0;
  return [...Array(3).keys()].map((k) => 1924 + i + 60 * k).filter((y) => y <= new Date().getFullYear());
};

/**
 * 取不到时：先自动再取一次（WebKit 偶发请求失败，第五轮 M-04 k14、k23、m3），还不行给「重试」按钮；连上网也再取。
 * 返回 tries（放进取数的依赖里）与 retry。
 */
function useRetry(key: string | null, failed: boolean) {
  const [tries, setTries] = useState(0);
  const auto = useRef<string | null>(null);
  useEffect(() => {
    if (!failed || !key) return;
    const on = () => setTries((n) => n + 1);
    window.addEventListener('online', on);
    let t: ReturnType<typeof setTimeout> | undefined;
    if (auto.current !== key) {
      auto.current = key;
      t = setTimeout(on, 1500);
    }
    return () => {
      window.removeEventListener('online', on);
      clearTimeout(t);
    };
  }, [key, failed]);
  return { tries, retry: () => setTries((n) => n + 1) };
}
const RetryBtn = ({ onClick }: { onClick: () => void }) => <button type="button" onClick={onClick}>重试</button>;

function useRange(event: EventId | null, months: string[], couple: Couple | null, enabled: boolean, zhu?: Zhu) {
  const key = enabled && event && (event !== 'jiaqu' || couple) ? `${event}:${months.join(',')}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const [state, setState] = useState<{ key: string | null; days: Judged[] | null; /** 候选卡用的：服务器没分时辰的不带钟点 */ cards: Judged[] | null; next?: string | null; nextDown?: { year: number; why: string[] } | null; error: unknown }>({ key: null, days: null, cards: null, error: null });
  const { tries, retry } = useRetry(key, state.key === key && !!state.error);
  useEffect(() => {
    if (!key) return;
    let live = true;
    Promise.all(months.map((m) => fetchEvent(m, event!, couple ?? undefined, zhu, true))).then(
      (all: AlmanacEventAnswer[]) => live && setState({ key, days: all.flatMap((a) => a.days), cards: all.flatMap((a) => a.days.map(bareHours)), next: all[all.length - 1]?.nextGood ?? null, nextDown: all.map((a) => a.nextYearDown).find(Boolean) ?? null, error: null }),
      (error) => live && setState({ key, days: null, cards: null, error: error ?? true }),
    );
    return () => {
      live = false;
    };
  }, [key, tries]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...(state.key === key ? state : { key, days: null, cards: null, error: null }), wait: !!key && !(state.key === key && (state.days || state.error)), retry };
}

/** 坐山资料（会员）。 */
function useShan(shan: string, jian: string, months: string[], enabled: boolean) {
  const key = enabled && shan && (!SHAN_JIAN[shan] || (jian && jian !== ZHENG_XIANG)) ? `${shan}:${jian}:${months.join(',')}` : null;
  const [state, setState] = useState<{ key: string | null; data: AlmanacShanAnswer | null; error: unknown }>({ key: null, data: null, error: null });
  const { tries, retry } = useRetry(key, state.key === key && !!state.error);
  useEffect(() => {
    if (!key) return;
    let live = true;
    fetchShan(shan, jian, months).then((data) => live && setState({ key, data, error: null }), (error) => live && setState({ key, data: null, error: error ?? true }));
    return () => {
      live = false;
    };
  }, [key, tries]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...(state.key === key ? state : { key, data: null, error: null }), retry };
}
const JIA_KEYS = ['zhuBirth', 'zhuTime', 'nvBirth', 'nvTime', 'shan', 'couple'] as const;
const jiaSig = (c: Partial<Commission>) => JSON.stringify(JIA_KEYS.map((k) => c[k] || null));
/** 自家的单子定稿以后「我家」填过、改过（盲审三 t20m-B2）：照现在的再算一遍，等级变了、选的时辰冲了的，一件一句。只给屏上看：定稿那一版的日子、等级、时辰一律不动。 */
async function jiaMoved(was: Commission, now: Commission): Promise<string[]> {
  const f = was.finals[was.finals.length - 1], rest = (c: Commission) => ({ type: c.type, shan: c.shan?.shan }), opp = (z?: string) => ZHI[(ZHI.indexOf(z ?? '') + 6) % 12];
  const say = await Promise.all(f.items.map(async (i) => {
    const it = KE_TYPES[was.type].items.find((x) => x.id === i.itemId);
    if (!it?.ruleEvent || !i.judged || i.date < ymd(new Date())) return '';
    const zhu = zhuOfItemOf(now, it), old = zhuOfItemOf(was, it), couple = coupleOf(now.couple);
    if (it.ruleEvent === 'jiaqu' && !couple) return '';
    const j = await fetchWhy(i.date, { e: it.ruleEvent, couple: couple ?? undefined, zhu });
    if (!j) return '';
    const [t0, t1] = [tierOf(i.judged), tierOf(j)], xz = j.zonghe?.xz, zhi = proTime(i.hour)?.zhi;
    const why = t0 === t1 ? '' : TIERS.indexOf(t1) > TIERS.indexOf(t0) ? xz?.veto[0] ?? xz?.minor[0] ?? '' : xz?.good[0] ?? '';
    // 时辰只说新冲上的那一样，定稿时就冲的单子上写过了
    const hit = !zhi ? '' : zhu?.shan && zhu.shan !== old?.shan && opp(zhi) === zhu.shan ? `冲${isShop(was.type) ? '店' : '房子'}朝向` : [zhu?.gz, zhu?.nv].filter((g) => g && g !== old?.gz && g !== old?.nv && opp(zhi) === g[1]).map((g) => `冲属${animal(g![1])}的`)[0] ?? '';
    const parts = [t0 !== t1 && `从${t0}变成${t1}${why && `（${proXz(why, rest(now)).replace(/（小有不利）/, '')}）`}`, hit && `单子上的${i.hour.replace(/^.*?（([\d:–]+ ?点).*$/, '$1')}${hit}`].filter(Boolean);
    return parts.length ? `${i.label.replace(/（.*?）/g, '')} ${md(i.date)}：${parts.join('，')}` : '';
  }));
  return say.filter(Boolean);
}
const deathOldSay = (d: string) => `过世的日子填的是${dateLabel(d).replace(/（.*$/, '')}，七个七都过了，年份对不对？`;
const xzAll = (j: Pick<Judged, 'zonghe'>) => [...(j.zonghe?.xz?.veto ?? []), ...(j.zonghe?.xz?.minor ?? [])];
/** 自家的单子定稿后，几天都记进「定好的日子」（今日页倒数、提醒页同一份；第十轮 y3-N9、z9-N9、p17-N1、p18-N2、p19-13）；替客户出的不记。丧事填了过世日的，做七那几天一起记。 */
/** ask：替客户出的，自己点了「到时提醒我」才记（N39-6），名字带上客人；点过以后再定稿就跟着新的日子。 */
export function keepSheet(c: Commission, ask = false) {
  const f = c.home || ask || readKept()[`pro:${c.id}`] ? c.finals[c.finals.length - 1] : undefined;
  if (!f) return;
  const sang = c.type === 'sangshi';
  const who = c.home ? '' : clientOf(c) || '客人';
  // 做七各存各的：自家的一组，替客户记的跟着那张单子走，名字前写是哪家（盲审三 t09m-H1：两家同时办，后一家把前一家的顶掉）
  const qi = sang && c.death ? zuoqi(c.death) : [];
  keepDates(`pro:${c.id}`, [...f.items.map((i) => ({ name: `${who && `${who}：`}${i.label.replace(/（.*?）/g, '')}`, date: i.date, ...(i.hour?.trim() ? { hour: i.hour.trim() } : {}), ...(c.home && isShop(c.type) && i.itemId === 'kaiye' && shopNameOf(f) ? { shop: shopNameOf(f) } : {}) /* 两家店分得出是哪家（34h-1） */, hash: proHash(c.id, { kind: 'client', v: f.version }) /* 第十一轮 r11-13：点倒数是想看那天，落到成品单，不落到资料表 */, ...(sang || i.itemId === 'anzang' ? { sang: true } : {}) })), ...(who ? qi.map((x) => ({ name: `${who}：${x.label}`, date: x.date, sang: true, hash: proHash(c.id, { kind: 'client', v: f.version }) })) : [])]);
  // 以前替客户记的混在自家那一组里：日子一样、自家又没有这位的，收走
  if (who && qi.length && (readKept().zuoqi ?? []).length && readKept().zuoqi!.every((x) => qi.some((q) => q.date === x.date && q.label === x.name)) && !loadCommissions().some((x) => x.home && x.type === 'sangshi' && x.death === c.death)) keepDates('zuoqi', []);
  if (!who && qi.length) keepDates('zuoqi', qi.map((x) => ({ name: x.label, date: x.date, sang: true, hash: '#/tuisuan/zuoqi' })));
}
/** 定稿以后问一句「前几天提醒我？」（N39-6）：App 里走现有的到时提醒，网页加到日历，提醒带在里面。 */
function SheetRemind({ c }: { c: Commission }) {
  const f = c.finals[c.finals.length - 1], old = c.finals[c.finals.length - 2];
  // 换过日子的：以前加进手机日历的那几条不会自己改（盲审四 v07m-4）
  const moved = old ? old.items.filter((x) => f.items.some((i) => i.itemId === x.itemId && i.date !== x.date)) : [];
  const [kept, setKept] = useState(() => !!readKept()[`pro:${c.id}`]?.length);
  const today = ymd(new Date()), xs = f.items.filter((i) => i.date > today); // 就是今天的，提醒都过了
  if (!xs.length) return null;
  const week = xs.some((i) => i.date > plusDays(today, 7)); // 都在七天以内的，不说「提前 7 天」（盲审三 t17m-L4）
  const app = hasNativeBridge();
  const pair = c.type === 'marriage' && c.couple ? [c.couple.groom, c.couple.bride].filter(Boolean).map((z) => animal(z!)).join('、') : '';
  const who = orderWho(c) || pair; // 没写称呼的，写两个人的属相，手上几张才分得清（N40-17）
  return (
    <div className="pro-after">
      <p><b>要不要提前提醒？</b></p>
      {redated(c) && <p>{tidy(`上面改过日子，还没再定稿：提醒和日历还是照第 ${f.version} 版。`)}</p>}
      {moved.length > 0 && <p>{tidy(`上一版加过日历的，旧日子（${moved.map((x) => `${x.label.replace(/（.*?）/g, '')} ${md(x.date)}`).join('、')}）还在手机日历里，请删掉，再加新的。`)}</p>}
      {app && (kept ? <Suspense fallback={null}><RemindMe kind="picked" how={week ? undefined : '前一晚 8 点、当天早上各说一次'} /></Suspense>
        : <button type="button" className="pro-later" onClick={() => { keepSheet(c, true); setKept(true); void turnOn({ picked: true }); }}>到时提醒我</button>)}
      <CalendarButton label={`${xs.length > 1 ? `${xs.length} 个日子都` : ''}加到日历`} says={`${xs.length > 1 && f.items.some((i) => i.date === today) ? `今天的${f.items.filter((i) => i.date === today).map((i) => i.label.replace(/（.*?）/g, '')).join('、')}不用加。` : ''}${app ? '' : `${week ? '提前 7 天、前一晚 8 点各' : '前一晚 8 点'}说一次。`}`} name={[who, sheetTitle(c.type, c.items)].filter(Boolean).join(' ')}
        days={() => xs.map((i) => ({ title: `${i.label.replace(/（.*?）/g, '')}${who && `（${who}）`}`, date: i.date, hours: i.hour, ahead: 7, uid: `${c.id}-${i.itemId}` }))} />
    </div>
  );
}

// 只比较顺序明确的时辰。按本页的子时写法，子时从前一晚开始。
// 对手填的具体钟点也能比较，两个时段重叠或含义不清时不猜先后。
function timeWindow(value: string) {
  const parsed = proTime(value);
  if (!parsed) return null;
  if (parsed.hm) {
    const start = parsed.hm[0] * 60 + parsed.hm[1];
    return { start, end: start + 1, label: value.trim() };
  }
  const mid = ZHI.indexOf(parsed.zhi) * 120;
  return { start: mid - 60, end: mid + 60, label: parsed.zhi + '时' };
}

export function timeOrderWarnings(type: KeTypeId, choice: (id: string) => ItemChoice | undefined): { ids: string[]; text: string; pair?: true }[] {
  const picked = KE_TYPES[type].items.flatMap(({ id, label }) => {
    const item = choice(id);
    const time = item?.hour && timeWindow(item.hour);
    return item?.date && time ? [{ id, label: label.replace(/（.*?）/g, ''), date: item.date, time }] : [];
  });
  return picked.flatMap((a) => picked.flatMap((b) => {
    if (a.date !== b.date || b.time.end > a.time.start) return [];
    // 沿用原有用事的先后关系。不能同日的，原有日期提醒已说明。
    const bound = prevBound(type, b.id, (id) => id === a.id ? a.date : undefined);
    if (!bound || bound.strict) return [];
    const custom = a.id === 'banjia' && b.id === 'anchuang' ? '有些地方习惯先安床再入宅，' : '';
    return [{ ids: [a.id, b.id], text: `${md(a.date)}${b.label}（${b.time.label}）早于${a.label}（${a.time.label}）。${custom}如符合当地习俗，可保留这个顺序。` }];
  }));
}

/** 「2026-12」写成「2026年12月」（2026-12-17：页面上不出现 ISO 月份）。 */
const ymText = (m: string) => `${Number(m.slice(0, 4))}年${Number(m.slice(5, 7))}月`;
/** 「「入宅（搬家入宅）」（1月23日）」只留「入宅」：同一段里第二次提到时不再带别名和日期。 */
/** 自己家用的不写「小月从妇逆数」这类推法（s24m-18）：值翁、姑的只留那句旧俗。 */
const ztSay = (t: string, home: boolean) => (home ? t.replace(/^周堂值[翁姑]（[^）]*）：/, '').replace(/（[大小]月从[夫妇][顺逆]数）/, '').replace(/^周堂值\S：值第、堂、厨、灶，古书说可用$/, '嫁娶周堂：古书说这天可用') : t);
const shortLabel = (l: string) => l.replace(/（[^（]*\d+月\d+日）$/, '').replace(/（[^）]*）/g, '').replace(/[「」]/g, '');

/** a 到 b 隔几个月。 */
/** 「嫁娶（迎亲）」（1月23日）写成「嫁娶」（1月23日）：两个括号挨着，窄屏上一行折成三截。 */
/** 这天白天除了 z 时，还有没有别的时辰能用。 */
export const otherHour = (j: { cautions: string[]; few?: string }, z: string): boolean => { const only = onlyHours(j), at = '子丑寅卯辰巳午未申酉戌亥'.indexOf(z) * 2 - 1; return only ? [...only.matchAll(/(\d+)–(\d+)/g)].some(([, a, b]) => +b - +a > 2 || +a !== at) : !j.cautions.some((x) => x.includes('没有能用的时辰')); };
const brief = <T extends { label: string }>(b: T | undefined) => b && { ...b, label: b.label.replace(/（[^）]*）」/, '」') };
const monthGap = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
export function CommissionView({ c: c0, onChange, onBack, printing: printRoute, onPrint, onDelete, saveErrNote, entitlement, onRetryEntitlement }: { c: Commission; onChange: (c: Commission) => void; onBack: () => void; printing: { kind: PrintKind; v: number } | null; onPrint: (p: { kind: PrintKind; v: number } | null) => void; onDelete: (c: Commission) => void; saveErrNote: ReactNode; entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  // 第二次回归 O-02：时辰、交节前后、四柱按办事地的钟点（海外默认当地，选了「按北京时间」就按北京；与选日子同一开关）
  setJieShift(proShift);
  const [jia] = useJia();
  // G-55（创始人 2026-12-09）：安葬没填过世的人生日，按「我家」的主祭算（同选日子）；推算、定稿用 c，存回去的仍是 c0
  // 第七轮 k11：从「我家」带入过哪一套，主祭就按那一套（不按当前选中的另一套）
  const zangJia = { ...((c0.jiaSet ? loadStore().sets.find((s) => s.name === c0.jiaSet) : undefined) ?? jia), self: undefined, yet: undefined }; // D-0037 Q12②：日课单不叫「你」
  // 第八轮 F27（D-0035 B）：只有家用版、没选「不带入」时，安葬没填过世的人生日才按「我家」主祭看
  const c = saidOf(c0.home && !c0.noJia ? withJiaZang(c0, zhuFor(zangJia, 'anzang')) : c0); // 格子里照 c0 摆原话，别处一律用 c
  // 第八轮 K3（x7-B1、x17-B4、z4-B6）：时辰、交节按这份委托的办事地（带入哪一套就按那一套记的国内／海外），不跟「我家」当前那一套
  setZoneOverride(c0.where ? { zone: zoneOfWhere(c0.where) } : null);
  // 第九轮 J1（K1）：卡、比较、核对单、客户单同一叫法——婚嫁一律新郎、新娘；别的按这份单子的主事人、女主人（tidy 的 pageWho，同选日子）
  // 以女主人为主时，入宅这类项服务器的「事主」是女主人：各项文字先过 pro.ts swapZhu 对调（补做2），这里整页仍按主事人换
  setPageWho(c0.type === 'marriage' ? COUPLE_WHO : { 男: mainName(c0), 女: '女主人' });
  useEffect(() => () => (setZoneOverride(null), setPageWho(undefined)), []);
  const type = KE_TYPES[c.type];
  // 第十轮 p17-10：自家单子上填的大门朝向、生日，去推算时先带上（丧事、建房安葬填的是坟和过世的人，择日师填的是客户，都不带）
  const own = c0.home && !['sangshi', 'zaozang'].includes(c0.type) ? c0 : undefined;
  const ownShan = own && !isShop(own.type) /* 店门不是家门 */ ? own.shan?.shan : undefined, ownBirth = (own?.nvLead && own.nvBirth) || own?.zhuBirth, ownTime = own?.nvLead && own.nvBirth ? own.nvTime : own?.zhuTime;
  useEffect(() => { if (ownShan) keepShan(ownShan); }, [ownShan]);
  useEffect(() => { if (ownBirth) noteBirth({ birth: ownBirth, time: ownTime }); }, [ownBirth, ownTime]);
  // 可查到 2099-12：起始月截到范围内，往后超出的月份不查（AI 用户 u5）
  const from = clampMonth(c.from);
  const months = useMemo(() => Array.from({ length: c.months }, (_, i) => shiftMonth(from, i)).filter((m) => m <= LAST_MONTH), [from, c.months]);
  const cut = months.length < c.months;
  const needs = neededInputs(c);
  const member = entitlement === 'member';
  const [askDel, setAskDel] = useState(false);
  const [exported, setExported] = useState(false);
  // 设计复审 g3-23：步骤条标出正看到哪一步（屏幕中线落在哪一节），不然看着像三个静态标签
  const [stepAt, setStepAt] = useState(0);
  const stepHold = useRef<{ top?: number } | null>(null);
  useEffect(() => {
    const f = () => {
      const mid = innerHeight / 2;
      const rv = document.getElementById('pro-review')?.getBoundingClientRect();
      const inf = document.getElementById('pro-info')?.getBoundingClientRect();
      // 点状态栏回顶、「回到刚才」、滚动条拖动都没有触摸事件：落定以后又挪了位置，就照位置认
      if (stepHold.current?.top !== undefined && rv && Math.abs(rv.top - stepHold.current.top) > 40) stepHold.current = null;
      if (!stepHold.current) setStepAt(rv && rv.top < mid ? 2 : inf && inf.bottom < mid ? 1 : 0);
    };
    // 第十轮 p17-15：点了哪一步就亮哪一步（内容短时屏幕中线会落到下一节），自己再滚动才按位置认
    const free = () => { stepHold.current = null; };
    f();
    document.addEventListener('scroll', f, { capture: true, passive: true });
    for (const e of ['wheel', 'touchmove', 'keydown'] as const) document.addEventListener(e, free, { passive: true });
    return () => {
      document.removeEventListener('scroll', f, { capture: true });
      for (const e of ['wheel', 'touchmove', 'keydown'] as const) document.removeEventListener(e, free);
    };
  }, []);
  const toStep = (n: number, id: string) => {
    goTo(id);
    setStepAt(n);
  };
  const printV = printRoute && c.finals.find((v) => v.version === printRoute.v);
  // 预览会卸载整张表单。两种返回都等路由把焦点移到正文后，再定位到原版次的按钮。
  const previewId = printRoute && printV ? `pro-${printRoute.kind}-${printV.version}` : null;
  const previewEntry = useRef<string | null>(null);
  const fromTop = useRef(false); // 从页首「打开单子」进去的，回来还在页首
  useLayoutEffect(() => {
    if (previewId) {
      previewEntry.current = fromTop.current ? 'pro-open' : previewId;
      fromTop.current = false;
      return;
    }
    const id = previewEntry.current;
    if (!id) return;
    const frame = requestAnimationFrame(() => {
      previewEntry.current = null;
      const entry = document.getElementById(id);
      entry?.focus({ preventScroll: true });
      entry?.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [previewId]);
  // 同一次提交里两处 effect 都写（时辰等级 onNote、自定日重认）时，后一个接着前一个写，不各自拿渲染时的 c0 互相覆盖
  const latest = useRef(c0);
  latest.current = c0;
  const set = (patch: Partial<Commission> | ((x: Commission) => Partial<Commission>)) => {
    const x = latest.current;
    const p = typeof patch === 'function' ? patch(x) : patch;
    const nx: Commission = { ...x, ...p };
    // 上面的起月、坐山换了，各项自己翻到的月份一起回来（盲审六 x09m-6）
    if (!p.choices && ((p.from && p.from !== x.from) || ('shan' in p && p.shan?.shan !== x.shan?.shan) || ('fen' in p && p.fen?.shan !== x.fen?.shan)) && Object.values(x.choices).some((v) => v.from)) nx.choices = Object.fromEntries(Object.entries(x.choices).map(([k, v]) => [k, { ...v, from: undefined }]));
    if (!('jiaAuto' in p)) delete nx.jiaAuto; // 第八轮 F26：动过资料就不算「新建了什么都没动」
    latest.current = nx;
    onChange(latest.current);
  };
  const dateOf = (id: string) => (c.items.includes(id) ? c.choices[id]?.date : undefined);
  const setChoice = (id: string, patch: Partial<Commission['choices'][string]>) => set((x) => {
    const choices = { ...x.choices, [id]: { ...x.choices[id], ...patch } };
    // N39-8：定了（换了）婚期，前面还没定日的几件不再停在各自翻到的月份，跟着婚期往前找
    if (x.type === 'marriage' && id === 'jiaqu' && patch.date) for (const k of ['dinghun', 'nacai', 'anchuang']) if (choices[k]?.from && !choices[k].date) choices[k] = { ...choices[k], from: undefined };
    return { choices };
  });
  // 每项用事的范围判语（hooks 次序固定：按类型的全部项目各调一次）。
  // 第五轮 G-14、G-22：只知一方生肖的也发（同选日子）：嫁娶先按这一方挑，纳采、安床去掉冲这一方的日子
  const couple: Couple | null = coupleOf(c.couple);
  const fen = fenOf(c);
  const zhuGz = gzOfBirth(c, 'zhu');
  const nvGz = isZhai(c.type) ? gzOfBirth(c, 'nv') : undefined;
  // 坐山与主命（1.20.0，D-0018）：与选日子「我家」同一套规则；安葬用坟的坐山（fen），其余用房子、店门的坐山；入宅另带女主人生年（zhu.nv）
  // 造葬：竖造看宅主、安葬看亡者或主祭（第四轮 G-36）；以女主人为主时换位（第四轮 G-27；第五轮裁决 27、47：入宅、安门、装修开工都换，同「我家」以妻子为主）
  // 安床、安灶本来就以女主人为主（服务器先看 nv），不换（同选日子 services/jia.ts zhuFor）
  const swapOf = (it: KeItemDef) => swapOfItem(c, it.id);
  // 工期那一栏的说明里点到的几件：只说勾了的
  const gqHalf = [c.items.includes('anmen') && '安门', c.items.includes('anzao') && '安灶'].filter(Boolean);
  const gqDone = [c.items.includes('banjia') && (isShop(c.type) ? '拜神入伙' : '入宅'), c.type === 'zhuangxiu' && c.items.includes('anchuang') && '安床', isShop(c.type) && c.items.includes('kaiye') && '开业'].filter(Boolean);
  const zhuOfItem = (it: KeItemDef): Zhu | undefined => zhuOfItemOf(c, it);
  // 某一项点了「往后看」：只这一项改看那几个月（第三轮 m2：不改整份委托的起始月）
  // 第五轮 G-07、裁决 37：没单独改起始月的，从排在前面、已定的最晚那一项的日子那个月起看；宝宝日课从满月、百日那个月起看
  // 第十一轮 r11-2：订婚、过大礼、安床在婚期之前办，从「婚期大概几月」再往前多看两个月（不早于这个月），不然只能挤在婚期同一天
  const beforeWed = (it: KeItemDef) => c.type === 'marriage' && it.id !== 'jiaqu' && c.items.includes('jiaqu');
  // N39-8：婚期没定、嫁娶自己往后看了几个月的，前面几件跟着往后（原来还停在原月份，安床说「离婚期 179 天」）
  const fromOf = (it: KeItemDef) => (beforeWed(it) && !dateOf('jiaqu') && c.choices.jiaqu?.from ? clampMonth(c.choices.jiaqu.from) : from);
  const baseOf = (it: KeItemDef) => { const f = fromOf(it), [m, now] = [clampMonth(shiftMonth(f, -2)), ymd(new Date()).slice(0, 7)]; return !beforeWed(it) || f <= now ? f : m < now ? now : m; };
  // 装修还没定日：后面几件先按最早能开工的好日子往后排（盲审四 v07m-1）；那天要等装修的候选回来才知道，没回来前后面几件先不取
  let workFrom: string | undefined, workWait = false;
  const boundOf = (it: KeItemDef) => brief(candBound(c, it.id, dateOf, workFrom));
  const followOf = (it: KeItemDef): { month: string; after: string; wed?: boolean } | undefined => {
    const f = boundOf(it);
    const base = baseOf(it);
    const lo = f && f.date.slice(0, 7) > base ? f.date.slice(0, 7) : base;
    // fix16 C1-05：婚期定了，安床看到婚期前一天那个月为止（委托的月份离婚期太远时跟着往后挪，不在几个月前挑）
    const w = beforeWed(it) ? brief(candCap(c, it.id, dateOf)) : undefined;
    const wEnd = w && (w.date.slice(8) === '01' ? shiftMonth(w.date.slice(0, 7), -1) : w.date.slice(0, 7));
    if (wEnd && shiftMonth(wEnd, -(c.months - 1)) > lo) return { month: clampMonth(shiftMonth(wEnd, -(c.months - 1))), after: w!.label, wed: true };
    return f && f.date.slice(0, 7) > base ? { month: clampMonth(f.date.slice(0, 7)), after: f.label } : undefined;
  };
  const monthsOf = (it: KeItemDef) => {
    const f = c.choices[it.id]?.from;
    if (f) return Array.from({ length: c.months }, (_, i) => shiftMonth(clampMonth(f), i)).filter((m) => m <= LAST_MONTH);
    const fo = followOf(it);
    const base = baseOf(it);
    const m0 = fo?.month ?? base;
    // D-0023 第 15 点：宝宝日课最多看到满月、百日后 30 天，月份看到那一天为止
    const cap = c.type === 'baobao' && babyDays(c) ? candCap(c, it.id, dateOf)?.date.slice(0, 7) : undefined;
    const n = cap ? Math.max(1, monthGap(m0, cap) + 1) : c.months + (fo ? 0 : monthGap(base, fromOf(it)));
    return fo || cap || base !== from ? Array.from({ length: n }, (_, i) => shiftMonth(m0, i)).filter((m) => m <= LAST_MONTH) : months;
  };
  // 定的日子不在所看的月份里（师傅自定，或改了起始月）：另取那一个月的判语（同一个接口；第三轮 G-01）
  const extraOf = (it: KeItemDef) => {
    const m = c.choices[it.id]?.date?.slice(0, 7);
    return m && !monthsOf(it).includes(m) ? [m] : [];
  };
  const milestones = c.type === 'baobao' ? babyDays(c) : null;
  const needsBirth = c.type === 'baobao' && !milestones;
  const canSchedule = member && !needsBirth;
  const ranges = type.items.map((it) => {
    const hold = workWait && !dateOf(it.id) && AFTER_WORK.includes(it.id);
    const x = {
      it,
      zhu: zhuOfItem(it),
      months: monthsOf(it),
      r: useRange(it.ruleEvent, monthsOf(it), couple, canSchedule && !hold && c.items.includes(it.id), zhuOfItem(it)), // eslint-disable-line react-hooks/rules-of-hooks
      extra: useRange(it.ruleEvent, extraOf(it), couple, canSchedule && c.items.includes(it.id) && extraOf(it).length > 0, zhuOfItem(it)), // eslint-disable-line react-hooks/rules-of-hooks
    };
    if (it.id === 'dongtu' && c.items.includes(it.id) && !dateOf(it.id)) {
      const [lo, hi] = [boundOf(it), candCap(c, it.id, dateOf)], ok = (x.r.days ?? []).filter((d) => d.date >= ymd(new Date()) && isGood(d) && !noHourDay(d) && afterBound(d.date, lo) && beforeCap(d.date, hi)).sort((a, b) => a.date.localeCompare(b.date));
      workWait = x.r.wait;
      workFrom = (ok.find((d) => tierOf(d) !== '平') ?? ok[0])?.date;
    }
    return x;
  });
  const shanMonths = [...new Set(ranges.filter((x) => x.it.needs.includes('shan')).flatMap((x) => x.months))].sort();
  const houseState = useShan(c.shan?.shan ?? '', c.shan?.jian ?? '', shanMonths, member && c.type === 'zaozang' && c.items.includes('shuzao'));
  const fenState = useShan(fen?.shan ?? '', fen?.jian ?? '', shanMonths, member && hasFen(c));
  const judgedOf = (itemId: string, date: string) => {
    const x = ranges.find((y) => y.it.id === itemId);
    return x?.r.days?.find((d) => d.date === date) ?? x?.extra.days?.find((d) => d.date === date) ?? null;
  };
  const birthProblem = '请先填写宝宝生日';
  const problems = finalizeProblems(c).filter((p) => !needsBirth || !p.endsWith('还没有定日'));
  if (needsBirth) problems.unshift(birthProblem);
  const toFix = problems.filter((p) => entitlement !== 'free' || !p.endsWith('还没有定日')); // 免费的定不了日，不催
  // 第八轮 F25（D-0035 A）：婚嫁日课嫁娶（婚期）卡放第一张；定过稿的和单子一样按日子先后（照上一次定稿的日子，改着的时候卡不跳位置）
  const sheetDay = (id: string) => c.finals[c.finals.length - 1]?.items.find((x) => x.itemId === id)?.date ?? '9';
  const activeItems = type.items.filter((it) => c.items.includes(it.id)).sort((a, b) => (c.finals.length ? sheetDay(a.id).localeCompare(sheetDay(b.id)) : Number(b.id === 'jiaqu') - Number(a.id === 'jiaqu')));
  const jumpOf = (p: string) => {
    if (p === birthProblem) return 'pro-baby';
    if (p === '请填写馆号') return 'pro-office';
    if (p === '请填写师傅署名') return 'pro-master';
    if (p === '至少勾一件要办的事') return 'pro-items';
    if (p.includes('至少要选一方的生肖')) return 'pro-groom';
    if (p.startsWith('竖造需要房子的坐山')) return c.shan?.shan ? 'pro-house-jian' : 'pro-house';
    if (p.startsWith('坟背靠的方向')) return 'pro-grave-jian';
    const it = activeItems.find((i) => p.startsWith(i.label));
    if (!it) return 'pro-info';
    if (needsBirth) return 'pro-baby';
    if (it.needs.includes('couple') && !couple) return 'pro-groom';
    return p.includes('须写明意见') && judgedOf(it.id, dateOf(it.id) ?? '') ? `pro-note-${it.id}` : `pro-item-${it.id}`;
  };
  const freeDays = useFreeDays(entitlement === 'free' && !needsBirth, c, activeItems, months, couple, zhuOfItem);
  const [step, setStep] = useState('');
  const stages = c.type === 'zhuangxiu' && activeItems.length > 1 && !c.finals.length; // 定过稿的和别的单子一样，一件一张卡
  // 第十轮 p17-1：定日后先到这一项的推荐时辰，选好（或不选）再点「下一项」（第八轮 K1 原来直接翻到下一项，五件全定完才发现一个时辰都没有）
  const nextItem = (id: string) => {
    const k = activeItems.findIndex((x) => x.id === id);
    return [...activeItems.slice(k + 1), ...activeItems.slice(0, k)].find((x) => !dateOf(x.id));
  };
  const settled = c.finals.length > 0;
  // 定过稿再打开：资料和各项都收成一行，单子放在最上面；要改哪一处点哪一处（总监 9、深 56）
  const current = activeItems.find((it) => it.id === step) ?? (settled ? undefined : activeItems[0]);
  const [infoOpen, setInfoOpen] = useState(false);
  const deathWas = useRef(c0.death), [deathSay, setDeathSay] = useState(''); // 过世的日子改了，成服跟没跟着改（盲审五 w09m-H1）
  // 第九轮 J11（k1-U2、k12-B1、k9-U1）：四项以上（开店三项以上）一路排的（开业开店），已定的一项收成一行「已定 · 改一下」，刚定的那项和要核对的照旧展开
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [lastPick, setLastPick] = useState<string | null>(null);
  // 补做2（J11、k12-B1）：开店三项（签约、安门、开张）定完也有一万像素，开店三项起就收；别的仍四项起
  const foldOf = (it: KeItemDef) => !!dateOf(it.id) && it.id !== lastPick && !openIds.includes(it.id) && (settled || (!stages && activeItems.length >= (isShop(c.type) ? 3 : 4) && !warns.some((w) => w.ids.includes(it.id))));
  // 点「2 排期」时候选还没回来：结果到了上下的卡一起长高，浏览器会跟着别的卡走。没动过手以前，一直停在要去的那一项（盲审五 w46m-M3）
  const pin = useRef('');
  useEffect(() => {
    const off = () => { pin.current = ''; };
    const evs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    evs.forEach((e) => addEventListener(e, off, { capture: true, passive: true }));
    return () => evs.forEach((e) => removeEventListener(e, off, { capture: true }));
  }, []);
  const loaded = ranges.map((x) => (x.r.wait ? 0 : 1)).join('');
  useEffect(() => {
    const id = pin.current;
    if (!id) return;
    const put = () => { if (pin.current === id) document.getElementById(id)?.scrollIntoView?.({ block: 'start' }); };
    put();
    const f = requestAnimationFrame(put);
    return () => cancelAnimationFrame(f);
  }, [loaded]);
  const goTo = (id: string) => {
    // 第十轮 p17-N5：五件都定了，从定稿那节点「入宅 ›」回去选时辰，步骤条还亮着「3 定稿」——去哪一节就亮哪一步，自己滚动后再按位置认
    const hold: { top?: number } = {};
    stepHold.current = hold;
    setTimeout(() => { // 等滚动停下
      const at = document.getElementById(id)?.getBoundingClientRect();
      // 没停在要去的那一节（半路回了顶）：不按住，照位置认（App 实拍 130-1）
      if (at && (at.bottom < 0 || at.top > innerHeight) && stepHold.current === hold) { stepHold.current = null; document.dispatchEvent(new Event('scroll')); return; }
      hold.top = document.getElementById('pro-review')?.getBoundingClientRect().top;
    }, 1200);
    pin.current = /^pro-item-/.test(id) ? id : '';
    setStepAt(/^pro-(review|versions)$/.test(id) ? 2 : /^pro-(item|note|hour)-/.test(id) ? 1 : 0);
    const item = /^pro-(?:item|note|hour)-(.+)$/.exec(id)?.[1];
    if (item && !openIds.includes(item)) setOpenIds((xs) => [...xs, item]);
    const info = !item && !/^pro-(review|versions)$/.test(id);
    if (info) setInfoOpen(true);
    if (stages && item) setStep(item);
    if ((stages && item && item !== current?.id) || (info && settled && !infoOpen) || !document.getElementById(id) /* 收成一行的，展开了才有时辰那块（盲审五 w05m-2） */) {
      requestAnimationFrame(() => focusField(id));
      return;
    }
    focusField(id);
  };
  const focusField = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    for (let d = el.closest('details:not([open])'); d; d = d.parentElement?.closest('details:not([open])') ?? null) (d as HTMLDetailsElement).open = true; // 收起的选填项里的也翻得到
    // iPhone 上聚焦下拉框、日期框会直接弹出选择轮，盖住提示：触屏上这两种只翻过去，不聚焦
    if (!(el.matches('select, input[type=date]') && window.matchMedia?.('(pointer: coarse)').matches)) el.focus({ preventScroll: true });
    // 刚定稿的停在「定稿与打印」那张卡的头上，不把上一张卡半截压在顶栏下
    const at = id === 'pro-versions' ? el.closest('section') ?? el : el.matches('.pro-hour-head.sr') ? el.nextElementSibling ?? el : el; // 收成读屏字的那行排在格子最底下，跟着它会停到下一张卡（盲审五 w05m-2）
    at.scrollIntoView?.({ block: at.matches('section, .pro-hour-head, .pro-hour-head + *') ? 'start' : 'center' });
    // 平板上整页差不多一屏高：「已定稿」那张卡的标题半截压在步骤条下，就整张露出来（盲审五 w44m-L11）
    const top = id === 'pro-versions' && document.querySelector('.pro-ready'), y = top && top.getBoundingClientRect();
    if (y && y.bottom > 150 && y.top < 150) top.scrollIntoView?.({ block: 'start' });
  };
  const missing = problems.map(jumpOf);
  // 第十轮 p30-9：家用版一栏都没填也能排，写「可以不填」，不写「已齐」
  const noInfo = !!c.home && !zhuGz && !nvGz && !c.wangBirth && !c.death && !c.shan?.shan && !couple;
  const infoMissing = missing.find((id) => !/^pro-(?:note|item)-/.test(id));
  // 第十一轮 r11-1：「2 排期」落在这一页最前面那件没排好的（婚嫁是先定的婚期），不照缺项清单的次序
  const pending = activeItems.map((it) => missing.find((id) => id === `pro-item-${it.id}` || id === `pro-note-${it.id}`)).find(Boolean);
  const scheduled = needsBirth ? 0 : activeItems.filter((it) => dateOf(it.id)).length;
  const warns: { ids: string[]; text: string; pair?: true }[] = [
    ...orderWarnings(c.type, dateOf, !!c.home, c.gongqi),
    ...timeOrderWarnings(c.type, (id) => c.items.includes(id) ? c.choices[id] : undefined),
  ];
  // 定的日子冲到新人、主事人（第四轮 G-08、G-18）：定稿前和先后次序一起再确认一次（G-13 n1）
  // D-0023 第 5、15 点：冲家里其他人只作提醒；宝宝日课冲家里人只印在核对单，这里不列
  // 第六轮 G-16：定的日子（或手填的时辰）没有能用的时辰，也在这里核对；G-70：入宅、安床落在预产期前后一个月
  const nowDay = ymd(new Date());
  /** 定的这天凶在哪：整年的讲究、当天的不利，都没有就说几部书怎么看。 */
  const badWhy = (it: KeItemDef, j: Pick<Judged, 'zonghe' | 'ji'>, d: string) => ({
    year: yearXzLine(xzAll(j), it.id === 'anzang' ? '坟' : c.type === 'marriage' ? '' : isShop(c.type) ? '店' : '房子', it.id === 'anmen'),
    day: [...(j.zonghe?.xz?.veto ?? []).filter((x) => !/今年逢/.test(x)).map((x) => proXz(x, { type: c.type, grave: it.id === 'anzang', shan: (it.id === 'anzang' ? fen : c.shan)?.shan, date: d, owners: ownersOf(c, it.id, swapOfItem(c, it.id)) })), ...j.ji.filter((x) => /月破|破日/.test(x)).map(plainYxj)].slice(0, 2),
  });
  /** 先说这天自己的不宜，再说整年的；只有整年那条的，换一天也一样，不劝换（盲审四 v05m-5）。 */
  const badSay = (it: KeItemDef, j: Pick<Judged, 'level' | 'zonghe' | 'ji'>, d: string): { own: string; year: string } => {
    const w = badWhy(it, j, d), z = j.zonghe;
    return { own: w.day.join('；') || (z && (z.no.length || !w.year) ? plainBooks(z, tierOf(j), offSlot(j)) : ''), year: w.year };
  };
  const chongs = [...(c.type === 'sangshi' && deathOff(c, nowDay) === 'old' ? [deathOldSay(c.death!).replace(/。$/, '')] : []), ...type.items.flatMap((it) => {
    const ch = c.choices[it.id];
    const d = c.items.includes(it.id) ? ch?.date : undefined;
    const j = d && !pastKept(ch, nowDay) ? judgedOf(it.id, d) : null; // N40-12：过去的不再核对
    if (!j) return [];
    const at = `${it.label}定在${md(d!)}（${j.ganzhi}日）`;
    const late = bjLocal(noUseHour(j, ch?.hour), d!);
    return [
      ...chongWho(c, it.id, j.ganzhi).map((w) => `${at}，这天冲${w}`),
      ...((z) => (z && c.type !== 'marriage' ? chongWho(c, it.id, `甲${z}`).filter((w) => !w.startsWith(swapOfItem(c, it.id) || (isZhai(c.type) && !!c.nvBirth && (it.id === 'anchuang' || it.id === 'anzao')) /* 安床、安灶先看女主人 */ ? '女主人' : mainName(c, it.id))).map((w) => `${it.label}的${z}时冲${w}，介意的${otherHour(j, z) ? '挑别的时辰' : '换一天' /* 这天白天就这一个能用（第七轮 y53f-J） */}`) : []))(hourZhi(ch?.hour ?? '')), // 盲审五 w57m-4
      ...(late ? [`${at}：${late}${onlyHours(j) && `；算下来这天${dayOnly(onlyHours(j)).replace(/^\d/, ' $&')}` /* 交节以后也不是整天都行（s07m-3） */}（时辰另择，或改挑别的日子）`] : []),
      ...(dueNear(c, it.id, d!) ? [`${at}：${dueNear(c, it.id, d!)}`] : []),
      ...((n) => (n && n < 3 ? [`${at}：${n < 1 ? '在过世以前' : `是过世后第${'一二'[n - 1]}天`}，照礼一般是第三天（${md(plusDays(c.death!, 2))}），最好换一天`] : []))(liChengfu(c, it.id) ? deathNth(c, d!) : 0),
      // 第九轮 J2（k13-B1）：家有孕妇，定的这天胎神正在床、灶，定稿前也核对
      ...(c.pregnant && (it.id === 'anchuang' || it.id === 'anzao') && pregnantOn(true, d!, c.due) && taishenDayHit(j.ganzhi, it.id) ? [`${at}：家有孕妇，这天胎神正在${it.id === 'anzao' ? '灶' : '床'}，旧说不宜${it.id === 'anzao' ? '动灶、安灶' : '随便移床、安床'}`] : []),
      // 第七轮 R5 补（w5）：宝宝日课定在满月（剃胎头逢丁前移那天）以前，同选日子「未满月」，要核对
      ...(babyEarly(c, it.id, d!, dateOf) ? [`${at}：${babyEarly(c, it.id, d!, dateOf)}，最好换一天`] : []),
      ...(binlangSay(it.ruleEvent, j) ? [`${at}，${binlangSay(it.ruleEvent, j)}`] : []), // 挑日子时写了「讲究的另挑」，定稿前也核对（盲审五 w08m-4）
      // 第八轮 K2-4（k10-B1）：新床和嫁娶日日支相冲，卡上提醒了，定稿前也要核对
      ...(it.id === 'anchuang' ? chongClash(c.type, it.id, d!, dateOf).map((x) => `${at}，${x}`) : []),
      ...nv60Notes(j.zonghe?.xz?.notes ?? [], c.type === 'marriage' ? '新娘' : '女主人').filter((x) => NV_XIONG.test(x)).map((x) => `${at}：${homeSay(x, !!c.home)}`),
      // 第七轮 x10：自定的凶、大凶日也要核对（冲到家里人都要勾，大凶日反而不用，轻重倒了）
      // 第七轮 R17（w2）：坐山整年逢岁破、三煞等的，点明是整年的讲究；fix16 C2-33：veto、minor 合看（同候选卡，阴府太岁在 minor 里）
      // 第八轮 K7-7（k9-B2）：这天本身另有月破、正冲这类当天的不利，先说当天的，不说「不是这天本身不好」
      ...(ch?.custom && ['凶', '大凶'].includes(tierOf(j)) ? [(({ own, year: yl }, day) => `${at}${ch.fell ? '，资料改过以后' : '是自己定的日子，'}${day || yl ? '合起来算' : '几部古书合看'}是「${tierOf(j)}」${own && (day || yl) ? `：${own}${yl ? `；另外${yl.replace(/，不是这天本身不好$/, '')}` : ''}；最好换一天` : yl ? `：${yl}` : own ? `（${own}），最好换一天` /* 第十轮回归 g5：凶在多数书不赞成的，说出原因 */ : '，最好换一天'}`)(badSay(it, j, d!), badWhy(it, j, d!).day.length > 0)] : []),
    ];
  })];
  // fix16 C2-21：冲家里其他人、合伙人（只作提醒）按日子合成一条：同一天的几件事、几个人只说一次
  const famBy = new Map<string, { labels: string[]; gz: string; who: string[] }>();
  if (c.type !== 'baobao' || c.home /* 印出来的单子上写了「孩子妈妈当天也留意」，挑日子时就说（盲审六 x12m-1；专业版照旧只印核对单） */)
    for (const it of type.items) {
      const d = c.items.includes(it.id) ? c.choices[it.id]?.date : undefined;
      const j = d && !pastKept(c.choices[it.id], nowDay) ? judgedOf(it.id, d) : null;
      const who = j ? chongFamilyOf(famFor(c, it.ruleEvent), j.ganzhi) : [];
      if (!d || !j || !who.length) continue;
      const g = famBy.get(d) ?? { labels: [], gz: j.ganzhi, who };
      g.labels.push(it.label);
      famBy.set(d, g);
    }
  chongs.push(...[...famBy].sort(([a], [b]) => a.localeCompare(b)).map(([d, g]) => `${g.labels.join('、')}定在${md(d)}（${g.gz}日），这天冲${g.who.map(shuOf).join('、')}，留意即可` /* 第九轮 J5：不两个括号连着 */));
  const unclear = activeItems.filter((it) => {
    const hour = c.choices[it.id]?.hour?.trim();
    return hour && !proTime(hour);
  });
  const noHour = type.items.filter((it) => c.items.includes(it.id) && c.choices[it.id]?.date && !pastKept(c.choices[it.id], nowDay) && !c.choices[it.id]?.hour?.trim()).map((it) => it.label);
  const started = scheduled > 0 || c.finals.length > 0; // 排过日子、定过稿的不再叫「新的」
  const [sure, setSure] = useState('');
  // 第七轮 x1：定了日子、没选时辰的，这天时段里没有好时辰（婚嫁「最好」的一天白天只有巳时「平」），单子上写明（同两日比较的「好时辰」，同一个取数）
  const dayHours = type.items.map((it) => {
    const d = c.choices[it.id]?.date;
    const need = canSchedule && c.items.includes(it.id) && !!it.ruleEvent && !!d && !['manyue', 'bairi'].includes(it.id);
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return { it, need, r: useRemote<AlmanacBasisAnswer>(need ? `pro-hours:${d}:${it.ruleEvent}:${coupleKey(couple)}:${zhuKey(zhuOfItem(it))}` : null, () => fetchBasis(d!, it.ruleEvent!, couple ?? undefined, zhuOfItem(it), true)) };
  });
  // N39-5：填了标「凶」、不推荐、交节以前的时辰，定稿前也核对一次（和推荐时辰同一处分）
  chongs.push(...dayHours.flatMap(({ it, need, r }) => {
    const hour = c.choices[it.id]?.hour?.trim() ?? '';
    const z = proTime(hour)?.zhi, h = need && z ? r.data?.hours?.find((x) => x.zhi === z) : undefined;
    if (!h || pastKept(c.choices[it.id], nowDay)) return [];
    const k = hourKinds(r.data!.hours!, r.data!.judged?.cautions, it.ruleEvent!).get(h.zhi);
    const late = !!jieTag(h) && !!proTime(hour)?.hm && !preJieHour(c.choices[it.id]!.date!, normHour(hour)); // 写明了交节以后的钟点
    const what = /凶/.test(h.verdict) ? `这个时辰是「${h.verdict}」` : k === 'avoid' ? (jieTag(h) ? (late ? '' : '在交节以前，仍算上个月') : '这天提醒别用这个时辰') : k === 'bad' ? `${wedHit(h) || '这件事忌这个时辰'}，不推荐` : k === 'back' ? `${wedHit(h) || '和新人不合'}，退一步才用` : '';
    return what ? [`${it.label}填的${h.zhi}时，${what}，最好换一个时辰`] : [];
  }));
  const warnings = [...warns.map((w) => w.text), ...chongs];
  const dayHoursOf = (itemId: string) => {
    const x = dayHours.find((y) => y.it.id === itemId);
    const data = x?.need && !c.choices[itemId]?.hour?.trim() ? x.r.data : null;
    if (!data?.hours || !x) return '';
    const us = usableSay(data.hours, data.judged?.cautions, x.it.ruleEvent!); // N40-13：安葬上午没有、午后能用的，和候选卡、时辰栏同一句
    if (us) return us;
    const no = [...hourKinds(data.hours, data.judged?.cautions, x.it.ruleEvent!)].filter(([, k]) => k === 'bad').map(([z]) => z); // N39-1：不推荐的（纳采刑新人等）不写成好时辰
    // 第九轮 J8（w10-T2、x2-R3）：签约不列夜里的时辰（同选日子签约时段）
    const hs = x.it.ruleEvent === 'qiyue' ? data.hours.filter((h) => usableWindow('qiyue').includes(h.zhi)) : data.hours;
    const ban = bannedHours(data.judged?.cautions);
    const s = hoursLine(hs, new Set([...ban, ...no]), hourWindow(x.it.ruleEvent!), x.it.ruleEvent!, ban) ?? '';
    return s.startsWith('好时辰') ? '' : `这天${s}`;
  };
  const allLoaded = ranges.every(({ it, r }) => !c.items.includes(it.id) || !it.ruleEvent || (!!r.days && (!c.choices[it.id]?.date || !!judgedOf(it.id, c.choices[it.id]!.date!)))) && dayHours.every((x) => !x.need || !!x.r.data || !!x.r.error);
  // 内容和上一版一样就不再出新版（第三轮 u1、m2）
  const next0 = canSchedule && !problems.length && allLoaded ? withDayHours(finalize(c, (id, date) => { const j = judgedOf(id, date), y = id === 'shuzao' ? yongjiSay(houseState.data, id, date) : id === 'anzang' && hasFen(c) ? yongjiSay(fenState.data, id, date) : ''; return j && y ? { ...j, ziliao: [y, ...(j.ziliao ?? [])] } /* 核对单也要这条最对山头的依据（第七轮 y09m-10） */ : j; }), dayHoursOf, overseas() || chosenZone() ? (whereCn() ? 'cn' : 'local') : undefined, chosenZone() ?? Intl.DateTimeFormat().resolvedOptions().timeZone) : null;
  const last = c.finals[c.finals.length - 1];
  // 第五轮 G-49：坐山、生日、过世的日子改了以后候选会变，定了的日子按现在的候选重认是不是自定。原来写在每件的卡里，卡收成一行就不核对，错的照样能定稿（盲审五 w09m-H1）
  const redo = last && next0 && sameFinal({ ...next0.finals[next0.finals.length - 1], ...(c0.client.trim() === last.client ? { client: last.client } : {}) }, last) ? [] : ranges.flatMap(({ it, r, months: ms }): [string, Partial<ItemChoice>][] => {
    const ch = c.choices[it.id], day = c.items.includes(it.id) ? ch?.date : undefined;
    if (!ch || !day) return [];
    if (day < nowDay) {
      // N40-12：过去的日子不在候选里不是资料改了，照原定保留；以前误标成「自定」、逼着写了意见的，按上一版定稿还原
      if (!ch.fell) return [];
      const was = last?.items.find((x) => x.itemId === it.id && x.date === day);
      return [[it.id, { custom: was?.dateSource === '师傅自定' || undefined, fell: undefined, ...(was ? { note: was.note } : {}) }]];
    }
    if (!r.days || !ms.includes(day.slice(0, 7))) return [];
    const li = chengfuSpan(c, it.id, nowDay), d = r.days.find((x) => x.date === day);
    const inGood = !!d && !(c.type === 'marriage' && chongNewlywed(it.id, d.ganzhi, couple)) && !(c.noSanniang && sanniangSay(d.lunarLabel, it.ruleEvent)) && (li ? day >= li.from && day <= li.to : isGood(d) && !noHourDay(htClean(d)));
    // fix16 C2-31、C1-13：自己填的、被先后次序剔掉的日子仍算自定；从候选定的、后来前一件改了的照旧算候选
    return (ch.custom ? inGood && afterBound(day, boundOf(it)) && beforeCap(day, brief(candCap(c, it.id, dateOf))) : !inGood) ? [[it.id, { custom: inGood ? undefined : true, fell: inGood ? undefined : true }]] : [];
  });
  const redoKey = JSON.stringify(redo);
  useEffect(() => { for (const [id, p] of redo) setChoice(id, p); }, [redoKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = redo.length ? null : next0;
  // 不是会员（免费、还在确认、查不到）取不到判语，没有 next：按存的日子、时辰、意见看有没有改过，不说「待排期」「改动后定稿第 2 版」
  const unchanged = !!last && (next ? sameFinal({ ...next.finals[next.finals.length - 1], ...(c0.client.trim() === last.client ? { client: last.client } : {}) /* 只是早先那句求助的话不再印，不算改动 */ }, last) : (!member || !problems.length) /* 会员：判语还在取，也不说「下面改过」（盲审三 t16m） */ && sameAsFinal(c, last));
  const lockWhen = entitlement === 'free' ? '开通会员后' : entitlement === 'checking' ? '确认会员资格后' : '查到会员资格后';
  const changes = next && last && !unchanged ? [...((a, b) => ([['坟的坐山', shanSay(b.fen), shanSay(a.fen)], [c.type === 'zaozang' ? '房子坐山' : `${isShop(c.type) ? '店门' : '大门'}朝向`, shanSay(b.shan), shanSay(a.shan)]] as const).flatMap(([k, was, now]) => (was === now ? [] : [`${k}${was && now ? `从${was}改成${now}` : now ? `填了${now}` : '去掉了'}`])))(next.finals[next.finals.length - 1], last), ...type.items.flatMap(({ id, label }) => {
    const was = last.items.find((it) => it.itemId === id);
    const now = next.finals[next.finals.length - 1].items.find((it) => it.itemId === id);
    if (!was || !now) return was || now ? [`${now ? '新增' : '取消'}${label}`] : [];
    const [h0, h1] = [tidyHour(was.hour, now.itemId), now.hour].map((h) => h?.trim() || ''), hour = h0 === h1 ? '' : !h0 ? `时辰定了${h1}` : !h1 ? '时辰改成另定' : `时辰从${h0}改成${h1}`;
    if (was.date !== now.date) return [`${label}从${md(was.date)}改到${md(now.date)}${hour && `，${hour}`}`];
    if (hour) return [`${label}${md(now.date)}没变，${hour}`];
    const [t0, t1] = [was, now].map((x) => (x.judged ? tierOf(x.judged) : '')); // 改了生日、朝向，等级跟着变的，直说（s09m-16）
    if (t0 && t1 && t0 !== t1) return [`${label}${md(now.date)}没变，等级从「${t0}」变成「${t1}」`];
    if (id === 'anzao' && (was.zao !== false) !== (now.zao !== false)) return [`${label}${was.zao === false ? '加印' : '不再印'}灶口朝哪边`];
    return JSON.stringify(was) !== JSON.stringify(now) ? [`${label}的说明或依据有改动`] : [];
  })] : [];
  const draft = next?.finals[next.finals.length - 1];
  /** 定的这天的判语、等级、几点：清单、收起的短卡同一个写法。成服照礼，不说等级。 */
  const judgedNow = (it: KeItemDef) => [draft, ...(unchanged || !member ? [last] : []) /* 资料改过：定不了稿时也照现在的资料说，不拿上一版的等级（盲审六 x09m-4） */].map((v) => v?.items.find((x) => x.itemId === it.id && x.date === dateOf(it.id))?.judged).find(Boolean) ?? (dateOf(it.id) ? judgedOf(it.id, dateOf(it.id)!) ?? undefined : undefined) /* 自己定的、还差一句意见没成稿的，也照标等级（s08m-8） */;
  const tierNow = (it: KeItemDef) => { const j = liChengfu(c, it.id) ? undefined : judgedNow(it); return j?.zonghe ? tierOf(j) : undefined; };
  const tierTag = (it: KeItemDef) => { const t = tierNow(it); return t && <em className={`seal${t === '上吉' ? ' is-top' : ''}`} data-lv={t}>{t}</em>; };
  /** 照规矩该在它前面办的，日子反而定在它后面。定了稿也标着：单子重开时还看得见。 */
  const reversed = (it: KeItemDef) => { const at = (id: string) => type.items.findIndex((y) => y.id === id); return !!dateOf(it.id) && warns.some((w) => w.pair && w.ids.includes(it.id) && w.ids.some((p) => at(p) < at(it.id) && (dateOf(p) ?? '') > dateOf(it.id)!)) && <em className="is-back">先后反了</em>; };
  const hourTag = (it: KeItemDef) => ((h) => <span className="pro-at">{h && !/^\S时（[^（）]*）$/.test(h) /* 自己写的一长句，照常折行 */ ? h : <NwFit>{h || (BANQUET_LABELS.includes(it.label) ? '开席不择时' : '时辰另定')}</NwFit>}</span>)(c.choices[it.id]?.hour?.trim());
  // 一项的手写意见可能提及另一项的时辰。排期变动后，所有沿用的意见都要核对。
  const retained = draft && last && !unchanged ? retainedNotes(last.items, draft.items) : [];
  const askSure = retained.length ? JSON.stringify([warnings, changes, retained.map(it => it.note)]) : warnings.join('|');
  const doFinal = () => {
    if (!next || unchanged || (askSure && sure !== askSure)) return;
    onChange({ ...c0, finals: next.finals });
    keepSheet(next);
    setOpenIds([]); setLastPick(null); setStep(''); setInfoOpen(false);
    requestAnimationFrame(() => goTo('pro-versions'));
    void heardIn([...[c0.client, c0.office, c0.master, c0.addr].filter((t) => fieldHelp(t) || !nameLike(t ?? '')) /* 称呼、馆号只看说得明白的 */, ...Object.values(c0.choices).flatMap((x) => [x?.note, x?.hour, ...(x?.reasons ?? []).filter((t) => fieldHelp(t)) /* 理由多半是 App 写的，只看说得明白的 */])], '你写的那句没有印在单子上。');
  };
  // 从「我家」带入（第三轮 u5：店铺与店主生日）：每一套都列出、写明套名（第四轮 G-29）；婚嫁带两人的生肖与生年（G-04）；
  // 入宅两个人都带：丈夫是宅主、妻子是女主人，以妻子为主的勾上「以女主人为主」（G-27）。在外地出生的先换成北京时间（O-04②）。
  // D-0037 Q12②：日课单是给别人看的，带入时不按「拿手机的是我」叫「你」，用称呼
  const sets: Jia[] = useMemo(() => { const s = loadStore().sets; return (s.length ? s : Object.keys(jia).some((k) => k !== 'sx') ? [jia] : []).map((x) => ({ ...x, self: undefined, yet: undefined })); }, [jia]);
  // 第五轮 G-59：入宅、装修入伙先列新房（同选日子默认按新房）
  // 第六轮 G-77：住的那一处叫「家」，同「我家」表单
  const placesOf = (j: Jia) => {
    const ps: NonNullable<Jia['places']> = [...(j.shan && !j.noHouse ? [{ name: '家', shan: j.shan }] : []), ...(j.places ?? [])];
    const nw = newHomeOf(j);
    return isZhai(c.type) ? [...ps.filter((p) => p === nw), ...ps.filter((p) => p !== nw)] : ps;
  };
  // 第十轮 p11-14：家用版同一干支只列成年的那个年份（不把 1936 和 1996 并在一起）
  /** 办婚事、合伙的都是成年人：不满十八岁的年份不列（大屏 13：原来「1958、2018 戊戌」）。近的在前。 */
  const adultYears = (gz: string) => gzYears(gz).filter((y) => y <= Number(ymd(new Date()).slice(0, 4)) - 18).reverse();
  const adultYear = (gz: string) => String(adultYears(gz)[0] ?? '');
  /** 办婚事的多在三十上下：生年离这个岁数近的排前，小孩、老人的年份排后（属狗先看到 1994、2006、1982）。 */
  const fromThirty = (gz: string) => Math.abs(Number(adultYear(gz)) - (Number(ymd(new Date()).slice(0, 4)) - 30));
  const animalOf = (gz?: string) => ZODIAC.find((z) => z.zhi === gz?.[1])?.animal;
  const today0 = ymd(new Date());
  // 还没出生的孩子：生日就是预产期（「我家」可先填预产期，D-0022 第 25 点）
  const dueOf = (j: Jia) => (j.kids ?? []).map((k) => k.birth).filter((b) => /^\d{4}-\d{2}-\d{2}$/.test(b) && b > today0).sort()[0];
  // 婚嫁带入的新郎、新娘生年：一个人的那一套按性别算一方（第八轮 K5-8）
  const coupleGzOf = (j: Jia): [string | undefined, string | undefined] => (j.single ? (j.sex === '女' ? [undefined, birthGz(...bjOf(j))] : j.sex === '男' ? [birthGz(...bjOf(j)), undefined] : [undefined, undefined]) : [birthGz(...bjOf(j)), birthGz(...bjOf(j, true))]);
  const shopMates = (j: Jia, p?: NonNullable<Jia['places']>[number] | null) => (isShop(c.type) ? matesOf({ ...j, places: p ? [p] : [] }) : []);
  const mateNames = (...a: Parameters<typeof shopMates>) => shopMates(...a).map((x) => partnerLabel(x.name)).join('、');
  const jiaOpts = sets.flatMap((j, si) => {
    const name = j.name || '我家';
    const [zb] = bjOf(j, wifeLead(j));
    if (c.type === 'marriage') {
      const [g, b] = coupleGzOf(j);
      const [na, nv] = jiaNames(j);
      // 第六轮 G-76：准备结婚、只填了一方的那一套也列（只带这一方）；第八轮 K5-8（x17）：一个人的那一套也列，按性别带新郎或新娘一方
      return g || b ? [{ v: `${si}:m`, t: `${name}：${[g && `${j.single ? "本人" : na}属${animalOf(g)}`, b && `${j.single ? "本人" : nv}属${animalOf(b)}`].filter(Boolean).join('、')}，带生年${g && b ? '' : j.single ? `（只带${g ? '新郎' : '新娘'}一方）` : '（只填了一方）'}` }] : [];
    }
    // 宝宝日课（第五轮裁决 38）：带孩子的生日
    // fix16 C1-14：早过了百日后 30 天的大孩子不列（宝宝日课只排满月、百日前后）
    if (c.type === 'baobao') return twinsOne((j.kids ?? []).map((k, ki) => ({ ...k, ki }))) /* 双胞胎一张单子（盲审 t13m） */.flatMap((k) => (/^\d{4}-\d{2}-\d{2}$/.test(k.birth) && !babyPast(k.birth, today0) ? [{ v: `${si}:k${k.ki}`, t: `${name}：${k.name}（${unborn(j, k, today0) ? `${k.birth > today0 ? '' : '还没出生，'}预产期${dateLabel(k.birth).replace(/（.*$/, '')}` : `${dateLabel(k.birth).replace(/（.*$/, '')}出生`}）` }] /* 第七轮 C13（x5）：还没出生的写预产期 */ : []));
    return [
      // 第五轮 B-34：新家排前面，和选日子搬家默认按新家一致；现住的写明「家（现住）」
      // fix16 C2-23、C2-24：开业开店只列店铺（住家、新房的坐山不能当店门朝向；店铺排第一），没有店的只带生日
      ...((c.type !== 'zaozang' && c.type !== 'sangshi') || c.items.includes('shuzao') ? placesOf(j).map((p, pi) => [p, pi] as const).filter(([p]) => !isShop(c.type) || p.shop).map(([p, pi]) => ({ v: `${si}:${pi}`, t: `${name}：${joinParen(p.name === '家' && j.places?.length ? '家（现住）' : p.name, `（坐${p.shan}山）`) /* 第九轮回归 n2-T4：「家（现住，坐坤山）」 */}${zb ? '，带生日' : ''}${mateNames(j, p) && `，带${mateNames(j, p)}`}`, n: p === newHomeOf(j) })).sort((a, b) => Number(b.n) - Number(a.n)).map(({ v, t }) => ({ v, t })) : []),
      ...(zb || mateNames(j) ? [{ v: `${si}:-1`, t: `${name}：只带${[zb && '生日', mateNames(j)].filter(Boolean).join('、')}` }] : []),
    ];
  });
  // 第八轮 K3：带入哪一套，办事地就按那一套记的（国内北京时间／海外当地）；没记过的不改
  const whereOfSet = (j: Jia) => (j.where === 'cn' || j.where === 'local' || (j.where && zoneOfWhere(j.where)) ? j.where : undefined);
  const jiaPatch = (v: string): Partial<Commission> | undefined => {
    const [si, pi] = v.split(':');
    const j = sets[Number(si)];
    if (!j) return;
    if (pi.startsWith('k')) {
      const k = j.kids?.[Number(pi.slice(1))];
      if (!k) return;
      // fix16 C1-15：一个人带孩子的，「我家」里叫「你」，单子上写宝宝的妈妈、爸爸（不知性别写家长）
      const me = j.sex === '女' ? '妈妈' : j.sex === '男' ? '爸爸' : '家长';
      const twins = (j.kids ?? []).filter((x) => x.birth === k.birth); // 双胞胎一起办，另一个不当「家人」
      const family = familyGz(j, today0).filter(([n, gz]) => !twins.some((x) => n === (x.name || '孩子') && gz === birthGz(x.birth, x.time))).map(([name, gz]) => ({ name: name === '你' ? me : name, gz }));
      // 第六轮 G-52：单子上用孩子的称呼
      // 第八轮 K13-2（D-0024 第 23 点）：单子上按身份称呼——孩子的爸爸、妈妈不用「我家」里的名字
      const [pa, ma] = jiaNames(j);
      // 第八轮 D15-6（n1-R10）：一个人带孩子的女性叫「孩子妈妈」，不叫「家里的妈妈」（像奶奶）；称呼就是身份的不再冠「家里的」
      const yet = !j.single && loadStore().sets[Number(si)]?.yet; // sets 里已把 yet 去掉（单子上不叫「你」），要看原来那份
      const kin = (n: string) => (yet && (n === pa || n === ma) ? '家里大人' /* 没选自己是哪一方：不猜谁是妈妈（盲审五 w24m-2） */ : j.single ? (n === me ? `孩子${me === '家长' ? '的家长' : me}` : n) : n === pa ? '孩子爸爸' : n === ma ? '孩子妈妈' : n);
      return { zhuBirth: k.birth, zhuTime: k.time, zhuTz: undefined, zhuName: twins.map((x) => x.name?.trim()).filter(Boolean).join('、') || undefined, due: unborn(j, k, today0) ? k.birth : undefined /* 过了预产期没生的，单子上照写「按预产期」 */, family: family.length ? family.map((f) => (kin(f.name) !== f.name || /^孩子|^家里大人$/.test(kin(f.name)) ? { ...f, name: kin(f.name), rel: kin(f.name) } : f)) : undefined, where: whereOfSet(j) };
    }
    if (pi === 'm') {
      const [g, b] = coupleGzOf(j);
      const [na, nvn] = jiaNames(j);
      const family = familyGz(j, today0).filter(([n]) => n !== na && n !== nvn).map(([name, gz]) => ({ name, gz }));
      return g || b ? { couple: { ...(c.couple ?? { bride: '', groom: '' }), bride: b?.[1] ?? '', groom: g?.[1] ?? '', brideGz: b || undefined, groomGz: g || undefined }, family: family.length ? family : undefined, pregnant: j.pregnant || undefined, due: dueOf(j), where: whereOfSet(j) } : undefined;
    }
    const p = Number(pi) >= 0 ? placesOf(j)[Number(pi)] : null;
    const two = isZhai(c.type) && !j.single;
    // 第五轮 G-16：孩子、长辈和没当宅主、女主人的那一位，只提醒冲不冲
    const [na, nvn] = jiaNames(j);
    const used = new Set(two ? [na, nvn] : [wifeLead(j) ? nvn : na]);
    // 第六轮 G-21：开业开店带入店铺的，合伙人一起带（只提醒冲不冲）；第十一轮：单独填的几位也带，同一人只带一次
    const partner = shopMates(j, p).map((x) => ({ ...x, rel: '合伙人' }));
    // 第八轮 K13-2（x2-B3、w2-T8，D-0024 第 23 点）：没当宅主、店主的另一位按身份叫（男主人、女主人），不用「我家」里的名字
    const kidSet = new Set((j.kids ?? []).map((k) => k.name || '孩子')); // 第八轮 D15-7：记下哪几位是孩子，签约、开业不提
    const family = [...familyGz(j, today0).filter(([n]) => !used.has(n)).map(([name, gz]) => ({ name: j.single || j.engaged /* 第九轮 J7（k1-T3）：准备结婚那一套没有男女主人，按我家称呼 */ || isShop(c.type) || c.type === 'sangshi' /* D-0037 Q8 c：开店、丧事不是宅类，按「我家」称呼 */ ? name : name === nvn ? '女主人' : name === na ? '男主人' : name, gz, ...(kidSet.has(name) ? { kid: true } : {}) })), ...partner];
    // 第四轮 O-11：生日、时刻照「我家」原样带入，出生地一起带，算生年时才换成北京时间（亡者没有出生地一栏，仍先换好）
    const raw = (nv: boolean) => (nv ? { birth: j.nvBirth, time: j.nvTime, tz: j.nvTz } : { birth: j.birth, time: j.time, tz: j.tz });
    const z = raw(two ? false : wifeLead(j));
    const n = raw(true);
    const [wb, wt] = bjOf(j, two ? false : wifeLead(j));
    // 第五轮 G-23：已填的亡者生日不覆盖
    // fix16 C1-17：「我家」里是在世的家人，带入安葬的生日算主祭的人，不当亡者（单子抬头不印「亡者」）
    // 第九轮（x20、v10）：「选日子」丧事页填过过世的人生日、坟的坐山的，带入时一起带（亡者按过世的人看，不再拿「我家」的主祭顶）
    const fromPick = pickOf(c);
    const who = (c.type === 'zaozang' && c.items.length > 0 /* 还没勾要办什么的先当建房，不提丧事（盲审四 v05m-2） */ && !c.items.includes('shuzao')) || c.type === 'sangshi' ? (c.wangBirth ? {} : fromPick.wangBirth ? {} : { wangBirth: wb, wangTime: wt, wangRole: '主祭' as const }) : { zhuBirth: z.birth, zhuTime: z.time, zhuTz: z.tz };
    // 第八轮二轮 pro#3（z11、sw）：换成单身那一套，原先那套的女主人生日、以女主人为主一并清掉
    return { ...(p ? { shan: { shan: p.shan, jian: SHAN_JIAN[p.shan] ? ZHENG_XIANG : '' /* 第九轮 J9（z14-A1、x3-B6）：「我家」不填兼向，四维山带入默认不兼（正向），F14 */ } } : {}), ...fromPick, ...who, ...(two ? { nvBirth: n.birth, nvTime: n.time, nvTz: n.tz, nvLead: wifeLead(j) || undefined } : isZhai(c.type) ? { nvBirth: undefined, nvTime: undefined, nvTz: undefined, nvLead: undefined } : {}), family: family.length ? family : undefined, pregnant: j.pregnant || undefined, due: dueOf(j), where: whereOfSet(j), noJia: undefined, ...(c.type === 'zaozang' || c.type === 'sangshi' ? { jiaSet: j.name } : {}) };
  };
  // 2026-12-14 交互自查：带入前手填的记下来，选回「不带入」还原；第一次带入要换掉手填的，先问一声
  const [jiaPick, setJiaPick] = useState('');
  const [jiaUndo, setJiaUndo] = useState<Partial<Commission> | null>(null);
  const [jiaAsk, setJiaAsk] = useState<{ v: string; what: string[] } | null>(null);
  const blankOf = (k: string) => (k === 'couple' || k === 'shan' ? null : undefined);
  const applyJia = (v: string, patch: Partial<Commission>) => {
    const keys = Object.keys(patch) as (keyof Commission)[];
    // 第十轮 v12-N7：重开单子时资料已是带入的那套，选「不带入」要清掉，不能「还原」成同一套
    setJiaUndo((u) => ({ ...Object.fromEntries(keys.map((k) => [k, JSON.stringify(c0[k]) === JSON.stringify(patch[k]) ? blankOf(k) : c0[k]])), ...u }));
    setJiaPick(v);
    set({ ...patch, fromJia: `${sets[Number(v.split(':')[0])]?.name ?? ''}\n${jiaSig({ ...c0, ...patch })}` });
  };
  /** 单子还按预产期、「我家」里这个宝宝已经记了出生日的：两处的满月、百日对不上，顶上给一键重排（第七轮 y12f-2）。 */
  const bornKid = c.type === 'baobao' && c.home && c.zhuBirth && (c.due === c.zhuBirth || c.zhuBirth > today0)
    ? ((xs) => (xs.length === 1 ? xs[0] : undefined))(sets.flatMap((j, si) => twinsOne((j.kids ?? []).map((k, ki) => ({ ...k, ki }))).filter((k) => k.birth && k.birth !== c.zhuBirth && !unborn(j, k, today0) && !babyPast(k.birth, today0)).map((k) => ({ v: `${si}:k${k.ki}`, birth: k.birth })))) : undefined;
  const jiaFields: [keyof Commission, string][] = [['zhuBirth', `${c.type === 'baobao' ? '宝宝' : isShop(c.type) ? '店主' : c.type === 'zaozang' ? '宅主' : zhaiNames(c)[0]}生日`], ['nvBirth', '女主人生日'], ['wangBirth', '过世的人生日'], ['couple', '新人生肖、生年'], ['shan', isShop(c.type) ? '店门朝向' : c.type === 'zaozang' ? '房子坐山' : '大门朝向'], ['zhuName', '孩子称呼'], ['due', '预产期']];
  const filled = (k: keyof Commission, x: unknown) => (k === 'couple' ? !!((x as Couple | null)?.bride || (x as Couple | null)?.groom) : x != null && x !== '');
  const pickJia = (v: string) => {
    setJiaAsk(null);
    if (!v) {
      set({ ...(jiaUndo ?? Object.fromEntries(Object.keys((jiaShown && jiaPatch(jiaShown)) || {}).map((k) => [k, blankOf(k)]))), noJia: true }); // 第八轮 F27：选了「不带入」，安葬也不按「我家」主祭算
      setJiaUndo(null);
      setJiaPick('');
      return;
    }
    const patch = jiaPatch(v);
    if (!patch) return;
    const what = jiaUndo ? [] : jiaFields.filter(([k]) => k in patch && filled(k, c0[k]) && JSON.stringify(c0[k]) !== JSON.stringify(patch[k])).map(([, t]) => t).concat(isShop(c.type) && partners.some((x) => !patch.family?.some((f) => f.name === x.name && f.gz === x.gz)) ? ['合伙人'] : []);
    if (what.length) setJiaAsk({ v, what });
    else applyJia(v, patch);
  };
  // fix16 C1-16：新建宝宝日课、婚嫁日课，当前这一套「我家」正有宝宝（准备结婚）的，默认带入；下拉显示带入的是哪一套
  // 第八轮 F26（D-0035）：家用版新建的，六种都默认带入「我家」当前那一套（婚嫁只带准备结婚的那一套；建房安葬没勾事项前不带，安葬按「我家」主祭看）；专业版不带
  useEffect(() => {
    // 第九轮（x20、v10）：家用版丧事日课新建时，「选日子」丧事页填过的过世的人生日、坟的坐山默认带上（不带「我家」主祭，F27 照旧）
    // 第九轮 J9（k18-B2、z8-A1、z9-B2）：建房安葬、丧事家用版也默认带入当前那一套（没勾竖造前只带生日，勾了再换成带房子）；「我家」没有能带的，丧事仍带「选日子」填的
    if (!c0.home || !isBlank({ ...c0, home: undefined })) return;
    const cur = loadStore().cur ?? 0;
    if (c.type === 'marriage' && !sets[cur]?.engaged && !pickedChoices('marriage', ymd(new Date()), '').jiaqu /* 婚礼就在「选日子」里按这一家定的（第七轮 y03m-10） */) return;
    const o = jiaOpts.find((x) => x.v.startsWith(`${cur}:`));
    const p = o && jiaPatch(o.v);
    if (p) applyJia(o.v, { ...p, jiaAuto: o.v });
    else if (c.type === 'sangshi' && Object.keys(pickOf(c)).length) set({ ...pickOf(c), jiaAuto: 'pick' });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // N24-4：单子先建、日子后定的，打开时把「选日子」里定的补进还空着的那几项；带过又自己去掉的那天不再塞回来
  useEffect(() => {
    if (!c0.home || c0.noJia || c0.finals.length) return;
    const pickedDates = new Set(comingDates('').map((x) => x.date));
    const got = Object.fromEntries(Object.entries(pickedChoices(c0.type, ymd(new Date()), c0.office.trim())).filter(([id, d]) => { const was = c0.choices[id]?.date; return c0.fromPick?.[id] !== d && (!was || (was === c0.fromPick?.[id] && !pickedDates.has(was)) /* 在「选日子」里换过的，单子跟着换（盲审六 x43f-M3） */); }));
    // 头一件就定在所看的几个月以后的，从那个月看起，不还从眼下找（第七轮 y17f-8）
    const head = got[KE_TYPES[c0.type].items.find((x) => c0.items.includes(x.id))?.id ?? '']?.slice(0, 7), late = head && head > shiftMonth(c0.from, c0.months - 1) ? { from: head } : {};
    if (Object.keys(got).length) set((x) => ({ ...late, fromPick: { ...x.fromPick, ...got }, choices: { ...x.choices, ...Object.fromEntries(Object.entries(got).map(([id, date]) => [id, x.choices[id]?.date ? { note: x.choices[id]!.note, date } : { ...x.choices[id], date }])) }, ...(x.jiaAuto ? { jiaAuto: x.jiaAuto } : {}) }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // 第九轮二遍回归 x3-B6：家用版存着的四维山没有兼向（旧单子、带入时没带兼向）的，按不兼（正向）补上，定稿不卡在「请再选兼向」
  useEffect(() => {
    if (!c.home) return;
    const fix = (s?: Shan | null) => (s?.shan && SHAN_JIAN[s.shan] && !s.jian ? { ...s, jian: ZHENG_XIANG } : null);
    const [a, b] = [fix(c.shan), c.fen === undefined ? null : fix(c.fen)];
    if (a || b) set((x) => ({ ...(a ? { shan: a } : {}), ...(b ? { fen: b } : {}), ...(x.jiaAuto ? { jiaAuto: x.jiaAuto } : {}) })); // 补兼向不算动过资料
  }, [c.home, c.shan?.shan, c.shan?.jian, c.fen?.shan, c.fen?.jian]); // eslint-disable-line react-hooks/exhaustive-deps
  // 第九轮 J9（x18-UI4）：先带入（只带生日）、后勾竖造的，换成同一套带房子的那一项；手选过坐山的不动
  const shuzaoOn = c.type === 'zaozang' && c.items.includes('shuzao');
  useEffect(() => {
    if (!shuzaoOn || !jiaPick.endsWith(':-1') || c0.shan?.shan) return;
    const si = jiaPick.split(':')[0];
    const o = jiaOpts.find((x) => x.v.startsWith(`${si}:`) && !x.v.endsWith(':-1'));
    const p = o && jiaPatch(o.v);
    if (p) applyJia(o.v, p);
  }, [shuzaoOn]); // eslint-disable-line react-hooks/exhaustive-deps
  // 第五轮 G-24：坐山写白话（朝哪边）；坟的坐山可以选「不知道」（同选日子）
  const shanSelect = (label: string, value: Shan | null | undefined, onPick: (s: Shan) => void, grave = false) => (
    <>
      <label>
        <span>{hint(label)}</span>
        <select id={grave ? 'pro-grave' : 'pro-house'} aria-label={label} value={value?.shan ?? ''} onChange={(e) => onPick({ shan: e.target.value, jian: home && SHAN_JIAN[e.target.value] ? ZHENG_XIANG : '' /* 第九轮 J9（x3-B6）：家用版四维山默认不兼，不用再选一次 */ })}>
          <option value="">{grave ? '不知道（先不按坐山筛）' : '请选择'}</option>
          {SHAN_24.map((x) => <option key={x} value={x}>坐{x}山（{grave ? '坟' : '大门'}朝{menXiang(x).dir}）</option>)}
        </select>
      </label>
      {value?.shan && SHAN_JIAN[value.shan] && (
        <label>
          <span>兼向（选了这座山就要选）</span>
          <select id={grave ? 'pro-grave-jian' : 'pro-house-jian'} aria-label={`${label}：兼向`} value={value.jian || (c.home ? ZHENG_XIANG : '')} onChange={(e) => onPick({ shan: value.shan, jian: e.target.value })}>
            {/* 第九轮二遍回归 x3-B6：家用版四维山默认不兼（正向），不留「请选择」空项（选了它定稿就点不了） */}
            {!c.home && <option value="">请选择（不知道就选「不兼（正向）」）</option>}
            {SHAN_JIAN[value.shan].map((x) => <option key={x} value={x}>{x}</option>)}
            {/* 第八轮 F14（D-0035 B）：四维山也可以不兼 */}
            <option value={ZHENG_XIANG}>不兼（正向）</option>
          </select>
        </label>
      )}
    </>
  );
  const thisYear = Number(today0.slice(0, 4));
  const mateName = c0.mateName ?? '', setMateName = (v: string) => set({ mateName: v || undefined }); // 存着，离开再回来还在
  const partners = (c.family ?? []).filter((p) => p.rel === '合伙人');
  const putPartners = (xs: typeof partners, named = false) => { const all = [...(c.family ?? []).filter((p) => p.rel !== '合伙人'), ...xs]; set({ family: all.length ? all : undefined, ...(named ? { mateName: undefined } : {}) }); };
  const doorName = isShop(c.type) ? '店门朝向' : '大门朝向';
  const zhuBox = isZhai(c.type) || isShop(c.type) || (c.type === 'zaozang' && c.items.includes('shuzao'));
  const zhuLabel = isShop(c.type) ? '店主生日' : c.type === 'zaozang' ? '宅主生日' : `${zhaiNames(c)[0]}生日`;
  const moreNames = [(isZhai(c.type) || isShop(c.type)) && doorName, zhuBox && zhuLabel, isShop(c.type) && '合伙人', hasWang(c) && '过世的人生日', isZhai(c.type) && '女主人生日', (c.type === 'marriage' || isZhai(c.type)) && '家有孕妇', c.type === 'marriage' && '忌三娘煞', c.type === 'marriage' && '父母已不在', c.home ? '写给谁' : '馆址、电话'].filter((x): x is string => !!x);
  /** 没填宅主、店主，日子其实已经按这几样在算（第七轮 y53f-C、L）。 */
  const asked = isZhai(c.type) || isShop(c.type) ? [c.shan?.shan && `${doorName.replace('朝向', '')}朝${menXiang(c.shan.shan).dir}`, isZhai(c.type) && gzOfBirth(c, 'nv') && `女主人（属${animal(gzOfBirth(c, 'nv')![1])}）`].filter((x): x is string => !!x) : [];
  const moreHave = [...(zhuGz ? asked : [] /* 没填生日的，上面那句已说 */), zhuBox && !!c.zhuBirth && zhuLabel, partners.length > 0 && `合伙人 ${partners.length} 位`, hasWang(c) && !!c.wangBirth && `${mainName(c0, 'anzang')}生日`,  !!c.pregnant && '家有孕妇', c.type === 'marriage' && !!c.noSanniang && '忌三娘煞', c.type === 'marriage' && (!!c.couple?.noWengGu || !!c.couple?.noFumu) && '父母已不在', c.type === 'marriage' && !!c.print.songqin && !!c.couple?.bride && '印送亲要避的属相', !!c.home && !!c.client.trim() && '写给谁' /* 替客户出的，称呼就在上面（第七轮 y35f-19） */, !c.home && !!c.addr?.trim() && '馆址', !c.home && !!c.phone?.trim() && '电话'].filter((x): x is string => !!x);
  const birthInputs = (label: string, k: 'zhu' | 'nv' | 'wang') => {
    const b = c[`${k}Birth`];
    const t = c[`${k}Time`];
    // 第六轮 G-67：立春当天出生没填时刻，说清按哪一年算
    const lc = b && !t && birthGz(b, '00:00') !== birthGz(b, '23:59') ? [birthGz(b, '00:00'), birthGz(b, '23:59')] : null;
    return (
      <div className="pro-pair">
        {/* fix16 C1-22：过世的人多只记得农历生日，和选日子同一个输入（公历、农历可切） */}
        {k === 'wang' ? (
          <BirthInput label={label} value={b} example="1938-05-07" onChange={(v) => set({ wangBirth: v || undefined })} />
        ) : c.type !== 'baobao' ? (
          // 第三轮 1（D-0047 第 69 条）：宅主、女主人、店主也一样，长辈多半只记得农历生日；宝宝的生日照旧（必填，下面跟着满月、百日是哪天）
          <BirthInput label={label} value={b} onChange={(v) => set({ [`${k}Birth`]: v || undefined })} />
        ) : (
          <label>
            <span>{hint(label)}</span>
            <DateBox id={c.type === 'baobao' ? 'pro-baby' : undefined} required={c.type === 'baobao'} type="date" value={b ?? ''} onChange={(e) => set({ [`${k}Birth`]: e.target.value || undefined })} />
            <ZhDate value={b} />
          </label>
        )}
        <label>
          <span>{hint(`出生时刻（选填，立春当天出生的要填${c.type === 'baobao' && c.zhuName?.includes('、') ? '；几个孩子同一天生，填一个的就行' : ''}）`)}</span>
          <TimeField value={t} onChange={(v) => set({ [`${k}Time`]: v, [`${k}Tz`]: birthTz(c[`${k}Tz`], t) })} />
        </label>
        {milestones && <p className="pro-why" role="status">{tidy(["出生当天算第 1 天。满月（第 30 天）为", dateLabel(milestones.manyue), "，百日为", dateLabel(milestones.bairi), c.zhuBirth! > today0 || c.due === c.zhuBirth ? "。按预产期估的，宝宝生了以后请重排。" : "。"])}</p>}
        {lc && <p className="pro-warn" role="note">{tidy(["这天是立春：没填时刻，按立春以后（", lc[1], "年）算；立春以前出生的是", lc[0], "年，请补上出生时刻。"])}</p>}
        {/* 第五轮 G-33、G-83：写明是谁的出生地；亡者、主祭也可选 */}
        <BirthPlace again={k === 'nv'} who={k === 'nv' ? '女主人' : k === 'wang' ? mainName(c0, 'anzang') : c.type === 'zaozang' ? '宅主' : mainName(c)} date={b} time={t} tz={c[`${k}Tz`]} onTz={(v) => set({ [`${k}Tz`]: v })} />
      </div>
    );
  };
  // 第六轮 G-56：选日子安葬页填的过世的人生日，可以带进来
  const pickFen = (() => { try { const v = JSON.parse(localStorage.getItem('huangli.fen') || 'null'); return typeof v === 'string' && SHAN_24.includes(v) ? v : ''; } catch { return ''; } })();
  const pickWang = (() => { try { const v = JSON.parse(localStorage.getItem('huangli.wang') || 'null'); return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; } catch { return ''; } })();
  // 第九轮（x20、v10）：还没填的过世的人生日、坟的坐山，从「选日子」丧事页带（已填的不覆盖）
  function pickOf(x: Commission): Partial<Commission> {
    return { ...(hasWang(x) && !x.wangBirth && pickWang ? { wangBirth: pickWang, wangTime: undefined, wangRole: '亡者' as const } : {}), ...(hasFen(x) && !fenOf(x)?.shan && pickFen ? { fen: { shan: pickFen, jian: SHAN_JIAN[pickFen] ? ZHENG_XIANG : '' } } : {}) };
  }
  // 第十轮 v12-N7：单子重新打开、或资料正好就是「我家」那一套的，这一格显示带的是哪一套，不写「不带入」
  const mateNow = (v: string) => partners.filter((x) => jiaPatch(v)?.family?.some((f) => f.name === x.name && f.gz === x.gz)).map((x) => partnerLabel(x.name));
  const jiaShown = jiaOpts.find((o) => o.v === jiaPick)?.v ?? (c0.noJia ? '' : jiaOpts.find((o) => { const p = jiaPatch(o.v); const ks = (['zhuBirth', 'nvBirth', 'wangBirth', 'shan', 'couple'] as const).filter((k) => p && filled(k, p[k])); return ks.length > 0 && ks.every((k) => JSON.stringify(p![k]) === JSON.stringify(c0[k])); })?.v ?? '');
  const home = !!c.home;
  const chongsSay = chongs.map((t) => joinParen(t, /留意即可$|商量好|挑别的日子）$|最好换一天$|最好换一个时辰$|另挑一天$/.test(t) ? '' : /，这天冲[^：]+$/.test(t) ? `（${home ? '单子' : '客户单'}上会写明）` : home ? '（核对单上会写明）' : /是自己定的日子|资料改过以后/.test(t) && type.items.some((it) => t.startsWith(it.label) && buyiOn(c, c.choices[it.id] ?? {}, judgedOf(it.id, dateOf(it.id) ?? ''))) ? '（客户单上印「另有不宜」一句，原因写在核对单上）' : '（只写在核对单上，客户单不写）' /* 第九轮 J5（w2-B1）；盲审五 w09m-M1：客户单上没有的不说会写明 */) /* 第九轮回归 N5：「（属虎）（单子上会写明）」并成一个括号 */);
  const offJia = home && !settled && !jiaShown && (isZhai(c.type) || isShop(c.type)) && (jiaOpts.find((o) => o.v.startsWith(`${loadStore().cur ?? 0}:`)) ?? jiaOpts[0])?.v;
  // 定稿以后「我家」填过、改过的（盲审三 t20m-B2）：只比自家的、当时没填或从「我家」带入后没手改过的；手填的是别人家的，不比
  const [jiaFrom, jiaWas] = c0.fromJia?.split('\n') ?? [];
  const moveTo = home && settled && !jiaShown && !c0.noJia && !hasWang(c) && (jiaWas ? jiaWas === jiaSig(c0) : jiaSig(c0) === jiaSig({})) ? (jiaOpts.find((o) => o.v.startsWith(`${jiaWas ? sets.findIndex((s) => (s.name ?? '') === jiaFrom) : loadStore().cur ?? 0}:`))?.v) : undefined;
  const moveC = moveTo ? { ...c, ...jiaPatch(moveTo) } : undefined;
  const moved = useRemote(moveC ? `pro-moved:${c.id}:${c.finals.length}:${jiaSig(moveC)}` : null, () => jiaMoved(c, moveC!)).data ?? [];
  const movedNote = moveTo && moved.length > 0 && <div className="pro-warn no-print" role="status">
    <p>{tidy('照「我家」现在的资料重算，和定稿时不一样了：')}</p>
    {moved.map((x) => <p key={x}>{tidy(`${x}。`)}</p>)}
    <p>{tidy('这张单子照旧，没有改动。')}<button type="button" className="dj-inline" onClick={() => { onPrint(null); applyJia(moveTo, jiaPatch(moveTo)!); setOpenIds(activeItems.map((x) => x.id)); requestAnimationFrame(() => goTo(`pro-item-${activeItems[0].id}`)); }}>重新排一张 ›</button></p>
  </div>;
  // 定稿以后又在「选日子」换了一天的：单子上、发给家人的还是旧日子，说清哪件、给一颗一起改（盲审七 y03m-4）
  const offPick = home && settled ? Object.entries(pickedChoices(c.type, ymd(new Date()), c.office.trim())).filter(([id, d]) => ((o) => !!o && o !== d && o >= ymd(new Date()) && !comingDates('').some((x) => x.event && x.date === o))(c.choices[id]?.date)) : [];
  const pickNote = offPick.length > 0 && <div className="pro-warn no-print" role="status">
    <p>{tidy(`「选日子」里已经换了日子，这张单子上还是旧的：${offPick.map(([id, d]) => `${activeItems.find((x) => x.id === id)?.label ?? ''}单子上${dateLabel(c.choices[id]!.date!)}，现在定的是${dateLabel(d)}`).join('；')}。先别发给家人。`)}</p>
    <p><button type="button" className="dj-inline" onClick={() => { onPrint(null); set((x) => ({ fromPick: { ...x.fromPick, ...Object.fromEntries(offPick) }, choices: { ...x.choices, ...Object.fromEntries(offPick.map(([id, date]) => [id, { note: x.choices[id]?.note, date }])) } })); setOpenIds(offPick.map(([id]) => id)); requestAnimationFrame(() => goTo(`pro-item-${offPick[0][0]}`)); }}>单子也改成新日子 ›</button></p>
  </div>;
  // 第六轮 G-57：先勾要择的事（建房安葬、开业开店进去勾）
  // fix16 C2-35（Z-04 主会话定修）：用事勾选框、各下拉补 aria-label（读屏不只靠外层 label）
  const itemsName = home ? '这次要办的事' : '这次要择的用事'; // 第十轮 p17-11：家用版不说「择的用事」
  const itemsBox = (
    <fieldset className="pro-items" id="pro-items" tabIndex={-1}>
      <legend>{itemsName}</legend>
      {c.type === 'zaozang' && c.items.includes('shuzao') && c.items.includes('anzang') && <p className="pro-why">{tidy('起房是喜、下葬是丧，行内不印在一张单子上：要分开印的，两件各建一份。')}</p>}
      {c.type === 'zaozang' && !c.items.length && <p className="pro-why">{tidy('先勾这次要择的事：起房选「竖造」，办丧事选「安葬」；上梁、动土在「选日子」里各有一件；勾了才出下面要填的资料。')}</p>}
      {isShop(c.type) && <div className="pro-acts">
        {/* 第十轮 p18-7：选了哪个哪个才标出来 */}
        <button type="button" aria-pressed={c.items.join() === 'kaiye'} onClick={() => set({ items: ['kaiye'] })}>只办开张</button>
        <button type="button" aria-pressed={type.items.every((it) => c.items.includes(it.id))} onClick={() => set({ items: type.items.map((it) => it.id) })}>从签约排起</button>
      </div>}
      {isShop(c.type) && !c.items.length && <p className="pro-why">{tidy('店已装好的，点「只办开张」；从签租约、装修一路排到开张的，点「从签约排起」。也可以自己勾几件。') /* 第九轮回归 z15-U1 */}</p>}
      {type.items.map((it) => (
        <label key={it.id} className={`pro-check${it.label.length > 8 ? ' is-long' : ''}`}>
          <input type="checkbox" aria-label={it.label} checked={c.items.includes(it.id)} onChange={(e) => set({ items: e.target.checked ? [...c.items, it.id] : c.items.filter((x) => x !== it.id) })} />
          <NwFit>{it.label}</NwFit>
          {!it.ruleEvent && <em className="pro-pending">待考证</em>}
        </label>
      ))}
    </fieldset>
  );
  // 第六轮 G-01、G-14（D-0023 第 21 点）：家用版不先摆馆号、署名，不问馆址、电话；「客户称呼」叫「单子写给谁」
  const nameField = (
      <Say who row max={SHORT_MAX} value={c0.office} onValue={(office) => set({ office })}>{(box, help) => <><label><span>{hint(home ? (isShop(c.type) ? '店名（选填，写在单子最上面）' : '哪一家的单子（选填，印在最上面）') : '馆号（必填）')}</span><input {...box} id="pro-office" aria-label={home ? (isShop(c.type) ? '店名' : '抬头') : '馆号'} required={!home} placeholder={home ? (isShop(c.type) ? '例：城东店' : '例：某家') : '例：某某堂'} /></label>{help}</>}</Say>
  );
  // 自家开店的店名露在外面：几张单子、今日页、提醒都靠它分得开（盲审五 w53m-5）
  const nameOut = home && isShop(c.type);
  /* 第八轮 K5-6（x9-R12）：有安葬的写明是在世的家属；K15-2：补 aria-label */
  // 替客户出单的放在馆号前面：列表、提醒、首页都靠它分清是哪家（盲审六 x53m-3）
  const clientField = (
    <Say who row max={SHORT_MAX} value={c0.client} onValue={(client) => set({ client })} note={fieldHelp(c0.client) ? '这句是以前写下的：再定新一版就不印了，照没填的算；定过的几版不动。平常的称呼，换个说法就能写。' : undefined}>{(box, help) => <><label><span>{hint(home ? (hasWang(c) ? '写给谁（写在世的家属，不是过世的人，选填）' : '写给谁（选填）') : hasWang(c) ? '客户称呼（在世的家属，不是过世的人；几张单子靠它分清是哪家）' : '客户称呼（几张单子靠它分清是哪家）')}</span><input {...box} id="pro-client" aria-label={home ? '写给谁' : '客户称呼'} placeholder={home ? (hasWang(c) ? '例：全家' : isShop(c.type) ? '例：老王' : '例：爸妈') : undefined} /></label>{help}</>}</Say>
  );
  const officeFields = (
    <>
      {!nameOut && nameField}
      <Say who row max={SHORT_MAX} value={c0.master} onValue={(master) => set({ master })}>{(box, help) => <><label><span>{hint(home ? '谁排的（选填）' : '师傅署名（必填）')}</span><input {...box} id="pro-master" aria-label={home ? '谁排的' : '师傅署名'} required={!home} placeholder={home ? '只印在核对单上' : '例：某师傅'} /></label>{help}</>}</Say>
    </>
  );
  if (printRoute && printV) return <PrintSheet moved={printV === c.finals[c.finals.length - 1] && movedNote} stale={printV === c.finals[c.finals.length - 1] && pickNote} onNewest={() => onPrint({ kind: printRoute.kind, v: c.finals[c.finals.length - 1].version })} c={c} v={printV} kind={printRoute.kind} onClose={() => onPrint(null)} onStyle={(red) => set({ sheet: red ? 'red' : undefined })} />;
  return (
    <div className={`pro-page${c.type === 'sangshi' || (c.items.length === 1 && c.items[0] === 'anzang') ? ' is-mourn' : ''}`}>{/* 第十轮 z9-N2：丧事不用绿牌、绿字、绿框 */}
      <header className="alm-pagehead">
        <div>
          {/* 小白通读第三轮：家用版不说「委托」 */}
          {/* 设计复审 g3-27：家用版没填称呼时大标题已是「新的××日课单」，眉题不再重复 */}
          {!(home && !orderWho(c)) && <p className="alm-kicker">{whole(`${sheetTitle(c.type, c.items)}${home ? '' : `（委托 ${c.id}）`}`)}</p>}
          <h2 className={orderWho(c).length > 12 ? 'is-long' : undefined}>{(orderWho(c) && tidyUserWords(orderWho(c))) || (home ? `${started ? '' : '新的'}${sheetTitle(c.type, c.items) /* 只勾起房的不写「建房安葬」（盲审六 x05m-10） */}单` : started ? '没填称呼的客户' : '新委托')}</h2>
        </div>
        <button type="button" className="pro-back" onClick={onBack}>‹ {home ? '我的单子' : '全部委托'}</button>
      </header>
      {saveErrNote}
      {/* 第八轮 K15-8（z15-B5）：地址里的版次不存在，说一声，不默默回到编辑页 */}
      {printRoute && !printV && <p className="pro-warn" role="alert">{tidy(`没有第 ${printRoute.v} 版定稿${c.finals.length ? `（现有第 1 到第 ${c.finals.length} 版）` : '（还没定稿）'}，先回到这份单子；已定稿的在最下面选版次打开。`)}</p>}

      <nav className="pro-steps" aria-label="日课单步骤">
        <button type="button" aria-current={stepAt === 0 ? 'step' : undefined} onClick={() => toStep(0, infoMissing ?? 'pro-info')}>1 资料<small>{tidy(infoMissing ? '去补填' : bornKid ? '生日要改' : noInfo ? '可以不填' : '已齐')}</small></button>
        <button type="button" aria-current={stepAt === 1 ? 'step' : undefined} onClick={() => toStep(activeItems.length ? 1 : 0, needsBirth ? 'pro-baby' : pending ?? infoMissing ?? (activeItems.length ? `pro-item-${activeItems[0].id}` : 'pro-items'))}>2 排期<small>{tidy(activeItems.length ? ["已定 ", scheduled, "/", activeItems.length] : '先选要办的事' /* 第十轮 p18-7：没选时不写「已定 0/0」 */)}</small></button>
        <button type="button" aria-current={stepAt === 2 ? 'step' : undefined} onClick={() => toStep(2, 'pro-review')}><span className="alm-nw">3 定稿与</span><wbr /><span className="alm-nw">打印</span><small>{tidy(unchanged ? `第 ${last!.version} 版` : problems.length ? `缺 ${problems.length} 项` : !member ? (entitlement === 'free' ? '需会员' : entitlement === 'checking' ? '确认中' : '待重试') : askSure && sure !== askSure ? '待核对' : next ? '可定稿' : !allLoaded ? '正在核对' : '待排期') /* 日子都定了、判语还在取：不说「待排期」 */}</small></button>
      </nav>
      {bornKid && <p className="pro-warn" role="status">{tidy(`宝宝已在${md(bornKid.birth)}出生，这张单子还按预产期${md(c.zhuBirth!)}排。`)} <button type="button" className="dj-inline" onClick={() => { const p = jiaPatch(bornKid.v); if (p) applyJia(bornKid.v, p); }}>按出生日重排</button></p>}
      {settled && (
        <section className="pro-card pro-ready">
          <h3>{tidy(`已定稿（第 ${last!.version} 版）`)}</h3>
          {!unchanged && <p className="pro-why">{tidy('下面改过，还没再定稿；打开的是上一次定的。')}</p>}
          <button type="button" id="pro-open" className="pro-final" onClick={() => { fromTop.current = true; onPrint({ kind: 'client', v: last!.version }); }}>打开单子</button>
          {pickNote}{movedNote}
        </section>
      )}
      {settled && !infoMissing && !infoOpen ? (
        <section className="pro-card is-set" id="pro-info" tabIndex={-1}>
          <h3>资料</h3>
          <p className="pro-why">{tidy([bornKid ? '生日还是预产期' : noInfo ? '没填，也能排' : '已齐', '，要改随时能改。'])} <button type="button" className="dj-inline pro-redo" onClick={() => goTo('pro-info')}>改资料</button></p>
        </section>
      ) :
      <section className="pro-card" id="pro-info" tabIndex={-1}>
        <h3>{home ? `要办的事和${isShop(c.type) ? '店' : '家'}里资料` : '委托资料'}</h3>
        {/* 首页刚选过给谁用，这里一行说明、能改就行，不再摆两张大卡 */}
        <p className="pro-why pro-for">{home ? '自己家用的单子。' : '替客户出的单子。'}<button type="button" className="dj-inline" onClick={() => { const v = !home; set({ home: v || undefined, ...(v || c0.office.trim() || c0.master.trim() ? {} : lastOffice(c0.id)) }); }}>{home ? '改成替客户出单' : '改成自己家用'}</button></p>
        {itemsBox}
        <div className="pro-form">
          {/* 第八轮 F18：丧事日课附做七的日子（按过世的日子推，不择日）；第十轮 z9-N10：办丧事先填这一格 */}
          {c.type === 'sangshi' && (
            <div className="pro-pair">
              {/* 过世的日子多半只记得农历：和生日同一个输入，公历、农历可切 */}
              <BirthInput label="过世的日子（选填，成服、做七按它排）" value={c.death} example="2026-12-05" max={ymd(new Date())} onChange={(v) => {
                const got = v && deathWas.current ? moveChengfu(c, deathWas.current, v, ymd(new Date())) : null;
                if (v) deathWas.current = v;
                set((x) => ({ death: v || undefined, ...(got?.date ? { choices: { ...x.choices, chengfu: { ...x.choices.chengfu, date: got.date, custom: undefined, fell: undefined, reasons: undefined, ...(x.choices.chengfu?.hourFrom === 'pick' ? { hour: undefined, hourFrom: undefined, hourNote: undefined } : {}) } } } : {}) }));
                setDeathSay(got?.say ?? '');
              }} />
              {deathSay && <small role="status" className="pro-warn">{tidy(deathSay)}</small>}
              {c.death && deathOff(c, nowDay) !== 'future' && <small role="status" className="pro-zuoqi">{tidy(['做七（过世当天算第一天）：', ...((xs, yr) => xs.map((x, k) => <span key={k} className="alm-nw">{`${x.label} ${yr(x.date)}${md(x.date)}${k < 6 ? '、' : ''}`}</span>))(zuoqi(c.death).slice(0, 7), yearsIn(zuoqi(c.death).slice(0, 7).map((x) => x.date), nowDay))])}</small>}
              {deathOff(c, nowDay) && <small role="alert" className="pro-warn">{tidy(deathOff(c, nowDay) === 'future' ? `${DEATH_FUTURE}。` : deathOldSay(c.death!))}</small>}
            </div>
          )}
          {!home && clientField}
          {!home && officeFields}
          {nameOut && nameField}
          {needs.has('couple') && (
            <>
              {/* 第七轮 R3（k21）：和选日子同一顺序，男方在前（原来女方在前，照选日子的顺序填会把新郎新娘填反） */}
              {(['groom', 'bride'] as const).map((k) => {
                const who = k === 'bride' ? '新娘（女方）' : '新郎（男方）'; // 第九轮 J1：资料栏同单子上的叫法（这里不经 tidy，括号里的「男方」不会被换掉）
                const z = c.couple?.[k] ?? '';
                const gzKey = k === 'bride' ? 'brideGz' : 'groomGz';
                const cp = c.couple ?? { bride: '', groom: '' };
                return (
                  <div key={k} className="pro-pair is-two">
                    <label>
                      <span>{who}生肖</span>
                      <select id={`pro-${k}`} aria-label={`${k === 'bride' ? '女方' : '男方'}生肖` /* 测试、读屏沿用旧名 */} value={z} onChange={(e) => set({ couple: { ...cp, [k]: e.target.value, [gzKey]: '' } })}>
                        <option value="">请选择</option>
                        {ZODIAC.map((x) => <option key={x.zhi} value={x.zhi}>属{x.animal}</option>)}
                      </select>
                    </label>
                    <label>
                      <span>{hint('生年（选填）') /* 就在「新郎（男方）生肖」右边，再写一遍两栏名连成一句（标准 37） */}</span>
                      <select aria-label={`${k === 'bride' ? '女方' : '男方'}生年（选填）`} value={c.couple?.[gzKey] ?? ''} disabled={!z} onChange={(e) => set({ couple: { ...cp, [gzKey]: e.target.value } })}>
                        <option value="">不填</option>
                        {/* 按出生年排、年份写在前面（第四轮 G-55：只看干支容易点错） */}
                        {z && [...GZ_OF[z]].sort((a, b) => fromThirty(a) - fromThirty(b)).map((gz) => <option key={gz} value={gz}>{(home ? adultYears(gz)[0] : adultYears(gz).join('、')) || '—'} {gz}</option>)}
                      </select>
                    </label>
                  </div>
                );
              })}
              {couple && !couple.bride !== !couple.groom && <p className="pro-why">{tidy(["已按", couple.groom ? '男方' : '女方', "生肖筛选。补上另一方生肖可合看。"])}</p>}
              {/* 小白通读第三轮：先一句白话，术语折进「点开看」 */}
              <p className="pro-why">{tidy('生肖至少选一方：迎亲那天按新人生肖挑得最细，过大礼、安床只避开冲新人生肖的日子。生年选填，填了会按出生年再细看，好坏可能和只填生肖时不同。')}</p>
            </>
          )}
          {jiaOpts.length > 0 && (
            <label>
              <span>{hint('从「我家」带入（选填）')}</span>
              <select aria-label="从「我家」带入（选填）" value={jiaShown} onChange={(e) => pickJia(e.target.value)}>
                <option value="">{jiaUndo ? '不带入（还原带入前填的）' : jiaShown ? '不带入（清掉带入的）' : '不带入'}</option>
                {jiaOpts.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
              </select>
            </label>
          )}
          {/* 第十一轮 r20-9：带入的是哪一套、带了什么，直接写出来 */}
          {jiaShown && ((s, xs) => xs.length > 0 && <p className="pro-why" role="status">{tidy(`已从${s?.name && s.name !== '我家' ? `「我家」里「${s.name}」` : '「我家」'}带入：${xs.join('、')}。不对就换一套，或选「不带入」。${isZhai(c.type) && c0.nvBirth && loadStore().sets[Number(jiaShown.split(':')[0])]?.yet ? '「我家」里还没选你是哪一方，先把你当宅主、另一位当女主人算；反了的，去「我家」选好再带入。' /* 不替人猜男女（第七轮 y29f） */ : ''}`)}</p>)(sets[Number(jiaShown.split(':')[0])], jiaFields.filter(([k]) => filled(k, c0[k])).map(([k, t0]) => [k, k === 'wangBirth' && c0.wangRole === '主祭' ? '主祭的人生日' : t0] as const).map(([k, t]) => (/Birth$/.test(k) ? `${t} ${dateLabel(String(c0[k])).replace(/（.*$/, '')}` : k === 'shan' ? `${t.replace(/坐山|朝向/, '')}朝${menXiang(c0.shan!.shan).dir}` : t)).concat(mateNow(jiaShown)))}
          {/* 第八轮 K5-7（x14-R6）：建房安葬没勾竖造，带不进房子坐山 */}
          {jiaOpts.length > 0 && c.type === 'zaozang' && !c.items.includes('shuzao') && <p className="pro-why">{tidy('要带入房子的坐山，先在上面勾「竖造」；只办安葬的，坟的坐山在下面另选。')}</p>}
          {jiaAsk && (
            <div className="pro-delask" role="alert" id="pro-jia-ask" tabIndex={-1}>
              <p>{tidy(["带入会换掉已填的", jiaAsk.what.join('、'), "。换了以后，选回「不带入」可以还原。"])}</p>
              <button type="button" onClick={() => { const p = jiaPatch(jiaAsk.v); setJiaAsk(null); if (p) applyJia(jiaAsk.v, p); }}>换成「我家」的</button>
              <button type="button" onClick={() => setJiaAsk(null)}>不换</button>
            </div>
          )}
          {c.type === 'zaozang' && c.items.includes('shuzao') && shanSelect('房子坐山（必填，竖造要用）', c.shan, (s) => set({ shan: s }))}
          {hasFen(c) && shanSelect('坟背靠的方向（坐山，选填）', fen, (s) => set({ fen: s.shan ? s : null }), true)}
          {/* fix16 C1-19：选日子里填过坟背靠的方向的，可一键带入（同下面过世的人生日） */}
          {hasFen(c) && !fen?.shan && pickFen && <button type="button" className="pro-later" onClick={() => set({ fen: { shan: pickFen, jian: SHAN_JIAN[pickFen] ? ZHENG_XIANG : '' } })}>带入「选日子」里填的坟背靠的方向（坐{pickFen}山）</button>}
          {needs.has('shan') && <p className="pro-why">{tidy(`${c.shan?.shan || fen?.shan ? '' : '选了坐山，'}候选日${c.shan?.shan || fen?.shan ? '' : '就'}按坐山筛。${c.type === 'sangshi' ? '' : '竖造看房子、安葬看坟，不是同一座山的分开选。'}${[c.shan, fen].some((s) => s?.shan && s.jian === ZHENG_XIANG) ? '' : '下面另列《永吉通书》和《剋择讲义》的坐山表，供对照。'}`)}</p>}
          {c.type === 'baobao' && birthInputs('宝宝生日（必填）', 'zhu')}
          <div className="pro-span">{/* 从哪个月起、看几个月：一行两格 */}
          <label>
            <span>{c.type === 'marriage' ? '婚期大概几月起' : '从哪个月起'}</span>
            <DateBox type="month" min={FIRST_MONTH} max={LAST_MONTH} value={c.from} onChange={(e) => e.target.value && set({ from: clampMonth(e.target.value) })} />
          </label>
          <label>
            <span>看几个月</span>
            <select aria-label="看几个月" value={c.months} onChange={(e) => set({ months: Number(e.target.value) })}>
              {/* 第五轮裁决 37（G-53）：最多看 6 个月 */}
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} 个月</option>)}
            </select>
          </label>
          </div>
          {/* 第七轮 k7、x12、k10：装修要几个月，入宅、安床从装完以后挑 */}
          {/* 第九轮 J4（w4-B3、x14-B3、v14-B6、k7-T3）：开店勾了装修也问工期；没定按两个月排 */}
          {(c.type === 'zhuangxiu' || isShop(c.type)) && c.items.includes('dongtu') && c.items.some((x) => AFTER_WORK.includes(x)) && (
            <label className="pro-wide">
              {/* 第三十批 7-11：只说勾了的那几件（开店没有安灶，原来也写「安门、安灶」） */}
              <span>装修大约要多久</span>
              <select aria-label="装修大约要多久" value={c.gongqi ?? ''} onChange={(e) => { const n = Number(e.target.value); if (c.home && WORK.includes(n)) setWorkDays(n); set({ gongqi: n || undefined }); }}>
                <option value="">还没定（先按{yue(WORK0)}排）</option>
                {GONGQI.map((n) => <option key={n} value={n}>{yue(n)}</option>)}
              </select>
              {/* 第八轮 F29（x12-W1）：默认问一句工期；第十轮 p18-12：说明跟着这一格，不另占一格 */}
              <small role="note">{tidy(`${[gqHalf.length ? `${gqHalf.join('、')}从开工 ${Math.round((c.gongqi ?? WORK0) / 2)} 天后排` : '', gqDone.length ? `${gqDone.join('、')}从装完以后排` : ''].filter(Boolean).join('，')}。`)}</small>
            </label>
          )}
          {cut && <p className="pro-why">{tidy('可查到2099年12月，再往后的月份不列。')}</p>}
          {/* 第四轮 A-10：没带生日时，和选日子（按「我家」加判过）的等级可能不同，要说清 */}
          {/* 第五轮 G-23：造葬按勾的那几项看填了谁 */}
          {/* 第五轮裁决 37（G-57）：只说怎么挑的，不说「两边等级不同」吓人 */}
          {c.type !== 'marriage' && (c.type === 'sangshi' ? !wangGzOf(c) : c.type === 'zaozang' ? (c.items.includes('shuzao') && !zhuGz) || (c.items.includes('anzang') && !wangGzOf(c)) : !zhuGz) && <p className="pro-why">{tidy(c.type === 'baobao' ? `满月酒、剃胎头从满月那天起挑，百日从第 100 天起挑。${jiaOpts.length ? '也可以从「我家」带入孩子。' : (sets.some((j) => (j.kids ?? []).some((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth))) ? '「我家」里的孩子都已过了百日，不在这里列；新添的宝宝先在「我家」加上，再从这里带入。' /* 第十轮回归 g4 */ : '也可以先在「我家」加上宝宝（还没出生的填预产期），再从这里带入。' /* 第九轮 J9（x4-T3） */)}` : `没填${c.type === 'sangshi' ? mainName(c, 'anzang') : c.type === 'zaozang' ? [c.items.includes('shuzao') && !zhuGz && '宅主', c.items.includes('anzang') && !wangGzOf(c) && mainName(c, 'anzang')].filter(Boolean).join('、') : zhuWho(c.type)}生日：${c.type === 'zaozang' && c.jiaZang ? '竖造' : ''}现在${asked.length ? `按${asked.join('、')}挑` : '只按日子本身挑'}；填了生日或从「我家」带入，再按出生年看冲合。${c.type === 'zaozang' && c.jiaZang ? '安葬没填过世的人生日的，先按「我家」的主祭看（见下面）。' : '' /* fix16 C1-27：竖造、安葬两句分开说清，不像前后矛盾 */}`)}</p>}
          {/* G-55（创始人 2026-12-09）：没填过世的人生日，按「我家」的主祭算，和选日子一样 */}
          {c.jiaZang && <p className="pro-why">{tidy(["没填过世的人生日：先按「我家」", c0.jiaSet ? `「${c0.jiaSet}」这一套` : '', "的主祭（", zhuFor(zangJia, 'anzang')?.who?.[0] ?? '主事人', "，属", ZODIAC.find((z) => z.zhi === c.jiaZang!.gz![1])?.animal, "）看；填了过世的人生日，就按过世的人看。"])}</p>}
          {/* 第十一轮 r30-5：选填的默认收起，填了什么写在外面 */}
          {moreHave.length > 0 && <p className="pro-why pro-more-have">{tidy(`已填：${moreHave.join('、')}`)}</p>}
          <details className="pro-more">
            <summary><span>{tidy(['选填：', ...moreNames.map((n, k) => <span key={k} className="alm-nw">{`${n}${k < moreNames.length - 1 ? '、' : ''}`}</span>)])}</span></summary>
            <div className="pro-form">
          {(isZhai(c.type) || isShop(c.type)) && (
            /* 第十轮第五节：先点八个大方向，24 个细分收在「更细」（同「我家」） */
            <div className="pro-door">
              <span>{hint(`${isShop(c.type) ? '店门' : '大门'}朝向（选填）`)}</span>
              <div className="alm-jia-eight" data-at={isShop(c.type) ? '店门口' : '大门口'} role="group" aria-label={`${isShop(c.type) ? '店门' : '大门'}朝哪边`}>
                {EIGHT.map(([d, s]) => <button key={d} type="button" aria-pressed={c.shan?.shan === s} onClick={() => set({ shan: c.shan?.shan === s ? null : { shan: s, jian: '' } })}>{d}</button>)}
              </div>
              {c.shan?.shan && <small>{tidy(`已选：${isShop(c.type) ? '店门' : '大门'}朝${menXiang(c.shan.shan).dir}`)}</small>}
              <details className="alm-jia-fine"><summary>更细：24 个方向</summary>
              <select aria-label={`${isShop(c.type) ? '店门' : '大门'}朝向（选填）`} value={c.shan?.shan ?? ''} onChange={(e) => set({ shan: e.target.value ? { shan: e.target.value, jian: '' } : null })}>
                <option value="">不看朝向</option>
                {SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]).map((x) => <option key={x} value={x}>{isShop(c.type) ? '店门' : '大门'}朝{menXiang(x).dir}（坐{x}山）</option>)}
              </select>
              </details>
            </div>
          )}
          {(isZhai(c.type) || isShop(c.type) || (c.type === 'zaozang' && c.items.includes('shuzao'))) && birthInputs(c.type === 'zaozang' ? '宅主生日（竖造；选填）' : isShop(c.type) ? '店主生日（选填）' : `${zhaiNames(c)[0]}生日（选填）`, 'zhu')}
          {/* D-0039：店主可填合伙人，最多三位，填出生年就行；只提醒冲谁，等级不变 */}
          {isShop(c.type) && (
            <fieldset className="pro-partners">
              <legend>{hint('合伙人（选填，最多三位）')}</legend>
              {(partners.length < 3 ? [...partners, null] : partners).map((p, k) => (
                <div key={k}>
                  <Say who row max={8} value={p ? (p.name === '合伙人' ? '' : p.name) : mateName} onValue={(v) => (p ? putPartners(partners.map((x) => (x === p ? { ...x, name: v || '合伙人' } : x))) : setMateName(v))}>{(box, help) => <><input {...box} aria-label={`第 ${k + 1} 位合伙人的称呼`} placeholder="称呼，如：老王" />{help}</>}</Say>
                  <select aria-label={`第 ${k + 1} 位合伙人的出生年`} value={p ? adultYear(p.gz) : ''} onChange={(e) => { const y = Number(e.target.value); const mate = { name: mateName.trim() || '合伙人', gz: gzOfYear(y), rel: '合伙人' }; putPartners(p ? partners.flatMap((x) => (x !== p ? [x] : y ? [{ ...x, gz: gzOfYear(y) }] : [])) : [...partners, mate], !p); }}>
                    <option value="">{p ? '删掉这位' : '出生年'}</option>
                    {Array.from({ length: 60 }, (_, i) => thisYear - 18 - i).map((y) => <option key={y} value={y}>{y}年（属{animalOf(gzOfYear(y))}）</option>)}
                  </select>
                </div>
              ))}
              {mateName.trim() && partners.length < 3 && <p className="pro-warn" role="note">{tidy(`${mateName.trim()}还没选出生年：选了才看得出哪天冲到他。`)}</p>}
              <small>{tidy('签约、装修开工、开业冲到哪一位会写出来，等级不变，同样好的日子里没冲到的排前面。立春前出生的选上一年。')}</small>
            </fieldset>
          )}
          {/* 第六轮 G-27：填的是亡者还是主祭，单子上照写 */}
          {hasWang(c) && (
            <label>
              <span>{c.type === 'sangshi' ? '下面填谁的生日' : '安葬填谁的生日'}</span>
              <select aria-label="安葬填谁的生日" value={c0.wangRole ?? ''} onChange={(e) => { const r = (e.target.value || undefined) as Commission['wangRole']; set({ wangRole: r, ...(r === '亡者' && c0.wangBirth && sets.some((j) => [bjOf(j)[0], bjOf(j, true)[0]].includes(c0.wangBirth)) ? { wangBirth: undefined, wangTime: undefined, wangTz: undefined } : {}) }); /* 第八轮 K5-5（x9-B1）：从「我家」带入的是在世家人的生日，改成亡者时清掉，请填过世的人的生日 */ }}>
                {/* 第七轮 C10（x17）：新建的默认「亡者」（算法本来就按亡者看）；只有旧委托才有「不分」 */}
                {!c0.wangRole && <option value="">亡者或主祭（不分）</option>}
                <option value="亡者">过世的人</option>
                <option value="主祭">主祭的人</option>
              </select>
            </label>
          )}
          {hasWang(c) && birthInputs(`${c0.wangRole === '亡者' ? '过世的人' : `${mainName(c0, 'anzang')}${c0.wangRole ? '' : '的人'}`}生日（${c.type === 'sangshi' ? '' : '安葬；'}选填）`, 'wang')}
          {hasWang(c) && (!c.wangBirth || (c.wangRole === '主祭' && c.wangBirth !== pickWang)) && pickWang && <button type="button" className="pro-later" onClick={() => set({ wangBirth: pickWang, wangTime: undefined, wangRole: '亡者' })}>带入「选日子」里填的过世的人生日（{dateLabel(pickWang).replace(/（.*$/, '')}）</button>}
          {isZhai(c.type) && birthInputs(c.nvLead ? '女主人生日（选填；以女主人为主）' : '女主人生日（选填；安床、安灶以女主人为主，入宅兼看）', 'nv')}
          {/* 第五轮裁决 27、47：以女主人为主时，宅主就是女主人，入宅、安门、装修开工都按她看；从「我家」带入时照「以谁为主」勾好 */}
          {isZhai(c.type) && c.zhuBirth && c.nvBirth && (
            <label className="pro-check"><input type="checkbox" checked={!!c.nvLead} onChange={(e) => set({ nvLead: e.target.checked || undefined })} />{tidy('以女主人为主（女主人当宅主，各项按她的出生年看；男主人只避冲）')}</label>
          )}
          {(c.type === 'marriage' || isZhai(c.type)) && <label className="pro-check"><input type="checkbox" checked={!!c.pregnant} onChange={(e) => set({ pregnant: e.target.checked || undefined })} />家有孕妇<small>{/* 设计复审 g3-29：括号说明太长、手机上拆开「在床」，改成标签下的小字 */}{tidy(c.items.includes('anzao') ? '安床、安灶碰上这个月胎神在床、在灶时提醒' : '安床碰上这个月胎神在床时提醒')}</small></label>}
          {/* 第六轮 G-70：预产期前后一个月的入宅、安床提醒一句 */}
          {(c.type === 'marriage' || isZhai(c.type)) && c.pregnant && <label><span>预产期（选填；入宅、安床落在前后一个月内会提醒）</span><DateBox type="date" value={c.due ?? ''} onChange={(e) => set({ due: e.target.value || undefined })} /><ZhDate value={c.due} /></label>}
          {needs.has('couple') && (
            <>
              <label className="pro-check"><input type="checkbox" checked={c.print.couple} onChange={(e) => set({ print: { ...c.print, couple: e.target.checked } })} />{tidy('打印双方生肖（已填生年时也打印生年干支）')}</label>
              {c.couple?.bride && <label className="pro-check"><input type="checkbox" checked={!!c.print.songqin} onChange={(e) => set({ print: { ...c.print, songqin: e.target.checked || undefined } })} />{home ? '单子' : '客户单'}印送亲要避的属相<small>{tidy('老规矩，按新娘的生肖算；定稿后印在嫁娶那一项')}</small></label>}
              <p className="pro-why">{tidy('下面问父母的两项选填，只用于判断婚嫁习俗中的父母避忌，单子上不列。')}</p>
              {/* 第四轮 G-35：与选日子同一对勾选（《玉匣记》「无翁姑或父母者不忌」） */}
              <label className="pro-check"><input type="checkbox" checked={!!c.couple?.noWengGu} onChange={(e) => set({ couple: { ...(c.couple ?? { bride: '', groom: '' }), noWengGu: e.target.checked || undefined } })} />男方父母（公婆）已不在</label>
              <label className="pro-check"><input type="checkbox" checked={!!c.couple?.noFumu} onChange={(e) => set({ couple: { ...(c.couple ?? { bride: '', groom: '' }), noFumu: e.target.checked || undefined } })} />女方父母已不在</label>
              {/* 第十一轮 r11-4：闽南、台湾讲究的家庭一键不看三娘煞 */}
              <label className="pro-check"><input type="checkbox" checked={!!c.noSanniang} onChange={(e) => set({ noSanniang: e.target.checked || undefined })} />{home ? '我家忌三娘煞' : '忌三娘煞'}<small>{tidy('勾了，订婚、过大礼、嫁娶都不列农历初三、初七、十三、十八、廿二、廿七')}</small></label>
              <details className="pro-minnan pro-why"><summary>{tidy("按生肖、生年具体看什么")}</summary><small>{/* 第七轮 N11（y1）：照实说生年会改等级 */}{tidy("生肖主要看「嫁娶」（女命行嫁月、当梁勾绞、本命冲穿）；纳采、安床只避开冲新郎或新娘生肖的日子。生年（立春为界）选填：填了，嫁娶、纳采、安床还按出生年细看：和新人出生年天克地冲的不选，逢本命羊刃、四煞、旬空的降一等，逢六合、三合、禄、贵人又没有别的不利的升一等，所以等级可能和只选生肖时不同；另看《剋择讲义》六十女逐日的说法（只提醒）。")}</small></details>
            </>
          )}
          {home && clientField}
          <label className="pro-check"><input type="checkbox" checked={c.print.client} onChange={(e) => set({ print: { ...c.print, client: e.target.checked } })} />{home ? '印在单子上' : '打印客户称呼'}</label>
          {/* 第九轮 J9（v9-U2）：一个人那一套带入、单子却写给别人（爸妈），宅主是带入的这个人，说一声 */}
          {home && isZhai(c.type) && c.client.trim() && sets[Number(jiaPick.split(':')[0])]?.single && jiaPick && <p className="pro-why">{tidy(['单子上的', zhaiNames(c)[0], '按带入的「', sets[Number(jiaPick.split(':')[0])].name || '我', '」算；替', c.client.trim(), '排的，先在「我家」加一套', c.client.trim(), '的资料再带入，或者选「不带入」把生日留空。'])}</p>}
          {!home && <Say who row max={SHORT_MAX} value={c0.addr ?? ''} onValue={(addr) => set({ addr })}>{(box, help) => <><label><span>{hint('馆址（选填，印在客户单上）')}</span><input {...box} aria-label="馆址" placeholder="如：某某路某号" /></label>{help}</>}</Say>}
          {!home && <Say who row max={SHORT_MAX} value={c0.phone ?? ''} onValue={(phone) => set({ phone })}>{(box, help) => <><label><span>{hint('电话（选填，印在客户单上）')}</span><input {...box} type="tel" aria-label="电话" /></label>{help}</>}</Say>}
          {/* 第八轮 K3：这份单子的办事地（带入时跟那一套；海外出单的可以改） */}
          {(overseas() || !!c.where) && (
            <label>
              <span>{hint('时辰按哪里的钟点（办事地）')}</span>
              <select aria-label="时辰按哪里的钟点（办事地）" value={c.where ?? ''} onChange={(e) => set({ where: e.target.value || undefined })}>
                <option value="">跟「我家」当前那一套</option>
                <option value="cn">按北京时间（在国内办事）</option>
                <option value="local">按你所在地</option>
                {c.where && c.where !== 'cn' && c.where !== 'local' && <option value={c.where}>按{cityName(c.where)}时间</option>}
              </select>
            </label>
          )}
          {/* 第八轮 F28（D-0035 C）：分金选填，填了才印在客户单上（原来客户单留一行空栏） */}
          {!home && fenjinPlaces(c).map((pl) => (
            <Say who row key={pl} max={SHORT_MAX} value={c0.fenjin?.[pl] ?? ''} onValue={(v) => set({ fenjin: { ...c0.fenjin, [pl]: v } })}>{(box, help) => <><label><span>{hint(`${pl}分金（选填，填了才印）`)}</span><input {...box} aria-label={`${pl}分金`} placeholder="现场定好再填也可以" /></label>{help}</>}</Say>
          ))}
          {home && officeFields}
            </div>
          </details>
        </div>
      </section>}

      {(entitlement === 'checking' || entitlement === 'error') && (
        <section className="pro-card">
          {entitlement === 'checking' && <p className="alm-state" role="status">{tidy("正在确认会员资格…")}</p>}
          {entitlement === 'error' && <p className="alm-state is-error">会员资格暂时查不到。<button type="button" onClick={onRetryEntitlement}>重试</button></p>}
        </section>
      )}

      {member && (!settled || infoOpen) && c.type === 'zaozang' && c.items.includes('shuzao') && <ShanPanel state={houseState} zheng={c.shan?.jian === ZHENG_XIANG} title={c.items.includes('anzang') ? '房子的坐山资料（竖造）' : '坐山资料'} />}
      {member && (!settled || infoOpen) && hasFen(c) && (!c.items.includes('shuzao') || fenState.key !== houseState.key) && <ShanPanel state={fenState} zheng={fen?.jian === ZHENG_XIANG} title={c.items.includes('shuzao') ? '坟的坐山资料（安葬）' : '坐山资料'} />}

      {/* 家用单没带「我家」的，同一天和推算、选日子按我家算的会对不上：写明白，点一下带上 */}
      {offJia && <p className="pro-why">{tidy('这张单子没按「我家」的生日、朝向算，同一天的好坏会和别处不一样。')}<button type="button" className="dj-inline" onClick={() => { pickJia(offJia); requestAnimationFrame(() => { if (document.getElementById('pro-jia-ask')) goTo('pro-jia-ask'); }); }}>带入「我家」</button></p>}
      {/* 第七轮 x7、x17：人在海外，日课单就近给「按北京时间」开关（与今日、选日子同一开关）；单子照定稿时的口径写 */}
      {((xs) => xs.length > 0 && <p className="pro-why">{tidy(`从「选日子」带来的：${xs.map((it) => `${it.label} ${dateLabel(dateOf(it.id)!)}`).join('、')}。要换的，点那一项改。`)}</p>)(activeItems.filter((it) => c.fromPick?.[it.id] && c.fromPick[it.id] === dateOf(it.id)))}
      <div className={stages ? 'pro-stages' : undefined}>
      {stages && <nav aria-label="装修工序" className="pro-summary">
        {activeItems.map((it) => <button type="button" key={it.id} aria-current={current === it ? 'step' : undefined} onClick={() => goTo(`pro-item-${it.id}`)}>
          <b>{tidy(shortLabel(it.label))}</b>
          <span>{dateOf(it.id) ? <>{whole(dateLabel(dateOf(it.id)!).replace(/^\d+年/, '') /* 窄栏一行放得下；带年的在右边那张卡上（盲审七 y44f-24） */)} {reversed(it)}</> : '待定'}</span>
        </button>)}
        {/* 日子改来改去，这几行不跟着跳；日子和次序对不上时说一声是按什么列的 */}
        {((ds) => ds.some((d, k) => k > 0 && d < ds[k - 1]))(activeItems.flatMap((it) => dateOf(it.id) ?? [])) && <p className="pro-why">{tidy('这里按装修的步骤列，不按日子先后。')}</p>}
      </nav>}
      {/* 第九轮 J9（x10-T3）：没填宝宝生日，排期区就说先填，不等走到定稿才卡住 */}
      {needsBirth && activeItems.length > 0 && <section className="pro-card"><h3>{tidy('排日子')}</h3><p className="pro-warn" role="note">{tidy('填了宝宝生日，才排得出日子。')}</p><button type="button" className="pro-later" onClick={() => goTo('pro-baby')}>去填宝宝生日</button></section>}
      {!needsBirth && activeItems.map((it) => {
        if (stages && current !== it) return null;
        if (!stages && foldOf(it)) return (
          <section key={it.id} className="pro-card is-set" id={`pro-item-${it.id}`} tabIndex={-1}>
            <h3>{whole(it.label)}</h3>
            <p className="pro-why"><span className="pro-when"><span>{whole(dateLabel(dateOf(it.id)!))}</span>{tierTag(it)}{hourTag(it)}{dateOf(it.id)! < nowDay && <span>已过</span>}{reversed(it)}</span> <button type="button" className="dj-inline pro-redo" onClick={() => { setOpenIds((xs) => [...xs, it.id]); setTimeout(() => document.getElementById(`pro-item-${it.id}`)?.focus({ preventScroll: true })); /* 按钮收走了，焦点接到这张卡上（盲审四 v20m-L1） */ }}>改一下</button></p>
          </section>
        );
        const x = ranges.find((y) => y.it.id === it.id)!;
        const grave = it.ruleEvent === 'anzang';
        const pick = c.choices[it.id]?.date;
        const picked = pick ? { day: judgedOf(it.id, pick), error: x.extra.error } : null;
        // 第五轮 G-15：推荐时辰、比较里「和谁相合」写实际是谁：入宅以女主人为主、安床（以女主人为主）时是女主人
        // G-63：没填生日、只有坐山的，「和你家相合」说的是坐山
        const z = x.zhu;
        const hourWho = it.ruleEvent === 'jiaqu' ? '新人' : !z?.gz && !z?.nv && !z?.wang /* 第十轮 p19-3：只填了过世的人，相合说的是这个人，不是坐山 */ ? (grave ? '坟的坐山' : '坐山') : swapOf(it) || (isZhai(c.type) && ['anchuang', 'anzao'].includes(it.id) && nvGz) ? '女主人' : c.type === 'marriage' ? (couple?.groomGz ? '新郎' : '新娘') : mainName(c, it.id);
        return <ItemPanel key={it.id} freeDays={freeDays} it={it} c={c} hourWho={hourWho} follow={followOf(it)} bound={boundOf(it)} cap={brief(candCap(c, it.id, dateOf))} retryPicked={x.extra.retry} lockWhen={lockWhen} free={entitlement === 'free'} first={it === (activeItems.find((y) => !dateOf(y.id)) ?? activeItems[0]) /* 说在头一件还没定的卡上：「去定日」跳到的就是它（盲审三 t25f-7） */} last={it === activeItems.filter((y) => (stages ? y === current : !foldOf(y))).slice(-1)[0]} dateOf={dateOf} owners={ownersOf(c, it.id, swapOf(it))} picked={picked} months={x.months} placeShan={(grave ? fen : c.shan)?.shan} warns={warns.filter((w) => w.ids.includes(it.id) && (w.pair || activeItems.filter((y) => w.ids.includes(y.id)).slice(-1)[0] === it /* 两件都定了才有的话，只在后一张卡上说一遍 */))} onLater={(m) => setChoice(it.id, { from: m })} onGo={(id) => goTo(`pro-item-${id}`)} onFree={(ids) => { const was = Object.fromEntries(ids.map((id) => [id, c0.choices[id]])); set((y) => ({ choices: { ...y.choices, ...Object.fromEntries(ids.map((id) => [id, was[id]?.custom || !was[id]?.note ? {} : { note: was[id].note }])) } })); return () => set((y) => ({ choices: { ...y.choices, ...was } })); }} days={x.r.cards} next={x.r.next} nextDown={x.r.nextDown} error={x.r.error} onRetry={x.r.retry} member={member} zhu={x.zhu} couple={couple} raw={c0.choices[it.id] ?? {}} onChoice={(p) => { if (p.date) setLastPick(it.id); setChoice(it.id, p); }} onPicked={(li) => setTimeout(() => { focusField(`pro-hour-${it.id}`); if (!li) document.getElementById(`pro-item-${it.id}`)?.scrollIntoView?.({ block: 'start' }); /* 候选收起来了：从这一项的头上看起，定好的那天和推荐的时辰都在一屏里 */ }, 60)} nextUp={unchanged ? undefined /* 已定稿没再改的，不再叫人「去定稿」 */ : ((nx) => ({ label: nx?.label.replace(/（.*?）/g, ''), go: () => goTo(nx ? `pro-item-${nx.id}` : 'pro-review') }))(nextItem(it.id))} onAllFrom={(m) => { set((x) => ({ from: clampMonth(m), choices: Object.fromEntries(Object.entries(x.choices).map(([k, v]) => [k, { ...v, from: undefined }])) })); setTimeout(() => goTo(`pro-item-${activeItems[0].id}`)); /* 从头看第一件，不停在半路（s07m-7） */ }} onMore={c.months < 6 ? () => set({ months: 6 }) : undefined} others={ranges.filter((y) => y.it.id !== it.id && c.items.includes(y.it.id) && y.it.ruleEvent).map((y) => ({ it: y.it, days: y.r.days, wait: y.r.wait, next: y.r.next, zhu: y.zhu, from: c.type === 'baobao' ? candBound(c, y.it.id, () => undefined) : undefined }))} shanDays={it.needs.includes('shan') ? (grave ? fenState.data : houseState.data) : null} />;
      })}

      </div>
      <section className="pro-card" id="pro-review" tabIndex={-1}>
        <h3>定稿与打印</h3>
        {draft?.context?.expected && <p className="pro-warn" role="note">{tidy("本次按预产期排日课，宝宝出生后请按实际生日重排。")}</p>}
        {!needsBirth && scheduled > 0 && !unchanged /* 定了稿，上面一件一行就是这几行 */ && (
          <div className="pro-summary">
            {[...activeItems].sort((a, b) => (dateOf(a.id) ?? '9').localeCompare(dateOf(b.id) ?? '9')).map((it) => {
              const d = dateOf(it.id), j = judgedNow(it);
              const bad = j && d && /凶/.test(tierNow(it) ?? '') ? (({ own, year }) => (own ? `${own}${year ? `；另外${year.replace(/，不是这天本身不好$/, '')}` : ''}。建议换一天。` : `${year}。`))(badSay(it, j, d)) : '';
              const reminder = j && it.ruleEvent !== 'anzang' && xphLine(xphOf(c, it.id, it.ruleEvent, j.ganzhi[1], j.zonghe?.xz?.good));
              return <button type="button" key={it.id} onClick={() => goTo(`pro-item-${it.id}`)}>
                <b>{endR(shortLabel(it.label))}</b>
                {d ? <span className="pro-when"><span>{whole(dateLabel(d))}</span>{d < today0 && <em>已过</em>}{liChengfu(c, it.id) ? <em>照礼办</em> : tierTag(it) /* 第十轮 v12-N2：定稿前看得出哪天是「平」 */}{hourTag(it)}</span> : <span>{entitlement === 'free' ? '还没定 · 要会员' : '去定日'}</span>}
                {j && ztBad(j) && <span className="pro-warn">{tidy(ztBad(j))}</span>}
                {bad ? <span className="pro-bad">{tidy(`这天${tierNow(it)}：${bad}`)}</span> : reminder && <span className="pro-warn">{tidy(proSay(reminder)) /* 第八轮二轮 pro#4：过一遍说法清理（同候选卡），不露「这件事升等只看主事的那一位」 */}</span>}
              </button>;
            })}
          </div>
        )}
        {problems.length > 0 ? (
          <>
            {toFix.length > 0 && <ul className="pro-problems">{toFix.map((p) => {
              const id = jumpOf(p);
              return <li key={p}><button type="button" onClick={() => goTo(id)}><span>{tidyWords(p)}</span></button></li>;
            })}</ul>}
            {/* 第四轮 G-41：定稿键灰着时说清怎么办 */}
            {/* 第五轮 G-20：免费版看不到候选、自定日期 */}
            {/* 第六轮 D-20（u2）：「要会员」上面的锁卡已说过，这里不再重复 */}
            {entitlement !== 'free' && problems.some((p) => p.endsWith('还没有定日')) && <p className="pro-why">{tidy([member ? `在上面各项里点「定为此日」或填「${c.home ? '自己定日期' : '师傅自定日期'}」` : `${lockWhen}在上面各项里定日`, `；这次不办的事，在上面「${itemsName}」里取消勾选。`])}</p>}
          </>
        ) : warnings.length > 0 && !unchanged ? (
          <div className="pro-warn" role="alert">
            <p>{tidy(["定稿前请再核对 ", warns.length + chongs.length, " 处："])}</p>
            <ul>
            {warns.map((w) => <li key={w.text}>{tidy(w.text)}</li>)}
            {/* 第八轮 T4.6（w3-T1）：冲人的那条只说「单子上会写明」，不再说冲煞一句怎么点名、自定日的理由怎样（给开发看的话） */}
            {chongsSay.map((t) => <li key={t}>{tidy(t)}</li>)}
            </ul>
            {!(warns.length + chongs.length === 1 && /核对单|单子上/.test(chongsSay[0] ?? '')) && <p>{tidy(warns.length + chongs.length > 1 ? "这几处会印在核对单上。" : "这一处会印在核对单上。")}</p>}
          </div>
        ) : unchanged ? null : (
          <p className="pro-why">{tidy(retained.length ? '请先核对沿用的文字，再定稿。' : unclear.length ? '定稿前请核对手填的时辰。' : next ? '资料齐全，可以定稿。定稿后的单子以后重印，内容不变。' : member ? '正在核对，稍等一下。' : entitlement === 'free' ? '资料齐全。' : `${entitlement === 'error' ? '会员资格暂时查不到，点上面的「重试」；' : ''}${lockWhen}可定稿。${c.finals.length ? '已定稿的版本可直接打印。' : ''}`)}</p>
        )}
        {!home && !unchanged && !problems.length && !clientOf(c) && <p className="pro-why">{tidy('没写客户称呼，列表和提醒里分不清这张是哪家的。')}<button type="button" className="dj-inline" onClick={() => goTo('pro-client')}>{withGo('去写')}</button></p>}
        {/* 第七轮 R3（k21）：定稿前把新人生肖照单子上的写法再摆一次，防新郎新娘填反 */}
        {!problems.length && !unchanged && c.type === 'marriage' && c.couple && (c.couple.bride || c.couple.groom) && <p className="pro-why">{tidy(["新人：", coupleText(c.couple), c.print.couple ? `，${home ? '单子' : '客户单'}上照此印` : '', "；新郎、新娘请别填反。"])}</p>}
        {unclear.length > 0 && !unchanged && <p className="pro-warn" role="alert">{tidy([unclear.map((it) => shortLabel(it.label)).join('、'), "的时辰看不出是几点，排不出谁先谁后。请写成「辰时」「早上八点」或「08:00」。", unclear.some((it) => ZI_LATE.test(c.choices[it.id]?.hour ?? '')) ? '夜里 23 点以后算哪一天，各家算法不同：要用这一段请直接写「子时」，单子上会写明是前一晚 23 点到当天 1 点。' : ''])}</p>}
        {/* 第四轮 G-22：没选时辰的，客户单印「时辰另定」 */}
        {/* fix16 C1-11：满月酒、百日没定时辰的单子印「开席不择时」（noHourText），这里同一说 */}
        {/* 第十轮 v12-N5：没选时辰的定稿前明说，点一下就回去选 */}
        {!problems.length && !unchanged && noHour.length > 0 && ((need) => need.length ? (
          <div className="pro-warn pro-nohour" role="note">
            <p>{tidy(`还有 ${need.length} 件没选时辰，${home ? '单子' : '客户单'}上会印「时辰另定」。点一下去选：`)}</p>
            {need.map((it) => <button type="button" key={it.id} onClick={() => goTo(`pro-hour-${it.id}`)}>{it.label.replace(/（.*?）/g, '')} ›</button>)}
          </div>
        ) : <p className="pro-why">{tidy(`${noHour.join('、')}：${home ? '单子' : '客户单'}上印「开席不择时」。`)}</p>)(activeItems.filter((it) => noHour.includes(it.label) && !BANQUET_LABELS.includes(it.label)))}
        {next && last && !unchanged && <p className="pro-why">{tidy(["与第 ", last.version, " 版相比，", changes.join('，') || '资料或打印设置有改动', "。旧版仍可重印。"])}</p>}
        {retained.length > 0 && <div className="pro-warn" role="alert">
          <p>{tidy("排期有变，以下文字仍沿用上一版。请核对其中提到的日期和时辰。")}</p>
          {retained.map(it => <p key={it.itemId}>{it.label}的{noteName(home)}：{it.note} <button type="button" className="dj-inline" onClick={() => goTo(`pro-note-${it.itemId}`)}>修改{noteName(home)}</button></p>)}
        </div>}
        {/* 第六轮 G-74：「已核对」紧挨定稿键，做大一点 */}
        {!problems.length && askSure && !unchanged && next /* 资料没取完，要核对的还会变，先不让勾 */ && <label className="pro-check pro-sure"><input type="checkbox" checked={sure === askSure} onChange={(e) => setSure(e.target.checked ? askSure : '')} /><span>{tidyWords(retained.length ? '已核对以上内容，沿用的文字与新排期一致' : `已核对上面 ${warnings.length} 处，仍按现在的日子定稿`)}</span></label>}
        {/* 免费走到这里：一页只在这里请人开通，按钮能点；上面放一张样单，看得见打出来什么样（免费 3、8） */}
        {entitlement === 'free' && !unchanged ? (
          <AlmanacLock title={!hasWang(c) ? '定稿、打印这张单子' : c.items.includes('shuzao') ? '定稿、打印建房安葬的日课单' : '定稿、打印丧葬的日课单'} text="每件事列出全部候选；两天放一起比；定日子、定稿；打印，或存成图片发出去" action={{ label: `${joinLabel(hasWang(c) ? '丧' : '')}，定稿打印`, onClick: () => openAccount('join') }}>
            {((k) => samplePics[k] && <a className="pro-sample" href={`#/pro?sample=${k}`} onClick={(e) => { e.preventDefault(); down(`#/pro?sample=${k}`); }}><img src={samplePics[k]} alt="样单：打印出来的日课单" width={116} height={164} /><span>{withGo('先看一张样单')}</span></a>)(sampleKey(c))}
          </AlmanacLock>
        ) : <button type="button" className={`pro-final${unchanged ? ' is-done' : ''}`} disabled={!next || unchanged || (!!askSure && sure !== askSure)} onClick={doFinal}>
          {!c.finals.length ? '定稿' : unchanged ? `已定稿（第 ${last!.version} 版）` : tidy(`改动后定稿第 ${c.finals.length + 1} 版`)}
        </button>}
        <p className="pro-warn pro-held" role="note">{tidy('有一句话还没写进单子：先点那句下面的「照样写」，再定稿。')}</p>{/* 只在页上真有这样一句时露出来（pro.css :has；第七轮 y35f-1） */}
        {unchanged && <p className="pro-why">{tidy(`日期、时辰、${home ? '理由' : '意见'}还能改，改完再定稿一次，旧的那版照样能印。`)}</p>}
        {/* 第五轮 G-30：定稿键灰着，就近说为什么 */}
        {!unchanged && member && (problems.length > 0 ? null /* 设计复审 g3-24：上面已列缺项清单和怎么补，不再第三遍说「要等补齐」 */ : !next ? <p className="pro-why" role="note">{tidy('正在核对各项的日子，核对完就能定稿。')}</p> : askSure && sure !== askSure ? <p className="pro-why" role="note">{tidy('先勾定稿键上面的「已核对」，定稿键才能点。')}</p> : null)}
        {c.finals.length > 0 && (
          <>
            <h4 id="pro-versions" tabIndex={-1}>{tidy('打开单子，看过再打印、存图')}</h4>
            <ul className="pro-versions">
              {[...c.finals].reverse().map((v) => (
                <li key={v.version}>
                  {/* 第三十批 7-12：包成一块，「第 1 版」和后面的逗号之间不再隔一道缝 */}
                  <div><b>{tidy(["第 ", v.version, " 版"])}</b>，<span className="alm-nw">{atText(v.at)}</span>{v !== c.finals[c.finals.length - 1] && '，旧版'}</div>
                  {reprintNote(v) && <small className="pro-warn">{tidy(reprintNote(v))}</small>}
                  <span>
                    {/* 第六轮 G-01：家用版叫「日课单」「核对单」 */}
                    <button type="button" id={`pro-client-${v.version}`} onClick={() => onPrint({ kind: 'client', v: v.version })}>{v.home ? '日课单' : '客户日课表'}</button>
                    <button type="button" id={`pro-master-${v.version}`} onClick={() => onPrint({ kind: 'master', v: v.version })}>{v.home ? '核对单' : '师傅核对单'}</button>
                  </span>
                </li>
              ))}
            </ul>
            <SheetRemind key={c.finals.length} c={c} />
          </>
        )}
        {/* 第十轮 z9-N4：丧事单定稿后接着排做七 */}
        {c.type === 'sangshi' && c.finals.length > 0 && <p><a className="pro-later pro-export" href="#/tuisuan/zuoqi" onClick={() => { if (c.death) try { if (c.home) localStorage.setItem('huangli.zuoqi', JSON.stringify(c.death)); else sessionStorage.setItem('huangli.zuoqi.guest', JSON.stringify([c.death, '' /* 单子上的客户称呼是在世的家属，不当过世的人（盲审四 v09m-1） */, 1])); /* 客人的不记成我家的（t09m-H2） */ } catch { /* 存不了就到那边再填 */ } }}>接着排做七、百日 ›</a></p>}
        {/* 第四轮 G-26：只导出这一份（给同行或换机） */}
        {/* N40-3：定稿以后请人存一份；清掉的原因和「我的」同一句 */}
        {c.finals.length > 0 && !exported && <p className="pro-why">{tidy(`定稿只存在这台设备上，请导出一份存好。${safariWeb() ? `${CLEARED}。` : ''}万一丢了，在「日课单」页底下导入就能找回。`)}</p>}
        <button type="button" className="pro-later pro-export" onClick={() => {
          void saveFile(exportText([c0]), `黄历日课单-${c.id}.json`).then((ok) => ok && setExported(true));
        }}><NwFit>导出这一份</NwFit><wbr /><NwFit>（存到本机）</NwFit></button>
        {/* 同「导出全部委托」：说一声已发起下载 */}
        {exported && <p role="status">{tidy(hasNativeBridge() ? '在弹出的单子里选「存储到“文件”」才算存好。' : '已发起下载。请确认文件已保存。')}</p>}
        {/* 设计复审 g3：删除放在导出后面、单独一行，不再是最先点到的那颗 */}
        {askDel ? (
          <div className="pro-delask" role="alert">
            <p>{tidy([`要删掉${c.client.trim() ? `「${c.client.trim()}」` : ''}这${home ? '张单子' : '份委托'}吗？`, c.finals.length ? `已定稿的 ${c.finals.length} 版也会一起删掉。` : '', "删掉后回到列表，可以撤回一次。"])}</p>
            <button type="button" className="is-danger" onClick={() => onDelete(c)}>确定删掉</button>
            <button type="button" onClick={() => setAskDel(false)}>不删</button>
          </div>
        ) : (
          <button type="button" className="pro-delete" onClick={() => setAskDel(true)}>删掉这{home ? '张单子' : '份委托'}</button>
        )}
      </section>
    </div>
  );
}

/** 刑破害（只提醒）：候选卡与师傅核对单同一份（第六轮 A-12：列表标了相刑，核对单不提）。 */
/** xzGood：这天算进等级的相合（第二次回归 A-13：纳采按新郎看，和新娘的六合不升等，不说「按六合算」）。 */
function xphOf(c: Commission, itemId: string, rule: string | null | undefined, dayZhi: string, xzGood: string[] = []): string[] {
  const people: [string, string][] = [...peopleOf(c, itemId), ...(c.type === 'baobao' ? [] : famFor(c, rule).family ?? []).map((p) => [p.rel === '合伙人' ? partnerLabel(p.name) /* 第八轮二轮 pro#6（K13-3）：不出「合伙人合伙人甲」 */ : `${p.name === p.rel ? '' : p.rel ?? ''}${p.name}`, p.gz] as [string, string])].filter(([, g]) => !!g).map(([w, g]) => [w, g[1]]);
  return xingPoHai(dayZhi, people, c.type === 'marriage' && (rule === 'jiaqu' || rule === 'dinghun') ? (rule === 'jiaqu' ? ['刑', '害'] : ['刑']) : [], xzGood);
}

/**
 * 免费版每件事给一天（第十轮 p17-2，D-0038 复测后补定）：就是「选日子」免费预告的那一天（同一个 fetchTeaser），写等级和一句为什么，可点去选日子看这天；其余候选、定日、打印仍是会员的。
 */
type FreeBest = TeaserDay;
/** 点到选日子时把这张单子上的人、朝向带过去（toldJia.tsx；只在这次打开里，不进地址、不存进「我家」）：原来空着手去，同一天两处两个等级（盲审六 x39f-1）。 */
export function toldOfSheet(c: Commission, it: KeItemDef, couple: Couple | null, zhu?: Zhu): Told {
  const ev = it.ruleEvent!, y0 = new Date().getFullYear();
  // 单子上只有出生年的（新人、「我家」主祭），取那一年年中的一天，只用来认干支
  const day = (gz?: string) => ((ys) => (gz && ys.length ? `${(ys.find((x) => x.age > 18) ?? ys[0]).year}-07-01` : undefined))(gz ? gzBirthYears(gz, y0) : []);
  const [birth, time] = toBeijing(c.zhuBirth, c.zhuTime, c.zhuTz), [nvBirth, nvTime] = toBeijing(c.nvBirth, c.nvTime, c.nvTz);
  const zang = it.id === 'anzang' || c.type === 'sangshi', main = c.wangRole === '主祭', [nanName, nvName] = zhaiNames(c), shan = zhu?.shan;
  const jia: Jia = c.type === 'baobao' ? (birth ? { kids: [{ name: c.zhuName ?? '', birth, time }] } : {})
    : c.type === 'marriage' ? (couple?.groomGz && couple.brideGz ? { engaged: true, birth: day(couple.groomGz), nvBirth: day(couple.brideGz), shan } : { shan })
    : zang ? { nanName: '主祭', birth: c.wangBirth && main ? c.wangBirth : day(c.jiaZang?.gz), shan }
    : nvBirth && isZhai(c.type) ? { birth, time, nvBirth, nvTime, nanName, nvName, ...(c.nvLead ? { lead: '妻子' as const } : {}), shan }
    : { nanName, birth, time, ...(isShop(c.type) ? (shan ? { places: [{ name: '这家店', shan, shop: true }] } : {}) : { shan }) };
  return { from: '日课单', jia: { ...jia, ...(c.pregnant ? { pregnant: true } : {}) }, by: { event: ev, ...(couple && COUPLE_EVENTS.has(ev) ? { couple } : {}), ...(zhu ? { zhu } : {}) }, ...(zhu?.fen ? { fen: zhu.fen } : {}), ...(zang && c.wangBirth && !main ? { wang: c.wangBirth } : {}) };
}
/** 选日子头一行那天：每部书怎么说只跟着它给（原来拿 best，和头一行不是同一天时只有等级、没有理由）。 */
export const freeBest = (t: Pick<Teaser, 'lead' | 'best'>): FreeBest | undefined => (t.lead && t.lead.date !== t.best?.date ? t.lead : t.best);
/** 灶口朝向按年轮换，别的书另有说法：只写是哪部书说的，不当定论。 */
export const zaoSay = (date: string) => { const y = yearGzOf(date); return `《剋择讲义》：${y}年安灶，灶口朝${isYang(y[1]) ? '西，灶背靠东' : '南，灶背靠北'}`; };
interface FreeDays { data: Awaited<ReturnType<typeof freePlan<FreeBest>>> | null; error: unknown; loading: boolean; retry: () => void }
/** 几件事一起算（第十一轮 r16-9：各看各的，安床会排到入宅前面去）。 */
function useFreeDays(on: boolean, c: Commission, items: KeItemDef[], months: string[], couple: Couple | null, zhuOf: (it: KeItemDef) => Zhu | undefined): FreeDays {
  const today = ymd(new Date(Date.now() + (new Date().getHours() >= 20 ? 864e5 : 0))); // 晚上八点以后从明天算起，同选日子
  const preg = (it: KeItemDef, m: string) => pregnantOn(!!c.pregnant, `${m}-01`, c.due) && ['anchuang', 'anzao', 'banjia'].includes(it.ruleEvent!);
  const key = on ? `pro-free:${c.type}:${today}:${months.join()}:${coupleKey(couple)}:${c.pregnant ? c.due ?? 1 : ''}:${c.gongqi ?? ''}:${c.zhuBirth ?? ''}:${items.map((it) => `${it.id}=${c.choices[it.id]?.date ?? ''}=${zhuKey(zhuOf(it))}`).join()}` : null;
  return useRemote(key, () => freePlan<FreeBest>(c, today, items, months, async (it, m, from) => it.ruleEvent === 'jiaqu' && !couple ? null /* 没选生肖，嫁娶问不了；别把过大礼、安床一起带倒 */ : freeBest(await fetchTeaser(m, it.ruleEvent!, from, couple ?? undefined, zhuOf(it), preg(it, m), preg(it, m) ? c.due : undefined, 'now', undefined, undefined, ZANG_EV.has(it.ruleEvent!) ? undefined : springSkip(it.ruleEvent!, today, 400) /* 除夕到初三先不推荐，同选日子（盲审四 v21f-1） */, undefined, plusDays(today, -1) /* 换日子那种问法：同是一级的给说可以的书最多的那天，和会员这一页的第一张同一天 */))));
}
/** 去「选日子」看这件事，带上单子上这几位（不改自己的「我家」）。huan：换掉哪一天。 */
const goPick = (ev: EventId, couple: Couple | null, m: string, d?: string, huan?: string) => `#/pick?${new URLSearchParams({ e: ev, m, ...(d ? { d } : {}), ...(huan ? { huan } : {}), ...(COUPLE_EVENTS.has(ev) && couple?.bride ? { b: couple.bride } : {}), ...(COUPLE_EVENTS.has(ev) && couple?.groom ? { g: couple.groom } : {}), ...(ev === 'jiaqu' && couple?.noWengGu ? { wg: '1' } : {}), ...(ev === 'jiaqu' && couple?.noFumu ? { fm: '1' } : {}), ...(huan ? {} : { tf: 'pro' }) })}`;
/** 免费版：从选日子带来的那天，按这家人看是凶的，先说清、给换一天，不催着选时辰（盲审六 x43f-M3；坏消息的原因不收费，D-0039）。 */
function FreeBad({ it, date, couple, zhu, owners }: { it: KeItemDef; date: string; couple: Couple | null; zhu?: Zhu; owners?: Record<string, string> }) {
  const e = it.ruleEvent!, j = useRemote(e === 'jiaqu' && !couple ? null : `pro-bad:${e}:${date}:${coupleKey(couple)}:${zhuKey(zhu)}`, () => fetchWhy(date, { e, couple: couple ?? undefined, zhu }).then((x) => x ?? null)).data;
  if (!j || !/凶/.test(tierOf(j))) return null;
  const why = softMonth(say(dayReason(j, { owners }))).replace(/。$/, '');
  return <p className="pro-warn" role="alert">{tidy(`${dateLabel(date)}按这张单子上的人算是「${tierOf(j)}」${why ? `：${why}` : ''}，最好换一天。`)}<a className="dj-inline" href={goPick(e, couple, date.slice(0, 7), undefined, date)}>换一天 ›</a></p>;
}
/** 装修开工选了 start，后一件（入宅、开张……）已经定了、工期留不出来的，直说来不及；会员、免费同一句（第七轮 y44f-3：免费版没说）。 */
const workTight = (c: Commission, start: string, dateOf: (id: string) => string | undefined): string => KE_TYPES[c.type].items.filter((x) => AFTER_WORK.includes(x.id) && c.items.includes(x.id)).flatMap((x) => { const d = dateOf(x.id), n = d ? Math.round((Date.parse(d) - Date.parse(start)) / 86_400_000) : -1, gq = gongqiOf(c) ?? WORK0; return n >= 0 && n < (HALF_WORK.includes(x.id) ? Math.round(gq / 2) : gq) ? [`${n ? `${shortLabel(x.label)}已定${md(d!)}，离${md(start)}只有 ${n} 天` : `${md(d!)}已经定了${shortLabel(x.label)}，和开工同一天`}，装修多半来不及：先把${shortLabel(x.label)}往后改，再挑开工的日子。`] : []; })[0] ?? '';
function FreeDay({ it, c, couple, zhu, months, today, r }: { it: KeItemDef; c: Commission; couple: Couple | null; zhu?: Zhu; months: string[]; today: string; r: FreeDays }) {
  const ev = it.ruleEvent!;
  const li = chengfuSpan(c, it.id, today);
  const lbl = it.label.replace(/（.*?）/g, '');
  const go = (m: string, d?: string) => goPick(ev, couple, m, d), take = () => writeTold('pro', toldOfSheet(c, it, couple, zhu));
  const after1 = shiftMonth(months[months.length - 1] ?? today.slice(0, 7), 1), none = !!r.data && !!months.length && !r.data[it.id]?.day && !r.data[it.id]?.after && !(ev === 'jiaqu' && !couple);
  // 所看的几个月一天都没有：往后最近是哪天、整年犯的是什么，头一屏就说（第七轮 y53f-B）
  const far = useRemote(none ? `pro-far:${ev}:${after1}:${coupleKey(couple)}:${zhuKey(zhu)}` : null, async () => {
    const ask = (scope: 'now' | 'year') => fetchTeaser(after1, ev, today, couple ?? undefined, zhu, false, undefined, scope);
    const y = (await ask('year')).year, day = y?.near ?? y?.next, why = day && day.date.slice(0, 7) > shiftMonth(after1, 1) ? (await ask('now')).none : '';
    return { day, why: why && /整年/.test(why) ? why.replace(/今年/g, `${after1.slice(0, 4)}年`).replace(/，每天都算不好$/, '') : '' };
  }).data;
  if (li) return <p className="pro-free"><b>{tidy(li.third && li.third >= today ? `过世后第三天：${dateLabel(li.third)}，照礼办。` : '成服一般在过世后第三天，照礼办。')}</b><small>{tidy('成服不用挑日子：《协纪辨方书》说入殓、成服「各有礼制，不问阴阳」。')}</small></p>;
  if (r.error) return <p className="alm-wait">{tidy(errText(r.error, '日子'))}<RetryBtn onClick={r.retry} /></p>;
  if (r.loading || !r.data) return <p className="alm-wait" role="status">{tidy('正在查最好的一天…')}</p>;
  const { day: d, sooner, after, behind } = r.data[it.id] ?? {};
  if (after) return <p className="pro-free"><small>{tidy(c.items.every((id) => id === it.id || c.choices[id]?.date) /* 别的都定了，不再叫人「先把那件定下来」 */ ? `这件要排在${after}，单看它最好的那天，次序会反，这里不列。次序对得上的日子，会员都能看到。` : `这件要排在${after}，单挑它一件，好日子次序会反。先把那件定下来，再接着排它。`)}</small></p>;
  if (!d) return months.length ? <p className="pro-free"><small>{tidy(`${months.length === 1 ? '这个月' : `这 ${months.length} 个月`}没有适合「${lbl}」的日子。${far?.why ? `${far.why}。${it.id === 'anmen' ? '门是现成的、不用装的，在资料里去掉「安门」就行。' : ''}` : ''}`)}{far?.day ? <a href={go(far.day.date.slice(0, 7), far.day.date)} onClick={take}>{tidy(`最早要到${dateLabel(far.day.date)}（${far.day.tier}） ›`)}</a> : <a href={go(after1, undefined)} onClick={take}><NwFit>往后看哪个月有 ›</NwFit></a>}</small></p> : null;
  const rows = d.books ? bookRows(d.books.duizhao, d.books.judged, ev, lbl) : [], flat = d.tier === '平' ? flatWhy(d.books, ev, lbl, ev === 'anzang', !!zhu?.shan) : '';
  const tight = it.id === 'dongtu' ? workTight(c, d.date, (id) => c.choices[id]?.date) : '';
  return (
    <div className="pro-free">
      <p><small>{tidy(`${behind ? `排在${behind}之后挑「${lbl}」` : `单看「${lbl}」`}，${URGENT_SANG.has(ev) ? '最近可以优先考虑' : `${Number(d.date.slice(5, 7))}月里${d.tier === '平' ? '相对好的' : '最好的'}一天`}`)}</small><b>{tidy(dateLabel(d.date))}</b> <em className={`seal ${d.tier === '上吉' ? 'is-top' : ''}`} data-lv={d.tier}>{d.tier}</em></p>
      {sooner && <small>{tidy(`更早的有${md(sooner.date)}「${sooner.tier}」，赶时间的可以用。`)}</small>}
      {tight && <p className="pro-warn" role="note">{tidy(tight)}</p>}
      {!ZANG_EV.has(ev) && yearEnd(ev, d.date) && <small>{tidy('这天在过年（除夕到初三），多数人不挑这几天办。')}</small>}
      {rows.length > 0 && <small>{cutAfter(`${bookTally(rows)}。${bookNos(rows) ? `${bookNos(rows)}。` : ''}${flat && `${flat}，所以是「平」。`}`, '。') /* 分号处不断行（盲审三 t25f-12） */.map((x) => <span key={x}>{tidy(x)}</span>)}</small>}
      {d.late ? <small>{tidy(`这天${bjLocal(d.late, d.date)}。`)}</small> : d.nh && <small>{tidy(`${nhSay(d.nhAt)}。`)}</small>}
      <a className="pro-later" href={`${go(d.date.slice(0, 7), d.date)}&look=1` /* 直接停在那天，不停在月历最上头（盲审七 y12f-12） */} onClick={take}>{tidy('看这天的黄历 ›') /* 逐条依据要会员，不说「完整依据」（盲审六 x39f-2） */}</a>
    </div>
  );
}
/** 装修入伙后一件比前一件（工期）最多晚几天还算「贴着工期」（第十轮 v12-N3）。 */
const TIGHT_DAYS = 30;
/** 空着时和别的框一样高，字多了跟着长（field-sizing 老 iPhone 不认：后面垫一份看不见的同样的字，见 pro.css）。 */
const Grow = (p: ComponentProps<'textarea'>) => <span className="pro-grow" data-v={String(p.value ?? '')}><textarea rows={1} {...p} /></span>;
function ItemPanel({ freeDays, it, c, hourWho, follow: fo, bound, cap, retryPicked, lockWhen, next: next0, nextDown, dateOf, owners, picked, months, placeShan, warns, onLater: later0, onGo, onFree, days, error, onRetry, member, free, first, last, zhu, couple, raw, onChoice, onPicked, nextUp, onAllFrom: all0, onMore: more0, others, shanDays }: { freeDays?: FreeDays; onPicked?: (li: boolean) => void; nextUp?: { label?: string; go: () => void }; onAllFrom?: (m: string) => void; onMore?: () => void; onRetry?: () => void; lockWhen: string; free: boolean; first: boolean /* 免费版那句「开通会员后……」只在头一张卡说 */; last: boolean /* 「定稿要会员」只在摊开的最后一张卡说 */; it: KeItemDef; c: Commission; hourWho: string; follow?: { month: string; after: string; wed?: boolean }; bound?: { date: string; strict: boolean; label: string }; cap?: { date: string; strict: boolean; label: string; of?: string }; retryPicked?: () => void; next?: string | null; nextDown?: { year: number; why: string[] } | null; dateOf: (id: string) => string | undefined; owners: Record<string, string>; picked: { day: Judged | null; error: unknown } | null; months: string[]; placeShan?: string; warns: { text: string; pair?: true }[]; onLater: (from: string | undefined) => void; onGo: (id: string) => void; /** 这几件的日子放开；返回撤回 */ onFree: (ids: string[]) => () => void; days: Judged[] | null; error: unknown; member: boolean; zhu?: Zhu; couple: Couple | null; raw: ItemChoice; onChoice: (p: Partial<ItemChoice>) => void; others: { it: KeItemDef; days: Judged[] | null; wait?: boolean; next?: string | null; zhu?: Zhu; from?: { date: string; label: string } }[]; shanDays?: AlmanacShanAnswer | null }) {
  const home = !!c.home;
  const choice: ItemChoice = c.choices[it.id] ?? {}; // raw 是格子里的原话，choice 是算数的那份（saidOf）
  const [cmp, setCmp] = useState<string[]>([]);
  // 点了「往后看」「回到这份的月份」：重新取数时这张卡先缩后长，屏幕会停在下面几张卡上——停回这张卡的开头（盲审三 t08m-2）
  const moved = useRef(false);
  const go = <A extends unknown[]>(f: (...a: A) => void) => (...a: A) => { moved.current = true; f(...a); };
  const onLater = go(later0), onAllFrom = all0 && go(all0), onMore = more0 && go(more0);
  useEffect(() => {
    if (!moved.current) return;
    if (days) moved.current = false;
    document.getElementById(`pro-item-${it.id}`)?.scrollIntoView?.({ block: 'start' });
  }, [days, months[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  // 第三十三批 4-04：定了日子就只留那一天，候选、比较、自定日期都收起；点「换一天」再摊开（成服照礼排，本来就只有一天，不收）
  const [browse, setBrowse] = useState(false);
  // 第五轮 G-10：候选先列前 5 张，其余点开再列（已定的那张总列出）
  const [all, setAll] = useState(false);
  // 已经过去的日子不当候选（AI 用户 u2）
  const today = ymd(new Date());
  const pickedMine = useMemo(() => comingDates(''), []); // 选日子里定好的日子：这张卡打开时读一次本机的
  const grave = it.ruleEvent === 'anzang';
  // 1.23.0（F-34，D-0020）：婚嫁日课的纳采、安床也看新人——冲新郎或新娘生肖的日子不列（同嫁娶）
  // 第四轮 G-34、G-27：入宅日课也不列冲宅主、女主人生肖的日子（同婚嫁不列冲新人的；等级不改，师傅自定仍可定）
  // D-0023 第 15 点：宝宝日课冲、刑家里其他人只印在核对单；第六轮 A-12：候选卡与核对单同一份（xphOf）
  const xph = (d: Judged) => (grave ? [] : xphOf(c, it.id, it.ruleEvent, d.ganzhi[1], d.zonghe?.xz?.good));
  // 1.27.0（D-0023 第 5 点，A-13）：入宅等日课不再隐去冲家里人的日子——冲主事的那位服务器已判不宜（不会是候选），冲另一位只提醒、照列并标冲谁
  const chongNew = (d: Judged) => c.type === 'marriage' && chongNewlywed(it.id, d.ganzhi, couple);
  // 第十一轮 r11-4：资料里勾了「忌三娘煞」的，订婚、过大礼、嫁娶不列这几天
  const sanDay = (d: Pick<Judged, 'lunarLabel'>, ev = it.ruleEvent) => !!c.noSanniang && !!sanniangSay(d.lunarLabel, ev);
  const pool = (days ?? []).filter((d) => !chongNew(d) && !sanDay(d)).map(htClean);
  const sanN = (days ?? []).filter((d) => d.date >= ymd(new Date()) && isGood(d) && !chongNew(d) && sanDay(d)).length; // 第八轮三 A1：最吉卡「要留意」也不再列重复的回头贡杀原话
  // 1.23.0（G-28）：安葬同一等级里，《永吉》该山本月列入的排前（不改等级）
  const yj = (d: Judged) => (grave && shanDays?.days[d.date]?.anzang ? 1 : 0);
  // 1.27.0（D-0023 第 10 点）：家有孕妇，这个月胎神在床的，安床同一等级里排后、不当最吉（不改等级）
  // 1.28.0（D-0024 第 7、13 点）：日胎神正在床的那天安床同级排后；胎神在灶的月份安灶同安床（与选日子同一份 taishenPrefer）
  // 1.28.0（D-0024 第 16 点）：婚嫁鬼月、中元同级排后在服务器排序键里（server/almanac.ts zongOf），日课单与选日子同一排序
  const prefer = grave && shanDays ? { of: yj, loss: '《永吉通书》本山本月没有列入' } : c.pregnant && (it.ruleEvent === 'anchuang' || it.ruleEvent === 'anzao') ? taishenPrefer(it.ruleEvent, c.due) /* 第八轮 R4-2：过了预产期的日子不按孕妇排 */ : it.ruleEvent === 'kaiye' ? { of: (d: Judged) => (chongWho(c, it.id, d.ganzhi).length ? 0 : 1), loss: (d: Judged) => `这天冲${chongWho(c, it.id, d.ganzhi).join('、')}，同级排在后面` } /* 和选日子同一个先后：先给不冲合伙人的（r20c-4） */ : undefined;
  // 1.26.0（D-0022 第 12 点）：安葬按离今天最近的可用日子排（等级照标）
  const urgent = !!it.ruleEvent && URGENT_SANG.has(it.ruleEvent);
  // 第六轮根因（出日课按名次取日子）：有前一件（满月、百日）的，从它之后最近的好日子排起（G-07、G-04、G-11）；丧事按日期，交节当天只有夜里能用的排最后（G-10）
  // 第七轮 x8、k7、k11：婚嫁的安床按婚期往前挑（嫁娶定了以后，离婚期近的在前）；婚期没定时不跟着纳采排，按好坏排，并提示先定婚期
  // fix16 C1-24：婚期还没定时，按嫁娶眼下列第一的那天（纳采定了是纳采之后最近的好日子，同嫁娶那一项的排法）往前挑——按页面从上往下点，安床不再把婚期挤到几个月后
  // 定了安床以后，嫁娶跟着安床换了所看的月份，眼下那天会变：沿用定之前那一天，免得刚点「定为此日」的卡跳了位置
  const guessRef = useRef<{ key: string; w?: { date: string; strict: boolean; label: string; guess: true } } | undefined>(undefined);
  // 第十一轮 r11-2：过大礼（订婚）和婚期至少隔 WED_GAP 天；婚期只往「前面排得下过大礼」的日子猜，一天都没有的就不猜（noRoom）
  const preWed = it.id === 'nacai' || it.id === 'dinghun';
  const roomFor = (w: string) => (['dinghun', 'nacai'] as const).every((x) => {
    const ds = !c.items.includes(x) || dateOf(x) ? null : x === it.id ? pool : others.find((o) => o.it.id === x)?.days;
    return !ds || ds.some((d) => d.date >= today && d.date <= plusDays(w, -WED_GAP) && isGood(d) && !noHourDay(d) && !sanDay(d, 'dinghun') && !chongNewlywed(x, d.ganzhi, couple));
  });
  const guess0 = (() => {
    // 第八轮 F25 C（D-0035）：纳采也一样——婚期没定时按嫁娶眼下最近的好日子往前排
    if (c.type !== 'marriage' || (it.id !== 'anchuang' && !preWed) || (it.id === 'anchuang' ? cap : dateOf('jiaqu')) || !c.items.includes('jiaqu')) return undefined;
    const key = `${bound?.date ?? ''}`;
    if (choice.date && guessRef.current?.key === key) return guessRef.current.w;
    const jb = candBound(c, 'jiaqu', dateOf); // 嫁娶自己的下限（纳采当天不能嫁娶）
    const jd = (others.find((o) => o.it.id === 'jiaqu')?.days ?? []).filter((d) => d.date >= today && afterBound(d.date, jb) && isGood(d) && !noHourDay(d) && !sanDay(d, 'jiaqu') && !chongNewlywed('jiaqu', d.ganzhi, couple));
    const js = sinkAll(jd.sort(compareWith()), (d) => Number(!!newYearDay(d.date)), (d) => lateAny(c, 'jiaqu', d)); // 同嫁娶那一项的排法（N40-10：过大礼定没定都一样）
    const w = js.find((d) => roomFor(d.date));
    if (js.length && !w) return 'none' as const;
    // 第八轮 F25 C：所看的月份里婚期一天都没有的，按服务器往后找到的最早那天往前排
    const nx = others.find((o) => o.it.id === 'jiaqu')?.next;
    const out = w ? { date: w.date, strict: true, label: w === js[0] ? `「嫁娶（迎亲）」眼下排第一的好日子（${md(w.date)}）` : `「嫁娶（迎亲）」里前面排得下${it.id === 'dinghun' ? '订婚' : '过大礼'}的好日子（${md(w.date)}）`, guess: true as const } : nx && nx > today && !jd.length ? { date: nx, strict: true, label: `「嫁娶（迎亲）」最早能办的日子（${Number(nx.slice(0, 4))}年${md(nx)}）`, guess: true as const } : undefined;
    if (!choice.date) guessRef.current = { key, w: out };
    return out;
  })();
  const wedGuess = guess0 === 'none' ? undefined : guess0;
  const noRoom = preWed && guess0 === 'none';
  // 婚期的资料还没回来：先不列，免得按好坏排了一遍、资料到了又按婚期重排，正要点的那天换了位置
  const waitWed = c.type === 'marriage' && (it.id === 'anchuang' || preWed) && !dateOf('jiaqu') && !!others.find((o) => o.it.id === 'jiaqu')?.wait;
  const wedAt = preWed ? dateOf('jiaqu') ?? wedGuess?.date : undefined;
  const tooNear = (d: Pick<Judged, 'date'>) => !!wedAt && d.date < wedAt && d.date > plusDays(wedAt, -WED_GAP);
  const toWed: { date: string; strict: boolean; label: string; guess?: boolean } | undefined = c.type === 'marriage' && it.id === 'anchuang' ? cap ?? wedGuess : preWed ? wedGuess : undefined;
  const near = c.type === 'marriage' && (it.id === 'anchuang' || !!toWed) ? false : !!bound;
  // 第八轮二轮 pick#9（R7-4、F06）：开业开店日课第一件（一般是签约）也从最近的好日子排起，不按好的在前把后几件推出所看的月份；除夕、初一照 F06 不当第一张
  const firstNear = isShop(c.type) && !bound && KE_TYPES[c.type].items.find((i) => c.items.includes(i.id))?.id === it.id;
  // 第十轮 y3-B4：入宅定了，安床按离入宅近的挑
  const moveIn = it.id === 'anchuang' && isZhai(c.type) ? dateOf('banjia') : undefined;
  // N40-5、N40-10、N40-11：后面几件不因前一件定没定换排法——都是等级先比、好的在前（原来定了前一件就改成近的在前，次吉排到上吉前面）；
  // 照旧按日子先后的只有：宝宝日课（D-0023 第 15 点）、入宅以后的安床、开店第一件（D-0036 第 8 条）
  const byNear = firstNear || (near && (c.type === 'baobao' || !!moveIn));
  const holMod = useRemote(holRegion() ? 'holidays' : null, () => import('../domain/holidays')).data;
  const holOf = (d: string) => (holMod ? holMod.holidayOf(d, holRegion() as HolidayRegion) : null);
  // D-0036 第 8 条：开业开店日课第一件（一般是签约）逢法定假日（按「日历标假日」那个地区；调休上班日不算）同级排后、不当第一张——多数单位放假，签约、办手续不便
  const holLate = (d: Pick<Judged, 'date'>) => firstNear && !!holOf(d.date) && !holOf(d.date)!.work;
  // 第八轮 F30、K12、F06（D-0035）：同一等级里，冲主事人、本命日、俗忌日、除夕初一、开业逢鬼月的排后（等级不变）；安床冲嫁日（K2-4）排后
  const wedClash = (d: Judged) => !!toWed && it.id === 'anchuang' && (ZHI.indexOf(d.ganzhi[1]) + 6) % 12 === ZHI.indexOf(dayGzOf(toWed.date)[1]);
  // 第八轮二轮 pick#4（y3-B1）：按日期挑的安床、安灶，家有孕妇时胎神在床、在灶的日子同档排后、不当第一张（同选日子 taishenPrefer）
  // 第九轮 J2（k13-B1）：安灶这天日胎神正在灶的，同安床「日胎神正在床」同级排后（taishenRank 只认床，这里补灶）
  const tsLate = (d: Judged) => (!!prefer && 'notTop' in prefer && prefer.of(d) < 2) || (!!c.pregnant && it.ruleEvent === 'anzao' && pregnantOn(true, d.date, c.due) && taishenDayHit(d.ganzhi, 'anzao'));
  // D-0037 Q1、Q2：跨档排后（喜事俗忌 zonghe.jump；家有孕妇胎神 taishenPrefer.jump）——按日子挑的列表也照这个排（pro.ts nearOrder、wedOrder）
  const jq = (d: Judged) => jumpWith(prefer)(d);
  // D-0037 Q3：宴客赤口、破家日，书点名的伏断、横天伏断（服务器 zonghe.back），同级排后
  const shu = (d: Judged) => shuBackOf(d);
  // 第十轮 p18-2、v12-N1：交节当天时辰只剩一两个的，只在同一等级里排后（RANK_RULE），原来整个排到「平」后面
  const hourLeft = (d: Judged) => (noHourDay(d) ? '能用的时辰不在平常办事的时段' : bjLocal(lateHead(d.cautions), d.date));
  // D-0039：开店的合伙人（最多三位）只提醒冲谁，同一等级里没冲到的排前，等级不变
  const partnerHit = (d: Judged) => (isShop(c.type) ? chongFamilyOf({ family: c.family?.filter((p) => p.rel === '合伙人') }, d.ganzhi) : []);
  // 今天这件事能用的钟点过了的，有别的日子时排最后（同选日子 goneToday；盲审三 t07m-2）；丧事不能等，照旧
  const gone = (d: Pick<Judged, 'date' | 'zonghe'>) => d.date === today && !!it.ruleEvent && goneToday(it.ruleEvent, d, new Date().getHours());
  const hoursN = (d: Judged) => [...(onlyHours(d, it.ruleEvent ?? undefined)).matchAll(/(\d+)–(\d+)/g)].reduce((n, m) => n + Number(m[2]) - Number(m[1]), 0);
  /** 装修开工落在「土王用事」里：不点开也看得到（第七轮 y53f-E）。 */
  const tuWangOf = (d: Judged) => (it.ruleEvent === 'zhuangxiu' && d.cautions.some((x) => x.startsWith('土王用事')) ? '在「土王用事」期间，古书忌动土：屋里装修照常，要挖地、动地基的另挑一天' : '');
  const lateOne = (d: Judged) => gone(d) || lateAny(c, it.id, d, urgent) || tsLate(d) || (it.ruleEvent === 'kaiye' && ghostMonth(d.date)) || wedClash(d) || holLate(d) || tooNear(d) || partnerHit(d).length > 0;
  // 排后的那一天为什么（最上面那张让开时说）
  const lateWhys = (d: Judged, top?: Judged) => [gone(d) && '这天是今天，好用的钟点都过了', chongWho(c, it.id, d.ganzhi).length && `这天冲${chongWho(c, it.id, d.ganzhi).join('、')}`, benmingWho(c, it.id, d.ganzhi).length && `这天是${benmingWho(c, it.id, d.ganzhi).join('、')}的本命日`, newYearDay(d.date) && `这天是${newYearDay(d.date)}`, sujiNames(d.cautions)[0] && !(newYearDay(d.date) && /除夕|初一/.test(sujiNames(d.cautions)[0])) /* 上一句已说 */ && `逢${sujiNames(d.cautions)[0]}`, it.ruleEvent === 'kaiye' && ghostMonth(d.date) && '在农历七月（鬼月）', wedClash(d) && '和婚期相冲（新床最忌冲嫁日）', d.nh && (noClean(d) ? `好时辰都和新人${noClean(d)}` : '没有好钟点'), tooNear(d) && `距婚期不到 ${WED_GAP} 天`, partnerHit(d).length && `这天冲${partnerHit(d).join('、')}`, holLate(d) && !newYearDay(d.date) /* 除夕、初一上面已说 */ && `这天是${holOf(d.date)!.name.replace(/，部分州$/, '')}，放假，多数单位不办公，签约、办手续不便`, shu(d).length && `逢${shu(d).join('、')}`, lateDay(d) && !(top && hoursN(top) && hoursN(top) <= hoursN(d) && (tsLate(d) || sujiDay(d.cautions)) /* 排第一的钟点更少，真正分先后的是别的（第七轮 y53f-G） */) && (d.cautions.some((x) => LATE_RE.test(x) && /交[^，；]{2}[，；]|交节/.test(x)) && (sameHours(d, top) || (!!top && !!onlyHours(top))) /* 排第一的自己也只有一段能用，不拿钟点说事（s09m-3）；不交节的照实说钟点，不都写成「交节」（盲审六 x07m-2） */ ? '这天交节' : `这天${hourLeft(d)}`), tsLate(d) && (it.ruleEvent === 'anzao' && !taishenMonthWarn(d.lunarLabel, 'anzao') ? '这天胎神正在灶（家有孕妇）' : (typeof prefer!.loss === 'string' ? prefer!.loss : prefer!.loss(d)).replace(/（家有孕妇，[^）]*）/, '（家有孕妇）'))].filter((x): x is string => !!x);
  // N40-4：只说真正分出先后的：最前面那天也有的不算
  const lateWhy = (d: Judged, top?: Judged) => lateWhys(d, top).filter((x) => !top || !lateWhys(top).includes(x)).join('、');
  // 第九轮 J2（k18-B3、k13-B1）：丧事按日子先后时只免俗忌让开，本命日、胎神在床（灶）照样同级排后（F30 B、D-0024 第 7 条）
  const urgentLate = (d: Judged) => lateDay(d) || benmingWho(c, it.id, d.ganzhi).length > 0 || tsLate(d);
  // 第九轮回归（k18-B1、k18-B3）：按日子先后排时，冲人、本命日、俗忌（清明、鬼月等）、书点名之忌只同级排后——位置让给后面第一个同等级的日子，不排到次吉后面；
  // 跨档的只有胎神当天在床（灶）、除夕初一（D-0037 Q1、Q2 B；赤狗、元宵等服务器 zonghe.jump 已由 jq 排好）
  // 胎神当天、除夕初一两样都占的（如除夕又逢胎神在床），排在只占一样的后面
  const cross = (d: Judged) => Number(tsLate(d)) + Number(!urgent && !!newYearDay(d.date));
  const sameLate = (d: Judged) => lateDay(d) || !!d.nh || shu(d).length > 0 || chongWho(c, it.id, d.ganzhi).length > 0 || benmingWho(c, it.id, d.ganzhi).length > 0 || (!urgent && sujiDay(d.cautions) && !newYearDay(d.date)) || (it.ruleEvent === 'kaiye' && ghostMonth(d.date)) || wedClash(d) || holLate(d) || partnerHit(d).length > 0;
  // N39g-6：新床大忌冲嫁日，这天不当推荐——离婚期两个月里有别的日子就先放那天；真没有，卡上「要留意」头一句就说
  const noClash = (xs: Judged[]) => { const ok = xs[0] && wedClash(xs[0]) ? xs.filter((d) => !wedClash(d) && !tooNear(d) && Math.abs(Date.parse(toWed!.date) - Date.parse(d.date)) <= 60 * 86_400_000) : [], to = ok.find((d) => !sameLate(d) && !cross(d)) ?? ok[0]; return to ? [to, ...xs.filter((d) => d !== to)] : xs; };
  // 开店先定了开张、装修还没定：签约签得太晚，装修就赶不上，那几天排最后、写明（盲审五 w07m-6）
  const workCap = firstNear && c.items.includes('dongtu') && !dateOf('dongtu') ? candCap(c, 'dongtu', dateOf) : undefined;
  const tooLate = (d: Pick<Judged, 'date'>) => !!workCap?.of && d.date > workCap.date;
  const tooLateSay = workCap?.of ? `签了再装修，赶不上${/（再晚就赶不上(.+)）$/.exec(workCap.label)?.[1] ?? workCap.of}` : '';
  const goneLast = (xs: Judged[]) => [...xs.filter((d) => !gone(d)), ...xs.filter(gone)];
  const sink = (xs: Judged[]): Judged[] => workCap && xs.some(tooLate) && !xs.every(tooLate) ? [...sink(xs.filter((d) => !tooLate(d))), ...sink(xs.filter(tooLate))] : goneLast(noClash(((ys: Judged[]) => [...ys.filter((d) => !tooNear(d)), ...ys.filter(tooNear)])(urgent ? sinkTier(xs, tierOf, urgentLate, urgentLate, false) : toWed || byNear ? [sameLate, (d: Judged) => !!d.nh].reduce((ys, f) => sinkTier(ys, (d) => bandOf(d) + tierOf(d) + cross(d), f, f, true, (e, d) => bandOf(e) === bandOf(d) && cross(e) === cross(d) && TIERS.indexOf(tierOf(e)) <= TIERS.indexOf(tierOf(d))), sinkCrossed(xs, cross)) : sinkAll(xs, cross, lateOne))));
  /** 离婚期更近、却没排第一的几天，各说为什么。 */
  const nearerWhy = (xs: Judged[], top: Judged) => [xs.filter((d) => sujiDay(d.cautions)), ...xs.filter((d) => !sujiDay(d.cautions)).map((d) => [d])].filter((g) => g.length).map((g) => (sujiDay(g[0].cautions) || !lateWhy(g[0], top) ? pushedWhy(g, '距婚期更近') : `${md(g[0].date)}距婚期更近，但${lateWhy(g[0], top)}`)).join('；');
  // 第九轮（w6、v15 等 13 人）：丧事日课的成服照礼排——过世后第三天起连列几天，按日子先后，不拿等级当门槛（等级照写）
  const li = chengfuSpan(c, it.id, today);
  const good0 = li ? pool.filter((d) => d.date >= li.from && d.date <= li.to) : sink(toWed ? wedOrder(pool.filter((d) => d.date >= today && isGood(d) && !noHourDay(d)), toWed) : urgent || byNear ? nearOrder(pool.filter((d) => d.date >= today && isGood(d) && !noHourDay(d)), urgent, c.type !== 'baobao', today, jq) : pool.filter((d) => d.date >= today && isGood(d) && !noHourDay(d)).sort(compareWith(prefer))); // 1.27.0（D-0023 第 2 点）：这件事的时段里没有能用时辰的不当候选
  // 第五轮裁决 37（G-07）：后一件的候选只列前一件定的日子之后的；第六轮 G-72：先定了后面的，前面的只列它之前的；D-0023 第 15 点：宝宝最多看到满月、百日后 30 天。已定的那天照列
  const inRange = (d: Pick<Judged, 'date'>) => afterBound(d.date, bound) && beforeCap(d.date, cap);
  // 第八轮三 A2（finA pro#10）：婚期没定、暂按嫁娶最近的好日子往前排时，暂按的那天和以后的不当纳采候选（不挂「最好」、不能直接定）；前面一天都没有时照旧列
  const guessCut = !!toWed?.guess && pool.some((d) => d.date >= today && isGood(d) && !noHourDay(d) && inRange(d) && beforeCap(d.date, toWed));
  // 定过、现在排不进前后几件之间的那天不进列表、不进推荐卡：单写一句「你自己定的这天……」（深 14）
  const inBound = (d: Pick<Judged, 'date'>) => inRange(d) && (!guessCut || beforeCap(d.date, toWed));
  const guessN = guessCut ? pool.filter((d) => d.date >= today && isGood(d) && !noHourDay(d) && inRange(d) && !beforeCap(d.date, toWed) && d.date !== choice.date).length : 0;
  // D-0023 第 15 点：宝宝日课没填生日，不给通用的日子，先请填生日
  // 第十轮 v12-N3：装修入伙第一张贴着工期——次吉以上的要再等一个多月时，先放最近能用的「平」，更晚更好的在卡头、列表里照标（等级不变）
  const good0b = toWed ? sink(wedOrder(good0.filter(inBound), toWed, jq)) : good0.filter(inBound);
  const headDay = ((xs: Judged[]) => {
    if (!near || urgent || byNear || !xs[0]) return undefined;
    const gapOf = (d: Judged) => (Date.parse(d.date) - Date.parse(bound!.date > today ? bound!.date : today)) / 86_400_000;
    if (c.type !== 'zhuangxiu' || gapOf(xs[0]) <= TIGHT_DAYS) return undefined;
    const soon = xs.filter((d) => d.date < xs[0].date && !lateDay(d) && !lateOne(d)).sort((a, b) => (a.date < b.date ? -1 : 1));
    return soon.find((d) => TIERS.indexOf(tierOf(d)) <= 1 && gapOf(d) <= TIGHT_DAYS) ?? soon[0];
  })(good0b);
  const good1a = headDay ? [headDay, ...good0b.filter((d) => d !== headDay)] : good0b;
  /** 最上面那张是按日子先后挑出来的（卡头写「最近…」）。 */
  const dated = byNear || !!headDay;
  // 第十轮 y3-B4、v5-N7、v12-B2：入宅定了，同一天安床也合适的先推同一天（同选日子「再加一件事」），不叫人空等几天没床睡；家有孕妇、胎神当天或这个月在床的不推
  // 满月酒、剃胎头也一样：一件定了，另一件那天也是好日子的先推同一天（盲审五 w34m-4）
  const kidOn = it.id === 'manyue' ? dateOf('titai') : it.id === 'titai' ? dateOf('manyue') : undefined, sameName = kidOn ? (it.id === 'manyue' ? '剃胎头' : '满月酒') : '入宅';
  const together = moveIn ? good1a.find((d) => d.date === moveIn && !(prefer && prefer.of(d) < 2)) : kidOn ? good1a.find((d) => d.date === kidOn && TIERS.indexOf(tierOf(d)) <= 1) : undefined;
  const good1 = together ? [together, ...good1a.filter((d) => d !== together)] : good1a;
  // 第十轮 p15-4：满月酒、剃胎头哪几天能同一天办
  // s10m-2：出殡、安葬也一样——多数人家同一天办，原来照推荐定会隔十几天，一句没提
  const twinId = ({ manyue: 'titai', titai: 'manyue', chubin: 'anzang', anzang: 'chubin' } as Record<string, string>)[it.id];
  const twin = twinId && c.items.includes(twinId) ? others.find((o) => o.it.id === twinId) : undefined;
  const twinDays = twin?.days ? sameDays([good1, twin.days.filter((d) => d.date >= today)]).filter((x) => x.ok) : [];
  const cut = good0.filter((d) => !afterBound(d.date, bound) && d.date !== choice.date).length;
  const cutHigh = good0.filter((d) => afterBound(d.date, bound) && !beforeCap(d.date, cap) && d.date !== choice.date).length;
  // 第七轮 R16（w4）：不能同一天的两件（G-34：签约、安门、装修开工要早于开张），同一天那天也不列，说成「同一天和早于……」，不只说「早于」
  const sameLow = !!bound?.strict && good0.some((d) => d.date === bound.date && d.date !== choice.date);
  const sameHigh = !!cap?.strict && good0.some((d) => d.date === cap.date && d.date !== choice.date && afterBound(d.date, bound));
  const needCouple = it.needs.includes('couple') && !couple;
  // 第五轮 G-14、G-22：只知一方生肖，按这一方挑，写明
  const one = c.type === 'marriage' && !!couple && !couple.bride !== !couple.groom ? (couple.bride ? ['女方', '男方'] : ['男方', '女方']) : null;
  // 2026-12-14 交互自查：点第三天「比较」换下最早那天，说一声；比较表上下都能收起，收起后候选列表翻回眼前
  const [cmpNote, setCmpNote] = useState('');
  const reopen = () => {
    setBrowse(true);
    requestAnimationFrame(() => document.getElementById(`pro-item-${it.id}`)?.focus({ preventScroll: true })); // 按钮没了，焦点留在这一项
  };
  const toggleCmp = (d: string) => {
    setCmpNote(cmp.includes(d) || cmp.length < 2 ? '' : `已换下${md(cmp[0])}，现在比较${md(cmp[1])}和${md(d)}（一次比两天）。`);
    setCmp(cmp.includes(d) ? cmp.filter((y) => y !== d) : [...cmp, d].slice(-2));
    // 对比表在候选下面好几屏外，选满两天就带过去（盲审 s07、s08、s09 都以为没反应）
    if (!cmp.includes(d) && cmp.length) requestAnimationFrame(() => document.getElementById(`cmp-${it.id}`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }));
  };
  const listHead = useRef<HTMLParagraphElement>(null);
  const closeCmp = (to?: string) => {
    setCmp([]);
    setCmpNote('');
    requestAnimationFrame(() => (to ? document.getElementById(`cand-${it.id}-${to}`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' }) : backIntoView(listHead.current)));
  };
  // 第六轮 G-08、M-10：前一项改了、候选重排（或重新取数）后，比较的日子可能已不在候选里：拿不到的不比，不崩
  const cmpDays = cmp.map((d) => (days ?? []).find((x) => x.date === d && good1.some((g) => g.date === d))).filter((d): d is Judged => !!d);
  const cmpGone = cmp.length > cmpDays.length && !!days;
  const rank = useMemo((): ReturnType<typeof rankMonth> => {
    if (li) return { best: [], worst: [], behind: [] }; // 成服照礼排：不挑「最近能用」，列表按日子先后、第一张就是第三天
    const ps = pool.filter((d) => d.date >= today && inBound(d));
    // 按日期挑的：最前面那张是「最近的好日子」——先找次吉以上，没有才用平；交节当天只有夜里能用的不当这一张
    const top = (d: Judged) => isGood(d) && !noHourDay(d) && (urgent || TIERS.indexOf(tierOf(d)) <= 1);
    const hasTop = ps.some(top);
    // 第七轮 x9：宝宝日课同选日子满月酒（kidFrom：从满月、百日起按远近，不因鬼月往后推），「最近的好日子」和选日子「最近能用」同一天
    const kid = c.type === 'baobao' && bound ? { kidFrom: bound.date, kidLabel: bound.label.replace(/（.*$/, '').replace(/[「」]/g, '') } : {};
    if (toWed) {
      // 第一张就是离婚期最近的好日子（和下面列表第一张同一天）
      const g = sink(wedOrder(ps.filter((d) => isGood(d) && !noHourDay(d)), toWed, jq));
      const r0 = rankMonth(ps, false, prefer, { byDate: true, sang: false }); // 第九轮回归 N2：丧事那句「这天逢农历七月，介意的用…」是说 rankMonth 自己的第一张，不挂到这里的第一张上
      // C1-23：比第一张离婚期近、因俗忌排后的，说原因，不说「离婚期远」
      return { ...r0, best: g.slice(0, 1), behind: g.slice(1, 4).map((d) => ({ date: d.date, why: `「${tierOf(d)}」，${d.date > g[0].date && beforeCap(d.date, toWed) ? nearerWhy([d], g[0]).replace(/^\S+?距婚期更近，但/, '距婚期更近，但') : !beforeCap(d.date, toWed) ? `在${toWed.label}之后` : `比${md(g[0].date)}距婚期远`}` })), byDate: true };
    }
    const r0 = rankMonth(urgent || dated ? ps.filter((d) => !isGood(d) || (hasTop ? top(d) : !noHourDay(d))) : ps, c.type !== 'marriage', prefer, { byDate: urgent || dated, sang: urgent, ...kid });
    // 并列的几天里有好钟点的才盖「最吉」；都没有的照旧，卡头直说「这天没有好钟点」
    const r = r0.best.some((d) => !d.nh) ? { ...r0, best: r0.best.filter((d) => !d.nh) } : r0;
    // 第八轮 F30、F06：最上面那张和下面列表第一张同一天（冲主事人、本命日、俗忌日、除夕初一同级排后、不当第一张）
    // 第九轮 J10（u2-B3）：婚期已定，嫁娶卡不按后定的安床重排、像在劝人改婚期。
    // N39g-1：也不跟着他点的走（点了 10月4日「平」，卡就改口夸 10月4日）——放的是点的时候推荐的那天；老单子没记的，他定的不比推荐的差才放他定的
    const wed0 = c.type === 'marriage' && it.id === 'jiaqu' && choice.date ? ps.find((d) => d.date === choice.rec?.date && isGood(d)) ?? (choice.custom ? undefined : ps.find((d) => d.date === choice.date && isGood(d))) : undefined;
    // 老单子没记当时推荐哪天的：他定的那天没有好钟点、同级里另有的，章归有好钟点的那天
    const nhOver = (d?: Judged) => !!d?.nh && !!good1[0] && !good1[0].nh && tierOf(good1[0]) === tierOf(d);
    const fixedWed = wed0 && !nhOver(wed0) && r.best[0] && TIERS.indexOf(tierOf(wed0)) <= TIERS.indexOf(tierOf(r.best[0])) ? wed0 : undefined;
    if (fixedWed && r.best[0]?.date !== fixedWed.date) return { ...r, best: [fixedWed], lead: undefined, behind: r.behind.filter((b) => b.date !== fixedWed.date) };
    const g0 = good1[0];
    // 第九轮回归（k18-B1、k18-B3、Q1 清明）：按日子先后排的，最上面那张就是列表第一张（同级排后、跨档都在 sink 里排好了），不另按 rankMonth 的俗忌让法
    if (g0 && r.best[0] && r.best[0].date !== g0.date && (urgent || (dated && c.type !== 'baobao') || (!!kidOn && g0 === together) || (c.type !== 'baobao' && lateOne(r.best[0]) && !lateOne(g0)) || nhOver(r.best[0]) || cross(r.best[0]) > cross(g0) || jq(r.best[0]) > jq(g0))) {
      const b = r.best[0];
      const alt = urgent && sujiDay(g0.cautions) ? good1.slice(1).filter((d) => !chongWang(d) && !sujiDay(d.cautions)).reduce<Judged | undefined>((a, d) => (!a || TIERS.indexOf(tierOf(d)) < TIERS.indexOf(tierOf(a)) ? d : a), undefined) : undefined;
      const sn = alt ? sujiNames(g0.cautions)[0] ?? '' : '';
      const whyOf = (d: Judged) => [chongWang(d) && '这天冲过世的人的生肖（已降一等）', lateWhy(d, g0)].filter(Boolean).join('、');
      const behind = (urgent || dated ? good1.slice(1, 4) : [b]).map((d) => ({ date: d.date, why: `「${tierOf(d)}」，${whyOf(d) && (d.date < g0.date || TIERS.indexOf(tierOf(d)) <= TIERS.indexOf(tierOf(g0))) ? `${d.date < g0.date ? '更早，但' : ''}${whyOf(d)}，有别的日子时不排第一` : d.date < g0.date ? `更早${together ? `，但和${sameName}不是同一天` : TIERS.indexOf(tierOf(d)) > TIERS.indexOf(tierOf(g0)) ? '，但等级低一些' : ''}` : `比${md(g0.date)}晚${TIERS.indexOf(tierOf(d)) < TIERS.indexOf(tierOf(g0)) ? '（等级更好，时间来得及的可以等这天）' : ''}`}` }));
      return { ...r, best: [g0], lead: alt ? `${sn.startsWith('寅日') ? '这天是寅日，老口诀说寅日不祭' : `这天逢${sn.replace(/（.*$/, '') || '民间俗忌'}`}，介意的用${md(alt.date)}（${tierOf(alt)}）` : undefined, behind: urgent || dated ? behind : [...behind, ...r.behind.filter((x) => x.date !== g0.date && x.date !== b.date)].slice(0, 3) };
    }
    // 第九轮 J2（k18-B1）：比最上面那张更早、一样好或更好，只因冲人、本命日、俗忌排后的，卡头也说出来
    const b0 = r.best[0];
    const early = b0 && !urgent ? good1.filter((d) => d.date < b0.date && TIERS.indexOf(tierOf(d)) <= TIERS.indexOf(tierOf(b0)) && lateOne(d) && !r.behind.some((x) => x.date === d.date)).slice(0, 2) : [];
    return early.length ? { ...r, behind: [...early.map((d) => ({ date: d.date, why: `「${tierOf(d)}」，更早，但${lateWhy(d, b0)}，有别的日子时不排第一` })), ...r.behind].slice(0, 3) } : r;
  }, [days, today, c.type, couple?.bride, couple?.groom, shanDays, bound?.date, bound?.strict, cap?.date, toWed?.date, wedAt, c.noSanniang, c.family, choice.date, choice.custom, urgent, dated, holMod]); // eslint-disable-line react-hooks/exhaustive-deps
  // D-0037 Q11 A（y2-B1、y3-B3、v4-B4）：嫁娶第一张离今天不足 14 天、前面排不下纳采、安床的，卡上直说来不及（不改顺序）
  const soonLack = c.type === 'marriage' && it.id === 'jiaqu' && rank.best[0] && Date.parse(rank.best[0].date) - Date.parse(today) < SOON_WED * 86_400_000
    ? (['nacai', 'anchuang'] as const).filter((x) => c.items.includes(x) && !dateOf(x) && !(others.find((o) => o.it.id === x)?.days ?? []).some((d) => d.date >= today && d.date < rank.best[0].date && isGood(d) && !noHourDay(d))).map((x) => (x === 'nacai' ? '纳采' : '安床'))
    : [];
  // 第九轮 J2（k8-B1、w10-B2、x13-B2）：最上面那张就是下面列表第一张——两份排序对不上时，列表跟最上面那张（同一天，点第一个「定为此日」定的就是它）
  const top0 = rank.best[0];
  const good = top0 && good1[0] && top0.date !== good1[0].date && good1.some((d) => d.date === top0.date) ? [good1.find((d) => d.date === top0.date)!, ...good1.filter((d) => d.date !== top0.date)] : good1;
  // 第八轮 K6-1（x3-B1、x8-B2、x10-B2、z2-B3）：「之后没有次吉以上的」要看候选里真没有才说；有就点出来
  const betterLater = (d: Judged, any = false) => {
    // 第八轮二轮 pro#10（N5，m3）：跟着婚期排的（纳采、安床），不推荐婚期当天和以后的日子
    const b = good.find((x) => x.date !== d.date && (any || x.date > d.date) && TIERS.indexOf(tierOf(x)) <= 1 && (!toWed || beforeCap(x.date, toWed)) && !(sujiDay(x.cautions) || newYearDay(x.date)) /* 第九轮 J5（u2-T6） */);
    // 第九轮 J10（x7-B1）：更早、更好的那天因为排后才不是第一张的，说清为什么，不只说「之后没有次吉以上的」
    const e = !b && !any ? good.find((x) => x.date < d.date && TIERS.indexOf(tierOf(x)) <= 1) : undefined;
    const eWhy = e ? lateWhy(e, d) : '';
    return b ? `；${md(b.date)}是「${tierOf(b)}」，等得起的可以选它` : e ? `；${md(e.date)}更早，是「${tierOf(e)}」，${eWhy ? `但${eWhy}，所以排在后面` : '也可以选它'}` : any ? '，没有次吉以上的' : '，之后没有次吉以上的';
  };
  // 第九轮回归 w4-T3：最上面那张卡寅日只说一遍、一个说法（同候选卡）：「要留意」里说寅日是怎么回事，上面那句只说介意的用哪天
  const yinSay = (t: string) => t.split('；').map((p) => yinDay(p.replace(/^这天是寅日，彭祖百忌说「寅不祭祀」/, '这天是寅日：彭祖百忌说「寅不祭祀」'), it)).join('；');
  // 「介意的用哪天」：那天自己也有短处的（本命日、只剩天黑的钟点）先让开；都有的写出来（第七轮 y08m-3）
  const altFlaw = (d: Judged) => [benmingWho(c, it.id, d.ganzhi).length > 0 && `是${benmingWho(c, it.id, d.ganzhi).join('、')}的本命日`, onlyHours(d) && dayOnly(onlyHours(d)).replace(/[。；].*$/, '')].filter(Boolean).join('，');
  const altLead = (lead: string) => {
    if (!urgent || !top0 || !/介意的用\d+月/.test(lead)) return lead;
    const xs = good.filter((d) => d !== top0 && d.date > top0.date && !chongWang(d) && !sujiDay(d.cautions)), dark = (d: Judged) => /^只有 1[79]–/.test(onlyHours(d)), up = (ys: Judged[]) => ys.reduce<Judged | undefined>((a, d) => (!a || TIERS.indexOf(tierOf(d)) < TIERS.indexOf(tierOf(a)) ? d : a), undefined);
    const alt = up(xs.filter((d) => !altFlaw(d))) ?? up(xs.filter((d) => !(grave && dark(d))));
    return alt ? lead.replace(/介意的用.*$/, `介意的用${md(alt.date)}（${tierOf(alt)}${altFlaw(alt) ? `；那天${altFlaw(alt)}` : ''}）`) : lead.replace(/，?介意的用.*$/, '');
  };
  const rankShown = rank.lead && rank.best[0] && sujiNames(rank.best[0].cautions).some((x) => x.startsWith('寅日')) ? { ...rank, lead: altLead(rank.lead).replace(/^这天是寅日，老口诀说寅日不祭，介意的用/, '介意寅日的，可以用').replace(/^这天是寅日，老口诀说寅日不祭$/, '') } : rank.lead ? { ...rank, lead: altLead(rank.lead) } : rank;
  // fix16 C2-28：前一件把好日子往后推了的，说一句「单看这件事最好的是哪天、晚了几天」（不改候选）
  const alone = near && !urgent && c.type !== 'baobao' && cut > 0 ? rankMonth(pool.filter((d) => d.date >= today), c.type !== 'marriage', prefer).best[0] : undefined;
  // 第八轮 K6-3（n4-B2）：「最近的」就是下面那张卡（列表第一张），说清它的等级，不和卡上的日子对不上
  const nearDay = rank.best[0];
  const lateBy = alone && nearDay && alone.date < nearDay.date && !afterBound(alone.date, bound) ? Math.round((Date.parse(nearDay.date) - Date.parse(alone.date)) / 86400000) : 0;
  const bestDates = new Set(rank.best.map((d) => d.date));
  // 第七轮 x9：丧事按日子先后，但冲过世的人、逢俗忌（寅日、辰日、除夕初一）的有别的日子时不排第一（D-0023 第 6、11 点）——排到后面的说出来，不让人以为「按日子先后」排错了
  // 第七轮 k10：按前一件挑的（嫁娶跟纳采）同样（宝宝日课不推，同选日子）
  // C1-23：安床按婚期往前挑的，离婚期更近、因俗忌（农历七月等）排后的也说出来
  /** 离婚期更近、同样好，却因交节这类没先推的那天（s24m-4）：不说成「最近」，写出它为什么让开。 */
  const wedNearer = toWed && good[0] && tierOf(good[0]) !== '平' ? good.find((x) => x.date > good[0].date && beforeCap(x.date, toWed) && TIERS.indexOf(tierOf(x)) <= TIERS.indexOf(tierOf(good[0])) && !!lateWhy(x, good[0])) : undefined;
  const wedPushed = toWed && good.length > 1 && TIERS.indexOf(tierOf(good[0])) <= 1 ? good.filter((d) => d.date > good[0].date && beforeCap(d.date, toWed) && TIERS.indexOf(tierOf(d)) <= 1 && (sujiDay(d.cautions) || wedClash(d) || !!d.nh)) : [];
  const pushed = (urgent || (byNear && c.type !== 'baobao')) && good.length > 1 ? good.filter((d) => d.date < good[0].date && (urgent || TIERS.indexOf(tierOf(d)) <= 1) && (chongWang(d) || sujiDay(d.cautions) || (urgent ? urgentLate(d) : lateOne(d)))) : [];
  // 第十轮 p18-6：前面有更早的日子因俗忌让开时，章写「避开清明后最近的」，不只写「最近」
  const pushNames = [...new Set(pushed.map((d) => sujiNames(d.cautions)[0]?.replace(/（.*$/, '')).filter(Boolean))];
  const pushTag = byNear && !urgent && pushNames.length ? `避开${pushNames.length > 1 ? '忌讳' : pushNames[0]}后最近的` : '';
  // 第九轮回归 k18-B3：本命日、冲人这类同级排后的，卡头也说出来（pushedWhy 只认俗忌、冲过世的人）
  // 第十轮 p18-2：能用的时辰只剩一两个的，照实说是哪几个（同候选卡），不说「不在平常办事的时段」
  const pushedSay = (xs: Judged[]) => [pushedWhy(xs.filter((d) => !lateDay(d) && (chongWang(d) || sujiDay(d.cautions)))), ...xs.filter((d) => !lateDay(d) && !chongWang(d) && !sujiDay(d.cautions)).map((d) => `${md(d.date)}更早，但${lateWhy(d, good[0]).replace(/^这天/, '')}`), ...xs.filter(lateDay).map((d) => `${md(d.date)}更早，但这天${sameHours(d, good[0]) ? '交节' : `${jieText(d.date) ? '交节，' : ''}${hourLeft(d)}`}`) /* 交节当天只有后半天能用的排最后（D-0022 第 1 点），不说成俗忌 */].filter(Boolean).join('；');
  const skipped = pool.length < (days ?? []).length ? (days ?? []).filter((d) => d.date >= today && isGood(d) && chongNew(d)).length : 0;
  const place = { type: c.type, grave, shan: placeShan };
  // 第九轮 J3（k19-B1、m3-B1、n4-B3）：一天都排不上时按实际挡掉的说——两头都挡（纳采与婚期之间没有）说可以把前一件提前或同一天，
  // 只被前一件挡的再说前一件之后这几个月为什么没有（整年的讲究等，同选日子），并给退一步
  const between = (days ?? []).filter((d) => d.date >= today && inRange(d));
  // 卡在「装修后段、装修完工」上的，单子上能改的那一件是装修开工：话里说它，日子也照它倒推（盲审五 w05m-1）
  const workAt = bound && /^装修(?:后段|完工)/.test(bound.label) ? dateOf('dongtu') : undefined;
  const lag = workAt ? Math.round((Date.parse(bound!.date) - Date.parse(workAt)) / 86_400_000) : 0;
  const lowTo = (d: string) => plusDays(d, -lag);
  const lowName = workAt ? '装修开工' : bound ? shortLabel(bound.label) : '';
  /** 后一件是单子上的一项、又不是婚期的，说得出把它往后挪到哪天：前一件之后头一个能用的日子。 */
  const capName = cap ? shortLabel(cap.label).replace(/后 \d+ 天$/, '') : '';
  const capItem = cap && !cap.of && c.type !== 'marriage' ? KE_TYPES[c.type].items.find((x) => shortLabel(x.label) === capName) : undefined;
  const capTo = capItem && good0.filter((d) => d.date >= today && afterBound(d.date, bound) && !beforeCap(d.date, cap)).sort((a, b) => a.date.localeCompare(b.date))[0];
  // 后一件跟着装修走的，要再隔出工期（x53m-2：开工、安门同一天）；它后面还有更早定死的，挪它一件没用，不这么说
  const lagTo = (x: KeItemDef) => (it.id === 'dongtu' && AFTER_WORK.includes(x.id) ? ((n) => (HALF_WORK.includes(x.id) ? Math.round(n / 2) : n))(gongqiOf(c) ?? WORK0) : 0);
  const capNew = capTo && plusDays(capTo.date, lagTo(capItem!)), capFree = !!capNew && beforeCap(capNew, candCap(c, capItem!.id, dateOf));
  const capFix = capFree ? `把${capName}改到${md(capNew!)}${cap!.strict ? '以后' : '或以后'}，就能用${md(capTo!.date)}（${tierOf(capTo!)}）` : '';
  /** 排在它后面、已经定了日子的几件：这件往后挪，它们也得跟着挪，一次放开（盲审六 x53m-2：一件件改互相卡住，绕不出来）。 */
  const after = c.type === 'zhuangxiu' || isShop(c.type) ? KE_TYPES[c.type].items.slice(KE_TYPES[c.type].items.findIndex((x) => x.id === it.id) + 1).filter((x) => dateOf(x.id)) : [];
  const behind = !!choice.date && after.some((x) => dateOf(x.id)! < plusDays(choice.date!, c.gongqi ? lagTo(x) : 0) && !(EARLY_OK[`${c.type}:${it.id}>${x.id}`] && choice.date! <= plusDays(dateOf(x.id)!, EARLY_OK[`${c.type}:${it.id}>${x.id}`])));
  // 第九轮二遍回归 k19-B1（rg4 N-B）：说的是两件之间（或前一件之后）这几天，不说「这个月没有一天到次吉」——前面刚列了它之前次吉的日子
  const spanWhy = (who: string) => noCandWhy(between, today, place).replace(/^这(?:个|两个|几个)月/, who);
  /** 前后两件自己就倒了：前一件落到后一件后头，怎么挑都没有。 */
  const flipped = !!bound && !!cap && !beforeCap(bound.date, cap);
  const gapWhy = li?.third && cap && !beforeCap(li.third, cap) ? `过世后第三天是${md(li.third)}，晚于${cap.label}：要照礼成服，先改${shortLabel(cap.label)}的日子。` /* 盲审四 v09m-11 */
    : cut > 0 && cutHigh > 0
    ? isShop(c.type) && /^装修(?:后段|完工)/.test(bound!.label) && !between.length && (workAt || dateOf('qiyue')) ? `排不下：${shortLabel(cap!.label)}（${md(cap!.date)}）离装修太近。${[capFix, workAt ? `把装修开工改到${md(lowTo(plusDays(cap!.date, cap!.strict ? -1 : 0)))}或更早${c.items.includes('qiyue') ? '（签约也要提早）' : ''}` : '提早签约' /* 装修还没定，是跟着签约往后排的（盲审五 w07m-6） */].filter(Boolean).join('；或者')}。`
    : `${flipped ? `${workAt ? `${shortLabel(bound!.label)}（${md(bound!.date)}）已经过了${cap!.label}` : `${lowName}排到${cap!.label}后面了`}，两件之间没有日子：先${capFix || (c.type === 'marriage' ? `把${lowName}改到${md(cap!.date)}以前，再回来选这一项` : after.length ? `${after.map((x) => shortLabel(x.label)).join('、')}要跟着往后排` : '改其中一件，再回来选这一项')}。` : `两件之间没有能用的。${((xs) => (xs.length ? `${capFix ? `${capFix}；或者` : ''}把${lowName}改到${md(lowTo(xs[0].date))}${bound!.strict ? '以前' : '或更早'}，就能用${md(xs[0].date)}（${tierOf(xs[0])}）` : capFix || `可以把${lowName}提前${bound!.strict ? '' : `，或和${lowName}同一天办`}`))(good0.filter((d) => lowTo(d.date) >= today && !afterBound(d.date, bound) && beforeCap(d.date, cap) /* 改完还得在后一件前头，不然照做了还是 0 天（盲审五 w05m-1、w34m-1） */ && d.date !== choice.date && !wedClash(d)) /* 冲嫁日的不劝人去用（盲审三 t18m-5） */.sort((x, y) => (x.date < y.date ? 1 : -1)))}${between.length && !capFix ? `；${spanWhy(`${lowName}和${shortLabel(cap!.label)}之间这几天`).replace(/[，；]可以再往后看(?:看，不用等到换年)?。/, '。') /* 第九轮回归 k19-B1：往后都晚于${cap}，不叫人往后看 */}` : '。'}`}`
    : cut > 0 ? `能用的 ${cut} 天都早于${bound!.label}${between.length ? `；${spanWhy(`${lowName}之后这几天`).replace(cap ? /[，；]可以再往后看(?:看，不用等到换年)?。/ : /$^/, '。')}` : cap ? '。' : '，请往后看。'}`
    : cutHigh > 0 ? `这几个月的候选都晚于${cap!.label}，${capFix || (after.length ? `${after.map((x) => shortLabel(x.label)).join('、')}要跟着往后排` : '请改前后的日子')}。` : '';
  const jam = gapWhy.startsWith('排不下：');
  const lowId = workAt ? 'dongtu' : KE_TYPES[c.type].items.find((x) => shortLabel(x.label) === lowName)?.id;
  // 过大礼（订婚）照排头定了、后面到婚期就没有能安床的日子：定之前先说，给出留得下安床的那天（盲审三 t18m-6）
  const bedDays = preWed && wedAt && !choice.date && !dateOf('anchuang') ? others.find((o) => o.it.id === 'anchuang')?.days : null;
  const bedRoom = (at: string) => bedDays!.some((d) => d.date >= today && d.date < wedAt! && afterBound(d.date, candBound(c, 'anchuang', (id) => (id === it.id ? at : dateOf(id)))) && isGood(d) && !noHourDay(d) && !chongNewlywed('anchuang', d.ganzhi, couple) && (ZHI.indexOf(d.ganzhi[1]) + 6) % 12 !== ZHI.indexOf(dayGzOf(wedAt!)[1]));
  const bedSay = bedDays?.some((d) => d.date >= wedAt!) && good[0] && !bedRoom(good[0].date) ? ((alt) => (alt ? `定在${md(good[0].date)}的话，到婚期前就没有能安床的好日子了；安床也要挑日子的，这一项选${md(alt.date)}。` : ''))(good.find((d) => bedRoom(d.date))) : '';
  const xzT = (x: string, date: string) => proXz(x, { ...place, date, owners });
  // 只知一方生肖：「只按新娘一方算」在用事开头说一次，每天不再重复
  const shown0 = shownFor(c.shan?.shan);
  // 第八轮 K8-5、K14-2：校勘口气、俗书来历的话候选卡、两日比较不列（核对单照列）
  const shown = (x: string) => shown0(x) && !(one && /^只按\S+一方算/.test(x)) && !masterOnly(x);
  // fix16 B1-10（m2）：安葬、宝宝等的卡也不说「三年内升官或添田宅」（按这一件的规则事，建房照留）
  const txBase = (s: string) => (c.type === 'zaozang' || c.type === 'sangshi' ? soften(proSay(s)) : c.type === 'marriage' ? unBuild(proSay(s)) : proSay(s));
  const tx = (s: string) => upOff(txBase(swapZhu(s, swapOfItem(c, it.id))), it.ruleEvent ?? undefined);
  const later = shiftMonth(months[months.length - 1] ?? c.from, 1) <= LAST_MONTH;
  // 服务器往后找的先挑「次吉」以上，近几个月的「平」会跳过（盲审六 x09m-1）：一天都没有的，再往前找最早能用的那天；那天整年还犯什么，也从它身上看（x09m-5）
  const end = months[months.length - 1] ?? '', farKey = good.length === 0 && !!days && !cut && !cutHigh && it.ruleEvent && next0 && next0 > end ? `${end}:${next0}:${coupleKey(couple)}:${zhuKey(zhu)}` : '';
  const [far, setFar] = useState<{ key: string; first?: Judged; best?: Judged }>({ key: '' });
  useEffect(() => {
    if (!farKey) return;
    let live = true;
    const from = [shiftMonth(end, 1), shiftMonth(next0!.slice(0, 7), -6)].sort()[1];
    fetchYear(from, it.ruleEvent!, couple ?? undefined, zhu).then((y) => {
      const best = y.days.find((d) => d.date === next0);
      if (live) setFar({ key: farKey, best, first: urgent ? best : y.days.find((d) => d.date <= next0! && !noHourDay(d) && !chongNew(d) && !sanDay(d)) ?? best });
    }, () => live && setFar({ key: farKey }));
    return () => { live = false; };
  }, [farKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = !farKey ? next0 : far.key === farKey ? far.first?.date ?? next0 : null;
  const laterYear = far.key === farKey && far.first ? yearXzNames([...(far.first.zonghe?.xz?.veto ?? []), ...(far.first.zonghe?.xz?.minor ?? [])]) : undefined;
  const farBest = far.key === farKey && far.best && next && next < far.best.date && TIERS.indexOf(tierOf(far.first!)) > TIERS.indexOf(tierOf(far.best)) ? `更好的要等到${dateLabel(far.best.date)}（「${tierOf(far.best)}」）。` : '';
  // 第八轮 T4.2（w6-T2）：只看一个月说「这个月」

  // 第八轮 K7-1（k8-B3、w2-R13、x16-B4）：0 候选真是坐山整年的讲究造成的（每一天都犯）才说「按坐山算」
  const yearShan = !!days?.length && it.ruleEvent !== 'zhuangxiu' && days.filter((d) => d.date >= today).every((d) => [...(d.zonghe?.xz?.veto ?? []), ...(d.zonghe?.xz?.minor ?? [])].some((x) => YEAR_XZ.test(x)));
  // 后一项已定、在所看的月份里：再往后看也都晚于它，不列（fix16 C1-04）；宝宝日课的「满月、百日后 30 天」是固定上限，照旧说
  // fix16 C1-14：大孩子的满月、百日后 30 天早过了，直说，不再算「晚于……不列」几天
  const babyGone = c.type === 'baobao' && !!cap && cap.date < today;
  const capShut = !!cap && (!!cap.of || /^「/.test(cap.label)) && cap.date.slice(0, 7) <= (months[months.length - 1] ?? '');
  const ownFrom = !!choice.from && !(choice.from === c.from && !bound && !fo); // 整份也改到这个月了，就不算单独改的（盲审六 x53m-13）
  const spanN = capShut && cap!.date.slice(0, 7) >= months[0] ? monthGap(months[0], cap!.date.slice(0, 7)) + 1 : months.length; // 后一件定在 1 月的，写「2 个月内」，不写「7 个月内」
  const capWhy = !capShut ? '' : cap!.of ? `${md(cap!.date)}以后开工，赶不上${cap!.of}，没列；要看就先改${cap!.of}的日期` : `${capItem && cutHigh > 0 ? `后面还有 ${cutHigh} 天` : '再往后的'}晚于${cap!.label}，不列，要多些日子可以改${cap!.label.replace(/（[^（]*\d+月\d+日）.*$/, '')}的日期`;
  const twinSay = ((): string => {
    if (!twin) return '';
    const [a, b] = [shortLabel(twin.it.label), shortLabel(it.label)], both = twinDays.map((x) => x.date).sort().map((x) => md(x)).join('、');
    if (c.type !== 'sangshi') return both && `${a}也能同一天办的：${both}。`;
    const on = dateOf(twin.it.id), t = on ? (days ?? []).find((d) => d.date === on) : undefined, most = '多数人家出殡、下葬同一天，各地不同';
    if (t && isGood(t) && !noHourDay(t)) return `${a}定在${md(on!)}，这天${b}也行（${tierOf(t)}）。${most}。`;
    // 两件都能办、只因另一件已经定了别的天而没列的，最近的那天说出来（盲审六 x51m-6）
    const miss = on && days && twin.days ? sameDays([days, twin.days].map((l) => l.filter((d) => d.date >= today))).filter((x) => x.ok && (it.id === 'anzang' ? x.date < on : x.date > on) && x.date < (twinDays.map((y) => y.date).sort()[0] ?? '9')).sort((x, y) => (x.date < y.date ? -1 : 1))[0] : undefined;
    const care = miss && [...new Set(miss.days.flatMap((d) => sujiNames(d.cautions)))][0]?.replace(/（.*$/, '');
    if (miss) return `${t ? `${a}定在${md(on!)}，这天不宜${b}。` : ''}${most}；${a}改到${md(miss.date)}，两件可以同一天办${care ? `（逢${care}，在意的另挑）` : ''}${both ? `；往后同一天都能办的：${both}` : ''}。`;
    return `${t ? `${a}定在${md(on!)}，这天不宜${b}。` : ''}${most}${both ? `；同一天都能办的：${both}` : days && twin.days ? `；${spanN} 个月内没有两件都能办的一天` : ''}。`;
  })();
  const monthsSpan = spanN === 1 ? '这个月' : spanN === 2 ? '这两个月' : '这几个月';
  // 整年都一样的提醒（五黄、太岁冲生肖）只在开头说一次（第四轮 G-23）
  // 第五轮 G-45：候选跨了立春的，按各候选所在的年份算，写明是哪几天的；G-35：岁破、三煞合成一句；G-52：嫁娶太岁冲新人是降等的，另说
  // 嫁娶的太岁冲新人已按婚嫁降一等（见下 taisui），「只提醒，不降等」那句不再出
  // 第九轮 J9（x3-B6、z14-A1）：选了「不兼（正向）」的，服务器收不到兼向（jianWire），「坐向没定兼向」那句不再说
  const zhengOn = ((grave ? c.fen ?? c.shan : c.shan)?.jian ?? '') === ZHENG_XIANG;
  const tsNote = (x: string) => (it.ruleEvent === 'jiaqu' && /^太岁\S冲本命/.test(x)) || (zhengOn && /^坐向没定兼向/.test(x));
  const isYearNote = (x: string) => /今年|太岁\S冲本命/.test(x);
  const notesOf = (d: Judged) => mergeNotes((d.zonghe?.xz?.notes ?? []).filter((x) => !tsNote(x)).map((x) => xzT(x, d.date)), it.id);
  const yearNotesOf = (d: Judged) => mergeNotes((d.zonghe?.xz?.notes ?? []).filter((x) => isYearNote(x) && !tsNote(x)).map((x) => xzT(x, d.date)), it.id).map(yearNoteSay);
  const yearRaw = (d: Judged) => mergeNotes((d.zonghe?.xz?.notes ?? []).filter((x) => isYearNote(x) && !tsNote(x)).map((x) => xzT(x, d.date)), it.id);
  const noteDays = new Map<string, string[]>();
  for (const d of good) for (const x of yearNotesOf(d)) noteDays.set(x, [...(noteDays.get(x) ?? []), d.date]);
  // fix16 C2-12：几条整年的提醒按年份先后（候选按好坏排时，丁未年那条会排到丙午年前面）
  const firstDay = (x: string) => [...noteDays.get(x)!].sort()[0];
  const yearNotes = [...noteDays.keys()].sort((a, b) => firstDay(a).localeCompare(firstDay(b)));
  // 第六轮 G-03：起止按日期先后，不按候选的名次
  const yearSay = (x: string) => candRange(x, noteDays.get(x)!, good.length);
  // 第六轮 G-42：「只安床、不动工就不受影响」整段只说一次
  const noWork = good.some((d) => yearRaw(d).some((x) => stripNoWork(x) !== x));
  const taisui = it.ruleEvent === 'jiaqu' ? [...new Set(good.flatMap((d) => (d.zonghe?.why ?? []).filter((w) => /^今年（\S年）太岁冲/.test(w)).map((w) => w.replace(/^今年（\S年）/, `${yearGzOf(d.date)}年`).replace(/的生肖/, '').replace(/，降一等$/, `：这一年嫁娶的日子都降一等`))))] : [];
  // 第十一轮 r11-7：婚凶年、太岁冲新人和合婚说同一句，放在日子前面，不收在「旧俗讲究」里
  const hunYears = it.ruleEvent === 'jiaqu' ? [...new Set([...good, ...(picked?.day ? [picked.day] : [])].flatMap((d) => d.cautions.flatMap((x) => hunYearOf(x, d.date) ?? [])))].sort().map((y) => ({ y })) : [];
  // 只有几天落在那一年（多是立春以前）的，点明是哪几天：不然紧接着推明年的日子，看着像写错年份（盲审三 t08m-5）
  const hunSay = ((ds) => (ds.length === 1 && good.every((d) => ds[0].at.includes(d.date)) ? hunDownSay(hunYears) : `${ds.map(({ y, at }) => `${at.length > 3 ? `${md(at[0])}到${md(at[at.length - 1])}的 ${at.length} 天` : at.map(md).join('、')}按立春换年算${y}年，老讲究说这年新人宜缓，讲究的先问长辈`).join('；')}；${good.every((d) => ds.some((x) => x.at.includes(d.date))) ? '' : '别的日子没有这一说，'}日子本身的好坏不受影响`))(hunYears.map(({ y }) => ({ y, at: [...new Set([...good, ...(picked?.day ? [picked.day] : [])].filter((d) => d.cautions.some((x) => hunYearOf(x, d.date) === y)).map((d) => d.date))].sort() })));
  const daliyue = (days ?? []).some((d) => d.cautions.some((x) => x.startsWith(DALI)));
  // 第六轮 G-09：候选按日期排后，第一张不一定是等级最高的：按全部候选里最好的那一等说
  const bestTier = bestTierOf(good);
  // 第十一轮 r11-3：嫁娶一天上吉都没有，排第一的那天又有明显的不利（这个月对新人不利、冲人、本命日、俗忌……）
  const poorBest = it.ruleEvent === 'jiaqu' && good.length > 0 && bestTier !== '上吉' && [rank.best[0] ?? good[0]].every((d) => (lateOne(d) || (d.zonghe?.why ?? []).some((x) => /^这个月（.*不利/.test(x)))), poor = poorBest && !choice.date; // 定下来以后也不改口叫「最好」（r11-B4）
  // 第六轮 A-31：「不算时次吉」比几部书合看的等级高，是靠和新人（主事人）相合升的一等，写出来，和自定后的卡对得上
  const TS = ['上吉', '次吉', '平', '凶', '大凶'];
  const nearFlat = good.length > 1 && tierOf(good[0]) === '平' && bestTier !== '平' ? good.filter((d) => TS.indexOf(tierOf(d)) <= 1 && (d.date > good[0].date || (!!twin && d.date === dateOf(twin.it.id) && sujiDay(d.cautions))) && (!toWed || beforeCap(d.date, toWed)) /* 二轮 pro#10：不点婚期当天、以后 */).slice(0, 3) : [];
  // 第六轮 G-59：降过等的是谁，按日课说
  const downWho = c.type === 'marriage' ? '新人' : c.type === 'sangshi' ? `${mainName(c, 'anzang')}${grave ? '或坟的坐山' : ''}` : c.type === 'zaozang' ? (grave ? `${mainName(c, 'anzang')}或坟的坐山` : '宅主或房子坐山') : isShop(c.type) ? '店主或店门朝向' : c.type === 'baobao' ? mainName(c) : '宅主、女主人或大门朝向';
  // fix16 C2-30：没填女主人的不提女主人；坐山整年的讲究另说（downCause place）
  const downWho2 = isZhai(c.type) ? (gzOfBirth(c, 'nv') ? (gzOfBirth(c, 'zhu') ? '宅主、女主人' : '女主人') : '宅主') : isShop(c.type) ? '店主' : downWho;
  const downPlace = isZhai(c.type) ? '房子' : isShop(c.type) ? '店' : undefined;
  // 第六轮 G-28（D-0023 第 10 点）：家有孕妇，安床、安灶候选碰上胎神在床、在灶的月份，总说一句
  const tsDays = c.pregnant ? good.filter((d) => pregnantOn(true, d.date, c.due) && taishenMonthWarn(d.lunarLabel, it.id)) : [];
  const tsMonths = [...new Set(tsDays.map((d) => /^闰?(.+?月)/.exec(d.lunarLabel)?.[1] ?? ''))].filter(Boolean);
  // 第十轮 y3-B4：候选全碰上胎神的，往后找最近能避开的一天，不只说「提前或延后到别的月份」
  const lastM = months[months.length - 1];
  const free1 = good.find((d) => !tsDays.includes(d) && !noHourDay(d) && !chongNew(d));
  const awayFar = useRemote(member && prefer && 'notTop' in prefer && tsDays.length > 0 && !free1 && !cap && lastM ? `pro-ts:${it.id}:${lastM}:${zhuKey(zhu)}:${coupleKey(couple)}:${c.due ?? ''}` : null, async () => {
    for (let m = shiftMonth(lastM, 1), i = 0; i < 6 && m <= LAST_MONTH; i++, m = shiftMonth(m, 1)) {
      const d = (await fetchEvent(m, it.ruleEvent!, couple ?? undefined, zhu, true)).days.find((x) => isGood(x) && !noHourDay(x) && !chongNew(x) && !taishenMonthWarn(x.lunarLabel, it.id) && prefer!.of(x) >= 2);
      if (d) return { date: d.date, tier: tierOf(d) };
    }
    return null;
  }).data;
  // 第十轮 y3-B4：说出能避开的具体哪一天
  const away = free1 ? { date: free1.date, tier: tierOf(free1) } : awayFar;
  // 第五轮 G-09：首张的章按它的等级叫：上吉「最吉」，次吉「最好」，平「相对好一点」
  // 第六轮 A-32 未改：维持 F-72（D-0022）按等级叫
  // fix14 K20（k12，pk5 改）：宝宝日课按远近排，丧事优先避开俗忌，不叫「最好」（和选日子列表同一叫法）
  // 推荐卡的标签和定了以后卡上的星号用同一个叫法（第三十三批：原来推荐卡写「距婚期最近的好日子」，定完变成「最近能用」）
  const byWed = toWed && top0 && Date.parse(toWed.date) - Date.parse(top0.date) > 7 * 86_400_000 ? '婚期前' : '挨着婚期、'; // 隔了一周以上的不叫「挨着」，和「离嫁娶 46 天」对得上（盲审三 t08m-6）
  const nearTag = urgent ? urgentRank.tag
    : top0 && gone(top0) ? '只剩今天，已经晚了'
    : toWed ? (top0 && (guiyueDay(top0.cautions) || tierOf(top0) === '平') ? `${byWed}能用的一天` : wedPushed.length || wedNearer ? `${byWed}可以用的` /* 不说「避开忌讳」：下面照样列着几条小讲究（s16m-6） */ : '距婚期最近的好日子')
    : near ? (together && top0?.date === together.date ? `和${sameName}同一天` : top0 && (tierOf(top0) === '平' || guiyueDay(top0.cautions)) ? '最近能用的一天' : pushTag || '最近的好日子')
    : pushTag || (top0 && farOff(top0.date) ? '最早能用' : '最近能用');
  // 装修开工：后一件已经定了、工期留不出来的，直说来不及，不叫「最好」（盲审三 t16m-8）
  const tight = it.id === 'dongtu' && rank.best[0] ? workTight(c, rank.best[0].date, dateOf) : '';
  const bestSeal = rank.best.length ? (rank.byDate ? nearTag : tierOf(rank.best[0]) === '上吉' && !tight ? '最吉' : poorBest || tierOf(rank.best[0]) === '平' ? '相对好一点' : tight ? '候选里最好' : '最好') : '';
  // 排第一的这天自己也有要让的地方（本命日、冲人、好时辰只有一两个、三娘煞……）：不直接叫「最好」，说清为什么还排第一（免费 18）
  const topFlaw = !!top0 && !rank.byDate && tierOf(top0) !== '平' && !poorBest && !tight && (lateOne(top0) || !!onlyHours(top0) || !!sanniangSay(top0.lunarLabel, it.ruleEvent) || orderClash(c.type, it.id, top0.date, dateOf).length > 0);
  // 槟榔杀只提醒、不改先后（D-0027 第 6 条）：排第一也不叫「最好」，指出同一等里不逢的那天（盲审六 x47m-1）
  const binlangTop = !!top0 && !rank.byDate && !!binlangSay(it.ruleEvent, top0), noBin = binlangTop ? good.filter((d) => tierOf(d) === tierOf(top0!) && !binlangSay(it.ruleEvent, d) && !lateOne(d) && !d.zonghe?.jump?.length).sort((a, b) => Number(!!sanniangSay(a.lunarLabel, it.ruleEvent)) - Number(!!sanniangSay(b.lunarLabel, it.ruleEvent)))[0] : undefined;
  const topSeal = binlangTop ? '可考虑' : topFlaw ? '候选里最好' : bestSeal;
  // 候选卡；师傅自定的日子也用它（acts=false：不比较，已定）；不是候选的日子另列诸书合看的不利项（第三轮 G-01：含不宜的理由）
  // 第六轮 G-05：除第一张、已定的那张，候选卡的理由折起来（页面太长）
  // 2026-12-14 交互自查：再点「已定此日」取消（后面几项的先后限制跟着去掉）；候选之间换日子意见照留；
  // 改过的理由、自定日的意见（fix16 C2-14：写的是为何定那一天，不跟到候选上）不沿用，给一步「撤回」
  const settled = member && !!it.ruleEvent && !!choice.date && !browse && !li;
  const [undo, setUndo] = useState<ItemChoice | null>(null);
  const [freed, setFreed] = useState<{ ids: string[]; names: string; back: () => void } | null>(null);
  const keepUndo = () => setUndo(choice.reasons || (choice.custom && choice.note?.trim()) ? choice : null);
  // 第一回定的时候，上面推荐的是哪天；后来改主意也还是那天
  const recNow = () => (it.id === 'jiaqu' && !choice.rec && top0 ? { rec: { date: top0.date, tier: tierOf(top0) } } : {});
  const choose = (d: Judged) => {
    keepUndo();
    setBrowse(false);
    setCmp([]);
    setCmpNote('');
    if (choice.date === d.date && !choice.custom) { setUndo(choice); return onChoice({ date: undefined, custom: undefined, fell: undefined, reasons: undefined, rec: undefined }); }
    onChoice({ date: d.date, custom: undefined, fell: undefined, reasons: undefined, ...recNow(), ...(choice.date !== d.date && choice.hourFrom === 'pick' ? { hour: undefined, hourFrom: undefined, hourNote: undefined } : {}) /* 换了日子，原来那天点的时辰不跟过来 */, ...(choice.custom && choice.date !== d.date ? { note: undefined, buyi: undefined } : {}) });
    onPicked?.(!!li);
  };
  const [peek, setPeek] = useState('');
  // peek：「最该避开的一天」不是候选，点了在最吉卡下面摊开这一天（只看，不能定）
  // 第九轮 J7（z11-B1）：天克地冲（正冲）的照说，和客户单、选日子同一判法；第九轮二遍回归 N-A：最上面那张卡的「要留意」也用这个判法，同一人轻重一种说法
  const zhengOf2 = (d: Judged, who: string[], fam: string[]) => ({
    zhengAll: who.length > 0 && c.type !== 'marriage' && peopleOf(c, it.id).filter(([, g]) => (ZHI.indexOf(g[1]) + 6) % 12 === ZHI.indexOf(d.ganzhi[1])).every(([, g]) => zhengChong(d.ganzhi, g)),
    famZheng: (famFor(c, it.ruleEvent).family ?? []).filter((p) => zhengChong(d.ganzhi, p.gz)).length === fam.length && fam.length > 0,
  });
  /** 槟榔杀日专忌订婚、过大礼，挑日子时就在卡面上说，不等单子出完（盲审三 t08m-4）；怎么化解在「旧俗讲究」里。 */
  const binlang = (d: Judged) => binlangSay(it.ruleEvent, d);
  const chongHeed = (d: Judged, who: string[], fam: string[]) => ((z) => [
    ...(z.zhengAll && who.length ? [`这天正冲${who.map((w) => w.replace(/）$/, '，天克地冲）')).join('、')}，介意的可以另挑`] : who.map((w) => `这天冲${w}，留意即可`)),
    ...(z.famZheng ? [`这天正冲${fam.map(shuOf).join('、')}（天克地冲），介意的可以另挑`] : fam.map((w) => `这天冲${shuOf(w)}，留意即可`)),
  ])(zhengOf2(d, who, fam));
  // 整年的讲究（年克、阴府这些只差一等的）：按年份在候选前头说一次，推荐卡不再重说；详细的在每张卡的「看理由和留意」里
  const yrOf = (d: Judged): [string, boolean] => { const veto = d.zonghe?.xz?.veto ?? [], xs = [...veto, ...(d.zonghe?.xz?.minor ?? [])].filter((x) => YEAR_XZ.test(x)); return [xs.length ? yearXzLine(xs, grave ? '坟' : c.type === 'marriage' ? '' : isShop(c.type) ? '店' : '房子', it.id === 'anmen') : '', xs.some((x) => veto.includes(x))]; };
  const yrDays = new Map<string, string[]>();
  for (const d of good) { const [s, no] = yrOf(d); if (s && !no) yrDays.set(s, [...(yrDays.get(s) ?? []), d.date]); }
  // 入宅那天不宜安床（今日页、选日子会说），安床另排在哪天；每个候选都一样的，在这一项顶上说一次
  const anNote = (d: Judged) => { const ac = it.id === 'banjia' && others.find((o) => o.it.id === 'anchuang')?.days?.find((x) => x.date === d.date), on = dateOf('anchuang'); return ac && !isGood(ac) && on !== d.date ? `这天不宜安床${on ? `，安床另排在${md(on)}` : '，安床另挑一天'}` : ''; };
  const anAll = !settled && good.length > 1 && good.every((d) => anNote(d)) ? anNote(good[0]).replace('这天', '这几天都') : '';
  /** 冲着新娘（女主人）本人的那句「老通书说凶」：推荐卡、两日比较都先说它（盲审五 w34m-2）。 */
  const nvOf = (d: Judged) => nv60Notes(notesOf(d), c.type === 'marriage' ? '新娘' : '女主人', owners.事主).map((x) => homeSay(x, home)).filter((x) => NV_XIONG.test(x));
  /** 竖造、安葬：兼的那一边逢本月三煞、坐山专忌里书说「大忌」的，不改等级也要当面说（第七轮 y09m-1、2）。 */
  const shanHeed = (d: Judged): string[] => {
    if (it.id !== 'shuzao' && it.id !== 'anzang') return [];
    const s = grave ? fenOf(c) : c.shan, jy = jianYue(s, d.date), k = (d.zonghe?.xz?.notes ?? []).map((x) => /^坐向专忌（.*山）：(\S+?)日，书说日犯大忌/.exec(x)?.[1]).find(Boolean);
    return [jy && `${grave ? '坟' : '房子'}${jy}，没有算进等级`, k && `《剋择讲义》说坐${s?.shan}山忌用这天（${k}，书上说是大忌），只提醒，等级没有因它变`].filter((x): x is string => !!x);
  };
  /** 横天伏断：头一名碰上了也说（第七轮 y09m-3）。 */
  const hengOf = (d: Judged) => ((it.id === 'shuzao' || grave) && d.cautions.some((x) => x.startsWith('这天逢横天伏断')) ? `这天逢横天伏断，《禽星易见》说${grave ? '安葬' : '起造'}要忌，别的书没有，只提醒` : '');
  /** kind：peek 只看不能定；set 已经定好、收起候选的那一天；top 接在最上面那张推荐卡下面（日期、等级、要留意的上面已写，不再说；定了它也还是这一张，只有按钮变成「已定此日」）。 */
  const dayCard = (d0: Judged, acts = true, fold = false, kind: '' | 'peek' | 'set' | 'top' = '') => {
    const top = kind === 'top';
    const d = bareHours(d0);
    const ztAn = ztBad(d); // N39-10
    const zh = pzOf(d);
    const xz = d.zonghe?.xz;
    // 第十轮 p17-5：只提醒的旧俗讲究收进「还有 N 条旧俗讲究」（同选日子详情 isOldTip），展开说为什么、能不能办
    const raw = d.cautions.filter(shown).filter((x) => !/这天安床周堂值|^只换燃气灶/.test(x) /* 燃气灶那句在这一项最上面 */).filter((x) => !(it.ruleEvent === 'jiaqu' && HUN_YEAR_RE.test(x))) /* 第十一轮 r11-7：整年的婚凶年在最前面说过 */.filter((x) => !tsCauDup(x, d)).filter((x) => !(it.ruleEvent === 'zhuangxiu' && NOT_INDOOR.test(x))); /* v12-B3：室内装修不破土，动土、建屋的忌不列（同核对单） */
    const old = sortCautions(raw.filter(isOldSay));
    const cau = sortCautions(raw.filter((x) => !isOldSay(x)), !!zhu?.wang /* 第八轮 R10：丧事日课的出殡也认（原来只认安葬，假设句留在出殡卡上） */, c.type === 'marriage' ? '新娘' : '女主人');
    // 第七轮 k4：卡头已写「这天冲宅主（属X）」的，留意里同一句不再说
    const heedSay = (xs: string[]) => xs.map(heidaoFor(d, genericHei(d))).map((x) => bjLocal(yearWord(tx(x), d.date), d.date)).map((x) => homeSay(x, home)).map((x) => yinDay(x, it)).map((x) => doorSay(x, grave ? undefined : placeShan, isShop(c.type))).filter((x) => !chongWho(c, it.id, d.ganzhi).some((w) => x.startsWith(`这天冲${w}`) || (grave && x.startsWith(`这天冲属${/属(.)/.exec(w)?.[1]}的人：`)) /* 第九轮二遍回归 m3-T5：卡头已点名冲主祭，「这天冲属虎的人：过世的人属虎的…」不再另说 */)).map((x) => ((grave || c.type === 'sangshi') && !zhu?.wang ? deadKnownSay(x) : x)) /* 第九轮二遍回归 m3-T5、n3-RT3：没填过世的人，不出「过世的人属×的」假设句 */.sort((a, b) => Number(/民间/.test(b)) - Number(/民间/.test(a))).filter((x) => !(home && LORE.test(x))) /* 第九轮 J6：家用版坐山老讲究并进下面一句 */; // 第二次回归 O-02：交节时刻另注当地钟点；第七轮 k10：俗忌（中元节、鬼月）放第一条
    // 看新娘出生年的那句，两处来的合成一处：忌的时辰、「只算半吉」都写在上面，折叠里不再说一遍（盲审五 w08m-3）
    const nv60 = nv60Notes(notesOf(d), c.type === 'marriage' ? '新娘' : '女主人', owners.事主), KZ = /^按《剋择讲义》看\S+的出生年/;
    const hrs = (x: string) => /时辰不要选(\S+?)时/.exec(x)?.[1].split('、') ?? [];
    for (const from of [old.main, nv60]) {
      const kz = from.find((x) => KZ.test(x)), kc = cau.main.findIndex((x) => KZ.test(x));
      if (!kz || kc < 0 || !hrs(cau.main[kc]).every((h) => hrs(kz).includes(h))) continue;
      if (from === nv60 && NV_XIONG.test(homeSay(kz, home))) cau.main.splice(kc, 1); // 「说凶」的放卡头，留在原处
      else { cau.main[kc] = kz; from.splice(from.indexOf(kz), 1); }
    }
    const heed0 = heedSay(cau.main);
    const oldTips = [...heedSay(old.main), ...old.minnan, ...cau.minnan];
    // 第七轮 R13（u5）：理由折起的候选卡，俗忌（赤狗日等）放到卡头露出来，不折在「看理由和留意」里（师傅顺手点「定为此日」前看得到）
    const folk = fold ? heed0.filter((x) => /^民间习俗：|^这天是寅日[：（]/.test(x)) : []; // 同 sujiDay 认的俗忌（R16 w4：安葬 12/18 寅日）
    const heed = heed0.filter((x) => !folk.includes(x));
    const heiMerged = heed.some((x) => x.startsWith('按通用说法是黑道日，「'));
    const who = chongWho(c, it.id, d.ganzhi);
    // 第七轮 R2（k22 m5）：主事人（宅主等）被冲、服务器已降一等（山重类、安葬），卡头说「已降一等」，下面不再另列「降一等：这天和宅主的生肖相冲」
    const chongDown = who.length > 0 && (xz?.minor ?? []).some((x) => CHONG_DOWN_RE.test(x));
    // fix16 C1-03：冲新人（主事人）的，「不宜：……正面相冲」已在理由里说了的，卡头（理由不折起时）和「不利」里不再各说一遍
    const whoName = (w: string) => w.replace(/（.*$/, '');
    const xzChong = who.length > 0 && [...(xz?.veto ?? []), ...(xz?.minor ?? [])].some((x) => { const t = xzT(x, d.date); return /相冲/.test(t) && who.some((w) => t.includes(whoName(w))); });
    const fam = chongFamilyOf(famFor(c, it.ruleEvent), d.ganzhi); // 第八轮 D15-7：签约、开业不提孩子
    // 第九轮 J7（z11-B1）：天克地冲（正冲）的照说，和客户单、选日子同一判法
    const { zhengAll, famZheng } = zhengOf2(d, who, fam);
    const clash = orderClash(c.type, it.id, d.date, dateOf);
    const hol = holOf(d.date);
    const good0 = isGood(d);
    // 大利月不当理由（G-12）；吉神在「另有」里已说的不重复（G-48）
    const bigDe = (zh?.good ?? []).filter((g) => g.startsWith('这天逢')).join('');
    const yxj = (d.level === '忌' ? [] : d.reasons.filter((r) => !isDaliyue(r))).map(plainYxj).filter((x) => { const mm = /^这天有([^，；（]+)/.exec(x); return !(mm && mm[1].split('、').every((n) => bigDe.includes(n))); });
    // 第六轮 G-23：同一人既六合又刑（破、害）的，合成一句
    const xzGood0 = (xz?.good ?? []).map((x) => xzT(x, d.date));
    const xph0 = xph(d);
    const { good: xzGood, xph: xphShown } = heXing(xzGood0, xph0);
    // 第六轮 G-45：不改等级的「排序参考」不放进「不利」；G-18：不利的（值日宿不吉、婚凶年等）吉日也列，和选日子一致
    // 第五轮 A-02：吉日的「黑道日」不算不利，同选日子说「对××不碍事」
    const bad = (zh?.bad ?? []).filter((l) => !who.some((w) => l.startsWith(`这天冲${whoName(w)}的生肖`))).filter((l) => !l.startsWith('排序参考：') && !(good0 && /^这天是黑道日/.test(l)) && !(yxjMonthOnly(d) && HUN_MONTH_RE.test(l)) && !suDup(l, d));
    const heiOk = good0 && !heiMerged ? (zh?.bad ?? []).filter((l) => /^这天是黑道日/.test(l)).map((l) => heidaoOk(l, it.label)) : [];
    const ref = (zh?.bad ?? []).filter((l) => l.startsWith('排序参考：')).map((l) => l.replace(/^排序参考：/, ''));
    const due = dueNear(c, it.id, d.date);
    const xzAllD = [...(xz?.veto ?? []), ...(xz?.minor ?? [])];
    const [yrLine, yrVeto] = yrOf(d);
    const minorLines = [...(xz?.minor ?? []).filter((x) => !YEAR_XZ.test(x) && !(chongDown && CHONG_DOWN_RE.test(x))).map((x) => xzT(x, d.date).replace(/（小有不利）/, '')), ...(yrLine && !yrVeto ? [yrLine] : [])];
    const cardNotes0 = nv60.filter((x) => !noteDays.has(yearNoteSay(x)) && !chongWho(c, it.id, d.ganzhi).some((w) => x.replace(/^这天冲(\S+?)的人（/, '这天冲$1（').startsWith(`这天冲${w}`)) /* 第九轮二遍回归 m3-T5：「这天冲主祭的人（属虎）：…不碍事」和卡头「正冲主祭…介意的可以另挑」是同一件事，只留卡头一种轻重 */).map((x) => softYearNote(x, xzAllD)).filter(Boolean).map((x) => homeSay(x, home));
    // 第八轮 F11：家用版坐向专忌改成一句白话
    const cardNotes = home ? homeLore([...cardNotes0, ...cau.main.filter((x) => LORE.test(x))], (grave ? '坟' : isShop(c.type) ? '店' : '房子')) : cardNotes0; // 第九轮 J6
    const nvXiong = cardNotes.filter((x) => NV_XIONG.test(x));
    const softYr = yrLine && !yrVeto ? cardNotes.find((x) => /各书说法不一，也能化解，不像岁破/.test(x)) ?? '' : '';
    // 卡头的提醒：[几等要紧, 那句话, 红字]。候选卡只露两条，其余收进「看理由和留意」；不宜的、红字的不收（headNotes）
    const holShow = (hol || jieText(d.date).includes('交清明')) && !(top && !grave && !hol?.work), qing = /清明/.test(hol?.name ?? '清明'), ztJi = it.ruleEvent === 'jiaqu' && /忌嫁娶$/.test(zhouTangText(d.date));
    const holText = [hol ? `${hol.name.replace(/，部分州$/, '')}${hol.work ? (/调休/.test(hol.name) ? '' : '（调休上班）') : /，部分州$/.test(hol.name) ? '（部分州放假）' : grave ? '' /* fix16 C1-21：安葬不说放假，同单子 */ : '（放假）'}` : '清明', /清明/.test(hol?.name ?? '清明') ? `：清明是扫墓的日子${grave ? '' : `，${c.type === 'marriage' ? '办喜事' : `办「${it.label}」`}请和${home ? '家里人' : '客户'}商量`}` : ''].join('');
    const [heads, tucked] = headNotes(([
      (onlyHours(d, it.ruleEvent ?? undefined) || d.few || noHourDay(d)) && !(top && onlyHours(d) && !BANQUET_LABELS.includes(it.label)) && !((top || kind === 'set') && d.few?.startsWith('＃')) && [1, noHourDay(d) ? (d.cautions.some((x) => x.startsWith('这天没有能用的时辰')) ? '这天没有能用的时辰' : '这天白天没有能用的时辰') /* 清早、夜里还有能用的（盲审四 v20m-L2） */ : onlyHours(d, it.ruleEvent ?? undefined) ? `这天${dayOnly(onlyHours(d, it.ruleEvent ?? undefined)).replace(/^\d/, ' $&')}` : fewTag(d)], // N39-1、2：和定日后的推荐时辰同一处算
      acts && !top && d.nh && bestDates.has(d.date) && [1, '这天没有好钟点'],
      d.date === ymd(new Date()) && new Date().getHours() >= 17 && [1, ["这是今天：已经", new Date().getHours() >= 21 ? '入夜' : '傍晚', "，白天的时辰都过了，要今天办的先看还剩哪些时辰。"].join('')], // 第五轮 C-27
      who.length > 0 && (fold || !xzChong) && !(top && !grave && !isShop(c.type)) && [2, zhengAll ? chongHead(who, c.type, (grave && chongWang(d)) || chongDown, good0, acts).replace(/^这天冲/, '这天正冲').replace(/），留意即可$/, '，天克地冲），介意的可以另挑') : chongHead(who, c.type, (grave && chongWang(d)) || chongDown, good0, acts), true], // 第四轮 G-18：写明冲谁，红字；第七轮 x9：安葬按过世的人看，已降一等的不说「只作提醒」
      fam.length > 0 && (c.type !== 'baobao' || home) && !(top && !grave) && [2, `这天${famZheng ? '正' : ''}冲${fam.map(shuOf).join('、')}${famZheng ? '（天克地冲），介意的可以另挑' : '，留意即可'}`], // 第五轮 G-16、D-0023 第 5、15 点：冲不主事的家人只提醒
      benmingWho(c, it.id, d.ganzhi).length > 0 && [2, ["这天是", benmingWho(c, it.id, d.ganzhi).join('、'), "的本命日（", d.ganzhi, `日，和出生年同一个干支）：老说法本命日不宜${it.id === 'dongtu' || it.id === 'shuzao' ? '动土' : '办大事'}${top || bestDates.has(d.date) ? `${top || rank.byDate ? '' : '。这几天里它等级最高，所以排第一'}${((n) => n ? `；介意本命日的，下一个是${md(n.date)}（${tierOf(n)}）` : '')(good.find((x) => x.date !== d.date && !benmingWho(c, it.id, x.ganzhi).length))}` : '，同样好的日子里排在后面'}` /* 第九轮 J5（w2-T3）；大屏 3：标着「最好」的不能又说「排在后面」 */].join('')], // 第八轮 F30、K12-2
      xphShown.length > 0 && !top && [2, xphLine(xphShown)], // 1.26.0（D-0022 第 17、41 点）：刑、破、害只提醒
      !top && shanHeed(d).length > 0 && [2, shanHeed(d).join('；')],
      !top && tuWangOf(d) && [2, tuWangOf(d)],
      tooLate(d) && [1, tooLateSay],
      clash.length > 0 && [3, ["先后：这天", clash.join('、')].join('')], // 第五轮 G-07：不删候选、不改排序
      chongClash(c.type, it.id, d.date, dateOf).length > 0 && !(top && wedClash(d)) && [3, ["留意：这天", chongClash(c.type, it.id, d.date, dateOf).join('、')].join('')], // 1.30.0（ZHENGLI N8）
      !anAll && anNote(d) && [3, anNote(d)], // 第九轮 J10（v5-B2）；每张都一样的，在这一项顶上说一次
      babyEarly(c, it.id, d.date, dateOf) && [3, babyEarly(c, it.id, d.date, dateOf)],
      isYgj(d) && !(zh?.bad ?? []).some((l) => /杨公/.test(l)) && [4, '杨公忌日，已降一等', true], // 第八轮 K14-4：「不利」里已说的不再说
      ...(top ? [] : folk.filter((x) => !x.startsWith('民间习俗：清明') /* 放假那行已说 */).map((x): HeadNote => [4, x])),
      newYearDay(d.date) && !folk.some((x) => /除夕|初一/.test(x)) && !(hol && /除夕|春节/.test(hol.name)) && [4, `这天是${newYearDay(d.date)}，民间多在家过年`], // 第八轮 F06：服务器没给俗忌提醒的事也说
      !top && pregnantOn(!!c.pregnant, d.date, c.due) && ((t): HeadNote | false => !!t && [4, t])(tsMonths.length && taishenMonthWarn(d.lunarLabel, it.id) ? (taishenDayHit(d.ganzhi, it.id) ? `家有孕妇：这天胎神也正在${it.id === 'anzao' ? '灶' : '床'}` : '') : taishenWarn(d.lunarLabel, d.ganzhi, it.id)), // 第九轮 X7（k8-T2）：胎神在床的月份上面已说一次，每张卡只说这天的
      pregnantOn(!!c.pregnant, d.date, c.due) && youshenPreg(d.ganzhi, it.ruleEvent ?? it.id) && [4, youshenPreg(d.ganzhi, it.ruleEvent ?? it.id)], // 第八轮 R4-1：安床日游神只给家有孕妇的
      due && !top && [4, due],
      ...(top ? [] : nvXiong.map((x): HeadNote => [4, x])) /* 最上面那天，推荐卡「要留意」头一句已说 */,
      ztAn && [4, ztAn],
      !top && binlang(d) && [4, binlang(d)],
      sanniangSay(d.lunarLabel, it.ruleEvent) && [4, sanniangSay(d.lunarLabel, it.ruleEvent)], // D-0024 第 17 点：不改等级、先后
      qing && holShow && [4, holText],
      ztJi && [4, ztSay(zhouTangText(d.date, couple?.noWengGu), home)], // 第五轮裁决 38（G-18）：只作资料，不改等级
      !newYearDay(d.date) && !ZANG_EV.has(it.ruleEvent ?? '') && yearEnd(it.ruleEvent ?? '', d.date) && [4, '这天在过年（除夕到初三），多数人不挑这几天办'],
      partnerHit(d).length > 0 && minorLines.length > 0 && [1, `降一等：${minorLines.join('；')}`], // 外面只写冲合伙人，会当成是他害的（盲审四 v07m-8）
      !top && yearDayChong(d.date) && [4, yearDayChong(d.date)],
    ] satisfies (HeadNote | false | '' | null | undefined)[]).filter((x): x is HeadNote => !!x), fold);
    const noteEl = ([, x, red]: HeadNote) => <small key={x} className={red ? 'c is-ygj' : 'c'}>{tidy(x)}</small>;
    const votes = d.zonghe ? votesOf(d) : '';
    const votesNo = fold ? (/说可以/.test(votes) ? votes.split('，') : [votes]).filter((x) => /有忌/.test(x) || (!top && /不宜/.test(x))).join('，') : ''; // 有书说不宜的，折起来也看得到是哪部（最上面那天，推荐卡上说了）
    const vetoEl = xz && <>
        {xz.veto.filter((x) => !/今年逢/.test(x) && !(chongDown && CHONG_DOWN_RE.test(x))).map((x) => <small key={x} className="c">{tidy(["不宜：", xzT(x, d.date)])}</small>)}
        {yrVeto && <small className="c">{tidy(["不宜：", yrLine])}</small>}
    </>;
    const more = (
      <>
        {tucked.map(noteEl)}
        {votes && <small>{tidy(votes)}</small>}
        {/* 第四轮 G-02 m2：否决、降等的放在前面 */}
        {/* 第六轮 F-43：朝向整年的讲究（岁破、三煞、年克、阴府）合成一句，先说对这件事的影响，不逐条摆术语 */}
        {/* fix16 C2-15：降等的几条合在一行，写明合起来只降一等（服务器 xz.minor 有几条都只降一等），羊刃不再说「小有不利」；「年克山家各书说法不一」那句并进来，不另起一行 */}
        {!fold && good0 && vetoEl}
        {minorLines.length > 0 && !partnerHit(d).length && <small className="c">{tidy(["降一等", minorLines.length > 1 ? '（这几条合起来只降一等）' : '', "：", minorLines.join('；'), softYr ? `（${softYr}）` : ''])}</small>}
        {/* 第七轮 k4：《玉匣记》名单里有、只因行嫁月降等的，不说「说不宜」 */}
        {/* fix16 C1-10：月忌、杨公忌对这件事不算忌的（softJi，同核对单、选日子），不再说「《玉匣记》说不宜」和「N 部古书都说可以」打架 */}
        {d.level === '忌' ? (yxjMonthOnly(d) ? <small className="c">{tidy(tx(yxjMonthLine(d.ji.map(plainYxj))))}</small> : d.ji.some((x) => !softJi(d, x)) && <small className="c">{tidy(`《玉匣记》${d.zonghe?.yes.includes('玉匣记') ? '另有提醒' : '说不宜的原因'}${!d.zonghe?.yes.includes('玉匣记') && d.ji.some((x) => /不在《鳌头/.test(x)) ? '（没有专写这件事，照《鳌头通书》的名单看）' : ''}：${d.ji.filter((x) => !softJi(d, x)).map((x) => tx(plainYxj(x))).join('；')}`)}</small>) : yxj.length > 0 && <small>{tidy(yxj.map(tx).join('；'))}</small>}
        {/* 第五轮 G-08 y2：值日宿是一般的说法，这件事自己的歌诀忌它的，注明不算 */}
        {zh && zh.good.length > 0 && <small className="pro-good">{tidy(["另有：", zh.good.map((l) => (suClash(l, d) ? `${l}（这是一般的说法，对${it.label}不算）` : l)).join('；')])}</small>}
        {/* 补做2（v8-B7）：《玉匣记》没判忌、但这天另逢月忌这类（核对单打 ✕ 的），卡上「不利」也列，不只说「几部古书都说可以」 */}
        {((un) => un.length > 0 && <small className="c">{tidy(["不利：", un.join('；')])}</small>)(oneSay(bad.map(tx), [...(!yxjMonthOnly(d) ? d.ji.filter((x) => !softJi(d, x)).map((x) => tx(plainYxj(x))) : []), ...heed]))}
        {heiOk.length > 0 && <small>{tidy(heiOk.map(tx).join('；'))}</small>}
        {ref.length > 0 && <small>{tidy(["排序参考：", ref.map(tx).join('；')])}</small>}
        {xzGood.length > 0 && <small className="pro-good">{tidy(joinParen(xzGood.join('；'), homeTail(xzGoodTail(d), home)))}</small>}
        {/* 补做2（x11-B1）：婚嫁带了两人生年的，生年看出的三合、禄日这类能升等；选日子、合婚只按生肖看，等级会不同，说一句为什么 */}
        {c.type === 'marriage' && (couple?.brideGz || couple?.groomGz) && xzGood.length > 0 && ((t0) => t0 && t0 !== tierOf(d) && <small>{tidy(`只按生肖看这天是「${t0}」；这里按两人的出生年再细看，所以是「${tierOf(d)}」`)}</small>)(d.zonghe ? tierTrace({ ...d, zonghe: { ...d.zonghe, xz: undefined } }).final : '')}
        {/* 第五轮 G-78：留意多于两件，一件一行 */}
        {heed.length > 0 && (heed.length > 2 ? ['', ...heed].map((x) => <small key={x} className="c">{tidy(x ? `· ${x}` : '留意：')}</small>) : <small className="c">{tidy(["留意：", heed.join('；')])}</small>)}
        {oldTips.length > 0 && (
          <details className="pro-minnan">
            <summary>{tidy(["还有 ", oldTips.length, " 条旧俗讲究"])}</summary>
            <small>{tidy('老说法，该算的已经算进等级和先后；不讲究的照常办。')}</small>
            {oldTips.map((x) => <small key={x}>{tidy(c.pregnant ? x.replace(/（名目：[^）]*）/, '') : x)}</small>)}
          </details>
        )}
        {/* 第七轮 k4：卡头已写「这天冲宅主」的，提醒里同一句（宅主不主事，留意即可）不再说 */}
        {cardNotes.filter((x) => x !== softYr && !nvXiong.includes(x)).map((x) => <small key={x}>{tidy([/^(按[《新]|这天对|\S时别用)/.test(x) ? "" : "提醒：", x]) /* 二轮 pro#5：合成的那句自带「按…看」，不再冠「提醒：」 */}</small>)}
        {shanDays?.days[d.date] && (
          <small className={shanDays.days[d.date][it.id === 'anzang' ? 'anzang' : 'shuzao'] ? 'pro-shan is-on' : 'pro-shan'}>
            {tidy(yongjiSay(shanDays, it.id, d.date))}
          </small>
        )}
      </>
    );
    return (
      <li key={d.date} id={acts ? `cand-${it.id}-${d.date}` : undefined} className={`${choice.date === d.date ? 'on' : ''}${kind && ` is-${kind}`}`.trim()}>
        <span className="pro-d">
          <span className={top ? 'sr' : 'pro-dh'}>
            <em className={`seal ${tierOf(d) === '上吉' ? 'is-top' : ''}`} data-lv={tierOf(d)}>{tierOf(d)}</em> <b>{tidy(dateLabel(d.date))}</b>
            {acts && (/* 第十轮 z9-N8、p19-N4：按远近排的，原来另给等级第一的那天盖「最好」，同一列两个章；只标最上面那张同一天 */ bestDates.has(d.date) && !((guiyueDay(d.cautions) || !!d.zonghe?.jump?.length || /正月初三|清明/.test(sujiNames(d.cautions).join())) /* 赤狗、清明也不盖「最吉」（N40-5、N40-19） */ && /^最[吉好]$/.test(bestSeal)) /* 第八轮 R8（n2、w10、x8）：鬼月的不标「最好」，卡头只用一个叫法 */ && (clash.length ? <em className="seal is-best is-flat">先后反了</em> : <em className={`seal is-best${tierOf(d) === '平' ? ' is-flat' : ''}`}>{topSeal}</em>))}
          </span>
          <small>{tidy(["农历", d.lunarLabel, "，", d.ganzhi, "日，", d.jianchu, "日", votesNo && '。'])}{votesNo && <span className="c">{tidy(votesNo, 6, '。' /* 前面那个句号：开括号跟着收半格 */)}</span>}</small>
          {pickedNote(it, d.date, pickedMine) && <small className="pro-good">{tidy(pickedNote(it, d.date, pickedMine))}</small>}
          {/* 第五轮 O-10：海外另注当地时间 */}
          {jieText(d.date) && <small>{tidy(bjLocal(jieText(d.date), d.date))}</small>}
          {/* 第四轮 G-43：标假日；清明是扫墓的日子 */}
          {/* 第五轮 G-84：节名里已有「调休」的不再加；G-36：家用版、开业签约的说法 */}
          {holShow && !qing && <small>{tidy(holText)}</small>}
          {/* 第五轮裁决 38（G-18）：嫁娶周堂，只作资料，不改等级 */}
          {it.ruleEvent === 'jiaqu' && !ztJi && <small>{tidy(ztSay(zhouTangText(d.date, couple?.noWengGu), home))}</small>}
          {twinDays.some((x) => x.date === d.date) && <small className="pro-good">{tidy(`这天${twin!.it.label.replace(/（.*?）/g, '')}也行（${tierOf(twinDays.find((x) => x.date === d.date)!.days[1])}），${((n) => (n ? `只是逢${n.replace(/（.*$/, '')}，老讲究忌请客，介意的分开办` : '可以同一天办'))([it.id, twinId].includes('manyue') ? shuBackOf(it.id === 'manyue' ? d : twinDays.find((x) => x.date === d.date)!.days[1])[0] : undefined)}`)}</small>}
          {/* 第五轮 G-79：自定的日子不是吉日，说为什么 */}
          {!acts && !good0 && d.zonghe && <small className="c">{tidy(["为什么是「", tierOf(d), "」：", ((b, more) => (!more ? b : /但另有不利$/.test(b) ? b.replace(/另有不利$/, '有下面几条不利') /* 「另有不利」不说两遍（s09m-15） */ : `${b}；另有下面几条不利`))(plainBooks(d.zonghe, tierOf(d), offSlot(d)), !!d.zonghe.xz && d.zonghe.xz.veto.length + d.zonghe.xz.minor.length > 0)])}</small>}
          {!good0 && vetoEl /* 不宜的先说（盲审六 x08m-7） */}
          {heads.map(noteEl)}
          {fold && good0 && vetoEl}
          {!fold && more}
        </span>
        <span className="pro-foot">
        {fold && <details className="pro-why-fold"><summary><span>看理由和留意{tucked.length > 0 && <span className="alm-nw">（另 {tucked.length} 条）</span>}</span></summary>{more}</details>}
        {kind === 'set' ? (
          <span className="pro-acts">
            <button type="button" onClick={reopen}>换一天</button>
            {acts ? <button type="button" className="is-set" aria-pressed="true" title="再点一下取消" onClick={() => choose(d)}>已定此日</button> : <em className="pro-pending">{choice.fell ? '原来定的' : home ? '自定' : '师傅自定'}</em>}
          </span>
        ) : acts ? (
          <span className="pro-acts">
            {(good.length > 1 || cmp.length > 0) && <button type="button" className="is-text" aria-pressed={cmp.includes(d.date)} aria-label={`${cmp.includes(d.date) ? '取消比较' : cmp.length === 1 ? `和${md(cmp[0])}比` : '比较'}：${dateLabel(d.date)}`} onClick={() => toggleCmp(d.date)}>{cmp.includes(d.date) ? '取消比较' : cmp.length === 1 ? `和${md(cmp[0])}比` : '比较'}</button>}
            <button type="button" className={choice.date === d.date ? 'is-set' : undefined} aria-pressed={choice.date === d.date} title={choice.date === d.date ? '再点一下取消' : undefined} aria-label={`${choice.date === d.date ? '已定此日' : '定为此日'}：${dateLabel(d.date)}`} onClick={() => choose(d)}>{choice.date === d.date ? '已定此日' : '定为此日'}</button>
          </span>
        ) : kind === 'peek' ? (
          <span className="pro-acts"><button type="button" onClick={() => setPeek('')}>收起</button></span>
        ) : (
          <span className="pro-acts"><em className="pro-pending">{choice.fell ? '原来定的' : home ? '自定' : '师傅自定'}</em></span>
        )}
        </span>
      </li>
    );
  };
  // 第十一轮 r11-10：怎么排的、哪些天不列，有候选时收进「怎么排的」一行，正文只留「候选 N 天」
  // 头一天比同等级（或更好）的早很多：排法不动，把早的那天和差几天说出来（第七轮 y07m-M6：签了约就在付租金）
  const daysLate = (d: Judged) => Math.round((Date.parse(good[0].date) - Date.parse(d.date)) / 864e5);
  const sooner = li || urgent || toWed || good.length < 2 || tierOf(good[0]) === '平' ? undefined : good.filter((d) => inRange(d) && !gone(d) && !tooLate(d) && daysLate(d) >= 30 && TIERS.indexOf(tierOf(d)) <= TIERS.indexOf(tierOf(good[0]))).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  const soonerWhy = sooner && [lateWhy(sooner, good[0]), holLate(sooner) && `${holOf(sooner.date)!.name.replace(/，部分州$/, '')}放假`].filter(Boolean).join('、');
  const soonSay = sooner ? `${md(sooner.date)}也是「${tierOf(sooner)}」，早 ${daysLate(sooner)} 天${soonerWhy ? `，${/^(这天)?只有/.test(soonerWhy) ? '' : '只是'}${soonerWhy.replace(/^这天/, '').replace(/^是/, '')}` : ''}；赶时间的可以选它。` : '';
  // 近的只有「平」：不说「先给近的」又头推几个月后的
  const flatNear = firstNear && !sooner && good.length > 1 && tierOf(good[0]) !== '平' ? good.filter((d) => inRange(d) && !gone(d) && daysLate(d) >= 30).sort((a, b) => (a.date < b.date ? -1 : 1))[0] : undefined;
  // 店门、大门朝向整年不宜装门的：头一句先说结论，道理收起来（第七轮 y07m-L3）
  const sha = it.id === 'anmen' && !good.length ? shaWait(days ?? [], today, { shop: isShop(c.type), ruzhai: c.items.includes('banjia') }) : '';
  const shaSay = sha && (([yr, till]) => `${isShop(c.type) ? '店门' : '大门'}照这个朝向，${yr}不宜装门，要等${till}，日子见下面。门是现成的、不用装的，在资料里去掉「安门」就行`)(shaYears((days ?? []).find((d) => d.date >= today)!.date, today));
  const soonest = good.filter((d) => inRange(d) && !gone(d)).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  const orderSay = good.length > 1 ? (urgent ? `，按日子先后${pushed.length ? `；${pushedSay(pushed)}，有别的日子时不排第一，列在${md(good[0].date)}之后（不讲究这些的可以直接用）` : ''}` : toWed ? `，${toWed.guess ? `婚期还没定，先按${toWed.label}往前、离它最近的好日子排起` : `从${toWed.label}往前、距婚期最近的好日子排起`}${wedPushed.length ? oneParen(`（${nearerWhy(wedPushed, good[0])}，有别的日子时不排第一）`) : ''}` : near ? `，${bound!.date < today ? `${bound!.label}已经过了，从今天起` /* 第九轮 J5（x2-B3 等）：起点不早于今天 */ : `从${bound!.label}${bound!.strict ? '之后' : / 天（[^）]*）$/.test(bound!.label) ? '起' : '当天起'}`}${byNear ? `最近的好日子排起${pushed.length ? oneParen(`（${pushedSay(pushed)}，有别的日子时不排第一；不讲究的可以直接用更早的）`) /* 第九轮二遍回归 N-C */ : ''}` : `挑，${headDay && inRange(headDay) ? '先放近的一天，其余' : ''}好的在前${soonest && soonest !== good[0] ? `（最近的一天是${md(soonest.date)}，「${tierOf(soonest)}」）` : ''}`}` : firstNear ? `，${c.items.length > 1 ? '后面几件要跟着它往后排，所以' : ''}从最近的好日子排起${pushed.length ? oneParen(`（${pushedSay(pushed)}，有别的日子时不排第一；不讲究的可以直接用更早的）`) /* 第九轮二遍回归 N-C */ : ''}` : '，好的在前') : '';
  const notListed = [
    skipped > 0 && `；冲${c.type === 'marriage' ? (one ? (one[0] === '女方' ? '新娘' : '新郎') : '新郎或新娘') : zhaiNames(c).join('或')}生肖的 ${skipped} 天不列${c.type === 'marriage' && it.id !== 'jiaqu' ? '（选日子那边这种日子照列、同样好的日子里排后；日课单是给新人定的正式日子，直接不列）' /* 第九轮回归 z5-B2 */ : ''}`,
    cut > 0 && `；${sameLow ? '和' : '早于'}${near && good.length > 1 ? '它' /* 前半句已说过是哪一件 */ : bound!.label}${sameLow ? `同一天${cut > 1 ? '和更早' : ''}` : ''}的 ${cut} 天不列${sameLow ? '（这两件不在同一天办）' : ''}`,
    // 第七轮 k9：已定的日子本身晚于后一项（自定了更早的后一项）照列，说清，不和「晚于……不列」打架
    guessN > 0 && `；${good.length > 1 ? '' : `婚期还没定，先按${toWed!.label}往前排，`}和它同一天${guessN > 1 ? '和更晚' : ''}的 ${guessN} 天不列（${it.label.replace(/（.*?）/g, '')}在婚期之前办）` /* reg9 N1：按这一项说，安床卡不说「纳采」 */ /* 第八轮三 A2 */,
    cutHigh > 0 && !babyGone && `；${sameHigh ? `和${cap!.label}同一天${cutHigh > 1 ? '和更晚' : ''}` : `晚于${cap!.label}`}的 ${cutHigh} 天不列${sameHigh ? '（这两件不在同一天办）' : ''}`,
  ].filter(Boolean).join('');
  // 第五轮 G-08 u2：输入框里的默认理由和定稿同一个（自定的凶日、冲人的默认留空）
  const pj = picked?.day && choice.date ? byHour(picked.day, choice.date, choice.hour) : picked?.day ?? null;
  const rs = choice.reasons ?? defaultReasons(c, it.id, choice, pj);
  const own = defaultReasons(c, it.id, { ...choice, reasons: undefined }, pj).map((r) => follow(sayLite(r ?? ''))); // App 自己写的理由不拿去认求助
  // 第六轮 G-05：先列 3 张（第一张展开、其余理由折起），其余点开再列
  const keepShown = (d: Judged, k: number) => k < 3 || d.date === choice.date || tierOf(d) === '上吉';
  const shownCands = all ? good : good.filter(keepShown); // N40-11：上吉不折起来
  // 最上面推荐的只有一天时，它在列表里那一格接在推荐卡下面：只留农历、理由和按钮
  const topDay = !li && rank.best.length === 1 && shownCands.some((d) => d.date === rank.best[0].date) ? rank.best[0].date : '';
  const candList = topDay ? [...shownCands].sort((a, b) => Number(b.date === topDay) - Number(a.date === topDay)) : shownCands;
  const jump = (d: string) => {
    setAll(true);
    setTimeout(() => document.getElementById(`cand-${it.id}-${d}`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' }), 0);
  };
  const pickRank = (d: string) => {
    if (d === topDay) { const x = document.querySelector<HTMLDetailsElement>(`#cand-${it.id}-${d} details`); if (x) x.open = true; return setPeek(''); } // 就在下面一格：点了摊开理由
    if (good.some((g) => g.date === d)) return (setPeek(''), jump(d));
    setPeek(d);
    setTimeout(() => document.getElementById(`peek-${it.id}`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' }), 0);
  };
  const peekDay = peek ? days?.find((d) => d.date === peek) : undefined;
  // N39g-1：推荐的那张不动，他定的另写一行，说清差多少
  const mineSay = ((d) => { const n = d && top0 && d.date !== top0.date && d.date >= today && !li ? TIERS.indexOf(tierOf(d)) - TIERS.indexOf(tierOf(top0)) : undefined; return n === undefined ? '' : `你定的是${dateLabel(d!.date)}「${tierOf(d!)}」，${n ? (n > 0 ? `比推荐的低${'一两三四'[n - 1]}等` : '比推荐的那天还好') : '和推荐的同一等级'}${n > 0 || !lateWhy(d!, top0) ? '' : `，只是${lateWhy(d!, top0)}`}。`; })(picked?.day);
  const undoWhat = undo ? [undo.reasons && JSON.stringify(undo.reasons) !== JSON.stringify(choice.reasons) && `改过的${home ? '单子上的' : '客户单'}理由`, undo.custom && undo.note?.trim() && choice.note !== undo.note && `自定日写的${noteName(home)}`].filter(Boolean).join('和') : '';
  const shortList = good.filter(keepShown).length;
  const skipHour = !(choice.hour?.trim() || BANQUET_LABELS.includes(it.label) || pastKept(choice, today)); // 还没选时辰
  // 定好的那天要说的几句：收起、摊开都用
  // 点一下就取消的、一起放开的，都说一声、能撤回（盲审六 x53m-2、6）
  const redoRow = freed && freed.ids.every((id) => !dateOf(id)) ? <p className="pro-undo" role="status"><span>{tidy(`${freed.names}的日子放开了，从上往下重新定。`)}</span><button type="button" onClick={() => { freed.back(); setFreed(null); }}>撤回</button></p>
    : after.length > 0 && (behind || (!settled && !!days && (good.length ? good.length < 3 && cutHigh > 0 && after.length > 1 : (cut > 0 || cutHigh > 0) && !(after.length === 1 && capFix)))) ? <p className="pro-warn" role="note">{tidy(((names) => (behind ? `${shortLabel(it.label)}往后挪了，${names}还是原来的日子，要一起往后排。` : `${names}已经定了日子；这一项要往后排的，把它们一起放开。`))(after.map((x) => shortLabel(x.label)).join('、')))}<button type="button" className="dj-inline" onClick={() => { const ids = after.map((x) => x.id); setFreed({ ids, names: after.map((x) => shortLabel(x.label)).join('、'), back: onFree(ids) }); }}>{withGo(after.length > 1 ? `放开后面 ${after.length} 件，重新定` : `放开${shortLabel(after[0].label)}，重新定`)}</button></p> : null;
  const offRow = undo?.date && !choice.date ? <p className="pro-undo" role="status"><span>{tidy(`${md(undo.date)}已经取消了。`)}</span><button type="button" onClick={() => { onChoice({ date: undo.date, custom: undo.custom, fell: undo.fell, reasons: undo.reasons, rec: undo.rec, buyi: undo.buyi, note: undo.note }); setUndo(null); }}>撤回</button></p> : null;
  const setNotes = (
    <>
      {mineSay && <p className="pro-why" role="status">{tidy(mineSay)}</p>}
      {/* 第四轮 G-50：填的日子正好是候选，就定那张候选卡，说一声 */}
      {/* fix16 C1-13：早于满月、百日或前一项（本不列）的，不说「在候选里」 */}
      {choice.date && pastKept(choice, today) && <p className="pro-why">{tidy(["已定 ", dateLabel(choice.date), "：这天已过，照原定保留，不用改。"])}</p>}
      {choice.date && !choice.custom && choice.date >= today && (!inRange({ date: choice.date }) || !!days) /* 还没取到，先不说在不在候选里（盲审五 w53m-8） */ && !(inRange({ date: choice.date }) && good0.some((d) => d.date === choice.date)) /* 2026-12-17：候选里定的，按钮已是「已定此日」，不再说一遍 */ && <p className="pro-why">{tidy(["已定 ", dateLabel(choice.date), "：", inRange({ date: choice.date }) ? (settled ? '照用；要改就点「换一天」。' /* 这时下面没列候选（第七轮 y04m-14） */ : good.length ? '这一天不在下面的候选里。已定的照用。' : '按现在的资料，这一天不算候选。已定的照用。') /* 正在换的不再叫人点「换一天」（盲审五 w05m-7） */ /* 第十轮回归 g4：安床定好后婚期往后挪 */ : `${choice.custom ? '你自己定的，' : '别的日子改过以后，这天' /* 从候选里点的，不说自己定的（盲审四 v07m-6） */}${babyEarly(c, it.id, choice.date, dateOf) || (!afterBound(choice.date, bound) ? `${choice.date === bound!.date ? '和' : '早于'}${bound!.label}${choice.date === bound!.date ? '同一天' : ''}` : `${choice.date === cap!.date ? '和' : '晚于'}${cap!.label}${choice.date === cap!.date ? '同一天' : ''}`)}${settled ? '；要换就点「换一天」' : ''}。`])}</p>}
      {undo && undoWhat && choice.date && <p className="pro-undo" role="status">改了日子，原来{undoWhat}没有沿用。<button type="button" onClick={() => { onChoice({ date: undo.date, custom: undo.custom, fell: undo.fell, reasons: undo.reasons, buyi: undo.buyi, note: undo.note }); setUndo(null); }}>撤回{undo.date ? `（回到${md(undo.date)}）` : ''}</button></p>}
      {/* 第四轮 G-08 u3：自定了不宜的日子，可让客户单说一句 */}
      {/* 第五轮 G-08 u3：家用版自定了不是吉日的，默认勾上 */}
      {/* 第六轮 G-66：手填的时辰在交节以前、按上月成了凶的，同样问 */}
      {it.id === 'anzao' && choice.date && <label className="pro-check"><input type="checkbox" checked={zaoOn(c, choice)} onChange={(e) => onChoice({ zao: e.target.checked })} />{tidy(`${home ? '单子' : '客户单'}上印一句「${zaoSay(choice.date)}」（别的书另有说法；橱柜、烟道已经定了的不用印）`)}</label>}
      {choice.date && buyiAsk(choice, pj) && !(liChengfu(c, it.id) && !choice.custom) && <label className="pro-check"><input type="checkbox" checked={buyiOn(c, choice, pj)} onChange={(e) => onChoice({ buyi: e.target.checked })} />{home ? '单子' : '客户单'}上印一句「{(home && noHourBuyi(pj, it.ruleEvent ?? undefined, choice.hour)) || buyiText(home)}」{!choice.custom ? `（${choice.hour} 在交节以前，按上个月算这天是「${tierOf(pj!)}」）` : ''}</label>}
    </>
  );
  const waitDay = <p className="alm-wait">{tidy(picked?.error ? <>{errText(picked.error, '这一天的资料')}{retryPicked && <RetryBtn onClick={retryPicked} />}</> : '正在取这一天的资料…')}</p>;
  const candUl = (
    <>
      {!li && good.length > 0 && (
        <ul className={`pro-cands${choice.date ? '' : ' is-fresh'}`}>
          {candList.map((d, k) => dayCard(d, true, k > 0 || d.date === rank.best[0]?.date || d.date === choice.date /* 2026-12-17：上面最好的那张已说理由，同一天这里折起；定了的那张也一样 */, d.date === topDay ? 'top' : ''))}
        </ul>
      )}
      {!li && shownCands.length < good.length && <button type="button" className="pro-later" onClick={() => setAll(true)}>看剩下的 {good.length - shownCands.length} 天</button>}
      {!li && all && shortList < good.length && <button type="button" className="pro-later" onClick={() => { setAll(false); requestAnimationFrame(() => backIntoView(listHead.current)); }}>收起，只列 {shortList} 天</button>}
    </>
  );
  // 怎么挑的、怎么排的、哪些天不列：收成一行，放在候选后面
  const howSay = good.length > 0 && !li && (notListed || orderSay.length > 12) ? `${(orderSay + notListed).replace(/^[，；]/, '')}。` : '';
  // 单子上印的理由和说明：替客户出的摊开，自家用的收成一行（自定的日子要写一句，也摊开）
  const says = (
    <>
      {it.ruleEvent && choice.date && picked?.day && (
        <>
          {[0, 1].map((k) => (
            <Say row key={k} skip={(t) => own.includes(t)} value={choice.reasons ? raw.reasons?.[k] ?? '' : follow(sayLite(rs[k] ?? '')) /* 和单子上印的同一句 */} onValue={(v) => (setUndo(null), onChoice({ reasons: [0, 1].map((i) => (i === k ? v.replace(/\n/g, '') : follow(sayLite(rs[i] ?? '')))) }))}>{(box, help) => <><label className="pro-wide">
              <span>{hint(`${home ? '单子上的理由' : '客户单理由'} ${k + 1}（${rs[k]?.trim() ? '可改可删' : '选填'}）`)}</span>
              {/* 第五轮 G-25：繁体界面预填的也是繁体 */}
              <Grow {...box} className="pro-reason" />{/* 审图 2026-12-21：单行框把长理由截成「…「入宅移」」看不全；改成会长高的多行框（理由是一句话，不收换行） */}
            </label>{help}</>}</Say>
          ))}
          {choice.reasons && <button type="button" className="pro-later" onClick={() => (setUndo(null), onChoice({ reasons: undefined }))}>用回建议的理由</button>}
        </>
      )}
      {it.ruleEvent && (
        <Say row value={raw.note ?? ''} onValue={(note) => onChoice({ note })}>{(box, help) => <><label className="pro-wide"><span>{hint(home ? (choice.custom ? '备注（选填，写了印在单子上）' : '补充说明（选填）') : choice.custom ? '师傅意见（自定的日子必填，印在日课表上）' : '师傅补充意见（可留空）')}</span><Grow {...box} id={`pro-note-${it.id}`} placeholder={choice.custom ? (home ? '例：家里人商量后定这天' : '写明为何定这一天、所据何书何法') : undefined} /></label>{help}</>}</Say>
      )}
    </>
  );
  const how = <details className="pro-minnan"><summary>{tidy(`${shortLabel(it.label)}看哪些讲究${howSay && notListed ? '，哪些天不列' : ''}`)}</summary><small>{tidy(home ? it.note.replace(/请师傅/g, '请').replace(/供师傅/g, '供') : it.note)}</small>{howSay && <small>{tidy(howSay)}</small>}</details>;
  return (
    <section className="pro-card" id={`pro-item-${it.id}`} tabIndex={-1}>
      <h3>{tidy(it.label)}</h3>
      {/* 设计复审 g3-25：勾选框按纳采、安床、嫁娶排，下面各节嫁娶在前；说一句为什么（不改勾选次序，见 domain/pro.ts） */}
      {c.type === 'marriage' && it.id === 'jiaqu' && c.items.some((x) => x !== 'jiaqu') && <p className="pro-why">{tidy(['先定婚期，', KE_TYPES.marriage.items.filter((x) => x.id !== 'jiaqu' && c.items.includes(x.id)).map((x) => x.label.replace(/（.*?）/g, '')).join('、'), '按婚期往前挑。'])}</p>}
      {/* 装修入伙日课（第四轮裁决 28）、开店、宝宝日课（第五轮裁决 38）：几件事前后隔几个月，各项各自从哪个月起看 */}
      {(c.type === 'zhuangxiu' || c.type === 'kaidian' || c.type === 'baobao') && member && !settled && (
        <div className="pro-form pro-from">
          <label>
            <span>这一项从哪个月起</span>
            <DateBox type="month" min={FIRST_MONTH} max={LAST_MONTH} value={choice.from ?? months[0] ?? c.from} onChange={(e) => e.target.value && later0(clampMonth(e.target.value))} />
          </label>
        </div>
      )}
      {/* 如今装修多半只装燃气灶，先说清要不要挑（第七轮 y53f-I） */}
      {it.ruleEvent === 'anzao' && <p className="pro-why">{tidy('只装燃气灶、电磁炉的，不必另挑日子；砌灶台、新厨房安灶的，看下面。')}</p>}
      {!it.ruleEvent ? (
        <div className="pro-form">
          <label><span>{tidy('师傅自定日期')}</span><DateBox type="date" value={choice.date ?? ''} onChange={(e) => onChoice({ date: e.target.value || undefined })} /><ZhDate value={choice.date} /></label>
          <Say row value={raw.note ?? ''} onValue={(note) => onChoice({ note })}>{(box, help) => <><label className="pro-wide"><span>{hint('师傅意见（必填，署名印在日课表上）')}</span><Grow {...box} id={`pro-note-${it.id}`} placeholder="写明所据何书何法" /></label>{help}</>}</Say>
        </div>
      ) : needCouple ? (
        <p className="alm-state">{tidy("先在资料里选男方或女方生肖，至少选一方。")}</p>
      ) : !member ? (
        // fix16 C2-05：免费版勾了用事，这一项不留白
        <>
          {free && <FreeDay it={it} c={c} couple={couple} zhu={zhu} months={months} today={today} r={freeDays!} />}
          {free ? first && <p className="pro-why">{tidy(`免费版每件先给一天；其余候选、定日子、打印要会员，在这页最下面开通。`)}</p> : <p className="pro-why">{tidy([lockWhen, '，这里列这一项的候选日子、可以定日。'])}</p>}
        </>
      ) : settled ? (
        <>
          {picked?.day ? <ul className={`pro-cands${choice.custom ? ' pro-custom' : ''}`}>{dayCard(picked.day, !choice.custom, !choice.custom, 'set')}</ul> : <>{waitDay}<button type="button" className="pro-later" onClick={reopen}>换一天</button></>}
          {setNotes}{redoRow}
        </>
      ) : !days || waitWed ? (
        <p className="alm-wait">{tidy(error ? <>{errText(error, '择日')}{onRetry && <RetryBtn onClick={onRetry} />}</> : '正在筛日…')}</p>
      ) : (
        <>
          {offRow}{redoRow}
          {/* 第七轮 x8、k7、k11：婚嫁先定婚期，纳采、安床再按婚期往前挑 */}
          {/* 第八轮 F25、K2-2：嫁娶已放第一张，纳采、安床按婚期往前排，「建议先定下面的嫁娶」不再每张卡各说一遍 */}
          {/* D-0037 Q9 A（v15、x4）：坐山今年犯三煞、安门整段挑不出的，装修开工这张先提醒（不改判定） */}
          {it.id === 'dongtu' && ((ad) => !!ad && <p className="pro-why">{tidy(`先提醒：${ad}；装修开工不看坐山，照常排，大门留到那时再装。`)}</p>)(((od) => (od ? shaWait(od, today, { shop: isShop(c.type), ruzhai: c.items.includes('banjia') }) : ''))(others.find((o) => o.it.id === 'anmen')?.days))}
          {/* 第九轮回归 N3、z6-B6：安门整年犯三煞排不上、跳过了的，后面那件说清这里先没算装门（和安门卡上的说法对上） */}
          {it.id === 'banjia' && c.items.includes('anmen') && !dateOf('anmen') && ((od) => !!od && !!shaWait(od, today) && (([yr, till, too]) => <p className="pro-why">{tidy(`${isShop(c.type) ? '店门' : '大门'}（安门）${yr}犯三煞，要等${till}，还没定日：下面先没算装门，照常排；要先装好门再${isShop(c.type) ? '拜神入伙' : '入宅'}的，也跟着等${too}（见上面「安门」那一项）。`)}</p>)(shaYears(od.find((d) => d.date >= today)!.date, today)))(others.find((o) => o.it.id === 'anmen')?.days)}
          {choice.date && !li && <p className="pro-why" role="status">{tidy(`现在定的是${dateLabel(choice.date)}。`)}<button type="button" className="dj-inline" onClick={() => setBrowse(false)}>{choice.custom ? '就这天' : '不换了'}</button></p>}
          {!li && !good.length && cut > 0 && lowId && <p className="pro-warn" role="note">{tidy(`${lowName}定在${md(dateOf(lowId)!)}，${shortLabel(it.label)}${cap ? `到${capName}前` : '在它后面'}就没有能用的日子了。`)}{capFix && capItem && <button type="button" className="dj-inline" onClick={() => onGo(capItem.id)}>{`去改${capName}的日子 ›`}</button>}<button type="button" className="dj-inline" onClick={() => onGo(lowId)}>{`去改${lowName}的日子 ›`}</button></p>}
          {(!li || !good.length) && <p className={`pro-count${good.length ? '' : ' is-none'}`} ref={listHead}><Tidy>
            {ymText(months[0])}起 <span className="alm-nw">{spanN} 个月内</span>{ownFrom ? '（只这一项改了月份）' /* 第十轮 z7-N6：点的可能是「往前看」 */ : ''}：<span className="alm-nw">候选 <b>{tidy(good.length)}</b> 天</span>{good.length ? (li || good.length < 2 ? '' : urgent || byNear ? nearSay(good, urgent) : toWed ? '，靠近婚期的在前' : headDay ? '，先放近的一天，其余好的在前' : '，好的在前') : jam ? '' : notListed}
            {good.length > 0 && '。'}
            {/* N40-11：近的在前时，更好的「上吉」在后面，点出来 */}
            {firstNear && good.length > 1 && !li && `${it.id === 'kaiye' ? '只排开业这一件，先给近的' : '这是头一件，先给近的，免得后面几件排不下'}${flatNear ? `；近的${md(flatNear.date)}只是「平」，好的要等到${md(good[0].date)}` : ''}。`}
            {soonSay}
            {firstNear && good.length > 1 && tierOf(good[0]) === '次吉' && ((g) => !!g && `${md(g.date)}是「上吉」，等得起的可以选它。`)(good.find((d) => tierOf(d) === '上吉'))}
            {/* 第九轮 J4（u2-B2，D-0036 第 8 条）：开店第一件逢法定假日、还排在第一张（没有同样好的别的日子）时，卡上说为什么不便 */}
            {good.length > 0 && holLate(good[0]) && `${md(good[0].date)}是${holOf(good[0].date)!.name.replace(/，部分州$/, '')}，放假，多数单位不办公，签约、办手续不便；同样好的日子里只有这天，${workSay(workAlt(good.filter((x) => !tooLate(x)), good[0], it.ruleEvent, holOf)) || '介意的看下面别的日子'}。`}
            {good.length === 0 && (jam ? `。${gapWhy}` : babyGone ? `。${cap!.label}早就过了，这一项没有能排的日子（宝宝日课只排满月、百日前后的日子）。` /* fix16 C1-14 */ : cut > 0 || cutHigh > 0 ? `。${gapWhy}` : `。${sha ? `${shaSay}。${capShut && spanN < months.length ? `这里只看到${cap!.label}之前。` : ''}` /* D-0037 Q9 A */ : noCandWhy(days, today, { ...place, later: !cut && !cutHigh && next && next > (months[months.length - 1] ?? '') ? next : null, nextDown, laterYear })}`)}
            {/* 第九轮 J5（x16-T3）：「这个月对公婆（女方父母）不利」是老讲究，说清长辈不在的可以勾掉 */}
            {it.ruleEvent === 'jiaqu' && ((ws) => ws.length > 0 && `有的日子这个月对${ws.map((w) => (w === '公婆' ? '新娘的公婆' : '新娘的父母')).join('或')}不利，差一些：这是老讲究，${ws.map((w) => (w === '公婆' ? '公婆' : '新娘父母')).join('、')}已不在的，在上面资料里勾上${ws.map((w) => `「${w === '公婆' ? '男方父母（公婆）' : '女方父母'}已不在」`).join('或')}就不算。`) /* 第九轮回归 N1：原来先把 ws 换成整句再按「公婆」认，两位都成了女方父母 */(['公婆', '女方父母'].filter((w) => !(w === '公婆' ? c.couple?.noWengGu : c.couple?.noFumu) && good.some((d) => (d.zonghe?.why ?? []).some((x) => x.includes(`对${w === '公婆' ? '公婆' : '新娘的父母'}不利`) || x.includes(`对${w}不利`)))))}
            {sanN > 0 && `已按你勾的不列「三娘煞」${sanN} 天。`}
            {noRoom && `婚期还没定，这几个月的婚期前面都排不下${it.id === 'dinghun' ? '订婚' : '过大礼'}（至少隔 ${WED_GAP} 天）：先定${it.label.replace(/（.*?）/g, '')}，婚期再往后排。`}
            {/* 第十一轮 r11-3：每个候选都有明显的不利，直说，不包装成「最好」 */}
            {tight}{bedSay}
            {poor && `${monthsSpan}没有上吉的日子，排在最前的这天也有明显的不利，不急的话再往后看。`}
            {/* 第六轮 G-55：丧事一天都没有的，和选日子一样说最早要到哪天（服务器往后三年找的最近能用的一天） */}
            {/* 第七轮 R15（w6）：安门等不急的事也和选日子一样直接给最早的日子 */}
            {good.length === 0 && urgent && !cut && !cutHigh && yearShan /* 第九轮回归 N7：挑不出是因为日子本身的，不劝调兼向、暂厝 */ && next && next > (months[months.length - 1] ?? '') && `丧事不能久等：先${home ? '请懂行的人' : ''}看能不能${tuneShan(days ?? [])}；不行的，民间常见的做法是先火化寄存（暂厝），到那时前后再下葬，${home ? '和家里人商量' : '和家属商量'}。`}
            {/* 第六轮 G-24：跟着前一件顺延了月份的，说一句 */}
            {!choice.from && !jam && (fo || cut > 0) && ((after) => (fo?.wed ? `排在${after}之前。` : bound?.strict ? `排在${after}之后。` : `从${after.replace(/(前 \d+ 天)（[^）]*）$/, '$1').replace(/，工期没填按[^，）]*算/, '')}起排。`))(fo?.after ?? bound!.label) /* 第三十三批：原来「现在跟着……那个月起」「……已定，只能排在它之后，从……起看 N 个月」在一张卡上说两遍，看几个月上面也说过了 */}
            {/* 第四轮 G-51：候选很少或都只到「平」，直说；第六轮 G-09：按全部候选里最好的那一等说；丧事不叫人往后看 */}
            {/* 第六轮 A-14：丧事按远近排后，最近能用的只是「平」而后面有上吉、次吉的，点出来 */}
            {!li && nearFlat.length > 0 && ((d) => { const w = d && lateWhy(d, good[0]); return w ? `${md(d!.date)}更早，也是「${tierOf(d!)}」，但${w.replace(/^这天/, '')}。` : ''; })(good.find((d) => d.date < good[0].date && TIERS.indexOf(tierOf(d)) <= 1)) /* 更早的好日子排在后面的，说为什么跳过（盲审六 x53m-8） */}
            {!li && nearFlat.length > 0 && ((sj) => (sj ? `在意${sj}的，选${md(good[0].date)}（「平」）；不在意的，选${md(nearFlat[0].date)}（「${tierOf(nearFlat[0])}」）。` : `急着办选${md(good[0].date)}（「平」）；等得起选${md(nearFlat[0].date)}（「${tierOf(nearFlat[0])}」）。`))(sujiNames(nearFlat[0].cautions)[0] && !sujiDay(good[0].cautions) ? sujiNames(nearFlat[0].cautions)[0].replace(/（老口诀说这天不宜(.+?)）/, '$1忌讳').replace(/^[寅辰]日(?=祭拜|哭丧)/, '') : '') /* 第十轮 p19-8：一句话说清选哪天 */}
            {!li && bestTier === '平' && (urgent ? `${monthsSpan}没有「次吉」以上的日子，${good.length === 1 ? '这一天' : `这 ${good.length} 天`}相对可用（${good.length === 1 ? '只是' : '都只是'}「平」${good.every((d) => d.zonghe?.no.length) ? '，古书说法不一' : good.some((d) => d.zonghe?.no.length) ? '' : '，古书都说可以，另有不利'}），请和${home ? '家里人' : '家属'}商量。` : `${guessN > 0 ? `婚期还没定，先按${toWed!.label}往前找，这一段` /* 不是几个月里都没有，是照这个婚期截住的（盲审三 t16m-6） */ : monthsSpan}没有「次吉」以上的日子，${good.length === 1 ? '这一天只是' : `这 ${good.length} 天都只是`}「平」${capShut ? `；${capWhy}` : guessN > 0 ? `；再往后还有 ${guessN} 天，婚期定得晚些就能用上` : ''}。` /* fix16 C1-04：被后一项挡住的说改后一项 */ /* fix16 C2-16：不说「最好再往后看」（往后也多是平）；「平也能办」下面的卡上说 */)}
            {(cap?.of || (capItem && cutHigh > 0)) && capWhy && good.length > 2 && bestTier !== '平' && `${capWhy}。` /* 候选还多的也说一声，不然以为后面没好日子（盲审四 v07m-2、盲审六 x08m-1） */}
            {/* 第五轮 G-76：只剩一两天的，直说是什么等级、有没有降过等 */}
            {/* 第七轮 x10、k1：说实际降等的原因（婚嫁多是这个月对公婆不利），不一律说「对新人不利」 */}
            {/* fix16 C1-04：上吉不叫人往后看；往后的被后一项挡住（晚于已定的后一项不列）的，说改后一项，不说往后看 */}
            {/* 第八轮 K7-4（u2-T8、z1-B4）：被前后几件挤掉的不说「因……降过一等」；T4.2：不讲升降 */}
            {!li && good.length > 0 && good.length <= 2 && bestTier !== '平' && `${monthsSpan}${good.length === 1 ? oneParen(`只有${md(good[0].date)}一天能办（「${tierOf(good[0])}」${sujiNames(good[0].cautions)[0] ? `，正逢${sujiNames(good[0].cautions)[0]}` : ''}）`) /* 第九轮 J5（k1-T2、z5-B3） */ : '好日子少'}${!cut && !cutHigh && downCause(good, downWho2, downPlace) ? `；${downCause(good, downWho2, downPlace)}` : ''}${capShut ? `；${capWhy}` : bestTier === '上吉' ? '' : '，也可以再往后看看'}。`}
          </Tidy></p>}
          {sha && <details className="alm-more"><summary>为什么要等</summary><p className="pro-why">{tidy(`${sha}。`)}</p></details>}
          {/* 第十轮 v10-N2：按钮各自一行、放在说明段后面，不夹在正文中间 */}
          {good.length > 0 && !li && cutHigh > 0 && capItem && capWhy && <button type="button" className="pro-later" onClick={() => onGo(capItem.id)}>{`去改${capName}的日子 ›`}</button>}
          {/* 第九轮 J3（z7-B6）：只被后一件挡住（都晚于婚期等）的，给「这一项往前看」，不死在「改前后的日子」 */}
          {good.length === 0 && cutHigh > 0 && !cut && ((m) => m < months[0] && <button type="button" className="pro-later" onClick={() => onLater(m)}>{`这一项往前看，从${ymText(m)}起 ›`}</button>)(((m) => (m < today.slice(0, 7) ? today.slice(0, 7) : m))(shiftMonth(months[0], -months.length)))}
          {good.length === 0 && !cut && !cutHigh && next && next > (months[months.length - 1] ?? '') && <button type="button" className="pro-later" onClick={() => onLater(next.slice(0, 7))}>{tidy(`${yearShan ? (grave ? '按坟的坐山算，' : '按坐山算，') : ''}最早要到${dateLabel(next)}${farBest ? `（「${tierOf(far.first!)}」）` : ''}：`)}<span className="alm-nw">{tidy(`这一项改从${ymText(next.slice(0, 7))}起看 ›`)}</span>{'' /* 第八轮 K7-1、K7-6；第十轮 v10-N2：「（周三）」不拆行 */}</button>}
          {farBest && <p className="pro-why">{tidy(farBest)}</p>}
          {good.length === 0 && !cut && !cutHigh && next && next > (months[months.length - 1] ?? '') && onAllFrom && c.items.length > 1 && <button type="button" className="pro-later" onClick={() => onAllFrom(next.slice(0, 7))}>{tidy(`整份从${ymText(next.slice(0, 7))}起重排 ›`)}</button>}
          {one && <p className="pro-why">{tidy(["只按", one[0], "算：不知道", one[1], "的生肖，", it.ruleEvent === 'jiaqu' ? `${one[0] === '女方' ? '老讲究说男方宜缓的年份' : '按女方生肖查的行嫁月（大利月、对长辈不利的月份）、当梁、勾绞、老讲究说女方宜缓的年份'}，以及和${one[1]}生肖相冲、相刑、相害的日子都没有算` : `冲${one[1] === '女方' ? '新娘' : '新郎'}生肖的日子还没去掉`, "。知道了再在上面资料里选上，日子会重新挑一遍。"])}</p>}
          {/* 第十轮 p19-2、v10-N1、z9-N3：成服照礼办，只给一天、不列等级；吉日表怎么说的收起来，想看的点开 */}
          {li && good.length > 0 && <div className="pro-li">
            <p><b>{li.third && li.third >= today ? <>过世后第三天：{whole(`${dateLabel(li.third)}，照礼办。`)}</> : tidy(li.third ? `过世后第三天（${md(li.third)}）已过，就近照礼办：${dateLabel(good[0].date)}。` : '成服一般在过世后第三天：在上面填了过世的日子，就排好是哪天。')}</b></p>
            <p className="pro-why">{tidy('成服不用挑日子：《协纪辨方书》说入殓、成服「各有礼制，不问阴阳」。')}</p>
            {li.third && <span className="pro-acts"><button type="button" className={choice.date === good[0].date ? 'is-set' : undefined} aria-pressed={choice.date === good[0].date} aria-label={`${choice.date === good[0].date ? '已定此日' : '定为此日'}：${dateLabel(good[0].date)}`} onClick={() => choose(good[0])}>{choice.date === good[0].date ? '已定此日' : '定为此日'}</button></span>}
          </div>}
          {li && good.length > 0 && <details className="pro-minnan pro-li-more"><summary>{tidy(li.third ? '想换一天，或看吉日表怎么说' : '先从最近几天里挑，或看吉日表怎么说')}</summary>
          <p className="pro-why">{tidy([ li.third ? (li.third < today ? `第三天已过，下面从今天起列 ${good.length} 天` : `下面从第三天起列 ${good.length} 天`) : `没填过世的日子，下面从今天起列 ${good.length} 天（在上面填了过世的日子，就从过世后第三天排起）`, '，按日子先后，等级照通书成服吉日表写。', ((t) => ((ds) => `要讲究吉日表的，这几天里相对${TIERS.indexOf(t) <= 2 ? '最好' : '最不坏'}的是${ds.map((d) => md(d.date)).join('、')}（${ds.length > 1 ? '都是' : ''}「${t}」）。`)(good.filter((d) => tierOf(d) === t).slice(0, 3)))(TIERS[Math.min(...good.map((d) => TIERS.indexOf(tierOf(d))))]) /* 第八轮 F17（D-0035 A）：照礼排之外，给吉日表上相对最不坏的几天 */])}</p>
          <ul className="pro-cands">{good.map((d) => dayCard(d, true, d.date !== choice.date))}</ul>
          </details>}
          {!li && (good.length <= 2 || poor || bestTier === '平') && <div className="pro-laters">
          {(good.length <= 2 || poor) && later && !capShut && !(good.length === 0 && next && next.slice(0, 7) > shiftMonth(months[months.length - 1], c.months)) /* 说了最早要到哪天的，不给看了也没有的钮（第七轮 y08m-6） */ && <button type="button" className="pro-later" onClick={() => onLater(shiftMonth(months[months.length - 1], 1))}>{poor ? `再往后看 ${c.months} 个月 ›` : <>这一项<span className="alm-nw">往后看 {c.months} 个月</span></>}</button>}
          {/* 第八轮 F31、K16-2（u5-T3）：好日子少或都只是「平」，整份多看几个月 */}
          {(good.length <= 2 || bestTier === '平') && onMore && !choice.from && !(good.length === 0 && next && next.slice(0, 7) > shiftMonth(months[0], 5)) && (!capShut || !!fo?.wed) /* 后面那件已经定死了，多看几个月也一样；卡头写着改哪件（盲审三 t17m-6） */ && <button type="button" className="pro-later" onClick={onMore}>整份改看 6 个月</button>}
          </div>}
          {lateBy > 0 && <p className="pro-why">{tidy(["单看「", shortLabel(it.label), "」，最好的是", md(alone!.date), "（", tierOf(alone!), "）；放在「", shortLabel(bound!.label), dated ? "」之后，最近能用的是" : "」之后，排第一的是", md(nearDay!.date), "（", tierOf(nearDay!), "），晚了 ", lateBy, " 天。"])}</p>}
          {hunYears.length > 0 && <p className="pro-why">{tidy(`先说一句：${hunSay}。`)}</p>}
          {taisui.length > 0 && <p className="pro-why">{tidy(["整年：", taisui.join('；'), "。"])}</p>}
          {/* 第十轮 z7-N5：不动工就没影响的，收成一行，不排在日子前面占六七行 */}
          {yearNotes.length > 0 && ((s) => (noWork ? <details className="pro-minnan"><summary>{tidy(`整年有 ${yearNotes.length} 条提醒${((ns) => (ns.length ? `（${ns.join('、')}）` : ''))([...new Set(yearNotes.flatMap((x) => x.match(/五黄|戊己都天|都天|年克山家|阴府太岁|岁破|三煞|太岁|岁煞|劫煞|灾煞/g) ?? []))].filter((x, _k, a) => !a.some((y) => y !== x && y.includes(x))).slice(0, 3)) /* 名目写出来，不点开也知道提醒什么（盲审五 w08m-12） */}：${noWorkTail(it.id)}`)}</summary><small>{tidy(s)}</small></details> : <p className="pro-why">{tidy(['整年的提醒', s])}</p>))(`（${yearNotes.every((x) => noteDays.get(x)!.length === good.length) ? '每个候选都一样' : '按各候选所在的年份'}）：${yearNotes.map(yearSay).map((x) => homeSay(x, home)).join('；')}`)}
          {/* 第七轮 k13：安灶说胎神在炉子、灶台（同今日页、候选卡 taishenMonthWarn），不说卧房的床、搬家时床先不动 */}
          {tsMonths.length > 0 && <p className="pro-why">{tidy(["家有孕妇：农历", tsMonths.join('、'), "胎神在", [...new Set(tsDays.map((d) => /胎神在(.+?)，/.exec(taishenMonthWarn(d.lunarLabel, it.id))?.[1] ?? ''))].filter(Boolean).join('、'), tsDays.length === good.length ? '，这几个月的候选都碰上' : `（${tsDays.length} 天碰上）`, "；在意的话，", it.id === 'anzao' ? '安灶可以提前或延后到别的月份' : '安床可以提前或延后到别的月份，或搬家时床先不动', "（只作提醒，等级不变）。", away ? `${free1 ? '候选里能避开的，先看' : '最近能避开的一天是'}${dateLabel(away.date)}（${away.tier}）。` : ''])}</p>}
          {awayFar && !free1 && tsMonths.length > 0 && <button type="button" className="pro-later" onClick={() => onLater(awayFar.date.slice(0, 7))}>{tidy(`这一项改从${ymText(awayFar.date.slice(0, 7))}起看 ›`)}</button>}
          {yrDays.size > 0 && <p className="pro-why">{tidy(`整年：${[...yrDays].sort((a, b) => a[1][0].localeCompare(b[1][0])).map(([s, ds]) => candRange(`${s}，都差一些`, ds, good.length)).join('；')}。`)}</p>}
          {anAll && <p className="pro-why">{tidy(`${anAll}。`)}</p>}
          {preWed && dateOf('jiaqu') && good.length > 1 && ((near, ok) => near !== good[0] && <p className="pro-why">{tidy(`婚期定了，这里改成好的排前；距婚期最近的是${md(near.date)}（${tierOf(near)}）${lateOne(near) && lateWhy(near) ? `，但${lateWhy(near)}${ok && ok !== good[0] ? `；没有这一条的，最近是${md(ok.date)}（${tierOf(ok)}）` : ''}` : ''}。`)}</p>)(...((xs): [Judged, Judged?] => [xs[0], xs.find((d) => !lateOne(d))])([...good].sort((a, b) => b.date.localeCompare(a.date)))) /* 定前先按婚期近的排，定了换了排法不说，会以为那天没了（盲审五 w34m-3） */}
          {c.type === 'baobao' && cap && !babyGone && !capShut && cutHigh > 0 && ((d) => <p className="pro-why">{tidy(`这里只列到${md(cap.date)}：${shortLabel(it.label)}在${/^百日/.test(cap.label) ? '百日' : '满月'}后 ${BABY_SPAN} 天以内办。${d ? `后面还有${tierOf(d)}：${md(d.date)}，要选就在下面「${home ? '自己定日期' : '师傅自定日期'}」里填。` : ''}`)}</p>)(good0.filter((d) => d.date > cap.date && TIERS.indexOf(tierOf(d)) <= (bestTier === '上吉' ? 0 : TIERS.indexOf(bestTier ?? '平') - 1)).sort((a, b) => TIERS.indexOf(tierOf(a)) - TIERS.indexOf(tierOf(b)) || a.date.localeCompare(b.date))[0]) /* 选日子没有这道上限，那边最好的那天这里没有，要当面说（盲审五 w12m-3） */}
          {twin && twinSay && <p className="pro-why">{tidy(twinSay)}</p>}
          {ownFrom && <button type="button" className="pro-later" onClick={() => onLater(undefined)}>回到{home ? '整份单子' : '委托'}的月份</button>}
          {/* fix16 C2-32：定的日子和前一件同一天的说「同一天」，不说「早于」；从候选定的也不说「你自己定的」 */}
          {/* 第五轮 G-75：最该避开的一天折起来、说得轻些（同选日子）；G-15：「你家」写实际是谁 */}
          {soonLack.length > 0 && <p className="pro-why">{tidy(`${md(rank.best[0].date)}离今天不到 ${SOON_WED} 天，定这天来不及排${soonLack.join('、')}；要办${soonLack.join('、')}的，婚期往后挑。`)}</p>}
          <RankCard skip={yrDays.size ? /今年.*(?:整年都在|这段时间)/ : undefined} poor={poorBest} flaw={binlangTop ? '可考虑' : topFlaw || !!tight /* 离后一件太近上面写了，日子本身没变差（盲审六 x53m-7） */} rank={rankShown} label={shortLabel(it.label)} scope={`${spanN} 个月内`} owners={owners} foldWorst gentle={grave} say={(s, d) => yinSay(bjLocal(heiSay(proSay(placeXz((BANQUET_LABELS.includes(it.label) ? s.replace(/^(?:白天)?能用的时辰只有[^；]*；?|；(?:白天)?能用的时辰只有[^；]*/g, '') /* 第九轮 J8（z6-T3）：满月酒、百日开席不择时，不说能用的时辰 */ : s).replace(/只有北京时间[^；]*；交节以后[^；]*能用的只有[^；]*；?/, '').replace(/清明是扫墓祭祖的日子，民间少办喜事；?/, ''), { ...place, date: d })).replace(/这天是黄道吉日/g, '这天是黄道日').replace(/我家人|我家/g, c.type === 'marriage' ? '新人' : hourWho), days?.find((x) => x.date === d)), d))} onPick={pickRank} first={(d) => [wedClash(d) ? `这天和${toWed!.guess ? '眼下排第一的婚期' : '婚期'}（${md(toWed!.date)}）相冲，老讲究新床最忌冲嫁日，能另挑就另挑` : '', ...shanHeed(d), hengOf(d), tuWangOf(d), ...nvOf(d)].filter(Boolean).join('；')} near={urgent ? { tag: nearTag, text: (d) => (d.date === today ? '就是今天' : farOff(d.date) ? '这段日子里最早能用的一天' : '离今天近、能用的一天') } /* 第十轮 v10-N5：限定语上面「按日子先后」已说，卡头不再占四行 */ : toWed ? { tag: nearTag, text: (d) => `${d.date === toWed.date ? `和${toWed.label}同一天` : `在${toWed.label}之前`}、${toWed.guess ? '离它' : '距婚期'}${wedNearer || wedPushed.length ? '近' : '最近'}${guiyueDay(d.cautions) ? '能用的一天，正逢农历七月' : tierOf(d) === '平' ? '、能用的一天' : '的好日子'}${TIERS.indexOf(tierOf(d)) > 1 ? betterLater(d, true) : ''}${wedNearer && d.date === good[0].date ? `；${md(wedNearer.date)}更近，但${lateWhy(wedNearer, d)}` : ''}${((x) => (x ? `；${md(x.date)}是「上吉」，和婚期隔得远一些，更看重等级的可以选它` : ''))(tierOf(d) === '次吉' ? good.find((x) => tierOf(x) === '上吉' && x.date < d.date && !lateWhy(x, d)) : undefined)}${((g) => (g > 7 && it.id === 'anchuang' && c.items.includes('nacai') && !dateOf('nacai') ? `；距${toWed.guess ? '它' : '婚期'} ${g} 天；先定纳采，安床再跟着往后排` : ''))(Math.round((Date.parse(toWed.date) - Date.parse(d.date)) / 86400000))}` /* 第八轮 K2-3（z5-B4）：安床离婚期远的，点出纳采要排在它之前 */ } : near && !urgent ? { tag: nearTag, text: (d) => (together && d.date === together.date ? `和${sameName}同一天，${kidOn ? '' : '搬进去当天就铺床，'}两件一起办${TIERS.indexOf(tierOf(d)) > 1 ? betterLater(d) : ''}` : `${d.date === bound!.date ? `和${bound!.label}同一天` : bound!.strict ? `排在「${shortLabel(bound!.label)}」之后` : bound!.date < today ? '从今天起' : (/前 \d+ 天（[^）]*）$/.test(bound!.label) ? `从「${shortLabel(bound!.label).replace(/前 (\d+) 天$/, '」前 $1 天起')}` /* 第九轮回归 z6-B4：安床可在入宅前几天 */ : /^装修(?:后段|完工)/.test(bound!.label) ? `${md(bound!.date)}以后` /* 「从装修后段当天起」还得倒回去找是哪天（盲审五 w16m-11） */ : (/是丁日/.test(bound!.label) ? '从满月前一天起' : `从「${shortLabel(bound!.label)}」当天起`)) /* 第九轮 J5：剃胎头逢丁那天不说规则话、不早于今天；fix16 C2-25：同页首「当天起」；2026-12-17：日期上面已说，这里只说是哪一件 */}、${tierOf(d) === '平' ? '最近能用的一天' : guiyueDay(d.cautions) ? '最近能用的一天，正逢农历七月' : '最近的好日子'}${TIERS.indexOf(tierOf(d)) > 1 ? betterLater(d) : ''}${((e) => (e && c.type === 'baobao' ? `；${md(e.date)}更近，但${fewTag(e)}` : ''))(good.find((x) => x.date < d.date && !!x.few && TIERS.indexOf(tierOf(x)) <= 1)) /* 更近的列在第二行，说一声为什么没先推（盲审五 w34m-4） */}`) } : rank.byDate ? { tag: nearTag, text: (d) => ((e, l) => `${e ? `最近的好日子；更早的${md(e.date)}只是「平」` : farOff(d.date) ? '这段日子里最早能用的一天' : '离今天最近、能用的一天'}${l && !tooLate(d) ? `；${md(l.date)}是「${tierOf(l)}」，但${tooLateSay}` : ''}`)(good.find((x) => x.date < d.date && !lateWhy(x, d) && tierOf(x) === '平'), tierOf(d) === '平' ? good.find((x) => tooLate(x) && tierOf(x) !== '平') : undefined) } : undefined} heed={(d) => [/* 第九轮回归 x14-B3、Q1：法定假日、清明不跨档，最上面那张卡上提醒一句 */ ((h, qm) => (grave ? '' : qm ? `这天是清明${h && !h.work ? '（放假）' : ''}，是扫墓的日子，${c.type === 'marriage' ? '办喜事' : `办「${it.label}」`}请和${home ? '家里人' : '客户'}商量` : h && !h.work ? `这天是${h.name.replace(/，部分州$/, '')}${/假期$/.test(h.name) ? '' : '（放假）'}，要请人来办的先问好对方上不上班${((s) => s && `；${s}`)(workSay(workAlt(good.filter((x) => !tooLate(x)), d, it.ruleEvent, holOf)))}` /* 第十轮 p18-N1、p18-8：次序照旧（D-0024 第 24 条），只接一句 */ : ''))(holOf(d.date), jieText(d.date).includes('交清明') || sujiNames(d.cautions).includes('清明')), pregnantOn(!!c.pregnant, d.date, c.due) ? taishenHeed(d.lunarLabel, d.ganzhi, it.id) /* 第七轮 C12：和选日子同一句，安灶说「在灶」，日胎神正在床的另点名 */ : '', dueNear(c, it.id, d.date), /* 第六轮回归 rB 新发现：开业开店日课最吉卡也提醒冲合伙人 */ ...(isShop(c.type) ? chongFamilyOf({ family: c.family?.filter((p) => p.rel === '合伙人') }, d.ganzhi).map((w) => `这天冲${w}，留意即可`) /* 第二次回归 rB 新发现 5：w 已是「合伙人老王（属猴）」，不再冠「合伙人」 */ : (c.type === 'baobao' && !home) || grave ? [] : chongHeed(d, c.type === 'baobao' ? [] /* 冲宝宝的已算进等级 */ : chongWho(c, it.id, d.ganzhi), chongFamilyOf(famFor(c, it.ruleEvent), d.ganzhi)) /* 第九轮回归 k18-B1：冲人的日子同级排后、仍当最上面那张时，卡上也说冲谁 */), /* 补做2（k12-T3）：卡头说「和店主很合」，同一张卡也说相刑（候选行里另说过），一好一坏放在一起 */ ...(xph(d).length ? [xphLine(xph(d))] : []), binlang(d) && `${binlang(d)}${noBin ? `，可以选${md(noBin.date)}（也是「${tierOf(noBin)}」）` : ''}`, yearDayChong(d.date)].filter(Boolean)} after={candUl} />
          {peekDay && (
            <div id={`peek-${it.id}`}>
              <p className="pro-why" role="status">{tidy([md(peekDay.date), "不在候选里，下面只供对照："])}</p>
              <ul className="pro-cands">{dayCard(peekDay, false, false, 'peek')}</ul>
            </div>
          )}
          {how}
          {/* 第四轮 G-12、G-02：大利月两说只说一次（选日子同） */}
          {it.ruleEvent === 'jiaqu' && daliyue && (
            <details className="pro-minnan">
              <summary>{tidy("大利月、闽台通书的大忌怎么看")}</summary>
              <small>{tidy(DALIYUE_NOTE)}</small>
              <small>{tidy("三杀、披麻、天狗、冲天嗣等，是闽台一派的《剋择讲义》列的嫁娶大忌；官修《协纪辨方书》不忌，只在每天的「留意」里提一句。")}</small>
            </details>
          )}
          {/* 第三十三批 9.06：候选落在没有立春的农历年里（2027、2029……），「寡年」的说法讲一句；只说明，不动等级 */}
          {it.ruleEvent === 'jiaqu' && good.some((d) => chunCount(lunarYearOf(d.date)) === 0) && (
            <details className="pro-minnan">
              <summary>{tidy('有人说这一年是「寡年」，能结婚吗')}</summary>
              <small>{tidy(`能。${GUA_NIAN}`)}</small>
            </details>
          )}
          {setNotes}
          {/* 1.25.0（D-0021 第 4、5 点）：一天都没有时，退一步的几天（等级不变；要用由师傅自定并写意见） */}
          {good.length === 0 && (() => {
            // 第八轮 F33 后半（D-0035 A，z12-B4、k18-B2）：竖造挑不出次吉以上时，同安葬一样给不算房子坐山整年讲究时到「平」的几天作退路
            const loose = grave || it.id === 'shuzao';
            // 第九轮 J5（x1-B6、x4-B3、n4-T2、k7-B3、m3-T3）：按日子先后，一天一行；不括号套括号，非婚嫁不提新人
            const tui = tuiYiBu(pool.filter((d) => d.date >= today && inBound(d)), loose).sort((a, b) => (a.date < b.date ? -1 : 1));
            const whyOf = (d: Judged) => (it.ruleEvent === 'jiaqu' ? d.zonghe!.unYear!.why.map((w) => hunPlain(w.replace(/，降一等$/, '')).replace(/（按新娘的生肖查行嫁月表，叫「妨夫月」）/, '（按新娘的生肖算）')) : d.zonghe!.unYear!.why.map((w) => proSay(w.replace(/，降一等$/, '')).replace(/房子坐向/g, grave ? '坟的坐向' : isShop(c.type) ? '店的坐向' : '房子坐向') /* 第九轮回归 N6 */)).filter(Boolean).join('；');
            const whyT = (d: Judged) => whyOf(d).replace(/今年逢([^（；]+)（(\S\S年)）/g, '$2犯$1').replace(/今年逢/g, `${yearGzOf(d.date)}年犯`).replace(/今年/g, `${yearGzOf(d.date)}年`) /* 那几天多半在明年，不写「今年」（盲审三 t09m-L6） */;
            const same = tui.length > 1 && new Set(tui.map(whyT)).size === 1 ? whyT(tui[0]) : ''; // 每天都是同样那几条整年的：说一次（盲审六 x35m-16）
            return tui.length > 0 && (
              <div className="pro-why">
                <p>{tidy(grave ? '退一步：不算坟的坐山整年那几条时不凶、离今天最近的几天' : it.id === 'shuzao' ? '退一步：不算房子坐山整年那几条时到「平」以上、离今天最近的几天' : `退一步：只犯整年一条${c.type === 'marriage' ? '（或对新人不利月一条）' : ''}、其余都好的几天`)}{same && tidy(`（整年那几条：${same}）`)}：</p>
                <ul>{tui.map((d) => <li key={d.date}>{tidy(`${dateLabel(d.date)}：不算整年那几条是「${d.zonghe!.unYear!.tier}」${((xs) => (d.zonghe!.unYear!.tier !== '上吉' && xs.length ? `（另有${xs.join('、')}）` : ''))((d.zonghe!.xz?.minor ?? []).filter((x) => !YEAR_XZ.test(x)).map((x) => xzT(x, d.date).replace(/（[^（）]*）/g, '').replace(/^\S{1,3}坐\S山，/, '') /* 句子断在「房子坐未山，」（盲审六 x09m-13） */.split(/[，：]/)[0])) /* 差的几档也多半是坐山来的，写出来（盲审五 w09m-M3） */}，${same ? '现在' : whyT(d) ? `因${whyT(d)}，才` : '才'}算「${tierOf(d)}」${sujiNames(d.cautions).length ? `；逢${sujiNames(d.cautions).join('、')}` : ''}${grave && holOf(d.date) && !holOf(d.date)!.work ? `；正值${holOf(d.date)!.name.replace(/，部分州$|假期$/, '')}假期` : ''}`)}</li>)}</ul>
                <p>{grave && !(urgent && !cut && !cutHigh && next && next > (months[months.length - 1] ?? '')) ? `可先${home ? '请懂行的人' : ''}看能不能${tuneShan(tui)}，不行的民间常先暂厝；` : ''}要用其中一天，请在下面「{home ? '自己定日期' : '师傅自定日期'}」定{home ? '' : '，并写明意见'}。</p>
              </div>
            );
          })()}
          {/* 第八轮 F17（D-0035 A）：成服戴孝这几个月没有好日子的，给「一定要这个月办」的退一步（等级不变） */}
          {good.length === 0 && it.ruleEvent === 'chengfu' && !(li?.third && cap && !beforeCap(li.third, cap)) && (() => {
            const ms = pool.filter((d) => d.date >= today && inBound(d) && d.date.slice(0, 7) === months[0]);
            const best = ms.length ? TIERS[Math.min(...ms.map((d) => TIERS.indexOf(tierOf(d))))] : null;
            const ds = best ? ms.filter((d) => tierOf(d) === best).slice(0, 3) : [];
            return ds.length > 0 && <p className="pro-why">{tidy(['一定要', ymText(months[0]), '办的：相对最不坏的是', ds.map((d) => md(d.date)).join('、'), '（都是「', best, '」）；要用其中一天，请在下面「', home ? '自己定日期' : '师傅自定日期', '」定', home ? '' : '，并写明意见', '。'])}</p>;
          })()}
          {cmpGone && <p className="pro-warn" role="note">刚才比较的日子已不在候选里（前面的日子改了），比较已收起。<button type="button" onClick={() => setCmp(cmpDays.map((d) => d.date))}>知道了</button></p>}
          {cmpNote && cmpDays.length === 2 && <p role="status" className="pro-why">{tidy(cmpNote)}</p>}
          {cmpDays.length === 1 && <p role="status" className="pro-why">已选 1/2（{md(cmpDays[0].date)}），再选一天比较。<button type="button" className="dj-inline" onClick={() => closeCmp()}>不比了</button></p>}
          <span id={`cmp-${it.id}`} className="pro-cmpat" />
          {cmpDays.length === 2 && <Compare onClose={() => closeCmp()} choose={(d) => { const on = !(choice.date === d.date && !choice.custom); choose(d); if (on) closeCmp(d.date); }} selected={choice.date} a={cmpDays[0]} b={cmpDays[1]} xph={xph} nv={(d) => [...shanHeed(d), ...nvOf(d)]} clash={(d) => { const xz = [...(d.zonghe?.xz?.veto ?? []), ...(d.zonghe?.xz?.minor ?? [])].map((x) => xzT(x, d.date)).filter((x) => /相冲/.test(x)); return chongHeed(d, chongWho(c, it.id, d.ganzhi).filter((w) => !xz.some((x) => x.includes(w.replace(/（.*$/, '')))), c.type === 'baobao' && !home ? [] : chongFamilyOf(famFor(c, it.ruleEvent), d.ganzhi)); } /* 冲到合伙人、家里人的也比（盲审三 t07m-3：轻的「相刑」写了，「冲」没写） */} others={others} shown={shown} tx={tx} xzT={xzT} event={it.ruleEvent!} couple={couple} zhu={zhu} label={it.label} />}
          {/* 师傅自定日期（第三轮 G-01）：任意一天都看判语；定稿须写意见、标「师傅自定」 */}
          <div className="pro-form">
            <label>
              <span>{tidy(`不在候选里？${home ? '自己定日期' : '师傅自定日期'}`)}</span>
              <DateBox
                type="date"
                min="1901-01-01"
                max={MAX_DAY}
                value={choice.custom ? choice.date ?? '' : ''}
                onChange={(e) => {
                  const v = e.target.value;
                  setBrowse(true); // 自己填日期的不马上收起：手机上转日期轮，每停一下就算填了一次，收起来轮子就没了
                  keepUndo();
                  onChoice(v ? { date: v, custom: !good0.some((d) => d.date === v && inRange(d)) /* fix16 C2-31：被先后次序剔掉的不算候选；与 C1-13 同一判定 */, fell: undefined, reasons: undefined, ...recNow(), ...(v !== choice.date && choice.hourFrom === 'pick' ? { hour: undefined, hourFrom: undefined, hourNote: undefined } : {}) /* 同「定为此日」：原来那天点的时辰不跟过来（盲审五 w05m-9） */ } : { date: undefined, custom: undefined, reasons: undefined, rec: undefined });
                }}
              />
              {choice.custom && <ZhDate value={choice.date} />}
            </label>
            {choice.custom && choice.date && choice.date < today && <p className="pro-warn" role="alert">{tidy(`${dateLabel(choice.date)}已经过去了，看看年份是不是填错了。`)}</p>}
            {choice.custom && choice.date && <button type="button" className="pro-uncustom" onClick={() => { keepUndo(); onChoice({ date: undefined, custom: undefined, fell: undefined, reasons: undefined, rec: undefined }); }}>不定这天了</button>}
          </div>
          {/* 第六轮 M-10：取不到不崩，给「重试」 */}
          {choice.custom && choice.date && (picked?.day ? <ul className="pro-cands pro-custom">{dayCard(picked.day, false)}</ul> : waitDay)}
        </>
      )}
      {/* fix16 C2-03：定的那天卡上已写了「先后：这天晚于……」的，下面不再逐条说一遍（定稿区仍列） */}
      {warns.filter((w) => !(w.pair && choice.date && orderClash(c.type, it.id, choice.date, dateOf).length)).map((w) => <p key={w.text} className="pro-warn" role="note">{tidy(w.text)}</p>)}
      {/* 第六轮 G-05：还没定日子时不摆时辰、理由、意见几栏（页面太长）；待考证的照摆 */}
      {(choice.date || !it.ruleEvent) && (
      <div className="pro-form">
        {/* 第十轮 p17-1：定日后翻到这里，先点推荐时辰，再去下一项 */}
        {free && choice.date && it.ruleEvent && choice.date >= today && !liChengfu(c, it.id) && <FreeBad it={it} date={choice.date} couple={couple} zhu={zhu} owners={owners} />}
        {choice.date && ((then) => <p className={`pro-hour-head${settled ? ' sr' : ''}`} id={`pro-hour-${it.id}`} tabIndex={-1}><b>已定 {whole(`${dateLabel(choice.date!)}${choice.date! < today ? '（已过）' : ''}${then && '，'}`)}</b>{/^\S时（[^（）]*）$/.test(then) ? <NwFit>{then}</NwFit> : then}</p>)(BANQUET_LABELS.includes(it.label) ? '' : choice.hour?.trim() || (pastKept(choice, today) || !nextUp /* 已定稿 */ ? '' : '再选个时辰：'))}
        {((box: (eg?: string) => ReactNode) => (choice.date && it.ruleEvent && member && !pastKept(choice, today) ? <HourPick key={choice.date /* 换了日子就清掉上一天的时辰，网慢时点不到旧的（盲审六 x46m-1） */} date={choice.date} event={it.ruleEvent} couple={couple ?? undefined} zhu={zhu} who={hourWho} owners={owners} home={home} shop={isShop(c.type)} typed={choice.hour ?? ''} note={choice.hourNote} onNote={(hourNote) => onChoice({ hourNote })} onPick={(h) => onChoice({ hour: h, hourFrom: 'pick' })} wake={`${days ? 'd' : error ? 'e' : ''}:${picked?.day ? 'd' : picked?.error ? 'e' : ''}`}>{box}</HourPick> : box()))((eg) => <>
        <Say row value={raw.hour ?? ''} onValue={(v) => onChoice({ hour: v.replace(/\n/g, ''), hourFrom: 'hand' })}>{(box, help) => <><label>
          <span>{hint(BANQUET_LABELS.includes(it.label) ? '几点开席（选填，写了印在单子上）' : '时辰（选填，也可以自己写）')}</span>
          <Grow {...box} aria-label="时辰（选填）" onBlur={() => { box.onBlur(); const v = raw.hour ?? '', h = tidyHour(v, it.id); if (h !== v) onChoice({ hour: h }); }} placeholder={BANQUET_LABELS.includes(it.label) ? '如：中午 11:30' : ((z) => `如：${z}时，或 ${2 * ZHI.indexOf(z)}:30`)(eg ?? '辰') /* 例子用这天推荐的（盲审五 w34m-7） */} />
        </label>{help}</>}</Say>
        {choice.hour?.trim() && !proTime(choice.hour) && (ZI_LATE.test(choice.hour)
          ? <p className="pro-warn" role="note">{tidy('夜里 23 点以后算哪一天，各家算法不同。单子上的「子时」是前一晚 23 点到当天 1 点：要用这一段，就改成「子时」；要当天夜里 23 点以后办的，日子定第二天。')}<button type="button" className="dj-inline" onClick={() => onChoice({ hour: '子时', hourFrom: 'hand' })}>改成「子时」 ›</button></p> /* 照提示写「23:30」也不认，说清为什么、给一步（盲审五 w34m-6） */
          : <p className="pro-warn" role="note">{tidy('看不出是几点。请写成「早上八点」或「08:00」，或点上面推荐的时辰。')}</p>)}
        </>)}
        {/* 2026-12-17：定稿区已说没定时辰的印什么，每张卡不再挂这一句 */}
        {/* 客户单理由（第三轮 G-09）：客户单不印等级，最多两条，师傅可删改，定稿存进快照 */}
        {it.ruleEvent && (home && !choice.custom ? <details className="pro-minnan pro-say"><summary>{tidy('单子上印的理由、说明，想改点这里')}</summary><div className="pro-form">{says}</div></details> : says)}
        {/* 写意见的格子在前，大按钮在最后：先点「下一项」会跳过（盲审六 x08m-8） */}
        {choice.date && nextUp && (!free || nextUp.label || last) && <button type="button" className={`pro-next${skipHour || (free && !nextUp.label) ? ' is-skip' : ''}`} onClick={nextUp.go}>{free && !nextUp.label ? '定稿要会员 ›' /* 点过去是开通卡：先说清，也不做成大黑钮 */ : `${skipHour ? '先不选时辰，' : ''}${nextUp.label ? `下一项：${nextUp.label}` : '去定稿'} ›`}</button>}
      </div>
      )}
    </section>
  );
}

/**
 * 两个候选并排：本事的判语，以及同一天对其他用事的结论（同一日对两个用事可能不同）。
 * 第五轮 G-17、G-68、G-80：说法跟候选卡同一套——大利月不当理由、「时辰不要选」合一句、降等原因、吉神与相合都列，闽台通书的说法收起来。
 */
type Mark = '＋' | '－' | '·';
/**
 * 两日比较「同日对『签约交易』：次吉」（第七轮 x10、k10、k11）：这一天不在那一项所看的月份里（跟着前一件往后看了）的，另取那个月，不再只显示「…」。
 */
function OtherDay({ it, date, days, couple, zhu, from }: { it: KeItemDef; date: string; days: Judged[] | null; couple: Couple | null; zhu?: Zhu; from?: { date: string; label: string } }) {
  // fix16 C1-12：宝宝日课还没到满月、百日的那一项不给等级（百日早于第 100 天不办）
  const early = !!from && date < from.date;
  const j0 = days?.find((x) => x.date === date);
  const more = useRange(it.ruleEvent, [date.slice(0, 7)], couple, !early && !!days && !j0, zhu);
  if (early) return <p className="pro-other">{tidy(["同日对「", it.label, "」：这天还没到", from!.label, "，不比"])}</p>;
  const j = j0 ?? more.days?.find((x) => x.date === date);
  return (
    <p className="pro-other">
      {tidy(`同日对「${it.label}」：`)}{j ? <span className="alm-nw">{levelText(j)}</span> : more.error ? <>{errText(more.error, '这一天的资料')}{more.retry && <RetryBtn onClick={more.retry} />}</> : '正在取…'}
      {/* 第八轮 K14-3（k6-T5）：同日对别的事只说短的一句（「尾宿日不宜安床」），不整段搬宿歌 */}
      {j && j.level === '忌' && j.ji.some((x) => !softJi(j, x)) && <small>{tidy(["（", j.ji.filter((x) => !softJi(j, x)).map((x) => ((m) => (m ? `${m[1]}宿日不宜安床` : /^(\S)\S\S值日，宿歌于婚姻不利$/.test(x) ? `${x[0]}宿日对婚事不利` : proSay(plainYxj(x)) /* 第九轮 J5（v8-T4）：折叠外不写卷数 */))(/^造床忌宿歌：.+?（今日(\S)宿）$/.exec(x))).join('；'), "）"])}</small>}
    </p>
  );
}
function Compare({ onClose, choose, selected, a, b, xph, nv, clash, others, shown, tx, xzT, event, couple, zhu, label }: { onClose: () => void; choose: (day: Judged) => void; selected?: string; label: string; a: Judged; b: Judged; xph: (d: Judged) => string[]; nv: (d: Judged) => string[]; clash: (d: Judged) => string[]; others: { it: KeItemDef; days: Judged[] | null; zhu?: Zhu; from?: { date: string; label: string } }[]; shown: (c: string) => boolean; tx: (s: string) => string; xzT: (x: string, date: string) => string; event: EventId; couple: Couple | null; zhu?: Zhu }) {
  const linesOf = (d: Judged): { lines: [Mark, string][]; minnan: string[] } => {
    const zh = pzOf(d);
    const xz = d.zonghe?.xz;
    const cau = sortCautions(d.cautions.filter(shown).filter((x) => !tsCauDup(x, d)), !!zhu?.wang, event === 'jiaqu' || event === 'dinghun' ? '新娘' : '女主人');
    // 第六轮 G-17：吉神已在综合评级里说过的（月德合等），《玉匣记》那一条不再说一遍（同候选卡）
    const bigDe = (zh?.good ?? []).filter((g) => g.startsWith('这天逢')).join('');
    const yxj = (d.level === '忌' ? [] : d.reasons.filter((r) => !isDaliyue(r)).map(plainYxj)).filter((x) => { const mm = /^这天有([^，；（]+)/.exec(x); return !(mm && mm[1].split('、').every((n) => bigDe.includes(n))); });
    // fix16 C2-17：刑、破、害（只提醒）同候选卡也列，同一人既六合又相刑的合成一句（heXing）
    const hx = heXing((xz?.good ?? []).map((x) => xzT(x, d.date)), xph(d));
    const plus = [...yxj, ...(zh?.good ?? []), ...hx.good];
    const heed = cau.main.map(heidaoFor(d, genericHei(d))).map((x) => bjLocal(x, d.date));
    // 第九轮 J10（k11-B4）：婚嫁和新人六害 D-0035 F01⑤ 起只提醒、同级排后，比较里放「·」不标「－」
    const haiOnly = (x: string) => (event === 'jiaqu' || event === 'dinghun') && /相害|六害/.test(x);
    const neutral = [...(zh?.bad ?? []).filter((l) => l.startsWith('排序参考：') && !suDup(l, d)) /* 卡上写着的伏断日、凶神，比较里也要有（s13m-9） */, ...(isGood(d) && !heed.some((x) => x.startsWith('按通用说法是黑道日，「')) ? (zh?.bad ?? []).filter((l) => /^这天是黑道日/.test(l)).map((l) => heidaoOk(l, label)) : []), ...(d.level === '忌' ? d.ji.filter((x) => !softJi(d, x) && haiOnly(x)).map((x) => `《玉匣记》：${plainYxj(x)}（老讲究，同样好的日子里排后）`) : [])];
    // 第六轮 G-18：不利的（婚凶年、值日宿不吉）吉日也列，和候选卡、选日子一致；排序参考不算不利
    const minus = [...(d.level === '忌' ? (yxjMonthOnly(d) ? [yxjMonthLine(d.ji.map(plainYxj))] : d.ji.filter((x) => !softJi(d, x) && !haiOnly(x)).map((x) => `《玉匣记》说不宜：${plainYxj(x)}`)) : []), ...(zh ? zh.bad.filter((l) => !suDup(l, d) && !l.startsWith('排序参考：') && !(isGood(d) && /^这天是黑道日/.test(l)) && !(yxjMonthOnly(d) && HUN_MONTH_RE.test(l))) : []), ...(xz ? [...xz.veto, ...xz.minor].map((x) => `${xz.veto.includes(x) ? '不宜' : '降一等'}：${xzT(x, d.date)}`) : [])];
    // 第八轮 K14-8（w6-T5）：值日星宿不吉（虚宿）两条说的是一件事，只留一条
    const seenSu = new Set<string>();
    const once = ([, x]: [Mark, string]) => { const k = topicOf(x); if (!k.startsWith('su:')) return true; if (seenSu.has(k)) return false; seenSu.add(k); return true; };
    return { lines: [...[...nv(d), ...clash(d)].map((x): [Mark, string] => ['－', x]), ...plus.map((x): [Mark, string] => ['＋', tx(x)]), ...oneSay(minus.map(tx), [...minus.filter((x) => x.startsWith('《玉匣记》说不宜')).map(tx), ...heed.map(tx)]).map((x): [Mark, string] => ['－', x]), ...neutral.filter((x) => !/书说日犯大忌/.test(x) /* 上面「－」已说 */).map((x): [Mark, string] => ['·', tx(x)]), ...(hx.xph.length ? [['·', xphLine(hx.xph)] as [Mark, string]] : []), ...heed.map((x): [Mark, string] => ['·', tx(x)]), ...(yearDayChong(d.date) ? [['·', yearDayChong(d.date)] as [Mark, string]] : [])].filter(once), minnan: cau.minnan };
  };
  // 去掉各自的日干支、日期再比（第三轮 y2：两天都在同一张吉日名单里，「共同理由」却写「无」）
  const key = ([m, x]: [Mark, string]) => m + (/^这天是寅日/.test(x) ? '寅日' /* 两天只差引的书不同，是同一样（第七轮 y08m-2） */ : x).replace(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]日/g, '').replace(/\d+月\d+日/g, '');
  // 补做2（v11-T2）：周堂值翁、值姑（公婆回避）放进比较，紧挨讲公婆的那一条，不分两处说
  const ztAdd = (d: Judged, r: ReturnType<typeof linesOf>) => {
    const t = event === 'jiaqu' ? zhouTangText(d.date, couple?.noWengGu) : '';
    if (!/^周堂值[翁姑]/.test(t)) return r;
    const k = r.lines.findIndex(([, x]) => /公公|婆婆|翁姑/.test(x));
    const l: [Mark, string] = ['·', tx(t)];
    return { ...r, lines: k < 0 ? [...r.lines, l] : [...r.lines.slice(0, k + 1), l, ...r.lines.slice(k + 1)] };
  };
  const [la, lb] = [ztAdd(a, linesOf(a)), ztAdd(b, linesOf(b))];
  const [ka, kb] = [new Set(la.lines.map(key)), new Set(lb.lines.map(key))];
  const common = la.lines.filter((l) => kb.has(key(l)));
  // 只列两天不一样的：不利的在前，先摆三条，其余点开
  const line = ([m, x]: [Mark, string]) => <p key={m + x} className={`pro-mark${m === '－' ? ' c' : ''}`}><i>{m}</i><span>{tidy(x)}</span></p>;
  const col = (d: Judged, l: ReturnType<typeof linesOf>, other: Set<string>) => {
    const at = ([m, x]: [Mark, string]) => (/清明|能用的?只有|只有[^；]*能用|正逢三煞|书上说是大忌|^这天逢横天伏断/.test(x) ? -1 /* 清明、能用的钟点最先看（盲审五 w08m-7）；坐山大忌、横天伏断不折起来（第七轮 y09m-2） */ : '－＋·'.indexOf(m));
    const diff = l.lines.filter((x) => !other.has(key(x))).sort((x, y) => at(x) - at(y));
    return (
    <td>
      <p><b>{tidy(md(d.date))}</b>{tidy([" 农历", d.lunarLabel, "，", d.ganzhi, "日，", d.jianchu, "日"])}</p>
      {diff.slice(0, 3).map(line)}
      {diff.length > 3 && <details className="pro-minnan"><summary>{tidy(`还有 ${diff.length - 3} 条`)}</summary>{diff.slice(3).map(line)}</details>}
      {l.minnan.length > 0 && (
        <details className="pro-minnan">
          <summary>{tidy(["另有 ", l.minnan.length, " 条闽台通书的说法"])}</summary>
          {l.minnan.map((x) => <small key={x}>{tidy(x)}</small>)}
        </details>
      )}
      {others.length > 0 && <details className="pro-minnan"><summary>{tidy('这天办另外几件')}</summary>{others.map(({ it, days, zhu: oz, from }) => <OtherDay key={it.id} it={it} date={d.date} days={days} couple={couple} zhu={oz} from={from} />)}</details>}
    </td>
    );
  };
  /** 等级、几部书、好时辰和「定」并排两栏，一屏看全；各条理由在下面（盲审六 x33m-M4：两张长卡上下叠，要来回翻）。 */
  const head = (d: Judged) => (
    <td>
      <p><b>{tidy(dateLabel(d.date))}</b> <em className={`seal${tierOf(d) === '上吉' ? ' is-top' : ''}`} data-lv={tierOf(d)}>{tierOf(d)}</em></p>
      {d.zonghe && <p>{tidy(votesOf(d))}</p>}
      {/* 第六轮 G-73：两天的好时辰也比 */}
      <CmpHours date={d.date} event={event} couple={couple} zhu={zhu} />
      <span className="pro-acts"><button type="button" className={d.date === selected ? 'is-set' : undefined} aria-pressed={d.date === selected} onClick={() => choose(d)}>{d.date === selected ? '已定' : '定'}{md(d.date)}</button></span>
    </td>
  );
  const [top, low] = TIERS.indexOf(tierOf(a)) <= TIERS.indexOf(tierOf(b)) ? [a, b] : [b, a];
  return (
    <>
    <table className="pro-cmp">
      <caption>
        <span>
          <span><b>两日比较</b><span className="alm-nw">＋ 有利　－ 不利　· 留意</span></span>
          <button type="button" className="pro-later" onClick={onClose}>收起比较</button>
        </span>
        <p className="pro-cmp-say">{tidy(tierOf(top) === tierOf(low) ? `两天都是「${tierOf(top)}」，差在哪看下面两栏。` : `${md(top.date)}更好：「${tierOf(top)}」对「${tierOf(low)}」。`)}</p>
        {common.length > 0 && <details className="pro-minnan">
          <summary><span>{tidy(`相同点（${common.length}）`)}</span></summary>{/* 包一层：summary 是弹性盒，散着放每段字各成一格，中间被 gap 撑开 */}
          {/* 第八轮 K13-5（u5-B3）：「这天和宅主相刑」在相同点里写「两天都和宅主相刑」 */}
          {common.map(([m, x], i) => <p key={i}>{tidy([m, " ", x.replace(/^这天(（\S\S日）)?/, '两天都')])}</p>)}
        </details>}
      </caption>
      <tbody>
        <tr className="pro-cmp-top">{head(a)}{head(b)}</tr>
        <tr>
          {col(a, la, kb)}
          {col(b, lb, ka)}
        </tr>
      </tbody>
    </table>
    </>
  );
}


/** 日子、事名只在括号前折：「（迎亲）」「（周三）」不拆，折下来顶格。 */
const whole = (t: string) => <NwFit>{t}</NwFit>;
/** 两日比较里一天的好时辰：和推荐时辰同一挑法（本事时段里的大吉、吉），白天没有就直说。 */
function CmpHours({ date, event, couple, zhu }: { date: string; event: EventId; couple: Couple | null; zhu?: Zhu }) {
  const { data, error, retry } = useRemote<AlmanacBasisAnswer>(`pro-hours:${date}:${event}:${coupleKey(couple)}:${zhuKey(zhu)}`, () => fetchBasis(date, event, couple ?? undefined, zhu, true));
  // 第二次回归 s3 新发现：取不到不再一直停在「好时辰：…」，说连不上、给「重试」
  if (!data?.hours) return <p className="c">{tidy(["好时辰：", error ? <>{errText(error, '时辰')}<RetryBtn onClick={retry} /></> : '…'])}</p>;
  const win = hourWindow(event);
  // N39-1：和推荐时辰同一处分（domain/proHours.ts）；一格里最多列三个
  const kinds = hourKinds(data.hours, data.judged?.cautions, event);
  const { hours, fallback } = bestHours(data.hours.filter((h) => kinds.get(h.zhi) === 'rec'), undefined, win);
  const calm = data.hours.filter((h) => kinds.get(h.zhi) === 'calm');
  const us = usableSay(data.hours, data.judged?.cautions, event); // N40-13
  // 第三轮 5：每个时辰一整块（NwFit），格子窄到放不下才在括号前、逗号后折
  const recs = [...kinds.values()].filter((k) => k === 'rec').length;
  const list = (hs: typeof hours) => hs.map((h, k) => <NwFit key={h.zhi}>{`${proHourLabel(h.zhi, h.range, date).replace(/，[^，）]*）$/, '）') /* 栏窄：只写几点，不带「晚上」 */}${k < hs.length - 1 ? '、' : ''}`}</NwFit>);
  return <p className={hours.length && !fallback ? undefined : 'c'}>{tidy(hours.length ? ['好时辰：', ...list(hours), fallback ? '，只是次吉' : recs > hours.length ? `等 ${recs} 个` /* 定日后那栏还列别的好时辰，这里别写得像只有这几个（盲审四 v07m-7） */ : calm.length ? ['；也能用：', ...list(calm)] /* 两天推荐的一样，差别在这里（第七轮 y08m-5） */ : ''] : calm.length ? ['没有好时辰，平平的有', ...list(calm)] : us ? us : ((xf) => (xf ? `这天 ${xphSay(xf, win)}` : `这天 ${windowText(win)}没有好时辰`))(xphFallback(data.hours.filter((h) => !jieTag(h)), bannedHours(data.judged?.cautions), win)) /* fix16 C2-07：数字前空一格；R-YXJ-2D0-009 婚嫁只剩刑破害新人的退一步列一个 */)}</p>;
}

/** 竖排红单正文最小的缩放（12pt × 0.8125 ≈ 13px；第六轮 G-37：老人看得清）。 */
const RED_K_MIN = 0.8125;
/**
 * 第三十批 7-8：落款不单独落到最后一页。横排单把落款（连做七、先后次序）做成表格最后一行，和最后一件事捆在同一个行组里不拆页；
 * 核对单的「依据与所忌」常常大半页，整行捆会把上一页空出一大块，只捆它的末两条（前面正好是小标题的连小标题）。
 */
const flatKids = (n: ReactNode): ReactNode[] => Children.toArray(n).flatMap((x) => (isValidElement<{ children?: ReactNode }>(x) && x.type === Fragment ? flatKids(x.props.children) : x === '' ? [] /* {it.note && …} 没写意见时留下的空串，不算一条 */ : [x]));
const kidLen = (n: ReactNode): number => (typeof n === 'string' || typeof n === 'number' ? String(n).length : Array.isArray(n) ? n.reduce((a: number, x) => a + kidLen(x), 0) : isValidElement<{ children?: ReactNode }>(n) ? kidLen(n.props.children) : 0);
/**
 * 核对单最后一件拆下几条跟落款走；0 = 不拆，整行跟着走。前面剩的估不到 12 行就不拆：左边几格比它高，拆开中间会空一截（一行约 26 个字）。
 * 第三轮 4：门槛原是 18 行，左边几格其实只有八到十行高；丧事的安葬、入宅那一行估 16 行，整行跟落款去了第二页，第一页下面空四成。
 */
export function tailCount(lines: ReactNode[]): number {
  let n = Math.min(2, lines.length - 1);
  while (n > 0 && n < lines.length && isValidElement<{ className?: string }>(lines[lines.length - n - 1]) && (lines[lines.length - n - 1] as { props: { className?: string } }).props.className === 'ps-grp') n++;
  return n > 0 && lines.slice(0, lines.length - n).reduce((a: number, x) => a + Math.ceil(kidLen(x) / 26), 0) >= 12 ? n : 0;
}
/** 客户单最后一件的意见有这么多字起，只把意见那一段捆给落款（整行捆住，一页放不下时会连表头一起推到第二页） */
const LONG_NOTE = 120;
/** 竖排不拆开（第六轮 G-15）：短括号整个、连着的汉字数字、KEEP 里的词，字间加不断行的连接符。只用于网页竖排，存图另按 redSheetImage 的避头尾。 */
// 第三十批 7-4：先在原文上把不拆的地方都记下再加连接符（原来一条条替换，「（乙巳、丁巳正冲）」里的干支先加了符号，括号就认不出了）；括号放到八个字，同存成的图；四柱中间的空格换成不断行的
export const nobr = (s: string) => {
  const glue = new Set<number>();
  for (const re of [/（[^（）]{1,8}）/g, HOUR_ONE, /[〇一二三四五六七八九十百]{2,}/g, KEEP]) for (const m of s.matchAll(re)) for (let k = 1; k < m[0].length; k++) glue.add(m.index + k);
  let i = 0;
  return Array.from(s, (ch) => { const g = glue.has(i); i += ch.length; return (g ? '\u2060' : '') + (g && ch === ' ' ? '\u00a0' : ch); }).join('');
};

/** A4 日课表：客户版（白话）与师傅核对单（详细依据）。预览即打印内容。 */
export function PrintSheet({ sample, stale, moved, onNewest, c: draft, v, kind, onClose, onStyle }: { onNewest?: () => void; /** 虚构的样单（第十一轮 r30-5）：只看，不给打印、存图；看完接着排自己的 */ sample?: { label: string; go: () => void }; /** 只在屏上说的一句（不印、不进图、不进发出去的话） */ moved?: ReactNode; /** 选日子里换过日子、单子还是旧的：放在「发给家人」上面 */ stale?: ReactNode; c: Commission; v: FinalVersion; kind: PrintKind; onClose: () => void; onStyle: (red: boolean) => void }) {
  setJieShift(proShift);
  const c = forPrint(draft, v);
  const note = reprintNote(v);
  /** 最新是第几版；看的是旧版时，屏上说一声，免得把作废的日子发出去（盲审六 x08m-3）。 */
  const newest = Math.max(v.version, ...draft.finals.map((x) => x.version)), old = newest > v.version;
  // 家用版不说「师傅」、不印分金和委托编号（第五轮 G-01、G-02、G-40）
  const home = !!v.home;
  // 第九轮 J6（k6-T3、v8-U2）：家用版「这天另有不宜」写出是哪一条（家里人会问）；专业版照旧一句
  const buyiOf = (it: FinalVersion['items'][number]) => {
    const j = it.judged;
    const why = home && j ? [...j.ji.map(plainYxj), ...(j.zonghe?.xz?.veto ?? []).map((x) => proXz(x, { type: c.type, grave: it.itemId === 'anzang', shan: (it.itemId === 'anzang' ? v.fen ?? v.shan : v.shan)?.shan, date: it.date })), ...(pzOf(j)?.bad ?? [])].sort((a, b) => Number(/月破|岁破|四离|四绝/.test(b)) - Number(/月破|岁破|四离|四绝/.test(a)))[0] : ''; // 最重的那条先写，不只说「不在名单里」
    const late = home ? noHourBuyi(j, KE_TYPES[c.type].items.find((x) => x.id === it.itemId)?.ruleEvent ?? undefined, it.hour) : '';
    if (late) return late;
    // 话里自己带括号的改用冒号，不套两层括号（盲审四 v20m-2）
    const say = why ? proSay(why).replace(/[。；].*$/, '').replace(/^这天(?=逢|值)/, '') : '';
    return say ? `这天另有不宜${/（/.test(say) ? `：${say}，` : `（${say}），`}商量后仍定这天` : buyiText(home);
  };
  // 台湾习惯印民国年（第四轮 G-40；第五轮 G-58：横排也印）
  const tw = typeof navigator !== 'undefined' && /^zh-TW\b/i.test(navigator.language ?? '');
  // 第五轮 G-71：单子上也标假日（和候选卡同一个设置）
  const holMod = useRemote(holRegion() ? 'holidays' : null, () => import('../domain/holidays')).data;
  const holName = (d: string) => {
    const h = holMod ? holMod.holidayOf(d, holRegion() as HolidayRegion) : null;
    // fix16 C1-21：有安葬的白事单只写节名，不印「放假」
    // 第八轮 K14-9（w10-B2）：丧事单不挂节日名（除夕放假叫「春节」，印在安葬单上不对）
    if (h && mourn) return '';
    return h ? `${h.name.replace(/，部分州$/, '')}${h.work ? (/调休/.test(h.name) ? '' : '，调休上班') : /，部分州$/.test(h.name) ? '，部分州放假' : '，放假'}` : ''; // 第六轮 R-07
  };
  const dayNote = (d: string) => `${tw ? `（${minguo(d, true)}）` : ''}${holName(d) ? `${tw ? '，' : ''}${holName(d)}` : ''}`;
  const dateText = (d: string) => `${dateLabel(d)}${!tw && holName(d) ? '，' : ''}${dayNote(d)}`; // 2026-12-17：不再「（周五）（春节，放假）」两个括号连着
  // 有安葬是丧事：客户单不用红线、红字（第四轮 G-31）；竖排也出，白底（第五轮裁决 38，G-47）；只择竖造（起房）是喜事，照常红单
  const mourn = c.type === 'sangshi' || (c.type === 'zaozang' && v.items.some((x) => x.itemId === 'anzang'));
  const red = kind === 'client' && c.sheet === 'red';
  // 第六轮 G-36：有安葬的写明出白底竖排单
  const sheetLabel = mourn ? '竖排白底单' : '竖排红单';
  // 客户单理由（第三轮 G-09）：快照里存了用存的；旧定稿没有，按快照里的判语取建议（不重新推算）
  // 第五轮 B-12：家有孕妇，安床、安灶碰上月胎神在床、在灶，客户单、核对单都提醒一句
  const tsWarn = (it: FinalVersion['items'][number]) => (it.judged && pregnantOn(!!c.pregnant, it.date, c.due) ? taishenWarn(it.judged.lunarLabel, it.judged.ganzhi, it.itemId) : '');
  // 第六轮 G-20（D-0023 第 10 点）：客户单、红单不印胎神「不宜安床」（长辈看了慌），只印在核对单；D-0024 第 8 点：家用版的单子也印（和核对单同一句），专业版客户单仍不印
  const tsClient = (it: FinalVersion['items'][number]) => (home ? tsWarn(it) : '');
  // 第七轮 k10：逢民间俗忌（中元节、鬼月、除夕初一、辰日丧事……）的，单子上也印（只提醒，等级不变），不只埋在候选卡里
  // 第十轮第五节：安灶的单子印灶口朝向（《剋择讲义》按年轮换，同推算「安灶方位」anzao.ts）
  const zaoOf = (it: FinalVersion['items'][number]) => (it.itemId === 'anzao' && it.zao !== false ? [zaoSay(it.date)] : []); // 师傅勾了才印（第七轮 y53f-F）
  const folkOf = (it: FinalVersion['items'][number]) => [...zaoOf(it), ...(it.judged?.cautions ?? []).filter((x) => /^民间习俗：/.test(x)).map((x) => x.replace(/^民间习俗：除夕在家团圆守岁，一般不办喜事.*$/, '这天是除夕，民间一般在家团圆，介意的可另挑一天').replace(/（只提醒，等级不变）$/, ''))]; // 2026-12-17（日课单审查第 1 条）
  const reasonsOf = (it: FinalVersion['items'][number]) => (it.clientReasons ?? (it.judged ? clientReasons({ ...it.judged, date: it.date }) : [])).map((x) => (home ? x : x.replace(/（(?:三个生肖相配成一组|十二生肖里最相配的一对)）/, '') /* 解释给家里人看的，师傅的单子不印（第七轮 y09m-13） */));
  // 第六轮 G-12：冲煞一句点名委托里被冲的人；家用版连家里其他人一起点名（D-0024 第 8 点：宝宝日课家用版也印；专业版客户单不印）
  // fix16 C2-02（k13）：称呼按这一版快照的「以谁为主」，不按委托现在的（改以女主人为主后重印第 1 版，男主人被叫成宅主又叫男主人）
  const cpl = { ...c, couple: v.couple ?? c.couple, nvLead: v.nvLead };
  const chongNamed = (it: FinalVersion['items'][number]) => chongNamedLine(cpl, it.itemId, it.date, it.judged?.ganzhi, home);
  // 第六轮 G-16：定的日子没有能用的时辰（或时辰在交节以前），单子上直说，不列好处
  // 重印使用定稿时的办事地，避免换城市后交节说明和已存时辰不一致。
  const zone = validZone(v.zone) ? v.zone : v.where === 'cn' ? 'Asia/Shanghai' : Intl.DateTimeFormat().resolvedOptions().timeZone;
  setJieShift((date) => workOffset(date, zone) - 480);
  const lateOf = (it: FinalVersion['items'][number]) => (it.judged && !liChengfu(c, it.itemId) /* 成服照礼办，不择时 */ ? bjLocal(noUseHour({ cautions: it.judged.cautions, date: it.date }, it.hour), it.date, zone) : '');
  // 第二次回归 O-02：海外的交节时刻另注当地钟点（时辰、交节前后都按当地，与选日子同一说法）
  const jieClientL = (it: FinalVersion['items'][number]) => bjLocal(jieClient(it.date, it.hour), it.date, zone);
  // 第七轮 x7、x17：交节以后还有能用的时辰的（海外按当地钟点时常见），客户单和核对单同一说法，不说「交节前后的时辰都不合适」
  const lateClient = (it: FinalVersion['items'][number]) => {
    if (!lateOf(it)) return '';
    const ok = /交节以后[^；]*?能用的只有(.+)$/.exec(it.judged?.cautions.find((x) => /^只有[^：]+以后能用：/.test(x)) ?? '')?.[1];
    return `${lateOf(it)}：${ok && !/，定的\S时在交节以前$/.test(lateOf(it)) ? `交节以后能用的只有${ok}${v.where === 'local' ? '（当地钟点）' : ''}` : `交节前后的时辰都不合适，${home ? '请和家里人另商量' : '时辰请师傅另择'}`}`;
  };
  // 第七轮 x7、x17：写明时辰按哪里的钟点（定稿时记下）：替国内家人出单的切了北京时间就写北京时间，不写含糊的「办事当地」
  const whereSay = validZone(v.zone) ? `时辰按${cityName(v.zone)}时间。` /* 不印「Asia/Shanghai」这类时区代码：竖排里一个字母一行，客户也看不懂 */ : v.where === 'local' ? '时辰按手机所在地（当地）的钟点，不是北京时间；在国内办事的，请在日课单页改按北京时间后重新定稿。' : v.where === 'cn' ? '时辰按北京时间。' : '时辰按办事当地的钟点。';
  // 第六轮 G-69（D-0023 第 26 点）：家用版单子印等级，「平」也印
  // 第八轮 F13（D-0035 B）：家用版两种单子都不印等级（等级只在核对单），自定的不是吉日照印「商量后仍定这天」
  // 第十轮 v12-N2：等级照旧只在核对单；家用单上「平」的那天补半句，家里人看得出和别的几天不一样（贴出来的竖排红单不印）
  const tierLine = (it: FinalVersion['items'][number]) => (home && !red && !it.buyi && it.judged && tierOf(it.judged) === '平' && !liChengfu(c, it.itemId) && !reasonsOf(it).some((r) => r.includes('说不宜')) /* 第十一轮 r20-3：理由里已照实列了哪几部说不宜 */ ? (it.judged.zonghe?.no.length ? '古书说法不一，可考虑' /* 「可以办」是次吉的话（盲审三 t18m） */ : it.judged.zonghe?.yes.length ? kzNo(it.judged.zonghe) ? votesOf(it.judged) /* 《剋择讲义》说忌的不写「都说可以」（第七轮 y07m-M4） */ : '古书都说可以，只是另有小不利' /* 和排期卡、核对单同一说法（s07m-1、s10m-7） */ : '不好不坏，可考虑') : '');
  // 第八轮 F28（D-0035 C）：分金在资料区选填，填了才印（客户单、核对单都印），不再印一行空栏
  const fenjinText = (v.fenjin ?? []).map(([p, f]) => `${p}分金：${f}`).join('　');
  const fenjinLine = !!fenjinText && <p className="ps-meta ps-fenjin">{tidyUser(fenjinText)}</p>;
  const shop = [v.addr && `馆址：${v.addr}`, v.phone && `电话：${v.phone}`].filter(Boolean).join('　');
  // 第八轮 F18：丧事日课附做七的日子（不择日，按过世的日子推）
  const qiDays = (v.zuoqi ?? []).map((x) => `${x.label} ${dateLabel(x.date)}`), QI = '做七（过世当天算第一天）';
  const redQi = (v.zuoqi ?? []).map((x) => `${x.label}　${cnNums(dateLabel(x.date)).replace(/（周(.)）/, '　星期$1') /* 同一张单子上面写「星期」（第七轮 y35f-16） */}`); // 竖排里隔一格：「头七　二〇二六年……」，连着写成「头七二〇二六年」分不清
  const mid = Number(v.ruleset.split('.')[1] ?? 0);
  // 第十二轮回归 j2-3：1.29.0 起《剋择讲义》三级也改等级，算进依据（八部）
  const basis = `依据：${mid >= 29 ? `《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》《董公选择日要览》《历学会通》《剋择讲义》八部择日书合看${v.items.some((x) => x.itemId === 'chubin') ? '，出殡另查《永吉通书》' : ''}` : mid >= 14 ? '《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》《董公选择日要览》《历学会通》七部古书综合' : mid >= 13 ? '《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》五部古书综合' : '许真君《玉匣记》'}。冲煞后的岁数是虚岁，按办事那年（立春换年）算。${kind === 'client' ? `${whereSay}择日为传统民俗参考。` : `${v.where ? whereSay : ''}${v.timeBasis.replace(TIME_BASIS.civilDate, '').replace(c.type === 'marriage' ? /^$/ : /、出嫁的吉利月/, '')}`}`;
  // 第八轮 K3-2（w8-B5）：「某年某月某日择」按这一版办事地的日子（北京已过零点就印北京那天）
  const atDay = ((p) => `${p.year}-${p.month}-${p.day}`)(Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(v.at)).map((x) => [x.type, x.value])));
  const day = `${Number(atDay.slice(0, 4))}年${Number(atDay.slice(5, 7))}月${Number(atDay.slice(8, 10))}日`;
  // 2026-12-17（日课单审查第 2 条）：委托号、第几版是记账用的，只印在核对单；客户单只写哪天择的
  const running = kind === 'client' ? `${day}${tw ? `（${minguo(atDay, true)}）` : ''}择` : `${home ? '' : `委托 ${c.id}　`}第 ${v.version} 版定稿　${day}${tw ? `（${minguo(atDay, true)}）` : ''}`;
  // 日期相同按时辰先后，未指定或看不懂的放在当天最后。只排副本，不修改定稿。
  const start = (hour: string) => timeWindow(hour)?.start ?? 1440;
  const items = [...v.items].sort((a, b) => a.date.localeCompare(b.date) || start(a.hour) - start(b.hour));
  // 第九轮 J5（x3-T3）：给家里人看的不解释排序；专业版客户单照印（设计复审 g3 曾改成只印核对单，合主线后按 J5）
  const l2 = v.layout === 2; // 老稿照原来的排法重印
  const sequence = !home && !(l2 && kind === 'client') && items.some((it, i) => it !== v.items[i])
    ? `按时间排列，原项目顺序为${v.items.map((it) => it.label.replace(/（.*?）/g, '')).join('、')}`
    : '';
  const snapshot = (id: string) => v.items.find((x) => x.itemId === id);
  const warns = [
    ...orderWarnings(c.type, (id) => snapshot(id)?.date, home, c.gongqi),
    ...timeOrderWarnings(c.type, snapshot),
  ];
  // 朝向／坐山与主事人生年（第三轮 u2 G：快照里有才印；旧版本只有造葬的坐山）
  const door = isShop(c.type) ? '店门' : '大门';
  const places = c.type === 'sangshi' ? [v.fen && `坟：${shanXiang(v.fen)}`] : c.type === 'zaozang' ? ('fen' in v ? [v.shan && `房子：${shanXiang(v.shan)}`, v.fen && `坟：${shanXiang(v.fen)}`] : [v.shan && shanXiang(v.shan)]) : [v.shan && oneParen(`${door}朝${menXiang(v.shan.shan).dir}（${shanText(v.shan)}）`)]; // 第九轮二遍回归 N-C：「店门朝东南（坐乾山；正向）」
  // 第五轮裁决 27：以女主人为主的，单子上女主人是宅主，另一位叫男主人（快照里记了 nvLead）
  // 第六轮 G-52：宝宝日课用孩子的称呼
  const zhuName = c.type === 'zaozang' ? (v.items.some((x) => x.itemId === 'shuzao') ? '宅主' : '主事人') : v.nvLead ? '男主人' : mainName(cpl);
  // 第七轮 C13（x5）：宝宝还没出生（定稿时生日在后头，是预产期）的，生年注明按预产期
  const due = (v.context ? v.context.expected : c.type === 'baobao' && !!c.zhuBirth && c.zhuBirth > ymd(new Date(v.at))) ? '（按预产期，出生后请重排）' : '';
  const people = v.nvLead ? [v.nvGz && `宅主（女主人）${v.nvGz}年生`, v.zhuGz && `${zhuName}${v.zhuGz}年生`] : [v.zhuGz && `${zhuName}${v.zhuGz}年生${due}`, v.nvGz && `女主人${v.nvGz}年生`];
  // 第八轮 K14-13（z7-T5）：写给的就是孩子本人（称呼相同）的，合成「致 二宝（丙午年生）」
  const selfTo = !!(v.print.client && v.client && !v.nvLead && v.zhuGz && v.client === zhuName);
  const metas = [v.print.client && v.client && `致 ${v.client}${selfTo ? `（${v.zhuGz}年生${due}）` : ''}`, v.print.couple && v.couple && coupleText(v.couple), ...places, ...(selfTo ? people.slice(1) : people), v.wangGz && `${v.wangRole ?? '亡者或主祭'}${v.wangGz}年生`].filter((x): x is string => !!x);
  const meta = metas.join('　');
  // 嫁娶周堂（第五轮裁决 38，只作资料）：核对单都印；客户单只印值翁姑的那句旧俗提醒
  const zt = (it: FinalVersion['items'][number]) => (it.itemId === 'jiaqu' && c.type === 'marriage' ? ztSay(zhouTangText(it.date, v.couple?.noWengGu), home) : '');
  // N39-12：勾了「印送亲要避的属相」的，客户单嫁娶那项带一句（核对单本来就有）
  const songqin = (it: FinalVersion['items'][number]) => { const m = v.print.songqin && /^送亲的人：按新娘的生肖（属(\S)）算，属(\S+?)的不去送亲/.exec(it.judged?.cautions.find((x) => x.startsWith('送亲的人：')) ?? ''); return m ? `送亲：属${m[2]}的亲友不去（老规矩，按新娘属${m[1]}算）` : ''; };
  const ztClient = (it: FinalVersion['items'][number]) => [/^周堂值[翁姑]|^旧俗/.test(zt(it)) && zt(it), songqin(it)].filter(Boolean).join('；');
  // 1.29.0（D-0025 第 18 点）：当天回避只在师傅的日课单（专业版）印，家用版不印
  const huibi = (it: FinalVersion['items'][number]) => ((!home || kind === 'master') /* 第十轮 v10-N2、p19-11：家用的核对单也写出是哪几种人（D-0025 第 18 条：只印在单子上，页面不点名） */ && it.judged?.huibi?.length ? `当天回避：${it.judged.huibi.join('；').replace(/，原书后两数印作[^）]*/, '') /* 第十二轮回归 j1-9：1.29.0 开发中定稿的快照带过校勘话，不印 */}`.replace(/.*/, (x) => (kind === 'client' ? x.replace(/少避片刻/g, '请暂避').replace(/暂?避片刻/g, '暂避') /* 第八轮 K10：「暂避片刻」不再成「暂暂避」 */.replace(/（(?!停柩)[^（）]*）/g, '') /* 「停柩在厅堂才论」要留：停在殡仪馆的不用避（盲审四 v09m-12） */ : x)).replace('七、十六、二十五、三十四、四十三、五十二岁的人避片刻（老规矩叫「太岁压」；再往上每加九岁也要避）', ' 7、16、25、34、43、52、61、70、79 岁的人避片刻（老规矩叫「太岁压」；再往上每加 9 岁也要避）').replace('七、十六、二十五、三十四、四十三、五十二岁', ' 7、16、25、34、43、52、61、70、79、88、97 岁') /* 括号里「再往上每加九岁」客户单不印，直接写到 97（第七轮 y08m-4） */ /* 第三十批 7-6：同一格里冲煞的岁数是「28、40 岁」，这里也写数字（竖排整张再换回汉字） */ /* 2026-12-17：「的呼」「太岁压」是书里的名目，客户单不印，核对单照印 */ : '');
  const shown = shownFor(v.shan?.shan);
  // 时辰：认繁体「時」；手填的子时写清是前一晚（第四轮 G-28）；没定的印「时辰另定」（G-22）
  // D-0023 第 15 点：满月酒、百日没定时辰的写「开席不择时」
  // 第七轮 x1：这天时段里没有好时辰的，单子上写明（交节当天另有 lateClient 那一句，不重复）
  // 第八轮 K8-1（k18-B9、k21-B8、u3-B3、n1-RT10）：客户单只印「时辰另定」，这天时段里没有好时辰的那句只进核对单（数字前后空格统一）
  const noHourText = (it: FinalVersion['items'][number], master = false) => (['manyue', 'bairi'].includes(it.itemId) ? '开席不择时' : `时辰另定${master && it.dayHours && !lateOf(it) ? `：${it.dayHours.replace(/^这天(?=\d)/, '这天 ').replace(/没有大吉、吉的时辰；也可以：/, '没有大吉、吉的时辰，退一步用')}` : ''}`);
  const placeOf = (it: FinalVersion['items'][number]) => (it.itemId === 'anzang' ? '坟' : isShop(c.type) ? '店' : '房子');
  const yearLine = (it: FinalVersion['items'][number]) => (home && kind === 'client' && !red && !it.buyi && it.judged && c.type !== 'marriage' ? yearXzLine(xzAll(it.judged), placeOf(it), it.itemId === 'anmen').replace(xzAll(it.judged).every((x) => YEAR_XZ.test(x)) ? /^$/ : /，不是这天本身不好/, '') : '');
  /** 年克、阴府已经算进等级（yearLine 说了），老讲究里不再说它「不影响」。 */
  const loreOf = (it: FinalVersion['items'][number]) => (it.judged?.zonghe?.xz?.notes ?? []).filter((x) => !yearLine(it) || !/^(年克山家|阴府太岁)/.test(x));
  // 第十一轮 r11-5：客户单、家用单只印好的理由，预览页上（不在单子上）说清哪几条没印
  const unsaid = (it: FinalVersion['items'][number]) => {
    const j = it.judged;
    if (!j) return [];
    if (liChengfu(c, it.itemId)) return /凶/.test(tierOf(j)) ? [`成服照礼办，不挑日子；吉日表上这天列「${tierOf(j)}」`] : [];
    const ev = KE_TYPES[c.type].items.find((x) => x.id === it.itemId)?.ruleEvent;
    const pl = { type: c.type, grave: it.itemId === 'anzang', shan: (it.itemId === 'anzang' ? v.fen ?? v.shan : v.shan)?.shan, date: it.date, owners: ownersOf(cpl, it.itemId, swapItem(c.type, v.nvLead, it.itemId) && !!v.zhuGz && !!v.nvGz) };
    return [...new Set([
      tierOf(j) !== '上吉' && `等级是「${tierOf(j)}」`,
      !!j.zonghe?.no.length && votesOf(j), // N39-3：说不宜的书不印在单子上了，这里照说
      ...(yearLine(it) ? [] : [yearXzLine(xzAll(j), c.type === 'marriage' ? '' : placeOf(it), it.itemId === 'anmen')]),
      ...xzAll(j).filter((x) => !YEAR_XZ.test(x)).map((x) => proXz(x, pl).replace(/（小有不利）/, '')),
      ...(j.zonghe?.why ?? []).filter((x) => /，降一等$/.test(x)).map((x) => hunPlain(x.replace(/，降一等$/, '')).replace(/（[^（）]*）/g, '')),
      ...(c.type === 'marriage' ? j.cautions.flatMap((x) => { const y = hunYearOf(x, it.date); return y ? [yearSlow(y)] : []; }) : []),
      sanniangSay(j.lunarLabel, ev) && '逢三娘煞',
      ...chongClash(c.type, it.itemId, it.date, (id) => items.find((x) => x.itemId === id)?.date).map((x) => `这天${x}`), // 第七轮 y03m-16
      yearDayChong(it.date),
      ...((z) => (z && c.type !== 'marriage' ? chongWho(cpl, it.itemId, `甲${z}`).map((w) => `${z}时冲${w}`) : []))(hourZhi(it.hour)), // 定稿前说「只写在核对单上」的，这里也列（第七轮 y53f-K）
      // 合伙人、家里人冲刑破害的（盲审三 t07m-5）：替客户出的单子「冲」那句不点名，这里点；新人的上面几条已说
      ...(c.type === 'marriage' || c.type === 'baobao' ? [] : [...(home ? [] : chongFamilyOf(famFor(c, ev), j.ganzhi).map((w) => `这天冲${shuOf(w)}`)), ...((xs) => (xs.length ? [xphLine(xs)] : []))(ev === 'anzang' ? [] : xphOf(cpl, it.itemId, ev, j.ganzhi[1], j.zonghe?.xz?.good))]),
      // 老人翻老黄历会问的几样：伏断、杨公忌、忌请客、槟榔杀、安床周堂、闽台通书列的忌（s08m-9、s13m-14）
      red && zxPlain(loreOf(it).filter((x) => !/^(?:年克山家|阴府太岁)/.test(x)), placeOf(it), true), // 横排印了、竖排没印的（第七轮 y07m-L5）
      ...j.ji.filter((x) => /^(伏断|杨公)/.test(x)).map(plainYxj),
      (j.zonghe?.why ?? []).some((x) => /（伏断）$/.test(x)) && ![...j.ji, ...j.cautions].some((x) => x.includes('伏断')) && '这天是伏断日，有的书说诸事难成',
      ...nv60Notes(j.zonghe?.xz?.notes ?? [], c.type === 'marriage' ? '新娘' : '女主人').filter((x) => /按《剋择讲义》看.*(说凶|半吉)/.test(x)), // 安床、纳采的「说凶」「半吉」和嫁娶一个标准（盲审三 t08m-7）
      ...((k) => [...k.main.filter((x) => namesJi(x) || /伏断|杨公忌|请客|破家|槟榔杀|安床周堂|按《剋择讲义》看/.test(x) || (c.type === 'sangshi' && /^这天是寅日/.test(x)) /* 来客最会问的（第七轮 y08m-8） */), ...k.minnan.filter((x) => /这天列为|槟榔杀/.test(x))])(sortCautions(j.cautions.filter(shown), true)).map((x) => x.replace(/。$/, '')),
    ].filter((x): x is string => !!x))];
  };
  const unsaidRows = kind === 'client' && !sample ? items.map((it) => [it.label.replace(/（.*?）/g, ''), unsaid(it)] as const).filter(([, xs]) => xs.length) : [];
  const hourOf = (it: FinalVersion['items'][number]) => hourText(it.hour, it.date, it.itemId);
  const pillars = (it: FinalVersion['items'][number]) => `${hourZhi(it.hour) ? '四柱' : l2 ? '干支' : '年月日'}：${it.zhu ?? siZhu(it.date, normHour(it.hour), true)}`; // 重印照定稿时存的，不重新推算
  // 核对单「已查」逐项写（第四轮 G-10、G-52）：查了谁、坐山查了哪几样
  // 第五轮 G-72：提醒里说了「按上个月算犯了」的那几样，不再写「都没有犯」
  const CHECK_NAMES: [string, RegExp][] = [['岁破', /岁破/], ['三煞', /(^|[^月])三煞/], ['月三煞', /月三煞/], ['年克山家', /年克/], ['阴府太岁', /阴府/], ['月建冲山', /月建\S*冲/], ['当日冲山', /当日\S*冲|这天和\S+相冲/]];
  // 第六轮 A-28：yearNote＝上面另印了整年的太岁冲、婚凶年，核查句写明只查当天
  // 第二次回归 s3 新发现：others＝同一格上面各条，已列了冲、刑谁的，「已查」不再说没有
  const checked = (it: FinalVersion['items'][number], cls: string, place: string, notes: string[] = [], yearNote = false, chonged: string[] = [], others: string[] = []) => {
    const who = c.type === 'marriage' ? '新人' : [it.itemId === 'anzang' || c.type === 'sangshi' ? v.wangGz && (v.wangRole ?? '亡者或主祭') /* fix16 C1-18：照选的写，同抬头 */ : v.zhuGz && zhuName, isZhai(c.type) && v.nvGz && '女主人'].filter(Boolean).join('、');
    const rule = KE_TYPES[c.type].items.find((x) => x.id === it.itemId)?.ruleEvent;
    // 第五轮 A-26：另一位只查冲，不说「已查女主人……没有空亡」（安床、安灶以女主人为主，搬家以妻子为主时也是）
    // 第五轮裁决 27、47：以女主人为主的各项都是（旧定稿没记 nvLead 的，照旧只算入宅）
    const nvMain = rule === 'anchuang' || rule === 'anzao' || !!v.nvLead || (rule === 'banjia' && !!c.nvLead);
    const two = cls === '命重' && isZhai(c.type) && !!v.zhuGz && !!v.nvGz;
    const [main, other] = nvMain ? ['女主人', zhuName] : [zhuName, '女主人'];
    const hit = dayHits(others, c.type === 'marriage' ? ['新郎', '新娘', '男方', '女方'] /* 第九轮回归 N8：服务器原话是男方、女方，页面才换成新郎、新娘 */ : [zhuName, '女主人', ...(v.wangRole ? [v.wangRole] : [])]);
    const mainChong = hit.chong.some((w) => (two ? w === main : who.split('、').includes(w)));
    const parts = [
      // 第五轮 A-05：婚嫁降等项（太岁冲新人等）另外印着，这里不说「没有降等的项目」
      who && (c.type === 'marriage' ? newlywedChecked(hit, yearNote) : cls === '葬事' ? `${who}的生年：没有天克地冲` : two ? `${main}的生年：没有${mainChong ? '' : '冲、'}羊刃、四煞、空亡${chonged.includes(other) || hit.chong.includes(other) ? '' : `；${other}的生肖：没有冲`}` : `${who}的生年：没有${mainChong ? '' : '冲、'}羊刃、四煞、空亡`),
      // 第五轮 A-27：室内装修不按坐向查，不写「都没有犯」
      // fix16 C2-09：带了合伙人的，也写查过合伙人（只看冲；冲到的上面已列「这天冲合伙人……」）
      ((pt) => pt.length > 0 && `${pt.map((p) => partnerLabel(p.name)).join('、')}的生肖：没有冲`)((c.family ?? []).filter((p) => p.rel === '合伙人' && !!it.judged && !chongFamilyOf({ family: [p] }, it.judged.ganzhi).length)),
      place && (cls === '山重' || cls === '葬事') && (rule === 'zhuangxiu' ? '室内装修不按房子坐向查岁破、三煞（破土、动工另看）' : `${place}：${CHECK_NAMES.filter(([n, re]) => (n !== '月三煞' || (['shuzao', 'anzang'].includes(it.itemId) && !jianHit(it))) && !notes.some((x) => re.test(x))).map(([n]) => n).join('、')}都没有犯${jianNote(it)}`),
    ].filter(Boolean);
    return parts.length ? `已查${parts.join('；')}` : '';
  };
  /** 坐山犯了一两样的：其余几样也写查过（盲审六 x09m-11）。 */
  const checkedRest = (it: FinalVersion['items'][number], cls: string, place: string, hits: string[]) => {
    const hit = hits.map((x) => x.replace(/不像岁破、三煞那么重/g, '')); // 拿来比轻重的，不是犯了
    const rest = CHECK_NAMES.filter(([n, re]) => (n !== '月三煞' || (['shuzao', 'anzang'].includes(it.itemId) && !jianHit(it))) && !hit.some((x) => re.test(x))).map(([n]) => n);
    return place && (cls === '山重' || cls === '葬事') && KE_TYPES[c.type].items.find((x) => x.id === it.itemId)?.ruleEvent !== 'zhuangxiu' && rest.length ? `已查${place}：除了另外写出的，${rest.join('、')}都没有犯${jianNote(it)}` : '';
  };
  /** 四维山选了兼向的：程序按正山查，兼的那一边只查三煞，照实写（盲审六 x09m-2；server/xiangzhu.ts）。 */
  const shanOfIt = (it: FinalVersion['items'][number]) => (it.itemId === 'anzang' ? v.fen ?? v.shan : v.shan);
  /** 竖造、安葬：兼的那一边正逢本月三煞（第七轮 y09m-1）。 */
  const jianHit = (it: FinalVersion['items'][number]) => (l2 && ['shuzao', 'anzang'].includes(it.itemId) ? jianYue(shanOfIt(it), it.date) : '');
  const jianNote = (it: FinalVersion['items'][number]) => { const s = shanOfIt(it), j = l2 && jianWire(s?.jian); return j ? `（按正${s!.shan}山查；${j.slice(0, 2)}那一边查了${['shuzao', 'anzang'].includes(it.itemId) ? `年、月三煞${jianHit(it) ? '：本月犯了，见另一条' : ''}` : `${yearGzOf(it.date)}年的三煞` /* 单子留着看，写明哪一年 */}；岁破、冲山没有查）` : ''; };
  // 竖排红单排进 A4（第四轮 G-01）：内容多就逐步缩字；第六轮 G-37、n4：正文缩到 13px（约 10pt）为止、落款小字不小于 11px，
  // 还放不下就分成两页（前一半用事一页，其余和落款一页）
  const body = useRef<HTMLDivElement>(null);
  const body2 = useRef<HTMLDivElement>(null);
  const [tight, setTight] = useState(false);
  const pageKey = `${v.version}:${red}`;
  const [split, setSplit] = useState('');
  const two = split === pageKey && items.length > 1;
  const [fit, setFit] = useState<'' | 'tight' | 'asis' | 'long'>('');
  const cut = kind === 'client' && fit === 'long' && items.length > 1; // 意见写得长，一张放不下的：两张纸，各有抬头和框（盲审五 w35m-1）
  // 屏幕预览按可用宽度等比缩小整张 A4（--ps-zoom 只在屏幕样式里用，打印不受影响）。
  const wrap = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = wrap.current!;
    const papers = [...el.querySelectorAll<HTMLElement>('.print-sheet')];
    const fit = () => { el.style.setProperty('--ps-zoom', String(Math.min(1, el.clientWidth / 794))); papers.forEach((p) => p.style.setProperty('--ps-h', `${p.offsetHeight}px`)); };
    fit();
    const ro = new ResizeObserver(() => requestAnimationFrame(fit)); // 下一帧再改（第五轮 M-07：WebKit 报 ResizeObserver loop）
    [el, ...papers].forEach((x) => ro.observe(x));
    return () => ro.disconnect();
  }, [red, two, cut]);
  // 第五轮 G-21（k20）：红底用 print-color-adjust 强制印出，打印设置里不勾「背景图形」也照印；要省红墨或印在红纸上的，勾「不印红底」
  const [noBg, setNoBg] = useState(false);
  const [zoom, setZoom] = useState(false); // 先给整张：一打开就放大，横向被裁、大半屏空红（iPhone 第二版看图）；要看字，点一下放大
  useLayoutEffect(() => {
    const bs = [body.current, body2.current].filter((b): b is HTMLDivElement => !!b);
    if (!bs.length) return;
    const over = () => bs.some((b) => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1);
    const put = (k: number) => bs.forEach((b) => b.style.setProperty('--red-k', String(k)));
    // 第五轮 G-04、第六轮 G-60：内容少的从大两档的字起，不再只占半页
    let k = 2, gone = false;
    const down = () => { put((k = 2)); while (over() && k > RED_K_MIN) put((k = Math.max(RED_K_MIN, Math.round((k - 0.05) * 100) / 100))); return over() ? 0 : k; };
    // 盖章处左边要空 4 毫米：为这个得缩字的，改把馆址那栏提到框的上沿以上，字能大一点就提
    const lift = (on: boolean) => bs.forEach((b) => b.classList.toggle('is-lift', on));
    const shrink = () => { lift(false); const flat = down(); lift(true); if (down() > flat) return; lift(false); put((k = flat || RED_K_MIN)); };
    const fit = () => {
    bs.forEach((b) => b.classList.remove('is-dense'));
    shrink();
    // 第九轮回归（补做2 打印：专业版开店五件竖排 2 页）：最小字号还放不下的，栏距、字距再收一档重排（字号下限不变），仍放不下才分两页
    if (over() && !two) { bs.forEach((b) => b.classList.add('is-dense')); shrink(); }
    if (over() && !two && items.length > 1) { bs.forEach((b) => b.classList.remove('is-dense')); return setSplit(pageKey); }
    setTight(over());
    };
    fit();
    // 字体后到、每一栏跟着变宽的再缩一次，不切掉最左一栏的半边字（document.fonts.ready 在字体开始下载以前就响了，靠不住，所以直接看各栏的宽）
    const ro = new ResizeObserver(() => requestAnimationFrame(() => { if (!gone && over()) fit(); }));
    bs.forEach((b) => [...b.children].forEach((x) => ro.observe(x)));
    return () => { gone = true; ro.disconnect(); };
  }, [red, v, two]); // eslint-disable-line react-hooks/exhaustive-deps
  // 竖排红单每一项的正文：几样接着排成一段，一栏写满再换栏（第五轮 G-43：一项五六栏短栏，一页放不下）
  // 第十轮 p17-7：日期、时辰放大排最前，冲煞缩小放最后（原来同一字号，老人看不出哪天）
  const redDay = (it: FinalVersion['items'][number]) => sayLite([
    `${cnDate(it.date)}　星期${'日一二三四五六'[new Date(`${it.date}T00:00:00Z`).getUTCDay()]}${tw ? `（${minguo(it.date)}）` : ''}${holName(it.date) ? `（${holName(it.date)}）` : ''}`,
    cnNums(it.hour ? hourOf(it) : noHourText(it)),
  ].join('　'));
  /** 竖排的字体没有竖写的分号（落在字格下半截）：系统的话改用逗号，师傅的意见一字不动（第七轮 y35f-6）。 */
  const noSemi = (x: string) => x.replace(/；/g, '，');
  const redMore = (it: FinalVersion['items'][number]) => (l2 ? [...reasonsOf(it), ...(it.buyi ? [buyiOf(it)] : [])].map((x) => noSemi(sayLite(cnNums(x)))).join('，') : ''); // 理由一律另起一列（盲审六 x35m-7：原来头一条接在干支后头，末列只剩两三个字）
  // 意见跟在最后一条理由后面，同横排（盲审三 t08m-3：原来插在两条理由中间）
  const redText = (it: FinalVersion['items'][number], part?: 'more' | 'hui') => part === 'hui' ? noSemi(sayLite(cnNums(huibi(it)))) /* 当天回避自己起一列（第七轮 y35f-7） */ : part ? (redMore(it) && [redMore(it), it.note && `${noteName(home)}：${cnNums(it.note)}`].filter(Boolean).join('　')) :
    [
      `${it.judged ? `${follow(`农历${it.judged.lunarLabel}`)}　` : ''}${cnNums(pillars(it))}`, // 第六轮回归新发现：「22时10分交小寒」的钟点也转汉字
      // 第七轮 k9：竖排红单是贴出来的，不印「凶」「大凶」（「这天另有不宜」那一句照印）
      it.judged && ['凶', '大凶'].includes(tierOf(it.judged)) ? '' : tierLine(it),
      ...folkOf(it).map(cnNums),
      tsClient(it) && cnNums(tsClient(it)),
      lateClient(it) ? cnNums(follow(lateClient(it))) : jieClientL(it) && cnNums(follow(jieClientL(it))), // 整句先转好再拆字，「香港／北京時間」同横排（盲审五 w16m-10）
      ztClient(it),
      !l2 && (reasonsOf(it).length > 0 || it.buyi) && cnNums([...reasonsOf(it), ...(it.buyi ? [buyiOf(it)] : [])].join('；')),
    ]
      .filter((x): x is string => !!x)
      .map((x) => noSemi(sayLite(x))) // 第八轮 K4：系统的话照样清内部话，用户写的意见、备注（下面）一字不改
      .concat(it.note && !redMore(it) ? [`${noteName(home)}：${cnNums(it.note)}`] : [])
      .join('　');
  // 客户单每件一框里的话：预览和存成的图同一份（N39g-7）
  const whatOf = (it: FinalVersion['items'][number]) => (kind === 'client' && it.label === '入宅（搬家入宅）' ? '入宅' : it.label);
  const many = items.length >= 4 || (items.length === 3 && qiDays.length > 0); // 第三十批 7-5：丧事三件再加做七，照三件那样排不进一页（落款独占第二页），用排得紧的那一种
  /** 四柱，和交节那天月柱后面那句（另起一行）。 */
  const zhuOf = (it: FinalVersion['items'][number]) => { const pz = pillars(it), jn = pz.match(/（([^）]*交[^）]*以(?:前|后)为[^）]*)）/)?.[1] ?? ''; return [jn ? pz.replace(`（${jn}）`, '') : pz, jn] as const; };
  const hourCell = (it: FinalVersion['items'][number]) => (it.hour ? (kind === 'master' && it.hourSource === '推荐' ? `${hourOf(it)}（推荐）` : hourOf(it)) : noHourText(it, kind === 'master'));
  // 第四轮 G-20：客户单也印交节；第六轮 G-16：没有能用时辰的直说
  const dayOf = (it: FinalVersion['items'][number]) => [chongNamed(it), tsClient(it), lateClient(it) || jieClientL(it), ztClient(it), huibi(it)].filter(Boolean);
  // 第八轮 R7-3（u2-B4、z11-B1）：先印好处，俗忌（除夕、正月初一……）放在后面，不当第一条。第十二轮回归 j1-7（D-0025 第 16 点）：坐向专忌印在家用版日课单；专业版客户单不印（核对单照印）
  // 第十一轮 r20-10：页面说「差一些：朝向有整年的讲究」的，家用单子也印同一句；老讲究那句只说这一条不改等级，不再像在说整天
  const whyOf = (it: FinalVersion['items'][number]) => { const bad = !!it.judged && /凶/.test(tierOf(it.judged)), lore = home ? zxPlain(bad ? loreOf(it).filter((x) => !/^(?:年克山家|阴府太岁)/.test(x)) /* 就是它让这天算凶的，不说「不影响」 */ : loreOf(it), placeOf(it), true) : ''; const more = [...folkOf(it), yearLine(it), lore && `${l2 ? '' : '提醒：'}${yearLine(it) || bad ? lore.replace('不影响这天的等级，照用', '这一条只是提醒，等级没有因它变') : lore}`].filter(Boolean), line = [tierLine(it), ...more].filter(Boolean).map((x) => x.replace(/。$/, '')); return l2 ? [...reasonsOf(it), line.length ? `留意：${line.join('；')}` : ''].filter(Boolean) /* 「理由」只列上面能改的那几条，别的放「留意」（s07m-2） */ : [tierLine(it), ...reasonsOf(it), ...more].filter(Boolean); };
  const isHeed = (x: string) => /^留意：/.test(x);
  /** 农历那一栏一行一个名目：四柱、冲、回避；没有名目的（太岁、交节、周堂）跟在后面。 */
  const lunarRows = (it: FinalVersion['items'][number]): [string, string][] => [...zhuOf(it).filter(Boolean), ...dayOf(it)].filter((x): x is string => !!x).map((x) => { const m = /^(四柱|干支|年月日|当天回避)：/.exec(x); return m ? [{ 四柱: '四柱', 干支: '干支', 年月日: '干支', 当天回避: '回避' }[m[1]]!, x.slice(m[0].length)] : /^冲/.test(x) ? ['冲', x.slice(1)] : ['', x]; }).map(([k, x], n, all): [string, string] => (!k && all[n - 1]?.[0] === '冲' ? ['留意', x] : [k, x])); // 交节、周堂、送亲不是「冲」（s08m-10）
  const verNote = kind === 'client' ? `${cnDate(atDay)}择` : `第${cnNums(String(v.version))}版定稿　${cnDate(atDay)}`;
  const half = Math.ceil(items.length / 2);
  // 第五轮 G-61：繁体界面文件名也是繁体；第六轮 G-63：红单图另标「红单」，家用版不带委托编号、用抬头
  const fileName = follow(sheetFile(c, v, red ? (mourn || noBg ? '竖排单' : '红单') : '')); // 第十一轮回归 h2：勾了「不印红底」的白底图不叫「红单」
  const title = sheetTitle(c.type, v.items.map((x) => x.itemId)); // 第七轮 C11：只勾安葬的叫「安葬日课」
  // 存成图片发微信（第四轮 G-30）：客户单的内容一行一段画成长图；勾了竖排红单的存竖排红单（第五轮 G-13）
  const saveImage = (say = '') => {
    if (red) {
      const blocks: RedBlock[] = [
        { text: title, kind: 'title' },
        ...(home && v.office ? [{ text: v.office, kind: 'head' as const, join: true }] : []), // 家用的店名在标题下面，两张并排贴分得出（第七轮 y07m-M3）
        ...metas.map((x, k): RedBlock => ({ text: cnNums(x), kind: /^致 /.test(x) ? 'to' : 'note', join: k > 0 })),
        ...(sequence ? [{ text: sequence, kind: 'small' as const }] : []),
        ...items.flatMap((it): RedBlock[] => [{ text: whatOf(it), kind: 'head' }, { text: redDay(it), kind: 'day' }, { text: redText(it), kind: 'body', flow: true }, ...(redText(it, 'hui') ? [{ text: redText(it, 'hui'), kind: 'body' as const, flow: true }] : []), ...(redText(it, 'more') ? [{ text: redText(it, 'more'), kind: 'body' as const, flow: true }] : []), { text: sayLite(cnNums(chongNamed(it))), kind: 'small', flow: true }]),
        ...(redQi.length ? [{ text: QI, kind: 'head' as const }, ...redQi.map((x, k): RedBlock => ({ text: x, kind: 'body', join: k > 0 }))] : []),
        // 落款同单子：哪天择的、馆号、择日师、盖章处接成一栏靠下，馆址电话一栏（家用版没有择日师、盖章处）
        { text: verNote, kind: 'small', end: !home, line: true },
        ...(!home && v.office ? [{ text: v.office, kind: 'head' as const, end: true, join: true }] : []),
        ...(!home ? [{ text: `择日师：${v.master}`, kind: 'body' as const, end: true, join: true }, { text: '印', kind: 'seal' as const, end: true, join: true }] : []),
        ...(v.addr || v.phone ? [{ text: [v.addr && `馆址：${cnNums(v.addr)}`, v.phone && `电话：${v.phone}`].filter(Boolean).join('　'), kind: 'note' as const, end: !home }] : []),
        { text: cnNums(basis), kind: 'small' },
      ];
      // 第六轮 G-25：勾了「不印红底」的，图片也是白底
      shareRedSheet(blocks, fileName, mourn || noBg ? '#fff' : undefined, say);
      return;
    }
    const said = (xs: string[]) => xs.filter(Boolean).map(sayLite);
    shareSheetImage({
      office: v.office, title, to: metas.filter((x) => /^致 /.test(x)).join(''), meta: [metas.filter((x) => !/^致 /.test(x)).join('　'), sequence, fenjinText].filter(Boolean), day: running,
      items: items.map((it) => ({ what: whatOf(it), day: dateText(it.date), hour: hourCell(it), rows: [
        ...(l2 ? lunarRows(it).reduce<[string, string[]][]>((a, [k, x]) => { if (k) a.push([k, said([x])]); else a[a.length - 1][1].push(...said([x])); return a; }, [['农历', said([it.judged ? `${it.judged.lunarLabel}（${it.judged.ganzhi}日）` : ''])]])
          : [['农历', said([it.judged ? `${it.judged.lunarLabel}（${it.judged.ganzhi}日）` : '', ...zhuOf(it), ...dayOf(it)])] as [string, string[]]]),
        ['理由', [...said([...whyOf(it).filter((x) => !l2 || !isHeed(x)), it.buyi ? buyiOf(it) : '']).map((x, _k, xs) => (l2 && xs.length > 1 ? `· ${x}` : x)), ...(it.note ? [`${noteName(home)}：${it.note}`] : [])]],
        ...(l2 ? whyOf(it).filter(isHeed).map((x): [string, string[]] => ['留意', said([x.slice(3)])]) : []),
      ] })),
      more: qiDays.length ? [QI, ...qiDays] : undefined,
      // 家用版不印择日师、盖章处（第四轮 G-05）
      master: home ? '' : `择日师：${v.master}`, shop, seal: !home, basis,
    }, fileName, mourn, say);
  };
  // 「发给客人」（N39）：写好的话先复制好（要在点的那一下里复制，iPhone 才许），再出单子图；微信不收连图带字一起发的，图发过去再粘贴
  const [told, setTold] = useState('');
  // 第三轮 4：只比整页多出一点的横排单，打印时收一点行距就少印一页（printFit.ts）。单子上的字变了就重量一次；量不了不收
  const sheetEl = useRef<HTMLElement>(null), fitSeq = useRef(0), fitFor = useRef('');
  useEffect(() => {
    const el = sheetEl.current, sig = el ? `${kind}\n${el.textContent}` : '';
    if (sig === fitFor.current || (fit === 'long' && fitFor.current.startsWith(`${kind}\n`)) /* 已经分成两张的不再量半张 */) return;
    fitFor.current = sig; const mine = ++fitSeq.current; setFit('');
    if (el?.offsetHeight /* 没有版面的地方（竖排、测试里）不量 */) void measurePrint(el).then(([a, b, k]) => { el.style.setProperty('--ps-k', String(k)); return kind === 'client' ? clientFit(a, b) : shouldTighten(a, b) ? 'tight' : 'asis'; }, () => 'asis' as const).then((t) => { if (fitSeq.current === mine) setFit(t); });
  });
  const send = async () => { const say = await copySay(sheetWords(c.type, { client: v.client, items }, ymd(new Date()), { shop: home && isShop(c.type) ? v.office.trim() : '', was: old ? undefined : draft.finals.filter((x) => x.version < v.version).at(-1) }), '话已复制好，图发过去再粘贴'); setTold(say); saveImage(say); };
  const cols = <colgroup><col className="ps-w-lunar" /><col className="ps-w-hour" /><col /></colgroup>;
  // 竖排里的数字改汉字（第四轮 G-15）
  const r = red ? cnNums : (s: string) => s;
  return (
    <div className={`print-wrap pro-print${letterPaper() ? ' is-letter' : ''}`} ref={wrap} onCopy={(e) => { const t = window.getSelection()?.toString() ?? ''; if (t.includes('⁠')) { e.clipboardData.setData('text/plain', t.replace(/⁠/g, '')); e.preventDefault(); } } /* 第八轮 U11（x12）：竖排单为不拆列插的 U+2060，复制时去掉 */}>
      <div className="print-tools no-print">
        <button type="button" onClick={onClose}>‹ 返回</button>
        {stale}
        {old && <p className="pro-warn" role="note">{tidy(`这是第 ${v.version} 版，已经改过了，最新的是第 ${newest} 版。`)}{onNewest && <button type="button" className="dj-inline" onClick={onNewest}>{`看第 ${newest} 版 ›`}</button>}</p>}
        {sample ? <p className="pro-why" role="note">{tidy('这是样单，人名、日子都是虚构的。你自己的单子定稿后就是这个样子，可以打印、存成图片。')}</p> : <>{kind === 'client' && <button type="button" className="is-send" onClick={() => void send()}>{home ? (isShop(c.type) ? '发给店里的人' : '发给家人') : old ? `发第 ${v.version} 版给客户` : '发给客户'}</button>}<PrintButton disabled={red && tight}>打印或保存</PrintButton></>}
        {/* 设计复审 g3：按钮只写「存成图片」（原来括号一长串在手机上折三行），发微信、WhatsApp 写在下面说明里 */}
        {kind === 'client' && !sample && <button type="button" onClick={() => saveImage()}>存成图片</button>}
        {told && <span role="status">{tidyUser(told)}</span>}
        {kind === 'client' && (
          <label className="ps-style">
            <input type="checkbox" checked={red} onChange={(e) => onStyle(e.target.checked)} />
            {sheetLabel}
          </label>
        )}
        {red && !mourn && (
          <label className="ps-style">
            <input type="checkbox" checked={noBg} onChange={(e) => setNoBg(e.target.checked)} />
            不印红底
          </label>
        )}
        {red && window.innerWidth < 700 /* 平板整页已和放大一样大（盲审五 w35m-7） */ && <button type="button" className="ps-zoom" aria-pressed={zoom} onClick={() => { setZoom(!zoom); if (!zoom) requestAnimationFrame(() => wrap.current?.querySelector('.ps-paper')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })); /* 小屏上单子在屏外，点了像没反应（盲审七 y43m-4） */ }}>{zoom ? '查看整页' : '放大阅读'}</button>}
        {!sample && <span>{red ? tidy(`${window.innerWidth >= 700 ? '' : zoom ? '左右滑着看，点一下单子看整页。' : '点一下单子放大看字。'}打出来是${two ? '两张' : '一张'} A4${hasNativeBridge() ? '' : '，打印时边距选「无」'}。${mourn ? '' : '印在红纸上，或想省墨，勾「不印红底」。'}`) : <><span className="ps-phone">手机上按屏宽排开，</span><span className="alm-nw">{cut ? '内容多，打出来是两张 A4。' : kind === 'client' && fit !== 'long' ? '打出来是一张 A4。' : '打印用 A4 纸。'}</span></>}</span>}
        {moved}
        {/* 第三十三批 4：没印的几条收起来，单子自己先露面 */}
        {unsaidRows.length > 0 && <details className="alm-more ps-unsaid"><summary>{tidy(`有几样没印在单子上，${home ? (isShop(c.type) ? '店里人' : '家里人') : '客户'}问起时心里有数`)}</summary><ul>{unsaidRows.map(([l, xs]) => <li key={l}>{tidy(`${l}：${xs.join('；')}`)}</li>)}</ul><p>{tidy(`完整的看「${home ? '核对单' : '师傅核对单'}」。`)}</p></details>}
        {red && two && !tight && <span className="pro-warn" role="note">内容多，竖排分成两页印；想印成一页的，删短{noteName(home)}、{home ? '单子上的' : '客户单'}理由。</span>}
        {red && tight && <span className="pro-warn" role="alert">内容太多，竖排两页也放不下：请删短{noteName(home)}、{home ? '单子上的' : '客户单'}理由，或改用横排。</span>}
      </div>
      {red ? (
        // 竖排红单（第三轮 G-32）：从右往左读；公历日期写汉字；馆址、电话、盖章处在最左
        <div className={zoom ? 'ps-paper is-zoomed' : 'ps-paper'} onClick={() => { if (window.innerWidth < 700 && !window.getSelection()?.toString()) setZoom(!zoom); }}>
          {[0, ...(two ? [1] : [])].map((pg) => (
            <article key={pg} className={`print-sheet ps-red${noBg || mourn ? ' is-nobg' : ''}${mourn ? ' is-mourn' : ''}`} aria-label={two ? `客户日课表 第${pg + 1}页` : '客户日课表'}>
              <div className="ps-red-body" ref={pg ? body2 : body}>
                {pg === 0 ? <h1>{title}{home && v.office && <>{' '}<span className="ps-office">{tidyUser(v.office)}</span></>}</h1> : <h1 className="ps-red-cont">{title}（续）</h1>}
                {pg === 0 && meta && <p className="ps-red-meta">{metas.map((x, k) => <Fragment key={x}>{k ? '　' : ''}{/^致 /.test(x) ? <b className="ps-to">{tidyUser(r(x))}</b> : tidyUser(r(x))}</Fragment>)}</p>}
                {pg === 0 && sequence && <p className="ps-small">{tidy(sequence)}</p>}
                {two && <p className="ps-small">{tidy([pg ? '第二页' : '第一页', "　", verNote])}</p>}
                {pg === 0 && fenjinLine}
                {(two ? (pg ? items.slice(half) : items.slice(0, half)) : items).map((it) => (
                  <section key={it.itemId} className="ps-red-item">
                    <h2>{whatOf(it) /* 补做2（m2-B2）：和横排客户单同一叫法 */}</h2>
                    {/* 第四轮 G-40：台湾习惯印民国年；年干支在年月日里。第五轮 G-43：一项的几样接着排，一栏写满再换栏；第六轮 G-15：括号、数字不拆栏 */}
                    <p><b className="ps-red-day">{tidyUser(nobr(redDay(it)))}</b>{'　'}{tidyUser(nobr(redText(it)))}{redText(it, 'hui') && <><br />{tidyUser(nobr(redText(it, 'hui')))}</>}{redText(it, 'more') ? <><br />{tidyUser(nobr(redText(it, 'more')))}</> : null}{'　'}<small className="ps-red-chong">{tidyUser(nobr(sayLite(cnNums(chongNamed(it)))))}</small></p>
                  </section>
                ))}
                {(!two || pg === 1) && redQi.length > 0 && (
                  <section className="ps-red-item">
                    <h2>{QI}</h2>
                    <p>{redQi.map((x, k) => <Fragment key={x}>{k ? '　' : ''}<span className="ps-nb">{tidyUser(x)}</span></Fragment>)}</p>
                  </section>
                )}
                {(!two || pg === 1) && (
                  // 设计复审 g3：家用版没填馆号、电话时没有落款，不推到最左、不画分隔线，日期和依据接在正文后
                  <footer className={home && !v.addr && !v.phone ? 'is-bare' : undefined}>
                    {/* 家用版不印择日师、盖章处（第四轮 G-05） */}
                    <p className={home ? 'ps-small' : 'ps-by'}><small>{tidy(verNote)}</small>{!home && v.office && <>　<b className="ps-office">{tidyUser(v.office)}</b></>}{!home && <>　择日师：{tidyUser(v.master)}<span className="ps-seal" role="img" aria-label="盖章处">印</span></>}</p>
                    {/* 第五轮 G-34、G-12：电话保留阿拉伯数字，整串横躺（竖排里的英文数字通例），不再一字一行 */}
                    {(v.addr || v.phone) && <p className="ps-shop">{v.addr && <span className="ps-address">馆址：{r(v.addr)}</span>}{v.addr && v.phone && '　'}{v.phone && <>电话：<span className="ps-lat">{v.phone.length <= 24 ? endR(v.phone) : v.phone}</span></>}</p>}
                    <p className="ps-small">{tidy(nobr(r(follow(basis))))}</p>
                  </footer>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (cut ? [items.slice(0, half), items.slice(half)] : [items]).map((part, pg) => { const last = !cut || pg === 1; return (
      <article key={`${cut}-${pg}`} className={`print-sheet${kind === 'master' ? ' ps-check' : ` ps-client ps-card${home ? ' ps-home' : ''}${cut ? ' ps-split' : fit === 'long' ? ' ps-long' : ''}`}${mourn ? ' ps-mourn' : ''}${many ? ' ps-many' : ''}${items.length <= 2 && fit !== 'tight' ? ` ps-big${items.length === 1 ? ' ps-one' : ''}` : ''}${fit === 'tight' ? ' ps-tight' : ''}`} ref={sheetEl} data-fit={fit || undefined} aria-label={kind === 'client' ? `客户日课表${cut ? ` 第${pg + 1}页` : ''}` : '师傅核对单'}>
        <header>
          <p className="ps-office">{v.office.split(/([总總分]店)/).map((x, k) => (k % 2 ? <span key={k} className="alm-nw">{x}</span> : <Fragment key={k}>{tidyUser(x)}</Fragment>)) /* 长馆号折行也不拆「总店」 */}</p>
          <h1><span className="alm-nw">{title}{pg ? '（续）' : ''}</span>{kind === 'master' && <><wbr /><span className="alm-nw">（核对单）</span></>}</h1>
          {/* 第三十三批 4：「致某某」自己一行，后面一块一块排，折行只在块与块之间（原来「新郎属狗（戊戌年／生）」折在括号里） */}
          {meta && <p className="ps-meta ps-parts">{metas.map((x) => (kind === 'master' ? x.replace(/^致 /, home ? '写给：' : '客户：') : x) /* 核对单自己看，不写「致」（s08m-11） */).map((x, k) => <Fragment key={x}>{k ? (kind === 'client' && /^致 /.test(metas[k - 1]) ? ' ' : '　') : ''}<span className={/^致 /.test(x) ? 'ps-to' : undefined}>{/^致 /.test(x) ? tidyUserWords(x) : tidyUser(x)}</span></Fragment>)}</p>}
          {cut && <p className="ps-meta">{tidy(`第 ${pg + 1} 页，共 2 页`)}</p>}
          {sequence && <p className="ps-meta"><Bits>{sequence}</Bits></p>}
          {fenjinLine}
        </header>
        <table className="ps-table">
          {kind === 'master' ? cols : <colgroup><col className="ps-c-ev" /><col className="ps-c-day" /><col className="ps-c-lunar" /><col /><col /></colgroup>}
          <thead>
            {/* 表头在每一页重复：哪张单、给谁的、委托号与版次都在这一行，第二页单独拿着也认得出（馆号在抬头，署名在末尾，各印一次）。 */}
            {kind === 'master' && <tr className="ps-running">
              {/* 单子名、致谁只给打印时的续页看：屏幕上紧挨着抬头，再说一遍像多出来的 */}
              <td colSpan={3}><span className="ps-again">{tidyUserWords([`${title}（核对单）`, metas.find((x) => /^致 /.test(x))?.replace(/^致 /, home ? '写给：' : '客户：')].filter(Boolean).join('　'))}{'　'}</span>{running.split('　').map((x, k) => <Fragment key={x}>{k > 0 && '　'}<span className="alm-nw">{x}</span></Fragment>)}</td>
            </tr>}
            <tr>
              {kind === 'client' && <><th>用事</th><th>公历</th></> /* 核对单写在每件自己的抬头里 */}
              <th>{kind === 'client' ? '农历' : '日子'}</th>
              <th className="ps-hour">时辰</th>
              <th>{tidy(kind === 'client' ? '简要理由' : home ? '依据与所忌（老书里的名目，有的听着吓人，只作提醒，不是说会出事）' : '依据与所忌')}</th>
            </tr>
          </thead>
          {(() => {
            let kept: ReactNode = null, head: ReactNode = null;
            const main = part.map((it) => {
              const j = it.judged;
              const xz = j?.zonghe?.xz;
              const grave = it.itemId === 'anzang';
              const shan = (grave ? ('fen' in v ? v.fen : v.shan) : v.shan)?.shan;
              // 第六轮 G-31：以女主人为主的，入宅等几项服务器的事主是女主人，称呼跟着换
              const pl = { type: c.type, grave, shan, date: it.date, owners: ownersOf(cpl, it.itemId, swapItem(c.type, v.nvLead, it.itemId) && !!v.zhuGz && !!v.nvGz) };
              const placeName = shan ? placeXz('房子朝向', { type: c.type, grave, shan }) : '';
              // 第六轮回归新发现 2：嫁娶已写「太岁冲新娘，降一等」的，《选择求真》那句不再重说（同候选卡）
              const cau = j ? sortCautions(j.cautions.filter(shown).filter((x) => !tsCauDup(x, j)), (grave || c.type === 'sangshi') && v.wangRole !== '主祭' && !!v.wangGz, c.type === 'marriage' ? '新娘' : '女主人') : { main: [], minnan: [] };
              const bigDe = j?.zonghe ? plainZonghe(j.zonghe).good.filter((g) => g.startsWith('这天逢')).join('') : '';
              // 《玉匣记》自己的等级说清是它单看的（第四轮 G-37）；大利月不当理由（G-12）；吉神已在综合里说过的不重复（G-48）
              const yxj = j && j.level !== '忌' ? j.reasons.filter((x) => !isDaliyue(x)).map((x) => upOff(c.type === 'marriage' ? unBuild(plainYxj(x)) : plainYxj(x), KE_TYPES[c.type].items.find((y) => y.id === it.itemId)?.ruleEvent ?? undefined).replace(/，([^，]*?)(上吉|次吉)$/, '（《玉匣记》单看：$1$2）')) /* 第六轮 F-46：核对单婚嫁也去掉「三年内升官」 */.filter((x) => { const mm = /^这天有([^，；（]+)/.exec(x); return !(mm && mm[1].split('、').every((n) => bigDe.includes(n))); }) : [];
              const lines = flatKids(<>
                  {/* 「师傅自定」只印在核对单上（第四轮 G-06） */}
                  {kind === 'master' && it.dateSource === '师傅自定' && <p>{tidy(home ? '自定' : '师傅自定')}</p>}
                  {kind === 'client' ? (
                    // 第三十批 7-13：师傅自己写的理由只过 sayLite，不换称呼（写「男方女方都说好」，横排单印成「新郎新娘」，竖排和图上却照原样）
                    whyOf(it).map((x, _k, all) => { const xs = all.filter((y) => !isHeed(y)); return l2 && isHeed(x) ? <p key={x} className="ps-row"><span className="ps-k">留意<i>：</i></span>{tidy(x.slice(3))}</p> /* 不混在理由里（盲审五 w35m-10） */ : <p key={x} className={l2 && xs.length > 1 ? 'ps-li ps-tuck' : undefined}>{l2 && xs.length > 1 && <><i>{'· '}</i></>}{reasonsOf(it).includes(x) ? tidyUser(sayLite(x)) : tidy(x)}</p>; })
                  ) : (
                    j && (
                      <>
                        <p>{tidy(liChengfu(c, it.itemId) ? '照礼办，不挑日子；下面是吉日表的说法，只供查考' /* 第十轮 p19-2 */ : [levelText(j), "，", j.jianchu, "日"])}</p>
                        {j.zonghe && <p>{tidy(votesOf(j).replace(/(\d) 部古书都说可以/, '$1 部古书的宜忌表都说可以') /* 下面另列旧例点名忌的，不接着说「都」（盲审五 w35m-2） */)}</p>}
                        {/* 1.31.0（D-0027 第 5 条）：定了时辰的，四柱之间互冲互刑只印在核对单；通读 A183：从窄的农历栏挪到这一栏 */}
                        {siZhuClash(it.date, normHour(it.hour), !it.zhu) && <p>{tidy(siZhuClash(it.date, normHour(it.hour), !it.zhu))}</p>}
                        {(() => {
                          const who = chongWho(cpl, it.itemId, j.ganzhi);
                          const zh = pzOf(j);
                          const heedOf = (xs: string[]) => xs.map(heidaoFor(j, genericHei(j))).map((x) => homeSay(doorSay(bjLocal(swapZhu(x, !!v.nvLead && swapItem(c.type, v.nvLead, it.itemId) && !!v.zhuGz && !!v.nvGz), it.date, zone), grave ? undefined : v.shan?.shan, isShop(c.type)), home).replace(/^.*(?:[寅辰]日).*$/, (y) => (c.type === 'sangshi' ? yinDay(y, KE_TYPES.sangshi.items.find((k) => k.id === it.itemId)!) : y)) /* 成服、出殡栏里不说「下葬当天」（s10m-16） */.replace(/（填了过世的人的生日会自动算进去）/g, '') /* 第八轮二轮 pro#11：单子上不印操作说明 */).map((x) => yearWord(x, it.date))
                            // 补做2（m3-T5）：「属马的子女当天留意」点名家里属马的人
                            // 第九轮回归 m3-T5：上面「这天冲主祭的人（属X）…属X的子女当天留意」已说了孝子，这一句只留过世的人那半句（同 zangChongSay）
                            // 第九轮二遍回归 m3-T5、n3-RT3：没填过世的人，不印「过世的人属×的…」假设句；上面已说冲主祭、孝子的，孝子那半句也不再说
                            .map((x) => ((grave || c.type === 'sangshi') && !((grave || c.type === 'sangshi') && v.wangRole !== '主祭' && !!v.wangGz) ? deadKnownSay(x) : x))
                            .filter((x) => !((xz?.notes ?? []).some((n) => /冲祭主本命/.test(n)) && /^这天冲属.的人：属.的子女当天留意(?:即可)?$/.test(x)))
                            // 第十轮 v12-B3：室内装修不破土，动土、建屋的忌不列
                            .filter((x) => !(KE_TYPES[c.type]?.items.find((y) => y.id === it.itemId)?.ruleEvent === 'zhuangxiu' && NOT_INDOOR.test(x)))
                            .map((x) => ((xz?.notes ?? []).some((n) => /冲祭主本命/.test(n)) ? x.replace(/^(这天冲属.的人：过世的人属.的，(?:安葬|出殡)(?:降一等|差一些)[^；]*)；属.的子女当天留意即可$/, '$1') : x))
                            .map((x) => x.replace(/(属(.)的子女当天留意(?:即可)?)$/, (all, _t: string, a: string) => ((ns) => (ns.length ? `${all}（家里属${a}的：${ns.join('、')}）` : all))(chongFamilyOf(famFor(c, KE_TYPES[c.type]?.items.find((y) => y.id === it.itemId)?.ruleEvent), j.ganzhi).map((f) => f.replace(/^家里的/, '').replace(/（属.）$/, '')))));
                          const heed = heedOf(cau.main), oldHeed = new Set(heedOf(cau.main.filter(isOldSay)));
                          const heiM = heed.some((x) => x.startsWith('按通用说法是黑道日，「'));
                          const loreLine = home ? zxPlain([...(xz?.notes ?? []).map((x) => proXz(x, pl)), ...heed], (grave ? '坟' : isShop(c.type) ? '店' : '房子')) : ''; // 第九轮 J6：家用版坐山老讲究合成一句
                          // 第六轮 G-44：婚嫁的纳采、安床，太岁冲新人只提醒，写明嫁娶那一项另降一等
                          const notes = xz ? nv60Notes(mergeNotes(xz.notes.filter((x) => !tsDup(x, j) && !(/^坐向没定兼向/.test(x) && ((grave ? v.fen ?? v.shan : v.shan)?.jian ?? '') === ZHENG_XIANG)).map((x) => homeSay(proXz(x, pl), home)), it.itemId), c.type === 'marriage' ? '新娘' : '女主人', pl.owners?.事主).map((x) => (c.type === 'marriage' && it.itemId !== 'jiaqu' && /太岁\S*冲/.test(x) ? tsWed(x) : homeSay(x, home))).map((x) => (c.zhuName?.trim() && !/^(主祭|亡者|我|你)$/.test(c.zhuName.trim()) ? x.replace(/冲主祭的人（属/, `冲主祭的${c.zhuName.trim()}（属`) : x) /* 第九轮回归 m3-T5：点名 */) : [];
                          // 第六轮回归新发现 1、A-05、A-26：不主事的人（以女主人为主时的男主人）被冲只作提醒，不打 ✕，「已查」也不再说他「没有冲」
                          // 第八轮 K13-1（k1-B9）：以女主人为主时男主人不主事，被冲同卡片、客户单「留意即可」，不打 ✕
                          // 第八轮二轮 pro#7（K13-1、R5-3）：同候选卡 chongHead 的判法——不是婚嫁、这天是好日子、服务器没为冲这一位否决或降等的，卡上「留意即可」，这里也不打 ✕
                          const hardChong = (w: string) => !!xz && [...xz.veto, ...xz.minor].some((x) => { const t = proXz(x, pl); return /冲/.test(t) && t.includes(w.split('（')[0]); });
                          const softChong = (w: string) => c.type !== 'marriage' && isGood(j) && !(grave && chongWang(j)) && !(xz?.minor ?? []).some((x) => CHONG_DOWN_RE.test(x)) && !hardChong(w);
                          const minorWho = who.filter((w) => notes.some((n) => n.includes(`冲${w}`) && /不主事/.test(n)) || (!!v.nvLead && isZhai(c.type) && w.startsWith(`${zhuName}（`)) || softChong(w));
                          const softSaid = (w: string) => notes.some((n) => n.includes(w.split('（')[0]) && /冲/.test(n));
                          const ckOn = !!xz && !xz.veto.length && !xz.minor.length, xzHit = xz ? [...xz.veto, ...xz.minor] : [];
                          // 第六轮 G-40：冲这位、又和这位出生年天克地冲的，合成一条
                          const vetoes = xz ? xz.veto.map((x) => proXz(x, pl)) : [];
                          const gzOfWho = Object.fromEntries(peopleOf(cpl, it.itemId).map(([w, g]) => [w, g]));
                          const zheng = (w: string) => vetoes.find((x) => x.includes(`和${w.split('（')[0]}的出生年正面相冲`));
                          // fix16 C1-06：同一人既六合又相破的，同候选卡合成一句（heXing），不再「· 既六合又相破」「✓ 生肖六合」各说一遍
                          const xphHx = (() => { const rule = KE_TYPES[c.type].items.find((y) => y.id === it.itemId)?.ruleEvent; return heXing((xz?.good ?? []).map((x) => proXz(x, pl)), rule === 'anzang' ? [] : xphOf(cpl, it.itemId, rule, j.ganzhi[1], j.zonghe?.xz?.good)); })();
                          const lines: [string, string][] = [
                            ...who.filter((w) => !minorWho.includes(w)).map((w): [string, string] => ['✕', zheng(w) ? `这天冲${w.split('（')[0]}（${gzOfWho[w.split('（')[0]]?.replace('?', '') ?? ''}年生，正冲），古书说最要避开` : `这天冲${w}`]),
                            ...who.filter((w) => minorWho.includes(w) && !softSaid(w)).map((w): [string, string] => ['·', `这天冲${w}，留意即可`]),
                            // 第五轮 G-16：冲到家里其他人，只提醒（D-0023 第 5 点：只作提醒）
                            ...chongFamilyOf(famFor(c, KE_TYPES[c.type].items.find((y) => y.id === it.itemId)?.ruleEvent), j.ganzhi).map((w): [string, string] => ['·', `这天冲${shuOf(w)}，留意即可`]),
                            // 第六轮 A-12：候选卡标了相刑、相破、相害的，核对单也印（葬事不看）
                            ...((xs) => (xs.length ? [['·', xphLine(xs)] as [string, string]] : []))(notes.some((x) => /^三刑：/.test(x)) ? xphHx.xph.filter((x) => !/^和(亡者|过世的人)\S*相刑/.test(x)) : xphHx.xph) /* 相刑下面「三刑」那条写得全，不说两遍（盲审六 x35m-15） */,
                            ...(tsWarn(it) ? [['·', tsWarn(it)] as [string, string]] : []),
                            ...(j && pregnantOn(!!c.pregnant, it.date, c.due) && youshenPreg(j.ganzhi, it.itemId) ? [['·', youshenPreg(j.ganzhi, it.itemId)] as [string, string]] : []), // 第八轮 R4-1：安床日游神只给家有孕妇的（核对单）
                            // 第六轮 G-70、G-16
                            ...(dueNear(c, it.itemId, it.date) ? [['·', dueNear(c, it.itemId, it.date)] as [string, string]] : []),
                            ...(lateOf(it) ? [['✕', `${heed.find((x) => x.startsWith(lateOf(it))) ?? lateOf(it)}（时辰另择，或改挑别的日子）`] as [string, string]] : []), // 第十轮回归 g5（C2-22）：下面留意那句开头相同的并到这一行，不说两遍
                            ...(zt(it) ? [['·', zt(it)] as [string, string]] : []),
                            ...((s) => (s ? [['·', s] as [string, string]] : []))(sanniangSay(j.lunarLabel, KE_TYPES[c.type].items.find((y) => y.id === it.itemId)?.ruleEvent).replace(/。$/, '')), // N40-14：客户单上方说「逢三娘煞…完整的看核对单」，核对单要有
                            ...(huibi(it) ? [['·', huibi(it)] as [string, string]] : []),
                            // 1.30.0（ZHENGLI 16B-41、16C-05）：安后土吉凶方、大小月建，只印核对单
                            ...(jianHit(it) ? [['·', `${jianHit(it)}，没有算进等级，用不用请斟酌`] as [string, string]] : []),
                            ...(it.judged?.ziliao ?? []).map((x): [string, string] => (/^《永吉通书》\S+列入$/.test(x) ? ['✓', x] : ['·', `资料：${x}`])),
                            ...yxj.map((x): [string, string] => ['✓', x]),
                            // 综合评级的其他依据与坐山、主命（第三轮 u2 #7、m2 #5：否决、降等、已查项都印）；第五轮 G-82：冲新人已在上面打 ✕ 的不再重复
                            ...(zh ? zh.lines.filter((l) => !suDup(l, j) && !(lateOf(it) && /^(这件事的时段里|交节当天)没有能用的时辰/.test(l)) /* fix16 C2-22：上面「✕ 只有……以后能用」已说 */ && !who.some((w) => l.includes(`冲${w.split('（')[0]}的生肖`)) && !(heiM && isHeiLine(l)) && !(yxjMonthOnly(j) && HUN_MONTH_RE.test(l))).map((l): [string, string] => (suClash(l, j) ? ['·', `${l}（这是一般的说法，对${it.label}不算）`] /* 第七轮 N4（y2）：同候选卡，不再和歌诀的「✕ 不吉」同列成「✓ 吉利」 */ : [zh.good.includes(l) ? '✓' : '·', isGood(j) ? heidaoOk(l, it.label) : l])) : []),
                            // 第七轮 k12：朝向整年的讲究（岁破、三煞、阴府……）同候选卡合成一句，不逐条列；「年克山家」「阴府太岁」那句提醒只说碰上的
                            ...(xz && yearXzLine([...xz.veto, ...xz.minor], grave ? '坟' : c.type === 'marriage' ? '' : isShop(c.type) ? '店' : '房子', it.itemId === 'anmen') ? [[xz.veto.some((x) => /今年逢/.test(x)) ? '✕' : '·', `${yearXzLine([...xz.veto, ...xz.minor], grave ? '坟' : c.type === 'marriage' ? '' : isShop(c.type) ? '店' : '房子', it.itemId === 'anmen')}（${xz.veto.some((x) => /今年逢/.test(x)) ? '不宜' : '降一等'}）`] as [string, string]] : []),
                            ...vetoes.filter((x, k) => !who.some((w) => zheng(w) === x) && !/今年逢/.test(xz!.veto[k])).map((x): [string, string] => ['✕', `${x}（不宜）`]),
                            ...(xz ? xz.minor.filter((x) => !YEAR_XZ.test(x)).map((x): [string, string] => ['·', joinParen(proXz(x, pl).replace(/（小有不利）/, ''), '（降一等）') /* 第九轮回归 N9：不两个括号连着 */]) : []),
                            ...(xz ? xz.good.map((x, k, all): [string, string] => ['✓', joinParen(xphHx.good[k] ?? proXz(x, pl), k === all.length - 1 ? homeTail(xzGoodTail(j), home) : '')]) : []), // 第七轮 N4：同候选卡
                            ...notes.filter((x) => !(home && LORE.test(x))).map((x) => softYearNote(x, [...(xz?.veto ?? []), ...(xz?.minor ?? [])])).filter(Boolean).map((x): [string, string] => l2 && /《铅弹子》说(?:是)?好|所喜|大吉/.test(x) ? ['✓', x] /* 好的不和不利的混在一串圆点里（盲审六 x09m-12） */ : ['·', `${/^(按[《新]|这天对|\S时别用)/.test(x) ? '' : '提醒：'}${x}`]),
                            ...(loreLine ? [['·', `提醒：${loreLine}`] as [string, string]] : []),
                            ['', '\u0000ck'],
                            ...[...heed.filter((x) => !(lateOf(it) && x.startsWith(lateOf(it))) && !(home && LORE.test(x))), ...cau.minnan].filter((x) => !(huibi(it) && /^老规矩：/.test(x)) /* 第十轮 p19-11：上面「当天回避」已写出是哪几种人 */).map((x): [string, string] => [/用这样的日子好$|「监造二十二吉日」里$/.test(x) ? '✓' /* 好话不混在要留心的里头（第七轮 y35f-14） */ : '·', x]),
                            ...(j.cautions.some((x) => x.startsWith(DALI)) ? [['·', DALIYUE_NOTE.replace('这里', '本单')] as [string, string]] : []),
                            // 第七轮 C13（x5）：月忌、杨公忌对这件事不算忌（上面已写「不算忌」）的，不再打 ✕ 说「诸事不宜」
                            // 第七轮 N11（y1）：只因行嫁月降等的（《玉匣记》名单里有这天），同候选卡合成一句「已降一等」，不打 ✕ 和上吉打架
                            ...(yxjMonthOnly(j) ? [['·', yxjMonthLine(j.ji.map(plainYxj))] as [string, string]] : j.ji.filter((x) => !softJi(j, x)).map((x): [string, string] => ['✕', plainYxj(x)])),
                          ];
                          // 第五轮 G-77：不是吉日的，不利的（✕）放在前面
                          // 第六轮回归 G-40、新发现 2：同一件事（冲、刑、太岁冲同一人）只留最重的一条
                          const ck = ckOn && xz ? checked(it, xz.cls, placeName, notes, false, minorWho.map((w) => w.split('（')[0]), lines.map(([, x]) => x)) : l2 ? checkedRest(it, xz?.cls ?? '', placeName, [...notes, ...xzHit]) : '';
                          const lines1 = lines.flatMap(([m, x]): [string, string][] => (x === '\u0000ck' ? (ck ? [['✓', ck]] : []) : [[m, x]]));
                          const kept0 = dedupeLines(c.type === 'marriage' ? lines1.map(([m, x]): [string, string] => [m, unBuild(x)]) : lines1);
                          const kept = sameTopic(kept0.flatMap(([m, x]) => oneSay([x], kept0.map(([, y]) => y).filter((y) => y !== x)).map((y): [string, string] => [m, y]))); // 第八轮二轮 pro#12：核对单同卡片
                          const order = isGood(j) ? kept : [...kept.filter(([m]) => m === '✕'), ...kept.filter(([m]) => m !== '✕')];
                          // 补做2（v15-T1）：「·」多的（婚嫁一天十几条），按书上点名忌、提醒、旧俗俗例分三组，轻重分开
                          // 2026-12-25：天吏那句忌的是上任、出远门、打官司，「宜向某方」「坐向专忌」说的是方位，太岁冲生肖说的是整年，都不是点名忌这件事
                          const cat = (x: string) => (/^寅日|寅不祭祀|不宜祭拜/.test(x) ? 1 : l2 && (oldHeed.has(x) || /多数地方不忌|别的地方不忌/.test(x)) ? 2 : l2 && /天吏|方位|宜向|坐向专忌|太岁\S*冲/.test(x) ? 1 : /旧俗|民间|俗例|习俗|闽台|闽南/.test(x) ? 2 : namesJi(x) ? 0 : 1);
                          // 「值疾」在后、「值疾的化解」在前，中间隔着好几条：化解那条挪到说值什么的后面（盲审三 t08m-10）
                          const cure = (xs: [string, string][]) => xs.flatMap((l): [string, string][] => { const zt0 = (x: string) => /安床周堂值「\S」/.exec(x)?.[0] ?? '', isCure = ([, x]: [string, string]) => /的化解/.test(x) && !!zt0(x), has = (x: [string, string]) => xs.some((y) => !isCure(y) && zt0(y[1]) === zt0(x[1])); return isCure(l) ? (has(l) ? [] : [l]) : zt0(l[1]) ? [l, ...xs.filter((y) => isCure(y) && zt0(y[1]) === zt0(l[1]))] : [l]; });
                          const dots = order.filter(([m]) => m === '·').sort(([, x], [, y]) => Number(/化解/.test(x)) - Number(/化解/.test(y))); // 先说逢什么，再说怎么化解（s08m-12）
                          const groups = [0, 1, 2].map((k) => dots.filter(([, x]) => cat(x) === k));
                          const grouped = (l2 ? dots.length > 0 : dots.length >= 6 && groups.filter((g) => g.length).length > 1) ? /* 新单子各件都分组写，不一件有小标题、一件没有（盲审四 v08m-4） */ [...order.filter(([m]) => m !== '·'), ...groups.flatMap((g, k): [string, string][] => (g.length ? [['§', ['另有旧例点名忌这件事', '提醒', '旧俗、俗例'][k]], ...(l2 ? g.map(([m, x]): [string, string] => [m, x.replace(/^提醒：/, '')]) : g)] : []))] : order;
                          return cure(grouped).map(([m, x]) => (m === '§' ? <p key={m + x} className="ps-grp"><b>{tidy(`${x}：`)}</b></p> : <p key={m + x} className={m ? (l2 ? 'ps-li ps-tuck' : 'ps-li') : undefined}>{m && <><i>{`${m} `}</i></>}{tidy(x)}</p>));
                        })()}
                      </>
                    )
                  )}
                  {it.buyi && <p>{tidy(buyiOf(it))}</p>}
                  {it.note && <p className="ps-note">{noteName(home)}：{tidyUser(it.note)}</p>}
              </>);
              const lastK = kind === 'client' ? '简要理由' : '依据与所忌'; // data-f 给样式认（data-k 是给人看的栏名，繁体时跟着换字）
              const row = (last: ReactNode, cls?: string) => (
              <tr key={it.itemId} className={cls}>
                <td data-k="用事" data-f="用事">{cutNw(follow(whatOf(it))) /* 第八轮 K14-6（m2-T5）：先整词转繁体再拆，横排竖排同一叫法；「嫁娶」「（迎亲）」各自不拆，窄栏里不剩「嫁」一个字 */}</td>
                <td data-k="公历" data-f="公历">{cutNw(dateLabel(it.date))}{dayNote(it.date) && <> <small className="ps-hol">{tidy(dayNote(it.date), 1)}</small></>}</td>
                <td data-k="农历" data-f="农历">
                  {j ? <><span className="ps-nw">{j.lunarLabel}</span><span className="ps-nw">（{j.ganzhi}日）</span></> : '—'}
                  {/* 四柱、冲煞（第三轮 u2、m2、n3）：时辰没定只写到日，叫「年月日」（第四轮 G-14） */}
                  {/* 每一柱整体不拆行（手机预览半栏窄，曾断成「壬／寅日」） */}
                  {/* 设计复审 g3：交节那天月柱后的「几时几分交某节以后为某月」原来夹在干支中间，把一行干支撑成两截；另起一行小字 */}
                  {l2 && kind === 'client' ? lunarRows(it).map(([k, x]) => <p key={k + x} className={k ? 'ps-row' : undefined}>{k && <span className="ps-k">{k}{k !== '冲' && <i>：</i>}</span>}{k === '四柱' || k === '干支' ? x.split(' ').map((y, n) => <Fragment key={n}>{n ? ' ' : ''}<span className="ps-nw">{y}</span></Fragment>) : k === '冲' ? cutAfter(x, '，').map((y) => <span key={y} className={`ps-part${y.length < 6 ? ' alm-nw' : ''}` /* 「煞北」两个字不拆 */}>{tidy(y)}</span>) : tidy(x)}</p>) : <>{(([pz, jn]) => <>
                    <p>{tidy(pz.split(' ').map((x, k) => <span key={k}>{k ? ' ' : ''}<span className="ps-nw">{x}</span></span>))}</p>
                    {jn && <p className="ps-sub">{tidy(jn)}</p>}
                  </>)(zhuOf(it))}
                  {(kind === 'client' ? dayOf(it) : [chongLine(it.date), jieText(it.date) && bjLocal(jieText(it.date), it.date, zone)].filter(Boolean)).map((x) => <p key={x}>{tidy(x)}</p>)}</>}
                </td>
                <td data-k="时辰" data-f="时辰">
                  {((t, [, t1, t2] = /^(.+?)，(宜取[^）]+)）$/.exec(t) ?? []) => (kind === 'client' && t1 ? <>{endR(`${t1}）`)}<br /><small>{t2}</small></> /* 不折在括号中间（盲审五 w35m-11） */ : kind === 'client' && t.length <= 16 ? endR(t) /* 靠右排：末尾的括号贴着边 */ : /（/.test(t) ? cutNw(t) : tidyUserWords(t) /* 师傅自己写的一句话：词不从中间折（「得怎｜么样」） */))(hourCell(it)) /* 第十一轮 r20-13、r27-11：逗号后也能换行，时辰列收窄；「这天 7–21 点的时辰都一般……」这类长句照常折行，不冲出表格 */ /* 「巳时」「（9–11 点）」各自不断，曾断成「（9–11／点）」 */}
                  {/* 第四轮 G-39：时辰的等级与原因（相害、相刑、交节前等）印在核对单上 */}
                  {kind === 'master' && it.hourNote && <p className="ps-small">{tidy(it.hourNote)}</p>}
                </td>
                <td data-k={lastK} data-f={lastK}>{last}</td>
              </tr>
              );
              // 核对单一件一张里层的表，抬头写哪件、哪天：打印时拦腰断开的，续页开头再印一遍（盲审五 w35m-4）
              head = <thead className="ps-head"><tr><th colSpan={3}>{cutNw(follow(whatOf(it)))}{'　'}{cutNw(dateLabel(it.date))}{dayNote(it.date) && <> <small className="ps-hol">{tidy(dayNote(it.date), 1)}</small></>}</th></tr></thead>;
              if (it !== part[part.length - 1] || !last) return kind === 'master' ? <tr key={it.itemId} className="ps-box"><td colSpan={3}><table className="ps-table ps-item">{cols}{head}<tbody>{row(lines)}</tbody></table></td></tr> : row(lines);
              const n = kind === 'master' ? tailCount(lines) : (it.note ?? '').length >= LONG_NOTE ? 1 : 0;
              kept = n ? <tr className="ps-tail"><td /><td /><td /><td /><td data-k={lastK} data-f={lastK}>{lines.slice(-n)}</td></tr> : row(lines);
              return n ? row(lines.slice(0, -n), 'ps-cut') : null;
            });
            if (!last) return <tbody>{main}</tbody>;
            const tail = (
                <tbody className="ps-keep">
                  {kept}
                  <tr className="ps-end">
                    <td colSpan={kind === 'master' ? 3 : 5}><div>{/* 这一层不参与算栏宽（pro.css），不然落款的长句会把各栏挤偏 */}
        {qiDays.length > 0 && <div className="ps-meta ps-qi"><p>{QI}</p><ul>{qiDays.map((x) => <li key={x}>{x}</li>)}</ul></div>}
        {kind === 'master' && warns.length > 0 && (
          <div className="ps-small">
            <p>{tidy("先后次序：")}</p>
            {warns.map((w) => <p key={w.text}>{tidy(["· ", w.text.replace(/（(\S\S)）：(这天)/, '（$1），$2') /* 一句不两个冒号（第七轮 y35f-27） */])}</p>)}
          </div>
        )}
        <footer>
          <div className="ps-sign">
            <div>
              {/* 家用版客户单不印择日师、盖章处；核对单写经办人（第四轮 G-05） */}
              {!v.home ? <p className="ps-by">择日师：{tidyUser(v.master)}{kind === 'client' && <span className="ps-line">签名</span>}</p> : kind === 'master' && v.master && <p>谁排的：{tidyUser(v.master)}</p>}
              {/* 第三十批 7-14：馆址、电话各成一块，电话号码不从中间折（「000-0000-000／0 转 1234」） */}
              {kind === 'client' && (v.addr || v.phone) && <p className="ps-small ps-address">{v.addr && <span>馆址：{tidyUser(v.addr)}</span>} {v.phone && <span>电话：{v.phone.split(/(?=（)/).map((x) => <span key={x} style={{ display: 'inline-block', marginLeft: x[0] === '（' ? '-.5em' : undefined }}>{x[0] === '（' ? x : tidyUser(x)}{x[0] !== '（' && v.phone!.includes('（') && <span className="zw zh" />}{/* 括号收掉的半格补在号码末尾：同一行不压号码，折下去顶到左边线 */}</span>)}</span>}</p>}
              {kind === 'client' && <p className="ps-date">{tidy(running)}</p>}
            </div>
            {kind === 'client' && !v.home && <span className="ps-seal" role="img" aria-label="盖章处">印</span>}
          </div>
          <p className="ps-small ps-basis">{tidyWords(basis)}</p>
          {note && kind === 'master' && <p className="ps-small">{tidy(note)}</p>}
        </footer>
                    </div></td>
                  </tr>
                </tbody>
            );
            return kind === 'master'
              ? <tbody>{main.slice(0, -1)}<tr className="ps-box"><td colSpan={3}><table className="ps-table ps-item">{cols}{head}<tbody>{main[main.length - 1]}</tbody>{tail}</table></td></tr></tbody>
              : <><tbody>{main}</tbody>{tail}</>;
          })()}
        </table>

      </article>
      ); })}
      {/* 2026-12-14 交互自查：放大阅读时整页很长，底下也给「返回」「查看整页」，不用翻回顶上 */}
      <div className="pro-print-end no-print">
        <button type="button" onClick={onClose}>‹ 返回</button>
        {sample && <button type="button" className="is-go" onClick={sample.go}>{sample.label}</button>}
        {red && zoom && <button type="button" className="ps-zoom" onClick={() => { setZoom(false); wrap.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }); }}>查看整页</button>}
      </div>
    </div>
  );
}

/** 坐山资料：两部通书照录，并列显示，不判吉凶（ZHENGLI R35）。 */
/** 坐山资料里整理时留下的话（页码、复核、存疑、校正记录）不给师傅看（第三轮 u2、m2：印着「KX PDF 385–386」）。 */
const INNER = /PDF|书页|影印|复核|校正|整理|首遍|第二遍/;
const cleanShan = (t: string) =>
  t
    .split('\n#')[0]
    .replace(/^(注|存疑)[：:\s]*/, '')
    .replace(/（[^（）]*(PDF|复核)[^（）]*）/g, '')
    .split('；')
    .filter((p) => !INNER.test(p))
    .join('；')
    .replace(/，?存疑照录/g, '，照录');

function ShanPanel({ state, title = '坐山资料', zheng = false }: { state: { data: AlmanacShanAnswer | null; error: unknown; key: string | null; retry?: () => void }; title?: string; zheng?: boolean }) {
  const d = state.data;
  if (!state.key) return zheng ? <section className="pro-card"><h3>{title}</h3><p className="alm-state">{tidy('选了不兼（正向）：通书的坐山表要定了兼哪一边才查得到，这里不列；候选日照二十四山算。')}</p></section> : null; // 没选坐山的不摆一张空卡，上面坐山那一格已经说了
  if (!d) return <section className="pro-card"><h3>{title}</h3><p className="alm-wait">{tidy(state.error ? <>{errText(state.error, '坐山资料')}{state.retry && <RetryBtn onClick={state.retry} />}</> : '正在调坐山资料…')}</p></section>;
  const y = d.yongji;
  const k = d.kezhe;
  const words = (s: string) => s.split(' ').map((w, i) => <Fragment key={i}>{i ? ' ' : ''}<span className="pro-word">{squeeze(w)}</span></Fragment>);
  const MON = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  const odd = Object.keys(y.shuzao).flatMap((m) => [['竖造', y.shuzao[m]], ['安葬', y.anzang[m]]].flatMap(([n, s]) => ((xs) => (xs.length ? [`${MON[Number(m)]}月${n}${xs.map((x) => `「${x}」`).join('')}`] : []))(notGanzhi(s ?? ''))));
  return (
    <section className="pro-card pro-shanpanel">
      <h3>{squeeze(`${title}：${shanText(d)}`)}</h3>
      <p>{tidy(`《永吉通书》说这个坐山${Object.entries(y.years).map(([gz, v]) => `${gz}年${v.grade ? `「${v.grade}」` : '没标好坏'}${((s) => (s ? `（你选的${d.jian.slice(0, 2)}：${s}）` : ''))(jianSha(v.sha, d.jian))}`).join('，')}。`)}</p>
      <p className="pro-why">{tidy(`挑日子看下面各项的等级就行，${d.jian ? `朝向按正${d.shan}山算在里面；${d.jian.slice(0, 2)}那一边只算了每个日子当年的三煞，逢本月三煞的只提醒，岁破、冲山没有算` : '朝向已经算在里面'}。下面是两部通书的原表，留着对照，不改等级。`)}</p>
      <div className="pro-scroll">
        <table className="pro-shantable">
          <thead><tr><th>年</th><th>{tidy("《永吉通书》卷八")}</th><th>{tidy("《剋择讲义》六十年吉凶神")}</th></tr></thead>
          <tbody>
            {Object.keys(y.years).map((gz) => (
              <tr key={gz}>
                <td>{tidy([gz, "年"])}</td>
                <td>{y.years[gz].grade ?? '（未标）'}{y.years[gz].sha.length > 0 && <>：{words(y.years[gz].sha.join(' '))}</>}</td>
                <td>{k.years[gz] ? words(k.years[gz].join(' ')) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
        {/* 第八轮二轮 pick#11（R9-4）：《永吉》标「利」又注「年剋」的年份，说清结论照年克山家算 */}
        {((gzs) => gzs.length > 0 && <p className="pro-why">{tidy(`${gzs.map((g) => `${g}年`).join('、')}《永吉》标「利」，同一格又注了「年剋」：候选日的好坏按几部书合看，年克山家照算，安葬不选这一年，竖造等动工的事差一些。`)}</p>)(Object.keys(y.years).filter((gz) => y.years[gz].grade === '利' && y.years[gz].sha.some((s) => /年[剋克]/.test(s))))}
        {/* 第三轮 J-20：卷八 24 山表通篇印「戊巳」，按《铅弹子》戊己都天推法逐年核过 714/720 格相合，是戊己煞，不是错字 */}
        {Object.values(y.years).some((v) => v.sha.some((s) => s.startsWith('戊巳'))) && <p className="pro-why">{tidy('表中「戊巳」是原书写法，即戊己煞（又称戊己都天）。')}</p>}
      <div className="pro-scroll">
        <table className="pro-shantable">
          <thead><tr><th>节气月</th><th>{tidy("竖造吉日（《永吉》）")}</th><th>{tidy("安葬吉日（《永吉》）")}</th></tr></thead>
          <tbody>
            {Object.keys(y.shuzao).map((m) => (
              <tr key={m}><td>{tidy([MON[Number(m)], "月"])}</td><td>{words(y.shuzao[m])}</td><td>{words(y.anzang[m] ?? '（原书缺）')}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {odd.length > 0 && <p className="pro-why">{tidy(`${odd.join('；')}：原书就这样印，不成干支，没当日子算。`)}</p>}
      <details className="pro-minnan">
        <summary>{tidy(["《永吉通书》", y.title, "：山论与避忌"])}</summary>
        {y.text.map((t) => <p key={t}>{tidy(t)}</p>)}
      </details>
      <details className="pro-minnan">
        <summary>{tidy("《永吉通书》造命名课")}</summary>
        {y.ke.map((t) => <p key={t}>{tidy(t)}</p>)}
        {((s) => s && <p className="pro-why">{tidy(s)}</p>)(nayinNote(y.ke))}
      </details>
      <details className="pro-minnan">
        <summary>{tidy(["《剋择讲义》", d.shan, "山总局"])}</summary>
        <p>{tidy(k.basic.join('；'))}</p>
        {((s) => s && <p className="pro-why">{tidy(s)}</p>)(nayinNote(k.basic))}
        <p>{tidy(["山运：", k.shanyun.join('；')])}</p>
        <p>{tidy(["龙运：", k.longyun.join('；')])}</p>
        <p>{tidy([k.zhengti.join('；'), "；", k.liuqi.join('；')])}</p>
        <p>{tidy(k.tiandi.join('；'))}</p>
        <ul>{Object.entries(k.sha).map(([n, v]) => <li key={n}>{tidy([<b>{tidy(n)}</b>, " ", cleanShan(v)])}</li>)}</ul>
      </details>
      <details className="pro-minnan">
        <summary>{tidy(["《剋择讲义》", d.shan, "山：时宪度、透地、三元、开禧、七政、剋择"])}</summary>
        <ul>{Object.entries(k.more).map(([n, v]) => <li key={n}>{tidy([<b>{tidy(n)}</b>, " ", v.join('；')])}</li>)}</ul>
      </details>
    </section>
  );
}

/** 推荐时辰（1.20.0，D-0018）：取这一天对这件事的十二时辰诸书合看（含新人、主事人生年与坐山），点一下带进时辰栏。
/** 推荐时辰（1.20.0，D-0018）：取这一天对这件事的十二时辰诸书合看（含新人、主事人生年与坐山），点一下带进时辰栏。
 *  第三轮（C-01、C-12）：每个时辰附一句理由（等级不改）。第四轮 C-01、C-06：排在最前的就是选日子、分享里的那几个；夜间（亥子丑寅）同一口径标出、排最后。
 *  第四轮 C-05：这天提醒「时辰勿取」的不推荐，放进避开；C-18、G-38、G-39：所定时辰（点的、手打的都算，认繁体）是凶时、勿取时提醒，并把等级与原因记进委托、核对单印出。 */
function HourPick({ date, event, couple, zhu, who, owners = {}, home = false, shop = false, typed, note, onNote, onPick, wake, children }: { /** 时辰那一栏；带上这天推荐的头一个时辰当例子 */ children: (eg?: string) => ReactNode; date: string; event: EventId; couple?: Couple; zhu?: Zhu; who: string; owners?: Record<string, string>; home?: boolean; shop?: boolean; typed: string; note?: string; onNote: (n: string | undefined) => void; onPick: (h: string) => void; wake?: string }) {
  const key = `pro-hours:${date}:${event}:${coupleKey(couple ?? null)}:${zhuKey(zhu)}`;
  const { data, error, retry } = useRemote<AlmanacBasisAnswer>(key, () => fetchBasis(date, event, couple, zhu, true));
  // 第二次回归 s3 新发现：取不到时和择日一样——先自动再取一次、连上网再取、有「重试」；同一项的择日重取好了（wake 变了）也跟着再取
  const { tries } = useRetry(key, !!error && !data);
  useEffect(() => { if (error && !data) retry(); }, [tries, wake]); // eslint-disable-line react-hooks/exhaustive-deps
  const ban = bannedHours(data?.judged?.cautions);
  // N39-1：推荐、不推荐、避开都从同一处分（domain/proHours.ts），候选卡、核对单也问它
  const kinds = hourKinds(data?.hours ?? [], data?.judged?.cautions, event);
  const kind = (h: ZiliaoHour) => kinds.get(h.zhi);
  // 推荐时段按事定（D-0021 第 16、19 点，与选日子、分享同一张表）；交节前的不推荐，放进避开（第 6 点）
  const win = hourWindow(event);
  // 第十轮 v10-N7：定的是今天，已经过去的时辰不推
  const past = (h: ZiliaoHour) => date === ymd(new Date()) && 2 * ZHI.indexOf(h.zhi) + 1 <= new Date().getHours();
  const good = sortHours(data?.hours?.filter((h) => ['大吉', '吉', '次吉'].includes(h.verdict) && !ban.has(h.zhi) && !jieTag(h)) ?? [], win);
  const all = good.filter((h) => !past(h));
  // 第五轮 C-05：犯这件事专门忌讳的（嫁娶孤辰寡宿、出行截路、入宅旬空等）不进推荐，另说；C-07：时段外的清早、夜间折起来，和选日子同一口径
  // 第八轮 F19（D-0035：婚嫁 B）、R13-4（z15-B1）：嫁娶刑、破、害新郎或新娘的时辰不进推荐，放进「不推荐」——和选日子、分享同一个判法（hourSay.ts noRec，服务器标「婚嫁不推荐」）
  // 第九轮 J8（z15-B2）：婚嫁日课的纳采、安床同 F19 B——刑、破、害新郎或新娘的时辰也不进推荐（不再「不碍事」又「要解」）
  // 创始人 2026-12-18（R-YXJ-2D0-009）：婚嫁时段里只剩刑破害新人的时辰，退一步列一个（日子不降等）
  const xb = data?.hours ? xphFallback(data.hours, ban, win) : undefined, xphBack = xb && !past(xb.h as ZiliaoHour) ? xb : undefined;
  const flawed = (data?.hours ?? []).filter((h) => kind(h) === 'bad' && !past(h)); // 第九轮 X5（m3-B2）：退一步给了的时辰不同时列「不推荐」
  const hours = all.filter((h) => kind(h) === 'rec');
  // 时段里的「平」：不推荐也不用避开，原来哪一栏都没有（N39-1：入宅的巳时凭空没了）
  const calm = (data?.hours ?? []).filter((h) => kind(h) === 'calm' && !past(h));
  // N40-13：推荐的时段以外、这件事仍能办的钟点（安葬过了上午）：和候选卡「只有几点能用」同一份；推荐的时段里一个好的都没有时，直接列出来
  const late = (data?.hours ?? []).filter((h) => kind(h) === 'late' && !past(h));
  const us = data?.hours ? usableSay(data.hours.filter((h) => !past(h)), data.judged?.cautions, event) : '';
  // 定的是今天、推荐的都过了（或能用的都过了）：不说「这天没有」，把今天还没过的能用的直接摆出来（s10m-1：下午一点还有未时大吉，却说都过了）
  const isPast = (...ks: string[]) => (data?.hours ?? []).some((h) => past(h) && ks.includes(kind(h)!));
  const over = !hours.length && !xphBack && (isPast('rec', 'back') || (!calm.length && !late.length && isPast('calm', 'late')));
  // 第十一轮 r27-10：和选日子同一处数——白天有好时辰的，清早、夜里另列吉时（nightGood）；白天一个都没有的，列能用的（usableWhenNone，含次吉）
  const dayHas = !!data?.hours && bestHours(data.hours, ban, win).hours.length > 0;
  const outer = (dayHas ? nightGood(data.hours!, ban, win) : usableWhenNone(data?.hours ?? [], ban, win).out).filter((h) => !past(h) && kind(h) === 'outer');
  const restOut = (data?.hours ?? []).filter((h) => kind(h) === 'outer' && !past(h) && !outer.includes(h));
  const gone = (data?.hours ?? []).filter((h) => past(h) && kind(h) !== 'avoid');
  const avoid = (data?.hours ?? []).filter((h) => kind(h) === 'avoid');
  // 师傅工具不说「你家」（第三轮 u2）
  // 第六轮 G-41：「和属狗的家人相害」点名是谁（婚嫁里是新郎、新娘）；C-18：同一人相合不再说相刑，写明亡者或主祭、宅主、女主人
  // 第七轮 k8、k10、k13：按生年认人（owners 以生年干支的字记称呼）——安床、安灶服务器先看女主人，who 是「女主人」，丈夫的生年不能也叫女主人
  const nameOf = (gz: string, dflt: string) => (owners[gz[1]] && !owners[gz[1]].includes('和') ? owners[gz[1]] : dflt);
  const ppl: [string, string][] = [...(zhu?.gz ? [[nameOf(zhu.gz, who), zhu.gz[1]] as [string, string]] : []), ...(zhu?.nv ? [[nameOf(zhu.nv, owners.女主人 ?? '女主人'), zhu.nv[1]] as [string, string]] : [])]; // 第六轮回归 G-41：婚嫁里是新娘
  const named = (t: string) => namedKin(t, owners);
  // 第六轮 B-20、C-09：开业、开店日课说店的坐向，不说房子
  // 第二次回归 C-15：推荐栏里的（时段内）不再叫人避开
  // fix16 C1-01：「你家」项按生年认人（相合、贵人、禄是谁的），不一律叫 who——安床服务器看新娘，原把新娘的相合、贵人写成新郎
  // 嫁娶不带 zhu，服务器按委托的新人生年看（couple）
  const pp: [string, string][] = zhu ? [...(zhu.gz ? [[nameOf(zhu.gz, who), zhu.gz] as [string, string]] : []), ...(zhu.nv ? [[nameOf(zhu.nv, owners.女主人 ?? '女主人'), zhu.nv] as [string, string]] : [])] : ([[nameOf(couple?.groomGz ?? '', '新郎'), couple?.groomGz ?? ''], [nameOf(couple?.brideGz ?? '', '新娘'), couple?.brideGz ?? '']] as [string, string][]).filter(([, g]) => g);
  const xzName = (raw: string) => {
    const ps = [...new Set(pp.filter(([, gz]) => raw.includes(`本命${gz[1]}`) || raw.includes(`（${gz[0]}禄在`) || raw.includes(`（${gz[0]}贵人在`) || raw.includes(`克本命${gz[0]}`)).map(([n]) => n))];
    const p = ps.join('、') || '我家';
    if (/房子坐向/.test(raw) && /合/.test(raw) && !/时冲房子坐向|^合解冲|^通关|^化泄/.test(raw)) return '和我家房子朝向相合'; // 说的是朝向，不是人（s05m-5：又和宅主合又和宅主破）
    // 禄、贵人不是「相合」：和通用的「主财禄」「有贵人」同一说（同一人又合又害就是这么来的）
    return /^本命禄到时/.test(raw) ? '主财禄' : /^本命贵人到时/.test(raw) ? '有贵人' : /^时支\S冲本命/.test(raw) ? `和${p}的生肖相冲` : /时冲房子坐向/.test(raw) ? '和我家房子朝向相冲' : /^合解冲/.test(raw) ? `能化解这天冲${p}的不利` : /^通关：日干/.test(raw) ? `能调和这天天干克${ps.join('、') || '我家'}出生年的不利` : /^通关/.test(raw) ? '能调和这天五行克坐向的不利' : /^化泄/.test(raw) ? '能补这天泄坐向的不利' : `和${p}相合`; // 第十轮回归 g5（C2-11 合并回退）：和 hourSay GOOD 表同一说法——五行克的是坐向，不是人
  };
  // 第八轮 T8（k13-B2、m2-T2）：「你家」换成称呼以后同一句会重（「和女主人相合、和女主人相合」），再去一次重
  // 第八轮 K14-5：时辰和这天的年月日相刑的，推荐处就说清要贵人、六合来解（和核对单那句同一说法）
  const xingNote = (h: ZiliaoHour) => (/时支\S相刑/.test(siZhuClash(date, `${h.zhi}时`)) ? '；这个时辰和年月日相刑，旧书说要有贵人、六合来解' : '');
  // 第十轮 p19-3：丧事不说财禄
  const sang = (s: string) => (URGENT_SANG.has(event) ? s.replace(/（主福气、财禄）/g, '').replace(/但主财禄(?!、)/, '但有吉神照着').replace(/、主财禄|主财禄、/g, '').replace(/，(?:又)?主财禄/g, '') : s);
  // 冲的不是主事人、是家里另一位的：和选日子同一句，不能只说「稍有相犯，不碍事」（盲审五 w57m-4）
  const chongOther = (h: ZiliaoHour, t: string) => { const z = ZHI[(ZHI.indexOf(h.zhi) + 6) % 12], w = owners[z]; return w && !/冲/.test(t) ? `；冲${w}（属${animal(z)}），介意的${all.some((x) => x.zhi !== h.zhi && ['rec', 'ok'].includes(kind(x) ?? '')) ? '挑别的时辰' : '换一天'}` : ''; };
  const say = (h: ZiliaoHour) => ((t) => t.replace(/。?$/, (m) => `${chongOther(h, t)}${m}`))(say0(h));
  const say0 = (h: ZiliaoHour) => named(sang(hourWhy(h, xzName, ppl, undefined, ['rec', 'late', 'outer'].includes(kind(h) ?? '') /* 能用的同一句「不碍事」，不一处叫人避开（盲审七 y51m-13） */)).replace(/我家房子朝向|房子朝向|房子坐向/g, ((sz) => (!home && sz ? `${shop ? '店' : event === 'anzang' ? '坟' : '房子'}的坐山（${sz}）` /* 冲、刑、破、害说的是坐的那一头，师傅看的照实写（第七轮 y09m-8） */ : shop ? '店门朝向' : event === 'anzang' ? '坟的坐山' : '房子朝向'))(event === 'anzang' ? zhu?.fen ?? zhu?.shan : zhu?.shan)) /* 一样东西一个叫法（盲审四 v07m-10） */.replace(/我家人|我家/g, who)).replace(/([^、，；：。]+)(?:、\1)+(?=[、，；。]|$)/g, '$1').replace(/。?$/, (m) => `${xingNote(h)}${m}`);
  // 第三十批 7-15（第二轮）：只接「只是和某人相刑／破／害」这半句，不越过逗号分号——原来 \S 连标点也吃，「只是和这天稍有相犯，介意的可避开；这个时辰和年月日相刑」整段被接到「婚嫁不推荐、」后面
  const badSay = (h: ZiliaoHour) => [named(hourBads(h)), ...(/只是(和[^，；。\s]+?相[刑破害])/.exec(say(h))?.slice(1) ?? [])].filter(Boolean).join('、') || '这件事专门忌这个时辰';
  const tz = hourZhi(typed);
  const th = tz ? data?.hours?.find((h) => h.zhi === tz) : undefined;
  // 第五轮 C-08：交节前的时辰不印「大吉」，说清仍属上个月、不能用（和选日子、坐向工具同一结论）
  // 第六轮 G-33：手填了交节以后的钟点（「亥时（22:30 以后）」），按交节以后的月份论，不说「交节前，不能用」
  const afterJie = !!th && !!jieTag(th) && !!proTime(typed)?.hm && !preJieHour(date, normHour(typed));
  // 第八轮 D3-5（m2-R3/B1）：交节前的时辰只说按上个月这天的等级，不再接「按这个月算是大吉」的好话（和「此日另有不宜」那句、核对单一致）
  const oldTier = data?.judged?.jieOld ? tierOf(data.judged.jieOld) : '';
  const now = th ? (jieTag(th) && !afterJie ? `${th.zhi}时在交节以前，仍属上个月${oldTier ? `，按上个月算这天是「${oldTier}」` : ''}，不能用` : `${th.zhi}时${afterJie ? '（手填的钟点在交节以后，按新的月份论）' : ''}「${th.verdict}」${ban.has(th.zhi) ? '（这天提醒时辰勿取）' : kind(th) === 'bad' ? '，但不推荐' : kind(th) === 'back' ? '，和新人不合，退一步用' : ''}：${kind(th) === 'bad' ? badSay(th) : say(th).replace(/。$/, '')}`) : undefined;
  const jieAt = /当天 ?(\d+):(\d{2}) ?以前/.exec(jieText(date));
  useEffect(() => {
    if (data && now !== note) onNote(now);
  }, [data, now]); // eslint-disable-line react-hooks/exhaustive-deps
  // 时辰栏放在推荐和提示中间；资料到了还是同一格，正打着字不断开
  if (!data) return <><p className="pro-why">{tidy(error ? <>{errText(error, '时辰')}<RetryBtn onClick={retry} /></> : '正在排这一天的时辰…')}</p><Fragment key="box">{children()}</Fragment></>;
  // 第五轮 G-44：这件事的时段（白天）里的才列在前面；时段外的（夜里、清早）折起来，不排第一
  const inWin = hours; // 已去掉时段外与犯本事专门忌的（第五轮 C-05）
  const afterOk = (data.hours ?? []).filter((h) => jieTag(h).startsWith('跨交节') && ['大吉', '吉', '次吉'].includes(h.verdict) && !ban.has(h.zhi));
  const outWin = outer;
  /** 平常办事的钟点里一个好的都没有，只有清早或夜里的：直接摆出来，不先说「没有合适的时辰」又在下面折着几个。 */
  const leftNow = late.length + calm.length ? (data.hours ?? []).filter((h) => late.includes(h) || calm.includes(h)) : outWin;
  const onlyOut = !over && !inWin.length && !us && !xphBack && outWin.length > 0 && event !== 'manyue' && event !== 'bairi';
  // 第五轮 C-35：白天（7–17 点）没有吉时也说一句
  const noon = noonSay(data.hours ?? [], ban, win); // 午后还有吉时的，和选日子同一句（盲审五 w51m-1）
  const noDaytime = inWin.length > 0 && !noon && !(data.hours ?? []).some((h) => kind(h) === 'rec' && '辰巳午未申'.includes(h.zhi)); // 白天的已经过了，不说成白天没有
  const typedBad = tz && !afterJie ? avoid.find((h) => h.zhi === tz) : undefined;
  const self = home ? '请自己定' : '请师傅自定';
  const whyNot = (h: ZiliaoHour) => (['凶', '大凶'].includes(h.verdict) ? h.verdict : ban.has(h.zhi) ? '这天提醒时辰勿取' : `${jieTag(h)}，不能用`);
  const jieUse = (h: ZiliaoHour) => (jieTag(h).startsWith('跨交节') && jieAt && !['凶', '大凶'].includes(h.verdict) && !ban.has(h.zhi) ? `${proHourLabel(h.zhi, h.range, date)}：${jieAt[1]}:${jieAt[2]} 以后可用（${h.verdict}），时辰栏写明钟点` : '');
  const item = (h: ZiliaoHour) => {
    const { night } = hourSpan(h.zhi, h.range, date);
    const label = proHourLabel(h.zhi, h.range, date, h.zhi === '午' && noonNote(event) ? `，${NOON_NOTE}` : ''); // D-0037 追加：按钮和带入单子同一句
    return (
      <li key={h.zhi} className={night ? 'is-night' : undefined}>
        {/* 第六轮 G-39：午时带上「宜取 11 点到 12 点前半段」，单子上也印 */}
        <button type="button" aria-pressed={h.zhi === tz} onClick={() => onPick(follow(label))}>{((k) => <>{label.slice(0, k)}<span className="alm-nw">{label.slice(k)}<em>{h.verdict}</em></span></>)(Math.max(label.lastIndexOf('，') + 1, label.length - 4)) /* 字大时「凌晨）吉」一起折，不让一个「吉」单独一行 */}</button>
        <small>{tidy(say(h))}</small>
      </li>
    );
  };
  const typedOff = th && !afterJie && !typedBad && (kind(th) === 'bad' || kind(th) === 'back') ? th : undefined; // 不推荐的也当场说，不等定稿前（盲审五 w34m-7）
  return (
    <>
    <div className="pro-hours">
      {/* 第二次回归 O-02：人在海外，写明几点是哪里的钟点，可改按北京时间（与选日子同一开关） */}
      {event !== 'manyue' && event !== 'bairi' && <span>{tidy(inWin.length ? '推荐时辰（点一下带入）：' : over ? (leftNow.length ? `${leftNow.some((h) => /吉/.test(h.verdict)) ? '最先推荐的几个时辰' /* 下面还列着大吉（盲审四 v09m-9） */ : '推荐的时辰'}已经过了，今天还能用的（点一下带入）${leftNow === outWin ? '，在清早或夜里' : ''}：` : `今天能用的时辰都已经过了，${self}。`) : onlyOut ? `好时辰只有${outWin.map((h) => /^[^，]+/.exec(proHourLabel(h.zhi, h.range, date).replace(/^.*?（|）$/g, ''))![0]).join('、')}（在清早或夜里）。点一下带入：` : us ? `${noon || us}${late.length && hourWindow(event) === '卯辰巳' ? '（出殡下葬一般赶在午前）' : ''}。${late.length + calm.length ? '点一下带入：' : ''}` : xphBack && !home ? '时辰：' : outWin.length ? '这天白天没有合适的时辰：' /* 下一行就列着夜里的大吉（s23m-M7） */ : '这天没有合适的时辰：') /* 第十一轮 r11-9 */}</span>}
      {noon && inWin.length > 0 && <span>{tidy(`${noon}；出殡下葬一般赶在午前，${/有 11–/.test(noon) ? '想赶上就用 11–12 点' : '照当地习惯定'}。`)}</span>}
      {noDaytime && <span>{tidy(`这天 7–17 点没有吉时：${event === 'banjia' ? '先搬东西不算，入宅（进门、开火）' : event === 'jiaqu' ? '化妆、布置不算，接亲' : '先做准备不算，正式办的那一下'}放在下面的时辰即可。`)}</span>}
      {/* 第八轮 F31、K16-5（z7-B5）：满月酒、百日开席不择时，不推荐时辰；办剃头、拜神要挑时辰的折起来看 */}
      {(event === 'manyue' || event === 'bairi') ? <span>{tidy(`${banquetLine(data?.hours)}。`)}</span> : inWin.length ? <ul>{inWin.map(item)}</ul> : over ? leftNow.length > 0 && <ul>{leftNow.map(item)}</ul> : us ? late.length + calm.length > 0 && <ul>{(data.hours ?? []).filter((h) => late.includes(h) || calm.includes(h)).map(item)}</ul> : <span>{/* 第六轮回归 C 新发现：交节当天跨交节、后段能用的，推荐栏也直说（与留意、避开同一说法） */}{tidy(xphBack ? (home ? `白天的好时辰都和新人的生肖不太合；一定要用这天，${proHourLabel(xphBack.h.zhi, (xphBack.h as ZiliaoHour).range, date)}相对好些，介意的另挑一天。` : `${xphSay(xphBack, win).replace(/^(?:这天)?白天没有合适的时辰：|/, '').replace(/^.*的好时辰都和新人.*可退一步用(.+?)；也和新人(.+?)）/, '白天只剩$1）能用，和新人$2')}。`) /* R-YXJ-2D0-009；家用版不出「相刑、相害」（s24m-18） */ : outWin.length ? '' : afterOk.length ? `交节以后能用的只有${afterOk.map(afterLabel).join('、')}，${self}。` : `要用这天的，${self}。` /* 上面刚说「没有合适的时辰」，不再换一种轻重说一遍（第七轮 y35f-18） */)}</span>}
      {/* D-0023 第 15 点：满月酒、百日晚宴开席不择时 */}
      {/* fix16 C1-11：和选日子、分享同一句（banquetLine） */}
      {(event === 'manyue' || event === 'bairi') && inWin.length > 0 && <details className="pro-minnan"><summary>{tidy('要拜神祭祖的，好时辰')}</summary><ul>{inWin.map(item)}</ul></details>}
      {/* 凶时也说出来，免得把开席、迎亲排进去（第三轮 C-04：婚宴的酉时大凶没有提示） */}
      {/* 第六轮 G-33：跨着交节的时辰拆开说：前段不能用，交节以后可用 */}
      {/* 第八轮 T9（u2-RT2）：交节那个时辰不括号套括号；K14-11（x17-T3）：家用版只列最该避的两个 */}
      {avoid.length > 0 && <p className="pro-why">{tidy(((no, half) => `避开：${[no.length ? (home ? spanSay(no.map((h) => h.zhi)).replace('–7、7–', '–').replace(/^23–(\d+)(、)?/, (_, b, s) => `前一晚 23 点到 ${b}${s ? ' 点、' : ''}`) /* 连着的写成一段，23 点是头一晚（s07m-8） */ : ['大凶', '凶', ''].flatMap((w) => ((hs) => (hs.length ? [`${hs.map((h) => h.zhi).join('、')}\u2060时\u2060（${w || [...new Set(hs.map(whyNot))].join('、')}）`] : []))(no.filter((h) => (['凶', '大凶'].includes(whyNot(h)) ? whyNot(h) : '') === w))).join('，')) : '', ...half].filter(Boolean).join('；')}。`)(avoid.filter((h) => !jieUse(h)), avoid.map(jieUse).filter(Boolean)))}</p>}
      {inWin.length > 0 && late.length > 0 && (
        <details className="pro-minnan">
          {/* 清早夜里的吉时也并在这一行，不排两行差不多的（s13m-13） */}
          <summary>{tidy(`${windowText(win)}以外能用的还有 ${late.length + outWin.length} 个${win === '卯辰巳' ? '（出殡下葬一般赶在午前）' : ''}`)}</summary>
          <ul>{(data.hours ?? []).filter((h) => late.includes(h) || outWin.includes(h)).map(item)}</ul>
        </details>
      )}
      {onlyOut && <ul>{outWin.map(item)}</ul>}
      {outWin.length > 0 && !onlyOut && !(over && leftNow === outWin) && !(inWin.length && late.length) && (
        <details className="pro-minnan">
          {/* 第六轮 G-47：安葬午后的另说（同选日子） */}
          {/* 第八轮 T9（n4-B3）：不再「清早或夜里（夜里、清早）」说两遍 */}
          <summary>{tidy(us ? `另有 ${outWin.length} 个不凶的在清早或夜里，平常不用` : `${dayHas ? `另有 ${outWin.length} 个吉时` : `能用的 ${outWin.length} 个时辰`}在清早或夜里`)}</summary>
          <ul>{outWin.map(item)}</ul>
        </details>
      )}
      {flawed.length + (us || over ? 0 : calm.length) + restOut.length + gone.length > 0 && (
        <details className="pro-minnan">
          <summary>{tidy('别的时辰怎么样')}</summary>
          {/* 第六轮 G-46：不推荐的只说不利的那几样，不再好处、折扣、提醒绕三圈 */}
          {flawed.length > 0 && <p className="pro-why">{tidy([`不推荐${flawed.every(evFlawed) ? '（这件事专门忌这个时辰）' : ''}：`, flawed.map((h) => `${proHourLabel(h.zhi, h.range, date)}：${badSay(h)}`).join('；')])}</p>}
          {calm.length > 0 && !us && !over && <p className="pro-why">{tidy(`平平，不算好也不用避开：${calm.map((h) => proHourLabel(h.zhi, h.range, date)).join('、')}。`)}</p>}
          {restOut.length > 0 && <p className="pro-why">{tidy(`不凶，但不在平常办事的钟点：${restOut.map((h) => proHourLabel(h.zhi, h.range, date)).join('、')}。`)}</p>}
          {gone.length > 0 && <p className="pro-why">{tidy(`今天已经过去的：${gone.map((h) => proHourLabel(h.zhi, h.range, date)).join('、')}。`)}</p>}
        </details>
      )}
    </div>
    <Fragment key="box">{children(hours[0]?.zhi)}</Fragment>
    {typedBad && <p className="pro-warn" role="note">{tidy(["时辰栏填的", tz, "时", ['凶', '大凶'].includes(typedBad.verdict) ? `，时辰盘上这个时辰标「${typedBad.verdict}」：${say(typedBad).replace(/^黑道。?$/, `黑道，${typedBad.jiBy.length ? `${typedBad.jiBy.join('、')}说忌，` : ''}又没有吉神来解`).replace(/。$/, '')}，` /* 补做2（m2-B4）：说清「凶」是这个时辰的，不和下面「按上个月算这天是大凶」读成两个日子等级 */ : ban.has(typedBad.zhi) ? '，这天提醒时辰勿取，' : `，这天${jieTag(typedBad)}，`, home ? '请留意' : '请师傅留意', "。照填的话，单子上也会这么印。"])}</p>}
    {typedOff && <p className="pro-warn" role="note">{tidy(`时辰栏填的${typedOff.zhi}时${kind(typedOff) === 'back' ? '是退一步才用的' : '不推荐'}：${badSay(typedOff)}。照填的话，单子上也会这么印。`)}</p>}
    </>
  );
}
