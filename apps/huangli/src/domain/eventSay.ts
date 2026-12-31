/** 一件事叫什么、没有能用的时辰时怎么说。 */
import { EVENT_LIST, showLabel, type EventId } from './almanacShared';

export const eventLabel = (id: EventId | 'all') => showLabel(EVENT_LIST.find((e) => e.id === id)?.label ?? '');
/** 「平」但这件事的时段里没有能用的时辰：会员、免费同一句。 */
export const NO_HOUR_SAY = '但白天没有合适的时辰：约好了的照常办，没约的另挑一天' /* 和红框「约好了的，照常办也行」一个主意（r36c-3） */;
/**
 * 出远门几点走，全站只有这一句（32j-1：同一天一处叫避开、一处说钟点不用挑、一处说按方便的钟点）：时辰盘、今日、选日子、出行看日子、定好那张卡、提醒都用它。
 * v：goodHours 的 v（「9–11、15–19 点」），空的是没有要避的；还没取到给 undefined，先不说钟点。
 * 只在白天没有好钟点时说，这时盘上有「大凶」的先叫人避开那几段（worstOr），v 里本来不列标凶的（盲审三 t24m-1：7–9、13–15 点大凶，只叫避开 9–11、17–19 点）。
 */
export const roadHour = (v?: string) => (v === undefined ? '' : v ? (v.startsWith('最') ? v : `避开 ${v}`) : '几点上路都行');
/** w、out：goodHours 的「大凶」几段、加上长途避的。只有大凶的说「最要避开」；两样都有的合成一份，不漏长途避的（盲审七 y25m-1）。 */
export const worstOr = (w = '', out = '') => (w && w === out ? `最要避开 ${w}` : out);
/** 判定那边（decisive.ts hourUse）只知道这件事自己的时辰，不知道那天的盘：先留这几个字，拿到 v 再换成上面那句。 */
export const ROAD_ANY = '按方便的钟点走';
export const roadIn = (say: string, v?: string) => (say.endsWith(ROAD_ANY) ? say.slice(0, -ROAD_ANY.length).replace('白天没有吉时，', '') + roadHour(v) : say).replace(/，$/, '');
export const roadSay = (v?: string) => ['照常走', roadHour(v)].filter(Boolean).join('，');
/** 出远门的不叫人另挑：早上那句说「照常走」（N18-X）。 */
export const noHourSay = (ev?: string, road?: string) => (ev === 'chuxing' ? roadSay(road) : NO_HOUR_SAY);
/** 有好钟点的出远门，挑几点、避开几点一起说（32k-3：定日卡只说挑，时辰盘只说避开）。say：「钟点挑卯时（5–7 点，清早）；天没亮……」。 */
export const tripPick = (say: string, v?: string) => (v ? say.replace(/^钟点挑[^；]*/, (x) => `${x}，避开 ${v}`) : say);
