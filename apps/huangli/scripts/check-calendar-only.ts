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
// 搜这些词时要认得、好带去典籍的梦书或说清 App 里没有（N31-9），和典籍里那句「想梦」（N31-10）：只放行这几处原文
const KNOWN = [/includes\("解梦"\)/g, /App 里没有解梦。/g, /\/小六壬\|掐指\|掷筊\|卜杯\|[^/]*\//g, /words:\["解梦","做梦","梦见","梦到"\]/g, /夜里就梦见谁，书里叫「想梦」/g];
const bad = readdirSync(dir).filter((f) => f.endsWith('.js')).flatMap((f) => {
  const s = KNOWN.reduce((t, re) => t.replace(re, ''), readFileSync(path.join(dir, f), 'utf8'));
  return [...s.matchAll(WORD)].slice(0, 5).map((m) => `${f}：…${s.slice(Math.max(0, m.index - 20), m.index + 20)}…`);
});
if (bad.length) throw new Error(`包里还有首版不带的三项：\n${bad.join('\n')}`);
console.log('首版包：没有小六壬、眼跳耳鸣占、解梦');
