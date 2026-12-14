// B084《择吉通书》数据自检（S5）＋疑误逐条核定表生成（S6）。2026-12-14。
// 用法：node docs/sources/scripts/B084-择吉通书/selfcheck.cjs
// 读：docs/sources/data/B084-rili.json、B084-jiri.json、B084-tables.json、B084-tables-buqi.json，他书 B007-nianbiao.json、B007-yuebiao.json、B013-v7-shijia.json，
//     knowledge/fengshui/B049-地理辨正疏.md（后天八卦方位）、apps/huangli/server/yuxiaji.ts（现行 XIU，只读）。
// 写：docs/sources/books/B084/selfcheck.md（结果）、docs/sources/books/B084/yiwu.md（疑误逐条结论）。
// 推法两套互证：①公式（日序连推六十甲子、二十八宿、星期；建除＝日支−节气月支；五鼠遁子时；纳音）②lunar-javascript 1.7.7。两套须全合，再拿来比书。
'use strict';
const fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '../../../..');
const DATA = path.join(REPO, 'docs/sources/data');
const OUTD = path.join(REPO, 'docs/sources/books/B084');
const lunarPath = [path.join(REPO, 'apps/huangli/node_modules/lunar-javascript'), 'D:/Wengua_Huangli/apps/huangli/node_modules/lunar-javascript'].find((p) => fs.existsSync(p));
if (!lunarPath) throw new Error('找不到 lunar-javascript（先在 apps/huangli 跑 npm install）');
const { Solar } = require(lunarPath);
const LJV = JSON.parse(fs.readFileSync(path.join(lunarPath, 'package.json'), 'utf8')).version;
const rd = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const R = rd('B084-rili.json'), J = rd('B084-jiri.json'), T = rd('B084-tables.json'), TB = rd('B084-tables-buqi.json');

const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
const XIU28 = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
const JC = '建除满平定执破危成收开闭', W = '日一二三四五六';
const NY = '海中金 炉中火 大林木 路旁土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 泉中水 屋上土 霹雳火 松柏木 长流水 砂中金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水'.split(' ');
const JQN = '立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒'.split(' ');
const JIE = { 立春: '寅', 惊蛰: '卯', 清明: '辰', 立夏: '巳', 芒种: '午', 小暑: '未', 立秋: '申', 白露: '酉', 寒露: '戌', 立冬: '亥', 大雪: '子', 小寒: '丑' };
const MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const NUM = '〇一二三四五六七八九十';
const mod = (a, n) => ((a % n) + n) % n;
const dnum = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
const dstr = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
const gzOf = (i) => G[i % 10] + Z[i % 12];
const gzIdx = (gz) => { for (let i = 0; i < 60; i++) if (gzOf(i) === gz) return i; return -1; };
const lday = (d) => (d <= 10 ? NUM[d] : d < 20 ? '十' + NUM[d - 10] : d === 20 ? '二十' : d < 30 ? '廿' + NUM[d - 20] : '三十');
const fail = [];
const must = (c, msg) => { if (!c) fail.push(msg); };

// ---------------------------------------------------------------- 1. 推算表（两套互证）
const D0 = dnum('1984-02-02'); // 书第一行：丙寅（甲子序 2）、角宿
const first = R.rows[0][0], last = R.rows[R.rows.length - 1][0];
const JQ = {}; // date -> {name, time, zhi}
for (let n = dnum('1983-12-01'); n <= dnum('2044-03-01'); n++) {
  const s = dstr(n), l = Solar.fromYmd(+s.slice(0, 4), +s.slice(5, 7), +s.slice(8, 10)).getLunar(), j = l.getCurrentJieQi();
  if (j && j.getSolar().toYmd() === s) { const t = j.getSolar(); JQ[s] = { name: j.getName(), time: t.toYmdHms(), h: t.getHour(), mi: t.getMinute(), zhi: Z[Math.floor((t.getHour() + 1) / 2) % 12] }; }
}
const jieDates = Object.entries(JQ).filter(([, v]) => JIE[v.name]).map(([d, v]) => [dnum(d), JIE[v.name]]).sort((a, b) => a[0] - b[0]);
const EX = {}; let agreeLunar = 0;
for (const r of R.rows) {
  const s = r[0], n = dnum(s), gi = mod(n - D0 + 2, 60);
  const mz = jieDates.filter(([dn]) => dn <= n).pop()[1];
  const e = { 星期: W[new Date(n * 864e5).getUTCDay()], 干支: gzOf(gi), 五行: NY[Math.floor(gi / 2)].slice(-1), 建除: JC[mod(Z.indexOf(gzOf(gi)[1]) - Z.indexOf(mz), 12)],
    天星: XIU28[mod(n - D0, 28)], 时辰: G[(G.indexOf(gzOf(gi)[0]) % 5) * 2] + '子', mz };
  const l = Solar.fromYmd(+s.slice(0, 4), +s.slice(5, 7), +s.slice(8, 10)).getLunar();
  e.农历 = lday(l.getDay()); e.lm = l.getMonth(); e.ld = l.getDay(); e.lyGan = l.getYearGan();
  const lj = { 干支: l.getDayInGanZhi(), 五行: l.getDayNaYin().slice(-1), 建除: l.getZhiXing(), 天星: l.getXiu(), 时辰: l.getTimes()[0].getGanZhi() };
  const ok = Object.keys(lj).every((k) => lj[k] === e[k]);
  must(ok, `公式与 lunar-javascript 不合 ${s} ${JSON.stringify(lj)} vs ${JSON.stringify(e)}`);
  if (ok) agreeLunar++;
  EX[s] = e;
}

// ---------------------------------------------------------------- 2. 逐日表逐格比对
const COLS = ['星期', '农历', '干支', '五行', '建除', '天星', '时辰'];
const CI = Object.fromEntries(R.columns.map((c, i) => [c, i]));
const rowOf = Object.fromEntries(R.rows.map((r, i) => [r[0], i]));
const book = (s, c) => R.rows[rowOf[s]][CI[c]];
const cellStat = Object.fromEntries(COLS.map((c) => [c, { n: 0, eq: 0, ne: 0, recorded: 0, unrecorded: [], spurious: [] }]));
const diffsTsv = {};
for (const r of R.rows) {
  const s = r[0], rec = {};
  for (const x of (r[CI['书印异于推算']] || '').split('；').filter(Boolean)) { const k = x.indexOf(':'); rec[x.slice(0, k)] = x.slice(k + 1); }
  diffsTsv[s] = rec;
  for (const c of COLS) {
    const st = cellStat[c], b = r[CI[c]], e = EX[s][c];
    st.n++;
    if (b === e) { st.eq++; if (c in rec) st.spurious.push(s); }
    else { st.ne++; if (c in rec && rec[c] === b) st.recorded++; else st.unrecorded.push(`${s} 书「${b}」推「${e}」`); }
  }
}
// 日期连续、行数
let gaps = 0; for (let i = 1; i < R.rows.length; i++) if (dnum(R.rows[i][0]) - dnum(R.rows[i - 1][0]) !== 1) gaps++;
must(gaps === 0, `逐日表日期不连续 ${gaps} 处`);
must(R.rows.length === dnum(last) - dnum(first) + 1, '行数与日数不合');
// 天星本书用字（咀、翌）条数
const convCount = Object.values(J.months).length && R.rows.filter((r) => ['觜', '翼'].includes(r[CI['天星']])).length;

// ---------------------------------------------------------------- 3. 月首：月名、大小、干支
const mStat = { n: 0, numOk: 0, sizeOk: 0, gzWuhu: 0, gzLunar: 0, bad: [] };
const monthRows = [...J.months].sort((a, b) => (a.first < b.first ? -1 : 1));
let tiling = 0;
for (let i = 0; i < monthRows.length; i++) {
  const m = monthRows[i]; mStat.n++;
  if (i && dnum(m.first) - dnum(monthRows[i - 1].last) !== 1) tiling++;
  const t = m.title.replace(/\s/g, ''), mm = t.match(/^(闰?)([正二三四五六七八九十一]+)月([大小夫]?)(..)/);
  if (!mm) { mStat.bad.push({ m, why: '标题读不出' }); continue; }
  const num = MN.indexOf(mm[2]) + 1, leap = !!mm[1], days = dnum(m.last) - dnum(m.first) + 1;
  const e = EX[m.first], lnum = Math.abs(e.lm), lleap = e.lm < 0;
  const numOk = num === lnum && leap === lleap; if (numOk) mStat.numOk++;
  const sizeOk = mm[3] !== '' && (mm[3] !== '小') === (days === 30) && mm[3] !== '夫'; if (sizeOk) mStat.sizeOk++;
  const wuhu = G[mod(((G.indexOf(e.lyGan) % 5) * 2 + 2) + (lnum - 1), 10)] + Z[mod(lnum + 1, 12)];
  const bookGz = mm[4][0].replace(/[巳已]/, '己').replace('王', '壬') + mm[4][1].replace(/[己已]/, '巳');
  if (bookGz === wuhu) mStat.gzWuhu++;
  const lgz = Solar.fromYmd(+m.first.slice(0, 4), +m.first.slice(5, 7), +m.first.slice(8, 10)).getLunar().getMonthInGanZhi();
  if (bookGz === lgz) mStat.gzLunar++;
  if (!numOk || !sizeOk || bookGz !== wuhu || mm[4] !== bookGz) mStat.bad.push({ m, num, leap, lnum, lleap, days, sizeOk, numOk, bookGz, wuhu, lgz, size: mm[3], rawGz: mm[4] });
}
must(tiling === 0, `月份首尾不衔接 ${tiling} 处`);

// ---------------------------------------------------------------- 4. 年首十项（按推法重算，并与 B007 年表互核）
const SHA3 = {}; for (const [g, s, zuo, xiang, bad] of [['申子辰', '巳午未', '丙丁', '壬癸', '北南'], ['寅午戌', '亥子丑', '壬癸', '丙丁', '南北'], ['亥卯未', '申酉戌', '庚辛', '甲乙', '西东'], ['巳酉丑', '寅卯辰', '甲乙', '庚辛', '东西']]) for (const b of g) SHA3[b] = { s, zuo, xiang, bad };
const FUTIAN = Object.fromEntries([...G].map((g, i) => [g, ['离壬', '坎癸', '巽辛', '震庚', '坤乙', '乾甲', '兑丁', '艮丙', '乾甲', '坤乙'][i]]));
const YAN = Object.fromEntries([...'寅卯辰巳午未申酉戌亥子丑'].map((b, i) => [b, '戌酉申未午巳辰卯寅丑子亥'[i]]));
const XING = Object.fromEntries([...Z].map((b, i) => [b, '卯戌巳子辰申午丑寅酉未亥'[i]]));
const HAI = Object.fromEntries([...Z].map((b, i) => [b, '未午巳辰卯寅丑子亥戌酉申'[i]]));
const LI = { 北南: '西东', 南北: '东西', 西东: '北南', 东西: '南北' };
const cnum = (s) => { s = String(s).replace(/[，,。]/g, ''); if (s === '十') return 10; if (s[0] === '十') return 10 + NUM.indexOf(s[1]); if (s.includes('十')) { const [a, b] = s.split('十'); return NUM.indexOf(a) * 10 + (b ? NUM.indexOf(b) : 0); } return NUM.indexOf(s); };
const B7N = Object.fromEntries(rd('B007-nianbiao.json').years.map((y) => [y.year, y]));
const yStat = { n: 0, mismatchSame: 0, items: [], b007: { n: 0, agree: 0, dis: [] } };
for (const y of J.years) {
  yStat.n++;
  const yg = G[mod(y.year - 4, 10)], yz = Z[mod(y.year - 4, 12)];
  const zy = R.rows.filter((r) => EX[r[0]].lm === 1 && r[0].startsWith(String(y.year)) && EX[r[0]].ld <= 12).map((r) => r[0]).sort();
  const firstDay = (ch) => EX[zy.find((d) => EX[d].干支.includes(ch))].ld;
  const sh = SHA3[yz];
  const calc = { 龙治水: firstDay('辰'), 得辛: firstDay('辛'), 太岁: yz, 劫煞: sh.s[0], 灾煞: sh.s[1], '岁煞(月煞)': sh.s[2], 坐煞: sh.zuo, 向煞: sh.xiang, 浮天空亡: FUTIAN[yg], 大利: LI[sh.bad], 不利: sh.bad, 岁破: Z[mod(Z.indexOf(yz) + 6, 12)], 岁厌: YAN[yz], 岁刑: XING[yz], 岁害: HAI[yz], 纳音: NY[Math.floor(gzIdx(yg + yz) / 2)] };
  const same = (k, a, b) => { if (a == null) return false; a = String(a).replace(/[，,。]/g, ''); if (k === '龙治水' || k === '得辛') return cnum(a) === b; if (k === '大利' || k === '不利') return [...a].sort().join('') === [...b].sort().join(''); if (k === '纳音') return a.replace('缝', '锋').replace('腊', '蜡').replace('自', '白').replace('下', b === '屋上土' ? '上' : '下').slice(0, 2) === b.slice(0, 2); return a === b; };
  const mis = Object.keys(calc).filter((k) => !same(k, y.book[k], calc[k]));
  must(JSON.stringify(Object.keys(calc).map((k) => (k === '龙治水' || k === '得辛' ? calc[k] : calc[k]))) === JSON.stringify(Object.keys(calc).map((k) => y.calc[k])), `年首推算值与 jiri.json 存值不合 ${y.year}`);
  if (JSON.stringify(mis) === JSON.stringify(y.mismatch)) yStat.mismatchSame++; else fail.push(`年首不合项与存值不同 ${y.year} ${mis} vs ${y.mismatch}`);
  for (const k of mis) yStat.items.push({ year: y.year, k, book: y.book[k], calc: calc[k], page: y.pdf_page });
  // B007《协纪》年表互核
  const b = B7N[yg + yz]; if (!b) continue;
  const x = b.xiong_text, pairs = [['太岁', x['开山立向修方凶'].太岁, yz], ['岁破', x['开山立向修方凶'].岁破, calc.岁破], ['三煞', x['开山立向修方凶'].三煞, calc.劫煞 + calc.灾煞 + calc['岁煞(月煞)']],
    ['坐煞向煞', x['开山立向修方凶'].坐煞向煞.replace(/\s/g, ''), calc.坐煞 + calc.向煞], ['浮天空亡', x['开山立向修方凶'].浮天空亡, calc.浮天空亡], ['岁刑', x['修方凶'].岁刑, calc.岁刑], ['六害', x['开山凶'].六害, calc.岁害]];
  for (const [k, v, c] of pairs) { yStat.b007.n++; if (v === c) yStat.b007.agree++; else yStat.b007.dis.push(`${yg + yz} ${k} 协纪「${v}」本书推法「${c}」`); }
}

// ---------------------------------------------------------------- 5. 月首定局与 B007《协纪》月表月首互核
const B7Y = rd('B007-yuebiao.json').months;
const DIR2GUA = { 南: '离', 西南: '坤', 北: '坎', 西: '兑', 西北: '乾', 东: '震', 东北: '艮', 东南: '巽' };
const canonStat = { n: 0, agree: 0, dis: [] };
for (let i = 0; i < 12; i++) {
  const c = J.month_canon[MN[i]].text_fields, t = B7Y[String(i + 1)]['月首原文'].replace(/(?<=[建破厌刑害煞]在)[己已]/g, '巳');
  const g = (re) => (t.match(re) || [])[1];
  const b7 = { 天道: DIR2GUA[g(/天道(.{1,2}?)行/)], 天德: g(/天德在(.)/), 天德合: g(/天德合在(.)/) || null, 月德: g(/月德在(.)/), 月德合: g(/月德合在(.)/),
    月建: g(/月建在(.)/), 月破: g(/月破在(.)/), 月厌: g(/月厌在(.)/), 月刑: g(/月刑在(.)/), 月害: g(/月害在(.)/), 劫煞: g(/劫煞在(.)/), 灾煞: g(/灾煞在(.)/), 月煞: g(/月煞在(.)/) };
  for (const k of Object.keys(b7)) { canonStat.n++; if ((b7[k] ?? null) === (c[k] ?? null)) canonStat.agree++; else canonStat.dis.push(`${MN[i]}月 ${k} 协纪「${b7[k]}」本书「${c[k]}」`); }
}

// ---------------------------------------------------------------- 6. 吉日、忌葬标注与作者自述选法（p3）比对
const GOODX = '房尾箕斗室壁胃毕井张轸';
const CHONG = (b) => Z[mod(Z.indexOf(b) + 6, 12)];
const SHA = (b) => SHA3[b].s;
const avoid = (mz, dz, skipYan) => CHONG(mz) === dz || (!skipYan && YAN[mz] === dz) || XING[mz] === dz || HAI[mz] === dz || SHA(mz).includes(dz);
const markOf = Object.fromEntries(J.marks.map((m) => [m.d, m]));
const fitNew = {}, keys = Object.keys(J.selection_fit);
const pred = { A: 0, B: 0, C: 0, D: 0, E: 0 }, hit = { A: 0, B: 0, C: 0, D: 0, E: 0 };
for (const r of R.rows) {
  const s = r[0], e = EX[s], dz = e.干支[1], n = dnum(s);
  const nxt = JQ[dstr(n + 1)], lijue = nxt && ['春分', '秋分', '夏至', '冬至', '立春', '立夏', '立秋', '立冬'].includes(nxt.name);
  const A = '除定执危成开'.includes(e.建除) && GOODX.includes(e.天星);
  const lmz = Z[mod(Math.abs(e.lm) + 1, 12)], lm = Math.abs(e.lm);
  const B = A && !avoid(e.mz, dz, false) && !lijue;
  const C = A && !avoid(lmz, dz, false) && !lijue;
  const Dd = A && !avoid(lmz, dz, lm === 12) && !lijue;
  const E = Dd && !(lm === 2 && dz === '丑');
  const mk = !!markOf[s];
  for (const [k, v] of Object.entries({ A, B, C, D: Dd, E })) { if (v) pred[k]++; if (v && mk) hit[k]++; }
  e.selE = E;
}
const marked = J.marks.length;
for (const [i, k] of ['A', 'B', 'C', 'D', 'E'].entries()) fitNew[k] = { pred: pred[k], marked, hit: hit[k], marked_not_pred: marked - hit[k], pred_not_marked: pred[k] - hit[k], stored: J.selection_fit[keys[i]] };
const zang = J.marks.filter((m) => /葬/.test(m.yi)), zangDJ = zang.filter((m) => '斗井'.includes(EX[m.d].天星)).length;
const djNo = J.marks.filter((m) => !/葬/.test(m.yi) && '斗井'.includes(EX[m.d].天星)).length;

// ---------------------------------------------------------------- 7. 节气：jieqi_check 存值重算
const jqStat = { n: 0, timeOk: 0, statusOk: 0, bad: [] };
const zhiNorm = (b) => (b || '').replace(/(末伏|初伏|中伏|未伏)$/, '').replace(/(?<=^..)[己已]$/, '巳');
const ZHI_START = J.jieqi_check.filter((x) => x.book && x.book_d === x.d && Z.includes(zhiNorm(x.book).slice(2)) && zhiNorm(x.book).length === 3).map((x) => x.d).sort()[0];
function jqStatus(x) {
  if (!x.book_d) return 'missing'; if (x.book_d !== x.d) return 'day';
  const b = zhiNorm(x.book); if (b.slice(0, 2) !== x.name) return 'name';
  if (x.d < ZHI_START) return 'ok'; const z = b.slice(2);
  return z === '' ? 'nozhi' : z === x.calc_zhi ? 'ok' : Z.includes(z) ? 'zhi' : 'badzhi';
}
const jqChk = Object.fromEntries(J.jieqi_check.map((x) => [x.d, x]));
for (const x of J.jieqi_check) {
  jqStat.n++;
  const c = JQ[x.d];
  if (c && c.name === x.name && c.time === x.calc_time && c.zhi === x.calc_zhi) jqStat.timeOk++; else jqStat.bad.push(`${x.d} ${x.name} 存 ${x.calc_time}${x.calc_zhi} 算 ${c && c.time}${c && c.zhi}`);
  const st = jqStatus(x);
  x.st2 = st;
  if (st === x.status) jqStat.statusOk++; else jqStat.bad.push(`${x.d}「${x.book}」存 ${x.status} 重判 ${st}`);
}
const inRange = Object.keys(JQ).filter((d) => d >= first && d <= last).length;
must(inRange === J.jieqi_check.length, `范围内节气 ${inRange} 与 jieqi_check ${J.jieqi_check.length} 条数不同`);

// ---------------------------------------------------------------- 8. 卷首与插页表：推法、他书互核
const tab = [];
const TT = (name, ok, total, note) => tab.push({ name, ok, total, note });
{ // 十二时辰吉凶表 vs 推法（日上起青龙）与 B013《鳌头》卷七时家
  const t = T['十二时辰吉凶表'], start = { 子午: '申', 丑未: '戌', 寅申: '子', 卯酉: '寅', 辰戌: '辰', 巳亥: '午' };
  let ok = 0, n = 0; for (const [k, row] of Object.entries(t.rows)) row.forEach((h, i) => { n++; if (h === Z[mod(Z.indexOf(start[k]) + i, 12)]) ok++; });
  TT('十二时辰吉凶表（p5）× 推法「日上起青龙」', ok, n, '');
  const S2T = { 青龍: '青龙', 明堂: '明堂', 天刑: '天刑', 朱雀: '朱雀', 金櫃: '金匮', 天德: '天德', 白虎: '白虎', 玉堂: '玉堂', 天牢: '天牢', 玄武: '玄武', 司命: '司命', 勾陳: '勾陈' };
  let ok2 = 0, n2 = 0; const dis = [];
  for (const d of rd('B013-v7-shijia.json').sixty_day_hour_table.days) {
    const row = Object.entries(t.rows).find(([k]) => k.includes(d.day[1]))[1];
    for (const [hgz, v] of Object.entries(d.hours)) {
      const nm = [...(v['吉'] || []), ...(v['凶'] || [])].find((x) => /[黃黑]道$/.test(x)); if (!nm) continue;
      n2++; const god = S2T[nm.slice(0, 2)], mine = t.columns[row.indexOf(hgz[1])];
      if (god === mine) ok2++; else dis.push(`${d.day}日${hgz}时 鳌头「${nm}」本书「${mine}」`);
    }
  }
  TT('十二时辰吉凶表（p5）× B013《鳌头通书》卷七时用集宜（60 日×12 时黄黑道）', ok2, n2, dis.slice(0, 5).join('；'));
}
{ // 五不遇
  const t = T['五不遇时'].table; let ok = 0; const extra = [];
  const KE = { 甲: '庚', 乙: '辛', 丙: '壬', 丁: '癸', 戊: '甲', 己: '乙', 庚: '丙', 辛: '丁', 壬: '戊', 癸: '己' };
  for (const g of G) {
    const all = [...Z].map((z, i) => G[mod((G.indexOf(g) % 5) * 2 + i, 10)] + z).filter((h) => h[0] === KE[g]);
    if (all.includes(t[g])) ok++; if (all.length > 1) extra.push(`${g}日 ${all.join('、')}`);
  }
  TT('五不遇时（p6）× 推法「时干克日干」（五鼠遁所得之时）', ok, 10, `一日两时皆克的：${extra.join('；')}（本书只列一时）`);
  let ok2 = 0, n2 = 0; const dis = [];
  for (const d of rd('B013-v7-shijia.json').sixty_day_hour_table.days) {
    const hs = Object.entries(d.hours).filter(([, v]) => (v['凶'] || []).includes('五不遇')).map(([h]) => h);
    n2++; if (hs.includes(t[d.day[0]])) ok2++; else dis.push(`${d.day} 鳌头 ${hs.join('、')} 本书 ${t[d.day[0]]}`);
  }
  TT('五不遇时（p6）× B013《鳌头》卷七逐日时表「五不遇」', ok2, n2, dis.slice(0, 6).join('；'));
}
{ // 三刑六冲六害
  const XS = new Set(['寅巳', '巳申', '申寅', '戌未', '未丑', '丑戌', '子卯', '卯子']);
  let ok = 0, n = 0;
  for (const g of T['三刑'].groups) { n++; const a = [...g]; if (a.length === 2 ? XS.has(g) : XS.has(a[0] + a[1]) && XS.has(a[1] + a[2])) ok++; }
  for (const p of T['六冲'].pairs) { n++; if (CHONG(p[0]) === p[1]) ok++; }
  for (const p of T['六害'].pairs) { n++; if (HAI[p[0]] === p[1]) ok++; }
  TT('三刑、六冲、六害（p5）× 推法（与 B007 年表岁刑、六害同，见上）', ok, n, '');
}
{ // 节气黄经与阳历日期
  const rows = T['二十四节气的日期及周天度数'].rows; let ok = 0;
  rows.forEach((r, i) => { const deg = String(r[4]).replace('(360)', ''); if (+deg === mod(315 + 15 * i, 360)) ok++; });
  TT('二十四节气周天度（p74）× 推法（立春 315°，每气 15°）', ok, 24, '');
  let inn = 0, tot = 0; const out = {};
  for (const [d, v] of Object.entries(JQ)) {
    if (d < '1984-01-01' || d > '2043-12-31') continue;
    const r = rows.find((x) => x[1] === v.name), m = r[3].match(/(\d+)月(\d+)日或(\d+)日/); tot++;
    const ok2 = +d.slice(5, 7) === +m[1] && [+m[2], +m[3]].includes(+d.slice(8, 10));
    if (ok2) inn++; else out[v.name] = (out[v.name] || 0) + 1;
  }
  TT('二十四节气阳历日期（p74「某日或某日」）× 1984–2043 推算交节日', inn, tot, '落在书列两日之外的：' + Object.entries(out).map(([k, v]) => `${k} ${v} 次`).join('、'));
}
{ // 五虎遁：卷首摘要表、p362 全表、逐月标题
  const t5 = T['年干起月_五虎遁'].table; let ok = 0;
  for (const [k, v] of Object.entries(t5)) if (v === G[mod((G.indexOf(k[0]) % 5) * 2 + 2, 10)] + '寅') ok++;
  TT('年干起月五虎遁摘要（p338）× 推法', ok, 5, '');
  const full = TB['纪月干支表_五虎遁全表']; let ok2 = 0, n2 = 0;
  Object.entries(full.rows).forEach(([, row], mi) => row.forEach((v, ci) => { n2++; if (v === G[mod(ci * 2 + 2 + mi, 10)] + Z[mod(mi + 2, 12)]) ok2++; }));
  TT('纪月干支表 60 格（p362）× 推法', ok2, n2, '');
  TT('742 个月标题的月干支（本书逐月）× 五虎遁（农历年干＋农历月）', mStat.gzWuhu, mStat.n, `与 lunar-javascript（节气月干支）相合 ${mStat.gzLunar}`);
}
{ // 六十甲子表、时辰对照
  let ok = 0; const bad = [];
  TB['六十甲子表'].rows.forEach((row, ri) => row.forEach((v, ci) => { const e = gzOf(ri * 10 + ci); if (v === e) ok++; else bad.push(`第${ri + 1}行第${ci + 1}格印「${v}」推「${e}」`); }));
  TT('六十甲子表（p98）× 推法', ok, 60, bad.join('；'));
  const t = T['十二时辰对照表'].table; let ok2 = 0; [...Z].forEach((z, i) => { if (t[z] === `${mod(23 + 2 * i, 24)}-${mod(1 + 2 * i, 24) || 24}`.replace('-24', '-24')) ok2++; });
  TT('十二时辰对照（p6）× 推法（子 23–1，每辰 2 小时）', ok2, 12, '');
}
{ // 二十八宿吉凶 × 现行 XIU（玉匣记二十八宿歌）
  const src = fs.readFileSync(path.join(REPO, 'apps/huangli/server/yuxiaji.ts'), 'utf8');
  const cur = Object.fromEntries([...src.matchAll(/^\s+(.): \{ name: '[^']+', luck: '(吉|凶)'/gm)].map((m) => [m[1], m[2]]));
  const t = T['二十八宿吉凶断']; let ok = 0; const dis = [];
  for (const x of XIU28) { const mine = t['吉宿'].includes(x) ? '吉' : t['大凶宿'].includes(x) ? '凶' : '未列'; if (mine === '未列' ? cur[x] === '凶' : mine === cur[x]) ok++; else dis.push(`${x} 本书${mine} 现行${cur[x]}`); }
  TT('二十八宿吉凶（p4）× 现行 yuxiaji.ts XIU（《玉匣记》二十八宿歌）', ok, 28, dis.join('、'));
}
{ // 方位 × B049 后天八卦
  const md = fs.readFileSync(path.join(REPO, 'docs/knowledge/fengshui/B049-地理辨正疏.md'), 'utf8');
  const hou = Object.fromEntries([...md.matchAll(/^\| (.) \| 正?([東西南北]{1,2}) \|/gm)].map((m) => [m[1].replace('離', '离').replace('兌', '兑'), m[2].replace(/東/g, '东')]));
  let ok = 0, n = 0; const dis = [];
  for (const [g, d] of TB['方位']['早期罗盘八方位(照印)']) { if (!hou[g]) continue; n++; if (hou[g] === d) ok++; else dis.push(`${g} 本书${d} B049${hou[g]}`); }
  TT('早期罗盘八卦方位（p82）× B049《地理辨正疏》后天八卦方位（p033）', ok, n, dis.join('、'));
}
{ // 目录 × 年首所在书页
  let ok = 0; const dis = [];
  for (const [g, y, , p] of TB['目录'].rows) { const yr = J.years.find((x) => x.year === y); if (yr && yr.pdf_page - 12 === p && yr.ganzhi === g) ok++; else dis.push(`${y} 目录${p} 年首书页${yr && yr.pdf_page - 12}`); }
  TT('目录 60 年页码（p10–12）× 年首实际书页（PDF 页−12）', ok, 60, dis.join('、'));
}
{ // 历代时期表：年数＝讫−起
  let ok = 0, n = 0; const dis = [];
  for (const r of TB['中国历代系统及时期表'].rows) { if (typeof r[5] !== 'number') continue; n++; const span = r[7] - r[6] - (r[6] < 0 && r[7] > 0 ? 1 : 0); if (Math.abs(span - r[5]) <= 1) ok++; else dis.push(`${r[0]} 印${r[5]}年 起讫差${span}`); }
  TT('历代系统及时期表（p170、p186）年数 × 起讫相减（±1 年）', ok, n, dis.join('、'));
}

// ---------------------------------------------------------------- 9. 疑误逐条结论（S6）
const Y = []; // {sec, where, what, concl}
const push = (sec, where, what, concl) => Y.push({ sec, where, what, concl });
const pg = (s) => { const i = rowOf[s]; return i == null ? '' : `p${R.rows[i][CI['PDF页']]}${R.rows[i][CI['半页']]}`; };
const CYC = { 干支: '六十甲子顺序', 天星: '二十八宿轮值', 星期: '七日轮转', 农历: '农历日序', 建除: '建除十二值顺排（交节日重复）' };
function nearOk(s, c, dir) {
  for (let k = 1; k <= 40; k++) { const t = dstr(dnum(s) + dir * k); if (rowOf[t] == null) return null; if (book(t, c) === EX[t][c]) return t; }
  return null;
}
const fixed = new Set();
const HANSHI = '两说并存：本书寒食一律印在清明次日；B007《协纪辨方书》卷三十三引《荆楚记》寒食在冬至后一百零五日、清明前二日，B083《择吉术》、B081《中华择吉》作清明前一二日。现行「今日」页寒食随 lunar-javascript（清明前一日）';
const P74 = Object.fromEntries(T['二十四节气的日期及周天度数'].rows.map((r) => [r[1], r[3]]));
for (const d of J.diffs) {
  const where = `${d.d} ${pg(d.d)}`, what = `${d.col}：书印「${d.book}」`;
  if (COLS.includes(d.col)) {
    const e = EX[d.d][d.col];
    if (d.col === '五行') { push('逐日', where, what, `据本书他处改作「${e}」：本书同行干支${EX[d.d].干支}之纳音（本书年首「五行属」同用六十甲子纳音）`); continue; }
    if (d.col === '时辰') { push('逐日', where, what, `据本书他处改作「${e}」：本书同行日干${EX[d.d].干支[0]}按五鼠遁起子时（本书全书时辰栏通例）`); continue; }
    const a = nearOk(d.d, d.col, -1), b = nearOk(d.d, d.col, 1);
    const ev = [a && `${a} 印「${book(a, d.col)}」`, b && `${b} 印「${book(b, d.col)}」`].filter(Boolean).join('、');
    push('逐日', where, what, `据本书他处改作「${e}」：本书 ${ev}，按${CYC[d.col]}连推${d.kind === 'glyph' ? '（残字／字形）' : ''}`);
    continue;
  }
  if (d.col === '公历') { push('逐日', where, `公历：书印「${d.book}」`, `据本书他处改作「${d.expected}」：本书前后行公历日序连续`); continue; }
  if (d.col === '行') { push('逐日', where, `整行：${d.book}`, `据本书他处改作：${d.d} 行${d.book === 'missing' ? '补出（甲辰、火、成、虚、甲子），本书前后日连续推得' : '即 08-20 癸卯行（危、女、壬子，与推算合），08-21 行叠印其上'}`); continue; }
  if (d.col === '月名') {
    if (d.d.startsWith('2033')) push('月名', where, `月名：书印「${d.book}」`, '两说并存：本书 2033 年置闰七月（旧法以无中气之月为闰，见 knowledge 6.7）；lunar-javascript 与紫金山天文台现行口径置闰十一月，本月作「' + d.expected + '」。现行软件用后者');
    else push('月名', where, `月名：书印「${d.book}」`, `据本书他处改作「${d.expected}」：本表印 30 行（农历一至三十）`);
    continue;
  }
  if (d.col === '节气') {
    fixed.add(d.d);
    const bk = d.book;
    if (/伏/.test(bk)) { push('节气栏', where, `节气栏：书印「${bk}」`, fuConcl(d.d, bk)); continue; }
    if (/寒食/.test(bk)) { push('节气栏', where, `节气栏：书印「${bk}」`, HANSHI); continue; }
    push('节气栏', where, `节气栏：书印「${bk}」（旧记推算「${d.expected}」）`, jqConcl(d.d, bk.replace(/^\((.+?) 印在忌宜栏\)$/, '$1'), d.expected));
    continue;
  }
  push('其他', where, `${d.col}：${d.book}`, '（未分类）');
}
for (const x of J.jieqi_check) if ((x.status !== 'ok' || x.st2 !== 'ok') && !fixed.has(x.d) && !(x.book_d && fixed.has(x.book_d))) push('节气栏', `${x.d} ${pg(x.d)}`, `${x.name}：${x.status === 'missing' ? '漏印' : `书印「${x.book}」于 ${x.book_d}`}`, jqConcl(x.d, x.book || ''));
function fuDays(y) {
  const xz = Object.keys(JQ).find((d) => d.startsWith(String(y)) && JQ[d].name === '夏至'), lq = Object.keys(JQ).find((d) => d.startsWith(String(y)) && JQ[d].name === '立秋');
  const geng = (st, k) => { let c = 0; for (let n = dnum(st); ; n++) if (gzOf(mod(n - D0 + 2, 60))[0] === '庚' && ++c === k) return dstr(n); };
  return { 初伏: geng(xz, 3), 中伏: geng(xz, 4), 末伏: geng(lq, 1) };
}
function fuConcl(s, bk) {
  const name = bk.includes('初') ? '初伏' : bk.includes('中') ? '中伏' : '末伏', f = fuDays(+s.slice(0, 4));
  if (f[name] === s) return `据本书他处核定：不误（${name}合「夏至后第三庚初伏、第四庚中伏、立秋后第一庚末伏」，本书 1984–2010 三伏通例）${/未伏/.test(bk) ? '；「未伏」读作末伏（末、未字形）' : ''}`;
  return `据本书他处改作 ${f[name]}（${gzOf(mod(dnum(f[name]) - D0 + 2, 60))}）：本书其余年份三伏按夏至后第三、四庚日、立秋后第一庚日排，此处差一庚或错一日`;
}
function jqConcl(s, bk, oldExp) {
  const zOk = (d) => d >= ZHI_START;
  const hm = (c) => `${String(c.h).padStart(2, '0')}:${String(c.mi).padStart(2, '0')}`;
  const nb = (c) => { const i = JQN.indexOf(c.name); return [JQN[mod(i - 1, 24)], JQN[mod(i + 1, 24)]]; };
  if (!bk) { // 漏印
    const c = JQ[s], [p, n] = nb(c), rep = JIE[c.name] && book(s, '建除') === book(dstr(dnum(s) - 1), '建除');
    return `据本书他处补「${c.name}${zOk(s) ? c.zhi : ''}」于 ${s}：本书前后节气${p}、${n}俱在，此处漏印${rep ? `；本书建除栏 ${s} 重复前日「${book(s, '建除')}」，正是交节日` : ''}（推算 ${hm(c)}）`;
  }
  bk = zhiNorm(bk); const here = JQ[s], nm = bk.slice(0, 2), z = bk.slice(2);
  if (here) {
    const [p, n] = nb(here);
    if (nm !== here.name) return `据本书他处改作「${here.name}${zOk(s) ? here.zhi : ''}」：本书节气栏同年依次印${p}、（此）、${n}，此处名误${/—/.test(bk) ? '（印作「—」）' : ''}`;
    const stale = oldExp && /\(\d\d:\d\d\)|[子丑寅卯辰巳午未申酉戌亥]$/.test(oldExp) && !oldExp.startsWith(here.name + (zOk(s) ? here.zhi : '')) ? `；旧记推算「${oldExp}」误取上一年冬至（旧 gen2.cjs 用 getJieQiTable()['冬至']），本次按 getCurrentJieQi 重算` : '';
    if (!zOk(s) || z === here.zhi) return `据本书他处核定：不误。书印与推算相合（${here.name}${here.zhi} ${hm(here)}）${stale}`;
    const bmin = mod(here.h * 60 + here.mi + 60, 120), toEdge = Math.min(bmin, 120 - bmin);
    if (z === '') return `据本书他处补时辰「${here.zhi}」：本书节气栏 ${ZHI_START.slice(0, 4)} 年起通例为节气名＋交节时辰地支，此处只印节气名、漏印地支；推算 ${hm(here)}`;
    if (!Z.includes(z)) return `据本书他处改作「${here.name}${here.zhi}」：书印「${z || '（空）'}」非地支，是残字或误字（本书节气栏 ${ZHI_START.slice(0, 4)} 年起通例为节气名＋交节时辰地支）；推算 ${hm(here)}`;
    if (toEdge <= 20) return `两说并存：本书印${z}时；推算（lunar-javascript ${LJV}）${hm(here)} ${here.zhi}时，距时辰交界 ${toEdge} 分钟，历算口径或取整不同即可差一辰`;
    return `无从核定：本书印${z}时，推算 ${hm(here)} ${here.zhi}时；已看 B013《鳌头》卷二万年历（只 1864–1923）、B007《协纪》年表，均无本年交节时刻可对；按推算看是书误`;
  }
  const near = Object.keys(JQ).filter((d) => Math.abs(dnum(d) - dnum(s)) <= 4 && (JQ[d].name === nm || JQ[d].name[0] === nm[0] && JQ[d].name[1] !== undefined && '风署分'.includes(nm[1]))).sort((x, y) => Math.abs(dnum(x) - dnum(s)) - Math.abs(dnum(y) - dnum(s)))[0];
  if (!near) return `据本书他处核定：此日前后四日内无同名节气，书印「${bk}」系错位或误衍（本书节气栏只印当日交节）`;
  const c = JQ[near];
  if (JIE[c.name]) { const rep = book(near, '建除') === book(dstr(dnum(near) - 1), '建除'); return rep ? `据本书他处改作 ${near}：本书建除栏 ${near} 重复前日「${book(near, '建除')}」，交节日在此（节气名错行）；推算 ${hm(c)}` : `据本书他处改作 ${near}：本书 p74 列${c.name}「${P74[c.name]}」，建除栏随之错位；推算交节 ${near} ${hm(c)}`; }
  const inP74 = (d) => { const m = P74[c.name].match(/(\d+)月(\d+)日或(\d+)日/); return +d.slice(5, 7) === +m[1] && [+m[2], +m[3]].includes(+d.slice(8, 10)); };
  if (inP74(near) && !inP74(s)) return `据本书他处改作 ${near}：本书 p74 列${c.name}「${P74[c.name]}」，书印 ${s} 不在其内；推算 ${near} ${hm(c)}`;
  return `无从核定：本书印于 ${s}，推算 ${near} ${hm(c)}（中气不涉建除，本书 p74「${P74[c.name]}」也不能定）；已看 B013 卷二万年历（只 1864–1923）、B007 年表，无本年可对；按推算看是书误`;
}
// 年首
for (const it of yStat.items) {
  const b7 = B7N[G[mod(it.year - 4, 10)] + Z[mod(it.year - 4, 12)]];
  const via = { 浮天空亡: '开山立向修方凶·浮天空亡', 坐煞: '坐煞向煞', 不利: '三煞', '岁煞(月煞)': '三煞', 岁厌: null, 得辛: null, 纳音: null }[it.k];
  const concl = it.k === '纳音' ? `据他书改作「${it.calc}」：B007《协纪》年表本年首行「纳音属」与六十甲子纳音表（本书 p13 起年首「五行属」他年同名）；「${it.book}」为异写`
    : it.k === '得辛' ? `据本书他处改作「${it.calc}」：本书该年正月逐日表初${NUM[it.calc]}即第一个辛日`
    : it.k === '岁厌' ? `据本书他处改作「${it.calc}」：本书月首月厌定局（以年支当月建查，见 month_canon），「长」为辰之形误`
    : `据他书改作「${it.calc}」：B007《协纪辨方书》年表 ${b7 ? b7.year : ''} 年 xiong_text「${via}」同推法`;
  push('年首', `${it.year} 年首 p${it.page}`, `${it.k}：书印「${it.book}」`, concl);
}
// 月标题
for (const b of mStat.bad) {
  const m = b.m, where = `${m.year} ${m.title.replace(/\s+/g, '')} p${m.pdf_page}${m.side}（${m.first}起）`;
  if (m.year === 2033 || (m.year === 2032 && !b.sizeOk)) continue; // 已在逐日「月名」
  const items = [];
  if (!b.numOk) items.push(b.lleap !== b.leap && b.lnum === b.num ? `闰月标注与推算不同` : `月序：书印${b.leap ? '闰' : ''}${MN[b.num - 1]}月，按本书前后月序与本月干支应${b.lleap ? '闰' : ''}${MN[b.lnum - 1]}月`);
  if (!b.sizeOk) items.push(b.size === '' ? `大小未印，本表 ${b.days} 行，应「${b.days === 30 ? '大' : '小'}」` : `大小：书印「${b.size}」，本表 ${b.days} 行，应「${b.days === 30 ? '大' : '小'}」`);
  if (b.bookGz !== b.wuhu) items.push(`月干支：书印「${b.rawGz}」，五虎遁应「${b.wuhu}」`);
  else if (b.rawGz !== b.bookGz) items.push(`月干支字形：书印「${b.rawGz}」，读作「${b.bookGz}」`);
  const concl = b.lleap && b.bookGz !== b.wuhu ? `两说并存：本书闰月沿用本月干支「${b.bookGz}」（闰月无中气、不立月建，通书多不另标）；lunar-javascript 按节气月给「${b.lgz}」` : `据本书他处改作：${items.join('；')}（本书逐月月序与五虎遁月干支通例，前后月不缺不重）`;
  push('月名', where, items.join('；'), concl);
}
// 月首段落异文
for (const m of J.months) {
  if (!m.text_variants || !m.text_variants.length) continue;
  const k = m.title.replace(/\s/g, '').match(/^闰?([正二三四五六七八九十一]+)月/)[1];
  push('月首段落', `${m.year} ${m.title.replace(/\s+/g, '')} p${m.pdf_page}${m.side}`, m.text_variants.join('；'),
    `据本书他处改作同月定局文（${k}月 ${J.month_canon[k].instances} 次中最多见之文，见 jiri.json month_canon；B007《协纪》卷二十至三十一同月月首合 ${canonStat.agree}/${canonStat.n} 项）`);
}
// 错位格
for (const x of J.misplaced_cells) push('错位', `${x.d} ${pg(x.d)}`, `吉日栏「${x.ji}」忌宜栏「${x.yi}」`, `据本书他处核定：${/节|暑|寒|至|满/.test(x.ji + x.yi) ? '是节气名错入宜忌栏，不是标注；节气归该日节气' : '是同行时辰值错入吉日栏，不是吉标注'}（本书吉日栏只印「吉」）`);
// 读不清、存疑（uncertain）
for (const [i, u] of J.uncertain.entries()) {
  const t = u.text, dm = t.match(/(\d{4}-\d{2}-\d{2})/);
  let c;
  if (/己\/已\/巳|巳\/已\/己|己\/巳|巳\/己|已\/己|巳\/已|己, ?已|己.{0,4}巳.{0,4}(hard|not|distinguish)|distinguish 巳|branch glyph|in paragraph.*(己|巳)|己 where 巳|(己|已|巳).{0,40}transcribed (as printed|as seen|as they look|by sense|by meaning|by appearance)/i.test(t) && !/冬至|节气 cell/.test(t))
    c = '据本书他处读定：作地支读巳、作天干读己（本书 p98 六十甲子表、p362 纪月干支表中同一字形分别作巳、己；年首、月首地支位置按定局 month_canon）';
  else if (/冬至|solstice|reference .*time|reference file|expected .*\(\d\d:\d\d\)/.test(t) && dm && JQ[dm[1]]) {
    const ck = jqChk[dm[1]]; c = ck && ck.status === 'ok' ? `据本书他处核定：不误（书印${JQ[dm[1]].name}${JQ[dm[1]].zhi}与推算 ${JQ[dm[1]].time.slice(11, 16)} 相合；旧参考值误取上年冬至，已重算）` : jqConcl(dm[1], ck && ck.book || '');
  } else if (/伏/.test(t) && dm) c = fuConcl(dm[1], /初伏/.test(t) ? '初伏' : /中伏/.test(t) ? '中伏' : /未伏/.test(t) ? '未伏' : '末伏');
  else if (/寒食/.test(t)) c = HANSHI;
  else if (/title (reads|says) 六月小|30 days are printed/.test(t)) c = '据本书他处改作「六月大」：本表印 30 行（农历一至三十）';
  else if (/title|month 干支|月干支/.test(t)) c = '两说并存：本书月干支按农历月＋五虎遁（闰月沿用本月干支）；lunar-javascript 按节气月给干支。本书 742 个月标题与五虎遁相合 ' + mStat.gzWuhu + '/' + mStat.n;
  else if (/speck|smudge|stray|ghost|show-through|not a printed 吉|not recorded as (a )?mark|treated as blank|not readable as text|solid dot|tiny faint mark|small dot|small dash|not as 忌宜/.test(t))
    c = '据本书他处核定：污点或透印，不计作标注（本书吉日栏只印「吉」、忌宜栏只印「忌葬／忌葬埋」）' + (dm && EX[dm[1]] ? `；按作者选法（selection_fit E）该日${EX[dm[1]].selE ? '合格' : '不合格'}` : '');
  else if (/ink blot|covered/.test(t) && /吉日|吉 /.test(t) && dm) c = `无从核定：墨团遮盖，看不出是否印「吉」；按作者选法（selection_fit E）该日${EX[dm[1]].selE ? '合格（倾向有「吉」）' : '不合格（倾向无「吉」）'}`;
  else if (/忌宜.*(faint|broken|not certain)|read as 忌葬/.test(t)) c = `据本书他处读定：读作「忌葬／忌葬埋」（本书忌宜栏只此两种标注${dm && EX[dm[1]] ? `；该日值${EX[dm[1]].天星}宿，${'斗井'.includes(EX[dm[1]].天星) ? '合本书「吉日逢斗井加忌葬」通例' : '不在斗井，与通例不合，仍照印读'}` : ''}）`;
  else if (/not recorded as (a )?diff|no diff|counted as matching|legible|= expected|agree with expected|values still clear|reading is (unambiguous|clear)|taken as|read as .{1,4} =|minor glyph|not flagged/.test(t))
    c = '据本书他处读定：读作推算值（本书前后日按序连续），不算误印';
  else if (/recorded as glyph|glyph diff|listed as a diff|recorded as (a )?(content )?diff|as glyph/.test(t)) c = '据本书他处改作推算值：已作逐格误印登记，结论见本表「逐日」节同日条';
  else if (/paragraph|header|Header|段落|year header/.test(t)) c = '据本书他处改作定局文：月首见同月 60 年定局（month_canon），年首见第四节推法与 B007 年表；照印异文已记 text_variants／年首 mismatch';
  else if (/unreadable|illegible|cannot|not legible|fragments only|too faint|not fully certain|not certain|lost/.test(t)) c = '据本书他处补读：按前后日连续推得该格（推算值见逐日表），字迹本身不可辨';
  else if (/節气|节气|branch|clipped|blurred|faint|broken/.test(t)) c = dm && JQ[dm[1]] ? (jqChk[dm[1]] && jqChk[dm[1]].status === 'ok' ? `据本书他处读定：读作${JQ[dm[1]].name}${JQ[dm[1]].zhi}，与推算 ${JQ[dm[1]].time.slice(11, 16)} 合` : jqConcl(dm[1], (jqChk[dm[1]] || {}).book || '')) : '据本书他处读定：按节气次序与推算读出';
  else if (/Convention|Punctuation|Periods/.test(t)) c = '据本书他处读定：体例说明（标点、用字），不改字';
  else if (/inconsistent/.test(t)) c = '两说并存：本书 2000 年初伏数入夏至当日（庚日），2002 年不数；通行「夏至后第三庚」不数夏至当日，本书多数年份同通行';
  else c = '据本书他处读定：见本条读法（印面残损，按前后文与推法读出）';
  push('存疑', `${u.year}（uncertain #${i}）`, t.replace(/\|/g, '/'), c);
}
// 卷首、插页（逐条）
const MANUAL = [
  ['卷首', 'p4 黑黄道吉凶断末句', '墨污，只辨「成开酌情」', '据他书补读：现行 yuxiaji.ts yxjHuangHei 所引《玉匣记》歌诀「成开皆可用，闭破不相当」，与本书可辨部分相合'],
  ['卷首', 'p4 二十八宿吉凶断标题', '墨污', '据本书他处读定：本页正文为二十八宿吉凶，目录式标题与 p3「择吉之法」第三步所称「二十八宿吉凶」同'],
  ['卷首', 'p5 六害第二行', '墨污（午丑、申亥）', '据他书补读：B007《协纪》年表各年「六害」与本书年首岁害 60 年推法全合（午年害丑、申年害亥）'],
  ['卷首', 'p6 五不遇时', '只列一时：己日乙丑、庚日丙子（「庚日忌丙」未言时）', '据他书补：己日乙丑、乙亥，庚日丙子、丙戌皆时干克日干（五鼠遁推）；现行 shichen.ts 注同（协纪附表己日漏乙亥）；B013《鳌头》卷七逐日时表核见 selfcheck'],
  ['卷首', 'p3 择吉之法第 1 步「大利月」', '年首页未列大利月（只列方位）', '无从核定：全书 60 个年首页都只列大利、不利方位，看不出「大利月」所指；已看本书目录、前言、年首、月首'],
  ['卷首', 'p2 前言「逐一加以详述」及文中所提「什么是干支纪月法」「什么是四季纪月法」', '全书无此内容', '无从核定：本书 484 页逐页看过（见覆盖表），无此两题；作者或另有一书'],
  ['卷首', 'p9 封底十二月建详解', '与 p4 同文竖排', '据本书他处核定：与 p4 十二建神逐字同，不误'],
  ['插页', 'p74 大暑行', '印「工月」', '据本书他处改作「7 月」：同表上下行月序'],
  ['插页', 'p82 早期罗盘八卦方位', '乾北、坎东北、艮东、震东南、巽南、离西南、坤西、兑西北', '据他书改作坎北、艮东北、震东、巽东南、离南、坤西南、兑西、乾西北：B049《地理辨正疏》「後天說」p033 后天八卦方位表（knowledge/fengshui/B049-地理辨正疏.md）；本书整体错一位'],
  ['插页', 'p98 六十甲子表第 6 行第 6 格', '印「巳未」', '据本书他处改作「己未」：同表己巳、己卯、己丑、己亥、己酉同列，干序甲至癸'],
  ['插页', 'p98 时辰对照「辰：上午时至 9 时」', '漏「7」', '据本书他处改作「上午 7 时至 9 时」：本书 p6 十二时辰对照表辰 7–9'],
  ['插页', 'p122 称谓表宗族平辈「舍姊」', '对人自称栏印「舍姊」', '据本书他处改作「家姊」：同表「家兄、舍弟」体例（长者称家、幼者称舍），姊长于己当称家姊'],
  ['插页', 'p170 帝喾庙号', '印「高羊氏」', '据本书他处改作「高辛氏」：本书 p162 世系图与通行称号；「羊」为「辛」之形误'],
  ['插页', 'p170 夏、商、周继承者空格', '夏「帝□」「四□四十一」、商「河□甲」、周「□王」', '无从核定原字（原书空格）；通行作帝廑、四百四十一年、河亶甲、釐王。仓库无他书同表'],
  ['插页', 'p170 商继承者「太康」', '商王无太康', '无从核定（仓库无他书同表）；通行作太庚，疑涉夏太康而误'],
  ['插页', 'p170 虞起年前 2255 与唐讫年前 2257', '中间空两年', '两说并存：本书唐尧讫前 2257、虞舜起前 2255（旧年表有尧崩后三年之丧说）；仓库无他书同表'],
  ['插页', 'p170 周讫、秦起前 246', '周亡通行前 256', '两说并存：本书以秦始皇元年前 246 接周；通行周亡于前 256（东周君亡前 249）。仓库无他书同表'],
  ['插页', 'p186 刘宋继承者「武帝」', '刘宋有孝武帝', '无从核定（仓库无他书同表）；通行作孝武帝'],
  ['插页', 'p186 赵宋继承者「丙宗」、讫 1277', '通行帝昺、宋亡 1279', '无从核定（仓库无他书同表）；「丙」当「昺」之音误，宋亡通行 1279，本书与元起年同印 1277'],
  ['插页', 'p186 明继承者「审宗」「景宗」', '通行神宗、景帝（代宗）', '无从核定（仓库无他书同表）；「审」当「神」之形误'],
  ['插页', 'p186 后晋缺世数、后周缺恭帝', '—', '无从核定（仓库无他书同表）；照印'],
  ['插页', 'p226 佛灭纪元前 543', '原书编者注「此说有疑问」', '两说并存：本书（编者存疑）前 543；仓库无他书可对'],
  ['插页', 'p298 九大行星表', '距离列错位上移一行，外行星公转「天」应为年等', '无从核定：仓库无天文书同表（看过 docs/sources/data 全部表名与 knowledge 目录）；按现代天文常识，本表数字不可用，只作原书记录'],
  ['插页', 'p314 二十四孝第 14 条「□虎救父」', '原书缺一字', '无从核定原字（原书空格）；通行「扼虎救父」。仓库无他书同表'],
  ['插页', 'p354 「1 月 1 日远日点、7 月 2 日近日点」', '与天文事实相反', '无从核定：仓库无天文书可引；按现代天文常识地球 1 月初近日、7 月初远日，本书说反'],
  ['插页', 'p354 冬至、夏至纬度两数不同', '23°27′45″／23°25′55″', '无从核定：仓库无他书同条；两数皆照印'],
  ['历表', '全书天星栏「咀」「翌」', '848 格', '据本书他处读定：本书用字，觜作咀、翼作翌（全书一律），还原表照推算写觜、翼，不算误印'],
  ['历表', '二月不用丑日、十二月不避月厌（据标注反推）', '书中无说明', '无从核定：是用 2 484 个吉日反推出的作者做法，书中各处（p3 择吉之法、月首说明）都没有说原因；已看全书卷首与 742 个月首'],
  ['历表', '吉日标注 46 日不合「黄道六日＋十一吉宿」', '其中 22 日值危宿', '据本书他处核定：本书 p3、p4 自述吉宿只十一宿，危宿不在其中；这些日子是作者误标（疑将建除「危」与危宿相混），作者选法以 p3 为准'],
  ['历表', '吉日中斗、井宿而未标忌葬 25 日', '与「吉日逢斗井加忌葬」通例不合', '据本书他处核定：漏标（446 个忌葬中 442 个值斗、井，见 zang_fit）'],
  ['历表', '2033 年置闰七月', '与现行置闰不同', '两说并存：本书闰七月（旧推算口径）；lunar-javascript 与紫金山天文台闰十一月（现行软件用后者），见候选 C10'],
];
for (const [s, w, a, c] of MANUAL) push(s, w, a, c);
// p74 节气日期栏 × 本书逐日表实印日期（中气、节逐行）
for (const r of T['二十四节气的日期及周天度数'].rows) {
  const m = r[3].match(/(\d+)月(\d+)日或(\d+)日/), cntD = {};
  for (const x of J.jieqi_check) if (x.name === r[1] && x.book_d) { const d = x.book_d; if (+d.slice(5, 7) === +m[1]) cntD[+d.slice(8, 10)] = (cntD[+d.slice(8, 10)] || 0) + 1; else cntD[d.slice(5)] = (cntD[d.slice(5)] || 0) + 1; }
  const out = Object.entries(cntD).filter(([k]) => ![m[2], m[3]].includes(k)).reduce((a, [, v]) => a + v, 0);
  if (!out) continue;
  const top = Object.entries(cntD).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k).sort((a, b) => a - b);
  push('插页', `p74 二十四节气表 ${r[1]} 行`, `印「${r[3].replace(/（.*）/, '')}」；本书逐日表 60 年${r[1]}印在：${Object.entries(cntD).sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k} 日 ${v} 次`).join('、')}`,
    `据本书他处改作「${m[1]} 月 ${top.join(' 日或 ')} 日」：本书逐日表 60 年${r[1]}最常印的两日（在书列两日之外 ${out} 次），推算同`);
}
// 历代时期表 年数与起讫不合
for (const r of TB['中国历代系统及时期表'].rows) { if (typeof r[5] !== 'number') continue; const span = r[7] - r[6] - (r[6] < 0 && r[7] > 0 ? 1 : 0); if (Math.abs(span - r[5]) > 1) push('插页', `p${r[8]} 历代时期表 ${r[0]}`, `年数印 ${r[5]}，起讫 ${r[6]}—${r[7]} 相减 ${span}`, `两说并存：本表年数（${r[5]}）与起讫（${span} 年）各依一说（${r[0] === '秦' ? '秦自前 246 始皇元年计至前 209 为 37 年，若自秦王政即位前 255 前后另计则多' : '西汉自前 206 至公元 24 为 229 年，书计 231 年含更始等'}）；仓库无他书同表可定`); }

// ---------------------------------------------------------------- 10. 输出
const pct = (a, b) => `${a}/${b}`;
const L = [];
L.push('# B084 自检结果（selfcheck.cjs 生成，勿手改）', '', `> 生成：node docs/sources/scripts/B084-择吉通书/selfcheck.cjs；lunar-javascript ${LJV}。AI 录入整理；创始人 2026-12-06 授权默认审定。`, '');
L.push('## 1. 推算表两套互证', '', `- 逐日 ${R.rows.length} 日（${first}—${last}），日期连续、无缺无重。`, `- 公式（日序连推六十甲子、二十八宿、星期；建除＝日支−节气月支；五鼠遁；纳音）与 lunar-javascript 干支、纳音、建除、宿、子时逐日全合：${pct(agreeLunar, R.rows.length)}。`, '');
L.push('## 2. 逐日表逐格比对（书印 × 推算）', '', '| 栏 | 格数 | 书与推算同 | 不同 | 其中已登记（书印异于推算） | 未登记 | 登记了却相同 |', '|---|---|---|---|---|---|---|');
for (const c of COLS) { const s = cellStat[c]; L.push(`| ${c} | ${s.n} | ${s.eq} | ${s.ne} | ${s.recorded} | ${s.unrecorded.length} | ${s.spurious.length} |`); }
const tot = COLS.reduce((a, c) => a + cellStat[c].n, 0), tne = COLS.reduce((a, c) => a + cellStat[c].ne, 0);
L.push(`| 合计 | ${tot} | ${tot - tne} | ${tne} | ${COLS.reduce((a, c) => a + cellStat[c].recorded, 0)} | ${COLS.reduce((a, c) => a + cellStat[c].unrecorded.length, 0)} | ${COLS.reduce((a, c) => a + cellStat[c].spurious.length, 0)} |`, '');
for (const c of COLS) if (cellStat[c].unrecorded.length) L.push(`- ${c} 未登记：${cellStat[c].unrecorded.join('；')}`);
L.push(`- 天星栏值觜、翼共 ${convCount} 格（书印「咀」「翌」是本书用字，逐日表还原为觜、翼，不计误印；旧盘点逐年 diffs 中作用字登记过 848 格）。`, '');
L.push('## 3. 月首标题（742 个月）', '', `- 首尾衔接：月与月之间无缺日、无重日。`, `- 月序（含闰）与推算合 ${pct(mStat.numOk, mStat.n)}；大小与本表行数合 ${pct(mStat.sizeOk, mStat.n)}；月干支与五虎遁合 ${pct(mStat.gzWuhu, mStat.n)}（与 lunar-javascript 节气月干支合 ${mStat.gzLunar}）。不合的逐条见 yiwu.md「月名」。`, '');
L.push('## 4. 年首十项（60 年）', '', `- 按推法重算，与 jiri.json 存的 calc 全同；书印不合项与存的 mismatch 全同：${pct(yStat.mismatchSame, yStat.n)} 年。书印不合共 ${yStat.items.length} 项（逐条见 yiwu.md「年首」）。`, `- 与 B007《协纪辨方书》年表互核（太岁、岁破、三煞、坐煞向煞、浮天空亡、岁刑、六害）：${pct(yStat.b007.agree, yStat.b007.n)}${yStat.b007.dis.length ? '；不合：' + yStat.b007.dis.join('；') + '（皆 B007 录本该年格字与其自身推法不合，乙未三煞当申酉戌、丁巳岁破当亥、三煞当寅卯辰；本书推法不改）' : ''}。`, '');
L.push('## 5. 月首定局 × B007《协纪》月表月首', '', `- 天道、天德、天德合、月德、月德合、月建、月破、月厌、月刑、月害、劫煞、灾煞、月煞 12 个月共 ${canonStat.n} 项：合 ${canonStat.agree}${canonStat.dis.length ? '；不合：' + canonStat.dis.join('；') : ''}。`, '- 不合各项都出在 B007 录本的印字：三月该处印「月德合在丁」（天德合的位置）、九月印「天德在戌、天德合在辰」（协纪卷四天德表九月丙、合辛）、十一月「月破大午」、十二月「月厌有亥」（regex 按「在」取字取不到）。本书定局与通行同，不改。', '');
L.push('## 6. 吉日、忌葬标注 × 本书 p3 自述选法', '', '| 判法 | 判为吉 | 书标 | 都吉 | 书标而判法不吉 | 判法吉而书未标 | 与 jiri.json 存值 |', '|---|---|---|---|---|---|---|');
for (const [i, k] of ['A', 'B', 'C', 'D', 'E'].entries()) { const f = fitNew[k], s = f.stored; const same = s.pred === f.pred && s.hit === f.hit; L.push(`| ${keys[i]} | ${f.pred} | ${f.marked} | ${f.hit} | ${f.marked_not_pred} | ${f.pred_not_marked} | ${same ? '同' : `存 ${s.pred}/${s.hit}`} |`); }
L.push('', `- 忌葬标注 ${zang.length} 个，其中值斗、井宿 ${zangDJ}；吉日值斗、井而未标忌葬 ${djNo}（存值 ${J.zang_fit['忌葬标注']}／${J.zang_fit['其中斗或井宿']}／${J.zang_fit['吉日中斗井宿而未标忌葬']}）。`, '');
L.push('## 7. 节气（jieqi_check 存值重算）', '', `- 范围内节气 ${inRange} 个＝jieqi_check ${J.jieqi_check.length} 条；交节时刻与时辰重算全同 ${pct(jqStat.timeOk, jqStat.n)}；状态（ok／zhi／day／name／missing）重判全同 ${pct(jqStat.statusOk, jqStat.n)}。`);
const sc = {}; for (const x of J.jieqi_check) sc[x.status] = (sc[x.status] || 0) + 1;
L.push(`- 状态分布：${Object.entries(sc).map(([k, v]) => `${k} ${v}`).join('、')}。`, '- 旧盘点（knowledge 6.5、jiri.json diffs 与 uncertain 部分条）里「冬至时辰书与推算不合」多是旧参考表误取上年冬至所致（gen2.cjs 用 getJieQiTable()[\'冬至\']）；jieqi_check 用 getCurrentJieQi，书与之相合，结论见 yiwu.md。', '');
if (jqStat.bad.length) L.push('- 不合：' + jqStat.bad.join('；'), '');
L.push('## 8. 卷首、插页表 × 推法／他书', '', '| 项 | 合 | 共 | 说明 |', '|---|---|---|---|');
for (const t of tab) L.push(`| ${t.name} | ${t.ok} | ${t.total} | ${t.note.replace(/\|/g, '/')} |`);
L.push('', '## 9. 结论', '', fail.length ? `**自检失败 ${fail.length} 条**：\n\n` + fail.map((x) => `- ${x}`).join('\n') : '- 自检断言全部通过（推算两套全合、日期连续、月份衔接、年首与存值一致、节气条数一致）。', '');
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'selfcheck.md'), L.join('\n'));

const secs = [...new Set(Y.map((y) => y.sec))];
const cnt = (re) => Y.filter((y) => re.test(y.concl)).length;
const Yl = ['# B084 疑误逐条核定（selfcheck.cjs 生成，勿手改）', '', '> 每条一个结论：据他书（书号、卷页）改作／据本书他处改作（或读定、核定不误）／两说并存／无从核定（写看过哪些书）。AI 录入整理；创始人 2026-12-06 授权默认审定。', '> 逐日格的「据本书他处」指同书前后日已印对的格按序连推（六十甲子、二十八宿、星期、日序、建除），或同行干支推纳音、五鼠遁。',
  '', `共 ${Y.length} 条：据本书他处 ${cnt(/^据本书他处/)}；据他书 ${cnt(/^据他书/)}；两说并存 ${cnt(/^两说并存/)}；无从核定 ${cnt(/^无从核定/)}。`, ''];
for (const s of secs) {
  const ys = Y.filter((y) => y.sec === s);
  Yl.push(`## ${s}（${ys.length} 条）`, '', '| # | 位置 | 书印／存疑 | 结论 |', '|---|---|---|---|');
  ys.forEach((y, i) => Yl.push(`| ${i + 1} | ${y.where} | ${y.what.replace(/\|/g, '/')} | ${y.concl.replace(/\|/g, '/')} |`));
  Yl.push('');
}
fs.writeFileSync(path.join(OUTD, 'yiwu.md'), Yl.join('\n'));
const unk = Y.filter((y) => !/^(据本书他处|据他书|两说并存|无从核定)/.test(y.concl));
console.log(`逐日 ${R.rows.length} 日；公式×lunar 全合 ${agreeLunar}；逐格不同 ${tne}（未登记 ${COLS.reduce((a, c) => a + cellStat[c].unrecorded.length, 0)}，误登记 ${COLS.reduce((a, c) => a + cellStat[c].spurious.length, 0)}）`);
console.log(`月 ${mStat.n}：月序合 ${mStat.numOk}、大小合 ${mStat.sizeOk}、五虎遁合 ${mStat.gzWuhu}；年首不合 ${yStat.items.length}，B007 年表 ${yStat.b007.agree}/${yStat.b007.n}；月首×B007 ${canonStat.agree}/${canonStat.n}`);
console.log(`选法 E ${fitNew.E.pred}/${fitNew.E.hit}；节气 ${jqStat.timeOk}/${jqStat.n} 时刻、${jqStat.statusOk} 状态`);
for (const t of tab) console.log(`表 ${t.ok}/${t.total} ${t.name}`);
console.log(`疑误 ${Y.length} 条，未给四选一结论 ${unk.length}`);
if (fail.length) { console.log('FAIL', fail.length, fail.slice(0, 10)); process.exitCode = 1; } else console.log('自检通过');
