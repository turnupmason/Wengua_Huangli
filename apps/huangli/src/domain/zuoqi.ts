/**
 * 做七排期（D-0021 第 29 条，第四轮 F-36）：按常见算法，过世当天算第一天，每七天一七（头七＝第 7 天……七七＝第 49 天），
 * 百日＝第 100 天。只排日期，不择日、不判吉凶。各地算法不同（有的从第二天算起，现代也有缩成二十四天的），页面另写明。
 */
const NAMES = ['头七', '二七', '三七', '四七', '五七', '六七', '七七'];

export interface ZuoqiDay { label: string; day: number; date: string }

/** death：公历 YYYY-MM-DD。返回头七到七七与百日，date 同样是 YYYY-MM-DD。 */
export function zuoqi(death: string): ZuoqiDay[] {
  const t0 = Date.parse(`${death}T00:00:00Z`);
  const at = (day: number) => new Date(t0 + (day - 1) * 86400000).toISOString().slice(0, 10);
  return [...NAMES.map((label, i) => ({ label, day: (i + 1) * 7 })), { label: '百日', day: 100 }].map((x) => ({ ...x, date: at(x.day) }));
}
