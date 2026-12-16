/**
 * 推算「大门与水路方位」（2026-12-15，创始人「选风水」）：按房子坐山，列各书说的开门、放水忌方（黄泉）、八方来水吉凶（辅星卦，向上起辅）、
 * 八煞方（三说并列）、兼向可否、五鬼运财（要来龙）。依据见 docs/sources/books/B091/xuanfengshui.md；表在 menshuiData.ts（自动生成）。
 * 只列书上的说法，不判吉凶等级，不进择日。
 */
import { BASHA, FUXING, HQ, JIAN, WUGUI } from './menshuiData';

const SH = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥';
export const xiangOf = (shan: string) => SH[(SH.indexOf(shan) + 12) % 24];
/** 二十四山归纳甲八卦（乾甲、坤乙、艮丙、巽辛、坎子癸申辰、离午壬寅戌、震卯庚亥未、兑酉丁巳丑）。 */
export const NAJIA: Record<string, string> = { 乾: '乾甲', 坤: '坤乙', 艮: '艮丙', 巽: '巽辛', 坎: '子癸申辰', 离: '午壬寅戌', 震: '卯庚亥未', 兑: '酉丁巳丑' };
export const guaOf = (s: string) => Object.keys(NAJIA).find((g) => NAJIA[g].includes(s))!;
/** 左右邻山（可选的兼向）。 */
export const jianOptions = (shan: string) => [SH[(SH.indexOf(shan) + 23) % 24], SH[(SH.indexOf(shan) + 1) % 24]];

export interface Menshui {
  shan: string;
  xiang: string;
  huangquan: typeof HQ[string];
  /** 白虎黄泉「以坐忌开门、以向忌放水」：放水那一半按向的纳甲卦查（《罗经解定》） */
  baihuXiang: string | null;
  fuxing: { star: string; gua: string; fang: string; good: boolean }[];
  /** 八煞三说：《永吉》只论八个正卦山（null＝此山不论）、《铅弹子》按纳甲、按后天八宫；向卦之煞忌去水（《罗经解定》） */
  basha: { yongji: string | null; najia: string | null; houtian: string | null; xiangSha: string | null };
  jian?: { with: string; ok: boolean; sha: boolean };
  /** 五鬼运财：选了来龙就判；没选给条件（这个朝向要哪一卦来龙、门路开哪几山） */
  wugui: { long?: string; linmen: boolean; needLong: string; men: string; xiangOk: string };
}

export function menshui(shan: string, jian?: string, long?: string): Menshui {
  if (!SH.includes(shan) || shan.length !== 1) throw new Error(`坐山不对：${shan}`);
  const xiang = xiangOf(shan);
  const [yongji, najia, houtian, xiangSha] = BASHA[shan];
  const j = jian && jianOptions(shan).includes(jian) ? JIAN[`${shan}兼${jian}`] : undefined;
  const lg = long ? guaOf(long) : Object.keys(WUGUI).find((g) => WUGUI[g][1].includes(xiang))!;
  const [, xiangOk, , men] = WUGUI[lg];
  return {
    shan, xiang, huangquan: HQ[shan], baihuXiang: HQ[xiang].baihu,
    fuxing: FUXING[xiang].map(([star, gua, fang, good]) => ({ star, gua, fang, good })),
    basha: { yongji, najia, houtian, xiangSha },
    jian: j && { with: jian!, ok: j[0], sha: j[1] },
    wugui: { long, linmen: xiangOk.includes(xiang), needLong: NAJIA[lg], men, xiangOk },
  };
}
