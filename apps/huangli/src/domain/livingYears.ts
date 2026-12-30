const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JZ = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + ZHI[i % 12]);
/**
 * 第二十轮 M3：做寿材、修生基按在世那位的生年整年不宜的年份（与 server/xiangzhu.ts 的 jianpoYear、shangmaYear 同一算法，只凭干支）。
 * years：立春起算的年份。返回不宜的那几年「2027年」；古书的名目吓人，不在这里说，收进当天的依据（livingSrc）。
 */
export function livingYears(event: string, gz: string, years: number[]): string[] {
  return years.flatMap((y) => {
    const ygz = JZ[(((y - 4) % 60) + 60) % 60];
    const k = (ZHI.indexOf(ygz[1]) - ZHI.indexOf(gz[1]) + 12) % 12;
    return k % 3 === 0 || (event === 'shoumu' && (((JZ.indexOf(ygz) - JZ.indexOf(gz) + 60) % 60) + 1) % 4 === 2) ? [`${y}年`] : [];
  });
}
/** 当天「其他依据」里照录的古书名目（健在的人看，后面跟一句只管什么）。veto：服务器原话。 */
export const livingSrc = (veto: string[]): string[] => veto.flatMap((v) => {
  const name = /^寿命建破魁罡年（.*「(\S+)」/.exec(v)?.[1] ?? /^(上马杀[年日])（/.exec(v)?.[1];
  return name ? [`《剋择讲义》书上的叫法是「${name}」，只管${name.startsWith('上马杀') ? '做寿材' : '做寿材、修生基'}，和身体好坏没关系`] : [];
});
