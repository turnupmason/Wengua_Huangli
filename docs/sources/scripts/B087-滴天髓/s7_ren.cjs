// S7：阴干「本命羊刃日」两说逐日实算（2025-01-01–2028-12-31）。
// 现行 apps/huangli/server/xiangzhu.ts REN：乙辰 丁未 己未 辛戌 癸丑；任铁樵《阐微》地位篇（电子本 p115，阐微扫描本见 B087-chanwei-jiaokan）：乙寅 丁巳 辛申 癸亥（己未言）。
// 用法（仓库根）：NODE_PATH=apps/huangli/node_modules node docs/sources/scripts/B087-滴天髓/s7_ren.cjs
const { Solar } = require('lunar-javascript');
const CUR = { 乙: '辰', 丁: '未', 己: '未', 辛: '戌', 癸: '丑' };
const REN = { 乙: '寅', 丁: '巳', 辛: '申', 癸: '亥' };
const cnt = {}; let n = 0;
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 86400000) {
  const d = new Date(t);
  const z = Solar.fromYmd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()).getLunar().getDayZhi();
  cnt[z] = (cnt[z] || 0) + 1; n++;
}
console.log('天数', n, '日支分布', JSON.stringify(cnt));
for (const g of Object.keys(CUR)) {
  const lose = cnt[CUR[g]], gain = REN[g] ? cnt[REN[g]] : 0;
  console.log(`${g}年生：现行刃${CUR[g]}日 ${lose} 天（改后不再降等）；任氏刃${REN[g] || '（未言）'}日 ${gain} 天（改后降一等）；合计变动 ${lose + gain} 天`);
}
