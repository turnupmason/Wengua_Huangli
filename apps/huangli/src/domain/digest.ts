import type { TodayShare } from './todayShare';
/** 每天一句的格式（server/digest.ts 出，小组件、提醒、日历订阅用）。d 日期、w 星期、l 农历、n 节日或节气、t 短题、s 一句话、h 好时辰、c 冲的干支、g 日干支。 */
export interface DigestDay { d: string; w: string; l: string; n?: string; t: string; s: string; yi: string[]; ji: string[]; h?: string; c: string; g: string }

export const isJiDay = (t: Pick<TodayShare, 'summary'>) => /吉利的一天/.test(t.summary);
/** 短题：小组件大字、今日页「明天」一行同一句。坏日子不写「不吉」，写该怎么过（D-0038 第五节）。 */
export const shortOf = (t: Pick<TodayShare, 'summary' | 'yi'>) => (isJiDay(t) ? '吉利的一天' : t.yi.length ? `宜${t.yi.slice(0, 2).join('、')}` : '大事缓一缓');
