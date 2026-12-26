/**
 * 「每月一条」（r24）：一年只用几回、没加主屏幕的人，每月 1 号晚上 8 点手机日历响一条，写这个月哪天冲他、想办事挑哪天；点开是 #/yue 那个月。
 * 只要属相。自己定的事、家里人的生日只写进本机生成的日历文件，不进网址（所以这几条网址不带 zi，字由那一页重算）。
 */
import { nowClock } from '../domain/almanacShared';
import { shareBase } from '../domain/shareBase';
import { weekOf } from '../domain/familyDays';
import { CHONG, dayGz } from '../domain/ganzhi';
import type { IcsDay } from '../domain/ics';
import { HUSH, offLock } from '../domain/secret';
import { mineDays, nice, type DigestDay } from '../domain/digest';
import { forMe } from '../domain/forMe';
import { canPush } from '../domain/talk';
import { fetchMonth, readCalendar } from './api';
import { homeNow, myDigest } from './digest';
import { openDates } from './homeLine';
import { homeYear } from './homeYear';
import { loadStore, meBirth, zhuFor } from './jia';
import { talkOn } from './talk';
import { springOf } from './spring';

export interface YueMonth { ym: string; chong: string[]; /** 想办事挑的；没取到不给 */ good?: string[]; fests: { date: string; name: string }[]; own: { date: string; name: string; /** 自己定好的那件事（家里人的生日不算）：标题里写 */ mine?: true }[]; /** 这个月头一个节气，没有节的月份打头说它 */ jq?: { date: string; name: string }; spring?: ReturnType<typeof springOf> }
/** 往后 12 个月：今天是 1 号、晚上 8 点还没到的，从这个月起。 */
export function yueMonths(today: string, h = 0): string[] {
  const [y, m, d] = today.split('-').map(Number), from = d === 1 && h < 20 ? 0 : 1;
  return Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, m - 1 + from + i, 1)).toISOString().slice(0, 7));
}
const daysOf = (ym: string) => Array.from({ length: new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5)), 0)).getUTCDate() }, (_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`);
/**
 * 这几天里真能推给他办事的：「吉利的一天」、有件正经大事能办（光能理发、请客的不算），点开那天首页头一句也不说「大事另挑」「冲你」「办事缓一缓」（r24i-1）。
 * 宜什么、家里的情况、四格、那句话都从首页同一处取。取不到给 undefined。
 */
export async function goodOf(dates: string[]): Promise<Set<string> | undefined> {
  const xs = [...new Set(dates)].sort(), s = loadStore(), jia = s.sets[s.cur] ?? {}, me = meBirth(jia), today = nowClock().day;
  try {
    const parts = await Promise.all(Array.from({ length: Math.ceil(xs.length / 16) }, (_, i) => readCalendar<{ good: DigestDay[] }>(`/api/almanac/digest?on=${xs.slice(i * 16, i * 16 + 16).join(',')}`)));
    const all = parts.flatMap((p) => p.good), yms = [...new Set(all.map((x) => x.d.slice(0, 7)))];
    // 填了我家的按我家再问一遍等级，一个月一串，几个月一起问
    const mine = zhuFor(jia) ? (await Promise.all(yms.map((ym) => myDigest(false, all.filter((x) => x.d.startsWith(ym)), true)))).flat() : mineDays(all, () => undefined, homeNow(today));
    return new Set(mine.filter((x) => nice(x.yi).some((v) => !/理发|吃饭/.test(v)) && canPush(x, talkOn(x, (me && forMe(me, x.d, {})) || undefined)!)).map((x) => x.d));
  } catch { return undefined; }
}
/** 日历那条网址里带的推的那几天（&hao=11.14）：资料被清了，点开还是标题上写的这几天（r24j-1）。只认这个月真有的日子，最多三天。 */
export const haoOf = (hash: string, ym: string): string[] => [...new Set((/[?&]hao=([\d.]{1,8})(?:&|$)/.exec(hash)?.[1] ?? '').split('.').map((n) => `${ym}-${n.padStart(2, '0')}`))].filter((d) => daysOf(ym).includes(d)).slice(0, 3).sort();
/** 那个月的页照网址列的几天说：没过的照列，过了的只提一句；都过了、后来填的生日对不上的，换成现算的。 */
export async function keepHao(m: YueMonth, hao: string[], today: string, birth: boolean): Promise<YueMonth & { was?: string }> {
  if (!hao.length) return m;
  const left = hao.filter((d) => d >= today), gone = hao.filter((d) => d < today), days = `${gone.map((d) => Number(d.slice(8))).join('、')}日`;
  const ok = birth && left.length ? await goodOf(left) : undefined, keep = left.filter((d) => !ok || ok.has(d));
  if (!left.length) return { ...m, was: m.good?.length ? `日历上写的 ${days}过了，这个月还有：` : `日历上写的 ${days}过了。` };
  if (!keep.length) return { ...m, was: '照你现在填的生日重新排过，和日历上写的不一样。' };
  return { ...m, good: keep, ...(gone.length ? { was: `日历上写的 ${days}过了，还剩：` } : {}) };
}
const weekend = (d: string) => /[六日]/.test(weekOf(d));
export async function yueOf(z: string, months: string[], who = '你', from = nowClock().day): Promise<YueMonth[]> {
  const s = loadStore(), rows = homeYear(from, s.sets[s.cur] ?? {}).flatMap((x) => x.rows), shy = openDates(from).filter((x) => offLock(x.name, x.event)).map((x) => x.name);
  // 好日子和月历同一处：黄道日、能办的事不少、不冲他、不是过年和祭祖那几天、不是 1 号（晚上 8 点才响，已经过了）；周末在前，哪些真能推由 goodOf 核
  const cells: Record<string, string[] | undefined> = {};
  const jq: Record<string, { date: string; name: string } | undefined> = {}, fest = new Set(rows.filter((r) => r.sang || r.kind === 'pick' || (r.kind === 'fest' && /^(除夕|大年初一|正月初[二三]|清明|中元)/.test(r.title))).map((r) => r.date)); // 过年那几天、上坟祭祖、忌日、已经定了事的那天不叫人排事
  const take = async (ym: string) => { cells[ym] = await fetchMonth(ym).then((xs) => { const q = xs.find((c) => c.date.startsWith(ym) && c.subKind === 'jq'); jq[ym] = q && { date: q.date, name: q.sub }; return xs; }).then((xs) => xs.filter((c) => c.date.startsWith(ym) && c.date >= from && c.huangdao && !c.baishi && !c.soft && CHONG(dayGz(c.date)[1]) !== z && !fest.has(c.date) && !c.date.endsWith('-01')).map((c) => c.date)).then((xs) => [...xs.filter(weekend), ...xs.filter((d) => !weekend(d))], () => undefined); };
  // 三个月三个月取，不一下子压 12 个；手机里只存得下 6 个月，从远到近，近的留得住
  for (let i = months.length; i > 0; i -= 3) await Promise.all(months.slice(Math.max(0, i - 3), i).map(take));
  const ok = await goodOf(Object.values(cells).flatMap((x) => x ?? []));
  return months.map((ym): YueMonth => {
    const y = Number(ym.slice(0, 4)), sp = springOf(z, y, who), mine = rows.filter((r) => r.date.startsWith(ym));
    return {
      ym, chong: daysOf(ym).filter((d) => d >= from && CHONG(dayGz(d)[1]) === z), ...(cells[ym] && ok ? { good: cells[ym]!.filter((d) => ok.has(d)).slice(0, 3).sort() } : {}),
      fests: mine.filter((r) => r.kind === 'fest').map((r) => ({ date: r.date, name: r.title.replace(/^(.+)，(.+)$/, '$1（$2）') })),
      own: mine.filter((r) => r.kind !== 'fest').map((r) => ({ date: r.date, name: offLock(r.title) || shy.includes(r.title) ? HUSH : r.title, ...(r.kind === 'pick' ? { mine: true as const } : {}) })),
      ...(jq[ym] ? { jq: jq[ym] } : {}),
      ...(sp.date.startsWith(ym) && sp.date >= from ? { spring: sp } : {}),
    };
  });
}
const day = (d: string) => `${Number(d.slice(8))}日`, wd = (d: string) => `${day(d)}（${weekOf(d)}）`, list = (xs: string[], f = day) => xs.map(f).join('、');
/** 那个月先说哪个节：过年、清明、端午、中秋这些在前。 */
const BIG = /除夕|清明|端午|中秋|元宵|冬至|重阳|七夕|腊八|元旦/;
/** 这个月他自己定好的事，最多写两件。 */
const mineOf = (m: YueMonth) => m.own.filter((x) => x.mine);
const NONE = '没有特别突出的日子，办事按事挑';
/** 一条的标题：「2月：4日立春，从这天起你冲太岁；9日、21日冲你，办事挑 14日（周日）」。十二条轮三种说法。有自己定好的事的那个月，先说它（r24i）；不想让人看见的只写「你记下的事」。 */
export function yueTitle(m: YueMonth, who = '你'): string {
  const n = Number(m.ym.slice(5)), fest = m.fests.find((f) => BIG.test(f.name)) ?? m.fests[0] ?? m.jq, c = m.chong, g = (m.good ?? []).slice(0, 2);
  const head = m.spring ? `${day(m.spring.date)}立春，${m.spring.say ? `从这天起${m.spring.say.replace(/，.*$/, '')}` : `${who}今年不犯太岁`}；` : fest ? `${day(fest.date)}${fest.name}；` : '';
  const own = mineOf(m);
  if (own.length) return `${n}月：${[own.slice(0, 2).map((x) => `${day(x.date)}${x.name}`).join('、') + (own.length > 2 ? `等 ${own.length} 件` : ''), m.spring?.say ? `${day(m.spring.date)}立春起${m.spring.say.replace(/，.*$/, '')}` : c.length ? `${list(c)}冲${who}` : '', g.length ? `办事挑 ${list(g)}` : m.good ? NONE : '办事挑哪天，点开看'].filter(Boolean).join('；')}`;
  const no = m.good ? NONE /* 原来「想办事的，点开看」，点开也没有（r24j-4） */ : '想办事挑哪天，点开看';
  const says = [
    `冲${who}的是 ${list(c)}；${g.length ? `想办事挑 ${list(g, wd)}` : no}`,
    `${list(c)}冲${who}，大事避开；${g.length ? `要办事，${list(g, wd)}好` : no}`,
    g.length ? `办事挑 ${list(g, wd)}；${list(c)}冲${who}，别排大事` : `${list(c)}冲${who}，别排大事；${no}`,
  ];
  return `${n}月：${head}${c.length ? says[n % 3] : g.length ? `想办事挑 ${list(g, wd)}` : no}`;
}
export async function yueIcs(z: string, who = '你'): Promise<IcsDay[]> {
  const now = nowClock(), xs = await yueOf(z, yueMonths(now.day, now.h), who, now.day);
  if (xs.some((m) => !m.good)) throw new Error('好日子没取全'); // 这份要用一年，缺了好日子的不发，钮上请他再点一次
  return xs.map((m, i): IcsDay => {
    const said = (r: { date: string; name: string }) => `${day(r.date)}${r.name}`;
    return {
      uid: `${m.ym}-${z}-yue`, date: `${m.ym}-01`, at: [20, 21], every: '晚上', title: yueTitle(m, who),
      note: [m.fests.length && `这个月：${m.fests.map(said).join('、')}。`, mineOf(m).length && m.spring?.say && m.chong.length && `${list(m.chong)}冲${who}，大事避开。` /* 标题那句让给自己的事了 */, m.own.length && `家里和定好的：${m.own.slice(0, 8).map(said).join('、')}。`, m.spring?.note, i === xs.length - 1 && '这是最后一条，点开能接着放往后 12 个月。'].filter(Boolean).join('\n'),
      url: `${shareBase()}#/yue?m=${m.ym}&sx=${encodeURIComponent(z)}${who === '你' ? '' : `&ren=${encodeURIComponent(who)}`}${m.good!.length ? `&hao=${m.good!.map((d) => Number(d.slice(8))).join('.')}` : ''}&from=cal`,
    };
  });
}
