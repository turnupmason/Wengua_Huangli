// B046 置闰法（段 36）与超接例（段 25、27）复核：节气、日干支用 lunar-javascript（apps/huangli 已装；只读）。
// 用法：node zhirun.cjs [阈值=8]   输出：1717–1719 每个上元符头所领节气与超接日数、闰奇位置、例题逐条合否、丙午年例查找。
// 思路同 docs/knowledge/qimen/zhirun_check.js（只读参考），本文件独立并加例题断言。AI 编写；创始人 2026-12-06 授权默认审定。
const path = require('path');
const { Solar } = require(path.join(__dirname, '../../../../apps/huangli/node_modules/lunar-javascript'));
const QI = ['冬至','小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪'];
const JU = {冬至:[1,7,4],惊蛰:[1,7,4],小寒:[2,8,5],大寒:[3,9,6],春分:[3,9,6],立春:[8,5,2],雨水:[9,6,3],清明:[4,1,7],立夏:[4,1,7],谷雨:[5,2,8],小满:[5,2,8],芒种:[6,3,9],
  夏至:[9,3,6],白露:[9,3,6],小暑:[8,2,5],大暑:[7,1,4],秋分:[7,1,4],立秋:[2,5,8],处暑:[1,4,7],霜降:[5,8,2],小雪:[5,8,2],寒露:[6,9,3],立冬:[6,9,3],大雪:[4,7,1]};
const YIN = new Set(QI.slice(12));
const GZ = []; for (let i = 0; i < 60; i++) GZ.push('甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]);
const THR = +(process.argv[2] || 8);
const day0 = Solar.fromYmd(1700, 1, 1); const days = [];
for (let i = 0; i < 365 * 25; i++) { const s = day0.next(i), l = s.getLunar(); days.push({ s, l, gz: GZ.indexOf(l.getDayInGanZhi()), jq: l.getJieQi() }); }
const jq = days.map((d, i) => [d.jq, i]).filter(([n]) => QI.includes(n));
let i0 = days.findIndex((d) => d.gz % 15 === 0); let k = jq.findIndex(([, i]) => i - i0 >= -7 && i - i0 <= 7);
const out = [];
for (let f = i0; f + 15 < days.length && k + 1 < jq.length; f += 15) {
  const [name, at] = jq[k]; const diff = at - f;
  if ((name === '夏至' || name === '冬至') && diff >= THR && out.length && !out[out.length - 1].run) { out.push({ f, name: out[out.length - 1].name, run: true, diff: null }); continue; }
  out.push({ f, name, diff, run: false }); k++;
}
const lun = (o) => { const l = days[o.f].l; return `${l.getYear()}年${l.getMonthInChinese()}月${l.getDayInChinese()}`; };
const fmt = (o) => `${days[o.f].s.toYmd()} 农历${lun(o)} ${GZ[days[o.f].gz]} 符头 → ${o.name}${o.run ? '（闰奇）' : ''} ${o.diff === null ? '' : o.diff > 0 ? '超' + o.diff + '日' : o.diff < 0 ? '接' + -o.diff + '日' : '正授'} ${YIN.has(o.name) ? '阴' : '阳'}${JU[o.name][0]}局起`;
for (const o of out) { const y = days[o.f].s.getYear(); if (y >= 1717 && y <= 1719) console.log(fmt(o)); }
// 例题断言（段 36）
const find = (ymd) => out.find((o) => days[o.f].s.toYmd() === ymd);
const cases = [];
const ck = (name, cond) => cases.push([name, !!cond]);
const byLun = (y, m, d) => out.find((o) => { const l = days[o.f].l; return l.getYear() === y && l.getMonth() === m && l.getDay() === d; });
let o;
o = byLun(1717, 5, 11); ck('康熙五十六年五月十一日甲子为夏至符头，超三日（书以十三日夜子初交节、连头算 3；今推交节落十四日，差 3）', o && o.name === '夏至' && GZ[days[o.f].gz] === '甲子' && o.diff === 3);
o = byLun(1717, 11, 14); ck('同年冬至符头是十一月十四甲子（书「甲午」当作甲子），超七日（连头，差 6）', o && o.name === '冬至' && GZ[days[o.f].gz] === '甲子' && o.diff === 6);
o = byLun(1718, 5, 1); ck('五十七年五月初一己酉为芒种上局', o && o.name === '芒种' && GZ[days[o.f].gz] === '己酉');
o = byLun(1718, 5, 16); ck('五月十六甲子不作夏至，作芒种闰奇上局', o && o.run && o.name === '芒种' && GZ[days[o.f].gz] === '甲子');
o = byLun(1718, 6, 2); ck('六月初二己卯始为夏至上局（接气）', o && o.name === '夏至' && GZ[days[o.f].gz] === '己卯' && o.diff < 0);
o = byLun(1719, 6, 23); ck('五十八年六月二十三立秋甲子正授，阴遁二局', o && o.name === '立秋' && o.diff === 0 && JU[o.name][0] === 2);
o = byLun(1719, 7, 8); ck('七月初九庚辰处暑，超一日（符头七月初八己卯）', o && o.name === '处暑' && o.diff === 1 && GZ[days[o.f].gz] === '己卯');
// 节气时刻：1717 夏至交节在十三日夜子初（书）还是十四日（现代推算）
const xz = days.find((d) => d.l.getYear() === 1717 && d.jq === '夏至');
console.log(`1717 夏至节在 ${xz.s.toYmd()} 农历${xz.l.getMonthInChinese()}月${xz.l.getDayInChinese()} ${GZ[xz.gz]}（书：十三日丙寅夜子初二刻）`);
const runs = out.filter((x) => x.run).map((x) => days[x.f].s.toYmd()); console.log(`闰奇（1700–1724，阈值差≥${THR}）：`, runs.join(' '));
const ds = out.filter((x) => x.diff !== null).map((x) => x.diff); console.log('超接范围', Math.min(...ds), Math.max(...ds));
// 段 27：丙午年四月十三日壬申交立夏，初五甲子——逐个丙午年查
const hits = [];
for (let y = 1546; y <= 2086; y += 60) {
  for (let m = 1; m <= 12; m++) for (const dd of [13]) {
    try {
      const { Lunar } = require(path.join(__dirname, '../../../../apps/huangli/node_modules/lunar-javascript'));
      const l = Lunar.fromYmd(y, 4, dd); const s = l.getSolar();
      const lx = s.getLunar(); const jqs = [-1, 0, 1].map((t) => s.next(t).getLunar().getJieQi());
      if (lx.getDayInGanZhi() === '壬申') hits.push(`${y} 四月十三 壬申 当日节气「${jqs[1] || '无'}」前后「${jqs[0] || '无'}/${jqs[2] || '无'}」初五 ${Lunar.fromYmd(y, 4, 5).getDayInGanZhi()}`);
    } catch (e) { /* 越界 */ }
    break;
  }
}
console.log('丙午年四月十三日为壬申者：', hits.length ? hits.join('；') : '无');
ck('段 27 丙午年例是设例：1546–2086 各丙午年四月十三都不是壬申（yiwu Y46-50）', hits.length === 0);
let bad = 0; for (const [n, c] of cases) { console.log(c ? 'OK ' : 'XX ', n); if (!c) bad++; }
console.log(`置闰例题 ${cases.length} 项，不合 ${bad} 项`);
