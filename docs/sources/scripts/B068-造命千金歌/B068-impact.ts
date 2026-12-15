// B068《造命千金歌》规则候选影响天数逐日实算（2025-01-01～2028-12-31，1461 天；现行 yuxiaji-compat@1.29.0）。只读，不改 apps/huangli。
// 运行（仓库根目录）：apps/huangli/node_modules/.bin/vite-node --config apps/huangli/vite.config.ts --root . "docs/sources/scripts/B068-造命千金歌/B068-impact.ts" [全部用事 all]
//   （要 vite.config.ts 的 jsonl 插件；加 all 约 10 分钟，另算辰山下全部按朝向排时辰的用事。2026-12-14 跑过，结果见 docs/rules/candidates/B068-buqi.md 第三节。）
// 算法：
//   B068-11(b) 库山时冲：把 apps/huangli/server、src 复制到仓库根下临时目录 .b068tmp-*（跑完自删），只改 xiangzhu.ts xzHours 一行——库山（辰戌丑未及同宫乙辛癸丁）当日不冲坐山时，
//     时冲坐向不再排除（只提醒）；原版与改版同跑 shichenOf，数「冲坐向的那个时辰」等级变了的天数。
//   B068-10 山重冲主命改否决：同一临时副本再改 xiangzhuOf 一行（山重只地支冲本命由降一等改否决）；原版与改版同跑 eventMonth（竖造，填生年），数综合等级变了的天数；
//     另按 dayFacts 数 60 个生年各自「日支冲本命而非天克地冲」的天数。
//   B068-12 日干休囚：按现行 wangXiang（日干对月令，交节当天按新月）数囚、死天数；读 1.29.0 基线综合等级，数山重、葬事各事「降一等会变」（现等级不是大凶）的天数。
// AI 录入整理；创始人 2026-12-06 授权默认审定。
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd());
const app = path.join(root, 'apps/huangli');
const ALL = process.argv.includes('all');

// —— 改版副本 ——
// 副本须在 vite 根（仓库根）之下才能载入；跑完即删
const tmp = mkdtempSync(path.join(root, '.b068tmp-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const d of ['server', 'src']) cpSync(path.join(app, d), path.join(tmp, d), { recursive: true });
symlinkSync(path.join(app, 'node_modules'), path.join(tmp, 'node_modules'));
const xzFile = path.join(tmp, 'server/xiangzhu.ts');
let src = readFileSync(xzFile, 'utf8');
const swap = (a: string, b: string) => {
  if (src.split(a).length !== 2) throw new Error(`改版补丁没对上（应恰好一处）：${a}`);
  src = src.replace(a, b);
};
swap('if (chong(hz, sz)) [ok] = [false, why.push(`${hz}时冲房子坐向`)];', 'if (chong(hz, sz) && !(SIKU.includes(sz) && !chong(f.zhi, sz))) [ok] = [false, why.push(`${hz}时冲房子坐向`)];');
swap("if (chong(f.zhi, mz)) (cls === '山重' ? r.minor : r.veto).push(", 'if (chong(f.zhi, mz)) r.veto.push(');
writeFileSync(xzFile, src);

const O = { sc: await import('../../../../apps/huangli/server/shichen'), al: await import('../../../../apps/huangli/server/almanac'), yx: await import('../../../../apps/huangli/server/yuxiaji') };
const P = { sc: await import(path.join(tmp, 'server/shichen.ts')), al: await import(path.join(tmp, 'server/almanac.ts')) };
const { houseHour } = O.sc as any;
const { classOf, FEN_NO, SHAN_ZHI } = (await import('../../../../apps/huangli/server/xiangzhu')) as any;
const { EVENT_LIST } = await import('../../../../apps/huangli/src/domain/almanacShared');

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const GAN = '甲乙丙丁戊己庚辛壬癸';
const chong = (a: string, b: string) => (ZHI.indexOf(a) + 6) % 12 === ZHI.indexOf(b);
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
console.assert(days.length === 1461, `天数 ${days.length}`);
const months = [...new Set(days.map((d) => d.slice(0, 7)))];
const facts = new Map(days.map((d) => [d, O.yx.dayFacts(d)]));

try {
  // —— B068-11(b) ——
  console.log('## B068-11(b) 库山：当日不冲坐山时，冲坐向的时辰由「最多算凶」改为只提醒');
  const KU = ['辰', '乙', '戌', '辛', '丑', '癸', '未', '丁'];
  const hourEv = EVENT_LIST.map((e) => e.id).filter((e: any) => houseHour(e) && !(classOf(e) === '葬事' && FEN_NO.has(e)));
  const run = (ev: any, shan: string) => {
    const sz = SHAN_ZHI[shan];
    const hi = (ZHI.indexOf(sz) + 6) % 12;
    const zhu = classOf(ev) === '葬事' ? { fen: shan } : { shan };
    let apply = 0, changed = 0;
    const to: Record<string, number> = {};
    for (const d of days) {
      if (chong(facts.get(d)!.zhi, sz)) continue;
      apply++;
      const a = O.sc.shichenOf(d, ev, zhu).hours[hi].verdict;
      const b = P.sc.shichenOf(d, ev, zhu).hours[hi].verdict;
      if (a !== b) { changed++; to[`${a}→${b}`] = (to[`${a}→${b}`] ?? 0) + 1; }
    }
    return { apply, changed, to };
  };
  for (const ev of ['xiuzao', 'anzang', 'banjia'])
    for (const shan of KU) { const r = run(ev, shan); console.log(`${ev}\t${shan}山\t适用 ${r.apply} 天\t冲向时辰等级变 ${r.changed} 天\t${JSON.stringify(r.to)}`); }
  if (ALL) {
    console.log(`辰山，全部按朝向排时辰的用事（${hourEv.length} 件）：`);
    for (const ev of hourEv) { const r = run(ev, '辰'); console.log(`${ev}\t适用 ${r.apply}\t变 ${r.changed}\t${JSON.stringify(r.to)}`); }
  }

  // —— B068-10 ——
  console.log('\n## B068-10 山重：只地支冲本命（非天克地冲）由降一等改否决');
  const ganKe = (a: string, b: string) => { const w = (g: string) => Math.floor(GAN.indexOf(g) / 2); return (w(a) + 2) % 5 === w(b); };
  const per60: number[] = [];
  for (let i = 0; i < 60; i++) {
    const gz = GAN[i % 10] + ZHI[i % 12];
    per60.push(days.filter((d) => { const f = facts.get(d)!; return chong(f.zhi, gz[1]) && !ganKe(f.gan, gz[0]); }).length);
  }
  console.log(`60 个生年各自「日支冲本命、非天克地冲」天数：最少 ${Math.min(...per60)}，最多 ${Math.max(...per60)}，合计 ${per60.reduce((a, b) => a + b)}`);
  for (let i = 0; i < 12; i++) {
    const gz = GAN[i % 10] + ZHI[i % 12];
    let changed = 0;
    const to: Record<string, number> = {};
    for (const m of months) {
      const a = O.al.eventMonth(m, 'xiuzao', undefined, { gz }).days;
      const b = P.al.eventMonth(m, 'xiuzao', undefined, { gz }).days;
      a.forEach((x: any, k: number) => { const s = `${x.zonghe?.tier}→${b[k].zonghe?.tier}`; if (x.zonghe?.tier !== b[k].zonghe?.tier) { changed++; to[s] = (to[s] ?? 0) + 1; } });
    }
    console.log(`竖造 生年${gz}\t条件天 ${per60[i]}\t综合等级变 ${changed}\t${JSON.stringify(to)}`);
  }

  // —— B068-12 ——
  console.log('\n## B068-12 日干休囚（囚、死于月令）降一等，山重、葬事');
  const st = (d: string) => O.yx.wangXiang(facts.get(d)!).match(/日(.)于/)![1];
  const qs = days.filter((d) => '囚死'.includes(st(d)));
  const cnt: Record<string, number> = {};
  for (const d of days) cnt[st(d)] = (cnt[st(d)] ?? 0) + 1;
  console.log(`旺相休囚死天数：${JSON.stringify(cnt)}；囚死合计 ${qs.length}`);
  const base = JSON.parse(readFileSync(path.join(app, 'tests/fixtures/baseline-yuxiaji-compat-1.29.0.json'), 'utf8'));
  const tierOf = (ev: string, d: string) => base.zonghe[ev][d.slice(0, 7)][+d.slice(8) - 1];
  const qsSet = new Set(qs);
  let tot = 0, totTop = 0, n = 0;
  for (const { id, label } of EVENT_LIST) {
    const c = classOf(id);
    if ((c !== '山重' && c !== '葬事') || !base.zonghe[id]) continue;
    const hit = days.filter((d) => qsSet.has(d) && tierOf(id, d) !== 'Z');
    const top = hit.filter((d) => 'AB'.includes(tierOf(id, d)));
    tot += hit.length; totTop += top.length; n++;
    console.log(`${c}\t${label}(${id})\t降等会变 ${hit.length}\t其中现为上吉、次吉 ${top.length}`);
  }
  console.log(`合计 ${n} 件事：降等会变 ${tot} 个「事×日」，其中现为上吉、次吉 ${totTop}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
