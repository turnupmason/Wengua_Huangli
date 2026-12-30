/** 定好的日子里选日子页头一眼就要的几样小的；整张卡在 PickedDays.tsx，画完再取。 */
import { lazy } from 'react';
import { EVENT_LIST, nowClock, showLabel, type EventId } from '../domain/almanacShared';
import { isOwnOne, sameErrand } from '../domain/after';
import { dateLabel } from '../domain/calendarShare';
import { yearOf } from '../domain/familyDays';
import { openDates } from '../services/homeLine';
import { loadStore } from '../services/jia';
import type { Coming } from '../services/picked';
import { tidyUser, withGo } from './tidy';

export const Dropped = lazy(() => import('./NextThing').then((m) => ({ default: m.Dropped })));
export const DoneEarly = lazy(() => import('./NextThing').then((m) => ({ default: m.DoneEarly })));
export const DoneAsk = lazy(() => import('./NextThing').then((m) => ({ default: m.DoneAsk })));
export const CalBirth = lazy(() => import('./NextThing').then((m) => ({ default: m.CalBirth })));
export const HoldPlan = lazy(() => import('./NextThing').then((m) => ({ default: m.HoldPlan })));
export const SentTicks = lazy(() => import('./NextThing').then((m) => ({ default: m.SentTicks })));
export const FromCal = lazy(() => import('./NextThing').then((m) => ({ default: m.FromCal })));
export const BackBy = lazy(() => import('./Nexts').then((m) => ({ default: m.BackBy })));
/** 页面上的叫法和事项名不同时（领证、近视手术、回老家）才另记；两处定日按钮都用它。 */
export const askedName = (event: EventId, label: string) => (label !== showLabel(EVENT_LIST.find((e) => e.id === event)!.label) ? label : undefined);
/** 入学、考试分得清是哪个孩子的：dian 是正在看的那个孩子，名字开头写着别的孩子的不算（盲审四 v13m-4：给老大看，把老二定的那天换掉）。没写是谁的照旧算。 */
export const KID_DAY = new Set<EventId | 'all'>(['ruxue', 'kaoshi']);
const kidsElse = (who: string) => { const s = loadStore(); return who ? (s.sets[s.cur]?.kids ?? []).map((k) => k.name || '孩子').filter((n) => n !== who && !who.split('、').includes(n)) : []; };
/** 这件事定了、还没办的几天；办过的不算（D-0042 第八节 4）。领证和婚礼是同一个事项、两件事，分开看。「就定这天」的两颗按钮、选日子顶上那张卡、加到日历都问它。 */
/** word：这会儿在挑的叫法（过大礼、过户），和记下的那件不是一回事的不算。dian：替哪家店挑的，别家店的不算。 */
export const openOf = (event: EventId | 'all', cert: boolean, xs: Coming[] = openDates(nowClock().day), word?: string, dian = '') => xs.filter((x) => x.event === event && (KID_DAY.has(event) ? (x.name.includes(dian) || !kidsElse(dian).some((n) => x.name.startsWith(n))) : x.name.startsWith(dian)) && (word === undefined || (word ? sameErrand(word, x.name) : !isOwnOne(x.name)) /* 挑的是订婚，过大礼那天不算（盲审五 w04f-1） */) && (event !== 'jiaqu' || (x.name === '领证') === cert));
export const dayShort = (d: string) => dateLabel(d).replace(/^\d{4}年/, yearOf(d, nowClock().day));
/** 同一件定了几天的（考几门、去程返程、手术复查）：一天一颗，点了去那天。 */
export const Pins = ({ xs, lead }: { xs: Coming[]; lead: string }) => <div className="pick-pins"><span>{lead}</span><p>{xs.map((x) => <a key={x.key} href={x.hash}>{tidyUser(x.name)} {withGo(dayShort(x.date))}</a>)}</p></div>;

/** 正在填的叫法：current 是过了门、能写进各处的；raw 是没当成名字的原话。 */
export type Typed = { current: string; raw?: string };
/** 「我只有这几天能办」最多圈几天。 */
export const MINE_MAX = 60;
