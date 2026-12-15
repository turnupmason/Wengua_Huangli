// B008 S7：导出现行判定（只读调用 apps/huangli/server，不改任何文件），供 s7_compare.py 与本书宜忌逐日比对。
// 用法（在 apps/huangli 目录）：npx --no-install tsx ../../docs/sources/scripts/B008-御定星历考原/dump_current.ts <输出.json>
// 范围 2025-01-01～2028-12-31。婚嫁需新人生肖：用虚构「新郎辰、新娘酉」（只为能算出综合等级，结论里单独说明）。
import { writeFileSync } from 'node:fs';
import { judge, dayFacts } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { duizhaoOf } from '../../../../apps/huangli/server/duizhao';

const EVENTS = 'jisi jizao qifu xiuzao shangliang dongtu zhuqiang kaigou chuanjing andui shangren chaiwu xiuqiao famu banjia anchuang anji caiyi guanji ruxue dinghun jiaqu yanke qiusi chuxing xingchuan diaoyu maima naquan zaizhong kaiye qiyue zaojiu shoucai jiechu yangzi rucang cangku qiuyi muyu titou pochou anzang shangshu shoufeng'.split(' ');
const couple = { groom: '辰', bride: '酉' };
const out: any[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) {
  const date = new Date(t).toISOString().slice(0, 10);
  const f = dayFacts(date);
  const ev: Record<string, [string, string, string | null]> = {};
  for (const id of EVENTS) {
    const c = id === 'jiaqu' ? (couple as any) : undefined;
    const j = judge(id as any, date, c, f);
    const dz = duizhaoOf(date, id as any, f);
    const z = zongheOf(date, id as any, j.level, f, dz, undefined, c);
    const xj = dz.books.find((b) => b.id === 'xieji');
    ev[id] = [j.level, z.tier, xj?.verdict ?? null];
  }
  out.push({ date, monthNo: f.monthNo, gz: f.ganzhi, jc: f.jianchu, ld: f.lunarDay, lm: f.lunarMonth, lmd: f.lunarMonthDays, jq: f.jieqi, xiu: f.xiu, lj: f.siLiJue, tw: f.tuWang, ygz: f.yearGanzhi, ev });
}
writeFileSync(process.argv[2], JSON.stringify(out));
console.log('days', out.length, 'events', EVENTS.length);
