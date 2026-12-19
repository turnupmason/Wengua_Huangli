import { LunarYear, Solar } from 'lunar-javascript';
import { TIERS, type AlmanacJudgedData } from './almanacShared';

/**
 * 合寿木上马杀日（《剋择讲义》下册书页 616；1.30.0，D-0026 第 6 条，R-YXJ-1T0-006）：
 * 「巳上起一十、午二十、未三十、申四十，复巳五十……至本岁止；所值之宫次位起正月顺行至本月；月上次位起初一顺行至本日；逢午即上马杀日。
 *  逢闰月须加算，论月份不论节气」——大忌合寿木，修生基不拘。
 * 要实际岁数，服务器不收生日：只在手机上用「我家」存的生日算（虚岁按农历年），犯了在详情标「不能用」，不改服务器的等级。
 * 宫序：巳 0、午 1、未 2、申 3。书例「五十四岁八月十三日」→ 巳、巳、午。10 岁以下书里没说，不判。
 */
export function shangmaAge(birth: string, date: string): number | null {
  const [y, m, d] = date.split('-').map(Number);
  const [by, bm, bd] = birth.split('-').map(Number);
  if (!by || !bm || !bd) return null;
  const l = Solar.fromYmd(y, m, d).getLunar();
  const age = l.getYear() - Solar.fromYmd(by, bm, bd).getLunar().getYear() + 1;
  if (age < 10) return null;
  const pAge = (Math.floor(age / 10) - 1 + (age % 10)) % 4;
  // 本农历年的第几个月（闰月也算一个月）
  const n = LunarYear.fromYear(l.getYear()).getMonthsInYear().findIndex((x: { getMonth(): number }) => x.getMonth() === l.getMonth()) + 1;
  return (pAge + n + l.getDay()) % 4 === 1 ? age : null;
}

/** 选日子详情那一句（只做寿材；犯了才说）：等级、不能用的理由已由 shangmaFix 写进判语，这里只说岁数怎么算。 */
export function shangmaSay(event: string, birth: string | undefined, date: string): string {
  if (event !== 'shoumu' || !birth || !shangmaAge(birth, date)) return '';
  return '上马杀日的岁数按「我家」存的生日在这台手机上算，生日没有上传。';
}

/**
 * 第二十轮 H1（D-0026 第 6 条）：做寿材逢上马杀日，在前端统一封顶「凶」并记一条不宜（plain.ts XZ 认「上马杀日（N岁，干支年生）」）；
 * 等级、排序、本月最好、候选、分享文字和分享图都从这份判语来。gz：做寿材那位的生年干支（认是谁）。
 */
export function shangmaFix<T extends Pick<AlmanacJudgedData, 'date' | 'zonghe'>>(days: T[], birth: string | undefined, gz: string | undefined): T[] {
  if (!birth || !gz) return days;
  const cap = <Z extends { tier: (typeof TIERS)[number] }>(z: Z): Z => (TIERS.indexOf(z.tier) < 3 ? { ...z, tier: '凶' } : z);
  return days.map((d) => {
    const age = d.zonghe && shangmaAge(birth, d.date);
    if (!age || !d.zonghe) return d;
    const xz = d.zonghe.xz ?? { cls: '葬事', veto: [], minor: [], good: [], notes: [] };
    const j = d as T & { jieOld?: AlmanacJudgedData['jieOld'] };
    // 退一步（unYear）不收这天：上马杀不是整年的那几条
    return { ...d, zonghe: { ...cap(d.zonghe), unYear: undefined, xz: { ...xz, veto: [`上马杀日（${age}岁，${gz}年生）`, ...xz.veto] } }, ...(j.jieOld ? { jieOld: { ...j.jieOld, zonghe: cap(j.jieOld.zonghe) } } : {}) };
  });
}

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JZ = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + ZHI[i % 12]);
/**
 * 第二十轮 M3：做寿材、修生基按在世那位的生年整年不宜的年份（与 server/xiangzhu.ts 的 jianpoYear、shangmaYear 同一算法，只凭干支）。
 * years：立春起算的年份。返回「2027年（丁未年）逢老书说的凶年「遊魂」」这样的几句。
 */
export function livingYears(event: string, gz: string, years: number[]): string[] {
  return years.flatMap((y) => {
    const ygz = JZ[(((y - 4) % 60) + 60) % 60];
    const k = (ZHI.indexOf(ygz[1]) - ZHI.indexOf(gz[1]) + 12) % 12;
    const hit = [k % 3 === 0 && `老书说的凶年「${['遊魂', '黄泉', '催尸', '灭魂'][k / 3]}」` /* 第八轮三 G1：不出「建破魁罡年」术语 */, event === 'shoumu' && (((JZ.indexOf(ygz) - JZ.indexOf(gz) + 60) % 60) + 1) % 4 === 2 && '上马杀年'].filter(Boolean);
    return hit.length ? [`${y}年（${ygz}年）逢${hit.join('、')}`] : [];
  });
}
