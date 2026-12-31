// @vitest-environment node
/** 首屏脚本的上限（2026-12-27）：五个入口打开时非取不可的脚本，压缩后多大、几个文件。超了先看下面列出的是谁带进来的，把第一眼用不到的改成画完再取（ui/shell.tsx late）。 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build, type Rollup } from 'vite';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { splitDecls } from '../scripts/splitDecls';

// 名字：[要的几块（源文件）, 压缩后最多几 KB, 最多几个文件]。2026-12-28 实量：283/11、259/7、293/10、310/12、316/14
// 2026-12-30 盲审第四轮零零碎碎加了 1–2%（逐块比过上一版，没有整块带进来的），上限各放 2–6 KB
// 同日盲审第五轮：整块多带进来的都拆掉了（认繁体字单独成 domain/jianti.ts，典籍、解梦回到上限以内）；今日、选日子各多 1 KB 是零碎的话，放 3 KB
// 盲审第六轮：逐块比过上一版，没有整块带进来的，各多 3–6 KB 是零碎的话和认话规则（选日子页 PickView 12 KB 未压缩），上限各放 4–8 KB
const CAPS: Record<string, [string[], number, number]> = {
  今日: [['ui/todayPage.ts'], 297, 11],
  今日那句话: [['ui/todayPage.ts', 'ui/LeadSay.tsx'], 376, 17],
  选日子: [['ui/pickPage.ts'], 281, 9],
  选日子某件事: [['ui/pickPage.ts', 'ui/pickRulesReal.ts'], 317, 12],
  // 典籍、解梦的搜索框带着求助认词，词还在加，上限留得宽些（线上那版这两页是 436 KB；2026-12-28 加「身上正在发生什么」认卡，两页 340→360）
  典籍: [['ui/dianji/ToolPage.tsx', 'ui/dianji/DianjiView.tsx'], 366, 16],
  解梦: [['ui/dianji/ToolPage.tsx', 'ui/dianji/tools/DreamTool.tsx'], 373, 19],
};
/** 今日、选日子的第一眼绝不能带的：农历库、求助认词。 */
const NEVER = /lunar-javascript|\/domain\/(?:qiuzhu|fieldHelp)\.ts/;

const chunks = new Map<string, Rollup.OutputChunk>(), from = new Map<string, readonly string[]>();
const short = (id: string) => id.replace(/^.*\/(?:src|node_modules|server)\//, '').replace('?decl=', '·');
beforeAll(async () => {
  const env = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const out = await build({ mode: 'site', logLevel: 'error', build: { write: false }, plugins: [{ name: 'who', generateBundle() { for (const id of this.getModuleIds()) from.set(id, this.getModuleInfo(id)?.importedIds ?? []); } }] }) as Rollup.RollupOutput;
    for (const x of out.output) if (x.type === 'chunk') chunks.set(x.fileName, x);
  } finally { process.env.NODE_ENV = env; }
}, 900_000);

const holder = (end: string) => {
  const hit = [...chunks.values()].filter((c) => c.moduleIds.some((id) => id.endsWith(`/src/${end}`)) || c.facadeModuleId?.endsWith(`/src/${end}`));
  expect(hit.map((c) => c.fileName), `找不到 ${end} 在哪一包`).toHaveLength(1);
  return hit[0];
};
function closure(ends: string[]) {
  const seen = new Map<string, Rollup.OutputChunk>(), todo = [[...chunks.values()].find((c) => c.isEntry)!, ...ends.map(holder)];
  while (todo.length) { const c = todo.pop()!; if (seen.has(c.fileName)) continue; seen.set(c.fileName, c); todo.push(...c.imports.flatMap((f) => chunks.get(f) ?? [])); }
  return [...seen.values()];
}
/** 从入口一路是谁引到它的。 */
function chain(ends: string[], to: string) {
  const prev = new Map<string, string>(), start = [...from.keys()].filter((id) => ends.some((e) => id.endsWith(`/src/${e}`)) || id.endsWith('/src/main.tsx')), todo = [...start];
  for (const id of start) prev.set(id, '');
  for (const id of todo) { if (id === to) break; for (const n of from.get(id) ?? []) if (!prev.has(n)) { prev.set(n, id); todo.push(n); } }
  const path: string[] = [];
  for (let id = to; id; id = prev.get(id) ?? '') path.push(short(id));
  return path.join(' ← ');
}

it.each(Object.entries(CAPS))('%s：首屏脚本不超上限', (name, [ends, kb, count]) => {
  const list = closure(ends), size = list.map((c) => [gzipSync(c.code).length / 1024, c.fileName] as const).sort((a, b) => b[0] - a[0]);
  const all = size.reduce((s, [n]) => s + n, 0), mods = list.flatMap((c) => Object.entries(c.modules).map(([id, m]) => [m.renderedLength, id] as const)).filter(([, id]) => !/react/.test(id)).sort((a, b) => b[0] - a[0]);
  const say = `${name} 现在 ${Math.round(all)} KB（上限 ${kb}）、${list.length} 个文件（上限 ${count}）\n${size.map(([n, f]) => `  ${Math.round(n)} KB ${f}`).join('\n')}\n最大的几样，和是谁引进来的：\n${mods.slice(0, 25).map(([n, id]) => `  ${Math.round(n / 1024)} KB ${chain(ends, id)}`).join('\n')}`;
  expect(all, say).toBeLessThanOrEqual(kb);
  expect(list.length, say).toBeLessThanOrEqual(count);
  if (/今日|选日子/.test(name)) expect(mods.filter(([, id]) => NEVER.test(id)).map(([, id]) => chain(ends, id)), '这几样绝不能挡第一眼').toEqual([]);
  if (process.env.SHOW) console.log(say);
});

const dir = mkdtempSync(join(process.cwd(), 'node_modules', '.split-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
it('拆包：只带用到的；常量照原文件的先后算；一起改的 let 在一处；转口也直达', async () => {
  mkdirSync(join(dir, 'src'));
  const put = (n: string, t: string) => writeFileSync(join(dir, 'src', n), t);
  put('a.ts', `export const log: string[] = [];\nconst base = (log.push('base'), 2);\nconst times = (n: number) => n * base;\nexport const six = times(3);\nexport const unused = 'NEVER_USED';\nlet n = 0;\nexport const bump = () => ++n;\nexport const read = () => n;\n`);
  put('b.ts', `export { six as half, unused } from './a';\n`);
  put('main.ts', `import { half } from './b';\nimport { bump, read } from './a';\nbump();\nexport const out = [half, read()];\n`);
  const r = (await build({ root: dir, configFile: false, logLevel: 'error', plugins: [splitDecls(dir)], build: { write: false, minify: false, lib: { entry: join(dir, 'src/main.ts'), formats: ['es'] } } }) as Rollup.RollupOutput[])[0].output[0].code;
  expect(r).not.toContain('NEVER_USED');
  const { out } = await import(/* @vite-ignore */ `data:text/javascript,${encodeURIComponent(r)}`);
  expect(out).toEqual([6, 1]);
});
