/**
 * 生成 src/domain/zhanyanData.ts（推算「眼跳耳鸣占」用的表，2026-12-15）。
 * 来源：
 * - 《玉匣记》杂占篇十二种时辰占：docs/sources/data/B018-zazhan.json `shichen`（整理本段 1909–1992；刻本下卷未扫，只此一本）。
 *   形近错字据上下文改，改处列在 FIX 里（维基文库本 sources/text/yuxiaji.wikisource-r2637999.wiki 同误）。
 * - 《臞仙肘后神枢》占鸦鸣方位时辰表：docs/sources/data/B079-tongtian.json `ya_ming`（下卷 p35）。
 * 重新生成：npx vite-node scripts/build-zhanyan.ts
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const load = async (n: string) => JSON.parse(await readFile(path.resolve(here, `../../../docs/sources/data/${n}.json`), 'utf8'));
const [zz, tt] = await Promise.all([load('B018-zazhan'), load('B079-tongtian')]);

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
/** 形近错字：「征兆|时辰」→ [原字, 改字]。左右两说的格里「在」「有」是「左」「右」之误，「生」「立」是「主」之误。 */
const FIX: Record<string, [string, string]> = {
  '眼跳|丑': ['在有忧疑', '左有忧疑'],
  '眼跳|卯': ['有平和吉', '右平和吉'],
  '眼跳|未': ['左生吉昌', '左主吉昌'],
  '眼跳|亥': ['有主官事', '右主官事'],
  '耳鸣|卯': ['左生坎坷', '左主坎坷'],
  '耳热|辰': ['生有财', '主有财'],
  '釜鸣|子': ['大吉刊', '大吉利'],
  '釜鸣|申': ['立远人来', '主远人来'],
  '犬嚎|丑': ['生有忧闷', '主有忧闷'],
  '犬嚎|巳': ['生有亲人', '主有亲人'],
  '衣留|子': ['女上亲事', '女主亲事'],
  '嚏喷|卯': ['主财。喜，有客来。同事，', '主财喜，有客来同事。'],
  '嚏喷|午': ['各旅', '客旅'],
  '鹊噪|巳': ['生有喜事', '主有喜事'],
};
const SHICHEN: Record<string, string[]> = {};
for (const [k, v] of Object.entries(zz.shichen as Record<string, { 时辰: Record<string, string> }>)) {
  SHICHEN[k] = [...ZHI].map((z) => {
    let s = v.时辰[z];
    const f = FIX[`${k}|${z}`];
    if (f) {
      if (!s.includes(f[0])) throw new Error(`${k}${z}时找不到「${f[0]}」`);
      s = s.replace(f[0], f[1]);
    }
    return s;
  });
}
if (Object.keys(SHICHEN).length !== 12 || Object.values(SHICHEN).some((r) => r.length !== 12 || r.some((s) => !s))) throw new Error('时辰占应为 12×12');
// 分左右的两种：每格都要拆得开
for (const k of ['眼跳', '耳鸣']) for (const s of SHICHEN[k]) if (!/^左.+[，,、]右.+$/.test(s)) throw new Error(`${k}「${s}」拆不出左右`);

const { _cols, _序, ...YAMING } = tt.ya_ming as Record<string, string[]> & { _cols: string[]; _序: string };
const out = `// 自动生成，勿手改：npx vite-node scripts/build-zhanyan.ts（来源 docs/sources/data/B018-zazhan.json、B079-tongtian.json）
/** 《玉匣记》十二种时辰占：征兆 → 子到亥十二句 */
export const SHICHEN: Record<string, string[]> = ${JSON.stringify(SHICHEN)};
/** 《臞仙肘后神枢》占鸦鸣：鸣的时段 */
export const YAMING_COLS: string[] = ${JSON.stringify(_cols)};
/** 《臞仙肘后神枢》占鸦鸣：从哪一方飞鸣而来 → 各时段所主 */
export const YAMING: Record<string, string[]> = ${JSON.stringify(YAMING)};
`;
await writeFile(path.resolve(here, '../src/domain/zhanyanData.ts'), out);
console.log('zhanyanData.ts', Object.keys(SHICHEN).length, Object.keys(YAMING).length, _序 ? 'ok' : '');
