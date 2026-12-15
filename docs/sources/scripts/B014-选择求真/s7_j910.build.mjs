// s7_j910.ts 的打包运行器（只在草稿产物里给 server/xiangzhu.ts 的 YUE_SANSHA_EV 加 export，供 J910-09 算「去掉月三煞否决」后的等级；不改源文件）。
// 运行（在 apps/huangli 下）：node ../../docs/sources/scripts/B014-选择求真/s7_j910.build.mjs <草稿目录>
// AI 录入整理；创始人 2026-12-06 授权默认审定。
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
const esbuild = createRequire(join(process.cwd(), 'package.json'))('esbuild');
const out = join(process.argv[2] ?? '.', 's7_j910.mjs');
const LINE = 'const YUE_SANSHA_EV = new Set<EventId>(';
await esbuild.build({
  entryPoints: [fileURLToPath(new URL('./s7_j910.ts', import.meta.url))], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning',
  plugins: [{ name: 'export-yue-sansha', setup(b) {
    b.onLoad({ filter: /server[\\/]xiangzhu\.ts$/ }, (a) => {
      const src = readFileSync(a.path, 'utf8');
      if (src.split(LINE).length !== 2) throw new Error('xiangzhu.ts 里找不到 YUE_SANSHA_EV 定义（规则改了，先核对再跑）');
      return { contents: src.replace(LINE, 'export ' + LINE), loader: 'ts' };
    });
  } }],
});
await import(pathToFileURL(out).href);
