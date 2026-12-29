/**
 * 构建后运行（npm run build / build:site）：把「典籍」「推算」要用的资料算好放进 dist/kb/，给 Worker 读。
 *   built.json      书目、可读篇目、机读数据清单、书名、每篇属于哪本书
 *   book/Bxxx.json  每本书清理后的讲解稿 { 路径: 文字 }（检索按书读）
 *   doc/<路径>.json  单篇清理稿（JSON 字符串）；打开一篇只读这一个，不读整本书（第三轮 M-09）
 *   dream.json      解梦象征表
 *   menglin/…       解梦用的《梦林玄解》，拆成小份（server/menglinPack.ts）
 *   sources/data/…  机读数据原样复制
 * Worker 冷启动只读 built.json，不再解析 20MB 原稿、逐篇清理（2026-12-07 上线时冷启动超出内存／CPU，回 1101）。
 */
import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIndex, builtToJson, dreamIndex, menglinParts } from '../server/knowledge';
import { cleanDoc } from '../src/domain/dianjiClean';
import { docsFiles, docsRoot } from './docsFiles';

const out = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../dist/kb');
await rm(out, { recursive: true, force: true });
await mkdir(path.join(out, 'book'), { recursive: true });
const built = await buildIndex(docsFiles);
const json = builtToJson(built);
const books: Record<string, Record<string, string>> = {};
for (const [p, id] of Object.entries(json.bookOf)) (books[id] ??= {})[p] = cleanDoc(await docsFiles.read(p), json.titles, p);
for (const [id, docs] of Object.entries(books)) {
  await writeFile(path.join(out, 'book', `${id}.json`), JSON.stringify(docs));
  for (const [p, t] of Object.entries(docs)) {
    await mkdir(path.dirname(path.join(out, 'doc', p)), { recursive: true });
    await writeFile(path.join(out, 'doc', `${p}.json`), JSON.stringify(t));
  }
}
for (const p of json.data) {
  await mkdir(path.dirname(path.join(out, p)), { recursive: true });
  await copyFile(path.join(docsRoot, p), path.join(out, p));
}
await writeFile(path.join(out, 'dream.json'), JSON.stringify(await dreamIndex(docsFiles, json.titles)));
await mkdir(path.join(out, 'menglin'), { recursive: true });
for (const [n, part] of Object.entries(await menglinParts(docsFiles))) await writeFile(path.join(out, 'menglin', `${n}.json`), JSON.stringify(part));
await writeFile(path.join(out, 'built.json'), JSON.stringify(json));
// 自检：每篇可读的书页都有清理稿
const missing = json.docs.filter((p) => !(books[json.bookOf[p]] ?? {})[p]);
if (missing.length) throw new Error(`kb: ${missing.length} 篇没有清理稿，例如 ${missing[0]}`);
console.log(`kb: ${json.docs.length} 篇、${Object.keys(books).length} 本书、${json.data.length} 个数据文件`);
