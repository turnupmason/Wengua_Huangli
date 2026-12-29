/**
 * 典籍搜索「你想问的是不是」用的题面（src/domain/muluTitles.ts）：总目录 tests/fixtures/dianji-mulu.tsv 的每一题，
 * 带着眼下的答话（只拿来比像不像；真答的时候现问一遍，日期不会旧）。muluWenda.ts 里写「=原话」的也在这里带上答话。
 * 跑法：npx vite-node scripts/build-mulu-titles.ts。改了目录、答话以后重跑；tests/mulu-judge.test.ts 核两边一样。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { BOOKS } from '../src/domain/dianjiBooks';
import { WENDA } from '../src/domain/muluWenda';
import { baseAns } from '../src/ui/dianji/DianjiBook';

const ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as never, NOW = new Date('2026-12-28T10:00:00'), none: string[] = [];
const say = (q: string) => { const a = baseAns(q, ALL, NOW)?.say.replace(/[|\s`\\]/g, '') ?? ''; if (!a) none.push(q); return a; };
const rows = readFileSync('tests/fixtures/dianji-mulu.tsv', 'utf8').trim().split(/\r?\n/).slice(1).flatMap((l) => {
  const [, , qs, k] = l.split('\t'), [q, b = ''] = qs.split('｜'), ks = k.split(' ').filter((x) => x && x[0] !== '!').flatMap((x) => x.split('/')).filter((w) => /^[\u4e00-\u9fa5]{2,}$/.test(w)).slice(0, 6).join(' ');
  // 两种问法答得不一样的（「子时是几点」「子时算今天还是明天」），各是一行
  return b && say(b) && say(b) !== say(q) ? [`${q}||${ks}|${say(q)}`, `${b}||${ks}|${say(b)}`] : [`${q}|${b}|${ks}|${say(q)}`];
});
const as = [...WENDA.matchAll(/ \| =(.+)/g)].map((m) => `${m[1]}|${say(m[1])}`);
writeFileSync('src/domain/muluTitles.ts', `/** 由 scripts/build-mulu-titles.ts 做出来，别手改。题面|另一种问法|答话里要紧的几个词|眼下的答话（只拿来比，真答的时候现问） */
export const TITLES = \`
${rows.join('\n')}
\`;
/** 问答表里「=原话」的：原话|眼下的答话 */
export const SAYS = \`
${as.join('\n')}
\`;
`);
console.log(rows.length, as.length, '没答话的', none);
