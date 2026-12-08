/**
 * 生成 src/domain/fantiData.ts（界面简转繁的逐字表，D-0019 第 12 条）。
 * 来源：起名字库 docs/sources/data/qiming-zi.json（Unihan kTraditionalVariant + opencc-js 定首选繁体）里简繁不同的字，原样照抄 z → fan。
 * 台湾、香港通行字形与一简对多繁的取舍不在这里改，在 src/domain/fanti.ts 里补。
 * 重新生成：npx vite-node scripts/build-fanti.ts
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chars } = JSON.parse(await readFile(path.resolve(here, '../../../docs/sources/data/qiming-zi.json'), 'utf8')) as { chars: Record<string, { z: string; fan: string }> };
const pairs = Object.values(chars).filter((c) => c.fan && c.fan !== c.z && c.z.length === 1 && [...c.fan].length === 1);
const jian = pairs.map((c) => c.z).join('');
const fan = pairs.map((c) => c.fan).join('');
await writeFile(
  path.resolve(here, '../src/domain/fantiData.ts'),
  `// 自动生成，勿手改：npx vite-node scripts/build-fanti.ts（来源 docs/sources/data/qiming-zi.json，${pairs.length} 字）\nexport const JIAN = '${jian}';\nexport const FAN = '${fan}';\n`,
);
console.log(pairs.length);
