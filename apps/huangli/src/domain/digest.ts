import type { TodayShare } from './todayShare';
/** 每天一句的格式（server/digest.ts 出，小组件、提醒、日历订阅用）。d 日期、w 星期、l 农历、n 节日或节气、t 短题、s 一句话、h 好时辰、c 冲的干支、g 日干支。 */
export interface DigestDay { d: string; w: string; l: string; n?: string; t: string; s: string; yi: string[]; ji: string[]; h?: string; c: string; g: string }

export const isJiDay = (t: Pick<TodayShare, 'summary'>) => /吉利的一天/.test(t.summary);
/** 短题：小组件大字、今日页「明天」一行同一句。坏日子不写「不吉」，写该怎么过（D-0038 第五节）。 */
/** 一句只举两三件，只举如今真会办的；都是作厕、筑墙这类的日子，说「平常的一天」（完整的宜忌在今日页）。洗头沐浴太小，放最后。 */
const COMMON = /^(搬家|嫁娶|结婚|订婚|开业|签约|买房|装修|室内装修|破土|动土|祭祀|宴客|祈福|安床|入学|考试|上任|出行|收账|扫墓|理发|看病|求医|借出|打扫|买车|满月|求职|求子)/;
export const commonYi = (xs: string[]) => [...xs.filter((x) => COMMON.test(x)), ...xs.filter((x) => /^洗头/.test(x))];
/** 短题（小组件、提醒、今日页「明天」一行同一处算）。 */
export const titleOf = (t: Pick<TodayShare, 'summary' | 'yi'>, festival?: string) => { const yi = commonYi(t.yi).slice(0, 3); return !yi.length && t.yi.length ? festival || '平常的一天' : shortOf({ ...t, yi }); };
/**
 * 填了「我家」的，把每天一句里按我家不算吉的事去掉（第十轮复测 p16-N1：今日页、选日子按我家是「平」，提醒、小组件不能还写宜搬家）。
 * good：这天这件事（显示名）按我家合看是不是吉；没取到的给 undefined，照原样。
 */
export function mineDays(days: DigestDay[], good: (d: string, yi: string) => boolean | undefined): DigestDay[] {
  const PLAIN = '平常的一天，上班、出门照常。';
  const out = days.map((x) => {
    const yi = x.yi.filter((l) => good(x.d, l) !== false);
    if (yi.length === x.yi.length) return x;
    const was = `宜${x.yi.join('、')}`;
    const s = yi.length ? x.s.replace(was, `宜${yi.join('、')}`) : x.s.replace(new RegExp(`(吉利的一天，)?${was}(；[^。]*)?。`), PLAIN);
    return { ...x, yi, s, t: yi.length ? (x.t.startsWith('宜') ? `宜${yi.slice(0, 2).join('、')}` : x.t) : x.n || '平常的一天' };
  });
  // 「下个吉利的日子是…，宜…」也跟着换
  return out.map((x, i) => {
    if (!/下个吉利的日子是/.test(x.s)) return x;
    const n = out.slice(i + 1).find((y) => y.t === '吉利的一天');
    return { ...x, s: x.s.replace(/下个吉利的日子是[^。]*。/, n ? `下个吉利的日子是${Number(n.d.slice(5, 7))}月${Number(n.d.slice(8))}日（${n.w}）${n.yi.length ? `，宜${n.yi.slice(0, 2).join('、')}` : ''}。` : '') };
  });
}
export const shortOf = (t: Pick<TodayShare, 'summary' | 'yi'>) => (isJiDay(t) ? '吉利的一天' : t.yi.length ? `宜${t.yi.slice(0, 2).join('、')}` : '大事缓一缓');
