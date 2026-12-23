/**
 * 今日页首屏那一句（第十一轮 r01-9、r39-1、r39-9）：先说今天能做的一两件小事，再用半句说大事怎样。
 * 和 leafSummary 同一份等级、同一份宜栏，只是短；为什么不宜，点「为什么」看 leafSummary 整句。
 * 给 null：这天的整句本来就先说宜什么（吉利的日子），照用整句。
 */
import { EVENT_LIST, showLabel, type AlmanacLeafData, type EventId } from './almanacShared';
import { dayTip, plainTip } from './dayTip';
import { commonYi } from './digest';
import { homeSay, homeTip, homeYi, REST, shopDay, type Home } from './homeSay';
import type { Lead } from './talk';
import { bigBad, bigOk, BIG_IDS, HUSH, laoJi, LEAF_EVENT, smallOff, type SmallOpt } from './plain';

/** 随手能做的事；第三位标「玩」的，周末排前面。洗澡天天洗，不当件事说；上香做衣服不是人人做（D-0042 第三条）。 */
const LIGHT: [EventId, string, true?][] = [
  ['yanke', '约人吃饭', true], ['titou', '理发'], ['diaoyu', '钓鱼', true], ['xiezhen', '拍照', true], ['zaihua', '种花', true], ['xueyi', '学手艺'],
];
const LABEL = new Map(EVENT_LIST.map((e) => [e.id, e.label]));

/** 宜栏里随手能做的两件：周末先说玩的，平日每天换着开头，不天天举同样两件。 */
export function lightOf(yi: string[], date: string): string[] {
  const n = Math.round(Date.parse(date) / 864e5);
  const has = LIGHT.filter(([id]) => yi.includes(LABEL.get(id)!));
  const weekend = [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
  const xs = weekend ? [...has.filter((x) => x[2]), ...has.filter((x) => !x[2])] : has.length ? [...has.slice(n % has.length), ...has.slice(0, n % has.length)] : [];
  return xs.slice(0, 2).map(([, t]) => t);
}

/** 日子吉利、「今天对你」却三件以上缓一缓：首句按本人说（D-0042 第八节，N08-2）。 */
export const slowDay = (day: string) => `${day}日子吉利，你自己慢半拍；要紧的隔天办，上班、平常出门照常。`;
/** 今天四格里打头的那一格、当天的小事：和提醒、小组件同取 services/talk.ts（D-0044）。没有的（没填生日、都照常）照旧说。 */
export interface LeadTalk { lead?: Pick<Lead, 'head' | 'say'>; tip?: { t: string; s: string } }
/** yi：页面上的宜栏（按我家合看过的）；fest：前面已先说了节俗，不再另说适合什么；home：家里的情况，和提醒、小组件同一份（homeSay.ts）。 */
export function todayLead(f: Pick<AlmanacLeafData, 'date' | 'huangHei' | 'ji' | 'xiao'> & Partial<Pick<AlmanacLeafData, 'jianchu' | 'tiers'>>, yi: string[], day: string, tiers: AlmanacLeafData['tiers'], o: Pick<SmallOpt, 'me' | 'night'> & { fest?: boolean; home?: Home; talk?: LeadTalk } = {}): string | null {
  const { home, talk } = o, cell = talk?.lead && `${talk.lead.head}：${talk.lead.say}`;
  const said = homeSay(home, f.date, day);
  if (said) return `${said.s}。`;
  if (home?.yue?.(f.date) && o.me) return `${day}冲${o.me}，家里的大事先不拿主意，安心带宝宝。`; // 和提醒同一句（talk.ts）
  if (home?.yue?.(f.date)) { const p = talk?.tip ?? homeTip(home, f.date, '', plainTip(f.date, '')); return `${day}${cell ?? p.t}${cell ? '；' : '：'}${p.s}。`; }
  if (!tiers) return null;
  const wang = laoJi(f.ji);
  const bad = !!wang || f.ji.includes('诸事不宜') || (!yi.length && bigBad(f.ji));
  const mourn = !!home?.mourn?.(f.date); // 忌日前后不举请客、钓鱼、拍照（19-E）
  // 和「每天一句」同一份宜（digest.ts commonYi）：只宜扫墓、祭祀、补墙这类的，也说当天能做的小事
  const mine = yi.filter((x) => !HUSH.has(x) && homeYi(home, f.date, [showLabel(x)]).length);
  const common = commonYi(mine.map(showLabel));
  // 开店的隔天说一件店里的事，日子好坏都说（L06-C）；和每天一句同一件（digest.ts mineDays）
  const shop = shopDay(home, f.date) ? talk?.tip ?? homeTip(home, f.date, '', plainTip(f.date, '')) : undefined;
  if (shop && o.me) return `${day}冲${o.me}，大事另挑日子；${shop.s}。`;
  if (shop && !bad && common.length) return `${o.fest ? '' : day}宜${common.slice(0, 2).join('、')}；${cell ? `${cell}；也${shop.t}` : `也${shop.t}：${shop.s}`}。`;
  if (!bad && !o.me && common.length) return cell ? `${o.fest ? '' : day}宜${common.slice(0, 2).join('、')}；${cell}。` : null;
  const light = lightOf(mine, f.date).filter((x) => !mourn || x === '理发' || x === '种花');
  if (o.me) return `${day}冲${o.me}，大事另挑日子；${light.length ? `${light.join('、')}可以` : '平常过日子没影响'}。`;
  const ok = homeYi(home, f.date, bigOk(tiers)); // 怀着孩子的不举安床、搬家，和提醒一样
  const flat = BIG_IDS.some((id) => tiers[id] && !/凶/.test(tiers[id]!));
  const mark = wang || f.ji.find((x) => !LEAF_EVENT.has(x) && x !== '诸事不宜')?.replace(/日$|（.*?）$/g, '').replace('月破', '破日');
  const why = bad && mark ? `（逢${mark}）` : '';
  const big = ok.length ? `大事多半不宜${why}，不过${ok.slice(0, 2).join('、')}还能办` : bad && !flat ? `大事别专门挑${why}` : `大事最好另挑日子${why}`;
  // 考试、看病的日子多半是定的，照常去；洗澡是每天的事：都不在这一句里说改天（D-0042 第三条）
  const off = smallOff(tiers, { night: o.night }).filter((x) => x === '理发' && !home?.done?.(x, f.date) /* 刚剪过的不用说（N14-7） */);
  // 书里当天点名的一件小事，和「明天」那行、「这一周」、小组件、提醒同一件（dayTip.ts）；宜栏里的钓鱼、拍照不另举，免得同一天两句不一样（L01-E）
  // 按通用等级挑（f.tiers），我家不宜的才不说：不然按我家少了一件，挑出来的和小组件不是同一件
  const tip0 = dayTip({ ...f, tiers: f.tiers ?? tiers });
  const own = EVENT_LIST.find((e) => showLabel(e.label) === tip0.k)?.id;
  const tip1 = homeTip(home, f.date, f.jianchu ?? '', own && /凶/.test(tiers[own] ?? '') ? plainTip(f.date, f.jianchu ?? '') : tip0);
  const tip = shop ?? talk?.tip ?? (REST.test(tip1.t + tip1.s) ? plainTip(f.date, '') : tip1);
  // 大事不宜的日子也有平常人会办的宜（理发、请客、出行）：先说它，和提醒、小组件同一件（N09-新2）
  const small = common.filter((x) => /^(理发|宴客|出行)/.test(x)).slice(0, 2);
  const parts = [small.length ? `宜${small.join('、')}` : o.fest || (cell && !shop) ? '' : `${tip.t}：${tip.s}`, cell ?? '', small.length && shop ? `也${shop.t}` : '', big, off.length ? `${off.join('、')}改天` : bad && !cell ? '上班、出门照常' : ''].filter(Boolean);
  return `${o.fest ? '' : day}${parts.join('；')}。`;
}
