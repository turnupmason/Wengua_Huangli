// 用 Meeus《Astronomical Algorithms》第 2 版（1998）书中例题与表格数值，核 lunar-javascript 1.7.7 的
// 儒略日、二分二至（节气）与朔时刻，并核 server/data/eclipses.json 的食甚时刻。只读，不改任何数据。
// 用法（在 apps/huangli 下）：node ../../docs/sources/scripts/待定-Meeus核验/meeus-check.mjs
// 书中数值均为力学时 TD；换北京时间：UT = TD − ΔT，北京 = UT + 8h。ΔT 取书表 10.A（1962 34.0、1977 48、
// 1996 61.6、1998 63.0）与书中外推（2000 +65、2005 +69），中间线性内插；ΔT 误差 ±3 秒以内，不影响「分钟级」结论。
// 书页→PDF 页：PDF＝书页＋8（Astronomical-Algorithms.pdf，488 页）。所用：例 7.a/7.b 书 61、测试表书 62（PDF 69–70）；
// 表 10.A 书 79（PDF 87）；例 27.a 书 180（PDF 188）；表 27.E 书 182（PDF 190）；例 49.a 书 353（PDF 361）；
// 例 54.a 书 384、54.b 书 385、54.d 书 386（PDF 392–394）。2026-12-14 逐格对图（表 27.E 40 格全合）。
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(process.cwd() + '/');
const { Solar, ShouXingUtil } = require('lunar-javascript');
const J2000 = 2451545;

const DT = [[1962, 34.0], [1977, 48], [1996, 61.6], [1998, 63.0], [2000, 65], [2005, 69]];
const dT = (y) => { for (let i = 1; i < DT.length; i++) if (y <= DT[i][0]) { const [a, va] = DT[i - 1], [b, vb] = DT[i]; return va + ((y - a) * (vb - va)) / (b - a); } return DT.at(-1)[1]; };
// 公历时刻 → JD（Meeus 公式 7.1，格里历）
const jdOf = (Y, M, D) => { if (M <= 2) { Y -= 1; M += 12; } const A = Math.floor(Y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + D + B - 1524.5; };
const tdToBjJd = (y, mo, d, h, mi, s) => jdOf(y, mo, d + (h + mi / 60 + s / 3600) / 24) - dT(y + (mo - 0.5) / 12) / 86400 + 8 / 24;
const fmt = (jd) => Solar.fromJulianDay(jd).toYmdHms();
let fail = 0;
const check = (name, ok, msg) => { if (!ok) fail++; console.log(`${ok ? '✓' : '✗'} ${name}：${msg}`); };

// 一、儒略日（例 7.a、7.b 与第 62 页测试表中格里历各行）
for (const [y, m, d, want] of [[1957, 10, 4.81, 2436116.31], [2000, 1, 1.5, 2451545.0], [1999, 1, 1.0, 2451179.5], [1987, 1, 27.0, 2446822.5], [1987, 6, 19.5, 2446966.0], [1988, 1, 27.0, 2447187.5], [1988, 6, 19.5, 2447332.0], [1900, 1, 1.0, 2415020.5], [1600, 1, 1.0, 2305447.5], [1600, 12, 31.0, 2305812.5]]) {
  const di = Math.floor(d), sec = Math.round((d - di) * 86400);
  const got = Solar.fromYmdHms(y, m, di, Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60).getJulianDay();
  check(`JD ${y}-${m}-${d}`, Math.abs(got - want) < 1e-4, `书 ${want}，lunar ${got.toFixed(5)}`);
}
{ const got = Solar.fromYmdHms(333, 1, 27, 12, 0, 0).getJulianDay(); check('JD 333-01-27 12h（儒略历，例 7.b）', Math.abs(got - 1842713.0) < 1e-4, `书 1842713.0，lunar ${got.toFixed(5)}`); }

// 二、二分二至：表 27.E（1996–2005，完整 VSOP87，TD）＋例 27.a（1962 夏至 21:24:42 TD，VSOP87 值）
const T27E = {
  1996: ['20 8 04 07', '21 2 24 46', '22 18 01 08', '21 14 06 56'], 1997: ['20 13 55 42', '21 8 20 59', '22 23 56 49', '21 20 08 05'],
  1998: ['20 19 55 35', '21 14 03 38', '23 5 38 15', '22 1 57 31'], 1999: ['21 1 46 53', '21 19 50 11', '23 11 32 34', '22 7 44 52'],
  2000: ['20 7 36 19', '21 1 48 46', '22 17 28 40', '21 13 38 30'], 2001: ['20 13 31 47', '21 7 38 48', '22 23 05 32', '21 19 22 34'],
  2002: ['20 19 17 13', '21 13 25 29', '23 4 56 28', '22 1 15 26'], 2003: ['21 1 00 50', '21 19 11 32', '23 10 47 53', '22 7 04 53'],
  2004: ['20 6 49 42', '21 0 57 57', '22 16 30 54', '21 12 42 40'], 2005: ['20 12 34 29', '21 6 47 12', '22 22 24 14', '21 18 36 01'],
};
const NAMES = ['春分', '夏至', '秋分', '冬至'], MONTH = [3, 6, 9, 12];
const rows = [];
for (const [y, list] of [...Object.entries(T27E).map(([y, l]) => [+y, l]), [1962, [null, '21 21 24 42', null, null]]]) {
  list.forEach((s, i) => {
    if (!s) return;
    const [d, h, mi, se] = s.split(' ').map(Number);
    const want = tdToBjJd(y, MONTH[i], d, h, mi, se);
    // ① App 实际用的：getJieQiTable（与 yuxiaji.ts 相同取法）
    const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
    // 表里当年冬至的键是 DONG_ZHI（上一年的冬至才用「冬至」），按年月取
    const got = Object.entries(t).filter(([k]) => k === NAMES[i] || k === 'DONG_ZHI').map(([, v]) => v).find((v) => v.getYear() === y && v.getMonth() === MONTH[i]);
    const gotJd = got.getJulianDay();
    // ② 精确值：qiAccurate（第 k 个 15°，春分为 0）
    // w 为太阳累计黄经（弧度），在三周之内取最靠近书值的一个（与 yuxiaji.ts 取 k 的做法相同）
    const w0 = (2 * Math.PI) * (y - 2000) + (Math.PI / 2) * i;
    const accJd = [w0 - 2 * Math.PI, w0, w0 + 2 * Math.PI].map((w) => J2000 + ShouXingUtil.qiAccurate(w)).reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
    const dTable = (gotJd - want) * 1440, dAcc = (accJd - want) * 1440;
    rows.push(Math.abs(dAcc));
    check(`${y} ${NAMES[i]}`, Math.abs(dTable) < 2 && Math.abs(dAcc) < 2, `书（换北京时）${fmt(want)}；getJieQiTable ${got.toYmdHms()}（差 ${dTable.toFixed(2)} 分）；qiAccurate ${fmt(accJd)}（差 ${dAcc.toFixed(2)} 分）`);
  });
}
console.log(`  二分二至 ${rows.length} 个，qiAccurate 最大差 ${Math.max(...rows).toFixed(2)} 分钟`);

// 三、朔：例 49.a（1977-02-18 3:37:40 TD，ELP-2000/82 值；书说 ΔT=48 秒）
{
  const want = tdToBjJd(1977, 2, 18, 3, 37, 40);
  const n = Math.round((want - 2451550.1) / 29.530588853);
  const got = [n - 1, n, n + 1].map((k) => J2000 + ShouXingUtil.shuoHigh(2 * Math.PI * k)).reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
  check('1977-02 朔（例 49.a）', Math.abs(got - want) * 1440 < 2, `书（换北京时）${fmt(want)}；shuoHigh ${fmt(got)}（差 ${((got - want) * 1440).toFixed(2)} 分）`);
  const ld = Solar.fromYmd(1977, 2, 18).getLunar();
  check('1977-02-18 是农历初一', ld.getDay() === 1, `lunar 农历 ${ld.getMonthInChinese()}月${ld.getDayInChinese()}`);
}

// 四、交食：例 54.a 日偏食 1993-05-21 食甚 14:20:14 TD（精确值）；例 54.b 日全食 2009-07-22 约 2:37 TD（书中近似法）；
// 例 54.d 月全食 1997-09-16 约 18:47 UT。核 server/data/eclipses.json（UT，到分钟）。
const ecl = JSON.parse(readFileSync('server/data/eclipses.json', 'utf8')).list;
for (const [name, kind, utIso, tol] of [
  ['1993-05-21 日偏食（例 54.a）', '日偏食', new Date(Date.UTC(1993, 4, 21, 14, 20, 14) - dT(1993.4) * 1000), 3],
  ['2009-07-22 日全食（例 54.b）', '日全食', new Date(Date.UTC(2009, 6, 22, 2, 37, 0) - 66 * 1000), 5],
  ['1997-09-16 月全食（例 54.d）', '月全食', new Date(Date.UTC(1997, 8, 16, 18, 47, 0)), 5],
]) {
  const hit = ecl.find((e) => Math.abs(new Date(e.peak) - utIso) < 86400e3);
  const diff = hit ? (new Date(hit.peak) - utIso) / 60000 : NaN;
  check(name, !!hit && hit.k === kind && Math.abs(diff) <= tol, hit ? `书 ${utIso.toISOString().slice(0, 16)}Z；eclipses.json ${hit.k} ${hit.peak}（差 ${diff.toFixed(1)} 分）` : 'eclipses.json 无此食');
}
// 五、2025–2028 交节时刻离北京时间午夜最近的几个（差在 1 分钟内的，交节日才可能因算法误差差一天）
{
  const near = [];
  for (let y = 2025; y <= 2028; y++) for (const [k, v] of Object.entries(Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable())) {
    if (v.getYear() !== y || near.some((x) => x[1].startsWith(v.toYmdHms()))) continue; // 表里同一时刻有中文、拼音两个键
    const m = v.getHour() * 60 + v.getMinute() + v.getSecond() / 60;
    near.push([Math.min(m, 1440 - m), `${v.toYmdHms()} ${k}`]);
  }
  near.sort((a, b) => a[0] - b[0]);
  check('2025–2028 交节无一在午夜前后 1 分钟内', near[0][0] > 1, `共 ${near.length} 个；最近 ${near.slice(0, 3).map(([d, s]) => `${s}（离午夜 ${d.toFixed(1)} 分）`).join('、')}`);
}
console.log(fail ? `共 ${fail} 项不合` : '全部相合');
process.exitCode = fail ? 1 : 0;
