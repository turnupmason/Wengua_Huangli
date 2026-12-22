/**
 * 手机提醒怎么排（D-0038 第四节）：全在本机，不经服务器；默认全关。这里只排时刻与文字，发送在 services/remind.ts。
 * 一个早上最多一条：定好的日子当天，用那一条代替每天一句。
 */
import { FAR_DAYS, leftSay } from './countdown';
import type { DigestDay } from './digest';

/** daily：每天早上几点（HH:MM），没有就是不要。gods：要提醒的神诞（SHEN 的名字）。birth：家里的日子（生日、忌日、周年；原来只有农历生日，名字不改，旧设置照认）。fest：应景的日子。 */
/** wd：每天一句只在周几响（'1'＝周一……'7'＝周日，如 '13567'），没有就是天天（L03-8）。宝宝满月、百日、周岁并进 birth（L05-3），原来单独的 kid 读出时并过来。 */
export interface RemindSet { daily?: string; wd?: string; picked?: boolean; moon?: boolean; birth?: boolean; fest?: boolean; /** 周日晚上说一句下周（D-0043） */ week?: boolean; gods?: string[] }
/** at 是手机当地的「YYYY-MM-DDTHH:MM」；hash 点开去哪一页；daily 每天一句那条（取不到新的时候留着不清）。 */
export interface Notice { at: string; title: string; body: string; hash: string; daily?: true }
export interface LunarDay { name: string; date: string; lunar: string }
/** 家里的一个日子（services/homePlan.ts homeDays）。title「奶奶的农历生日」；lunar「腊月二十」；note「三周年」；tell 提前说的那天；early「想周末提前过，可以选…」；sang 忌日、做七；kid 宝宝满月、百日、周岁，要做的一句；care 备什么、几点（familyDays.ts careOf），chong 冲到家里谁。 */
export interface HomeDay { title: string; date: string; tell: string; lunar?: string; note?: string; early?: string; sang?: boolean; birth?: boolean; kid?: string; care?: string[]; chong?: string }
/** 位子不够时谁先占：0 当天、前一晚这类误不得的，1 提前几天说的，2 初一十五、神诞、应景，3 每天一句。 */
export type Rank = 0 | 1 | 2 | 3;

const daysTo = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 苹果每个 App 最多排 64 条，留几条余地；放不下的下次打开 App 再排。先给定好的日子、家里的日子、宝宝的日子，剩下的才给别的（D-0040 第六节：按时间截会把几个月后的生日挤掉）。 */
export const MAX_NOTICES = 60;

/**
 * now：手机当地的「YYYY-MM-DDTHH:MM」。clash：这天冲不冲主事的人（给出称呼）。tai：家有孕妇，这天胎神在哪一句。moons：往后一年的初一、十五。
 * picked 的 week、eve：前 7 天、前一晚要备的事；hour：最好的一段钟点（空的＝这件事不挑钟点，没有＝没去问），chong：冲到家里谁，都是不带句号的一句。more：办完以后、下一件、应景（services/homePlan.ts）。
 */
/** far：要早办的几件，提前 FAR_DAYS 天说一次；still：做七这类只记日子、不用提前 7 天说的。 */
export interface PickedDay { name: string; date: string; hash: string; sang?: boolean; still?: boolean; far?: string[]; week?: string[]; eve?: string[]; hour?: string; chong?: string }
/** 几点以后响的算晚上，说的是明天（D-0042 第六条）。 */
export const eveningAt = (t = '') => t >= '18:00';
/** 同一句话几天内不再说。 */
const AGAIN_DAYS = 7;
export function notices(r: RemindSet, now: string, src: { days: DigestDay[]; picked: PickedDay[]; home?: HomeDay[]; moons?: LunarDay[]; gods?: LunarDay[]; more?: (Notice & { rank: Rank })[]; clash?: (d: DigestDay) => string; tai?: (d: string) => string }): Notice[] {
  const out: (Notice & { rank: Rank })[] = [];
  const add = (rank: Rank, x: Notice) => out.push({ ...x, rank });
  const night = eveningAt(r.daily);
  const morning = (!night && r.daily) || '08:00';
  const bigDay = new Set<string>();
  const todo = (xs?: string[]) => (xs?.length ? `${xs.join('；')}。` : '');
  // 家有孕妇的，每天头一句先说胎神在哪（L05-2）；要紧日子那条代替每天一句，也带上
  const taiSay = (d: string) => { const t = r.daily ? src.tai?.(d) : ''; return t ? `${eveningAt(r.daily) && !bigDay.has(d) ? '明天' : '今天'}${t}。` : ''; };
  if (r.picked) for (const p of src.picked) {
    const { hash } = p;
    bigDay.add(p.date);
    const best = `${p.hour ? `${p.hour}。` : ''}${p.chong ? `${p.chong}。` : ''}`;
    if (p.far?.length) add(1, { at: `${plus(p.date, -FAR_DAYS)}T10:00`, title: leftSay(p.name, FAR_DAYS, p.sang), body: `${md(p.date)}。这几件先办起来：${todo(p.far)}`, hash });
    if (!p.still) add(1, { at: `${plus(p.date, -7)}T10:00`, title: leftSay(p.name, 7, p.sang), body: `${md(p.date)}${p.sang ? '' : p.name}。${todo(p.week) || '要备的东西、要约的人，早点说好。'}`, hash });
    if (p.sang) { // 丧事（出殡、头七）：不说「顺顺利利」（y3-N9、z9-N9）
      add(0, { at: `${plus(p.date, -1)}T20:00`, title: leftSay(p.name, 1, true), body: `${md(p.date)}。${best}${todo(p.eve) || '要备的今晚先备好，早点休息。'}`, hash });
      add(0, { at: `${p.date}T${morning}`, title: leftSay(p.name, 0, true), body: best || '慢慢来，累了就歇一歇。', hash });
      continue;
    }
    add(0, { at: `${plus(p.date, -1)}T20:00`, title: leftSay(p.name, 1), body: `${best}${todo(p.eve) || '东西备好，早点休息。'}`, hash });
    add(0, { at: `${p.date}T${morning}`, title: leftSay(p.name, 0), body: `${taiSay(p.date)}顺顺利利。${p.hour ? `${p.hour}。` : ''}`, hash });
  }
  if (r.birth) for (const h of src.home ?? []) {
    const hash = `#/wode?d=${h.date}`; // 直接到这一行，点开就是备什么、几点好
    const wk = `周${'日一二三四五六'[new Date(`${h.date}T00:00:00Z`).getUTCDay()]}`;
    const when = `${[h.lunar && `农历${h.lunar}`, h.note].filter(Boolean).join('，')}`;
    bigDay.add(h.date);
    if (h.kid) {
      add(1, { at: `${h.tell}T10:00`, title: leftSay(h.title, daysTo(h.date, h.tell), true), body: `${md(h.date)}（${wk}）。${h.kid}。`, hash });
      add(0, { at: `${h.date}T${morning}`, title: leftSay(h.title, 0, true), body: `${taiSay(h.date)}恭喜。${h.kid}。`, hash });
      continue;
    }
    // 忌日、做七只平平说一句，不挪日子
    add(1, { at: `${h.tell}T10:00`, title: leftSay(h.title, daysTo(h.date, h.tell), true), body: `${md(h.date)}（${wk}）${when && `，${when}`}。${h.sang ? `${todo(h.care?.slice(0, 1))}要回去看看的，可以先安排。` : h.early ? `${h.early}。` : ''}`, hash });
    add(0, { at: `${h.date}T${morning}`, title: leftSay(h.title, 0, true), body: h.sang ? `${when && `${when}。`}${todo(h.care?.slice(1)) || '上炷香，或者和家里人说说话。'}` : h.birth ? `${when && `${when}。`}${/^你的/.test(h.title) ? '生日快乐，吃碗长寿面。' : '一起吃碗长寿面，不在身边的打个电话。'}` : `${md(h.date)}（${wk}）。一起吃顿饭吧。`, hash });
  }
  out.push(...(src.more ?? []));
  /** 每句上回是哪天说的：七天内说过的不再说（30 天验收 r03-2、L03-2：「下个吉利的日子」同一句响七次）。 */
  const said = new Map<string, string>();
  const fresh = (s: string, d: string) => {
    const xs = s.split('。').filter(Boolean);
    const left = xs.filter((v) => { const k = v.replace(/^大事另挑，/, ''); const was = said.get(k); if (was && daysTo(d, was) < AGAIN_DAYS) return false; said.set(k, d); return true; });
    return left.map((v) => `${v}。`).join('');
  };
  const day = night ? '明天' : '今天';
  if (r.daily) for (const x of src.days) {
    const on = night ? plus(x.d, -1) : x.d;
    // 已经过了的不算说过；没勾这一天的不响
    if (bigDay.has(x.d) || `${on}T${r.daily}` <= now || (r.wd && !r.wd.includes(String(new Date(`${on}T00:00:00Z`).getUTCDay() || 7)))) continue;
    const who = src.clash?.(x);
    // 有定好的日子，早上那句末尾顺便倒数（和今日页、小组件同一个数）；满 7 天那天另有一条，不重说
    const p = r.picked ? src.picked.find((v) => v.date > x.d && !v.sang) : undefined;
    const left = p ? daysTo(p.date, x.d) : 0;
    const all = who ? `${day}冲${who}，${who}的大事另挑日子，上班、平常出门照常。` : x.s;
    const say = (fresh(all, x.d) || (x.h ? '' : all)).replace(/今天/g, day);
    add(3, { at: `${on}T${r.daily}`, title: `${night ? '明天' : ''}${x.w}，农历${x.l}${x.n ? `，${x.n}` : ''}`, body: `${taiSay(x.d)}${say}${x.h && !say.includes('点之间') ? `平常办事好时辰 ${x.h}。` : ''}${p && left > 1 && left !== 7 ? `${leftSay(p.name, left)}。` : ''}`, hash: '#/today' });
  }
  if (r.moon) for (const x of src.moons ?? []) add(2, { at: `${plus(x.date, -1)}T20:00`, title: `明天是${x.lunar}`, body: '要拜神、上香、吃斋的，今晚先备好。', hash: `#/today?d=${x.date}` });
  for (const b of src.gods ?? []) if (r.gods?.includes(b.name)) add(2, { at: `${plus(b.date, -1)}T20:00`, title: `明天是${b.name}神诞`, body: `农历${b.lunar}。要拜的今晚先备好。`, hash: `#/today?d=${b.date}` });
  const byTime = (a: Notice, b: Notice) => a.at.localeCompare(b.at);
  const list = out.filter((x) => x.at > now).sort((a, b) => a.rank - b.rank || byTime(a, b)).slice(0, MAX_NOTICES).sort(byTime);
  // 手机最多排这么多条：每天一句排到头的那条说明白，不悄悄停（L04-6）
  const last = list.filter((x) => x.rank === 3).pop();
  return list.map(({ rank, ...x }) => ({ ...x, ...(rank === 3 ? { daily: true as const } : {}), ...(last && x.at === last.at && rank === 3 ? { body: `${x.body}往后的，打开一下 App 才接着说。` } : {}) }));
}
