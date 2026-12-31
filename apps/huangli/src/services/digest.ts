/** 往后 35 天每天一句（server/digest.ts）：今日页「明天」一行、手机提醒、小组件共用。单独一份，网页不必带上 App 的插件代码。 */
import { HUSH, isSecret, offLock, yunShown } from '../domain/secret';
import { cutEarly, goneToday } from '../domain/decisive';
import { southern } from './deviceZone';
import { EVENT_LIST, nowClock, RULESET_TAG, showLabel, type AlmanacLeafData, type EventId } from '../domain/almanacShared';
import { BIG4, mineDays, type DigestDay } from '../domain/digest';
import { eveningAt } from '../domain/hourLabels';
import { leafDay } from '../domain/leafDay';
import { BIG_NAME } from '../domain/plain';
import { goDay, goodHours, openHours, type GoDay, type PackedHours } from '../domain/goodHours';
import { AHEAD } from '../domain/errand';
import { isMemo, awayDays, dueOn, LITTLE, type Home, type Step } from '../domain/homeSay';
import { fetchOften, peekHoliday, readCalendar, tzName } from './api';
import { hasNativeBridge } from './platform';
import { mournYear, readFamily } from './family';
import { isCare, VAX } from '../domain/after';
import { answerOf, eventState, healing, jiPast, outOf, soonSaid, ticked, withSoon } from './homeLine';
import { holidayDefault } from './holidayRegion';
import { hoursFor } from './hours';
import { expecting, kidMarks, loadStore, meBirth, twinsOne, unborn, zhuFor, type Jia } from './jia';
import { CHONG, dayGz } from '../domain/ganzhi';
import { forName, pickDefaults } from './pickArgs';
import { sameSang } from '../domain/familyDays';
import { askedNone, askedOnes, biz, caresHair, comingDates, dayHere, lastEvent } from './picked';
import { readRemind } from './remindStore';
import { hitsZhi } from './hitsZhi';
export { hitsZhi };

const DIGEST = 'huangli.digest.v6';
/** 这天的钟点按「我家」去掉冲主事的人的（L02-K：提醒叫他 15–17 点办事，首页说这个时辰冲他）。 */
export function mineHours<T extends PackedHours>(x: T): T & { h?: string; v?: string; worst?: string; /** 挑了好钟点以后别的要避开的 */ rest?: string; go?: GoDay; off?: string[] } {
  if (!x.z) return x;
  const s = loadStore(), hours = openHours(x), offs = hoursFor(hours, s.sets[s.cur] ?? {}).off, off = offs.map((o) => o.zhi), g = goodHours(hours, new Set(off));
  return { ...x, h: g.h || undefined, v: g.v || undefined, worst: g.w || undefined /* 不叫 w：那是「周几」，盖掉了提醒里就写成 undefined */, rest: g.no || undefined, go: goDay(hours, offs), off };
}
/** 往后 35 天每天一句，钟点已按我家；用掉七天才再取，约一周取一次。 */
export const digest = async (): Promise<DigestDay[]> => (await stored()).slice(0, 35).map(mineHours);
/** 再往后到第 90 天，只有 App 里有，给桌面小组件的：一个多月没打开也接得上（r31j-1）。 */
export const farDigest = async (): Promise<DigestDay[]> => (await stored()).slice(35).map(mineHours);
// 同时有几处要的，只问一遍
let going: { at: string; p: Promise<DigestDay[]> } | undefined;
function stored(): Promise<DigestDay[]> {
  const today = nowClock().day, tzn = tzName(today) ?? '', at = `${today}|${tzn}`;
  if (going?.at !== at) { const p = load(today, tzn).finally(() => { if (going?.p === p) going = undefined; }); going = { at, p }; }
  return going.p;
}
async function load(today: string, tzn: string): Promise<DigestDay[]> {
  let left: DigestDay[] = [];
  const n = hasNativeBridge() ? 90 : 35;
  try {
    const x = JSON.parse(localStorage.getItem(DIGEST) ?? 'null') as { tzn: string; rules: string; days: DigestDay[] } | null;
    left = x && x.tzn === tzn && x.rules === RULESET_TAG ? x.days.filter((d) => d.d >= today) : [];
    if (left[0]?.d === today && left.length >= n - 7) return left;
  } catch { /* 坏了就重取 */ }
  try { for (const k of ['huangli.digest.v1', 'huangli.digest.v2', 'huangli.digest.v3', 'huangli.digest.v4', 'huangli.digest.v5']) localStorage.removeItem(k); } catch { /* 存不了的也清不了 */ }
  try {
    const { days } = await readCalendar<{ days: DigestDay[] }>(`/api/almanac/digest?d=${today}${tzn ? `&tzn=${encodeURIComponent(tzn)}` : ''}${n > 35 ? `&n=${n}` : ''}`);
    try { localStorage.setItem(DIGEST, JSON.stringify({ tzn, rules: RULESET_TAG, days })); } catch { /* 存不了下次再取 */ }
    return days;
  } catch (e) {
    if (left[0]?.d === today) return left; // 断网：手机里剩下的照用
    throw e;
  }
}

const gapDays = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const ID = new Map([...BIG_NAME, ...EVENT_LIST.flatMap((e): [string, EventId][] => [[showLabel(e.label), e.id], [e.label, e.id]])]);
/** 那天已经有定好的正事（考试、回程、婚礼）：往后几天别再推别的事（r06-N5、r07-N6）。 */
export const busyOn = (today: string, d: string): boolean => { const h = homeNow(today); return !!dueOn(h, d) || dueOn(h, new Date(Date.parse(`${d}T00:00:00Z`) + 864e5).toISOString().slice(0, 10))?.event === 'kaoshi' /* 考前一天（r06-31-4） */; };
/** 理发、约饭这类小事不往那天排的：考试、婚礼、手术那天（和考前一天），冲「你」那天；理发、洗头另避开手术后养着的半个月，看的是要去的那天，不是今天（10g-C：手术当晚约他三天后剪头）。 */
export const bigOn = (today: string, d: string, e?: EventId): boolean => { if (dayGz(d)[1] === hitsZhi('titou', today) || ((e === 'titou' || e === 'muyu') && healing(d))) return true; const x = dueOn(homeNow(today), d); return x ? x.event === 'kaoshi' || x.event === 'dinghun' /* N25f-7 */ || (x.event === 'jiaqu' && x.name !== '领证') || !!x.sang || /术$|面试/.test(x.name) : busyOn(today, d); };
/** 那天是忌日、做七：给叫法（「外婆的忌日」「六七」）；四十天以内的。挑日子的几排都写一声，不加粗、不当最近的推（N37g-1、N26g-3）。 */
export const sangOn = (today: string, d: string): string => homeNow(today).days.find((x) => x.date === d && x.sang)?.name ?? '';
/** 理发、约饭这类小事，自己有大事的那天都不推（签约、搬家也算）；「这一周」照列，写明那天另有事。 */
export const noLittle = (today: string, d: string, e?: EventId): boolean => bigOn(today, d, e) || busyOn(today, d) || !!homeNow(today).sad?.(d) /* 做七没完的（N26-2） */;
/** 小事让开的那天是为什么：定了哪件说哪件。 */
export const littleWhy = (today: string, d: string): string => {
  const h = homeNow(today), x = dueOn(h, d), n = dueOn(h, new Date(Date.parse(`${d}T00:00:00Z`) + 864e5).toISOString().slice(0, 10));
  return x && !x.sang ? `那天你定了${x.name}` : x ? `那天是${x.name}` /* 只有一天的，不说「那几天」（盲审五 w26m-3） */ : h.sad?.(d) ? '家里那几天有事' : n?.event === 'kaoshi' ? `第二天有${n.name}` : dayGz(d)[1] === hitsZhi('titou', today) ? '这天冲你' : '挨着定好的正事';
};
/** 家里的情况，每天一句和今日页首句都照它说（domain/homeSay.ts）。memo：忌日、做七这些要翻农历算的，首页用存好的那份（homeLine.ts）。 */
export function homeNow(today: string, memo: { name: string; date: string; sang?: boolean; step?: Step }[] = soonSaid()): Home {
  const s = loadStore();
  const j = s.sets[s.cur] ?? {};
  // 替客人记的丧事不是自家的：不算家里有白事、不叫他上香；做七那几天只倒数、提醒，不进自己的日子（盲审三 t09m-H2）
  const own = comingDates('').filter((x) => !(x.guest && isMemo(x))).map((x) => (x.guest ? { ...x, sang: false } : x));
  const mine = meBirth(j);
  const babies = j.pregnant ? [] : (j.kids ?? []).map((k) => k.birth).filter((b) => /^\d{4}-\d{2}-\d{2}$/.test(b) && b <= today);
  const kai = own.filter((x) => x.event === 'kaiye' || x.name === '年后开工' /* 存着不带事项 */), isAgain = (x: { name: string }) => /开工|复工|开年|年后/.test(x.name);
  const open = kai.find((x) => x.date > today && !isAgain(x)), r = readRemind();
  const bai = own.filter((x) => x.sang && !AHEAD.includes(x.event ?? ''));
  const sang = [...jiPast(), ...memo.filter((x) => x.sang).map((x) => x.date), ...bai.map((x) => x.date)];
  const qi = (d: string) => mournYear(d, 100) || bai.some((x) => !/忌日|周年/.test(x.name) && Math.abs(gapDays(x.date, d)) <= 7), sad = (d: string) => sang.includes(d) || qi(d);
  return {
    born: memo.filter((x) => /生日$/.test(x.name)), // 首句已由倒数那行说了，只用来不说店里的事（r18c-3）
    days: [...memo.filter((x) => x.sang), ...own.filter((x) => !(x.sang && memo.some((v) => v.sang && v.date === x.date && sameSang(v.name, x.name))) /* 「亲人头七」和「头七」是一件（盲审 s10） */).map((x) => ({ ...x, on: x.date, date: dayHere(x, today) /* 单按国内时间定的，照那边的今天、明天算 */, a: answerOf(x) })).filter((x) => x.date >= today && (!x.a || (x.date < nowClock().day && x.a !== 'moved') /* 补记前几天的，当天看到什么就写什么（r04-32-2） */) /* 点了「办完了」的不再叫人别忘了去（L03-D） */).map(({ name, date, on, sang, event, every, mine, guest, sheet, hour }) => ({ name, date, sang, event, every, mine, guest, ...(sheet ? { sheet } : {}), ...(hour ? { hour } : {}), ...(on === date ? {} : { on }), ...((o) => (o ? { out: o } : {}))(outOf({ name, date }, nowClock().day)) }))],
    steps: memo.flatMap(({ date, step }) => (step ? [{ date, ...step }] : [])),
    kid: (d) => { for (const k of twinsOne((j.kids ?? []).filter((x) => !unborn(j, x, today) /* 预产期没到的不先道喜 */))) { const m = /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && kidMarks(k.birth).find(([, v]) => v === d); if (m) return { who: k.name, what: m[0] }; } return undefined; },
    minor: (d) => !!mine && `${Number(mine.slice(0, 4)) + 18}${mine.slice(4)}` > d,
    preg: (d) => expecting(j, d),
    away: ((xs) => (d: string) => xs.some(([a, b]) => d > a && d < b))(awayDays(own)),
    homing: ((xs) => (d: string) => xs.some(([a, b]) => d >= a && d < b))(awayDays(own, true)),
    yue: (d) => !!(j.birth || j.nvBirth) /* 大人一个都没填：填的人多半是爷爷奶奶，不当他在坐月子（盲审七 y02f-4） */ && babies.some((b) => d >= b && gapDays(d, b) < 42 && !(mine && Number(b.slice(0, 4)) - Number(mine.slice(0, 4)) >= 46)) /* 自己大宝宝四十六岁以上的是爷爷奶奶，不按坐月子说（盲审 s02） */,
    open: open?.date,
    did: open && ticked(open),
    // 过世当天算第一天，满一百天为止（原来到七七，D-0047 第 155 条）
    sad, qi,
    rested: (d) => ((x) => (!x ? '' : x.event === 'kaoshi' ? '考完就好，好好放松' : '辛苦了，好好歇着'))(own.find((x) => x.date === d && !!answerOf(x) && answerOf(x) !== 'moved' && (isCare(x.name, x.event) || (isSecret(x.name, x.event) && !AHEAD.includes(x.event ?? '') /* 备寿衣不是遭了难 */) || x.event === 'kaoshi') && !VAX.test(x.name))),
    year: mournYear,
    mourn: (d) => sad(d) || sang.some((x) => Math.abs(gapDays(d, x)) <= 7),
    shop: ((d) => (kai.some((x) => x.date === d && isAgain(x)) ? undefined : d))(eventState('kaiye', today).last),
    again: kai.find((x) => x.date > today && isAgain(x))?.date,
    fin: (d) => own.find((x) => x.date === d && x.event && !LITTLE.has(x.event) && answerOf(x) && answerOf(x) !== 'moved'),
    off: (d) => { const r = holidayDefault(); const t = r && peekHoliday(d, r); return !!t && t !== '调休上班'; },
    // 刚办完的、已经定了哪天的，别的天都不再说宜做这件（L03-B：一边叫今天去剪，一边说还有 6 天）
    done: (l, d) => { const e = ID.get(l); if (!e) return false; const s = eventState(e, d); return s.rest || !!s.next || (e === 'dinghun' && ((j2) => j2.rest || !!j2.next)(eventState('jiaqu', d))) /* 领了证、定了婚礼的，不再举订婚（r15h-3） */; },
    rest: (l, d) => { const e = ID.get(l); return !!e && (eventState(e, d).rest || (/^(titou|titai|manyue|bairi|guanji)$/.test(e) && sad(d)) /* 做七没完，宜栏不举理发（N26-2） */); },
    zao: r.zao,
    trade: biz() || !!r.ya || !!r.moon || !!r.gods?.length || lastEvent() === 'jisi' || !!j.places?.some((p) => p.shop),
    noHair: !caresHair(),
    hairFor: ((n, z, o) => (d) => n || (z && z === dayGz(d)[1] && CHONG(z) !== o ? '家里别人' : ''))(forName('titou', j, today), hitsZhi('titou', today), pickDefaults('titou', j, today).otherGz?.[1]),
    hairRare: askedNone(),
    asks: ((f) => (l: string) => { const e = ID.get(l); return !!e && f(e); })(askedOnes()),
    wed: !j.single && (!!j.pregnant || (j.kids ?? []).some((k) => k.birth <= today) || own.some((x) => x.event === 'jiaqu' && x.name !== '领证' && x.date < today) || readFamily().some((x) => x.kind === 'wed')),
  };
}

/** 当天那件小事和哪件大事是一回事（会朋友＝宴客）：按他算不宜的换一件，页面和提醒都要问过它（N11g-7）。 */
export const tipEvent = (leaf: AlmanacLeafData): EventId | undefined => ID.get(leafDay(leaf).p.k ?? '');
/** 手上已有这天撕页的（今日页、宿曜页、分享图）：当场给出和提醒、小组件同一份的料。tiers 按我家合看过的等级。 */
export const mineDay = (leaf: AlmanacLeafData, tiers: AlmanacLeafData['tiers'], home: Home): DigestDay => mineDays([leafDay(leaf)], (_d, l) => tiers?.[ID.get(l)!], home)[0];
/** 提醒、小组件用的每天一句：先按家里的情况改写；填了「我家」的，宜的事、小事按我家再筛一遍（和今日页常看同一个接口），取不到就照通用的。 */
/** quiet：给锁屏通知、小组件的，不想让旁人看见的事（domain/secret.ts）不提（N20-4）。some：只要这几天的（从早到晚，可以不连着），不给就是往后 35 天。 */
export async function myDigest(quiet = false, some?: DigestDay[], /** 取不到就报错，不拿通用的充数 */ strict = false, /** 按谁算；不给就是「我家」 */ who?: Jia): Promise<DigestDay[]> {
  const days = some ?? await digest();
  const s = loadStore();
  const jia = who ?? s.sets[s.cur] ?? {};
  const today = nowClock().day;
  await withSoon(today, 35);
  const home = homeNow(today);
  if (quiet) home.days = home.days.map((x) => (offLock(x.name, x.event) ? { ...x, name: HUSH } : x)); // 那天还是说有件事，和首页同一句，只是不写名字
  if (quiet) home.noYun = !yunShown();
  // 响的时候、打开的时候好钟点已经过了的，不叫人今天去；理发只有清早能用的，提醒里带上钟点（N36-A）。没填「我家」的只问宜的那几件
  const now = nowClock(), set = quiet ? readRemind().daily ?? '' : '', ring = set && !eveningAt(set) ? Number(set.slice(0, 2)) : 0, all = !!zhuFor(jia);
  const tier = new Map<string, string>(), cut = new Map<string, string>(), mv = new Map<string, string>();
  try {
    for (let i = 0, part: DigestDay[]; i < days.length; i += part.length) {
      part = days.slice(i).filter((x) => gapDays(x.d, days[i].d) < 8);
      // 接口一次最多 8 天 16 件；没选新人生肖的婚嫁没有结论，不问
      const items = [...new Set(part.flatMap((x) => [...x.yi, ...(all || x.k ? ['理发剃头'] : []), ...(all ? [...BIG4, ...x.ji, ...(x.p.k ? [x.p.k] : [])] : [])]))].flatMap((l) => { const e = ID.get(l); if (!e) return []; const a = pickDefaults(e, jia, today); return e === 'jiaqu' && !a.couple ? [] : [{ l, e: e as EventId, couple: a.couple, zhu: a.zhu }]; });
      for (let k0 = 0; k0 < items.length; k0 += 16) {
        const some = items.slice(k0, k0 + 16);
        const r = await fetchOften(part[0].d, gapDays(part[part.length - 1].d, part[0].d) + 1, some.map(({ e, couple, zhu }) => ({ e, couple, zhu })));
        for (const d of r.days) d.tiers.forEach((t, k) => {
          const e = some[k].e;
          tier.set(`${d.date}|${some[k].l}`, /吉/.test(t.tier) && goneToday(e, t, d.date === now.day ? Math.max(ring, now.h) : ring) ? '平' : t.tier);
          if (e === 'banjia' && t.only) mv.set(d.date, t.only); // 平常办事的钟点不是搬家的（r33c-3）
          if (cutEarly(e, t)) { cut.set(d.date, t.only!); if (/吉/.test(t.tier)) tier.set(`${d.date}|${some[k].l}`, '平'); }
        });
      }
    }
  } catch (e) { if (strict) throw e; /* 断网：照通用的，家里的事照说 */ }
  return mineDays(southern() ? days.map(({ u: _, ...x }) => x) : days, (d, l) => tier.get(`${d}|${l}`), home).map((x) => ({ ...x, ...(cut.has(x.d) ? { cut: cut.get(x.d) } : {}), ...(mv.has(x.d) ? { mv: mv.get(x.d) } : {}) }));
}
