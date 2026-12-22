/**
 * 手机提醒怎么排（D-0038 第四节）：全在本机，不经服务器；默认全关。这里只排时刻与文字，发送在 services/remind.ts。
 * 一个早上最多一条：定好的日子当天，用那一条代替每天一句。
 */
import type { DigestDay } from './digest';

/** daily：每天早上几点（HH:MM），没有就是不要。gods：要提醒的神诞（SHEN 的名字）。 */
export interface RemindSet { daily?: string; picked?: boolean; moon?: boolean; birth?: boolean; gods?: string[] }
/** at 是手机当地的「YYYY-MM-DDTHH:MM」；hash 点开去哪一页。 */
export interface Notice { at: string; title: string; body: string; hash: string }
export interface LunarDay { name: string; date: string; lunar: string }

const daysTo = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 苹果每个 App 最多排 64 条，留几条余地；放不下的下次打开 App 再排。 */
export const MAX_NOTICES = 60;

/** now：手机当地的「YYYY-MM-DDTHH:MM」。clash：这天冲不冲主事的人（给出称呼）。 */
export function notices(r: RemindSet, now: string, src: { days: DigestDay[]; picked: { name: string; id: string; date: string }[]; births: LunarDay[]; gods: LunarDay[]; clash?: (d: DigestDay) => string }): Notice[] {
  const out: Notice[] = [];
  const morning = r.daily ?? '08:00';
  const bigDay = new Set<string>();
  if (r.picked) for (const p of src.picked) {
    const hash = `#/pick?e=${p.id}&m=${p.date.slice(0, 7)}&d=${p.date}`;
    bigDay.add(p.date);
    out.push({ at: `${plus(p.date, -7)}T10:00`, title: `离${p.name}还有 7 天`, body: `${md(p.date)}${p.name}。时辰和要留意的，点开再看一遍。`, hash });
    out.push({ at: `${plus(p.date, -1)}T20:00`, title: `明天${p.name}`, body: '东西备好，早点休息。点开看几点动身好。', hash });
    out.push({ at: `${p.date}T${morning}`, title: `今天${p.name}`, body: '顺顺利利。点开看几点办好。', hash });
  }
  if (r.daily) for (const x of src.days) {
    if (bigDay.has(x.d)) continue;
    const who = src.clash?.(x);
    // 有定好的日子，早上那句末尾顺便倒数（和今日页、小组件同一个数）；满 7 天那天另有一条，不重说
    const p = r.picked ? src.picked.find((v) => v.date > x.d) : undefined;
    const left = p ? daysTo(p.date, x.d) : 0;
    const say = who ? `今天冲${who}，${who}的大事另挑日子，上班、平常出门照常。` : x.s;
    out.push({ at: `${x.d}T${morning}`, title: `${x.w}，农历${x.l}${x.n ? `，${x.n}` : ''}`, body: `${say}${x.h ? `好时辰 ${x.h}。` : ''}${p && left > 1 && left !== 7 ? `离${p.name}还有 ${left} 天。` : ''}`, hash: '#/today' });
  }
  if (r.moon) for (const x of src.days) {
    const m = /(初一|十五)$/.exec(x.l);
    if (m) out.push({ at: `${plus(x.d, -1)}T20:00`, title: `明天是${x.l}`, body: '要拜神、上香、吃斋的，今晚先备好。', hash: `#/today?d=${x.d}` });
  }
  for (const b of src.gods) if (r.gods?.includes(b.name)) out.push({ at: `${plus(b.date, -1)}T20:00`, title: `明天是${b.name}神诞`, body: `农历${b.lunar}。要拜的今晚先备好。`, hash: `#/today?d=${b.date}` });
  if (r.birth) for (const b of src.births) {
    out.push({ at: `${plus(b.date, -3)}T10:00`, title: `再过 3 天是${b.name}的农历生日`, body: `${md(b.date)}，农历${b.lunar}。`, hash: `#/today?d=${b.date}` });
    out.push({ at: `${b.date}T${morning}`, title: `今天是${b.name}的农历生日`, body: `农历${b.lunar}。`, hash: '#/today' });
  }
  return out.filter((x) => x.at > now).sort((a, b) => a.at.localeCompare(b.at)).slice(0, MAX_NOTICES);
}
