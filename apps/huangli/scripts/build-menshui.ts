/**
 * 生成 src/domain/menshuiData.ts（推算「大门与水路方位」用的表，2026-12-15「选风水」）。
 * 来源：docs/sources/data/B091-xfs-*.json（由 docs/sources/scripts/B091-地理铅弹子/build_xuanfengshui.py 生成并自检），只挑页面要用的字段，原样照抄。
 * 重新生成：npx vite-node scripts/build-menshui.ts
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const load = async (n: string) => JSON.parse(await readFile(path.resolve(here, `../../../docs/sources/data/B091-xfs-${n}.json`), 'utf8'));
const [fx, bs, hq, wg] = await Promise.all(['fuxing', 'basha', 'huangquan', 'wugui'].map(load));

type Row = { 星: string; 卦: string; '方位（纳甲诸山）': string; 合破: string };
const FUXING = Object.fromEntries(Object.entries(fx['表'] as Record<string, { 八方: Row[] }>).map(([xiang, v]) => [xiang, v['八方'].map((r) => [r['星'], r['卦'], r['方位（纳甲诸山）'], r['合破'].startsWith('合')])]));
const BASHA = Object.fromEntries(Object.entries(bs['二十四坐山煞方（三说并列）'] as Record<string, Record<string, string | null>>).map(([s, v]) => [s, [v['只八正卦山（《永吉》）'], v['按纳甲（B091 体例）'], v['按后天三山（现行代码 GONG）'], v['向卦（纳甲）之煞']]]));
const JIAN = Object.fromEntries(Object.entries(bs['兼向（48 种）'] as Record<string, { 可兼: boolean; 入本卦八煞: boolean }>).map(([k, v]) => [k, [v['可兼'], v['入本卦八煞']]]));
const HQ = Object.fromEntries(Object.entries(hq['表（按坐山）'] as Record<string, Record<string, any>>).map(([s, v]) => [s, {
  silu: v['四路黄泉（按向，八干）'] ?? v['四路黄泉（四维向）'] ?? null,
  dizhi: v['地支黄泉（按向）'] ?? null,
  baihu: v['白虎黄泉（按坐山纳甲，以坐忌开门、以向忌放水）'] ?? null,
  j10: v['永吉卷十 二十四山放水'] ? [v['永吉卷十 二十四山放水']['黄泉在'], v['永吉卷十 二十四山放水']['宜放']] : null,
  j8: v['永吉卷八 坐山资料'] ? [v['永吉卷八 坐山资料']['开门'], v['永吉卷八 坐山资料']['放水'], v['永吉卷八 坐山资料']['黄泉']] : null,
}]));
const WUGUI = Object.fromEntries(Object.entries(wg['八局（按来龙，书页66）'] as Record<string, Record<string, string>>).map(([long, v]) => [long, [v['向卦'], v['向诸山'], v['门路／来水卦'], v['诸山']]]));

const out = `// 自动生成，勿手改：npx vite-node scripts/build-menshui.ts（来源 docs/sources/data/B091-xfs-*.json）
/** 辅星卦（向上起辅）：向 → 八方 [星, 卦, 诸山, 合局] */
export const FUXING: Record<string, [string, string, string, boolean][]> = ${JSON.stringify(FUXING)};
/** 八煞：坐山 → [《永吉》只八正卦山, 《铅弹子》按纳甲, 按后天三山, 向卦之煞（忌去水）]；null＝这一说此山无八煞 */
export const BASHA: Record<string, [string | null, string | null, string | null, string | null]> = ${JSON.stringify(BASHA)};
/** 兼向（《铅弹子》书页 23）：「某兼某」→ [可兼, 兼入本卦八煞] */
export const JIAN: Record<string, [boolean, boolean]> = ${JSON.stringify(JIAN)};
/** 黄泉（按坐山）：四路黄泉、地支黄泉、白虎黄泉、《永吉》卷十 [黄泉在, 宜放]、卷八 [开门, 放水, 黄泉] 原字 */
export const HQ: Record<string, { silu: string | null; dizhi: string[] | null; baihu: string | null; j10: [string, string] | null; j8: [string | null, string | null, string | null] | null }> = ${JSON.stringify(HQ)};
/** 五鬼运财八局（按来龙卦）：龙卦 → [向卦, 向诸山, 门路／来水卦, 诸山] */
export const WUGUI: Record<string, [string, string, string, string]> = ${JSON.stringify(WUGUI)};
`;
await writeFile(path.resolve(here, '../src/domain/menshuiData.ts'), out);
console.log('menshuiData.ts', Object.keys(FUXING).length, Object.keys(BASHA).length, Object.keys(JIAN).length, Object.keys(HQ).length, Object.keys(WUGUI).length);
