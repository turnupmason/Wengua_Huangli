// B064 候选影响天数：2025-01-01—2028-12-31 逐日用现行代码（apps/huangli/server，只读引用）实算。
// 算：戊日数、其中落在土王用事内的戊日；农历十月十八（地母诞）日期与「今日」页节俗现有无；各太岁年（按立春换年，与 today-extra 地母经一节同）在期内的天数。
// AI 录入整理；创始人 2026-12-06 授权默认审定。
// 不直接跑：由同目录 b064_days.py 建临时镜像（apps/huangli 的 server、src 复制件）后在镜像根目录用 vite-node 跑（同 B069 impact.py 做法）。
import { dayFacts } from './server/yuxiaji';
import { jiesuOf } from './server/today-extra';

const out = { days: 0, wu: 0, wuTuWang: 0, dimuDan: [] as string[], dimuDanInJiesu: 0, byYear: {} as Record<string, number> };
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) {
  const date = new Date(t).toISOString().slice(0, 10);
  const f = dayFacts(date);
  out.days++;
  if (f.gan === '戊') { out.wu++; if (f.tuWang) out.wuTuWang++; }
  if (f.lunarMonth === 10 && f.lunarDay === 18) {
    out.dimuDan.push(date);
    if (jiesuOf(date).some(([n]) => n.includes('地母'))) out.dimuDanInJiesu++;
  }
  out.byYear[f.yearGanzhi] = (out.byYear[f.yearGanzhi] ?? 0) + 1;
}
console.log(JSON.stringify(out));
