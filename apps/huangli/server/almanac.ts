/**
 * 黄历（2026-12-03，用户定：黄历推算全部挪到服务器；会员一直可用，免费只看大概）。
 * 迁自 Wengua_Meihua@1549c7c apps/mobile/server/almanac.ts；2026-12-06 起在问卦•黄历仓库维护：
 * 加 /api/entitlement（会员状态）与规则集版本字段，推算结果与基线逐日一致（tests/baseline.test.ts）。
 *
 * 规则与原文（server/yuxiaji.ts）只在这里运行，网页和 App 只收到排好的结果：
 * - 免费，不用登录（GET）：
 *     /api/almanac/day?d=YYYY-MM-DD    一天的撕页：干支、农历、宜忌、冲煞、彭祖
 *     /api/almanac/month?m=YYYY-MM     月历：每天的农历或节日，黄道日与百事忌日两种小点
 *     /api/almanac/ziliao?d=YYYY-MM-DD 「今日」古籍资料：紫白、禽星、时辰、地母经、运气等（只作资料，server/today-extra.ts）
 * - 会员（POST /api/almanac，带登录令牌）：
 *     { kind: 'event', month, event, couple? }   选一件事，本月每天的吉凶与理由，没有就找往后最近一天
 *     { kind: 'basis', date, event?, couple? }   这一天每一条宜忌的《玉匣记》原文依据
 *     { kind: 'year', month, event, couple?, zhu? }  从 month 起 12 个月里可办的日子（次吉以上与平）
 *     { kind: 'donggong', shan, jian?, gz?, year }   哪年哪月适合动工：坐山三年逐年逐月书上怎么说（server/donggong.ts；免费试 1 次走 /api/almanac/trial）
 *   会员资格在服务器上查（Supabase 的 memberships、内部会员与 RevenueCat 的 huangli_member），不信客户端说的。
 */
import { wuhou } from '../src/domain/dayMore';
import { jieWu } from '../src/domain/jieQuotes';
import { duizhaoOf } from './duizhao';
import { beforeJieOf, stackTips, zongheOf } from './zonghe';
import { signShare, verifyShare } from './shareSign';
import { ruleChangeOf } from './ruleChange';
import { EVENT_LIST, RULESET, SANNIANG_DAYS, YANKE_FEST, yankeFestSay, folkFixedOf, folkFixedSay, LATE_RE, nearFirst, sujiDay, sujiNames, chongWang, NO_SHAN, NO_YXJ, RULESET_TAG, URGENT_SANG, SOON_SANG, guiyueDay, noHourDay, canUse, ruleOf, TIERS, ZODIAC, compareZonghe, isGood, tierOf, tuiYiBu, MAX_MONTH, MAX_DAY, type AlmanacBasisAnswer, type AlmanacBasisRow, type AlmanacCellData, type AlmanacDuizhao, type AlmanacEventAnswer, type AlmanacJudgedData, type AlmanacLeafData, type AlmanacZonghe, type Couple, type EventId, type Zhu, type ZongTier, compareTier } from '../src/domain/almanacShared';
import { bookOnly, bookRows, bookShare, bookTallyShort, type BestBooks } from '../src/domain/booksSay';
import { EVENTS as YXJ_EVENTS, binlangMonth, coupleChecks, dayFacts, judge, marriageYear, today, type DayFacts, type Judged } from './yuxiaji';
import { verifiedUser } from './auth';
import { SHAN_24, SHAN_JIAN, shanAnswer } from './shan';
import { DG_YEAR_MAX, DG_YEAR_MIN, donggongOf } from './donggong';
import { todayZiliao } from './today-extra';
import { shichenOf } from './shichen';
import { holidayOf, isOfficeDay, REGIONS, type HolidayRegion } from '../src/domain/holidays';
import { skipPlain } from '../src/domain/nearBest';
import { withHours } from '../src/domain/proHours';
import { PERIOD, bannedHours, clockGap, evFlawed, halfMorning, hourTag, noRec, orderHours, usableWindow, windowText } from '../src/domain/hourSay';
import { FEN_NO, classOf, shanNianSha, validZhu, xiangzhuOf } from './xiangzhu';
import { pregnantOn, taishenDayHit, taishenHeed, taishenRank } from '../src/domain/taishen';
import { jiaMove, leafTags } from '../src/domain/plain';
import { amOff, endedBy, goneToday, hourPlan, hourUse, NO_HOUR, nearGood, qingDay, sujiSkip } from '../src/domain/decisive';
import { dayShareLines, hoursLine } from '../src/domain/share';
import { KID_EV, chongZhi, fixedDay, heedFromCodes, type ShareMore } from '../src/domain/calendarShare';
import { say } from '../src/domain/say';
import { leastDay, noneWhy } from '../src/domain/noGood';
import { rowCard } from '../src/domain/pickCard';
import { ZANG_EV } from '../src/domain/calendarShare';
import { bestIn, booksAgainst, lateSay, onlyHours } from '../src/domain/rank';
import { XIAO } from '../src/domain/dayTip';
import { HUIBI_HOME, HUIBI_HOME_CHULING, b050Note, b050Of, binlangDay, eclipseSay, huibiOf, ziliaoOf, type B5Ctx } from './b050';

export interface Answer {
  status: number;
  body: unknown;
  /** 免费的结果按日期固定，可以缓存。 */
  cache?: boolean;
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH = /^(\d{4})-(\d{2})$/;
const EVENTS = new Set<string>(EVENT_LIST.map((e) => e.id));
const ZHI = new Set(ZODIAC.map((z) => z.zhi));
const GZ60 = new Set(Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]));
const pad = (n: number) => String(n).padStart(2, '0');

/** 只收 1900–2100 年之间真实存在的日子。 */
export function validDay(s: unknown): s is string {
  if (typeof s !== 'string') return false;
  const m = DAY.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 1901 || y > 2099 || mo < 1 || mo > 12 || d < 1) return false;
  return d <= new Date(Date.UTC(y, mo, 0)).getUTCDate();
}
function validMonth(s: unknown): s is string {
  if (typeof s !== 'string') return false;
  const m = MONTH.exec(s);
  return !!m && Number(m[1]) >= 1901 && Number(m[1]) <= 2099 && Number(m[2]) >= 1 && Number(m[2]) <= 12;
}
const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
};
const shiftMonthS = (month: string, n: number) => { const [y, m] = month.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; };
const daysIn = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
const shortFestival = (x: string) => (x === '龙头节' ? '龙抬头' /* 不叫「龙头」 */ : x.length > 2 && x.endsWith('节') ? x.slice(0, -1) : x);
/** 撕页、月历上标的节日：农历七月十五另标「中元」（第四轮 H-18：盂兰节没标；只是显示，不进判定）。 */
export const festOf = (f: { festival: string; lunarLabel: string }) => (f.festival ? shortFestival(f.festival) : f.lunarLabel === '七月十五' ? '中元' : '');

// ---------------------------------------------------------------- 免费

/**
 * 第八轮三 today#6（k12、k16、z8、x2）：月忌日等理发、洗澡、看病合看是凶时，说出是逢哪个凶日，不只说「别的古书另说不宜」。
 * 《协纪辨方书》卷十各神煞「忌」里点名这件事的（docs/sources/data/B007-sun-j10-11.json；同一条的别名只列头一个），
 * 只在《协纪》这一票这天确实说忌时才取；臞仙那一票说凶的取它的凶日名（河魁、天罡、受死、四废）。只是说明，等级不变。
 */
const SHEN_SMALL: Partial<Record<EventId, string[]>> = {
  titou: ['月建', '月破', '劫煞', '灾煞', '月刑', '月厌'],
  muyu: ['伏社'],
  qiuyi: ['月建', '劫煞', '灾煞', '月刑', '月害', '月厌', '平日', '死神', '收日', '满日', '大时', '游祸', '天吏', '死气', '四废', '五墓', '往亡', '气往亡'],
};
const SHEN_ALIAS: Record<string, string> = { 小时: '月建', 土府: '月建', 大败: '大时', 咸池: '大时', 致死: '天吏' };
const QUXIAN_BAD = ['河魁', '天罡', '受死', '四废'];
/** 小事不宜点不出凶日名时说哪部书（D-0036 第 11 条）：合看 no 里的简称 → 书名，前面的先说。 */
const SMALL_BOOKS: [string, string][] = [['玉匣记', '玉匣记'], ['鳌头通书', '鳌头通书'], ['协纪辨方书', '协纪辨方书'], ['诹吉便览', '诹吉便览'], ['臞仙', '臞仙肘后神枢'], ['董公选择日要览', '董公选择日要览'], ['历学会通', '历学会通']];
/** 撕页接口给的（leafOf 加 smallWhy；leafOf 本身照基线不变）。smallWhy 每件：书上点名的凶日名；点不出名的是说忌的书名（带书名号，D-0036 第 11 条）。 */
export function leafAnswer(date: string, zhu?: Zhu): AlmanacLeafData {
  const l = leafOf(date, zhu);
  const w = smallWhyOf(date, l.tiers ?? {}, dayFacts(date));
  return Object.keys(w).length ? { ...l, smallWhy: w } : l;
}
export function smallWhyOf(date: string, tiers: Partial<Record<EventId, ZongTier>>, f: DayFacts): Partial<Record<EventId, string[]>> {
  return Object.fromEntries((['titou', 'muyu', 'qiuyi', 'kaoshi'] as const).flatMap((id) => {
    if (!/凶/.test(tiers[id] ?? '')) return [];
    const books = duizhaoOf(date, id, f).books;
    const xj = books.find((b) => b.id === 'xieji');
    const qx = (books.find((b) => b.id === 'quxian')?.grade ?? '').replace(/（.*/, '');
    const z = zongOf(id, judgeAs(id, date), f, undefined, undefined, undefined, 0);
    // 回归 rg3 z8-B2：《剋择讲义》俗忌把这天压到凶的（天瘟日等），选日子结论先说它——今日这句也先点它，同一天只一个主因
    const kz = z.why.map((w) => /^《剋择讲义》：这天逢([^（）\s]+?)日?（[^）]*），不宜$/.exec(w)?.[1]).find(Boolean);
    const names = [...new Set([...(kz ? [kz] : []), ...(xj?.verdict === '忌' ? xj.xiongshen.map((x) => SHEN_ALIAS[x] ?? x).filter((x) => (SHEN_SMALL[id] ?? []).includes(x)) : []), ...(QUXIAN_BAD.includes(qx) ? [qx] : [])])].slice(0, kz ? 1 : 2);
    if (names.length) return [[id, names]];
    // D-0036 第 11 条：点不出凶日名的，说出是哪部书说不宜（合看里说忌的那几票，按 SMALL_BOOKS 先后；都没有时看《剋择讲义》俗忌降等）；
    // 带书名号，页面据此和凶日名分开说，只用第一部
    const bk = SMALL_BOOKS.filter(([k]) => z.no.some((n) => n.startsWith(k))).map(([, b]) => `《${b}》`);
    if (!bk.length && z.why.some((w) => /^《剋择讲义》：.*不宜$/.test(w))) bk.push('《剋择讲义》');
    return bk.length ? [[id, bk]] : [];
  }));
}
/** zhu（会员、填了「我家」资料时）：宜忌按事主生年与住宅坐山重算（D-0011 Y9）。 */
/** 第七轮 C1（x18）：撕页的宜忌、等级照书按北京日期，不随设备时区变（宜栏在洛杉矶列 46 项、北京只有祈福是错的）；海外按当地钟点的等级只在选日子、常看里，并另说一句。 */
export function leafOf(date: string, zhu?: Zhu): AlmanacLeafData {
  const t = today(date);
  const f = t.facts;
  // 综合评级（1.13.0 起）：宜＝诸书合看上吉、次吉，按好坏排先后；忌见下（1.37.0）。
  const xieji = duizhaoOf(date, undefined, f).books.find((b) => b.id === 'xieji');
  const buyi = !!xieji?.buyi;
  const xiao = xieji?.yi.filter((x) => XIAO.has(x)) ?? [];
  // 1.27.0（D-0023 第 1、2 点）：与选日子同一个等级（zongOf：这件事的时段里没有能用的时辰最多「平」、剃胎头初五三十等），宜栏、常看的几件、选日子取同一结论
  const zs0 = t.all.map((r) => ({ id: r.id, label: r.label, level: r.j.level, date, zonghe: zongOf(r.id, { date, level: r.j.level }, f, undefined, zhu, undefined, 0) }));
  // 1.37.0（创始人 2026-12-16「没动的都必须处理好」，R-YXJ-2A0-001）：《玉匣记》没有专篇的事（室内装修、剃胎头、满月酒、祈福还愿等）也照合看进宜忌栏，宜忌栏、等级表、选日子同一份
  const seen = new Set(zs0.map((r) => r.id));
  const zs = [...zs0, ...EVENT_LIST.filter((e) => e.id !== 'jiaqu' && !seen.has(e.id)).map((e) => { const j = judgeAs(e.id, date); return { id: e.id, label: e.label, level: j.level, date, zonghe: zongOf(e.id, j, f, undefined, zhu, undefined, 0) }; })];
  const byId = new Map<string, ZongTier>(zs.map((r) => [r.id, r.zonghe.tier]));
  const tiers = Object.fromEntries(EVENT_LIST.filter((e) => e.id !== 'jiaqu').map((e) => [e.id, byId.get(e.id)!])) as Partial<Record<EventId, ZongTier>>;
  const yi = buyi ? [] : zs.filter((r) => TIERS.indexOf(r.zonghe.tier) <= 1).sort(compareZonghe).map((r) => r.label);
  // 忌栏也只看合看：大凶，或凶而两部以上书说忌（原为《玉匣记》点了名）；其余各事的等级页面另列。诸事不宜的日子只写「诸事不宜」，祈福还愿照旧点名（配「日常上香照常」那句）
  const jiOf = (z: { tier: ZongTier; no: string[] }) => z.tier === '大凶' || (z.tier === '凶' && z.no.length >= 2);
  const ji = [...t.warnings.map((w) => w.name), ...(buyi ? ['诸事不宜', ...zs.filter((r) => r.id === 'qifu' && jiOf(r.zonghe)).map((r) => r.label)] : zs.filter((r) => jiOf(r.zonghe)).map((r) => r.label))];
  if (f.zhi === '亥') ji.push('嫁娶');
  // 第十一轮（宜乘船×忌出行）：忌栏已说不宜出远门的日子，宜栏不列「乘船出行」（如 2027-01-24）；等级不变，选日子单查乘船照旧
  if (ji.includes('出行远行') && yi.includes('乘船出行')) yi.splice(yi.indexOf('乘船出行'), 1);
  return {
    date,
    ganzhi: f.ganzhi,
    jianchu: f.jianchu,
    lunarLabel: f.lunarLabel,
    festival: festOf(f),
    jieqi: f.jieqi,
    yearGanzhi: f.yearGanzhi,
    monthGanzhi: f.monthGanzhi,
    yearAnimal: f.yearAnimal,
    chong: f.chong,
    chongGanzhi: f.chongGanzhi,
    sha: f.sha,
    // 撕页黄黑道用青龙起例（1.21.0，D-0019 第 1 条）
    huangHei: t.dao.label,
    xiu: t.xiu?.name ?? '',
    star: t.jiuxing.star,
    pengzu: t.pengzu.gan,
    zibai: t.zibai,
    wangxiang: t.wangxiang,
    yi,
    ji,
    tiers,
    // 按「我家」另算：降等的头几条相主原因（第五轮 H-17，只给页面说为什么；等级不变）
    // 第八轮 R14（k23）：做寿材、修生基专用的理由（寿命建破魁罡年……）不拿来说别的事；xzWhyBy 按事给，页面说哪件事就取那件事的
    ...(zhu ? { xzWhy: [...new Set(zs.filter((r) => r.id !== 'shoumu' && r.id !== 'shengji').flatMap((r) => [...(r.zonghe.xz?.veto ?? []), ...(r.zonghe.xz?.minor ?? [])]))].slice(0, 3), xzWhyBy: Object.fromEntries(zs.map((r) => [r.id, [...(r.zonghe.xz?.veto ?? []), ...(r.zonghe.xz?.minor ?? [])]] as const).filter(([, w]) => w.length)) } : {}),
    ...((e) => (e ? { eclipse: e } : {}))(eclipseSay(date)),
    ...(xiao.length ? { xiao } : {}),
    wu: ((h, j) => ({ ...h, ...(j && { ...j, hou: h.say }) }))(wuhou(date), jieWu(date)), // 过节、交节气那天和前两天，换成古书里的一句；hou：原来那句第几候
  };
}

/** 月历的格子：周一开头，前后补齐整周。 */
export function monthCells(month: string): AlmanacCellData[] {
  const first = `${month}-01`;
  const [y, m] = month.split('-').map(Number);
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const rows = Math.ceil((lead + daysIn(month)) / 7);
  const start = addDays(first, -lead);
  return Array.from({ length: rows * 7 }, (_, i) => {
    const date = addDays(start, i);
    const t = today(date);
    const f = t.facts;
    return {
      date,
      sub: festOf(f) || f.jieqi || f.lunarDayLabel,
      subKind: festOf(f) ? 'fest' : f.jieqi ? 'jq' : f.lunarDay === 1 ? 'month' : '',
      huangdao: t.dao.label === '黄道',
      baishi: t.warnings.length > 0,
    };
  });
}

/**
 * 月历上的点（第十轮 p29-3）：和撕页同一口径，《协纪》那天「诸事不宜」的也标红点（原来黄道日照挂绿点，点开却写诸事不宜）。
 * 只改点的颜色；monthCells 仍是基线里的那一份。
 */
export const calCells = (month: string): AlmanacCellData[] =>
  monthCells(month).map((c) => {
    const t = today(c.date), f = t.facts, jq = c.subKind === 'fest' && f.jieqi && !c.sub.includes(f.jieqi) ? f.jieqi : '';
    return { ...c, ...(c.baishi ? {} : { baishi: !!duizhaoOf(c.date, undefined, f).books.find((b) => b.id === 'xieji')?.buyi || (t.dao.label === '黑道' /* 只有黑道日才这么写，别的日子不必整页算一遍 */ && leafTags(leafOf(c.date))[0].text.endsWith('：大事另挑')) /* 点开写着「黑道日、成日：大事另挑」的，月历上也标（盲审三 t20m-3） */ }), ...(jq ? { jq } : {}) /* 节日和节气同一天，格子里只写得下节日 */ };
  })
    .map((c) => (c.huangdao && !c.baishi && ((l) => !l.yi.length || /^黄道日，但/.test(leafTags(l)[0].text))(leafOf(c.date)) ? { ...c, soft: true as const } : c));

// ---------------------------------------------------------------- 会员

/** 婚嫁的相主以女命（生年干支选填）为主；其余用「我家」资料。 */
/** 室内装修只看日子、不按开山算（1.25.0，D-0021 第 13 点）：不带房子、坟的坐山。 */
const zhuFor = (event: EventId, zhu?: Zhu, couple?: Couple): Zhu | undefined =>
  event === 'jiaqu' ? (couple?.brideGz ? { gz: couple.brideGz } : undefined) : zhu && NO_SHAN.has(event) ? { ...zhu, shan: undefined, fen: undefined } : zhu && FEN_NO.has(event) ? { ...zhu, fen: undefined } : zhu;
/**
 * 剃胎头卡的两句提醒（1.22.0，R-YXJ-1L0-001；只提醒、不改等级）。依据见 docs/rules/R-YXJ-1L0-001.md。
 * 第二句已含理发剃头在十五那天的官修说法，那一句不再重复。
 */
export const TITAI_NOTES = [
  '《选择》说剃胎头「满月即剃」：满月那天若是丁日或碰上破败恶星，就往前或往后挪一天',
  '农历十五两说：《玉匣记》说十五剃头大吉；《鳌头通书》《永吉通书》《协纪辨方书》《剋择讲义注解》都忌每月十五（人神在头）',
];
/** 剃胎头初五、三十不宜（1.23.0 B-29，D-0020）：《玉匣记》《小儿剃头吉日》末两句专讲胎头，比前面一般剃头的「初五饮食」优先；理发剃头不变。 */
const TITAI_JI: Record<number, string> = { 5: '初五日剃胎头，主儿黑（《小儿剃头吉日》专讲胎头）', 30: '三十日剃胎头，主儿夭（《小儿剃头吉日》专讲胎头）' };
const TITAI_WHY = '《玉匣记》专讲胎头：初五剃胎头孩子会黑，三十剃胎头对孩子不利，这天不宜剃胎头';
/** 喜事、丧事（D-0021 第 9 点民俗提醒用）。 */
const XISHI = new Set<EventId>(['jiaqu', 'dinghun', 'anchuang', 'manyue', 'bairi', 'yanke', 'kaiye', 'banjia', 'jiebai', 'yangzi']);
const SANGSHI = new Set<EventId>(['anzang', 'chuling', 'chengfu', 'pochou', 'gaizang', 'shoumu', 'rulian', 'chubin', 'shigu', 'libei', 'anling', 'shengji', 'hulingcuo', 'rulingcuo', 'fuzang']);
/**
 * 民俗、节令提醒（1.25.0，D-0021 第 9、10 点）：只提醒，不降等，不加否决开关。
 * 农历七月（鬼月、盂兰月）与七月十五中元、正月初一、初三（赤狗日）、元宵不办喜事；大年初一忌看病；寅日「寅不祭祀」当丧事提醒；
 * 清明、冬至、中元、重阳、寒衣、除夕与每月初一、十五按节令扫墓、拜祭（初一、十五拜神）的，照习俗办，不必另择。
 */
// YANKE_FEST、yankeFestSay 移到 almanacShared（免费撕页同一句）
export function folkNotes(event: EventId, f: DayFacts): string[] {
  const out: string[] = [];
  const zheng = f.lunarMonth === 1;
  if (XISHI.has(event)) {
    if (Math.abs(f.lunarMonth) === 7) out.push(f.lunarDay === 15 ? '民间习俗：七月十五是中元节（鬼节），民间不办喜事（只提醒，等级不变）' : `民间习俗：农历七月俗称鬼月、盂兰月，民间多不办喜事${event === 'banjia' ? '，闽台尤忌这个月入厝、搬家' : ''}（只提醒，等级不变）`);
    if (zheng && f.lunarDay === 1) out.push('民间习俗：正月初一（春节）一般不办喜事（只提醒，等级不变）');
    if (zheng && f.lunarDay === 3) out.push('民间习俗：正月初三俗称「赤狗日」，台湾、闽南不访客、不办喜事（只提醒，等级不变）');
    if (zheng && f.lunarDay === 15) out.push('民间习俗：正月十五元宵，一般在家团圆，少办喜事（只提醒，等级不变）');
    // 1.26.0（D-0022 第 8 点）：清明、除夕办喜事只提醒（中元见上）；「最吉」卡同级有别的日子时不挑这几天
    if (f.jieqi === '清明') out.push('民间习俗：清明是扫墓祭祖的日子，民间少办喜事（只提醒，等级不变）');
    if (f.festival === '除夕') out.push('民间习俗：除夕在家团圆守岁，一般不办喜事（只提醒，等级不变）');
  }
  // 1.40.0（D-0035 F06 B，R-YXJ-2D0-006）：除夕、正月初一对所有事同级排后（不改等级）；喜事、丧事上面已各有一句，按节令当天办的（祭祖、扫墓、上香、团圆饭）不排后
  const allDay = !XISHI.has(event) && !SANGSHI.has(event) && !['jisi', 'saomu', 'qifu', 'yanke'].includes(event);
  if (allDay && f.festival === '除夕') out.push('民间习俗：除夕多数人放假、在家团圆，能改期的另挑一天（只提醒，等级不变）');
  if (allDay && event !== 'qiuyi' && zheng && f.lunarDay === 1) out.push('民间习俗：正月初一（春节）多数人放假、走亲访友，能改期的另挑一天（只提醒，等级不变）');
  // 1.27.0（D-0023 第 11 点，F-65）：照建议的说法
  if (event === 'qiuyi' && zheng && f.lunarDay === 1) out.push('民间习俗：旧说大年初一忌看病，仅供民俗参考；就医请按医生安排，不要因择日推迟（只提醒，等级不变）');
  // 1.27.0（D-0023 第 11 点，F-36、F-86）：除夕、大年初一与彭祖辰日的丧事只提醒，「最近能用」有别的日子时不挑这几天
  // 第二十轮 M2：做寿材、修生基是给在世的人办的，不按丧事口吻说（开头几个字不变，同级排后照旧）
  const live = event === 'shoumu' || event === 'shengji';
  if (SANGSHI.has(event)) {
    if (f.festival === '除夕' || (zheng && f.lunarDay === 1)) out.push(`民间习俗：${f.festival === '除夕' ? '除夕' : '大年初一'}${live ? '一般不办和丧葬有关的事，介意的另挑一天' : '一般不出殡、不办丧事，闽南等地年关尤其避开'}（只提醒，等级不变）`);
    if (f.zhi === '辰') out.push(`民间习俗：彭祖百忌「辰不哭泣」是民间口诀，${live ? '介意的另挑一天' : '辰日安葬、出殡当天是否回避按各地习俗'}（只提醒，等级不变）`);
  }
  if (SANGSHI.has(event) && f.zhi === '寅') {
    // 1.26.0（D-0022 第 42 点）：《协纪》《鳌头》这天也忌祭祀的，一并说（安葬仍只看本事，等级不变）
    const also = duizhaoOf(f.date, undefined, f).books.filter((b) => (b.id === 'xieji' || b.id === 'aotou') && b.ji.some((x) => x.includes('祭祀'))).map((b) => (b.id === 'xieji' ? '《协纪》' : '《鳌头》'));
    out.push(`寅日：彭祖百忌说「寅不祭祀」${also.length ? `，${also.join('')}这天也忌祭祀` : ''}，${live ? '介意的另挑一天' : '下葬、除灵当天一般都要祭拜，留意'}（只提醒，等级不变）`);
  }
  // fix16 B3-28（k13）：元旦、春节这类节日，一家人聚餐照常，结论第一句就说（同清明扫墓「照习俗当天办」）；等级照存，给另外择日请客办席的人看
  if (event === 'yanke' && YANKE_FEST.has(f.festival)) out.push(`${yankeFestSay(f.festival)}；下面的等级是给另外择日办的人看的`);
  if (event === 'saomu' || event === 'jisi' || event === 'qifu') {
    const jie = event === 'qifu' && (f.lunarDay === 1 || f.lunarDay === 15) ? `农历${f.lunarDay === 1 ? '初一' : '十五'}` /* 中元、寒衣节这天去上香的也一样，免费的本来就这么认 */ : f.jieqi === '清明' || f.jieqi === '冬至' ? f.jieqi : f.lunarLabel === '七月十五' ? '中元' : f.lunarLabel === '九月初九' ? '重阳' : f.lunarLabel === '十月初一' ? '寒衣节' : f.lunarLabel === '十月十五' ? '下元节' : f.festival === '除夕' ? '除夕' : f.lunarDay === 1 ? '农历初一' : f.lunarDay === 15 ? '农历十五' : '';
    // D-0037 Q7 B：日子是定的，先说照常办、下面帮你挑时辰，等级放后
    if (jie && (event !== 'qifu' || jie.startsWith('农历'))) out.push(`这天是${jie}：按节令${event === 'qifu' ? '上香拜神' : event === 'saomu' ? '扫墓、上坟' : '拜祭祖先'}的，照习俗当天办，不必另挑日子，下面帮你挑时辰；下面的等级是给另外择日办的人看的`);
  }
  // D-0037 Q7 B：小年祭灶、正月初四到初八开市，同节令扫墓一个说法（不改等级）
  // 第十一轮 r19-4：清明前后立碑、修坟、添土是老习俗（不改等级）
  if (event === 'libei' && f.jieqi === '清明') out.push('这天是清明：按节令立碑、修坟、添土的，照习俗当天办，不必另挑日子，下面帮你挑时辰；下面的等级是给另外择日办的人看的');
  // 修坟和立碑同一个说法；这一项里还有迁坟，迁坟动棺照旧看等级（盲审四 v11m-1）
  if (event === 'gaizang' && f.jieqi === '清明') out.push('这天是清明：按节令修坟、添土的，照习俗当天办，不必另挑日子，下面帮你挑时辰；下面的等级是给要迁坟的人看的');
  const ff = folkFixedOf(event, f.lunarMonth, f.lunarDay);
  if (ff && !out.some((x) => /^这天是\S+：按节令/.test(x))) out.push(`${folkFixedSay(event, ff)}；下面的等级是给另外择日办的人看的`);
  return out;
}
/** 按事判一天：新名字的入口按旧判定（SAME_RULE），剃胎头另加提醒、初五三十不宜；另加民俗、节令提醒（不改等级）。 */
/** 《剋择讲义》只提醒的几句（1.29.0 D-0025；1.30.0 按这件事自己的表、办事地、填没填过世的人与坟，D-0026）。 */
function b5Notes(event: EventId, f: DayFacts, c: B5Ctx = {}): string[] {
  const hb = huibiOf(ruleOf(event), f).length ? [ruleOf(event) === 'chuling' ? HUIBI_HOME_CHULING : HUIBI_HOME] : [];
  return [...b050Note(b050Of(event, f, c)), ...hb];
}
/** 办事地与「我家」里和《剋择讲义》有关的几样（日月食、真灭没按办事地；做功德表要填了过世的人；附葬祖坟看坟的坐向）。 */
const b5CtxOf = (event: EventId, zhu?: Zhu, tz?: Tz): B5Ctx => {
  const z = zhuFor(event, zhu);
  return { ...(tz?.zone ? { zone: tz.zone } : {}), ...(z?.wang ? { wang: true } : {}), ...(z?.fen ? { fen: z.fen, jian: z.jian } : {}) };
};
export function judgeAs(event: EventId, date: string, couple?: Couple): Judged {
  const j1 = judge(ruleOf(event), date, couple);
  // 1.29.0（D-0025）：《剋择讲义》可制、两书相反的只提醒；入殓、出殡、下葬当天有人要回避（家庭版只提一句、不点名，第 18 点）
  // 1.30.0：按这件事自己的表（室内装修按修宅表、新入口按各自的表），不再按 SAME_RULE 指过去的那件事
  // 1.30.0（ZHENGLI N4）：订婚填了女方生肖，这个月是女方的槟榔杀月的提醒一句
  const bl = ruleOf(event) === 'dinghun' && couple?.bride && binlangMonth(couple.bride, j1.facts.monthNo) ? [`这个月是女方（属${ZODIAC.find((z) => z.zhi === couple.bride)?.animal}）的槟榔杀月：闽台俗说只忌订婚纳采、送聘，台湾最嫌，漳州、厦门一带不拘；书说可以制化（只提醒）`] : [];
  // 1.31.0（D-0027 第 6 条）：槟榔杀日三类（正槟榔杀、槟榔三杀、盘隔山杀），按女方生肖逐日只提醒
  const bd = ruleOf(event) === 'dinghun' && couple?.bride ? binlangDay(couple.bride, j1.facts.zhi) : null;
  // 槟榔杀月里又逢槟榔杀日的并成一句（分享「要留意」条数有限）
  if (bd && bl.length) bl[0] = bl[0].replace('的槟榔杀月：', `的槟榔杀月，这天又是槟榔杀日（${bd}）：`);
  else if (bd) bl.push(`这天是女方（属${ZODIAC.find((z) => z.zhi === couple!.bride)?.animal}）的槟榔杀日（${bd}）：闽台俗说只忌订婚纳采、送聘，台湾最嫌，漳州、厦门一带不拘；书说可以制化（只提醒）`);
  // 第二十轮 L4：按女方生肖的槟榔杀日和按日子干支的那一句说的是一件事，并成一句（干支那句的「宪书不忌」「取禄贵人化解」接在后面）
  const gzBl = bd ? j1.cautions.find((c) => /^\S\S日是闽台俗说的槟榔杀日/.test(c)) : undefined;
  if (gzBl) bl[bl.length - 1] = bl[bl.length - 1].replace(/（只提醒）$/, `；按日子干支（${gzBl.slice(0, 2)}）也是槟榔杀日，${/宪书不忌/.test(gzBl) ? '官修宪书不忌' : '取禄、贵人化解就可以用'}（只提醒）`);
  const j1b = gzBl ? { ...j1, cautions: j1.cautions.filter((c) => c !== gzBl) } : j1;
  const b5 = b5Notes(event, j1b.facts);
  const j0 = b5.length ? { ...j1b, cautions: [...j1b.cautions, ...b5] } : j1b;
  const folk = folkNotes(event, j0.facts);
  // 第五轮 F-21：「清明当日：俗例扫墓，不拘日表」和节令那一句说的是一件事，留白话那一句
  const j = folk.length || bl.length ? { ...j0, cautions: [...j0.cautions.filter((c) => !c.startsWith('清明当日：俗例扫墓')), ...folk, ...bl] } : j0;
  // 第二十轮 M4：烧灵屋、入灵屋沿用安灵的日表，「安灵（安神主、安牌位）……」那句只给安灵本身
  if (event === 'hulingcuo' || event === 'rulingcuo') return { ...j, cautions: j.cautions.filter((c) => !c.startsWith('安灵（安神主')) };
  // 第七轮 x11（fix14 K11）：「初五剃胎头」只说婴儿胎发，大人理发不提（剃胎头另在下面单说）
  if (event === 'titou') return { ...j, cautions: j.cautions.filter((c) => !c.startsWith('初五日剃胎头')) };
  if (event !== 'titai') return j;
  const tj = TITAI_JI[j.facts.lunarDay];
  // 第五轮 F-72：逢丁才说「满月逢丁挪一天」，农历十五才说十五两说（接口里也不再天天带）
  const notes = [j.facts.ganzhi.startsWith('丁') && TITAI_NOTES[0], j.facts.lunarDay === 15 && TITAI_NOTES[1]].filter((x): x is string => !!x);
  const cautions = [...j.cautions.filter((c) => !c.includes('剃头忌每月十五日') && !c.startsWith('初五日剃胎头')), ...notes];
  return tj ? { ...j, level: '忌', reasons: [], ji: [tj, ...j.ji], cautions } : { ...j, cautions };
}
/**
 * 同级排后的俗忌（1.26.0，D-0022 第 8、9 点；只改先后，不改等级）：民间习俗提醒（鬼月、中元、正月初一初三元宵、清明除夕办喜事、大年初一看病）、
 * 闽台通书（《剋择讲义》）另列的嫁娶忌、寅日丧事「寅不祭祀」。「最吉」卡同级有别的日子时就不挑这几天。
 */
export const sujiOf = sujiDay;
/**
 * 1.26.0（D-0022 第 1 点）：交节当天没有能用的时辰，最多算「平」（不进最吉、本月最好与全年好日子）。
 * 1.27.0（D-0023 第 2 点）：不限交节当天——按这件事的时段（usableWindow）看，时段里一个能用的都没有就最多「平」。tierTrace（src/domain/plain.ts）认这一句。
 */
/** 1.34.0：说忌的旧书讲究叠到降一等时的一句（白话，家庭版、师傅单同一句）。 */
export const NO_HOUR_WHY = '这件事的时段里没有能用的时辰，最多算「平」';
/** 综合评级（按 UI 的事）：剃胎头初五、三十最多算凶（B-29）。relax 只给全年视图的参考用。 */
/** 1.26.0：交节当天没有能用的时辰最多算「平」；只有交节以后能用的、逢俗忌的，同级排最后（排序键第一项）。 */
/**
 * 1.40.0（D-0035 F30 B、F08 B，R-YXJ-2D0-006）：同级排后（不改等级）——冲宅主（主事人，山重类已降一等）、主事人本命日；
 * 安床冲夫妻里另一位（不主事的那位只提醒，两个人睡的床同级排后、不当首选）。选日子、入宅日课、装修入伙日课都按这个排序键。
 */
const xzBack = (event: EventId, z: AlmanacZonghe): string[] => [
  z.xz?.minor.some((x) => /^日支\S冲(事主|女主人)本命/.test(x)) && '冲主事人的生肖',
  z.xz?.notes.some((x) => x.startsWith('本命日（')) && '主事人的本命日',
  event === 'anchuang' && z.xz?.notes.some((x) => /^只提醒：日支\S冲(事主|女主人)本命/.test(x)) && '冲夫妻里另一位的生肖',
].filter((x): x is string => !!x);
/**
 * D-0037 Q3 B（第九轮 z6-B5、v13-B6、v15-B3）：宴客（满月酒、百日同）逢赤口、「会客主破家」日，书点名忌这件事的伏断、横天伏断——同级排后（等级不变）。
 * 返回卡上说的名目（进 zonghe.back，页面「这天逢……，同级排在后面」）。
 */
export function shuBack(event: EventId, why: string[], cautions: string[], ji: string[] = []): string[] {
  const yk = ruleOf(event) === 'yanke';
  return [
    yk && why.some((w) => /^这天是赤口日（/.test(w)) && '赤口日（请客摆酒古书说忌）',
    yk && cautions.some((c) => c.startsWith('这天是「会客主破家」日')) && '「会客主破家」日（请客有的书说忌）',
    cautions.some((c) => c.startsWith('这天逢横天伏断')) && '横天伏断（书点名这件事忌）',
    ji.some((x) => /^伏断日\S*：\S*所忌/.test(x)) && '伏断日（书点名这件事忌）',
  ].filter((x): x is string => !!x);
}
/** D-0037 Q1 B：婚嫁、订婚、入宅、开业、宴客（满月酒、百日同）逢这几样俗忌，有低一档但不逢俗忌的日子时不当第一张（跨档排后，等级不变；almanacShared compareZonghe 认 zonghe.jump）。 */
const JUMP_EV = new Set<EventId>(['jiaqu', 'dinghun', 'banjia', 'kaiye', 'yanke']);
const JUMP_RE = /^民间习俗：(正月初一（春节）一般不办喜事|正月初三俗称「赤狗日」|正月十五元宵|除夕在家团圆守岁)/;
export const jumpOf = (event: EventId, cautions: string[]) => (JUMP_EV.has(ruleOf(event)) ? sujiNames(cautions.filter((c) => JUMP_RE.test(c))) : []);
export function zongOf(event: EventId, j: Pick<Judged, 'date' | 'level'> & { cautions?: string[]; ji?: string[] }, f: DayFacts, dz?: AlmanacDuizhao, zhu?: Zhu, couple?: Couple, relax = 0, tz?: Tz): AlmanacZonghe {
  let z = zongheOf(j.date, ruleOf(event), j.level, f, dz, zhuFor(event, zhu, couple), couple, relax, { ui: event, zone: tz?.zone });
  if (event === 'titai' && TITAI_JI[f.lunarDay]) z = { ...z, tier: TIERS.indexOf(z.tier) < TIERS.indexOf('凶') ? '凶' : z.tier, why: [...z.why, TITAI_WHY] };
  const hc = hourCaution(event, j.date, zhu, couple, z.tier, tz);
  const none = noHourDay({ cautions: hc });
  if (none && TIERS.indexOf(z.tier) < TIERS.indexOf('平')) z = { ...z, tier: '平', why: [...z.why, NO_HOUR_WHY] };
  // 1.28.0（D-0024 第 16 点，R-YXJ-1R0-016）：婚嫁逢农历七月（鬼月）、中元，在俗忌之外再排后一位（闽台通书嫁娶忌很多日子都有，只排后一位压不过它们）；选日子、日课单、预告同一排序
  // 1.40.0（D-0035 F30 B）：鬼月排后扩到开业开张
  const guiyue = (event === 'jiaqu' || event === 'kaiye') && guiyueDay(j.cautions) ? 1 : 0;
  const xb = xzBack(event, z);
  // D-0036 第 10 条：安床同级都排后时，除夕、正月初一比冲夫妻里另一位那天更靠后（首选冲另一位那天）——俗忌之外再排后一位
  const nian = event === 'anchuang' && (f.festival === '除夕' || (f.lunarMonth === 1 && f.lunarDay === 1)) ? 1 : 0;
  // 没带 cautions 的调用（今日页宜栏）按同一份判语补上，免得今日页和选日子等级不一
  const jc = j.cautions && j.ji ? { cautions: j.cautions, ji: j.ji } : judgeAs(event, j.date, couple);
  const cs = j.cautions ?? jc.cautions;
  const sb = shuBack(event, z.why, cs, jc.ji);
  const back = (none || hc.some((c) => LATE_RE.test(c)) ? 1 : 0) + (sujiOf(j.cautions) ? 1 : 0) + guiyue + nian + xb.length + (sb.length ? 1 : 0);
  // 1.34.0（D-0031，R-YXJ-1X0-001）：只提醒的旧书讲究放进结论——说忌的每条同级排后、说吉的排前；说忌的同一天两条以上降一等。
  const s = stackTips(z, cs, event);
  const jump = jumpOf(event, cs);
  return { ...s, key: [s.key[0] - back, ...s.key.slice(1)], ...(xb.length || sb.length ? { back: [...xb, ...sb] } : {}), ...(jump.length ? { jump } : {}) };
}
const HC_MEMO = new Map<string, { out: string[]; use: string; few?: string }>();
/**
 * 能用的时辰（1.27.0，D-0023 第 2 点；1.23.0 O-01、1.26.0 只看交节日）：按这件事的时段（usableWindow：开业签约 7–19、出行 5–21、丧事 5–19……）
 * 看还有没有能用的时辰（不凶、不犯这件事专门忌的、不在交节前）。时段里一个都没有：卡上先说「只有夜里……能用」或「这天没有能用的时辰」，
 * 等级最多「平」（zongOf）；交节当天时段里只剩一两个的，同级排后；交节前按上个月更差的，写一句（日子等级不变）。
 * tier：这天先按几部书合看的等级——不是交节日、又不是好日子（丧事「平」也算）的不必看时辰，省得逐日排时辰盘。
 */
/**
 * 第二十轮 H2：页面上的「每部书怎么说」不出书页、期号；沿用别的事日表的（烧灵屋、入灵屋沿用安灵，做寿材沿用开生坟）不说「安灵另按」「修生基另按」。
 */
export function listQuoteOf(q: string, event: EventId): string {
  return q
    .replace(/（(修生基|安灵)另按[^）]*）/g, (m, w: string) => ((w === '修生基' ? 'shengji' : 'anling') === event ? m : ''))
    .replace(/[，,]\s*书页\s*[\d–\-、]+/g, '')
    .replace(/书页\s*[\d–\-、]+/g, '')
    .replace(/第[一二三四五六七八九十]+期/g, '');
}
/**
 * 篇里那几句录文时中间省了的，补全（盲审七 y59f-1）。页上写「这一篇怎么说」，不标「原文」。
 * 出处：《玉匣记》五条照 sources/text/yuxiaji.wikisource-r2637999.wiki「民俗吉凶日篇」同名各篇，逐句核过（tests/round-blind7-M2），只转简体、断句，「船蓬」写作「船篷」；
 * 拆屋一条《玉匣记》没有，照《鳌头通书》卷四书页 237（docs/sources/data/B013-v4-jiri.json「拆屋吉日」）。
 */
const QUOTE_FULL: Partial<Record<EventId, [string, string][]>> = {
  /* 写真画像吉日 */ xiezhen: [['天月德、天恩……生气、', '天月德、天恩、天福、福生、福厚、要安、圣心、天瑞、生气、']],
  /* 起缸作染吉日 */ ranbu: [['天月德合……及除', '天月德合、天月恩、显星，上吉；益后、续世、生气、福生、母仓、天地正转，及除']],
  /* 修造舟揖吉日 */ zaochuan: [['触水龙日……船开头', '触水龙日、大恶时及天翻地覆时。造船起工与修造起工日同；合底、起廒安梁头与竖柱、上梁日同；船开头'], ['受死日。新船下水', '受死日。盖船篷与盖屋日同，忌天火、天贼、八风、破日。船舱宜伏断、收、闭日，忌执、破日。新船下水'], ['出行日同，申日不宜', '出行日同，宜、忌与修造日同，申日不宜']],
  /* 养浴蚕吉日，附出蚕吉日 */ yangcan: [['癸酉……甲寅，戊午', '癸酉，庚辰，乙酉，甲午，乙巳，甲申，壬午，乙未，癸卯，丙午，丁未，戊申，甲寅，戊午']],
  /* 《鳌头通书》 */ chaiwu: [['，除、破日；', '，另加除日、破日；']],
  /* 平基吉日「宜忌同前」，接的是动土开基吉日那一篇 */ pingji: [['天贼……与建', '天贼、月建与天地转杀、九土鬼与建']],
};
/** 「每部书怎么说」里那一篇的宜忌：日子列全，和判定用的名单同一份，读者能自己核对（盲审七 y59f-1）。只管文字，不碰判定。 */
export function quoteFor(er: { id: EventId; list?: Set<string>; byMonth?: Record<number, Set<string>>; listQuote?: string }, event: EventId): string {
  let q = listQuoteOf(er.listQuote ?? '', event).replace(/逐月开列（主日、外日）/, '逐月开列');
  for (const [a, b] of QUOTE_FULL[er.id] ?? []) q = q.replace(a, b);
  const add = (t: string) => { q = `${q.replace(/。$/, '')}。${t}`; };
  if (er.byMonth) {
    q = q.replace(/（正月：[^）]*）/, '').replace(/正月：.*$/, '');
    add(['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'].map((m, i) => `${m}月：${[...(er.byMonth![i + 1] ?? [])].join('，') || '没有'}`).join('；') + '。');
  } else if (er.list?.size) {
    const all = [...er.list], run = /(?:[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥](?:，|……)?){3,}/;
    if (all.every((x) => q.includes(x)) && !q.includes('……')) return q;
    if (run.test(q)) q = q.replace(run, all.join('，'));
    else { q = q.replace(/ ?\d+ 日(?=[。；，])/, ''); add(`列出的 ${all.length} 天：${all.join('，')}。`); }
  }
  return q;
}
function hourCaution(event: EventId, date: string, zhu?: Zhu, couple?: Couple, tier: ZongTier = '次吉', tz?: Tz): string[] {
  return hourInfo(event, date, zhu, couple, tier, tz).out;
}
/** 时段里能用的时辰写成钟点（第七轮 C1：海外与北京等级不同时说「按你所在地的钟点，这天 7–11 点有能用的时辰」）；跨交节的从交节那一刻算。 */
const clockOf = (m: number) => { const x = ((m % 1440) + 1440) % 1440; return x % 60 ? `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}` : String(x / 60); };
function hourInfo(event: EventId, date: string, zhu?: Zhu, couple?: Couple, tier: ZongTier = '次吉', tz?: Tz): { out: string[]; use: string; few?: string; till?: number } {
  // 第六轮 O-06：带时区的按当地钟点（与时辰盘 shichenOf 同一换算）：交节时刻换成当地这一天的第几分钟，当地这天开始前已交节的就没有交节前的时辰
  const sh = tz ? tz(date) : 0;
  const b0 = beforeJieOf(date, ruleOf(event), zhuFor(event, zhu, couple), couple, undefined, { ui: event, zone: tz?.zone });
  const jl = b0 ? b0.jie.min + sh : -1;
  const b = b0 && jl >= 0 ? { ...b0, jie: { ...b0.jie, min: Math.min(jl, 1500) } } : null;
  // 回归 C-08：「平」也看（平日也会当「相对好一点」、可以考虑），时段里没有能用的不当好日子
  if (!b && !(TIERS.indexOf(tier) <= 2)) return { out: [], use: '' };
  const key = `${event}|${date}|${sh}|${JSON.stringify(zhu ?? null)}|${JSON.stringify(couple ?? null)}`;
  const hit = HC_MEMO.get(key);
  if (hit) return hit;
  if (HC_MEMO.size > 20000) HC_MEMO.clear();
  const hours = shichenOf(date, ruleOf(event), zhuFor(event, zhu, couple), couple, sh, event).hours;
  const win = usableWindow(event);
  // 创始人 2026-12-18（D-0035 追加，R-YXJ-2D0-009）：婚嫁刑破害新人的时辰（F19 不推荐）仍算「能用」，日子不因此降等；页面、分享、日课单退一步列出（hourSay xphFallback）
  const ok = (h: (typeof hours)[number], i: number) => (!b || 120 * i + 60 > b.jie.min) && !/凶/.test(h.verdict) && !evFlawed(h);
  const inWin = hours.filter((h, i) => ok(h, i) && win.includes(h.zhi));
  const spans: [number, number][] = [];
  for (const h of inWin) {
    const i = hours.indexOf(h);
    const [s0, e0] = [Math.max(120 * i - 60, b ? b.jie.min : -60), 120 * i + 60];
    const last = spans[spans.length - 1];
    if (last && last[1] === 120 * i - 60) last[1] = e0;
    else spans.push([s0, e0]);
  }
  const use = spans.map(([s0, e0]) => `${clockOf(s0)}–${clockOf(e0)} 点`).join('、');
  const outWin = hours.filter((h, i) => ok(h, i) && !win.includes(h.zhi));
  const span = windowText(win);
  const list = (hs: typeof hours) => hs.map((h) => PERIOD[h.zhi]).join('、');
  const okRec = inWin.filter((h) => !noRec(h));
  const toSay = okRec.length ? okRec : inWin; // 交节那天说「只有几点能用」的，也不把时辰盘上标「不推荐」的算进去（盲审五 w28m-1）；几个能用、等级、先后不变
  let out: string[] = [];
  if (b) {
    // 第四轮 O-18：「月破（破日）」「破日」只说一次；先说犯什么再说只到几等
    const more = b.more.filter((x, i) => !b.more.some((y, k) => k !== i && y !== x && y.includes(x))).slice(0, 2);
    // 第八轮 D3-3（x15、k22）：海外按当地钟点算的，交节时刻也写当地几点（括号里北京时间），不说「只有北京时间 22:10 以后能用」
    const clock = sh && jl >= 0 && jl < 1440 ? `当地 ${Math.floor(jl / 60)}:${String(jl % 60).padStart(2, '0')}（${b0!.jie.clock.replace(/^前一天/, '')}）` : b.jie.clock.replace(/^前一天/, '');
    // 海外写当地几点（交节时刻 clock 仍是北京时间，页面另注当地）
    const hhmm = sh ? ['', String(Math.floor(b.jie.min / 60)), String(b.jie.min % 60).padStart(2, '0')] : /(\d+):(\d{2})/.exec(b.jie.clock);
    const named = (hs: typeof hours) => hs.map((h) => { const i = hours.indexOf(h); return 120 * i - 60 < b.jie.min && hhmm ? `${h.zhi}时后段（${hhmm[1]}:${hhmm[2]} 以后，${hourTag(h.zhi)}）` : PERIOD[h.zhi]; }).join('、');
    // 第六轮回归 A-45：「只到「凶」」不通，说「会落到」（选日子结论下、留意栏、日课单同一句）
    // 第九轮 X5（u5-B1）：说的是交节以前那几个时辰，不是整天（原「按上个月算这天犯月破」读着像整天犯月破）
    const pre = b.worse ? `交节以前的时辰按上个月算，${more.length ? `犯${more.join('、')}，` : ''}会落到「${b.tier}」，不用` : '交节以前的时辰仍属上个月，不推荐';
    if (!inWin.length && !outWin.length) out = [`这天没有能用的时辰：${clockGap(clock)}才交${b.jie.name}，${pre}；交节以后的时辰也不合适`];
    // 第六轮 C-06（我家组）：点名是哪个时辰，跨交节的写「X时后段（22:10 以后）」；F-14：不说整个时辰
    else if (!inWin.length) out = [`只有${clockGap(clock)}以后能用：那时才交${b.jie.name}，${pre}；这件事一般在 ${span}办，这段时间里没有能用的时辰，交节以后能用的只有${named(outWin)}`];
    // fix16 B3-23（k7）：交节在这件事的时段开始以前（如凌晨 3:40 交、时段 7–19 点），时段里的时辰本来就都在交节以后，不说「只有 3 时 40 分以后能用」（读着像白天不能办），直说时段里能用的是哪几个
    else if (inWin.length <= 2 && b.jie.min <= 120 * '子丑寅卯辰巳午未申酉戌亥'.indexOf(win[0]) - 60) out = [`只有${named(toSay)}能用：这件事一般在 ${span}办，别的时辰都不合适`]; // 第十轮复测 p29-6：凌晨交节和白天能不能用没关系，不拿它当理由（交节钟点撕页上另有一句）； 第十轮 v12-N5：同一句不把能用的时辰说两遍
    // fix16 B3-23、B3-15（k7、k6）：同一句里交节钟点只说一次（后半句说「那时」），海外注当地时间也只注一次
    else if (inWin.length <= 2) out = [`只有${clockGap(clock)}以后能用：那时才交${b.jie.name}，${pre}；交节以后 ${span}里能用的只有${named(toSay)}`];
    // 第十轮 p29-6：交节在这件事的时段开始以前（凌晨 3:40），白天办的都在交节以后，一句说完，不讲旧月怎么算
    else if (b.worse && b.jie.min <= 120 * '子丑寅卯辰巳午未申酉戌亥'.indexOf(win[0]) - 60) out = [`${clockGap(clock)}交${b.jie.name}，${span}办的都在交节以后，不受影响`];
    else if (b.worse) out = [`${clockGap(sh ? clock : b.jie.clock)}交${b.jie.name}：交节以前（时辰在这之前）办的仍属上个月，按上个月算这天${more.length ? `犯${more.join('；')}，` : ''}会落到「${b.tier}」；交节以后的时辰按这个月算`];
  } else if (!inWin.length) {
    // fix15 T3（u3）：时辰盘上标吉、只因这件事另有忌（婚嫁的孤辰寡宿等）不能用的，点名，不说「十二个时辰都不合适」（盘上明明标吉）
    const flawed = hours.filter((h) => !/凶/.test(h.verdict) && evFlawed(h));
    out = outWin.length ? [`只有${list(outWin)}能用：这件事一般在 ${span}办，这段时间里没有能用的时辰`] : [flawed.length ? `这天没有能用的时辰：时辰盘上不凶的只有${flawed.map((h) => `${h.zhi}时（标「${h.verdict}」）`).join('、')}，这件事另有忌，也不能用` : '这天没有能用的时辰：十二个时辰都不合适'];
  }
  // 第八轮第二轮 pick#17（X3-2）：不是交节日、时段里能用的只剩一两个，给页面注一句（不进 cautions，不改等级、先后）
  // 第九轮 X5（u3-T3）：婚嫁只剩一两个时辰的，说清是接亲出门的时辰，不是整场婚礼
  // 第九轮 X9（v11-T1）：婚嫁时段里只剩和新人刑破害的时辰（退一步才用）的，卡上也说一句，不等分享才发现
  // 补做2（x6-B3）：卡上这句和推荐时辰、核对单（hourSay xphSay）同一句；开头「＃」告诉 fewTag 不再冠「白天能用的时辰只有」
  const xpR = ['大吉', '吉', '次吉', '平'];
  const xpPick = [...inWin].sort((x, y) => xpR.indexOf(x.verdict) - xpR.indexOf(y.verdict) || win.indexOf(x.zhi) - win.indexOf(y.zhi))[0];
  const kindsOf = (hs: typeof inWin) => ['相刑', '相破', '相害'].filter((k) => hs.some((h) => (h.bad ?? []).some((b) => b.includes(`的生肖${k}`)))).join('、') || '不合';
  const xpKinds = kindsOf(xpPick ? [xpPick] : []);
  const xphOnly = !b && (event === 'jiaqu' || ruleOf(event) === 'dinghun') && !okRec.length && xpPick ? `＃${span}的好时辰都和新人${kindsOf(inWin)}，实在要用这天，可退一步用${PERIOD[xpPick.zhi].replace(/）$/, `；也和新人${xpKinds}）`) /* 第九轮回归 N4 */}，介意的另挑一天` : undefined;
  const few = xphOnly ?? (!b && okRec.length && okRec.length <= 2 ? `${okRec.map((h) => PERIOD[h.zhi]).join('、')}${event === 'jiaqu' ? '，指接亲出门的时辰，其余流程不受限' /* 第九轮回归 N4：不接在时辰括号后面再起括号 */ : ''}` : undefined);
  // 好时辰到几点为止；一直到这件事的时段末尾的不写（decisive.ts goneToday）
  const last = (okRec.length ? okRec : inWin).slice(-1)[0];
  const till = last && last.zhi !== win[win.length - 1] ? 2 * '子丑寅卯辰巳午未申酉戌亥'.indexOf(last.zhi) + 1 : undefined;
  const info = { out, use, ...(few ? { few } : {}), ...(till ? { till } : {}) };
  HC_MEMO.set(key, info);
  return info;
}
function judgedOf(j0: Judged, event: EventId, zhu?: Zhu, couple?: Couple, tz?: Tz): AlmanacJudgedData {
  // 1.30.0（D-0026）：办事地不是北京、填了过世的人或坟的，《剋择讲义》那几句按这些重说（日月食、真灭没按办事地；做功德表；古墓杀）
  const c5 = b5CtxOf(event, zhu, tz);
  const j = Object.keys(c5).length ? (() => { const d0 = b5Notes(event, j0.facts); const d1 = b5Notes(event, j0.facts, c5); const at = j0.cautions.findIndex((c) => d0.includes(c)); const rest = j0.cautions.filter((c) => !d0.includes(c)); return { ...j0, cautions: at < 0 ? [...rest, ...d1] : [...rest.slice(0, at), ...d1, ...rest.slice(at)] }; })() : j0;
  // 交节前按上个月这天的判语（1.26.0，D-0022 第 1 点：出日课定在交节前的时辰，等级与理由按上月写）
  const old = beforeJieOf(j.date, ruleOf(event), zhuFor(event, zhu, couple), couple, j.facts, { ui: event, zone: tz?.zone })?.old;
  const zonghe = zongOf(event, j, j.facts, undefined, zhu, couple, 0, tz);
  const d: AlmanacJudgedData = {
    ...(old ? { jieOld: { level: old.level, reasons: old.reasons, zonghe: old.zonghe } } : {}),
    date: j.date,
    level: j.level,
    reasons: j.reasons,
    cautions: [...j.cautions, ...hourCaution(event, j.date, zhu, couple, zonghe.why.includes(NO_HOUR_WHY) ? '次吉' : zonghe.tier, tz)],
    ...(({ few, till }) => ({ ...(few && !/凶/.test(zonghe.tier) && !(zonghe.tier === '平' && few.startsWith('＃')) /* 「平」只有一两个时辰能用的也写（34d-1：卡上写只有 7–9 点，牌上没写） */ ? { few } : {}), ...(till ? { till } : {}) }))(hourInfo(event, j.date, zhu, couple, zonghe.why.includes(NO_HOUR_WHY) ? '次吉' : zonghe.tier, tz)),
    ji: j.ji,
    lunarLabel: j.facts.lunarLabel,
    ganzhi: j.facts.ganzhi,
    jianchu: j.facts.jianchu,
    zonghe,
  };
  // 1.29.0（D-0025 第 18 点）：当天回避（的呼、太岁压、移柩周堂）——只给师傅的日课单印，家庭版页面只用上面那一句
  // 好日子只有一两段能用的：其中最好的一段在这里算一次，各页、会员免费同一个说法（N09f-5）
  const oh = isGood(d) ? onlyHours(d, event) : ''; // 没有「只有几点能用」的不去排时辰（全年一次要判几百天）
  const bst = oh ? bestIn(oh, hourAt(event, d.date, d.cautions, zhu, couple, tz).hour) : undefined;
  if (bst) d.best = bst;
  const hb = huibiOf(ruleOf(event), j.facts);
  if (hb.length) d.huibi = hb;
  if (SOON_SANG[event]) d.soon = SOON_SANG[event];
  const rc = ruleChangeOf(event, j.date, couple, zhu);
  if (rc) d.change = rc;
  // 1.30.0（ZHENGLI 16B-41、16C-05）：师傅核对单上的资料（安后土吉凶方、大小月建），只印核对单
  const zl = ziliaoOf(event, j.facts, zhuFor(event, zhu, couple)?.fen);
  if (zl.length) d.ziliao = zl;
  // 第七轮 C1（x18、x16；O-06 不变）：海外按当地钟点判出的等级和按北京时间不同的那天，给出北京的等级与当地能用的钟点，页面直说
  const sh = tz ? tz(j.date) : 0;
  // 只比钟点：办事地（日月食、真灭没）照旧按当地
  const bj = sh ? zongOf(event, j, j.facts, undefined, zhu, couple, 0, tz?.zone ? Object.assign(() => 0, { zone: tz.zone }) : undefined).tier : zonghe.tier;
  if (bj !== zonghe.tier) d.tzDiff = { bj, hours: hourInfo(event, j.date, zhu, couple, '次吉', tz).use };
  // 不算整年那几条时的等级（1.25.0，D-0021 第 4、5 点「退一步」；只作参考，等级不变）
  const u = unYearOf(d, event, zhu, couple, true, tz);
  return noYxj(u ? { ...d, zonghe: { ...d.zonghe!, unYear: u } } : d, event);
}
/**
 * 第九轮 X1（D-0035 F03 D）：室内装修不借《玉匣记》动土篇——这一篇的理由、忌、名单不出（等级、先后照旧，level 只留给基线）。
 * 第九轮 DB 组：别的书的提醒（《中华择吉》动土建屋忌、犯土，《臞仙》《鳌头》土痕等）不是动土篇，超出 F03 D 口径，照旧列（只提醒，收在旧俗讲究里）。
 */
function noYxj(d: AlmanacJudgedData, event: EventId): AlmanacJudgedData {
  if (!NO_YXJ.has(event)) return d;
  return { ...d, reasons: [], ji: [], ...(d.jieOld ? { jieOld: { ...d.jieOld, reasons: [] } } : {}) };
}

function judgedMonth(month: string, event: EventId, couple?: Couple, zhu?: Zhu, tz?: Tz) {
  return Array.from({ length: daysIn(month) }, (_, i) => {
    return judgedOf(judgeAs(event, `${month}-${pad(i + 1)}`, couple), event, zhu, couple, tz);
  });
}

export function eventMonth(month: string, event: EventId, couple?: Couple, zhu?: Zhu, tz?: Tz): AlmanacEventAnswer & { usesShan?: boolean } {
  const days = judgedMonth(month, event, couple, zhu, tz);
  // 「最近的好日子」先找次吉以上；只有「平」的话，再往后看半年有没有更好的，没有才给最近的平日（AI 用户 u3：「最近」指向勉强日）。
  let nextGood: string | null = null;
  let nextFlat = false;
  // 第八轮 F50（D-0035 推荐 A）：丧事「最近的好日子」和日课单、选日子列表同一个算法——算到「平」，俗忌日、冲过世的人的日子排后（有别的日子时不当最近那一天）
  let sangFirst: { date: string; flat: boolean; t: number } | null = null;
  // D-0037 Q1 B：喜事逢初一、赤狗、元宵、除夕的（zonghe.jump），往后有不逢的（「平」也算）就不当「最近的好日子」
  let jumpFirst: { date: string; flat: boolean; top: boolean } | null = null;
  if (!days.some(isGood)) {
    const [y, m] = month.split('-').map(Number);
    let flat: string | null = null;
    let flatK = 0;
    for (let k = 1; k <= 36 && !nextGood && !(flat && k > flatK + 6); k++) {
      const d = new Date(Date.UTC(y, m - 1 + k, 1));
      const mm = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
      if (mm > MAX_MONTH) break;
      for (let i = 1; i <= daysIn(mm) && !nextGood; i++) {
        const j = judgeAs(event, `${mm}-${pad(i)}`, couple);
        const jd = { level: j.level, zonghe: zongOf(event, j, j.facts, undefined, zhu, couple, 0, tz) };
        // 1.26.0：没有能用时辰的不算；丧事不能等，最近一天能用的（「平」也算）就是
        if (!isGood(jd) || jd.zonghe.why.includes(NO_HOUR_WHY)) continue;
        if (URGENT_SANG.has(event) && (sujiOf(j.cautions) || chongWang(jd))) { sangFirst ??= { date: j.date, flat: tierOf(jd) === '平', t: chongWang(jd) ? 9 : TIERS.indexOf(tierOf(jd)) }; continue; }
        // D-0037 Q4 C：俗忌只同级排后——前面让开的俗忌日等级比这天好，就还是它
        if (URGENT_SANG.has(event) && sangFirst && sangFirst.t < TIERS.indexOf(tierOf(jd))) { (nextGood = sangFirst.date), (nextFlat = sangFirst.flat); break; }
        if (jd.zonghe.jump?.length) { jumpFirst ??= { date: j.date, flat: tierOf(jd) === '平', top: tierOf(jd) === '上吉' }; continue; }
        if (tierOf(jd) !== '平' || URGENT_SANG.has(event)) (nextGood = j.date), (nextFlat = tierOf(jd) === '平');
        else if (!flat) (flat = j.date), (flatK = k);
      }
    }
    if (!nextGood && sangFirst) (nextGood = sangFirst.date), (nextFlat = sangFirst.flat);
    if (!nextGood && jumpFirst?.top) (nextGood = jumpFirst.date), (nextFlat = false); // 上吉的按次吉排，仍在「平」前
    if (!nextGood && flat) (nextGood = flat), (nextFlat = true);
    if (!nextGood && jumpFirst) (nextGood = jumpFirst.date), (nextFlat = jumpFirst.flat);
  }
  const yearWarn = couple ? marriageYear(dayFacts(`${month}-15`).yearZhi, couple) : [];
  const mid = `${month}-15`;
  const zs = zhuFor(event, zhu, couple);
  const shanBlock = zs?.shan && classOf(ruleOf(event)) === '山重' ? shanNianSha(zs.shan, mid, dayFacts(mid)).filter((x) => /^(岁破|坐三煞)/.test(x)).map((x) => x.replace(/（.*$/, '').replace(/^坐/, '')) : [];
  const hun = event === 'jiaqu' && couple ? hunNoteOf(month, couple) : '';
  // 这件事看不看房子朝向（不看的，选日子页不显示「按哪一处的大门朝向挑」，AI 用户 u5、n1、n2、y3、m3）
  const usesShan = !NO_SHAN.has(event) && !!xiangzhuOf(mid, ruleOf(event), dayFacts(mid), { shan: '子' }).fushan;
  // 第五轮 F-44：立春前三四个月（10 月到次年 1 月）还没进入下一年，下一年房子朝向整年降一等的那几条提前说；
  // 拿下一年 3 月 1 日照常判一次，取它带的整年那几条，只作展示，等级不变
  const [yy, mo] = month.split('-').map(Number);
  const ny = mo >= 10 ? yy + 1 : mo === 1 ? yy : 0;
  const cur = new Set(days.flatMap((d) => d.zonghe?.xz?.minor ?? []));
  // 第六轮 F-83：葬事按坟的坐山，下一年整年不宜的（岁破、三煞、年克山家等，安葬是否决项）也提前说
  const grave = classOf(ruleOf(event)) === '葬事' && !!zs?.fen;
  const curV = new Set(days.flatMap((d) => d.zonghe?.xz?.veto ?? []));
  const nextXz = (ny && (zs?.shan || grave) && `${ny}-03` <= MAX_MONTH) ? judgedOf(judgeAs(event, `${ny}-03-01`, couple), event, zhu, couple).zonghe?.xz : undefined;
  const nextWhy = grave
    ? [...(nextXz?.veto ?? []), ...(nextXz?.minor ?? [])].filter((w) => /^房子坐向（\S+山）今年逢/.test(w) && !curV.has(w) && !cur.has(w))
    : (nextXz?.minor ?? []).filter((w) => w.startsWith('房子') && YEAR_DOWN(w) && !cur.has(w));
  // 第八轮 R9-1、R2-1（D-0035 F07 维持、说法写全原因）：整月一天都不能用时，这个月卡在哪几条（三分之一以上的日子都犯的，按犯的天数排，最多 4 条；原话，页面译白话）
  const cnt = new Map<string, number>();
  if (!days.some(isGood)) for (const d of days) for (const w of new Set([...(d.zonghe?.xz?.veto ?? []), ...(d.zonghe?.xz?.minor ?? []), ...(d.zonghe?.why ?? []).filter((x) => /，(不宜|降一等)$/.test(x)).map((x) => x.replace(/^另有 \d+ 条旧书讲究.*$/, '几条旧书讲究叠在一起，降一等'))])) cnt.set(w, (cnt.get(w) ?? 0) + 1);
  const monthWhy = [...cnt].filter(([, n]) => n * 3 >= days.length).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w]) => w);
  return { ruleset: RULESET_TAG, days, nextGood, ...(nextFlat ? { nextFlat } : {}), ...(monthWhy.length ? { monthWhy } : {}), yearWarn, usesShan, ...(shanBlock.length ? { shanBlock } : {}), ...(hun ? { hunNote: hun } : {}), ...(nextWhy.length ? { nextYearDown: { year: ny, why: nextWhy } } : {}) };
}

const MONTH_CN = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
/**
 * 婚嫁页顶部的合婚提示（D-0019 第 6 条）：婚凶年、每年对谁不利的月份。
 * 不另立规则：拿选日子降等用的 coupleChecks 逐年、逐个节气月试一遍，它说降等的就写出来，两处永远一致。
 */
export function hunNoteOf(month: string, couple: Couple): string {
  const f0 = dayFacts(`${month}-15`);
  const y0 = Number(month.slice(0, 4));
  const ZHI12 = ZODIAC.map((z) => z.zhi);
  const animal = (z: string) => ZODIAC.find((x) => x.zhi === z)!.animal;
  const years: string[] = [];
  for (const who of ['新郎', '新娘'] as const) {
    const z = who === '新郎' ? couple.groom : couple.bride;
    if (!z) continue; // 只知道一方（1.25.0 F-44）
    // 1.40.0：婚凶年、太岁冲新人改只提醒（tips），这里照样列出年份
    const minorOf = (y: number) => coupleChecks({ ...f0, yearZhi: ZHI12[(((y - 4) % 12) + 12) % 12] }, couple).tips;
    const all = Array.from({ length: 12 }, (_, k) => y0 + k);
    const ys = all.filter((y) => minorOf(y).some((x) => x.includes('婚凶年') && x.includes(who)));
    // 出处：《剋择讲义》另说的那一年注明（AI 用户 n3：2031 没注出处）
    const ke = ys.filter((y) => minorOf(y).some((x) => x.includes('婚凶年') && x.includes(who) && x.includes('《剋择讲义》')));
    if (ys.length) years.push(`${ys.join('、')}年，老讲究说${who}（属${animal(z)}）宜缓${ke.length && ke.length < ys.length ? `（其中 ${ke.join('、')}年出自《剋择讲义》）` : ''}`);
    // 当年太岁冲新人生肖（AI 用户 y3：2027 太岁冲新娘，全年降一等，顶部没写）
    const ts = all.filter((y) => minorOf(y).some((x) => x.includes('太岁冲') && x.includes(who)));
    if (ts.length) years.push(`${ts.join('、')}年太岁冲${who}（属${animal(z)}）`);
  }
  // 第五轮 F-99：直接说哪一年起不再逢婚凶年、太岁冲新人
  const allMinor = (y: number) => coupleChecks({ ...f0, yearZhi: ZHI12[(((y - 4) % 12) + 12) % 12] }, couple).tips;
  const clear = years.length ? Array.from({ length: 12 }, (_, k) => y0 + k).find((y) => !allMinor(y).some((x) => x.includes('婚凶年') || x.includes('太岁冲'))) : undefined;
  if (clear) years.push(`往后最近一个宜缓、太岁冲都不逢的是${clear}年`);
  const byWho = new Map<string, number[]>();
  for (let n = 1; n <= 12; n++)
    for (const x of coupleChecks({ ...f0, monthNo: n }, couple).minor) {
      const m = /^这个月.*对(.+?)不利/.exec(x);
      if (m) byWho.set(m[1], [...(byWho.get(m[1]) ?? []), n]);
    }
  // 节气月会被读成公历月（AI 用户 n4、m5）：注上大约从公历哪天起
  const months = [...byWho].map(([who, ns]) => `${ns.map((n) => `${MONTH_CN[n]}月（约${JIE_START[n]}起）`).join('、')}对${who}不利`);
  const parts = [...years, ...(months.length ? [`每年农历（按节气算）${months.join('；')}`] : [])];
  // 1.40.0（D-0035 F01 组合 A）：婚凶年、太岁冲新人只提醒、同级排后；对谁不利的月份仍降一等
  // 第八轮第二轮 share#6（T3.7）：页顶这句说人话，不说「只作提醒」「降一等」
  const tail = [years.length && '逢宜缓、太岁冲的年份照样能办，只在同样好的日子里排在后面', months.length && '对谁不利的月份里的日子差一些：原本上吉、次吉的仍可办，原本只是「平」的就成了「凶」'].filter(Boolean).join('；');
  return parts.length ? `按两人的生肖合婚：${parts.join('；')}。年份按立春换年（约2月4日）。${tail}。` /* 走查 2026-12-20：只看生肖、生年，不叫「八字」（推算里另有八字合婚）；日期写法和前面「约3月6日起」一样不空格 */ : '';
}
/** 节气月大约从公历哪天起（立春约 2 月 4 日起为正月……），只作对照。 */
const JIE_START = ['', '2月4日', '3月6日', '4月5日', '5月6日', '6月6日', '7月7日', '8月8日', '9月8日', '10月8日', '11月7日', '12月7日', '1月6日'];

/** 全年可办的日子（D-0019 第 6 条）：从 month 起 12 个月里次吉以上与「平」的日子，一次算完（12 个月约 400 天，桌面上 50–300 毫秒）。
 *  relief：整年降级（婚凶年、太岁冲新人、房子朝向逢年克山家／阴府太岁）时，不算这一条能办的日子与原因，只作参考展示，不改等级（第三轮 y3）。 */
/** tuiyibu：一整年一天都没有时，只犯整年一条、其余都到次吉以上的几天（葬事：不算整年那几条时不凶的最好 3 天）；1.25.0，D-0021 第 4、5 点「退一步」，等级不变。 */
export function eventYear(month: string, event: EventId, couple?: Couple, zhu?: Zhu, tz?: Tz): { ruleset: string; days: AlmanacJudgedData[]; relief?: { why: string[]; days: { date: string; tier: ZongTier }[] }; downOne?: { date: string; tier: ZongTier; why: string[] }[]; tuiyibu?: AlmanacJudgedData[] } {
  const [y, m] = month.split('-').map(Number);
  const days: AlmanacJudgedData[] = [];
  const why = new Set<string>();
  const relief: { date: string; tier: ZongTier }[] = [];
  // 婚嫁周末（1.23.0 F-06，只作展示）：只因一项降等才不能办的周末，写明犯了哪一条；等级不变
  const downOne: { date: string; tier: ZongTier; why: string[] }[] = [];
  const bad: AlmanacJudgedData[] = [];
  for (let k = 0; k < 12; k++) {
    const d = new Date(Date.UTC(y, m - 1 + k, 1));
    const mm = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
    if (mm > MAX_MONTH) break;
    for (let i = 1; i <= daysIn(mm); i++) {
      const jj = judgeAs(event, `${mm}-${pad(i)}`, couple);
      const j = judgedOf(jj, event, zhu, couple, tz);
      if (isGood(j)) days.push(j);
      else {
        const wd = new Date(`${j.date}T12:00:00Z`).getUTCDay();
        if (event === 'jiaqu' && couple && (wd === 0 || wd === 6)) {
          const hun = coupleChecks(jj.facts, couple);
          const t1 = !hun.veto.length && hun.minor.length ? zongOf(event, jj, jj.facts, undefined, zhu, couple, 1, tz).tier : null;
          if (t1 && isGood({ level: j.level, zonghe: { ...j.zonghe!, tier: t1 } })) downOne.push({ date: j.date, tier: t1, why: hun.minor.map((w) => w.replace(/，降一等$/, '')) });
        }
        if (j.zonghe?.unYear) bad.push(j);
        // 与 judgedOf 已算的是同一个结果；岁破、三煞这类整年不宜的这里不放宽（只进下面的「退一步」）
        const u = j.zonghe?.xz?.veto.some((v) => /^房子坐向（\S+山）今年逢/.test(v)) ? null : j.zonghe?.unYear;
        // 不利月不是整年那一条，只进「退一步」（1.26.0 第 6 点）
        if (!u || u.why.some((w) => HUN_MONTH.test(w))) continue;
        u.why.forEach((w) => why.add(w));
        if (isGood({ level: j.level, zonghe: { ...j.zonghe!, tier: u.tier } })) relief.push({ date: j.date, tier: u.tier });
      }
    }
  }
  const tuiyibu = days.length ? [] : tuiYiBu(bad, classOf(ruleOf(event)) === '葬事');
  return { ruleset: RULESET_TAG, days, ...(why.size && relief.length ? { relief: { why: [...why], days: relief } } : {}) /* 第八轮 R1-6：不算这一条也没有能办的日子时不给，页顶不说「看『不算这一条时』的」 */, ...(downOne.length ? { downOne } : {}), ...(tuiyibu.length ? { tuiyibu } : {}) };
}

/** 整年降级的项目：婚凶年、太岁冲新人（婚嫁）；房子朝向逢年克山家、阴府太岁（降一等；岁破、三煞不在内）。 */
export const YEAR_DOWN = (w: string) => /^今年（.年）/.test(w) || /^房子坐向（\S+山）今年逢(年克|阴府)/.test(w);
/** 婚嫁「这个月对新人（或父母、公婆）不利」（coupleChecks）。 */
const HUN_MONTH = /^这个月（节气月/;
/**
 * 不算整年降级那一条时这一天的等级（只作参考，不改等级）：把年份换成不犯这条的年份重算，当天、当月、各书照旧。
 * 房子朝向同年还逢岁破、三煞的不放宽。
 */
/** hard：连岁破、三煞、新安葬逢年克这类整年不宜的也不算（1.25.0「退一步」用）；不传时照旧不放宽这几条。 */
export function unYearOf(j: AlmanacJudgedData, event: EventId, zhu?: Zhu, couple?: Couple, hard = false, tz?: Tz): { tier: ZongTier; why: string[] } | null {
  const z = j.zonghe;
  if (!z) return null;
  // 1.26.0（D-0022 第 6 点）：婚嫁「退一步」另加只犯「对新人不利月」一条的日子（与婚凶年、太岁冲新人同算，月份那一条只给退一步，不进「不算整年那一条」）
  const hunY = event === 'jiaqu' ? z.why.filter((w) => YEAR_DOWN(w) || HUN_MONTH.test(w)) : [];
  const vetoY = (z.xz?.veto ?? []).filter((v) => /^房子坐向（\S+山）今年逢/.test(v));
  const shanY = [...(z.xz?.minor ?? []).filter(YEAR_DOWN), ...(hard ? vetoY : [])];
  if (!hunY.length && !shanY.length) return null;
  if (!hard && vetoY.length) return null;
  const f = dayFacts(j.date);
  let f2 = f;
  // 新人的婚凶年、不利月、太岁冲排在 coupleChecks 降等项的最前面（六害在后），不算它们就是跳过前几项
  const relax = hunY.length && couple ? hunY.length : 0;
  // 葬事看坟的坐山（与 xiangzhuOf 同）；室内装修不带坐山
  const zs = zhuFor(event, zhu, couple);
  const shan = classOf(ruleOf(event)) === '葬事' ? zs?.fen : zs?.shan;
  if (shanY.length && shan) {
    const g = [...GZ60].find((x) => !shanNianSha(shan, j.date, { ...f2, yearGanzhi: x }).length);
    if (!g) return null;
    f2 = { ...f2, yearGanzhi: g };
  }
  const tier = zongOf(event, j, f2, duizhaoOf(j.date, ruleOf(event), f), zhu, couple, relax, tz).tier;
  return { tier, why: [...hunY, ...shanY].map((w) => w.replace(/，降一等$/, '')) };
}

/** tzShift：设备所在时区比北京快几分钟（第五轮 O-03），只影响时辰的交节前后。 */
export function basisOf(date: string, event?: EventId, couple?: Couple, zhu?: Zhu, tzShift = 0): AlmanacBasisAnswer {
  const t = today(date);
  const f = t.facts;
  const rows: AlmanacBasisRow[] = [
    // 黄黑道只用青龙起例这一套（撕页、理由、详情同一个，第三轮 A-01）；建除口诀的黄黑只属《玉匣记》专项，标明出处
    { k: '黄黑道', v: `${t.dao.shen}${t.dao.label}`, tag: [t.dao.label, t.dao.label === '黄道'], q: '按月份起「青龙」，顺排青龙、明堂、天刑、朱雀、金匮、天德、白虎、玉堂、天牢、元武、司命、勾陈；青龙、明堂、金匮、天德、玉堂、司命六个是黄道。', src: '《协纪辨方书》卷七「黄道黑道」' },
    { k: '建除', v: `${f.jianchu}日`, tag: [`《玉匣记》建除口诀：${t.huangHei.label}`, t.huangHei.label === '黄道' || t.huangHei.label === '可用'], q: `${t.pengzu.jianchu}。`, src: `《玉匣记》建除口诀（和上面的黄道黑道是两回事）：${t.huangHei.quote}` },
    ...(t.xiu ? [{ k: '二十八宿', v: t.xiu.name, tag: [t.xiu.luck, t.xiu.luck === '吉'] as [string, boolean], q: t.xiu.song }] : []),
    { k: '九星值日', v: t.jiuxing.star, tag: [t.jiuxing.good ? '吉' : '凶', t.jiuxing.good], q: t.jiuxing.text, src: t.jiuxing.note },
    { k: '彭祖百忌', v: `${f.gan}${f.zhi}`, q: `${t.pengzu.gan}；${t.pengzu.zhi}。` },
    { k: '《玉匣记》祈福篇', v: '', tag: [t.qifu.verdict, t.qifu.verdict !== '凶' && t.qifu.verdict !== '未载'], q: t.qifu.quote, ...(event === 'jizao' && t.qifu.verdict === '凶' ? { src: '《玉匣记》祈福篇说这天不宜求福祭祀；祭灶另有专篇，官修《协纪辨方书》《星历考原》都说祭灶择六癸日，所以照祭灶算' } : {}) }, // 走查 2026-12-20：原叫「祈福还愿」配「大吉」，和当天忌栏打架；标明只是《玉匣记》祈福篇一家 // 1.38.0 R-YXJ-2B0-001 第 7 条（只改说明）
    ...(t.de.length ? [{ k: '吉神', v: t.de.join('、'), q: '凡嫁娶、动土、交易，宜用天德、月德日。' }] : []),
    ...t.warnings.map((w) => ({ k: '百事忌', v: w.name, tag: ['忌', false] as [string, boolean], q: w.quote })),
  ];
  const judged = event && (event !== 'jiaqu' || couple) ? judgedOf(judgeAs(event, date, couple), event, zhu, couple, tzShift ? () => tzShift : undefined) : null;
  // 时辰只有一个结论（D-0014）：诸书合看、按事、「我家」都由 server/shichen.ts 统一算，与「今日」同一张盘。
  const sc = event ? shichenOf(date, ruleOf(event), zhuFor(event, zhu, couple), couple, tzShift, event) : null;
  // 第五轮 J-01：这件事专门吉日名单的原文（只是显示，不参与判定）
  const er = event ? YXJ_EVENTS.find((e) => e.id === ruleOf(event)) : undefined;
  return { ruleset: RULESET_TAG, rows, judged, duizhao: duizhaoOf(date, event && ruleOf(event)), ...(sc ? { hours: sc.hours, hoursNote: sc.note } : {}), ...(sc?.xz ? { xzHours: sc.xz } : {}), ...(er?.listQuote && event && !NO_YXJ.has(event) ? { listQuote: { section: er.section, quote: quoteFor(er, event) } } : {}) };
}

// ---------------------------------------------------------------- 请求

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** 「我家」资料：只收生年干支与坐山（生日不上传）。 */
function zhuOf(v: unknown): Zhu | undefined | null {
  if (v === undefined || v === null) return undefined;
  if (!isObject(v)) return null;
  const z: Zhu = {};
  for (const k of ['gz', 'nv', 'shan', 'fen', 'wang', 'jian'] as const) {
    if (v[k] === undefined || v[k] === '') continue;
    if (typeof v[k] !== 'string') return null;
    z[k] = v[k] as string;
  }
  if (v.one !== undefined && v.one !== '') { if (v.one !== '1') return null; z.one = '1'; } // D-0036 第 3 条：「我家」这一套是一个人
  return validZhu(z) ? z : null;
}

function coupleOf(v: unknown): Couple | undefined | null {
  if (v === undefined || v === null) return undefined;
  if (!isObject(v)) return null;
  // 1.25.0（D-0021 第 23 点，F-44）：可以只知道一方，另一方不给或给空串；两方都没有算请求不对
  const c: Couple = {};
  for (const k of ['bride', 'groom'] as const) {
    if (v[k] === undefined || v[k] === null || v[k] === '') continue;
    if (typeof v[k] !== 'string' || !ZHI.has(v[k] as string)) return null;
    c[k] = v[k] as string;
  }
  if (!c.bride && !c.groom) return null;
  // 生年干支选填（1.10.0）：须是六十甲子之一，且地支与生肖一致。
  for (const [k, z] of [['brideGz', c.bride], ['groomGz', c.groom]] as const) {
    const gz = v[k];
    if (gz === undefined || gz === '') continue;
    if (typeof gz !== 'string' || !GZ60.has(gz) || gz[1] !== z) return null;
    c[k] = gz;
  }
  // 1.23.0（F-06）：没有公婆、女方父母在的勾选，只认 true
  for (const k of ['noWengGu', 'noFumu'] as const) {
    if (v[k] === undefined || v[k] === false) continue;
    if (v[k] !== true) return null;
    c[k] = true;
  }
  return c;
}

/** 设备时区（东经为正的分钟数，如洛杉矶 -480）→ 比北京快几分钟；不给是 0（按北京），不对给 null（第五轮 O-03）。 */
function tzShiftOf(v: unknown): number | null {
  if (v === undefined || v === null || v === '') return 0;
  const n = Number(v);
  return Number.isInteger(n) && Math.abs(n) <= 840 ? n - 480 : null;
}
/** 某一天比北京快几分钟（海外为负）：判「这件事的时段里有没有能用的时辰」用（第六轮 O-06）。 */
export type Tz = ((date: string) => number) & { zone?: string };
const ZONE_MEMO = new Map<string, number>();
/**
 * 请求里的时区（第六轮 O-06）：tzn 是设备时区名（如 America/Los_Angeles，按每一天各自换算，夏令时跟着日子走），
 * 或 tz 是单日的分钟数（同 tzShiftOf）。都不给是北京；格式不对给 null（400）；时区名服务器认不得的按北京。
 */
export function tzFnOf(tzn: unknown, tz?: unknown): Tz | undefined | null {
  if (tzn === undefined || tzn === null || tzn === '') {
    const n = tzShiftOf(tz);
    return n === null ? null : n ? () => n : undefined;
  }
  if (typeof tzn !== 'string' || tzn.length > 64 || !/^[A-Za-z0-9_+\-/]+$/.test(tzn)) return null;
  let fmt: Intl.DateTimeFormat;
  try {
    fmt = new Intl.DateTimeFormat('en-US', { timeZone: tzn, timeZoneName: 'longOffset' });
  } catch {
    return undefined;
  }
  return Object.assign((date: string) => {
    const k = `${tzn}|${date}`;
    let v = ZONE_MEMO.get(k);
    if (v === undefined) {
      // 取那一天世界时正午（各地都已过夏令时切换的凌晨），与客户端 tzOf 取本地正午同一天
      const off = fmt.formatToParts(new Date(`${date}T12:00:00Z`)).find((x) => x.type === 'timeZoneName')?.value ?? '';
      const m = /GMT([+-])(\d\d):(\d\d)/.exec(off);
      v = (m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0) - 480;
      if (ZONE_MEMO.size > 5000) ZONE_MEMO.clear();
      ZONE_MEMO.set(k, v);
    }
    return v;
  }, { zone: tzn });
}

/** 免费部分：GET /api/almanac/day、/ziliao、/month 与 /teaser（选日子预告）。 */
export function answerFree(path: string, params: URLSearchParams, now = new Date()): Answer {
  if (path === '/api/almanac/day') {
    const d = params.get('d');
    const tz = tzFnOf(params.get('tzn'));
    return validDay(d) && tz !== null ? { status: 200, body: leafAnswer(d), cache: true } : { status: 400, body: { error: 'bad-request' } };
  }
  if (path === '/api/almanac/ziliao') {
    const d = params.get('d');
    const tz = tzShiftOf(params.get('tz'));
    return validDay(d) && tz !== null ? { status: 200, body: todayZiliao(d, tz), cache: true } : { status: 400, body: { error: 'bad-request' } };
  }
  if (path === '/api/almanac/month') {
    const m = params.get('m');
    return validMonth(m) ? { status: 200, body: { cells: calCells(m) }, cache: true } : { status: 400, body: { error: 'bad-request' } };
  }
  if (path === '/api/almanac/teaser') return answerTeaser((k) => params.get(k), now);
  return { status: 404, body: { error: 'not-found' } };
}

const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);
const TEASER_KID = new Set(['manyue', 'bairi', 'titai']);
/**
 * 免费预告的参数（GET 查询串或 POST 请求体，客户端用 POST，第四轮 P-05：生年干支、坐山不进网址）。
 * 第四轮 D-19：不答已过去的月份；from 只能是今天（前后各留两天，照顾各地时区与手机时钟），
 * 满月、剃胎头可以从满月日起算——免得改 from 一段段问出别的好日子。
 * 第五轮 D-09：满月日原限 45 天内，孩子还没出生或刚出生、满月在一个半月以后的都 400；放到 330 天（预产期最远约九个半月，再加满月一个月）。
 */
export function answerTeaser(get: (k: string) => string | null, now = new Date()): Answer {
  const m = get('m');
  const e = get('e');
  const lo = isoDay(now.getTime() - 2 * 864e5);
  const from = get('from') ?? lo;
  const hi = isoDay(now.getTime() + (e && (TEASER_KID.has(e) || e === 'titou' /* 孩子满月后第一次剪、刚剪过三周以后再剪（r02-B） */ || e === 'muyu' /* 手术后养好了再洗（r10h-1） */ || e === 'kaiye' /* 年后开工从正月初一往后挑（N02-2） */ || e === 'anchuang' /* 婚床从婚礼前一个月挑起（N04-2） */ || e === 'banjia' /* 装修开工两个月后再搬（N24-A） */) ? 330 : 2) * 864e5);
  const b = get('b') ?? '';
  const g = get('g') ?? '';
  if (!validMonth(m) || !e || !EVENTS.has(e) || !validDay(from)) return { status: 400, body: { error: 'bad-request' } };
  if (m < lo.slice(0, 7) || from < lo || from > hi) return { status: 400, body: { error: 'range' } };
  // 第七轮 C14（k1）：新人生年干支（bg、gg）也收，和会员同一套
  const couple = b || g ? coupleOf({ bride: b, groom: g, brideGz: get('bg') ?? '', groomGz: get('gg') ?? '', ...(get('nw') === '1' ? { noWengGu: true } : {}), ...(get('nf') === '1' ? { noFumu: true } : {}) }) : undefined;
  if (couple === null || (e === 'jiaqu' && !couple)) return { status: 400, body: { error: 'couple' } };
  // 「我家」的生年干支与坐山：免费预告也按我家算，和会员看到的同一套（第三轮 D-01）；只收干支与坐山
  const zp = Object.fromEntries(['gz', 'nv', 'shan', 'fen', 'wang', 'jian', 'one'].map((k) => [k, get(k)]).filter(([, v]) => v));
  const zhu = Object.keys(zp).length ? zhuOf(zp) : undefined;
  if (zhu === null) return { status: 400, body: { error: 'zhu' } }; // 第六轮 M-17：我家资料不合法单说，客户端不再说成「没有这一天」
  const tz = tzFnOf(get('tzn'));
  // D-0036 第 7 条：预产期（pd）只拿来按天判还算不算孕妇（和会员 pregnantOn 一致），不存
  const pd = get('pd') || undefined;
  if (tz === null || (pd && !validDay(pd))) return { status: 400, body: { error: 'bad-request' } };
  // 第十轮复测 p13-N1、p24-N1：只是去领证的，数天数、挑最好的一天都只看工作日；wd 是按哪里的假日算（x＝不标假日，只看周末）
  const wd = get('wd');
  if (wd !== null && !WD_REGION.has(wd)) return { status: 400, body: { error: 'bad-request' } };
  const work = wd === null ? undefined : (d: string) => isOfficeDay(d, wd === 'x' ? null : holidayOf(d, wd as HolidayRegion));
  // 第十一轮 r09-5、r22-8、r30-3：面试、签约这类要对方上班的，另给一个工作日；wo 同 wd 的写法，只多给一天，不改先后
  const wo = get('wo');
  if (wo !== null && !WD_REGION.has(wo)) return { status: 400, body: { error: 'bad-request' } };
  const office = wo === null ? undefined : (d: string) => isOfficeDay(d, wo === 'x' ? null : holidayOf(d, wo as HolidayRegion));
  // h：from 就是今天、已经几点。今天的好钟点都过了，从明天算起（D-0042 第八节 2）
  const h = Number(get('h') ?? 0);
  if (!Number.isInteger(h) || h < 0 || h > 23) return { status: 400, body: { error: 'bad-request' } };
  // skip：不当「最好」「最近」的几天（理发按生日不宜剪的，客户端算好只带日子）；天数照数，只剩这几天时照给
  const skip = get('skip') === 'plain' /* 介绍页首屏：没资料的人，和选日子、按事页让开同样几天 */ ? plainSkip(e as EventId, m) : new Set((get('skip') ?? '').split(',').filter((d) => validDay(d)).slice(0, 130) /* 做寿材按岁数让开的，四天里有一天（盲审六 x11m-1） */);
  // to：最晚哪天（婚床只看婚礼以前的，N04-4）
  const to = get('to') || undefined;
  if (to && !validDay(to)) return { status: 400, body: { error: 'bad-request' } };
  // not：正要换掉的那天，不列、不数（换一天、换个日子）
  const not = get('not') || undefined;
  if (not && !validDay(not)) return { status: 400, body: { error: 'bad-request' } };
  // 他说的时间（askSpan.ts）：off＝要避开的、只要哪几天的；sp＝他说的那一段；hr＝几点到几点。日子从这个月一号起一天一位，写成十六进制。不在里头的，哪一行都不列、不数
  const off = bitsOf(get('off'), m), sp = bitsOf(get('sp'), m), hr = /^(\d{1,2}(?:\.5)?)-(\d{1,2}(?:\.5)?)$/.exec(get('hr') ?? '');
  if (off === null || sp === null || (get('hr') && !hr)) return { status: 400, body: { error: 'bad-request' } };
  const gone = h > 0 && goneToday(e, judgedOf(judgeAs(e as EventId, from, couple), e as EventId, zhu, couple, tz), h);
  const ev = e as EventId, from1 = gone ? addDays(from, 1) : from, hour = hr ? (d: string) => hourIn(ev, d, Number(hr[1]), Number(hr[2]), zhu, couple, tz) : undefined;
  const can = (x: AlmanacJudgedData) => x.date >= from1 && x.date !== not && (!to || x.date <= to) && (!work || work(x.date)) && isGood(x) && canUse(ev, x), hard = off?.has;
  // 说的时间里一天能办的都没有：先放下钟点，还没有才放下那一段，都写明（out、hrOut），另给离得最近的一天
  const any = (ok: (d: string) => boolean) => (sp ? [...new Set(sp.days.map((d) => d.slice(0, 7)))] : Array.from({ length: 12 }, (_, k) => shiftMonthS(m, k))).some((mm) => mm <= MAX_MONTH && judgedMonth(mm, ev, couple, zhu, tz).some((x) => ok(x.date) && can(x)));
  const inSp = (d: string) => (!sp || sp.has(d)) && (!hard || hard(d)), inHr = (d: string) => inSp(d) && !!hour!(d);
  const level = hour && any(inHr) ? 2 : sp || hour ? (!sp || any(inSp) ? 1 : 0) : 1;
  const cut: Cut | undefined = level === 2 ? { ok: inHr, hour } : level === 1 && (sp || hard) ? { ok: inSp } : hard ? { ok: hard } : undefined;
  const out = level === 0 ? nearOf(sp!.days, from1, get('sa') === '1' /* 说的是「立春之后」：不往前找 */, (d) => (!hard || hard(d)) && ((x) => (can(x) ? x : undefined))(judgedOf(judgeAs(ev, d, couple), ev, zhu, couple, tz))) : undefined;
  return { status: 200, body: { ...teaserOf(m, ev, couple, from1, zhu, tz, get('p') === '1', ((d) => (d && validDay(d) && d >= lo && d <= isoDay(now.getTime() + 2 * 864e5) ? d : isoDay(now.getTime() + 8 * 36e5)))(get('td')) /* 他那边的今天：入殓、出殡三天内照用的，从那天数（盲审六 x51m-2：按零时区数，清早差一天，和下面列表推了两天） */, pd, ((x) => (x === 'month' || x === 'now' || x === 'year' ? x : 'full'))(get('scope')), work, office, skip, to, not, cut), ...(level === 0 ? { out: out ? { date: out.date, tier: tierOf(out), ...(sjName(out.cautions) ? { sj: sjName(out.cautions) } : {}) /* 中元也要说（盲审五 w52f-5） */, ...(work ? {} /* 领证不说接亲的钟点 */ : lateOf(ev, out, zhu, couple, tz)) } : null } : {}), ...(hour && level < 2 ? { hrOut: true as const } : {}), ...(level === 2 ? { inHr: judgedMonth(m, ev, couple, zhu, tz).filter((x) => can(x) && inHr(x.date)).map((x) => x.date) } : {}) } }; // scope=month：介绍页只要当月，不必算往后 12 个月；now、year：选日子页先要这个月、再补往后 12 个月（第十一轮 p35-11）
}
/** 他说的时间：ok＝这天算不算；hour＝只要几点那段的，这天那段里挑哪个钟点。 */
interface Cut { ok: (d: string) => boolean; hour?: (d: string) => string }
const bitsOf = (s: string | null, month: string): { has: (d: string) => boolean; days: string[] } | null | undefined => {
  if (!s) return undefined;
  if (!/^[0-9a-f]{1,300}$/.test(s)) return null;
  const days = new Set([...s].flatMap((c, i) => [0, 1, 2, 3].filter((k) => (parseInt(c, 16) >> (3 - k)) & 1).map((k) => addDays(`${month}-01`, i * 4 + k))));
  return { has: (d) => days.has(d), days: [...days] };
};
/** 那天几点能办、挑几点 */
const lateOf = (event: EventId, d: AlmanacJudgedData, zhu?: Zhu, couple?: Couple, tz?: Tz) => ((x, h) => (x ? { late: x, ...(bestIn(x, h.hour) ? { hour: h.hour } : {}) /* 整段里哪段最好一起给（N09f-5） */ } : h))(lateSay(d, event), hourAt(event, d.date, d.cautions, zhu, couple, tz));
/** 那几天外面离得最近的一天：一天天往两头找，一样远的给后面那天。 */
const nearOf = (days: string[], from: string, after: boolean, ok: (d: string) => AlmanacJudgedData | undefined | false): AlmanacJudgedData | undefined => {
  const [a, b] = [days[0], days[days.length - 1]];
  for (let k = 1; k <= 366; k++) for (const d of after ? [addDays(b, k)] : [addDays(b, k), addDays(a, -k)]) { const x = d >= from && d <= MAX_DAY && ok(d); if (x) return x; }
  return undefined;
};
/** 几点到几点里头，这天能用的最好那个时辰（不凶、不是这件事专门忌的、不在交节以前，和 hourInfo 同一个认法）；没有给空。 */
const hourIn = (event: EventId, date: string, a: number, b: number, zhu?: Zhu, couple?: Couple, tz?: Tz): string => {
  const sh = tz ? tz(date) : 0, jie = beforeJieOf(date, ruleOf(event), zhuFor(event, zhu, couple), couple, undefined, { ui: event, zone: tz?.zone });
  const at = (h: { zhi: string }) => 2 * '子丑寅卯辰巳午未申酉戌亥'.indexOf(h.zhi) - 1;
  const h = orderHours(shichenOf(date, ruleOf(event), zhuFor(event, zhu, couple), couple, sh, event).hours.filter((x) => at(x) >= a && at(x) + 2 <= b && !/凶/.test(x.verdict) && !evFlawed(x) && !(jie && (at(x) + 1) * 60 <= jie.jie.min + sh)), '卯辰巳午未申酉戌亥')[0];
  return h ? `${at(h)}–${at(h) + 2} 点` : '';
};
const WD_REGION = new Set<string>([...REGIONS, 'x']);

/** 逢清明的喜事，介意的改用哪天：往后一年里最近的，和免费预告 best.qm 同一处算（第十轮 p34-5）；婚嫁要按生肖，这里不给。 */
export const qingOther = (event: EventId, date: string) => (event === 'jiaqu' ? '' : yearCount(date.slice(0, 7), event, undefined, addDays(date, 1)).near?.date ?? '');
/**
 * 免费预告（第二轮试用第八节：付费墙前先给甜头）：本月几天好、几天可考虑、最好的一天在上中下旬。
 * 第三轮 D-03（D-0020）：再给本月最好那一天的日期与等级（best；并列几天给 ties），与会员「最吉」同一个挑法；理由、时辰、其余候选仍不给。
 * 与会员同一套筛法：带上新人生肖与「我家」（第三轮 D-01）。本月一天都没有时，另说从这个月起 12 个月里有几天、最近的在哪个月（D-02，只给月份）。
 */
/** full：这个月＋没有好日子时往后 12 个月（旧客户端）；now：只到这个月；year：只要往后 12 个月那几个数；month：介绍页、专题页，不带各书的话。 */
export type TeaserScope = 'full' | 'now' | 'year' | 'month';
type DayTier = { date: string; tier: ZongTier; /** 「3 部书说可以，没有说忌的」，scope=month 才给（介绍页首屏、按事看吉日） */ say?: string };
/** 最近的那天；qm：正逢清明时，下一个不逢俗忌的好日子（没有给空）；late：只有几点能用（同 best.late）。 */
const qmOf = (d?: DayTier) => ({ qm: d?.date ?? '', ...(d ? { qmt: d.tier } : {}) });
type NearDay = DayTier & { /** 比它更近、一样是「平」，只因那天不上班没给 */ shut?: string; qm?: string; /** 上面那天的等级 */ qmt?: ZongTier; late?: string; hour?: string; hourTo?: string; nh?: true; nhAt?: string; sn?: string; sj?: string };
/** 逢几样俗忌的，先说处处都讲究的（鬼月），只有闽台通书才避的放后（r11-B6：只取头一样，鬼月就没说）。 */
const sjName = (c: string[]): string | undefined => ((xs) => xs.find((x) => !/闽台通书/.test(x)) ?? xs[0])(sujiNames(c));
/** 三娘煞是农历几日；只管婚嫁、订婚。 */
const snOf = (event: EventId, lunar?: string) => (ruleOf(event) === 'jiaqu' || ruleOf(event) === 'dinghun' ? SANNIANG_DAYS.find((x) => lunar?.endsWith(x)) : undefined);
/** 点了名的那一天要一起说的：几点后才能用、冲谁、往亡归忌、逢什么俗忌、清明另挑哪天、胎神、按当地钟点差在哪。 */
type DayMore = DayTier & { late?: string; hour?: string; /** 出远门清早那段赶不上的，后面还能用的 */ hourTo?: string; nh?: true; /** 都不太合时退到哪一段：「11–13 点」 */ nhAt?: string; chong?: string; wg?: string[]; up?: true; ts?: string; tzDiff?: { bj: ZongTier; hours: string }; sn?: string; sj?: string; qm?: string; books?: BestBooks };
/** 点了名的那天挑几点（「9–11 点」），和选中那天、前一晚提醒同一处算（D-0042：免费预告也写钟点）；开席、看病、考试不挑。 */
const hourAt = (event: EventId, date: string, cautions: string[], zhu?: Zhu, couple?: Couple, tz?: Tz): { hour?: string; hourTo?: string; nh?: true; nhAt?: string } => {
  if (NO_HOUR.has(event) || (ZANG_EV.has(event) && event !== 'saomu') /* 上坟自己定几点，卡上照样写（盲审五 w59m-1） */) return {};
  const { t, say } = hourUse(event, { cautions }, shichenOf(date, ruleOf(event), zhuFor(event, zhu, couple), couple, tz?.(date) ?? 0, event).hours, couple);
  return t ? { hour: /（(\S+ 点)/.exec(t)?.[1] ?? t, ...((x) => (x ? { hourTo: x[1] } : {}))(/赶不上的，(\d.*)也行$/.exec(say)) } : (event === 'jiaqu' || /都和新人/.test(say) /* 订婚、过大礼也先说（r11e-2） */) && couple ? { nh: true, ...((x) => (x ? { nhAt: x[1] } : {}))(/退一步用\S时（(\S+ 点)/.exec(say)) /* 定了那张卡写的就是这一段（r12j-2） */ } /* 白天没有好钟点，定之前就说（r11-B7） */ : {};
};
/** 往后 12 个月有几天、最近的在哪个月。和 eventYear 同一批日子，只算等级与有没有能用的时辰，不拼判语（第十一轮 p35-11：线上要 3–4 秒，时间都在拼用不到的判语）。 */
const YEAR_MEMO = new Map<string, (DayTier & { sj?: true; jump?: true; qm?: true })[]>();
/** work：只数这些天（领证只看工作日）。 */
export function yearCount(month: string, event: EventId, couple?: Couple, from?: string | null, zhu?: Zhu, tz?: Tz, work?: (d: string) => boolean, office?: (d: string) => boolean, inOrder = URGENT_SANG.has(event), skip?: ReadonlySet<string>, to?: string, not?: string, cut?: Cut, today?: string) {
  // 没填新人、我家的人人一样，算过的留着
  const key = !couple && !zhu && (!tz || tz.zone) ? `${month}|${event}|${tz?.zone ?? ''}` : '';
  let days = key ? YEAR_MEMO.get(key) : undefined;
  if (!days) {
    days = [];
    for (let k = 0; k < 12; k++) {
      const mm = shiftMonthS(month, k);
      if (mm > MAX_MONTH) break;
      for (let i = 1; i <= daysIn(mm); i++) {
        const j = judgeAs(event, `${mm}-${pad(i)}`, couple);
        const z = zongOf(event, j, j.facts, undefined, zhu, couple, 0, tz);
        const d = { level: j.level, zonghe: z, cautions: [...j.cautions, ...(isGood({ level: j.level, zonghe: z }) ? hourCaution(event, j.date, zhu, couple, z.why.includes(NO_HOUR_WHY) ? '次吉' : z.tier, tz) : [])] };
        if (isGood(d) && canUse(event, d)) days.push({ date: j.date, tier: z.tier, ...(sujiSkip(j.cautions) || chongWang(d) ? { sj: true as const } : {}), ...(z.jump?.length ? { jump: true as const } : {}), ...(qingDay(j) ? { qm: true as const } : {}) });
      }
    }
    if (key) {
      if (YEAR_MEMO.size > 300) YEAR_MEMO.clear();
      YEAR_MEMO.set(key, days);
    }
  }
  const yd = days.filter((d) => (!from || d.date >= from) && (!to || d.date <= to) && d.date !== not && (!work || work(d.date)) && (!cut || cut.ok(d.date)));
  const yf = yd.filter((d) => d.tier === '平').length;
  // 第十轮复测 p15-N3：最近的那一天也给日期（和会员「最近的好日子是」同一个挑法：逢民间俗忌的让开；丧事按先后）
  const t = (d: DayTier) => d.tier !== '平';
  // 只是去领证的（work）：接亲的俗忌管不到登记，就给第一个好的工作日
  const ns = skip?.size ? yd.filter((d) => !skip.has(d.date)) : yd;
  // 不能等的丧事：和那个月自己那页同一个挑法（nearFirst），从上个月翻过来看不能是另一天（盲审三 t09m-H3：月底一页荐次吉，另一页荐十天后的平）
  const sangNear = (xs: typeof yd): (typeof yd)[number] | undefined => { const mon = xs.filter((d) => d.date.slice(0, 7) === xs[0].date.slice(0, 7)), one = nearFirst(mon.map((d) => { const j = judgeAs(event, d.date, couple); return { date: d.date, cautions: j.cautions, zonghe: zongOf(event, j, j.facts, undefined, zhu, couple, 0, tz), ...(SOON_SANG[event] ? { soon: SOON_SANG[event] } : {}) }; }), today)[0]; return mon.find((d) => d.date === one.date); };
  const near = work ? yd.find(t) ?? yd[0] : URGENT_SANG.has(event) && yd.length ? sangNear(ns.length ? ns : yd) : inOrder ? yd.find((d) => !d.sj && d.date.slice(0, 7) === yd[0]!.date.slice(0, 7)) ?? yd[0] /* 俗忌只在当月里让：为避寅日把能下葬的一整月跳过去，家属白等六周 */ : nearGood(ns, (d) => d);
  // 第十一轮 p16-N7、r30-3：最近的周末（大陆调休上班的不算）、最近的工作日各给一天：好日子里不逢俗忌的在前，一天都没有才给「平」
  const nearIn = (ok: (d: string) => boolean): DayTier | undefined => ((l) => ((x) => x && { date: x.date, tier: x.tier })(l.find((d) => t(d) && !d.sj && !d.qm) ?? l.find(t) ?? l.find((d) => !d.sj) ?? l[0]))(ns.filter((d) => ok(d.date)));
  const weekend = work || URGENT_SANG.has(event) ? undefined : nearIn(isWeekend);
  // 更早也有好的周末、只因那天他有事让开了：带上那天，卡上说一声，不然像漏了（盲审三 t22m-1：1月23日定了入宅，「最近的周末好日子」写 3月6日）
  const wkGone = weekend && skip?.size ? yd.find((d) => skip.has(d.date) && t(d) && !d.sj && !d.qm && isWeekend(d.date) && d.date < weekend.date) : undefined;
  const officeDay = office && nearIn(office);
  const gone = near && skip?.size && !work && rowCard(event) ? yd.find((d) => skip.has(d.date) && t(d) && !d.sj && d.date < near.date) : undefined;
  // 领证（work）去登记处，不说接亲的钟点（r14-5）；没有 late 的给挑几点
  const late = (d: DayTier) => { if (work) return {}; if (cut?.hour) return { hour: cut.hour(d.date) }; const cautions = [...judgeAs(event, d.date, couple).cautions, ...hourCaution(event, d.date, zhu, couple, d.tier, tz)]; const x = lateSay({ cautions, few: hourInfo(event, d.date, zhu, couple, d.tier, tz).few, zonghe: { tier: d.tier } /* 逢「平」照常走的（roadFlat），往后一年那份也认得（盲审三 t02m-1） */ }, event); return x ? { late: x } : hourAt(event, d.date, cautions, zhu, couple, tz); };
  // D-0042（L06-1、r16-3）：好日子还早的，等不及的先给最近能办的「平」（不逢俗忌）
  // 逢俗忌的先让开；可要多等一个半月以上的，照给最近那天（卡上写着逢什么），不叫等不及的人白等几个月（盲审 s03）
  const flats = near && near.tier !== '平' ? ns.filter((d) => d.date < near.date && d.tier === '平' && !d.jump && !d.qm) : [], clean = flats.filter((d) => !d.sj);
  const fine = (office && clean.find((d) => office(d.date)) /* 元旦、周日没人签合同 */) || clean[0];
  const early = flats.find((d) => d.sj && (!fine || Date.parse(fine.date) - Date.parse(d.date) > 45 * 864e5) && (!office || office(d.date)) && !(late(d) as { nh?: true }).nh), wait = early ?? fine;
  // 翻到哪个月都说同一天（r11-B1）：因俗忌让开的那天更早，也说出来，不当它没有
  const taboo = (d: DayTier) => { if (work) return {}; const j = judgeAs(event, d.date, couple), sn = snOf(event, j.facts.lunarLabel), sj = sjName(j.cautions); return { ...(sn ? { sn } : {}), ...(sj ? { sj } : {}) }; };
  // 让开的里头有上吉、给的只是次吉的，说那天上吉（先说更早更好的那天，不说头一个）
  const overs = near && near.tier !== '平' && !work && !inOrder ? yd.filter((d) => d.date < near.date && t(d) && (d.sj || d.jump) && !skip?.has(d.date)) : [], over = (near?.tier === '次吉' ? overs.find((d) => d.tier === '上吉') : undefined) ?? overs[0], overSj = over && sjName(judgeAs(event, over.date, couple).cautions);
  // 第五轮 D-14：好日子（上吉、次吉）最近的月份另给，免得「最近的在 1 月」指的是「可以考虑」的日子
  return { top: yd.length - yf, flat: yf, first: yd[0]?.date.slice(0, 7) ?? null, firstTop: yd.find(t)?.date.slice(0, 7) ?? null, ...((ms) => (ms.length < 7 ? { months: ms } : {}))([...new Set((yd.some(t) ? yd.filter(t) : yd).map((d) => d.date.slice(0, 7)))]) /* 哪几个月有：不用一个月一个月翻（盲审六 x04f-7）；多半的月份都有的不列 */, ...((x) => (x ? { later: x.date.slice(0, 7), ...((u) => (u ? { laterTop: true as const, laterDay: u.date } : {}))(ns.find((d) => d.tier === '上吉' && !d.sj && d.date.slice(0, 7) === x.date.slice(0, 7))) } : {}))(ns.find((d) => t(d) && d.date.slice(0, 7) > month)) /* 下个有好日子的月份：卡上说「也有」，不跳过中间的月（盲审四 v04f-1） */, ...(near ? { near: { date: near.date, tier: near.tier, ...late(near), ...taboo(near), ...(near.qm && !work ? qmOf(yd.find((d) => d.date > near.date && t(d) && !d.sj && !d.qm)) : {}) } as NearDay } : {}), ...(wait ? { wait: { date: wait.date, tier: wait.tier, ...(office?.(wait.date) && clean[0] && clean[0].date < wait.date ? { shut: clean[0].date } : {}), ...late(wait), ...taboo(wait) } as NearDay } : {}), ...(gone ? { passed: { date: gone.date, tier: gone.tier } } : {}), ...(over && overSj ? { over: { date: over.date, tier: over.tier, sj: overSj, ...((late(over) as { nh?: true }).nh ? { nh: true as const } : {}), ...((l) => (l.length ? { more: l } : {}))(overs.filter((d) => d.date !== over.date).slice(0, 3).flatMap((d) => ((sj) => (sj ? [{ date: d.date, tier: d.tier, sj }] : []))(sjName(judgeAs(event, d.date, couple).cautions)))) /* 只说一天，像是别的都没有（盲审二 s25m-4） */ } } : {}), ...(weekend ? { weekend: { ...weekend, ...late(weekend), ...taboo(weekend), ...(wkGone ? { gone: { date: wkGone.date, tier: wkGone.tier } } : {}) } } : {}), ...(officeDay ? { office: { ...officeDay, ...late(officeDay) } } : {}) };
}
/** 周六、周日；大陆调休上班的不算（第九轮 X11）。 */
const isWeekend = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0 && !holidayOf(d, 'cn')?.work;
/** preg：家有孕妇（第七轮 C12）：安床同级里这个月胎神在床的排后、有别的好日子时不当最好（D-0023 第 10 点，与会员 rankMonth notTop 同一挑法），最好那天带胎神一句。 */
export function teaserOf(month: string, event: EventId, couple?: Couple, from?: string | null, zhu?: Zhu, tz?: Tz, preg = false, today?: string, due?: string, scope: TeaserScope = 'full', work?: (d: string) => boolean, office?: (d: string) => boolean, skip?: ReadonlySet<string>, to?: string, not?: string, cut?: Cut): { top: number; flat: number; part: '上旬' | '中旬' | '下旬' | null; best?: DayMore & { ties: number; before?: { date: string; why: string }[]; tsUp?: { date: string; tier: string }; soon?: number }; spring?: { before: DayTier | null; after: DayTier | null }; near?: { date: string; tier: ZongTier }; weekend?: { date: string; tier: ZongTier; sj?: string }; year?: { top: number; flat: number; first: string | null; firstTop: string | null; later?: string; laterTop?: true; laterDay?: string; near?: NearDay; wait?: NearDay; weekend?: DayTier; office?: NearDay; next?: DayTier; before?: DayTier; lead?: DayMore; passed?: DayTier }; noHr?: { date: string; tier: ZongTier; late?: string; hit?: true }; /** 以下几样只有选日子页（scope=now）给。none：没有上吉、次吉时为什么；least：一天都没有时相对好一点的；days：「可以考虑」的是哪几天（看病的全给）（出远门没有好钟点、照常走的也在里面，32k-1）；office：最好那天不上班时，这个月最近的工作日 */ none?: string; least?: NearDay; days?: DayTier[]; office?: NearDay; day?: { date: string; tier: ZongTier }; /** 他说的时间里一天能办的都没有：离得最近的那天（一年里都没有给 null），这时别的几样都按没说时间算 */ out?: { date: string; tier: ZongTier } | null; /** 他说的钟点哪天都不能用，按不说钟点算 */ hrOut?: true; /** 说了钟点的：这个月哪几天那段时间能用 */ inHr?: string[]; sang?: string[]; /** scope=now、month：等级最高里最早的好日子（结论卡第一行）；和 best 是同一天时照样给 */ lead?: DayMore; /** 比 lead 早、客户端说别推的好日子（放假、冲他）：天数里算了它，卡上要说为什么没推（N24g-4） */ passed?: DayTier } {
  if (scope === 'year') {
    // 第十一轮 r03-3：快过年的几个月看出行，年前最好那天也给（和翻到春节那个月说的是同一天）
    const [y, m] = month.split('-').map(Number);
    const before = event === 'chuxing' && (m > 9 || m < 3) ? [`${m > 9 ? y + 1 : y}-01`, `${m > 9 ? y + 1 : y}-02`].filter((x) => x >= month && x <= MAX_MONTH).map((x) => teaserOf(x, event, couple, from, zhu, tz, false, today, undefined, 'month', undefined, undefined, undefined, undefined, undefined, cut).spring?.before).find((x) => x) : undefined;
    const year = yearCount(month, event, couple, from, zhu, tz, work, office, undefined, skip, to, not, cut, today);
    // 第十一轮 r19-1：十二个月一天都没有的，往后两年里最早能办的那天也告诉他（丧事按先后，同会员「最早要到」）
    let next: DayTier | undefined;
    if (!year.first && !work && !to) for (let k = 1; k <= 2 && !next && shiftMonthS(month, 12 * k) <= MAX_MONTH; k++) next = yearCount(shiftMonthS(month, 12 * k), event, couple, null, zhu, tz, undefined, undefined, classOf(ruleOf(event)) === '葬事', undefined, undefined, undefined, cut).near;
    // 结论卡第一行写哪天：就用翻到那个月时第一行的那天，两边不会不一样；每部书怎么说只给一天（D-0038 第 2 条），翻到那个月再给
    const far = year.near && year.near.tier !== '平' ? teaserOf(year.near.date.slice(0, 7), event, couple, from, zhu, tz, preg, today, due, 'now', work, undefined, skip, to, not, cut) : undefined, lead = far?.lead, passed = year.passed ?? far?.passed;
    return { top: 0, flat: 0, part: null, year: { ...year, ...(before ? { before } : {}), ...(next ? { next: { date: next.date, tier: next.tier } } : {}), ...(passed ? { passed } : {}), ...(lead ? { lead: { ...lead, books: undefined } } : {}) } };
  }
  const days = judgedMonth(month, event, couple, zhu, tz).filter((d) => (!to || d.date <= to) && d.date !== not && (!cut || cut.ok(d.date)));
  const shown = work ? days.filter((d) => work(d.date)) : days;
  const r = teaserFromDays(shown, month, event, couple, from, zhu, tz, preg, today, due, scope, work, skip, !!not /* 换日子只荐一天，就荐这个月最好的（r12d-2） */, cut);
  if (scope !== 'now') return r;
  const ahead = shown.filter((d) => !from || d.date >= from);
  const ok = ahead.filter((d) => isGood(d) && canUse(event, d));
  // 说了只看周末、避开哪几天的：为什么没有、等不及的那天，也只在剩下的日子里说
  const open = ((x) => (x.length ? x : ahead))(ahead.filter((d) => !skip?.has(d.date)));
  const day = (d: AlmanacJudgedData): DayTier => ({ date: d.date, tier: tierOf(d) });
  const late = (d: (typeof ok)[number]) => cut?.hour ? { hour: cut.hour(d.date) } : lateOf(event, d, zhu, couple, tz);
  const least = !ok.length && event !== 'jiaqu' ? leastDay(open) : undefined; // 婚嫁不给「不宜里挑一天」（第三轮 F-12）
  const off = office && r.best && [r.lead, r.best].some((d) => d && !office(d.date)) ? ok.filter((d) => office(d.date) && tierOf(d) !== '平' && !sujiDay(d.cautions)).sort((a, b) => compareTier(a, b, 0, 0) || compareZonghe(a, b))[0] : undefined;
  return { ...r, ...(r.top ? {} : { none: noneWhy(open.filter((d) => !ok.includes(d)), !(SANGSHI.has(event) ? zhu?.fen : zhu?.shan) ? '生日' : zhu!.gz || zhu!.wang || couple ? undefined : '朝向').replace(/^(?=\d)/, ahead.length > open.length ? `除去不便办的 ${ahead.length - open.length} 天，其余 ` : open.some((d) => ok.includes(d)) ? '其余 ' : '') /* 三个数加起来要等于这个月的天数（盲审四 v01f-3） */ }), ...(least ? { least: { ...day(least), ...(event === 'chuxing' ? late(least) : {}) } } : {}) /* 出远门的日子常由不得自己，凶的那天也给钟点（N18-B） */, ...(event === 'qiuyi' || r.flat ? { days: ok.filter((d) => event === 'qiuyi' || tierOf(d) === '平').map((d) => ({ ...day(d), ...((x) => (x ? { late: x } : {}))(event === 'chuxing' && !cut?.hour ? (late(d) as { late?: string }).late : '') /* 只有几点能走的，卡上就写明 */ })) } : {}), ...(off ? { office: { ...day(off), ...late(off) } } : {}) };
}

/** 官网没有「我家」资料：和 App 没填资料时一样，过年那几天不当「最好」推，装修让开放假（天数照数，等级不动）。 */
export const plainSkip = (event: EventId, month: string) => new Set(skipPlain(event, `${month}-01`, (d) => { const h = holidayOf(d, 'cn'); return !!h && !h.work; }));
/** 仅供构建公开专题。每个事项每月只判一次，仍须按每个北京日期重排（包括丧事的就近规则）。 */
export function publicTopicMonth(month: string, event: EventId) {
  const days = judgedMonth(month, event), skip = plainSkip(event, month);
  return (today: string) => {
    const current = days.find(d => d.date === today);
    return {
      day: current ? { tier: tierOf(current), ...(noHourDay(current) ? { none: true as const } : {}) } : undefined,
      preview: teaserFromDays(days, month, event, undefined, current ? today : null, undefined, undefined, false, today, undefined, 'month', undefined, skip),
    };
  };
}

// 专题页只展示三个月。不要为一张空月卡触发 eventMonth 的跨月查找或 eventYear 的全年统计。
const bedChong = (d: AlmanacJudgedData) => !!d.zonghe?.back?.some((x) => /^冲/.test(x));
function teaserFromDays(all: AlmanacJudgedData[], month: string, event: EventId, couple: Couple | undefined, from: string | null | undefined,
  zhu: Zhu | undefined, tz: Tz | undefined, preg: boolean, today: string | undefined, due: string | undefined, scope: Exclude<TeaserScope, 'year'>, work?: (d: string) => boolean, skip?: ReadonlySet<string>, top1 = false, cut?: Cut): ReturnType<typeof teaserOf> {
  // 满月酒、剃胎头：from 是满月日，免费也给这一天的等级（D-0021 第 26 点，D-10）
  const at = from && TEASER_KID.has(event) ? all.find((d) => d.date === from) : undefined;
  const dayOf = at ? { day: { date: at.date, tier: tierOf(at) } } : {};
  // 1.26.0（D-0022 第 1、12 点）：没有能用时辰的不当「最好」；丧事按离今天最近的可用日子
  // 第二次回归新发现 4（1.27.0 第 14 条）：也不算「可以考虑」，免费的天数和会员列表一致
  // 1.28.0（D-0024 第 7、13 点）：日胎神正在床的安床同级排后；胎神在灶的月份安灶同安床（与会员 taishenPrefer 同一份）
  // D-0036 第 7 条：过了预产期的日子不按孕妇排（due 预产期，和会员 taishenPrefer 同一个 pregnantOn）
  const tr = (d: AlmanacJudgedData) => (preg && pregnantOn(true, d.date, due) && (event === 'anchuang' || event === 'anzao') ? taishenRank(d.lunarLabel, d.ganzhi, event) : 2);
  const tb = (d: AlmanacJudgedData) => 2 - tr(d);
  // D-0037 Q1、Q2 B：喜事俗忌（zonghe.jump）、这天胎神正在床灶的跨档排后；胎神月不当最好、不拿「平」顶（第七轮 C12，与会员 taishenPrefer.jump 同一份）
  const tj = (d: AlmanacJudgedData) => skip?.has(d.date) ? 1 : ({ 2: 0, 1: 2, 0: 1, [-1]: 2 } as Record<number, number>)[tr(d)];
  // 订婚、过大礼：同是「平」，白天钟点能用的排在要退一步挑的前面（r11e-2）
  const nhs = new Map<string, number>(), nhOf = (d: AlmanacJudgedData) => { if (event !== 'dinghun' || !couple || tierOf(d) !== '平') return 0; if (!nhs.has(d.date)) nhs.set(d.date, Number(!!hourAt(event, d.date, d.cautions, zhu, couple, tz).nh)); return nhs.get(d.date)!; };
  const cmp = (a: AlmanacJudgedData, b: AlmanacJudgedData) => (event === 'qiuyi' ? booksAgainst(a) - booksAgainst(b) : 0) || compareTier(a, b, tj(a), tj(b)) || Number(!!skip?.has(a.date)) - Number(!!skip?.has(b.date)) /* 同是「平」，先给不在过年那几天的（盲审四 v01f-1） */ || nhOf(a) - nhOf(b) || Number(noHourDay(a)) - Number(noHourDay(b)) || tb(a) - tb(b) || compareZonghe(a, b);
  const good = all.filter((d) => isGood(d) && canUse(event, d) && (!from || d.date >= from)).sort(cmp);
  const flat = good.filter((d) => tierOf(d) === '平').length;
  const pickable = good;
  const free0 = skip?.size ? pickable.filter((d) => !skip.has(d.date)) : pickable; // 出殡定了的，安葬只从那天起推（盲审六 x51m-1）；等级不动
  const top = URGENT_SANG.has(event) ? nearFirst(free0.length ? free0 : pickable, today) : pickable;
  // 第八轮二 share#3（S7-2，m3）：满月酒、百日宴、剃胎头另给「满月（百日）后最近的好日子」，和会员页顶那一句同一天（src/domain/rank.ts kidOrder：好日子在前、按远近）；
  // 「最好的一天」仍是等级最高的（fix14 K20）
  const kidNear = from && TEASER_KID.has(event) ? [...good].sort((a, b) => Number(tierOf(a) === '平') - Number(tierOf(b) === '平') || (a.date < b.date ? -1 : 1))[0] : undefined;
  const day = top[0] ? Number(top[0].date.slice(8)) : 0;
  const part = !day ? null : day <= 10 ? ('上旬' as const) : day <= 20 ? ('中旬' as const) : ('下旬' as const);
  const ZHI12 = '子丑寅卯辰巳午未申酉戌亥';
  const nv = zhu?.nv?.[1];
  // 第六轮 F-56（D-0023 第 16 点）：丧事不卡人，免费也列本月和下个月能用的日子（等级与理由会员看）
  const sangDays = URGENT_SANG.has(event)
    ? [...pickable, ...(scope !== 'month' && month < MAX_MONTH ? judgedMonth(shiftMonthS(month, 1), event, couple, zhu, tz).filter((d) => isGood(d) && !noHourDay(d) && (!cut || cut.ok(d.date))) : [])].map((d) => d.date).sort()
    : [];
  // 丧事按最近排，更早（或就这两个月里）书上是上吉、次吉，只因白天能用的钟点按主祭的人不能用才没列的那天，说一声，不当它没有（2026-12-25）
  const noHr = ((l) => (l ? { noHr: { date: l.d.date, tier: tierOf(l.d), late: lateSay(l.d, event), ...(l.hit ? { hit: true as const } : {}) } } : {}))(scope === 'now' && zhu?.gz && sangDays.length ? [month, ...(month < MAX_MONTH ? [shiftMonthS(month, 1)] : [])].flatMap((mm) => { const mine = judgedMonth(mm, event, couple, zhu, tz); return judgedMonth(mm, event, couple, undefined, tz).filter((d, i) => (!from || d.date >= from) && (!cut || cut.ok(d.date)) && isGood(d) && tierOf(d) !== '平' && !noHourDay(d) && isGood(mine[i]) && noHourDay(mine[i])); }).map((d) => { const h = [...(lateSay(d, event) ?? '').matchAll(/(\d+)–\d+/g)]; return { d, hit: h.length === 1 && ZHI12.indexOf(zhu.gz![1]) === ((Number(h[0][1]) + 1) / 2 + 6) % 12 }; })[0] : undefined);
  // D-0023 第 31 点：免费另给「最近的周末好日子」一天（随手看的人多问周末）；最好的那天就是最近的周末，不另给
  const wk = [...(good.length > flat ? pickable.filter((d) => tierOf(d) !== '平') : pickable)].sort((a, b) => (a.date < b.date ? -1 : 1)).find((d) => isWeekend(d.date) && !skip?.has(d.date));
  const wkGone = wk && skip?.size ? good.filter((d) => skip.has(d.date) && tierOf(d) !== '平' && isWeekend(d.date) && d.date < wk.date).sort((a, b) => (a.date < b.date ? -1 : 1))[0] : undefined; // 同 yearCount
  // 回归 rg2 Q1、v10-B5：免费那一句也说这天逢的俗忌（元宵、大年初一、辰日……），和会员卡同一认法；入殓、出殡几天内照用的给 soon
  const sjOf = (d: AlmanacJudgedData) => sjName(d.cautions);
  const ck = (d: AlmanacJudgedData) => (d.zonghe?.back?.some((x) => x.startsWith('赤口日')) ? { ck: true as const } : {}); // 请客逢赤口：卡上带一句，先后不变（盲审二 s12m-8）
  const only = (d: AlmanacJudgedData) => (work && (event === 'jiaqu' || scope !== 'month' /* 介绍页首屏的面试、签约照写几点能用 */) ? {} /* 领证不说接亲的钟点（r14-5） */ : cut?.hour ? { hour: cut.hour(d.date) } : ((x, h) => (x ? { late: x, ...(bestIn(x, h.hour) ? { hour: h.hour } : {}) /* 整段里哪段最好一起给（N09f-5） */ } : h))(lateSay(d, event), hourAt(event, d.date, d.cautions, zhu, couple, tz))); // 点了名的好日子只有几点能用的，都写明
  const near = kidNear && top[0] && kidNear.date !== top[0].date ? { near: { date: kidNear.date, tier: tierOf(kidNear), ...only(kidNear) /* 只有几点能用的也写（r23e-4） */ } } : {};
  const weekend = wk && wk.date !== top[0]?.date && wk.date !== kidNear?.date /* 第八轮二 share#3：「满月后最近的好日子」已是这天，不说第二遍 */ ? { weekend: { date: wk.date, tier: tierOf(wk), ...only(wk), ...ck(wk), ...(sjOf(wk) ? { sj: sjOf(wk) } : {}), ...(wkGone ? { gone: { date: wkGone.date, tier: tierOf(wkGone) } } : {}) } } : {};
  // 第十二轮回归 j1-4：丧事「最近能用」跳过的更早几天（俗忌、冲过世的人），免费也说为什么排后（同会员列表）
  // 立碑、修墓这类不赶时间的，也说同级里更早、因俗忌排后的那几天（今日页「最近可挑」点进来的常是它）
  const early1 = URGENT_SANG.has(event) ? () => true : (d: AlmanacJudgedData) => tierOf(d) === tierOf(top[0]) && (chongWang(d) || !!sujiNames(d.cautions).length);
  const before = ZANG_EV.has(event) && top.length ? top.filter((d) => d.date < top[0].date && early1(d)).map((d) => ({ date: d.date, why: chongWang(d) ? '冲过世的人的生肖' : sujiNames(d.cautions)[0] ?? '民间俗忌' })) : [];
  // D-0038 第 4 条（p36-3）：有春节的月份，出行年前、年后各给最好的一天（和会员「年前／年后最好的是」同一挑法）
  // 介绍页首屏（scope=month）也要（第十轮 p36-N3）
  const cny = event === 'chuxing' ? all.find((d) => d.lunarLabel === '正月初一')?.date : undefined;
  // 官网首屏、按事看吉日只要一句：几部说可以、有没有说不好的，和「每部书怎么说」头一行同一个数
  const nian = (d: AlmanacJudgedData) => (dayFacts(d.date).festival === '除夕' ? '这天是除夕；' : d.lunarLabel === '正月初一' ? '这天是大年初一；' : d.date.endsWith('-01-01') ? '这天是元旦；' : '');
  const say = (d: AlmanacJudgedData) => (scope === 'month' ? { say: nian(d) + bookTallyShort(bookRows(duizhaoOf(d.date, ruleOf(event)), bookOnly(d), event, '')) } : {});
  const dt = (d?: AlmanacJudgedData): DayTier | null => (d ? { date: d.date, tier: tierOf(d), ...only(d), ...say(d) } : null);
  const spring = cny && top.length && (!from || from < cny) ? { spring: { before: dt(top.find((d) => d.date < cny)), after: dt(top.find((d) => d.date > cny)) } } : {};
  // D-0038 第 2 条：最好的一天把每部书怎么说都给出来（头一行另是一天的，那天也给；「我家」、新人的升降、几点办都不带）
  const books = (d: AlmanacJudgedData) => {
    const er = YXJ_EVENTS.find((e) => e.id === ruleOf(event));
    const xz = d.zonghe?.xz;
    return { books: { judged: bookOnly(d), duizhao: duizhaoOf(d.date, ruleOf(event)), ...(xz?.veto.length || xz?.minor.length ? { own: true as const } : {}), ...(er?.listQuote && !NO_YXJ.has(event) ? { listQuote: { section: er.section, quote: quoteFor(er, event) } } : {}) } };
  };
  /** 点了名的那一天要一起说的几样。 */
  const more = (d: AlmanacJudgedData): DayMore => {
    // 第六轮 F-11：逢往亡、气往亡、归忌（降等的），免费那一句也带上
    const wg = d.cautions.filter((c) => /^(往亡|气往亡|归忌)日：/.test(c) && !/列为嫁娶忌/.test(c) && /降一等/.test(c)).map((c) => c.slice(0, c.indexOf('日：')));
    // D-0025 第 22 点：三娘煞免费也提醒，给出农历日（客户端说一句，不改等级、先后）
    const sn = snOf(event, d.lunarLabel);
    const ts = preg && pregnantOn(true, d.date, due) ? taishenHeed(d.lunarLabel, d.ganzhi, event) : '';
    return {
      date: d.date, tier: tierOf(d),
      ...only(d),
      ...(nv && /* F-33：这天冲家里另一位的，写明冲谁 */ ZHI12.indexOf(d.ganzhi[1]) === (ZHI12.indexOf(nv) + 6) % 12 ? { chong: nv } : {}),
      ...(wg.length ? { wg } : {}),
      ...(jiaMove(d) === 1 ? { up: true as const } : {}), // fix16 B2-08c（r6·y1）：和我家很合升了一等的，免费那一句也说（不然「已降一等」像原本更高）
      ...(ts ? { ts } : {}),
      ...(d.tzDiff ? { tzDiff: d.tzDiff } : {}),
      ...(sn ? { sn } : {}),
      ...(sjOf(d) ? { sj: sjOf(d) } : {}),
      ...ck(d),
      ...(qingDay(d) && !work ? qmOf(yearCount(month, event, couple, addDays(d.date, 1), zhu, tz, undefined, undefined, undefined, undefined, undefined, undefined, cut)?.near) : {}),
    };
  };
  if (!top.length) return { top: 0, flat: 0, part, ...(scope === 'full' ? { year: yearCount(month, event, couple, from, zhu, tz, work, undefined, undefined, undefined, undefined, undefined, cut, today) } : {}), ...(sangDays.length ? { sang: sangDays } : {}), ...dayOf };
  const b = top[0];
  // 结论卡第一行（按月页、分享说「往后最近的好日子」也用这天）：等级最高里最早的一天；逢俗忌、书上点名排后、要等交节的让开，都逢才用 b。比它早、低一等的好日子放进 near
  const clean = (d: AlmanacJudgedData) => !skip?.has(d.date) && !(preg && pregnantOn(true, d.date, due) && taishenDayHit(d.ganzhi, event)) /* 家有孕妇：胎神当天在床、在灶的不荐 */ && (!!work || (!sujiDay(d.cautions) && !d.zonghe?.back?.length && !d.cautions.some((c) => LATE_RE.test(c))));
  const early = (ok: (d: AlmanacJudgedData) => boolean) => top.filter((d) => ok(d) && clean(d)).sort((x, y) => (x.date < y.date ? -1 : 1))[0];
  const lead = (scope === 'now' || scope === 'month') && rowCard(event) && tierOf(b) !== '平' ? (top1 ? undefined : early((d) => !compareTier(d, b, tj(d), tj(b)) && tb(d) === tb(b))) ?? b : undefined;
  // 修墓、立碑这类不赶时间的丧事也说最近的一天（今日页推的就是它）
  const from1 = lead ?? (ZANG_EV.has(event) && !URGENT_SANG.has(event) && tierOf(b) !== '平' ? b : undefined);
  // 头一行那天是客户端说别推的（冲合伙人），另给一天让得开的（r20-30-3）
  const alt = skip?.has((lead ?? b).date) && !work ? early((d) => tierOf(d) !== '平' && !skip.has(d.date)) ?? good.filter((d) => tierOf(d) !== '平' && !skip.has(d.date) && !sujiDay(d.cautions)).sort((x, y) => (x.date < y.date ? -1 : 1))[0] : undefined;
  const soon = from1 && scope === 'now' && !near.near ? early((d) => d.date < from1.date && tierOf(d) !== '平') : undefined;
  // 没推的那天：比头一行早的，或等级更高的（等级高的先说）
  const top0 = lead ?? b, up = (d: AlmanacJudgedData) => TIERS.indexOf(tierOf(d)) - TIERS.indexOf(tierOf(top0));
  const passed = skip?.size && rowCard(event) && scope === 'now' ? good.filter((d) => d !== top0 && skip.has(d.date) && tierOf(d) !== '平' && (up(d) < 0 || (!!lead && d.date < lead.date))).sort((x, y) => up(x) - up(y) || (x.date < y.date ? -1 : 1)).map((d) => ({ date: d.date, tier: tierOf(d) }))[0] : undefined;
  // 婚嫁头一行那天，好钟点都和新人不合的：往后四个月里最近一天钟点没这毛病的好日子也给（盲审五 w33m-3）
  const free = (): DayTier | undefined => {
    if (event !== 'jiaqu' || !couple || work || !(only(lead ?? b) as { nh?: true }).nh) return undefined;
    for (let k = 0; k < 4; k++) for (let mm = shiftMonthS(month, k), i = 1; mm <= MAX_MONTH && i <= daysIn(mm); i++) {
      const date = `${mm}-${pad(i)}`;
      if (date <= (lead ?? b).date || skip?.has(date)) continue;
      const j = judgeAs(event, date, couple), z = zongOf(event, j, j.facts, undefined, zhu, couple, 0, tz), x = { level: j.level, zonghe: z, cautions: j.cautions };
      if (isGood(x) && z.tier !== '平' && canUse(event, x) && !sujiDay(j.cautions) && !hourAt(event, date, [...j.cautions, ...hourCaution(event, date, zhu, couple, z.tier, tz)], zhu, couple, tz).nh) return { date, tier: z.tier };
    }
    return undefined;
  };
  const hourOk = free();
  return {
    // 安床冲到两位里谁的，同级已经让开了，不算进「有几天好日子」（N04-15：说有 2 天，另一天冲的就是我）
    top: good.length - flat - (event === 'anchuang' && !bedChong(b) ? good.filter((d) => tierOf(d) !== '平' && bedChong(d)).length : 0), flat, part,
    best: {
      ...more(b), ...say(b), ties: URGENT_SANG.has(event) ? 1 : top.filter((d) => cmp(d, b) === 0).length, ...(before.length ? { before } : {}),
      // 第十轮复测 z7-N1：等级更好、只因当天胎神在床没推的那天，免费也说一句
      ...((u) => (preg && u ? { tsUp: { date: u.date, tier: tierOf(u) } } : {}))(good.find((d) => TIERS.indexOf(tierOf(d)) < TIERS.indexOf(tierOf(b)) && pregnantOn(true, d.date, due) && taishenDayHit(d.ganzhi, event))),
      ...(URGENT_SANG.has(event) && b.soon && sujiDay(b.cautions) && today && (Date.parse(b.date) - Date.parse(today)) / 864e5 < b.soon ? { soon: b.soon } : {}),
      ...(scope !== 'month' ? books(b) : {}), // 每部书怎么说：最好的那天一定给（D-0038 第 2 条）；头一行另是一天的，那天照旧也给
    },
    ...(passed ? { passed } : {}), ...(hourOk ? { hourOk } : {}),
    ...(alt ? { alt: { date: alt.date, tier: tierOf(alt), ...only(alt) } } : {}),
    ...(lead ? { lead: { ...more(lead), ...say(lead), ...(scope === 'month' || lead === b ? {} : books(lead)) } } : {}),
    ...spring, ...(soon ? { near: { date: soon.date, tier: tierOf(soon), ...only(soon) } } : near), ...weekend, ...(sangDays.length ? { sang: sangDays } : {}), ...noHr, ...dayOf,
  };
}

/**
 * 今日「常看的几件」与「最近的好日子」（第六轮 D-0023 第 1 点，A-02、A-03、A-04）：这几件事从 date 起 n 天每天的等级，
 * 和选日子同一个判定（judgedOf，含交节封顶、我家、新人），不另写一份规则。免费（今日页本来免费）；只给等级，不给理由。
 * none：这天没有能用的时辰（交节当天封顶成「平」的），今日页写明，不当好日子。
 */
/** why：只问一件事一天时，连定这个等级的那一份也给，页面据此说一句原因（D-0039：坏消息的原因免费）。 */
/** h：今天已经几点（只在 why 时用），过了的钟点不推荐。 */
export function oftenOf(date: string, n: number, items: { e: EventId; couple?: Couple; zhu?: Zhu }[], tz?: Tz, why = false, h = 0): { days: { date: string; tiers: { tier: ZongTier; none?: true; only?: string; /** only 里最好的一段（rank.ts bestIn） */ best?: string; /** 好时辰到几点为止（goneToday）；到这件事时段末尾的不写 */ till?: number; wg?: string; tzDiff?: { bj: ZongTier; hours: string }; j?: AlmanacJudgedData; hour?: string; /** 婚礼：上午哪几段不合适（decisive.ts amOff） */ am?: string }[] }[] } {
  return {
    days: Array.from({ length: n }, (_, k) => addDays(date, k)).filter((d) => d <= MAX_DAY).map((d) => ({
      date: d,
      tiers: items.map(({ e, couple, zhu }) => {
        const j = judgedOf(judgeAs(e, d, couple), e, zhu, couple, tz);
        // 第六轮回归 A-04：今日「出远门」一行要说这天逢往亡、归忌（只给名目，不给理由）
        const wg = [...new Set(j.cautions.map((c) => /^(往亡|气往亡|归忌)日：/.exec(c)?.[1]).filter((x): x is string => !!x))].join('、');
        return { tier: tierOf(j), ...(noHourDay(j) ? { none: true as const } : {}), ...(isGood(j) && onlyHours(j, e) ? { only: onlyHours(j, e), ...(j.best ? { best: j.best } : {}) } : {}), ...(isGood(j) && j.till && !NO_HOUR.has(e) ? { till: j.till } : {}), ...(wg ? { wg } : {}), ...(j.tzDiff ? { tzDiff: j.tzDiff } : {}), ...(why ? { j: { ...j, hours: [], cautions: j.cautions.filter((c) => !/能用/.test(c)) }, hour: ((hs) => (fixedDay(j.cautions) && !NO_HOUR.has(e) && !h ? ((all, one) => { const at = e === 'jisi' ? /^钟点挑\S时（(\d+–\d+ 点)/.exec(one)?.[1] : undefined, rest = at ? all.replace(/^挑/, '').split('、').filter((x) => !x.endsWith(at)) : []; return at ? `${one}${rest.length ? `；${rest.join('、')}也行` : ''}` /* 除夕祭祖：定之前、过年安排都说 13–15 点，先说这一段（盲审五 w30f-2） */ : `${all.replace(/^挑/, '钟点挑')}${((t) => t && `；${t}`)(halfMorning(hs, bannedHours(j.cautions), usableWindow(e)))}`; })(openAt(hs, j.cautions, e), hourUse(e, j, hs, couple, undefined, endedBy(h)).say) /* 照习俗定的日子：和专页、分享同一份（openAt） */ : hourUse(e, j, hs, couple, undefined, endedBy(h)).say))(shichenOf(d, ruleOf(e), zhuFor(e, zhu, couple), couple, tz?.(d) ?? 0, e).hours), ...(e === 'jiaqu' && couple ? { am: ((hs) => amOff(hs, hourPlan(e, j.cautions, hs, couple).ban))(shichenOf(d, ruleOf(e), zhuFor(e, zhu, couple), couple, tz?.(d) ?? 0, e).hours) } : {}) } : {}) /* 十二个时辰全看仍是会员的；hour 只给最好的一段，定好的日子前一晚提醒用（D-0040 第六节） */ };
      }),
    })),
  };
}
// 常看的几件取 8 天（最多 16 件）；今日页、选日子撕页宜栏每一项＋理发、洗澡、看病、考试只取当天一天，件数上限是全部事项（第七轮 J9，client common.tsx useYiTier）
const OFTEN_MAX = 16;
const OFTEN_DAYS = 8;
const OFTEN_ONE_DAY_MAX = EVENT_LIST.length;
/** POST /api/almanac/often { d, n?, why?, items: [{ e, couple?, zhu? }] }：参数与会员接口同样校验（生年干支、坐山，生日不上传）。 */
export function answerOften(body: unknown): Answer {
  if (!isObject(body) || !validDay(body.d) || !Array.isArray(body.items) || !body.items.length) return { status: 400, body: { error: 'bad-request' } };
  const n = body.n === undefined ? 1 : Number(body.n);
  if (!Number.isInteger(n) || n < 1 || n > OFTEN_DAYS || body.items.length > (n === 1 ? OFTEN_ONE_DAY_MAX : OFTEN_MAX)) return { status: 400, body: { error: 'bad-request' } };
  const items: { e: EventId; couple?: Couple; zhu?: Zhu }[] = [];
  for (const it of body.items) {
    if (!isObject(it) || typeof it.e !== 'string' || !EVENTS.has(it.e)) return { status: 400, body: { error: 'bad-request' } };
    const couple = coupleOf(it.couple);
    const zhu = zhuOf(it.zhu);
    if (couple === null || zhu === null || (it.e === 'jiaqu' && !couple)) return { status: 400, body: { error: 'bad-request' } };
    items.push({ e: it.e as EventId, ...(couple ? { couple } : {}), ...(zhu ? { zhu } : {}) });
  }
  const tz = tzFnOf(body.tzn);
  const h = body.h === undefined ? 0 : Number(body.h);
  if (tz === null || !Number.isInteger(h) || h < 0 || h > 23) return { status: 400, body: { error: 'bad-request' } };
  return { status: 200, body: oftenOf(body.d, n, items, tz, body.why === true && n === 1 && items.length === 1, h) };
}

/** 会员部分：已核过会员资格之后。 */
export function answerMember(body: unknown): Answer {
  if (!isObject(body)) return { status: 400, body: { error: 'bad-request' } };
  const couple = coupleOf(body.couple);
  if (couple === null) return { status: 400, body: { error: 'bad-request' } };
  const zhu = zhuOf(body.zhu);
  if (zhu === null) return { status: 400, body: { error: 'zhu' } };
  const event = body.event;
  if (event !== undefined && (typeof event !== 'string' || !EVENTS.has(event))) return { status: 400, body: { error: 'bad-request' } };
  const tzf = tzFnOf(body.tzn);
  if (tzf === null) return { status: 400, body: { error: 'bad-request' } };
  // 第十二轮回归 j1-10：当天回避（点名生年、岁数）只给出日课（pro: true）；家庭版不发
  const hb = <T,>(x: T): T => (body.pro === true ? x : JSON.parse(JSON.stringify(x, (k, v) => (k === 'huibi' ? undefined : v))));
  if (body.kind === 'event') {
    if (!validMonth(body.month) || !event) return { status: 400, body: { error: 'bad-request' } };
    if (event === 'jiaqu' && !couple) return { status: 400, body: { error: 'couple' } };
    const m = eventMonth(body.month, event as EventId, couple, zhu, tzf);
    // 日课单（pro）：候选卡「能用的钟点」和定日后的推荐时辰同一个函数（src/domain/proHours.ts，N39-1）；等级、排序键不动
    if (body.pro === true) return { status: 200, body: { ...m, days: m.days.map((d) => (isGood(d) ? { proHrs: true as const, ...withHours(d, shichenOf(d.date, ruleOf(event as EventId), zhuFor(event as EventId, zhu, couple), couple, tzf ? tzf(d.date) : 0, event as EventId).hours, event as EventId) } : d)) } };
    return { status: 200, body: hb(m) };
  }
  if (body.kind === 'year') {
    if (!validMonth(body.month) || !event) return { status: 400, body: { error: 'bad-request' } };
    if (event === 'jiaqu' && !couple) return { status: 400, body: { error: 'couple' } };
    return { status: 200, body: hb(eventYear(body.month, event as EventId, couple, zhu, tzf)) };
  }
  if (body.kind === 'basis') {
    const tz = tzShiftOf(body.tz);
    if (!validDay(body.date) || tz === null) return { status: 400, body: { error: 'bad-request' } };
    return { status: 200, body: hb(basisOf(body.date, event as EventId | undefined, couple, zhu, tz)) };
  }
  if (body.kind === 'leaf') {
    if (!validDay(body.date) || !zhu) return { status: 400, body: { error: 'bad-request' } };
    return { status: 200, body: leafAnswer(body.date, zhu) };
  }
  if (body.kind === 'shan') {
    const { shan, jian = '', months } = body;
    if (typeof shan !== 'string' || !SHAN_24.includes(shan) || typeof jian !== 'string' || (jian && !SHAN_JIAN[shan].includes(jian))) return { status: 400, body: { error: 'bad-request' } };
    // 第七轮 k7：日课单每项最多看 6 个月，竖造、安葬各自的月份合起来再加自定日期那个月，最多 14 个月；留到 24（原 3 个月，看 4 个月起回 400）
    if (!Array.isArray(months) || months.length < 1 || months.length > 24 || !months.every(validMonth)) return { status: 400, body: { error: 'bad-request' } };
    return { status: 200, body: { ruleset: RULESET_TAG, ...shanAnswer(shan, jian, months as string[]) } };
  }
  if (body.kind === 'donggong') return answerDonggong(body);
  return { status: 400, body: { error: 'bad-request' } };
}

/** 哪年哪月适合动工（会员；免费试 1 次同房子朝向配日子，客户端记次）：坐山必填，兼向只收四维山的两个，生年干支可空，起始年 1902–2096。 */
function answerDonggong(body: Record<string, unknown>): Answer {
  const { shan, jian = '', gz = '', year } = body;
  if (typeof shan !== 'string' || !SHAN_24.includes(shan) || typeof jian !== 'string' || (jian && !SHAN_JIAN[shan].includes(jian))) return { status: 400, body: { error: 'bad-request' } };
  if (typeof gz !== 'string' || (gz && !GZ60.has(gz)) || !Number.isInteger(year) || (year as number) < DG_YEAR_MIN || (year as number) > DG_YEAR_MAX) return { status: 400, body: { error: 'bad-request' } };
  return { status: 200, body: { ruleset: RULESET_TAG, ...donggongDays(donggongOf(shan, jian, gz || undefined, year as number), { shan, ...(jian ? { jian } : {}), ...(gz ? { gz } : {}) }) } };
}
/**
 * 第八轮 D-0035 F33：「哪年哪月动工」每个月再按「选日子 › 修造起房」同一判定逐日算（同 eventMonth 找「最近的好日子」那样），
 * 记下「平」以上、时段里有能用时辰的日子；页面「能动工」按它算，并给最早那一天。
 */
export function donggongDays<T extends { years: { months: { from: string; to: string; okDays?: string[]; goodDays?: string[] }[] }[] }>(a: T, zhu: Zhu): T {
  for (const y of a.years) for (const m of y.months) {
    const ok: string[] = [], good: string[] = [];
    for (let d = m.from; d <= m.to; d = addDays(d, 1)) {
      const j = judgeAs('xiuzao', d);
      const z = zongOf('xiuzao', j, j.facts, undefined, zhu);
      if (isGood({ level: j.level, zonghe: z }) && !z.why.includes(NO_HOUR_WHY)) { ok.push(d); if (z.tier !== '平') good.push(d); }
    }
    m.okDays = ok;
    m.goodDays = good;
  }
  return a;
}

/** 房子朝向配日子的免费试用（D-0022 第 30 点，D-16、I-03）：和其他推算一样每台设备试 1 次（客户端记次）。只答营造、搬家这几件事的一天：
 * 那一天的依据，加那个月排在最前的五天（和「选日子」同一排法）；整月逐日仍是会员。
 * shortcut: 服务器不计次（与其他推算的试用一样只记在本机），绕过客户端能多问；要严格限次得按账号在服务器计次。 */
const ZX_TRIAL = new Set<string>(['zhuangxiu', 'dongtu', 'nibi', 'xiuzao', 'shangliang', 'anmen', 'banjia', 'anchuang', 'anzao', 'kaiye']);
export function answerTrial(body: unknown, now = new Date()): Answer {
  if (isObject(body) && body.kind === 'donggong') return answerDonggong(body);
  if (!isObject(body) || body.kind !== 'zuoxiang') return { status: 400, body: { error: 'bad-request' } };
  const zhu = zhuOf(body.zhu);
  const tz = tzShiftOf(body.tz);
  const { date, event } = body;
  if (zhu === null || tz === null || !validDay(date) || typeof event !== 'string' || !ZX_TRIAL.has(event)) return { status: 400, body: { error: 'bad-request' } };
  const from = isoDay(now.getTime() - 2 * 86400_000);
  const days = eventMonth(date.slice(0, 7), event as EventId, undefined, zhu, tz ? () => tz : undefined).days.filter((d) => isGood(d) && d.date >= from).sort(compareZonghe).slice(0, 5);
  return { status: 200, body: { basis: basisOf(date, event as EventId, undefined, zhu, tz), month: { ruleset: RULESET_TAG, days } } };
}

/**
 * 给分享链接签名（D-0022 第 33 点，E-11）：会员分享时把链接的参数和算这一天用的「我家」、新人一起交来，
 * 服务器自己再判一次这一天，等级对得上才签（不替人签改过的结论）；新人生肖、长辈已不在也要和算等级用的一致。
 * free：免费的也签（r12h-1：两台手机两个说法），只签免费口本来就给的——等级、最好的一段钟点，要带 f=1（核对时据此不给会员才有的理由）。
 */
export async function answerSign(body: Record<string, unknown>, key?: string, free = false): Promise<Answer> {
  if (!key) return { status: 503, body: { error: 'not-configured' } };
  const link = typeof body.link === 'string' && body.link.length <= 2000 ? body.link : '';
  const q = new URLSearchParams(link);
  const couple = coupleOf(body.couple);
  const zhu = zhuOf(body.zhu);
  const e = q.get('e') ?? '';
  const d = q.get('d');
  const tz = tzFnOf(body.tzn);
  if (couple === null || zhu === null || tz === null || !EVENTS.has(e) || !validDay(d) || (e === 'jiaqu' && !couple)) return { status: 400, body: { error: 'bad-request' } };
  if (q.has('off') && q.get('off') !== String(480 + (tz?.(d) ?? 0))) return { status: 409, body: { error: 'mismatch' } };
  // 第八轮 F04 D：链接带规则集版本 r（签进去），只签现行版本
  if (q.has('r') && q.get('r') !== RULESET.version) return { status: 409, body: { error: 'mismatch' } };
  const same = (q.get('b') ?? '') === (couple?.bride ?? '') && (q.get('g') ?? '') === (couple?.groom ?? '') && (q.get('wg') === '1') === !!couple?.noWengGu && (q.get('fm') === '1') === !!couple?.noFumu;
  const t = tierOf(judgedOf(judgeAs(e as EventId, d, couple), e as EventId, zhu, couple, tz));
  // 第二十轮 H1：做寿材逢上马杀日，分享人手机上按生日把这天封顶「凶」（服务器不收生日，sm=1 只许往下压到凶，不能往上抬）
  const shangma = e === 'shoumu' && q.get('sm') === '1' && q.get('v') === '凶' && TIERS.indexOf(t) < TIERS.indexOf('凶');
  if (!same || (t !== q.get('v') && !shangma)) return { status: 409, body: { error: 'mismatch' } };
  const hs = q.get('hs') ?? '';
  if (free && (q.get('f') !== '1' || q.has('h') || (hs && !shichenOf(d, ruleOf(e as EventId), zhuFor(e as EventId, zhu, couple), couple, tz?.(d) ?? 0, e as EventId).hours.some((x) => x.zhi === hs && !/凶/.test(x.verdict))))) return { status: 409, body: { error: 'mismatch' } };
  return { status: 200, body: { s: await signShare(key, q) } };
}

/** 核对分享链接（免费，谁打开都能核）：q 是链接 # 后问号后面的那一串。 */
export async function answerVerify(body: unknown, key?: string): Promise<Answer> {
  if (!key) return { status: 503, body: { error: 'not-configured' } };
  if (!isObject(body) || typeof body.q !== 'string' || body.q.length > 2000) return { status: 400, body: { error: 'bad-request' } };
  const q = new URLSearchParams(body.q);
  const ok = await verifyShare(key, q);
  // 第八轮 F04 D：分享时的规则集版本（r；1.40.0 以前的链接没有 r）和现行不同——落地页等级对不上时如实说「规则更新过」，能查到的给这天怎么变的
  const ruleChanged = q.get('r') !== RULESET.version;
  const e = q.get('e') ?? '', d = q.get('d');
  const change = ok && ruleChanged && EVENTS.has(e) && validDay(d) ? ruleChangeOf(e as EventId, d, e === 'jiaqu' ? { bride: q.get('b') || undefined, groom: q.get('g') || undefined } : undefined) : undefined;
  const more = ok && q.get('f') !== '1' && EVENTS.has(e) && validDay(d) ? shareMore(q, e as EventId, d) : undefined;
  return { status: 200, body: { ok, ruleChanged, ...(change ? { change } : {}), ...(more ? { more } : {}) } };
}

/** 照习俗定的日子挑几点：「挑上午 9–11 点、下午 3–5 点」（开工和祭灶专页、分享落地页、朋友那张卡同一份）。 */
export function openAt(hours: Parameters<typeof hoursLine>[0], cautions: string[], ev: EventId): string {
  const got = [...(hoursLine(hours, bannedHours(cautions), usableWindow(ev), ev) ?? '').matchAll(/\S时（([\d–]+ 点)，([^，）]+)）/g)];
  return got.length ? `挑${got.map(([, h, w]) => `${w} ${h}`).join('、')}` : '时辰都一般，照平常时间办';
}

/**
 * 分享卡上的理由、「另有 N 条」是哪几条（第十一轮裁决：发的人看得到的，朋友点开那张卡片一样看得到，不用登录）。
 * 签名对得上、等级也对得上才给，只给链接上那一天、那件事。分享人家里的资料不在链接里：等级和不看家里时不同的，给的是不看家里时的理由（home）。
 */
function shareMore(q: URLSearchParams, ev: EventId, date: string): ShareMore | undefined {
  const couple = coupleOf({ bride: q.get('b') ?? '', groom: q.get('g') ?? '', noWengGu: q.get('wg') === '1', noFumu: q.get('fm') === '1' }) ?? undefined;
  const b = basisOf(date, ev, couple, undefined, q.has('off') ? Number(q.get('off')) - 480 : 0);
  if (!b.judged) return undefined;
  const home = tierOf(b.judged) !== q.get('v');
  if (home && (q.get('r') !== RULESET.version || !['v0', 'j', 'w', 'fz'].some((k) => q.has(k)))) return undefined;
  const p = hourPlan(ev, b.judged.cautions, b.hours, couple);
  const { why, rest } = dayShareLines({ cert: q.get('lz') === '1', ev, date, judged: b.judged, hours: b.hours, couple, ban: new Set([...p.pair, ...p.xph]), win: p.win, books: (b.duizhao && bookShare(bookRows(b.duizhao, b.judged, ev, ''))) || undefined });
  const h = q.get('h') ?? '', n = Number(/(?:^|\.)[opq](\d+)/.exec(h)?.[1] ?? 0);
  // 节令、做七那天先说照常办，和复制文字第一行同一个意思；卡上已有一句几部书怎么说的（短码 Y、B），这里不再说
  const fixed = fixedDay(b.judged.cautions);
  const heeds = heedFromCodes(h, couple, q.get('v') ?? '').map(say);
  const lines = why.filter((x) => !(/(?:^|\.)[YB]\d/.test(h) && /^(?:说到的 \d+ 部古书|古书里 )/.test(x)) && !heeds.includes(say(x)));
  const kid = KID_EV.has(ev) && q.get('w') === chongZhi(b.judged.ganzhi) ? ['这天和孩子的生肖相冲'] : [];
  return { ...(fixed ? { fixed: { day: fixed.slice(3), open: openAt(b.hours, b.judged.cautions, ev) } } : {}), why: [...kid, ...lines], rest: n > rest.length ? [...rest, `还有 ${n - rest.length} 条是按分享人家里的情况说的`] : rest, ...(home ? { home: true as const } : {}) };
}

// ---------------------------------------------------------------- 会员资格

/** 会员资格与到期（账号页显示用）。plan：yearly／monthly＝订阅（订阅的 7 天免费试用也算在里面），permanent＝内部会员。 */
export interface Membership {
  member: boolean;
  /** 会员从哪来：wengua＝梅花易数会员（D-0005），huangli＝黄历自己的权益 huangli_member（D-0009）。 */
  source: 'wengua' | 'huangli' | null;
  plan: 'yearly' | 'monthly' | 'permanent' | null;
  until: string | null;
}
const NONE: Membership = { member: false, source: null, plan: null, until: null };

/** 查会员要的东西。revenueCatKey：RevenueCat 的 secret key（Worker 密钥 REVENUECAT_SECRET_KEY），没配就不查 huangli_member。 */
export interface AccountEnv {
  supabaseUrl: string;
  supabaseAnonKey: string;
  revenueCatKey?: string;
  /** 认不认 Stripe 沙盒（测试卡）买的 huangli_member：开发服务器认，正式 Worker 默认不认（REVENUECAT_ALLOW_SANDBOX=1 才认）。苹果沙盒（TestFlight、审核员）一直认。 */
  revenueCatSandbox?: boolean;
  fetcher?: typeof fetch;
}

/** 一个账号的会员资格在本实例里记一会儿，免得每翻一个月都去问一次。 */
const memberCache = new Map<string, { at: number; m: Membership }>();

/**
 * 梅花易数会员：memberships 里未过期、内部会员（comp_members）。用调用者自己的令牌去查（memberships 只许读自己的那一行），不需要服务端密钥。
 * D-0023（创始人 2026-12-09）：黄历不再按注册时间送新账号 3 天体验；免费试用只在订阅时有一次（7 天，付款渠道设）。
 */
export async function wenguaOf(supabaseUrl: string, anonKey: string, authorization: string, fetcher: typeof fetch = fetch, now = Date.now()): Promise<Membership> {
  const headers = { apikey: anonKey, Authorization: authorization };
  const [m, c] = await Promise.all([
    fetcher(`${supabaseUrl}/rest/v1/memberships?select=expires_at,product_id`, { headers }),
    // 内部会员 (permanent, 2026-12-04). Before its table exists the answer is an error: not counted.
    fetcher(`${supabaseUrl}/rest/v1/comp_members?select=user_id`, { headers }).catch(() => null),
  ]);
  if (!m.ok) throw new Error('membership');
  if (c?.ok && ((await c.json().catch(() => [])) as unknown[]).length > 0) return { member: true, source: 'wengua', plan: 'permanent', until: null };
  const rows = (await m.json()) as { expires_at: string | null; product_id?: string | null }[];
  const paid = rows.filter((r) => r.expires_at && Date.parse(r.expires_at) > now).sort((a, b) => Date.parse(b.expires_at!) - Date.parse(a.expires_at!))[0];
  // claim-purchases 按问卦的商品 ID 存（网页年度也换成 wengua.member.yearly）。
  if (paid) return { member: true, source: 'wengua', plan: paid.product_id === 'wengua.member.yearly' ? 'yearly' : 'monthly', until: paid.expires_at };
  return NONE;
}

export const isMember = async (supabaseUrl: string, anonKey: string, authorization: string, fetcher: typeof fetch = fetch) => (await wenguaOf(supabaseUrl, anonKey, authorization, fetcher)).member;

/**
 * 黄历会员（D-0009）：RevenueCat 权益 huangli_member，按 Supabase 用户 id（即 RevenueCat App User ID）读
 * REST v1 GET /subscribers/{id}。expires_date 为 null 是不过期（后台赠送）。
 */
export async function huangliOf(sub: string, secretKey: string, fetcher: typeof fetch = fetch, now = Date.now(), allowSandbox = false): Promise<Membership> {
  const r = await fetcher(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(sub)}`, { headers: { Authorization: `Bearer ${secretKey}`, Accept: 'application/json' } });
  if (!r.ok) throw new Error('revenuecat');
  const body = (await r.json()) as {
    subscriber?: { entitlements?: Record<string, { expires_date?: string | null; product_identifier?: string; purchase_date?: string | null }>; subscriptions?: Record<string, { is_sandbox?: boolean; store?: string }> };
  };
  // 权益名不分大小写（创始人 2026-12-15 后台建成 Huangli_Member，付了款仍是免费）；同名几个都看，取最好的。
  const all = Object.entries(body.subscriber?.entitlements ?? {}).filter(([k]) => k.toLowerCase() === 'huangli_member').map(([, e]) => {
    // 网页测试卡买的（沙盒）不能在正式环境里变成会员。苹果的沙盒要认：TestFlight 和审核员买的都是沙盒，不认就是「买了没开通」。
    const bought = body.subscriber?.subscriptions?.[e.product_identifier ?? ''];
    if (!allowSandbox && bought?.is_sandbox && bought.store !== 'app_store') return NONE;
    const until = e.expires_date ?? null;
    if (until && Date.parse(until) <= now) return NONE;
    if (!until) return { member: true, source: 'huangli', plan: 'permanent', until: null } as Membership;
    // 网页买的商品 ID 是 Stripe 的 price_…：认不出就看时长，超过两个月是年度（与梅花易数 isYearly 同法）。
    const yearly = e.product_identifier === 'huangli.member.yearly' || (!!e.purchase_date && Date.parse(until) - Date.parse(e.purchase_date) > 62 * 86400_000);
    return { member: true, source: 'huangli', plan: yearly ? 'yearly' : 'monthly', until } as Membership;
  });
  return all.filter((m) => m.member).sort((a, b) => (b.until ? Date.parse(b.until) : Infinity) - (a.until ? Date.parse(a.until) : Infinity))[0] ?? NONE;
}

/** 黄历服务器的会员 = 梅花易数会员 或 huangli_member 有效（D-0009）。两边都是会员时，取永久、再取到期晚的。 */
export async function membershipOf(sub: string, env: AccountEnv, authorization: string, now = Date.now()): Promise<Membership> {
  const [w, h] = await Promise.all([
    wenguaOf(env.supabaseUrl, env.supabaseAnonKey, authorization, env.fetcher, now).catch((e: Error) => e),
    env.revenueCatKey ? huangliOf(sub, env.revenueCatKey, env.fetcher, now, !!env.revenueCatSandbox).catch((e: Error) => e) : NONE,
  ]);
  const ok = [w, h].filter((m): m is Membership => !(m instanceof Error) && m.member);
  const rank = (m: Membership) => (m.plan === 'permanent' ? Infinity : Date.parse(m.until!));
  const best = ok.sort((a, b) => rank(b) - rank(a))[0];
  // 一边查不到：另一边已是付费或永久会员就够了；否则不能断定，报查询失败。
  if (best) return best;
  if (w instanceof Error) throw w;
  if (h instanceof Error) throw h;
  return best ?? NONE;
}

/** 一个账号的会员资格（带本实例缓存）；fresh 时重查并更新缓存。 */
export async function memberOf(sub: string, env: AccountEnv, authorization: string, fresh = false): Promise<Membership> {
  const hit = memberCache.get(sub);
  // 刚开通的会员不必久等：不是会员的结果只记 20 秒。
  if (!fresh && hit && Date.now() - hit.at < (hit.m.member ? 300_000 : 20_000)) return hit.m;
  const m = await membershipOf(sub, env, authorization);
  memberCache.set(sub, { at: Date.now(), m });
  if (memberCache.size > 5000) memberCache.delete(memberCache.keys().next().value!);
  return m;
}

/** 整个请求。Worker 与开发服务器共用。 */
export async function handleAlmanacRequest(
  req: { method: string; path: string; params: URLSearchParams; authorization: string | null; json(): Promise<unknown>; /** 只有开发服务器给：连用 30 天的验收把手机拨到以后，服务器也照那天算 */ now?: Date },
  env: AccountEnv & { member?: (authorization: string | null) => Promise<boolean>; shareKey?: string },
): Promise<Answer> {
  try {
    // 问卦•黄历（2026-12-06）：客户端先问会员资格，好分清「查询中／免费／会员／查询失败」四种状态。
    if (req.path === '/api/entitlement') {
      if (req.method !== 'GET') return { status: 405, body: { error: 'method' } };
      if (env.member) return { status: 200, body: { status: (await env.member(req.authorization)) ? 'member' : 'free', signedIn: !!req.authorization } };
      if (!env.supabaseUrl || !env.supabaseAnonKey) return { status: 200, body: { status: 'free', signedIn: false } };
      const user = await verifiedUser(req.authorization, env.supabaseUrl, env.fetcher);
      if (!user) return { status: 200, body: { status: 'free', signedIn: false } };
      // 账号页与刚开通时：每次都重新查（不用缓存），顺手更新缓存。
      const m = await memberOf(user.sub, env, req.authorization!, true);
      return { status: 200, body: { status: m.member ? 'member' : 'free', signedIn: true, source: m.source, plan: m.plan, until: m.until } };
    }
    if (req.method === 'GET') return answerFree(req.path, req.params, req.now);
    if (req.method === 'POST' && req.path === '/api/almanac/teaser') {
      const body = await req.json().catch(() => null);
      return isObject(body) ? answerTeaser((k) => (typeof body[k] === 'string' ? (body[k] as string) : null), req.now) : { status: 400, body: { error: 'bad-request' } };
    }
    if (req.method === 'POST' && req.path === '/api/almanac/often') return answerOften(await req.json().catch(() => null));
    if (req.method === 'POST' && req.path === '/api/almanac/trial') return answerTrial(await req.json().catch(() => null), req.now);
    if (req.method === 'POST' && req.path === '/api/almanac/verify') return answerVerify(await req.json().catch(() => null), env.shareKey);
    if (req.method === 'POST' && req.path === '/api/almanac/sign') { const b = await req.json().catch(() => null); return isObject(b) ? answerSign(b, env.shareKey, true) : { status: 400, body: { error: 'bad-request' } }; }
    if (req.method !== 'POST' || req.path !== '/api/almanac') return { status: 405, body: { error: 'method' } };
    let member: boolean;
    if (env.member) member = await env.member(req.authorization);
    else {
      if (!env.supabaseUrl || !env.supabaseAnonKey) return { status: 503, body: { error: 'not-configured' } };
      const user = await verifiedUser(req.authorization, env.supabaseUrl, env.fetcher);
      if (!user) return { status: 401, body: { error: 'sign-in' } };
      member = (await memberOf(user.sub, env, req.authorization!)).member;
    }
    if (!member) return { status: 403, body: { error: 'member' } };
    const body = await req.json().catch(() => null);
    return isObject(body) && body.kind === 'sign' ? answerSign(body, env.shareKey) : answerMember(body);
  } catch {
    return { status: 500, body: { error: 'unavailable' } };
  }
}
