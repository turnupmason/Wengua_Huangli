/**
 * 每天一句（D-0038 第四节）：小组件、每日提醒、日历订阅共用这一份，三处说法一样；结论全部取自今日页同一处（todayShare → leafSummary），这里只缩短，不另判。
 * 坏日子先说照常能做什么，再给下一个吉利的日子。
 */
import { leafAnswer, type Tz } from './almanac';
import { todayZiliao } from './today-extra';
import { todayShare } from '../src/domain/todayShare';
import { festLead } from '../src/domain/plain';
import type { AlmanacLeafData } from '../src/domain/almanacShared';
import { commonYi as common, isJiDay, titleOf, type DigestDay } from '../src/domain/digest';

const add = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;

/** leafFor：先用构建时算好的撕页（worker/index.ts，scripts/build-daily.ts），没有才现算——一天约 50 毫秒，35 天现算太费。 */
export type LeafFor = (d: string) => AlmanacLeafData;
/** 相连的两个时辰并成一段，只留钟点：「好时辰：巳时（9–11 点，上午）、…」→「9–11 点、15–17 点」。第十一轮 r27-6：和今日页一样全列（原来只取两个，少了下午那个大吉）。 */
const spanOf = (hours = ''): string | undefined => {
  const span = [...hours.matchAll(/时（(\d+–\d+) ?点/g)].map((m) => m[1].split('–').map(Number)).sort((a, b) => a[0] - b[0])
    .reduce<number[][]>((out, x) => (out.at(-1)?.[1] === x[0] ? [...out.slice(0, -1), [out.at(-1)![0], x[1]]] : [...out, x]), []);
  return span.length ? `${span.map((x) => x.join('–')).join('、')} 点` : undefined;
};
/** 只问某一天的好时辰（「我们家的一年」），和每天一句同一处算。 */
export const hoursOn = (d: string, tz?: Tz, leafFor: LeafFor = leafAnswer) => spanOf(todayShare(leafFor(d), todayZiliao(d, tz?.(d) ?? 0).hours, undefined, false, undefined, { clock: { day: '', h: 0 } }).hours);
export function digestOf(from: string, n: number, tz?: Tz, leafFor: LeafFor = leafAnswer): DigestDay[] {
  const rows = Array.from({ length: n + 14 /* 多看两周，末尾几天也说得出下一个好日子 */ }, (_, i) => {
    const d = add(from, i);
    const leaf = leafFor(d);
    const hours = todayZiliao(d, tz?.(d) ?? 0).hours;
    const t = todayShare(leaf, hours, undefined, false, undefined, { clock: { day: '', h: 0 } });
    return { d, leaf, t, good: isJiDay(t) };
  });
  return rows.slice(0, n).map(({ d, leaf, t, good }, i) => {
    const yi = common(t.yi).slice(0, 3);
    const next = rows.slice(i + 1).find((r) => r.good && r.t.yi.length);
    const lead = festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji);
    // 忌里只举一两件常见的大事；大事都不宜的日子不逐件列，照实写大事（第一次看小组件：破日只写「忌 祈福还愿」，说轻了）
    const off = t.jiNote ? ['搬家、结婚等大事'] : common(t.ji).slice(0, 2);
    const say = yi.length
      ? `${good ? '吉利的一天，' : ''}宜${yi.join('、')}${off.length ? `；${off.join('、')}另挑日子` : ''}。`
      : `${t.yi.length ? (lead ? '' : '平常的一天，上班、出门照常。') : '上班、平常出门照常，大事先缓一缓。'}${next ? `下个吉利的日子是${md(next.d)}（${next.t.week}），宜${common(next.t.yi).slice(0, 2).join('、')}。` : ''}`;
    const h = spanOf(t.hours);
    return {
      d, w: t.week, l: leaf.lunarLabel, ...(leaf.festival || leaf.jieqi ? { n: leaf.festival || leaf.jieqi } : {}),
      t: titleOf(t, leaf.festival),
      s: `${lead}${say}`, yi, ji: off, ...(h ? { h } : {}), c: leaf.chongGanzhi, g: leaf.ganzhi,
    };
  });
}
