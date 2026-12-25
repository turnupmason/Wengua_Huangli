/**
 * 「我的」里「一年到头」（r24、r34）：一年只用几回的人，把一年里要提前备的几件排成一张，一次放进手机日历。家里人用、开店开厂各一组，同一个件。
 * 日子都从现成的来：节从 domain/season.ts，放假收工、年后开工从定好的日子，合同到期从「家里的日子」；过年安排放过的，当天不再响第二声。
 */
import { nowClock } from '../domain/almanacShared';
import { shareBase } from '../domain/shareBase';
import { gap, occurrences, plus } from '../domain/familyDays';
import { guonian } from '../domain/guonian';
import type { IcsDay } from '../domain/ics';
import { seasonHour } from '../domain/season';
import { readFamily } from './family';
import { nianPut } from './guonian';
import { openDates, readAsk } from './homeLine';
import { dayHours, myFests } from './homePlan';
import { calIn } from './nextAsk';
import { biz } from './picked';
import { readRemind } from './remindStore';

export type Round = 'home' | 'shop';
const KEY = 'huangli.round.v1';
export const readRound = (): Round | '' => { try { const x = localStorage.getItem(KEY); return x === 'home' || x === 'shop' ? x : biz() ? 'shop' : ''; } catch { return ''; } };
export const putRound = (x: Round) => { try { localStorage.setItem(KEY, x); } catch { /* 下次再问一回 */ } };

/** ahead：提前几天说一声；prep：那时备什么。date 空着：日子要自己定（ask 点去哪里定）。 */
export interface RoundRow { key: string; name: string; date: string; ahead: number; prep: string; hash: string; /** 还没定的，写哪天该定 */ ask?: string; /** 已经单独放进手机日历的 */ put?: boolean }
const FEST: Record<Round, [key: string, name: string, ahead: number, prep: string][]> = {
  home: [
    ['qingming', '清明', 10, '哪天去扫墓、谁一起去先说好，路远的先买票'],
    ['duanwu', '端午', 7, '粽子订好或糯米、粽叶买好，回家的先看票'],
    ['zhongqiu', '中秋', 14, '月饼、给长辈的礼先订，寄的提前一周发'],
    ['chongyang', '重阳', 5, '给家里老人打个电话，约哪天吃饭'],
    ['dongzhi', '冬至', 3, '饺子、汤圆备好，拜祖先的东西买齐'],
    ['chuxi', '除夕', 21, '车票、年夜饭先定，年货分两回买'],
  ],
  shop: [
    ['qingming', '清明', 10, '哪天放假先贴出来，赶的货往前排'],
    ['duanwu', '端午', 14, '给大家的粽子先订，放假、加班怎么排说清楚'],
    ['zhongqiu', '中秋送礼', 21, '客户、供货的、自己人各送什么，月饼先订量'],
    ['weiya', '尾牙', 14, '收工饭订几桌、请哪些人，拜土地公的东西备好'],
  ],
};
const own = (today: string, name: string) => openDates(today).find((x) => x.name === name && !x.event);
export function roundRows(kind: Round, today: string): RoundRow[] {
  const g = guonian(today, readRemind().zao), fests = myFests(today);
  const rows = FEST[kind].flatMap(([key, name, ahead, prep]): RoundRow[] => { const s = fests.find((x) => x.key === key); return s ? [{ key, name, date: s.date, ahead, prep, hash: key === 'chuxi' || key === 'weiya' ? `#/guonian?k=${key}` : `#/today?d=${s.date}`, put: g.rows.some((r) => r.date === s.date) && nianPut(g) }] : []; });
  if (kind === 'shop') {
    const eve = g.eve > today ? g.eve : guonian(plus(today, 16)).eve;
    for (const [key, name, ask, ahead, prep] of [['shou', '放假收工', plus(eve, -35), 14, '工钱、年终结清，大家的票买了没'], ['kai', '年后开工', plus(eve, -21), 7, '问清谁哪天回来，机器先空转试一遍']] as const) {
      const x = own(today, name), to = `#/pick?e=kaiye&n=${encodeURIComponent(name)}`;
      rows.push(x ? { key, name, date: x.date, ahead, prep, hash: x.hash, put: calIn(x) } : { key, name, date: '', ahead: 0, prep, hash: to, ask: ask > today ? ask : plus(today, 1) });
    }
    const deal = readFamily().filter((x) => /合同/.test(x.name)).map((x) => ({ x, o: occurrences(x, today)[0] })).filter(({ o }) => o);
    for (const { x, o } of deal) rows.push({ key: `deal${x.id}`, name: o.title, date: o.date, ahead: 30, prep: '续不续、租金涨不涨，先和房东谈', hash: '#/wode?to=family', put: (readAsk()['历家'] ?? '').split('|').includes(`${x.name}${x.m}-${x.d}`) });
  }
  return rows.sort((a, b) => (a.date || a.ask!).localeCompare(b.date || b.ask!));
}
/** 一年一次：每件提前几天响一声，前一晚再响一声；没定的，到该定的那天说一声。 */
export async function roundIcs(kind: Round): Promise<IcsDay[]> {
  const today = nowClock().day, rows = roundRows(kind, today).filter((r) => !r.put || r.date > plus(today, r.ahead));
  const fests = myFests(today), hours = await dayHours(rows.flatMap((r) => r.date || [])).catch(() => ({} as Record<string, string | undefined>));
  const url = (hash: string) => `${shareBase()}${hash}${hash.includes('?') ? '&' : '?'}from=cal`;
  return rows.map((r, i): IcsDay => {
    if (!r.date) return { title: `${r.name}哪天，该定了`, date: r.ask!, morning: true, note: `${r.prep}。`, url: url(r.hash) };
    const s = fests.find((x) => x.key === r.key), at = s ? seasonHour(s, hours[r.date]) : '';
    // 别处已经放过、前一晚会响的：这里只提前几天说一声
    return { title: r.name, date: r.date, uid: `${r.date.replace(/-/g, '')}-${r.key}-round`, ...(gap(r.date, today) > r.ahead ? { ahead: r.ahead } : {}), ...(r.put || rows.slice(0, i).some((x) => x.date === r.date) /* 收工就定在尾牙那天的，前一晚只响一声 */ ? { quiet: true as const } : {}), note: [`先备好：${r.prep}`, at].filter(Boolean).join('。\n') + '。', url: url(r.hash) };
  });
}
