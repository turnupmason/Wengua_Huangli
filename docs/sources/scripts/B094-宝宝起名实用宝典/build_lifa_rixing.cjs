// B094《宝宝起名实用宝典》附录「2004—2020 年历法表」全部日行（S4）。
// 用法：node build_lifa_rixing.cjs          生成 docs/sources/data/B094-lifa-rixing.json 与同名 .txt（书式逐页格子）
//       node build_lifa_rixing.cjs --check  只核对两文件与推算同步（不同步退出码 1）
// 依据：lunar-javascript 1.7.7（apps/huangli/node_modules；工作树未装依赖时设 LUNAR_JS 指向它）。
// 本书口径（逐页看图核过，见 docs/sources/books/B094/lifa-duitu.md）：
//   每页 4 个公历月（1–4、5–8、9–12 月），每日一行 6 格：星期｜农历｜日干支｜宿｜建除｜纳音五行（「28 宿」栏两字＝宿＋建除）
//   农历栏：农历初一印月名（反白，格宽两字：正月…十月、十一、十二、闰X），其余印日名；建除交节当天按新月建；纳音只印末字五行。
//   书页 165（2004 年 9–12 月）原书扫描缺，行照推、pdf 记 null。
// 自检：总行数 6210、日期 2004-01-01…2020-12-31 逐日连续、干支六十循环、宿二十八循环、星期七循环、
//       建除只在交节日重复、与 B094-lifa-chouzha.json 看图录的 400 行逐格相合。
// AI 录入整理；创始人 2026-12-06 授权默认审定。
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { Solar } = require(process.env.LUNAR_JS || path.join(__dirname, '../../../../apps/huangli/node_modules/lunar-javascript'));

const ROOT = path.join(__dirname, '../../../..');
const OUT = path.join(ROOT, 'docs/sources/data/B094-lifa-rixing.json');
const TXT = OUT.replace(/\.json$/, '.txt');
const MN = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const ZX = '建除满平定执破危成收开闭';

// 书印月首格宽两字：正月…十月印「X月」，十一月、十二月印「十一」「十二」，闰月印「闰X」（p169 闰二、p173 十一、p204 十二 等，看图核过）
const monthLabel = (m) => (m < 0 ? '闰' + MN[-m] : MN[m].length === 2 ? MN[m] : MN[m] + '月');
// PDF 页：每年 3 页；2004 年 9–12 月（书页 165）缺，之后 PDF 页少 1
function pageOf(y, m) {
  const k = (y - 2004) * 3 + Math.floor((m - 1) / 4); // 0 起的书内序号，书页 163 + k
  if (k === 2) return { pdf: null, book: 165 };
  return { pdf: k < 2 ? 169 + k : 168 + k, book: 163 + k };
}

const COLS = ['date', 'pdf', '书页', '星期', '农历', '日干支', '宿', '建除', '纳音五行'];
const rows = [];
for (let s = Solar.fromYmd(2004, 1, 1); s.getYear() <= 2020; s = s.next(1)) {
  const l = s.getLunar();
  const { pdf, book } = pageOf(s.getYear(), s.getMonth());
  rows.push([s.toYmd(), pdf, book, s.getWeekInChinese(), l.getDay() === 1 ? monthLabel(l.getMonth()) : l.getDayInChinese(),
    l.getDayInGanZhi(), l.getXiu(), l.getZhiXing(), l.getDayNaYin().slice(-1)]);
}

// ---- 自检
const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JZ = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const XIU = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
const WK = '日一二三四五六';
assert.strictEqual(rows.length, 6210, '总行数');
assert.strictEqual(rows[0][0], '2004-01-01'); assert.strictEqual(rows.at(-1)[0], '2020-12-31');
let jiaoJie = 0;
for (let i = 1; i < rows.length; i++) {
  const [a, b] = [rows[i - 1], rows[i]];
  assert.strictEqual(Date.parse(b[0]) - Date.parse(a[0]), 864e5, '日期连续 ' + b[0]);
  assert.strictEqual((JZ.indexOf(a[5]) + 1) % 60, JZ.indexOf(b[5]), '干支循环 ' + b[0]);
  assert.strictEqual((XIU.indexOf(a[6]) + 1) % 28, XIU.indexOf(b[6]), '宿循环 ' + b[0]);
  assert.strictEqual((WK.indexOf(a[3]) + 1) % 7, WK.indexOf(b[3]), '星期循环 ' + b[0]);
  const jie = Solar.fromYmd(...b[0].split('-').map(Number)).getLunar().getJie();
  if (a[7] === b[7]) { assert.ok(jie, '建除重复只在交节日 ' + b[0]); jiaoJie++; }
  else assert.strictEqual((ZX.indexOf(a[7]) + 1) % 12, ZX.indexOf(b[7]), '建除循环 ' + b[0]);
}
assert.strictEqual(rows.filter((r) => r[1] === null).length, 122, '书页 165 缺 122 日（2004-09-01…12-31）');
const perPage = {};
for (const r of rows) if (r[1]) perPage[r[1]] = (perPage[r[1]] || 0) + 1;
assert.deepStrictEqual(Object.keys(perPage).map(Number), Array.from({ length: 50 }, (_, i) => 169 + i), '50 页');
// 与看图录的 400 行比（chouzha 把月首补全记作「闰X月」「十一月」「十二月」，书印两字）
const cz = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/sources/data/B094-lifa-chouzha.json'), 'utf8')).day_rows;
const byDate = new Map(rows.map((r) => [r[0], r]));
let czCells = 0;
for (const c of cz) {
  const r = byDate.get(c.date);
  assert.strictEqual(r[1], c.pdf, '页 ' + c.date);
  const want = [c['星期'], c['农历'].replace(/^(闰.|十[一二])月$/, '$1'), c['日干支'], c['宿'], c['建除'], c['纳音五行']];
  assert.deepStrictEqual(r.slice(3), want, '抽录行 ' + c.date); czCells += 6;
}

// ---- 输出
const meta = {
  source: { 书名: '宝宝起名实用宝典', 著者: '毛上文、温芳 编著', 台账: 'B094', 章节: '附录 2004—2020 年历法表（PDF p169–p218＝书页 163–213，缺书页 165）' },
  review: 'AI 录入整理；创始人 2026-12-06 授权默认审定',
  script: 'docs/sources/scripts/B094-宝宝起名实用宝典/build_lifa_rixing.cjs（lunar-javascript 1.7.7 按本书口径生成；逐页对图记录 docs/sources/books/B094/lifa-duitu.md）',
  scope: '全部日行 6210 行（2004-01-01…2020-12-31）×6 格；其中 2004-09-01…12-31 共 122 行在书页 165，原书扫描缺（pdf 记 null，需补扫后对图）。节气节日栏、月干支栏、页眉见 B094-lifa-chouzha.json。',
  口径: '农历栏：农历初一印月名（反白，两字：正月…十月、十一、十二、闰X），其余印日名；建除交节当天按新月建；纳音只印末字；宿与建除合印在「28 宿」栏',
  counts: { 日行: rows.length, 格: rows.length * 6, 页: 50, 缺页日行: 122, 交节日建除重复: jiaoJie, 与抽录400行相合格: czCells },
  columns: COLS,
};
const json = JSON.stringify(meta, null, 1).replace(/\n}$/, ',\n "rows": [\n') + rows.map((r) => '  ' + JSON.stringify(r)).join(',\n') + '\n ]\n}\n';
JSON.parse(json);

const txt = [
  '# B094-lifa-rixing（B094《宝宝起名实用宝典》附录 2004—2020 年历法表）人读版，照书式逐页排',
  '# AI 录入整理；创始人 2026-12-06 授权默认审定；机读版 B094-lifa-rixing.json；生成脚本 docs/sources/scripts/B094-宝宝起名实用宝典/build_lifa_rixing.cjs（不手改）',
  '# 每格：星期 农历 日干支 宿建除纳音（与书「星期｜农历｜干支｜28宿｜五行」五栏同序）；农历初一印月名（书中反白；十一月、十二月印「十一」「十二」，闰月印「闰X」）',
];
const groups = new Map();
for (const r of rows) { const k = r[2]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
for (const [book, rs] of groups) {
  const y = rs[0][0].slice(0, 4), ms = [...new Set(rs.map((r) => +r[0].slice(5, 7)))];
  txt.push('', `== ${rs[0][1] ? 'PDF p' + rs[0][1] : '（扫描缺页，需补扫）'} · 书页 ${book} · ${y} 年 ${ms[0]}–${ms.at(-1)} 月 ==`);
  txt.push('日  ' + ms.map((m) => `${String(m).padStart(2)}月`.padEnd(14, '　')).join('｜'));
  for (let d = 1; d <= 31; d++) {
    const cells = ms.map((m) => { const r = rs.find((x) => +x[0].slice(5, 7) === m && +x[0].slice(8) === d); return r ? `${r[3]} ${r[4]} ${r[5]} ${r[6]}${r[7]}${r[8]}` : '　'.repeat(8); });
    txt.push(String(d).padStart(2) + '  ' + cells.join('｜'));
  }
}
const txtStr = txt.join('\n') + '\n';

if (process.argv.includes('--check')) {
  const ok = fs.readFileSync(OUT, 'utf8') === json && fs.readFileSync(TXT, 'utf8') === txtStr;
  console.log(ok ? 'OK：json、txt 与推算同步' : '不同步'); process.exit(ok ? 0 : 1);
}
fs.writeFileSync(OUT, json); fs.writeFileSync(TXT, txtStr);
console.log('写', path.basename(OUT), JSON.stringify(meta.counts));
