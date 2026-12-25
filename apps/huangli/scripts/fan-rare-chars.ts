/**
 * 繁体页面里，仓库锁定的思源宋体分片没有的字（殮、奩、廄、騸……）。改了典籍、界面文字或 fanti.ts 后：
 *   npx vite-node scripts/fan-rare-chars.ts && python scripts/build-fan-rare.py && python scripts/build-ui-fonts.py
 * ui：界面、官网介绍页和典籍各级标题里的，两档粗细各一份；book：只在典籍正文里的，另放一份。
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { toFanFor } from '../src/domain/fanti';

const have = new Set(execFileSync('python', ['-X', 'utf8', '-c', "from pathlib import Path\nfrom fontTools.ttLib import TTFont\nprint(''.join(sorted({chr(c) for p in Path('node_modules/@fontsource/noto-serif-sc/files').glob('*-600-normal.woff2') for c in TTFont(p).getBestCmap() if 0x3400<=c<=0x9fff})))"], { encoding: 'utf8', maxBuffer: 1e7 }));
const walk = (d: string, re: RegExp): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`, re) : re.test(e.name) ? [`${d}/${e.name}`] : []));
const miss = (texts: string[]) => new Set(['tw', 'hk'].flatMap((r) => texts.flatMap((t) => [...toFanFor(r as 'tw')(t)])).filter((c) => /[\u3400-\u4dbf\u4e00-\u9fff]/.test(c) && !have.has(c)));
const read = (f: string) => readFileSync(f, 'utf8');
const books = [...walk('../../docs/dianji', /\.md$/), ...walk('../../docs/knowledge', /\.md$/)].map(read);
const ui = miss([...walk('src', /\.tsx?$/), ...walk('server', /\.ts$/)].filter((f) => !/fanti/.test(f)).map((f) => read(f).replace(/\/\*[\s\S]*?\*\/|(?:^|\s)\/\/.*$/gm, '')).concat(read('../../site/huangli/index.html').replace(/<(style|script)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, ''), books.flatMap((b) => b.match(/^#+ .*$/gm) ?? [])));
const book = [...miss(books)].filter((c) => !ui.has(c));
writeFileSync('scripts/fan-rare-chars.json', `${JSON.stringify({ ui: [...ui].sort().join(''), book: book.sort().join('') }, null, 1)}\n`);
console.log('ui', ui.size, 'book', book.length);
