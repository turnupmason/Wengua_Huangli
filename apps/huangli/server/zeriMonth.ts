/**
 * 按月看吉日（官网 /huangli/zeri/<事>/2027-05，第十轮获客调研第 3、5 条）：搜「2027 年 5 月搬家吉日」的人打开就有日期、星期、理由、冲谁。
 * 只给免费那一层（D-0038 第 2、4 条）：这个月最好的一天和它的依据、最近的周末；其余日子只说有几天。等级、先后都取现有函数，不另算。
 * 按北京时间、不看「我家」。另有两张应季页：开工（kaigong）、正月出行（chunjie-chuxing），年份取下一个春节。
 * 第十一轮：最好的一天、最近的好日子、几点能用，全取选日子免费预告那一份（teaserOf、yearCount、lateSay），点进 App 不变。
 */
import { BOOKS_N, ZODIAC, compareZonghe, isGood, noHourDay, sujiNames, tierOf, type AlmanacJudgedData, type EventId, type ZongTier } from '../src/domain/almanacShared';
import { workAlt, workSay } from '../src/domain/altDay';
import { chongZhi } from '../src/domain/calendarShare';
import { leadReason, qingDay, qingSay, rowWhy } from '../src/domain/decisive';
import { holidayOf, isOfficeDay } from '../src/domain/holidays';
import { publishedHoliday } from '../src/domain/holidayTables';
import { bannedHours, usableWindow } from '../src/domain/hourSay';
import { plainVotes, slotBook } from '../src/domain/plain';
import { yearEnd } from '../src/domain/nearBest';
import { rowCard, soonFirst } from '../src/domain/pickCard';
import { lateSay } from '../src/domain/rank';
import { hoursLine } from '../src/domain/share';
import { eventMonth, oftenOf, qingOther, teaserOf, yearCount } from './almanac';
import { todayZiliao } from './today-extra';
import { dayFacts } from './yuxiaji';
import { APP, BASE, LEGEND, ctaCard, esc, md, nextMonth, pickUrl, seal, wk, ym, type Meta } from './zeri';

/** as：选日子里叫什么（提车按「签约交易」看，同那边搜「提车」；r09-1、r27-4：原来另加一条出行，点进去就变样）；cert：只是去领证，只看工作日。 */
export type MonthTopic = { slug: string; name: string; ev: EventId; doing: string; as?: string; cert?: true };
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
export const topicUrl = (t: MonthTopic, m?: string, d?: string) => `${pickUrl(t.ev, m)}${d ? `&d=${d}` : ''}${t.cert ? '&lz=1' : ''}`;
const office = (d: string) => isOfficeDay(d, holidayOf(d, 'cn'));
export const SEASON = { kaigong: '开工吉日', 'chunjie-chuxing': '正月哪天出行' } as const;
export type SeasonId = keyof typeof SEASON;

/** 本月起往后 13 个月。 */
export const monthWindow = (today: string) => Array.from({ length: 12 }).reduce<string[]>((a) => [...a, nextMonth(a[a.length - 1])], [today.slice(0, 7)]);
const animals = (zs: string[]) => zs.map((z) => ZODIAC.find((x) => x.zhi === z)!.animal).join('、');
const day = (d: string) => `${md(d)}（${wk(d)}）`;
const nw = (s: string) => `<span class="nw">${s}</span>`;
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
export function nearestGood(ev: EventId, from: string, /** 页面已经算好的那个月，不重算 */ got?: (month: string) => ReturnType<typeof teaserOf> | undefined): (AlmanacJudgedData & { word: string }) | undefined {
  const near = yearCount(from.slice(0, 7), ev, undefined, from).near;
  if (!near) return undefined;
  const m = near.date.slice(0, 7);
  const t = near.tier === '平' ? undefined : got?.(m) ?? teaserOf(m, ev, undefined, from, undefined, undefined, false, undefined, undefined, 'month');
  const lead = leadOf<{ date: string; tier: ZongTier }>(ev, t);
  return { ...judged(ev, lead?.date ?? near.date), word: near.tier === '平' ? '可以考虑的日子' : lead && near.date < lead.date && near.tier !== lead.tier ? `${lead.tier}日子` : '好日子' };
}
/** 选日子先给上班日的几件（同 PickView 的 WORK_FIRST，tests/round11-W2.test.ts 核对两边一样）。 */
export const WORK_FIRST = new Set<EventId>(['kaoshi', 'qiyue', 'maifang', 'shangren']);
/** 最好的一天逢周末、放假时先给的那个上班日，和选日子头一句同一天（teaserOf、yearCount 的 office）；best 空着＝这个月没有合适的，看最近的好日子是不是上班日。网页按大陆的假日。 */
export function officeFirst(ev: EventId, month: string, from: string | null, best?: string): Off | undefined {
  if (!WORK_FIRST.has(ev) || (best && office(best))) return undefined;
  const now = best && teaserOf(month, ev, undefined, from, undefined, undefined, false, undefined, undefined, 'now', undefined, office).office;
  if (now) return now;
  const y = yearCount(month, ev, undefined, from, undefined, undefined, undefined, office);
  return best || (y.near && !office(y.near.date)) ? y.office : undefined;
}
type Off = { date: string; tier: ZongTier; /** 只有几点能用 */ late?: string };
/** 出门、签约这类等不了的，好日子还远：先给最近能办的那天，和选日子卡头一行同一天（G2）。 */
export function soonDay(ev: EventId, from: string | null, far?: { date: string }): string | undefined {
  const w = from ? yearCount(from.slice(0, 7), ev, undefined, from).wait : undefined;
  return soonFirst(ev, from ?? '', far, w) ? w!.date : undefined;
}
export const offHead = (d: string) => (/[六日]/.test(wk(d)) ? '周末也能办的，' : '放假也能办的，');
/** 等级后面接一句「只有 13–15 点能用」（r27-9、r33-1），和选日子同一句。 */
export const onlySay = (only: string | undefined) => (only ? `<span class="only">${esc(only)}</span>` : '');

/** 一句理由＋每部书怎么说（说可以几部、说不宜几部，写书名）。 */
function whyLines(j: AlmanacJudgedData): string[] {
  const z = j.zonghe!;
  const books = (xs: string[]) => [...new Set(xs.map((b) => slotBook(z, b)))].join('');
  const lead = leadReason(j) || [plainVotes(z), rowWhy(j)].filter(Boolean).join('；');
  return [
    `<p>${esc(lead.replace(/。$/, ''))}。</p>`,
    `<p class="books">${[z.yes.length && `说可以：${books(z.yes)}`, z.no.length && `说不宜：${books(z.no)}`].filter(Boolean).join('。')}。别的书这天没说到这件事。</p>`,
  ];
}
const chongLine = (j: Pick<AlmanacJudgedData, 'ganzhi' | 'lunarLabel'>) => { const a = animals([chongZhi(j.ganzhi)]); return `农历${j.lunarLabel}，冲${a}，${nw(`属${a}的人避开`)}`; };
/** 逢清明的，接一句介意的用哪天，和选日子同一句（第十轮 p34-N1、p34-5）。 */
export const qingNote = (ev: EventId, j: AlmanacJudgedData) => (qingDay(j) ? `<p class="note">${qingSay(qingOther(ev, j.date), j.date.slice(0, 4))}。</p>` : '');
function notes(ev: EventId, j: AlmanacJudgedData): string {
  const suji = qingDay(j) ? undefined : sujiNames(j.cautions)[0]?.replace(/（.*?）/g, '');
  const h = publishedHoliday(j.date, 'cn');
  return [
    suji && (ev === 'chuxing' && suji === '除夕' ? '除夕那天，赶着回家的选这天' /* 和 App 同一句（r33e-5） */ : `这天逢${suji}，民间有忌讳，介意的另挑`),
    h && !h.work && [`大陆这天放假（${h.name.replace(/，.*$/, '')}）`, workSay(WORK_FIRST.has(ev) ? undefined /* 上面已先给上班日 */ : workAlt(eventMonth(j.date.slice(0, 7), ev).days, j, ev, (d) => publishedHoliday(d, 'cn')))].filter(Boolean).join('，'),
  ].filter(Boolean).map((x) => `<p class="note">${esc(x as string)}。</p>`).join('') + qingNote(ev, j);
}
const laterLine = (t: MonthTopic, j: ReturnType<typeof nearestGood>, win: string[]) => {
  if (!j) return '<p>往后一年也没有特别合适的，到黄历里看相对好的几天。</p>';
  const m = j.date.slice(0, 7);
  const at = `${m.slice(0, 4)}年${day(j.date)}`;
  return `<p>往后最近的${j.word}：<span class="nw"><b class="d">${win.includes(m) && t.slug ? `<a href="${BASE}/${t.slug}/${m}">${at}</a>` : at}</b>${seal(tierOf(j))}</span>${onlySay(lateSay(j, t.ev))}</p>${qingNote(t.ev, j)}`;
};
/** 出行：春节前后要走的，另给年前、年后各一天（r07-3，和选日子、介绍页首屏同一天）。 */
export const springLine = (sp: Picked['spring']) => ([['年前回家', sp?.before], ['年后返程', sp?.after]] as const).flatMap(([k, d]) => (d ? [`<p>${k}最好的一天：<span class="nw"><b class="d">${day(d.date)}</b>${seal(d.tier)}</span>${onlySay(lateSay(judged('chuxing', d.date), 'chuxing'))}</p>`] : [])).join('');
/** 离春节不到三个月时带上。 */
const springAhead = (month: string) => { const s = springOf(`${month}-01`).from.slice(0, 7); return s > month && s <= nextMonth(nextMonth(nextMonth(month))) ? springLine(teaserOf(s, 'chuxing', undefined, null, undefined, undefined, false, undefined, undefined, 'month').spring) : ''; };
/** 出行没有好日子的月份：往后最近的，再加年前、年后各一天（和 App 结论卡同序；第一行前头还有次一等的，写「上吉日子」，不说「最近的好日子」）。 */
export const aheadLines = (ev: EventId, month: string, line: string) => line + (ev === 'chuxing' ? springAhead(month) : '');
/** 月份按钮：一行三个、一样宽（r33-10）。 */
export const monthGrid = (slug: string, win: string[], now?: string) => `<ul class="links months">${win.map((m) => `<li>${m === now ? `<span aria-current="page">${ym(m)}</span>` : `<a href="${BASE}/${slug}/${m}">${ym(m)}</a>`}</li>`).join('')}</ul>`;
/** 全年一览（r33-4；known：按事页已经算好的那几个月，不重算）：每个月最好的一天，一屏截得下，好转发；年底看的是明年。 */
export function yearCard(t: MonthTopic, today: string, known: Record<string, Parameters<typeof pickMonth>[3]> = {}, year = Number(today.slice(0, 4)) + (today.slice(5, 7) >= '10' ? 1 : 0), n = ''): string {
  const rows = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`).filter((m) => m >= today.slice(0, 7)).map((m) => {
    const p = pickMonth(t, m, m === today.slice(0, 7) ? today : null, known[m]);
    const j = p.best;
    const tag = j && [lateSay(j, t.ev), sujiNames(j.cautions)[0]?.replace(/（.*?）/g, '')].filter(Boolean).join('，');
    return { good: p.top, html: `<li><a href="${BASE}/${t.slug}/${m}"><b>${Number(m.slice(5))}月</b>${j ? `<span class="yd${p.top ? '' : ' flat'}">${day(j.date)}${tag ? `<small>${esc(tag)}</small>` : ''}</span>${seal(tierOf(j))}` : '<span class="yd flat">没有</span>'}</a></li>` };
  });
  const none = rows.filter((r) => !r.good).length;
  return `<section class="card year" id="year"><h2>${year}年${t.name}吉日，全年一览</h2>
<p>每个月写最好的一天。${none ? `有 ${none} 个月没有上吉、次吉，写的是可以考虑的「平」。` : ''}</p>
<ul class="ylist">${rows.map((r) => r.html).join('')}</ul>
<p><a href="${topicUrl(t)}&year=1${n && `&n=${encodeURIComponent(n)}`}">存成一张长图 ›</a></p>
<p class="src">问卦•黄历，${BOOKS_N}择日古书合看，按北京时间。wengualabs.com/huangli</p></section>`;
}

export type Rendered = { body: string; meta: Meta };
export function monthPage(t: MonthTopic, month: string, today: string): Rendered {
  const win = monthWindow(today);
  const from = month === today.slice(0, 7) ? today : null;
  const main = t.ev === 'jiaqu' ? weddingMonth(t, month, from) : plainMonth(t, month, from, win);
  const i = win.indexOf(month);
  const link = (m: string, s: string) => `<a href="${BASE}/${t.slug}/${m}">${s}</a>`;
  const parent = `${BASE}/${t.slug}`;
  const body = `<nav class="crumb" aria-label="位置"><a href="/huangli/">问卦•黄历</a> › <a href="${BASE}/">按事看吉日</a> › ${monthOnly(t) ? '' : `<a href="${parent}">${t.name}</a> › `}<span>${ym(month)}</span></nav>
<h1>${ym(month)}${t.name}吉日<span class="sub">哪天好，为什么好</span></h1>
${LEGEND}
${main.html}
<nav class="pager" aria-label="上个月、下个月">${i > 0 ? link(win[i - 1], `‹ ${ym(win[i - 1])}`) : '<span></span>'}${i < win.length - 1 ? link(win[i + 1], `${ym(win[i + 1])} ›`) : '<span></span>'}</nav>
<section class="plain"><h2>${main.few}</h2>
<p>别处常常一个月列十几天。这里${BOOKS_N}择日古书一起看，有书说忌的不算好日子，最多标「平」；几部书说法不一，也照实写出来。所以日子少，但每一天都说得出理由。</p>
<p>按北京时间算，没有看你家的情况。人在海外，几点能办要按当地钟点看；填上家人出生年，同一天的等级也可能不同。<a class="nw" href="/huangli/#method">等级怎么定 ›</a></p></section>
${ctaCard(topicUrl(t, month), t.as ? `打开黄历，按「${t.as}」看` : `打开黄历，挑${t.name}的日子`)}
<section class="plain"><h2>换个月看${t.name}</h2>${monthGrid(t.slug, win, month)}${monthOnly(t) || t.ev === 'jiaqu' ? '' : `<p><a href="${parent}#year">全年一览，一次看完 ›</a></p>`}</section>
<section class="plain"><h2>${ym(month)}办别的事</h2><ul class="links">${MONTH_TOPICS.filter((x) => x !== t).map((x) => `<li><a href="${BASE}/${x.slug}/${month}">${x.name}</a></li>`).join('')}</ul><p><a href="${BASE}/">全部事情 ›</a></p></section>`;
  return { body, meta: { title: `${ym(month)}${t.name}吉日：${main.title} · 问卦•黄历`, desc: main.desc, canon: `${BASE}/${t.slug}/${month}` } };
}

const offLine = (t: MonthTopic, d: Off, month: string) => `<p>要上班日办的，最近的是：<span class="nw"><b class="d"><a href="${topicUrl(t, d.date.slice(0, 7), d.date)}">${d.date.slice(0, 4) === month.slice(0, 4) ? '' : `${d.date.slice(0, 4)}年`}${day(d.date)}</a></b>${seal(d.tier)}</span>${onlySay(d.late ?? '')}</p>`;
type Main = { html: string; few: string; title: string; desc: string };
function plainMonth(t: MonthTopic, month: string, from: string | null, win: string[]): Main {
  const p = pickMonth(t, month, from);
  const later = p.top ? undefined : nearestGood(t.ev, `${nextMonth(month)}-01`);
  const soon = soonDay(t.ev, p.top ? null : from, later);
  const j = soon ? judged(t.ev, soon) : p.lead ?? p.best;
  const rest = from ? '（今天起）' : '';
  const go = t.as && j ? oftenOf(j.date, 1, [{ e: 'chuxing' }]).days[0].tiers[0] : undefined;
  const two = t.as ? `<p class="note">古书里没有提车，照签单付款看，就是选日子里的「${t.as}」。${go ? `当天要开远路的：这天出远门是「${go.none ? '平' : go.tier}」${/凶/.test(go.tier) ? '，远路改天再开' : ''}。` : ''}</p>` : '';
  const off = officeFirst(t.ev, month, from, j?.date);
  if (!j) {
    const l = later && good(tierOf(later)) ? `，最近的${later.word}是${later.date.slice(0, 4)}年${md(later.date)}` : '';
    return {
      html: `<section class="card"><h2>这个月${rest}没有合适的日子</h2>${aheadLines(t.ev, month, laterLine(t, later, win))}${off ? offLine(t, off, month) : ''}<p>非得这个月办，到黄历里看哪天忌讳轻一点、几点能办。</p>${two}<p class="more"><a href="${pickUrl(t.ev, month)}">看${ym(month)}每天的等级 ›</a></p></section>`,
      few: '为什么一天都没有', title: '这个月没有合适的，看最近哪天好', desc: `${ym(month)}没有适合${t.doing}的日子${l}。${BOOKS_N}择日古书一起看，有书说忌的不列，每一天都写明理由。`,
    };
  }
  const tier = tierOf(j);
  const only = lateSay(j, t.ev);
  const mon = `${Number(month.slice(5))}月`;
  const spring = p.spring?.before && p.spring.after ? (j.date === p.spring.before.date ? '年前' : j.date === p.spring.after.date ? '年后' : '') : '';
  const early = `${p.lead ? afterYear(p.spring, j.date) : ''}最早`;
  const head = soon ? '最近能办的一天' : p.lead ? `${off ? offHead(j.date) : ''}${mon}${early}的${tier}日子` : `${off ? `${offHead(j.date)}${mon}` : spring}${good(tier) ? '最好' : '相对好'}的一天`;
  const main = `<section class="card"><h2>${head}<small>${rest}</small></h2>
<p class="best"><span class="nw"><b class="d big">${day(j.date)}</b>${seal(tier)}</span>${onlySay(only)}</p>
<p>${chongLine(j)}。</p>
${whyLines(j).join('\n')}${notes(t.ev, j)}${two}${springLine(p.spring)}
<p class="more"><a href="${topicUrl(t, month, j.date)}">看这天每部书的原话 ›</a></p></section>
`;
  const offCard = off ? `<section class="card"><h2>要上班日办的，最${off.date.startsWith(month) ? '好' : '近'}的一天</h2><p class="best"><span class="nw"><b class="d big">${off.date.startsWith(month) ? '' : `${off.date.slice(0, 4)}年`}${day(off.date)}</b>${seal(off.tier)}</span>${onlySay(off.late ?? '')}</p><p class="more"><a href="${topicUrl(t, off.date.slice(0, 7), off.date)}">看${md(off.date)}这天为什么 ›</a></p></section>
` : '';
  const all = `<section class="card"><h2>${p.top ? `这个月${rest}共有 ${p.top} 天好日子` : `这个月${rest}没有上吉、次吉的日子`}</h2>
${p.lead ? `<p>${mon}最好的一天：<span class="nw"><b class="d">${day(p.best!.date)}</b>${seal(tierOf(p.best!))}</span>${onlySay(lateSay(p.best!, t.ev))}</p>` : ''}
${p.top ? '' : aheadLines(t.ev, month, laterLine(t, later, win))}
${p.weekend ? `<p>最近的周末${good(p.weekend.tier) ? '好日子' : '可以考虑的'}：<span class="nw"><b class="d">${day(p.weekend.date)}</b>${seal(p.weekend.tier)}</span>${onlySay(lateSay(judged(t.ev, p.weekend.date), t.ev))}</p>` : ''}
${p.flat ? `<p>${p.top ? '另有' : '有'} ${p.flat} 天是「平」：算不上好日子，赶时间可以考虑。</p>` : ''}
<p class="more"><a href="${pickUrl(t.ev, month)}">看${ym(month)}全部日子 ›</a></p></section>`;
  // 和 App 结论卡同序：先等级最高里最早的那天，再上班日；这个月只有「平」的，先说往后最近的；考试还是先给上班日
  const html = !rowCard(t.ev) ? `${offCard}${main}${all}` : p.top || soon ? `${main}${offCard}${all}` : `${all}\n${offCard}${main}`;
  const short = plainVotes(j.zonghe!);
  return {
    html, few: p.top ? `为什么只有 ${p.top} 天` : '为什么没有更好的日子', title: off ? `要上班日办的看${off.date.startsWith(month) ? '' : `${off.date.slice(0, 4)}年`}${day(off.date)}` : p.lead ? `${day(j.date)}${early}、${md(p.best!.date)}最好` : `${day(j.date)}${good(tier) ? '最好' : '可以考虑'}`,
    desc: `${ym(month)}适合${t.doing}的${p.lead ? `${early}的${tier}日子` : good(tier) ? '最好一天' : '日子不多，相对好的'}是${day(j.date)}，${tier}${only ? `，${only}` : ''}：${short}，冲${animals([chongZhi(j.ganzhi)])}。${BOOKS_N}古书一起看，说法不一也照实写。`,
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
function weddingMonthPick(month: string, from: string | null, cert: boolean) {
  const brides = ZODIAC.map((z) => ({ ...z, best: teaserOf(month, 'jiaqu', { bride: z.zhi }, from, undefined, undefined, false, undefined, undefined, 'month', cert ? office : undefined).best }));
  const n = new Map<string, number>();
  for (const b of brides) if (b.best) n.set(b.best.date, (n.get(b.best.date) ?? 0) + (good(b.best.tier) ? 100 : 1));
  const date = [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
  if (!date) return { brides };
  const of = (k: 'bride' | 'groom') => oftenOf(date, 1, couples(k)).days[0].tiers.map((x, i) => ({ zhi: ZODIAC[i].zhi, tier: x.tier, none: x.none }));
  const bs = of('bride').filter((x) => !x.none);
  const pick = (f: (t: ZongTier) => boolean) => bs.filter((x) => f(x.tier)).map((x) => x.zhi);
  return { brides, date, good: pick(good), flat: pick((t) => t === '平'), bad: ZODIAC.map((z) => z.zhi).filter((z) => !bs.some((x) => x.zhi === z && !/凶/.test(x.tier))), groomBad: of('groom').filter((x) => x.none || /凶/.test(x.tier)).map((x) => x.zhi) };
}
/** 往后最近一个有上吉、次吉的月份那天；一年里都没有给空。 */
const laterWedding = (month: string, cert = false) => {
  for (let i = 0, m = nextMonth(month); i < 12; i++, m = nextMonth(m)) { const w = weddingPick(m, null, cert); if (w.good?.length) return `<p>往后最近的好日子：<span class="nw"><b class="d">${m.slice(0, 4)}年${day(w.date)}</b></span></p>`; }
  return '';
};
/** 婚嫁页、按月页同一张「不分生肖先看这天」。 */
export function weddingCard(month: string, from: string | null, w = weddingPick(month, from), head = '不分生肖，先看这天', cert = false): string {
  const [she, he] = cert ? ['女方', '男方'] : ['新娘', '新郎'];
  if (!w.date) return `<section class="card"><h2>${head}</h2><p>${ym(month)}${from ? '剩下的日子' : ''}没有合适的。书上按新娘的生肖排宜嫁的月份。</p>${laterWedding(month, cert)}</section>`;
  const f = dayFacts(w.date);
  // 理由照头一个合适的生肖那天的依据写
  const like = [...w.good, ...w.flat][0];
  const why = like && eventMonth(month, 'jiaqu', { bride: like }).days.find((d) => d.date === w.date);
  const line = (s: string, zs: string[]) => (zs.length ? `<p>${s}：属${animals(zs)}</p>` : '');
  return `<section class="card"><h2>${head}</h2>
<p class="best"><span class="nw"><b class="d big">${day(w.date)}</b></span></p>
<p>${chongLine(f)}。${w.good.length ? `这个月${cert ? '的工作日' : ''}里，适合的${she}生肖最多的一天。` : '这个月没有上吉、次吉的日子，这天是相对好的。'}</p>
${line(`${she}是好日子`, w.good)}${line(`${she}可以考虑`, w.flat)}${line(`${she}要避开`, w.bad)}${line(`${he}要避开`, w.groomBad)}
${w.good.length ? '' : laterWedding(month, cert)}${why ? `<p>拿${she}属${animals([like])}来说：</p>${whyLines(why).join('\n')}${cert ? '' : `${notes('jiaqu', why)}${lateSay(why, 'jiaqu') ? `<p class="note">${lateSay(why, 'jiaqu')}。</p>` : ''}`}` : ''}
<p class="more"><a href="${pickUrl('jiaqu', month)}&d=${w.date}${cert ? '&lz=1' : ''}">填两人生肖，看这天为什么 ›</a></p></section>`;
}
function weddingMonth(t: MonthTopic, month: string, from: string | null): Main {
  const cert = !!t.cert;
  const [she, he] = cert ? ['女方', '男方'] : ['新娘', '新郎'];
  const w = weddingPick(month, from, cert);
  const none = w.brides.filter((b) => !b.best);
  const rows = w.brides.filter((b) => b.best).map((b) => `<li><a href="${topicUrl(t, month)}&b=${encodeURIComponent(b.zhi)}"><b class="nm">${she}属${b.animal}</b><span class="desc">${day(b.best!.date)} ${seal(b.best!.tier)}</span></a></li>`).join('');
  const all = w.good?.length ?? 0;
  return {
    html: `${weddingCard(month, from, w, undefined, cert)}
${cert ? '<p>领证是登记手续，古书没有，这里参考「婚嫁」看，只列大陆的工作日，当天哪个钟点去都行。在外地、海外领的，先看当地哪天办公。日子已经约好的，照常去领。</p>' : ''}<section class="plain"><h2>选${she}的生肖，看这个月最好的一天</h2><p>点进去再选上${he}的生肖，会避开冲到两个人的日子。</p>${rows ? `<ul class="events zodiac">${rows}</ul>` : ''}
${none.length ? `<p>这个月没有合适日子的：${she}属${animals(none.map((b) => b.zhi))}。书上按${she}的生肖排宜嫁的月份，看看<a href="${BASE}/${t.slug}/${nextMonth(month)}">${ym(nextMonth(month))}</a>。</p>` : ''}</section>`,
    few: '为什么日子这么少',
    title: w.date ? `${day(w.date)}${all ? '合适的生肖最多' : '可以考虑'}` : `按${she}生肖看`,
    desc: w.date ? `${ym(month)}${t.name}，${all ? '适合的生肖最多的是' : '相对好的是'}${day(w.date)}${all ? `，${she}属${animals(w.good!)}是好日子` : ''}。选上生肖，看这个月你最好的一天和理由，免费。` : `${ym(month)}适合${t.name}的日子要按${she}生肖看，选上生肖就告诉你最近哪天好，免费。`,
  };
}

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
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
const seasonDay = (h: string, ev: EventId, j: AlmanacJudgedData | undefined, none: string) => `<section class="card"><h2>${h}</h2>${j
  ? `<p class="best"><span class="nw"><b class="d big">${day(j.date)}</b>${seal(tierOf(j))}</span>${onlySay(lateSay(j, ev))}</p><p>${chongLine(j)}。</p>${whyLines(j).join('')}${notes(ev, j)}<p class="more"><a href="${APP}#/pick?e=${ev}&m=${j.date.slice(0, 7)}&d=${j.date}">看这天每部书的原话 ›</a></p>`
  : `<p>${none}</p>`}</section>`;

const KAIYE = MONTH_TOPICS.find((t) => t.ev === 'kaiye')!;
/** 习俗定了的那天，几点好：和 App 当天给这件事挑的同一份（日子是定的，钟点免费给，D-0039）：「早上 7–9 点、中午 11–13 点」。 */
const openAt = (ev: EventId, d: string) => {
  const line = hoursLine(todayZiliao(d).hours, bannedHours(judged(ev, d).cautions), usableWindow(ev), ev) ?? '';
  return [...line.matchAll(/\S时（([\d–]+ 点)，([^，）]+)）/g)].map(([, h, w]) => `<span class="nw">${w} ${h}</span>`).join('、') || '都一般，照平常时间办';
};
/** 习俗定的日子一行一天：先写几点好，另择日的等级小字放后（r18-5、r33-3、D-0039）。 */
const fixedRow = (ev: EventId, d: string, name: string, tier: string, sub = '') => `<li><span><b>${name}</b><small class="nw">${md(d)} ${wk(d)}</small>${sub ? `<small>${sub}</small>` : ''}</span><span class="at">${openAt(ev, d)}<small>另外择日看：${tier}</small></span><a href="${pickUrl(ev, d.slice(0, 7))}&d=${d}" aria-label="看${day(d)}">看这天 ›</a></li>`;
/** 祭灶页最上面：小年是定的日子，先说照常祭，再给钟点。往后两个月里没有小年的不写。 */
export function jizaoCard(today: string): string {
  const days = Array.from({ length: 61 }, (_, i) => plus(today, i)).flatMap((d) => { const m = /腊月廿([三四])$/.exec(dayFacts(d).lunarLabel); return m ? [{ d, n: m[1] === '三' ? '北方小年' : '南方小年' }] : []; });
  return days.length ? `<section class="card"><h2>小年祭灶，照习俗来</h2><p>北方多在腊月廿三，南方多在廿四，日子是习俗定的，不用另挑。挑个好时辰就行。</p><ul class="rows">${days.map(({ d, n }) => { const t = oftenOf(d, 1, [{ e: 'jizao' }]).days[0].tiers[0]; return fixedRow('jizao', d, n, t.none ? '平' : t.tier); }).join('')}</ul></section>` : '';
}

export function seasonPage(id: SeasonId, today: string): Rendered {
  const s = springOf(today);
  const start = today > s.from ? today : s.from;
  const crumb = (x: string) => `<nav class="crumb" aria-label="位置"><a href="/huangli/">问卦•黄历</a> › <a href="${BASE}/">按事看吉日</a> › <span>${x}</span></nav>`;
  const tail = (ev: EventId, slug: string, name: string) => `${ctaCard(pickUrl(ev, start.slice(0, 7)), '打开黄历，看几点合适')}
<section class="plain"><h2>按月看${name}吉日</h2>${monthGrid(slug, monthWindow(today))}</section>`;
  if (id === 'kaigong') {
    const j = bestIn('kaiye', start, s.to);
    const later = !j || !good(tierOf(j)) ? nearestGood('kaiye', plus(s.to, 1)) : undefined;
    const rows = [3, 4, 5, 6, 7].map((n) => plus(s.from, n)).filter((d) => d >= today).map((d) => {
      const h = publishedHoliday(d, 'cn');
      const t = oftenOf(d, 1, [{ e: 'kaiye' }]).days[0].tiers[0];
      return { d, n: dayFacts(d).lunarLabel.slice(-2), t: t.none ? '平' as ZongTier : t.tier, h: h && !h.work ? '大陆放假' : '' };
    });
    return {
      body: `${crumb(`${s.year}年开工吉日`)}
<h1>${s.year}年开工吉日<span class="sub">年后哪天开门、几点开门好</span></h1>
${rows.length ? `<section class="card"><h2>初四到初八开工，照习俗来</h2>
<p>民间正月初四到初八开工开市，日子是习俗定的，不用另挑。公司、店里定了哪天就哪天，挑个好时辰开门。</p>
<ul class="rows">${rows.map((r) => fixedRow('kaiye', r.d, r.n, r.t, r.h)).join('')}</ul></section>` : ''}
${LEGEND}
${seasonDay(j && !good(tierOf(j)) ? '不照习俗、想另挑日子的，正月里相对好的一天' : '不照习俗、想另挑日子的，正月里最好的一天', 'kaiye', j, '正月里没有合适的日子。照习俗那几天开门就行。')}
${later ? `<section class="card"><p>想等更好的，出了正月最近的是<span class="nw"><b class="d">${day(later.date)}</b>${seal(tierOf(later))}</span>${onlySay(lateSay(later, 'kaiye'))}</p>${qingNote('kaiye', later)}</section>` : ''}
${yearCard(KAIYE, today, {}, s.year, '开工')}
<section class="plain"><h2>这里的「开工」指什么</h2><p>年后上班、店铺开门，古书叫「开市」，按「开业」这件事看。装修开工看<a href="${BASE}/zhuangxiu">室内装修</a>，工地破土看<a href="${BASE}/dongtu">破土动工</a>。</p></section>
${tail('kaiye', 'kaiye', '开业')}`,
      meta: { title: `${s.year}年开工吉日：${rows.length ? '初四到初八几点开门，' : ''}全年哪天开业好 · 问卦•黄历`, desc: `${s.year}年春节后哪天开工好？${rows.length ? '初四到初八照习俗开门，逐天写明几点好。' : ''}${j ? `另挑日子的，正月里${good(tierOf(j)) ? '最好' : '相对好'}的是${day(j.date)}，${tierOf(j)}。` : ''}全年十二个月哪天开业好，也列在一张表里。`, canon: `${BASE}/kaigong` },
    };
  }
  const eve = plus(s.from, -1);
  // 年前、年后各一天，先取选日子春节那个月给的（r07-3 同一天）；那边没有的再往前后找
  const sp = today <= eve ? teaserOf(s.from.slice(0, 7), 'chuxing', undefined, today.slice(0, 7) === s.from.slice(0, 7) ? today : null, undefined, undefined, false, undefined, undefined, 'month').spring : undefined;
  const pick = (d: { date: string } | null | undefined) => (d ? judged('chuxing', d.date) : undefined);
  const before = today <= eve ? pick(sp?.before) ?? bestIn('chuxing', today > plus(s.from, -30) ? today : plus(s.from, -30), eve) : undefined;
  const after = pick(sp?.after) ?? bestIn('chuxing', start, s.to);
  const soon = after && nearestGood('chuxing', today > plus(s.from, 3) ? today : plus(s.from, 3)); // 大家初七初八就返程：更早也合适的一起列（r33c-2）
  return {
    body: `${crumb('正月哪天出行')}
<h1>${s.year}年正月哪天出行<span class="sub">年前回家、年后返程，各看一天</span></h1>
${LEGEND}
${today <= eve ? seasonDay('年前回家', 'chuxing', before, '年前一个月没有合适的日子。行程定了照常走，挑个好时辰出门。') : ''}
${seasonDay('年后出门、返程', 'chuxing', after, '正月里没有合适的日子。行程定了照常走，挑个好时辰出门。')}
${soon && soon.date < after!.date ? `<section class="card"><p>想早点走的，年后最早是<span class="nw"><b class="d">${day(soon.date)}</b>${seal(tierOf(soon))}</span>${onlySay(lateSay(soon, 'chuxing'))}</p></section>` : ''}
<section class="plain"><h2>票已经买好了，那天不好怎么办</h2><p>照常走，不用改签。古书说的「出行」是古时出远门，如今坐车、坐飞机，看好天气和时间就行；想图个吉利，挑当天的好时辰出门。${md(s.from)}是正月初一，走亲戚拜年不用挑日子。</p>
<p><a href="${APP}#/today?d=${start}">查出发那天几点好 ›</a></p></section>
${tail('chuxing', 'chuxing', '出行')}`,
    meta: { title: `${s.year}年正月哪天出行好：年前回家、年后返程各一天 · 问卦•黄历`, desc: `${s.year}年春节出行：${before ? `年前${md(before.date)}${wk(before.date)}，${tierOf(before)}` : ''}${before && after ? '；' : ''}${after ? `年后${md(after.date)}${wk(after.date)}，${tierOf(after)}` : ''}。${BOOKS_N}古书一起看，写明理由；行程定了的，看几点出门好。`, canon: `${BASE}/chunjie-chuxing` },
  };
}
