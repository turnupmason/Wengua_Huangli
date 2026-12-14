/**
 * 《三台通书正宗》第 1 冊 规则候选影响天数（S7，只读）：调用现行判定 server/yuxiaji.ts judge、server/zonghe.ts zongheOf，
 * 统计 2025-01-01—2028-12-31（1461 天）各候选命中天数、其中现行《玉匣记》专项不是「忌」的天数（照本书加忌会变的）、其中综合等级在「平」以上的天数。
 * 用法：python -X utf8 -P -E run_yingxiang.py [仓库根] > 输出.md   （不写仓库任何文件）
 * AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
 */
import { dayFacts, judge, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';
import { duizhaoOf } from '../../../../apps/huangli/server/duizhao';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

// 本书首卷「辯論凶星」：天地荒蕪 正法（孟春巳、仲春酉、季春丑……季冬戌），按节气月 monthNo 1=寅月
const HUANGWU = '巳酉丑申子辰亥卯未寅午戌';
// 本书所駁俗本（春巳酉丑、孟夏辰、仲夏申、季夏子、孟秋卯、仲秋未、季秋亥、孟冬寅、仲冬戌、季冬午）
const HUANGWU_SU = '巳酉丑辰申子卯未亥寅戌午';
// 不舉：春子、夏卯、秋午、冬酉（四季按节气月）
const BUJU = '子卯午酉';
// 絕烟火 正法：亥卯未月（十、二、六月）甲子；寅午戌月（正、五、九）丁卯；申子辰月（七、十一、三）癸酉；巳酉丑月（四、八、十二）庚午
const JUEYAN: Record<number, string> = { 10: '甲子', 2: '甲子', 6: '甲子', 1: '丁卯', 5: '丁卯', 9: '丁卯', 7: '癸酉', 11: '癸酉', 3: '癸酉', 4: '庚午', 8: '庚午', 12: '庚午' };
// 俗本絕烟火：正七辰戌、二八巳亥、三九子午、四十丑未、五十一寅申、六十二卯酉
const JUEYAN_SU = ['辰戌', '巳亥', '子午', '丑未', '寅申', '卯酉'];
// 紅紗：本书 孟月巳、仲月酉、季月丑；现行婚嫁提醒只季月丑（yuxiaji.ts judgeMarriage folk「红纱」）
const HONGSHA = '巳酉丑';

const GOOD = new Set(['上吉', '次吉', '平']);
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
interface Stat { hit: number; notJi: number; good: number }
const S: Record<string, Stat> = {};
const add = (k: string, notJi: boolean, good: boolean) => { const s = (S[k] ??= { hit: 0, notJi: 0, good: 0 }); s.hit++; if (notJi) s.notJi++; if (good) s.good++; };
const plain: Record<string, number> = {};
const count = (k: string) => (plain[k] = (plain[k] ?? 0) + 1);
const evOf = (ev: EventId, date: string, f: DayFacts) => { const j = judge(ev, date, undefined, f); return { notJi: j.level !== '忌', good: GOOD.has(zongheOf(date, ev, j.level, f, duizhaoOf(date, ev, f)).tier) }; };

for (const date of days) {
  const f = dayFacts(date);
  const m = f.monthNo;
  const huangwu = HUANGWU[m - 1] === f.zhi;
  if (huangwu) count('天地荒蕪（本书正法）');
  if (HUANGWU_SU[m - 1] === f.zhi) count('天地荒蕪（本书所駁俗本）');
  if (huangwu) for (const ev of ['jiama', 'ranbu', 'xueyi', 'shoufeng', 'kezhang'] as EventId[]) { const r = evOf(ev, date, f); add(`BNEW-01 荒蕪 ${ev}`, r.notJi, r.good); }
  if (BUJU[Math.floor((m - 1) / 3)] === f.zhi) for (const ev of ['shoufeng', 'ruxue'] as EventId[]) { const r = evOf(ev, date, f); add(`BNEW-03 不舉 ${ev}`, r.notJi, r.good); }
  if (JUEYAN[m] === f.ganzhi) count('絕烟火（本书正法）');
  if (JUEYAN_SU[(m - 1) % 6].includes(f.zhi)) count('絕烟火（本书所駁俗本）');
  if (HONGSHA[(m - 1) % 3] === f.zhi) count('紅紗（本书 孟巳仲酉季丑）');
  if ((m - 1) % 3 === 2 && f.zhi === '丑') count('紅紗（现行 季月丑）');
}
const out = ['# 三台通书正宗 第 1 冊 候选影响天数（2025-01-01—2028-12-31，1461 天）', '', '| 候选 | 命中天数 | 其中现行玉匣记专项非「忌」 | 其中综合等级「平」以上 |', '|---|---|---|---|'];
for (const [k, s] of Object.entries(S)) out.push(`| ${k} | ${s.hit} | ${s.notJi} | ${s.good} |`);
out.push('');
for (const [k, v] of Object.entries(plain)) out.push(`- ${k}：${v} 天`);
console.log(out.join('\n'));
