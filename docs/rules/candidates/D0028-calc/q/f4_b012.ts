// Q37 长短星忌开业、Q38-C 长短星从《永宁》、Q39 天贼忌搬家出行开业、Q40 房虚昴星忌葬：表取 r14 docs/sources/data/B012-dj1b-rijia-xiong.json（同 r14 B012 s7_zonghe.ts）
import { opt, addJi, cover, J } from './f4lib';
import { down, type DayFacts } from '../lib';
type Row = { name: string; cells: string[] };
const row = (name: string): Row => { for (const t of J('B012-dj1b-rijia-xiong.json').tables) { const r = t.rows.find((x: Row) => x.name === name); if (r) return r; } throw new Error(name); };
const LD = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
const days = (c: string) => c.split('、').map((s) => LD.indexOf(s)).filter((n) => n > 0);
const LONG = row('长短星' === '长短星' ? '长星' : '').cells.map(days), SHORT = row('短星').cells.map(days);
const TIANZEI = row('天贼').cells;
const ls = (f: DayFacts) => { const m = Math.abs(f.lunarMonth) - 1; return LONG[m].includes(f.lunarDay) || SHORT[m].includes(f.lunarDay); };
const dn = (p: (f: DayFacts) => boolean) => ({ post: (x: any) => (p(x.f) ? down(x.tier) : undefined) });
// Q37
cover('Q37 开业长短星', 'kaiye', ls, /[长短]星/);
opt('Q37-A综合降一等', ['kaiye'], ls, [], dn(ls));
opt('Q37-B专项加忌', ['kaiye'], ls, [['kaiye', addJi(ls, '长短星日：忌开店')]]);
// Q38-C 签约、收账、裁衣按《永宁》长短星
const LS_N: Record<number, number[]> = { 1: [7, 21], 2: [4, 19], 3: [1, 16], 4: [9, 25], 5: [15, 25], 6: [10, 20], 7: [8, 22], 8: [2, 5, 18, 19], 9: [3, 4, 16, 17], 10: [1, 14], 11: [12, 22], 12: [9, 25] };
const cur = (f: DayFacts) => LS_N[Math.abs(f.lunarMonth)]?.includes(f.lunarDay) ?? false;
const swap = (r: any) => { const o = r.extraJi; r.extraJi = (f: DayFacts) => { let out = [o?.(f)].flat().filter(Boolean) as string[]; const had = out.some((s) => s.startsWith('长短星')); out = out.filter((s) => !s.startsWith('长短星')); if (r.id === 'qiyue' && had && f.gan === '己') out.push('彭祖百忌：己不破券，二主并亡'); if (ls(f)) out.push('长短星日（永宁通书）'); return out; }; };
opt('Q38-C永宁', ['qiyue', 'shoucai', 'caiyi', 'caishouyi'], (f) => ls(f) !== cur(f), [['qiyue', swap], ['shoucai', swap], ['caiyi', swap]]);
// Q39 天贼（B012 表按节气月）
const tz = (f: DayFacts) => TIANZEI[f.monthNo - 1] === f.zhi;
for (const ev of ['banjia', 'chuxing', 'kaiye'] as const) cover(`Q39 天贼·${ev}`, ev, tz, /天贼/);
opt('Q39-A综合降一等', ['banjia', 'chuxing', 'kaiye'], tz, [], dn(tz));
opt('Q39-B专项加忌', ['banjia', 'chuxing', 'kaiye'], tz, [['banjia', addJi(tz, '天贼日')], ['chuxing', addJi(tz, '天贼日')], ['kaiye', addJi(tz, '天贼日')]]);
// Q40 房虚昴星（太阳密日）忌葬
const sx = (f: DayFacts) => '房虚昴星'.includes(f.xiu);
cover('Q40 安葬密日', 'anzang', sx, /密|房|虚|昴|星宿/);
opt('Q40-A综合降一等', ['anzang'], sx, [], dn(sx));
opt('Q40-B专项加忌', ['anzang'], sx, [['anzang', addJi(sx, '房虚昴星宿值日')]]);
