/**
 * 一天的撕页 → 每天一句的料（D-0038 第四节）：服务器给小组件、提醒、日历订阅的那 35 天，和今日页、宿曜页、分享图当场要的那一天，都从这里出，所以同一天宜的是同样几件、小事是同一件。
 * 结论全部取自今日页同一处（todayShare → leafSummary），这里只缩短，不另判。没有大事可办的日子说一件当天做得了的小事（dayTip.ts）。
 */
import { EVENT_LIST, showLabel, type AlmanacLeafData } from './almanacShared';
import { bodyOf, commonJi, commonYi, isJiDay, nice, titleIn, type DigestDay } from './digest';
import { bigOk, festLead, folkLead, laoJi, smallMissing } from './plain';
import { todayShare } from './todayShare';

const ID = new Map(EVENT_LIST.map((e) => [showLabel(e.label), e.id]));
export function leafDay(leaf: AlmanacLeafData): DigestDay {
  const t = todayShare(leaf);
  const grave = leaf.jieqi === '清明' || leaf.lunarLabel === '七月十五'; // 上坟祭祖的日子，头一句不接「适合理发、请客」（盲审三 t11m）；宜忌栏照列
  const yi = grave ? [] : commonYi(t.all) /* 只看头六项会漏：按他算只剩装修吉的那天，首页不说大事，通知说了 */, lead = festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji) || folkLead(leaf.lunarLabel);
  const no = [...smallMissing(leaf.ji, leaf.tiers).map(showLabel), ...t.ji].slice(0, 2);
  const ok = nice(bigOk(leaf.tiers)), bad = !!laoJi(leaf.ji) || leaf.ji.includes('诸事不宜');
  const ji = t.jiNote ? (ok.length ? [] /* 还有能办的大事，首句后面另说是哪几件 */ : ['大事']) : commonJi(t.ji.map(showLabel)).filter((l) => /凶/.test(leaf.tiers?.[ID.get(l)!] ?? '凶')).slice(0, 2) /* 点名的得真是凶（A1） */;
  // 忌里只举一两件常见的大事；大事都不宜的日子不逐件列，照实写大事（第一次看小组件：破日只写「忌 祈福还愿」，说轻了）
  const x = {
    d: leaf.date, w: t.week, l: leaf.lunarLabel, ...(leaf.festival || leaf.jieqi ? { n: leaf.festival || leaf.jieqi } : leaf.wu?.n ? { u: leaf.wu.n } : {}),
    ...(!grave && /吉/.test(leaf.tiers?.titou ?? '') && !yi.some((v) => /^理发/.test(v)) ? { k: true as const } : {}), yi, ji, c: leaf.chongGanzhi, g: leaf.ganzhi, ym: `${leaf.yearGanzhi}年 ${leaf.monthGanzhi}月`, b: leaf.jianchu,
    ...(t.jiNote && ok.length ? { md: true as const } : {}), ...(bad ? { bad: true as const } : {}), ...(ok.length ? { ok } : {}),
    ...(no.length ? { no } : {}),
    ...(isJiDay(t) && yi.length ? { j: true as const, ...(ji.length ? { sm: true as const } : {}) } : {}), ...(lead ? { e: lead } : {}), p: t.tip,
  };
  return { ...x, t: (!yi.length && t.yi.length && leaf.festival) || titleIn(x), s: bodyOf(x) };
}
