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

const shans = (t?: string | null) => [...new Set(t ? [...t].filter((c) => SH.includes(c)) : [])];
/**
 * 页面上的主说（2026-12-16 改版：小白不在几部书之间挑，分歧收进「更多」）：
 * hq：开门、放水都忌的方位——按书计票：《罗经解定》（四路或地支黄泉）、《地理铅弹子》（四路黄泉）、《永吉通书》（卷十、卷八合一票）点名最多的，平票都列（卷八壬、乙山印「黄泉宜」疑误，不算）；
 * sha：八煞方（《铅弹子》纳甲；八个正卦山三说相同，其余山《永吉》不论、只有这一部书）；
 * good：辅星卦吉水方，落在 hq、sha 里的去掉（几说相冲按忌算）。
 */
export function menMain(m: Menshui): { hq: string[]; sha: string[]; good: string[] } {
  const h = m.huangquan;
  const j8 = h.j8?.[2] && !/黄泉宜/.test(h.j8[2]) ? h.j8[2].replace(/不宜.*/, '') : '';
  // 第八轮 F35（D-0035 推荐 A）：按书计票——《罗经解定》（四路黄泉或地支黄泉）、《地理铅弹子》（四路黄泉）、《永吉通书》（卷十、卷八合一票）；平票的几方都列
  const n = new Map<string, number>();
  for (const t of [`${h.silu ?? ''}${h.dizhi?.join('') ?? ''}`, h.silu, `${h.j10?.[0] ?? ''}${j8}`]) for (const c of shans(t)) n.set(c, (n.get(c) ?? 0) + 1);
  const top = Math.max(...n.values());
  const hq = [...SH].filter((c) => n.get(c) === top);
  const sha = shans(m.basha.najia).filter((c) => !hq.includes(c));
  const ji = m.fuxing.filter((x) => x.good).map((x) => x.fang).join('');
  const good = [...SH].filter((c) => ji.includes(c) && !hq.includes(c) && !sha.includes(c));
  return { hq, sha, good };
}
