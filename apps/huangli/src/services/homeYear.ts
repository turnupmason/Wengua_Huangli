/**
 * 我们家的一年（D-0040 第六节，会员的年付理由）：从今天到明年这个月底，家里的日子、节令、定好的日子按月排在一张上，
 * 每个日子配好哪天过、几点、冲到家里谁；谁犯太岁。全部在本机算，只有钟点问服务器（和每天一句同一处算）。带历法库，按需加载。
 */
import { Solar } from 'lunar-javascript';
import '../domain/lunarCache';
import { farZone, placeName } from '../domain/placeClock';
import { nowClock } from '../domain/almanacShared';
import { gap, mdOf, occurrences, plus, sameSang, weekendBefore, weekOf, xiangSay, zuoqiAhead } from '../domain/familyDays';
import { shenDays } from '../domain/lunarNext';
import { seasonHour } from '../domain/season';
import { zhiOf } from './family';
import { jotBig } from '../domain/homeSay';
import { chongSay, dayHours, familyAll, followRows, homeAll, hourSay, hourTaken, sheetHour, isZhousui, loadYan, myFests, sangHours, yanBad } from './homePlan';
import { readRemind } from './remindStore';
import { fanTaisui, taisuiLight, yearGz, type Jia } from './jia';
import { monthRows, openDates, outOf } from './homeLine';
import { badHour, dayGap, graveless } from './picked';
import { badLines } from './pickedCheck';

export interface YearRow { date: string; title: string; kind: 'home' | 'fest' | 'pick'; sang?: boolean; /** 拜的神：哪天是公开的，免费也写几号（N15f-2） */ god?: true; lunar?: string; /** 哪天过、习俗、冲谁，一句一条 */ says: string[]; /** 这天几点好（定好的日子、有事要挑钟点的节） */ hour?: string }
export interface YearMonth { ym: string; rows: YearRow[] }

/** 明年这个月的最后一天：年底打印出来，正好盖住下一整年。 */
export const yearEnd = (today: string) => { const [y, m] = today.split('-').map(Number); return new Date(Date.UTC(y + 1, m, 0)).toISOString().slice(0, 10); };

/** 这张表上的节：从今天排十三个月，头尾挨着的（除夕当天看）明年那一回也列（盲审三 t19m-M4：小年都有，偏偏少了除夕、初一）。 */
const fests = (today: string) => { const first = myFests(today, true), end = yearEnd(today), later = new Date(Date.parse(today) + 330 * 864e5).toISOString().slice(0, 10); return [...first, ...myFests(later, true).filter((s) => s.date <= end && !first.some((x) => x.key === s.key && x.date === s.date))].sort((a, b) => a.date.localeCompare(b.date)); };
const FROM_DAY = '过世当天算第一天，';
/** 按月排好，近的在前；没有日子的月份不列。hours：那天办事的好时辰「9–11 点」；picks：定好的日子要说的钟点；incense：忌日几点上香（只到下午 5 点以前那一段，和办事的钟点不是一回事）。 */
export function homeYear(today: string, j: Jia, hours: Record<string, string | undefined> = {}, picks: Record<string, string> = {}, incense = hours): YearMonth[] {
  const end = yearEnd(today), bad = yanBad(); // 没查到宜不宜请客的先不写提前过（N05-2）
  const hit = (d: string) => chongSay(d, today, false, true).replace(/^这天(.*)，平常过日子照常$/, '$1，照常过'); // 表头说了写冲谁，过节、生日也写（盲审四 v13m-3）
  const kids = homeAll(today, j).filter((h) => h.kid);
  const home = kids.map((h): YearRow => ({ date: h.date, title: h.title, kind: 'home', says: [h.kid!, hit(h.date)].filter(Boolean) })).concat(familyAll(today, j).flatMap((x) => [...zuoqiAhead(x, today), ...occurrences(x, today, 2)].map((o): YearRow => {
    const early = x.kind === 'birth' && o.date > today ? weekendBefore(o.date, today, zhiOf(x), bad) : undefined;
    return { date: o.date, title: o.title, kind: 'home', ...(x.kind === 'ji' ? { sang: true } : {}), ...(o.lunar ? { lunar: o.lunar } : {}), says: [o.note, early?.say, x.kind === 'god' ? '香烛果品前一晚备好' : hit(o.date)].filter((s): s is string => !!s), ...(x.kind === 'ji' && incense[o.date] ? { hour: graveless(o.date)(xiangSay(incense[o.date]!)) } : {}) };
  }).filter((r) => !isZhousui(kids, r))));
  const taken = hourTaken(today);
  const fest = fests(today).map((s): YearRow => { const at = taken.has(s.date) ? '' : seasonHour(s, hours[s.date]); return { date: s.date, title: s.name, kind: 'fest', says: [s.what.replace(/。$/, ''), hit(s.date)].filter(Boolean), ...(at ? { hour: at } : {}) }; });
  // 定好的事撞上忌日：和定日页、过年安排一样说一声（盲审五 w26m-3）；几点上香紧挨着的忌日那行写着，这里不另说（w54m-3）
  const alsoJi = (x: { date: string; event?: string; sang?: boolean }) => { const ji = x.event && !x.sang && x.event !== 'jisi' && x.event !== 'saomu' && home.find((h) => h.sang && h.date === x.date); return ji ? `这天也是${ji.title}` : ''; };
  // 丧事日课单里的「头七」和家里日子的「父亲头七」是同一天同一件，只留写了是谁的那行
  const pick = [...openDates(today).filter((x) => !x.every), ...monthRows(today)] /* 每月都记的只列下一回，这回交了的列下个月那回（盲审三 t26m-6） */.filter((x) => !(x.sang && home.some((h) => h.sang && h.date === x.date && sameSang(h.title, x.name)))).map((x): YearRow => ({ date: x.date, title: x.name, kind: 'pick', ...(x.sang ? { sang: true } : {}), says: [alsoJi(x), x.event || jotBig(x) ? chongSay(x.date, today, x.sang, false, x.event) : x.sang ? '' : hit(x.date) /* 自己记的也写（盲审四 v26m-M3） */].filter(Boolean), ...(picks[x.key] ? { hour: picks[x.key] } : {}) }));
  // 勾过的神也排进来（N15-4）；拜天公那天节令里已经有了，不重说
  const gods = shenDays(readRemind().gods ?? [], today).filter((g) => !(g.name === '玉皇上帝' && fest.some((f) => f.date === g.date))).map((g): YearRow => ({ date: g.date, title: g.what ?? `${g.name}神诞`, kind: 'home', god: true, lunar: g.lunar, says: ['香烛果品前一晚备好'] }));
  // 迎财神就是正月初五：节令那一行已经写了，两行并成一行，要备的跟过去
  const cai = [...home, ...gods].filter((g) => g.title === '迎财神' && fest.some((f) => f.date === g.date));
  for (const f of fest) if (cai.some((g) => g.date === f.date)) f.says.push('香烛果品前一晚备好');
  // 车险续保这类替他排好的（N02-13）
  const follow = followRows(today).map((f): YearRow => ({ date: f.date, title: f.name, kind: 'pick', says: [f.note.replace(/。$/, '')] }));
  // 「过世当天算第一天」一位老人只说一回（App 实拍 72）
  const told = new Set<string>(), once = (r: YearRow): YearRow => { const k = r.title.replace(/([头二三四五六七]七|百日)$/, ''), on = r.says.some((s) => s.startsWith(FROM_DAY)); if (!on) return r; if (!told.has(k)) { told.add(k); return r; } return { ...r, says: r.says.map((s) => s.replace(FROM_DAY, '')) }; };
  const by = new Map<string, YearRow[]>();
  for (const r of [...pick, ...follow, ...home, ...gods, ...fest].filter((x) => x.date <= end && !cai.includes(x)).sort((a, b) => a.date.localeCompare(b.date))) by.set(r.date.slice(0, 7), [...(by.get(r.date.slice(0, 7)) ?? []), once(r)]);
  return [...by].map(([ym, rows]) => ({ ym, rows }));
}

/** 这一年、下一年（立春起算）谁犯太岁，一年一句；都不犯的也说一句。家里没填生年的给空。 */
export function taisuiSay(today: string, j: Jia): string[] {
  const from = (y: number) => Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable()['立春'].toYmd() as string;
  const y0 = Number(today.slice(0, 4)) - (today < from(Number(today.slice(0, 4))) ? 1 : 0);
  const out = [y0, y0 + 1].map((y) => {
    const zhi = yearGz(`${y}-06-01`)![1];
    const at = y === y0 ? today : from(y);
    // 同一样的几位合着说，不一人一遍（盲审七 y13m-11）
    const fan = fanTaisui(j, zhi, at), light = taisuiLight(j, zhi, at), who = (xs: { name: string }[]) => xs.map((x) => x.name).join('、'), ben = who(fan.filter((x) => x.kind === '值')), chong = who(fan.filter((x) => x.kind !== '值'));
    const all = [ben && `${y === y0 ? '今年' : ''}是${ben}的本命年`, chong && `${chong}冲太岁`, ...[...new Set(light.map((x) => x.kind))].map((k) => `${who(light.filter((x) => x.kind === k))}和太岁轻微不合（${k}）` /* 「刑、破太岁」两个字吓人（r01-30-7） */)].filter(Boolean);
    return all.join('，');
  });
  // 两段都有的，后一段不再写一遍是哪天
  return [out[0] && `${y0 + 1}年${mdOf(from(y0 + 1))}立春以前：${out[0]}` /* 二月下旬看，光写「2月4日」像已经过去的那个（盲审六 x05m-9） */, out[1] && `${out[0] ? '' : `${y0 + 1}年${mdOf(from(y0 + 1))}`}立春以后：${out[1]}`].filter(Boolean);
}

/** 节令、定好的日子要用的钟点。断网就不写钟点，日子照排。 */
export async function yearHours(today: string, j: Jia): Promise<{ hours: Record<string, string | undefined>; picks: Record<string, string>; incense: Record<string, string | undefined> }> {
  const ji = familyAll(today, j).filter((x) => x.kind === 'ji').flatMap((x) => [...zuoqiAhead(x, today), ...occurrences(x, today)].map((o) => o.date));
  await loadYan(familyAll(today, j), today);
  const upTo = (xs: string[]) => xs.filter((d) => d <= yearEnd(today));
  const [hours, incense] = await Promise.all([dayHours(upTo(fests(today).filter((s) => s.hour).map((s) => s.date))), sangHours(upTo(ji))]);
  const mine = openDates(today), bad = await badLines(mine);
  // 对他家算凶的先照实说，再说挑几点（和「我的」同一句）
  const own = await Promise.all(mine.map(async (x, i) => [x.key, badHour(bad.get(`${x.event}|${x.date}`), i < 10 ? await (x.sheet && !x.event ? sheetHour(x) /* 照单子里的人算，和单子上一样（盲审七 y07m-1） */ : hourSay(x)).catch(() => '') : '')] as const));
  return { hours, incense /* 分开放：并在一起，腊八撞上忌日就只剩上香那一段（盲审五 w26m-2） */, picks: Object.fromEntries(own) };
}

/** 一行日期：「1月27日（周三）」，哪一页都这样写。 */
export const rowDate = (d: string) => `${mdOf(d)}（${weekOf(d)}）`;
export const monthName = (ym: string, today = nowClock().day) => `${ym.slice(0, 4) === today.slice(0, 4) ? '' : `${ym.slice(0, 4)}年`}${Number(ym.slice(5))}月`;
export const leftDays = (d: string, today: string) => { const n = gap(d, today); return n < 0 ? '已经过了' : !n ? '就是今天' : n === 1 ? '明天' : `还有 ${n} 天`; };
/** 结果当天答过「出了」的，「我的」、提醒里也写出了，不再写「就是今天」（32k-6）。 */
export const dueSay = (x: { name: string; date: string; event?: string }, today: string) => {
  if (outOf(x, today) === '出了') return '已经出了';
  const g = dayGap(x.event, today); // 单按国内时间定的，那边已经是明天了：天数照那边的今天算，和点进去那张卡一样（v19m-2）
  return g ? leftDays(x.date, plus(today, g)).replace(/^还有|^(?=就是|明天)/, `按${((z) => (z ? placeName(z) : '当地'))(farZone(x.event, x.date))}日期$&`) : leftDays(x.date, today);
};
