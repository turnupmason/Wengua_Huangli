// Q28、Q35、Q36、Q38-B：《玉匣记》刻本校字（B018 C-B018-01～21，r14 docs/sources/scripts/B018-玉匣记/s7/patches.ts 同一改法，这里在内存改规则）
import { opt, listAdd, rule } from './f4lib';
import type { DayFacts } from '../lib';
const gz = (...a: string[]) => (f: DayFacts) => a.includes(f.ganzhi);
const all: any = {};
const q = process.argv[2] ?? 'all';
const run = (k: string, ...a: Parameters<typeof opt>) => { if (q === 'all' || k.startsWith(q)) all[k] = opt(k, ...a); };
// Q28 祈福、求子补甲子（qifu 是内部表，用 judge 钩子把甲子日判成与乙丑同条「大吉」→ 上吉）
const qifuJZ = { judge: (id: string, f: DayFacts, r: any) => (id === 'qifu' && f.ganzhi === '甲子' ? { ...r, level: '上吉', ji: [], reasons: ['甲子乙丑日：诸神在地，若人建醮还愿，求男乞女祈福，受福十倍（刻本同条）'] } : undefined) } as any;
const qiusiJZ: [string, (r: any) => void] = ['qiusi', (r) => { const m = r.match; r.match = (f: DayFacts) => m(f) ?? (f.ganzhi === '甲子' ? { top: true, reason: '甲子日：求男乞女（刻本同条）' } : null); }];
run('Q28-祈福(C-01)', ['qifu'], gz('甲子'), [], qifuJZ);
run('Q28-求子(C-02)', ['qiusi'], gz('甲子'), [qiusiJZ]);
// Q35 刻本吉日表
run('Q35-C10盖屋', ['gaiwu'], gz('乙亥', '乙未', '己酉'), [['gaiwu', listAdd(['乙未', '己酉'], ['乙亥'])]]);
run('Q35-C14马厩', ['majiu'], gz('乙亥', '己亥'), [['majiu', listAdd(['乙亥'], ['己亥'])]]);
run('Q35-C08裁衣', ['caiyi', 'caishouyi'], gz('乙亥'), [['caiyi', listAdd(['乙亥'])]]);
run('Q35-C13下秧', ['xiayang'], gz('甲午'), [['xiayang', listAdd(['甲午'])]]);
run('Q35-C15买禽', ['maiqin'], gz('甲辰'), [['maiqin', listAdd(['甲辰'])]]);
run('Q35-C16纳猫', ['namao'], gz('庚子'), [['namao', listAdd(['庚子'])]]);
run('Q35-C17纳犬', ['naquan'], gz('壬午'), [['naquan', listAdd(['壬午'])]]);
run('Q35-C11定磉', ['dingsang'], gz('乙亥'), [['dingsang', listAdd(['乙亥'])]]);
run('Q35-C12受封', ['shoufeng'], gz('戊子'), [['shoufeng', listAdd(['戊子'])]]);
const pc7 = new Set('甲子 丁卯 己卯 壬午 辛卯 壬辰 癸卯 甲辰 丙午 乙卯'.split(' '));
run('Q35-C20斩草七月', ['pochou'], (f) => f.monthNo === 7 && ['癸卯', '丙午', '乙卯', '癸丑'].includes(f.ganzhi), [['pochou', (r) => { r.byMonth = { ...r.byMonth, 7: pc7 }; }]]);
run('Q35-C19分家', ['fenjia'], (f) => f.monthNo === 8 && f.ganzhi === '己亥', [['fenjia', (r) => { r.byMonth = { ...r.byMonth, 8: new Set([...r.byMonth[8], '己亥']) }; }]]);
run('Q35-C21造船', ['zaochuan'], (f) => f.lunarMonthDays !== 30 && [10, 13].includes(f.lunarDay), [['zaochuan', (r) => { const o = r.extraJi; r.extraJi = (f: DayFacts) => [...[o(f)].flat().filter(Boolean), ...(f.lunarMonthDays !== 30 && [10, 13].includes(f.lunarDay) ? ['水痕日（刻本修造舟楫篇）'] : [])]; }]]);
run('Q35-C06签约', ['qiyue'], gz('己未'), [['qiyue', listAdd(['己未'])]]);
run('Q35-C07应试', ['kaoshi'], (f) => f.monthNo === 7 && ['乙未', '丁未'].includes(f.ganzhi), [['kaoshi', (r) => { r.byMonth = { ...r.byMonth, 7: new Set([...r.byMonth[7]].filter((x: string) => x !== '丁未').concat('乙未')) }; }]]);
run('Q35-C09修造', ['xiuzao'], gz('己酉'), [['xiuzao', (r) => { const m = r.match; r.match = (f: DayFacts) => m(f) ?? (f.ganzhi === '己酉' ? { top: false, reason: '己酉日在《起造吉日》之列（刻本）' } : null); }]]);
// Q36 天聋甲子→丙子
const FUDUAN = '虚斗室女箕房角张鬼觜胃壁';
run('Q36-天聋丙子', ['zuoce'], gz('甲子', '丙子'), [['zuoce', (r) => { const m = r.match; r.match = (f: DayFacts) => (f.ganzhi === '甲子' ? null : f.ganzhi === '丙子' ? { top: FUDUAN[0] === f.xiu, reason: '丙子为天聋日（刻本），百事吉' } : m(f)); }]]);
// Q38-B 长短星改从刻本（八月初四、九月初二、十一月十一）
const LS_K: Record<number, number[]> = { 1: [7, 21], 2: [4, 19], 3: [1, 16], 4: [9, 25], 5: [15, 25], 6: [10, 20], 7: [8, 22], 8: [4, 5, 18, 19], 9: [2, 4, 16, 17], 10: [1, 14], 11: [11, 22], 12: [9, 25] };
const LS_N: Record<number, number[]> = { 1: [7, 21], 2: [4, 19], 3: [1, 16], 4: [9, 25], 5: [15, 25], 6: [10, 20], 7: [8, 22], 8: [2, 5, 18, 19], 9: [3, 4, 16, 17], 10: [1, 14], 11: [12, 22], 12: [9, 25] };
const lsSwap = (tab: Record<number, number[]>) => (r: any) => { const o = r.extraJi; r.extraJi = (f: DayFacts) => { let out = [o?.(f)].flat().filter(Boolean) as string[]; const had = out.some((s) => s.startsWith('长短星')); out = out.filter((s) => !s.startsWith('长短星')); if (r.id === 'qiyue' && had && f.gan === '己') out.push('彭祖百忌：己不破券，二主并亡'); if (tab[Math.abs(f.lunarMonth)]?.includes(f.lunarDay)) out.push('长短星日'); return out; }; };
const lsTouch = (tab: Record<number, number[]>) => (f: DayFacts) => (tab[Math.abs(f.lunarMonth)]?.includes(f.lunarDay) ?? false) !== (LS_N[Math.abs(f.lunarMonth)]?.includes(f.lunarDay) ?? false);
export { LS_N, lsSwap, lsTouch };
run('Q38-B刻本', ['qiyue', 'shoucai', 'caiyi', 'caishouyi'], lsTouch(LS_K), [['qiyue', lsSwap(LS_K)], ['shoucai', lsSwap(LS_K)], ['caiyi', lsSwap(LS_K)]]);
void rule;
