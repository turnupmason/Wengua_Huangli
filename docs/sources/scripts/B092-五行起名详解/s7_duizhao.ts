/**
 * B092《五行起名详解》S7：书中与历法、干支沾边的各条，与现行判定（apps/huangli/server/yuxiaji.ts 等）2025-01-01—2028-12-31 逐日实算对照。
 * 只读，不改任何文件。结果写在 docs/rules/candidates/B092-buqi.md。
 * 用法（在仓库根）：cd apps/huangli && npx tsx ../../docs/sources/scripts/B092-五行起名详解/s7_duizhao.ts
 * AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { dayFacts, isTuWang, wangXiang } from '../../../../apps/huangli/server/yuxiaji';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(path.resolve(HERE, '../../../../apps/huangli/package.json'));
const { Solar, LunarUtil } = req('lunar-javascript');

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const WX5 = ['木', '火', '土', '金', '水'];
const GAN_WX: Record<string, string> = Object.fromEntries([...GAN].map((g, i) => [g, WX5[i >> 1]]));
const ZHI_WX: Record<string, string> = { 寅: '木', 卯: '木', 巳: '火', 午: '火', 辰: '土', 戌: '土', 丑: '土', 未: '土', 申: '金', 酉: '金', 亥: '水', 子: '水' };

const days: string[] = [];
for (let s = Solar.fromYmd(2025, 1, 1); s.getYear() <= 2028; s = s.next(1)) days.push(s.toYmd());
assert.equal(days.length, 1461);
const addDays = (d: string, n: number) => Solar.fromYmd(...(d.split('-').map(Number) as [number, number, number])).next(n).toYmd();

// 四立日（每年）
const LI: Record<number, Record<string, string>> = {};
for (let y = 2024; y <= 2029; y++) {
  const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
  LI[y] = Object.fromEntries(['立春', '立夏', '立秋', '立冬'].map((n) => [n, t[n].toYmd()]));
}
/** 书 p017 当令：土＝四立前 18 天到四立止（不含四立当天）；木火金水＝四立后至下一立前 19 天止。 */
function bookLing(d: string): string {
  const y = Number(d.slice(0, 4));
  for (const yy of [y, y + 1]) {
    for (const li of Object.values(LI[yy])) if (d < li && d >= addDays(li, -18)) return '土';
  }
  // 不在土旺：按所在季节（立春—立夏木，立夏—立秋火，立秋—立冬金，立冬—立春水）
  const marks = [y - 1, y, y + 1].flatMap((yy) => (['立春', '立夏', '立秋', '立冬'] as const).map((n) => [LI[yy][n], n] as const)).sort();
  let cur = '';
  for (const [li, n] of marks) if (li <= d) cur = n;
  return { 立春: '木', 立夏: '火', 立秋: '金', 立冬: '水' }[cur]!;
}
const bookTuWang = (d: string) => bookLing(d) === '土';
const STATE = (gan: string, ling: string) => {
  const g = WX5.indexOf(GAN_WX[gan]), m = WX5.indexOf(ling);
  return g === m ? '旺' : (m + 1) % 5 === g ? '相' : (g + 1) % 5 === m ? '休' : (g + 2) % 5 === m ? '囚' : '死';
};

/** 书 p034 日柱公式：[(Y−1)×5＋⌊(Y−1)/4⌋＋当年日数] mod 60，余 0 作 60，1＝甲子。 */
function bookDayGz(d: string): string {
  const [y, m, dd] = d.split('-').map(Number);
  const doy = Math.round((Date.UTC(y, m - 1, dd) - Date.UTC(y, 0, 0)) / 864e5);
  const r = ((y - 1) * 5 + Math.floor((y - 1) / 4) + doy) % 60 || 60;
  return JIAZI[r - 1];
}
/** 书 p032–p033 月柱公式：干序＝((年个位＋2)×2＋月数) mod 10，支序＝(月数＋2) mod 12；寅月＝1。年按立春。 */
function bookMonthGz(yearGz: string, monthZhi: string): string {
  const yue = ((ZHI.indexOf(monthZhi) - 2 + 12) % 12) + 1;
  const yearDigit = (GAN.indexOf(yearGz[0]) + 4) % 10; // 年个位：甲＝4、乙＝5……癸＝3
  const gs = ((yearDigit + 2) * 2 + yue) % 10 || 10;
  const zs = (yue + 2) % 12 || 12;
  return GAN[gs - 1] + ZHI[zs - 1];
}

let dayDiff = 0, monthDiff = 0, yearLiChunDiff = 0, lingDiff = 0, stateDiff = 0, tuDiff = 0, nayinDiff = 0, chongDiff = 0, yuePoDiff = 0;
const lingByMonth: Record<string, number> = {};
const tuDiffDays: string[] = [];
const BOOK_NAYIN: Record<string, string> = { 甲辰: '佛灯火', 乙巳: '佛灯火', 壬子: '桑松木', 癸丑: '桑松木', 庚辰: '白腊金', 辛巳: '白腊金', 戊寅: '城墙土', 己卯: '城墙土', 庚午: '路旁土', 辛未: '路旁土', 甲申: '泉中水', 乙酉: '泉中水', 甲午: '沙中金', 乙未: '沙中金' };
const nayinNames = new Map<string, string>();
const BOOK_CHONG = new Set(['子午', '丑未', '寅申', '辰戌', '巳亥']); // p028 照印五对
const SIX_CHONG = new Set([...BOOK_CHONG, '卯酉']);

for (const d of days) {
  const f = dayFacts(d);
  if (bookDayGz(d) !== f.ganzhi) dayDiff++;
  if (bookMonthGz(f.yearGanzhi, f.monthZhi) !== f.monthGanzhi) monthDiff++;
  // 年：立春当天现行即新年；书按时刻（出生在立春时刻前用上年），按日看只在立春当天有分别
  if (d === LI[Number(d.slice(0, 4))]['立春']) yearLiChunDiff++;
  const ling = bookLing(d);
  const appLing = ZHI_WX[f.monthZhi];
  if (ling !== appLing) {
    lingDiff++;
    lingByMonth[f.monthZhi] = (lingByMonth[f.monthZhi] ?? 0) + 1;
  }
  const appState = wangXiang(f).match(/[旺相休囚死]于/)![0][0];
  if (STATE(f.gan, ling) !== appState) stateDiff++;
  assert.equal(STATE(f.gan, appLing), appState, `${d} 推法与 wangXiang 不同`);
  if (bookTuWang(d) !== isTuWang(d)) { tuDiff++; tuDiffDays.push(`${d}${isTuWang(d) ? '现行土王' : '书土旺'}`); }
  const ny = (LunarUtil.NAYIN as Record<string, string>)[f.ganzhi];
  if (BOOK_NAYIN[f.ganzhi] && BOOK_NAYIN[f.ganzhi] !== ny) { nayinDiff++; nayinNames.set(f.ganzhi, ny); }
  // 六冲：日支冲岁支（岁破）按书五对与六对判，不同的天数
  const pair = [f.zhi, f.yearZhi].sort((a, b) => ZHI.indexOf(a) - ZHI.indexOf(b)).join('');
  if (BOOK_CHONG.has(pair) !== SIX_CHONG.has(pair)) chongDiff++;
  const mpair = [f.zhi, f.monthZhi].sort((a, b) => ZHI.indexOf(a) - ZHI.indexOf(b)).join('');
  if (BOOK_CHONG.has(mpair) !== SIX_CHONG.has(mpair)) yuePoDiff++;
}

console.log('逐日范围 2025-01-01—2028-12-31，共', days.length, '天');
console.log('Z3 日柱：书公式与现行 dayFacts.ganzhi 不同', dayDiff, '天');
console.log('Z2 月柱：书公式（年按立春、月按节）与现行 monthGanzhi 不同', monthDiff, '天（交节当天现行按新月建）');
console.log('Z1 年柱：按日看只在立春当天有「时刻前后」之分，现行全天按新年：', yearLiChunDiff, '天');
console.log('Z5 当令五行：书（四季末 18 天属土）与现行 wangXiang（月支五行，辰戌丑未整月属土）不同', lingDiff, '天，按月支', lingByMonth);
console.log('Z5 今日「用日旺相休囚」显示的状态不同', stateDiff, '天');
console.log('Z6 土旺：书「四立前 18 天」与现行 isTuWang（太阳黄经差 18°）不同', tuDiff, '天', tuDiffDays.join(' '));
console.log('Z8 纳音名称：书与现行显示（LunarUtil.NAYIN）不同的日', nayinDiff, '天', Object.fromEntries([...nayinNames].map(([g, n]) => [g, `书${BOOK_NAYIN[g]}／现行${n}`])));
console.log('Z7 六冲：若照书只印五对（漏卯酉），岁破日少算', chongDiff, '天、月破日少算', yuePoDiff, '天（Y020 已据推算补卯酉，不采）');
assert.equal(dayDiff, 0);
assert.equal(monthDiff, 0);
