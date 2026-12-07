/**
 * 「把选定日期告诉家人」：分享文字。只用已算出的结果，不另加判断。
 */
import { tierOf, type AlmanacJudgedData } from './almanacShared';
import { plainVotes, plainYxj } from './plain';

const WEEK = '日一二三四五六';
export function dateLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${y}年${m}月${d}日（周${WEEK[wd]}）`;
}

export function shareText(opts: { date: string; eventLabel?: string; judged?: AlmanacJudgedData | null; coupleLine?: string; url?: string }): string {
  const { date, eventLabel, judged, coupleLine, url } = opts;
  const lines: string[] = [];
  if (eventLabel && judged) {
    lines.push(`${eventLabel}：${dateLabel(date)}，农历${judged.lunarLabel}，${judged.ganzhi}日 —— ${tierOf(judged)}`);
    if (coupleLine) lines.push(coupleLine);
    if (judged.zonghe) lines.push(plainVotes(judged.zonghe));
    const why = judged.level === '忌' ? judged.ji : judged.reasons;
    if (why.length) lines.push(`《玉匣记》${judged.level === '忌' ? '说不宜的原因' : '说可以的原因'}：${why.map(plainYxj).join('；')}`);
    if (judged.cautions.length) lines.push(`留意：${judged.cautions.join('；')}`);
  } else {
    lines.push(`${dateLabel(date)}`);
  }
  lines.push(`（问卦•黄历；传统民俗参考）`);
  if (url) lines.push(url);
  return lines.join('\n');
}
