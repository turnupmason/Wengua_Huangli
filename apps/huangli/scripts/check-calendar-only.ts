/**
 * App 首版打包后核一遍（npm run build:app 最后跑）：小六壬、眼跳耳鸣占、解梦三项的字样和代码都不在包里（D-0038 第 12 条）。
 * 书名《解梦大全》《解梦灵书》是典籍，不算。没有设 VITE_CALENDAR_ONLY=1（以后加回三项）时不查。
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { loadEnv } from 'vite';

if (loadEnv('app', process.cwd(), 'VITE_').VITE_CALENDAR_ONLY !== '1') process.exit(0);
const dir = path.resolve(process.argv[2] ?? 'dist', 'assets');
const WORD = /小六壬|掐指|六宫一览|眼跳|眼皮跳|耳鸣|(?<!周公)解梦(?!大全|灵书)|梦见/g;
const bad = readdirSync(dir).filter((f) => f.endsWith('.js')).flatMap((f) => {
  const s = readFileSync(path.join(dir, f), 'utf8');
  return [...s.matchAll(WORD)].slice(0, 5).map((m) => `${f}：…${s.slice(Math.max(0, m.index - 20), m.index + 20)}…`);
});
if (bad.length) throw new Error(`包里还有首版不带的三项：\n${bad.join('\n')}`);
console.log('首版包：没有小六壬、眼跳耳鸣占、解梦');
