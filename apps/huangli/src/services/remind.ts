/**
 * 手机提醒与桌面小组件（D-0038 第四节）：只在 iPhone App 里动。全部在本机排好，不经服务器；小组件的数据写进 App 与小组件共用的本机文件（ios/App/App/WidgetData.swift）。
 */
import { deviceTimeZone } from './deviceZone';
import { EVT, asked, readRemind, saveRemind, setAsked, taOn, useRemind } from './remindStore';
import { registerPlugin } from '@capacitor/core';
import { YANKE_FEST, chosenZone, nowClock, ymd } from '../domain/almanacShared';
import type { DigestDay } from '../domain/digest';
import { follow } from '../domain/lang';
import { anyOn, MAX_NOTICES, notices, yaName, type RemindSet } from '../domain/remind';
import { isYa } from '../domain/ya';
import type { Talk } from '../domain/talk';
import { dayOf, mdOf, plus } from '../domain/familyDays';
import { weekNotes } from '../domain/weekNote';
import { duoNotes } from '../domain/duo';
import { bigDay, farElder, meetOf, meetTa, outOn } from './meet';
import { caiFang } from '../domain/ganzhi';
import { dayGood } from '../domain/goodHours';
import { festPic, westOf } from '../domain/todayShare';
import { homeNow, myDigest } from './digest';
import { FAMILY_EVT, readFamily } from './family';
import { eventState, feastOf, isSmall, openDates } from './homeLine';
import { comingDates, daysTo } from './picked';
import { elderName, jiaDue, jiaNames, loadStore, meBirth, type Jia } from './jia';
import { hasNativeBridge } from './platform';
import { coy, hush, HUSH, hushed, offLock, yunHid, yunShown } from '../domain/secret';
import { closeTa, type Ta } from './ta';
import { farOn, farTalks, lockTai, myTalks, readTalks, saveTalks } from './talk';
import { avoidSay, clockOf } from '../domain/drive';
import { everyDrive } from './drive';

/** 手机没让发通知时照实说的一句：字在 platform.ts，这里照旧给出去。 */
export { NO_NOTIFY } from './platform';
export { asked, readRemind, saveRemind, setAsked, taOn, useRemind };
/**
 * 点了就开：先存，再要通知权限，允许了当场排好。给的是能不能发出来。
 * 所有开提醒的地方（提醒页的开关、定日子、家里的日子、理发、每天一句、初一十五、神诞）都走这一个，别处不许自己 saveRemind 了事（N05-1：开关亮着，一条没排）。
 */
export async function turnOn(p: Partial<RemindSet>): Promise<boolean> {
  saveRemind({ ...readRemind(), ...p });
  const ok = (await permission(true).catch(() => 'denied')) === 'granted';
  if (!ok) return false;
  if (p.moon || p.ya || p.gods?.length) { setAsked('set', eveAt(new Date())); setAsked('setk', p.gods?.length ? 'gods' : p.ya && !p.moon ? 'ya' : 'moon'); }
  await birthOn(); // 先记了家人、这会儿才允许通知的
  void syncRemind().catch(() => {});
  return true;
}
/** 说了不要每天一句的，还想不想要另外两样（N17g-5：存下时写着「会提醒」，「不用」一点全没了）；没有可说的给空。 */
export function otherAsk(): { say: string; set: Partial<RemindSet> } | undefined {
  const r = readRemind(), t = closeTa(), far = !!t && farElder(t); // 国内的长辈只提生日，不说见面
  if (t && !(r.birth && (far || taOn(r)))) return { say: `${t.name}的生日${far ? '' : '、合适见面的日子'}`, set: { birth: true, ...(far ? {} : { ta: true as const }) } };
  return !r.birth && asked().birth !== 'off' && readFamily().length ? { say: '家里的日子', set: { birth: true } } : undefined;
}
const clock = (d: Date) => `${ymd(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
/** 当晚 8 点；已经过了 8 点的，过两分钟就响。 */
const eveAt = (now: Date) => { const at = `${ymd(now)}T20:00`; return clock(now) < at ? at : clock(new Date(now.getTime() + 120_000)); };
/** 刚设好的当晚响一次，说下次是哪天（N15-3：设好以后半个月没声音，以为没设上）；当晚本来就要响的不多响。 */
function setNote(r: RemindSet, at: string, all: { date: string; what: string; k: 'moon' | 'ya' | 'gods' }[]): { rank: 2; at: string; title: string; body: string; hash: string }[] {
  const set = asked().set ?? '';
  if (set <= at || !(r.moon || r.ya || r.gods?.length)) return [];
  const eve = (d: string) => ymd(new Date(Date.parse(`${d}T12:00:00`) - 864e5));
  // 说刚开的那一样（N15f-5：早上开的做牙，晚上说「初一十五的提醒设好了」）
  const want = asked().setk, k = (want === 'gods' || want === 'ya' || want === 'moon') && (want === 'gods' ? r.gods?.length : r[want]) ? want : r.moon ? 'moon' : r.ya ? 'ya' : 'gods', days = all.filter((v) => v.k === k);
  const [x] = [...days].sort((a, b) => (a.date < b.date ? -1 : 1)).filter((v) => `${eve(v.date)}T${k === 'moon' && r.moonAt || '20:00'}` > at);
  if (!x || eve(x.date) === set.slice(0, 10)) return [];
  return [{ rank: 2, at: set, title: `${{ moon: '初一十五', ya: '做牙', gods: '拜神' }[k]}的提醒设好了`, body: `下次响是${Number(eve(x.date).slice(5, 7))}月${Number(eve(x.date).slice(8))}日${k === 'moon' && r.moonAt ? ` ${r.moonAt} ` : '晚上 8 点'}，${x.what.replace('，', '')}的前一晚。` /* 这条常和「……明天可以」并成一条，不写「明天是腊月初一」：连着读成明天就是（33-6） */, hash: '#/tixing?to=moon' }];
}
/** 初一十五、神诞头一回是哪天晚上响：「1月7日晚上 8 点」。 */
export async function firstEve(p: Pick<RemindSet, 'moon' | 'ya' | 'gods'>): Promise<string> {
  const now = new Date(), today = ymd(now), m = await import('../domain/lunarNext');
  const eve = (p.gods ? m.shenDays(p.gods, today) : m.moonDays(today, p.ya ? isYa : undefined)).map((x) => ymd(new Date(Date.parse(`${x.date}T12:00:00`) - 864e5))).filter((d) => d > today || (d === today && now.getHours() < 20)).sort()[0] ?? today;
  return eve === today ? '今晚 8 点' : `${dayOf(eve, today)}晚上 8 点`;
}
/** 已经允许通知、又自己记下家人生日的，默认到日子说一声（N14-1）；只替他开一次，关掉以后不再开。没允许的不动。 */
export async function birthOn(): Promise<void> {
  if (!hasNativeBridge() || readRemind().birth || asked().birth || !(readFamily().length || closeTa()) || (await permission().catch(() => 'denied')) !== 'granted') return;
  setAsked('birth', 'on');
  saveRemind({ ...readRemind(), birth: true });
}
/** 允许过通知的人，点「就定这天」就排上（N22-7：卡上写着「前一晚说一声」，其实还得再点一下）；自己关掉过的不替他开。 */
export async function pickOn(): Promise<void> {
  if (readRemind().picked || asked().picked === 'off' || !openDates(nowClock().day).length || (await permission().catch(() => 'denied')) !== 'granted') return;
  if (!readRemind().picked) saveRemind({ ...readRemind(), picked: true });
}

/** 家里填了生日的人：[称呼, 公历生日, 是哪一位]；自己那位写「你」；长辈只填农历月日，写成「农历5-20」（第十一轮 r37-1），没有第三项。 */
export function familyBirths(j: Jia): [string, string, ('bd' | 'nvBd' | number)?][] {
  const [a, b] = jiaNames(j);
  const all: [string, string | undefined, ('bd' | 'nvBd' | number)?][] = [[a, j.birth, 'bd'], [b, j.single ? '' : j.nvBirth, 'nvBd'], ...(j.kids ?? []).map((k, i): [string, string, number] => [k.name || '宝宝', k.birth, i]), ...(j.elders ?? []).map((e): [string, string | undefined] => [elderName(e, j.elders!), e.lunar && `农历${e.lunar}`])];
  return all.filter((x): x is [string, string, ('bd' | 'nvBd' | number)?] => !!x[1]);
}
/** 和 TA 合适见的那几晚（domain/duo.ts）；没存 TA、没填自己的、关掉了的没有。和每天一句同取一段日子的四格。 */
async function taNotes(r: RemindSet, days: DigestDay[], j: Jia, ta: Ta | null = meetTa()) {
  const me = meBirth(j);
  if (!ta || !me || !days.length || !taOn(r)) return [];
  const { forMeDays } = await import('./forMe');
  // 从这周一排起：隔天再打开，这周挑的还是那两天，不会连着两晚都响（r01f-4）
  const today = days[0].d, back = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7, mon = new Date(Date.parse(`${today}T00:00:00Z`) - back * 864e5).toISOString().slice(0, 10), n = days.length + back;
  return Promise.all([forMeDays(me, mon, n, j), forMeDays(ta.birth, mon, n, {})]).then(([a, b]) => duoNotes(a.map((x) => (outOn(x.date) ? { ...x, date: '' } : x)) /* 在外面那几天不约（r25d-1） */, b, ta.name, (d) => ((x) => (x ? dayGood(x).h : ''))(days.find((x) => x.d === d)), bigDay).filter((x) => x.d >= today), () => []);
}
/** 日本的六曜，手机时区在日本的才写：小组件、每天一句的标题 */
const yaoOf = async () => (deviceTimeZone() === 'Asia/Tokyo' ? import('../domain/liuyao').then((m) => m.liuyao, () => undefined) : undefined);
const jiaNow = () => { const s = loadStore(); return s.sets[s.cur] ?? {}; };

/** 不想让旁人看见的那几件的叫法：通知、小组件里一律换掉。full：开了「锁屏写明是什么事」的，通知里只换自己勾了不写的；小组件照旧。 */
const secrets = (full?: boolean) => [...new Set(comingDates('').filter((x) => (full ? hushed(x.name) || yunHid(x.name) : offLock(x.name, x.event))).map((x) => x.name))].sort((a, b) => b.length - a.length);
/** 常看里勾了理发、签约的，首页推的那天早上，提醒也说一声（N36-G：前几天叫他等 9 日，到了那天早上只叫他看书）。取不到就不说。 */
async function fitDays(today: string, j: Jia): Promise<Record<string, string>> {
  const often = localStorage.getItem('huangli.often') ?? '', out: Record<string, string> = {};
  const xs = ([['titou', '理发'], ['qiyue', '签约']] as const).filter(([e]) => often.includes(`"${e}"`) && ((s) => !s.next && !s.rest)(eventState(e, today)));
  const add = (d: string | undefined, n: string) => { if (d) out[d] = out[d] ? `${out[d]}、${n}` : n; };
  // 首页「往后几天」叫他哪天约人，前一晚也说一声（r01f-5）；存了 TA 的另有一条，坐月子、办丧事的不劝约人
  const me = meBirth(j), h = homeNow(today);
  if (me && !meetTa() && !h.yue?.(today) && !h.qi?.(today)) {
    const { forMeDays } = await import('./forMe');
    // 一周只说头一个合适的日子，从周一算起：隔天再打开还是那天，不天天说
    const n = Date.parse(`${today}T00:00:00Z`) / 864e5, back = (n + 3) % 7, week = (d: string) => Math.floor((Date.parse(`${d}T00:00:00Z`) / 864e5 + 3) / 7);
    const open = (await meetOf(await forMeDays(me, new Date((n - back) * 864e5).toISOString().slice(0, 10), back + 8, j))).days;
    open.forEach((d, i) => { if (d > today && (!i || week(d) !== week(open[i - 1]))) add(d, ['约人见面', '见朋友', '约人吃饭', '找人聊聊'][week(d) % 4]); });
  }
  // 常做的事下回哪天，首页「接下来」写着，前一晚也提一句（39i-1）；理发有自己的提醒的不重说
  for (const x of await import('./goodDays').then((m) => m.nextRounds(today)).catch(() => [])) if (!x.hid && !(x.event === 'titou' && (readRemind().cut || xs.some(([e]) => e === 'titou')))) add(x.date, `${x.name}${((h) => h && `（${h}）`)(/\d+–\d+ 点/.exec(x.say)?.[0])}`);
  if (!xs.length) return out;
  const { aheadDay } = await import('./ahead');
  for (const [e, n] of xs) { const x = await aheadDay(today, e, j).catch(() => null); if (x && /吉/.test(x.t)) add(x.d, n); }
  return out;
}
/** 哪一块算错，只少那一块，别的照排（r35f-1：一个日期算错，三十几条全没了）。 */
async function soft<T>(f: () => T | Promise<T>, none: T): Promise<T> { try { return await f(); } catch (e) { console.error('提醒少排一块', e); return none; } }
export async function planned(r: RemindSet, days: DigestDay[], talks?: Talk[], waits?: Set<string>, /** 只看平常响什么样，「设好了」那条回执不算 */ look = false) {
  const today = ymd(new Date());
  const j = jiaNow();
  // 历法库按需加载：家里的日子、下一件、神诞
  const [m, { shenDays, moonDays, nextLunar }] = await Promise.all([import('./homePlan'), import('../domain/lunarNext')]);
  const now = new Date();
  const at = `${today}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (r.birth) await m.loadYan(m.familyAll(today, j), today);
  const moons = r.moon ? moonDays(today) : [], yas = r.ya ? moonDays(today, isYa) : [], gods = r.gods?.length ? shenDays(r.gods, today) : [];
  const set = look ? [] : setNote(r, at, [...moons.map((x) => ({ k: 'moon' as const, date: x.date, what: x.lunar })), ...yas.map((x) => ({ k: 'ya' as const, date: x.date, what: `${x.lunar}，${yaName(x.lunar)}` })), ...gods.map((x) => ({ k: 'gods' as const, date: x.date, what: x.what ?? `${x.name}神诞` }))]);
  const quiet = secrets(r.full), xi = plus(nextLunar(1, 1, plus(today, -20)).date, -1); // 正月里还照刚过的那个除夕
  return notices(r, at, { days, xi, past: readTalks(), waits, picked: r.picked || r.daily ? await soft(() => m.pickedPlan(today).then((xs) => (r.birth ? m.notTwice(xs, m.homeAll(today, j)) /* 「明天是头七」「明天是爸爸头七」只说一遍（盲审七 y51m-5） */ : xs)).then((xs) => (r.picked ? xs : xs.filter((x) => x.drive !== undefined))), []) : [], home: r.birth ? await soft(() => m.sangHours(m.homeAll(today, j).filter((h) => h.sang && daysTo(h.date, today) <= 40).map((h) => h.date)).then((hs) => m.homeAll(today, j, hs)), []) : [], moons, yas, gods, ta: await soft(() => taNotes(r, days, j), []), more: [...set, ...await soft(() => m.moreNotices(r, today, days), []), ...(r.cut ? await soft(() => m.cutNote(today), []) : []), ...(r.week ? await soft(async () => weekNotes(today, (await import('./week')).weekOwn(today, j).map((x) => ({ ...x, name: hush(x.name, quiet) })), days).map((x) => ({ ...x, rank: 2 as const })), []) : []), ...(r.fang ? await soft(async () => (await import('./wojia')).wojiaNotes(today), []) : [])], tai: lockTai(j), work: await workDay(), talks: r.daily ? talks ?? await soft(() => myTalks(days), []) : [], far: farOn(today), fit: r.daily ? await soft(() => fitDays(today, j), {}) : {}, yao: await yaoOf() }).map((x) => ({ ...x, title: (x.daily ? coy : hush)(x.title, quiet), body: (x.daily ? coy : hush)(x.body, quiet) }));
}

/** 排着的那条几点响；苹果给的是文字，没带时间的给 NaN。 */
const dueAt = (n: { schedule?: { at?: Date | string } }) => +new Date(n.schedule?.at ?? NaN);
/** 这会儿真要排的那一批：排进手机的（run）、提醒页给看的「下一条」（nextUp）都是它的结果。pending：手机里排着的，往后挪过的记号从它取；过了点还排着的（关机了、正在响）当响过了，不再往后挪一回（r31h-1）。 */
const planNow = (r: RemindSet, days: DigestDay[], talks: Talk[], pending: { schedule?: { at?: Date | string }; extra?: { wait?: string[] } }[], look?: boolean) => planned(r, days, talks, new Set(pending.flatMap((n) => (dueAt(n) <= Date.now() ? [] : n.extra?.wait ?? []))), look);
/** 页面上要说「会响哪几条」的，都从真要排的那一批里看。 */
async function planOf(r: RemindSet, look?: boolean) {
  const days = await myDigest(true).catch(() => []);
  const talks = days.length ? await soft(() => myTalks(days, true), []) : [];
  const pending = hasNativeBridge() ? await soft(async () => (await (await import('@capacitor/local-notifications')).LocalNotifications.getPending()).notifications, []) : [];
  return planNow(r, days, talks, pending, look);
}
/** 定好的这一件往后哪几次会响：「YYYY-MM-DDTHH:MM」。卡上写的和手机里排的是同一份（N04h-1：卡上写着 2月4日，手机里没排，到了也没响）。 */
export const ringsOf = async (name: string, date: string): Promise<string[]> => (await planOf({ ...readRemind(), picked: true })).filter((x) => x.of?.includes(`${name}|${date}`)).map((x) => x.at);
/** 提醒页「下一条会是这样」：真排出来的头一条，不另拼一句（D-0047 第 2 条）；别的提醒占了那个早上，给的就是那一条。没开每天一句的，给看开了以后的那条。 */
export async function nextUp(r: RemindSet): Promise<{ say: string; /** 就是每天那句 */ daily: boolean } | undefined> {
  const xs = await planOf(r.daily ? r : { ...r, daily: '08:00' }, true);
  const x = r.daily ? xs[0] : xs.find((v) => v.daily) ?? xs[0];
  const fest = x && `${x.title.split('，').pop()}：`; // 标题末尾写了「元旦」，连着念时后面不再起头说一遍（盲审七 y22f-12）
  return x && { say: `${mdOf(x.at.slice(0, 10))}${clockOf(x.at.slice(11, 16)).replace(/^\d/, ' $&')}：${x.title}。${x.body.startsWith(fest!) ? x.body.slice(fest!.length) : x.body}`, daily: !!x.daily }; // 写明哪天响：晚上看的是明天那条，光写周四像日期错了（盲审四 v23m-Q2）
}

/** 放假的那天换成放假前最后一个上班日（r14-A：大年初二叫人去问民政局）；没标假日的、平常周末不动。 */
export async function workDay(): Promise<(d: string) => string> {
  const [{ holidayDefault }, { isOfficeDay, publishedHoliday }] = await Promise.all([import('./holidayRegion'), import('../domain/holidayTables')]);
  const region = holidayDefault();
  const back = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
  return (d) => {
    const h = region ? publishedHoliday(d, region) : null;
    if (!region || !h || h.work) return d;
    let x = d;
    for (let i = 0; i < 20 && !isOfficeDay(x, publishedHoliday(x, region)); i++) x = back(x);
    return x;
  };
}

const WidgetData = registerPlugin<{ set(o: { json: string }): Promise<void> }>('WidgetData');
/** 一行放得下的说法（锁屏、中号里往后两天）：有「宜……」的留那半句；别的十四个字以内写全，再长留冒号前、逗号前的，不出半句话。前一晚那句「12月26日搬家」写在周五后面会看错，换成那天要做的（how）。 */
export const oneLine = (t: string, how = '') => { const s = (/^\d+月/.test(t) && how) || t; return s.split('，').find((x) => x.startsWith('宜')) ?? (s.length > 14 ? s.split(/：|，/)[0].replace(/^(胎神在[^、]+、[^、]+)、.+/, '$1等处') : s); };
/** 「撕历」小号宜、忌各一行，九个字：放得下几件写几件；一句话的只留头一小句，「今天该验水电了」去掉头尾。 */
export const nine = (xs: string[]): string => {
  const [a, ...more] = xs.length > 1 || xs[0].length <= 9 ? xs : xs[0].split('，')[0].replace(/^今天该(.+)了$/, '$1').split('、');
  return more.reduce((o, x) => (o.length + x.length < 9 ? `${o}、${x}` : o), a);
};
/** 「忌」头一件：别动胎神在的地方。几处的只写头两处，全写后面两件就挤没了：「动厨房、灶台等处」。 */
const moved = (p: string) => { const xs = p.split('、'), two = `动${xs.slice(0, 2).join('、')}${xs.length > 2 ? '等处' : ''}`; return xs.length < 2 ? `动${p}（胎神）` : two.length > 9 ? `动${xs[0]}等处` : two; };
/** 节名：历书里的；没有的看圣诞节、情人节、母亲节这几个，和首页日期那行一样。 */
const fest = (x: Pick<DigestDay, 'n' | 'd'>) => x.n || westOf(x.d);
/** 喜庆的节：「撕历」顶上换红，和分享图同一条（D-0045 第七节第 6 条）。 */
const glad = (n = '') => YANKE_FEST.has(n) || YANKE_FEST.has(`${n}节`);
/**
 * 小组件显示的全部文字都从这里给（简繁已转好）；倒数的天数由小组件按当天日期算。
 * 家里的日子和定好的排在一起，谁近先说谁（r19-4）；家有孕妇的，大字写胎神在哪、「忌」头一件是别动那里（L05-2）；宜不留空（L02-11、r16-11）。
 * talks：这天说什么，和提醒、首句同一份（domain/talk.ts）。
 */
export function widgetJson(days: DigestDay[], today: string, home: { title: string; date: string; /** 从哪天起才倒数 */ from?: string; sang?: boolean }[] = [], tai: (d: string) => string = () => '', due?: string, talks: Talk[] = [], /** 六曜，手机在日本时区才给 */ yao?: (d: string) => string, /** 每个农历月的初一：宜忌用完了，桌面上还写得出农历 */ moons: { date: string; lunar: string }[] = []): string {
  const f = follow; const cai = readRemind().gods?.includes('财神'), road = everyDrive() && !due;
  const at = (d: string) => /^胎神在(.+?)(：|，|$)/.exec(tai(d))?.[1] ?? '';
  const picks = ([...openDates(today).map((p) => ({ d: p.date, name: offLock(p.name, p.event) ? HUSH : feastOf(p)?.party ?? p.name, ...(isSmall(p) ? { f: ymd(new Date(Date.parse(`${p.date}T12:00:00`) - 2 * 864e5)) } : {}) /* 理发、约饭这类小事只在最后两天倒数（L03-N），f 从哪天起 */ })), /* 怀着的先倒数预产期，家里别的日子排它后面（L05-E） */ ...(due ? [{ d: due, name: '预产期' }] : []), ...home.filter((h) => !due || h.date > due).map((h) => ({ d: h.date, name: h.title, f: h.from ?? plus(h.date, -14), /* 家里的日子最后半个月才倒数，再早的排在自己定的那件后面（p13-L3）：「你的生日还有 173 天」占着那一行，今天几点好就看不见了 */ late: daysTo(h.date, today) > 14 }))] as { d: string; name: string; f?: string; late?: boolean }[]).sort((a, b) => Number(!!a.late) - Number(!!b.late) || a.d.localeCompare(b.d)).slice(0, 12 /* 存三个月，头几件过了还接得上后面的 */).map(({ late: _, ...x }) => x);
  return JSON.stringify({
    tz: chosenZone() ?? '',
    days: days.map((x) => { const p = at(x.d), k = talks.find((v) => v.d === x.d), t = p ? `胎神在${p}` : ((t: string) => (t.length > 18 ? t.split('：')[0] : t) /* 小号放十八个字（N37g-5） */)(k?.t ?? x.t), o = !p && k?.own && k.yi && picks.some((v) => (v.d === x.d || v.d === plus(x.d, 1)) && k.t.includes(v.name)) ? k.yi : ''; const yi0 = k?.yi ? [k.yi] : x.yi.length ? x.yi : x.k ? ['理发'] /* 和首页宜栏一样（N36-G） */ : [x.p.s] /* 第十一轮：没有大事可办的，宜那行写当天能做的小事 */, tip = [k?.tip, x.p].find((v) => v?.s === yi0[0]), yi = tip && !t.includes(tip.t) ? [tip.t.replace(/^适合/, '')] /* 大字说的是别的，单看「宜 创可贴、退烧药……」不知道要干嘛，写「宜 备点常用药」（39j-3） */ : yi0, ji = [...(p && p !== '屋外' ? [moved(p)] : []), ...(x.ji.length ? x.ji : x.md ? ['多数大事'] : x.no?.length ? x.no : ['无特别所忌']) /* 有一两件还能办的，也别空着（r27-C7） */]; return { d: x.d, w: f(x.w), l: f(x.l), ...(yao ? { q: f(yao(x.d)) } : {}), n: f([fest(x), cai && `财神${caiFang(x.d)}`].filter(Boolean).join('，')) /* 勾了拜财神的，桌面上天天写着在哪边（p04d-1） */, t: f(t), s: f(oneLine(t, o)), ...(o ? { o: f(o) } : {}) /* 定好的事明天、今天就办：该做什么。倒数那行已经写了是哪件事，小号、锁屏写这句，不写「12月26日搬家」「明天：搬家」两遍 */, yi: yi.map(f), ji: ji.map(f), h: k?.mute || (k?.hold && !road) /* 旁边的字是「平常办事」，要缓的那天不给（14h-2） */ ? '' : road ? f(avoidSay(x.go?.out ?? '').slice(5)) : f(x.h ?? '') /* 钟点只看当天那份（goodHours.ts）；过年、坐月子的 talk 不给 */, /* 往下五样只有「撕历」用：干支一行、节名、小号的宜忌、过节换红（家里那天有忌日、做七的不换） */ g: f([x.ym, `${x.g}日`].filter(Boolean).join(' ')), ...(fest(x) ? { e: f(fest(x)) } : {}), y: f(nine(tip ? [tip.t.replace(/^适合/, '')] : yi)), j: f(nine(ji)), ...(glad(x.n) && !home.some((v) => v.sang && v.date === x.d) ? { r: true } : {}), ...(festPic({ date: x.d, festival: x.n }) && !home.some((v) => v.sang && v.date === x.d) ? { p: true } : {}) /* 有节日图的那天，点「撕历」上的日子直接到那张图（r31 只加一样） */ }; }),
    picks: picks.map((p) => ({ ...p, name: f(p.name) })),
    moons: moons.map((x) => ({ d: x.date, name: f(x.lunar).slice(0, -2) })),
    say: { yi: '宜', ji: '忌', hour: f(road ? '跑长途' /* 开车的看几点避开（r03 要什么） */ : '平常办事') /* 第十轮复测 p30-N3：搬家、开业另有钟点，不能让人照它约搬家 */, left: '' /* 事在前：「搬家还有 12 天」，同 domain/countdown.ts（D-0039） */, more: f('还有'), day: '天', today: '今天：', tomorrow: '明天：' /* 「今天：搬家」「明天：爷爷的忌日」都说得通 */, none: f('没有特别宜办的'), rest: f('上班出门照常'), stale: f('打开问卦•黄历，看今天宜什么') },
  });
}

/** 已允许、没允许、还没问过。 */
export async function permission(ask = false): Promise<'granted' | 'denied' | 'prompt'> {
  const { LocalNotifications: LN } = await import('@capacitor/local-notifications');
  let p = (await LN.checkPermissions()).display;
  if (ask && p.startsWith('prompt')) p = (await LN.requestPermissions()).display;
  return p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'prompt';
}

/** 每天一句没取到：隔一分钟、五分钟、一刻钟再试（L04-6：不悄悄停）；连上网、回到前台也会试。 */
const RETRY = [1, 5, 15].map((m) => m * 60_000);
let tries = 0, again = 0;
let running: Promise<void> = Promise.resolve();
/** 每天一句最多等这么久：网慢时先把不靠它的（定好的日子、初一十五）排进手机，取到了再重排一遍。允许完就离开 App 的，不能一条没有（33-6）。 */
const WAIT = 2000;
/** 重排全部提醒、刷新小组件。一次一趟，后来的排在后面。got：等晚了才取到的每天一句。 */
export function syncRemind(got?: DigestDay[]): Promise<void> {
  if (!hasNativeBridge()) return Promise.resolve();
  const go = () => run(got);
  return (running = running.then(go, go));
}
async function run(got?: DigestDay[]) {
  const r = readRemind();
  const today = nowClock().day;
  const j = jiaNow();
  let days: DigestDay[] = [], talks: Talk[] = [];
  window.clearTimeout(again);
  const ask = got ? Promise.resolve(got) : myDigest(true);
  let late = 0;
  try { days = await Promise.race([ask, new Promise<never>((_, no) => { late = window.setTimeout(no, WAIT); })]); tries = 0; } catch {
    ask.then((xs) => syncRemind(xs), () => { window.clearTimeout(again); again = window.setTimeout(() => void syncRemind().catch(() => {}), RETRY[Math.min(tries++, RETRY.length - 1)]); }).catch(() => {});
  }
  window.clearTimeout(late);
  if (days.length) {
    const home = await import('./homePlan').then((m) => m.homeAll(today, j), () => []);
    talks = await soft(() => myTalks(days, true), []);
    // 开了初一十五提醒的，桌面上最后三天也倒数（r05-32-2）
    const moon = r.moon ? (await import('../domain/lunarNext')).moonDays(today).slice(0, 2).map((x) => ({ title: x.lunar.slice(-2), date: x.date, from: ymd(new Date(Date.parse(`${x.date}T12:00:00`) - 3 * 864e5)) })) : [];
    if (talks.length) saveTalks(talks, today);
    // 桌面上再往后排到第 90 天；通知还是只排 35 天
    const far = await soft(() => farTalks(home.flatMap((h) => (h.sang ? [{ name: h.title, date: h.date, sang: true as const }] : []))), { days: [], talks: [] });
    const all = [...days, ...far.days], says = [...talks, ...far.talks];
    await WidgetData.set({ json: widgetJson(all, today, ((q) => [...home, ...moon].map((h) => ({ ...h, title: hush(h.title, q) })))(secrets()), lockTai(j), yunShown() ? jiaDue(j, today) : undefined, ((q) => says.map((t) => ({ ...t, t: hush(t.t, q) })))(secrets()), await yaoOf(), await soft(async () => (await import('../domain/lunarNext')).moonDays(plus(today, -30), (_m, d) => d === 1), [])) }).catch(() => {});
  }
  const { LocalNotifications: LN } = await import('@capacitor/local-notifications');
  const pending = (await LN.getPending()).notifications, now = Date.now();
  // 先排好新的再清旧的：排的时候出了错，原来排好的照响
  const plan = anyOn(r) && (await permission()) === 'granted' ? await planNow(r, days, talks, pending) : [];
  // 一分钟里就响的、过了点手机正要补响的，不取消也不重排：不然同一条响两回，或一回都不响
  const hot = pending.filter((n) => dueAt(n) > now - 864e5 && dueAt(n) < now + 6e4 && (dueAt(n) <= now || plan.some((x) => +new Date(x.at) === dueAt(n))));
  // 没取到时，已排好的每天一句留着不清，别的照排
  const kept = pending.filter((n) => hot.includes(n) || (!days.length && r.daily && n.extra?.daily)), old = pending.filter((n) => !kept.includes(n));
  const list = plan.filter((x) => !hot.some((n) => dueAt(n) === +new Date(x.at))).slice(0, MAX_NOTICES - kept.length);
  if (old.length) await LN.cancel({ notifications: old.map(({ id }) => ({ id })) });
  const from = Math.max(0, ...kept.map((n) => n.id));
  if (list.length) await LN.schedule({ notifications: list.map((n, i) => ({ id: from + i + 1, title: follow(n.title), body: follow(n.body), schedule: { at: new Date(n.at), allowWhileIdle: true }, extra: { hash: n.hash, ...(n.daily ? { daily: true } : {}), ...(n.wait ? { wait: n.wait } : {}) } })) });
}

/** App 启动时挂一次：回到前台、改了提醒、定了日子、改了我家，都重排。点通知跳到哪页在 src/main.tsx（不等首屏）。 */
export function startRemind() {
  if (!hasNativeBridge()) return;
  let t = 0;
  const now = () => { window.clearTimeout(t); t = 0; void syncRemind().catch(() => {}); };
  const soon = () => { window.clearTimeout(t); t = window.setTimeout(now, 1200); };
  for (const e of [EVT, 'huangli:picked', 'huangli:jia', 'huangli:lang', 'huangli:family', 'huangli:after', 'huangli:ta', 'huangli:drive', 'huangli:follow']) window.addEventListener(e, soon);
  for (const e of [FAMILY_EVT, 'huangli:ta']) window.addEventListener(e, () => void birthOn());
  window.addEventListener('huangli:picked', () => void pickOn());
  void birthOn();
  window.addEventListener('online', soon);
  // 改完就离开 App 的：还等着的那一趟当场排，App 一停住就排不了了
  document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(); else if (t) now(); });
  soon();
}
