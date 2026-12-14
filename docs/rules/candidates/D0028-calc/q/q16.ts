// Q16 时干入墓（B089-R422）：乙庚日丁丑癸未丙戌、丙辛日己丑壬辰戊戌六时改凶（app-F3 shichen.ts 开关 rumu）。
// 时辰层：不选事（今日页）逐日数原来不凶的；日子层：时段里没有能用的时辰最多「平」，所以日子等级也可能变，全部 120 件事逐日实算（只算乙庚丙辛日）。
import { diffT, showT, IDS, DAYS, F, BRIDES } from './f3';
import { shichenOf, hourGan } from '../app-F3/server/shichen';
const RM = (g: string, gz: string) => ('乙庚'.includes(g) && ['丁丑', '癸未', '丙戌'].includes(gz)) || ('丙辛'.includes(g) && ['己丑', '壬辰', '戊戌'].includes(gz));
let trig = 0, good = 0;
const v: Record<string, number> = {};
for (const d of DAYS) { const f = F(d); shichenOf(d).hours.forEach((h, i) => { if (RM(f.gan, hourGan(f.gan, i) + h.zhi)) { trig++; v[h.verdict] = (v[h.verdict] ?? 0) + 1; if (!/凶/.test(h.verdict)) good++; } }); }
console.log(`Q16 时辰（不选事）：触发 ${trig} 日×时，其中现不凶 ${good}（改凶会变）；${JSON.stringify(v)}`);
const t = (f: any) => '乙庚丙辛'.includes(f.gan);
showT('Q16-A 日子等级（120 件）', diffT(null, { rumu: true }, IDS, t));
showT('Q16-A 日子等级 婚嫁', diffT(null, { rumu: true }, ['jiaqu'], t, { couples: BRIDES }), '新娘生肖×日');
