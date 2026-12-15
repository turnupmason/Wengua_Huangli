/**
 * B093《姓名判断术批判》S7：书中与历法、干支沾边的 3 处，与现行判定 2025-01-01—2028-12-31 逐日实算对照。
 * 只读，不改任何文件。结果写在 docs/rules/candidates/B093-buqi.md。
 * 用法（在仓库根）：cd apps/huangli && npx tsx ../../docs/sources/scripts/B093-姓名判断术批判/s7_duizhao.ts
 * AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { dayFacts, wangXiang } from '../../../../apps/huangli/server/yuxiaji';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(path.resolve(HERE, '../../../../apps/huangli/package.json'));
const { Solar } = req('lunar-javascript');
const book = JSON.parse(readFileSync(path.resolve(HERE, '../../data/B093-p130-p135-ganzhi-wuxing.json'), 'utf8'));

const days: string[] = [];
for (let s = Solar.fromYmd(2025, 1, 1); s.getYear() <= 2028; s = s.next(1)) days.push(s.toYmd());
assert.equal(days.length, 1461);

// Z1 年干支以立春为界：书说「2 月 4 日或 5 日立春后」。逐日找立春日，看有无落在 4、5 日以外。
const lichun = days.filter((d) => dayFacts(d).jieqi === '立春');
const off = lichun.filter((d) => !['02-04', '02-05'].includes(d.slice(5)));
// 书若照字面「4 日起」算新年，与现行「立春当天即新年」不同的天：立春在 2 月 3 日的那一天
for (const d of lichun) assert.notEqual(dayFacts(d).yearGanzhi, dayFacts(Solar.fromYmd(+d.slice(0, 4), +d.slice(5, 7), +d.slice(8)).next(-1).toYmd()).yearGanzhi);
console.log(`Z1 立春日 2025–2028：${lichun.join('、')}；不在 2 月 4、5 日的 ${off.length} 个（${off.join('、') || '无'}）`);

// Z2 王相休囚死：书表（p135）照印与核定两版，对现行 wangXiang（日干对月令）逐日比。
const SEASON: Record<string, string> = { 寅: '春', 卯: '春', 巳: '夏', 午: '夏', 申: '秋', 酉: '秋', 亥: '冬', 子: '冬', 辰: '四季', 戌: '四季', 丑: '四季', 未: '四季' };
const COL = ['旺', '相', '休', '囚', '死'];
const GAN_WX: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const printed: Record<string, string[]> = book.wangxiang_book;
const fixed: Record<string, string[]> = { ...printed, 四季: printed['四季'].map((x, i) => (i === 4 ? '水' : x)) };
assert.equal(book.errata[0].expected, '水 死');
const look = (t: Record<string, string[]>, mz: string, gan: string) => {
  const i = t[SEASON[mz]].indexOf(GAN_WX[gan]);
  return i < 0 ? '（表中无）' : COL[i];
};
let dFixed = 0, dPrinted = 0;
for (const d of days) {
  const f = dayFacts(d);
  const cur = wangXiang(f).match(/日(.)于/)![1];
  if (look(fixed, f.monthZhi, f.gan) !== cur) dFixed++;
  if (look(printed, f.monthZhi, f.gan) !== cur) dPrinted++;
}
assert.equal(dFixed, 0);
console.log(`Z2 王相休囚死：书表（核定「四季·死」为水）对现行 wangXiang 不同 ${dFixed} 天；若照印（四季行无水）不同 ${dPrinted} 天（辰戌丑未月壬癸日）`);

// Z3 地支五行季节口径：书把辰戌丑未在土与他行重出，书中只用于说明观念，没有可执行的取舍规则，不形成判定；只数辰戌丑未日供参考。
const siku = days.filter((d) => '辰戌丑未'.includes(dayFacts(d).zhi)).length;
console.log(`Z3 地支五行：书无取舍规则，不形成判定，影响 0 天（参考：辰戌丑未日共 ${siku} 天）`);
console.log('B093 S7 对照完成：断言全部通过');
