/** 典籍资料：仓库 docs/ 里的知识库、书页、机读数据与 BOOKS.md。开发服务器（vite.config.ts）与构建脚本（build-kb.ts）共用。 */
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const docsRoot = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../docs');
const docsText = new Map<string, Promise<string>>();
export const docsFiles = {
  async list() {
    const out: { path: string; size: number }[] = [];
    const walk = async (rel: string) => {
      for (const e of await readdir(path.join(docsRoot, rel), { withFileTypes: true })) {
        const r = `${rel}/${e.name}`;
        if (e.isDirectory()) await walk(r);
        else out.push({ path: r, size: (await stat(path.join(docsRoot, r))).size });
      }
    };
    for (const d of ['knowledge', 'dianji', 'sources/data']) await walk(d);
    out.push({ path: 'sources/BOOKS.md', size: (await stat(path.join(docsRoot, 'sources/BOOKS.md'))).size });
    return out;
  },
  read(p: string) {
    let t = docsText.get(p);
    if (!t) docsText.set(p, (t = readFile(path.join(docsRoot, p), 'utf8')));
    return t;
  },
};
