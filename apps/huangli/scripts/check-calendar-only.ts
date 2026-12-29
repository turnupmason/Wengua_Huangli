/**
 * App 首版打包后核一遍（npm run build:app 最后跑）：小六壬、眼跳耳鸣占、解梦三项的字样和代码都不在包里（D-0038 第 12 条）。
 * 书名《解梦大全》《解梦灵书》是典籍，不算。没有设 VITE_CALENDAR_ONLY=1（以后加回三项）时不查。
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { loadEnv } from 'vite';

const env = loadEnv('app', process.cwd(), 'VITE_');
if (!env.VITE_REVENUECAT_IOS_KEY) console.warn('\n⚠ VITE_REVENUECAT_IOS_KEY 是空的：这个包里买不了会员。要交 TestFlight 或审核的，先照 docs/ios/IOS.md 2.4 填好再打。\n');
if (env.VITE_CALENDAR_ONLY !== '1') process.exit(0);
const dir = path.resolve(process.argv[2] ?? 'dist', 'assets');
// 2026-12-24 补严：通到三项的地址、三项存下的东西的叫法（「问过的事」「我的梦」「占问」）、小六壬六宫的断语也查；连分包的文件名一起查
const WORD = /小六壬|掐指|掐到|掐一课|六宫一览|大安事事昌|眼跳|眼皮跳|耳鸣|(?<!周公)解梦(?!大全|灵书)|梦见|问过的事|我的梦|占问|tuisuan\/(?:xiaoliuren|zhanyan|jiemeng)/g;
const FILE = /xiaoliuren|zhanyan|jiemeng|Dream/i;
// 搜这些词时要认得、好带去典籍的梦书或说清 App 里没有（N31-9），和典籍里那句「想梦」（N31-10）：只放行这几处原文
const KNOWN = [/yanpitiao 眼皮跳/g, /`梦见\$\{\w+\.join\("、"\)\}`/g /* 用拼音搜的换成字（folkAsk.ts、dream.ts fromPinyin） */, /^-?\d+:[^\n`]*$/gm /* 认求助的字词权重表（qiuzhuWeights.ts），不是页面上的字 */, /\/塔罗\|抽牌\|[^/]*\//g, /\/小六壬\|掐指\|掷\|卜杯\//g, /\/小六壬\|掐指一算\|眼跳\|眼皮跳\//g /* 认句式的词表（frame.ts） */, /\/眼皮\?跳\|[^/]*\//g, /\/耳鸣\|耳朵响\//g, /老是耳鸣的，去看看医生。/g, /\/\^\(\?:我\|昨晚[^/]*\//g /* 搜这些词时说「这一样这里没有」（searchAsk.ts BU） */, /苏轼梦见有人请他写祭春牛的文章/g /* 立春的典故 */, /\/占卜\|算卦\|卜卦\|起卦\|占问\|占一卦\|算一卦\|问事\|塔罗\//g /* 搜这些词时说「黄历只管哪天办」（searchAsk.ts） */, /includes\("解梦"\)/g, /\/小六壬\|掐指\|掷筊\|卜杯\|[^/]*\//g, /words:\["解梦","做梦","梦见","梦到"\]/g, /夜里就梦见谁，书里叫「想梦」/g, /昨晚梦见什么，也能记/g /* 「顺不顺」那句话的提示字（D-0047 第 172 条），不解梦 */];
const bad = readdirSync(dir).filter((f) => f.endsWith('.js')).flatMap((f) => {
  const s = KNOWN.reduce((t, re) => t.replace(re, ''), readFileSync(path.join(dir, f), 'utf8'));
  return [...s.matchAll(WORD)].slice(0, 5).map((m) => `${f}：…${s.slice(Math.max(0, m.index - 20), m.index + 20)}…`);
});
bad.push(...readdirSync(dir).filter((f) => FILE.test(f)).map((f) => `${f}：三项的分包还在`));
if (bad.length) throw new Error(`包里还有首版不带的三项：\n${bad.join('\n')}`);
console.log('首版包：没有小六壬、眼跳耳鸣占、解梦');
