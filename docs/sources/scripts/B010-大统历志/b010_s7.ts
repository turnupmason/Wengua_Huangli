// B010《大统历志》S7：与现行判定（规则集 1.29.0）比对的逐日实算（2025-01-01 至 2028-12-31）。
// 用法（在仓库根）：cd apps/huangli && npx tsx ../../docs/sources/scripts/B010-大统历志/b010_s7.ts <草稿目录>
//   草稿目录里会复制一份 apps/huangli/{server,src} 作「改后」对照（只在草稿区改，不动仓库）。
// 做四件事：
//  1. 求每次望（astronomy-engine 天文实际，北京时间 UTC+8）所在日；按本书卷八行540「望在日出分已下者退一日」再求一次（日出取北京）。
//  2. 《鳌头》剃头篇「望日」：现行按农历十五（server/duizhao.ts aoTitou）。若按 1 的望日另算忌，理发剃头、剃胎头综合等级有几天变——两份代码逐日跑 eventMonth 比。
//  3. 真灭没「入望逢亢」（D-0026 第 3 条，1.30.0 未实现）：望日按实际所在日与按本书退日法，逢亢的日子差几天。
//  4. 日月食能否看见：本书卷六行391、394 的昼夜判法（日食定朔在日出前／日入后、月食定望在日出后／日入前 730 分以上不见）与 server/data/eclipses.json（D-0026 第 4 条，上海）比。
// AI 录入整理；创始人 2026-12-06 授权默认审定。
import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire, registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

// server/data/*.jsonl 在 vite 里按文本导入（vite.config.ts jsonlText）；这里照样处理
registerHooks({
  load(url, ctx, next) {
    if (url.endsWith('.jsonl')) return { format: 'module', source: `export default ${JSON.stringify(readFileSync(fileURLToPath(url), 'utf8'))};`, shortCircuit: true };
    return next(url, ctx);
  },
});

const HL = process.cwd(); // apps/huangli
const req = createRequire(join(HL, 'package.json')); // 依赖从 apps/huangli/node_modules 取
const A = req('astronomy-engine');
const { Solar } = req('lunar-javascript');
const SCR = resolve(process.argv[2] ?? '/tmp/b010-s7');
const BJ = new A.Observer(39.9042, 116.4074, 50);
const H8 = 8 * 3600e3;
const ymd = (t: number) => new Date(t + H8).toISOString().slice(0, 10);
const minOfDay = (t: number) => { const d = new Date(t + H8); return d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60; };
const dayStartUtc = (s: string) => Date.parse(`${s}T00:00:00Z`) - H8;
const addDay = (s: string, n: number) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
const rise = (s: string) => A.SearchRiseSet(A.Body.Sun, BJ, +1, new Date(dayStartUtc(s)), 1).date.getTime();
const set = (s: string) => A.SearchRiseSet(A.Body.Sun, BJ, -1, new Date(dayStartUtc(s)), 1).date.getTime();
const lunarOf = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Solar.fromYmd(y, m, d).getLunar(); };

// ---------------------------------------------------------------- 1 望日
type Wang = { t: string; inst: string; tui: string; lunarInst: number; lunarTui: number; beforeRise: boolean };
const wangs: Wang[] = [];
let t = new Date('2024-12-20T00:00:00Z');
for (;;) {
  const p = A.SearchMoonPhase(180, t, 40);
  const ms = p.date.getTime();
  if (ymd(ms) > '2028-12-31') break;
  const inst = ymd(ms);
  const beforeRise = ms < rise(inst);
  const tui = beforeRise ? addDay(inst, -1) : inst;
  if (inst >= '2025-01-01' || tui >= '2025-01-01') wangs.push({ t: new Date(ms + H8).toISOString().slice(0, 16).replace('T', ' '), inst, tui, lunarInst: lunarOf(inst).getDay(), lunarTui: lunarOf(tui).getDay(), beforeRise });
  t = new Date(ms + 86400e3 * 20);
}
const cnt = (f: (w: Wang) => boolean) => wangs.filter(f).length;
const hist = (k: 'lunarInst' | 'lunarTui') => Object.entries(wangs.reduce((a, w) => ({ ...a, [w[k]]: (a[w[k]] ?? 0) + 1 }), {} as Record<number, number>)).map(([d, n]) => `${d} 日 ${n}`).join('，');
console.log('== 1 望日（2025–2028）');
console.log(`望 ${wangs.length} 次；在北京日出前的 ${cnt((w) => w.beforeRise)} 次（按本书退一日）`);
console.log(`按实际所在日：农历 ${hist('lunarInst')}；不是十五的 ${cnt((w) => w.lunarInst !== 15)} 次`);
console.log(`按本书退日法：农历 ${hist('lunarTui')}；不是十五的 ${cnt((w) => w.lunarTui !== 15)} 次`);
console.log(`两法不同日的 ${cnt((w) => w.inst !== w.tui)} 次：${wangs.filter((w) => w.inst !== w.tui).map((w) => `${w.t}→${w.tui}`).join('；')}`);

// ---------------------------------------------------------------- 2 剃头篇望日：两份代码逐日比
const PAT = join(SCR, 'hl-wang');
if (!existsSync(join(PAT, 'server'))) {
  mkdirSync(PAT, { recursive: true });
  for (const d of ['server', 'src', 'package.json', 'tsconfig.json']) if (existsSync(join(HL, d))) cpSync(join(HL, d), join(PAT, d), { recursive: true });
  symlinkSync(join(HL, 'node_modules'), join(PAT, 'node_modules'));
}
const dz = join(PAT, 'server', 'duizhao.ts');
const OLD = "(/十五|望/.test(x) && f.lunarDay === 15)";
const NEW = "(x === '望日' ? ((globalThis as any).__B010_WANG as Set<string>).has((f as any).date) : /十五/.test(x) && f.lunarDay === 15)";
const src = readFileSync(dz, 'utf8');
if (!src.includes(NEW)) {
  if (!src.includes(OLD)) throw new Error('duizhao.ts aoTitou 已变，补丁对不上');
  writeFileSync(dz, src.replace(OLD, NEW));
}
const months: string[] = [];
for (let y = 2025; y <= 2028; y++) for (let m = 1; m <= 12; m++) months.push(`${y}-${String(m).padStart(2, '0')}`);
const tiers = (mod: any, ev: string) => months.flatMap((mo) => mod.eventMonth(mo, ev).days.map((d: any) => [d.date, d.zonghe?.tier ?? '—'] as [string, string]));

(async () => {
  const orig = await import(pathToFileURL(join(HL, 'server', 'almanac.ts')).href);
  const patd = await import(pathToFileURL(join(PAT, 'server', 'almanac.ts')).href);
  console.log('\n== 2 《鳌头》剃头篇「望日」（现行＝农历十五）');
  for (const [label, key] of [['按实际所在日', 'inst'], ['按本书退日法', 'tui']] as const) {
    (globalThis as any).__B010_WANG = new Set(wangs.map((w) => w[key]));
    const extra = wangs.filter((w) => (key === 'inst' ? w.lunarInst : w.lunarTui) !== 15).length;
    for (const ev of ['titou', 'titai']) {
      const a = tiers(orig, ev), b = tiers(patd, ev);
      const diff = a.filter(([d, x], i) => b[i][1] !== x).map(([d, x], i) => `${d} ${x}→${b[a.findIndex((y) => y[0] === d)][1]}`);
      console.log(`${label}｜${ev}｜多忌的望日 ${extra} 天｜综合等级变 ${diff.length} 天${diff.length ? '：' + diff.join('；') : ''}`);
    }
  }

  // ---------------------------------------------------------------- 3 真灭没 入望逢亢
  console.log('\n== 3 真灭没「入望逢亢」（D-0026 第 3 条）');
  const kang = (s: string) => lunarOf(s).getXiu() === '亢';
  const kInst = wangs.filter((w) => kang(w.inst)), kTui = wangs.filter((w) => kang(w.tui));
  const dif = wangs.filter((w) => kang(w.inst) !== kang(w.tui));
  console.log(`按实际所在日逢亢 ${kInst.length} 天（${kInst.map((w) => w.inst).join('、') || '无'}）；按本书退日法逢亢 ${kTui.length} 天（${kTui.map((w) => w.tui).join('、') || '无'}）；两法结论不同 ${dif.length} 次${dif.length ? '：' + dif.map((w) => `${w.inst}/${w.tui}`).join('、') : ''}`);

  // ---------------------------------------------------------------- 4 日月食昼夜判法
  console.log('\n== 4 日月食：本书昼夜判法 vs eclipses.json（上海）');
  const ecl = JSON.parse(readFileSync(join(HL, 'server', 'data', 'eclipses.json'), 'utf8')).list.filter((e: any) => e.peak >= '2025' && e.peak < '2029');
  let agree = 0;
  for (const e of ecl) {
    const ms = Date.parse(e.peak);
    const s = ymd(ms);
    const m = minOfDay(ms), r = minOfDay(rise(s)), st = minOfDay(set(s));
    const fen = (x: number) => (x / 1440) * 10000; // 分钟→日周分
    const solar = e.k.startsWith('日');
    // 日食：定朔在日入分后或日出分前十分以上为夜刻不见（行391）；月食：定望在日出分后或日入分前七百三十分以上为昼刻不见
    const book = solar ? !(fen(m) > fen(st) + 10 || fen(m) < fen(r) - 10) : !(fen(m) > fen(r) + 730 && fen(m) < fen(st) - 730);
    const vis = e.vis.includes('Asia/Shanghai');
    if (book === vis) agree++;
    console.log(`${e.k} ${e.peak}（北京 ${new Date(ms + H8).toISOString().slice(11, 16)}）｜本书判${book ? '或可见（再算食分）' : '不见'}｜数据表${vis ? '上海可见' : '上海不见'}｜${book === vis ? '同' : solar && book ? '本书只判昼夜，昼间日食是否见要再推食分（交泛、南北东西差），数据表按实际食带' : '不同'}`);
  }
  console.log(`共 ${ecl.length} 次，判法结论相同 ${agree} 次`);
})();
