const { Solar } = require('D:/Wengua_Huangli/.claude/worktrees/dreamy-poincare-8dc8e5/apps/huangli/node_modules/lunar-javascript');
const out=[];
for (let d=1; d<=31; d++){ const l=Solar.fromYmd(2026,12,d).getLunar();
 out.push({date:`2026-12-${String(d).padStart(2,'0')}`, gz:l.getDayInGanZhiExact(), month:l.getMonthInGanZhiExact(), year:l.getYearInGanZhiByLiChun(), qi:l.getPrevQi(true).getName(), jie:l.getPrevJie(true).getName(), lunar:l.getMonthInChinese()+'月'+l.getDayInChinese(), xiu:l.getXiu()}); }
require('fs').writeFileSync(process.argv[2], JSON.stringify(out));
console.log(out.map(o=>o.date.slice(8)+o.gz+o.month+o.qi).join(' '));
