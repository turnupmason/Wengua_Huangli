/**
 * 每天一句（D-0038 第四节）：小组件、每日提醒、日历订阅共用这一份，三处说法一样；结论全部取自今日页同一处（todayShare → leafSummary），这里只缩短，不另判。
 * 坏日子先说照常能做什么，再给下一个吉利的日子。
 */
import { leafAnswer, type Tz } from './almanac';
import { todayZiliao } from './today-extra';
import { todayShare } from '../src/domain/todayShare';
import { festLead } from '../src/domain/plain';
import type { AlmanacLeafData } from '../src/domain/almanacShared';
import { isJiDay, shortOf, type DigestDay } from '../src/domain/digest';

const add = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** 一句只举两三件，只举如今真会办的；都是作厕、筑墙这类的日子，说「平常的一天」（完整的宜忌在今日页）。洗头沐浴太小，放最后。 */
const COMMON = /^(搬家|嫁娶|结婚|订婚|开业|签约|买房|装修|室内装修|破土|动土|祭祀|宴客|祈福|安床|入学|考试|上任|出行|收账|扫墓|理发|看病|求医|借出|打扫|买车|满月|求职|求子)/;
const common = (xs: string[]) => [...xs.filter((x) => COMMON.test(x)), ...xs.filter((x) => /^洗头/.test(x))];
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;

/** leafFor：先用构建时算好的撕页（worker/index.ts，scripts/build-daily.ts），没有才现算——一天约 50 毫秒，35 天现算太费。 */
export type LeafFor = (d: string) => AlmanacLeafData;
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
    // 相连的两个时辰并成一段：「7–9、9–11」→「7–11」
    // 好时辰只留钟点：「好时辰：巳时（9–11 点，上午）、…」→「9–11 点、15–17 点」
    const span = [...(t.hours ?? '').matchAll(/时（(\d+–\d+) ?点/g)].slice(0, 2).map((m) => m[1].split('–').map(Number)).sort((a, b) => a[0] - b[0]);
    if (span.length === 2 && span[0][1] === span[1][0]) span.splice(0, 2, [span[0][0], span[1][1]]);
    return {
      d, w: t.week, l: leaf.lunarLabel, ...(leaf.festival || leaf.jieqi ? { n: leaf.festival || leaf.jieqi } : {}),
      t: !yi.length && t.yi.length ? leaf.festival || '平常的一天' : shortOf({ ...t, yi }),
      s: `${lead}${say}`, yi, ji: off, ...(span.length ? { h: `${span.map((x) => x.join('–')).join('、')} 点` } : {}), c: leaf.chongGanzhi, g: leaf.ganzhi,
    };
  });
}
