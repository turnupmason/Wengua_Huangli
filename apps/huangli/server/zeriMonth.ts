/**
 * 按月看吉日（官网 /huangli/zeri/<事>/2027-05，第十轮获客调研第 3、5 条）：搜「2027 年 5 月搬家吉日」的人打开就有日期、星期、理由、冲谁。
 * 只给免费那一层（D-0038 第 2、4 条）：这个月最好的一天和它的依据、最近的周末；其余日子只说有几天。等级、先后都取现有函数，不另算。
 * 按北京时间、不看「我家」。另有两张应季页：开工（kaigong）、正月出行（chunjie-chuxing），年份取下一个春节。
 * 第十一轮：最好的一天、最近的好日子、几点能用，全取选日子免费预告那一份（teaserOf、yearCount、lateSay），点进 App 不变。
 */
import { TIERS, BOOKS_N, EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS, RATING_BOOKS, ZODIAC, compareZonghe, isGood, noHourDay, ruleOf, showLabel, sujiNames, tierOf, tipKind, tipName, type AlmanacJudgedData, chongRi, fuPo, type EventId, type ZongTier } from '../src/domain/almanacShared';
import { workAlt, workSay } from '../src/domain/altDay';
import { bookOnly, bookRows, bookTally } from '../src/domain/booksSay';
import { KID_EV, ZANG_EV, chongZhi } from '../src/domain/calendarShare';
import { duskOnly, goneToday, leadReason, qingDay, qingSay, rowWhy } from '../src/domain/decisive';
import { holidayOf, isOfficeDay } from '../src/domain/holidays';
import { jiaojieOf } from '../src/domain/jiaojie';
import { publishedHoliday } from '../src/domain/holidayTables';
import { plainVotes, plainZonghe } from '../src/domain/plain';
import { taishenDayHit } from '../src/domain/taishen';
import { kidSkip, yearEnd } from '../src/domain/nearBest';
import { SOON_EV, soonFirst } from '../src/domain/pickCard';
import { chunCount, GUA_NIAN, lunarYearOf, nearYear } from '../src/domain/guaNian';
import { gzBirthYears, gzYearOf, zhengOf } from '../src/domain/leafExplain';
import { guonian } from '../src/domain/guonian';
import { lateSay } from '../src/domain/rank';
import { eventMonth, hourAt, oftenOf, openAt, qingOther, shopOpen, siteSkip, suiPoEv, suiPoOf as suiBack, teaserOf, yearCount } from './almanac';
import { duizhaoOf } from './duizhao';
import { cardPath } from './shareCard';
import { todayZiliao } from './today-extra';
import { dayFacts, dayHuangHei, isTuWang, TU_WANG } from './yuxiaji';
import { BASE, HOME, chips, ctaCard, esc, folkDay, hero, legend, md, nextMonth, pickUrl, quiet, seal, skipSay, togetherCard, whoSay, wk, ym, type Meta } from './zeri';
import { SHAN_ZHONG } from './xiangzhu';

/** as：选日子里叫什么（提车按「签约交易」看，同那边搜「提车」；r09-1、r27-4：原来另加一条出行，点进去就变样）；cert：只是去领证，只看工作日。 */
export type MonthTopic = { slug: string; name: string; ev: EventId; doing: string; as?: string; cert?: true; /** 没有按月页，每月那行直接进选日子 */ solo?: true };
export const MONTH_TOPICS: MonthTopic[] = [
  { slug: 'jiaqu', name: '结婚', ev: 'jiaqu', doing: '结婚' },
  { slug: 'banjia', name: '搬家', ev: 'banjia', doing: '搬家' },
  { slug: 'kaiye', name: '开业', ev: 'kaiye', doing: '开业' },
  { slug: 'chuxing', name: '出行', ev: 'chuxing', doing: '出远门' },
  { slug: 'tiche', name: '提车', ev: 'qiyue', doing: '提车', as: '签约交易' },
  { slug: 'qiyue', name: '签约', ev: 'qiyue', doing: '签约' },
  { slug: 'lingzheng', name: '领证', ev: 'jiaqu', doing: '领证', cert: true },
];
/** 没有「按事」页、直接去这个月的：提车、领证。 */
export const monthOnly = (t: MonthTopic) => !!t.as || !!t.cert;
/** 选日子里这件事的地址；领证带上 lz=1，那边只列工作日。 */
export const topicUrl = (t: MonthTopic, m?: string, d?: string) => `${t.cert ? pickUrl(t.ev, m).replace('&lz=0', '') : pickUrl(t.ev, m)}${d ? `&d=${d}` : ''}${t.cert ? '&lz=1' : ''}`;
/** 从一行日子点进去：直接停在那天的日签，不停在页顶别的日子上（第二十九轮盲审 k09）。 */
export const LOOK = '&look=1';
/** 这个月从今天起有没有上班日的好日子。 */
export const goodOffice = (ev: EventId, m: string, today: string) => eventMonth(m, ev).days.some((d) => d.date >= today && office(d.date) && isGood(d) && !noHourDay(d));
const wedUrl = (cert: boolean, m: string, d?: string) => topicUrl(MONTH_TOPICS.find((t) => t.ev === 'jiaqu' && !!t.cert === cert)!, m, d);
export const office = (d: string) => isOfficeDay(d, holidayOf(d, 'cn'));
export const SEASON = { kaigong: '开工吉日', 'chunjie-chuxing': '过年哪天出行' } as const;
export type SeasonId = keyof typeof SEASON;

/** 本月起往后 13 个月。 */
export const monthWindow = (today: string) => Array.from({ length: 12 }).reduce<string[]>((a) => [...a, nextMonth(a[a.length - 1])], [today.slice(0, 7)]);
const animals = (zs: string[]) => zs.map((z) => ZODIAC.find((x) => x.zhi === z)!.animal).join('、');
const day = (d: string) => `${md(d)}（${wk(d)}）`;
const nw = (s: string) => `<span class="nw">${s}</span>`;
/** 大日期前面的年份写小一号，等级章和日期排得进一行。 */
const yearOf = (d: string) => `<small>${d.slice(0, 4)}年</small>`;
const good = (t: ZongTier) => t === '上吉' || t === '次吉';

type Picked = Pick<ReturnType<typeof teaserOf>, 'top' | 'flat' | 'weekend' | 'spring'> & { best?: AlmanacJudgedData; /** 等级最高里最早的一天，和 App 结论卡第一行同一天；就是 best 的不给 */ lead?: AlmanacJudgedData };
export const judged = (ev: EventId, d: string) => eventMonth(d.slice(0, 7), ev).days.find((x) => x.date === d)!;
/** 出远门年前还有好日子的，那天排头，和选日子卡同一天（N12-H）；除夕到初三只有清早能走，不排头（N18-B），「年前回家」那行照给。 */
export const leadOf = <D extends { date: string }>(ev: EventId, t?: { lead?: D; spring?: { before: D | null } }) => { const eve = ev === 'chuxing' ? t?.spring?.before : undefined; return eve && !yearEnd('', eve.date) && t?.lead && eve.date < t.lead.date ? eve : t?.lead; };
/** 年前那天逢除夕没排头的，后面说的「最早」写明是年后（N18-B）。 */
export const afterYear = (sp: Picked['spring'], d: string) => (sp?.before && sp.before.date < d && yearEnd('', sp.before.date) ? '年后' : '');
/** 一个月里最好的一天、有几天，就是选日子的免费预告。 */
export function pickMonth(t: MonthTopic, month: string, from: string | null, p: Omit<Picked, 'best' | 'lead'> & { best?: { date: string }; lead?: { date: string } } = teaserOf(month, t.ev, undefined, from, undefined, undefined, false, undefined, undefined, 'month')): Picked {
  return { ...p, best: p.best && judged(t.ev, p.best.date), lead: ((d) => (d && d.date !== p.best?.date ? judged(t.ev, d.date) : undefined))(leadOf<{ date: string }>(t.ev, p)) };
}
/**
 * 从这天起换到哪天：和选日子结论卡第一行同一天（等级最高里最早的）；前头还有次一等的，word 写「上吉日子」，不说「最近的好日子」（r07-3）。
 * 一年里都没有好日子时给最近能考虑的一天。
 */
export function nearestGood(ev: EventId, from: string, /** 页面已经算好的那个月，不重算 */ got?: (month: string) => ReturnType<typeof teaserOf> | undefined): (AlmanacJudgedData & { word: string; /** 更早也好、因俗忌让开的那天 */ over?: Over }) | undefined {
  const { near, over } = yearCount(from.slice(0, 7), ev, undefined, from, undefined, undefined, undefined, undefined, undefined, siteSkip(ev, from.slice(0, 7)));
  if (!near) return undefined;
  const m = near.date.slice(0, 7);
  const t = near.tier === '平' ? undefined : got?.(m) ?? teaserOf(m, ev, undefined, from, undefined, undefined, false, undefined, undefined, 'month');
  const lead = leadOf<{ date: string; tier: ZongTier }>(ev, t);
  return { ...judged(ev, lead?.date ?? near.date), word: near.tier === '平' ? '可以考虑的日子' : lead && near.date < lead.date && near.tier !== lead.tier ? `${lead.tier}日子` : '好日子', over };
}
type Over = ReturnType<typeof yearCount>['over'];
/** 「最近的好日子」前头其实还有一天、逢除夕这类让开了：写出来，不然翻到那个月看着像说错了（2026-12-30 盲审）。 */
export const overSay = (o: Over, tier?: ZongTier) => (o ? `${nw(day(o.date))}更早，${tier && tier !== o.tier ? '' : '也'}是「${o.tier}」，只是${/^逢|日$/.test(o.sj) && !/除夕|初一/.test(o.sj) ? '逢' : '赶上'}${o.sj.replace(/^逢/, '')}；不介意的可以用` : '');
/** 选日子先给上班日的几件（同 PickView 的 WORK_FIRST，tests/round11-W2.test.ts 核对两边一样）。 */
export const WORK_FIRST = new Set<EventId>(['kaoshi', 'qiyue', 'maifang', 'shangren', 'shangshu', 'susong', 'yangzi', 'shoufeng']);
/** 目录页最上面的几件。 */
export const TOP_EVENTS: EventId[] = ['banjia', 'kaiye', 'qiyue', 'titou', 'chuxing', 'kaoshi'];
/** 头一张卡写哪天要整年算过才知道的几件（等不了的、先给上班日的、常看的）：打包时算好放进每日快照，目录页直接写。 */
export const SLOW_ANSWER = new Set<string>([...SOON_EV, ...WORK_FIRST, ...TOP_EVENTS]);
/** 最好的一天逢周末、放假时先给的那个上班日，和选日子头一句同一天（teaserOf、yearCount 的 office）；best 空着＝这个月没有合适的，看最近的好日子是不是上班日。网页按大陆的假日。 */
export function officeFirst(ev: EventId, month: string, from: string | null, best?: string): Off | undefined {
  if (!WORK_FIRST.has(ev) || (best && office(best))) return undefined;
  const now = best && teaserOf(month, ev, undefined, from, undefined, undefined, false, undefined, undefined, 'now', undefined, office).office;
  // 推的那天只有几点能用，更早还有同一等、钟点宽的上班日：给早的（第三十轮盲审 m13：打官司 1月8日、1月11日）
  if (now) { const early = now.late && eventMonth(month, ev).days.find((d) => d.date >= (from ?? month) && d.date < now.date && tierOf(d) === now.tier && office(d.date) && isGood(d) && !noHourDay(d) && !lateSay(d, ev) && !sujiNames(d.cautions).length && !marksOf(ev, d.date).length); return early ? { date: early.date, tier: now.tier } : now; }
  // 头一张卡给的是「等级最高里最早的」（nearestGood），那天不上班也要另给上班日
  const y = yearCount(month, ev, undefined, from, undefined, undefined, undefined, office), head = y.near && nearestGood(ev, from ?? `${month}-01`)?.date;
  return best || (head && !office(head)) ? y.office : undefined;
}
type Off = { date: string; tier: ZongTier; /** 只有几点能用 */ late?: string };
const nightOnly = (ev: EventId, d: string) => /以后/.test(lateSay(judged(ev, d), ev) ?? '');
/** 「赶时间」那天后面接的一句：出行白天没有好钟点的，和 App 同一句。 */
export const soonSay = (ev: EventId, d: string) => ((x) => [x, offWork(ev, d)].filter(Boolean).join('；'))(soonSay0(ev, d));
/** 逢周末、放假的，改用哪个上班日：当月有上吉、次吉的写它；没有就写当月的「平」，再写往后最近的好日子。头一张卡、下面几行、全年表同一份（第二十八轮盲审 j23：同一页一处 5 月 10 日、一处 5 月 21 日）。only：只说当月。 */
export function workday(ev: EventId, m: string, from: string | null, d: string, only = false): string {
  const o = officeFirst(ev, m, from, d), say = (x: Off) => `${md(x.date)}（${[...new Set([...(/[六日]/.test(wk(x.date)) ? [wk(x.date), '调休上班'] : []), x.tier, ...marksOf(ev, x.date)])].join('，')}）`;
  if (o && o.date.startsWith(m)) return say(o);
  const fs = eventMonth(m, ev).days.filter((x) => (!from || x.date >= from) && x.date !== d && office(x.date) && isGood(x) && !noHourDay(x)), f = fs.find((x) => x.date > d) ?? fs[0];
  return [f && say({ date: f.date, tier: tierOf(f) }), !only && o && `${f ? '等得及就用' : ''}${say(o)}`].filter(Boolean).join('，');
}
/** 要对方上班的事，「赶时间」那天放假：写明，再给最近的工作日（第十五轮盲审：签约给了元旦）。 */
export const offWork = (ev: EventId, d: string) => { const h = WORK_FIRST.has(ev) && !/[六日]/.test(wk(d)) && publishedHoliday(d, 'cn'); if (!h || h.work) return ''; if (tierOf(judged(ev, d)) !== '平') { const w = workday(ev, d.slice(0, 7), d, d); return `${h.name.replace(/假期|，.*$/g, '')}放假${w ? `，要在工作日办的用${w}` : ''}`; } const o = [d.slice(0, 7), nextMonth(d.slice(0, 7))].flatMap((m) => eventMonth(m, ev).days).find((x) => x.date > d && office(x.date) && isGood(x) && !noHourDay(x)); return `${h.name.replace(/假期|，.*$/g, '')}放假${o ? `，要在工作日办的用${md(o.date)}（${tierOf(o)}）` : ''}`; };
/** 考试不挑钟点；晚上才交节的那天，写明「平」按交节以后算（第二十八轮盲审 j27：点进去写着 22:10 以前仍按上个月算）。 */
export const lateJie = (d: string) => ((m) => (m && +m[1] >= 17 ? `；「${tierOf(judged('kaoshi', d))}」按晚上 ${m[1]}:${m[2]} 交${m[3]}以后算` : ''))(/(\d{1,2}):(\d\d) 交([^：；，]+)/.exec(jiaojieOf(d)));
/** 白天没有好钟点、要等晚上交节以后的。 */
export const nightSay = (ev: EventId, d: string) => (nightOnly(ev, d) ? `要到晚上 ${(lateSay(judged(ev, d), ev) ?? '').replace(/^只有|能用$|北京时间/g, '').trim()}${((t) => (t ? `（那时交${t}）` : ''))(/交([^：；，]+)/.exec(jiaojieOf(d))?.[1])}` : '');
const soonSay0 = (ev: EventId, d: string) => ((x) => (ev === 'chuxing' && x && nightOnly(ev, d) ? `不好不坏，照常走；想挑钟点的，${nightSay(ev, d)}` : x))(lateSay(judged(ev, d), ev));
/** 出门、签约这类等不了的，好日子还远：先给最近能办的那天，和选日子卡头一行同一天（G2）。 */
export function soonDay(ev: EventId, from: string | null, far?: { date: string }): string | undefined {
  const w = from && far && (SOON_EV.has(ev) || ev === 'kaiye') ? yearCount(from.slice(0, 7), ev, undefined, from).wait : undefined;
  // 夜里交节以后才有吉时的：出行照常走（D-0047 第 197 条，和 App 同一天），别的事不当「赶时间也能办」
  return soonFirst(ev === 'kaiye' ? 'qiyue' : ev /* 铺租在跑，等不了三个月（第三十轮盲审 m23） */, from ?? '', far, w) && (ev === 'chuxing' || !(ev === 'kaoshi' ? lateJie(w!.date) : nightOnly(ev, w!.date))) /* 考试在白天：晚上才交节、白天按上个月算不推荐的，不当「赶时间」（第二十九轮盲审 k06） */ ? w!.date : undefined;
}
/** 换成下一天的那张卡头一句。 */
export const goneSay = (today: string, tier: ZongTier) => `今天（${nw(md(today))}，${tier}）的好钟点过了，所以先看这天`;
/** 元旦各地都放假，不收起（第十六轮盲审 x25：海外看签约页，叫人元旦去签）；其余大陆的假、调休在别的时区收起。 */
const CNH = (x: string) => /放假|^大陆/.test(x) && !/^元旦/.test(x);
const offHead = (d: string) => (/[六日]/.test(wk(d)) ? '周末也能办的话，' : d.endsWith('-01-01') ? '放假也能办的话，' : '<span class="cnh">放假也能办的话，</span>');
/** 等级后面接一句「只有 13–15 点能用」（r27-9、r33-1），和选日子同一句。 */
/** 最后那段钟点和「能用」不拆开（320 宽上「能用」两个字单占一行）。 */
const lastHour = (x: string) => x.replace(/[\d–]+[ \u00a0]点能用$/, (t) => nw(t));
export const onlySay = (only: string | undefined) => (only ? only.split(/；(?=[^；]*放假)/).map((x) => `<span class="only${CNH(x) ? ' cnh' : ''}">${lastHour(esc(x))}</span>`).join('') : '');
/** 描述里跟在等级后面的：「，只有 11–13 点能用」。 */
export const lateOf = (ev: EventId, j: AlmanacJudgedData) => ((x) => (x ? `，${x}` : ''))(lateSay(j, ev));
/** d 这天的好钟点几点就算过了；整天都还能办的给空。和 App「今天过了从明天算起」同一个函数（goneToday）。 */
export const overHour = (ev: EventId, d: string): number | undefined => { const j = judged(ev, d); return Array.from({ length: 23 }, (_, i) => i + 1).find((h) => goneToday(ev, j, h)); };
/** 过了那个钟点就换下一张（页面里 wgOver 照看的人当地的钟点换，2026-12-30 第十四轮盲审：夜里大字还写今天）。 */
export const swap = (a: string, b: string, today: string, h: number) => `${a.replace(' ans"', ` ans" data-h="${h}" data-d="${today}"`)}\n${b.replace(' ans"', ' ans" data-alt hidden')}<script>wgOver()</script>`;
/** 离今天还有几天；按北京时间，过了北京半夜页面就换新（worker/topics.ts）。 */
/** 倒数按北京的今天算；人在别的时区、当地还是另一天的，页尾脚本照当地的今天改（第十六轮盲审 x24：这里写 23 天，点进黄历写 24 天）。 */
const cdHtml = (d: string, left: string, pre: string) => `<small data-cd="${d}">${pre}${left}</small>`;
const away = (d: string, today: string) => ((n) => (n < 0 ? '' : n ? n === 1 ? '明天' : `还有 ${n} 天` : '就是今天'))((Date.parse(d) - Date.parse(today)) / 864e5);

/** 几条旧讲究加起来才降等的：《剋择讲义》那条并进去只说一遍，不先说「不降」又说「降」（第二十八轮盲审 j01）。 */
export const oneCount = (why: string) => {
  const m = why.match(/；?《剋择讲义》有小忌（([^）]*)），不降等级/);
  if (!m || !why.includes('叠在一起降一等')) return why;
  return why.replace(m[0], '').replace(/^；/, '').replace(/条旧讲究说这天不太好(?:（([^）]*?)(等)?）)?/, (_x, ns: string | undefined, d: string | undefined) => { const all = [...new Set([...(ns ? ns.split('、') : []), ...m[1].split('、')])]; return `条旧讲究说这天不太好（${all.join('、')}${d ?? ''}）`; });
};
const SAYS = { yes: ['yes', '宜'], no: ['no', '忌'], mute: ['mu', '没提'], same: ['mu', '同协纪'] } as const;
/**
 * 八部书的题签排一排，各盖宜、忌；没提到这件事的退后。哪部说什么和 App「每部书怎么说」同一个函数，几部说可以就是数章的个数
 * （《诹吉便览》照《协纪》编，写「同协纪」，不另算一部）。
 */
function booksSay(ev: EventId, j: AlmanacJudgedData, head = '', noHour = false /* 只去登记，不写钟点 */): string {
  const rows = bookRows(duizhaoOf(j.date, ruleOf(ev)), bookOnly(j), ev, ''), name = (x: string) => x.replace(/[《》]|钦定/g, '');
  // 没翻过黄历的人看：只有「黄道日」不用解释，吉神、星宿的名字后面跟半句白话
  const also = rowWhy(j).replace(/^好在(值日的\S宿)/, '$1，古书说吉利').replace(/^好在(?!黄道)([^；，]+)/, (_m, x: string) => { const de = x.split('、').filter((y) => y !== '母仓'); return [de.length ? `逢${de.join('、')}，古书说能化解不吉` : '', x.includes('母仓') ? '逢吉神「母仓」' /* 《协纪》只说宜纳财、栽种、牧养，不和天德、月德并提 */ : ''].filter(Boolean).join('；'); })
    .replace('差在地支冲当年太岁，大事古书说要避', '只是这天冲当年太岁，古书说办大事要避开，所以降一等').replace(/^好在黄道日/, () => `当天是黄道日（${dayHuangHei(dayFacts(j.date)).shen}）`)
    // 降了等的，那几条旧讲究写出名目（第八轮盲审）
    .replace(/条旧讲究说这天不太好，几条叠在一起(，降一等)?/, () => { const js = j.cautions.filter((c) => tipKind(c) === 'J'), ns = [...new Set(js.map(tipName).filter(Boolean))]; return `条旧讲究说这天不太好${ns.length ? `（${ns.join('、')}${ns.length < js.length ? '等' : ''}）` : ''}，叠在一起降一等`; }).replace(/^[两三四五六七八]部书说可以；/, '' /* 前一句刚说过几部 */)
    .replace(/老通书说这天逢(「[^」]+」(?:（[^）]*）)?)，稍有不利/, (x, n: string) => (j.zonghe!.why.some((w) => w.startsWith('《剋择讲义》（只这一部书说）')) ? `《剋择讲义》说这天逢${n}，只有它提，降一等` : x));
  // 「8 部书里，3 部说宜、1 部说忌、3 部没提」加起来不够八部（另一部照《协纪》编）：直接说几部说可以、哪部说不宜
  const no = rows.filter((r) => r.says === 'no').map((r) => r.name).join('');
  // 后头说「差在……」的，前头不写「没有说忌的」，免得一句话里打架
  const lead = leadReason(j).replace(/^[两三四五六七八]部/, (x) => `${'两三四五六七八'.indexOf(x[0]) + 2} 部`), tally = bookTally(rows, j).replace('；其余没提到这件事', ''), su = plainZonghe(j.zonghe!).bad.find((x) => /^值日的\S+，老说法不吉$/.test(x)), n9 = rows.length > RATING_BOOKS.length;
  // 伏断日：行家查日必看，照选日子详情那句写出来；断奶、筑墙这几件本来宜伏断的不写（第九轮盲审）
  const fd = fuDuan(ev, j) ? '这天是伏断日，有的书说诸事难成，《协纪》不认，不影响等级' : /^(duanru|zhuqiang)$/.test(ev) && j.reasons.some((x) => x.includes('伏断日')) ? `这天是伏断日，《玉匣记》说${ev === 'duanru' ? '断奶' : '筑墙'}正该用它` : '';
  const two = (tierOf(j) === '上吉' || (j.zonghe!.base === '上吉' && also.includes('只有它提，降一等'))) && j.zonghe!.yes.length === 2, fell = two && tierOf(j) !== '上吉';
  const twoSay = two ? `讲到这件事的书少：${rows.find((r) => r.says === 'yes' && !r.name.includes('臞仙'))?.name ?? '《玉匣记》'}说宜，《臞仙》又把这天评为上吉，${fell ? '本来' : '就'}定为上吉` : '';
  const why00 = lead ? [lead, fd].filter(Boolean).join('；') : [no ? `${rows.filter((r) => r.says === 'yes').length} 部书说可以，${no}说不宜${((o) => (o ? `；${o.name}说这天「${o.day}」，没提这件事，不算票` : ''))(rows.find((r) => r.says === 'mute' && /凶|不/.test(r.day ?? '') && !r.name.includes('剋择')))}` : /差在|只是这天冲/.test(also) ? tally.replace('，没有说忌的', '') : fd ? tally.replace('，没有说忌的', '') : tally, fell ? twoSay : '', fell ? also.replace(/^好在[^；]*；/, '' /* 正说为什么降，不插一句好话 */).replace('只有它提，降一等', `只有它提，降一等，成了${tierOf(j)}`) : ev === 'fuzang' ? also.replace(/差在(.宿)值日，安葬古书说忌/, '这天$1值日，古书说忌安葬；附葬也算下葬，所以降一等') : also, su && !(ZANG_EV.has(ev) && /[房虚昴星]宿/.test(su)) /* 忌的是下葬，和这件事无关的不提（2026-12-31 查说话） */ && !also.includes('老说法不吉') && !also.includes(su.slice(3, 5)) /* 前头「差在虚宿值日」已说过，不再说「只提醒」 */ ? /[奎昴星]宿|星日马/.test(su) && !ZANG_EV.has(ev) && !/^(jiaqu|dinghun)$/.test(ev) ? '' /* 这三宿歌诀说造作大吉，忌的是安葬、婚嫁 */ : `${ZANG_EV.has(ev) ? su.replace(/，老说法不吉/, /[牛娄鬼]宿/.test(su) ? `是殡葬忌用的七宿之一${su.includes('鬼') ? '，也有歌诀说安葬吉' : ''}` : '，老说法安葬不吉') : su}，不影响等级` : '', /* 介绍页写「一两票宜通常是次吉」：两票就上吉的说明白 */ fell ? '' : twoSay, fd].filter(Boolean).join('；').replace(/，不影响等级；(这天是伏断日，有的书说诸事难成，《协纪》不认)，不影响等级/, '；$1；两样都不影响等级');
  // 只因《剋择讲义》一部说不宜的，把它的缘故接在后面说，不隔几句再提（2026-12-31 查说话 w03）
  const why0 = why00.replace(/^(\d+) 部书说可以，《剋择讲义》说不宜([^]*?)(?:；差在)?；?《剋择讲义》说这天逢(「[^」]+」(?:（[^）]*）)?)，只有它提，降一等(?!，成了)/, '$1 部书说可以；《剋择讲义》说这天逢$3，不宜，所以降一等$2').replace(/《剋择讲义》说这天逢「(\S{2}周堂)的凶位」(?:（[^）]*）)?，不宜/g, '《剋择讲义》按「$1」推，这天不宜').replace(/逢「(\S{2})周堂的凶位」/g, '按「$1周堂」推不合适');
  // 章里写了「有小忌」的，下面一定说是哪一样（第二十六轮盲审：领证 1 月 11 日只写「有小忌」）
  const tips = rows.find((r) => r.day === '有小忌')?.tips?.filter((t) => !why0.includes(t)) ?? [], why = tips.length ? `${why0.replace(/。$/, '')}；《剋择讲义》有小忌（${tips.join('、')}），不降等级` : why0;
  return `<div class="qian"><h3>${head || `八部书${n9 ? `和${rows.map((r) => r.name).filter((x) => !(RATING_BOOKS as readonly string[]).includes(name(x))).join('')}` : ''}怎么说这一天`}</h3>
<ol${n9 ? ' class="nine"' : ''}>${[...RATING_BOOKS, ...rows.map((r) => name(r.name)).filter((x) => !(RATING_BOOKS as readonly string[]).includes(x))].map((b) => { const r = rows.find((x) => name(x.name) === b)!, [cls, t] = SAYS[r.says]; return `<li class="${cls}"><b class="shu">${b}</b><i${cls === 'mu' || (r.day && r.says === 'yes') ? ' class="shu"' : ''}>${r.also && r.says !== 'yes' /* 说宜的章里只写「宜」，另说的写在下面一句 */ ? '另说不宜' : r.day?.split('，')[0].replace(/^小用$/, '小事可用') ?? (b === '剋择讲义' && r.says === 'mute' ? '没说忌' /* 它专查忌日：那天查过，没查到，不是没提（第十三轮盲审） */ : t)}</i>${cls === 'mu' && /吉|凶|用|宜|利/.test(r.day ?? '') ? `<span class="vh">，${r.also ? '' : '没提这件事，'}不算票</span>` : ''}</li>`; }).join('')}</ol>
<p>${esc(oneCount(why).replace(/差在有 (\d+ 条旧讲究)/, (_m, n: string) => (why.includes('不降等级') ? `有 ${n}` : `另有 ${n}`)).replace(/叠在一起，?降一等/, '加在一起，降一等').replace(/差在(?=《剋择讲义》说|老通书说)/, '').replace('只有它提，降一等，成了', '只有它这么说，所以只降一等，定为').replace(/「大重日」(?!（)/, '「大重日」（巳日、亥日，老讲究办丧事避开）').replace(/差在(田痕日)，(.*?)说忌下种/, '这天是$1，$2都说忌下种').replace('说这天「忌立券交易」', '说这天「忌立券交易」（说的是签约）').replace('《鳌头通书》《永吉通书》说忌下种、插秧', '《鳌头通书》讲种植的一章和《永吉通书》说忌下种、插秧，降一等').replace(/。$/, ''))}。</p>${rows.some((r) => r.day) ? `<details class="why"><summary>这些字怎么看</summary><ul>${[
    '淡色的不算票：有的没说到这件事，有的只提了小忌。写着「中吉」「不可用」这类字的，是那部书说这天好不好，没说到这件事',
    '写「另说不宜」「忌某某」的，是那部书另有一条这么说，供你参考，没算进等级',
    rows.some((r) => r.day === '另有讲法') ? '写「另有讲法」的，是那部书也讲到这件事，可没拿它定等级，原因写在下面「怎么挑出来的」里' : '',
    '《协纪》《诹吉便览》同源，合算一部',
    `《剋择讲义》专查忌日，写「没说忌」的，就是那天没犯它的忌${/^(chubin|rulian)$/.test(ev) ? '；《永吉通书》讲这件事只列了要避开的日子，一条都没犯就算宜' : ''}`,
    '《臞仙》只说这天好不好：说「上吉」的算宜，说凶的算忌，其余不算',
    '黄道、黑道只在同一等里排先后，不改等级',
    `干支后面的「某日」（如开日、成日）是十二值日的名字；「煞${dayFacts(j.date).sha}」是说这天的凶煞在${dayFacts(j.date).sha}边，动土、搬东西别朝那边；跟大门朝向无关，也不影响等级`,
    /小忌|不影响等级|旧讲究/.test(why) ? '某某日、某宿，是老书给忌日、星宿起的名字；写着「不影响等级」的，介意才避' : '',
    lateSay(j, ev) && !noHour ? '写「只有几点能用」的，是白天别的时辰都不宜；点进去能看到为什么' : '',
  ].filter(Boolean).map((x) => `<li>${x}。</li>`).join('')}</ul></details>` : ''}</div>`;
}
/** 钟点说的是哪一刻：几件要忙一整天的写明，免得以为整天都要卡在那几个钟点里（第十四轮盲审）。 */
const MOMENT: Partial<Record<EventId, string>> = { banjia: '钟点说的是一家人进新家门那一刻，家具早搬、晚搬都行', zhuangxiu: '钟点说的是开工动手那一刻，之后照常施工', dongtu: '钟点说的是头一锹下去那一刻，之后照常施工', xiuzao: '钟点说的是砌头一块砖、立头一根柱子那一刻，之后照常施工', shangliang: '钟点说的是大梁架上去那一刻', gaiwu: '钟点说的是开始浇顶、盖顶那一刻', anmen: '钟点说的是把门装上去那一刻', anzao: '钟点说的是灶台落位那一刻', anchuang: '钟点说的是把床摆到位那一刻', dinghun: '钟点说的是男家带聘礼进门那一刻' };
/** 请客吃酒不排钟点（decisive.ts NO_HOUR），卡片上说一句，免得以为漏了（第十八轮盲审 z05）。 */
const PARTY = new Set<EventId>(['yanke', 'manyue', 'bairi']);
/** 没有「只有几点能用」的，给一段好钟点，和免费预告里那一段同一个（hourAt）。 */
const clockSay = (ev: EventId, j: AlmanacJudgedData) => { if (PARTY.has(ev)) return '<p>摆酒不挑钟点，中午、晚上都行。</p>'; const h = soonSay(ev, j.date) ? '' : hourAt(ev, j.date, j.cautions).hour ?? '', at = /点$/.test(h) ? `挑钟点的，可选 ${nw(h)}` : '', m = MOMENT[ev] ?? (/^(rulian|chubin|anzang|fuzang)$/.test(ev) && !h && !soonSay(ev, j.date) ? '白天多数时辰都能用，照家里和殡仪馆排的来' : ''); return at || (m && (!MOMENT[ev] || soonSay(ev, j.date))) ? `<p>${[at, m].filter(Boolean).join('；')}。</p>` : ''; };
/** 黄历里不登录就能看每部书原话的那几天：当月最好的一天、头一行推的那天（同一个 teaserOf）。别的日子按钮不说「原话」（第十五轮盲审：点进去写要会员）。 */
export const bookFree = (ev: EventId, d: string, today: string): boolean => ((t) => t.best?.date === d || t.lead?.date === d)(teaserOf(d.slice(0, 7), ev, undefined, today || null, undefined, undefined, false, today || undefined, undefined, 'now', undefined, undefined, siteSkip(ev, d.slice(0, 7))));
/** 卡上刚说过的「另说这天……」「忌纳畜」，章下面那句不再说。 */
const once = (h: string, above: string) => h.replace('；这天是伏断日，有的书说诸事难成，《协纪》不认，不影响等级', (x) => (above.includes('这天逢伏断日') ? '' : x)).replace(/；((?:《[^》]+》)+另说这天[^；。，<]+)(?:，没算进等级)?/, (x, t: string) => (above.includes(`${t}：`) ? '' : x)).replace(/；《协纪辨方书》说这天「忌纳畜」，没提这件事，不算票/, (x) => (above.includes('忌「纳畜」') ? '' : x)).replace(/《协纪辨方书》说这天「忌纳畜」、([^、；<]+)，都没提/, (x, t: string) => (above.includes('忌「纳畜」') ? `${t}，没提` : x));
/** 一个日子的答案：大日期、等级、几点能用、冲谁，八部书各说什么，点进去看原话。按事页、按月页、应季页同一张。today 给了才写还有几天。 */
export function dayCard(ev: EventId, j: AlmanacJudgedData, lab: string, href: string, today = '', more: string[] = [], year = false): string {
  const end = today === j.date ? overHour(ev, today) : undefined;
  const all = notes(ev, j), at = all.lastIndexOf('<p class="note">这天是清明'), qing = at < 0 ? '' : all.slice(at); // 清明那句紧跟日期（第二十八轮盲审 j24：要看到第三段灰字才知道）
  const left = today && away(j.date, today), say = (f: (x: string) => boolean) => more.filter((x) => x && f(x)).map((x) => `<p class="note">${x}。</p>`).join('');
  return `<section class="card ans"><h2 class="lab">${lab}${left ? cdHtml(j.date, left, /：$/.test(lab) ? '' : '，') : ''}</h2>
<p class="day${year ? ' yr' : ''}"><b class="d">${year ? yearOf(j.date) : ''}${day(j.date)}</b>${seal(tierOf(j))}${qingDay(j) ? '<span class="only">逢清明</span>' : ''}${onlySay(soonSay(ev, j.date))}</p>
${qing}${end ? `<p class="note" hidden>今天的好钟点过了。</p><script>(function(n){n.hidden=!wgLate('${today}',${end})})(document.currentScript.previousElementSibling)</script>` : ''}${duskNote(ev, j)}${clockSay(ev, j)}<p>${chongLine(j, false, ev)}。</p>${say((x) => x.startsWith('今天（'))}${at < 0 ? all : all.slice(0, at)}${say((x) => !x.startsWith('今天（')) /* 说别的日子的放后面：原来后头接「这天逢杨公忌」，像在说别的那天（第十四轮盲审） */}
${once(booksSay(ev, j), all)}
<p>${bookFree(ev, j.date, today) ? `<a class="btn" href="${href}&amp;bk=1">看${md(j.date)}每部书怎么说 ›</a><a class="ml" href="${href}&amp;ding=1">定下这天、加到日历 ›</a>` : `<a class="btn" href="${href}&amp;ding=1">定下${md(j.date)}、加到日历 ›</a>`}</p></section>`;
}
/** 一行一个日子：左边哪一段，中间日期和小字，右边等级，整行能点。notes 头一句说几点能用的标赭色。 */
export const dayRow = (lab: string, href: string, d: { date: string; tier: ZongTier } | undefined | null, notes: string[] = [], none = '没有合适的日子', year = false) => ((wide: string) => `<li><a href="${href}"><b class="lab">${lab}</b>${d
  ? `<span class="yd">${year ? `<span class="yy">${d.date.slice(0, 4)}年</span>` : ''}${day(d.date)}${notes.filter((x) => x && x !== wide).flatMap((x) => x.split(/；(?=[^；大]*放假)/)).map((x) => `<small${/能用$/.test(x) ? ' class="only' + (jiaojieOf(d.date) ? ' cnh' : '') + '"' /* 交节那天海外钟点不同，不给北京的（第三十轮盲审 m04） */ : /^大陆|^[^；]{2,6}放假/.test(x) && CNH(x) || /^要工作日.*调休上班/.test(x) /* 只有大陆调休的那天，海外不写（第二十八轮盲审 j26） */ ? ' class="cnh"' : ''}>${lastHour(x)}</small>`).join('')}${jiaojieOf(d.date) && notes.some((x) => /能用$/.test(x)) ? '<small class="abo">你当地几点好，点进去看</small>' : ''}</span>${seal(d.tier)}${wide ? `<small class="wide">${lastHour(wide)}</small>` : ''}`
  : `<span class="yd none">${none}</span>`}</a></li>`)(notes.find((x) => /^也能用|另有.*、|^另有|^共|^同为/.test(x)) ?? '' /* 列好几天的，另起一行占满，不挤在中间一窄条 */);
/** 给在世的老人备的几件：正冲的年份往回列到一百来岁，年轻人不列（第十六轮盲审：漏了 1936 年）。 */
const OLD = /^(shoumu|shengji|caishouyi)$/;
/** 只有这个岁数的人办的事：别的年份不列（求子列到 1933 年、成人礼列到 1950 年，不像话）。 */
const AGE: Partial<Record<string, [number, number]>> = { qiusi: [18, 55], dinghun: [18, 80], guanji: [12, 30], shangren: [16, 75], shoufeng: [16, 80], xingfan: [16, 80], jiechu: [16, 105], yangzi: [0, 80], shoucai: [16, 105], qiyue: [16, 105], kaiye: [16, 85] };
/** 冲谁：正冲的那几年出生的写出来，其他同属相的影响小，和 App 冲煞栏同一个口径（leafExplain.ts）。 */
/** 农历＋日干支、建除：能和家里的纸本黄历对得上（第十轮盲审：行家没法复核）。 */
const lunarOf = (j: Pick<AlmanacJudgedData, 'date' | 'ganzhi' | 'lunarLabel'>) => { const f = dayFacts(j.date), h = dayHuangHei(f); return `农历${j.lunarLabel}（${nw(`${j.ganzhi}日，${f.jianchu}日`)}，${nw(`${h.shen.replace('元武', '玄武') /* 清代避讳字，多数人当错字 */}${h.label}`)}，煞${f.sha}）`; };
const chongLine = (j: Pick<AlmanacJudgedData, 'date' | 'ganzhi' | 'lunarLabel'>, /** 婚嫁：下面另列要避开的属相，整个属相都避开，不分哪年 */ wed = false, ev?: EventId) => {
  const a = animals([chongZhi(j.ganzhi)]);
  if (wed) return `${lunarOf(j)}，冲${a}`;
  // 葬事以过世的人为主，宝宝的事看宝宝：不列大人的出生年（2026-12-30 官网盲审）
  if (ev && ZANG_EV.has(ev) && !/^(saomu|shoumu|shengji)$/.test(ev) /* 扫墓、寿木、生坟没有「过世的人」 */) return `${lunarOf(j)}，冲${a}。${nw(`过世的人属${a}，`)}${nw(/^(chuling|libei|chengfu)$/.test(ev) ? '介意的换一天；' /* 这几件冲亡命只提醒 */ : '换一天好；')}家里人属${a}的，${nw('到时避一避')}`;
  // 满月、百日的宝宝只会是这一百来天里生的，断奶、学坐的不过两岁：不冲的写不冲，不叫人去想不会有的属相（2026-12-30 官网盲审）
  const baby = !!ev && !/^(duanru|zuolan)$/.test(ev);
  if (ev && KID_EV.has(ev)) return `${lunarOf(j)}，冲${a}。${(baby ? [-110, 0] : [-730, -365, 0]).map((n) => plus(j.date, n)).some((d) => dayFacts(d).yearGanzhi[1] === chongZhi(j.ganzhi)) ? `${nw(`宝宝属${a}的，`)}${nw('换一天好')}` : `${nw(`${baby ? '满月、百日前后' : '两岁以内'}的宝宝`)}${nw(`都不属${a}，`)}${nw('不用管；')}大人属${a}的，${nw('不要紧')}`}`;
  const ys = zhengOf(j.ganzhi).flatMap((g) => gzBirthYears(g, gzYearOf(j.date, dayFacts(j.date).yearGanzhi))).filter((x) => (AGE[ev ?? ''] ? x.age >= AGE[ev!]![0] && x.age <= AGE[ev!]![1] : OLD.test(ev ?? '') ? x.age >= 50 && x.age <= 105 : x.age <= (ev === 'ruxue' ? 40 : ev === 'kaoshi' ? 90 : 105) && x.age >= (/人$/.test(chongWho(ev)) && ev !== 'yanke' ? 18 : 0)) && x.year < Number(j.date.slice(0, 4)) /* 当年才出生的不列 */).map((x) => x.year).sort((x, y) => x - y);
  const who = chongWho(ev);
  if (!ys.length) return `${lunarOf(j)}，冲${a}。属${a}的${nw('影响小')}`; // 办这件事的岁数里，没有正好相冲的年份
  if (who) return `${lunarOf(j)}，冲${a}。${nw(who)}${nw(`${ys.join('、')}年`)}出生的${nw('正好相冲，')}${nw('换一天好；')}别的年份属${a}的${nw('影响小。')}${ev === 'yanke' ? '来的客人' : '家里其他人'}冲到，${nw('不要紧，')}${nw('照样能办')}${ev === 'banjia' ? `；${nw('一个人住、合租的，')}${nw('看自己的出生年')}` : ''}`;
  return `${lunarOf(j)}，冲${a}。${/^(namao|naquan)$/.test(ev ?? '') ? '家里' : ''}${nw(`${ys.join('、')}年`)}出生的${/^(namao|naquan)$/.test(ev ?? '') ? '人' : ''}${nw('正好相冲，')}${/^(qiuyi|kaoshi|shangren|chuxing)$/.test(ev ?? '') ? `${nw('还没定日子的换一天好，')}${nw('定好了的照常去；')}` : nw('换一天好；')}其他属${a}的${nw('影响小')}`;
};
/** 冲到了要避的是谁：住家的事看当家人（安灶看女主人），做寿看寿星；家里别的人只提醒（第二十七轮盲审 i20）。规则同 server/xiangzhu.ts。 */
export const chongWho = (ev?: EventId) => (ev === 'yanke' ? '做东的人（做寿看寿星）' : ev === 'anzao' ? '女主人' : ev && (SHAN_ZHONG.has(ev) && ev !== 'cangku' || /^(banjia|maifang|zhuangxiu|chuhuo)$/.test(ev)) ? '当家人' : '');
/** 逢清明的，接一句介意的用哪天，和选日子同一句（第十轮 p34-N1、p34-5）。 */
const sameTier = (ev: EventId, j: AlmanacJudgedData, o: string) => (o && tierOf(judged(ev, o)) !== tierOf(j) ? monthWindow(j.date).slice(0, 5).flatMap((m) => eventMonth(m, ev).days).find((x) => x.date > j.date && tierOf(x) === tierOf(j) && isGood(x) && !noHourDay(x) && !qingDay(x) && !sujiNames(x.cautions).length)?.date : undefined);
export const qingNote = (ev: EventId, j: AlmanacJudgedData, off = false) => (qingDay(j) ? `<p class="note">${qingSay(qingOther(ev, j.date), j.date.slice(0, 4)).replace('这天是清明，', off ? '这天是清明，大陆、港澳台都放假；' : '$&').replace(/（(周.)）$/, (x, w: string) => ((o) => (o ? `（${w}，${tierOf(judged(ev, o))}）` : x))(qingOther(ev, j.date)))}${((d) => (d ? `，要${tierOf(j)}的等${md(d)}` : ''))(sameTier(ev, j, qingOther(ev, j.date)))}。</p>` : '');
/** 只有大年初一、除夕排第一的（整月都是「平」）：介意的用当月哪天，不只说「另挑」（2026-12-30 官网盲审：搬家 2 月）。 */
function nianAlt(ev: EventId, j: AlmanacJudgedData): string {
  const nian = (d: AlmanacJudgedData) => /^(正月初一|除夕)/.test(sujiNames(d.cautions)[0] ?? '');
  const d = nian(j) && ev !== 'chuxing' ? eventMonth(j.date.slice(0, 7), ev).days.filter((x) => x.date !== j.date && isGood(x) && !noHourDay(x) && !nian(x)).sort(compareZonghe)[0] : undefined;
  return d ? `介意的用${md(d.date)}（${tierOf(d)}${((s) => (s ? `，${s}` : ''))((sujiNames(d.cautions)[0] ?? '').replace(/（.*/, ''))}）` : '';
}
export const fuDuan = (ev: EventId, j: AlmanacJudgedData) => !/^(duanru|zhuqiang|zuoce)$/.test(ev) && j.zonghe!.why.some((w) => /（伏断）$/.test(w));
/** 日期后面括号里的小注：岁破哪件事都写；丧事行家还看复日、重日、伏断日（第十六轮盲审：安葬页漏了伏断日）。 */
/** 逢土王用事、《协纪》点名忌这件事的。 */
export const tuWangOf = (ev: EventId, d: string): string | undefined => (isTuWang(d) ? TU_WANG[ev] ?? (judged(ev, d).ji.some((x) => x.startsWith('土王用事后')) ? '兴造动土' : undefined) /* 破土动工这类本来就算忌的，也标出来（第三十轮盲审 m11） */ : undefined);
/** 请客逢赤口：老讲究忌请客（怕口角），等级不改，和选日子同一份 zonghe.back。 */
/** 页上写了「赤口日」的，下面说清是什么、算没算进等级（第二十六轮盲审 h27）。 */
export const chiKouSay = (html: string): string => (html.includes('赤口') ? '<p class="note">「赤口日」是按农历月日推的，老讲究说这天请客容易起口角，所以逢上就降一等。不讲究的，不用管这一条。</p>' : '');
export const chiKou = (ev: EventId, d: string): boolean => PARTY.has(ev) && !!judged(ev, d).zonghe?.back?.some((x) => x.startsWith('赤口日'));
/** 这天逢岁破要写出来的：已算进等级（搬家、动土、安葬、出行……）的也写（第三十轮盲审 m28）。 */
export const suiPoOf = (ev: EventId, d: string) => suiBack(ev, d) || judged(ev, d).zonghe!.why.some((w) => w.includes('叫「冲岁日」'));
export const marksOf = (ev: EventId, d: string): string[] => ((j) => [...new Set([suiPoOf(ev, d) ? '岁破' : '', tuWangOf(ev, d) ? '土王用事' : '', chiKou(ev, d) ? '赤口日' : '', kidSkip(ev, d, 1).length ? `冲${animals([chongZhi(j.ganzhi)])}` : '', yearEnd('', d) ? folkDay(d) || dayFacts(d).lunarLabel : '' /* 除夕到初三排在后面，列到时写明（伐木 2 月：大字「次吉」，旁边除夕「上吉」没说为什么） */, ...(ZANG_EV.has(ev) ? [...sujiNames(j.cautions).map((x) => x.replace(/（.*/, '')), chongRi(j) ? `${j.ganzhi[1]}日` : '', fuDuan(ev, j) ? '伏断日' : ''] : [])])].filter(Boolean))(judged(ev, d));
/** 几部书说可以；只有一部说可以却只到「平」的，把降等的缘故说出来（2026-12-31 查说话 w24）。 */
const voteSay = (x: AlmanacJudgedData): string => { const v = plainVotes(x.zonghe!).replace(/^说到的 (\d+) 部古书都说可以$/, '$1 部书说可以'), m = /^只有(《.+》)提到这件事，说可以$/.exec(v), why = m && tierOf(x) === '平' && leadReason(x).split('。')[0].replace(/^平常办这件事的那几个钟头里/, '白天'); return why ? `${m[1]}说可以，但${why}，降一等` : v; };
/** 出行说「能走」，别的事说「能办」。 */
const CAN = (ev: EventId) => (ev === 'chuxing' ? '能走' : '能办');
/** 头一张卡那天有书另说不宜、可不算票的：往后两个月里给一天没有这一条的好日子。 */
const cleanAlt = (ev: EventId, j: AlmanacJudgedData, n = 3) => {
  const flawed = (d: AlmanacJudgedData) => bookRows(duizhaoOf(d.date, ruleOf(ev)), bookOnly(d), ev, '').some((r) => r.also || r.day?.startsWith('忌'));
  const ds = monthWindow(j.date).slice(0, n).flatMap((x) => eventMonth(x, ev).days).filter((x) => x.date > j.date && /吉/.test(tierOf(x)) && isGood(x) && !noHourDay(x) && !sujiNames(x.cautions).length && !flawed(x) && !tuWangOf(ev, x.date) && !suiPoOf(ev, x.date));
  // 先给别的书也没说这天不好、也不逢伏断的（第十六轮盲审：养猫的备选日《董公》写「不可用」）
  const d = ds.find((x) => !fuDuan(ev, x) && !bookRows(duizhaoOf(x.date, ruleOf(ev)), bookOnly(x), ev, '').some((r) => /凶|不/.test(r.day ?? ''))) ?? ds[0];
  const near = d && monthWindow(j.date).slice(0, n).flatMap((x) => eventMonth(x, ev).days).find((x) => x.date > j.date && x.date < d.date && tierOf(x) === tierOf(d) && isGood(x) && !noHourDay(x)), nr = near && bookRows(duizhaoOf(near.date, ruleOf(ev)), bookOnly(near), ev, ''), why = nr?.find((r) => r.also || r.day?.startsWith('忌')) ?? (bookRows(duizhaoOf(j.date, ruleOf(ev)), bookOnly(j), ev, '').some((r) => /凶|不/.test(r.day ?? '')) ? undefined /* 头一天自己也有书说凶，就不拿这条挑别的日子 */ : nr?.find((r) => /凶|不/.test(r.day ?? ''))) /* 总评说这天不好的，也说一声（第二十九轮盲审 k22：同页列着 2月14日，没写为什么跳过） */;
  return d ? `介意的用${md(d.date)}（${tierOf(d)}）${why ? `；${md(near!.date)}也是${tierOf(near!)}，但${why.day === '忌纳畜' ? '一样忌「纳畜」' : `${why.name}${why.also ? `另说那天${why.also}` : `说那天${/^忌/.test(why.day!) ? why.day : `「${why.day}」`}`}`}` : near && fuDuan(ev, near) ? `；${md(near.date)}也是${tierOf(near)}，不过逢伏断日` : ''}` : '介意的另挑';
};
/** 只剩天快黑的钟点：说一声，再给往后三个月里白天能办的一天，先给上吉、次吉，没有再给平。 */
const duskNote = (ev: EventId, j: AlmanacJudgedData): string => {
  if (!duskOnly(ev, j.date, soonSay(ev, j.date))) return '';
  const ds = monthWindow(j.date).slice(0, 3).flatMap((m) => eventMonth(m, ev).days).filter((x) => x.date > j.date && isGood(x) && !noHourDay(x) && !duskOnly(ev, x.date, soonSay(ev, x.date)));
  const d = ds.find((x) => /吉/.test(tierOf(x))) ?? ds[0], h = d && soonSay(ev, d.date).replace(/^只有 |能用.*$/g, '');
  return `<p class="note">这时候天快黑了${d ? `，要赶白天的，看<a class="ml il" href="${pickUrl(ev, d.date.slice(0, 7))}&amp;d=${d.date}">${md(d.date)}（${tierOf(d)}${h ? `，${h}` : ''}） ›</a>` : '，要赶白天的另挑。'}</p>`;
};
/** 逢周末却调休上班的。 */
export const banSay = (d: string) => (/[六日]/.test(wk(d)) && publishedHoliday(d, 'cn')?.work ? '大陆调休上班' : '');
/** 理发落在正月：民间的说法照写（书上给正月排了剃头的日子，和「常问」同一句）。 */
export const zhengSay = (ev: EventId, d: string) => ((ev === 'titou' || ev === 'titai') && dayFacts(d).lunarLabel.startsWith('正月') ? '民间有正月不剃头的说法' : '');
/** 交节是同一刻，各地钟表不同：在海外的，那天几点能用和北京不一样（第二十九轮盲审 k26：2月4日北京只有下午、晚上，伦敦白天都能用）。 */
const ABO = '人在海外的，交节的钟点要换成当地时间，能用的钟点也会变，点进去看';
function notes(ev: EventId, j: AlmanacJudgedData, /** 婚嫁：日期下面已写过 */ said = false): string {
  const qing = qingDay(j), suji = qing ? undefined : sujiNames(j.cautions)[0], [, sj, why] = /^(.*?)(?:（(.*)）)?$/.exec(suji ?? '')!;
  const h = publishedHoliday(j.date, 'cn'), off = !!h && !h.work;
  return [
    // 《协纪》忌的是差不多的那一样：不记票，可要写明白怎么办（ZHENGLI 十八）
    ...bookRows(duizhaoOf(j.date, ruleOf(ev)), bookOnly(j), ev, '').map((r) => (r.day === '忌立券交易' ? `《协纪》说这天忌「立券交易」：当天要签合同、交定金的，另看<a class="ml il" href="${BASE}/qiyue">签约哪天好 ›</a>` : r.day === '忌纳畜' ? `《协纪》说这天忌「纳畜」，说的是领牲口进门，没点名猫狗：${cleanAlt(ev, j, 6)}` : /* 祭祀拜神页这天标「凶」，扫墓页也说一声（只提醒，等级、先后不变） */ r.day === '忌祭祀' && r.name.includes('协纪') ? `《协纪》说这天忌「祭祀」${j.ganzhi[1] === '寅' ? '，老口诀也说寅日不宜祭拜' : ''}，说的是祭祀，没单说扫墓：${cleanAlt(ev, j)}；清明、冬至照习俗扫墓的不用理会` : r.day === '忌出行' ? `《协纪》说这天忌「出行」：要出远门的，另看<a class="ml il" href="${BASE}/chuxing">出行哪天好 ›</a>` : r.also ? `${tuWangOf(ev, j.date) && r.name.includes('协纪') ? `这天在「土王用事」期间（立春、立夏、立秋、立冬前约十八天），${r.name}说${r.also}` : `${r.name}另说这天${r.also}`}：${cleanAlt(ev, j)}` : undefined)),
    (j.zonghe?.why ?? []).some((x) => x.startsWith('杨公忌日：只管大事')) && '这天逢杨公忌，老说法只避大事，这件事照常',
    suiBack(ev, j.date) && `这天冲当年太岁（岁破）${fuPo(j) ? '，又逢复日' : ''}，讲究的人家另挑`,
    ZANG_EV.has(ev) && fuDuan(ev, j) && '这天逢伏断日，有的书说诸事难成，《协纪》不认，不影响等级',
    banSay(j.date) && `${md(j.date)}${banSay(j.date)}`,
    zhengSay(ev, j.date) && `${zhengSay(ev, j.date)}，古书照样排了日子；介意的年前剪，或等二月二`,
    // 括号里说了为什么的（寅日、除夕）照说，不另写一句「民间有忌讳」
    suji && !said && (ev === 'chuxing' && sj === '除夕' ? '除夕那天，赶着回家的选这天' /* 和 App 同一句（r33e-5） */ : `${sj === '元宵' ? '这天是元宵' : `这天${feng(sj!)}，${/不/.test(why ?? '') ? why.replace('说这天', '说') : '民间有忌讳'}`}，${nianAlt(ev, j) || '介意的另挑'}`),
    off && !(WORK_FIRST.has(ev) && !/[六日]/.test(wk(j.date))) /* 大字下面已写放假、给了上班日 */ && [qing ? '' /* 和清明那句并成一句 */ : `大陆这天放假（${h.name.replace(/，.*$/, '')}）${/^(zhuangxiu|anmen|anzao|anchuang|banjia|chaiwu|xiuchu|xiufang)$/.test(ev) ? '，要请师傅上门的先约好' : ''}`, workSay(WORK_FIRST.has(ev) ? undefined /* 上面已先给上班日 */ : ((f) => f(1) ?? f(3))((n: number) => workAlt(monthWindow(j.date).slice(0, n).flatMap((m) => eventMonth(m, ev).days).filter((x) => x.date > j.date || n === 1), j, ev, (d) => publishedHoliday(d, 'cn'))))].filter(Boolean).join('，'),
    jiaojieOf(j.date).replace(/交([^：；，]+)：.*$/, '交$1，之前按节气还算上个月，上面的钟点已经分开算好；下面各部书说的，是$1以后的') || undefined,
    jiaojieOf(j.date) && ABO,
  ].filter(Boolean).map((x) => `<p class="note${/^(\d+月\d+日)?大陆/.test(x as string) ? ' cnh' : x === ABO ? ' abo' : ''}">${/<a /.test(x as string) ? x : esc(x as string)}${(x as string).endsWith('</a>') ? '' : '。'}</p>`).join('') + qingNote(ev, j, off);
}
/** 出行：春节前后要走的，另给年前、年后各一天（r07-3，和选日子、介绍页首屏同一天）。 */
const springRows = (sp: Picked['spring'], ...skip: (string | undefined)[]) => ([['年前回家', sp?.before], ['年后返程', sp?.after]] as const).map(([k, d]) => (d && !skip.includes(d.date) ? dayRow(k, `${pickUrl('chuxing', d.date.slice(0, 7))}&d=${d.date}`, d, [lateSay(judged('chuxing', d.date), 'chuxing') ?? '', banSay(d.date)]) : '')).join('');
/** 出行没有好日子的月份，离春节不到三个月时带上年前、年后。 */
const springAhead = (month: string, skip?: string) => { const s = springOf(`${month}-01`).from.slice(0, 7); return s > month && s <= nextMonth(nextMonth(nextMonth(month))) ? springRows(teaserOf(s, 'chuxing', undefined, null, undefined, undefined, false, undefined, undefined, 'month').spring, skip) : ''; };
/** 列表一行里带上当天逢的俗忌：「除夕」「正月初一，一般不搬家」。 */
const GUI_TOO = /^(qiyue|maifang|zhuangxiu|dongtu|anmen|anzao|dinghun|chuhuo)$/; // 鬼月的俗忌规则只列婚嫁、搬家、开业这几件；这些事也有人避，照写（第十七轮盲审 y08）
const folkSay = (t: MonthTopic, j: AlmanacJudgedData) => esc((sujiNames(j.cautions)[0]?.replace(/（.*?）/g, '') ?? (GUI_TOO.test(t.ev) && dayFacts(j.date).lunarMonth === 7 ? (t.ev === 'chuhuo' ? '农历七月' /* 闽台忌鬼月入厝、安神（第二十八轮盲审 j01） */ : '农历七月，有的人避开') : '')).replace(/^农历七月$/, '农历七月，民间有忌讳').replace(/^正月初一$/, `正月初一，${nianAlt(t.ev, j) || `一般不${t.doing}`}`));
/** 月份按钮：一行三个、一样宽（r33-10）。 */
export const monthGrid = (slug: string, win: string[], now?: string) => `<div class="months">${chips(win.filter((m) => m !== now) /* 正看着的这个月不列，也正好十二格 */.map((m) => [ym(m), `${BASE}/${slug}/${m}`]))}</div>`;
/** 全年一览看哪一年：年底看的是明年。 */
export const yearShown = (today: string) => Number(today.slice(0, 4)) + (today.slice(5, 7) >= '10' ? 1 : 0);
/** 签约、开业这类要上班办的，最好那天逢周一到周五的长假：写放假，另给上班日（第十一轮盲审：5 月 3 日漏写）。清明这类上一句已写。 */
const offDay = (ev: EventId, m: string, from: string | null, d: string) => (!WORK_FIRST.has(ev) && !/[六日]/.test(wk(d)) && !qingDay(judged(ev, d)) && !sujiNames(judged(ev, d).cautions).length && publishedHoliday(d, 'cn') && !publishedHoliday(d, 'cn')!.work ? `大陆放假（${publishedHoliday(d, 'cn')!.name.replace(/，.*$/, '')}）` : WORK_FIRST.has(ev) && /[六日]/.test(wk(d)) && office(d) ? '大陆调休上班' : WORK_FIRST.has(ev) && /[六日]/.test(wk(d)) /* 过户、签约要对方上班（第十七轮盲审 y06） */ ? ((w) => (w ? `要工作日，用${w}` : '这个月工作日没有好日子'))(workday(ev, m, from, d, true)) : !WORK_FIRST.has(ev) || office(d) || qingDay(judged(ev, d)) ? '' : ((w) => `大陆放假${w ? `；要工作日，用${w}` : ''}`)(workday(ev, m, from, d)));
/** 周末不让动工的多：装修、安门逢周末的那个月，另给一个工作日（第二十七轮盲审 i22）。 */
const WEEKDAY_TOO = new Set<EventId>(['zhuangxiu', 'anmen']);
const weekdayToo = (ev: EventId, m: string, from: string | null, d: string) => { if (!WEEKDAY_TOO.has(ev) || !/[六日]/.test(wk(d)) || office(d)) return ''; const o = teaserOf(m, ev, undefined, from, undefined, undefined, false, undefined, undefined, 'now', undefined, office, siteSkip(ev, m)).office; return o ? `要工作日，用${md(o.date)}（${[/[六日]/.test(wk(o.date)) ? '调休上班' : '', o.tier, ...marksOf(ev, o.date)].filter(Boolean).join('，')}）` : '这个月工作日没有好日子'; };
/** 全年一览（r33-4；known：按事页已经算好的那几个月，不重算）：每个月最好的一天，一屏截得下，好转发。 */
/** 满月、百日只能前后挪几天：近四个月把别的好日子也列出来（第十八轮盲审 z05）。 */
const nearAlso = (ev: EventId, m: string, today: string, d0: string): string => {
  const all = eventMonth(m, ev).days.filter((d) => d.date >= today && d.date !== d0 && /吉/.test(tierOf(d)) && isGood(d) && !noHourDay(d)), baby = new Set(kidSkip(ev, `${m}-01`, 31)), mine = all.filter((d) => !baby.has(d.date)), ds = mine.filter((d) => !chiKou(ev, d.date)), n = mine.length - ds.length, k = all.length - mine.length;
  return ds.length && ds.length < 9 ? `另有${ds.map((d) => `<span class="nw">${md(d.date)}（${[wk(d.date), folkDay(d.date), tierOf(d), zhengSay(ev, d.date) && '正月里'].filter(Boolean).join('，')}）</span>`).join('、').replace(/<\/span>、/g, '、</span>')}${n || k ? `；还有 ${[n && `${n} 天逢赤口日`, k && `${k} 天冲这阵子出生的宝宝`].filter(Boolean).join('、')}，没列` : ''}` : '';
};
/** 安床、安灶逢这天胎神在床、在灶：表里写明（第三十轮盲审 m25）。 */
export const taiBed = (ev: EventId, d: { ganzhi: string }) => (taishenDayHit(d.ganzhi, ev) ? `胎神在${ev === 'anzao' ? '灶' : '床'}` : '');
/** 同月还有哪几天好：下雨、约不到人时换用（第二十九轮盲审 k22）。 */
const holi = (d: string) => (((h) => h && !h.work)(!/[六日]/.test(wk(d)) ? publishedHoliday(d, 'cn') : undefined) ? '大陆放假' : '');
const otherGood = (ev: EventId, m: string, today: string, j: AlmanacJudgedData): string => {
  const tags = (d: AlmanacJudgedData) => ((x) => (x.length ? `（${x.join('，')}）` : ''))([/[六日]/.test(wk(d.date)) ? wk(d.date) : '', d.date < j.date ? lateSay(d, ev) ?? '' : '' /* 更早却没排头的，写明钟点少（第三十轮盲审 m29） */, tierOf(d) === tierOf(j) ? '' : tierOf(d), yearEnd('', d.date) ? '' /* marksOf 已写除夕、大年初一 */ : sujiNames(d.cautions)[0]?.replace(/（.*/, '') ?? '', ...marksOf(ev, d.date), taiBed(ev, d), zhengSay(ev, d.date) && !yearEnd('', d.date) && '正月里', holi(d.date), banSay(d.date) && '调休上班'].filter((x, i, a) => x && a.indexOf(x) === i));
  const ds = eventMonth(m, ev).days.filter((d) => d.date >= today && d.date !== j.date && /吉/.test(tierOf(d)) && isGood(d) && !noHourDay(d) && !nightOnly(ev, d.date));
  // 整月只有「平」的，也给几天换
  const flat = ds.length || tierOf(j) !== '平' ? [] : eventMonth(m, ev).days.filter((d) => d.date >= today && d.date !== j.date && tierOf(d) === '平' && isGood(d) && !noHourDay(d) && !nightOnly(ev, d.date)).slice(0, 5);
  if (flat.length) return `同为「平」的还有${flat.map((d) => `<span class="nw">${md(d.date)}${tags(d)}</span>`).join('、').replace(/<\/span>、/g, '、</span>')}`;
  return !ds.length ? '' : ds.length > 10 ? `另有 ${ds.length} 天好日子，点开看` : `另有${ds.map((d) => `<span class="nw">${md(d.date)}${tags(d)}</span>`).join('、').replace(/<\/span>、/g, '、</span>')}`;
};
export function yearCard(t: MonthTopic, today: string, known: Record<string, Parameters<typeof pickMonth>[3]> = {}, year = yearShown(today), n = '', /** 没有按事页的（提车）：不按年，列往后 12 个月 */ win?: string[]): string {
  const rows = (win ?? Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)).filter((m) => m >= today.slice(0, 7)).map((m, i) => {
    const p = pickMonth(t, m, m === today.slice(0, 7) ? today : null, known[m]), j = p.lead ?? p.best; // 和点进去那一页的大日期、App 头一行同一天：同样好的取最早（2026-12-30 盲审）
    // 等级最高的不止一天、这行写了早的那天：另一天是周末的在 best 里，weekend 不再给（第十七轮盲审 y02：搬家 4 月漏了 17 日）
    const also = j && t.solo && !WORK_FIRST.has(t.ev) && !/^(yanke|manyue|bairi|titai)$/.test(t.ev) ? otherGood(t.ev, m, today, j) : '', w = j && !also && !WORK_FIRST.has(t.ev) && !/[六日]/.test(wk(j.date)) ? [p.best && { date: p.best.date, tier: tierOf(p.best) }, p.weekend].find((x) => !!x && /[六日]/.test(wk(x.date)) && x.tier === tierOf(j)) : undefined;
    const near = j && i < 4 && /^(yanke|manyue|bairi|titai)$/.test(t.ev) ? nearAlso(t.ev, m, today, j.date) : '';
    return { m: `${Number(m.slice(5))} 月`, good: p.top, flat: !!j, ny: !!j && yearEnd('', j.date), html: dayRow(`${win && m.endsWith('-01') ? `<span class="yy">${m.slice(0, 4)}年</span>` : ''}${Number(m.slice(5))}月`, t.solo ? topicUrl(t, m, j?.date) : `${BASE}/${t.slug}/${m}`, j && { date: j.date, tier: tierOf(j) }, j ? [lateSay(j, t.ev) ?? '', suiPoOf(t.ev, j.date) ? '逢岁破，讲究的人家另挑' : '', t.ev !== 'jiaqu' ? `冲${animals([chongZhi(j.ganzhi)])}` : '', tuWangOf(t.ev, j.date) ? '在土王用事期间' : '', zhengSay(t.ev, j.date), chiKou(t.ev, j.date) ? '逢赤口日，老讲究忌请客' : '', folkSay(t, j) || (yearEnd('', j.date) ? folkDay(j.date) || dayFacts(j.date).lunarLabel : ''), t.ev === 'chuxing' || OUTDOOR.test(t.ev) ? shopSay(t.ev, j).replace(/<[^>]+>/g, '') : '', fuDuan(t.ev, j) ? '逢伏断日，不影响等级' : '', tierOf(j) === '平' && !j.zonghe!.no.length ? `没有书说忌，是${suiPoOf(t.ev, j.date) ? '岁破和几条旧讲究' : '几条旧讲究'}叠在一起，降到了「平」` : '', taiBed(t.ev, j) && `${taiBed(t.ev, j)}，家有孕妇的换一天`, w && !near ? `周末有${md(w.date)}，也是${w.tier}${[...marksOf(t.ev, w.date), zhengSay(t.ev, w.date) && '正月里'].filter(Boolean).map((x) => `，${x}`).join('')}` : '', offDay(t.ev, m, m === today.slice(0, 7) ? today : null, j.date), WORK_FIRST.has(t.ev) ? '' : banSay(j.date), (j.zonghe?.why ?? []).some((x) => x.startsWith('杨公忌日：只管大事')) ? '逢杨公忌，只避大事，这件事照常' : '', weekdayToo(t.ev, m, m === today.slice(0, 7) ? today : null, j.date), near, also] : []) };
  });
  const yearHead = rows.some((r) => r.ny); // 祭祀、祈福这类过年照办的，头一天就会落在除夕、初三：不写「避开过年」（第三十轮盲审 m03）
  if (win && !rows[0].flat) rows.shift(); // 这个月剩下的几天没有合适的，不占一行
  const few = (ok: (r: (typeof rows)[number]) => boolean, n: number) => (n < 5 ? rows.filter(ok).map((r) => r.m).join('、') : `有 ${n} 个月`);
  const none = rows.filter((r) => !r.good && r.flat).length, empty = rows.filter((r) => !r.good && !r.flat).length;
  return `<section class="card list" id="year"><h2>${win ? `<span class="nw">往后一年，</span><span class="nw">每个月哪天${t.doing}好</span>` : `<span class="nw">${year}年${t.name}吉日，</span><span class="nw">全年一览</span>`}</h2>
<p>每个月列一天：先挑等级最高的；一样高的，先挑白天有好钟点、又没忌讳的，再挑最早的${none ? '；只有「平」的月份，先挑讲究少、说宜的书多的，不一定最早' : ''}。${t.ev === 'jiaqu' ? '' : t.ev === 'kaoshi' ? '「冲猴」就是冲属猴的人。属猴又能自己约日子的，点进那天，看哪几年出生的要换一天；定好了的照常去考。' : /^(dinghun|anchuang)$/.test(t.ev) ? '下面没按生肖分，点进那天，能看到哪几年出生的要换一天。' : (/^(manyue|bairi|titai|duanru|zuolan)$/.test(t.ev) ? ((x) => `「冲${x}」就是冲属${x}的人，宝宝属${x}就换一天。${year}年立春后生的宝宝属${animals([dayFacts(`${year}-06-01`).yearGanzhi[1]])}，立春前生的属${x}。`)(animals([dayFacts(`${year - 1}-06-01`).yearGanzhi[1]])) : `「冲猴」就是冲属猴的人。${ZANG_EV.has(t.ev) ? '过世的人' : chongWho(t.ev) || (/^(ruxue|lifa)$/.test(t.ev) ? '办事的人（给孩子办的看孩子）' : ({ chuxing: '出门的人', titou: '剪头发的人' } as Partial<Record<EventId, string>>)[t.ev] ?? '办事的人')}属猴${ZANG_EV.has(t.ev) ? '就换一天' : '的，点进那天，看哪几年出生的要换一天' /* 和头一张卡同一个说法（第二十九轮盲审 k06） */}${chongWho(t.ev) ? `；${t.ev === 'yanke' ? '来的客人' : '家里其他人'}冲到不要紧` : ''}。`)}${/^(yanke|manyue|bairi|titai)$/.test(t.ev) ? '前四个月还列了别的好日子，后面几个月的到黄历里看。' : ''}${WORK_FIRST.has(t.ev) ? '工作日按大陆的放假、调休算；人在海外的，看当地哪天办公。' : ''}${rows.some((r) => r.html.includes('另有')) && t.solo && !/^(yanke|manyue|bairi|titai)$/.test(t.ev) ? '「另有」的也是好日子，没写等级的，和前面那天同一等。' : ''}${none ? `${few((r) => !r.good && r.flat, none)}最好的一天只到「平」，也能办${empty ? '；' : '。'}` : ''}${empty ? `${few((r) => !r.good && !r.flat, empty)}没有合适的日子。` : ''}</p>
<ul class="rows">${rows.map((r) => r.html).join('')}</ul>${none ? legend(rows.map((r) => r.html).join('')) : ''}${chiKouSay(rows.map((r) => r.html).join(''))}
<details class="why"><summary>等级一样的，怎么选</summary><p>先挑白天有好钟点，又避开清明${yearHead ? '' : '、过年'}${suiPoEv(t.ev) ? '、岁破（冲当年太岁）' : ''}和民间忌讳的，再挑最早的。黄历里的「最好的一天」，是同一等里说宜的书最多的那天，可能比这里列的晚；两个日子都能用。${rows.some((r) => !r.good && r.flat) ? '只有「平」的月份，先挑讲究少、说宜的书多的。' : ''}${rows.some((r) => r.html.includes('逢伏断日')) ? '伏断日只有一部分书说忌，《协纪》不认，所以写出来提醒，不专门避开。' : ''}</p></details>
${win ? '' : `<p><a class="ml" href="${topicUrl(t)}${t.ev === 'kaoshi' ? '&zx=1' : ''}&year=1${n && `&n=${encodeURIComponent(n)}`}">存成一张长图 ›</a></p>`}
<p class="src">问卦•黄历，${BOOKS_N}择日书一起看，按北京时间。wengualabs.com/huangli</p></section>`;
}

export type Rendered = { body: string; meta: Meta };
export function monthPage(t: MonthTopic, month: string, today: string, wed?: WedYear): Rendered {
  const win = monthWindow(today), i = win.indexOf(month), from = i ? null : today;
  const main = t.ev === 'jiaqu' ? weddingMonth(t, month, from, today, wed) : plainMonth(t, month, from, today);
  const url = (m: string) => `${BASE}/${t.slug}/${m}`, parent = `${BASE}/${t.slug}`;
  const turn = (m: string | undefined, s: (x: string) => string) => (m ? `<a class="ml" href="${url(m)}">${s(ym(m))}</a>` : '<span></span>');
  const body = `${hero(`${ym(month)}${t.name}吉日`, `${main.none ? '这个月没有合适的，看往后哪天好。' : ''}${t.ev === 'kaiye' && plus(springOf(`${month}-01`).from, 3).startsWith(month) ? `老店年后开门，照习俗正月初四到初八（${((a, b) => `${md(a)}到${md(b)}`)(plus(springOf(`${month}-01`).from, 3), plus(springOf(`${month}-01`).from, 7))}）开就好，不用另挑，<a href="${BASE}/kaigong">看几点开门 ›</a>` : ''}`, [HOME, [t.name, monthOnly(t) ? '#year' : parent], [ym(month)]], `${t.ev !== 'jiaqu' ? '' : t.cert ? `<p class="ask"><a class="hb" href="${topicUrl(t, month)}">日子定了，免费查那天 ›</a></p>` : fixed(month)}<nav class="hturn" aria-label="换个月">${turn(win[i - 1], (x) => `‹ ${x}`)}<a class="ml" href="#${t.as || (t.ev === 'jiaqu' && wed) ? 'year' : 'yue'}">换个月</a>${turn(win[i + 1], (x) => `${x} ›`)}</nav>`)}<div class="in two${main.mid ? ' qu' : ''}">
${main.ans}
${main.mid ?? ''}<div class="rt">${main.html}
<nav class="pager" aria-label="上个月、下个月">${turn(win[i - 1], (x) => `‹ ${x}`)}${turn(win[i + 1], (x) => `${x} ›`)}</nav>
${main.mid ? '</div>\n<section class="plain few">' : '<section class="plain">'}<h2>${main.few}</h2>
<p>${BOOKS_N}择日书一起看：没有书说忌的，说宜的够多标「上吉」，少一点标「次吉」；有书说忌，但说宜的更多，标「平」；说忌的一样多或更多，或者没有一部说宜，标「凶」。忌得最重的标「大凶」。《剋择讲义》专查忌日，不算在里头；逢它说的忌日和别的老忌日，有的再降一等，有的只提醒，那天的说明里会写；几样叠在一起，没有书说忌的也可能降到「平」。</p>
<p>以上按北京时间算，没算你家的情况。人在海外，钟点就看当地的钟；只有交节气、上下弦、初一、十五前后那几天，等级和能用的钟点会不同（港澳台、新加坡、马来西亚没有时差，不受影响）。填上${t.ev === 'jiaqu' ? '两人的出生年' : t.as ? '家人出生年' : whoSay(t.ev)}，同一天的等级可能不一样。</p>
<p><a class="ml" href="/huangli/#dengji">等级怎么定 ›</a></p></section>${main.mid ? '' : '</div>'}
</div>
<div class="in">
${togetherCard(t.as ? 'jisi' /* 提车不接开店 */ : t.ev).replace('lz=0', t.cert ? 'lz=1' : 'lz=0')}${ctaCard(topicUrl(t, month), t.as ? `打开黄历，<span class="nw">看${t.name}（照${t.as}）</span>` : `打开黄历，<span class="nw">挑${t.name}的日子</span>`, t.as ? undefined : t.ev).replace(t.cert ? '、最近的周末好日子' /* 领证只列工作日 */ : /$^/, '')}
${t.ev === 'jiaqu' && wed ? wedYearCard(t, win, wed, today, month) : t.as ? yearCard(t, today, {}, undefined, '', win) /* 提车没有按事页，逐月的等级就列在这里（第二十九轮盲审 k16） */ : `<section class="plain" id="${t.cert ? 'year' : 'yue'}"><h2>换个月看${t.name}</h2>${monthGrid(t.slug, win, month)}${monthOnly(t) || t.ev === 'jiaqu' ? '' : `<p><a class="ml" href="${parent}#year">全年一览，一次看完 ›</a></p>`}</section>`}
<section class="plain"><h2>${ym(month)}办别的事</h2>${chips(MONTH_TOPICS.filter((x) => x !== t).map((x) => [x.name, `${BASE}/${x.slug}/${month}`]))}<p><a class="ml" href="${BASE}/">全部 117 件事 ›</a></p></section>
</div>`;
  return { body: t.ev === 'jiaqu' ? body : body.replace('<p class="bj"', `<p class="bj" data-e="${t.ev}" data-m="${month}"`), meta: { title: `${ym(month)}${t.name}吉日：${main.title.replace(/，共 \d+ 个$/, '')}｜问卦•黄历`, desc: main.desc, canon: url(month), card: main.card, go: topicUrl(t, month) } };
}

/** ans：头一张卡；html：右栏（手机上接在它下面）。 */
type Main = { ans: string; /** 夹在头一张卡和右栏之间的 */ mid?: string; html: string; few: string; /** 这个月一天都没有 */ none?: true; title: string; desc: string; card?: string };
function plainMonth(t: MonthTopic, month: string, from: string | null, today: string, /** 今天的好钟点过了：先说一声 */ gone = ''): Main {
  const p1 = pickMonth(t, month, from), p = p1.lead && tierOf(p1.lead) === '平' && p1.best && good(tierOf(p1.best)) && !yearEnd('', p1.best.date) ? { ...p1, lead: undefined } /* 年前只有「平」、年后有上吉的：先给上吉那天，年前哪天回家另有一行 */ : p1.lead && tierOf(p1.lead) === '平' ? { ...p1, best: p1.lead, lead: undefined } /* 让开大年初一后给的那天，就当它是这个月的头一天 */ : p1, mon = `${Number(month.slice(5))}月`, rest = from ? '（今天起）' : '';
  const later = p.top ? undefined : nearestGood(t.ev, `${nextMonth(month)}-01`);
  const soon = soonDay(t.ev, p.top ? null : from, later);
  const here = soon ? judged(t.ev, soon) : p.lead ?? p.best;
  // 和 App 结论卡同序：等级最高里最早的那天；这个月只有「平」、或一天都没有的，头一张卡给往后最近的（往后也只有「平」就给这个月的）
  const next = !soon && later && !(here && tierOf(later) === '平') ? later : undefined;
  const j = next ?? here ?? later;
  const off = officeFirst(t.ev, month, from, here?.date);
  const go = t.as && j ? oftenOf(j.date, 1, [{ e: 'chuxing' }]).days[0].tiers[0] : undefined;
  const two = t.as ? [`古书里没有「提车」这件事，参照「${t.as}」看${go ? `。当天要开远路的：这天出远门是「${go.none ? '平' : go.tier}」${/凶/.test(go.tier) ? '，远路改天再开' : ''}` : ''}`] : [];
  // 提车没有按事页，一进来就是头一个有好日子的月份：下周就要提的，给最近能办的「平」一句话；不进下面那张只列本月的表（第十四、十五轮盲审）
  const before = t.as ? monthWindow(today).filter((m) => m < month).map((m) => pickMonth(t, m, m === today.slice(0, 7) ? today : null)) : [];
  const nearer = before.length && !before.some((x) => x.top) ? before.find((x) => x.best)?.best : undefined;
  // 只在头一个有好日子的那个月说「更早的」「赶时间的」；自己翻到后面月份的，不拿现在的日子打岔（第十六轮盲审）
  const first = t.as && !next && here && !nearer && before.length ? nearestGood(t.ev, today) : undefined, on = !!first && first.date.startsWith(month);
  const over = on ? first!.over : undefined, hurry = on ? soonDay(t.ev, today, here) : undefined;
  if (over && here && over.date < here.date) two.push(overSay(over, tierOf(here)));
  // 更早还有一样好的，只因除夕、过年没排头：说一声（第三十轮盲审 m04：提车在美国，除夕照常上班）
  const skip1 = on && here ? [...siteSkip(t.ev, today)].sort().find((d) => d >= today && d < here.date && d !== over?.date && isGood(judged(t.ev, d)) && tierOf(judged(t.ev, d)) === tierOf(here)) : undefined;
  if (skip1) two.push(`${nw(day(skip1))}更早，也是「${tierOf(here!)}」，${skipSay(t.ev, skip1)}`);
  if (hurry && here && hurry < here.date) two.push(`赶时间的，${nw(day(hurry))}也能办，是「平」${((x) => (x ? `，${x}` : ''))(offWork(t.ev, hurry))}`);
  if (nearer) two.push(`等不到这天的，最近${nw(`${day(nearer.date)}`)}也能办，是「${tierOf(nearer)}」`);
  const few = p.top ? '上吉、次吉、平、凶怎么分' : here ? '上吉、次吉、平、凶怎么分' : '为什么一天都没有';
  const early = here && p.lead ? `${afterYear(p.spring, here.date)}最早` : '最早';
  // 当月没有好日子的：头一句先答当月哪几天能考虑，今天到月初之间有好日子的也说（第十七轮盲审 y16：从搜索来的人要翻一屏才看到，也漏了只差九天的 1 月 23 日）
  const flats = next && here ? [here, ...eventMonth(month, t.ev).days.filter((d) => d.date !== here.date && (!from || d.date >= from) && isGood(d) && tierOf(d) === '平' && !noHourDay(d))].sort((a, b) => (a.date < b.date ? -1 : 1)) : [];
  const dl = (d: AlmanacJudgedData, s = '') => `<a class="ml il" href="${topicUrl(t, d.date.slice(0, 7), d.date)}${LOOK}">${md(d.date)}</a>（${[wk(d.date), s, folkSay(t, d).replace(/，.*/, '')].filter(Boolean).join('，')}）`;
  const sooner = !p.top && !from && !t.as ? monthWindow(today).filter((m) => m < month).slice(-2).flatMap((m) => eventMonth(m, t.ev).days).filter((d) => d.date >= today && isGood(d) && good(tierOf(d)) && !noHourDay(d) && !sujiNames(d.cautions).length).pop() /* 前两个月里离得最近的那天 */ : undefined;
  const lead1 = flats.length ? `${mon}没有上吉、次吉，可以考虑的${flats.length > 3 ? `有 ${flats.length} 天，都是「平」：${flats.map((d) => dl(d)).join('、')}。` : `${flats.length > 1 ? '是' : '就'}${flats.map((d) => dl(d)).join('、')}${flats.length > 1 ? '，都是' : '这一天，是'}「平」${((s) => (s ? `，${s}` : ''))(flats.length > 1 ? flats.map((d) => [lateSay(d, t.ev), md(d.date)]).filter(([l]) => l).map(([l, d]) => `${d}${l}`).join('，') : lateSay(flats[0], t.ev))}。`}${t.ev === 'chuxing' ? ((ds) => (ds.length ? `${ds.map((d) => dl(d)).join('、')}也是「平」，照常走；${soonSay(t.ev, ds[0].date).replace(/^不好不坏，照常走；/, '')}。` : ''))(eventMonth(month, t.ev).days.filter((d) => d.date >= (from ?? today) && isGood(d) && tierOf(d) === '平' && nightOnly(t.ev, d.date)).slice(0, 1)) : ''}` : '';
  const lab = lead1 ? `${lead1}</h2>\n${sooner ? `<p>${mon}以前也有好日子：${dl(sooner, tierOf(sooner))}。</p>` : ''}<h2 class="lab">往后最近的${later?.word ?? '日子'}：` : !here || next ? `这个月${rest}没有${here ? '上吉、次吉的' : '合适的'}日子。往后最近的${later?.word ?? '日子'}${next?.over ? `` : ''}：`
    : soon ? `最近${CAN(t.ev)}的一天` : p.lead ? `${off ? offHead(here.date) : ''}${early.startsWith('年后') ? '' : `${mon}里`}${early}的${tierOf(here)}日子` : `${off ? offHead(here.date) : ''}${mon}里${good(tierOf(here)) ? '最好' : '相对好'}的一天`;
  // 主推的往后那天是平日：同月有一样好的周末，补一句（第二十八轮盲审 j09）
  const wkd = next && !/[六日]/.test(wk(next.date)) && !WORK_FIRST.has(t.ev) ? eventMonth(next.date.slice(0, 7), t.ev).days.find((d) => d.date !== next.date && d.date >= today && /[六日]/.test(wk(d.date)) && restDay(d.date) && isGood(d) && tierOf(d) === tierOf(next) && !noHourDay(d) && !sujiNames(d.cautions).length) : undefined;
  const weekendToo = wkd ? `要周末的，${nw(day(wkd.date))}也是${tierOf(wkd)}` : '';
  const ans = j ? dayCard(t.ev, j, lab, topicUrl(t, j.date.slice(0, 7), j.date), j.date >= today ? today : '', [gone, ...(next ? [overSay(next.over, j && tierOf(j)), weekendToo] : []), ...two], j !== here)
    : `<section class="card ans"><h2 class="lab">这个月${rest}没有合适的日子</h2><p>往后一年也没有特别合适的，到黄历里看相对好的几天。</p><p><a class="btn" href="${pickUrl(t.ev)}">看相对好的几天 ›</a></p></section>`;
  const end = !gone && j && j.date === today ? overHour(t.ev, today) : undefined;
  const ansOr = end ? swap(ans, plainMonth(t, month, plus(today, 1), today, goneSay(today, tierOf(j!))).ans, today, end) : ans;
  const row = (l: string, d?: { date: string; tier: ZongTier; late?: string }, year = !!d && d.date.slice(0, 4) !== month.slice(0, 4), more: string[] = []) => (d && d.date !== j?.date ? dayRow(l, `${topicUrl(t, d.date.slice(0, 7), d.date)}${LOOK}`, d, [d.late ?? lateSay(judged(t.ev, d.date), t.ev) ?? '', suiPoOf(t.ev, d.date) ? '逢岁破，讲究的人家另挑' : '', ...(more.some(Boolean) ? more : [folkSay(t, judged(t.ev, d.date))])], '', year) : '');
  const chongAt = (x: AlmanacJudgedData) => (t.ev === 'jiaqu' || t.ev === 'kaoshi' ? '' : `冲${animals([chongZhi(x.ganzhi)])}`);
  const of = (x?: AlmanacJudgedData) => x && { date: x.date, tier: tierOf(x) };
  const rows = [
    row(off?.date.startsWith(month) ? '<span class="cnh">工作日</span><span class="abo">另一天</span>' : '要工作日' /* 接在「共有 1 天」下面，写「工作日」像是说这个月那天（第二十九轮盲审 k23） */, off && !p.top && later?.date === off.date ? undefined : off /* 和「往后最近」同一天的不列两遍 */, undefined, off && [/[六日]/.test(wk(off.date)) ? '大陆调休，这天上班' : '', off.date.startsWith(month) || !p.top ? '' : `上班日里最近的${off.tier}；${mon}的好日子${here && !/[六日]/.test(wk(here.date)) ? (p.top === 1 ? '赶上放假' : '不是周末就是放假') : '都在周末'}`]).replace('<li>', here && !/[六日]/.test(wk(here.date)) && !off?.date.startsWith(month) ? '<li class="cnh">' : '<li>') /* 只因大陆放假才另给别的月份的，海外收起；本月的照列，叫「另一天」 */, next && here ? row('首选', of(here), undefined, [[voteSay(here), soonSay(t.ev, here.date) ? '' : ((h) => (/点$/.test(h) ? `挑 ${nw(h)}` : ''))(hourAt(t.ev, here.date, here.cautions).hour ?? ''), [folkSay(t, here), chongAt(here)].filter(Boolean).join('，')].filter(Boolean).join('；')]) : '', soon ? row('往后最近', of(later), true, [later?.over ? `${md(later.over.date)}更早，也是${later.over.tier}，不过${feng(later.over.sj)}` : '']) : '', p.lead ? row(tierOf(p.lead) === tierOf(p.best!) ? '另一天' /* 同一等：不说「最好」，头一张卡那天的书还更多（2026-12-30 盲审） */ : `${mon}最好`, of(p.best)) : '', flats.some((d) => d.date === p.weekend?.date) ? '' /* 只有「平」的月份逐天照日期列，周末的不插队 */ : here && p.weekend && /[六日]/.test(wk(here.date)) && tierOf(here) === p.weekend.tier ? '' /* 上面那天就是周末（第二十九轮盲审 k20） */ : row('周末', p.weekend, undefined, next && p.weekend ? [folkSay(t, judged(t.ev, p.weekend.date)), chongAt(judged(t.ev, p.weekend.date))] : []),
    t.ev === 'chuxing' ? springRows(p.spring, j?.date, p.lead && p.best?.date /* 上面「另一天」那行就是 */) || (p.top ? '' : springAhead(month, j?.date)) : '',
    ...flats.filter((d) => d !== here).map((d) => row(/[六日]/.test(wk(d.date)) ? here && /[六日]/.test(wk(here.date)) ? '另一天' : '周末' : restDay(d.date) ? '<span class="cnh">放假</span><span class="abo">平日</span>' : '工作日', of(d), undefined, restDay(d.date) && !/[六日]/.test(wk(d.date)) ? [offWork(t.ev, d.date) || `大陆${publishedHoliday(d.date, 'cn')!.name.replace(/，.*$|假期$/g, '')}放假`, folkSay(t, d), chongAt(d)] : [folkSay(t, d), chongAt(d)])),
  ].join('');
  // 说了「共有几天」，没列全的写明其余在哪儿看（第二十八轮盲审 j02）
  const shown = new Set([here?.date, ...[...rows.matchAll(/d=(\d{4}-\d\d-\d\d)/g)].map((m) => m[1]!)].filter((d): d is string => !!d && d.startsWith(month) && good(tierOf(judged(t.ev, d))))), rest0 = p.top ? Math.max(0, p.top - shown.size) : 0;
  const html = `<section class="card list"><h2>${p.top ? `这个月${rest}共有 ${p.top} 天好日子` : here && p.flat ? `这个月${rest}只有「平」` : here ? `这个月${rest}没有合适的日子` : `非得${mon}办`}</h2>
${rows && `<ul class="rows">${rows}</ul>`}
${rest0 ? `<p>${rows ? '其余' : '另外'} ${rest0} 天没列在这里，到月历上一天天点开看，免费；会员在月历上一眼就能看到是哪几天。</p>` : ''}
${p.flat && !(flats.length === 1 && p.flat === 1) /* 上面刚说过这一天 */ ? `<p>${flats.length > 1 ? '' : `${p.top ? '另有' : '有'} ${p.flat} 天是`}「平」${((ds) => (ds.length === p.flat && !(flats.length > 1 && ds.length === flats.length) /* 上面已逐天列了 */ ? `（${ds.map((d) => nw(md(d.date))).join('、')}）` : ''))(eventMonth(month, t.ev).days.filter((d) => d.date >= (from ?? '') && tierOf(d) === '平' && isGood(d) && !noHourDay(d)))}${flats.length > 1 ? '' : '，'}${t.ev === 'chuxing' ? '不好不坏，照常走' : '不好不坏，赶时间的可以办'}。</p>` : here ? '' : '<p>到黄历里看哪天忌讳轻一点、几点能办。</p>'}

<p><a class="ml" href="${topicUrl(t, month)}">看${ym(month)}每一天的等级，<span class="nw">免费 ›</span></a></p>${rows && legend(rows)}</section>`;
  if (!here) return {
    none: true, ans: ansOr, html, few, title: '这个月没有合适的，看最近哪天好',
    desc: `${ym(month)}没有适合${t.doing}的日子${later && good(tierOf(later)) ? `，最近的${later.word}是${later.date.slice(0, 4)}年${md(later.date)}` : ''}。${BOOKS_N}择日书一起看，说忌的书也照实写，每一天都写明理由。`,
  };
  const tier = tierOf(here), ny = (d: string) => (d.slice(0, 4) === month.slice(0, 4) ? '' : `${d.slice(0, 4)}年`);
  return {
    ans: ansOr, html, few, card: cardPath(here.date, tier, t.slug), title: soon ? `最近${CAN(t.ev)}的是${ny(here.date)}${day(here.date)}` : off ? `${day(here.date)}${p.lead ? early : good(tier) ? '最好' : '可以考虑'}，工作日看${ny(off.date)}${md(off.date)}` : p.lead ? `${day(here.date)}${early}，${md(p.best!.date)}${tier === tierOf(p.best!) ? `也是${tier}` : '最好'}` : `${day(here.date)}${good(tier) ? '最好' : '可以考虑'}`,
    desc: `${ym(month)}${t.doing}，${soon ? `${rest && '剩下的日子'}没有上吉、次吉，最近${CAN(t.ev)}的` : p.lead ? `${early}的${tier}日子` : good(tier) ? '最好的一天' : '没有上吉、次吉，相对好的'}是${ny(here.date)}${day(here.date)}${p.lead && !soon ? '' : `，${tier}`}${lateOf(t.ev, here)}：${voteSay(here)}；冲${animals([chongZhi(here.ganzhi)])}。${BOOKS_N}择日书一起看。`,
  };
}

const couples = (k: 'bride' | 'groom') => ZODIAC.map((z) => ({ e: 'jiaqu' as const, couple: { [k]: z.zhi } }));
/**
 * 结婚不分生肖先给一天：十二个生肖的新娘各取免费预告里最好的一天，挑合适的生肖最多的那天，再写明这天哪些新娘、新郎避开。
 * 婚嫁规则要至少一方生肖才能判，所以不另编一个「通用等级」。
 */
type Wedding = ReturnType<typeof weddingMonthPick>;
const whole = new Map<string, Wedding>(); // 整月的结果只和月份有关，同一页要用两三次
export function weddingPick(month: string, from: string | null, cert = false): Wedding {
  if (from) return weddingMonthPick(month, from, cert);
  if (whole.size > 30) whole.clear();
  const k = `${month}${cert ? 'c' : ''}`;
  if (!whole.has(k)) whole.set(k, weddingMonthPick(month, null, cert));
  return whole.get(k)!;
}
/**
 * 这个月里哪天合适的新娘最多，连是哪几个生肖。「想在周末办的」「介意这天忌讳的」都从这里挑：
 * 原来周末只看各生肖预告里的头一天，会一边叫人用 5 月 9 日（周日）、一边说周末没有好日子（第十四轮盲审）。
 */
function wedDay(month: string, from: string | null, cert: boolean, ok: (d: AlmanacJudgedData) => boolean): [string, string[]] | undefined { return wedDays(month, from, cert, (d) => good(tierOf(d)) && ok(d))[0]; }
function wedDays(month: string, from: string | null, cert: boolean, ok: (d: AlmanacJudgedData) => boolean): [string, string[]][] {
  const n = new Map<string, string[]>();
  for (const { zhi } of ZODIAC) for (const d of eventMonth(month, 'jiaqu', { bride: zhi }).days) if ((!from || d.date >= from) && isGood(d) && !noHourDay(d) && (!cert || office(d.date)) && ok(d)) n.set(d.date, [...(n.get(d.date) ?? []), zhi]);
  return [...n].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1));
}
/** 大陆的休息日：周末（调休上班的不算）和放假。结婚多半只能挑这些天，长假也算（第十八轮盲审 z01）。 */
const restDay = (d: string) => { const h = publishedHoliday(d, 'cn'); return h ? !h.work : /[六日]/.test(wk(d)); };
const restName = (d: string) => { const h = publishedHoliday(d, 'cn'); return /[六日]/.test(wk(d)) || !h || h.work ? day(d) : `${md(d)}（${wk(d)}，${h.name.replace(/，.*$/, '').replace(/^国庆节|假期$/g, (x) => (x === '国庆节' ? '国庆' : ''))}放假）`.replace(/，(?=[^，]*放假）$)/, '，大陆'); };
const plainDay = (d: AlmanacJudgedData) => !sujiNames(d.cautions).length && !qingDay(d), weekendDay = (d: AlmanacJudgedData) => restDay(d.date);
/** 嫁娶周堂值翁、姑：客人拿通书一对就问；值夫、妇的下面「留意」里已有（2026-12-30 盲审 y18）。排法同 src/domain/pro.ts zhouTang，tests/site-blind3.test.ts 核对。 */
export const zhouSay = (f: { lunarDay: number; lunarMonthDays: number }) => { const k = (f.lunarDay - 1) % 8, p = '夫姑堂翁第灶妇厨'[f.lunarMonthDays === 30 ? k : (14 - k) % 8]; return p === '翁' || p === '姑' ? `<p class="note">嫁娶周堂值「${p}」：老规矩新人进门时${p === '翁' ? '公公' : '婆婆'}先避一避，等新人坐了床再回来；${p === '翁' ? '公公' : '婆婆'}已不在的不用管。这一条不影响等级。</p>` : ''; };
const CN = (n: number) => ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'][n];
/** 节日说「是」，月份说「在」，忌日说「逢」。 */
const feng = (sj: string) => (/^农历/.test(sj) ? `在${sj}` : sj === '除夕' ? '是除夕' : `逢${sj}`);
/** 「这天逢披麻日，……；介意的用哪天」。 */
const SJ_WHY: Record<string, string> = { 披麻日: '《剋择讲义》说忌嫁娶，《选择求真》说是后人附会、不可靠，所以不降等级' };
const wedSuji = (w: { date?: string; sj?: string; good?: string[]; clean?: [string, string[]]; only?: boolean }, she: string, url: (d: string) => string) => { const [, sj, why] = /^(.*?)(?:（(.*)）)?$/.exec(w.sj ?? '')!; return sj ? `<p class="note">这天${feng(sj!)}，${/不/.test(why ?? '') ? why : SJ_WHY[sj] ?? '民间有忌讳'}${w.clean ? '，' : '；'}${w.clean ? `介意的用<a class="ml il" href="${url(w.clean[0])}">${day(w.clean[0])}</a>，属${animals(w.clean[1])}的${she}合适` : (w.good?.length ? `${Number(w.date!.slice(5, 7))}月${she === '女方' ? '工作日里' : ''}的好日子${w.only ? '只有这天' : `都${feng(sj!)}`}，介意的换个月` : '介意的在下面按生肖另挑一天，或者换个月')}。</p>` : ''; };
function weddingMonthPick(month: string, from: string | null, cert: boolean) {
  const brides = ZODIAC.map((z) => { const r = teaserOf(month, 'jiaqu', { bride: z.zhi }, from, undefined, undefined, false, undefined, undefined, 'month', cert ? office : undefined); return { ...z, best: r.best, weekend: r.weekend }; });
  const n = new Map<string, number>();
  for (const b of brides) if (b.best) n.set(b.best.date, (n.get(b.best.date) ?? 0) + (good(b.best.tier) ? 100 : 1));
  const date = [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
  if (!date) return { brides };
  const of = (k: 'bride' | 'groom') => oftenOf(date, 1, couples(k)).days[0].tiers.map((x, i) => ({ zhi: ZODIAC[i].zhi, tier: x.tier, none: x.none }));
  const all = of('bride'), men = of('groom'), late = (xs: typeof all) => xs.filter((x) => x.none && !/凶/.test(x.tier)).map((x) => x.zhi);
  // 新郎的生肖也会让这天再降一等（《剋择讲义》男方本命三杀）；有的两个生肖凑一起，白天没有好钟点（第二十八轮盲审 j21：页面只写新娘，填完两人对不上）
  const g1 = all.filter((x) => good(x.tier) && !x.none), withHim = men.filter((x) => !/凶/.test(x.tier)).map((x) => ({ zhi: x.zhi, ts: g1.length ? oftenOf(date, 1, g1.map((b) => ({ e: 'jiaqu' as const, couple: { bride: b.zhi, groom: x.zhi } }))).days[0].tiers : [] }));
  const lowHim = withHim.filter((x) => x.ts.some((t, i) => !t.none && t.tier !== g1[i].tier)).map((x) => x.zhi);
  const noneBoth = men.length ? withHim.filter((x) => !men.find((y) => y.zhi === x.zhi)!.none).flatMap((x) => x.ts.flatMap((t, i) => (t.none ? [[g1[i].zhi, x.zhi]] : []))) : [];
  // 只因按婚嫁排不出好钟点算不上的：单列一行，不混进「冲到、不合」，也不算「可以考虑」——下面十二格、App 里她这天都不算（2026-12-30 官网盲审：领证同一页属猪两个答案）
  const bs = all.filter((x) => !x.none);
  const pick = (f: (t: ZongTier) => boolean) => bs.filter((x) => f(x.tier)).map((x) => x.zhi);
  const g0 = pick(good), sj = sujiNames(eventMonth(month, 'jiaqu', { bride: g0[0] ?? ZODIAC[0].zhi }).days.find((x) => x.date === date)?.cautions ?? [])[0];
  return { brides, date, sj, clean: sj ? wedDay(month, from, cert, plainDay) : undefined, only: !!sj && wedDays(month, from, cert, (d) => good(tierOf(d))).length === 1, good: pick(good), flat: pick((t) => t === '平'), bad: all.filter((x) => /凶/.test(x.tier)).map((x) => x.zhi), groomBad: men.filter((x) => /凶/.test(x.tier)).map((x) => x.zhi), lateHer: late(all), lateHim: late(men), lowHim, noneBoth, sat: cert ? undefined : wedDay(month, from, cert, (d) => weekendDay(d) && plainDay(d)) ?? wedDay(month, from, cert, weekendDay) };
}
/** 结婚、领证每个月哪天合适的生肖最多（打包时算好，worker/topics.ts 带进来）：键是「2027-02」，领证后面加 c。 */
export type WedYear = Record<string, { d?: string; n: number; /** 那天算「平」的，哪几个生肖可以考虑 */ f?: string[]; /** 只有几点能接亲 */ l?: string; /** 逢什么忌讳 */ s?: string; /** 那天是平日的，周末另有哪天 */ k?: string; /** 周末那天也只是「平」：哪几个生肖可以考虑 */ kf?: string[]; /** 周末那天逢什么讲究 */ ks?: string; /** 那天哪几个生肖合适 */ g?: string; /** 十二个生肖这个月最好的一天：几号＋「上」「次」或「平」，没有给空 */ b?: string[] }>;
/** 那天几点能接亲，按新娘生肖分开（白天哪段都行的给空）。 */
const hoursBy = (m: string, w: Wedding) => { const g = new Map<string, string[]>(); for (const z of [...(w.good ?? []), ...(w.flat ?? [])]) { const j = eventMonth(m, 'jiaqu', { bride: z }).days.find((x) => x.date === w.date)!, nh = hourAt('jiaqu', w.date!, j.cautions, undefined, { bride: z }), l = lateSay(j, 'jiaqu') || (nh.nh ? (nh.nhAt ? `接亲的好钟点和她的生肖都不太合，退一步用 ${nh.nhAt}` : '接亲的好钟点都和她的生肖不合') : '') /* 好钟点都和她刑、害、破的，黄历里给退一步的那个（第三十轮盲审 m21：这里写「好钟点多」） */; g.set(l, [...(g.get(l) ?? []), z]); } return g; };
/** 婚期已定的多半先看见这一句（第十七轮盲审 y01：入口在卡片最底下）。 */
const fixed = (m?: string) => `<p class="ask"><a class="hb" href="${pickUrl('jiaqu', m)}">婚期定了，免费查那天和接亲钟点 ›</a></p>`;
const SEE_BRIDE = '新娘几点出门，看两人生肖';
/** 各生肖都一样才直接写钟点（第十五轮盲审：卡片和年表各拿一个生肖的来写，同一天两个说法）。 */
const wedHours = (m: string, w: Wedding) => ((g) => (g.length > 1 ? SEE_BRIDE : g[0] ?? ''))([...hoursBy(m, w).keys()]);
/** 那天逢什么老讲究（只提醒）。 */
const sjAt = (d: string, bride: string) => sujiNames(eventMonth(d.slice(0, 7), 'jiaqu', { bride }).days.find((x) => x.date === d)!.cautions)[0]?.replace(/（.*/, '');
export const wedMonth = (m: string, cert: boolean) => { const w = weddingPick(m, null, cert), l = !cert && w.date && wedHours(m, w), s = w.sj?.replace(/（.*/, ''); return { ...(w.date ? { d: w.date } : {}), n: w.good?.length ?? 0, ...((f) => (f.length ? { f } : {}))(cert && w.good?.length ? ZODIAC.map((z) => z.zhi).filter((z) => w.flat?.includes(z) || w.lateHer?.includes(z)) /* 排不出接亲钟点的，只登记照样能用，不说「另挑」 */ : w.flat ?? []), ...(l ? { l } : {}), ...(s ? { s } : {}), ...(!cert && w.sat && !/[六日]/.test(wk(w.date!)) ? { k: w.sat[0] } : !cert && !w.good?.length && w.flat?.length && !/[六日]/.test(wk(w.date!)) ? ((x) => (x ? { k: x[0], kf: x[1], ...((n) => (n ? { ks: n } : {}))(sjAt(x[0], x[1][0])) } : {}))(((f) => f((d) => plainDay(d)) ?? f(() => true))((ok: (d: AlmanacJudgedData) => boolean) => wedDays(m, null, cert, (d) => tierOf(d) === '平' && /[六日]/.test(wk(d.date)) && weekendDay(d) && ok(d))[0])) /* 只有「平」的月份，周末也有一样的（第二十九轮盲审 k03：11月8日周一，11月7日周日一样） */ : {}), ...(w.good?.length ? { g: w.good.join('') } : {}), b: w.brides.map((b) => (b.best && !/凶/.test(b.best.tier) ? `${b.best.date.slice(8)}${b.best.tier[0]}` : '')) }; };
/** 行话名目写成看得懂的（2026-12-31 查说话 w03）。 */
const sjTxt = (s: string, d: string) => (s === '人隔与翻弓同日' ? '逢人隔、翻弓，老书说忌嫁娶' : s === '八节当日' ? `当天${dayFacts(d).jieqi || '交节'}，老讲究不办喜事` : `逢${s}${/^横天朱雀/.test(s) ? '，民间有忌讳' : ''}`.replace(/^逢(?=农历)/, '在'));
const wedYearCard = (t: MonthTopic, win: string[], wed: WedYear, today: string, now?: string) => `<section class="card list" id="year"><h2><span class="nw">往后一年，</span><span class="nw">每个月哪天${t.doing}好</span></h2><p>每个月列一天，哪天合适的${t.cert ? '女方' : '新娘'}生肖最多，就列哪天；没有上吉、次吉的月份，列「平」。${t.cert ? '' : '列的是周一到周五的，说明那个月周末没有上吉、次吉。几点接亲，点开那个月，按新娘的生肖看。'}</p>
<ul class="rows">${win.map((m) => { const yy = (k: string) => (k.slice(5) === '01' || k === win[0] || k === win[win.length - 1] ? `<span class="yy">${k.slice(0, 4)}年</span>` : ''), x0 = wed[`${m}${t.cert ? 'c' : ''}`], x = x0?.d && x0.d < today ? undefined : x0 /* 这个月那天已经过了 */; return `<li><a href="${BASE}/${t.slug}/${m}"${m === now ? ' aria-current="page"' : ''}><b class="lab">${yy(m)}${Number(m.slice(5))}月</b>${x?.d && (x.n || x.f) ? `<span class="yd">${day(x.d)}${x.n ? `${x.s ? `<small>${((s) => (s.includes('，') ? s : `${s}，${/七月/.test(s) ? '民间有忌讳' : s.includes('披麻') ? '《剋择讲义》说忌，介意的另挑' : '介意的另挑'}`))(sjTxt(x.s, x.d))}</small>` : ''}${x.g && x.n < 12 ? `<small>${((no) => [x.n > 6 ? no.length && `属${animals(no)}的另挑` : `属${animals([...x.g])}`, x.f && `属${animals(x.f)}可以考虑`].filter(Boolean).join('；'))(ZODIAC.map((z) => z.zhi).filter((z) => !x.g!.includes(z) && !x.f?.includes(z)))}</small>` : ''}` : `<small>属${animals(x.f!)}可以考虑${x.s ? `；${sjTxt(x.s, x.d)}` : ''}</small>`}${x.k ? `<small>周末有${md(x.k)}${x.kf ? (x.kf.join('') === x.f?.join('') ? '，也是「平」' : `，属${animals(x.kf)}可以考虑`) : ''}${x.ks ? `，${sjTxt(x.ks, x.k)}` : ''}</small>` : ''}${x.l && x.l !== SEE_BRIDE /* 上面说过一次，不逐行重复 */ ? `<small class="only">${lastHour(esc(x.l))}</small>` : ''}</span>${x.n ? `<b class="seal ji n">${x.n} 个合适</b>` : seal('平')}` : `<span class="yd none">${x0 && !x ? ((w) => (w.good?.length ? '剩下的日子，点开看' : w.flat?.length ? '剩下的只有「平」，点开看' : '剩下的日子没有合适的'))(weddingPick(m, today, t.cert)) : '没有合适的'}</span>`}</a></li>`; }).join('')}</ul>${t.cert ? '' : `<p><a class="ml" href="${BASE}/lingzheng">只是去领证的，看领证的日子 ›</a></p>`}</section>`;
/** 提车、领证不带月份的，去最近有好日子的那个月。 */
export const monthTo = (t: MonthTopic, today: string, wed?: WedYear): string => (t.cert ? (wed && monthWindow(today).find((m) => ((x) => x?.n && x.d! >= today)(wed[`${m}c`]))) || weddingAt(today.slice(0, 7), today, true).m : (nearestGood(t.ev, today)?.date ?? plus(today, 4)).slice(0, 7));
/** 往后最近一个有上吉、次吉的月份；一年里都没有给空。 */
const laterWedding = (month: string, cert: boolean) => {
  for (let i = 0, m = nextMonth(month); i < 12; i++, m = nextMonth(m)) { const w = weddingPick(m, null, cert); if (w.good?.length) return { m, w }; }
  return undefined;
};
/** 这个月看哪天：剩下的日子都不合适就往后找。 */
const weddingAt = (month: string, from: string | null, cert: boolean) => { const w = weddingPick(month, from, cert); return w.good?.length ? { m: month, w } : laterWedding(month, cert) ?? { m: month, w }; };
/** 按月页先看哪天：这个月有「平」的先给本月那天，往后的好日子另起一句（第十五轮盲审：点「10月」大字是明年 1 月）。 */
const monthAt = (month: string, from: string | null, cert: boolean) => ((w) => (w.good?.length || !w.flat?.length ? weddingAt(month, from, cert) : { m: month, w }))(weddingPick(month, from, cert));
/** 好日子里带老讲究的新娘：行嫁月表说这个月对新娘、新郎或长辈不利（降一等），或当天和她生肖相害（只提醒、等级不变，第十轮盲审）。另列说明（2026-12-30 盲审：正月新娘属虎写「合适」一字不提）。 */
const MOON = /对\S+不利，降一等/, HAI = /生肖相害/;
const talkOf = (m: string, w: Wedding, re = /生肖相害|对\S+不利，降一等/) => (w.good ?? []).filter((z) => { const j = eventMonth(m, 'jiaqu', { bride: z }).days.find((d) => d.date === w.date)!; return [...j.cautions, ...(j.zonghe?.why ?? [])].some((c) => re.test(c)); });
/** 婚嫁页、按月页同一张「不分生肖先看这天」。short：不带八部书（同一页第二张）。 */
/** 《剋择讲义》一部书说、按新娘生肖降一等的那条叫什么。 */
const keNameOf = (d: AlmanacJudgedData) => d.zonghe!.why.map((x) => /^《剋择讲义》（只这一部书说）：这天逢属.的女方([^（，]+).*降一等/.exec(x)?.[1]).find(Boolean);
/** 要避开的生肖，一个一个写原因：冲、刑男女都避；当梁、勾绞和行嫁月只说女方（第十二轮盲审：原来只有一句笼统话）。 */
const badOf = (m: string, date: string, her: string[], him: string[], she: string, he: string): string => {
  const why = (c: { bride?: string; groom?: string }) => {
    const d = eventMonth(m, 'jiaqu', c).days.find((x) => x.date === date)!, say = [...d.zonghe!.why, ...d.ji].join('；'), dl = /女命(当梁|勾绞)日/.exec(d.ji.join('；'))?.[1];
    return /这天冲新[娘郎]的生肖/.test(say) ? '和这天相冲' : /这天刑新[娘郎]的生肖/.test(say) ? '和这天相刑' : dl ? `《玉匣记》说这天是她的「${dl}日」，不宜${MOON.test(say) ? '，书里的行嫁月表又说她这个月出嫁不利' : ''}` : MOON.test(say) ? '这天本来就不算好，《玉匣记》的行嫁月表又说她这个月出嫁不利，再降一等' : '几部书合起来看，不宜';
  };
  const g = new Map<string, Map<string, string[]>>(), add = (w: string, a: string, of: string) => { const m = g.get(w) ?? new Map<string, string[]>(); g.set(w, m.set(of, [...(m.get(of) ?? []), a])); };
  const hers = new Map(her.map((z) => [z, why({ bride: z })])), his = new Map(him.map((z) => [z, why({ groom: z })]));
  for (const { zhi, animal } of ZODIAC) { const a = hers.get(zhi), b = his.get(zhi); if (a && a === b) add(a, animal, ''); else { if (a) add(a, animal, she); if (b) add(b, animal, he); } }
  return g.size ? `别用这天的：${[...g].map(([w, who]) => `${[...who].map(([of, as]) => `属${as.join('、')}的${of}`).join('、')}，${w}`).join('；')}。` : '';
};
export function weddingCard(month: string, from: string | null, today: string, head = '不分生肖，先看这天', cert = false, short = false, /** 按月页：下面有十二生肖那张表，哪个生肖什么等级收进「为什么」里，不列两遍 */ zooed = false): string {
  const [she, he] = cert ? ['女方', '男方'] : ['新娘', '新郎'];
  const { m, w } = (zooed ? monthAt : weddingAt)(month, from, cert), moved = m !== month, own = moved ? weddingPick(month, from, cert) : undefined;
  // 下面十二格里还有「平」的，不说「没有合适的」
  const none = `${ym(month)}${from ? '剩下的日子' : ''}${nw(`没有${own?.date ? '上吉、次吉的日子' : '合适的'}`)}`;
  if (!w.date) return `<section class="card ans"><h2 class="lab">${none}</h2><p>书上按${she}的生肖排宜嫁的月份，选上生肖看哪个月能办。</p><p><a class="btn" href="${wedUrl(cert, month)}">选生肖 ›</a></p></section>`;
  const f = dayFacts(w.date), left = away(w.date, today);
  const hours = cert ? '' : wedHours(m, w);
  // 理由照头一个合适的生肖那天的依据写
  const talk = talkOf(m, w), fit = w.good.filter((z) => !talk.includes(z));
  // 按等级分行，和下面十二生肖那张表同一套说法（第九轮盲审）
  const tierOfHer = (z: string) => eventMonth(m, 'jiaqu', { bride: z }).days.find((d) => d.date === w.date)!.zonghe!.tier, by = (t: string) => w.good.filter((z) => tierOfHer(z) === t);
  const moon = talkOf(m, w, MOON), hai = talkOf(m, w, HAI);
  const flatSay = new Map<string, string[]>(); // 同一句的几个生肖并成一行（2026-12-31 查说话 w03）
  for (const z of w.flat) { const d = eventMonth(m, 'jiaqu', { bride: z }).days.find((x) => x.date === w.date)!, dl = d.ji.concat(d.reasons).map((x) => /^女命(当梁|勾绞)日/.exec(x)?.[1]).find(Boolean); const say = `${dl ? `《玉匣记》说是她的「${dl}日」，不宜` : /不是新娘的大利月/.test(leadReason(d)) ? `《玉匣记》的行嫁月表说这个月出嫁对她自己不利${((n) => (n ? `，《剋择讲义》又说这天逢她的「${n}」` : ''))(keNameOf(d))}。不讲究的照常办` : leadReason(d) ? leadReason(d).replace(/，?所以只算「平」|几部书合看本来是「上吉」，加上这些就只算「平」/g, '') : (rowWhy(d).split('差在')[1] ?? '说可以的书不够多')}。`.replace(/。。$/, '。'); flatSay.set(say, [...(flatSay.get(say) ?? []), z]); }
  const flatOf = [...flatSay].map(([say, zs]) => `属${animals(zs)}的${she}，这天只算「平」：${say}`);
  // 《剋择讲义》按她的生肖另降一等的（本命三杀这类）：写出名目，每个低一等的生肖都要有话（第十一轮盲审：属鼠漏了）
  const kz = new Map<string, string[]>();
  for (const z of w.good) { const n = keNameOf(eventMonth(m, 'jiaqu', { bride: z }).days.find((d) => d.date === w.date)!); if (n) kz.set(n, [...(kz.get(n) ?? []), z]); }
  const badSay = badOf(m, w.date, w.bad, w.groomBad, she, he), jq = f.monthNo !== f.lunarMonth && (moon.length || /行嫁月/.test(flatOf.join('') + badSay)) ? `行嫁月按节气算，不按农历初一：这天农历是${CN(f.lunarMonth)}月，按节气${(f.lunarMonth - f.monthNo + 12) % 12 === 1 ? '还' : '已经'}算${CN(f.monthNo)}月。` : '', whys = [...flatOf, ...[...kz].map(([n, zs]) => `属${animals(zs)}的${she}：《剋择讲义》说这天逢她的「${n}」，降一等。${((x) => (x.length ? `${x.length < zs.length ? `属${animals(x)}的，` : ''}这天还和她的生肖相害，这一条不影响等级。` : ''))(hai.filter((z) => zs.includes(z)))}`), moon.length ? `属${animals(moon)}的${she}：《玉匣记》的行嫁月表说这个月出嫁对新人或长辈不利，所以降一等；官修的《协纪辨方书》不认这一条。介意的换个月。${((zs) => (zs.length ? `其中属${animals(zs)}的，这天还和她的生肖相害，这一条不影响等级。` : ''))(hai.filter((z) => moon.includes(z)))}` : '', ((hai) => (hai.length ? `属${animals(hai)}的${she}：这天和她的生肖相害，不过不降等级。` : ''))(hai.filter((z) => !moon.includes(z) && ![...kz.values()].flat().includes(z))), badSay, w.lowHim.length ? `属${animals(w.lowHim)}的${he}：《剋择讲义》说这天逢他的「本命三杀」，再降一等。` : '', jq, ((x) => (x ? `${x}这是只按新娘算的，填上新郎的生肖，钟点可能变。` : ''))(cert ? '' : !hours ? '几点接亲（说的是新娘出门那一刻，别的流程不用跟着挑）：白天好钟点多，挑方便的就行。' : hours === SEE_BRIDE ? `几点接亲（说的是新娘出门那一刻，别的流程不用跟着挑）：${[...hoursBy(m, w)].map(([h, zs]) => `属${animals(zs)}的，${h.replace(/^接亲的?/, '') || '白天好钟点多，挑方便的就行'}`).join('；')}。` : ''), cert || !w.noneBoth.length ? '' : `${w.noneBoth.map(([a, b]) => `新娘属${animals([a])}、新郎属${animals([b])}`).join('，或')}的：两人合着看，白天没有接亲的好钟点，这天只算「平」。`, !cert && (w.lateHer.length || w.lateHim.length) ? `${[w.lateHer.length ? `属${animals(w.lateHer)}的${she}` : '', w.lateHim.length ? `属${animals(w.lateHim)}的${he}` : ''].filter(Boolean).join('、')}：早上 5 点到晚上 9 点之间没有接亲的好钟点，所以不算适合；愿意在别的钟点接亲的，点进去看。` : '', cert && w.lateHer.length ? `属${animals(w.lateHer)}的${she}只算「平」：等级照婚嫁算，婚嫁看重接亲的钟点，她这天排不出来，才降成「平」。只去登记、不接亲的，照样可以用。${((zs) => (zs.length ? `《玉匣记》的行嫁月表另说这个月出嫁对属${animals(zs)}的不利；官修的《协纪辨方书》不认这一条。` : ''))(talkOf(m, { ...w, good: w.lateHer }, MOON))}` : '', cert && w.lateHim.length ? `属${animals(w.lateHim)}的${he}：${w.good.length ? '填上以后也会降成「平」，因为' : ''}那天排不出接亲的钟点；只去登记的，照样可以用。` : ''].filter(Boolean);
  // 结婚多半挑休息日：有上吉、次吉的写那天；没有的，把放假、周末里「平」的几天连生肖写出来（第十八轮盲审 z01）
  const rests = cert || w.sat ? [] : wedDays(m, moved ? null : from, false, (d) => restDay(d.date) && tierOf(d) === '平' && d.date !== w.date).slice(0, 3).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const restSay = cert || (restDay(w.date) && !rests.length) ? '' : `<p class="note">${w.sat ? (restDay(w.date) ? '' : `想在休息日办的：${restName(w.sat[0])}，属${animals(w.sat[1])}的${she}合适。`) : `${restDay(w.date) ? '别的休息日，' : `${moved ? ym(m) : '这个月'}的周末和假日没有上吉、次吉`}${rests.length === 1 && !restDay(w.date) ? ((d, zs, n) => `，只有${nw(restName(d))}是「平」，属${animals(zs)}的${she}可以考虑${n ? `；${sjTxt(n, d).replace(/^(?!当天)/, '那天')}${n.startsWith('厌对') ? '，旧说对婆婆不利' : ''}，介意的不用` : ''}`)(rests[0][0], rests[0][1], sjAt(rests[0][0], rests[0][1][0])) : rests.length ? `${restDay(w.date) ? '' : '，这几天是「平」，'}可以考虑${restDay(w.date) ? '（平）' : ''}：${rests.map(([d, zs]) => `${nw(restName(d))}，属${animals(zs)}的${she}${((n) => (n ? `（${sjTxt(n, d)}${n.startsWith('厌对') ? '，旧说对婆婆不利' : ''}，介意的不用）` : ''))(sjAt(d, zs[0]))}`).join('；')}` : ''}。`}</p>`.replace('<p class="note"></p>', '');
  const like = [...fit, ...w.good, ...w.flat][0], why = short || !like ? undefined : eventMonth(m, 'jiaqu', { bride: like }).days.find((d) => d.date === w.date);
  const hid = `hr-${m}`, late0 = hours === SEE_BRIDE ? `<a class="only ml" href="#${hid}" onclick="document.getElementById('${hid}').closest('details').open=true">${hours} ›</a>` : hours ? `<span class="only">${lastHour(hours)}</span>` : ''; // 同一页第二张不带八部书，几点能用照写
  // 「上吉的新娘」「要避开的新娘」像在说人：先说谁，再说这天怎样（第十三轮盲审）
  const line = (who: string, zs: string[], say: string) => (zs.length ? `<div><dt>${who}属${animals(zs)}：</dt><dd>${say}</dd></div>` : '');
  const good = [line(she, by('上吉'), seal('上吉')), line(she, by('次吉'), seal('次吉')), line(she, w.flat, `${seal('平')} 可以考虑`), line(he, w.lowHim, '先看新娘是哪一等，再降一等')], avoid = [line(she, w.bad, NO_DAY), line(he, w.groomBad, NO_DAY)];
  const rest = [line(she, w.lateHer, cert ? `${seal('平')} 只登记的，照样能用` : '白天没有好钟点'), line(he, cert ? [] /* 去登记不看接亲的钟点 */ : w.lateHim, '白天没有好钟点')], fitDl = (xs: string[]) => (xs.some(Boolean) ? `<dl class="fit">${xs.join('')}</dl>` : '');
  return `<section class="card ans"><h2 class="lab">${moved ? `${none.replace(/<\/span>$/, '。</span>') /* 句号不掉到行首 */}往后最近的好日子：` : zooed && !w.good.length ? `${Number(m.slice(5))}月相对好的一天` : head}${left ? cdHtml(w.date, left, moved ? '' : '，') : ''}</h2>
<p class="day${moved ? ' yr' : ''}"><b class="d">${moved ? yearOf(w.date) : ''}${day(w.date)}</b>${late0}</p>${cert ? `<p><a class="ml" href="${!moved ? '#zoo' : monthWindow(today).includes(m) ? `${BASE}/lingzheng/${m}#zoo` : wedUrl(cert, m) /* 那个月还没有按月页，直接去选生肖 */}">点${she}的生肖，看她哪天最好 ›</a></p>` : ''}
<p>${chongLine(f, true)}。${w.good.length ? `${Number(m.slice(5))}月${cert ? '的工作日' : ''}里，这天合适的${she}最多：十二个生肖里有 ${w.good.length} 个。` : `${Number(m.slice(5))}月${from ? '剩下的日子' : ''}没有上吉、次吉，这天是「平」${w.flat.length ? `，属${animals(w.flat)}的${she}可以考虑` : ''}。${((l) => (l ? `想要好一点的，往后最近的是<a class="ml il" href="${monthWindow(today).includes(l.m) ? `${BASE}/${cert ? 'lingzheng' : 'jiaqu'}/${l.m}` : wedUrl(cert, l.m, l.w.date)}">${yearOf(l.w.date!)}${day(l.w.date!)}</a>，${l.w.good!.length} 个生肖合适。` : ''))(zooed ? laterWedding(month, cert) : undefined)}`}</p>${cert ? '' : zhouSay(f)}${wedSuji(w, she, (d) => wedUrl(cert, m, d))}
${fitDl([...good, ...(cert ? rest : []), ...avoid, ...(cert ? [] : rest)])}
${own?.date && own.flat?.length ? `<p class="note">非得${Number(month.slice(5))}月办的：${day(own.date)}是「平」，属${animals(own.flat)}的${she}可以考虑。</p>` : ''}${restSay}${whys.length ? `<details class="why"><summary>各生肖${cert ? '' : '几点接亲、'}为什么不一样</summary>${whys.map((x) => `<p${x.startsWith('几点接亲') ? ` id="${hid}"` : ''}>${x}</p>`).join('')}</details>` : ''}
${why ? `${booksSay('jiaqu', why, `比如${she}属${animals([like])}，${md(w.date)}这天八部书怎么说`, cert)}${cert ? '' : notes('jiaqu', why, true)}` : ''}
<p><a class="${short ? 'ml' : 'btn'}" href="${wedUrl(cert, m, w.date)}">填两人生肖，看这天好不好、为什么 ›</a></p>${short ? '' : `<p class="note">填生肖、看每个月最好的一天都不收费；只知道一方的生肖，也能先看。</p>${cert ? '' : `<p><a class="ml" href="${wedUrl(cert, m)}">家里给了日子？填生肖看那天，<span class="nw">免费 ›</span></a></p>`}`}</section>`;
}
/** 两人属相相冲：来看婚期的常揣着这一问，页上原来只讲日子冲人（第二十五轮盲审）。 */
export const chongCard = `<section class="card" id="chong"><h2>两人属相相冲，能结婚吗</h2><p>能。清朝官修的《协纪辨方书》专门驳过按出生年合婚那一套，说它是术士假托的，惑世诬民。两个人处得来，比属相要紧。选好两人生肖，挑日子时会避开冲到你们俩的。</p><p><a class="ml" href="/huangli/app/#/tuisuan/hehun">想知道老书怎么说你们俩，看八字合婚 ›</a></p></section>`;
/** 没有立春的农历年：长辈多半会问，App 婚嫁页同一句。 */
const guaCard = (d?: string) => (d && chunCount(lunarYearOf(d)) === 0 ? `<section class="card"><h2>没有立春的年份，能结婚吗</h2><p>能。${nearYear(d, 0)}就是这样的年份：${GUA_NIAN}</p></section>` : '');
const NO_DAY = '<b class="seal xiong">别用这天</b>';
/** 这格给的是上班日：休息日里她还有哪天（等级低一等的写明）。 */
const restOf = (month: string, from: string | null, zhi: string, best: { date: string; tier: ZongTier }, /** 上面卡片那天 */ top?: string) => {
  // 上面那天对这个生肖也是同一等的，写一声，免得两处对不上（第二十六轮盲审 h21）
  const t = top && top !== best.date ? eventMonth(month, 'jiaqu', { bride: zhi }).days.find((d) => d.date === top) : undefined;
  if (t && isGood(t) && !noHourDay(t) && tierOf(t) === best.tier) return `<small>${nw(`${md(top!)}${wk(top!)}`)}也是${best.tier}</small>`;
  if (restDay(best.date)) return '';
  const ds = eventMonth(month, 'jiaqu', { bride: zhi }).days.filter((d) => (!from || d.date >= from) && restDay(d.date) && isGood(d) && !noHourDay(d) && (good(tierOf(d)) || tierOf(d) === best.tier));
  const d = (['上吉', '次吉', '平'] as ZongTier[]).map((t) => ds.find((x) => tierOf(x) === t)).find(Boolean);
  return d ? `<small>${/[六日]/.test(wk(d.date)) ? '周末' : '放假'}有${nw(md(d.date))}${tierOf(d) === best.tier ? '' : `（${tierOf(d)}）`}</small>` : '';
};
/** 十二生肖一格一个：找到新娘（女方）那格，就是这个月她最好的一天。 */
const zooSuji = (bs: { best?: { date: string; sj?: string } | null }[], day0?: string) => [...new Map(bs.flatMap((b) => (b.best?.sj && b.best.date !== day0 ? [[b.best.date, b.best.sj.replace(/（.*/, '')] as const] : [])))].map(([d, sj]) => `${md(d)}${feng(sj)}，${SJ_WHY[sj] ? `${SJ_WHY[sj]}，` : ''}介意的另挑。`).join('');
function zoo(t: MonthTopic, month: string, from: string | null, wed?: WedYear): string {
  const cert = !!t.cert, [she, he] = cert ? ['女方', '男方'] : ['新娘', '新郎'];
  let bs = weddingPick(month, from, cert).brides, which = '这个月';
  // 领证：只因排不出接亲钟点的，照那天写「平」，和上面卡片同一说法（第十二轮盲审）
  let { date: day0, lateHer: late = [] } = weddingPick(month, from, cert);
  if (!bs.some((b) => b.best)) { // 这个月十二个生肖都没有：列往后有好日子的那个月，不摆十二格「没有」（2026-12-30 盲审）
    const at = weddingAt(month, from, cert);
    if (at.m !== month) { month = at.m; bs = at.w.brides; ({ date: day0, lateHer: late = [] } = at.w); which = ym(month); }
  }
  // 这个月没有的，写最近哪个月哪天有，点过去就是（第二十七轮盲审 i09：属马的只写「没有」，得一个月一个月翻）
  const next = (z: string) => { const at = ZODIAC.findIndex((x) => x.zhi === z), xs = Array.from({ length: 12 }).reduce<string[]>((a) => [...a, nextMonth(a[a.length - 1] ?? month)], []).flatMap((m) => ((x) => (x ? [{ m, d: `${m}-${x.slice(0, 2)}`, tier: (x[2] === '平' ? '平' : `${x[2]}吉`) as ZongTier }] : []))(wed?.[`${m}${cert ? 'c' : ''}`]?.b?.[at])); return xs[0] && { ...xs[0], then: xs[0].tier === '平' ? xs.find((x) => x.tier !== '平') : undefined }; }; // 最近的只是「平」：照写，再说好日子要到哪天（第二十九轮盲审 k21：和下面一览对不上）
  const last = Object.keys(wed ?? {}).map((k) => k.slice(0, 7)).sort().at(-1) ?? '';
  const far = (lab: string, m: string, d: string) => `${nw(lab)}${m.slice(0, 4) === month.slice(0, 4) ? '' : nw(`${m.slice(0, 4)}年`)}${nw(md(d))}`; // 拆开折行，窄格子里不冲出去（第三十轮 m07）
  const none = (b: { zhi: string; animal: string }) => { const n = next(b.zhi), nm = `<b class="nm">${she}属${b.animal}</b>`; return n ? `<a href="${topicUrl(t, n.m)}&b=${encodeURIComponent(b.zhi)}">${nm}<span class="desc">${nw(`${Number(month.slice(5))}月没有，`)}${far('最近', n.m, n.d)}</span>${seal(n.tier)}${n.then ? `<small>${far('好日子要到', n.then.d, n.then.d)}</small>` : ''}</a>` : `<div>${nm}<span class="desc">${nw(`${Number(month.slice(5))}月没有，`)}${(last > month ? `${nw(`到${ym(last)}`)}${nw('也都没有')}` : `${nw('再往后的')}${nw('到黄历里看')}`)}</span></div>`; };
  return `<section class="card list" id="zoo"><h2><span class="nw">选${she}的生肖，</span><span class="nw">看${which}最好的一天</span></h2><p>点进去再选上${he}的生肖，会避开冲到两个人的日子，等级${cert ? '' : '、钟点'}也可能跟着变。${zooSuji(bs, day0)}${bs.some((b) => !b.best) ? `老书按${she}生肖定哪几个月宜嫁；${wed ? '这个月没有合适日子的，写的是往后最近的一天' : '写着没有的，换个月看'}${cert ? '；急着办的，照常去领' : ''}。` : ''}</p>
<ul class="zoo">${bs.map((b0) => (cert && !b0.best && late.includes(b0.zhi) ? { ...b0, best: { date: day0!, tier: '平' as ZongTier }, late: true } : { ...b0, late: false })).map((b) => `<li>${!b.best ? none(b) : `<a href="${topicUrl(t, month)}${b.late ? `&d=${day0}` : ''}&b=${encodeURIComponent(b.zhi)}"><b class="nm">${she}属${b.animal}</b><span class="desc">${nw(md(b.best.date))} ${nw(wk(b.best.date))}</span>${seal(b.best.tier)}${cert ? '' : restOf(month, from, b.zhi, b.best, day0)}</a>`}</li>`).join('')}</ul></section>`;
}
/** 图好记的那天（2 月 14 日、5 月 20 日）领证：上不上班、按女方生肖看是什么，照实写（第二十七轮盲审 i09）。 */
const niceDay = (month: string): string => {
  const d = month.endsWith('-02') ? `${month}-14` : month.endsWith('-05') ? `${month}-20` : '';
  if (!d) return '';
  const xs = oftenOf(d, 1, couples('bride')).days[0].tiers.map((x, i) => ({ zhi: ZODIAC[i].zhi, tier: x.tier })), ok = xs.filter((x) => good(x.tier)).map((x) => x.zhi), flat = xs.filter((x) => x.tier === '平').map((x) => x.zhi);
  const open = !office(d) ? `那天${wk(d)}，民政局多半不开` : /[六日]/.test(wk(d)) ? `那天${wk(d)}，大陆调休上班，去以前先问当地民政局开不开` : '';
  const say = ok.length === 12 ? '按书看是好日子' : ok.length ? `按书看，女方属${animals(ok)}的是好日子` : flat.length ? `按书看不算好日子，女方属${animals(flat)}的可以考虑` : '按书看，对哪个生肖都算不上好日子';
  return `<p>想${md(d)}去领的：${[open, say].filter(Boolean).join('；')}。图这天好记的，照常去。</p>`;
};
function weddingMonth(t: MonthTopic, month: string, from: string | null, today: string, wed?: WedYear): Main {
  const cert = !!t.cert, she = cert ? '女方' : '新娘', w = weddingPick(month, from, cert), all = w.good?.length ?? 0, talk = w.date ? talkOf(month, w, MOON) : [], fit0 = (w.good ?? []).filter((z) => !talk.includes(z)), top = fit0.filter((z) => eventMonth(month, 'jiaqu', { bride: z }).days.find((d) => d.date === w.date)!.zonghe!.tier === '上吉'), fit = top.length ? top : fit0; // 描述里只点当天「上吉」的（第十三轮盲审：属鼠那天只是次吉）
  // 手机上先选生肖、再看八部书：这一栏拆出来排在生肖表后面（第九轮盲审：原来要翻两屏才到）
  const card = weddingCard(month, from, today, undefined, cert, false, true), cut = /^([\s\S]*?)(<div class="qian">[\s\S]*)(<p><a class="btn"[\s\S]*)$/.exec(card);
  return {
    ans: cut ? cut[1] + cut[3] : card,
    mid: `${zoo(t, month, from, wed)}\n${cut ? `<section class="card bk">${cut[2]}</section>` : ''}\n`,
    html: `${cert ? '<section class="card"><p>领证是登记手续，古书没有，这里参考「婚嫁」看，只列大陆的工作日，当天哪个钟点去都行。在外地、海外领的，先看当地哪天办公。日子已经约好的，照常去领。' + `</p>${niceDay(month)}</section>` + chongCard : ''}${guaCard(monthAt(month, from, cert).w.date)}`,
    few: '上吉、次吉、平、凶怎么分',
    card: w.date && cardPath(w.date, undefined, cert ? 'lingzheng' : 'jiaqu'), // 结婚、领证的等级看生肖，小图只写日子
    title: w.date ? `${day(w.date)}${all ? `合适的${she}生肖最多，共 ${all} 个` : '可以考虑'}` : `按${she}生肖看`,
    desc: w.date ? `${ym(month)}${t.name}，${all ? `${day(w.date)}合适的${she}生肖最多${fit.length ? `，属${animals(fit)}的最好` : ''}` : `相对好的是${day(w.date)}${fit.length ? `，${she}属${animals(fit)}的最合适` : ''}`}。选上生肖，看这个月哪天对你最好、为什么，免费。` : `${ym(month)}适合${t.name}的日子要按${she}生肖看，选上生肖就告诉你最近哪天好，免费。`,
  };
}
/** 结婚：打开先有日期，再选两人生肖（第十轮获客调研 5）。一个月要比十二个生肖，约一秒，这页只算两个月，往后的在「按月看」。 */
export function weddingPage(today: string, wed?: WedYear): Rendered {
  const win = monthWindow(today), [m0] = win, t = MONTH_TOPICS[0], at = weddingAt(m0, today, false).m, m1 = nextMonth(at); // 这个月剩下的日子不行、头一张已换到往后那个月的，第二张接着往后，两张不同一天
  const sibs = EVENT_GROUPS.find((g) => g.label !== '常用' && g.ids.includes('jiaqu'))!;
  const more = (m: string) => `<p><a class="ml" href="${BASE}/jiaqu/${m}">${ym(m)}，十二个生肖各看哪天 ›</a></p></section>`;
  const body = `${hero('结婚，哪天好', `选好两人生肖，再看哪天合适。${nw(`只去领证的，看<a href="${BASE}/lingzheng">领证的日子 ›</a>`)}`, [HOME, ['结婚']], fixed())}<div class="in two">
${weddingCard(m0, today, today, `${ym(m0)}先看这天`).replace(/<\/section>$/, more(at))}
<div class="rt">${quiet(weddingCard(m1, null, today, `${ym(m1)}先看这天`, false, true)).replace(/<\/section>$/, more(m1))}
${chongCard}
${guaCard(weddingPick(m1, null).date)}
<section class="plain"><h2>怎么挑出来的</h2><p>${BOOKS_N}择日书，每一天都合起来看：说宜的越多、说忌的越少，等级越高；《剋择讲义》专查忌日。</p><p>${WED_HOW}</p><p><a class="ml" href="/huangli/#method">方法与依据 ›</a></p></section></div>
</div>
<div class="in">
${wed ? wedYearCard(t, win, wed, today) : `<section class="plain"><h2>按月看结婚吉日</h2>${monthGrid(t.slug, win)}<p><a class="ml" href="${BASE}/lingzheng">只是去领证的，看领证的日子 ›</a></p></section>`}
${togetherCard('jiaqu')}
${ctaCard(pickUrl('jiaqu'), '打开黄历，挑结婚的日子', 'jiaqu')}
<section class="plain"><h2>${sibs.label}类的其他事</h2>${chips(sibs.ids.filter((x) => x !== 'jiaqu' && !HIDDEN_EVENTS.includes(x)).map((x) => [showLabel(EVENT_LIST.find((e) => e.id === x)!.label), `${BASE}/${x}`]))}<p><a class="ml" href="${BASE}/">全部 117 件事 ›</a></p></section>
</div>`;
  return { body, meta: { title: '结婚吉日怎么挑：按两人生肖看好日子｜问卦•黄历', desc: `结婚挑日子：先看这个月和下个月哪天合适的生肖最多，再选两人生肖看每月最好的一天，免费。${BOOKS_N}择日书一起看，那天每部书怎么说都写明。`, canon: `${BASE}/jiaqu` } };
}

export const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** 下一个春节（这年正月过完以前仍算这一年）：正月初一到正月最后一天。 */
export function springOf(today: string): { from: string; to: string; year: number } {
  for (let y = Number(today.slice(0, 4)); ; y++) {
    let d = `${y}-01-20`;
    while (dayFacts(d).lunarMonth !== 1) d = plus(d, 1);
    const from = d;
    while (dayFacts(plus(d, 1)).lunarMonth === 1) d = plus(d, 1);
    if (d >= today) return { from, to: d, year: y };
  }
}
/** 一段日子里最好的一天（跨公历月）；先后和选日子同一个排序。 */
function bestIn(ev: EventId, from: string, to: string): AlmanacJudgedData | undefined {
  const out: AlmanacJudgedData[] = [];
  for (let m = from.slice(0, 7); m <= to.slice(0, 7); m = nextMonth(m)) {
    if (teaserOf(m, ev, undefined, null, undefined, undefined, false, undefined, undefined, 'month').best) out.push(...eventMonth(m, ev).days.filter((d) => isGood(d) && !noHourDay(d) && d.date >= from && d.date <= to));
  }
  return out.sort(compareZonghe)[0];
}
const seasonDay = (h: string, ev: EventId, j: AlmanacJudgedData | undefined, none: string, today: string) => (j ? dayCard(ev, j, h, `${pickUrl(ev, j.date.slice(0, 7))}&d=${j.date}`, today) : `<section class="card ans"><h2 class="lab">${h}</h2><p>${none}</p></section>`);

const KAIYE = MONTH_TOPICS.find((t) => t.ev === 'kaiye')!;
/** 照习俗的几天，择日书另看是什么：只在上面说一句，不在每行挂「大凶」（2026-12-30 盲审：刚说不用另挑，又一排大凶）。 */
const folkTiers = (ts: string[]) => (ts.some((t) => /凶/.test(t)) ? `单按择日书看，${ts.length === 1 ? '这天' : ts.every((t) => /凶/.test(t)) ? `这${ts.length === 2 ? '两' : '几'}天都` : `这${ts.length === 2 ? '两' : '几'}天有的`}算不上好日子；照习俗办的不用理会。` : '');
/** 习俗定的日子一行一天：写几点好（r18-5、r33-3、D-0039）。 */
/** 初四到初八逐天的等级照实说（第二十五轮盲审：只写「算不上好日子」，像报喜不报忧）；等级说的是开业开张。 */
const openTiers = (rs: { n: string; t: ZongTier }[]) => (rs.some((r) => /凶/.test(r.t)) ? `单按择日书看：${[...new Set(rs.map((r) => r.t))].map((t) => `${rs.filter((r) => r.t === t).map((r) => r.n).join('、')}是「${t}」`).join('，')}。老店照习俗开门的不用理会，新店头一次开张另挑一天。` : '');
/** 点进去按手机所在地算：回国扫墓的照这页（第三十轮盲审 m26）。 */
const HERE = '<p class="note abo">在国内办的，照这里的钟点；点进去看到的，按你手机所在的地方算。</p>';
const fixedRow = (ev: EventId, d: string, name: string, sub = '') => `<li><a href="${pickUrl(ev, d.slice(0, 7))}&d=${d}"><b class="lab">${name}</b><span class="yd">${day(d)}<small class="hrs">${openAt(todayZiliao(d).hours, judged(ev, d).cautions, ev).replace(/^挑/, '').replace(/[上下]午 [\d–]+ 点|[^、]+ [\d–]+ 点/g, nw)}</small>${sub && `<small>${sub}</small>`}</span><i aria-hidden="true">›</i></a></li>`;
/** 婚嫁另查什么，结婚、领证各页同一段（第十五轮盲审：方法里独缺婚嫁）。 */
export const WED_HOW = '结婚还要看两位新人的生肖。跟其中一位相冲、相刑（鼠和兔；虎、蛇、猴；牛、狗、羊）的日子不推荐，相害、冲太岁的会写出来，不降等级。《玉匣记》的行嫁月表说这个月出嫁对新人或长辈不利的，降一等（月份按节气算）；逢新娘的当梁日、勾绞日，算忌。《剋择讲义》里的「本命三杀」这类忌，两人谁逢上都降一等；填了出生年，还会查两人各自忌哪天。几点接亲，也看两人的生肖。';
/** 往后两个月里的小年：北方腊月廿三、南方廿四。 */
export const xiaonianOf = (today: string) => Array.from({ length: 61 }, (_, i) => plus(today, i)).flatMap((d) => { const m = /腊月廿([三四])$/.exec(dayFacts(d).lunarLabel); return m ? [{ d, n: m[1] === '三' ? '北方小年' : '南方小年' }] : []; });
/** 祭灶页最上面：小年是定的日子，先说照常祭，再给钟点。往后两个月里没有小年的不写。 */
export function jizaoCard(today: string): string {
  const days = xiaonianOf(today);
  return days.length ? `<section class="card list ans"><h2>小年祭灶，照习俗来</h2><p>北方多在腊月廿三，南方多在廿四，日子是习俗定的，不用另挑。习惯傍晚以后送的照旧，想挑钟点的看下面。${folkTiers(days.map(({ d }) => oftenOf(d, 1, [{ e: 'jizao' }]).days[0].tiers[0].tier))}</p><ul class="rows">${days.map(({ d, n }) => fixedRow('jizao', d, n)).join('')}</ul>${HERE}</section>` : '';
}

/** 祭祀页最上面：过年拜神的三天是定的，先说照习俗拜，再给钟点（第十八轮盲审 z10）。离得还远的不摆。 */
export function chuxiCard(today: string): string {
  const g = guonian(today), tian = plus(g.spring, 8), rows = ([[xiaonianOf(plus(g.eve, -12)).find((x) => x.n === '南方小年')?.d ?? '', '腊月廿四', '闽南、潮汕送神'], [g.eve, '除夕'], [g.spring, '大年初一'], [plus(g.spring, 3), '正月初四', '闽南、潮汕接神'], [plus(g.spring, 4), '正月初五', '商家迎财神'], [tian, '拜天公', '正月初九']] as const).filter(([d]) => d >= today);
  return (Date.parse(g.eve) - Date.parse(today)) / 864e5 > 70 || !rows.length ? '' : `<section class="card list ans"><h2>过年拜神，照习俗来</h2><p>日子是习俗定的，不用另挑；往年几点拜还几点拜，想挑钟点的看下面。${tian >= today ? `拜天公多在初八（${md(plus(tian, -1))}）夜里 11 点到初九凌晨 1 点摆供，夜里拜的不用改到白天。` : ''}${folkTiers(rows.map(([d]) => tierOf(judged('jisi', d))))}</p><ul class="rows">${rows.map(([d, n, sub]) => fixedRow('jisi', d, n, sub)).join('')}</ul>${HERE}</section>`;
}
/** 扫墓页最上面：清明那天照去，写钟点；前后十天里书上也合适的一起列（第十五轮盲审：来看的多半想知道清明）。离得还远的不摆。 */
/** 清明立碑、修坟：清明那天的钟点也给（第三十轮盲审 m26）。 */
export const qingRow = (ev: EventId, today: string, q: string) => ((Date.parse(q) - Date.parse(today)) / 864e5 > 130 ? '' : `<section class="card list ans"><h2>清明那天${ev === 'libei' ? '立碑、修坟' : '修坟'}，照习俗去</h2><p>不用另挑，想挑钟点的看这里；上坟祭拜，看<a href="/huangli/zeri/saomu">扫墓祭墓</a>。${folkTiers([tierOf(judged(ev, q))])}</p><ul class="rows">${fixedRow(ev, q, '清明')}</ul>${HERE}</section>`);
export function qingCard(today: string, q: string): string {
  if ((Date.parse(q) - Date.parse(today)) / 864e5 > 130) return '';
  const near = [...new Set([plus(q, -10).slice(0, 7), plus(q, 10).slice(0, 7)])].flatMap((m) => eventMonth(m, 'saomu').days).filter((d) => d.date >= today && d.date !== q && d.date >= plus(q, -10) && d.date <= plus(q, 10) && isGood(d) && !noHourDay(d) && !sujiNames(d.cautions).length).sort(compareZonghe).slice(0, 3).sort((a, b) => (a.date < b.date ? -1 : 1));
  return `<section class="card list ans"><h2>清明扫墓，照习俗去</h2><p>清明那天不用另挑，早去晚去都行，想挑钟点的看下面。${/凶/.test(tierOf(judged('saomu', q))) ? `单按择日书看，这天是「${tierOf(judged('saomu', q))}」，照习俗去的不用理会。` : ''}${((ds) => (ds.length ? `${ds.every((d) => d < q) ? '前面的' : '前后的'}${ds.every((d) => /[六日]/.test(wk(d))) ? '周末' : '假期'}${ds.map((d) => nw(md(d))).join('、')}去也行。` : ''))([-3, -2, -1, 1, 2, 3].map((n) => plus(q, n)).filter((d) => d >= today && ((h) => !!h && !h.work && /清明/.test(h.name))(publishedHoliday(d, 'cn'))))}${near.length ? `清明那几天去不了，或者怕人多的，可以${near.length === 1 ? `${md(near[0].date)}去` : '在下面这几天去'}，书上也说合适。` : '那天去不了的，前后几天方便就去；书上没有另说哪天更好。'}</p><ul class="rows">${fixedRow('saomu', q, '清明')}${near.map((d) => dayRow(d.date < q ? '清明前' : '清明后', `${pickUrl('saomu', d.date.slice(0, 7))}&d=${d.date}`, { date: d.date, tier: tierOf(d) }, [lateSay(d, 'saomu') ?? '', fuDuan('saomu', d) ? '逢伏断日，不影响等级' : ''])).join('')}</ul></section>`;
}
/** 自家开坟的：破土要在下葬以前，给一对先后接得上的日子（第十五轮盲审：两页各给一天，破土反在安葬后）。 */
export function graveSay(ev: EventId, date: string, today: string): string {
  if (!/^(pochou|anzang)$/.test(ev)) return '';
  const ds = (e: EventId, ok: RegExp) => monthWindow(today).slice(0, 5).flatMap((m) => eventMonth(m, e).days).filter((d) => d.date >= today && isGood(d) && ok.test(tierOf(d)) && !noHourDay(d));
  const p = ds('pochou', /吉|平/)[0], a = p && ds('anzang', /吉/).find((d) => d.date >= p.date);
  if (!p || !a || (ev === 'anzang' && p.date < date)) return '';
  return `${ev === 'anzang' ? `墓园的穴位、骨灰格位不用破土。自家开坟的要先破土，${p.date.slice(0, 7) > date.slice(0, 7) ? `${Number(date.slice(5, 7))}月没有合适的破土日，` : ''}` : ''}可以${nw(`${md(p.date)}（${[tierOf(p), ...marksOf('pochou', p.date)].join('，')}）破土`)}、${nw(`${md(a.date)}（${[tierOf(a), ...marksOf('anzang', a.date)].join('，')}）安葬`)}；等不到那时候的，请师傅或墓园定`;
}
/** 要去店里办的事，好钟点太早、太晚：另给一天白天有钟点、一样好的（第十五轮盲审：理发给了 7–9 点）。 */
const OUTDOOR = /^(dongtu|xiuzao|shangliang|gaiwu|pingji|zhuqiang|jiama|dingsang|shuzhu|kaigou|chuanjing|xiuqiao|chaiwu)$/;
export function shopSay(ev: EventId, j: AlmanacJudgedData): string {
  const out = OUTDOOR.test(ev), open = (d: AlmanacJudgedData) => (out ? ((x) => !x || [...x.matchAll(/(\d+)–(\d+)/g)].some(([, a, b]) => +b > 6 && +a < 18))(lateSay(d, ev)) /* 架梁立柱要天亮着做（第三十轮盲审 m22） */ : shopOpen(d, ev));
  if (!out && !/^(titou|titai|xiezhen|shoucai|chuxing)$/.test(ev) || open(j)) return '';
  const d = monthWindow(j.date).slice(0, ev === 'shoucai' ? 3 : 2).flatMap((m) => eventMonth(m, ev).days).find((x) => x.date > j.date && TIERS.indexOf(tierOf(x)) <= TIERS.indexOf(tierOf(j)) && isGood(x) && !noHourDay(x) && open(x) && !sujiNames(x.cautions).length && (ev !== 'shoucai' || office(x.date)));
  return d ? `${out ? '天黑了不好施工的' : ev === 'chuxing' ? '这个钟点赶不上的' : ev === 'shoucai' ? '这个钟点对方没上班的' : '这个钟点店没开的'}，用<a class="ml il" href="${pickUrl(ev, d.date.slice(0, 7))}&d=${d.date}">${day(d.date).replace(/）$/, `，${tierOf(d) === tierOf(j) ? '也是' : ''}${tierOf(d)}）`)}</a>` : '';
}
const eachDay = (a: string, b: string) => Array.from({ length: (Date.parse(b) - Date.parse(a)) / 864e5 + 1 }, (_, i) => plus(a, i));
/** 假期里返程的：初四到初八逐天写几点出门好（第十六轮盲审：推的三天都在假期以后）。 */
const backCard = (from: string, today: string) => { const ds = [3, 4, 5, 6, 7].map((n) => plus(from, n)).filter((d) => d >= today); return ds.length ? `<section class="card list"><h2>初四到初八返程，照票走</h2><p>赶着上班的不用等好日子，挑个好时辰出门就行。${ds.some((d) => isGood(judged('chuxing', d))) ? '' : `单按择日书看，${ds.length > 1 ? '这几天都' : '这天'}算不上好日子。`}</p><ul class="rows">${ds.map((d) => fixedRow('chuxing', d, dayFacts(d).lunarLabel.slice(-2), banSay(d))).join('')}</ul></section>` : ''; };
export function seasonPage(id: SeasonId, today: string): Rendered {
  const s = springOf(today), start = today > s.from ? today : s.from;
  const tail = (ev: EventId, slug: string, name: string) => `<div class="in">
${ctaCard(pickUrl(ev, start.slice(0, 7)), '打开黄历，看几点合适', ev)}
<section class="plain"><h2>按月看${name}吉日</h2>${monthGrid(slug, monthWindow(today))}<p><a class="ml" href="${BASE}/${slug}">${name}，全部的好日子 ›</a></p><p><a class="ml" href="${BASE}/">全部 117 件事 ›</a></p></section></div>`;
  const alsoRow = (lab: string, ev: EventId, x: AlmanacJudgedData) => `<section class="card list"><ul class="rows">${dayRow(lab, `${pickUrl(ev, x.date.slice(0, 7))}&d=${x.date}`, { date: x.date, tier: tierOf(x) }, [lateSay(x, ev) ?? '', banSay(x.date)])}</ul>${qingNote(ev, x)}</section>`;
  if (id === 'kaigong') {
    const j = bestIn('kaiye', start, s.to);
    const later = !j || !good(tierOf(j)) ? nearestGood('kaiye', plus(s.to, 1)) : undefined;
    const rows = [3, 4, 5, 6, 7].map((n) => plus(s.from, n)).filter((d) => d >= today).map((d) => {
      const h = publishedHoliday(d, 'cn');
      const t = oftenOf(d, 1, [{ e: 'kaiye' }]).days[0].tiers[0];
      return { d, n: dayFacts(d).lunarLabel.slice(-2), t: t.none ? '平' as ZongTier : t.tier, h: h && !h.work ? '大陆放假' : '' };
    });
    return {
      body: `${hero(`${s.year}年开工吉日`, '年后哪天开门、几点开门好。', [HOME, [`${s.year}年开工吉日`]])}<div class="in two">
<div>${rows.length ? `<section class="card list ans"><h2>初四到初八开工，照习俗来</h2>
<p>民间正月初四到初八开工开市，日子是习俗定的，不用另挑。公司、店里定了哪天就哪天，挑个好时辰开门。${rows.length && rows.every((r) => r.h) ? '<span class="cnh">这几天大陆都还放假。</span>' : ''}${openTiers(rows)}</p>
<ul class="rows">${rows.map((r) => fixedRow('kaiye', r.d, r.n, rows.every((x) => x.h) ? '' : r.h)).join('')}</ul></section>` : ''}
${(rows.length ? quiet : String)(seasonDay(j && !good(tierOf(j)) ? '<span class="nw">不照习俗、想另挑日子的，</span>正月里相对好的一天' : '<span class="nw">不照习俗、想另挑日子的，</span>正月里最好的一天', 'kaiye', j, '正月里没有合适的日子。照习俗那几天开门就行。', rows.length ? '' : today))}
${later ? alsoRow('出了正月', 'kaiye', later) : ''}</div>
<div class="rt">${yearCard(KAIYE, today, {}, s.year, '开工')}
<section class="card"><h2>这里的「开工」指什么</h2><p>年后上班、店铺开门，古书叫「开市」，按「开业」这件事看。装修开工看<a href="${BASE}/zhuangxiu">室内装修</a>，工地破土看<a href="${BASE}/dongtu">破土动工</a>。</p></section></div>
</div>
${tail('kaiye', 'kaiye', '开业')}`,
      meta: { title: `${s.year}年开工吉日：${rows.length ? '初四到初八几点开门，' : ''}全年哪天开业好｜问卦•黄历`, desc: `${s.year}年春节后哪天开工好？${rows.length ? '初四到初八照习俗开门，逐天写明几点好。' : ''}${j ? `另挑日子的，正月里${good(tierOf(j)) ? '最好' : '相对好'}的是${day(j.date)}，${good(tierOf(j)) ? tierOf(j) : '算「平」'}。` : ''}全年十二个月哪天开业好，也列在一张表里。`, canon: `${BASE}/kaigong` },
    };
  }
  const eve = plus(s.from, -1);
  // 年前、年后各一天，先取选日子春节那个月给的（r07-3 同一天）；那边没有的再往前后找
  const sp = today <= eve ? teaserOf(s.from.slice(0, 7), 'chuxing', undefined, today.slice(0, 7) === s.from.slice(0, 7) ? today : null, undefined, undefined, false, undefined, undefined, 'month').spring : undefined;
  const pick = (d: { date: string } | null | undefined) => (d ? judged('chuxing', d.date) : undefined);
  const before = today <= eve ? pick(sp?.before) ?? bestIn('chuxing', today > plus(s.from, -30) ? today : plus(s.from, -30), eve) : undefined;
  // 年前只给除夕的，另列一个早几天的（第十四轮盲审：从多伦多除夕起飞，到家已是初一）
  const from0 = today > plus(s.from, -15) ? today : plus(s.from, -15), earlier = before?.date === eve ? monthWindow(from0).slice(0, 2).flatMap((m) => eventMonth(m, 'chuxing').days).filter((d) => d.date >= from0 && d.date < plus(eve, -1) && isGood(d) && !noHourDay(d)).sort(compareZonghe)[0] : undefined;
  const after = pick(sp?.after) ?? bestIn('chuxing', start, s.to);
  const soon = after && nearestGood('chuxing', today > plus(s.from, 3) ? today : plus(s.from, 3)); // 大家初七初八就返程：更早也合适的一起列（r33c-2）
  // 年后那天正好是元宵的，把过完节最近的好日子也给出来（第十四轮盲审）
  const xiao = after && dayFacts(after.date).lunarLabel.endsWith('正月十五') ? nearestGood('chuxing', plus(after.date, 1)) : undefined;
  const back = `${backCard(s.from, today)}
${seasonDay('年后出门、返程', 'chuxing', after, '正月里没有合适的日子。行程定了照常走，挑个好时辰出门。', today)}
${soon && soon.date < after!.date ? alsoRow('年后最早', 'chuxing', soon) : ''}${xiao ? `${alsoRow('过完元宵', 'chuxing', xiao)}` : ''}`;
  return {
    body: `${hero(`${s.year}年过年哪天出行`, '年前回家、年后返程，各挑了一天。', [HOME, ['过年哪天出行']])}<div class="in two">
${today <= eve ? `<div>${seasonDay('年前回家', 'chuxing', before, '年前一个月没有合适的日子。行程定了照常走，挑个好时辰出门。', today).replace('除夕那天，赶着回家的选这天。', `这天是除夕，国内赶着回家的还来得及。从海外飞回来常要跨一天，想赶年夜饭的，<span class="nw">${md(plus(eve, -1))}</span>就得走，从美国、加拿大直飞的要上午走；转机的再早一天。`)}
${earlier ? `<section class="card list"><h2>想早点走的</h2><ul class="rows">${[earlier, ...[-2, -1].map((n) => judged('chuxing', plus(eve, n))).filter((d) => d.date >= today)].map((d) => dayRow(d === earlier ? '早些走' : dayFacts(d.date).lunarLabel.replace(/^农历/, ''), `${pickUrl('chuxing', d.date.slice(0, 7))}&d=${d.date}`, { date: d.date, tier: tierOf(d) }, [lateSay(d, 'chuxing') ?? '', banSay(d.date), /凶/.test(tierOf(d)) ? '票定了的照常走' : ''])).join('')}</ul>${((a, b) => (a <= b && !eachDay(a, b).some((d) => isGood(judged('chuxing', d))) ? `<p class="note">${md(a)}到${md(b)}没有合适的。</p>` : ''))(plus(earlier.date, 1), plus(eve, -3))}</section>` : ''}</div>
<div class="rt">${back}</div>` : `<div>${back}</div>`}
<section class="plain"><h2>票已经买好了，那天不好怎么办</h2><p>照常走，不用改签。古书说的「出行」是古时出远门，如今坐车、坐飞机，看好天气和时间就行；想图个吉利，挑当天的好时辰出门。</p>
<p><a class="ml" href="${pickUrl('chuxing', start.slice(0, 7))}">选上出发那天，看几点好 ›</a></p></section>
</div>
${tail('chuxing', 'chuxing', '出行')}`,
    meta: { title: `${s.year}年过年哪天出行好：年前回家、年后返程各一天｜问卦•黄历`, desc: `${s.year}年春节出行：${before ? `年前${md(before.date)}${wk(before.date)}，${tierOf(before)}` : ''}${before && after ? '；' : ''}${after ? `年后${md(after.date)}${wk(after.date)}，${tierOf(after)}` : ''}。${BOOKS_N}择日书一起看，写明理由；行程定了的，看几点出门好。`, canon: `${BASE}/chunjie-chuxing`, go: pickUrl('chuxing', start.slice(0, 7)) },
  };
}
