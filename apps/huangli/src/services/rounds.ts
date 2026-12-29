/** 一回接一回的事，下回还没定的有哪几件（39i-1）。首页「接下来」、前一晚的提醒、办完那张卡都问它；下回是哪天在 goodDays.ts nextRounds。 */
import type { EventId } from '../domain/almanacShared';
import type { Hobby } from '../domain/talk';
import { AGAIN, giftOf } from '../domain/after';
import { homeNow } from './digest';
import { readDrive, trips } from './drive';
import { answerOf, eventState } from './homeLine';
import { comingDates, daysTo } from './picked';

/** 约会、相亲、见家长、办酒席的不算一回接一回；办完那张卡和下面那几行都问它。 */
export const isAgain = (x: { name: string; event?: EventId; sang?: boolean }): boolean => !!x.event && x.event in AGAIN && !x.sang && !giftOf(x.name, x.sang) /* 办酒席的一年没几回 */ && !/约会|相亲|见家长/.test(x.name);
/** 常做的事，上回办过（没去成也算）、下回还没定的（39i-1：答完「钓得不错」没点「就定」就关掉，下回哪天整张没了）；理发半个月以后、出门的要两个月里走过两趟才算；坐月子、办丧事、病着的不提。 */
export function openRounds(today: string): { event: EventId; name: string; date: string }[] {
  const h = homeNow(today), all = comingDates('');
  if (h.sad?.(today) || h.yue?.(today) || eventState('titou', today).nurse) return [];
  const go = trips().filter((x) => x.date <= today), often = !readDrive().on && go.length > 1 && daysTo(go.at(-1)!.date, go.at(-2)!.date) <= 60;
  return [...new Set(all.map((x) => x.event))].flatMap((event) => {
    const xs = all.filter((x) => x.event === event && !x.sang), x = xs.filter((v) => v.date < today || (v.date === today && !!answerOf(v))).pop();
    if (!event || !x || xs.some((v) => v.date > x.date) || daysTo(today, x.date) > 60) return [];
    return (event === 'titou' ? daysTo(today, x.date) >= 14 : event === 'chuxing' ? often : isAgain(x)) ? [{ event, name: x.name, date: x.date }] : [];
  });
}
/** 前后两个月里办过、定过的，最近那件是钓鱼、出去玩、约饭还是种花；周末前一晚那句照它说（39h-2）。 */
export const hobbyOf = (today: string): Hobby | undefined => comingDates('').filter((x) => !x.sang && Math.abs(daysTo(today, x.date)) <= 60).flatMap((x): Hobby[] => (/钓/.test(x.name) || x.event === 'diaoyu' ? ['diaoyu'] : /爬山|登山|徒步|露营|旅游|旅行|自驾|滑雪|出去玩/.test(x.name) ? ['play'] : x.event === 'yanke' && isAgain(x) && /约|饭|聚/.test(x.name) ? ['yanke'] : x.event === 'zaihua' ? ['zaihua'] : [])).pop();
