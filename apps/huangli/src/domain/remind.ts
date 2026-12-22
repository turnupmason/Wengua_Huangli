/**
 * 手机提醒怎么排（D-0038 第四节）：全在本机，不经服务器；默认全关。这里只排时刻与文字，发送在 services/remind.ts。
 * 一个早上最多一条：定好的日子当天，用那一条代替每天一句。
 */
import { leftSay } from './countdown';
import type { DigestDay } from './digest';

/** daily：每天早上几点（HH:MM），没有就是不要。gods：要提醒的神诞（SHEN 的名字）。birth：家里的日子（生日、忌日、周年；原来只有农历生日，名字不改，旧设置照认）。fest：应景的日子。 */
/** kid：宝宝满月、百日、周岁（p40-7、p15-N2）。 */
export interface RemindSet { daily?: string; picked?: boolean; moon?: boolean; birth?: boolean; kid?: boolean; fest?: boolean; gods?: string[] }
/** at 是手机当地的「YYYY-MM-DDTHH:MM」；hash 点开去哪一页。 */
export interface Notice { at: string; title: string; body: string; hash: string }
export interface LunarDay { name: string; date: string; lunar: string }
/** 家里的一个日子（services/homePlan.ts homeDays）。title「奶奶的农历生日」；lunar「腊月二十」；note「三周年」；tell 提前说的那天；early「想周末提前过，可以选…」；sang 忌日、做七。 */
export interface HomeDay { title: string; date: string; tell: string; lunar?: string; note?: string; early?: string; sang?: boolean; birth?: boolean }
/** 位子不够时谁先占：0 当天、前一晚这类误不得的，1 提前几天说的，2 初一十五、神诞、应景，3 每天一句。 */
export type Rank = 0 | 1 | 2 | 3;

const daysTo = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 苹果每个 App 最多排 64 条，留几条余地；放不下的下次打开 App 再排。先给定好的日子、家里的日子、宝宝的日子，剩下的才给别的（D-0040 第六节：按时间截会把几个月后的生日挤掉）。 */
export const MAX_NOTICES = 60;

/**
 * now：手机当地的「YYYY-MM-DDTHH:MM」。clash：这天冲不冲主事的人（给出称呼）。
 * picked 的 week、eve：前 7 天、前一晚要备的事；hour：最好的一段钟点（空的＝这件事不挑钟点，没有＝没去问），chong：冲到家里谁，都是不带句号的一句。more：办完以后、下一件、应景（services/homePlan.ts）。
 */
export interface PickedDay { name: string; date: string; hash: string; sang?: boolean; week?: string[]; eve?: string[]; hour?: string; chong?: string }
export function notices(r: RemindSet, now: string, src: { days: DigestDay[]; picked: PickedDay[]; kids?: { name: string; date: string }[]; home?: HomeDay[]; gods?: LunarDay[]; more?: (Notice & { rank: Rank })[]; clash?: (d: DigestDay) => string }): Notice[] {
  const out: (Notice & { rank: Rank })[] = [];
  const add = (rank: Rank, x: Notice) => out.push({ ...x, rank });
  const morning = r.daily ?? '08:00';
  const bigDay = new Set<string>();
  const todo = (xs?: string[]) => (xs?.length ? `${xs.join('；')}。` : '');
  if (r.picked) for (const p of src.picked) {
    const { hash } = p;
    bigDay.add(p.date);
    const best = `${p.hour ? `${p.hour}。` : ''}${p.chong ? `${p.chong}。` : ''}`;
    if (p.sang) { // 丧事（出殡、头七）：不说「顺顺利利」（y3-N9、z9-N9）
      if (p.week?.length) add(1, { at: `${plus(p.date, -7)}T10:00`, title: leftSay(p.name, 7, true), body: `${md(p.date)}。${todo(p.week)}`, hash });
      add(0, { at: `${plus(p.date, -1)}T20:00`, title: leftSay(p.name, 1, true), body: `${md(p.date)}。${best}${todo(p.eve) || '要备的今晚先备好，早点休息。'}`, hash });
      add(0, { at: `${p.date}T${morning}`, title: leftSay(p.name, 0, true), body: best || '几点办、要留意的，点开再看。', hash });
      continue;
    }
    add(1, { at: `${plus(p.date, -7)}T10:00`, title: leftSay(p.name, 7), body: `${md(p.date)}${p.name}。${todo(p.week) || '时辰和要留意的，点开再看一遍。'}`, hash });
    add(0, { at: `${plus(p.date, -1)}T20:00`, title: leftSay(p.name, 1), body: `${best}${todo(p.eve) || `东西备好，早点休息。${p.hour === undefined ? '点开看几点动身好。' : ''}`}`, hash });
    add(0, { at: `${p.date}T${morning}`, title: leftSay(p.name, 0), body: `顺顺利利。${p.hour ? `${p.hour}。` : p.hour === undefined ? '点开看几点办好。' : ''}`, hash });
  }
  if (r.birth) for (const h of src.home ?? []) {
    const hash = `#/today?d=${h.date}`;
    const wk = `周${'日一二三四五六'[new Date(`${h.date}T00:00:00Z`).getUTCDay()]}`;
    const when = `${[h.lunar && `农历${h.lunar}`, h.note].filter(Boolean).join('，')}`;
    bigDay.add(h.date);
    // 忌日、做七只平平说一句，不挪日子
    add(1, { at: `${h.tell}T10:00`, title: leftSay(h.title, daysTo(h.date, h.tell), true), body: `${md(h.date)}（${wk}）${when && `，${when}`}。${h.sang ? '要回去看看、备些东西的，可以先安排。' : h.early ? `${h.early}。` : ''}`, hash });
    add(0, { at: `${h.date}T${morning}`, title: leftSay(h.title, 0, true), body: h.sang ? `${when && `${when}。`}上炷香，或者和家里人说说话。` : h.birth ? `${when && `${when}。`}${/^你的/.test(h.title) ? '生日快乐，吃碗长寿面。' : '一起吃碗长寿面，不在身边的打个电话。'}` : `${md(h.date)}（${wk}）。一起吃顿饭吧。`, hash });
  }
  if (r.kid) for (const k of src.kids ?? []) {
    add(1, { at: `${plus(k.date, -3)}T10:00`, title: `再过 3 天${k.name}`, body: `${md(k.date)}。要请客、剃头的，先安排好。`, hash: `#/today?d=${k.date}` });
    add(0, { at: `${plus(k.date, -1)}T20:00`, title: `明天${k.name}`, body: `${md(k.date)}。`, hash: `#/today?d=${k.date}` });
  }
  out.push(...(src.more ?? []));
  if (r.daily) for (const x of src.days) {
    if (bigDay.has(x.d)) continue;
    const who = src.clash?.(x);
    // 有定好的日子，早上那句末尾顺便倒数（和今日页、小组件同一个数）；满 7 天那天另有一条，不重说
    const p = r.picked ? src.picked.find((v) => v.date > x.d && !v.sang) : undefined;
    const left = p ? daysTo(p.date, x.d) : 0;
    const say = who ? `今天冲${who}，${who}的大事另挑日子，上班、平常出门照常。` : x.s;
    add(3, { at: `${x.d}T${morning}`, title: `${x.w}，农历${x.l}${x.n ? `，${x.n}` : ''}`, body: `${say}${x.h && !say.includes('点之间') ? `平常办事好时辰 ${x.h}。` : ''}${p && left > 1 && left !== 7 ? `${leftSay(p.name, left)}。` : ''}`, hash: '#/today' });
  }
  if (r.moon) for (const x of src.days) {
    const m = /(初一|十五)$/.exec(x.l);
    if (m) add(2, { at: `${plus(x.d, -1)}T20:00`, title: `明天是${x.l}`, body: '要拜神、上香、吃斋的，今晚先备好。', hash: `#/today?d=${x.d}` });
  }
  for (const b of src.gods ?? []) if (r.gods?.includes(b.name)) add(2, { at: `${plus(b.date, -1)}T20:00`, title: `明天是${b.name}神诞`, body: `农历${b.lunar}。要拜的今晚先备好。`, hash: `#/today?d=${b.date}` });
  const byTime = (a: Notice, b: Notice) => a.at.localeCompare(b.at);
  return out.filter((x) => x.at > now).sort((a, b) => a.rank - b.rank || byTime(a, b)).slice(0, MAX_NOTICES).sort(byTime).map(({ rank: _, ...x }) => x);
}
