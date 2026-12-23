/**
 * 一天的撕页 → 每天一句的料（D-0038 第四节）：服务器给小组件、提醒、日历订阅的那 35 天，和今日页、宿曜页、分享图当场要的那一天，都从这里出，所以同一天宜的是同样几件、小事是同一件。
 * 结论全部取自今日页同一处（todayShare → leafSummary），这里只缩短，不另判。没有大事可办的日子说一件当天做得了的小事（dayTip.ts）。
 */
import { showLabel, type AlmanacLeafData } from './almanacShared';
import { bodyOf, commonJi, commonYi, isJiDay, titleIn, type DigestDay } from './digest';
import { festLead, folkLead } from './plain';
import { todayShare } from './todayShare';

export function leafDay(leaf: AlmanacLeafData): DigestDay {
  const t = todayShare(leaf, [], undefined, false, undefined, { clock: { day: '', h: 0 } });
  const yi = commonYi(t.yi), lead = festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji) || folkLead(leaf.lunarLabel);
  // 忌里只举一两件常见的大事；大事都不宜的日子不逐件列，照实写大事（第一次看小组件：破日只写「忌 祈福还愿」，说轻了）
  const x = {
    d: leaf.date, w: t.week, l: leaf.lunarLabel, ...(leaf.festival || leaf.jieqi ? { n: leaf.festival || leaf.jieqi } : {}),
    yi, ji: t.jiNote ? ['搬家、结婚等大事'] : commonJi(t.ji.map(showLabel)).slice(0, 2), c: leaf.chongGanzhi, g: leaf.ganzhi, b: leaf.jianchu,
    ...(isJiDay(t) && yi.length ? { j: true as const } : {}), ...(lead ? { e: lead } : {}), p: t.tip,
  };
  return { ...x, t: (!yi.length && t.yi.length && leaf.festival) || titleIn(x), s: bodyOf(x) };
}
