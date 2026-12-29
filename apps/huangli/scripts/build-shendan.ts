/**
 * 生成 src/domain/shendanData.ts（推算「神诞与斋日」用的表，2026-12-15）。
 * 来源：
 * - 《玉匣记》三元五腊圣诞、十殿阎君圣诞：docs/sources/data/B018-zazhan.json `shendan`（整理本段 261–401）。
 *   整理本有错字、月份错行（十月九条记在九月下），按刻本录文 docs/sources/data/B018-huikan-wen.txt（PDF 026–035）逐条改，改处列在 FIX 里。
 * - 《臞仙肘后神枢》益筭之辰、建延生醮吉日：docs/sources/data/B079-baohe.json（下卷 p44–45）。
 * 重新生成：npx vite-node scripts/build-shendan.ts
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const load = async (n: string) => JSON.parse(await readFile(path.resolve(here, `../../../docs/sources/data/${n}.json`), 'utf8'));
const [zz, bh] = await Promise.all([load('B018-zazhan'), load('B079-baohe')]);

const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const NUM = '一二三四五六七八九十';
/** 「初一日」「十五日」「廿五日」「二十七日」「三十日」→ 日数 */
function dayNo(s: string): number {
  const t = s.replace(/日$/, '').replace(/^廿/, '二十');
  if (t.startsWith('初')) return NUM.indexOf(t[1]) + 1;
  if (t === '十') return 10;
  if (t.startsWith('十')) return 10 + NUM.indexOf(t[1]) + 1;
  const [a, b] = t.split('十');
  return (NUM.indexOf(a) + 1) * 10 + (b ? NUM.indexOf(b) + 1 : 0);
}

type Raw = { 段: number; 月: string; 日: string; 事: string };
/** 刻本校改（huikan-wen.txt PDF 026–035）：段 → [整理本字, 刻本字]… */
const FIX: Record<number, [string, string][]> = {
  263: [['走光佛', '定光佛']], // PDF027「定光佛聖誕」
  276: [['初五日', '初六日']], // PDF027「初六日東華帝君聖誕」
  277: [['驿诞', '圣诞'], ['释迎', '释迦']], // PDF027–028
  291: [['圣得道', '得道']], // PDF029「三茅眞君得道」
  308: [['地祗', '地祇']], // PDF030「地祇溫元帥聖誕」
  314: [['最直', '最宜']], // PDF030
  319: [['南瞻部洲', '南赡部洲']], // PDF030「南贍部洲轉大法輪」
  317: [['圣诞即（唐忠臣许远）', '圣诞（即唐忠臣许远）']],
  327: [['莫君', '真君']], // PDF031「天樞左相眞君」
  335: [['其君', '真君']], // PDF031「上元道化眞君」
  349: [['燃灯沸', '燃灯佛']], // PDF032
  350: [['圣诞即（汉桓侯翼德）', '圣诞（即汉桓侯翼德）']],
  360: [['灵宫', '灵官']], // PDF032「五顯靈官」
  361: [['十月：', '']], // 下一月的标题混进了这一条
  367: [['涅磐', '涅槃'], ['比常日有十千万功德。此', '比常日放生有十千万功德。此'], ['比常回有', '比常日有']], // PDF033
  369: [['痘神', '瘟神']], // PDF033「瘟神劉使者」
  382: [['释达', '释迦']], // PDF034「釋迦如來成佛」
  387: [['上天朝，玉帝奏人善恶，', '上天朝玉帝，奏人善恶，']],
  389: [['探访', '采访'], ['焚香', '焚修']], // PDF034
  392: [['阎君天子', '阎罗天子']], // PDF035
  397: [['前八日', '初八日'], ['卞城于', '卞城王']], // PDF035
  399: [['入殿', '八殿']], // PDF035
};
/** 一条里混了两天的，拆开：段 → [[日, 事]…]（北斗下降另列，见 shendan.ts） */
const SPLIT: Record<number, [string, string][]> = {
  283: [['廿一日', '普贤菩萨圣诞。水母圣诞。'], ['廿五日', '玄天圣父明真帝圣诞。']],
  342: [['初三日', '灶君圣诞。']], // 「初三日、二十七日：北斗下降」是北斗下降的八月一说
  352: [['初一日', '南斗下降之辰。'], ['初一日至初九日', '北斗九皇降世之辰，世人斋戒，此九日胜常日，有无量功德。']], // PDF032「此九日」
};

type Row = [m: number, d: number, to: number, ten: 0 | 1, text: string];
const rows: Row[] = [];
for (const r of zz.shendan as Raw[]) {
  let 日 = r.日, 事 = r.事;
  for (const [a, b] of FIX[r.段] ?? []) {
    if (!(日 + '|' + 事).includes(a)) throw new Error(`段 ${r.段} 找不到「${a}」`);
    日 = 日.replace(a, b);
    事 = 事.replace(a, b);
  }
  const m = r.段 >= 363 && r.段 <= 371 ? 10 : MON.indexOf(r.月) + 1; // 十月九条整理本记在九月下（刻本 PDF033 有「十月」）
  if (m < 1) throw new Error(`段 ${r.段} 月份不对：${r.月}`);
  for (const [d, t] of SPLIT[r.段] ?? [[日, 事]]) {
    const [a, b] = d.split('至');
    rows.push([m, dayNo(a), b ? dayNo(b) : 0, r.段 >= 392 ? 1 : 0, t.trim()]);
  }
}
for (const [m, d, to] of rows) if (!(d >= 1 && d <= 30 && (!to || (to > d && to <= 30)))) throw new Error(`日数不对：${m}月${d}日`);

const YISUAN = (bh['益筭之辰_p45'] as [string, string][]).map(([when, what]) => {
  const mm = when.match(/^(每月|[一二三四五六七八九十]+月)(.+)$/)!;
  return [mm[1] === '每月' ? 0 : MON.indexOf(mm[1].replace(/月$/, '').replace(/^一$/, '正')) + 1, dayNo(mm[2]), what] as [number, number, string];
});
const YS: Record<string, string[]> = bh['建延生醮吉日'];
const YANSHENG: Record<string, string> = {};
for (const [k, v] of Object.entries(YS)) if (Array.isArray(v) && k !== '书未言') for (const gz of v) YANSHENG[gz] = k;
if (Object.keys(YANSHENG).length !== 45) throw new Error(`建延生醮吉日应有 45 个干支，实得 ${Object.keys(YANSHENG).length}`);

const out = `// 自动生成，勿手改：npx vite-node scripts/build-shendan.ts（来源 docs/sources/data/B018-zazhan.json、B079-baohe.json；《玉匣记》按刻本校改）
/** 《玉匣记》三元五腊圣诞＋十殿阎君圣诞：[农历月, 日, 到哪天（0＝只这一天）, 十殿阎君, 原文] */
export const SHENDAN: [number, number, number, 0 | 1, string][] = ${JSON.stringify(rows)};
/** 《臞仙肘后神枢》益筭之辰：[月（0＝每月）, 日, 原文] */
export const YISUAN: [number, number, string][] = ${JSON.stringify(YISUAN)};
/** 《臞仙肘后神枢》建延生醮吉日：日干支 → 书上的断语（没列的 15 个干支书未言） */
export const YANSHENG: Record<string, string> = ${JSON.stringify(YANSHENG)};
`;
await writeFile(path.resolve(here, '../src/domain/shendanData.ts'), out);
console.log('shendanData.ts', rows.length, YISUAN.length, Object.keys(YANSHENG).length);
