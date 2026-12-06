// 超神接气置闰（B046 置闰法）：用 lunar-javascript 节气，复核 B046 所举康熙五十六至五十八年例。
const { Solar } = require(require('path').join(__dirname, '../../../apps/huangli/node_modules/lunar-javascript'));
const QI = ['冬至','小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪'];
const JU = {冬至:[1,7,4],惊蛰:[1,7,4],小寒:[2,8,5],大寒:[3,9,6],春分:[3,9,6],立春:[8,5,2],雨水:[9,6,3],清明:[4,1,7],立夏:[4,1,7],谷雨:[5,2,8],小满:[5,2,8],芒种:[6,3,9],
  夏至:[9,3,6],白露:[9,3,6],小暑:[8,2,5],大暑:[7,1,4],秋分:[7,1,4],立秋:[2,5,8],处暑:[1,4,7],霜降:[5,8,2],小雪:[5,8,2],寒露:[6,9,3],立冬:[6,9,3],大雪:[4,7,1]};
const GZ = []; for (let i = 0; i < 60; i++) GZ.push('甲乙丙丁戊己庚辛壬癸'[i%10] + '子丑寅卯辰巳午未申酉戌亥'[i%12]);
const day0 = Solar.fromYmd(1700,1,1); const days = [];
for (let i = 0; i < 365*25; i++) { const s = day0.next(i), l = s.getLunar(); days.push({ s, l, gz: GZ.indexOf(l.getDayInGanZhi()), jq: l.getJieQi() }); }
const jq = days.map((d,i)=>[d.jq,i]).filter(([n])=>QI.includes(n));
// 起点：首个上元符头（甲子/己卯/甲午/己酉日），取与之相差 -7..+7 天的节气
let i0 = days.findIndex(d => d.gz % 15 === 0); let k = jq.findIndex(([n,i]) => i - i0 >= -7 && i - i0 <= 7);
let label = k, out = [], THR = +(process.argv[2] || 8);
for (let f = i0; f + 15 < days.length && label + 1 < jq.length; f += 15) {
  let [name, at] = jq[label]; let diff = at - f; let run = false;
  if ((name === '夏至' || name === '冬至') && diff >= THR && out.length && !out[out.length-1].run) { // 超神过限：上一节（芒种/大雪）叠用，作闰奇
    const prev = out[out.length-1]; out.push({ f, name: prev.name, run: true, diff: null }); continue; }
  out.push({ f, name, diff, run }); label++;
}
const fmt = o => { const d = days[o.f], l = d.l; return `${d.s.toYmd()} 农历${l.getYear()}年${l.getMonthInChinese()}月${l.getDayInChinese()} ${GZ[d.gz]} 符头 → ${o.name}${o.run?'（闰奇）':''} ${o.diff===null?'':(o.diff>0?'超'+o.diff+'日':o.diff<0?'接'+(-o.diff)+'日':'正授')} ${(['夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪'].includes(o.name)?'阴':'阳')}${JU[o.name][0]}局起`; };
for (const o of out) { const y = days[o.f].s.getYear(); if (y >= 1717 && y <= 1719) console.log(fmt(o)); }
const runs = out.filter(o=>o.run).map(o=>days[o.f].s.toYmd()); console.log('闰奇（1700–1724）：', runs.join(' '));
const ds = out.filter(o=>o.diff!==null).map(o=>o.diff); console.log('超接范围', Math.min(...ds), Math.max(...ds));
