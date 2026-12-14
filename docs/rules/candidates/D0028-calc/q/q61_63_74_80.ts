// F5：Q61 B、Q63 若作忌、Q73 核对、Q74 第 1/3/4/5 条备选、Q80 土王日数法。私有副本 app-F5（重丧表、b050 act、土王翻转三处试算开关）。
import { readFileSync } from 'node:fs';
import { diff, show, IDS, down, veto, up, BRIDES, EVENTS, DAYS, F, baseTier } from '../lib-F5';
import { ruleOf } from '../app-F5/src/domain/almanacShared';
const G = globalThis as any;
const same = (r: string) => IDS.filter((e) => ruleOf(e) === r || e === r);
// Q61 B：冬至当日穿井、破土、平基，夏至当日平基、盖屋、上梁降一等
const DZ = ['chuanjing', 'dongtu', 'pingji'], XZ = ['pingji', 'gaiwu', 'shangliang'];
const q61 = (f: any, ev: string) => (f.jieqi === '冬至' && DZ.includes(ev)) || (f.jieqi === '夏至' && XZ.includes(ev));
show('Q61-B 降一等', diff({ post: (x) => (q61(x.f, x.event) ? down(x.tier) : undefined) }, [...new Set([...DZ, ...XZ])] as any, q61));
// Q63 日游神在房内（癸巳至戊申十六日）
const JZ = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]);
const you = (f: any) => { const i = JZ.indexOf(f.ganzhi); return i >= 29 && i <= 44; };
const EV63 = ['banjia', 'dongtu', 'zhuangxiu', 'xiuzao', 'chaiwu'] as any;
for (const [k, fn] of [['降一等', down], ['不能用', veto]] as const) {
  show(`Q63 若${k}（五事）`, diff({ post: (x) => (you(x.f) ? fn(x.tier) : undefined) }, EV63, you));
  show(`Q63 若${k}（婚嫁十二生肖）`, diff({ post: (x) => (you(x.f) ? fn(x.tier) : undefined) }, ['jiaqu'] as any, you, { couples: BRIDES }), '新娘生肖×日');
  show(`Q63 若${k}（安床 C29b）`, diff({ post: (x) => (you(x.f) ? fn(x.tier) : undefined) }, ['anchuang'] as any, you));
}
// Q73：木建日都是建日（合寿木专项忌建）
let mj = 0, mjJian = 0; const mjT: Record<string, number> = {};
const MU = ['庚寅', '辛卯', '戊辰', '己巳', '壬午', '癸未', '庚申', '辛酉', '戊戌', '己亥', '壬子', '癸丑'];
for (const d of DAYS) { const f = F(d); if (MU[f.monthNo - 1] === f.ganzhi) { mj++; if (f.jianchu === '建') mjJian++; const t = baseTier('shoumu' as any, d); mjT[t] = (mjT[t] ?? 0) + 1; } }
console.log(`Q73 木建日 ${mj} 天，其中建日 ${mjJian}；合寿木综合 ${JSON.stringify(mjT)}`);
// Q74-1 搬家廿五横天朱雀：不能用改降一等
G.__F5ACT = (ev: string, it: any, act: string) => (ev === 'banjia' && /横天朱雀/.test(it.name) && act === 'veto' ? 'down' : undefined);
show('Q74-1 备选：搬家廿五改降一等', diff({}, same('banjia') as any, (f) => f.lunarDay === 25));
G.__F5ACT = null;
// Q74-3 朔日葬升一等
const EV3 = ['anzang', 'pochou', 'rulian', 'chubin', 'gaizang', 'libei'] as any;
show('Q74-3 若朔日升一等', diff({ post: (x) => (x.f.lunarDay === 1 ? up(x.tier) : undefined) }, EV3, (f) => f.lunarDay === 1));
// Q74-4 双棺合葬：安葬不算重丧（专项与剋择表）
G.__F5ZS = Array(12).fill('');
G.__F5ACT = (ev: string, it: any) => (ev === 'anzang' && /重丧/.test(it.name) ? 'note' : undefined);
show('Q74-4 若双棺合葬解重丧（安葬）', diff({}, ['anzang'] as any));
G.__F5ZS = null; G.__F5ACT = null;
// Q74-5 修坟改葬改用天牛不守坟 22 日
const TN = new Set(JSON.parse(readFileSync('/Users/masonliu/Documents/Wengua_Huangli_r14/docs/sources/data/B012-dj3-tianniu.json', 'utf8')).tables.flatMap((t: any) => t.rows).find((r: any) => r.name === '通用').cells[0].split('、'));
const gz = EVENTS.find((e: any) => e.id === 'gaizang') as any; const save = gz.list; gz.list = TN;
show('Q74-5 若改天牛不守坟表', diff({}, same('gaizang') as any));
gz.list = save;
// Q80 土王用事改按日数（7 个边界日翻转）
G.__F5TW = new Set(['2025-01-16', '2025-07-19', '2026-07-19', '2027-04-17', '2027-07-20', '2028-04-16', '2028-07-19']);
show('Q80 若改日数法', diff({}, IDS, (f) => G.__F5TW.has(f.date)));
G.__F5TW = null;
