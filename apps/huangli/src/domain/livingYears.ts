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
