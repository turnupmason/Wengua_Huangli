/**
 * B045 刻本總鈐、總錦对图底稿：用 apps/huangli/src/domain/liuren.ts 推出六十日 × 十二盘（720 课）四课三传，输出 TSV。
 * 跑法（在 apps/huangli 下）：./node_modules/.bin/esbuild ../../docs/sources/scripts/B045-六壬大全/zongqian-base.ts --bundle --platform=node --format=cjs --outfile=<草稿>/zq.cjs && node <草稿>/zq.cjs > <草稿>/zq-base.tsv
 * 列：日	盘（天盘某支加地盘子，即「X加子」）	偏移（天盘较地盘进几位）	四课（上/下）	三传（本书涉害法）	取法	三传（B044 见机察微法）	取法
 * 两种涉害口径只在 12 课上不同；刻本与哪一种合，由 build_zongqian.py 逐格比对。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { liuren } from '../../../../apps/huangli/src/domain/liuren';
const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
for (let i = 0; i < 60; i++) {
  const day = G[i % 10] + Z[i % 12];
  for (let o = 0; o < 12; o++) {
    const p = liuren({ dayGz: day, hourZhi: '子', jiang: Z[o], night: false, shehai: 'B045' });
    const q = liuren({ dayGz: day, hourZhi: '子', jiang: Z[o], night: false, shehai: 'B044' });
    console.log([day, `${Z[o]}加子`, o, p.ke.map((k) => k.up + '/' + k.down).join(' '), p.chuan.map((c) => c.zhi).join(''), p.method, q.chuan.map((c) => c.zhi).join(''), q.method].join('\t'));
  }
}
