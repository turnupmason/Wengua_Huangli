/**
 * 月胎神（第五轮 B-12）：家有孕妇时，这个月胎神在床、在灶，安床、安灶提醒一句；只作提醒，不影响宜忌、等级。
 * 数据同今日页「胎神占方」（server/today-extra.ts，《剋择讲义注解》十二个月胎神占方，按农历月、不问节气，闰月按本月）。
 * 按服务器给的农历标签（如「冬月初九」「闰六月初三」）取月，不在首屏加载历法库。
 */
import { month as MONTH } from '../../server/data/B050-taishen.json';

/** 农历标签所在月的月胎神，如「房床」「炉灶」；认不出为空。 */
export function monthTaishen(lunarLabel: string): string {
  const m = /^闰?(.+?)月/.exec(lunarLabel)?.[1];
  const key = m === '冬' ? '十一' : m === '腊' ? '十二' : m;
  return (key && (MONTH as Record<string, string>)[key]) || '';
}

/** 安床、安灶碰上这个月胎神在床、在灶时的一句提醒；别的事、别的月份为空。what 可用事名或事项编号。 */
export function taishenMonthWarn(lunarLabel: string, what: string): string {
  const t = monthTaishen(lunarLabel);
  if ((what === '安床' || what === 'anchuang') && t.includes('床')) return `家有孕妇：这个月胎神在${t === '身床' ? '孕妇睡的床' : '卧房的床'}，旧说不宜随便移床、安床（只作提醒）`;
  if ((what === '安灶' || what === 'anzao') && t.includes('灶')) return `家有孕妇：这个月胎神在${t === '炉灶' ? '炉子、灶台' : '厨房灶台'}，旧说不宜动灶、安灶（只作提醒）`;
  return '';
}
