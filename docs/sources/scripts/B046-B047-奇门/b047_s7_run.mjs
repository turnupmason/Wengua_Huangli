// 打包并运行 b047_s7.ts：用 esbuild 插件把 apps/huangli/server/shichen.ts 在内存里加上 globalThis.__B047 开关（不改仓库文件）。
// 用法（在 apps/huangli 下）：node ../../docs/sources/scripts/B046-B047-奇门/b047_s7_run.mjs <草稿目录>
// 锚点找不到即报错（现行代码改动后须重核）。AI 编写；创始人 2026-12-06 授权默认审定。
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { build } = createRequire(path.join(process.cwd(), 'package.json'))('esbuild');   // 用 apps/huangli 的 esbuild
const outDir = process.argv[2];
const SW = '(globalThis as any).__B047';
const PATCH = [
  ['return KE[WX[hg]] === WX[dayGan] && GAN.indexOf(hg) % 2 === GAN.indexOf(dayGan) % 2;',
    `return KE[WX[hg]] === WX[dayGan] && GAN.indexOf(hg) % 2 === GAN.indexOf(dayGan) % 2 && !(${SW}?.v1 && ((dayGan === '己' && i === 11) || (dayGan === '庚' && i === 10)));`],
  ['const qi = Solar.fromYmd(y, m, d).getLunar().getPrevQi(true).getName() as string;',
    `const qi = Solar.fromYmd(y, m, d).getLunar().getPrevQi(true).getName() as string;\n  const __b047Yang = ['冬至', '大寒', '雨水', '春分', '谷雨', '小满'].includes(qi);`],
  ['if (h === yangGuiZhi || h === yinGuiZhi) good.push(',
    `if (${SW}?.v2 ? h === (__b047Yang ? yangGuiZhi : yinGuiZhi) : (h === yangGuiZhi || h === yinGuiZhi)) good.push(`],
  ["if (wubuyuXj.includes(h)) bad.push('五不遇（时干克日干），诸事不宜');",
    `if (wubuyuXj.includes(h)) bad.push('五不遇（时干克日干），诸事不宜');
    if (${SW}?.v3 && ['戊辰', '壬辰', '己未', '癸未', '辛丑'].includes(hourGan(gan, i) + h)) bad.push('时干入墓（B047）');
    if (${SW}?.v4 && hourGan(gan, i) === '癸') bad.push('天网（B047）');
    if (${SW}?.v5 && hourGan(gan, i) === '甲') good.push('天辅时（B047）');
    if (${SW}?.v6 && (GAN.indexOf(hourGan(gan, i)) + 5) % 10 === GAN.indexOf(gan)) good.push('五合时（B047）');`],
];
const plugin = {
  name: 'b047-switch',
  setup(b) {
    b.onLoad({ filter: /server[\\/]shichen\.ts$/ }, (args) => {
      let s = readFileSync(args.path, 'utf8');
      for (const [a, c] of PATCH) {
        if (s.split(a).length !== 2) throw new Error('锚点不唯一或找不到：' + a);
        s = s.replace(a, c);
      }
      return { contents: s, loader: 'ts' };
    });
  },
};
const outfile = path.join(outDir, 'b047_s7.cjs');
await build({ entryPoints: [path.join(here, 'b047_s7.ts')], bundle: true, platform: 'node', format: 'cjs', outfile, loader: { '.jsonl': 'text' }, plugins: [plugin], logLevel: 'error' });
process.stdout.write(execFileSync('node', [outfile], { maxBuffer: 1 << 26 }));
